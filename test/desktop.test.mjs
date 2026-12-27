import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FlightStore,preferDesktopRoute} from '../data.js';
import {snapshotPage} from '../supabase/functions/flight-connect/parts.mjs';

const user={id:'u',group_id:'g',role:'admin',editor:true};
const session={id:'u',group_id:'g',token:'device-fixture'};
const slot='flight.v1.tg.1.device';
const items=new Map();
globalThis.localStorage={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
function client(){
  items.clear();items.set(slot,JSON.stringify(session));
  return new FlightStore('tg.1',()=>assert.fail());
}
const snapshot={me:user,version:'8:2:1',study:3,time:'2026-12-27T00:00:00Z',profile:{notes_x:'Зачёт'},db:{
  subjects:[],materials:[],homework:[],schedule:Array.from({length:260},(_,i)=>({
    id:crypto.randomUUID(),date:'2027-01-15',room:'А-'+i,subject:'Математика',plan:'Применение формулы '.repeat(22),
    revision:1,details:crypto.randomUUID()
  }))}};
const url='https://project.example/functions/v1/flight-connect/snapshot';
let handler;
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://database.example':'anon'},serve:fn=>handler=fn};
await import('../supabase/functions/flight-connect/index.ts');
const invoke=body=>handler(new Request(url,{method:'POST',body:JSON.stringify(body)}));

test('the compact route accepts only authenticated snapshot reads and checks each part',async()=>{
  let calls=0;
  globalThis.fetch=async(path,opt)=>{
    calls++;
    assert.equal(path,'https://database.example/rest/v1/rpc/flight');
    assert.deepEqual(JSON.parse(opt.body),{op:'snapshot',token:session.token,args:{}});
    return calls===1?Response.json(snapshot):Response.json({message:'LOGIN_REQUIRED'},{status:400});
  };
  const request={op:'snapshot',token:session.token,part:0};
  for(const item of [{op:'save'},{op:'login'},{part:-1},{part:64},{part:'0'},{token:null}]){
    assert.equal((await invoke({...request,...item})).status,400);
  }
  assert.equal(calls,0);
  const first=await invoke(request);
  assert.equal(first.headers.get('Cache-Control'),'no-store');
  assert.ok((await first.json()).chunk.count>=2);
  assert.equal((await invoke({...request,part:1})).status,400);
  assert.equal(calls,2);
});
test('Telegram Desktop recovers from interrupted large 200 responses, never caches partial reads',async()=>{
  const store=client();
  let requests=0,total=0,maxLength=0;
  globalThis.fetch=async(path,opt)=>{
    if(opt.method==='GET')return Response.json({flight:'ready'});
    if(path.startsWith('https://database.example'))return Response.json({...snapshot,time:String(requests)});
    const input=JSON.parse(opt.body);
    if(!path.endsWith('/flight-connect/snapshot'))return new Response('{"truncated":');
    assert.equal(input.token,session.token);
    requests++;
    const response=await invoke(input);
    const length=(await response.clone().text()).length;
    total+=length;maxLength=Math.max(maxLength,length);
    assert.ok(length<11500);
    assert.equal(items.has(store.prefix+'snapshot'),false);
    return response;
  };
  await preferDesktopRoute();
  const data=await store.snapshot();
  assert.deepEqual(data.db,snapshot.db);
  assert.deepEqual(data.profile,snapshot.profile);
  assert.ok(requests>=2);
  console.log('Desktop fixture',Buffer.byteLength(JSON.stringify(snapshot)),'bytes,',requests,'parts,',total,'bytes, max',maxLength);
  const restored=new FlightStore('tg.1',()=>assert.fail());
  assert.equal(restored.cached().me.role,'student');
  globalThis.fetch=async(path,opt)=>{
    const args=JSON.parse(opt.body).args;
    assert.equal(args.study,snapshot.study);assert.notEqual(args.version,snapshot.version);
    return Response.json({...snapshot,db:null,me:{...user,role:'student',editor:false}});
  };
  const verified=await restored.snapshot();
  assert.equal(verified.me.editor,false);
  assert.deepEqual(verified.db,snapshot.db);
  globalThis.fetch=async()=>Response.json({...snapshot,version:'9:2:1',study:4,db:{...snapshot.db,schedule:[]}});
  assert.deepEqual((await restored.snapshot()).db.schedule,[]);
});
test('an interrupted body or a changed revision between parts cannot replace a complete copy',async()=>{
  const store=client();
  globalThis.fetch=async()=>Response.json(snapshot);
  await store.snapshot();
  const key=store.prefix+'snapshot',copy=items.get(key);
  globalThis.fetch=async(path,opt)=>{
    const {part}=JSON.parse(opt.body);
    if(part==null)return new Response('{"truncated":');
    return Response.json(await snapshotPage({...snapshot,version:part?'2':'1'},part));
  };
  await assert.rejects(store.snapshot(),e=>e.code==='NETWORK'&&/PART/.test(e.diagnostic)&&/BODY/.test(e.diagnostic));
  assert.equal(items.get(key),copy);
  assert.equal(JSON.parse(items.get(slot)).token,session.token);
});
