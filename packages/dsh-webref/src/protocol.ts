export const PACKAGE = 'dsh-webref'
export const NAMESPACE = 'webref'
export const SOURCE = 'webref'
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const refPattern = new RegExp(`^dsh-webref://${uuid}$`)
const mentionPattern = `@\\[([^\\]\\r\\n]{1,128})\\]\\((dsh-webref://${uuid})\\)`
export const isRef = (v: unknown): v is string => typeof v === 'string' && refPattern.test(v)
export const cleanTitle = (v: string) => v.replace(/[\[\]\\\r\n\x00-\x1f\x7f]/g, ' ').slice(0, 128) || 'Chrome tab'
export function mention(ref: string, title: string) {
  if (!isRef(ref)) throw new Error('Invalid web reference')
  return `@[${cleanTitle(title)}](${ref})`
}
export function refsInUserText(text: string): string[] {
  // Only the serialized reference syntax, not arbitrary webpage text or tool results.
  return [...new Set(Array.from(text.matchAll(new RegExp(mentionPattern, 'g')), match => match[2]!))]
}

/** Find the next displayable mention without changing its serialized text. */
export function findMention(text: string, from: number) {
  const matcher = new RegExp(mentionPattern, 'g')
  matcher.lastIndex = from
  const match = matcher.exec(text)
  if (match === null) return undefined
  return { start: match.index, end: matcher.lastIndex, ref: match[2]!, caption: match[1]! }
}
export type TabCandidate = { ref: string; title: string; displayUrl: string; active: boolean; windowId: string; nativeTabId: string }
export type TabList = { tabs: TabCandidate[]; error?: string }
function record(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new TypeError('Expected object')
  return v as Record<string, unknown>
}
export function listRequest(v: unknown): { query?: string } {
  if (v === undefined) return {}
  const o = record(v)
  if (Object.keys(o).some(k => k !== 'query') || (o.query !== undefined && (typeof o.query !== 'string' || o.query.length > 256))) throw new TypeError('Invalid query')
  return o.query === undefined ? {} : { query: o.query as string }
}
export function parseList(v: unknown): TabList {
  const o = record(v)
  if (Object.keys(o).some(k => !['tabs','error'].includes(k)) || !Array.isArray(o.tabs) || o.tabs.length > 100 || (o.error !== undefined && typeof o.error !== 'string')) throw new TypeError('Invalid tab list')
  for (const t of o.tabs) {
    const x = record(t)
    if (Object.keys(x).some(k => !['ref','title','displayUrl','active','windowId','nativeTabId'].includes(k)) || !isRef(x.ref) || typeof x.title !== 'string' || typeof x.displayUrl !== 'string' || typeof x.active !== 'boolean' || typeof x.windowId !== 'string' || typeof x.nativeTabId !== 'string') throw new TypeError('Invalid tab candidate')
  }
  return o as TabList
}
// DSH Typert's direct Host / Client descriptors; strict parse factories on both sides.
function codec(name: string, parse: (v: unknown) => unknown) {
  return {mode:'strict', typeSymbol:`${PACKAGE}#${name}`, create:()=>({parse})}
}
export const descriptors = [{
  id:`${PACKAGE}#${NAMESPACE}/list`, service:NAMESPACE, namespace:NAMESPACE, method:'list',
  invocation:{kind:'direct'}, parameters:[{name:'request',wire:'request',source:'json',acceptsUndefined:true,codec:codec('list:request',listRequest)}],
  cancellation:{parameter:'signal'}, result:codec('list:result',parseList),
}]
export const remoteContribution = {package:PACKAGE,descriptors}
export const hostContribution = {package:PACKAGE,face:'host',schemas:[],invocations:descriptors,model:{services:[],events:[],objects:[]}}
