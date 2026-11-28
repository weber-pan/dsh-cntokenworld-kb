# 发布清单（发布到 GitHub / npm / awesome-dsh-plugin）

本文件记录这个插件从本地仓库走到公开渠道的每一步。命令都在仓库根目录执行。

## 0. 一键脚本（推荐）

两个脚本把「发布前检查 + 推送 + Release」和「npm 发布 + 校验」自动化了，可重复执行（幂等，已完成的步骤会跳过）：

```bash
GH_TOKEN=<有写权限的令牌> node scripts/publish-release.mjs   # GitHub：推 main、补 topic 与描述、打 tag v1.0.0、建 Release 并附上 .tgz
node scripts/publish-npm.mjs                                  # npm（可选）：发布并校验 dist-tags.latest / dist.tarball / 包内容
```

- `publish-release.mjs` 从 `GH_TOKEN` 环境变量或 `~/.dsh/.gh-token` 读令牌；脚本会拒绝运行旧的只读令牌。
- `publish-npm.mjs` 要求先 `npm login`（登录不写进仓库）；**npm 是推荐项不是必需项**，被风控挡住时可以先跳过。

## 0.1 现状

| 项目 | 状态 |
| --- | --- |
| 本地仓库 | GitLab `origin` 已推送至 `a3d87b3`；GitHub `main` 已推送 ✅ |
| GitHub Release | ✅ `v1.0.0` 已发布，附件 `dsh-cntokenworld-kb-1.0.0.tgz`（788,893 B）可下载 |
| GitHub topic / 描述 | ✅ `dsh-plugin` topic 与仓库描述已设置 |
| GitHub 令牌 | ✅ classic PAT（`repo` scope），存在 `~/.dsh/.gh-token`（600） |
| awesome-dsh-plugin PR | ✅ [#19470](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/19470) 已提交（fork: `weber-pan/awesome-dsh-plugin`，分支 `add/dsh-cntokenworld-kb`），CI 跑完后自动转绿 |
| npm 登录 | ⚠️ 未登录；且 npmmirror 的 WAF 把本机出口 IP 临时限制了。**npm 是推荐项不是必需项**，GitHub + Release 的 `.tgz`（`tarball:`）已足以完成市场收录；等限制解除或换网络后再补 |

| 项目 | 值 |
| --- | --- |
| 仓库 | `https://github.com/weber-pan/dsh-cntokenworld-kb`（public，main 分支） |
| npm 包名 | `dsh-cntokenworld-kb`（registry: `https://registry.npmjs.org`，本机默认镜像 `https://registry.npmmirror.com`） |
| 版本 | `1.0.0`（package.json 单点定义） |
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

tag `v1.0.0` 已创建，Release 已发布，附件 `dsh-cntokenworld-kb-1.0.0.tgz`（788,893 B）已上传：

https://github.com/weber-pan/dsh-cntokenworld-kb/releases/tag/v1.0.0

条目里的 `tarball:` 已指向这个固定的 tag：

```yaml
tarball: https://github.com/weber-pan/dsh-cntokenworld-kb/releases/download/v1.0.0/dsh-cntokenworld-kb-1.0.0.tgz
```

> 用 `.../releases/latest/download/xxx.tgz` 时，文件名里不能带版本号，否则发新版就会 404；钉住 tag 最稳。

## 4. 发布到 npm（可选）

npm 发布是**推荐项但非必需**：awesome 收录只要求仓库 + `tarball:`（GitHub Release 的 `.tgz`），
条目里的 `tarball:` 已经指向 Release，所以没有 npm 也能完成收录。npm 的好处是用户安装免 `allowBuilds`
授权。**如果 npm 官网/镜像被风控挡住（注册页出现「Access is temporarily restricted」），先跳过这一步。**

首选一键脚本（见第 0 节）：

```bash
node scripts/publish-npm.mjs
```

登录（由本机用户执行，不要把 token 写进仓库或命令历史）：

```bash
npm whoami                     # 先确认当前身份
npm adduser                    # 或 npm login --registry=https://registry.npmjs.org
```

> 注意：`npm login --auth-type=web` 起的会话不要一直挂着；注册/登录页若出现风控提示（IP 被判定为
> 自动化活动），换网络或过一段时间再试，也可以直接改用官方 `https://registry.npmjs.org`。

发布（脚本内部会跑）：

```bash
npm publish --registry=https://registry.npmjs.org
```

发布后校验（npm 有时先返回一个占位版本，`dist-tags.latest` 可能不是刚才的版本；脚本会自动做这些检查）：

```bash
npm view dsh-cntokenworld-kb dist-tags.latest --registry=https://registry.npmjs.org
npm view dsh-cntokenworld-kb dist.tarball --registry=https://registry.npmjs.org
curl -sI "$(npm view dsh-cntokenworld-kb dist.tarball --registry=https://registry.npmjs.org)" | head -1
```

若镜像把占位版本当成了 latest，触发一次同步：

```bash
curl -X PUT https://registry.npmmirror.com/dsh-cntokenworld-kb/sync
```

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
