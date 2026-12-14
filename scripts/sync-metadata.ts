import { readdirSync, readFileSync } from 'node:fs'

type Plugin = { name: string, description: string }

// GitHub 只展示仓库。把插件名同时放进简介和话题，便于从话题页识别和搜索。
export function metadata(plugins: Plugin[], existing: string[]) {
  const topics = new Set(['dsh-plugin', ...existing])
  let description = 'DeepSeek Harness 插件集合'
  for (const plugin of plugins) {
    const slug = plugin.name.replace(/^@hiqishen\//, '')
    if (plugin.name !== '@hiqishen/' + slug || !/^dsh-[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !plugin.description) {
      throw new Error('插件名称或简介无效：' + plugin.name)
    }
    topics.add(slug)
    description += ' | ' + slug + '：' + plugin.description
  }
  // 超限时保留线上内容，避免静默丢掉人工维护的话题或截断插件名。
  if (!plugins.length || description.length > 350 || topics.size > 20 || [...topics].some(t => t.length > 50)) {
    throw new Error('请检查插件清单、简介长度和 GitHub 话题数量')
  }
  return { description, names: [...topics] }
}

if (import.meta.main) {
  const plugins = readdirSync('packages', { withFileTypes: true }).filter(d => d.isDirectory())
    .map(d => JSON.parse(readFileSync('packages/' + d.name + '/package.json', 'utf8')))
    .filter(pkg => !pkg.private).sort((a, b) => a.name.localeCompare(b.name))
  const repo = 'repos/' + (process.env.GITHUB_REPOSITORY || 'hiqishen/dsh-plugins')
  const current = await Bun.$`gh api ${repo}`.json()
  const { description, names } = metadata(plugins, current.topics)
  console.log({ description, names })
  if (process.argv.includes('--apply')) {
    if (current.description !== description) await Bun.$`gh api -X PATCH ${repo} -f description=${description} --silent`
    if (names.length !== current.topics.length) {
      await Bun.$`echo ${JSON.stringify({ names })} | gh api -X PUT ${repo}/topics --input - --silent`
    }
  }
}
