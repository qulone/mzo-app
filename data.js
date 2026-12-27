import {endpoint, publishableKey, cacheTTL} from './config.js';

const messages = {
  RPC_TIMEOUT: 'Проверка входа заняла слишком много времени. Открой приложение заново через бота.',
  RPC_UNAVAILABLE: 'Сервис входа временно недоступен. Открой приложение заново через бота.',
  TELEGRAM_EXPIRED: 'Подтверждение устарело. Закрой приложение и снова открой его через меню бота.',
  BOT_OFFLINE: 'Бот пока не подключён к отправке. Проверь позже.',
  LOGIN_REQUIRED: 'Войди заново. Сессия истекла или доступ отозван.',
  INVALID_CODE: 'Код не подошёл, уже использован или истёк. На другом устройстве создай новый код в профиле.',
  INVITE_REQUIRED: 'Нужно приглашение от старосты или администратора.',
  DENIED: 'Для этого действия не хватает прав.',
  CONFLICT: 'Запись уже изменилась. Скопируй свой текст и открой свежую версию.',
  REPLAY: 'Этот вход уже использован. Закрой и заново открой приложение в Telegram.',
  TELEGRAM_DISABLED: 'Вход через Telegram пока выключен. Используй код.',
  TELEGRAM_INVALID: 'Не удалось подтвердить Telegram. Открой приложение заново через бота.',
  BIND_DENIED: 'Аккаунт не удалось привязать. Обратись к администратору.',
  OUTSIDE_CLASS: 'Сейчас пара не идёт. Время сверяется с сервером по Москве.',
  ALREADY_MARKED: 'Отметка уже есть или была снята. Проверь журнал у старосты.',
  WAIT_FEED: 'Проверка уже запущена или была меньше 5 минут назад.',
  INVALID_PAIR: 'Проверь дату, время и тип недели.',
  INVALID_LINK: 'Добавь ссылку или текст материала.',
  INVALID_IMAGE: 'Выбери фото меньшего размера.',
  SUBJECT_IN_USE: 'У предмета есть задания или материалы. Сначала перенеси их.',
  INVALID_SUBJECT: 'Укажи существующий предмет.',
  INVALID_DATA: 'Проверь поля и размер данных.',
  NETWORK: 'Нет ответа от сервера. Проверь подключение.',
  BUSY: 'Слишком много запросов. Повтори через минуту.',
  STALE: 'Сессия на устройстве изменилась. Обнови страницу.',
};
export class RequestError extends Error {
  constructor(code) {
    super(messages[code] || 'Не удалось выполнить действие. Проверь данные и обнови страницу.');
    this.code=code;
  }
}
// Only retry reads automatically. A dropped response to an edit, login or
// approval is ambiguous, so switch routes for the next action without replay.
const backup = 'https://mvtccnknrdvoqykoojbd.functions.supabase.co';
const paths=['RPC','EDGE','WEB'];
let route=0,desktopReads=false;
function target(path,via){
  const access=path==='/functions/v1/telegram-access';
  const base=via===1?backup:endpoint+'/functions/v1';
  if(access)return base+'/telegram-access';
  return via?base+'/flight-connect/'+path.split('/').pop():endpoint+path;
}
async function request(path,body,via,timeout,paged=false){
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(), timeout);
  const simple=via!==0||path.startsWith('/functions/');
  const url=target(paged?'/snapshot':path,via);
  let reason='NET';
  async function receive(part=0){
    reason='NET';
    const response=await fetch(url, {
      method:'POST', redirect:'error', credentials:'omit', referrerPolicy:'no-referrer',
      signal:controller.signal, headers:simple?{'Content-Type':'text/plain;charset=UTF-8'}:
        {apikey:publishableKey,'Content-Type':'application/json'},
      body:JSON.stringify(paged?{...body,part}:body)
    });
    reason='HTTP'+Number(response.status)+(response.ok?' BODY':'');
    const data=await response.json();
    if(!response.ok){
      const code=data?.error||data?.message;
      if(typeof code==='string' && Object.hasOwn(messages,code))throw new RequestError(code);
      if(response.status>=500 || [401,403,404,408].includes(response.status))throw Error();
      throw new RequestError(response.status===429?'BUSY':'INVALID_DATA');
    }
    return data;
  }
  try{
    let data=await receive();
    if(paged&&data?.chunk){
      // Discard the whole read if a subsequent part has a different revision.
      // Keep at most two requests in flight. No partial data enters storage.
      const {count,tag}=data.chunk;
      reason='PART';
      if(!Number.isInteger(count)||count<1||count>64||typeof tag!=='string')throw Error();
      const parts=[];
      const unpack=(chunk,i)=>{
        reason='PART';
        if(chunk?.index!==i||chunk.tag!==tag||chunk.count!==count||typeof chunk.data!=='string'||chunk.data.length>11000)throw Error();
        parts[i]=Uint8Array.from(atob(chunk.data),ch=>ch.charCodeAt(0));
      };
      unpack(data.chunk,0);
      for(let i=1;i<count;i+=2){
        await Promise.all([i,i+1].filter(n=>n<count).map(async n=>unpack((await receive(n)).chunk,n)));
      }
      const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'));
      const decoded=await new Response(stream).json();
      data={...decoded,time:data.time};
    }
    if(body.op==='snapshot'&&(!data?.version||(!data.db&&!body.args.version)||
      (body.args.version==='refresh'&&!data.me))){
      reason='FORMAT';throw Error();
    }
    return data;
  }catch(error){
    if(error instanceof RequestError)throw error;
    const err=new RequestError('NETWORK');
    err.diagnostic=paths[via]+(paged?' MINI':'')+' '+(controller.signal.aborted?'TIMEOUT':reason);
    throw err;
  }finally{clearTimeout(timer);controller.abort()}
}
async function post(path,body) {
  const recover=['snapshot','preferences','journal','system','archives','chat_list','chat_status','chat_counts'].includes(body.op);
  const started=Date.now();
  const first=route;
  const attempts=recover?[first,...[0,1,2].filter(v=>v!==first)]:[first];
  const failed=[];
  for(const [index,via] of attempts.entries()){
    try{
      const paged=!!via && body.op==='snapshot' && typeof DecompressionStream==='function' &&
        (desktopReads || failed.some(f=>/BODY|TIMEOUT|PART/.test(f)));
      const timeout=!recover?15000:paged?9000:[3600,4500,6000][index];
      const data=await request(path,body,via,timeout,paged);
      route=via;
      return data;
    } catch(e) {
      if(e.code!=='NETWORK')throw e;
      failed.push(e.diagnostic+' · '+(Date.now()-started)+' мс');
      if(index===attempts.length-1){
        if(route===first)route=first===1?0:1;
        e.diagnostic=failed.join(' · ');
        throw e;
      }
    }
  }
}
// Race only public health checks. A sign-in proof or device code is sent once,
// after choosing a reachable host. Leave the existing read fallbacks intact.
export async function preferDesktopRoute(){
  desktopReads=true;
  if(!globalThis.Promise?.any)return;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),1900);
  try{
    const via=await Promise.any([1,2].map(async n=>{
      const base=n===1?backup:endpoint+'/functions/v1';
      const response=await fetch(base+'/flight-connect',{
        method:'GET',credentials:'omit',cache:'no-store',redirect:'error',
        signal:controller.signal,referrerPolicy:'no-referrer'
      });
      if(!response.ok||(await response.json())?.flight!=='ready')throw Error('UNAVAILABLE');
      return n;
    }));
    route=via;
  }catch{}finally{clearTimeout(timer);controller.abort()}
}
export async function checkSite(){
  // A desktop WebView can report offline while HTTPS still works.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4000);
  try{
    const r=await fetch('./sw.js?check='+Date.now(),{cache:'no-store',signal:controller.signal,
      credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    return r.ok?'Сайт доступен':'Сайт · HTTP '+Number(r.status);
  }catch{return 'Сайт недоступен'}
  finally{clearTimeout(timer)}
}
export function normalizeCode(value){
  return String(value||'').trim().toLowerCase().replace(/[\s\u200b-\u200f\u2060\ufeff\u2010-\u2015-]/g,'');
}
export const isPersonal = key => /^(done|pins_hw|pins_subj|auto_done|order|views|dismissed|english_group|(points|notes|stage|debt)_[A-Za-z0-9_-]{1,100})$/.test(key);
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b);
export function read(key, fallback=null){
  try {return JSON.parse(localStorage.getItem(key)) ?? fallback} catch {return fallback}
}
function write(key, value){
  try {localStorage.setItem(key,JSON.stringify(value));return true} catch {return false}
}
function remove(key){try{localStorage.removeItem(key)}catch{}}
function sanitize(values){
  const result={};
  for(const [key,value] of Object.entries(values||{})){
    if(!isPersonal(key))continue;
    if(key==='english_group'||/^(points|notes|stage|debt)_/.test(key)){
      if(typeof value==='string')result[key]=value;
    }else if(Array.isArray(value)){
      result[key]=key==='views'?value.filter(x=>x&&['name','q','f','s'].every(k=>typeof x[k]==='string')):
        value.filter(x=>typeof x==='string');
    }
  }
  return result;
}
export class FlightStore {
  constructor(scope,onStorageError,restore=true) {
    // The WebView hint only partitions storage. It never authenticates anyone.
    this.slot=scope?'flight.v1.'+scope+'.device':null;
    this.scope=scope;
    this.onStorageError=onStorageError;
    const saved=restore&&this.slot&&read(this.slot);
    this.session=saved?.token&&saved.id&&saved.group_id?saved:null;
    this.queue={}; this.conflicts=[]; this.base={};this.version='';
    this.generation=0;this.volatile=false;
    if(this.session)this.resume();
  }
  resume(){
    const prefix='flight.v1.'+this.session.group_id+'.'+this.session.id+'.';
    const telegram=this.scope?.startsWith('tg.');
    this.prefix=telegram||!this.slot?prefix+(this.scope||'temporary')+'.':prefix;
    // Preserve existing installations. Never remove another client's draft.
    if(telegram&&!read(this.prefix+'snapshot')&&!read(this.prefix+'pending')&&!read(prefix+'migrated.'+this.scope)&&!read('flight.v1.web.device')){
      for(const field of ['snapshot','pending','conflicts','notices']){
        const legacy=read(prefix+field);
        if(legacy!==null)this.save(this.prefix+field,legacy);
      }
      this.save(prefix+'migrated.'+this.scope,true);
    }
    this.entries=new Map();
    this.memory=new Map();
    this.academic=null;this.study=null;this.base={};this.checkedAt=0;this.version='';this.uncertain=false;
    if(this.slot){
      // Move v1 edits one by one. Remove the old container only after all writes succeeded.
      const legacy=read(this.prefix+'pending'), blocked=read(this.prefix+'conflicts',[]);
      if(legacy){
        let copied=true;
        for(const [key,d] of Object.entries(legacy)){
          if(!isPersonal(key)||!d||!Object.hasOwn(d,'value'))continue;
          const id='old-'+key;
          if(!this.put({id,key,...{base:d.base??null,value:d.value},blocked:blocked.includes(key)}))copied=false;
        }
        if(copied){remove(this.prefix+'pending');remove(this.prefix+'conflicts')}
      }
    }
    this.reloadDrafts();
  }
  // An individual revision owns its storage key. Neither a stale tab nor an
  // acknowledgement of a past revision can replace another edit's document.
  put(draft){
    const saved=this.slot&&this.save(this.prefix+'draft:'+draft.id,draft);
    if(!saved)this.memory.set(draft.id,draft);
    else this.memory.delete(draft.id);
    this.entries.set(draft.id,draft);
    return !!saved;
  }
  drop(id){
    if(this.slot)remove(this.prefix+'draft:'+id);
    this.entries.delete(id);this.memory.delete(id);
  }
  reloadDrafts(){
    if(!this.session)return;
    const prefix=this.prefix+'draft:';
    if(this.slot)try{
      const latest=new Map();
      for(let i=0;i<localStorage.length;i++){
        const name=localStorage.key(i);
        if(!name?.startsWith(prefix))continue;
        const d=read(name);
        if(d && name===prefix+d.id && isPersonal(d.key) && Object.hasOwn(d,'value'))latest.set(d.id,d);
      }
      this.entries=new Map([...latest,...this.memory]);
    }catch{this.onStorageError()}
    this.rebuild();
  }
  rebuild(){
    this.queue={};this.variants={};this.conflicts=[];
    for(const d of this.entries.values()){
      const list=this.variants[d.key]??=[];
      list.push(d);
      if(!this.queue[d.key]||d.id===this.latest?.[d.key])this.queue[d.key]={base:d.base,value:d.value};
    }
    for(const [key,list] of Object.entries(this.variants)){
      if(list.some(x=>x.blocked||!same(x.value,list[0].value)))this.conflicts.push(key);
    }
  }
  revise(key,value,base,old){
    const id=crypto.randomUUID();
    (this.latest??={})[key]=id;
    const saved=this.put({id,key,base,value:structuredCopy(value)});
    // A full disk must not destroy the last durable copy.
    for(const prev of old)if(saved||this.memory.has(prev.id))this.drop(prev.id);
    this.rebuild();
    return saved;

  }
  save(k,v){
    if(!this.slot&&this.prefix&&k.startsWith(this.prefix))return false;
    if(!write(k,v)){this.onStorageError();return false}
    return true;
  }
  get(key,fallback){
    if(!isPersonal(key))return read('flight.ui.'+key,fallback);
    return structuredCopy(this.queue[key]?.value ?? this.base[key] ?? fallback);
  }
  set(key,value){
    if(!isPersonal(key))return this.save('flight.ui.'+key,value);
    if(!this.session)return false;
    if(this.slot&&!this.volatile&&read(this.slot)?.token!==this.session.token)return false;
    const current=this.queue[key], candidates=this.variants[key]||[];
    const old=this.conflicts.includes(key)?candidates.filter(d=>d.id===this.latest?.[key]&&!d.blocked):candidates;
    this.revise(key,value,current?current.base:this.base[key]??null,old);
    this.onEdit?.();
    return true;
  }
  async login(code,initData,purpose){
    const args={code:normalizeCode(code),...(code&&purpose?{purpose}:{})};
    const session=initData?await post('/functions/v1/telegram-access',{op:'login',...args,initData}):
      await post('/rest/v1/rpc/flight',{op:'login',args});
    if(!session?.token || !session.id || !session.group_id)throw new RequestError('LOGIN_REQUIRED');
    this.session=session;
    this.volatile=!this.slot||!this.save(this.slot,session);
    this.version='';
    this.resume();
  }
  async bind(initData){
    return post('/functions/v1/telegram-access',{op:'bind',initData,token:this.session.token});
  }
  async call(op,args={}){
    const token=this.session?.token;
    if(!token) throw new RequestError('LOGIN_REQUIRED');
    if(!this.volatile && read(this.slot)?.token!==token)throw new RequestError('STALE');
    const data=await post('/rest/v1/rpc/flight',{op,token,args});
    if(token!==this.session?.token||(!this.volatile && read(this.slot)?.token!==token))throw new RequestError('STALE');
    return data;
  }
  cached(){
    if(!this.session)return null;
    const cache=read(this.prefix+'snapshot');
    if(!cache || cache.me?.id!==this.session.id || cache.me?.group_id!==this.session.group_id)return null;
    if(!Number.isFinite(cache.savedAt)||!cache.db||Date.now()-cache.savedAt>cacheTTL || Date.now()<cache.savedAt){remove(this.prefix+'snapshot');return null}
    this.checkedAt=cache.savedAt;this.cachedVersion=cache.version;
    this.base=sanitize(cache.profile);
    if(Number.isSafeInteger(cache.study)&&cache.study>0&&['schedule','subjects','materials','homework'].every(k=>Array.isArray(cache.db[k]))){
      this.study=cache.study;this.academic=cache.db;
    }
    // Always revalidate permissions. Rosters, contacts, logs and marks aren't cached.
    return {...cache, me:{...cache.me,role:'student',...(Object.prototype.hasOwnProperty.call(cache.me,'editor')?{editor:false}:{})}, marks:[], contacts:[],members:[],history:[]};
  }
  async snapshot(){
    const gen=this.generation;
    // A non-matching version refreshes permissions and private fields. The
    // server may reuse academic lists only when its study revision matches.
    const version=this.version||(this.academic&&this.study?'refresh':'');
    const data=await this.call('snapshot',{version,delta:true,study:this.study});
    this.uncertain=false;
    if(gen!==this.generation)return null;
    if(data.me&&!data.db&&this.academic&&data.study===this.study)data.db=this.academic;
    if(data.me&&!data.db)throw new RequestError('NETWORK');
    if(data.profile&&!data.db&&this.version&&data.version){
      this.version=data.version;
      this.base=sanitize(data.profile);
      const cache=read(this.prefix+'snapshot');
      if(cache&&cache.version.split(':').slice(0,2).join(':')===this.version.split(':').slice(0,2).join(':')){
        this.checkedAt=Date.now();
        this.save(this.prefix+'snapshot',{...cache,profile:this.base,version:this.version,savedAt:this.checkedAt});
      }
    }
    if(!data.db){
      // A matching server version validates the offline copy too. Avoid rewriting
      // the full term on every heartbeat or touching a different tab's snapshot.
      if(this.version && data.version===this.version && Date.now()-(this.checkedAt||0)>=15*60000){
        const copy=read(this.prefix+'snapshot');
        if(copy?.version===data.version && copy.me?.id===this.session.id && copy.me?.group_id===this.session.group_id){
          this.checkedAt=Date.now();
          this.save(this.prefix+'snapshot',{...copy,savedAt:this.checkedAt});
        }
      }
      return data;
    }
    if(data.me.id!==this.session.id || data.me.group_id!==this.session.group_id)throw new RequestError('STALE');
    this.version=data.version;
    this.base=sanitize(data.profile);
    const {db,events,me,assessments,news}=data;
    this.study=data.study;this.academic=db;
    const timetable=data.timetable?{...data.timetable,report:{...data.timetable.report,review:undefined}}:null;
    this.checkedAt=Date.now();
    this.save(this.prefix+'snapshot',{db,events,me,assessments,news,timetable,study:this.study,version:this.version,profile:this.base,savedAt:this.checkedAt});
    return data;
  }
  async flush(){
    if(this.saving)return this.saving;
    this.reloadDrafts();
    const changes=Object.fromEntries(Object.entries(this.queue).filter(([k])=>!this.conflicts.includes(k)));
    if(!Object.keys(changes).length)return;
    const sent=this.variants, start=this.session.token;
    this.saving=this.call('profile',{changes}).then(result=>{
      if(this.session?.token!==start)return;
      if(!result?.data||!Array.isArray(result.conflicts))throw new RequestError('NETWORK');
      const data=sanitize(result.data);
      this.generation++;
      this.base=data;
      this.reloadDrafts();
      for(const [key,change] of Object.entries(changes)){
        const blocked=result.conflicts.includes(key)||!same(data[key],change.value);
        const ids=new Set(sent[key].map(d=>d.id));
        for(const d of this.variants[key]||[]){
          if(ids.has(d.id)){
            if(blocked)this.put({...d,blocked:true});
            else this.drop(d.id);
          }else if(!blocked&&d.id===this.latest?.[key]&&same(d.base,change.base)){
            // The current tab continued typing during this request.
            this.put({...d,base:change.value});
          }
        }
      }
      this.reloadDrafts();
      const cache=read(this.prefix+'snapshot');
      const previous=this.version||this.cachedVersion;
      if(this.version&&Number.isSafeInteger(result.profile_version)&&/^\d+:\d+:\d+$/.test(this.version)){
        // Keep the *known* group and membership versions. A concurrent change
        // in either must still force a fresh server snapshot.
        this.version=this.version.replace(/:\d+$/,':'+result.profile_version);
      }
      if(cache&&cache.version===previous)this.save(this.prefix+'snapshot',{...cache,version:this.version||previous,profile:data});
      return result;
    }).catch(e=>{if(e.code==='NETWORK')this.uncertain=true;throw e})
      .finally(()=>{this.saving=null});
    return this.saving;
  }
  resolve(key,keepMine){
    if(!this.conflicts.includes(key))return;
    const list=this.variants[key];
    const value=typeof keepMine==='string'?list.find(d=>d.id===keepMine)?.value:this.queue[key].value;
    if(keepMine&&value!==undefined)this.revise(key,value,this.base[key]??null,list);
    else if(!keepMine)for(const d of list)this.drop(d.id);
    this.reloadDrafts();this.version='';
  }
  endSession({keepDrafts=false}={}){
    this.generation++;
    if(!keepDrafts&&this.session){
      this.reloadDrafts();
      for(const id of this.entries.keys())this.drop(id);
    }
    this.entries?.clear();this.memory?.clear();this.variants={};
    if(this.slot&&read(this.slot)?.token===this.session?.token)remove(this.slot);
    const keys=keepDrafts?['snapshot','notices']:['snapshot','pending','conflicts','notices'];
    if(this.prefix)for(const k of keys)remove(this.prefix+k);
    this.session=null;this.academic=null;this.study=null;this.version='';this.base={};this.queue={};this.conflicts=[];
  }
  clear(){this.endSession()}
  expire(){this.endSession({keepDrafts:true})}
}
function structuredCopy(value){return value==null?value:JSON.parse(JSON.stringify(value))}
export function legacyProfile(){
  const data={};
  try{
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(k?.startsWith('mzo.')&&isPersonal(k.slice(4))&&!/^(stage_|debt_|english_group)/.test(k.slice(4)))data[k.slice(4)]=read(k);
    }
  }catch{}
  return sanitize(data);
}
