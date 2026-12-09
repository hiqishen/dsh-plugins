import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {promisify} from 'node:util'
const exec = promisify(execFile)
const script = fileURLToPath(new URL('../scripts/chrome.jxa.js', import.meta.url))
export type NativeTab = {windowId:string; nativeTabId:string; tabIndex:number; title:string; url:string; active:boolean}
export type NativeSnapshot = {instance:string|null; tabs:NativeTab[]}
export interface TabBackend {
  list(signal?:AbortSignal):Promise<NativeSnapshot>
}
export function parseSnapshot(raw: string): NativeSnapshot {
  const o = JSON.parse(raw) as NativeSnapshot
  if (!o || (o.instance !== null && (typeof o.instance !== 'string' || !/^\d+:\d+(\.\d+)?$/.test(o.instance))) || !Array.isArray(o.tabs) || (o.instance === null && o.tabs.length)) throw new Error('Invalid Chrome response')
  for (const t of o.tabs) if (!t || typeof t.windowId !== 'string' || !/^\d+$/.test(t.windowId) || typeof t.nativeTabId !== 'string' || !/^\d+$/.test(t.nativeTabId) || !Number.isSafeInteger(t.tabIndex) || t.tabIndex < 1 || typeof t.title !== 'string' || typeof t.url !== 'string' || typeof t.active !== 'boolean') throw new Error('Invalid Chrome tab')
  return o
}
async function listChromeTabs(signal?:AbortSignal):Promise<NativeSnapshot> {
  if (process.platform !== 'darwin') throw new Error('WEBREF_UNSUPPORTED_PLATFORM: The Chrome metadata provider requires macOS.')
  signal?.throwIfAborted()
  try {
    const {stdout} = await exec('/usr/bin/osascript',['-l','JavaScript',script,'list'],{timeout:12000,maxBuffer:4*1024*1024,signal,encoding:'utf8'})
    return parseSnapshot(stdout.trim())
  } catch (err) {
    signal?.throwIfAborted()
    // Apple Events uses -1743 for a denied event. Never forward its raw stderr or arguments.
    if (err instanceof Error && 'stderr' in err && typeof err.stderr === 'string' && /\(-1743\)\s*$/.test(err.stderr)) {
      throw new Error('WEBREF_AUTOMATION_DENIED: macOS denied the Apple Event sent to Chrome.')
    }
    throw new Error('WEBREF_METADATA_UNAVAILABLE: Chrome tab metadata could not be read.')
  }
}
export const chromeBackend:TabBackend = {
  list:listChromeTabs,
}
export function displayUrl(raw:string):string|null {
  try {
    const url = new URL(raw)
    if (!['http:','https:'].includes(url.protocol)) return null
    // No credentials, query strings or hash routes passed to the model or mention menu.
    return `${url.origin}${url.pathname}`.slice(0,2048)
  } catch {return null}
}
