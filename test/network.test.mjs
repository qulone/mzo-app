import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FlightStore} from '../data.js';
const session={id:'student',group_id:'group',token:'do-not-log-this'};
const map=new Map([['flight.v1.tg.1.device',JSON.stringify(session)]]);
globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
const store=new FlightStore('tg.1',()=>assert.fail());
const calls=[];
test('a saved desktop session loads through the simple POST route when preflight fails',async()=>{
  globalThis.fetch=async(url,opt)=>{
    calls.push(url);
    if(calls.length===1)throw Error('WebView: blocked');
    assert.match(url,/\.functions\.supabase\.co\/flight-connect\/flight$/);
    assert.deepEqual(opt.headers,{'Content-Type':'text/plain;charset=UTF-8'});
    assert.equal(opt.redirect,'error');
    assert.equal(opt.credentials,'omit');
    assert.equal(JSON.parse(opt.body).token,session.token);
    return Response.json({me:session,version:'v',profile:{},db:{schedule:[]}});
  };
  await store.snapshot();
  assert.equal(calls.length,2);
  assert.equal(store.version,'v');
  await store.snapshot();
  assert.equal(calls.length,3);
});
test('unknown outcome of a write or sign-in never triggers an automatic retry',async()=>{
  let n=0;
  globalThis.fetch=async()=>{n++;throw Error(session.token)};
  await assert.rejects(store.call('edit'),{code:'NETWORK'});
  await assert.rejects(store.login('test'),{code:'NETWORK'});
  assert.equal(n,2);
});
test('rejected credentials stop retries and network diagnostics never include raw input',async()=>{
  let n=0;
  globalThis.fetch=async()=>{n++;return Response.json({message:'LOGIN_REQUIRED'},{status:400})};
  await assert.rejects(store.snapshot(),{code:'LOGIN_REQUIRED'});assert.equal(n,1);
  globalThis.fetch=async()=>new Response('<html>'+session.token+'</html>',{status:502});
  await assert.rejects(store.snapshot(),err=>err.code==='NETWORK'&&/HTTP502/.test(err.diagnostic)&&!err.diagnostic.includes(session.token));
  assert.equal(store.session.token,session.token);
});
