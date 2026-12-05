# 知识库

侧边栏的 **「知识库」** 入口。点击后右侧展开完整面板，与 WeKnora 的知识库工作台一致。

**第一屏是知识库文件夹列表**：每个知识库一张卡片（名称、描述、文档数、已开启的能力徽标），点击卡片才进入该知识库；进入后标题栏变成知识库名称，左侧有「‹ 知识库列表」返回按钮，标题栏的下拉框可以快速切换知识库。

工具栏的「+ 新建知识库」可以创建知识库；卡片右上角的「⋯」打开管理弹窗，可以改名与改描述、复制设置、重建索引、重新生成知识库画像、删除知识库（删除需要二次确认，服务端会连带删除库里的全部文档）。

| 标签页 | 内容 |
| --- | --- |
| 文档 | 知识库里的原始文件，按后缀显示 DOCX / PDF / XLSX 等图标；点击即可预览原文件 |
| 检索 | 知识库内的向量 + 关键词混合检索，输入关键词后按文档分组列出命中的片段（分数、命中类型、正文），点「预览」直接跳到该文档 |
| Wiki | 自动生成的知识库页面，支持分类浏览、树状目录与全文搜索；点击页面可查看正文与内链；顶部可新建页面与跑链接检查，详情里可编辑、看版本历史与删除 |
| 图谱 | Wiki 链接图谱（d3-force 力导向模拟，可拖拽、可缩放、可点节点跳页）与实体关系图 |
| 画廊 | 知识库中的图片资产，支持关键字过滤与灯箱预览 |

面板顶部可以切换知识库、搜索文件并刷新；在文件夹列表里，搜索框过滤的是知识库名称。

## 文档管理

文档标签页是一套完整的文档管理界面：

| 能力 | 说明 |
| --- | --- |
| 状态徽章 | 每篇文档显示解析状态（已完成 / 解析中 / 待解析 / 失败 / 已取消 / 最终整理中 / 删除中），颜色区分 |
| 筛选 | 按目录（文件夹树）、标签、解析状态过滤；可按更新时间 / 创建时间 / 文件名排序并切换升降序；「清空筛选」一键还原 |
| 视图 | 列表视图与卡片视图切换 |
| 单篇操作 | 行尾「⋯」菜单：重命名、移动到目录、打标签、重新解析、解析中可取消解析、重新生成摘要、删除 |
| 批量操作 | 勾选多篇文档后出现批量条：批量重新解析、批量移动、批量打标签、批量下载（服务端打包 ZIP）、批量删除 |
| 批量下载 | `POST /knowledge-bases/:id/knowledge/batch-download`（body 为 `{"ids":[…]}`，1～200 篇），服务端返回 ZIP，浏览器直接落盘 |
| 目录管理 | 过滤条上的「📁」按钮整体移动目录子树（`PUT /knowledge-bases/:id/knowledge/folders`，body 为 `{"from","to"}`；目标目录存在则合并） |
| 标签 | 标签面板里可以新建标签并立刻给选中的文档打上；打标签是**全量替换**（服务端语义），取消勾选即移除 |

目录来自服务端的 `GET /knowledge-bases/:id/knowledge/folders`，标签来自 `GET /knowledge-bases/:id/tags`；改目录走 `POST /knowledge/folder`，打标签走 `PUT /knowledge/tags`，批量删除与批量重解析走 `POST /knowledge/batch-delete` 与 `POST /knowledge/batch-reparse`，删除是异步任务（服务端返回 task id）。

## 分块纠错

检索命中不对时，整篇重解析太粗，改一个分块才够细。文档详情页有 **「分块」** 标签页，列出这篇文档被切开的每一块：

| 能力 | 说明 |
| --- | --- |
| 分块列表 | 每块显示编号（文档里的位置）、类型（正文 / 图片 OCR / 表格摘要 / 问答 …）、版本号 `r{revision}`、正文预览与字数；可按类型筛选，分页浏览 |
| 读单个分块 | 点一块打开工作区，三个标签页分别是正文、预置问题与历史版本 |
| 改正文 | 直接改正文并保存；「参与检索」开关决定这一块还进不进检索 |
| 历史版本 | 列出这一块改之前的每一次版本（时间、修订号、正文），可一键回滚到指定版本 |
| 预置问题 | 这一块的其它问法：新增、编辑、删除，也可以让服务端按正文重新生成一批 |
| 删除分块 | 二次确认后删除这一块 |

写入都带**乐观锁**：把读到的 `content_revision` 作为 `expected_revision` 一起发出去，服务端发现版本已经变了就返回 409，面板提示「这个分块刚被改过，请重新打开后再保存」，不会覆盖别人的改动。

对应服务端接口：`GET /chunks/:knowledge_id`（分页与 `chunk_type` 可重复传）、`GET /chunks/by-id/:id`、`PUT /chunks/:knowledge_id/:id`（body 为 `{content, is_enabled, expected_revision}`）、`DELETE /chunks/:knowledge_id/:id`、`GET /chunks/:knowledge_id/:id/revisions`、`POST /chunks/:knowledge_id/:id/revert`（body 为 `{revision, expected_revision}`）、`PUT /chunks/by-id/:id/questions`（body 为 `{question_id, question}`）、`DELETE /chunks/by-id/:id/questions`（body 为 `{question_id}`）、`POST /chunks/by-id/:id/questions/regenerate`。

预置问题存在分块的 `metadata.generated_questions` 里，跟着分块走，所以保存问题后要重新读一次分块才能看到最新的一份。

## Wiki 写入

Wiki 标签页不只是只读浏览，可以直接维护服务端生成的知识页面：

| 能力 | 说明 |
| --- | --- |
| 新建页面 | 填 slug（只允许小写字母、数字与连字符）、标题与正文，页面类型可选摘要 / 实体 / 概念 / 索引 / 综合 / 对比 |
| 编辑页面 | 编辑时带上版本号做**乐观锁**；服务端返回 409（页面已被他人修改）时提示冲突并给出当前版本号 |
| 版本历史 | 列出该页面的历史版本，可以一键还原到指定版本 |
| 链接检查 | `GET /wiki/lint` 报告问题（孤立页面、断链等）并给出健康分：≥80 显示为绿色，≥50 显示为黄色，其余为红色 |
| 自动修复 | `POST /wiki/auto-fix` 修复可自动处理的问题并回报修复条数 |
| 删除页面 | 二次确认后删除（服务端返回 204 空响应） |

对应服务端接口：`POST /knowledgebase/:kb/wiki/pages`、`PUT /knowledgebase/:kb/wiki/pages/:slug`、`DELETE /knowledgebase/:kb/wiki/pages/:slug`、`GET /knowledgebase/:kb/wiki/revisions/:slug`、`POST /knowledgebase/:kb/wiki/revert`、`GET /knowledgebase/:kb/wiki/lint`、`POST /knowledgebase/:kb/wiki/auto-fix`。注意 Wiki 这一组接口的路径是 `knowledgebase`（单数、无连字符），与知识库本体的 `knowledge-bases` 不同。


## 添加文档

文档标签页右上角的 **「+ 添加文档」** 菜单提供四种写入方式，都通过宿主桥接触发服务端的 ingest 接口：

| 入口 | 行为 |
| --- | --- |
| 上传文档 | 选择一个或多个本地文件，逐个上传（服务端一次只收一个文档，所以排队上传而不是并发）；单个文件超过 50 MB 会被拦下并提示 |
| 上传文件夹 | 选择一个目录，把目录里的文件逐个上传，并保留目录层级作为文件夹路径 |
| 导入网页 | 填一个网址，服务端抓取网页并抽取正文入库（受服务端 SSRF 白名单限制，解析不了的域名会被服务端拒绝，错误原样提示） |
| 在线编辑 | 直接写 Markdown 标题和正文，可以「暂存草稿」或「发布入库」 |

上传成功后文档列表会自动刷新，顶部会显示本次成功上传的数量；单个文件失败时错误会逐条列出，不影响其它文件。

浏览器不直接连服务端：文件字节由浏览器发给宿主桥接（`/api/dsh-cntokenworld-kb/upload-file`），宿主用已保存的凭据转发给服务端的 `POST /knowledge-bases/:id/knowledge/file`（multipart），网页导入与在线编辑分别对应 `…/knowledge/url` 与 `…/knowledge/manual`。密钥始终留在宿主。

## 设置分区与对话范围

插件把配置表单挂进了 DSH 的设置窗口，作为 **知识库设置** 分区，紧挨着通用设置与模型设置；插件管理器里的插件页显示的是同一份表单。表单里的内容：服务地址、API Key（只写不读）、租户 ID、默认检索范围（知识库 ID）、Agent ID、工具名前缀与开关、检索条数、片段长度、请求 / 问答超时、资源链接类型。

服务地址**没有默认值**：插件不预置任何地址，要连哪个部署由你自己填。没填之前，宿主不会拿一个残缺地址去请求服务，而是直接提示去设置里补上这个字段。

对话输入框下方还有一个 **知识库选择器**（书本图标）：全部知识库 / 单选 / 多选。它保存的是「这一次对话能检索哪些知识库」，范围按 **对话选择 → 插件设置里的知识库 ID → 凭据可见的全部** 的顺序决定，模型在参数里写明的 `knowledge_base_ids` 只能在这个范围之内挑选。

服务端不记忆这个选择：CntokenWorld 的会话只有标题与描述，没有知识库字段（`PUT /sessions/:id` 只改标题与描述），所以每次请求都要重新带上 `knowledge_base_ids` 数组。本插件因此在宿主进程里按会话 ID 保存范围（`dist/scope.js`），浏览器通过桥接路由 `POST /api/dsh-cntokenworld-kb/session-scope` 写入，工具在下一次调用时读取它并翻译成请求里的 `knowledge_base_ids`。

## 文件预览

点击文档列表里的文件，右侧直接渲染**原始文件**，不是只有解析文本：

| 格式 | 预览方式 |
| --- | --- |
| 图片（png / jpg / gif / webp …） | 直接显示图片 |
| PDF | 浏览器内置阅读器（Chromium PDF viewer） |
| Word（.docx） | 内置 `docx-preview` 渲染成排版好的正文，保留标题、表格与页眉页脚 |
| 文本（md / txt / json / html …） | 直接显示文本 |
| 其他 Office 格式（xlsx / pptx / doc） | 浏览器无法渲染，回退显示服务端解析出的片段，可下载原文件 |

预览之下始终显示服务端解析出的分段、摘要与文件信息（大小、类型、解析状态、更新时间、目录）。

## 图谱动画

图谱用 **d3-force** 做真实的力学模拟（velocity Verlet 积分 + tick 事件驱动 canvas 重绘），不是一次性算完的静态布局：

- 节点之间有斥力、连线有弹簧、节点之间有碰撞，页面加载时节点会自然散开并稳定下来；
- 可以拖动任意节点，拖动时它会被钉住（`fx/fy`），周围的邻居跟着一起动，松手后重新参与模拟；
- 滚轮以光标为中心缩放，空白处拖动平移；
- 「重新布局」按钮重新加热模拟，让整张图重新散开；
- 点击节点会跳到 Wiki 标签页并打开对应的文章。

d3 的 `d3-force`、`d3-quadtree`、`d3-dispatch`、`d3-timer` 四个包以 UMD 形式内置在 `src/client/vendor/d3-force.js`，不依赖 CDN。

## 深色模式

面板与插件设置页的颜色全部来自宿主设计系统的 `--dsw-alias-*` 语义 token，因此跟随宿主的浅色 / 深色主题自动切换：

| 位置 | 使用的 token |
| --- | --- |
| 主按钮 | `--dsw-alias-button-primary-fill` + `--dsw-alias-label-primary-foreground`，悬停 `--dsw-alias-button-primary-hover` |
| 次按钮 / 危险按钮 | 描边 `--dsw-alias-border-l3`，危险色 `--dsw-alias-state-error-primary`，悬停 `--dsw-alias-interactive-bg-hover-danger` |
| 强调色（选中、链接、图标） | `--dsw-alias-state-business-primary`（宿主深色下自动换成更亮的蓝） |
| 悬停背景 | `--dsw-alias-interactive-bg-hover` / `-hover-solid` |
| 卡片与浮层 | `--dsw-alias-card-fill`、`--dsw-specific-menu` + `--dsw-elevation-prominent` |
| 遮罩 | `--dsw-alias-bg-mask-1`（弹窗）、`--dsw-alias-bg-mask-photo`（灯箱） |
| 徽章 | 成功 `--dsw-alias-state-success-primary`、警告 `--dsw-alias-state-warn-primary`、错误 `--dsw-alias-state-error-primary` |
| 焦点环与圆角 | `--dsw-focus-ring-width` + `--dsw-focus-ring-color`、`--dsw-radius-*` |

图谱画布的颜色不能直接用 CSS 变量，所以画的时候从画布元素上读 `--cwkb-graph-edge`、`--cwkb-graph-label` 等自定义属性；宿主切换主题（`body[data-ds-dark-theme]`）时画布会重绘，深色下文字与连线依然清晰。

![在插件页面配置 CntokenWorld 知识库工具](preview.svg)

> 面板本身在浏览器里运行，但它不持有 API Key：浏览器只向宿主发请求（`/api/dsh-cntokenworld-kb/*`），由宿主用已保存的凭据去读知识库，密钥不会下发到前端。
