# 语音识别（ASR）服务部署指南

> **这是一份面向「使用者自备部署」的说明。**
>
> 本插件**不提供**可直接运行的 compose 文件、镜像或模型。仓库里也不会附带
> `docker-compose.yml`、nginx 配置、模型权重等部署资产。
>
> 想让插件的「语音识别」/「会议识别」跑起来，需要你自己准备：
>
> 1. 两个（或三个）容器镜像；
> 2. 一批 FunASR 模型权重；
> 3. 一份 compose 编排 + 一份 nginx 分流配置（本文给出骨架）；
> 4. 一个协议兼容的会议说话人分离（spk）服务端（本文给出契约与参考实现）。
>
> 本文只描述**通用做法**，示例中的主机名、路径、镜像地址全部是占位符，请替换成你自己的。

---

## 目录

- [1. 架构总览](#1-架构总览)
- [2. 为什么需要两套识别服务](#2-为什么需要两套识别服务)
- [3. 三种部署形态](#3-三种部署形态)
- [4. 端口规划](#4-端口规划)
- [5. 需要准备的模型](#5-需要准备的模型)
- [6. 编排骨架（compose / nginx / spk 服务端）](#6-编排骨架compose--nginx--spk-服务端)
- [7. WebSocket 协议](#7-websocket-协议)
- [8. 插件侧要填什么](#8-插件侧要填什么)
- [9. 离线 / 内网环境搬运](#9-离线--内网环境搬运)
- [10. 常见问题](#10-常见问题)
- [11. 验收清单](#11-验收清单)
- [附录 A：asr-spk 服务端参考实现](#附录-aasr-spk-服务端参考实现)

---

## 1. 架构总览

插件侧的录音链路是三段：

```
浏览器麦克风(PCM16/16k) ──► DSH 宿主端(本插件) ──► ws://<host>:<port> ──► FunASR 2pass
        ▲                        │  地址/令牌只存在宿主             │
        └──── 实时字幕 / 最终文本 ◄─┴───────────────────────────────────┘
```

服务侧按需要部署以下组件：

| 组件 | 作用 | 技术栈 | 宿主机端口（默认） |
| --- | --- | --- | --- |
| `asr` | 个人录音：实时增量 + 句尾定稿 | FunASR 官方 C++ 运行时镜像 | 10096 |
| `asr-spk` | 会议录音：说话人分离（spk） | Python FunASR（自建 WebSocket 服务端） | 10097 |
| `asr-gateway` | 单端口按路径分流 | nginx | 10098 |

三个容器**内部**统一监听 `10095`（FunASR 官方运行时的默认端口），宿主机侧映射成不同端口，避免互相占用。

---

## 2. 为什么需要两套识别服务

| | 个人录音（`asr`） | 会议录音（`asr-spk`） |
| --- | --- | --- |
| 运行时 | FunASR 官方 C++ 运行时（`funasr-wss-server-2pass`） | Python FunASR（`AutoModel`）+ 自建 WS 服务端 |
| 模型形态 | ONNX | PyTorch |
| 说话人分离 | ❌ 不支持 | ✅ 支持（`spk_info`） |
| 返回时机 | 边说边出增量，句尾给一次定稿 | **只在结束帧后一次性返回全文** |
| 热词 | ✅ 支持（服务端热词文件 + 会话级热词） | ⚠️ 支持有限，见 §10 Q8 |

**为什么不能一套通吃：** FunASR 官方 C++ 运行时不支持 spk —— 一是没有 spk 相关的命令行开关，
二是 onnx 版的 spk 模型在 ModelScope 上并不存在（只有 pytorch 版）。
因此会议录音必须用 Python FunASR 另起一个服务，再由自建的 WebSocket 服务端把它包装成
**与 C++ 2pass 完全兼容的协议**，这样插件侧的客户端代码不需要区分个人 / 会议两种后端。

> 换句话说：**插件协议只有一套，后端有两套。**

---

## 3. 三种部署形态

三种形态通过 compose 的 **profile** 区分，按需叠加：

| 形态 | 启动命令 | 容器 | 插件填什么地址 |
| --- | --- | --- | --- |
| **A. 最小形态**<br>只跑个人录音 | `docker compose -f asr.yml up -d` | `asr` | `ws://<host>:10096` |
| **B. 加会议 spk** | `docker compose -f asr.yml --profile spk up -d` | `asr` + `asr-spk` | 个人 `ws://<host>:10096`<br>会议 `ws://<host>:10097` |
| **C. 再加单端口网关** | `docker compose -f asr.yml --profile spk --profile gw up -d` | `asr` + `asr-spk` + `asr-gateway` | 个人 `ws://<host>:10098/personal`<br>会议 `ws://<host>:10098/meeting` |

- **形态 A**：`asr` 是**默认 profile**（没有 `profiles:` 字段），不加任何 profile 就会起。
- **形态 B**：`asr-spk` 挂在 `spk` profile 下，必须显式 `--profile spk`。
- **形态 C**：`asr-gateway` 挂在 `gw` profile 下。网关用 `depends_on: [asr]`，
  所以 `asr` 一定会先于网关启动（`asr-spk` 不在 depends_on 里，因为它可能没启用）。

### 3.1 只开 `gw` 不开 `spk` 会怎样

这是一个允许的组合，也是最容易踩的坑：

- nginx **照常启动**，不报错；
- `/personal` 正常可用（转发到 `asr`）；
- `/meeting` 返回 **502**（因为 `asr-spk` 容器根本不存在）。

**原理**：nginx 只有在启动时解析**静态 upstream** 的域名。如果 `/meeting` 写成静态 upstream：

```nginx
location /meeting {
    proxy_pass http://asr-spk:10095;   # ← 静态 upstream
}
```

那么当 `asr-spk` 容器没启动时，nginx 会**直接启动失败**：

```
nginx: [emerg] host not found in upstream "asr-spk"
```

正确做法是让 `/meeting` 走**变量 + 运行期 DNS 解析**：nginx 把 `asr-spk:10095` 当成一个
运行时才求值的字符串，配合 Docker 内嵌 DNS（用户自定义 bridge 网络下固定为 `127.0.0.11`）
在**请求发生时**解析。这样 `asr-spk` 起没起都不影响 nginx 启动：
起了就自动分流，没起就 502，事后启动 `asr-spk` 也**不需要重启 nginx**。

```nginx
resolver 127.0.0.11 valid=30s ipv6=off;

location /meeting {
    set $spk_upstream "asr-spk:10095";
    rewrite ^/meeting/?(.*)$ /$1 break;
    proxy_pass http://$spk_upstream;    # ← 变量形式：请求时才解析
}
```

`/personal` 指向的 `asr` 一定有 `depends_on` 保障，可以直接用静态 upstream。

---

## 4. 端口规划

### 4.1 端口对照表

| 用途 | 宿主机端口 | 容器内端口 | 服务名 | profile | 插件侧 WS 地址 |
| --- | --- | --- | --- | --- | --- |
| 个人录音 | 10096 | 10095 | `asr` | 默认 | `ws://<host>:10096` |
| 会议录音（spk） | 10097 | 10095 | `asr-spk` | `spk` | `ws://<host>:10097` |
| 单端口网关 | 10098 | 80 | `asr-gateway` | `gw` | `ws://<host>:10098/personal`<br>`ws://<host>:10098/meeting` |

> 宿主机 `10095` 留给「容器内」的 FunASR 默认端口，一般不在宿主机上占用；
> 如果你的环境里 `10095` 已被别的 ASR 服务占用，也不影响本方案 —— 容器内照常用 10095，
> 宿主机侧映射到 10096/10097/10098 即可。

### 4.2 用环境变量覆盖宿主机端口

```bash
DSHKB_ASR_PORT=10096 \
DSHKB_ASR_SPK_PORT=10097 \
DSHKB_ASR_GW_PORT=10098 \
docker compose -f asr.yml --profile spk --profile gw up -d
```

compose 里对应写法：

```yaml
ports:
  - "${DSHKB_ASR_PORT:-10096}:10095"      # asr
  - "${DSHKB_ASR_SPK_PORT:-10097}:10095"  # asr-spk
  - "${DSHKB_ASR_GW_PORT:-10098}:80"      # asr-gateway
```

### 4.3 nginx 路径分流表

| 插件侧地址 | 落到哪个后端 | 返回的帧 |
| --- | --- | --- |
| `ws://<host>:10096` | `asr:10095` | `2pass-online` 增量 + `2pass-offline` 定稿 |
| `ws://<host>:10097` | `asr-spk:10095` | 空 `2pass-online` 占位 + 结束时一次性 `2pass-offline`（含 `spk_info`） |
| `ws://<host>:10098/personal` | `asr:10095` | 同 10096 |
| `ws://<host>:10098/meeting` | `asr-spk:10095` | 同 10097 |

---

## 5. 需要准备的模型

模型全部从 ModelScope 下载后，**离线挂载**到宿主机的一个模型目录（本文用 `/opt/models` 举例）。
compose 里把它挂到容器内 `/workspace/models`，服务端从 `/workspace/models` 读取。

> 宿主机模型目录用环境变量或直接改 compose 里的挂载路径即可，例如：
> `- ${ASR_MODELS_DIR:-/opt/models}:/workspace/models`

### 5.1 个人录音（`asr`，ONNX）

| 用途 | 模型目录 |
| --- | --- |
| 离线 ASR（定稿） | `damo/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-onnx` |
| 在线 ASR（增量） | `damo/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-online-onnx` |
| VAD（自动断句） | `damo/speech_fsmn_vad_zh-cn-16k-common-onnx` |
| 标点 | `damo/punc_ct-transformer_zh-cn-common-vad_realtime-vocab272727-onnx` |
| 语言模型 | `damo/speech_ngram_lm_zh-cn-ai-wesp-fst` |
| ITN（数字规整） | `thuduj12/fst_itn_zh` |

### 5.2 会议录音（`asr-spk`，PyTorch）

| 用途 | 模型目录 |
| --- | --- |
| 带 spk 的长音频 ASR | `iic/speech_paraformer-large-vad-punc-spk_asr_nat-zh-cn` |
| VAD | `iic/speech_fsmn_vad_zh-cn-16k-common-pytorch` |
| 标点 | `iic/punc_ct-transformer_zh-cn-common-vocab272727-pytorch` |
| 声纹（说话人聚类） | `iic/speech_campplus_sv_zh-cn_16k-common` |

### 5.3 宿主机目录结构

```
/opt/models/                     # 宿主机模型目录（用环境变量或改 compose 挂载路径）
├── damo/
│   ├── speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-onnx/
│   ├── speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-online-onnx/
│   ├── speech_fsmn_vad_zh-cn-16k-common-onnx/
│   ├── punc_ct-transformer_zh-cn-common-vad_realtime-vocab272727-onnx/
│   └── speech_ngram_lm_zh-cn-ai-wesp-fst/
├── iic/
│   ├── speech_paraformer-large-vad-punc-spk_asr_nat-zh-cn/
│   ├── speech_fsmn_vad_zh-cn-16k-common-pytorch/
│   ├── punc_ct-transformer_zh-cn-common-vocab272727-pytorch/
│   └── speech_campplus_sv_zh-cn_16k-common/
└── thuduj12/
    └── fst_itn_zh/
```

### 5.4 热词文件（可选）

个人录音服务支持热词：服务端通过 `--hotword <file>` 指定一个**每行「词 权重」**的文本文件，
以只读方式挂进容器：

```
/opt/hotwords/hotwords.txt     # 每行「词 权重」，例如：某个专业术语 20
```

对应 compose 挂载与参数：

```yaml
volumes:
  - ${ASR_HOTWORDS_DIR:-/opt/hotwords}:/workspace/hotwords:ro
command:
  - --hotword
  - /workspace/hotwords/hotwords.txt
  - --fst-inc-wts
  - "40"
```

客户端首帧还可以带**会话级**热词（按连接生效，与服务端全局热词合并）。

---

## 6. 编排骨架（compose / nginx / spk 服务端）

> 以下都是**骨架**，需要按你的环境改造后使用（镜像源、模型目录、端口、资源上限）。
> 仓库不附带这些文件，请自行保存到本地。

### 6.1 compose 骨架

```yaml
name: dsh-asr

services:
  # ------------------------------------------------------------------
  # asr：个人录音。FunASR 官方 C++ 运行时（2pass：实时增量 + 句尾定稿）
  # ------------------------------------------------------------------
  asr:
    image: funasr/funasr-runtime-sdk-online-cpu:0.1.13   # 或 registry.cn-hangzhou.aliyuncs.com/funasr_repo/funasr:funasr-runtime-sdk-online-cpu-0.1.13
    container_name: dshkb-asr
    restart: unless-stopped
    init: true
    mem_limit: 8g
    memswap_limit: 8g
    shm_size: "2gb"
    environment:
      TZ: "Asia/Shanghai"
      LANG: "C.UTF-8"
      LC_ALL: "C.UTF-8"
    volumes:
      - ${ASR_MODELS_DIR:-/opt/models}:/workspace/models
      - ${ASR_HOTWORDS_DIR:-/opt/hotwords}:/workspace/hotwords:ro
    command:
      - bash
      - -c
      - |
        cd /workspace/FunASR/runtime/websocket/build/bin
        exec ./funasr-wss-server-2pass \
          --download-model-dir /workspace/models \
          --model-dir        damo/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-onnx \
          --online-model-dir damo/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-online-onnx \
          --vad-dir          damo/speech_fsmn_vad_zh-cn-16k-common-onnx \
          --punc-dir         damo/punc_ct-transformer_zh-cn-common-vad_realtime-vocab272727-onnx \
          --lm-dir           damo/speech_ngram_lm_zh-cn-ai-wesp-fst \
          --itn-dir          thuduj12/fst_itn_zh \
          --hotword          /workspace/hotwords/hotwords.txt \
          --fst-inc-wts      40 \
          --decoder-thread-num 4 \
          --port 10095 --certfile 0
    ports:
      - "${DSHKB_ASR_PORT:-10096}:10095"
    networks:
      - dshkb-net
    healthcheck:
      # 276F = 0x276F = 10095，监听态 0A
      test: [ "CMD-SHELL", "grep -qE ':276F [0-9A-F]+:0000 0A' /proc/net/tcp /proc/net/tcp6" ]
      interval: 15s
      timeout: 5s
      retries: 5
      start_period: 90s

  # ------------------------------------------------------------------
  # asr-spk：会议录音，说话人分离。需要 --profile spk
  # ------------------------------------------------------------------
  asr-spk:
    build:
      context: .
      dockerfile: Dockerfile.asr-spk
    image: dshkb-asr-spk:1.0.0
    container_name: dshkb-asr-spk
    restart: unless-stopped
    init: true
    profiles: [ "spk" ]
    mem_limit: 8g
    memswap_limit: 8g
    shm_size: "2gb"
    environment:
      TZ: "Asia/Shanghai"
      LANG: "C.UTF-8"
      LC_ALL: "C.UTF-8"
      PORT: "10095"
      HOST: "0.0.0.0"
      # 全部模型来自宿主机挂载目录，禁止联网下载
      MODELSCOPE_CACHE: "/workspace/models"
      ASR_SPK_MODEL: "/workspace/models/iic/speech_paraformer-large-vad-punc-spk_asr_nat-zh-cn"
      ASR_VAD_MODEL: "/workspace/models/iic/speech_fsmn_vad_zh-cn-16k-common-pytorch"
      ASR_PUNC_MODEL: "/workspace/models/iic/punc_ct-transformer_zh-cn-common-vocab272727-pytorch"
      ASR_SPK_CAMP_MODEL: "/workspace/models/iic/speech_campplus_sv_zh-cn_16k-common"
      ASR_DEVICE: "cpu"
      ASR_LOG_LEVEL: "INFO"
      OMP_NUM_THREADS: "4"
      MKL_NUM_THREADS: "4"
    volumes:
      - ${ASR_MODELS_DIR:-/opt/models}:/workspace/models
    ports:
      - "${DSHKB_ASR_SPK_PORT:-10097}:10095"
    networks:
      - dshkb-net
    healthcheck:
      test: [ "CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:10095/health', timeout=5)" ]
      interval: 15s
      timeout: 10s
      retries: 5
      start_period: 180s      # 模型加载 10-30s，给足启动窗口

  # ------------------------------------------------------------------
  # asr-gateway：nginx 单端口分流。需要 --profile gw
  # ------------------------------------------------------------------
  asr-gateway:
    image: nginx:1.27-alpine
    container_name: dshkb-asr-gw
    restart: unless-stopped
    profiles: [ "gw" ]
    depends_on:
      - asr
    volumes:
      - ./nginx/dsh-asr.conf:/etc/nginx/conf.d/default.conf:ro
    ports:
      - "${DSHKB_ASR_GW_PORT:-10098}:80"
    networks:
      - dshkb-net
    healthcheck:
      test: [ "CMD-SHELL", "wget -q -O /dev/null http://127.0.0.1/health || exit 1" ]
      interval: 15s
      timeout: 5s
      retries: 5
      start_period: 10s

networks:
  dshkb-net:
    name: dshkb-net
    driver: bridge
```

### 6.2 nginx 配置骨架

挂载到 `/etc/nginx/conf.d/default.conf`：

```nginx
server {
    listen 80;
    server_name _;

    # Docker 内嵌 DNS（用户自定义 bridge 网络下固定为 127.0.0.11）
    resolver 127.0.0.11 valid=30s ipv6=off;
    resolver_timeout 5s;

    # 个人录音 -> asr:10095（静态 upstream，asr 一定会启动）
    location /personal {
        proxy_pass http://asr:10095/;        # 末尾 "/" 把 /personal 前缀替换成 "/"

        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        # 音频是流式长连接：关掉缓冲，避免增量结果被攒住才吐
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_cache off;

        # 默认 60s 超时会掐断长连接，这里放宽
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
        proxy_connect_timeout 10s;
    }

    # 会议录音 -> asr-spk:10095
    # 用变量 + 运行期解析：spk 没启动只会让 /meeting 返回 502，不会让 nginx 起不来
    location /meeting {
        set $spk_upstream "asr-spk:10095";
        rewrite ^/meeting/?(.*)$ /$1 break;
        proxy_pass http://$spk_upstream;

        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

        proxy_buffering off;
        proxy_request_buffering off;
        proxy_cache off;

        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
        proxy_connect_timeout 10s;
    }

    # 健康检查（供 compose healthcheck 使用）
    location = /health {
        access_log off;
        default_type text/plain;
        return 200 "ok\n";
    }

    # 其余路径一律 404，避免把网关当成通用反代
    location / {
        default_type text/plain;
        return 404 "not found\n";
    }
}
```

> FunASR 服务端接受**任意 URL 路径**，所以 nginx 剥不剥前缀都能连上；
> 上面的写法统一把 `/personal`、`/meeting` 前缀去掉，让后端看到的路径保持干净。

### 6.3 asr-spk 服务端契约

`asr-spk` 不是一个现成的公开镜像，需要你自己提供（可以照 §附录 A 的参考实现，或用等价实现）。
它必须满足以下契约：

| 项 | 契约 |
| --- | --- |
| 协议 | WebSocket，路径随意（`/`、`/meeting` 都能连），方便 nginx 按路径分流 |
| 监听 | 由 `HOST` / `PORT` 环境变量指定（示例里是 `0.0.0.0:10095`） |
| 健康检查 | 同一端口上用普通 HTTP `GET /health` 返回 `200 ok` |
| 模型 | 从 `ASR_SPK_MODEL` / `ASR_VAD_MODEL` / `ASR_PUNC_MODEL` / `ASR_SPK_CAMP_MODEL` 指定的目录加载 |
| 设备 | `ASR_DEVICE`（`cpu` / `cuda`），`ASR_LOG_LEVEL` 控制日志级别 |
| 音频上限 | `ASR_MAX_AUDIO_SECONDS`（默认 4 小时），超限截断 |
| 并发 | CPU 推理重，内部应串行化（同一时刻只跑一段音频），多客户端排队 |
| 内存 | 音频整体缓存在内存：16 kHz int16 ≈ 32 KB/s，1 小时 ≈ 115 MB |
| 模型加载 | 启动时加载一次，需 10-30 s，加载完成前端口不通（compose `start_period` 已放宽） |

对应的 Dockerfile 骨架：

```dockerfile
FROM python:3.11-slim

# ca-certificates: pip/https；tzdata: 时区；libgomp1: torch/torchaudio 的 OpenMP 运行时
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates tzdata libgomp1 \
    && rm -rf /var/lib/apt/lists/*

ENV PIP_NO_CACHE_DIR=1 \
    PYTHONUNBUFFERED=1 \
    OMP_NUM_THREADS=4 \
    MKL_NUM_THREADS=4 \
    MODELSCOPE_CACHE=/workspace/models

# torch/torchaudio 用 CPU 版（PyPI 的 aarch64 轮子本身就是 CPU 版）
RUN pip install --no-cache-dir \
        torch==2.6.0 torchaudio==2.6.0 funasr==1.0.27 modelscope websockets numpy

RUN groupadd -g 1000 asr \
    && useradd -u 1000 -g 1000 -M -d /home/asr -s /sbin/nologin asr \
    && mkdir -p /app /workspace/models \
    && chown -R 1000:1000 /app /workspace

WORKDIR /app
COPY asr_spk_server.py /app/asr_spk_server.py   # ← 你自备的服务端实现

USER asr
EXPOSE 10095
ENV PORT=10095 HOST=0.0.0.0 ASR_DEVICE=cpu ASR_LOG_LEVEL=INFO

CMD ["python", "/app/asr_spk_server.py"]
```

> 如果你的环境访问 Docker Hub 受限，可把基础镜像换成私有仓库里的同名镜像
> （例如 `<your-registry>/library/python:3.11-slim`），并在镜像名后用平台后缀区分架构
> （如 `-arm`）。nginx、FunASR 运行时同理。

---

## 7. WebSocket 协议

插件的 WS 客户端行为在个人服务和会议服务之间**完全一致**，客户端代码不用区分。

### 7.1 客户端 → 服务端

**第 1 步：先发一帧文本 JSON（不是二进制）**

```json
{"mode":"2pass","wav_name":"x","is_speaking":true,"wav_format":"pcm",
 "chunk_size":[5,10,5],"itn":true,"audio_fs":16000}
```

| 字段 | 说明 |
| --- | --- |
| `mode` | `2pass`（推荐：实时增量 + 句尾定稿）/ `online` / `offline` |
| `wav_name` | 会话标识，随便填 |
| `wav_format` | `pcm` |
| `chunk_size` | **不能省**。C++ 服务端缺省会导致音频不解码 |
| `audio_fs` | 固定 `16000` |
| `itn` | 是否做 ITN（数字规整） |
| `hotwords` | 可选，**字符串化**的 JSON，例如 `"{\"<你的热词>\":20}"` |

**第 2 步：持续发二进制帧** —— 16 kHz、单声道、int16 PCM。
服务端内部按 50 ms（1600 字节）切块推理，客户端分片大小只是建议值。

**第 3 步：结束帧** —— 发一帧文本 JSON：

```json
{"is_speaking":false}
```

（服务端源码也接受 `is_finished:true` / `is_end:true`。）

### 7.2 服务端 → 客户端

| 帧 | 含义 |
| --- | --- |
| `{"mode":"2pass-online","text":"...","is_final":false}` | 实时增量。**会议服务这里只会回一帧 `text` 为空的占位帧** |
| `{"mode":"2pass-offline","text":"全文","is_final":true}` | 定稿。会议服务额外带 `spk_info` |

> ⚠️ 渲染策略：`2pass-offline` 是纠错定稿，**必须覆盖**同 index 的 `2pass-online` 增量，否则会重复字。

会议服务的定稿帧示例：

```json
{"mode":"2pass-offline","text":"全文","is_final":true,
 "spk_info":[{"spk":0,"text":"第一句","start":0,"end":1230},
             {"spk":1,"text":"第二句","start":1230,"end":2600}],
 "timestamp":[[0,1230],[1230,2600]],
 "stamp_sents":[{"text_seg":"第一句","punc":"，","start":0,"end":1230}]}
```

- `spk` 是 **0 基**的说话人编号；
- `start` / `end` 单位是**毫秒**。

### 7.3 spk 服务的三个行为特性

1. **离线模型，只在结束帧后一次性返回全文。**
   过程中只有一帧 `text` 为空的 `2pass-online` 占位帧 —— 这是**预期行为**，不是卡死。
   客户端必须能接受「一段时间没有增量、最后一次性出全文」的交互模式。
2. **CPU 推理慢，且内部串行化。**
   识别耗时大致与音频长度线性相关（纯 CPU 上一小时的会议可能要几分钟）；
   服务端用一把锁把推理串行化，多个客户端会排队。
3. **模型加载 10-30 s。**
   加载完成后才开始监听端口，这期间 `/health` 不通（compose 的 `start_period` 已放宽到 180 s）。

---

## 8. 插件侧要填什么

### 8.1 地址对照表

| 场景 | 形态 A / B | 形态 C（网关） |
| --- | --- | --- |
| 个人录音 | `ws://<host>:10096` | `ws://<host>:10098/personal` |
| 会议录音（说话人分离） | `ws://<host>:10097` | `ws://<host>:10098/meeting` |

- `<host>` = 部署了这些容器的机器地址。如果 DSH 与识别服务同机，填 `127.0.0.1`。
- 设置页里的地址字段支持 `http://` → `ws://`、`https://` → `wss://` 自动转换。
- 有网关时建议用 `wss://`，TLS 终结放在网关上。

### 8.2 两张独立卡片

插件设置页里，「语音识别」与「会议识别（说话人分离）」是**两张互不影响**的卡片，
各自有独立的启用开关、地址、令牌、热词和自检按钮：

| 卡片 | 关键字段 | 对应后端 |
| --- | --- | --- |
| **语音识别** | 启用语音识别 / 服务地址 / 访问令牌 / 识别模式 / 热词 / 识别语言 | `asr`（或网关 `/personal`） |
| **会议识别（说话人分离）** | 启用会议识别 / 会议识别服务地址 / 会议识别访问令牌 / 会议识别热词 / 语言 | `asr-spk`（或网关 `/meeting`） |

要点：

- 想在录音面板里看到「会议录音」这个版本，**必须先打开「会议识别」的启用开关**；
- 只填了「语音识别」的地址，会议录音版本不会出现；
- 只填了「会议识别」的地址，个人录音版本仍然可用（只是没填就不可用）。

### 8.3 会议录音版本会用两条连接

会议录音在插件侧是**双连接**：

- **主连接** → 说话人分离服务：录音期间静默，停止后整段解码，返回带 `spk_info` 的定稿；
- **副连接** → 个人实时服务：只用来出实时字幕预览，停止后被主连接的结果覆盖。

因此：

- **想看会议实时字幕，个人实时服务（`asr`）也要起着**；
- 个人实时服务没配置或连不上时，会议录音会**自动降级**为「停止后统一转写」，不会阻塞会议。

停止等待时间也不同：个人录音约 15 s，会议录音放宽到 120 s（离线模型在 CPU 上整段解码）。

### 8.4 先用自检按钮确认链路

设置页每张卡片都有「自检识别服务」按钮，会一次把 **插件设置 → 宿主到识别服务的连接 → 浏览器麦克风** 三段都测一遍：

- 「识别服务」：已开启 / 未开启、地址、连接正常 / 失败（失败时括号里是宿主的原始原因）；
- 「麦克风」：浏览器是否提供 `getUserMedia`；
- 「音频引擎」：是否有 `AudioContext`；
- 「采集接口」：是否有 `createScriptProcessor`。

> 改了插件侧的宿主端代码后，**必须在插件管理器里重载插件（或重启 DSH）**，
> 宿主半的模块是加载期快照，不会热更新；浏览器半是热更新的。

---

## 9. 离线 / 内网环境搬运

### 9.1 镜像

在**有网机器**上导出：

```bash
docker pull funasr/funasr-runtime-sdk-online-cpu:0.1.13
docker pull nginx:1.27-alpine
docker pull python:3.11-slim

# asr-spk 镜像先在有网机器上构建好
docker build -f Dockerfile.asr-spk -t dshkb-asr-spk:1.0.0 .

docker save -o funasr-runtime.tar funasr/funasr-runtime-sdk-online-cpu:0.1.13
docker save -o nginx.tar           nginx:1.27-alpine
docker save -o python-slim.tar     python:3.11-slim
docker save -o dshkb-asr-spk.tar   dshkb-asr-spk:1.0.0
```

在**离线机器**上导入：

```bash
docker load -i funasr-runtime.tar
docker load -i nginx.tar
docker load -i python-slim.tar
docker load -i dshkb-asr-spk.tar
```

> 注意架构：目标机器是 arm64 就导出 arm64 镜像（`docker save` 会把当前平台的镜像存下来，
> 跨架构需要用 `--platform` 或在对应架构的机器上构建）。

### 9.2 模型（**必须**）

离线机器上必须**事先存在**宿主机模型目录（例如 `/opt/models`），且内容与 §5 一致。
两个后端都是**从宿主机目录挂载**读取模型，不会联网下载：

- `asr` 通过 `--download-model-dir /workspace/models` 挂载；
- `asr-spk` 通过 `ASR_*_MODEL` 环境变量指向 `/workspace/models/iic/...`。

模型目录缺失时，C++ 运行时和 Python 服务都会启动失败（Python 侧会明确报「模型目录不存在」）。

### 9.3 pip 依赖（离线现场构建 asr-spk 时）

如果不能在有网机器上构建好 `asr-spk` 镜像、只能到现场构建，就把 wheel 一起带过去：

```bash
# 在有网机器上按目标平台下载（含源码包 sdist）
python3 -m pip download -d wheels \
    --platform manylinux2014_aarch64 --python-version 311 \
    --implementation cp --only-binary=:all: \
    torch==2.6.0 torchaudio==2.6.0 funasr==1.0.27 modelscope websockets numpy

# 把 wheels/ 拷到构建上下文，把 Dockerfile 里的 pip install 换成：
#   RUN pip install --no-index --find-links=/wheels \
#       torch==2.6.0 torchaudio==2.6.0 funasr==1.0.27 modelscope websockets numpy
```

注意 `torch` / `torchaudio` 一定要用 **CPU 版**（PyPI 的 aarch64 轮子本身就是 CPU 版）。

---

## 10. 常见问题

**Q1：起服务报端口被占用 / 连不上？**
容器内统一监听 10095，宿主机映射到 10096（个人）、10097（会议 spk）、10098（网关）。
如果这三个宿主机端口被占，改环境变量 `DSHKB_ASR_PORT` / `DSHKB_ASR_SPK_PORT` / `DSHKB_ASR_GW_PORT` 即可。

**Q2：会议录音 spk 为什么「一直没有结果」？**
`asr-spk` 用的是**离线**模型（pytorch 长音频 paraformer + campplus 声纹）：
只有收到结束帧 `{"is_speaking":false}` 之后才会一次性返回全文 + 分句分说话人。
过程中只会有一帧 `text` 为空的 `2pass-online` 占位帧，这是**预期行为**，不是卡死。
不要因为没有增量就重连。

**Q3：会议识别很慢？**
CPU 推理本来就慢，而且 `asr-spk` 内部用锁把推理串行化（同一时刻只跑一段音频），多个客户端会排队。
识别耗时大致与音频长度线性相关。模型加载还有 10-30 s 的启动窗口（这期间 `/health` 不通）。

**Q4：nginx 起来就报 `host not found in upstream "asr-spk"`？**
说明你的 nginx 配置里 `/meeting` 用了**静态 upstream**。请改成 §3.1 的「变量 + `resolver`」写法，
让域名在**请求时**解析：这样 `asr-spk` 没启动只会让 `/meeting` 返回 502，不会让 nginx 起不来，
事后启动 `asr-spk` 也不需要重启 nginx。

**Q5：`/meeting` 返回 502？**
`asr-spk` 容器没起来（没加 `--profile spk`），或者还在加载模型 / 处于 unhealthy。
用 `docker compose -f asr.yml --profile spk ps` 看状态，`docker logs dshkb-asr-spk` 看加载日志。

**Q6：报「模型目录不存在」？**
宿主机模型目录没挂上，或 `iic/` 下四个模型目录不全。检查 compose 里的挂载路径，
以及 `ASR_*_MODEL` 环境变量指向的目录是否存在。
另外注意：容器内还要往 `/workspace/models` 写缓存，如果挂载目录对非 root 用户（容器内 uid 1000）
不可写会出现告警，必要时把模型指向容器内可写路径，或调整 Dockerfile 的 `APP_UID/APP_GID`
与宿主机目录属主保持一致。

**Q7：WS 连上后立刻断开？**
检查客户端**第一帧是不是文本 JSON**（不是二进制）、有没有带 `chunk_size`、
`audio_fs` 是不是 16000。`asr-spk` 接受任意 URL 路径，`ws://<host>:10097` 和
`ws://<host>:10097/meeting` 都能连。

**Q8：热词在会议录音里不生效？**
热词是 C++ 运行时通过 `--hotword <file> --fst-inc-wts 40` 实现的；
Python 离线模型对热词支持有限（服务端会接收并记录 hotwords，但不一定生效）。
需要热词优先用个人录音服务。

**Q9：插件里填了地址，麦克风按钮还是没出现？**
「语音识别」/「会议识别」的**启用开关**没打开；或者宿主端刚改过代码但没重载插件
（宿主半是加载期快照，需要在插件管理器里重载插件或重启 DSH）。
用卡片上的「自检识别服务」按钮一次定位到具体环节。

**Q10：会议录音没有实时字幕？**
会议版本的实时字幕来自**个人实时服务**的副连接。如果没配「语音识别」卡片的服务地址，
或该地址连不上，会自动降级为「停止后统一转写」（不影响定稿与说话人分离）。

**Q11：识别服务没有鉴权，能不能直接暴露公网？**
**不能。** FunASR 官方运行时没有任何鉴权（不校验 token / header / 签名），
`on_open` 直接开会话。正确做法是：

- ASR 只监听内网 / `127.0.0.1`；
- 对外入口由你自己的网关收口（TLS 终结 + 令牌/JWT 校验 + 限流 + 连接数上限），
  并且**WebSocket upgrade 必须放行、idle timeout ≥ 300 s**，否则 2pass 长连接会被默认 60 s idle 掐断；
- 或者把 DSH 的 web 服务也部署到与 ASR 同机 / 同网段。

---

## 11. 验收清单

```bash
# 1) compose 语法
docker compose -f asr.yml --profile spk --profile gw config > /dev/null && echo "compose OK"

# 2) 容器状态（asr 应 healthy，asr-spk 加载模型后 healthy）
docker compose -f asr.yml --profile spk --profile gw ps

# 3) 网关健康检查
curl -fsS http://<host>:10098/health

# 4) spk 服务健康检查（直接打容器映射端口）
curl -fsS http://<host>:10097/health
```

逐条确认：

- [ ] `asr` 容器 healthy（`/proc/net/tcp` 里能查到 10095 在监听）；
- [ ] `asr-spk` 容器 healthy（日志里出现「模型加载完成」）；
- [ ] `asr-gateway` 容器 healthy；
- [ ] 插件设置页「语音识别」填 `ws://<host>:10096`（或网关 `/personal`），自检通过，能录出实时字幕；
- [ ] 插件设置页「会议识别（说话人分离）」填 `ws://<host>:10097`（或网关 `/meeting`），自检通过；
- [ ] 录一段个人音频：能看到 `2pass-online` 增量，停止后拿到 `2pass-offline` 定稿；
- [ ] 录一段多人会议音频：停止后拿到带 `spk_info` 的定稿，说话人编号从 0 开始，时间戳单位是毫秒。

---

## 附录 A：asr-spk 服务端参考实现

下面是一份**最小可用**的会议说话人分离 WebSocket 服务端，协议与 FunASR 官方 C++ 运行时的
2pass 客户端兼容。你可以直接用，也可以按自己的需要改造（换成自己的调度、鉴权、落库逻辑等）。

保存为 `asr_spk_server.py`，与 §6.3 的 Dockerfile 骨架一起构建：

```bash
docker build -f Dockerfile.asr-spk -t dshkb-asr-spk:1.0.0 .
```

```python
#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""会议说话人分离（spk）WebSocket 识别服务 —— 最小参考实现。

客户端 -> 服务端：
  1) 首帧为文本 JSON：
     {"mode":"2pass","wav_name":"x","is_speaking":true,"wav_format":"pcm",
      "chunk_size":[5,10,5],"itn":true,"audio_fs":16000}
  2) 之后为二进制帧：16 kHz 单声道 int16 PCM。
  3) 结束帧：文本 JSON {"is_speaking":false}（也接受 is_finished:true / is_end:true）。

服务端 -> 客户端：
  * 收到配置帧后立刻回一帧占位：{"mode":"2pass-online","text":"","is_final":false}
  * 推理完成后回一帧定稿：
    {"mode":"2pass-offline","text":"全文","is_final":true,
     "spk_info":[{"spk":0,"text":"句子","start":0,"end":1230}],
     "timestamp":[[0,1230]],
     "stamp_sents":[{"text_seg":"句子","punc":"，","start":0,"end":1230}]}
  * 随后主动关闭连接。

健康检查：GET /health -> 200 "ok"（与 WebSocket 共用同一端口）。
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
import tempfile
import time
import wave
from typing import Any, Dict, List, Optional

import numpy as np
import websockets

LOG = logging.getLogger("asr-spk")

#: FunASR 全部模型都是 16 kHz
TARGET_FS = 16000

#: 单次会话允许的最大音频时长（秒），防止内存被拖爆
DEFAULT_MAX_AUDIO_SECONDS = 4 * 60 * 60

#: 模型目录默认值（compose 里用同名环境变量覆盖）
DEFAULT_MODEL_DIRS = {
    "ASR_SPK_MODEL": "/workspace/models/iic/speech_paraformer-large-vad-punc-spk_asr_nat-zh-cn",
    "ASR_VAD_MODEL": "/workspace/models/iic/speech_fsmn_vad_zh-cn-16k-common-pytorch",
    "ASR_PUNC_MODEL": "/workspace/models/iic/punc_ct-transformer_zh-cn-common-vocab272727-pytorch",
    "ASR_SPK_CAMP_MODEL": "/workspace/models/iic/speech_campplus_sv_zh-cn_16k-common",
}

#: 模块级单例：启动时加载一次，之后所有会话复用
_MODEL: Any = None

#: 串行化推理（CPU 推理很重，不能并发）
_INFER_LOCK: Optional[asyncio.Lock] = None


def _env(name: str, default: str) -> str:
    value = os.environ.get(name)
    return value if value else default


def _env_int(name: str, default: int) -> int:
    try:
        return int(_env(name, str(default)))
    except (TypeError, ValueError):
        return default


def load_model() -> Any:
    """加载 AutoModel（模块级单例），必须在开始监听端口之前调用。"""
    global _MODEL
    if _MODEL is not None:
        return _MODEL

    from funasr import AutoModel  # 重量级导入，放在函数里避免模块级副作用

    paths = {key: _env(key, value) for key, value in DEFAULT_MODEL_DIRS.items()}
    for label, path in paths.items():
        if not os.path.isdir(path):
            raise RuntimeError(f"模型目录不存在：{label}={path}（检查宿主机模型目录挂载）")

    kwargs: Dict[str, Any] = {
        "model": paths["ASR_SPK_MODEL"],
        "vad_model": paths["ASR_VAD_MODEL"],
        "punc_model": paths["ASR_PUNC_MODEL"],
        "spk_model": paths["ASR_SPK_CAMP_MODEL"],
        "device": _env("ASR_DEVICE", "cpu"),
    }

    started = time.time()
    LOG.info("正在加载 FunASR 模型（device=%s），首次加载约需 10-30 秒 ...", kwargs["device"])
    try:
        model = AutoModel(**kwargs, disable_update=True, disable_pbar=True)
    except TypeError:
        # 老版本 funasr 不认识 disable_update / disable_pbar，去掉再试
        model = AutoModel(**kwargs)
    LOG.info("模型加载完成，耗时 %.1f 秒", time.time() - started)

    _MODEL = model
    return model


def resample_to_target(pcm: bytes, src_fs: int) -> bytes:
    """把 int16 PCM 线性重采样到 16 kHz（客户端一般就是 16 kHz，这条路径很少触发）。"""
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
    return np.clip(resampled, -32768, 32767).astype(np.int16).tobytes()


def write_wav(pcm: bytes, sample_rate: int, path: str) -> None:
    """把 int16 单声道 PCM 写成 wav 临时文件。"""
    with wave.open(path, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(pcm)


class Session:
    """一次 WS 连接对应的音频会话。"""

    def __init__(self, max_seconds: int) -> None:
        self.pcm = bytearray()
        self.audio_fs = TARGET_FS
        self.mode = "2pass"
        self.hotwords = ""
        self.configured = False
        self.max_bytes = max_seconds * TARGET_FS * 2

    def apply_config(self, payload: Dict[str, Any]) -> None:
        self.mode = str(payload.get("mode") or self.mode)
        fs = payload.get("audio_fs")
        if isinstance(fs, (int, float)) and int(fs) > 0:
            self.audio_fs = int(fs)
        hotwords = payload.get("hotwords")
        if hotwords:
            self.hotwords = hotwords if isinstance(hotwords, str) else json.dumps(hotwords, ensure_ascii=False)
        self.configured = True

    def append_audio(self, chunk: bytes) -> None:
        if len(self.pcm) + len(chunk) > self.max_bytes:
            room = max(0, self.max_bytes - len(self.pcm))
            self.pcm.extend(chunk[:room])
            LOG.warning("音频超过上限 %d 秒，已截断", len(self.pcm) // (TARGET_FS * 2))
            return
        self.pcm.extend(chunk)

    @property
    def seconds(self) -> float:
        return len(self.pcm) / float(TARGET_FS * 2)


def is_end_frame(payload: Dict[str, Any]) -> bool:
    """判断是不是结束帧。"""
    if payload.get("is_speaking") is False:
        return True
    if payload.get("is_finished") is True:
        return True
    if payload.get("is_end") is True:
        return True
    return False


def safe_json(text: str) -> Optional[Dict[str, Any]]:
    """解析文本 JSON；解析失败返回 None（忽略即可）。"""
    try:
        data = json.loads(text)
    except (TypeError, ValueError):
        LOG.warning("收到无法解析的文本帧，已忽略")
        return None
    return data if isinstance(data, dict) else None


def generate(model: Any, wav_path: str, hotwords: str) -> List[Dict[str, Any]]:
    """调用 AutoModel.generate（不同 funasr 版本的参数略有差异，逐级降级）。"""
    extra: Dict[str, Any] = {}
    if hotwords:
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
    """把 funasr 的返回结果组装成 2pass-offline 定稿帧。"""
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

    for sentence in first.get("sentence_info") or []:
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
        payload["spk_info"].append({"spk": spk, "text": text, "start": start, "end": end})
        payload["stamp_sents"].append({
            "text_seg": text,
            "punc": sentence.get("punc", ""),
            "start": start,
            "end": end,
        })
        payload["timestamp"].append([start, end])

    return payload


def process_request(*args: Any, **kwargs: Any) -> Any:
    """处理普通 HTTP 请求（健康检查）。

    兼容 websockets 新旧两套 API：
      * websockets >= 14：process_request(connection, request)
      * websockets <  14：process_request(path, request_headers)
    """
    connection = None
    path = ""
    if len(args) >= 2:
        if hasattr(args[1], "path"):
            connection = args[0]
            path = args[1].path or ""
        else:
            path = str(args[0])
    elif args:
        path = str(args[0])

    route = path.split("?", 1)[0].rstrip("/") or "/"
    if route != "/health":
        return None

    if connection is not None:
        return connection.respond(200, "ok")
    return (200, [("Content-Type", "text/plain; charset=utf-8")], b"ok")


async def handle_client(websocket: Any, path: Optional[str] = None) -> None:
    """一次 WS 会话：收配置帧 → 收 PCM → 结束帧 → 推理 → 回定稿 → 关闭。"""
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
                LOG.info("收到配置帧：mode=%s audio_fs=%s hotwords=%s",
                         session.mode, session.audio_fs, session.hotwords or "(无)")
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

    tmp_dir = tempfile.mkdtemp(prefix="asr-spk-")
    wav_path = os.path.join(tmp_dir, "audio.wav")
    try:
        pcm = resample_to_target(bytes(session.pcm), session.audio_fs)
        write_wav(pcm, TARGET_FS, wav_path)

        model = _MODEL if _MODEL is not None else load_model()

        LOG.info("开始推理（音频 %.1f 秒，CPU 推理较慢，请耐心等待）", len(pcm) / float(TARGET_FS * 2))
        started = time.time()
        assert _INFER_LOCK is not None
        async with _INFER_LOCK:  # 串行化推理，避免多个会话同时压垮 CPU
            result = await asyncio.to_thread(generate, model, wav_path, session.hotwords)
        LOG.info("推理完成，耗时 %.1f 秒", time.time() - started)

        payload = build_result(result)
        LOG.info("识别完成：%d 个句子，%d 个说话人",
                 len(payload["spk_info"]), len({s["spk"] for s in payload["spk_info"]}))
        await websocket.send(json.dumps(payload, ensure_ascii=False))
    except Exception:
        LOG.exception("推理阶段出错")
        try:
            await websocket.send(json.dumps({
                "mode": "2pass-offline",
                "text": "",
                "is_final": True,
                "error": "inference failed",
            }, ensure_ascii=False))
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
        max_size=None,        # 音频帧不限制大小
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
    raise SystemExit(main())
```

---

## 参考

- FunASR 实时服务协议：<https://github.com/modelscope/FunASR/blob/main/runtime/docs/websocket_protocol_zh.md>
- 部署与参数：<https://github.com/modelscope/FunASR/blob/main/runtime/docs/SDK_advanced_guide_online_zh.md>
- 性能与客户端：<https://github.com/modelscope/FunASR/blob/main/runtime/docs/SDK_tutorial_online_zh.md>
- 服务端源码（鉴权/端口/会话）：<https://github.com/modelscope/FunASR/blob/main/runtime/websocket/bin/funasr-wss-server-2pass.cpp>
- 插件侧的录音链路与设置项说明：[VOICE-MEETING.zh.md](./VOICE-MEETING.zh.md)
