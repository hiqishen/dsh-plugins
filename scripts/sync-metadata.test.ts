import { expect, test } from 'bun:test'
import { metadata } from './sync-metadata'

test('展示多个插件，保留手工话题且重复同步不会添加副本', () => {
  const plugins = ['one', 'two'].map(id => ({ name: '@hiqishen/dsh-' + id, description: id }))
  const result = metadata(plugins, ['chrome', 'dsh-one'])
  expect(result.names).toEqual(['dsh-plugin', 'chrome', 'dsh-one', 'dsh-two'])
  expect(result.description).toContain('dsh-one：one | dsh-two：two')
  expect(metadata(plugins, result.names)).toEqual(result)
  expect(() => metadata([], [])).toThrow()
  expect(() => metadata(plugins, Array.from({length: 20}, (_, i) => String(i)))).toThrow()
})
