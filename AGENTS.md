# DSH 插件仓库协作规则

## 工作区

- 仓库使用 Bun workspace。根包只负责编排，插件位于 packages/ 下，每个目录对应一个独立的 npm 包。
- 新包使用 @hiqishen/dsh-<名称>，目录名使用不含 scope 的 dsh-<名称>。仓库维持 GitHub 话题 dsh-plugin，插件的 keywords 同样包含 dsh-plugin。
- 每个插件自行声明 dsh.bundle.patch、入口、构建命令和打包文件。tarball 从该插件目录独立安装。源码和测试通过 Git 管理，node_modules、lib 和打包产物按需生成。
- 公共开发命令在根目录运行。bun install 更新锁文件，bun run check 构建并验证所有包。单包通常用 bun run --filter <完整包名> build 和 bun run --filter <完整包名> check。

## 源码注释

- 编写或修改源码时，先用命名和代码结构表达直接可见的行为。以熟悉仓库、首次阅读改动的维护者视角，给仍难以理解的逻辑补充注释。源码注释使用简体中文，技术术语和代码标识符可保留原文。
- 块级注释放在函数或逻辑块前，说明这段代码做什么、主要怎么走。遇到关键约束或从实现中不容易看懂的设计取舍时，再补充原因。较长流程可按阶段说明。
- 如果整体思路已经交代，但某个边界条件、特殊值、例外分支、隐含副作用或不常见写法仍需要解释，在对应语句旁补一条行级注释。每条注释都应补充信息，常规步骤由代码表达。
- 修改实现时同步更新受影响的注释。删除已经失效或重复说明的注释。

## 版本和变更记录

- 每个插件独立维护 package.json 的 SemVer 版本。稳定版的修复、兼容功能和破坏性变更分别递增 patch、minor、major。预发布沿用 0.1.0-alpha.4 一类格式。
- 每次发布先改该包的 version，再在该包的 CHANGELOG.md 下新增唯一的二级标题，例如 ## 0.1.0-alpha.4。正文写用户能观察到的变化、兼容性或迁移说明。
- 发布 tag 使用 <包名>@<确切版本>，例如 @hiqishen/dsh-webref@0.2.0。tag 必须指向 main 已验收的提交。同一版本的已发布 tag 保持固定。
- 不改动其他包的版本，除非它们需要随本次发布一起更新。

## 发布

1. 在 main 合入版本和 CHANGELOG 变更，检查通过后创建并推送该包的 tag。
2. GitHub Actions 根据 tag 校验包名、版本和 CHANGELOG，独立构建、测试并打包该插件。Release 正文来自对应版本的更新记录，附件为可用 DSH 安装的 .tgz。带预发布后缀的版本标记为 Prerelease。稳定版从同一附件更新 install/<不含 scope 的包名> 分支。
3. 已存在完整的 GitHub Release 时，重跑会保留现有 Release。若发现同名草稿或缺少附件，先检查该 tag 的发布状态再重跑。

~~~sh
git tag -a @hiqishen/dsh-webref@0.2.0 -m "发布 @hiqishen/dsh-webref 0.2.0"
git push origin refs/tags/@hiqishen/dsh-webref@0.2.0
~~~

## npm 发布

- 首个 npm 版本由有权限的维护者从同一 GitHub Release 的 tarball 发布并完成 npm 双重验证。预发布使用 next，稳定版本使用 latest。公开 GitHub Release 与 npm 发布分别验收。
- 首包刊入 npm 后，在该包配置 GitHub Actions Trusted Publisher，仓库填本仓库，工作流文件填 release.yml。
- 新建 Trusted Publisher 后，须在 2 天内通过该工作流成功发布一个新版本。首次成功发布会完成绑定验证。
- 在 GitHub 仓库变量 NPM_TRUSTED_PACKAGES 中维护获准自动发布的包名 JSON 数组，例如 ["@hiqishen/dsh-webref"]。变量默认为空。
- 列入数组的包在 GitHub Release 完成后通过 OIDC 发布同一份 tarball，保持预发布和稳定版本的 dist-tag 约定。
- 未授权推送或发布时，停在本地验收。

参考 [DSH 市场索引生成器](https://github.com/deepseek-ai/deepseek-harness/blob/da0d9842537f4ce472691d53ad9467eaa5a0b0a8/apps/plugin-market-generator/README.zh.md) · [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)
