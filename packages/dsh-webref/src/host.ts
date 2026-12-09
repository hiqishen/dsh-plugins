import {chromeBackend} from './chrome.js'
import {Registry, type ResolvedWebRef} from './registry.js'
import {PACKAGE,NAMESPACE,hostContribution,refsInUserText,isRef,listRequest} from './protocol.js'
export const name=PACKAGE
export const inject=['tools','typert']
// 这些结构类型仅描述插件用到的 DSH 服务、工具和消息钩子字段。
type Message={id:string;source?:{kind:string};content:{type:string;text?:string}[]}
type Decision={kind:string;messages:Message[]}
type Agent={session:{id:string}}
type Exec={agent?:Agent;signal?:AbortSignal}
type HostContext={provide:(name:string,value:unknown)=>unknown;typert:{register:(v:unknown)=>unknown};tools:{register:(v:unknown)=>unknown};effect:(f:()=>()=>void)=>unknown;on:(event:string,handler:(input:{agent:Agent;messages?:Message[];signal?:AbortSignal},next:()=>Promise<Decision>)=>Promise<Decision>,options:{prepend:boolean})=>unknown}
// 用 ResolvedWebRef 的键检查工具输出 schema，新增字段时能发现遗漏。
const identityFields = {
  ref: {type:'string'},
  windowId: {type:'string',description:'Chrome window ID in the macOS Apple Events namespace.'},
  nativeTabId: {type:'string',description:'Chrome tab ID in the macOS Apple Events namespace.'},
  browser: {type:'string',enum:['chrome']},
  identitySource: {type:'string',enum:['macos-apple-events']},
  browserInstanceId: {type:'string',description:'Opaque identifier for the Chrome launch, comparable within this WebRef host.'},
  tabIndex: {type:'integer',description:'One-based tab position in its window at the time of the observation.'},
  activeInFrontChromeWindow: {type:'boolean',description:'The tab was selected in the front Chrome window at the time of the observation.'},
} satisfies Record<keyof ResolvedWebRef, object>
function textOf(m:Message){return m.content.filter(b=>b.type==='text').map(b=>b.text??'').join('\n')}
/**
 * 按消息 ID 将下游接受的用户消息与原始消息配对，再从原始文本提取授权所需的引用。
 * 授权以用户原文为准，避免把下游补入的上下文当成用户的选择。
 */
export function userRefs(messages:Message[], accepted:Message[]):string[]{
  const originals=new Map(messages.filter(m=>m.source?.kind==='user').map(m=>[m.id,textOf(m)]))
  return [...new Set(accepted.filter(m=>m.source?.kind==='user'&&originals.has(m.id)).flatMap(m=>refsInUserText(originals.get(m.id)!)))]
}
/**
 * 标签列表服务、模型解析工具和消息钩子共用同一份注册表。
 * 列表用于界面选取标签，消息通过钩子后，当前会话才获得解析对应引用的权限。
 */
export function apply(ctx:HostContext){
  const registry=new Registry(chromeBackend)
  ctx.effect(()=>()=>registry.clear())
  const service={async list(request:unknown={},signal?:AbortSignal){
    // 列表读取失败时返回空候选和错误信息，请求取消则继续向上传递。
    try{return {tabs:await registry.list(listRequest(request).query,signal)}}catch(err){signal?.throwIfAborted();return {tabs:[],error:err instanceof Error?err.message:'Chrome unavailable'}}
  }}
  // Typert 通过 typertRemote 找到使用同一命名空间的直连服务。
  const exposed=Object.assign(service,{typertRemote:{service,serviceKey:NAMESPACE,namespace:NAMESPACE}})
  ctx.provide(NAMESPACE,exposed)
  ctx.typert.register(hostContribution)
  ctx.tools.register({
    name:'webref_resolve',
    description:'Observe the current Chrome window ID, tab ID and position for a user-selected reference. Window and tab IDs belong to the macOS Apple Events namespace.',
    parameters:{type:'object',properties:{ref:{type:'string',description:'Exact dsh-webref:// reference from the user message'}},required:['ref'],additionalProperties:false},
    output:{
      schema:{type:'object',properties:identityFields,required:Object.keys(identityFields),additionalProperties:false},
      render:(_args:unknown,value:ResolvedWebRef)=>[{type:'text',text:JSON.stringify(value)}],
    },
    async execute(args:unknown,exec:Exec){
      if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).length!==1||!('ref' in args)||!isRef(args.ref)){
        throw new Error('WEBREF_INVALID_ARGUMENT: The argument is not a WebRef reference.')
      }
      const session=exec.agent?.session.id
      if(!session)throw new Error('WEBREF_REFERENCE_UNAVAILABLE: This call has no DSH conversation.')
      return registry.resolve(session,args.ref,exec.signal)
    },
    presentCall:(args:unknown)=>({card:'generic',title:'webref_resolve',kind:'read',rawInput:JSON.stringify(args)}),
  })
  ctx.on('agent/pre-step',async({agent,messages=[],signal},next)=>{
    // 在调用 next() 前复制消息块，以免下游原地修改影响快照。
    const original=messages.filter(m=>m.source?.kind==='user').map(m=>({...m,content:m.content.map(b=>({...b}))}))
    const decision=await next()
    if(decision.kind==='reject')return decision
    signal?.throwIfAborted()
    const refs=userRefs(original,decision.messages)
    registry.grant(agent.session.id,refs)
    return decision
  },{prepend:true})
}
