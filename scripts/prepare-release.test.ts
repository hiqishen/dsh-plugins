import { expect, test } from 'bun:test'
import { parseReleaseTag, releaseNotes } from './prepare-release.ts'

test('插件 tag 使用独立的 SemVer', () => {
  expect(parseReleaseTag('@hiqishen/dsh-webref@0.1.0-alpha.4')).toEqual({
    name: '@hiqishen/dsh-webref',
    version: '0.1.0-alpha.4',
    prerelease: true,
  })
  expect(parseReleaseTag('@hiqishen/dsh-webref@1.0.0').prerelease).toBe(false)
})

test('拒绝仓库级 tag、路径片段、非规范版本和构建后缀', () => {
  for (const tag of ['v0.1.0', 'dsh-webref@1.0.0', '@other/dsh-webref@1.0.0', '@hiqishen/dsh-../webref@1.0.0', 'dsh-../webref@1.0.0', '@hiqishen/dsh-webref@01.0.0', '@hiqishen/dsh-webref@1.0.0-alpha.01', '@hiqishen/dsh-webref@1.0.0+local']) {
    expect(() => parseReleaseTag(tag)).toThrow()
  }
})

test('Release 正文只取对应包的对应版本', () => {
  const changelog = '# 更新记录\n\n## 1.0.0\n\n- 当前版本\n\n## 0.9.0\n\n- 较旧版本\n'
  expect(releaseNotes(changelog, '1.0.0')).toBe('- 当前版本\n')
  expect(() => releaseNotes(changelog, '2.0.0')).toThrow()
  expect(() => releaseNotes('## 1.0.0\n\n## 0.9.0\n\n- 较旧版本', '1.0.0')).toThrow()
})
