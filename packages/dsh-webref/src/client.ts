import {SOURCE,remoteContribution,mention,isRef,type TabList} from './protocol.js'
export const inject=['inputTriggers','remote']
type Candidate={name:string;description:string;section:string;value:string}
type Request={query?:string;quoted?:boolean;drilled?:boolean;signal?:AbortSignal}
type Client={remote:{$mount:(v:unknown)=>unknown};get:(name:string)=>unknown;effect:(f:()=>unknown)=>unknown;inputTriggers:{registerSource:(v:unknown)=>unknown}}
type Service={list:(request:{query:string},signal?:AbortSignal)=>Promise<{ok:true;value:TabList}|{ok:false;error?:{message?:string}}>}

/**
 * 挂载 WebRef 远程服务描述并注册 DSH 的 `@` 候选来源。
 * 输入时向宿主查询 Chrome 标签页，选中后交给 DSH 插入引用卡片。
 */
export function apply(ctx:Client, rememberLabel:(ref:string,label:string)=>void){
  ctx.effect(()=>ctx.remote.$mount(remoteContribution))
  ctx.effect(()=>ctx.inputTriggers.registerSource({
    trigger:'@',name:SOURCE,showGroupTitle:false,lexicon:()=>[],
    async candidates(_session:unknown,request:Request):Promise<Candidate[]>{
      if(request.quoted||request.drilled||request.signal?.aborted)return []
      const service=ctx.get('remote.webref') as Service|undefined
      if(!service)return []
      const raw=(request.query??'').trim().slice(0,256)
      // 单独输入来源名称时使用默认候选列表，webref 后有搜索词时仅把搜索词交给宿主。
      const query=/^(webref|chrome|网页|浏览器)$/i.test(raw)?'':raw.replace(/^webref\s+/i,'')
      try{
        const result=await service.list({query},request.signal)
        if(request.signal?.aborted||!result.ok)return []
        return result.value.tabs.map(t=>({name:t.title,description:`${t.active?'当前标签 · ':''}${t.displayUrl} · 窗口 ${t.windowId} / 标签 ${t.nativeTabId}`,section:'Chrome 网页 (WebRef)',value:JSON.stringify({ref:t.ref,label:t.title})}))
      }catch{return []}
    },
    onPick({candidate}:{candidate:Candidate}){
      const v=JSON.parse(candidate.value) as {ref:unknown;label:unknown}
      if(!isRef(v.ref)||typeof v.label!=='string')return {text:''}
      // 真实标题留在当前客户端供卡片显示，剪贴板和消息使用通用标签及引用 ID。
      rememberLabel(v.ref,v.label)
      const ref=mention(v.ref,'Chrome tab')
      return {insert:{source:SOURCE,ref,label:v.label,appearance:'file',clipboardText:ref}}
    },
    codec:{clipboardText:(ref:string)=>ref,serialize:async(ref:string)=>ref},
  }))
}
