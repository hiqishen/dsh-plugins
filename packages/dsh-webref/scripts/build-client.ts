import { fileURLToPath } from 'node:url'

const entrypoint = fileURLToPath(new URL('../src/client-browser.ts', import.meta.url))
const output = Bun.file(new URL('../lib/client.browser.js', import.meta.url))
// 先将插件源码打包为 CommonJS，React 等包依赖留给 DSH 加载器解析。
const build = await Bun.build({ entrypoints: [entrypoint], target: 'browser', format: 'cjs', packages: 'external' })
if (!build.success || build.outputs.length !== 1) {
  throw new Error(build.logs.map(String).join('\n') || 'Expected one DSH client bundle')
}

// DSH Alpha.4 以经典脚本加载插件。加载器调用工厂时提供 require，再读取工厂返回的 module.exports。
const body = await build.outputs[0]!.text()
await Bun.write(output, `window.__ModuleLoader__.load({
  id: '@hiqishen/dsh-webref',
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
${body}
    return module.exports;
  },
});
`)
