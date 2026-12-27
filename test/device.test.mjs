import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { FlightStore, normalizeCode } from '../data.js';
import { launchContext, signalReady, telegramHost } from '../launch.js';
import { cacheTTL } from '../config.js';

const map=new Map();
globalThis.localStorage={
  getItem:key=>map.get(key)??null,
  setItem:(key,value)=>map.set(key,String(value)),
  removeItem:key=>map.delete(key),key:i=>[...map.keys()][i],get length(){return map.size}
};
const user={id:'student',group_id:'group'};
const sample={db:{schedule:[]},version:'g:m:p',me:{...user,role:'admin',editor:true},profile:{}};
const raw='user='+encodeURIComponent(JSON.stringify({id:42,first_name:'A+B & Я'}))+'&query_id=a%2Bb&signature=fixture';
const hash='#tgWebAppData='+encodeURIComponent(raw)+'&tgWebAppVersion=8.0&tgWebAppPlatform=tdesktop';
const make=(scope,restore=true)=>new FlightStore(scope,()=>assert.fail('write failed'),restore);
const serve=handler=>globalThis.fetch=async (url,options)=>{
  const data=handler(JSON.parse(options.body),url);
  return {ok:!data.error,json:async()=>structuredClone(data)};
};
beforeEach(()=>{
  map.clear();
  serve(({op,initData})=>op==='login'?{...user,token:initData?'telegram':'browser'}:sample);
});

test('desktop reads the original signed query once even when the SDK never loads',()=>{
  const launch=launchContext(hash);
  assert.deepEqual(launch,{mini:true,proof:raw,scope:'tg.42'});
  assert.deepEqual(launchContext('',raw),launch);
  assert.deepEqual(launchContext('#/app?'+hash.slice(1)),launch);
  assert.equal(telegramHost({external:{notify(){}}}),true);
  assert.equal(telegramHost({TelegramWebviewProxy:{postEvent(){}}}),true);
  assert.equal(telegramHost({parent:{},self:{},location:{ancestorOrigins:['https://web.telegram.org']}}),true);
  assert.equal(telegramHost({parent:{},self:{},document:{referrer:'https://web.telegram.org.example/'}}),false);
  assert.equal(telegramHost({}),false);
});
test('a malformed or unsigned Telegram launch gets neither a stored web session nor a proof',()=>{
  assert.equal(launchContext('#page').scope,'web');
  assert.equal(launchContext('',undefined,true).scope,null);
  for(const entry of ['#tgWebAppPlatform=tdesktop','#tgWebAppData=%','#tgWebAppData=user%3D%7B%22id%22%3A1%7D',
    hash.replace('signature','other'),'#tgWebAppData='+encodeURIComponent(raw+'&user=%7B%7D')]){
    assert.deepEqual(launchContext(entry),{mini:true,proof:'',scope:null});
  }
  map.set('flight.v1.web.device',JSON.stringify({...user,token:'browser'}));
  map.set('flight.v1.tg.42.device',JSON.stringify({...user,token:'telegram'}));
  assert.equal(make(null).session,null);
  assert.equal(make(launchContext(hash).scope,false).session,null);
});
test('browser code and linked Telegram sign-in use separate endpoints, sessions, offline data and drafts',async()=>{
  const requests=[];
  serve((body,url)=>{
    requests.push({url,body});
    if(body.op==='login')return {...user,token:body.initData?'telegram':'browser'};
    return sample;
  });
  const browser=make('web'),tg=make('tg.42');
  const code='ABCD-'.repeat(7)+'ABCD';
  await browser.login(code);
  await tg.login('',raw);
  assert.match(requests[0].url,/\/rest\/v1\/rpc\/flight$/);
  assert.deepEqual(requests[0].body.args,{code:'abcd'.repeat(8)});
  assert.match(requests[1].url,/\/functions\/v1\/telegram-access$/);
  assert.deepEqual(requests[1].body,{op:'login',initData:raw,code:''});
  await browser.snapshot();await tg.snapshot();
  browser.set('notes_x','web draft');
  tg.set('notes_x','telegram draft');
  assert.equal(make('web').get('notes_x'),'web draft');
  assert.equal(make('tg.42').get('notes_x'),'telegram draft');
  assert.equal(make('tg.43').session,null);
  assert.doesNotMatch([...map.values()].join(''),/signature=|query_id=|A%2BB/);
  browser.clear();
  assert.equal(make('web').session,null);
  assert.equal(make('tg.42').session.token,'telegram');
  assert.equal(make('tg.42').cached().me.role,'student');
  assert.equal(make('tg.42').get('notes_x'),'telegram draft');
});
test('stale Telegram proof never falls through to a code login',async()=>{
  let requests=0;
  serve(()=>{requests++;return {error:'REPLAY'}});
  const tg=make('tg.42');
  await assert.rejects(tg.login('a'.repeat(32),raw),{code:'REPLAY'});
  assert.equal(requests,1);
  assert.equal(tg.session,null);assert.equal(map.size,0);
});
test('temporary access cannot persist or overwrite an unrelated device session',async()=>{
  const site=make('web'); await site.login('a'.repeat(32));
  const isolated=make(null);
  await isolated.login('b'.repeat(32));
  assert.equal(isolated.volatile,true);
  assert.equal(make(null).session,null);
  assert.equal(map.has('null'),false);
  assert.equal(make('web').session.token,'browser');
});
test('copied device codes accept hyphens, line breaks and invisible separators only',()=>{
  assert.equal(normalizeCode(' \u200bABCD–12\nEF-\u2060A1'), 'abcd12efa1');
  assert.equal(normalizeCode('code: ab!cd'),'code:ab!cd');
});
test('network failures do not remove a session or extend the offline window',async()=>{
  const store=make('web');
  await store.login('a'.repeat(32));await store.snapshot();
  const key=store.prefix+'snapshot';
  const saved=map.get(key);
  globalThis.fetch=async()=>{throw Error('offline')};
  await assert.rejects(store.snapshot(),{code:'NETWORK'});
  assert.equal(map.get(key),saved);
  assert.equal(make('web').session.token,'browser');
  assert.equal(make('web').cached().me.editor,false);
});
test('only an acknowledged matching version refreshes a still-current snapshot',async()=>{
  const s=make('web');await s.login('a'.repeat(32));await s.snapshot();
  const key=s.prefix+'snapshot',copy=JSON.parse(map.get(key));
  const old=Date.now()-cacheTTL+1000;
  map.set(key,JSON.stringify({...copy,savedAt:old}));
  s.checkedAt=old;
  serve(()=>({version:'other'}));await s.snapshot();
  assert.equal(JSON.parse(map.get(key)).savedAt,old);
  serve(()=>({version:sample.version}));await s.snapshot();
  assert.ok(JSON.parse(map.get(key)).savedAt>old);
  map.set(key,JSON.stringify({...copy,savedAt:old,version:'newer-tab'}));
  s.checkedAt=old;await s.snapshot();assert.equal(JSON.parse(map.get(key)).savedAt,old);
});
test('changing a session during a response cannot repopulate its old cache',async()=>{
  const s=make('web');await s.login('a'.repeat(32));
  serve(()=>{map.delete(s.slot);return sample});
  await assert.rejects(s.snapshot(),{code:'STALE'});
  assert.equal(map.has(s.prefix+'snapshot'),false);
});

test('ready fallback sends only a UI event to a native host or a Telegram parent',()=>{
  const events=[];
  signalReady({external:{notify:s=>events.push(JSON.parse(s))}});
  assert.deepEqual(events,[{eventType:'web_app_ready',eventData:{}}]);
  const parent={postMessage:(s,origin)=>events.push(origin)};
  signalReady({parent,self:{},document:{referrer:'https://web.telegram.org/b/'}});
  signalReady({parent,self:{},document:{referrer:'https://web.telegram.org.other/'}});
  assert.equal(events.length,2);
  assert.equal(events[1],'https://web.telegram.org');
});
