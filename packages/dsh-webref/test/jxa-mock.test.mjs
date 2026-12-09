import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../scripts/chrome.jxa.js',import.meta.url),'utf8');
function fixture(){
  let active=1,idx=1,activated=false,pid=123,launch=456;let tabs=[{id:()=>10,title:()=> 'A',url:()=> 'https://example.com'},{id:()=>20,title:()=> 'A',url:()=> 'https://example.com'}];
  const w={id:()=>1,tabs:()=>tabs};Object.defineProperty(w,'activeTabIndex',{get:()=>()=>active,set:v=>{active=v}});Object.defineProperty(w,'index',{get:()=>()=>idx,set:v=>{idx=v}});
  const app={windows:()=>[w],running:()=>true,activate:()=>{activated=true}};
  const $={NSRunningApplication:{runningApplicationsWithBundleIdentifier:()=>({count:1,objectAtIndex:()=>({processIdentifier:pid,launchDate:{timeIntervalSince1970:launch}})})},NSWorkspace:{sharedWorkspace:{get frontmostApplication(){return {processIdentifier:activated?pid:999}}}},NSThread:{sleepForTimeInterval:()=>{}}};
  const ctx=vm.createContext({ObjC:{import:()=>{}},$,Application:()=>app});vm.runInContext(source,ctx);
  return {call:(args)=>{ctx.argv=args;return JSON.parse(vm.runInContext('run(argv)',ctx))},get active(){return active},get activated(){return activated},restart(){pid++;launch++},close(){tabs=tabs.slice(0,1)}};
}
test('JXA reports separate positions for duplicate pages without changing active state',()=>{
  const f=fixture();const snap=f.call(['list']);
  assert.deepEqual(snap.tabs.map(t=>[t.nativeTabId,t.tabIndex,t.active]),[['10',1,true],['20',2,false]]);
  assert.equal(f.activated,false);assert.equal(f.active,1);
});
test('JXA exposes only metadata observations',()=>{
  const f=fixture();const snap=f.call(['list']);
  assert.throws(()=>f.call(['focus',snap.instance,'1','20']),/Unsupported WebRef metadata command/);
  f.restart();f.close();
  const after=f.call(['list']);assert.notEqual(after.instance,snap.instance);assert.equal(after.tabs.length,1);
  assert.equal(f.activated,false);assert.equal(f.active,1);
});
