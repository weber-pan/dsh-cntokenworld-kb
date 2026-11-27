# dsh-cntokenworld-kb

DeepSeek Harness 插件：把 CntokenWorld 知识库接进会话，提供检索、读原文与带引用问答四个只读工具。

## 安装

```bash
cd dsh-cntokenworld-kb
pnpm install            # 安装依赖（schemastery）
```

然后在 DSH 的插件管理器里安装这个本地 bundle（Install from path），或者用：

```bash
dsh plugin --profile desktop add /绝对路径/dsh-cntokenworld-kb
```

安装后重启 DSH，让新的 JS module generation 生效。

## 配置

插件的配置全部在 **插件管理器 → 插件页 → dsh-cntokenworld-kb** 里填写，不需要 export 环境变量：

| 配置项 | 说明 | 默认值 |
| --- | --- | --- |
| 服务地址 | 知识库服务根地址，插件自动补全 `/api/v1` | `http://14.177.68.14/api/v1` |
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

## 知识库面板

插件页面的配置表单下方是「知识库」面板：

- 列出当前凭据可见的知识库；
- 展开某个知识库可以看到其中的文件（文件名、类型、大小、解析状态、更新时间），并支持翻页。

面板本身在浏览器里运行，但它不持有 API Key：浏览器只向宿主发请求（`/api/dsh-cntokenworld-kb/*`），由宿主用已保存的凭据去读知识库，密钥不会下发到前端。

## 工具

| 工具 | 作用 |
| --- | --- |
| `cntokenworld_kb_list_knowledge_bases` | 列出当前凭据可见的知识库 |
| `cntokenworld_kb_search` | 向量 + 关键词混合检索，返回带文档 ID 与分数的原文片段 |
| `cntokenworld_kb_read_document` | 按顺序重组某篇文档的片段，支持分页 |
| `cntokenworld_kb_ask` | 委派服务端 RAG / agent 流水线，返回带引用的答案 |

## 限制

- 只读：不会上传、修改或删除任何文档。
- API Key 需要服务端具备 `retrieve` 权限；`ask` 还需要 `chat` 权限。
- 凭据从配置读取，不是交互式登录。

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
│   ├── tools.js         # 四个工具定义
│   ├── render.js        # 工具输出渲染
│   └── settings.js      # 客户端配置页 + 知识库面板（Plugin Manager）
├── locale/              # en.json / zh.json
├── docs/                # DETAIL.md / DETAIL.zh.md / preview.svg
└── icon.svg
```
