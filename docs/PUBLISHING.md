# 发布清单（发布到 GitHub / npm / awesome-dsh-plugin）

本文件记录这个插件从本地仓库走到公开渠道的每一步。命令都在仓库根目录执行。

## 0. 现状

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

```bash
git remote add github https://github.com/weber-pan/dsh-cntokenworld-kb.git
git push github main --tags
```

然后在仓库设置里补上：

- **Topics**：`dsh-plugin`（市场按这个 topic 收录）
- **Description**：一句话说明插件做什么，例如
  `CntokenWorld knowledge base for DeepSeek Harness: documents, wiki, link graph and a retrieval tool set.`

## 3. 打正式版 Release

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

## 4. 发布到 npm

登录（由本机用户执行，不要把 token 写进仓库或命令历史）：

```bash
npm whoami                     # 先确认当前身份
npm adduser                    # 或 npm login --registry=https://registry.npmjs.org
```

发布：

```bash
npm publish --registry=https://registry.npmjs.org
```

发布后校验（npm 有时先返回一个占位版本，`dist-tags.latest` 可能不是刚才的版本）：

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
