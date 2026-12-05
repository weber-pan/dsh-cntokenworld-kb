# 知识库设置面板

设置面板是插件自有的一层界面：它与上传弹窗解耦，改一次对之后入库的每一篇文档生效。
本文写清它的分组、与服务端 section 的对应关系，以及字段命名的唯一出处。

![设置面板（浅色）](shots/kb-settings-light.png)

## 1. 入口

面板有两个入口，都不经过上传弹窗：

| 入口 | 位置 | 说明 |
| --- | --- | --- |
| 知识库卡片 | 卡片右上角的齿轮按钮 | 不用打开知识库就能改它的设置 |
| 面板工具栏 | 打开某个知识库后，工具栏里的「设置」 | 已经在库里了，顺手改设置 |

## 2. 分组与服务端 section

面板按人读的方式分成五组，**分组是阅读顺序，不是传输格式**：六个模型选择器分属五个服务端
section，面板把它们放在一起，因为人就是这么想的。

真正决定请求体的是**服务端 section**。下表左列是插件的分组，中列是服务端的 section，
右列是该 section 里被面板写到的字段。

| 面板分组 | 服务端 section | 字段（插件名 → 服务端名） |
| --- | --- | --- |
| 解析配置 | `chunking_config` | `strategy` → `strategy`<br>`chunkSize` → `chunk_size`<br>`chunkOverlap` → `chunk_overlap`<br>`separators` → `separators`<br>`enableParentChild` → `enable_parent_child`<br>`parentChunkSize` → `parent_chunk_size`<br>`childChunkSize` → `child_chunk_size`<br>`parserEngineRules` → `parser_engine_rules` |
| 模型配置 | 顶层 | `embeddingModelId` → `embedding_model_id`<br>`summaryModelId` → `summary_model_id` |
| 模型配置 | `question_generation_config` | `questionModelId` → `model_id` |
| 模型配置 | `auto_tag_config` | `autoTagModelId` → `model_id` |
| 模型配置 | `profile_config` | `profileModelId` → `model_id` |
| 模型配置 | `wiki_config` | `wikiSynthesisModelId` → `synthesis_model_id` |
| 索引与流水线 | `indexing_strategy` | `vectorEnabled` → `vector_enabled`<br>`keywordEnabled` → `keyword_enabled`<br>`wikiEnabled` → `wiki_enabled`<br>`graphEnabled` → `graph_enabled` |
| 索引与流水线 | `wiki_config` | `autoGenerate` → `auto_generate`<br>`extractionGranularity` → `extraction_granularity` |
| 存储与向量库 | 顶层 | `storageBackendId` → `storage_backend_id` |
| 存储与向量库 | 顶层 | `vectorStoreId` → `vector_store_id`（只读，不写） |
| 高级项 | — | 两个绑定的只读事实，不产生请求 |

一个服务端 section 可以被两个面板分组用到：`wiki_config` 里的合成模型属于「模型配置」，
自动生成与提取粒度属于「索引与流水线」。保存时它们会合并成一个 `wiki_config` 写出去。

## 3. 字段命名的唯一出处

字段名只写一遍：`dist/kb-settings.js`。

- 宿主侧（`dist/bridge.js`）直接 import 它，把草稿转成服务端的请求体；
- 浏览器侧拿不到模块，所以 `scripts/build-client.mjs` 在打包时把里面声明式的那部分
  （`KB_SETTING_UI_SCHEMA`）写进 bundle。两边读的是同一份来源，不会各自漂移。

**新建知识库弹窗（TELE-6）请复用这套命名**，不要再写第二份映射：把同一个文件的字段加进去，
建库弹窗和设置面板就同时认识它。

## 4. 更新语义

服务端对知识库的更新是**按 section 合并**的：请求体里出现的字段被写入，没出现的字段保持原样。

因此插件的保存遵循两条规则：

1. **只发改动的字段。** 宿主侧先读一次服务端当前的设置，和草稿比对，只把差量写进请求体。
   界面上没碰过的设置，服务端一个字节都不会收到。
2. **只发改动的 section。** 一个 section 里没有字段变化，这个 section 整个不出现在请求体里。

差量是在宿主侧算的，不是浏览器侧：基准来自服务端的当前值，而不是浏览器手里那份可能已经
过期的副本。这样别处刚改过的设置不会被一次旧值覆盖回去。

两个字段是特例：

- `parentChunkSize` / `childChunkSize` 只在父子分块打开时写入。开关关着时这两个数字没有
  意义，写进去只会制造一次没有必要的改动。
- `vectorStoreId` 永远不写。服务端在建库时定下向量库，更新接口不收这个字段。

## 5. 只读的两项绑定

| 绑定 | 能否改 | 原因 |
| --- | --- | --- |
| 向量库 | 不能 | 服务端在建库时定下向量库，更新接口不收 `vector_store_id` |
| 存储后端 | 首次绑定可以，绑定后不能 | 服务端允许改绑，但产品上要求创建后不再变动 |

面板上这两项都带「只读」标记和一句原因，不做成灰控件而做成读出来的值加一个徽章：
用户看到的是一个事实，不是一个点不动的输入框。

「存储与向量库」组在尚未绑定时给出可选择的绑定入口；「高级项」组列出两个绑定的标识、引擎、
来源与状态。

向量库没有单独绑定时，服务端给的是空间默认的向量库。这时值写「空间默认向量库」，原因写
「没有单独绑定，使用空间默认的向量库」——不能沿用「创建时定下」那句话，因为它并没有被定下过。

![设置面板（尚未绑定）](shots/kb-settings-unbound.png)

## 6. 枚举

| 字段 | 取值 |
| --- | --- |
| 分块策略 `strategy` | `auto` / `heading` / `heuristic` / `recursive` / `legacy` |
| 提取粒度 `extractionGranularity` | `focused` / `standard` / `exhaustive` |

服务端把「未设置」解释成自己的默认值：策略为空等于 `legacy`，粒度为空等于 `standard`，
`auto_generate` 为空等于「开」。面板按这个含义显示，但存回草稿的仍是服务端给的值，
所以没动过的字段不会因为面板的显示逻辑被写出去。

## 7. 接口

| 动作 | 桥接路由 | 服务端 |
| --- | --- | --- |
| 读取设置 | `knowledge-base-settings` | `GET /knowledge-bases/:id` |
| 保存设置 | `knowledge-base-settings-save` | `PATCH /knowledge-bases/:id` |
| 向量库列表 | `vector-stores` | `GET /vector-stores` |
| 存储后端列表 | `storage-backends` | `GET /storage-backends` |
| 模型列表 | `models` | `GET /models`（已有） |

浏览器只说插件的名字，宿主只说服务端的名字，两套拼写不在同一个请求体里出现。

## 8. 界面约定

- 类名前缀 `cwkb-`，与插件现有界面同一套设计语言；无 `t-` 前缀类名，未引入服务端组件库与图标库。
- 颜色全部取宿主语义变量与 `--cwkb-` 变量族，浅色与深色主题都成立。
- 分隔符是控制字符，输入框里写作 `\n` 这样的可键入形式，保存时转回真实字符。
