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
| 本地仓库 | GitLab `origin` 已推送至 `4f83af3`；GitHub 仓库已建好但还空着 |
| GitHub 令牌 | ⚠️ 当前令牌只读（所有写操作 403），需要重新生成一个带写权限的令牌后跑 `scripts/publish-release.mjs` |
| npm 登录 | ⚠️ 未登录；且 npmmirror 的 WAF 把本机出口 IP 临时限制了（注册/登录页会先看到风控提示）。**npm 只是推荐项，可以先跳过**，GitHub + Release 的 `.tgz`（`tarball:`）足以完成市场收录；等限制解除或换网络后再补 |
| awesome 条目 | ✅ 已在本地用市场官方脚本验证通过（`validateEntries` 无问题、`generate-readme.mjs` 退出码 0），待 GitHub 可写后 fork 并提 PR |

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

## 2. 推送到 GitHub

首选一键脚本（见第 0 节），它会把推送、topic、描述、tag 和 Release 一次做完：

```bash
GH_TOKEN=<有写权限的令牌> node scripts/publish-release.mjs
```

手工等价步骤（脚本不可用时）：

```bash
git remote add github https://github.com/weber-pan/dsh-cntokenworld-kb.git
git push github main --tags
```

然后在仓库设置里补上：

- **Topics**：`dsh-plugin`（市场按这个 topic 收录）
- **Description**：一句话说明插件做什么，例如
  `CntokenWorld knowledge base for DeepSeek Harness: documents, wiki, link graph and a retrieval tool set.`

## 3. 打正式版 Release

脚本里已包含（`npm pack` 打包 → tag `v1.0.0` → GitHub Release 并附上 `dsh-cntokenworld-kb-1.0.0.tgz`）。手工等价步骤：

```bash
npm run build
npm pack                        # 生成 dsh-cntokenworld-kb-1.0.0.tgz
git tag -a v1.0.0 -m "v1.0.0"
git push github v1.0.0
```

在 GitHub 上新建 Release `v1.0.0`，把 `dsh-cntokenworld-kb-1.0.0.tgz` 作为附件上传。条目里如果要用 `tarball:`，就指向这个固定的 tag：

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

## 5. 提交到 awesome-dsh-plugin

市场收录**不要求 npm**：条目里的 `tarball:` 指向 GitHub Release 的 `.tgz` 就够（第 3 节完成即可），npm 只是让安装免授权的可选增强。

1. Fork `https://github.com/awesome-dsh-plugin/awesome-dsh-plugin`。
2. 新建分支，例如 `add/dsh-cntokenworld-kb`。
3. 把 `docs/awesome-dsh-plugin-entry.yml` 复制成 `data/plugins/weber-pan__dsh-cntokenworld-kb.yml`（文件名必须与 `url` 推出的 slug 一致）。
4. 一个 PR 最多 3 条，且只新增这一个文件，不改别人的条目。
5. 本地跑一遍市场自己的检查：

```bash
git clone https://github.com/awesome-dsh-plugin/awesome-dsh-plugin.git
cd awesome-dsh-plugin
npm ci
node scripts/generate-readme.mjs    # 退出码非 0 即失败
```

6. 提交 PR，标题例如 `Add dsh-cntokenworld-kb: CntokenWorld knowledge base for DSH`。

CI 会依次检查：条目数 ≤ 3 → 仓库 `package.json` 里有没有 `dsh.bundle` → 仓库年龄满 1 天 → awesome-lint 与站点构建。维护者还会人工读一遍源码，核对描述是否属实。

## 6. 每次发新版要重复的步骤

1. 改 `package.json` 的 `version`（只有这一处）。
2. `npm run build`。
3. 提交并推送：`git commit -m "…" && git push github main`。
4. `npm publish`。
5. 打新的 tag 并建 Release、换新的 `.tgz` 附件。
6. 同步更新 awesome 条目里的 `tarball:`（如果指向了具体版本）。
