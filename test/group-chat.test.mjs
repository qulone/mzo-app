import {test} from 'node:test';
import assert from 'node:assert/strict';
import {candidate,incoming,handle,setup} from '../supabase/functions/flight-chat/incoming.mjs';
import {suggestSubject,suggestDeadline} from '../group-chat.js';

const token='101:'+'x'.repeat(30),url='https://example.test/functions/v1/flight-chat';
const message={date:1798380000,chat:{id:-12,type:'supergroup'},message_id:7,
  from:{id:42,is_bot:false,first_name:'Test',username:'fixture'},text:'По матану решить № 8 до завтра'};
const ticket='ab88b31d-963d-46c6-803b-e22cc6a52016';
function mock({occupied='',admin=true,bound=true}={}){
  const calls=[],methods=[];
  let current=occupied;
  const api=async(method,body)=>{
    methods.push([method,body]);
    if(method==='getMe')return {id:101,username:'test_app_bot',can_join_groups:true};
    if(method==='getWebhookInfo')return {url:current};
    if(method==='setWebhook'){current=body.url;return true}
    if(method==='getChatAdministrators')return admin?[{user:{id:42},status:'creator'}]:[];
    throw Error('Unexpected API');
  };
  const rpc=async(op,args)=>{
    calls.push([op,args]);
    if(op==='claim'||op==='verify')return {bot:101,chat:-12,sender:42};
    if(op==='route'&&bound)return {binding:'test'};
    return {};
  };
  return {api,rpc,token,url,calls,methods,isAdmin:async()=>admin};
}
const post=(path,data,secret='')=>new Request(url+path,{method:'POST',
  headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:JSON.stringify(data)});

test('refuse occupied, unknown or mismatched bot configuration',async()=>{
  for(const occupied of ['https://other.invalid/bot','https://example.test/functions/v1/other']){
    const h=mock({occupied});
    assert.equal((await setup({...h,expected:101})).state,'occupied');
    assert.equal((await setup({...h,expected:100})).state,'failed');
    assert.ok(!h.methods.some(([k])=>k==='setWebhook'));
  }
  const h=mock();
  assert.equal((await setup({...h,expected:101,api:async k=>k==='getMe'?{id:101,username:'test_app_bot'}:{}})).state,'failed');
});
test('one verified webhook, no delivery or token in result, rejects bad secrets',async()=>{
  const h=mock();
  const result=await handle(post('/setup',{ticket}),h);
  assert.deepEqual(await result.json(),{state:'ready'});
  const data=h.methods.find(([m])=>m==='setWebhook')[1];
  assert.equal(data.url,url);
  assert.equal(data.drop_pending_updates,false);
  assert.equal(data.secret_token.length,64);
  assert.ok(!JSON.stringify(h.calls).includes(data.secret_token));
  assert.deepEqual(h.methods.map(([k])=>k),['getMe','getWebhookInfo','setWebhook','getWebhookInfo']);
  for(const header of ['','fake',token,'0'.repeat(64)]){
    assert.equal((await handle(post('',{message},header),h)).status,403);
  }
  assert.equal(h.calls.length,2);
  assert.equal((await handle(post('',{message},data.secret_token),h)).status,200);
  assert.equal(h.calls.at(-1)[0],'draft');
  assert.equal((await handle(post('/setup',{ticket:'no'}),h)).status,403);
});
test('only Telegram admins can request groups, with a second check at approval',async()=>{
  for(const admin of [false,true]){
    const h=mock({admin});
    await incoming({message:{...message,text:'/group@test_app_bot М3О-999БВ-26'}},h);
    assert.equal(h.calls.length,Number(admin));
    if(admin)assert.equal(h.calls[0][1].label,'М3О-999БВ-26');
    const result=await handle(post('/verify',{ticket}),h);
    assert.deepEqual(await result.json(),{state:admin?'verified':'denied'});
    assert.deepEqual(h.methods,[['getChatAdministrators',{chat_id:-12}]]);
  }
});
test('ignore DMs, other bots, unsupported media, forwarded content and anonymous admins',async()=>{
  const h=mock();
  for(const item of [{chat:{id:23,type:'private'}},{from:{id:5,is_bot:true}},{sender_chat:{}},
    {text:null,document:{}},{forward_origin:{}},{has_protected_content:true},{text:'/other@test_app_bot 123'},
    {text:'/group@test_app_bot invalid'},{text:'/start@test_app_bot something'}]){
    await incoming({message:{...message,...item}},h);
  }
  assert.equal(h.calls.length,0);
});
test('unlinked or opted-out traffic never sends text to storage',async()=>{
  const h=mock({bound:false});
  await incoming({message},h);
  assert.deepEqual(h.calls.map(([op])=>op),['route']);
  assert.ok(!JSON.stringify(h.calls).includes(message.text));
});
test('command and reply preserve the source identity, and reject cross-chat replies',async()=>{
  const h=mock();
  await incoming({message:{...message,text:'/flight@test_app_bot Глава 3'}},h);
  assert.equal(h.calls.at(-1)[1].body,'Глава 3');
  const reply={...message,message_id:42,from:{id:88,is_bot:false},text:'/flight@test_app_bot',reply_to_message:message};
  await incoming({message:reply},h);
  const event=h.calls.at(-1)[1];
  assert.equal(event.source,7);assert.equal(event.sender,42);assert.equal(event.submitter,88);
  assert.equal(event.bot,'test_app_bot');
  await incoming({message:{...reply,chat:{...message.chat,id:-90}}},h);
  assert.equal(h.calls.length,4);
});
test('plain text filter limits noise and drops obvious private data',()=>{
  for(const value of ['Когда нужно сдать?','Всем привет','Скиньте методичку пожалуйста','Что нужно решить до завтра?',
    '/start x','Сдать до завтра +7(900)111-22-33','Сдать по ссылке https://t.me/+PrivateInvite']){
    assert.equal(candidate(value),null);
  }
  assert.equal(candidate('ДЗ на пятницу, стр 32').kind,'homework');
  assert.equal(candidate('Методичка по матану').kind,'materials');
  assert.equal(candidate(message.text).kind,'homework');
  assert.equal(candidate('пароль: secret',true),null);
});
test('bot removal, edits and demotion have separate handlers',async()=>{
  const h=mock();
  for(const status of ['member','kicked']){
    await incoming({my_chat_member:{...message,old_chat_member:{status:'administrator'},new_chat_member:{status}}},h);
  }
  await incoming({edited_message:{...message,edit_date:message.date+1,text:'теперь не подходит'}},h);
  assert.deepEqual(h.calls.map(([op])=>op),['demoted','removed','route','draft']);
  assert.ok(!h.calls.at(-1)[1].body);
});
test('subject hints are scoped to this group and ambiguity has no default',()=>{
  const subjects=[{id:'a',name:'Математический анализ'},{id:'z',name:'Линейная алгебра'},{id:'x',name:'Информационные технологии'}];
  assert.equal(suggestSubject(message.text,subjects),'a');
  assert.equal(suggestSubject('К линалу две задачи',subjects),'z');
  assert.equal(suggestSubject('ИТ — сдать лабы',subjects),'x');
  assert.equal(suggestSubject('Матан и линал',subjects),'');
  assert.equal(suggestSubject('История',subjects),'');
  assert.equal(suggestSubject('Математический анализ',subjects.slice(1)),'');
});
test('deadlines use message time in Moscow, handle New Year and skip ambiguity',()=>{
  const at='2026-12-30T21:15:00Z';
  for(const [text,expected] of [['Сдать завтра','2027-01-01'],['До 09.01','2027-01-09'],['до 30.02.2027',''],
    ['сегодня или завтра',''],['нет срока',''],['до 28.12.2026','2026-12-28'],['до 10.01.27','']]){
    assert.equal(suggestDeadline(text,at),expected);
  }
});
