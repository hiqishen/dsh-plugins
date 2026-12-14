# DSH Plugins

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的插件仓库。每个插件是一个可独立安装和版本化的 npm 包。

| 插件 | 用途 |
| --- | --- |
| [dsh-webref](packages/dsh-webref) | 在 macOS 的 DSH 输入框用 @ 选择 Chrome 已打开的标签页，并查询精确的标签定位信息。 |

## 安装 WebRef

安装前请先卸载旧版 `dsh-webref`，避免新旧包同时注册。以下方式任选一种。

| 来源 | Desktop「插件 → 添加插件 → 安装第三方插件」输入内容 |
| --- | --- |
| Git 稳定分支 | `git+https://github.com/hiqishen/dsh-plugins.git#install/dsh-webref` |
| [npm](https://www.npmjs.com/package/@hiqishen/dsh-webref) | `@hiqishen/dsh-webref` |
| [GitHub Releases](https://github.com/hiqishen/dsh-plugins/releases) | 下载的 `hiqishen-dsh-webref-*.tgz` 绝对路径 |

Desktop 安装后选择「立即启用」。Web profile 使用以下任意一条命令，安装后重新启动 DSH。

~~~sh
dsh plugin --profile web add 'git+https://github.com/hiqishen/dsh-plugins.git#install/dsh-webref'
dsh plugin --profile web add @hiqishen/dsh-webref
dsh plugin --profile web add ./hiqishen-dsh-webref-0.2.0.tgz
~~~

Git 地址要保留 `#install/dsh-webref`。该分支随稳定版更新，根目录包含已编译的插件。源码在 [main 分支的 packages/dsh-webref](https://github.com/hiqishen/dsh-plugins/tree/main/packages/dsh-webref)。

## 本地开发

~~~sh
bun install --frozen-lockfile
bun run check
~~~

各插件的说明和变更记录在 packages/ 内。工作区、包名、tag 和发布约定见 [AGENTS.md](AGENTS.md)。

## 仓库简介和话题

插件清单来自 `packages/*/package.json` 的公开包名和 description。运行 `bun scripts/sync-metadata.ts` 预览，添加 `--apply` 写入 GitHub。同步会重建简介、补齐插件话题并保留现有话题。

在 Actions 仓库密钥中配置仅对本仓库有 Administration 写权限的 `REPOSITORY_METADATA_TOKEN` 后，main 检查通过时自动同步。未配置时跳过同步。
