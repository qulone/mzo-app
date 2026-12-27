// Pure Bot API boundary. Do not log request bodies, bot tokens or Telegram responses.
const positive=n=>Number.isSafeInteger(n)&&n>0;
const group=c=>['group','supergroup'].includes(c?.type)&&positive(-c.id);
const human=m=>!m?.sender_chat && m?.from?.is_bot===false && positive(m.from.id);
const clean=s=>String(s??'').replace(/[\x00-\x09\x0b-\x1f\u202a-\u202e\u2066-\u2069]/gu,' ').trim();
const botName=/^[a-z0-9_]{5,32}$/i;
const task=/(?:^|[^а-яёa-z0-9])(?:д\.?\s*з\.?|домашк[ауи]|домашн(?:ее|его) задани[ея]|задано|решить|подготовить|сдать|дедлайн|принести|выполнить|прочитать|выучить|сда[её]м|задание|срок сдачи)(?![а-яёa-z0-9])/iu;
const study=/(?:^|[^а-яёa-z0-9])(?:методичк[аиу]|конспект(?:ы|а)?|презентаци[яию]|материал(?:ы)?|билеты|вопросы к (?:зач[её]ту|экзамену)|список литературы|запись лекции)(?![а-яёa-z0-9])/iu;
const restricted=s=>/(?:https?:\/\/)?t\.me\/(?:joinchat\/|\+)|\b[a-f\d]{32,}\b|\b\d{6,}:[\w-]{25,}|(?:код (?:входа|доступа|приглашения)|пароль|токен)\s*[:=]|(?:\+7|8)[ -]?\(?\d{3}\)?[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}/iu.test(s);

export function candidate(text,manual=false){
  const body=clean(text);
  if(body.length<2||body.length>4096||body.startsWith('/')||restricted(body))return null;
  const homework=task.test(body),material=study.test(body);
  if(!manual&&(!homework&&!material||body.length<12||body.endsWith('?')||
    /^(кто|когда|где|како[ейя]|что|нужно ли|можно ли|есть ли|помогите|скиньте)\s/iu.test(body)))return null;
  return {body,kind:homework?'homework':'materials'};
}

export async function incoming(update,{rpc,isAdmin}){
  const status=update?.my_chat_member;
  if(group(status?.chat)&&positive(status.date)){
    const after=status.new_chat_member?.status;
    const op=['kicked','left','restricted'].includes(after)?'removed':
      status.old_chat_member?.status==='administrator'&&after==='member'?'demoted':'';
    if(op)await rpc(op,{chat:status.chat.id,date:status.date});
    return;
  }
  const m=update?.message??update?.edited_message;
  if(!group(m?.chat)||!human(m)||!positive(m.date)||!positive(m.message_id))return;
  const chat=m.chat.id,submitter=m.from.id;
  if(m.migrate_to_chat_id){await rpc('removed',{chat,date:m.date});return}
  if(m.forward_origin||m.is_automatic_forward||m.has_protected_content)return;
  const text=clean(m.text??m.caption);
  const command=/^\/(group|start|flight)@([a-z0-9_]{5,32})(?:\s+([\s\S]+))?$/i.exec(text);
  if(text.startsWith('/')&&!command)return;
  const cmd=command?.[1].toLowerCase(),bot=command?.[2],arg=command?.[3]?.trim();
  if(cmd==='group'||cmd==='start'){
    if(!update.message||(cmd==='start'&&arg!=='connect'))return;
    const label=cmd==='group'?arg?.toUpperCase().replace(/^МЗО-/,'М3О-'):undefined;
    if(cmd==='group'&&!/^[А-ЯЁ0-9]{2,8}-[А-ЯЁ0-9]{2,12}-[0-9]{2}$/u.test(label??''))return;
    if(!await isAdmin(chat,submitter))return;
    const name=[...clean([m.from.first_name,m.from.last_name].filter(Boolean).join(' ')).replace(/\s+/gu,' ')].slice(0,100).join('');
    const handle=botName.test(m.from.username||'')?m.from.username:null;
    await rpc('request',{chat,sender:submitter,bot,label,name:[...name].length>=2?name:'Администратор',handle,date:m.date});
    return;
  }
  const manual=cmd==='flight';
  const src=manual&&!arg?m.reply_to_message:m;
  if(!human(src)||src.chat?.id!==chat||!positive(src.message_id)||!positive(src.date)||
    src.forward_origin||src.is_automatic_forward||src.has_protected_content)return;
  const raw=manual&&arg?arg:src.text??src.caption;
  if(!raw&&!update.edited_message)return;
  // Authorisation precedes sending any candidate text to storage. The database
  // checks membership, binding and consent again inside the write transaction.
  const meta={chat,date:src.date,sender:src.from.id,source:src.message_id,manual,
    ...(manual?{bot,submitter}:{}),...(positive(src.edit_date)?{edited:src.edit_date}:{})};
  const route=await rpc('route',meta);
  if(!route?.binding)return;
  const fields=candidate(raw,manual);
  if(!fields&&!update.edited_message)return;
  await rpc('draft',{...meta,binding:route.binding,...fields});
}

const encoder=new TextEncoder();
const purpose=url=>encoder.encode('flight-chat:webhook:v1:'+url);
const hmac=token=>crypto.subtle.importKey('raw',encoder.encode(token),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
async function webhookKey(token,url){
  const sig=await crypto.subtle.sign('HMAC',await hmac(token),purpose(url));
  return [...new Uint8Array(sig)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
async function authorized(value,token,url){
  if(!/^[a-f0-9]{64}$/.test(value||''))return false;
  return crypto.subtle.verify('HMAC',await hmac(token),Uint8Array.from(value.match(/../g),x=>parseInt(x,16)),purpose(url));
}

export async function setup({api,token,url,expected}){
  if(!expected||String(expected)!==token.split(':')[0])return {state:'failed'};
  const identity=await api('getMe',{});
  if(identity?.id!==expected||!botName.test(identity.username))return {state:'failed'};
  const username=identity.username;
  const before=await api('getWebhookInfo',{});
  if(typeof before?.url!=='string')return {state:'failed'};
  if(before.url&&before.url!==url)return {state:'occupied'};
  if(identity.can_join_groups===false)return {state:'disabled',username};
  // Never replace a different integration, drop pending updates or change
  // the bot's global privacy setting. This endpoint sends no chat messages.
  if(!before.url){
    const ok=await api('setWebhook',{url,secret_token:await webhookKey(token,url),
      allowed_updates:['message','edited_message','my_chat_member'],max_connections:8,drop_pending_updates:false});
    if(ok!==true)return {state:'failed'};
  }
  const after=await api('getWebhookInfo',{});
  return after?.url===url?{state:'ready',username}:{state:'failed'};
}

async function parse(req,limit){
  if(Number(req.headers.get('content-length'))>limit)return;
  const reader=req.body?.getReader();
  if(!reader)return;
  const decoder=new TextDecoder();
  let total=0,raw='';
  for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    total+=value.byteLength;
    if(total>limit){await reader.cancel();return}
    raw+=decoder.decode(value,{stream:true});
  }
  try{return JSON.parse(raw+decoder.decode())}catch{return}
}

export async function handle(req,{rpc,api,url,token}){
  const response=(state,status=200)=>Response.json({state},{status,headers:{'cache-control':'no-store'}});
  if(req.method!=='POST'||req.headers.has('origin'))return response('denied',403);
  const path=new URL(req.url).pathname.split('/').pop();
  const isAdmin=async(chat,sender)=>{
    const rows=await api('getChatAdministrators',{chat_id:chat});
    return Array.isArray(rows)&&rows.some(r=>r.user?.id===sender&&['administrator','creator'].includes(r.status));
  };
  try{
    if(!token||!/^\d+:[\w-]{25,}$/.test(token))return response('unavailable',503);
    if(path==='setup'||path==='verify'){
      const input=await parse(req,128);
      if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input?.ticket||''))return response('denied',403);
      const job=await rpc(path==='setup'?'claim':'verify',{ticket:input.ticket});
      if(!job?.bot||String(job.bot)!==token.split(':')[0])return response('denied',403);
      if(path==='verify'){
        if(!positive(-job.chat)||!positive(job.sender))return response('denied',403);
        return response(await isAdmin(job.chat,job.sender)?'verified':'denied');
      }
      const result=await setup({api,token,url,expected:job.bot}).catch(()=>({state:'failed'}));
      await rpc('configured',result);
      return response(result.state);
    }
    if(!['flight-chat',''].includes(path)||!await authorized(req.headers.get('x-telegram-bot-api-secret-token'),token,url))
      return response('denied',403);
    const update=await parse(req,256*1024);
    if(update)await incoming(update,{rpc,isAdmin});
    return response('ok');
  }catch{return response('unavailable',503)}
}
