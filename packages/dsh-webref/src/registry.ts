import {createHmac, randomBytes, randomUUID} from 'node:crypto'
import {displayUrl, type TabBackend, type NativeTab, type NativeSnapshot} from './chrome.js'
import {isRef,cleanTitle, type TabCandidate} from './protocol.js'

type RecordEntry = {ref:string; instance:string; windowId:string; nativeTabId:string}
export interface ResolvedWebRef {
  ref: string
  windowId: string
  nativeTabId: string
  browser: 'chrome'
  identitySource: 'macos-apple-events'
  browserInstanceId: string
  tabIndex: number
  activeInFrontChromeWindow: boolean
}

/**
 * Track live tab references separately from the conversations authorized to resolve them.
 * A reference belongs to one Chrome launch and window. A restart or window move
 * can invalidate it even when a later snapshot contains the same tab ID.
 */
export class Registry {
  readonly #byRef = new Map<string,RecordEntry>()
  readonly #byKey = new Map<string,string>()
  readonly #grants = new Map<string,Set<string>>()
  readonly #instanceKey = randomBytes(32)
  constructor(readonly backend:TabBackend){}
  #key(instance:string, t:NativeTab){return `${instance}/${t.windowId}/${t.nativeTabId}`}
  #forget(ref:string){
    const item=this.#byRef.get(ref)
    if(item) this.#byKey.delete(`${item.instance}/${item.windowId}/${item.nativeTabId}`)
    this.#byRef.delete(ref)
    for(const grants of this.#grants.values()) grants.delete(ref)
  }
  #reconcile(snap:NativeSnapshot){
    const live = new Set(snap.instance ? snap.tabs.filter(t=>displayUrl(t.url)!==null).map(t=>this.#key(snap.instance!,t)) : [])
    for(const [key,ref] of this.#byKey) if(!live.has(key)) this.#forget(ref)
  }
  #project(ref:string,t:NativeTab):TabCandidate {
    const url=displayUrl(t.url)
    if(!url) throw new Error('Not a supported HTTP(S) tab')
    return {ref,title:cleanTitle(t.title),displayUrl:url,active:t.active,windowId:t.windowId,nativeTabId:t.nativeTabId}
  }
  async list(query='',signal?:AbortSignal):Promise<TabCandidate[]> {
    const snap=await this.backend.list(signal)
    signal?.throwIfAborted()
    this.#reconcile(snap)
    if(!snap.instance) return []
    const q=query.trim().toLowerCase()
    const matches=snap.tabs.filter(t=>displayUrl(t.url)!==null).filter(t=>!q||`${t.title} ${displayUrl(t.url)}`.toLowerCase().includes(q))
    matches.sort((a,b)=>Number(b.active)-Number(a.active))
    return matches.slice(0,100).map(t=>{
      const key=this.#key(snap.instance!,t)
      let ref=this.#byKey.get(key)
      if(!ref){ref=`dsh-webref://${randomUUID()}`;this.#byKey.set(key,ref);this.#byRef.set(ref,{ref,instance:snap.instance!,windowId:t.windowId,nativeTabId:t.nativeTabId})}
      return this.#project(ref,t)
    })
  }
  grant(session:string, refs:readonly string[]){
    if(!session)return
    const set=this.#grants.get(session)??new Set<string>()
    // Reinsertion refreshes insertion order, so the caps evict the least recent grants first.
    for(const ref of refs) if(isRef(ref)&&this.#byRef.has(ref)){set.delete(ref);set.add(ref)}
    while(set.size>64)set.delete(set.values().next().value!)
    if(set.size){this.#grants.delete(session);this.#grants.set(session,set)}
    while(this.#grants.size>200)this.#grants.delete(this.#grants.keys().next().value!)
  }
  #authorized(session:string,ref:string):RecordEntry {
    if(!isRef(ref)||!this.#grants.get(session)?.has(ref))throw new Error('WEBREF_REFERENCE_UNAVAILABLE: This conversation has no active grant for the reference.')
    const item=this.#byRef.get(ref)
    if(!item)throw new Error('WEBREF_REFERENCE_STALE: The selected reference has expired.')
    return item
  }
  #find(snap:NativeSnapshot,item:RecordEntry):NativeTab {
    if(snap.instance===null)throw new Error('WEBREF_REFERENCE_STALE: No running Chrome instance was located.')
    if(snap.instance!==item.instance)throw new Error('WEBREF_REFERENCE_STALE: Chrome restarted after the reference was created.')
    const found=snap.tabs.filter(t=>t.windowId===item.windowId&&t.nativeTabId===item.nativeTabId)
    if(found.length===0)throw new Error('WEBREF_REFERENCE_STALE: The selected tab is absent from its recorded window.')
    if(found.length>1)throw new Error('WEBREF_METADATA_AMBIGUOUS: Multiple tabs matched the recorded scripting identity.')
    if(!displayUrl(found[0]!.url))throw new Error('WEBREF_UNSUPPORTED_TAB: The tab is outside the supported HTTP(S) scope.')
    return found[0]!
  }
  async resolve(session:string,ref:string,signal?:AbortSignal):Promise<ResolvedWebRef>{
    const item=this.#authorized(session,ref)
    const snap=await this.backend.list(signal)
    signal?.throwIfAborted()
    const tab=this.#find(snap,item)
    this.#reconcile(snap)
    return {
      ref,
      windowId:tab.windowId,
      nativeTabId:tab.nativeTabId,
      browser:'chrome',
      identitySource:'macos-apple-events',
      // A per-plugin key correlates the same Chrome launch without disclosing PID or launch time.
      browserInstanceId:createHmac('sha256',this.#instanceKey).update(item.instance).digest('hex').slice(0,32),
      tabIndex:tab.tabIndex,
      activeInFrontChromeWindow:tab.active,
    }
  }
  clear(){this.#byRef.clear();this.#byKey.clear();this.#grants.clear()}
}
