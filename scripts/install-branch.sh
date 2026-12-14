#!/usr/bin/env bash
set -euo pipefail

# 从已验收的 npm 附件生成独立提交，分支根目录即可作为 Git 依赖。
asset=$1
name=$2
version=$3
branch="install/${name#@hiqishen/}"
git check-ref-format --branch "$branch" >/dev/null
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
tar -xzf "$asset" -C "$stage" --strip-components=1
bun -e '
  const pkg = await Bun.file(process.argv[1] + "/package.json").json()
  if (pkg.name !== process.argv[2] || pkg.version !== process.argv[3] || !pkg.dsh?.bundle?.patch) {
    throw new Error("附件与插件名、版本或 DSH 配置不匹配")
  }
' "$stage" "$name" "$version"
# 独立索引保证安装分支只包含附件，且不会改动源码工作树。
set --
export GIT_INDEX_FILE="$stage.index"
trap 'rm -rf "$stage"; rm -f "$GIT_INDEX_FILE"' EXIT
git --work-tree="$stage" add -f -A -- .
tree=$(git write-tree)
if git ls-remote --exit-code origin "refs/heads/$branch" >/dev/null; then
  git fetch origin "refs/heads/$branch"
  if [[ $(git rev-parse 'FETCH_HEAD^{tree}') == "$tree" ]]; then exit 0; fi
  # 重跑旧版本时不能回退稳定安装分支，或覆盖同版本的不同产物。
  old=$(git show FETCH_HEAD:package.json | bun -e 'console.log((await Bun.stdin.json()).version)')
  bun -e 'if (Bun.semver.order(process.argv[1], process.argv[2]) <= 0) process.exit(1)' "$version" "$old"
  set -- -p FETCH_HEAD
fi
commit=$(git -c user.name=github-actions -c user.email=github-actions@users.noreply.github.com commit-tree "$tree" "$@" -m "发布 $name $version 的 Git 安装包")
git push origin "$commit:refs/heads/$branch"
