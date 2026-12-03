# 语音输入 / 会议录音接入方案（dsh-cntokenworld-kb）

> 目标：在工作台里「开会录音 → 关联项目 → 录音转会议纪要 / 任务 → 结合项目材料生成原型」，
> ASR 全部走服务器（FunASR `funasr-runtime-sdk-online-cpu-0.1.13`），本地不装模型。
> 本文是调研结论 + 设计草案；§7 记录已经落地的 P0 代码。

---

## 0. 结论速览

| 你的问题 | 结论 |
| --- | --- |
| 能否用 ASR 服务器接口实现**实时**录音模型？ | **能**。这个镜像就是 FunASR 官方实时流式服务（`funasr-wss-server-2pass`，2pass = 实时增量 + 句尾离线纠错）。 |
| 不用本地 SenseVoice？ | **能**。DSH 侧把 `dsh-experimental-speech-to-text-sensevoice` 保持关闭即可；SenseVoice 反而可以放在**服务器**上做 2pass 的离线纠错模型（0.1.12+ 支持 `iic/SenseVoiceSmall-onnx`），识别更准，本地依旧零模型。 |
| 给个端口、也和知识库一样？ | **能**。工作台设置里加一个 ASR 地址 + 可选 Token，和 `baseUrl` / `apiKey` 完全同构：**只在宿主端持有，浏览器永远不接触凭据**。 |
| DSH 官方语音包能直接用吗？ | 只能做「按住说话」级别的**短语音输入**（硬上限 120 秒 / 4 MB，一次性整段 WAV）。**长会议必须自建通道**。 |
| 现在能跑到什么程度？ | **P0 骨架已落地并通过自动测试**（见 §7）：设置里填 ASR 地址 → 对话框出现麦克风 → 边说边出字 → 停止拿全文 → 存入知识库。 |

一句话架构：

```
浏览器录音(PCM16/16k) ──► DSH 宿主端(工作台插件) ──► wss://公司网关 → ws://asr-server:10095 ──► FunASR 2pass
        ▲                        │  (地址/Token 只存在宿主)                │
        └──── 实时字幕/最终文本 ◄─┴────────────────────────────────────────┘
```

---

## 1. FunASR 服务端事实（全部来自官方仓库源码与文档）

### 1.1 部署形态

- 它**不是 pip 包**（PyPI 上 `funasr-runtime-sdk-online-cpu` = 404），是 Docker 镜像 tag：
  `registry.cn-hangzhou.aliyuncs.com/funasr_repo/funasr:funasr-runtime-sdk-online-cpu-0.1.13`
- 容器内进程：`funasr-wss-server-2pass`（C++，由 `runtime/run_server_2pass.sh` 拉起）
- **端口：容器内默认 10095**（`--port` 可改），官方文档的 10096 只是 `docker run -p 10096:10095` 的宿主机映射
- 启动示例：

```bash
sudo docker pull registry.cn-hangzhou.aliyuncs.com/funasr_repo/funasr:funasr-runtime-sdk-online-cpu-0.1.13
mkdir -p ./funasr-runtime-resources/models
sudo docker run -p 10096:10095 -it --privileged=true \
  -v $PWD/funasr-runtime-resources/models:/workspace/models \
  registry.cn-hangzhou.aliyuncs.com/funasr_repo/funasr:funasr-runtime-sdk-online-cpu-0.1.13
```

- 一键脚本（推荐给运维）：`runtime/deploy_tools/funasr-runtime-deploy-online-cpu-zh.sh install --workspace ./funasr-runtime-resources`，
  子命令 `install/start/stop/restart/update/remove`，`update --host_port --decode_thread_num --ssl 0` 可改端口与并发。
- SSL 默认开启（容器内自签 `ssl_key/server.crt`）；`--certfile 0` 关闭明文 ws。

### 1.2 协议（照抄这 5 条就能通）

1. **只有 WebSocket，没有 HTTP/REST**。连接**不带 path**：`ws://asr-host:10096`（不是 `/ws`）。
2. **首帧 = 文本帧 JSON**：

   ```json
   {"mode":"2pass","wav_name":"<sessionId>","is_speaking":true,"wav_format":"pcm",
    "chunk_size":[5,10,5],"audio_fs":16000,"hotwords":"{\"阿里巴巴\":20}","itn":true}
   ```
   `mode`：`2pass`（推荐）/ `online` / `offline`；`chunk_size` 必须首帧给出，缺省会导致音频不被解码。
3. **音频 = 二进制帧**：单声道 int16 PCM @16kHz。服务端内部按 1600 字节（50 ms）切块推理，客户端分片大小只是建议值；官方客户端按 **600 ms = 19200 字节** 一帧。
4. **结束帧 = 文本帧 JSON** `{"is_speaking":false}`（源码也接受 `is_finished:true` / `is_end:true`）。
5. **返回 = 文本帧 JSON**：

   ```json
   {"mode":"2pass-online","wav_name":"...","text":"实时增量","is_final":false,"slice_type":1,"index":0}
   {"mode":"2pass-offline","wav_name":"...","text":"整句定稿","is_final":true,
    "timestamp":"[[430,1130]]","stamp_sents":[{"text_seg":"...","punc":"。","start":430,"end":1130}]}
   ```

   ⚠️ 渲染策略：`2pass-offline` 是纠错定稿，**必须覆盖**同 index 的 `2pass-online` 增量，否则会重复字。
   `timestamp` / `stamp_sents` 需要带 vad-punc 的离线模型（0.1.12+ 支持）。

### 1.3 模型与能力开关（都用 model id，首次启动自动下载到 `--download-model-dir`）

| 用途 | 默认 model id |
| --- | --- |
| 流式 ASR | `damo/speech_paraformer-large_asr_nat-zh-cn-16k-common-vocab8404-online-onnx` |
| 离线 ASR（2pass 定稿） | `damo/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-onnx` |
| VAD（服务端自动断句） | `damo/speech_fsmn_vad_zh-cn-16k-common-onnx` |
| 标点 | `damo/punc_ct-transformer_zh-cn-common-vad_realtime-vocab272727-onnx` |
| LM / ITN | `damo/speech_ngram_lm_zh-cn-ai-wesp-fst` / `thuduj12/fst_itn_zh` |
| SenseVoice（可选，做离线纠错） | `iic/SenseVoiceSmall-onnx`（输出带 `<\|zh\|><\|NEUTRAL\|><\|Speech\|>` 语种/情感标记） |

- **热词**：服务端全局文件 `--hotword <file>`（每行「热词 权重」）；客户端首帧 `hotwords` 字段（**字符串化 JSON**）按连接生效，两者合并。
- **ITN**：`--itn-dir` + 首帧 `itn:true`。
- **并发**：每条 WS = 独立会话（独立 buffer / 标点缓存 / 热词 / 解码句柄）。上限由 `--decoder-thread-num`、`--model-thread-num` 决定。
  参考性能：4C8G ≈ 16 路，16C32G ≈ 32 路，64C128G ≈ 100 路。

### 1.4 安全红线（必须处理）

- 服务端**没有任何鉴权**（逐行核对过 C++ 源码：没有 token / header / 签名校验），`on_open` 直接开会话。
  → **绝对不能裸露公网**。
- 正确姿势：ASR 只监听内网 / `127.0.0.1`；对客户端的入口由你自己那层网关收口
  （TLS 终结 + Token/JWT 校验 + 限流 + 连接数上限 + **WebSocket upgrade 必须放行、idle timeout ≥ 300s**，否则 2pass 长连接会被默认 60s idle 掐断）。
- 另一条路：把 DSH 本身的 web 服务也放到服务器上（见 §4 决策点 D1），这样浏览器 → DSH → ASR 全在同机/同网段。

---

## 2. DSH 侧接入点：两条路线

### 路线 A：复用官方实验包（只做短语音输入）

官方链路（DSH v0.2.2-rc.5 实验包）：

```
ui-voice-input (浏览器 MediaRecorder → 重采样 16k → WAV → base64)
   → api-speech-to-text (Typert Remote: speech.transcribe)
      → speech-to-text 服务 (SpeechProvider 注册表)
         → provider.transcribe({audio: Uint8Array(WAV), language}, signal) → Transcript{text,audioSeconds,inferenceSeconds}
```

- 你的工作台只要**再注册一个 `location:'cloud'` 的 provider**（id 例如 `funasr-server`）指向 ASR 服务器，
  官方 `speechToText.register(provider)` 就多了一个识别服务，`ui-voice-input` 的麦克风按钮立刻可用。
- **但**：`api-speech-to-text` 有硬限制 `maxDurationSeconds` 默认 120 秒、`maxAudioBytes` 默认 4 MB，
  且**整段 WAV 一次性上传，非流式** → 只适合「按住说话输入一句话」。
- 官方包是 RC 实验品（`dsh-experimental-*`），接口可能变。

### 路线 B：工作台自建通道（会议录音场景，推荐）

自己实现「浏览器录音 → 宿主 → FunASR → 实时回字幕」，不依赖实验包，长期可控：

| 维度 | 路线 A（官方包） | 路线 B（自建） |
| --- | --- | --- |
| 时长 | ≤ 120s / 4MB | 不限（自己定上限） |
| 实时字幕 | ❌ 只有最终文本 | ✅ 边说边出字 |
| 关联项目 / 会议纪要 / 任务 | ❌ | ✅ 工作台原生能力 |
| 依赖实验包 RC | 是 | 否（只用稳定 webServer/connection API） |
| 开发量 | 小（半天） | 中（3~5 天 P0） |

**结论：A 适合「随时语音输入」（可选加分项），B 承载会议录音主线。**

---

## 3. 路线 B 的具体设计

### 3.1 配置（新增到 `dist/schema.js` / `dist/config.js`）

```js
asr: z.object({
  baseUrl: z.string().default('').volatile(),      // ws://asr-server:10096 或 wss://…
  token:  z.string().required(false).role('secret').volatile(), // 反代鉴权用（可选）
  mode:   z.enum(['2pass','online','offline']).default('2pass').volatile(),
  chunkMs: z.number().default(600).volatile(),      // 音频分片
  itn: z.boolean().default(true).volatile(),
  hotwords: z.array(z.string()).default([]).volatile(), // 会话级热词
  maxMinutes: z.number().default(120).volatile(),
  requestTimeoutMs: z.number().default(30_000).volatile(),
})
```

- `baseUrl` 空 = 未配置（与知识库 `baseUrl` 一致的语义）。
- `token` 用 `role('secret')` → 设置页只写不读，宿主端持有。
- 设置页挂 `settings.section`（现有 order 15），再加一个「ASR 连通性测试」按钮。

### 3.2 宿主端新模块 `dist/asr.js`

```js
export class FunAsrClient {
  constructor(opts) { /* baseUrl, token, mode, chunkMs, itn, hotwords */ }
  async start(sessionId)        // 建连 + 发首帧 JSON
  send(pcmBytes)                // 二进制帧
  async stop()                  // 发结束帧，等最终定稿
  on('partial'|'final'|'error'|'close', cb)
}
```

- **不需要 `ws` 依赖**：DSH 宿主是 Electron 44 / Node **24.21.0**，有全局 `WebSocket`（已实测）。
- 自带：60s 无数据看门狗、断线重连（浏览器侧重连后新开会话）、上游错误映射。
- 证书：服务器自签证书时，Node 默认拒绝 → 要么把 CA 放进信任库，要么服务器 `--certfile 0` 明文 + 前面网关做 TLS。

### 3.3 桥接路由（`dist/bridge.js` 现有 `jsonRoute` 家族新增）

| 路由 | 作用 |
| --- | --- |
| `POST meeting/start` | 建宿主→FunASR 会话，返回 `{sessionId, mode, chunkBytes}` |
| `POST meeting/chunk` | 浏览器上传 600ms PCM 块，返回当前 partial（**降级模式**，见下） |
| `POST meeting/stop` | 结束、返回最终全文 + `stamp_sents` 时间戳 |
| `POST meeting/summary` | 用转写文本 + 项目材料生成纪要/任务（走宿主已有 ask/agent 能力） |
| `GET  meeting/{id}` | 取会话状态与转写结果 |

**实时回推的两种实现（建议先做 B1，稳定后再上 B2）：**

- **B1 拉模式（先做）**：浏览器每 600ms POST 一块 PCM，接口在等待上游增量后返回最新 partial。
  零新依赖、零新通道、与现有 bridge 完全一致；延迟 ≈ 1s。
- **B2 推模式（后做）**：真正双向流。宿主新增 WS 升级路由：
  `webServer.registerUpgrade({ path: '/api/dsh-cntokenworld-kb/ws/meeting', handler })`，
  鉴权照抄官方 `dsh-api-gateway` 的写法：`connection.admitConnection(req)` → 有 `rejection` 就拒，
  否则 `mux.handleUpgrade(req, socket, head, admission.peer)`（服务端 accept 用 `ws`，app 内已有）。
  浏览器原生 `WebSocket` 直连宿主，宿主再连 FunASR，双向转发。

### 3.4 浏览器端（新增 `src/client/45-meeting.js`，由 `scripts/build-client.mjs` 自动拼进 `dist/web.js`）

- 采集：`AudioContext({ sampleRate: 16000 })` + `AudioWorklet` → Float32 → 转 int16 PCM16。
  （官方 `ui-voice-input` 用的是 MediaRecorder + OfflineAudioContext 重采样，录音实测已验证可行；实时字幕场景更建议 AudioWorklet。）
- 落点：
  - `conversation.composer.dock`（已有 `id=${PANEL_ID}-scope`，order 2）→ 麦克风按钮（点它只打开面板，**不直接录音**）；面板为 portal 到 body 的气泡（约 600 px，窄屏自适应），顶部是「标题 + 知识库」行与右上角「复制」（复制报告，未生成时复制原文）+「‹ 返回」，中部是两个 Tab：**「录音原文」**（实时字幕，底部为 开始录音 / 停止录音 / 继续录制 / 重新录制）与 **「会议报告」**（Markdown 渲染，底部为 生成会议报告 / 存入知识库）；录音状态存于模块级 `live`，关窗后再打开可继续；
  - `main` 面板 → 「会议」列表 / 详情 / 纪要 / 任务；
  - `settings.section` → ASR 配置 + 连通性测试。
- 交互：开始录音 → 选关联项目（从 KB/项目列表挑）→ 实时字幕滚动 → 停止 → 「生成纪要」按钮。

### 3.5 会议 → 纪要 / 任务 / 原型（复用工作台已有能力）

```
录音 PCM ─► FunASR ─► 转写全文 + stamp_sents 时间戳
                          │
                          ├─► 存为知识库文档（已有 manual-document / document-create 路由）
                          ├─► 纪要：宿主 ask / agentId（已有 RAG + agent）＋「项目材料」上下文
                          │     → 结构化输出：议题 / 结论 / 待办 / 风险 / 时间锚点（引用 stamp_sents）
                          ├─► 任务：抽取待办 → 写工作台任务（已有任务模块）
                          ├─► 原型：从纪要 + 项目材料生成 HTML 原型（已有 wiki/gallery 能力可复用）
                          ├─► 钉钉：推送纪要与任务（已有钉钉打通）
                          └─► 周报/月报：会议纪要成为素材条目（已有周报月报生成）
```

**热词联动（很值钱的一步）**：从 KB / 项目里抽出产品名、人名、术语 → 作为 `hotwords` 传给 FunASR（按连接生效），
会议里的专有名词识别率立刻上去——同一套知识库同时喂给「识别」和「纪要」。

---

## 4. 限制与坑（提前说清）

| 限制 | 影响 | 对策 |
| --- | --- | --- |
| **无说话人分离**（回包无 spk 字段） | 纪要里「谁说的」拿不到 | ① 纪要只按议题/时间轴组织，不写人名；② 后续自己跑 CAM++ 聚类（工作台侧加一个离线 diarization 步骤）；③ 让人工在纪要里补人名 |
| 实时字幕延迟 ≈ 600ms~1s（分片 + 回看） | 会议场景可接受 | 分片 600ms + 2pass 定稿覆盖 |
| 音频体积：16k PCM16 = 32 KB/s → 1 小时 ≈ 115 MB | 浏览器→宿主 内网尚可，跨公网吃力 | ① 分片流式（B1/B2 天然分片）；② 或浏览器录 Opus/WebM，宿主用 ffmpeg 解码再转 PCM（需 ffmpeg 依赖） |
| **服务无鉴权** | 安全事故 | 内网 + 网关鉴权；或让 DSH 服务端与 ASR 同机 |
| DSH 是**桌面本地**运行 | 每台同事电脑都要能连 ASR 服务器 | 内网/VPN/Tailscale；或把 DSH 的 web 服务部署到服务器（远程访问） |
| 官方语音包是 RC 实验品 | 接口可能变 | 主线走路线 B，只把官方包当可选增强 |
| 自签证书 | Node WS 拒绝 | 证书进信任库 / `--certfile 0` + 网关 TLS |

---

## 5. 分期建议

**P0（能演示，3~5 天）** — ✅ 插件侧已落地并通过自动测试（见 §7）；剩服务器真机联调
- 服务器：Docker 起 FunASR，跑通 `funasr_wss_client.py --mode 2pass`（先验证服务本身）。
- 插件：`dist/asr.js` 客户端 + `meeting/start|chunk|stop|state|list` 五个路由 + 设置项。✅
- 前端：录音按钮（composer.dock）+ 录音计时 + 停止后显示全文 + 存入知识库。✅
- 验收：一段 5 分钟会议录音 → 工作台里拿到带时间戳的全文。（待真机验证）

**P1（能开会，1~2 周）**
- 实时字幕（B1 拉模式）、关联项目选择、会议列表/详情、转写入库为文档。
- 纪要生成（结构化 + 时间锚点）、任务抽取与写入、钉钉推送。
- 验收：会议 → 自动出纪要 + 任务 + 推钉钉。

**P2（能用起来）**
- B2 WS 双向流（更低延迟、更省内存）、热词从 KB 自动抽取、说话人分离探索、
- 「生成原型」闭环（纪要 + 项目材料 → HTML 原型 → 回写 KB / 项目）。

---

## 6. 需要你拍板的决策点

- **D1 部署拓扑**：DSH 保持每人本地桌面版（需要内网/VPN 连 ASR 服务器），还是把 DSH 的 web 服务也放到服务器上（团队共享，走公网 HTTPS）？这决定「谁能看到会议数据」和「鉴权做在哪一层」。
- **D2 实时性**：实时字幕是 P0 必需，还是「录完再转」即可？（决定 B1/B2 的取舍）
- **D3 纪要归属**：转写文本存进现有知识库（可检索、可作为项目材料回喂）还是单独建「会议库」？
- **D4 模型组合**：是否在服务器上额外挂 `SenseVoiceSmall` 做 2pass 离线纠错（更准，但多占一份显存/内存）？
- **D5 音频格式**：内网直传 PCM 分片（简单、体积大）还是上 ffmpeg 转码（省 10 倍体积、增加依赖）？
- **D6 官方包**：是否同时启用 `dsh-experimental-voice-input-bundle`，让「按住说话」在会话输入框里直接可用（与会议录音并存）？

---

## 7. 已落地：P0 代码地图

插件侧 P0 骨架已经写好（宿主半 + 浏览器半 + 自动测试），只差一台跑着 FunASR 的服务器做真机联调。

### 7.1 新增/改动的文件

| 文件 | 作用 |
| --- | --- |
| `dist/asr.js` | FunASR 流式客户端：`FunAsrSession`（首帧 JSON → 二进制 PCM 帧 → 结束帧 → 2pass-online 增量 / 2pass-offline 定稿）、`normalizeAsrUrl`、`parseHotwords`、`checkAsrUrl` |
| `dist/meeting.js` | 会议会话中心：`MeetingHub` / `MeetingSession`，管理「开始 / 追加音频 / 结束 / 查询」 |
| `dist/meeting-routes.js` | 桥接路由：`meeting-start`、`meeting-chunk`、`meeting-resume`（继续录制，重连服务并保留已定稿的句子）、`meeting-stop`、`meeting-state`、`meeting-list`、`meeting-report` |
| `dist/meeting-report.js` | 用 DSH **当前会话选中的模型**（没有则回退全局默认）把转写文字写成中文会议报告：`resolveReportRoute` / `generateMeetingReport`（流式拼接 `text-delta`） |
| `dist/bridge.js` | 导出 `makeBridgeGuard` / `readJsonBody` / `writeJson`，供会议路由复用同一套鉴权与同源校验 |
| `dist/config.js` | 新增 `resolveAsrConfig()`：**软失败**（ASR 配错不会连累知识库工具注册） |
| `dist/schema.js` | 新增 6 个设置字段（见 7.3） |
| `dist/index.js` | 注册会议路由；导出 ASR / 会议相关符号 |
| `src/client/45-meeting.js` | 浏览器半：`PcmRecorder`（getUserMedia → AudioContext 16k → ScriptProcessor → 600ms 一帧）、`MeetingDock`（麦克风按钮**只打开面板，不再一点击就录音**；面板内有独立「开始录音」键；录音跨关窗存于模块级 `live`，回来可继续；录完展开复制/存知识库/**生成会议报告**） |
| `src/client/90-entry.js` | 新增 slot `conversation.composer.dock`（id `cntokenworld-kb-meeting`，order 3） |
| `src/client/30-settings.js` | 新增「语音识别」设置卡（含自检按钮，调试用） |
| `scripts/test-asr.mjs` | 协议状态机测试（假 socket） |
| `scripts/test-meeting.mjs` | 端到端测试（自写最小 WebSocket 服务器当 FunASR） |
| `scripts/test-meeting-report.mjs` | 会议报告生成测试（假 `ctx.llm`，验证模型选择、流式拼接、空转写拒绝） |

### 7.2 桥接路由（浏览器 ⇄ 宿主）

| 路由 | 请求 | 返回 |
| --- | --- | --- |
| `POST /api/dsh-cntokenworld-kb/meeting-start` | `{title?, language?}` | `{sessionId, title, status}` |
| `POST /api/dsh-cntokenworld-kb/meeting-chunk` | `{sessionId, chunk}`（base64 PCM16） | `{online, text, frames}` |
| `POST /api/dsh-cntokenworld-kb/meeting-resume` | `{sessionId, language?}` | `{session}`（状态回到 recording，已定稿的句子保留为 `baseSegments`） |
| `POST /api/dsh-cntokenworld-kb/meeting-stop` | `{sessionId}` | `{text, segments, status, durationMs}` |
| `POST /api/dsh-cntokenworld-kb/meeting-state` | `{sessionId}` | 当前实时文本与状态 |
| `POST /api/dsh-cntokenworld-kb/meeting-selftest` | `{}` | `{enabled, url, mode, urlProblem, connected, detail}` |
| `POST /api/dsh-cntokenworld-kb/meeting-list` | `{}` | 最近的会议会话 |
| `POST /api/dsh-cntokenworld-kb/meeting-report` | `{sessionId, dshSessionId?, title?}` | `{report, model}`（用 `dshSessionId` 对应会话的选中模型写报告） |

音频走浏览器 → 宿主桥接（60 字节帧约 25.6 KB base64，低于桥接 64 KB 上限），**宿主再转成 WebSocket 帧发给 FunASR**；
凭据（ASR 地址、Token）只存在宿主，浏览器拿不到。

### 7.3 设置项（DSH 设置窗口 → 知识库设置 → 语音识别）

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| 启用语音识别 | 关掉时麦克风按钮不出现 | 关 |
| 服务地址 | `wss://gw.example.com/personal`（http→ws、https→wss 自动换） | 空 |
| 访问令牌 | 网关鉴权用，只写不读；会以 `Authorization: Bearer` 与 `X-Api-Key` 两种头发送 | 无 |
| 识别模式 | `2pass`（实时+定稿，推荐）/ `online` / `offline` | `2pass` |
| 热词 | 每行「词 权重」，作为会话级热词下发给服务端 | 空 |
| 识别语言 | 随首帧下发 | `zh` |
| 启用会议识别 | 关掉时录音版本里不能选「会议录音」 | 关 |
| 会议识别服务地址 | `wss://gw.example.com/meeting`（说话人分离服务） | 空 |
| 会议识别访问令牌 | 网关鉴权用，只写不读 | 无 |
| 会议识别热词 / 语言 | 随会议服务下发 | 空 |

### 7.4 怎么验

```bash
npm run build   # 拼 dist/web.js + node --check 全部宿主文件
npm test        # 协议测试 + 端到端测试（自带假 FunASR 服务）
```

真机联调：**本地起一个 FunASR**（见 7.6），然后在设置里填地址 → 保存 → **在插件管理器里重载插件（或重启 DSH）**
（宿主半的模块是加载期快照，改代码不会热更新；浏览器半的 slot 已经是热更新的）→ 对话框输入区下方出现麦克风 → 点开始 → 说话 → 停止 → 全文出现 → 「存入知识库」写进选中的知识库。

### 7.5 已知边界（P0）

- 实时字幕目前是**拉模式**：浏览器每 500 ms 问一次 `meeting-state`，延迟约 0.5~1 s；升级成 WS 双向流可降到 ~200 ms（P2）。
- 浏览器端 600 ms 一帧，跨公网时音频流量约 32 KB/s（一小时 ≈ 115 MB）；走公司网关到内网 ASR 尚可，要省体积得上 Opus + ffmpeg。
- FunASR 实时服务**没有鉴权**、**没有说话人分离**；说话人归属靠另一套会议服务（Python FunASR + spk，见 §7.9），个人录音版仍然只能按议题/时间轴组织纪要。
- 「生成会议报告」用**当前会话选中的模型**（`sessionProjections.modelSelection.next`，没有则回退 `agentDefaultModel`），需先在设置里选好模型；报告在右栏用内置 Markdown 渲染器（`src/client/vendor/markdown.js`）渲染，支持标题/列表/代码块/引用/粗斜体/链接/水平线；「复制」按钮复制的是**报告正文**（未生成报告时退回复制录音原文），也可随转写一起存进知识库。

### 7.8 浏览器 ⇄ 宿主：为什么**不能**走 Connection RPC（踩坑记录）

> ⚠️ 此节是**反面教材**：曾经尝试让浏览器通过 `ctx.connection.rpc.call('/api', …)` 到达宿主，
> 并让插件调用 `ctx.connection.rpc.intercept('/api', …)` 注册处理器。
> **这条路径已被撤销**，因为它会导致 DSH 启动失败。

原因：DSH 的 `/api` 共享 RPC 频道**每个频道只允许一个 interceptor**
（`dsh-client-connection/src/rpc-host.ts:293`：`connection: shared RPC channel "/api" already has an interceptor`），
而官方的 `dsh-api-gateway` 已经占用了这个位置
（`dsh-api-gateway/src/index.ts:249`：`connectionCtx.connection.rpc.intercept('/api', …)`）。
插件再去注册就会在启动阶段同步抛错，整个宿主 boot 流程失败，桌面版打不开。

**结论**：插件只能走 HTTP 桥接 `POST /api/dsh-cntokenworld-kb/<操作>`（见 §7.2）。
浏览器里的 `bridgeRead` 会带上完整 URL 报错，便于定位地址 / 鉴权 / 宿主异常。

### 7.9 两个录音版本（个人 / 会议说话人分离）

录音面板可以切换**录音版本**，两个版本各连各的服务（`meeting-start` 传 `version`）：

| | 个人录音（默认） | 会议录音 |
| --- | --- | --- |
| 服务 | FunASR 实时流式（C++ 2pass） | 说话人分离服务（Python FunASR + spk 模型）为主，另开一条到个人实时服务的连接出实时字幕 |
| 体验 | 边说边出字，句尾纠错定稿 | 边说边出实时字幕，句尾统一转写并区分说话人 |
| 说话人 | 无 | `spk_info` 按句归属说话人，原文按「说话人 N」分段，会议报告也带归属 |
| 停止等待 | 15 s | 120 s（离线模型在 CPU 上整段解码，一分钟语音可能要几十秒） |

实现要点：

- `dist/config.js` 里 `asrMeeting` 与 `asr` 平级（`resolveAsrConfig` 返回两者），`dist/schema.js` 注册 `asrMeetingEnabled / asrMeetingUrl / asrMeetingToken / asrMeetingHotwords / asrMeetingLanguage`；
- `dist/asr.js` 的 `FunAsrSession` 解析 `spk_info` → `snapshot().speakers`（个人服务不发该字段，保持为空）；
- `dist/meeting.js` 按 `version` 选服务，会议版的 `stop` 超时放宽到 120 s；
- **会议版双连接**：主连接连说话人分离服务（录音期间静默、停止后整段解码），另开一条到个人实时服务的连接（`_openLiveConnection`）出实时字幕；两条连接听同一段音频，停止后主连接的结果覆盖 segments/speakers，实时连接仅预览。个人实时服务没配置或连不上时自动降级为「停止后统一转写」，不阻塞会议；
- 浏览器桥的 `bridgeRead` 支持第三个参数 `timeoutMs`（默认 30 s），会议版的 `meeting-stop` / `meeting-resume` 传 125 s；
- 设置页新增独立卡片「会议识别（说话人分离）」，含自己的自检按钮（`meeting-selftest` 传 `version: 'meeting'`）；麦克风面板的版本切换里，「会议录音」只在会议识别启用时可选。

**部署**：`deploy/` 目录（compose + nginx 单端口分流 `/personal` → 实时服务、`/meeting` → spk 服务 + Python spk 服务端 `asr_spk_server.py`），说明见 [deploy/README-asr.md](../deploy/README-asr.md)；已同步到 `/Users/weber/worksapce/fs2y-mem/docker/`（`dsh-cntokenworld-kb.yml` + `nginx/dsh-asr.conf`）。

### 7.7 出问题时先按这个顺序查（自检）

录音链路有三段：**插件设置 → 宿主到识别服务的连接 → 浏览器麦克风**。
出错时不要猜，「自检」按钮会一次把三段都测一遍并把结果打印出来：

1. 打开插件设置（侧边栏「知识库」面板 → 设置 → 知识库 → 语音识别）。
2. 点卡片头部的「自检识别服务」。
3. 卡片里会列出：
   - 「识别服务」：已开启 / 未开启、地址、连接正常 / 失败（失败时括号里是宿主给的原始原因）；
   - 「麦克风」：可用 / 不可用（`navigator.mediaDevices.getUserMedia` 是否存在）；
   - 「音频引擎」：可用 / 不可用（`window.AudioContext` 是否存在）；
   - 「采集接口」：可用 / 不可用（`AudioContext.prototype.createScriptProcessor` 是否存在）。

> 自检按钮放在设置里，是为了让录音窗口保持清爽：录音中只显示实时文字（左栏）和一个停止键，录完后再展开「生成会议报告 / 存入知识库」。

宿主半还可以单独在命令行复现（不需要浏览器）：

```bash
npm run test:host    # scripts/test-host-bridge.mjs：加载真实插件、假 Cordis 上下文、调用真实路由
```

这条脚本会打印注册的路由数、`meeting-selftest` 的报告、`meeting-start`/`meeting-stop` 的结果——
**如果它全绿而浏览器里失败，问题一定在浏览器侧**（麦克风权限、音频引擎、地址被网关拦截）。

失败时面板还会把错误堆栈显示出来，并**自动复制到剪贴板**，方便贴回来定位。

### 7.6 本地真机联调（已跑通）

不用先上服务器：本机 Docker 起一个 FunASR，插件直接连 `ws://127.0.0.1:10096` 就能测。

```bash
# 1. 起服务（首次启动会下载约 2 GB 模型，之后走本地卷缓存）
npm run funasr -- start          # 或 bash scripts/funasr-local.sh start
npm run funasr -- status         # Up ... 0.0.0.0:10096->10095/tcp
npm run funasr -- logs           # 看到 "asr model init finished. listen on port:10095"

# 2. 造一段中文语音（macOS 自带 TTS；Linux 可用 ffmpeg/pico2wave 替代）
say -v Tingting -r 180 -o /tmp/funasr-voice.aiff "今天我们讨论语音输入的接入方案，会议纪要要关联到项目。"
afconvert -f WAVE -d LEI16@16000 -c 1 /tmp/funasr-voice.aiff /tmp/funasr-voice.wav

# 3. 真机测试：先客户端协议，再整条会议链路
npm run test:live
```

实测输出（Apple Silicon / Docker / 镜像 `funasr:funasr-runtime-sdk-online-cpu-0.1.13`）：

```
- the audio: /tmp/funasr-voice.wav (16000 Hz, 5.83 s)
- connected
  [online]  今
  [online]  天我们
  [online]  讨论语
  [online]  音输入
  ...
  [offline] 今天我们讨论语音输入的接入方案，会议纪要要关联到项目。
- the transcript: 今天我们讨论语音输入的接入方案，会议纪要要关联到项目。
- the online hypotheses: 9, the finalized sentences: 1
ok - the recognition client talks to the real runtime
- the meeting says: 今天我们讨论语音输入的接入方案，会议纪要要关联到项目。
- the meeting ran 6.0 s in 10 frames
ok - the meeting hub records and transcribes against the real runtime
```

新增脚本：

| 脚本 | 作用 |
| --- | --- |
| `scripts/funasr-local.sh` | 本地 FunASR 容器：`start` / `stop` / `status` / `logs`（`FUNASR_IMAGE` 可换私有镜像源，`FUNASR_PORT` 可换端口） |
| `scripts/test-asr-live.mjs` | 真机客户端测试：读 WAV → 真服务 → 断言转写非空（`ASR_URL` / `ASR_WAV` / `ASR_EXPECT` / `ASR_HOTWORDS` 可配） |
| `scripts/test-meeting-routes.mjs` | 真机路由测试：起一个真 HTTP 服务跑桥接路由；设 `ASR_URL` 时再跑一遍「浏览器 → 桥接 → 宿主 → 真 FunASR」全链路 |

联调时记得：**宿主半必须重载插件**才会注册新路由与新设置项；浏览器半已经是热更新的。


---

### 参考来源

- FunASR 实时服务协议：<https://github.com/modelscope/FunASR/blob/main/runtime/docs/websocket_protocol_zh.md>
- 部署与参数：<https://github.com/modelscope/FunASR/blob/main/runtime/docs/SDK_advanced_guide_online_zh.md>
- 性能与客户端：<https://github.com/modelscope/FunASR/blob/main/runtime/docs/SDK_tutorial_online_zh.md>
- 服务端源码（鉴权/端口/会话）：<https://github.com/modelscope/FunASR/blob/main/runtime/websocket/bin/funasr-wss-server-2pass.cpp>
- DSH 语音子系统（实验包，ASAR 内）：`dsh-experimental-speech-to-text` / `-api-speech-to-text` / `-speech-to-text-sensevoice` / `-client-ui-voice-input`
