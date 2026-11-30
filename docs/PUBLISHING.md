# 发布清单（发布到 GitHub / npm / awesome-dsh-plugin）

本文件记录这个插件从本地仓库走到公开渠道的每一步。命令都在仓库根目录执行。

## 0. 一键脚本（推荐）

两个脚本把「发布前检查 + 推送 + Release」和「npm 发布 + 校验」自动化了，可重复执行（幂等，已完成的步骤会跳过）：

```bash
GH_TOKEN=<有写权限的令牌> node scripts/publish-release.mjs   # GitHub：推 main、补 topic 与描述、打 tag v1.0.1、建 Release 并附上 .tgz
node scripts/publish-npm.mjs                                  # npm（可选）：发布并校验 dist-tags.latest / dist.tarball / 包内容
node scripts/publish-npm.mjs --stage                          # npm（可选）：暂存发布，staging 不弹 2FA，稍后人工审批
```

- `publish-release.mjs` 从 `GH_TOKEN` 环境变量或 `~/.dsh/.gh-token` 读令牌；脚本会拒绝运行旧的只读令牌。
- `publish-npm.mjs` 支持三种凭证来源：全局 `~/.npmrc`、环境变量 `NPM_TOKEN`（脚本会写一个 600 权限的临时 userconfig，不污染全局配置）、以及 `npm login` 产生的会话；**npm 是推荐项不是必需项**，被风控挡住时可以先跳过。
- `publish-npm.mjs --stage` 走 npm 的 staged publishing：暂存本身不提示 2FA，需要在 npmjs.com 的 **Staged Packages** 标签页（或 `npm stage approve <stage-id> --otp <code>`）用 2FA 审批后才真正上架。2026-10 起暂存发布**支持创建尚不存在的包**，所以首次发布不再需要手工抢注包名。

## 0.1 现状

| 项目 | 状态 |
| --- | --- |
| 本地仓库 | GitLab `origin` 已推送；GitHub `main` 已推送 ✅ |
| GitHub Release | ✅ `v1.0.1` 已发布，附件 `dsh-cntokenworld-kb-1.0.1.tgz`（779,012 B）可下载 |
| GitHub topic / 描述 | ✅ `dsh-plugin` topic 与仓库描述已设置 |
| GitHub 令牌 | ✅ classic PAT（`repo` scope），存在 `~/.dsh/.gh-token`（600） |
| awesome-dsh-plugin PR | ✅ [#19470](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/19470) 已提交（fork: `weber-pan/awesome-dsh-plugin`，分支 `add/dsh-cntokenworld-kb`），CI 跑完后自动转绿 |
| GitHub Actions 发布 | ✅ `.github/workflows/publish.yml` 已就位（`id-token: write`，等 npm 上配置 Trusted Publisher 后即可用 OIDC 发版） |
| npm 发布 | ⏳ **待办**：账号已开 2FA，需要一个**个人账号**的 granular token（组织 token 无法发布 unscoped 包）。两种走法：① 带 bypass 2FA → 直接 `npm publish`；② 不带 bypass → `npm stage publish` + 网页点 Approve |
| npm 令牌状态 | ⚠️ 前两个令牌（granular `dsh` 与网页会话）均已被 npm 作废（`GET /-/whoami` 返回 401），需要重新生成 |

| 项目 | 值 |
| --- | --- |
| 仓库 | `https://github.com/weber-pan/dsh-cntokenworld-kb`（public，main 分支） |
| npm 包名 | `dsh-cntokenworld-kb`（registry: `https://registry.npmjs.org`） |
| 版本 | `1.0.1`（package.json 单点定义） |
| 图标 | `icon.svg`（36×36，自包含 SVG）+ `assets/icon-180.png`（市场只收位图） |
| 截图 | `assets/screenshot-*.png`，清单在 `screenshots.json` |
| 目录条目 | `docs/awesome-dsh-plugin-entry.yml` → 复制到 awesome-dsh-plugin 的 `data/plugins/weber-pan__dsh-cntokenworld-kb.yml` |

## 1. 发布前自检

```bash
npm run build                 # 重建 dist/web.js 并做语法检查
npm pack --dry-run            # 看看包里会有哪些文件
node -e "console.log(require('./package.json').dsh)"   # dsh.bundle.patch 与 dsh.client.platform 必须在
grep -rn "14\.177\.68\.14" . --exclude-dir=node_modules --exclude-dir=.git   # 必须没有输出
```

清单：

- [x] `package.json` 声明了 `dsh.bundle.patch`（没有它，awesome 的 CI 会直接拒收）
- [x] 根目录有 `cordis.patch.yml`，内容是 `- insert: - id: dsh-cntokenworld-kb / name: "dsh-cntokenworld-kb"`
- [x] 官方 `@deepseek-ai/*` 全部在 `peerDependencies` 里，且版本范围带显式 prerelease 分支（否则 harness 的预发布版会被 peer 静默排除，用户安装时报 ERESOLVE）
- [x] 没有 `"private": true`
- [x] `license` / `repository` / `homepage` / `bugs` / `keywords` 齐全，`repository` 指回被收录的 GitHub 仓库
- [x] 仓库里没有任何服务地址、API Key 或其它凭据
- [x] 图标是 36×36 的自包含 SVG；市场用的位图在 `assets/icon-180.png`
- [x] `screenshots.json` 里的路径都在仓库内，且不是绝对路径
- [x] README 有徽章、两种安装方式与英文主档

## 2. 推送到 GitHub ✅（已完成）

```bash
git remote add github https://github.com/weber-pan/dsh-cntokenworld-kb.git
git push github main --tags
```

仓库设置里已补上：

- **Topics**：`dsh-plugin`（市场按这个 topic 收录）✅
- **Description**：`CntokenWorld knowledge base for DeepSeek Harness: sidebar workbench for documents, wiki, link graph and gallery, plus read-only retrieval, read-document and cited Q&A tools. Service address and API key are configured in the plugin settings section.` ✅

## 3. 打正式版 Release ✅（已完成）

tag `v1.0.1` 已创建，Release 已发布，附件 `dsh-cntokenworld-kb-1.0.1.tgz`（779,012 B）已上传：

https://github.com/weber-pan/dsh-cntokenworld-kb/releases/tag/v1.0.1

条目里的 `tarball:` 已指向这个固定的 tag：

```yaml
tarball: https://github.com/weber-pan/dsh-cntokenworld-kb/releases/download/v1.0.1/dsh-cntokenworld-kb-1.0.1.tgz
```

> 用 `.../releases/latest/download/xxx.tgz` 时，文件名里不能带版本号，否则发新版就会 404；钉住 tag 最稳。

## 4. 发布到 npm（可选，待令牌）

npm 发布是**推荐项但非必需**：awesome 收录只要求仓库 + `tarball:`（GitHub Release 的 `.tgz`），
条目里的 `tarball:` 已经指向 Release，所以没有 npm 也能完成收录。npm 的好处是用户安装免 `allowBuilds`
授权。

### 4.1 先准备一个令牌（只能在网页创建）

npm CLI 不支持创建 granular token，只能在 **npmjs.com → 个人账号 → Access Tokens → Generate New Token**
（注意是**个人账号**页，不是 Organizations 里的组织页 —— 组织令牌无法发布 unscoped 包）。

| 字段 | 填什么 |
| --- | --- |
| Token name | `dsh-publish` |
| Description | 可选，`dsh-cntokenworld-kb first publish` |
| Bypass two-factor authentication | 直发路线勾上；暂存路线不勾 |
| Allowed IP ranges | 留空（出口 IP 会变） |
| Packages and scopes → Permissions | `Read and write (publish and stage)`（直发）或 `Read and write (stage only)`（暂存） |
| Select Packages | `All Packages`（包还不存在，无法单独选） |
| Organizations → Permissions | **No access**（给了组织权限也不会获得 unscoped 包的发布权） |
| Expiration | 90 天（最长） |

令牌**只在生成后显示一次**，务必立刻复制。

### 4.2 直发（需要 bypass 2FA）

```bash
NPM_TOKEN=<刚生成的令牌> node scripts/publish-npm.mjs
```

如果 npm 仍然要求一次性验证码：

```bash
NPM_TOKEN=<令牌> NPM_OTP=<认证器 6 位码> node scripts/publish-npm.mjs
```

### 4.3 暂存发布（不勾 bypass，推荐）

暂存本身不提示 2FA，任何写权限令牌都能暂存；审批才需要 2FA：

```bash
NPM_TOKEN=<令牌> node scripts/publish-npm.mjs --stage
```

然后二选一审批：

- 网页：npmjs.com → 左侧 **Staged Packages** → 找到 `dsh-cntokenworld-kb@1.0.1` → **Approve**（会让你输 2FA）；
- CLI：`npm stage approve <stage-id> --otp <6 位码>`。

> 暂存一个尚不存在的包时，npm 会先在包页面放一个公开的 `0.0.0-stage` 占位版本，审批通过后 1.0.1 才真正上架。

### 4.4 长期方案：Trusted Publisher（OIDC）

`.github/workflows/publish.yml` 已经就位（`id-token: write`）。在 npmjs.com 的包设置里配置：

| 字段 | 值 |
| --- | --- |
| Select your publisher | GitHub Actions |
| Organization or user | `weber-pan` |
| Repository | `dsh-cntokenworld-kb` |
| Workflow filename | `publish.yml`（只写文件名，不含路径） |
| Allowed actions | `npm stage publish` 恒允许；建议只允许 stage，不允许直接 `npm publish` |

配置后 **2 天内必须完成一次成功发布**，否则配置过期。`package.json` 的 `repository.url` 已与仓库完全一致，GitHub Actions 发布时 npm 会自动生成 provenance。

最后建议在包页面把 **Publishing access** 设为 `Require two-factor authentication and disallow tokens`，彻底停用长期令牌。

### 4.5 发布后校验

```bash
npm view dsh-cntokenworld-kb dist-tags.latest --registry=https://registry.npmjs.org
curl -sI "$(npm view dsh-cntokenworld-kb dist.tarball --registry=https://registry.npmjs.org)" | head -1
```

`publish-npm.mjs` 已自动做这三项校验（latest 标签、tarball 下载、包内文件齐全）。

最后在**干净的 profile** 里实测一次安装：

```bash
dsh plugin --profile <干净的 profile 名> add dsh-cntokenworld-kb
```

## 5. 提交到 awesome-dsh-plugin ✅（PR 已提交）

市场收录**不要求 npm**：条目里的 `tarball:` 指向 GitHub Release 的 `.tgz` 就够（第 3 节完成即可），npm 只是让安装免授权的可选增强。

已完成：

1. Fork `https://github.com/awesome-dsh-plugin/awesome-dsh-plugin` → `weber-pan/awesome-dsh-plugin` ✅
2. 分支 `add/dsh-cntokenworld-kb` ✅
3. `data/plugins/weber-pan__dsh-cntokenworld-kb.yml` 已加入（文件名与 `url` 推出的 slug 一致）✅
4. 一个 PR 只新增这一个文件：[#19470](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/19470) ✅
5. 本地跑过市场自己的检查：`npm ci` + `node scripts/generate-readme.mjs` 退出码 0 ✅

CI 会依次检查：条目数 ≤ 3 → 仓库 `package.json` 里有没有 `dsh.bundle` → 仓库年龄满 1 天 → awesome-lint 与站点构建。维护者还会人工读一遍源码，核对描述是否属实。

## 6. 每次发新版要重复的步骤

1. 改 `package.json` 的 `version`（只有这一处）。
2. `npm run build`。
3. 提交并推送：`git commit -m "…" && git push github main`。
4. `npm publish`。
5. 打新的 tag 并建 Release、换新的 `.tgz` 附件。
6. 同步更新 awesome 条目里的 `tarball:`（如果指向了具体版本）。
