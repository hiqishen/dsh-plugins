import test from 'node:test';
import assert from 'node:assert/strict';
import {Registry} from '../lib/registry.js';
import {mention, findMention, refsInUserText, listRequest, parseList, hostContribution, remoteContribution} from '../lib/protocol.js';
import {displayUrl, parseSnapshot} from '../lib/chrome.js';
import {userRefs, apply as mountHost} from '../lib/host.js';
import {apply as mountClient} from '../lib/client.js';
import {createReferenceLabels} from '../lib/reference-labels.js';

const tab=(id, window='1', url='https://example.com/a?secret=abc#private')=>({nativeTabId:id,windowId:window,tabIndex:1,title:'Identical tab',url,active:false});
function fixture(){
  let instance='123:123456.1';
  let tabs=[{...tab('10'),active:true},{...tab('20'),tabIndex:2},tab('30','2','chrome://settings')];
  const backend={list:async()=>({instance,tabs:structuredClone(tabs)})};
  return {registry:new Registry(backend),restart(){instance='456:123456.2'},setTabs(v){tabs=v}};
}
test('identical title and URL tabs have distinct, stable references',async()=>{
  const {registry}=fixture(); const a=await registry.list(); const b=await registry.list('identical');
  assert.equal(a.length,2);assert.notEqual(a[0].ref,a[1].ref);assert.deepEqual(a,b);assert.equal(a[0].displayUrl,'https://example.com/a');
});
test('only the granting conversation receives identity and position without page data',async()=>{
  const {registry}=fixture();const [a,b]=await registry.list();
  await assert.rejects(registry.resolve('s1',b.ref),/WEBREF_REFERENCE_UNAVAILABLE/);
  registry.grant('s1',[b.ref]);
  await assert.rejects(registry.resolve('s2',b.ref),/WEBREF_REFERENCE_UNAVAILABLE/);
  await assert.rejects(registry.resolve('s1',a.ref),/WEBREF_REFERENCE_UNAVAILABLE/);
  const result=await registry.resolve('s1',b.ref);
  assert.match(result.browserInstanceId,/^[0-9a-f]{32}$/);
  assert.deepEqual(result,{
    ref:b.ref,windowId:'1',nativeTabId:'20',browser:'chrome',identitySource:'macos-apple-events',
    browserInstanceId:result.browserInstanceId,tabIndex:2,activeInFrontChromeWindow:false,
  });
});
test('Chrome restart invalidates old ref even if tab id repeats',async()=>{
  const {registry,restart}=fixture();const [a]=await registry.list();registry.grant('s',[a.ref]);
  const before=await registry.resolve('s',a.ref);
  restart();
  await assert.rejects(registry.resolve('s',a.ref),/WEBREF_REFERENCE_STALE.*restarted/);
  const [b]=await registry.list();assert.notEqual(a.ref,b.ref);registry.grant('s',[b.ref]);
  const after=await registry.resolve('s',b.ref);
  assert.equal(after.nativeTabId,before.nativeTabId);
  assert.notEqual(after.browserInstanceId,before.browserInstanceId);
  await assert.rejects(registry.resolve('s',a.ref),/WEBREF_REFERENCE_UNAVAILABLE/);
});
test('closed or moved tab never falls back by URL',async()=>{
  const f=fixture();const [a]=await f.registry.list();f.registry.grant('s',[a.ref]);f.setTabs([tab('10','2'),tab('20')]);
  await assert.rejects(f.registry.resolve('s',a.ref),/WEBREF_REFERENCE_STALE.*recorded window/);
});
test('tab order is live metadata while the granted identity remains stable',async()=>{
  const {registry,setTabs}=fixture();const [a,b]=await registry.list();registry.grant('s',[a.ref,b.ref]);
  const before=await registry.resolve('s',b.ref);
  assert.equal(before.browserInstanceId,(await registry.resolve('s',a.ref)).browserInstanceId);
  setTabs([{...tab('20'),active:true},{...tab('10'),tabIndex:2}]);
  const after=await registry.resolve('s',b.ref);
  assert.deepEqual(after,{...before,tabIndex:1,activeInFrontChromeWindow:true});
  setTabs([tab('20'),{...tab('20'),tabIndex:2}]);
  await assert.rejects(registry.resolve('s',b.ref),/WEBREF_METADATA_AMBIGUOUS/);
});
test('canceled resolution is not reported as success',async()=>{
  const f=fixture();const [a]=await f.registry.list();f.registry.grant('s',[a.ref]);const ac=new AbortController();ac.abort();
  await assert.rejects(f.registry.resolve('s',a.ref,ac.signal),{name:'AbortError'});
});
test('serialized mentions are safe and raw tokens alone do not grant',async()=>{
  const {registry}=fixture();const [a,b]=await registry.list();const m=mention(a.ref,'unsafe []\n\\label');
  assert.deepEqual(refsInUserText(`${m} ${m} ${b.ref}`),[a.ref]);assert.throws(()=>mention('not a ref','title'));
  const message=(id,kind,text)=>({id,source:{kind},content:[{type:'text',text}]});
  const original=[message('a','user',m),message('b','assistant',mention(b.ref,'second')),message('c','user','ordinary text')];
  const assembled=[...original.slice(0,2),message('c','user',mention(b.ref,'injected')),message('d','user',mention(b.ref,'synthetic'))];
  assert.deepEqual(userRefs(original,assembled),[a.ref]);
});
test('URL privacy and input/output validation',()=>{
  assert.equal(displayUrl('https://name:password@example.com/path?token=secret#private'),'https://example.com/path');assert.equal(displayUrl('file:///Users/private.txt'),null);assert.equal(displayUrl('chrome://settings'),null);
  assert.deepEqual(listRequest({query:'hello'}),{query:'hello'});assert.throws(()=>listRequest({evil:true}));assert.throws(()=>parseList({tabs:[{ref:'bad'}]}));assert.throws(()=>parseSnapshot('{"instance":null,"tabs":[{}]}'));
  assert.throws(()=>parseSnapshot(JSON.stringify({instance:'123:1234',tabs:[{...tab('20'),tabIndex:0}]})),/Invalid Chrome tab/);
});
test('client registers DSH @ source and serializes a selectable chip',async()=>{
  const {registry}=fixture();const tabs=await registry.list();let registered, mounted;
  const localLabels=new Map();
  mountClient({effect:f=>f(),remote:{$mount:v=>{mounted=v}},inputTriggers:{registerSource:v=>{registered=v}},get:key=>key==='remote.webref'?{list:async()=>({ok:true,value:{tabs}})}:undefined},(ref,label)=>localLabels.set(ref,label));
  assert.equal(mounted,remoteContribution);assert.equal(registered.trigger,'@');assert.equal(registered.name,'webref');const list=await registered.candidates({}, {query:'chrome'});assert.equal(list.length,2);
  const chip=registered.onPick({candidate:list[1]}).insert;assert.equal(chip.ref,mention(tabs[1].ref,'Chrome tab'));assert.equal(chip.label,tabs[1].title);assert.equal(await registered.codec.serialize(chip.ref),chip.ref);
  assert.equal(localLabels.get(tabs[1].ref),tabs[1].title);
  assert.equal(chip.ref.includes(tabs[1].title),false);
  assert.deepEqual(await registered.candidates({}, {quoted:true}),[]);
});

test('sent mentions preserve adjacent text and occurrence order', async () => {
  const {registry}=fixture(); const [first,second]=await registry.list();
  const a=mention(first.ref,'Chrome tab'); const b=mention(second.ref,'Legacy caption');
  const text=`before ${a} after @file ${b}.`;
  const firstMatch=findMention(text,0);
  assert.deepEqual(firstMatch,{start:7,end:7+a.length,ref:first.ref,caption:'Chrome tab'});
  const secondMatch=findMention(text,firstMatch.end);
  assert.equal(text.slice(secondMatch.start,secondMatch.end),b);
  assert.equal(secondMatch.caption,'Legacy caption');
  assert.equal(findMention(text,secondMatch.end),undefined);
  assert.equal(findMention(`@[Chrome tab](${first.ref}-invalid)`,0),undefined);
});

test('reference titles reload locally and storage failures keep labels for the current client', async () => {
  const {registry}=fixture(); const [first,second]=await registry.list();
  const data=new Map();
  const storage=()=>({getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)});
  createReferenceLabels(storage).remember(first.ref,'First title');
  createReferenceLabels(storage).remember(second.ref,'Second title');
  const reopened=createReferenceLabels(storage);
  assert.equal(reopened.read(first.ref),'First title');
  assert.equal(reopened.read(second.ref),'Second title');
  assert.equal(reopened.read('unknown'),undefined);
  const unavailable=createReferenceLabels(()=>{throw new Error('storage unavailable')});
  unavailable.remember(first.ref,'Visible title');
  assert.equal(unavailable.read(first.ref),'Visible title');
});
test('host registers only identity tools and a read-only remote',()=>{
  const tools=[];let contribution,service,hook;
  mountHost({provide:(n,s)=>{assert.equal(n,'webref');service=s},typert:{register:c=>{contribution=c}},tools:{register:t=>tools.push(t)},effect:f=>f(),on:(event,handler,options)=>{assert.equal(event,'agent/pre-step');assert.equal(options.prepend,true);hook=handler}});
  assert.equal(contribution,hostContribution);assert.equal(service.typertRemote.service,service);assert.deepEqual(tools.map(t=>t.name),['webref_resolve']);assert.equal(typeof hook,'function');
  assert.equal(tools[0].output.schema.additionalProperties,false);
  assert.equal(tools[0].output.schema.properties.identitySource.enum[0],'macos-apple-events');
});
