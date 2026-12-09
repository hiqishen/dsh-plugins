import {chromeBackend} from './chrome.js'
import {Registry, type ResolvedWebRef} from './registry.js'
import {PACKAGE,NAMESPACE,hostContribution,refsInUserText,isRef,listRequest} from './protocol.js'
export const name=PACKAGE
export const inject=['tools','typert']
// Structural types mirror the inspected third-party DSH contracts, not a claim of SDK type compatibility.
type Message={id:string;source?:{kind:string};content:{type:string;text?:string}[]}
type Decision={kind:string;messages:Message[]}
type Agent={session:{id:string}}
type Exec={agent?:Agent;signal?:AbortSignal}
type HostContext={provide:(name:string,value:unknown)=>unknown;typert:{register:(v:unknown)=>unknown};tools:{register:(v:unknown)=>unknown};effect:(f:()=>()=>void)=>unknown;on:(event:string,handler:(input:{agent:Agent;messages?:Message[];signal?:AbortSignal},next:()=>Promise<Decision>)=>Promise<Decision>,options:{prepend:boolean})=>unknown}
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
 * Collect references for authorization from the original text of accepted user messages.
 * Match accepted messages by ID because downstream handlers may add context to their text.
 */
export function userRefs(messages:Message[], accepted:Message[]):string[]{
  const originals=new Map(messages.filter(m=>m.source?.kind==='user').map(m=>[m.id,textOf(m)]))
  return [...new Set(accepted.filter(m=>m.source?.kind==='user'&&originals.has(m.id)).flatMap(m=>refsInUserText(originals.get(m.id)!)))]
}
export function apply(ctx:HostContext){
  const registry=new Registry(chromeBackend)
  ctx.effect(()=>()=>registry.clear())
  const service={async list(request:unknown={},signal?:AbortSignal){
    try{return {tabs:await registry.list(listRequest(request).query,signal)}}catch(err){signal?.throwIfAborted();return {tabs:[],error:err instanceof Error?err.message:'Chrome unavailable'}}
  }}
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
    // Copy the content blocks before next() so downstream mutations cannot affect the snapshot.
    const original=messages.filter(m=>m.source?.kind==='user').map(m=>({...m,content:m.content.map(b=>({...b}))}))
    const decision=await next()
    if(decision.kind==='reject')return decision
    signal?.throwIfAborted()
    const refs=userRefs(original,decision.messages)
    registry.grant(agent.session.id,refs)
    return decision
  },{prepend:true})
}
