export const PACKAGE = '@hiqishen/dsh-webref'
export const NAMESPACE = 'webref'
export const SOURCE = 'webref'

// 客户端渲染与宿主提取引用共用同一条消息语法，保持两边对可识别格式的判断一致。
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const refPattern = new RegExp(`^dsh-webref://${uuid}$`)
const mentionPattern = `@\\[([^\\]\\r\\n]{1,128})\\]\\((dsh-webref://${uuid})\\)`
export const isRef = (v: unknown): v is string => typeof v === 'string' && refPattern.test(v)
// 替换可能干扰引用语法的字符和控制字符，再按显示标签的长度上限截断。
export const cleanTitle = (v: string) => v.replace(/[\[\]\\\r\n\x00-\x1f\x7f]/g, ' ').slice(0, 128) || 'Chrome tab'
export function mention(ref: string, title: string) {
  if (!isRef(ref)) throw new Error('Invalid web reference')
  return `@[${cleanTitle(title)}](${ref})`
}
/** 从用户消息中提取完整序列化引用并去重，供宿主记录会话授权。 */
export function refsInUserText(text: string): string[] {
  return [...new Set(Array.from(text.matchAll(new RegExp(mentionPattern, 'g')), match => match[2]!))]
}

/** 从给定偏移向后查找下一处引用，返回原文范围及显示标签，供消息解析保留相邻文本。 */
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
/** 先校验返回列表的结构和数量，再逐条校验标签字段。 */
export function parseList(v: unknown): TabList {
  const o = record(v)
  if (Object.keys(o).some(k => !['tabs','error'].includes(k)) || !Array.isArray(o.tabs) || o.tabs.length > 100 || (o.error !== undefined && typeof o.error !== 'string')) throw new TypeError('Invalid tab list')
  for (const t of o.tabs) {
    const x = record(t)
    if (Object.keys(x).some(k => !['ref','title','displayUrl','active','windowId','nativeTabId'].includes(k)) || !isRef(x.ref) || typeof x.title !== 'string' || typeof x.displayUrl !== 'string' || typeof x.active !== 'boolean' || typeof x.windowId !== 'string' || typeof x.nativeTabId !== 'string') throw new TypeError('Invalid tab candidate')
  }
  return o as TabList
}
// 宿主和客户端共用 DSH Typert 的直接调用描述，请求和结果均由严格的 codec 校验。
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
