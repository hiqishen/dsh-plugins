import { fileURLToPath } from 'node:url'

const entrypoint = fileURLToPath(new URL('../src/client-browser.ts', import.meta.url))
const output = Bun.file(new URL('../lib/client.browser.js', import.meta.url))
const build = await Bun.build({ entrypoints: [entrypoint], target: 'browser', format: 'cjs', packages: 'external' })
if (!build.success || build.outputs.length !== 1) {
  throw new Error(build.logs.map(String).join('\n') || 'Expected one DSH client bundle')
}

// Alpha.4 loads plugin scripts as classic scripts and executes this factory on import.
const body = await build.outputs[0]!.text()
await Bun.write(output, `window.__ModuleLoader__.load({
  id: 'dsh-webref',
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
${body}
    return module.exports;
  },
});
`)
