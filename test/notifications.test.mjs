import {test} from 'node:test';
import assert from 'node:assert/strict';
import {message,deliver} from '../supabase/functions/flight-notify/message.mjs';
import {notificationRoute,writeAccess,eventLabel} from '../notifications.js';
import {preferDesktopRoute,FlightStore} from '../data.js';

const row={subject:'Алгебра',room:'А-101',status:'unknown',date:'2027-01-15',start:'09:00',end:'10:30'};
const pair={id:'sc_1',kind:'pair',before:row,after:{...row,room:'А-202',status:'late'}};
const task={id:'hw1',kind:'task',before:null,after:{subject:'Английский',text:'Exercise 1',deadline:'2027-01-16'}};
const make=(item=pair)=>({bot:42,chat:21,kind:'changes',silent:true,payload:{items:[item],total:1}});
const link=m=>m.reply_markup.inline_keyboard[0][0].web_app.url;
const secret='42:'+('test'.repeat(9));
const response=(data,status=200)=>({ok:status===200,status,json:async()=>data});

test('direct message contains the room change, status and a safe button to the correct class',()=>{
  const m=message(make());
  assert.equal(m.chat_id,21);
  assert.equal(m.disable_notification,true);
  assert.match(m.text,/А-101 → А-202/);
  assert.match(m.text,/задерживается/);
  assert.equal(link(m),'https://qulone.github.io/mzo-app/?open=pair-sc_1');
  assert.match(eventLabel(pair,x=>x),/А-101 → А-202/);
  assert.match(message(make({...pair,after:{...row,status:'cancelled'}})).text,/Пара отменена/);
});
test('homework, imports, archived items and long or malformed entries',()=>{
  assert.match(message(make(task)).text,/16.01/);
  assert.match(link(message(make(task))),/open=task-hw1$/);
  assert.doesNotMatch(link(message(make({...pair,after:{...pair.after,archived:true}}))),/sc_1/);
  const hostile=make({...pair,id:'bad?host=evil',after:{...row,subject:'<b>text</b>\n'+'Я'.repeat(5000)}});
  const m=message(hostile);
  assert.equal(m.parse_mode,undefined);
  assert.equal(m.link_preview_options.is_disabled,true);
  assert.doesNotMatch(link(m),/evil/);
  assert.ok(m.text.length<4096);
  const bulk=message({...make(),payload:{items:[task,pair],total:214}});
  assert.match(bulk.text,/212/);
  assert.match(link(bulk),/open=inbox$/);
});
test('evening summary points at a fixed Moscow calendar date, even after midnight',()=>{
  const m=message({kind:'digest',chat:4,payload:{date:row.date,pairs:[row],tasks:['Выучить текст']}});
  assert.match(m.text,/09:00/);
  assert.match(m.text,/Выучить текст/);
  assert.match(link(m),/day-2027-01-15$/);
  assert.deepEqual(notificationRoute('?open=day-2027-01-15'),{kind:'day',date:'2027-01-15'});
  assert.deepEqual(notificationRoute('?open=task-cc_1'),{kind:'task',id:'cc_1'});
  for(const s of ['day-2027-02-29','pair-../','task-x%22','admin','logout','pair-'+('a'.repeat(101))])
    assert.equal(notificationRoute('?open='+s),null);
});
test('only the configured bot can send. A readiness probe calls getMe without a recipient',async()=>{
  let n=0;
  const check=async (url,options)=>{
    n++;assert.match(url,/getMe$/);assert.equal(options.body,'{}');
    return response({ok:true,result:{id:42}});
  };
  assert.deepEqual(await deliver(make(),'',check),{state:'unconfigured'});
  assert.deepEqual(await deliver({...make(),bot:55},secret,check),{state:'unconfigured'});
  assert.equal(n,0);
  assert.deepEqual(await deliver({bot:42,kind:'probe'},secret,check),{state:'ready'});
  assert.equal(n,1);
});
test('Telegram failures are sanitized and ambiguous timeouts are not retried',async()=>{
  const send=async(url,options)=>{
    assert.match(url,/sendMessage$/);
    assert.deepEqual(JSON.parse(options.body),message(make()));
    return response({ok:true,result:{message_id:7}});
  };
  assert.deepEqual(await deliver(make(),secret,send),{state:'sent'});
  for(const [code,state] of [[401,'unconfigured'],[403,'blocked'],[500,'unknown'],[400,'failed']]){
    const result=await deliver(make(),secret,async()=>response({error_code:code,description:secret},code));
    assert.deepEqual(result,{state});
  }
  assert.deepEqual(await deliver(make(),secret,async()=>response({error_code:429,parameters:{retry_after:85}},429)),{state:'limited',wait:85});
  let calls=0;
  assert.deepEqual(await deliver(make(),secret,async()=>{calls++;throw Error(secret)}),{state:'unknown'});
  assert.equal(calls,1);
});
test('declining Telegram permission leaves the opt-in off, accepted permission is reused',async()=>{
  let asked=0;
  const tg={requestWriteAccess(cb){asked++;cb(false)},isVersionAtLeast:()=>true};
  assert.equal(await writeAccess(tg),false);
  assert.equal(await writeAccess({...tg,initDataUnsafe:{user:{allows_write_to_pm:true}}}),true);
  assert.equal(asked,1);
});
test('Desktop probes carry no secrets and single sign-in goes to the first healthy host',async()=>{
  const old=globalThis.fetch;
  try{
    const posts=[];
    globalThis.fetch=async (url,opt)=>{
      if(opt.method==='GET'){
        assert.equal(opt.body,undefined);
        assert.equal(opt.credentials,'omit');
        if(!url.includes('.functions.'))throw Error('offline');
        return response({flight:'ready'});
      }
      posts.push(url);
      return response({id:'s',group_id:'g',token:'not-a-real-session'});
    };
    await preferDesktopRoute();
    const store=new FlightStore(null,()=>{});
    await store.login('', 'proof');
    assert.equal(posts.length,1);
    assert.match(posts[0],/\.functions\.supabase\.co\/telegram-access$/);
  }finally{globalThis.fetch=old}
});

test('readiness failures expose only an operational category',async()=>{
  const job={kind:'probe',bot:42};
  for(const [key,reason] of [['','missing'],['42:short','format'],['43:'+('x'.repeat(28)),'bot_id'],[secret,'rejected']]){
    assert.deepEqual(await deliver(job,key,async()=>response({error_code:401},401)),{state:'unconfigured',reason});
  }
});

test('first class uses the Moscow day and links to the correct class, or the day for parallel slots',()=>{
  const reminder={kind:'reminder',chat:4,silent:true,payload:{...row,id:'sc_1',status:'late',subgroup:'Группа А'}};
  const m=message(reminder);
  assert.equal(m.disable_notification,true);
  assert.match(m.text,/15\.01 · 09:00 мск/);
  assert.match(m.text,/Алгебра · Группа А/);
  assert.match(m.text,/А-101/);
  assert.match(m.text,/задерживается/);
  assert.match(link(m),/open=pair-sc_1$/);
  for(const payload of [{...reminder.payload,parallel:true},{...reminder.payload,id:'../host'}]){
    const fallback=message({...reminder,payload});
    assert.match(link(fallback),/open=day-2027-01-15$/);
    if(payload.parallel)assert.doesNotMatch(fallback.text,/А-101|Группа А/);
  }
});

test('admin shows only known state, no server details in bot setup',async()=>{
  const {botHealthView}=await import('../notifications.js');
  const view=p=>botHealthView(p,{esc:x=>x,time:()=>'',ic:()=>'',project:'a'.repeat(20)});
  const setup=view({probe:{reason:'missing'}});
  assert.match(setup,/TELEGRAM_BOT_TOKEN/);
  assert.match(setup,/functions\/secrets/);
  assert.doesNotMatch(view({probe:{reason:'private-error'}}),/private-error|BotFather/);
  const ready=view({ready:true,probe:{reason:'missing'}});
  assert.match(ready,/Бот подключён/);
  assert.doesNotMatch(ready,/TELEGRAM_BOT_TOKEN|BotFather/);
});
