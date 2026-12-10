# DSH Plugins

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的插件仓库。每个插件是一个可独立安装和版本化的 npm 包。

| 插件 | 用途 |
| --- | --- |
| [dsh-webref](packages/dsh-webref) | 在 macOS 的 DSH 输入框用 @ 选择 Chrome 已打开的标签页，并查询精确的标签定位信息。 |

## 安装 WebRef

### 从 npm 安装

Web profile 可以直接安装 [npm 上的 `dsh-webref`](https://www.npmjs.com/package/dsh-webref)。

~~~sh
dsh plugin --profile web add dsh-webref
~~~

Desktop 在「插件 → 添加插件 → 安装第三方插件」填入 `dsh-webref`，点击「安装」，安装完成后选择「立即启用」。

### 从 GitHub Releases 安装

从 [GitHub Releases](../../releases) 下载对应版本的 .tgz。

Web profile 使用 DSH 命令安装。

~~~sh
dsh plugin --profile web add ./dsh-webref-0.1.0.tgz
~~~

Desktop 从「插件 → 添加插件 → 安装第三方插件」填入 tarball 的绝对路径，然后在插件列表启用 WebRef。

## 本地开发

~~~sh
bun install --frozen-lockfile
bun run check
~~~

各插件的说明和变更记录在 packages/ 内。工作区、包名、tag 和发布约定见 [AGENTS.md](AGENTS.md)。
