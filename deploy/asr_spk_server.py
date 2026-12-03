#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""会议录音「说话人分离（spk）」WebSocket 识别服务。

为什么需要这个服务
------------------
FunASR 官方 C++ 运行时（funasr-wss-server-2pass）**不支持** spk：
  * 没有 spk 相关命令行开关；
  * onnx 版的 spk 模型在 ModelScope 上不存在。
所以会议录音的「谁在什么时候说了什么」必须用 Python FunASR 另起一个服务，
本文件就是这个服务。

协议（与 C++ 2pass 客户端完全兼容，插件侧客户端代码不用改）
----------------------------------------------------------
客户端 -> 服务端：
  1) 第一帧是 **文本 JSON**，例如
     {"mode":"2pass","wav_name":"x","is_speaking":true,"wav_format":"pcm",
      "chunk_size":[5,10,5],"itn":true,"audio_fs":16000}
     - chunk_size 缺省会导致 C++ 服务端音频不解码；本服务不依赖它，
       但仍会解析并打印，便于排查问题。
     - hotwords 可选，是字符串化的 JSON，例如 "{\\"阿里巴巴\\":20}"。
  2) 之后是 **二进制帧**：16 kHz 单声道 int16 PCM。
  3) 结束帧：文本 JSON {"is_speaking":false}
     （本服务同时兼容 is_finished:true / is_end:true）。

服务端 -> 客户端：
  * 收到配置帧后立刻回一帧占位：{"mode":"2pass-online","text":"","is_final":false}
  * 识别完成后回一帧定稿：
     {"mode":"2pass-offline","text":"全文","is_final":true,
      "spk_info":[{"spk":0,"text":"句子","start":0,"end":1230}],
      "timestamp":[[0,1230]],"stamp_sents":[{"text_seg":"...","punc":"，","start":0,"end":1230}]}
  * 然后主动关闭连接。

⚠️ 重要限制（插件侧必须知道）
--------------------------
1. 这是 **离线** 模型（pytorch 长音频 paraformer + campplus 声纹），
   **只在收到结束帧之后一次性返回结果**；过程中不会有实时增量文本，
   客户端必须能接受「一段时间没有增量、最后一次性出全文」的交互模式。
   会议录音越长，等待时间越长（CPU 上大致与音频时长线性相关）。
2. 模型加载很慢（10-30 s，冷缓存可能更久），因此模型在 **服务启动时加载一次**
   （模块级单例），加载完成后才开始监听端口。启动窗口内 /health 不通，
   compose 的 healthcheck 已给足 start_period。
3. CPU 推理很重，服务内部用一把 asyncio.Lock 把推理 **串行化**，
   同一时刻只处理一段音频，多个客户端会排队。
4. 音频整体缓存在内存里（16 kHz int16 约 32 KB/秒，即 1 小时约 115 MB），
   超长会议请注意容器内存上限。
5. 服务接受 **任意 URL 路径**（/、/meeting、/whatever 都能连），
   这样 nginx 可以按路径分流到本服务。

健康检查
--------
同一端口上用 websockets 的 process_request 回调处理普通 HTTP 请求：
  GET /health  ->  200 "ok"
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import sys
import tempfile
import time
import wave
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import websockets

# ---------------------------------------------------------------------------
# 常量与配置
# ---------------------------------------------------------------------------

LOG = logging.getLogger("asr-spk")

#: FunASR 全部模型都是 16 kHz
TARGET_FS = 16000

#: 环境变量默认值
DEFAULT_MODEL_DIRS = {
    "ASR_SPK_MODEL": "/workspace/models/iic/speech_paraformer-large-vad-punc-spk_asr_nat-zh-cn",
    "ASR_VAD_MODEL": "/workspace/models/iic/speech_fsmn_vad_zh-cn-16k-common-pytorch",
    "ASR_PUNC_MODEL": "/workspace/models/iic/punc_ct-transformer_zh-cn-common-vocab272727-pytorch",
    "ASR_SPK_CAMP_MODEL": "/workspace/models/iic/speech_campplus_sv_zh-cn_16k-common",
}

#: 单次会话允许的最大音频时长（秒），防止内存被拖爆
DEFAULT_MAX_AUDIO_SECONDS = 4 * 60 * 60


def _env(name: str, default: str) -> str:
    value = os.environ.get(name)
    return value if value else default


def _env_int(name: str, default: int) -> int:
    try:
        return int(_env(name, str(default)))
    except (TypeError, ValueError):
        return default


# ---------------------------------------------------------------------------
# 模型单例
# ---------------------------------------------------------------------------

#: 模块级单例：启动时加载一次，之后所有会话复用
_MODEL: Any = None

#: 串行化推理（CPU 推理很重，不能并发）
_INFER_LOCK: Optional[asyncio.Lock] = None


def load_model() -> Any:
    """加载 AutoModel（模块级单例）。

    只在服务启动时调用一次；模型加载需要 10-30 s，因此必须放在开始监听端口
    之前，否则客户端会在模型还没就绪时就连上来。
    """
    global _MODEL
    if _MODEL is not None:
        return _MODEL

    from funasr import AutoModel  # 重量级导入，放在函数里避免模块级副作用

    model_dir = _env("ASR_SPK_MODEL", DEFAULT_MODEL_DIRS["ASR_SPK_MODEL"])
    vad_dir = _env("ASR_VAD_MODEL", DEFAULT_MODEL_DIRS["ASR_VAD_MODEL"])
    punc_dir = _env("ASR_PUNC_MODEL", DEFAULT_MODEL_DIRS["ASR_PUNC_MODEL"])
    spk_dir = _env("ASR_SPK_CAMP_MODEL", DEFAULT_MODEL_DIRS["ASR_SPK_CAMP_MODEL"])
    device = _env("ASR_DEVICE", "cpu")

    for label, path in (
        ("ASR_SPK_MODEL", model_dir),
        ("ASR_VAD_MODEL", vad_dir),
        ("ASR_PUNC_MODEL", punc_dir),
        ("ASR_SPK_CAMP_MODEL", spk_dir),
    ):
        if not os.path.isdir(path):
            raise RuntimeError(f"模型目录不存在：{label}={path}（检查宿主机 /Users/weber/worksapce/models 挂载）")

    kwargs: Dict[str, Any] = {
        "model": model_dir,
        "vad_model": vad_dir,
        "punc_model": punc_dir,
        "spk_model": spk_dir,
        "device": device,
        # 离线部署：禁止联网检查更新
        "disable_update": True,
        "disable_pbar": True,
    }

    started = time.time()
    LOG.info("正在加载 FunASR 模型（device=%s），首次加载约需 10-30 秒 ...", device)
    try:
        model = AutoModel(**kwargs)
    except TypeError:
        # 老版本 funasr 不认识 disable_update / disable_pbar，去掉再试
        kwargs.pop("disable_update", None)
        kwargs.pop("disable_pbar", None)
        model = AutoModel(**kwargs)
    LOG.info("模型加载完成，耗时 %.1f 秒", time.time() - started)

    _MODEL = model
    return model


# ---------------------------------------------------------------------------
# 音频工具
# ---------------------------------------------------------------------------


def resample_to_target(pcm: bytes, src_fs: int) -> bytes:
    """把 int16 PCM 线性重采样到 16 kHz。

    客户端一般就是 16 kHz（audio_fs=16000），这条路径几乎不会触发；
    万一客户端送了别的采样率，模型会报错，这里做一层兜底。
    """
    if src_fs == TARGET_FS or not pcm:
        return pcm
    samples = np.frombuffer(pcm, dtype=np.int16)
    if samples.size == 0:
        return pcm
    duration = samples.size / float(src_fs)
    out_len = max(1, int(round(duration * TARGET_FS)))
    x_old = np.linspace(0.0, duration, num=samples.size, endpoint=False)
    x_new = np.linspace(0.0, duration, num=out_len, endpoint=False)
    resampled = np.interp(x_new, x_old, samples.astype(np.float32))
    LOG.info("音频采样率 %d -> %d Hz（重采样 %d 帧 -> %d 帧）", src_fs, TARGET_FS, samples.size, out_len)
    return np.clip(resampled, -32768, 32767).astype(np.int16).tobytes()


def write_wav(pcm: bytes, sample_rate: int, path: str) -> None:
    """把 int16 单声道 PCM 写成 16 kHz wav 临时文件。"""
    with wave.open(path, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm)


# ---------------------------------------------------------------------------
# 会话状态
# ---------------------------------------------------------------------------


class Session:
    """一次 WS 连接对应的音频会话。"""

    def __init__(self, max_seconds: int) -> None:
        self.pcm = bytearray()
        self.audio_fs = TARGET_FS
        self.mode = "2pass"
        self.hotwords = ""
        self.chunk_size: Any = None
        self.configured = False
        self.max_bytes = max_seconds * TARGET_FS * 2
        self.truncated = False

    # -- 配置帧 ----------------------------------------------------------
    def apply_config(self, payload: Dict[str, Any]) -> None:
        self.mode = str(payload.get("mode") or self.mode)
        fs = payload.get("audio_fs")
        if isinstance(fs, (int, float)) and int(fs) > 0:
            self.audio_fs = int(fs)
        if "chunk_size" in payload:
            self.chunk_size = payload.get("chunk_size")
        hotwords = payload.get("hotwords")
        if hotwords:
            # hotwords 是字符串化的 JSON，例如 "{\"阿里巴巴\":20}"
            self.hotwords = hotwords if isinstance(hotwords, str) else json.dumps(hotwords, ensure_ascii=False)
        self.configured = True

    # -- 音频 ------------------------------------------------------------
    def append_audio(self, chunk: bytes) -> None:
        if self.truncated:
            return
        if len(self.pcm) + len(chunk) > self.max_bytes:
            room = max(0, self.max_bytes - len(self.pcm))
            self.pcm.extend(chunk[:room])
            self.truncated = True
            LOG.warning("音频超过上限 %d 秒，已截断", len(self.pcm) // (TARGET_FS * 2))
            return
        self.pcm.extend(chunk)

    @property
    def seconds(self) -> float:
        return len(self.pcm) / float(TARGET_FS * 2)


def is_end_frame(payload: Dict[str, Any]) -> bool:
    """判断是不是结束帧：{"is_speaking":false} / {"is_finished":true} / {"is_end":true}。"""
    if payload.get("is_speaking") is False:
        return True
    if payload.get("is_finished") is True:
        return True
    if payload.get("is_end") is True:
        return True
    return False


def safe_json(text: str) -> Optional[Dict[str, Any]]:
    """解析文本 JSON；解析失败返回 None（不致命，忽略即可）。"""
    try:
        data = json.loads(text)
    except (TypeError, ValueError):
        LOG.warning("收到无法解析的文本帧，已忽略")
        return None
    return data if isinstance(data, dict) else None


# ---------------------------------------------------------------------------
# 推理与结果组装
# ---------------------------------------------------------------------------


def generate(model: Any, wav_path: str, hotwords: str) -> List[Dict[str, Any]]:
    """调用 AutoModel.generate（不同 funasr 版本的参数略有差异，逐级降级）。"""
    extra: Dict[str, Any] = {}
    if hotwords:
        # pytorch 离线模型对热词支持有限，能传就传，传不了就走降级分支
        extra["hotwords"] = hotwords
    try:
        result = model.generate(input=wav_path, disable_pbar=True, **extra)
    except TypeError:
        try:
            result = model.generate(input=wav_path, **extra)
        except TypeError:
            result = model.generate(input=wav_path)
    except Exception:
        LOG.exception("带 hotwords 的 generate 调用失败，改用不带 hotwords 的调用")
        result = model.generate(input=wav_path)
    return result or []


def build_result(result: List[Dict[str, Any]]) -> Dict[str, Any]:
    """把 funasr 的返回结果组装成 2pass-offline 定稿帧。

    funasr 带 spk 时会在 res[0]["sentence_info"] 里给出句子列表，每项含
    text / spk / start / end（start、end 单位是毫秒）。
    """
    payload: Dict[str, Any] = {
        "mode": "2pass-offline",
        "text": "",
        "is_final": True,
        "spk_info": [],
        "timestamp": [],
        "stamp_sents": [],
    }
    if not result:
        return payload

    first = result[0] if isinstance(result[0], dict) else {}
    payload["text"] = first.get("text") or ""

    sentences = first.get("sentence_info") or []
    spk_info: List[Dict[str, Any]] = []
    stamp_sents: List[Dict[str, Any]] = []
    timestamps: List[List[int]] = []

    for sentence in sentences:
        if not isinstance(sentence, dict):
            continue
        text = sentence.get("text") or ""
        try:
            spk = int(sentence.get("spk", 0))
        except (TypeError, ValueError):
            spk = 0
        try:
            start = int(sentence.get("start", 0))
        except (TypeError, ValueError):
            start = 0
        try:
            end = int(sentence.get("end", 0))
        except (TypeError, ValueError):
            end = 0

        spk_info.append({"spk": spk, "text": text, "start": start, "end": end})
        stamp_sents.append(
            {
                "text_seg": text,
                "punc": sentence.get("punc", ""),
                "start": start,
                "end": end,
            }
        )
        timestamps.append([start, end])

    payload["spk_info"] = spk_info
    payload["stamp_sents"] = stamp_sents
    payload["timestamp"] = timestamps
    return payload


# ---------------------------------------------------------------------------
# WebSocket 处理
# ---------------------------------------------------------------------------


def process_request(*args: Any, **kwargs: Any) -> Any:
    """处理普通 HTTP 请求（健康检查）。

    兼容 websockets 新旧两套 API：
      * websockets >= 14：process_request(connection, request)，返回 Response 或 None
      * websockets <  14：process_request(path, request_headers)，返回
        (status, headers, body) 或 None
    """
    connection = None
    path = ""
    if len(args) >= 2:
        if hasattr(args[1], "path"):  # 新 API：第二个参数是 Request
            connection = args[0]
            path = args[1].path or ""
        else:  # 旧 API：第一个参数就是 path
            path = str(args[0])
    elif args:
        path = str(args[0])

    route = path.split("?", 1)[0].rstrip("/") or "/"
    if route != "/health":
        return None

    LOG.debug("健康检查命中：%s", path)
    if connection is not None:
        return connection.respond(200, "ok")
    return (200, [("Content-Type", "text/plain; charset=utf-8")], b"ok")


async def handle_client(websocket: Any, path: Optional[str] = None) -> None:
    """一次 WS 会话：收配置帧 -> 收 PCM -> 结束帧 -> 推理 -> 回定稿 -> 关闭。"""
    max_seconds = _env_int("ASR_MAX_AUDIO_SECONDS", DEFAULT_MAX_AUDIO_SECONDS)
    session = Session(max_seconds)
    peer = getattr(websocket, "remote_address", None)
    LOG.info("客户端接入：path=%s peer=%s", path, peer)

    try:
        while True:
            try:
                message = await websocket.recv()
            except Exception:
                # 客户端直接断开：如果已经有音频，就照样出结果
                LOG.info("客户端断开（未收到结束帧），已缓存音频 %.1f 秒", session.seconds)
                break

            if isinstance(message, (bytes, bytearray)):
                session.append_audio(bytes(message))
                continue

            payload = safe_json(message)
            if payload is None:
                continue

            if is_end_frame(payload):
                LOG.info("收到结束帧，累计音频 %.1f 秒", session.seconds)
                break

            if not session.configured:
                session.apply_config(payload)
                LOG.info(
                    "收到配置帧：mode=%s audio_fs=%s chunk_size=%s hotwords=%s",
                    session.mode,
                    session.audio_fs,
                    session.chunk_size,
                    session.hotwords or "(无)",
                )
                # 占位增量帧：告诉客户端「连接已就绪，正在收音频」。
                # 离线模型不会有真正的增量文本，这里只能给空串占位。
                await websocket.send(json.dumps({"mode": "2pass-online", "text": "", "is_final": False}))
    except Exception:
        LOG.exception("接收音频阶段出错")

    if not session.pcm:
        LOG.info("没有音频数据，直接关闭连接")
        try:
            await websocket.close()
        except Exception:
            pass
        return

    # 写临时 wav
    pcm = resample_to_target(bytes(session.pcm), session.audio_fs)
    tmp_dir = tempfile.mkdtemp(prefix="asr-spk-")
    wav_path = os.path.join(tmp_dir, "audio.wav")
    try:
        write_wav(pcm, TARGET_FS, wav_path)

        model = _MODEL
        if model is None:
            model = load_model()

        LOG.info("开始推理（音频 %.1f 秒，CPU 推理较慢，请耐心等待）", len(pcm) / float(TARGET_FS * 2))
        started = time.time()
        assert _INFER_LOCK is not None
        async with _INFER_LOCK:  # 串行化推理，避免多个会话同时压垮 CPU
            result = await asyncio.to_thread(generate, model, wav_path, session.hotwords)
        LOG.info("推理完成，耗时 %.1f 秒", time.time() - started)

        payload = build_result(result)
        LOG.info("识别完成：%d 个句子，%d 个说话人", len(payload["spk_info"]), len({s["spk"] for s in payload["spk_info"]}))
        await websocket.send(json.dumps(payload, ensure_ascii=False))
    except Exception:
        LOG.exception("推理阶段出错")
        try:
            await websocket.send(
                json.dumps(
                    {"mode": "2pass-offline", "text": "", "is_final": True, "error": "inference failed"},
                    ensure_ascii=False,
                )
            )
        except Exception:
            pass
    finally:
        try:
            os.remove(wav_path)
        except OSError:
            pass
        try:
            os.rmdir(tmp_dir)
        except OSError:
            pass
        try:
            await websocket.close()
        except Exception:
            pass
        LOG.info("会话结束")


# ---------------------------------------------------------------------------
# 入口
# ---------------------------------------------------------------------------


async def serve_forever() -> None:
    global _INFER_LOCK

    host = _env("HOST", "0.0.0.0")
    port = _env_int("PORT", 10095)

    # 先加载模型，再开始监听（模型加载 10-30 s）
    load_model()

    _INFER_LOCK = asyncio.Lock()

    LOG.info("asr-spk 服务启动：http://%s:%d（WS 任意路径，健康检查 GET /health）", host, port)
    async with websockets.serve(
        handle_client,
        host,
        port,
        process_request=process_request,
        max_size=None,  # 音频帧不限制大小
        ping_interval=20,
        ping_timeout=60,
    ):
        await asyncio.Future()


def main() -> int:
    logging.basicConfig(
        level=_env("ASR_LOG_LEVEL", "INFO").upper(),
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
    )
    try:
        asyncio.run(serve_forever())
    except KeyboardInterrupt:
        LOG.info("收到 Ctrl-C，退出")
    except Exception:
        LOG.exception("服务异常退出")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
