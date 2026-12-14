# DSH WebRef

在 macOS 的 DSH 输入框用 `@` 选择已打开的 Chrome 标签页。发送后，消息气泡显示页面标题和文件图标。标题保存在当前客户端，提交文本只带通用标签和 `dsh-webref://…` 引用。

## 安装与使用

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

从 `@` 菜单的 Chrome 网页分组选中候选。同名候选可按窗口和标签 ID 区分。列表使用 macOS Apple Events，首次读取可能需要授权 DSH 进程访问 Chrome。标签关闭、移到另一窗口或 Chrome 重启后，请重新选择。

当前客户端没有保留原始标题时，气泡使用引用里已有的通用标签或旧版本提供的标题。

## 标签定位回执

`webref_resolve({ ref })` 返回当前会话选中引用的实时定位信息。

| 字段 | 含义 |
| --- | --- |
| `ref` | 用户选中的引用。 |
| `browser`、`identitySource` | 浏览器名称和 ID 来源。当前为 `chrome` 与 `macos-apple-events`。 |
| `windowId`、`nativeTabId` | macOS Apple Events 的 Chrome 窗口与标签 ID。两者的有效范围为同一次 Chrome 启动和核验时对应的窗口。 |
| `browserInstanceId` | 在当前 WebRef 宿主内可比较的 Chrome 启动标识。 |
| `tabIndex` | 标签在该 Chrome 窗口中的当时位置，从 1 开始。位置会随排序变化。 |
| `activeInFrontChromeWindow` | 标签在最前的 Chrome 窗口中是否被选中。这个字段只描述 Chrome 窗口内部状态。 |

标题和简化 URL 用于本地候选列表。工具回执只包含表中的定位信息。

## 浏览器运行时接口

`@hiqishen/dsh-webref/runtime` 导出 `createWebRefHandoff`。它接受同一已授权浏览器连接的 `listTabs()` 和只绑定句柄的 `getTab(id)`。调用方把候选的 `id` 和 `providerTabId` 交给 `select()`，再把返回的引用交给同一实例的 `resolve()`。连接重置后重新创建实例。具体的网页操作由运行时原有的 API 执行。

该导出供浏览器运行时接入方使用。当前 DSH 插件的候选和定位回执来自 JXA。

## 本地构建

从仓库根目录安装依赖，再构建和检查 WebRef。

```sh
bun install
bun run --filter @hiqishen/dsh-webref build
bun run --filter @hiqishen/dsh-webref check
```
