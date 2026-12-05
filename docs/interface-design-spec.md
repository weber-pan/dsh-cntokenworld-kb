# 插件界面设计规范 · cwkb Design Language

> 版本 **v1.0**　适用范围：`dsh-cntokenworld-kb` 客户端全部界面
> 首个消费者：**TELE-8 问答面板**、**TELE-9 知识库设置面板**
> 依据：ZenTao 需求 10「新增界面样式独立性：自有设计语言，不沿用服务端前端实现」
> 唯一真源：`src/client/02-design.js`（令牌 + 基础组件）、`src/client/01-styles.js`（面板布局）、`src/client/30-settings.js`（表单布局）
> 配套记录：`docs/ui-redesign/02-design-tokens.md`（TELE-2/3 重构过程记录，非规范）

---

## 0. 怎么用这份文档

### 0.1 三类问题，三张表

| 你要做什么 | 查哪一节 |
| --- | --- |
| 我要写一个颜色 / 尺寸 / 间距 | §2 变量、§3 排版、§4 间距 |
| 我要写一个控件（按钮、输入框、弹窗、空态…） | §5 既有控件形态——**先查有没有已有类，不要新写** |
| 我要搭一个界面（问答面板 / 设置面板） | §6 共用骨架——直接照抄结构 |
| 我想知道什么不能做 | §8 禁止项（红线） |
| 我要交付前自查 | §9 验收判据 |

### 0.2 新增界面的落地顺序

1. **先查 §5**。已有类能用的直接用，不新写 CSS。新写只允许在「该界面专用样式表」里加，且必须以 `cwkb-` 开头。
2. **再查 §6**。问答面板与设置面板的骨架已经定好，照结构填内容。
3. **所有颜色走 §2**。宿主语义变量 → `--cwkb-*` 别名 → 组件。任何字面色值都是 bug。
4. **写完跑 §9 的自查命令**。命令必须全绿。
5. **渲染实拍**。`.preview/render.mjs` 能用真实宿主 token 把面板渲染成图（见 §9.3），浅色深色各一张。

### 0.3 先看一眼目标长什么样

规范里的每个数字都来自真实渲染，不是设想：

- `docs/ui-redesign/shots/after-grid.png` / `after-grid-dark.png` —— 知识库列表（浅色 / 深色）
- `docs/ui-redesign/shots/after-docs.png` / `after-docs-dark.png` —— 文档工作台
- `docs/ui-redesign/shots/after-scope.png` —— 范围选择器

**新界面必须长成这个样子。** 卡片无阴影、1px 发丝线、强调色只出现在当前/选中/主操作、控件一律 32px 高、圆角 6/8/12——这些是可对照的硬指标，不是形容。

### 0.4 文件放在哪、叫什么名

- 新界面样式表新建 `src/client/<两位序号>-<名字>.js`，例如 `35-faq.js`。
- **序号必须大于 `02`**。`scripts/build-client.mjs` 按文件名排序拼接成一个脚本，后面的片段才能用前面片段里的 `DESIGN_CSS`、`DICT`、`Icon`、`installDesignStyles()`。放在 `02` 之前会在运行时拿到 `undefined`。
- 样式表命名 `<名字>_CSS`，安装函数 `install<名字>Styles()`，注入标签 `${NS}/<名字>.css`。
- 界面样式表**只做排布**，不重定义基础组件。需要覆盖基础组件时写更具体的选择器（例：`.cwkb-page .cwkb-row { ... }`）。

---

## 1. 边界：谁负责什么

| 层 | 归属 | 规则 |
| --- | --- | --- |
| **宿主（DeepSeek Harness）** | 配色、字体、主题、深浅色、焦点环、滚动条 | 插件只消费，不复制，不重定义 |
| **插件（cwkb）** | 全部布局、控件形态、图标几何、交互反馈、空态与错误态 | 插件自有，自成一套，不沿用服务端前端 |
| **服务端（WeKnora）** | 数据与资源：知识库、文档、问答条目、模型清单、设置项取值 | 服务端**不提供呈现层**，插件自行决定怎么画 |

**功能上可以对齐服务端的语义与字段**（接口契约必须一致），**呈现层必须自有**。

多模态、画廊这类界面，服务端返回的是图片 URL、尺寸、类型这类数据；插件决定用什么卡片、什么网格、什么占位来呈现。**不得**把服务端前端的 DOM 结构、类名、样式表、图标资源搬过来。

---

## 2. 颜色与变量

### 2.1 三层模型

```
--dsw-*        宿主语义变量（唯一色源，宿主发，明暗主题自动跟随）
   ↓ 别名（在 body 上声明）
--cwkb-*       插件自有变量族（语义别名 + 尺寸 + 动效）
   ↓ 消费
.cwkb-*        组件类
```

**规则**：组件样式里**只能**出现 `var(--cwkb-*)`，偶尔为了读直接用 `var(--dsw-*)`（例如主按钮底色 `--dsw-alias-button-primary-fill`）——这是允许的，因为那也是宿主 token。

### 2.2 为什么别名必须声明在 `body` 上（别改成 `:root`）

宿主把 `--dsw-*` 声明在 `body` 上（深色覆盖是 `body[data-ds-dark-theme]`），**不在根元素**。

CSS 自定义属性里的 `var()` 在**声明它的那个元素**上做替换。所以把 `--cwkb-bg: var(--dsw-alias-bg-base)` 写在 `:root` 上时，它会在根元素的计算值里找 `--dsw-alias-bg-base`——根元素上没有，找不到，属性变成「计算值时无效」，结果是空字符串，消费它的每一条声明**整条作废**。表现就是面板没有底色、没有边框。

写在 `body` 上则无论宿主选了哪个元素都能解析（`var()` 会解析元素自己的计算值，含继承来的）。而且宿主的深色覆盖选择器权重高于裸 `body`，这些别名会自己重新解析到深色 token 上。

> **结论：插件的 token 块必须留在 `body` 上。改成 `:root` 是重大回归。**

### 2.3 宿主语义变量清单（可直接用）

宿主一共 **237** 个 `--dsw-*` 变量，全部声明在 `body` 与 `body[data-ds-dark-theme]` 上。以下是插件界面实际会用到的分组。**其余变量存在但本插件暂不使用**，需要时按附录 A 的方法自助查询。

#### 表面与背景

| 变量 | 用途 | 插件对应别名 |
| --- | --- | --- |
| `--dsw-alias-bg-base` | 页面底色 | `--cwkb-bg` |
| `--dsw-alias-bg-layer-1` | 一级浮层 / 阅读底 | `--cwkb-well` |
| `--dsw-alias-bg-layer-2` | 二级浮层 / 菜单 / 弹窗底 | `--cwkb-raised` |
| `--dsw-alias-bg-layer-3` | 三级浮层 | — |
| `--dsw-alias-bg-skeleton` | 凹陷区 / 骨架屏 / 轨道 | `--cwkb-inset` |
| `--dsw-alias-card-fill` | 卡片底 | `--cwkb-surface` |
| `--dsw-alias-card-fill-hover` | 卡片 hover 底 | `--cwkb-surface-hover` |
| `--dsw-alias-card-tile-fill` | 卡片块底 | — |
| `--dsw-alias-bg-overlay` | 覆盖层 | — |
| `--dsw-alias-bg-document-preview` | 文档预览底 | — |
| `--dsw-alias-bg-document-selection` | 选中区底 | `--cwkb-selected` |
| `--dsw-alias-bg-multi-select` | 多选区底 | — |
| `--dsw-alias-bg-module-platform` | 平台模块底 | — |
| `--dsw-alias-bg-mask-1` / `-2` / `-3` | 三级遮罩 | 弹窗遮罩用 `-1` |
| `--dsw-alias-bg-mask-drop` / `-photo` | 拖放 / 图片遮罩 | 灯箱遮罩用 `-photo` |

#### 边框

| 变量 | 用途 | 插件对应别名 |
| --- | --- | --- |
| `--dsw-alias-border-l1` | 发丝线（最弱分隔） | `--cwkb-hairline` |
| `--dsw-alias-border-l2` | 常规边框（控件） | `--cwkb-line` |
| `--dsw-alias-border-l3` | 强边框（hover、状态） | `--cwkb-line-strong` |
| `--dsw-alias-border-l4` | 最强边框（浮层描边） | `--dsw-elevation-stroke-color` 的默认来源 |
| `--dsw-alias-border-selected` | 选中描边 | — |
| `--dsw-alias-border-inverted` / `-inverted2` | 反色描边 | — |

#### 文字

| 变量 | 用途 | 插件对应别名 |
| --- | --- | --- |
| `--dsw-alias-label-primary` | 正文主色 | `--cwkb-text` |
| `--dsw-alias-label-secondary` | 次要文字 | `--cwkb-text-2` |
| `--dsw-alias-label-tertiary` | 三级文字 / 辅助说明 | `--cwkb-text-3` |
| `--dsw-alias-label-primary-foreground` | 强调色之上的文字 | `--cwkb-on-accent` |
| `--dsw-alias-label-primary-dimmed` / `-inverted` / `-on-color` | 弱化 / 反色文字 | 灯箱文字用 `-inverted` |
| `--dsw-alias-label-caption` | 字幕 | — |
| `--dsw-alias-label-dimmed` | 极弱文字 | — |

#### 交互态

| 变量 | 用途 | 插件对应别名 |
| --- | --- | --- |
| `--dsw-alias-interactive-bg-hover` | hover 底 | `--cwkb-hover` |
| `--dsw-alias-interactive-bg-active` | 按下 / 选中底 | `--cwkb-active` |
| `--dsw-alias-interactive-bg-hover-danger` | 危险项 hover 底 | 菜单危险项 |
| `--dsw-alias-interactive-bg-hover-accent` / `-solid` | 强调 hover | — |

#### 状态

| 变量 | 用途 | 插件对应别名 |
| --- | --- | --- |
| `--dsw-alias-state-business-primary` | 业务强调色（插件的 accent） | `--cwkb-accent` |
| `--dsw-alias-state-business-tertiary` | 强调色弱底 | — |
| `--dsw-alias-state-success-primary` | 成功 | `--cwkb-success` |
| `--dsw-alias-state-success-tertiary` | 成功弱底 | `--cwkb-success-soft` |
| `--dsw-alias-state-warn-primary` | 警告 | `--cwkb-warn` |
| `--dsw-alias-state-warn-label` | 警告文字色（保证可读） | 警告文字直接用 |
| `--dsw-alias-state-warn-tertiary` | 警告弱底 | `--cwkb-warn-soft` |
| `--dsw-alias-state-error-primary` | 错误 | `--cwkb-error` |
| `--dsw-alias-state-error-secondary` | 错误次级 | — |
| `--dsw-alias-state-done-primary` | 完成 | — |
| `--dsw-alias-state-idle-primary` | 空闲 | — |

#### 按钮

| 变量 | 用途 |
| --- | --- |
| `--dsw-alias-button-primary-fill` / `-hover` / `-dimmed` | 主按钮底 |
| `--dsw-alias-button-ghost-active-fill` / `-hover` / `-border` | 幽灵按钮按下态 |
| `--dsw-alias-button-contrast-fill` | 反色按钮 |
| `--dsw-alias-button-elevated-fill` | 抬升按钮 |
| `--dsw-alias-button-floating-fill` / `-hover` | 悬浮按钮 |
| `--dsw-alias-button-info-fill` / `-hover` | 信息按钮 |
| `--dsw-alias-button-tool-bar-fill` / `-hover` / `-invisible` | 工具栏按钮 |

#### 浮层、菜单、提示

| 变量 | 用途 |
| --- | --- |
| `--dsw-menu-surface-fill` | 菜单面底色 |
| `--dsw-specific-menu` | 菜单面底色（更具体，优先） |
| `--dsw-alias-tooltip-bg` / `-label` / `-key-bg` | 提示气泡 |
| `--dsw-alias-toast-bg` / `-label` / `-action` | 轻提示 |
| `--dsw-alias-hovercard-bg` / `-label-primary` 等 | 悬浮卡 |

#### 专用

| 变量 | 用途 | 插件对应别名 |
| --- | --- | --- |
| `--dsw-specific-input-major` | 输入框底 | `--cwkb-field` |
| `--dsw-specific-selector` | 选择器底 | — |
| `--dsw-specific-bubble` / `-highlight` | 气泡 | — |
| `--dsw-specific-tip` / `-guide-hero` | 引导 | — |
| `--dsw-specific-sidebar-fill` 等 | 侧栏 | 插件一般不直接用 |

#### 阴影、高度、遮罩、焦点

| 变量 | 值 | 用途 | 插件对应别名 |
| --- | --- | --- | --- |
| `--dsw-shadow-lv1` | `0 2px 4px rgba(0,0,0,.05)` | 最弱阴影 | 分段控件当前项 |
| `--dsw-shadow-lv2` | 双层柔光 | 菜单阴影 | `--cwkb-shadow-menu` |
| `--dsw-shadow-lv3` | 强阴影 | — | — |
| `--dsw-elevation-prominent` | 描边 + 双层柔光 | 弹窗阴影 | `--cwkb-shadow-modal` |
| `--dsw-elevation-panel` / `-soft` | 面板 / 柔光高度 | — |
| `--dsw-elevation-stroke-color` | 描边色（默认 `--dsw-alias-border-l4`） | — |
| `--dsw-mask-blur` | 遮罩模糊（默认 `none`） | — |
| `--dsw-menu-backdrop-filter` | 菜单毛玻璃（默认 `blur(40px) saturate(150%)`） | — |
| `--dsw-focus-ring-width` | `2px`（声明在 `:root`） | 焦点环宽度 | — |
| `--dsw-focus-ring-color` | 键盘态取 accent；指针态被宿主置为 `transparent` | 焦点环颜色 | 回退到 `--cwkb-accent` |

#### 静态色板

`--dsw-static-*`（neutral / bluish / blue / deepseek / green / red / amber / violet）共约 80 个，是**调色板不是语义**。插件**不使用**它们——语义不明的色值正是「风格漂移」的源头。唯一的例外见 §2.5。

### 2.4 `--cwkb-*` 变量族全清单（照抄 `02-design.js`）

**新增界面直接用这些别名，不要自造新的 `--cwkb-*` 名字。** 若确实需要新的别名，先加到 `02-design.js` 的 token 块里，让它有唯一出处。

#### 字体

| 变量 | 值 | 用途 |
| --- | --- | --- |
| `--cwkb-font` | Inter / Geist / 系统栈 | 全部正文与控件 |
| `--cwkb-font-mono` | SF Mono / JetBrains Mono | 后缀、路径、报错原文、等宽数字 |

#### 字号与行高

| 变量 | 值 | 用途 |
| --- | --- | --- |
| `--cwkb-fs-display` | `18px` | 面板标题、详情标题、弹窗标题 |
| `--cwkb-fs-section` | `14px` | 卡片标题、分区标题、当前 Tab |
| `--cwkb-fs-title` | `13px` | 行标题、知识库名 |
| `--cwkb-fs-body` | `14px` | 正文：摘要、Wiki、预览、切片 |
| `--cwkb-fs-ui` | `13px` | 按钮、输入框、Tab、行内元信息 |
| `--cwkb-fs-meta` | `12px` | 时间戳、计数、辅助说明 |
| `--cwkb-fs-tag` | `11px` | 徽标、eyebrow |
| `--cwkb-fs-figure` | `22px` | 概览数字 |

行高：`--cwkb-lh-display: 1.35` / `--cwkb-lh-title: 1.45` / `--cwkb-lh-ui: 1.45` / `--cwkb-lh-body: 1.7`
字重：`--cwkb-fw-regular: 400` / `--cwkb-fw-medium: 500` / `--cwkb-fw-semibold: 600`
字距：`--cwkb-track-display: -0.012em`（标题）/ `--cwkb-track-tag: 0.03em`（徽标）

> **阶梯是短的，间隔是宽的。** 不要新增 15px 或 16px。正文 14px 是中轴，控件从上、标题从下各让开至少 1px。混用 12/13/14/15/16 会让面板读起来像噪音。

#### 圆角

| 变量 | 值 | 用途 |
| --- | --- | --- |
| `--cwkb-r-tag` | `4px` | 徽标、状态点、骨架 |
| `--cwkb-r-control` | `6px` | 按钮、输入框、chip、行 |
| `--cwkb-r-card` | `8px` | 卡片、菜单、进度卡 |
| `--cwkb-r-modal` | `12px` | 弹窗 |
| `--cwkb-r-pill` | `999px` | 计数徽标、开关 |

> 控件 6 / 卡片 8 / 弹窗 12 是一套连贯的梯子，读起来像一件东西。全部做成胶囊，读起来像一堆贴纸。

#### 间距（4px 基数）

`--cwkb-s-1: 4px`　`--cwkb-s-2: 8px`　`--cwkb-s-3: 12px`　`--cwkb-s-4: 16px`　`--cwkb-s-5: 20px`　`--cwkb-s-6: 24px`　`--cwkb-s-8: 32px`

#### 尺寸

| 变量 | 值 | 用途 |
| --- | --- | --- |
| `--cwkb-control-h` | `32px` | 按钮 / 输入框 / 下拉 的统一高度 |
| `--cwkb-row-h` | `44px` | 列表行最小高度 |

#### 颜色（全部是宿主别名）

```
--cwkb-accent        = --dsw-alias-state-business-primary
--cwkb-accent-soft   = color-mix(in srgb, accent 11%, transparent)
--cwkb-accent-line   = color-mix(in srgb, accent 34%, transparent)
--cwkb-on-accent     = --dsw-alias-label-primary-foreground

--cwkb-surface       = --dsw-alias-card-fill
--cwkb-surface-hover = --dsw-alias-card-fill-hover
--cwkb-raised        = --dsw-alias-bg-layer-2
--cwkb-inset         = --dsw-alias-bg-skeleton
--cwkb-field         = --dsw-specific-input-major（回退 --dsw-alias-bg-layer-1）
--cwkb-bg            = --dsw-alias-bg-base
--cwkb-well          = --dsw-alias-bg-layer-1

--cwkb-hairline      = --dsw-alias-border-l1
--cwkb-line          = --dsw-alias-border-l2
--cwkb-line-strong   = --dsw-alias-border-l3

--cwkb-text   = --dsw-alias-label-primary
--cwkb-text-2 = --dsw-alias-label-secondary
--cwkb-text-3 = --dsw-alias-label-tertiary

--cwkb-hover    = --dsw-alias-interactive-bg-hover
--cwkb-active   = --dsw-alias-interactive-bg-active
--cwkb-selected = --dsw-alias-bg-document-selection

--cwkb-success / -warn / -error          = --dsw-alias-state-*-primary
--cwkb-success-soft / -warn-soft         = --dsw-alias-state-*-tertiary
--cwkb-error-soft                       = color-mix(in srgb, error 10%, transparent)

--cwkb-shadow-menu  = --dsw-shadow-lv2
--cwkb-shadow-modal = --dsw-elevation-prominent
```

#### 动效

`--cwkb-ease: cubic-bezier(.2, .8, .2, 1)`　`--cwkb-dur: 160ms`

只有入场动效，没有循环动效；骨架屏的微光除外。

### 2.5 颜色硬编码白名单（只有这些，且只在 `02-design.js` 里）

| 类别 | 变量 | 值 | 为什么允许 |
| --- | --- | --- | --- |
| 页面类型色 | `--cwkb-type-index` | `#8b5cf6` | 分类色必须在明暗两套主题下都能辨认；用主题强调色混出来的话，暗色模式下五个类型会变成同一个颜色 |
| | `--cwkb-type-summary` | `#2f6fed` | |
| | `--cwkb-type-entity` | `#22a06b` | |
| | `--cwkb-type-concept` | `#e8833a` | |
| | `--cwkb-type-other` | `#8b93a7` | |
| 文档家族色 | `--cwkb-fam-doc` | `#2f6fed` | 同上。一列 40 个文件靠色块 + 后缀被扫视识别 |
| | `--cwkb-fam-pdf` | `#d9483b` | |
| | `--cwkb-fam-sheet` | `#1f9d63` | |
| | `--cwkb-fam-slide` | `#d2711f` | |
| | `--cwkb-fam-image` | `#8b5cf6` | |
| | `--cwkb-fam-text` | `#6b7280` | |
| | `--cwkb-fam-audio` | `#0e9aa7` | |
| | `--cwkb-fam-archive` | `#8a6d3b` | |
| | `--cwkb-fam-other` | `#8b93a7` | |

**白名单之外的任何字面色值都是 bug。** 需要新的分类色时，先在 `02-design.js` 的白名单里加，并在此文档 §2.5 登记；不允许在业务代码里就地写死。

### 2.6 颜色使用规则

1. **写别名，不写值。** `color: var(--cwkb-text-2)`。
2. **强调色只花在三件事上**：当前（current）、选中（selected）、主操作（primary action）。hover 只加深边框，不换颜色。
3. **深度来自 1px 边框 + 一级填充变化**，不是阴影。阴影只给真正悬浮的东西：菜单、弹窗、进度卡。
4. **状态不靠颜色单独承载**。圆点 + 文字、徽标 + 文案一起给。
5. **弱化态用 `color-mix`，不用 `opacity`**，避免叠在复杂底色上时对比度失控。唯一例外是禁用态 `opacity: .5`（宿主已有先例）。
6. **不要用 `background: white`** 这类硬编码，也不要写 `border: 1px solid #eee`。

---

## 3. 排版

| 场景 | 字号 | 字重 | 行高 |
| --- | --- | --- | --- |
| 面板 / 弹窗标题 | `--cwkb-fs-display` 18px | semibold 600 | 1.35 |
| 分区 / 卡片标题 | `--cwkb-fs-section` 14px | semibold 600 | 1.45 |
| 列表行标题 | `--cwkb-fs-title` 13px | medium 500 | 1.45 |
| 正文（摘要 / 预览 / 条目内容） | `--cwkb-fs-body` 14px | regular 400 | 1.7 |
| 控件文字 | `--cwkb-fs-ui` 13px | medium 500 | 1.45 |
| 元信息 / 辅助说明 | `--cwkb-fs-meta` 12px | regular 400 | 1.45 |
| 徽标 / eyebrow | `--cwkb-fs-tag` 11px | medium 500 / semibold 600 | 1.3 |

- **eyebrow**（`.cwkb-eyebrow`）：11px、大写、`letter-spacing: .06em`、文字色 `--cwkb-text-3`。用来给一组内容命名，不与内容竞争。
- **元信息**（时间、计数、大小）一律 `--cwkb-fs-meta` + `font-variant-numeric: tabular-nums`，数字列才能对齐。
- **标题不写句号**，正文才写。
- **长文本**：行标题 `text-overflow: ellipsis; white-space: nowrap`；正文 `overflow-wrap: anywhere`。禁止 `word-break: break-all`。

---

## 4. 间距与尺寸节奏

### 4.1 间距配方（照抄，别现算）

| 场景 | 配方 |
| --- | --- |
| 面板左右内边距 | `var(--cwkb-s-4)` 16px |
| 面板头部内边距 | `var(--cwkb-s-2) var(--cwkb-s-4)` |
| Tab 行内边距 | `0 var(--cwkb-s-4)`，Tab 高度 40px |
| 列表列内边距 | `0 var(--cwkb-s-2) var(--cwkb-s-3)`（滚动区） |
| 列表行内边距 | `8px 8px 8px 10px`（左多 2px 给选中条） |
| 卡片内边距 | `var(--cwkb-s-3)` 12px |
| 设置页卡片头 | `var(--cwkb-s-4) var(--cwkb-s-4) var(--cwkb-s-3)` |
| 设置页表单行 | `var(--cwkb-s-3) 0`（行间 1px 发丝线） |
| 弹窗头 | `var(--cwkb-s-4) var(--cwkb-s-5) var(--cwkb-s-3)` |
| 弹窗体 | `0 var(--cwkb-s-5) var(--cwkb-s-4)` |
| 弹窗底 | `var(--cwkb-s-3) var(--cwkb-s-5) var(--cwkb-s-4)` |
| 元素之间的小间距 | `var(--cwkb-s-2)` 8px |
| 分区之间 | `var(--cwkb-s-4)` / `var(--cwkb-s-5)` |

### 4.2 固定尺寸

| 东西 | 尺寸 |
| --- | --- |
| 按钮 / 输入框 / 下拉高度 | 32px（`--cwkb-control-h`） |
| 列表行最小高度 | 44px（`--cwkb-row-h`） |
| 类型色块 | 30×30（`.cwkb-type-tile`） |
| chip | 高 24px |
| 徽标 | 高 18px |
| 计数徽标 | 最小宽 18px，高 16px |
| 行内「更多」按钮 | 24×24 |
| 开关 | 36×20，滑块 16×16，开启位移 16px |
| 弹窗宽度 | `min(560px, 100%)`，最大高 `calc(100vh - 48px)` |
| 进度卡 | 宽 300px，右下角 `var(--cwkb-s-5)` |

### 4.3 响应式断点

| 断点 | 变化 |
| --- | --- |
| ≤ 1100px | 列表列固定 340px；详情内边距收一档 |
| ≤ 900px | 主体纵向堆叠；列表列最高 46%；网格最小列宽 220px |
| ≤ 640px | 头部 / Tab / 详情内边距收到 12px；网格单列；表单行改为单列（标签在上、控件在下）；进度卡左右贴边 |

新增界面优先用 `auto-fill` / `auto-fit` 自适应，**不要新增断点**。确实需要新断点时，先看能不能用 `minmax()` 解决。

---

## 5. 既有控件形态（**先查这里，不要新写**）

下列类名全部已存在于 `src/client/`。**能用就用**；新增样式只允许写更具体的选择器覆盖，不允许重新定义。

### 5.1 按钮

| 类 | 外观 | 何时用 |
| --- | --- | --- |
| `.cwkb-btn-primary` / `.cwkb-panel-button-primary` | 强调色实心 | 提交、创建、添加、保存 |
| `.cwkb-btn` / `.cwkb-panel-button` | 透明底 + 1px 边框 | 取消、次要操作 |
| `.cwkb-btn-ghost` / `.cwkb-panel-button-ghost` | 无边框，hover 才出底 | 工具行里「只是可用」的操作 |
| `.cwkb-panel-button-danger` | 实心红 | **只用在确认弹窗里** |
| `.cwkb-panel-button-danger-quiet` | 红字 + 淡红边框 | 工具栏里的删除入口 |
| `.cwkb-btn-icon` / `.cwkb-panel-button-icon` | 正方形，宽度 = 控件高 | 纯图标操作（旁边必须有文字或 `title`） |
| `[aria-pressed="true"]` | 按下 / 开启态 | 切换按钮 |

### 5.2 输入与选择

| 类 | 说明 |
| --- | --- |
| `.cwkb-input` | 单行输入，高 32px |
| `.cwkb-select` | 下拉（自带箭头，右侧留 28px） |
| `.cwkb-textarea` | 多行，最小高 76px，可垂直拉伸 |
| `.cwkb-panel-select` | 面板头部用的下拉 |
| `.cwkb-panel-search` | 面板头部搜索框（自带放大镜） |
| `.cwkb-field` | 字段容器（标签在上、控件在下，gap 6px） |
| `.cwkb-field-label` | 字段标签，12px medium，色 `--cwkb-text-2` |
| `.cwkb-field-row` | 标签旁的横向控件行 |
| `.cwkb-hint` | 控件下方的辅助说明，12px，色 `--cwkb-text-3` |
| `.cwkb-check` | 原生 checkbox，16×16，`accent-color` 用 accent |
| `.cwkb-switch` | 开关（36×20），配合 `.cwkb-switch-row` |
| `.cwkb-seg` / `.cwkb-seg-item` | 分段控件，2–3 个互斥视图；当前项填充 + `lv1` 阴影 |

> **标签永远是标题，不是 placeholder。** placeholder 一旦输入就消失，等于没有标签。

### 5.3 标签与状态

| 类 | 说明 |
| --- | --- |
| `.cwkb-badge` | 状态徽标：tinted 标签 + 发丝边框，**不是实心块**；`data-tone="success\|info\|warning\|error\|muted"` |
| `.cwkb-status` | 6px 圆点 + 文字；圆点给颜色、文字给含义；`data-tone` 同上 |
| `.cwkb-dot` | 最小状态点；`data-state="ok\|warn\|err"` |
| `.cwkb-chip` | 可点的选择 chip，高 24px；`aria-pressed="true"` / `data-active="true"` 表示选中 |
| `.cwkb-chip-tag` | 不可点的 chip 变体（标签） |
| `.cwkb-chip-button` | chip 上的小删除按钮 |
| `.cwkb-chip-row` / `.cwkb-chips` | chip 容器，gap 6px |
| `.cwkb-kb-badge` | 能力徽标，中性色 |
| `.cwkb-count` | 计数徽标（18×16 胶囊，等宽数字） |
| `.cwkb-eyebrow` | 大写分组标签 |
| `.cwkb-cap` | 能力行：图标 + 文字，**无边框无底**（是标签不是按钮） |
| `.cwkb-type-tile` / `.cwkb-type-tile-lg` | 类型色块，30×30，等宽大写后缀；`data-family` |
| `.cwkb-tag-list` / `.cwkb-tag-item` | 标签列表 |

### 5.4 容器与列表

| 类 | 说明 |
| --- | --- |
| `.cwkb-card` | 卡片：1px 边框 + 8px 圆角 + 12px 内边距，**无阴影** |
| `.cwkb-card-head` / `-title` / `-meta` / `-desc` | 卡片头 / 标题 / 元信息 / 描述 |
| `.cwkb-row` | 列表行：最小高 44px，hover 变底；`[aria-selected="true"]` 选中，左侧 2px 强调条 |
| `.cwkb-row-open` | 行内主按钮（打开该行） |
| `.cwkb-row-main` / `-title` / `-meta` / `-tags` / `-error` / `-folder` | 行的内部结构 |
| `.cwkb-row-more` | 行尾「更多」按钮（24×24） |
| `.cwkb-list-pane` / `-wide` | 列表列（宽度 `clamp(300px, 32%, 420px)`） |
| `.cwkb-list-head` / `-head-row` | 列表头（计数 + 操作，48px） |
| `.cwkb-list-tools` | 工具行（筛选开关在左，排布在右） |
| `.cwkb-list-scroll` | 列表滚动区 |
| `.cwkb-pager` | 分页条（上边框 + 等宽数字） |
| `.cwkb-bulk` | 批量操作条：强调色边框 + 软底 |
| `.cwkb-overview` / `.cwkb-stat` | 概览条 / 数字卡（22px 等宽数字） |
| `.cwkb-section` / `.cwkb-section-title` | 内容分区 |
| `.cwkb-facts` | 事实表（`dl` 网格，150px 起自适应列） |
| `.cwkb-crumb` / `-root` / `-sep` / `-current` | 面包屑 |
| `.cwkb-footer` / `.cwkb-summary` | 底部操作行 / 结果摘要 |

### 5.5 浮层

| 类 | 说明 |
| --- | --- |
| `.cwkb-modal-mask` | 遮罩：固定定位、`inset: 0`、`z-index: 60`、宿主遮罩色 |
| `.cwkb-modal` | 弹窗：12px 圆角、`--cwkb-raised` 底、`--cwkb-shadow-modal` 阴影 |
| `.cwkb-modal-head` / `-title` / `-close` | 弹窗头 / 标题 / 关闭按钮（28×28） |
| `.cwkb-modal-body` | 弹窗体（可滚动） |
| `.cwkb-modal-foot` / `.cwkb-modal-actions` | 弹窗底（发丝线上边框）/ 右侧按钮组 |
| `.cwkb-add-menu` / `.cwkb-row-menu` | 行内浮出菜单（`z-index: 30`，菜单阴影） |
| `.cwkb-menu-item` / `-danger` | 菜单项（最小高 30px）/ 危险项 |
| `.cwkb-lightbox` + `-inner` / `-image` / `-bar` / `-close` | 图片灯箱 |
| `.cwkb-progress` + `-head` / `-title` / `-ratio` / `-bar` / `-fill` / `-rows` / `-row` / `-name` / `-state` | 右下角进度卡（异步任务用） |

### 5.6 反馈

| 类 | 说明 |
| --- | --- |
| `.cwkb-notice` / `.cwkb-alert` | 提示条：一句话 + 语气；`data-kind="error\|success\|warning"` |
| `.cwkb-notice-icon` | 提示图标 |
| `.cwkb-message` | 行内小提示；`data-kind="ok\|err"` |
| `.cwkb-empty` | 空态容器（垂直居中） |
| `.cwkb-empty-icon` / `-title` / `-hint` | 空态图标 / 标题 / 引导文案 |
| `.cwkb-center` | 简易居中提示（行内） |
| `.cwkb-skeleton` / `-row` / `-card` / `-head` / `-main` / `-foot` / `-line` / `-icon` | 骨架屏（形状要跟真东西一样，到货时不跳） |

### 5.7 图标

- 图标几何是 **Lucide 1.86.0**，已经 **vendored** 在 `src/client/05-icons.js` 的 `ICON_DATA` 里，**不引运行时依赖**。
- 一律 **单色**：`stroke="currentColor"`，图标永远跟它旁边的文字同色。颜色是状态的事，状态由徽标承载，不给图标染色。
- 24×24 网格、2px 笔宽、圆头圆角。**不要用文本字符**（`+`、`×`、`⋯`）代替图标——它们在正文字体里基线不对、字重不对。
- 新增图标：把 Lucide 的 `[tag, attrs]` 几何加进 `ICON_DATA`，**不要**改用第三方图标包。现有 **107** 个可用图标，覆盖箭头、文件、文件夹、搜索、筛选、设置、图表、标签、导入导出、状态等。常用：`plus` `close` `more` `search` `filter` `refresh` `settings` `sliders` `list` `grid` `trash` `edit` `copy` `download` `upload` `tag` `tags` `check` `circleCheck` `circleAlert` `circleX` `info` `loader` `clock` `message` `zap` `star` `bookmark` `book` `database` `save` `user` `users` `layers` `boxes` `sparkles` `brain` `radar` `activity` `chart` `trendingUp` `scanSearch` `externalLink` `globe` `link` `pin` `grip` `move`。
- 尺寸：行内 14–16px，标题内 15px，色块 30px。

---

## 6. 共用骨架：问答面板与设置面板

以下结构是**约定**，不是建议。两个新界面直接照抄。

### 6.1 面板外壳（问答面板用）

```
.cwkb-panel                 面板根：flex column，铺满，背景 --cwkb-bg
├── .cwkb-panel-header      头部：sticky，52px，下边框发丝线
│   ├── .cwkb-crumb / .cwkb-panel-title   标题或面包屑
│   ├── .cwkb-panel-spacer                 弹性占位
│   └── .cwkb-panel-actions                右侧操作
├── .cwkb-tabs              Tab 行：40px，当前项加粗 + 底部 2px 强调线
└── .cwkb-panel-body        主体：flex，overflow hidden
    ├── .cwkb-list-pane     列表列（宽 clamp(300px,32%,420px)，右边发丝线）
    │   ├── .cwkb-list-head      计数 + 操作
    │   ├── .cwkb-list-tools     筛选开关 + 排布
    │   ├── .cwkb-active-filters 已生效条件（chip）
    │   ├── .cwkb-list-scroll    滚动区
    │   │   └── .cwkb-empty / .cwkb-skeleton-row
    │   └── .cwkb-pager          分页
    └── .cwkb-detail-pane   详情列（背景 --cwkb-well）
        ├── .cwkb-detail-head    图标 + 标题 + 操作
        ├── .cwkb-detail-tabs
        └── .cwkb-detail-scroll
```

**只有一个列表、没有详情时**，用 `.cwkb-panel-body-single`，列表列铺满。

**问答面板专用**：问答型知识库**不出现文档 Tab**。面板顶部 Tab 只列该知识库真正支持的（问答 / 检索），由 TELE-7 的能力感知驱动。

### 6.2 字段表单（设置面板用）

设置页沿用 `30-settings.js` 已有的布局，不要另起一套。

```
.cwkb-page                        页面容器：flex column，gap s-3
└── .cwkb-card                    分组卡片：不响应指针，头/body 之间发丝线
    ├── .cwkb-card-head           头：padding s-4 s-4 s-3
    │   ├── .cwkb-card-title      标题：fs-section / semibold
    │   └── .cwkb-card-desc       一句话说明：fs-meta
    └── .cwkb-form                体：padding 0 s-4 s-3
        ├── .cwkb-row             表单行：grid 136px | 1fr，gap s-3，行间发丝线
        │   ├── .cwkb-label       标签列：fs-ui，色 text-2，padding-top 8px
        │   └── .cwkb-control     控件列：flex column，gap 6px
        │       ├── .cwkb-input / .cwkb-select / .cwkb-textarea
        │       └── .cwkb-hint     控件下的辅助说明
        └── ...
```

**规则**

- 标签列固定 136px，十行表单读起来是一张表，不是十对缩进不齐的「标签-控件」。
- 标签**在上还是左**：`.cwkb-page .cwkb-row` 用左标签右控件；`.cwkb-field` 用上标签下控件。**一个界面里只用一种**。设置面板用左标签；弹窗里的短表单用上标签。
- 提示文字（`.cwkb-hint`）永远在控件**下方**，永远写「它做什么 / 什么值合法」，不写「已保存」这种状态。
- 控件宽度跟随控件列，不写死宽度。
- 数值输入（分块大小、重叠、向量阈值、命中条数）用 `.cwkb-input` + `type="number"`，**单位写在 hint 里**（例：「512（token）」），不要做成带后缀的复合输入框。
- 枚举（分块策略、wiki 提取粒度）用 `.cwkb-select`。
- 开关（四个索引开关、父子分块、wiki 自动生成）用 `.cwkb-switch` + `.cwkb-switch-row`。
- 一整组开关放 `.cwkb-switch-grid`：`repeat(auto-fill, minmax(240px, 1fr))`，宽窗两列、窄窗一列。
- 只读项（向量库、存储后端）：控件 `disabled`，并在 `.cwkb-hint` 里写清**为什么**不可改（例：「创建时确定，之后不可更改」）。不要用隐藏代替只读。

### 6.3 分组分区

- 一个分组 = 一张 `.cwkb-card`，标题写**这一组管什么**（「解析配置」），描述写**一句话边界**。
- 分组顺序按用户心智：解析 → 模型 → 索引与流水线 → 存储与向量库 → 高级项。
- 分组之间靠 `gap: var(--cwkb-s-3)` 拉开，**不靠分割线**。分割线是分组内部的行分隔。
- **保存方式**：设置面板底部一条 `.cwkb-footer` 放「保存」与「重置」。PATCH 是 section 合并语义，**只提交改动过的 section**，客户端要记住脏字段。

### 6.4 列表与空态

**行结构**（问答条目列表）：

```
.cwkb-row                              行：min-height 44px，hover 变底
├── .cwkb-check                         勾选框（批量操作时出现，16×16）
├── .cwkb-type-tile                     类型色块（30×30）
├── .cwkb-row-open                      主按钮：打开该条目
│   └── .cwkb-row-main
│       ├── .cwkb-row-title             条目标题（13px medium，单行省略）
│       └── .cwkb-row-meta              分类、标签、更新时间（12px）
├── .cwkb-status                        状态（圆点 + 文字）
├── .cwkb-tag-list                      标签
└── .cwkb-row-more                      「更多」菜单（24×24）
```

- 行的**主按钮是行内的那个**（`.cwkb-row-open`），点它打开详情；点行其余部分不要触发别的动作。
- 批量勾选用 `.cwkb-check`，选中态用 `data-selected="true"`（比文档的选中态更轻——它是一次操作的选择，不是正在读的那一条）。
- 批量操作条 `.cwkb-bulk`：选中后才出现，写明「已选 N 条」+ 动作按钮。
- 行尾的「更多」菜单用 `.cwkb-row-menu` + `.cwkb-menu-item`，危险项用 `.cwkb-menu-item-danger`。

**空态**（`.cwkb-empty`）三件套，缺一不可：

```
.cwkb-empty
├── .cwkb-empty-icon      图标（24px，色 text-3，opacity .7）
├── .cwkb-empty-title     一句话说清「这里为什么空」（fs-section）
└── .cwkb-empty-hint      下一步做什么（fs-ui，max-width 46ch）
```

- 空态**必须区分三种**：从没建过（→ 引导创建）、筛选后为空（→ 提示清筛选）、加载失败（→ 错误 + 重试）。不要用一个空态应付三种。
- 筛选后为空时，`.cwkb-empty-hint` 里放一个「清空筛选」按钮，`.cwkb-active-filters` 里的 chip 同时可点删除。
- 加载中用骨架屏（`.cwkb-skeleton-row`），形状要跟真行一致，到货不跳。

### 6.5 弹窗结构

固定五段式，**只能增删内容，不能改结构**：

```
.cwkb-modal-mask
└── .cwkb-modal
    ├── .cwkb-modal-head
    │   ├── .cwkb-modal-title
    │   └── .cwkb-modal-close            28×28，close 图标
    ├── .cwkb-modal-body                 可滚动
    │   └── （内容）
    └── .cwkb-modal-foot
        ├── 左侧：说明或危险动作（可选）
        └── .cwkb-modal-actions           右侧：取消 / 确认
```

- **遮罩点击关闭**、**Esc 关闭**、**关闭按钮**三件都要有。
- **底部按钮顺序**：取消在左、确认在右。确认用 `.cwkb-btn-primary`。破坏性确认用 `.cwkb-panel-button-danger`，且**只有破坏性确认用实心红**。
- 标题写**动作**，不写「确认」两个字（例：「删除问答条目」而不是「确认」）。
- 弹窗体里的表单用 `.cwkb-field`（上标签下控件），因为弹窗窄，左标签会挤。
- 弹窗里的长表单：头尾固定、中间滚动（`.cwkb-modal-body` 已经 `overflow: auto`）。
- 异步操作在弹窗里发生时：**禁用确认按钮 + 显示 loader**，不要让用户重复提交。

**问答面板的三个弹窗**：
- 新增 / 编辑条目：问题 + 答案 + 分类 + 标签（标签用 `.cwkb-chip` 选）
- 相似问题维护：条目详情下的子列表，每行一个相似问题 + 删除
- 批量字段 / 批量标签：值 + 应用到哪几条（显示条数）

### 6.6 异步任务与进度

导入问答条目是异步任务（TELE-8）。用现成的 `.cwkb-progress` 卡：

```
.cwkb-progress
├── .cwkb-progress-head
│   ├── .cwkb-progress-title      任务名
│   └── .cwkb-progress-ratio      已完成/总数（等宽数字）
├── .cwkb-progress-bar
│   └── .cwkb-progress-fill
└── .cwkb-progress-rows           逐条明细，max-height 132px
    └── .cwkb-progress-row
        ├── .cwkb-progress-name
        └── .cwkb-progress-state  data-state="done" | "failed"
```

- 轮询间隔 ≥ 1s，避免打爆服务端。
- 成功条数与失败条数**分别计数**，别只给一个百分比。
- 失败明细逐条列出，不要只给总数。
- 任务完成后卡片不自动消失，保留结果供查看。

### 6.7 问答检索（TELE-8 专用）

问答检索有**两个参数**：向量阈值、命中条数。

- 放在**检索栏**里，不要塞进设置面板。
- 向量阈值用 `.cwkb-input type="number"`，范围写进 hint。
- 命中条数用 `.cwkb-seg`（例如 5 / 10 / 20）或 `.cwkb-select`。
- 检索结果用 `.cwkb-hit` 系列（`.cwkb-hit-head` / `-title` / `-meta` / `-score` / `-count` / `-list` / `-content`），命中条目按相似度倒序，**分数必须显示**（`.cwkb-hit-score`），否则用户无法判断阈值调得对不对。
- 问答检索走服务端专用接口，**不与文档的混合检索混用**。

### 6.8 状态映射

服务端取值 → 插件呈现：

| 服务端状态 | 呈现 |
| --- | --- |
| `completed` / 成功 | `.cwkb-status` `data-tone="success"` |
| `parsing` / 进行中 | `.cwkb-status` `data-tone="info"` + loader 图标 |
| `failed` | `.cwkb-status` `data-tone="error"` + `.cwkb-row-error`（单行省略，全文在 tooltip） |
| `pending` / 排队 | `.cwkb-status` `data-tone="warning"` |
| 未启用该能力 | `.cwkb-notice` `data-kind="warning"`，写清原因 |

---

## 7. 交互与可访问性

1. **焦点环永不删除。** 所有交互控件在 `:focus-visible` 下有 2px 强调色外框 + 1px 偏移（`--dsw-focus-ring-width` + `--cwkb-accent`）。
   **新增控件必须同步加进 `02-design.js` 的焦点环清单**，否则键盘用户看不到自己在哪。
2. **禁用态**：`opacity: .5` + `cursor: not-allowed`，并且**给出原因**（在 hint 或 tooltip 里），不要让用户猜。
3. **颜色不是唯一信息通道。** 状态有文字、类型有后缀、选中行有左侧 2px 强调条、开关有开合位置差。
4. **`prefers-reduced-motion: reduce`** 下关闭全部入场动画与过渡，骨架屏换静态底色。新增动画也要加进 `02-design.js` 的 `reduce` 块。
5. **只做入场动效**：`cwkb-fade` 160ms、`cwkb-rise` 200ms、`cwkb-pop` 120ms。循环动效只允许骨架屏微光。
6. **hover 只加深边框**，不换颜色（ghost 按钮除外，它本就无边框）。
7. **图标按钮必须有 `aria-label`** 和 `title`。
8. **所有可见文案进 `DICT`**（`src/client/00-shared.js`），中英双语各一份。不在组件里写死中文。

---

## 8. 禁止项（红线）

### 8.1 禁止引入的组件库

**任何**第三方 UI 组件库都不得引入，包括但不限于：

TDesign（`tdesign-vue-next`）· Element Plus · Ant Design / Ant Design Vue · Naive UI · Vuetify · Quasar · PrimeVue · Bootstrap / BootstrapVue · Mantine · Chakra UI · Radix UI（无样式也禁，避免半套体系）· Headless UI · shadcn/ui · Material UI · `react-select` · `react-hook-form` 的配套 UI 层 · 任何 CSS-in-JS 运行时（`styled-components` / `@emotion/*`）· 任何 UI 框架的 CDN 样式

> 插件的样式是**手写 CSS 字符串**（`02-design.js` 等模板字面量），注入 `<style data-plugin-css="dsh-cntokenworld-kb/...">`。不需要任何框架。

**禁止引入的图标库**：`@ant-design/icons` · `@element-plus/icons-vue` · `lucide-react` · `react-icons` · `@iconify/react` · `iconify` · `@fortawesome/*` · `heroicons` · `@mdi/js` · `react-feather` · Material Icons（字体方式）

> **注意**：Lucide 的**几何数据**已经 vendored 在 `src/client/05-icons.js`，这是仓库自有资产，**允许且应当使用**。禁止的是把 Lucide 变成 npm 依赖。

### 8.2 禁止出现的类名前缀

**总规则：插件自有类名一律以 `cwkb-` 开头。** 新增任何不带 `cwkb-` 前缀的自有类名都是违规。

显式黑名单：

| 前缀 | 来源库 |
| --- | --- |
| `t-` | TDesign（服务端前端所用） |
| `td-` | TDesign 变量前缀 `--td-*` 配套 |
| `el-` / `el-icon-` | Element Plus |
| `ant-` / `anticon-` | Ant Design |
| `n-` | Naive UI |
| `q-` | Quasar |
| `v-` | Vuetify |
| `p-` | PrimeVue |
| `m-` | MUI |
| `btn-` / `card-` / `form-` / `row-` / `col-` | Bootstrap |
| `chakra-` | Chakra UI |
| `Mui` | MUI |

**同时禁止**：引用服务端的 TDesign 主题变量（`--td-*`）、复制服务端 `t-` 开头的类名到本仓库。

**当前基线（2026-12-05 实测）**：`src/client` 里 `cwkb-` 前缀类名 **416** 个（其中 301 个有 CSS 规则，其余只出现在 `className` 字符串里），**`t-` 前缀类名 0 个**。禅道需求 10 记的是「409 个自有类名」，差异来自 TELE-2/3 重构后新增的类——总数会继续涨，但**必须始终保持 `t-` 前缀为 0**。

### 8.3 禁止的硬编码色值

**禁止**在新增代码里出现：`#hex` · `rgb()` / `rgba()` · `hsl()` / `hsla()` · `oklch()` / `lab()` · CSS 命名色（`white` `black` `red` `blue` `gray` …）· data-URI 里编码的颜色（`%23xxxxxx`）。

**唯一白名单**：§2.5 的 14 个分类色，且必须写在 `02-design.js` 的 token 块里。

**当前仓库基线（硬编码色值现状，新增代码不得增加）**：

| 位置 | 内容 | 性质 |
| --- | --- | --- |
| `01-styles.js` 灯箱遮罩 | `#000000e0` | 宿主 `--dsw-alias-bg-mask-photo` 的兜底 |
| `01-styles.js` 灯箱文字 | `#fff` | 宿主 `--dsw-alias-label-primary-inverted` 的兜底 |
| `01-styles.js` 灯箱关闭按钮 hover | `#ffffff1f` | **已知债务**：半透明白叠层无 token 对应 |
| `02-design.js` 危险按钮 hover | `color-mix(..., #000)` | 混色锚点 |
| `02-design.js` 下拉箭头 / 搜索放大镜 | data-URI 内 `%2381858C` | **已知债务**：data-URI 无法用 `currentColor`，不跟随主题 |
| `00-shared.js` wiki 类型色兜底 | `#8b93a7` / `#2f6fed` | JS 侧兜底值 |
| `20-panel.js` 图谱画布 | 4 个 `rgba(...)` | 画布 JS 的兜底值（读不到 CSS 变量时用） |
| `02-design.js` 第 16 行 | `#3b82f6` | **注释里的反例**（原文：「A literal `#3b82f6` is a bug」），扫描会命中它，不是真实色值 |

> 新代码**不要照抄**这些写法。需要半透明叠层时用 `color-mix(in srgb, var(--cwkb-text) 12%, transparent)`；需要箭头类图标时优先用 `.cwkb-chevron` / `Icon` 组件（`currentColor`），不要新写 data-URI。

### 8.4 禁止拿服务端前端的截图当还原基准

- **不得**把 WeKnora 服务端前端的界面截图作为新界面的还原稿，不得按其像素还原。
- 界面结构、控件形态、图标风格、间距节奏，一律以**本仓库的 `cwkb` 设计体系与宿主设计变量**为准。
- 服务端前端**只作字段与语义的参照**（有哪些字段、什么枚举、什么语义），**不作视觉参照**。
- 需要核对的是「接口契约对不对」，不是「长得像不像」。

### 8.5 禁止复制服务端前端的资产

- 不得复制服务端的样式表、图标资源、组件实现、SVG 资源。
- 不得把服务端返回的 HTML 直接塞进插件 DOM 渲染。
- 服务端返回的是**数据与资源**（文本、图片 URL、类型、尺寸），插件**自行决定呈现方式**。

### 8.6 禁止的其它事项

- 不得改 `body` 上 token 块的声明位置（不许挪到 `:root`）。
- 不得在界面样式表里重定义基础组件（只能写更具体的选择器覆盖）。
- 不得为界面新增不属于 `--cwkb-*` 家族的自造变量名。
- 不得新增硬编码尺寸魔法数（用 `--cwkb-s-*` / `--cwkb-r-*` / `--cwkb-control-h`）。
- 不得为省事复制一份基础组件（`.cwkb-input` 在四个界面里曾经是 13px/.5px 边 和 12px/1px 边两套，所以才有了 `02-design.js`）。

---

## 9. 验收判据

### 9.1 机器可检查（新增界面必须全绿）

```bash
# 1. 没有引入第三方 UI / 图标库
grep -nE "tdesign|element-plus|ant-design|naive-ui|quasar|vuetify|primevue|bootstrap|mui|chakra|radix|headlessui|lucide-react|react-icons|@iconify|font-awesome|heroicons|@mdi|tailwind|styled-components|@emotion" package.json src/client/*.js

# 2. 没有 t- / td- 等外来类名前缀（插件自有类必须 cwkb- 开头）
grep -nE "['\" ]t-[a-z]+-|['\" ]td-|['\" ]el-|['\" ]ant-|['\" ]n-|['\" ]q-[a-z]+-|['\" ]v-|['\" ]btn-" src/client/*.js

# 3. 没有新增硬编码色值（白名单见 §2.5 / §8.3）
grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(|%23[0-9a-fA-F]{3,8}" src/client/<新增文件>.js

# 4. 新增类名全部带 cwkb- 前缀
grep -oE "cwkb-[a-z0-9-]+" src/client/<新增文件>.js | sort -u   # 人工核对
```

> 第 3 条在**新增文件**上跑必须是零命中；在全仓跑则只应命中 §8.3 表里列出的既有基线。

### 9.2 人工检查

- [ ] 新界面在**浅色与深色**两套主题下都正常显示，无不可读文字、无隐形边框、无硬编码色泄漏
- [ ] 新增的每个交互控件都进了 `02-design.js` 的 `:focus-visible` 焦点环清单
- [ ] 新增的每个动画都进了 `prefers-reduced-motion` 的关闭块
- [ ] 所有颜色来自 `--cwkb-*` 或 `--dsw-*`，无字面值
- [ ] 空态区分了「没有」「筛完没有」「失败」三种
- [ ] 所有可见文案在 `DICT` 中有中英两份
- [ ] 图标全部来自 `ICON_DATA`，是画出来的不是字符
- [ ] 结构与控件形态与插件现有界面同一套设计语言
- [ ] **与 WeKnora 服务端前端截图并排看，没有一处形态一致**

### 9.3 渲染实拍

用仓库自带的预览工装把真实面板挂到真实宿主 token 上渲染成图：

```bash
cd .preview && npm ci && cd ..     # 首次需要装 jsdom / react，node_modules 已被 git 忽略
node .preview/render.mjs --list              # 列出场景
node .preview/render.mjs <场景名>            # 单场景，浅色 + 深色各出一张
node .preview/render.mjs --theme dark        # 只要深色
```

输出在 `.preview/out/`（`.png` + `.html`）。工装用 Edge 无头渲染，需要本机装了 Microsoft Edge。

新增界面时在 `.preview/render.mjs` 的 `SCENARIOS` 里加一个场景，浅色深色各出一张，肉眼比对。

> **这一步不是可选的。** 规范里的所有数字（32px 控件、44px 行、12px 圆角、18px 标题）都要在真实 token 下成立才算数，截图是唯一的验证方式。仓库里已有的 `docs/ui-redesign/shots/` 就是这样产出的。

---

## 附录 A：宿主 token 的查询方法

宿主 token 定义在 DSH 安装包的 `@deepseek-ai/dsh-client-ui-theme/src/styles/` 下：

- `design-platform.css` —— 237 个 `--dsw-*` 语义别名与静态色板，声明在 `body` 与 `body[data-ds-dark-theme]`
- `gradient-shadow-text.css` —— 阴影、高度（elevation）、遮罩模糊、菜单毛玻璃
- `focus.css` —— 焦点环宽度（`:root`）与指针态抑制

仓库里的提取脚本会把它拆成 `.preview/cache/dsw-light.css` / `dsw-dark.css` / `dsw-token-names.txt`：

```bash
ELECTRON_RUN_AS_NODE=1 "$DSH_NODE_EXECUTABLE" .preview/extract-tokens.cjs
```

> 需要 Electron 的 node，普通 node 读不进 `app.asar`。

**只读 `--dsw-alias-*`（语义别名）与 `--dsw-shadow-*` / `--dsw-elevation-*` / `--dsw-focus-ring-*` / `--dsw-mask-*` / `--dsw-menu-*` / `--dsw-specific-input-major`。`--dsw-static-*` 是调色板不是语义，插件不使用。**

---

## 附录 B：新增一个组件的流程

1. **先查 §5**。能复用就复用——新增一个 `.cwkb-foo-input` 这类东西的可能性，远大于它带来的收益。
2. 确实要新增：
   - **跨界面复用** → 加进 `src/client/02-design.js`（令牌与基础组件）。
   - **单个界面专用** → 加进该界面的样式表（`src/client/<序号>-<名字>.js`）。
3. 类名一律 `cwkb-` 前缀。
4. 颜色只用 `--cwkb-*`；需要新的语义别名时，先在 `02-design.js` 的 token 块加，再在 §2.4 登记。
5. 状态用 `data-*` 属性，不用修饰类（`data-tone` / `data-state` / `data-family` / `data-active` / `data-selected` / `data-empty` / `data-readonly`）。理由：一个元素同一时刻只处于一个状态，属性比类更容易查、也更容易在 DevTools 里改。
6. **同步更新**：
   - `02-design.js` 的 `:focus-visible` 清单
   - `02-design.js` 的 `prefers-reduced-motion` 块
   - 本文档 §5 的控件表
7. 渲染实拍（§9.3），浅色深色各一张。

---

## 附录 C：术语

| 词 | 含义 |
| --- | --- |
| 宿主 / Host | DeepSeek Harness，插件运行的环境 |
| 服务端 / WeKnora | 知识库后端，提供数据与资源，不提供呈现层 |
| 面板 / Panel | 插件在宿主右侧展开的主界面 |
| token | 设计令牌。`--dsw-*` 是宿主的，`--cwkb-*` 是插件的 |
| 强调色 / accent | 插件的业务色（`--cwkb-accent`），只用在当前、选中、主操作 |
| 分类色 | 类型色 / 家族色。唯一允许字面值的颜色 |
| 面板 / 卡片 / 弹窗 | 三级容器：`.cwkb-panel`（整屏）、`.cwkb-card`（内容块）、`.cwkb-modal`（浮层） |
| 骨架屏 | `.cwkb-skeleton*`，加载中占位，形状与真内容一致 |
