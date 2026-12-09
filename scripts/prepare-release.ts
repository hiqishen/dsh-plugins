import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function parseReleaseTag(tag: string) {
  const pkg = /^(dsh-[a-z0-9]+(?:-[a-z0-9]+)*)@(.+)$/.exec(tag)
  const version = pkg?.[2]
  const semver = version && /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(version)
  // A purely numeric prerelease component cannot start with zero.
  if (!pkg || !version || !semver || semver[1]?.split('.').some(part => /^0\d+$/.test(part))) {
    throw new Error('发布 tag 必须使用 dsh-<插件名>@<SemVer>，例如 dsh-webref@0.1.0-alpha.4')
  }
  return { name: pkg[1]!, version, prerelease: semver[1] !== undefined }
}

export function releaseNotes(changelog: string, version: string): string {
  const lines = changelog.split(/\r?\n/)
  const heading = '## ' + version
  const matching = lines.map((line, index) => line.trimEnd() === heading ? index : -1).filter(index => index !== -1)
  if (matching.length !== 1) {
    throw new Error('CHANGELOG.md 必须有唯一的版本标题 ' + heading)
  }
  const start = matching[0]!
  const next = lines.findIndex((line, index) => index > start && /^##\s+/.test(line))
  const notes = lines.slice(start + 1, next === -1 ? undefined : next).join('\n').trim()
  if (!notes) throw new Error('CHANGELOG.md 的 ' + heading + ' 缺少正文')
  return notes + '\n'
}

function prepareRelease(tag: string) {
  const { name, version, prerelease } = parseReleaseTag(tag)
  const root = fileURLToPath(new URL('../', import.meta.url))
  const packageDir = 'packages/' + name
  const manifest = JSON.parse(readFileSync(join(root, packageDir, 'package.json'), 'utf8'))
  // Confirm the tag against the committed package, not against the repository version.
  if (manifest.name !== name || manifest.version !== version || manifest.private === true) {
    throw new Error('发布 tag 与插件的 package.json 名称、版本或公开状态不匹配')
  }
  const notes = releaseNotes(readFileSync(join(root, packageDir, 'CHANGELOG.md'), 'utf8'), version)
  const releaseDir = resolve(root, process.env.RELEASE_DIR ?? '.release')
  mkdirSync(releaseDir, { recursive: true })
  writeFileSync(join(releaseDir, 'notes.md'), notes)
  const result = {
    package_name: name,
    package_dir: packageDir,
    version,
    asset: name + '-' + version + '.tgz',
    prerelease: String(prerelease),
    npm_tag: prerelease ? 'next' : 'latest',
    release_dir: releaseDir,
  }

  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(result).map(([key, value]) => key + '=' + value + '\n').join(''))
  }
  console.log(JSON.stringify(result))
}

if (import.meta.main) {
  try {
    prepareRelease(process.argv[2] ?? '')
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
