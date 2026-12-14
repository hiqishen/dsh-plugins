# DSH WebRef 变更日志

## 0.2.0

- npm 包名改为 `@hiqishen/dsh-webref`。升级前请卸载旧包 `dsh-webref`，避免重复注册。已有消息的网页引用和本地标题继续沿用原格式。
- 支持通过同仓库的 `install/dsh-webref` 分支直接安装预构建插件。

## 0.1.0

- 首个正式版。在 macOS 的 DSH 输入框用 `@` 引用 Chrome 标签页，发送后在消息气泡查看页面标题，通过 `webref_resolve` 获取标签页定位信息。
- npm 的 `latest` 标签指向正式版，`next` 标签用于预发布版。

## 0.1.0-alpha.4

- 在 macOS 的 DSH 输入框通过 `@` 选择 Chrome 中的 HTTP(S) 标签页。候选显示标题与简化 URL，并可按窗口和标签 ID 区分同名页面。
- 发送后，消息气泡用文件样式卡片显示本地保存的页面标题。提交文本只包含通用标签和 `dsh-webref://…` 引用。
- `webref_resolve` 为当前会话选中的引用返回定位回执，包含 Chrome 窗口与标签 ID、浏览器实例标识、当时的标签位置和选中状态。ID 来自 macOS Apple Events，在同一次 Chrome 启动和对应窗口内有效。后续网页操作由调用方通过原有浏览器工具执行。
- `dsh-webref/runtime` 提供 `createWebRefHandoff`，供已授权的浏览器运行时在同一连接内按标签 ID 绑定句柄。
