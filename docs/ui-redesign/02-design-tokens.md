# 设计令牌与组件规范

> 全部定义在 `src/client/02-design.js`，由 `installDesignStyles()` 注入一次，四个界面样式表
> （panel / settings / scope / meeting）都只消费它，不再各自定义按钮、输入框、徽标。

## 1. 两条不可违反的规则

**颜色不写字面值。** 每一个颜色都是宿主 `--dsw-*` 语义 token 的别名，所以明暗主题、
以及宿主以后新增的主题，全部自动到达。唯一的例外是**分类色**：图谱的 5 个页面类型色、
文档的 9 个家族色——分类色必须在两个主题下都保持可辨识，用主题强调色混出来的分类色
在暗色模式下会全部变成同一个颜色。

**沉默是默认。** 中性色承载表面，强调色只花在「当前 / 选中 / 主操作」三件事上；
hover 只加深边框、不换颜色。深度来自 1px 边框和一级填充变化，**阴影只给真正悬浮的东西**：
菜单、弹窗、进度卡。

## 2. 令牌表

### 2.1 字体与字号

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--cwkb-font` | Inter / Geist / 系统栈 | 全部正文与控件 |
| `--cwkb-font-mono` | SF Mono / JetBrains Mono | 文件后缀、文件夹路径、报错原文 |
| `--cwkb-fs-display` | **18px**（原 16） | 面板标题、详情标题、弹窗标题 |
| `--cwkb-fs-section` | 14px | 卡片标题、分区标题、当前 Tab |
| `--cwkb-fs-title` | 13px | 行标题、知识库名 |
| `--cwkb-fs-body` | 14px | 正文：摘要、Wiki、预览、切片 |
| `--cwkb-fs-ui` | 13px | 按钮、输入框、Tab、行内元信息 |
| `--cwkb-fs-meta` | 12px | 时间戳、计数、辅助说明 |
| `--cwkb-fs-tag` | 11px | 徽标、eyebrow |
| `--cwkb-fs-figure` | **22px**（新增） | 概览条的数字 |

行高：display 1.35 / title 1.45 / ui 1.45 / body 1.7。
字重：400 / 500 / 600。字距：display `-0.012em`，tag `+0.03em`。

**为什么调 display 到 18px**：原来面板标题 16px 与正文 14px 只差 2px，层级靠字重撑着，
在 1180px 宽的面板里读起来像没有标题。18px 让「这是哪儿」和「这是内容」拉开一档。

### 2.2 圆角与间距

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--cwkb-r-tag` | 4px | 徽标、状态点 |
| `--cwkb-r-control` | 6px | 按钮、输入框、类型色块、行 |
| `--cwkb-r-card` | 8px | 卡片、面板、菜单 |
| `--cwkb-r-modal` | 12px | 弹窗 |
| `--cwkb-r-pill` | 999px | 计数徽标 |
| `--cwkb-s-1..8` | 4 / 8 / 12 / 16 / 20 / 24 / 32px | 4px 基数 |
| `--cwkb-control-h` | 32px | 控件高度 |
| `--cwkb-row-h` | **44px**（原 40） | 列表行最小高度 |

**圆角阶梯的逻辑**：控件 6 / 卡片 8 / 弹窗 12 是一套连贯的梯子，读起来像一件东西；
如果全部做成胶囊，读起来像一堆贴纸。

### 2.3 颜色

| 令牌 | 来源 | 用途 |
| --- | --- | --- |
| `--cwkb-bg` | `--dsw-alias-bg-base` | 面板底 |
| `--cwkb-well` | `--dsw-alias-bg-layer-1` | 详情页阅读底（比列表底更安静） |
| `--cwkb-surface` | `--dsw-alias-card-fill` | 卡片 |
| `--cwkb-raised` | `--dsw-alias-bg-layer-2` | 菜单、弹窗、进度卡 |
| `--cwkb-inset` | `--dsw-alias-bg-skeleton` | 凹陷区：筛选面板、骨架、轨道 |
| `--cwkb-field` | `--dsw-specific-input-major` | 输入框底 |
| `--cwkb-hairline` / `-line` / `-line-strong` | `--dsw-alias-border-l1/l2/l3` | 三级边框 |
| `--cwkb-text` / `-text-2` / `-text-3` | `--dsw-alias-label-primary/secondary/tertiary` | 三级文字 |
| `--cwkb-accent` | `--dsw-alias-state-business-primary` | 选中、当前、主操作 |
| `--cwkb-accent-soft` / `-line` | 强调色 11% / 34% 混透明 | 选中底、选中边框 |
| `--cwkb-success` / `-warn` / `-error` | `--dsw-alias-state-*` | 状态 |

### 2.4 文档家族色（唯一允许的字面值）

| 家族 | 色值 | 覆盖类型 |
| --- | --- | --- |
| `doc` | `#2f6fed` | doc / docx / rtf / odt / wps |
| `pdf` | `#d9483b` | pdf |
| `sheet` | `#1f9d63` | xls / xlsx / csv / ods / et |
| `slide` | `#d2711f` | ppt / pptx / odp / dps |
| `image` | `#8b5cf6` | png / jpg / jpeg / gif / webp / bmp / svg / tiff |
| `text` | `#6b7280` | md / txt / json / xml / yaml / html |
| `audio` | `#0e9aa7` | mp3 / wav / m4a / flac / aac / ogg + 视频 |
| `archive` | `#8a6d3b` | zip / rar / 7z / tar / gz |
| `other` | `#8b93a7` | 其余 |

色块本身是**染色标签**（家族色 10% 底 + 26% 边框 + 家族色文字），不是实心块：
一列 20 个实心色块会盖过标题。

## 3. 组件规范

### 3.1 按钮（三个等级）

| 等级 | 类 | 外观 | 何时用 |
| --- | --- | --- | --- |
| 主 | `.cwkb-btn-primary` | 强调色实心 | 提交、创建、添加文档 |
| 次 | `.cwkb-btn` | 透明底 + 1px 边框 | 取消、次要操作 |
| 幽灵 | `.cwkb-btn-ghost` | 无边框，hover 才出现底 | 工具行里「只是可用」的操作 |
| 危险（安静） | `.cwkb-panel-button-danger-quiet` | 红字 + 淡红边框 | 工具栏里的删除入口（实心红属于确认弹窗） |

icon-only 按钮保持 `--cwkb-control-h` 的宽度，这样一排图标按钮和旁边的带字按钮能对齐。

### 3.2 新增组件

| 组件 | 类 | 规范 |
| --- | --- | --- |
| **类型色块** | `.cwkb-type-tile` | 30×30，等宽 9px 大写后缀，`data-family` 决定色系；`.cwkb-type-tile-lg` 拼出完整后缀，用于详情头 |
| **状态** | `.cwkb-status` | 6px 圆点 + 文字，圆点承载颜色、文字承载含义；不再用带底色的胶囊 |
| **分段控件** | `.cwkb-seg` / `.cwkb-seg-item` | 2–3 个互斥视图共用一个外框，当前项填充 + `lv1` 阴影 |
| **筛选开关** | `.cwkb-filter-toggle` | 图标 + 「筛选」+ 激活计数徽标 + 旋转箭头；`data-active` 时强调色 |
| **筛选面板** | `.cwkb-filter-panel` | 列表列内的块（不是弹层），凹陷底，`cwkb-rise` 入场 |
| **概览数字卡** | `.cwkb-stat` | 标签 12px / 数字 22px 半粗等宽 / 说明 12px；`data-tone` 走 warn / error |
| **能力行** | `.cwkb-cap` | 12px 图标 + 12px 文字，无边框无底——是标签，不是按钮 |
| **面包屑** | `.cwkb-crumb` | 根（可点，26px 高）+ 分隔箭头 + 当前项（18px 半粗） |
| **事实表** | `.cwkb-facts` | `dl` 网格，150px 起自适应列 |
| **eyebrow** | `.cwkb-eyebrow` | 11px 大写 `+0.06em` 字距，给一组内容命名而不与内容竞争 |
| **计数徽标** | `.cwkb-count` | 18×16 胶囊，等宽数字；当前 Tab / 激活筛选下换成强调色 |

### 3.3 状态与可访问性

- **焦点环永不删除。** 全部交互控件在 `:focus-visible` 下有 2px 强调色外框 + 1px 偏移；
  新增的 `.cwkb-seg-item` / `.cwkb-filter-toggle` / `.cwkb-crumb-root` 已进清单。
- **颜色不是唯一信息通道。** 状态有文字、类型有后缀、选中行有左侧 2px 强调条。
- **`prefers-reduced-motion`** 下关闭全部入场动画与过渡，骨架换成静态底色。
- **对比度**：正文 `--cwkb-text` 对 `--cwkb-bg`、次要文字 `--cwkb-text-2` 对卡片底，均由宿主
  token 保证；插件不引入任何会降低对比度的叠加层。家族色只用于 30×30 的标签，
  不用于正文。

## 4. 命名与状态约定

- 前缀统一 `cwkb-`；**跨界面复用的进 `02-design.js`，单个界面专用的留在自己的样式表**。
- 状态用 `data-*` 属性而非修饰类：`data-tone` / `data-state` / `data-family` /
  `data-empty` / `data-active` / `data-selected` / `data-readonly`。理由：一个元素同一时刻
  只处于一个状态，属性比类更容易查、也更容易在 DevTools 里改。
- 样式表注入顺序：`design.css` → 四个界面表。界面表可以用更具体的选择器覆盖基础组件，
  但不允许重新定义基础组件。

## 5. 响应式断点

| 断点 | 变化 |
| --- | --- |
| ≤ 1100px | 列表列固定 340px；详情内边距收一档 |
| ≤ 900px | 主体改为纵向堆叠，列表列最高 46%；知识库网格最小列宽 220px |
| ≤ 640px | 头部/标签/详情内边距收到 12px；知识库网格单列；进度卡左右贴边 |

新增的概览条用 `repeat(auto-fit, minmax(150px, 1fr))` 自适应，不新增断点。
