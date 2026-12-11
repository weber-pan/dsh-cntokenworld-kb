<div align="center">

# dsh-cntokenworld-kb

**把 DeepSeek Harness 接到 CntokenWorld 知识库：侧边栏里是文档、Wiki、图谱与画廊的工作台，模型侧是四个只读检索工具。**

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20.11-3c8739.svg)](https://nodejs.org)
[![Awesome DSH Plugin](https://img.shields.io/badge/awesome-dsh--plugin-ff69b4.svg)](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)
[![Topic](https://img.shields.io/badge/topic-dsh--plugin-1f6feb.svg)](https://github.com/topics/dsh-plugin)

[English](README.md) · [简体中文](README.zh.md)

</div>

DeepSeek Harness 插件：把 CntokenWorld 知识库接进会话，提供检索、读原文与带引用问答四个只读工具。

## 安装

从 GitHub 克隆后按本地路径安装：

```bash
git clone https://github.com/weber-pan/dsh-cntokenworld-kb.git
dsh plugin --profile desktop add /绝对路径/dsh-cntokenworld-kb
```

或等 npm 发布后直接安装：

```bash
dsh plugin --profile desktop add dsh-cntokenworld-kb
```

插件需要一个可访问的 CntokenWorld 知识库服务。插件**不预置任何服务地址**，请在自己的设置里填。

安装后重启 DSH，让新的 JS module generation 生效。

## 配置

插件的配置全部在 **DSH 设置窗口 → 知识库设置** 里填写（紧挨着通用设置与模型设置的那一栏），不需要 export 环境变量；插件管理器里的插件页仍然显示同一份配置表单：

| 配置项 | 说明 | 默认值 |
| --- | --- | --- |
| 服务地址 | 知识库服务根地址，插件自动补全 `/api/v1` | 无，必须自行填写 |
| API Key | 服务端签发的密钥，只写不读，保存后不再回显 | 无 |
| 租户 ID | 可选，作为 `X-Tenant-ID` 发送 | 无 |
| 知识库 ID | 逗号分隔；留空表示凭据可见的全部知识库 | 全部 |
| Agent ID | 填写后 `ask` 走服务端 agent 流水线，否则走普通 RAG | 无 |
| 工具名前缀 | 决定模型看到的工具名 | `cntokenworld_kb` |
| 工具开关 | 按需关闭 `list_knowledge_bases` / `search` / `read_document` / `ask` | 全部开启 |
| 检索条数 | 单次检索返回的最大片段数 | `8` |
| 片段长度 | 每个片段保留的最大字符数 | `1200` |
| 请求超时 | 单次 REST 调用超时（毫秒） | `30000` |
| 问答超时 | 流式问答超时（毫秒） | `300000` |
| 资源链接 | `handle` 保留私有句柄，`public` 请求公开链接 | `handle` |

保存后配置立即生效，插件会重新注册工具，无需重启 DSH。

## 会议录音（实验）

工作台里可以开一场会：对话输入区下方多了一个**麦克风按钮**，点它只打开面板（**不会一点击就录音**），面板里有独立的「开始录音」按钮；录音跨关窗保留，回到面板即可继续。面板分两个 Tab：**「录音原文」**（转写文本，底部可 开始录音 / 停止录音 / 继续录制 / 重新录制）与 **「会议报告」**（用当前会话选中模型生成，Markdown 渲染，底部可 生成会议报告 / 存入知识库）；右上角「复制」复制的是报告正文（未生成报告时复制原文）。识别服务在服务器上跑，本地不下载任何模型。（排查用的「自检识别服务」按钮在插件设置的「语音识别」卡片里。）

### 两个录音版本

面板里可以切换**录音版本**，两个版本各走各的服务：

- **个人录音**：边说边出字，走 FunASR 实时流式服务（2pass：实时假设 + 句尾纠错定稿）；
- **会议录音**：边说边出实时字幕（复用个人实时服务），录音结束后统一转写，走**说话人分离服务**（Python FunASR + spk 模型），把每句话归属到「说话人 1 / 说话人 2 / …」，原文 Tab 按说话人分段显示；会议报告也会带上说话人归属。

会议录音版的「说话人分离」是另一套部署（在线服务没有说话人分离能力），配置与自检在设置页的「会议识别（说话人分离）」卡片里，与「语音识别」卡片分开。**部署见 [docs/VOICE-ASR-DEPLOY.md](docs/VOICE-ASR-DEPLOY.md)**：一个 nginx 网关单端口分流（`/personal` → 实时服务、`/meeting` → spk 服务）。本仓库不含现成的部署文件，文档里写清了要跑什么、怎么编排、插件里填什么地址。

| 配置项 | 说明 | 默认值 |
| --- | --- | --- |
| 启用语音识别 | 关掉时麦克风按钮不出现 | 关 |
| 服务地址 | `wss://gw.example.com/personal`；`http`/`https` 会自动换成 `ws`/`wss` | 无 |
| 访问令牌 | 网关鉴权用，只写不读 | 无 |
| 识别模式 | `2pass`（实时+定稿）/ `online` / `offline` | `2pass` |
| 热词 | 每行「词 权重」，作为会话级热词下发给服务端 | 无 |
| 识别语言 | 随首帧下发 | `zh` |
| 启用会议识别 | 关掉时录音版本里不能选「会议录音」 | 关 |
| 会议识别服务地址 | `wss://gw.example.com/meeting` | 无 |
| 会议识别访问令牌 | 网关鉴权用，只写不读 | 无 |
| 会议识别热词 / 语言 | 同上，随会议服务下发 | 无 |

地址与令牌只存在宿主进程里，浏览器拿不到；FunASR 本身没有鉴权，请务必放在内网或公司网关后面。设计与部署细节见 [docs/VOICE-MEETING.zh.md](docs/VOICE-MEETING.zh.md)。

**本地就能联调**（不用先上服务器）：`npm run funasr -- start` 用 Docker 起一个 FunASR（`ws://127.0.0.1:10096`），`npm run test:live` 跑一遍真机测试：

```bash
npm run funasr -- start     # 起本地 FunASR（首次会下载约 2 GB 模型）
say -v Tingting -r 180 -o /tmp/funasr-voice.aiff "今天我们讨论语音输入的接入方案，会议纪要要关联到项目。"
afconvert -f WAVE -d LEI16@16000 -c 1 /tmp/funasr-voice.aiff /tmp/funasr-voice.wav
npm run test:live          # 真服务转写 + 整条会议链路
```

真机实测输出：`[offline] 今天我们讨论语音输入的接入方案，会议纪要要关联到项目。`


## 对话知识库范围

对话输入框下方有一个 **知识库选择器**（书本图标），它决定这一次对话能检索哪些知识库：

- **全部知识库**：当前凭据可见的全部知识库；
- **单选**：只用一个知识库；
- **多选**：指定若干个知识库。

选择保存在宿主进程里（按会话 ID 记住），`search` 与 `ask` 工具在下一次调用时就会按这个范围工作：模型可以在选中的范围里再挑具体的库，但不会跑到范围之外。点「恢复默认」会交回插件设置里的「知识库 ID」范围。

服务端本身不记忆这个选择：CntokenWorld 的会话只有标题与描述，没有知识库字段，所以每次请求都要重新带上 `knowledge_base_ids`（数组，多选即多个 ID）。本插件因此在宿主侧保存每个对话的范围，并在每次工具调用时把它翻译成请求里的 `knowledge_base_ids`。

## 知识库（侧边栏）

插件在 DSH 左侧边栏注册了一个 **「知识库」** 入口。点击后右侧展开完整面板，与 WeKnora 的知识库工作台一致。

**第一屏是知识库文件夹列表**：每个知识库一张卡片（名称、描述、文档数、已开启的能力徽标），点击卡片才进入该知识库；进入后标题栏变为知识库名称，左侧有「‹ 知识库列表」返回按钮，标题栏下拉框可快速切换知识库。工具栏的「+ 新建知识库」可以创建知识库；卡片右上角的「⋯」打开管理弹窗，可改名与改描述、**切换嵌入模型与摘要模型**、复制设置、重建索引、重新生成画像、删除知识库（删除需二次确认，服务端会连带删除库内全部文档）。

**模型是必选项**：服务端要靠嵌入模型把文档切块并向量化，**知识库没有嵌入模型，文档一律解析失败**（服务端报 `failed to get embedding model: model ID cannot be empty`）。所以「新建知识库」弹窗里有两个下拉框 —— **嵌入模型**（必填，来自 `GET /models` 里 `type=Embedding` 的模型）与 **摘要模型**（可选，`type=KnowledgeQA` 的模型，用于生成文档摘要）；建库时把它们一起写进 `embedding_model_id` / `summary_model_id`。老知识库如果没有模型，卡片上会标出「未配置嵌入模型，文档无法解析」，打开它时面板顶部给一条提示，点「一键补上模型并重建索引」即可补齐（取服务端第一个嵌入模型写入，然后 `POST /knowledge-bases/:id/rebuild-index` 重新索引，之前失败的文档会重新解析）。模型本身由服务端管理员在 WeKnora 的模型管理里维护，插件只负责把选中的模型写到知识库上。

| 标签页 | 内容 |
| --- | --- |
| 文档 | 知识库里的原始文件，按后缀显示 DOCX / PDF / XLSX 等图标；点击即预览**原文件**（图片直出、PDF 用浏览器内置阅读器、Word 用内置渲染器排版、文本直出，其余格式回退到服务端解析内容并可下载）；每篇文档带解析状态徽章，支持按目录 / 标签 / 状态筛选、按时间或文件名排序、列表与卡片两种视图 |
| 检索 | 知识库内的向量 + 关键词混合检索，列出命中片段的分数、命中类型与正文，点「预览」直接跳到对应文档 |
| Wiki | 自动生成的知识库页面，支持分类浏览、树状目录与全文搜索；点击页面可查看正文与内链；顶部可「新建页面」与「链接检查」，页面详情里可编辑、查看版本历史、还原旧版本与删除 |
| 图谱 | Wiki 链接图谱（**d3-force 力导向模拟**：节点会自然散开、可拖拽、可缩放平移、可点节点跳 Wiki 页、另有「重新布局」按钮）与实体关系图（按名称检索实体及关系） |
| 画廊 | 知识库中的图片资产，支持关键字过滤与灯箱预览 |

**文档管理**：文档行的「⋯」菜单支持重命名、移动到目录、打标签、重新解析、取消解析、重新生成摘要与删除；勾选多篇文档后出现批量条，可批量重新解析、移动、打标签、**批量下载**（服务端打包成 ZIP）与删除；标签面板里可以新建标签并立刻给选中文档打上（服务端语义是全量替换，取消勾选即移除）。目录来自 `GET /knowledge-bases/:id/knowledge/folders`，标签来自 `GET /knowledge-bases/:id/tags`；过滤条上的「📁」按钮可以整体移动目录子树（`PUT /knowledge-bases/:id/knowledge/folders`，body 为 `{from, to}`，目标存在则合并）。

**分块纠错**：文档详情页多了一个「分块」标签页，列出这篇文档被切开的每一块（编号、类型、版本号、正文预览，可按类型筛选）。点开一块就能改它的正文、切换它是否参与检索、删除它；「历史版本」标签页列出这块改之前的每一次版本并可一键回滚，「预置问题」标签页管这块的其它问法（新增、编辑、删除，也可以让服务端按正文重新生成一批）。检索命中不对时，改这一块比整篇重解析细得多。所有写入都带版本号乐观锁：别人先改了同一块时服务端返回 409，面板提示「这个分块刚被改过」，不会覆盖对方的改动。对应的服务端接口是 `GET /chunks/:knowledge_id`、`GET /chunks/by-id/:id`、`PUT /chunks/:knowledge_id/:id`、`DELETE /chunks/:knowledge_id/:id`、`GET /chunks/:knowledge_id/:id/revisions`、`POST /chunks/:knowledge_id/:id/revert`、`PUT /chunks/by-id/:id/questions`、`DELETE /chunks/by-id/:id/questions`、`POST /chunks/by-id/:id/questions/regenerate`。

**Wiki 写入**：面板可以直接维护知识库的 Wiki —— 新建页面（slug 需为小写字母、数字或连字符）、编辑已有页面（带版本号做乐观锁，服务端返回 409 时提示“页面已被他人修改”并给出当前版本）、版本历史与一键还原、链接检查（`GET /wiki/lint` 报告问题并给出健康分，≥80 绿、≥50 黄、其余红）与自动修复（`POST /wiki/auto-fix`）、删除页面。

**添加文档**：文档标签页右上角的「+ 添加文档」菜单支持四种写入方式 —— 上传文档（可多选，排队上传，单文件上限 50 MB）、上传文件夹（保留目录层级）、导入网页（服务端抓取正文，受其 SSRF 白名单限制）、在线编辑 Markdown（可暂存草稿或发布入库）。上传成功后列表自动刷新，失败的文件会逐条列出原因。文件字节由浏览器交给宿主桥接（`/api/dsh-cntokenworld-kb/upload-file`），宿主用已保存的凭据转发给服务端，密钥不会下发到前端。

**解析失败会说明原因**：文档列表里解析失败的条目直接显示服务端的错误（例如嵌入模型报错 `does not support Matryoshka embeddings; dimensions must be unset`），列表顶部还有一条汇总提示和「重新解析」按钮（`POST /knowledge/:id/reparse` 与 `POST /knowledge/batch-reparse`，body 为 `{kb_id, ids}`），改好服务端模型后点一下即可重跑。

面板顶部可以搜索并刷新；在文件夹列表里搜索框过滤的是知识库名称。

**面板底部是空间额度**：一条常驻底栏，显示当前工作区（`GET /auth/me` 的 `tenant`）已占用的存储与配额（`storage_used` / `storage_quota`），带一条用量进度条；额度读不到时只提示“暂时读不到额度”，不显示旧数字。

面板本身在浏览器里运行，但它不持有 API Key：浏览器只向宿主发请求（`/api/dsh-cntokenworld-kb/*`），由宿主用已保存的凭据去读知识库，密钥不会下发到前端。

渲染与动画依赖全部内置在 `src/client/vendor/`（`d3-force.js` = d3-force/quadtree/dispatch/timer；`docx-preview.js` = jszip + docx-preview），不依赖 CDN。

**深色模式**：面板的颜色全部取自宿主的 `--dsw-alias-*` 语义 token（按钮用 `--dsw-alias-button-primary-fill` + `--dsw-alias-label-primary-foreground`，强调色用 `--dsw-alias-state-business-primary`，悬停用 `--dsw-alias-interactive-bg-hover`，遮罩用 `--dsw-alias-bg-mask-*`，浮层用 `--dsw-specific-menu` + `--dsw-elevation-prominent`），所以跟随宿主主题自动切换；图谱画布的颜色在绘制时从自定义属性读取，主题切换后重绘，文字与连线在深色下依然清晰。

## 工具

| 工具 | 作用 |
| --- | --- |
| `cntokenworld_kb_list_knowledge_bases` | 列出当前凭据可见的知识库 |
| `cntokenworld_kb_search` | 向量 + 关键词混合检索，返回带文档 ID 与分数的原文片段 |
| `cntokenworld_kb_read_document` | 按顺序重组某篇文档的片段，支持分页 |
| `cntokenworld_kb_ask` | 委派服务端 RAG / agent 流水线，返回带引用的答案 |

检索类工具的作用范围按 **对话知识库范围 → 插件设置里的知识库 ID → 凭据可见的全部** 的顺序决定；模型在参数里写明的 `knowledge_base_ids` 只能在这个范围之内挑选。

## 限制

- 工具是只读的：`list_knowledge_bases` / `search` / `read_document` / `ask` 不会上传、修改或删除任何文档；写入只发生在面板里 —— 「添加文档」入口与「分块」标签页。
- API Key 需要服务端具备 `retrieve` 权限；`ask` 还需要 `chat` 权限；上传文档与分块纠错需要服务端的 ingest 权限。
- 凭据从配置读取，不是交互式登录。
- 导入网页受服务端 SSRF 白名单限制：解析不了或不允许的域名会被服务端拒绝。

## 目录

```
dsh-cntokenworld-kb/
├── cordis.patch.yml     # 插件行（id 即设置命名空间）
├── dist/
│   ├── index.js         # 宿主入口：注册工具 + 声明设置页 + 挂载桥接路由
│   ├── schema.js        # 设置页字段（schemastery，volatile）
│   ├── config.js        # 默认值与校验
│   ├── client.js        # 宿主侧 HTTP 客户端
│   ├── bridge.js        # 宿主侧桥接路由（给浏览器面板取数）
│   ├── scope.js         # 宿主侧的会话范围存储（对话选择器与工具共用）
│   ├── asr.js           # 宿主侧的 FunASR 流式识别客户端（WebSocket）
│   ├── meeting.js       # 宿主侧的会议会话中心
│   ├── meeting-routes.js# 宿主侧的会议桥接路由
│   ├── tools.js         # 四个工具定义
│   ├── render.js        # 工具输出渲染
│   └── web.js           # 浏览器侧：侧边栏面板 + 设置分区 + 对话范围选择器 + 录音（由 scripts/build-client.mjs 生成）
├── src/client/          # 浏览器侧源码（00-shared / 01-styles / 15-docs / 20-panel / 25-kb / 30-wiki / 30-settings / 40-scope / 45-meeting / 90-entry）
│   └── vendor/          # 内置依赖：d3-force.js（力导向模拟）、docx-preview.js（Word 渲染）、markdown.js（会议报告 Markdown 渲染）
├── scripts/
│   ├── build-client.mjs # 把 src/client/*.js 拼成 dist/web.js
│   ├── funasr-local.sh  # 本地 FunASR 容器（start/stop/status/logs）
│   ├── test-asr.mjs     # 识别协议测试
│   ├── test-meeting.mjs # 会议录音端到端测试
│   ├── test-asr-live.mjs        # 真机测试：连真实 FunASR
│   └── test-meeting-routes.mjs  # 真机测试：桥接路由 + 整条会议链路
├── locale/              # en.json / zh.json
├── docs/                # DETAIL.md / DETAIL.zh.md / PUBLISHING.md / VOICE-MEETING.zh.md / preview.svg
├── assets/              # 图标与截图
├── screenshots.json     # 市场展示用的截图清单
└── icon.svg
```
