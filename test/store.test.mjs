import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {FlightStore, legacyProfile} from '../data.js';
import {cacheTTL} from '../config.js';

const storage = new Map();
globalThis.localStorage={
  getItem:k=>storage.get(k)??null,
  setItem:(k,v)=>storage.set(k,String(v)),
  removeItem:k=>storage.delete(k),
  get length(){return storage.size},
  key:i=>[...storage.keys()][i]
};
const session={id:'student',group_id:'g',token:'device1'};
const create=()=>new FlightStore('test',()=>assert.fail('write failed'));
const serve=fn=>{globalThis.fetch=async (_,opt)=>({ok:true,json:async()=>fn(JSON.parse(opt.body))})};
const snapshot=()=>({version:'1',me:{...session,token:undefined,role:'admin'},db:{homework:[]},events:[],
  members:[{name:'Sensitive'}],contacts:['hidden'],marks:[1],history:[2],profile:{notes_x:'base'}});
beforeEach(()=>{
  storage.clear();storage.set('flight.v1.test.device',JSON.stringify(session));
  serve(snapshot);
});

test('scoped cache expires, never grants cached staff access or persists a roster',async()=>{
  const s=create();await s.snapshot();
  assert.equal(s.cached().me.role,'student');
  const key=s.prefix+'snapshot';
  assert.doesNotMatch(storage.get(key),/Sensitive|hidden|device1/);
  const c=JSON.parse(storage.get(key)); c.savedAt-=cacheTTL+1;
  storage.set(key,JSON.stringify(c)); assert.equal(s.cached(),null);
});
test('failed save survives reload, acknowledged edits leave the queue',async()=>{
  const s=create();await s.snapshot();s.set('notes_x','from mobile');
  globalThis.fetch=async()=>{throw Error('offline')};
  await assert.rejects(s.flush(),{code:'NETWORK'});
  const next=create();next.cached();assert.equal(next.get('notes_x'),'from mobile');
  serve(({args})=>{assert.equal(args.changes.notes_x.base,'base');return {data:{notes_x:'from mobile'},conflicts:[]}});
  await next.flush();
  assert.deepEqual(next.queue,{});assert.equal(next.cached().profile.notes_x,'from mobile');
});
test('an edit during a save keeps its new value and uses the acknowledged version',async()=>{
  const s=create();await s.snapshot();s.set('notes_x','draft');
  serve(()=>({data:{notes_x:'draft'},conflicts:[]}));
  const request=s.flush();s.set('notes_x','more');await request;
  assert.deepEqual(s.queue.notes_x,{base:'draft',value:'more'});
});
test('a concurrent change requires a choice and never overwrites silently',async()=>{
  const s=create();await s.snapshot();s.set('notes_x','mine');
  serve(()=>({data:{notes_x:'theirs'},conflicts:['notes_x']}));
  await s.flush();assert.equal(s.get('notes_x'),'mine');
  assert.deepEqual(s.conflicts,['notes_x']);s.resolve('notes_x',false);
  assert.equal(s.get('notes_x'),'theirs');assert.deepEqual(s.queue,{});
});
test('separate users cannot see another queue and logout is scoped',async()=>{
  const s=create();await s.snapshot();s.set('done',['task']);
  const other=new FlightStore('telegram',()=>{});
  serve(()=>({...session,id:'different',token:'device2'}));await other.login('test');
  assert.equal(other.cached(),null);assert.deepEqual(other.queue,{});
  s.clear();assert.equal(create().session,null);
  assert.ok(storage.has('flight.v1.telegram.device'));
  assert.ok(![...storage.keys()].some(k=>k.startsWith('flight.v1.g.student.')));
});
test('legacy import ignores unverified name, PINs, role, attendance and pending writes',()=>{
  for(const key of ['role','pin_admin','student_name','att_log','pending','db','done'])storage.set('mzo.'+key,'["x"]');
  assert.deepEqual(legacyProfile(),{done:['x']});
});
test('cache reads and API responses cannot cross sessions',async()=>{
  const s=create();storage.set(s.slot,JSON.stringify({...session,token:'new'}));
  await assert.rejects(s.snapshot(),{code:'STALE'});
});
test('expired session discards the snapshot, retaining only account-bound unsent edits',async()=>{
  const s=create();await s.snapshot();
  s.set('notes_x','from train');const prefix=s.prefix;
  s.expire();
  assert.equal(create().session,null);
  assert.ok(!storage.has(prefix+'snapshot'));
  assert.ok([...storage.keys()].some(k=>k.startsWith(prefix+'draft:')));
  storage.set(s.slot,JSON.stringify({...session,token:'renewed'}));
  assert.equal(create().get('notes_x'),'from train');
});

test('offline progress is account-scoped and the review queue and editor role stay online',async()=>{
  const s=create();
  serve(()=>({...snapshot(),me:{id:'student',group_id:'g',editor:true,role:'student'},
    timetable:{report:{review:[{id:'secret_review'}],count:1}},profile:{english_group:'A',stage_z:'sent'}}));
  await s.snapshot();s.set('debt_z','private');s.set('stage_z','accepted');
  const next=create(),cached=next.cached();
  assert.equal(cached.me.editor,false);
  assert.equal(cached.timetable.report.review,undefined);
  assert.equal(next.get('stage_z'),'accepted');
  assert.equal(next.get('debt_z'),'private');assert.equal(next.get('english_group'),'A');
  storage.set('flight.v1.test.device',JSON.stringify({...session,id:'someone-else'}));
  const other=create();assert.equal(other.get('stage_z'),undefined);assert.equal(other.get('debt_z'),undefined);
});

test('two offline tabs keep independent edits, including edits made before storage events',async()=>{
  const a=create(),b=create();
  a.set('notes_x','from train');b.set('stage_1','ready');
  const reload=create();
  assert.equal(reload.get('notes_x'),'from train');assert.equal(reload.get('stage_1'),'ready');
  a.reloadDrafts();assert.equal(a.get('stage_1'),'ready');
  serve(()=>({data:{notes_x:'from train',stage_1:'ready'},conflicts:[]}));
  await b.flush();assert.deepEqual(create().queue,{});
});
test('two offline versions of a field require an explicit choice after restart',async()=>{
  const a=create(),b=create();a.set('notes_x','Alice');b.set('notes_x','Bob');
  const next=create();await next.flush();
  assert.deepEqual(next.conflicts,['notes_x']);
  assert.deepEqual(next.variants.notes_x.map(d=>d.value).sort(),['Alice','Bob']);
  next.resolve('notes_x',next.variants.notes_x.find(d=>d.value==='Alice').id);
  assert.equal(create().get('notes_x'),'Alice');assert.deepEqual(create().conflicts,[]);
});
test('a late acknowledgement cannot delete a new equal-valued edit in a different tab',async()=>{
  const a=create();a.set('notes_x','draft');
  serve(()=>({data:{notes_x:'draft'},conflicts:[]}));
  const request=a.flush(),b=create();
  b.set('notes_x','changed');b.set('notes_x','draft');await request;
  assert.equal(create().get('notes_x'),'draft');
});
test('migrates pending edits and conflicts, failed storage keeps a recoverable draft',()=>{
  const p='flight.v1.g.student.';
  storage.set(p+'pending',JSON.stringify({notes_x:{base:null,value:'old'}}));
  storage.set(p+'conflicts','["notes_x"]');
  const a=create();assert.deepEqual(a.conflicts,['notes_x']);assert.equal(create().get('notes_x'),'old');
  let error=false;const original=localStorage.setItem;
  try{
    localStorage.setItem=()=>{throw Error('quota')};
    const b=new FlightStore('test',()=>error=true);b.set('notes_y','memory');b.reloadDrafts();
    assert.equal(b.get('notes_y'),'memory');assert.equal(error,true);
  }finally{localStorage.setItem=original}
  assert.equal(create().get('notes_x'),'old');
});
