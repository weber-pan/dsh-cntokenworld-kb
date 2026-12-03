# 语音识别（ASR）服务部署说明

本目录是 **DSH 插件「语音识别服务」** 的部署资产，包含：

| 文件 | 作用 |
| --- | --- |
| `dsh-cntokenworld-kb.yml` | 本项目专属 compose：`asr`（个人）、`asr-spk`（会议 spk）、`asr-gateway`（nginx 单端口） |
| `nginx/dsh-asr.conf` | nginx 分流配置：`/personal` → 个人 asr，`/meeting` → 会议 asr-spk |
| `Dockerfile.asr-spk.arm` | asr-spk 服务镜像（Python FunASR，arm64） |
| `asr_spk_server.py` | asr-spk 的 WebSocket 服务端（协议兼容 FunASR 2pass 客户端） |
| `README-asr.md` | 本说明 |

最终部署位置：`/Users/weber/worksapce/fs2y-mem/docker/dsh-cntokenworld-kb.yml`
（把 `dsh-cntokenworld-kb.yml`、`Dockerfile.asr-spk.arm`、`nginx/`、`asr_spk_server.py`
一起拷到 `fs2y-mem/docker/` 下即可；compose 内所有宿主机数据路径都是绝对路径）。

---

## 1. 三种部署形态

### 形态 A：只跑个人录音（最小形态）

个人录音用现役那套 C++ FunASR 2pass 运行时，参数照抄 `fs2y-mem/docker/docker-compose.yml`
里的 `asr` 服务，只是把宿主机端口从 10095 挪到 **10096**（10095 已被现役 `asr` 容器占用）。

```bash
cd /Users/weber/worksapce/fs2y-mem/docker
docker compose -f dsh-cntokenworld-kb.yml up -d
```

- 只有 `asr` 一个容器：`dshkb-asr`
- 插件侧地址：`ws://<host>:10096`
- 特点：实时增量（`2pass-online`）+ 结束帧定稿（`2pass-offline`），带热词（fst-inc-wts 40）与标点

### 形态 B：加会议录音 spk 服务

FunASR C++ 运行时**不支持** spk（没有命令行开关，onnx 版 spk 模型在 ModelScope 也不存在），
所以会议录音用 Python FunASR 另起一个服务（`asr-spk`，宿主机端口 **10097**）。

```bash
cd /Users/weber/worksapce/fs2y-mem/docker
docker compose -f dsh-cntokenworld-kb.yml --profile spk up -d
```

- 容器：`dshkb-asr` + `dshkb-asr-spk`
- 插件侧地址：会议 `ws://<host>:10097`，个人 `ws://<host>:10096`
- `asr-spk` 第一次启动需要 **本地构建镜像**（`Dockerfile.asr-spk.arm`，基于私有仓库镜像
  `registry.webertl.top:33399/library/python:3.11-slim-arm`，因为本机 docker.io 不可达），
  构建完镜像就一直在本地，后续 `up -d` 不会再构建

### 形态 C：加 nginx 单端口（插件只填一个地址）

```bash
cd /Users/weber/worksapce/fs2y-mem/docker
docker compose -f dsh-cntokenworld-kb.yml --profile spk --profile gw up -d
```

- 容器：`dshkb-asr` + `dshkb-asr-spk` + `dshkb-asr-gw`（nginx）
- 插件侧地址：个人 `ws://<host>:10098/personal`，会议 `ws://<host>:10098/meeting`
- nginx 按路径分流：

```
/personal  ──►  asr:10095        （个人录音，C++ 2pass 实时）
/meeting   ──►  asr-spk:10095    （会议录音，Python spk）
```

> **只开 `--profile gw` 不开 `--profile spk` 也是允许的**：这时 nginx 照常启动，
> `/personal` 正常可用，`/meeting` 会返回 502（因为 `asr-spk` 容器不存在）。
> 这是 nginx 配置里 `/meeting` 用「变量 + 运行期 DNS 解析」的原因，
> 否则静态 upstream 会让 nginx 直接启动失败
> （`nginx: [emerg] host not found in upstream "asr-spk"`）。

---

## 2. 端口与路径对照表

| 用途 | 宿主机端口 | 容器内端口 | 服务名 | compose profile | WS 地址 |
| --- | --- | --- | --- | --- | --- |
| 现役 fs2y-mem 的 asr（**勿动**） | 10095 | 10095 | `asr` | — | `ws://<host>:10095` |
| 本项目 · 个人录音 | 10096 | 10095 | `dshkb-asr` | 默认 | `ws://<host>:10096` |
| 本项目 · 会议录音（spk） | 10097 | 10095 | `dshkb-asr-spk` | `spk` | `ws://<host>:10097` |
| 本项目 · nginx 单端口 | 10098 | 80 | `dshkb-asr-gw` | `gw` | `ws://<host>:10098/personal`、`ws://<host>:10098/meeting` |

端口可用环境变量覆盖：

```bash
DSHKB_ASR_PORT=10096 \
DSHKB_ASR_SPK_PORT=10097 \
DSHKB_ASR_GW_PORT=10098 \
docker compose -f dsh-cntokenworld-kb.yml --profile spk --profile gw up -d
```

| 路径 | 落到哪个后端 | 返回的帧 |
| --- | --- | --- |
| `ws://<host>:10096` | `asr:10095` | `2pass-online` 增量 + `2pass-offline` 定稿 |
| `ws://<host>:10097` | `asr-spk:10095` | 空 `2pass-online` 占位 + 结束时一次性 `2pass-offline`（含 `spk_info`） |
| `ws://<host>:10098/personal` | `asr:10095` | 同 10096 |
| `ws://<host>:10098/meeting` | `asr-spk:10095` | 同 10097 |

---

## 3. 插件侧要填的地址

插件里只需要两个地址（按录音类型二选一）：

- **个人录音**：`ws://127.0.0.1:10096`（形态 C 用 `ws://127.0.0.1:10098/personal`）
- **会议录音**：`ws://127.0.0.1:10097`（形态 C 用 `ws://127.0.0.1:10098/meeting`）

插件的 WS 客户端行为（两套后端完全一致，客户端代码不用区分）：

1. 连上以后先发一帧 **文本 JSON**：

   ```json
   {"mode":"2pass","wav_name":"x","is_speaking":true,"wav_format":"pcm",
    "chunk_size":[5,10,5],"itn":true,"audio_fs":16000}
   ```

   - `chunk_size` **不能省**，C++ 服务端缺省会不解码音频；
   - `hotwords` 可选，字符串化的 JSON，例如 `"{\"阿里巴巴\":20}"`；
   - `audio_fs` 固定 16000。

2. 然后持续发 **二进制帧**：16 kHz 单声道 int16 PCM。
3. 录完发一帧 **文本 JSON**：`{"is_speaking":false}`。
4. 读服务端回帧：
   - `{"mode":"2pass-online","text":"...","is_final":false}` —— 个人录音是实时增量；
     会议录音（spk）这里只会收到一帧 `text` 为空的占位帧；
   - `{"mode":"2pass-offline","text":"全文","is_final":true,...}` —— 定稿。
     会议录音额外带 `spk_info`：

     ```json
     {"mode":"2pass-offline","text":"全文","is_final":true,
      "spk_info":[{"spk":0,"text":"第一句","start":0,"end":1230},
                  {"spk":1,"text":"第二句","start":1230,"end":2600}],
      "timestamp":[[0,1230],[1230,2600]],
      "stamp_sents":[{"text_seg":"第一句","punc":"，","start":0,"end":1230}]}
     ```

   `spk` 是 **0 基** 的说话人编号，`start` / `end` 单位是 **毫秒**。

---

## 4. 离线服务器搬运步骤

### 4.1 镜像

有网机器（arm64）上：

```bash
docker pull registry.webertl.top:33399/funasr:funasr-runtime-sdk-online-cpu-0.1.13
docker pull registry.webertl.top:33399/library/nginx:1.30.6-arm
docker pull registry.webertl.top:33399/library/python:3.11-slim-arm

# asr-spk 镜像先在有网机器上构建好
cd deploy && docker build -f Dockerfile.asr-spk.arm -t dshkb-asr-spk:1.0.0 .

docker save -o funasr-runtime.tar registry.webertl.top:33399/funasr:funasr-runtime-sdk-online-cpu-0.1.13
docker save -o nginx-arm.tar     registry.webertl.top:33399/library/nginx:1.30.6-arm
docker save -o python-slim.tar   registry.webertl.top:33399/library/python:3.11-slim-arm
docker save -o dshkb-asr-spk.tar  dshkb-asr-spk:1.0.0
```

离线机器上：

```bash
docker load -i funasr-runtime.tar
docker load -i nginx-arm.tar
docker load -i python-slim.tar
docker load -i dshkb-asr-spk.tar
```

### 4.2 模型（**必须**）

离线机要有宿主机模型目录 `/Users/weber/worksapce/models`，包含：

- `damo/`（个人 asr 用：`speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-onnx`、
  `speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-online-onnx`、
  `speech_fsmn_vad_zh-cn-16k-common-onnx`、
  `punc_ct-transformer_zh-cn-common-vad_realtime-vocab272727-onnx`、
  `speech_ngram_lm_zh-cn-ai-wesp-fst`、`thuduj12/fst_itn_zh`）
- `iic/`（会议 spk 用：`speech_paraformer-large-vad-punc-spk_asr_nat-zh-cn`、
  `speech_fsmn_vad_zh-cn-16k-common-pytorch`、
  `punc_ct-transformer_zh-cn-common-vocab272727-pytorch`、
  `speech_campplus_sv_zh-cn_16k-common`）
- `thuduj12/`、`BAAI/`、`microsoft/`、`sentence-transformers/`（其他服务用）

热词文件：`/Users/weber/worksapce/fs2y-mem/hotwords/hotwords.txt`（每行「词 权重」），
以只读方式挂进容器。

### 4.3 pip 依赖（离线现场构建 asr-spk 时）

按 `Dockerfile.asr-spk.arm` 注释里的 `pip download` 做法，把 wheel 目录拷到构建上下文，
改用 `pip install --no-index --find-links=/wheels ...`。
注意 torch / torchaudio 一定要用 **CPU 版**（PyPI 的 aarch64 轮子本身就是 CPU 版）。

---

## 5. 常见问题

**Q1：起 `dshkb-asr` 报端口被占用 / 连不上 10095？**
10095 已经被现役 fs2y-mem 的 `asr` 容器占着。本项目的 `dshkb-asr` 容器内仍监听 10095，
宿主机映射到 **10096**，`asr-spk` 映射到 **10097**，网关 **10098**。
如果 10096/10097 也被占了，用 `DSHKB_ASR_PORT` / `DSHKB_ASR_SPK_PORT` / `DSHKB_ASR_GW_PORT` 换。

**Q2：会议录音 spk 为什么「一直没有结果」？**
`asr-spk` 用的是 **离线** 模型（pytorch 长音频 paraformer + campplus 声纹）：
只有收到结束帧 `{"is_speaking":false}` 之后才会一次性返回全文 + 分句分说话人。
过程中只会有一帧 `text` 为空的 `2pass-online` 占位帧，这是**预期行为**，不是卡死。
插件侧要把「增量为空」和「最终定稿」区分清楚，不要因为没有增量就重连。

**Q3：会议识别很慢？**
CPU 推理本来就慢，而且 `asr-spk` 内部用一把锁把推理串行化（同一时刻只跑一段音频），
多个客户端会排队。识别耗时大致与音频长度线性相关：一小时的会议在纯 CPU 上可能要几分钟。
模型加载还有 10-30 s 的启动窗口（这期间 `/health` 不通，compose 的 `start_period` 已给到 180 s）。

**Q4：nginx 起来就报 `host not found in upstream "asr-spk"`？**
本项目的 nginx 配置已经规避了这个坑：`/meeting` 用变量 + `resolver 127.0.0.11`
在 **请求时** 解析域名，`asr-spk` 没启动只会让 `/meeting` 返回 502，不会让 nginx 起不来。
如果看到这个报错，说明用的是别的 nginx 配置文件。

**Q5：`/meeting` 返回 502？**
`asr-spk` 容器没起来（没加 `--profile spk`）或者还在加载模型/ unhealthy。
`docker compose -f dsh-cntokenworld-kb.yml --profile spk ps` 看状态，
`docker logs dshkb-asr-spk` 看加载日志。

**Q6：asr-spk 报 `模型目录不存在`？**
宿主机 `/Users/weber/worksapce/models` 没挂上，或 `iic/` 下四个模型目录不全。
compose 里 `MODELSCOPE_CACHE=/workspace/models`，容器内还会尝试往这个目录写缓存；
如果挂载目录对非 root 用户（容器内 uid 1000）不可写，可能出现告警，
必要时把 compose 里的 `ASR_*_MODEL` 指到容器内可写路径，或调整 Dockerfile 的 `APP_UID/APP_GID`
与宿主机目录属主一致。

**Q7：WS 连上后立刻断开？**
检查客户端第一帧是不是 **文本 JSON**（不是二进制）、有没有带 `chunk_size`、
`audio_fs` 是不是 16000。`asr-spk` 接受任意 URL 路径，`ws://host:10097` 和 `ws://host:10097/meeting` 都能连。

**Q8：热词在会议录音里不生效？**
热词是 C++ 运行时通过 `--hotword hotwords.txt --fst-inc-wts 40` 实现的，
Python 离线模型对热词支持有限（服务端会接收并记录 hotwords，但不一定生效）。

---

## 6. 验收命令

```bash
cd /Users/weber/worksapce/dsh-cntokenworld-kb
docker compose -f deploy/dsh-cntokenworld-kb.yml config > /dev/null && echo "compose OK"
python3 -m py_compile deploy/asr_spk_server.py && echo "py_compile OK"
```
