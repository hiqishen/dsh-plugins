---
name: webref
description: 定义 DSH Chrome 标签引用及 webref_resolve 的定位字段。
---

# WebRef

`webref_resolve({ ref })` 查询本会话中选中的 `dsh-webref://…` 引用。结果包含 Chrome 窗口与标签 ID、浏览器实例标识和当时的标签位置。`windowId`、`nativeTabId` 属于 macOS Apple Events，`browserInstanceId` 在当前 WebRef 宿主内可比较，`tabIndex` 从 1 开始。

`activeInFrontChromeWindow` 表示该标签在最前的 Chrome 窗口中处于选中状态。
