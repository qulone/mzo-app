import {endpoint, publishableKey, cacheTTL} from './config.js';

const messages = {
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
let route=0;
function target(path,via){
  const access=path==='/functions/v1/telegram-access';
  const base=via===1?backup:endpoint+'/functions/v1';
  if(access)return base+'/telegram-access';
  return via?base+'/flight-connect/'+path.split('/').pop():endpoint+path;
}
async function request(path,body,via,timeout){
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(), timeout);
  const simple=via!==0||path.startsWith('/functions/');
  let reason='NET';
  try {
    const response=await fetch(target(path,via), {
      method:'POST', redirect:'error', credentials:'omit', referrerPolicy:'no-referrer',
      signal:controller.signal, headers:simple?{'Content-Type':'text/plain;charset=UTF-8'}:
        {apikey:publishableKey,'Content-Type':'application/json'},
      body:JSON.stringify(body)
    });
    reason='HTTP'+Number(response.status);
    const data=await response.json();
    if(!response.ok){
      const code=data?.error||data?.message;
      if(Object.hasOwn(messages,code))throw new RequestError(code);
      if(response.status>=500 || [401,403,404,408].includes(response.status))throw Error();
      throw new RequestError(response.status===429?'BUSY':'INVALID_DATA');
    }
    if(body.op==='snapshot'&&(!data?.version||(!data.db&&!body.args.version))){
      reason='FORMAT';throw Error();
    }
    return data;
  }catch(error){
    if(error instanceof RequestError)throw error;
    const err=new RequestError('NETWORK');
    err.diagnostic=paths[via]+' '+(controller.signal.aborted?'TIMEOUT':reason);
    throw err;
  }finally{clearTimeout(timer)}
}
async function post(path,body) {
  const recover=['snapshot','preferences'].includes(body.op);
  const first=route;
  const attempts=recover?[first,...[0,1,2].filter(v=>v!==first)]:[first];
  const failed=[];
  for(const [index,via] of attempts.entries()){
    try{
      const data=await request(path,body,via,recover?[4600,6200,8500][index]:15000);
      route=via;
      return data;
    } catch(e) {
      if(e.code!=='NETWORK')throw e;
      failed.push(e.diagnostic);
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
  if(!globalThis.Promise?.any||globalThis.navigator?.onLine===false)return;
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
  if(globalThis.navigator?.onLine===false)return 'Офлайн';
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
    this.queue=read(this.prefix+'pending',{});
    this.conflicts=read(this.prefix+'conflicts',[]);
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
    const existing=this.queue[key];
    this.queue[key]={base:existing?existing.base:this.base[key]??null, value:structuredCopy(value)};
    this.save(this.prefix+'pending', this.queue);
    this.onEdit?.();
    return true;
  }
  async login(code,initData){
    const args={code:normalizeCode(code)};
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
    this.base=sanitize(cache.profile);
    // Always revalidate permissions. Rosters, contacts, logs and marks aren't cached.
    return {...cache, me:{...cache.me,role:'student',...(Object.prototype.hasOwnProperty.call(cache.me,'editor')?{editor:false}:{})}, marks:[], contacts:[],members:[],history:[]};
  }
  async snapshot(){
    const gen=this.generation;
    const data=await this.call('snapshot',{version:this.version});
    if(gen!==this.generation)return null;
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
    const {db,events,me}=data;
    const timetable=data.timetable?{...data.timetable,report:{...data.timetable.report,review:undefined}}:null;
    this.checkedAt=Date.now();
    this.save(this.prefix+'snapshot',{db,events,me,timetable,version:this.version,profile:this.base,savedAt:this.checkedAt});
    return data;
  }
  async flush(){
    if(this.saving)return this.saving;
    const changes=Object.fromEntries(Object.entries(this.queue).filter(([k])=>!this.conflicts.includes(k)));
    if(!Object.keys(changes).length)return;
    const start=this.session.token;
    this.saving=this.call('profile',{changes}).then(result=>{
      if(this.session?.token!==start)return;
      this.generation++;
      this.base=sanitize(result.data);
      for(const [key,sent] of Object.entries(changes)){
        if(result.conflicts.includes(key)){
          if(!this.conflicts.includes(key))this.conflicts.push(key);
        }else if(same(this.queue[key]?.value,sent.value))delete this.queue[key];
        else if(this.queue[key])this.queue[key].base=sent.value;
      }
      this.save(this.prefix+'pending',this.queue);
      this.save(this.prefix+'conflicts',this.conflicts);
      const cache=read(this.prefix+'snapshot');
      if(cache)this.save(this.prefix+'snapshot',{...cache,profile:this.base});
    }).finally(()=>{this.saving=null});
    return this.saving;
  }
  resolve(key,keepMine){
    if(!this.conflicts.includes(key))return;
    if(keepMine)this.queue[key].base=this.base[key]??null;
    else delete this.queue[key];
    this.conflicts=this.conflicts.filter(k=>k!==key);
    this.save(this.prefix+'conflicts',this.conflicts);
    this.save(this.prefix+'pending',this.queue);
    this.version='';
  }
  endSession({keepDrafts=false}={}){
    this.generation++;
    if(this.slot&&read(this.slot)?.token===this.session?.token)remove(this.slot);
    const keys=keepDrafts?['snapshot','notices']:['snapshot','pending','conflicts','notices'];
    if(this.prefix)for(const k of keys)remove(this.prefix+k);
    this.session=null;this.base={};this.queue={};this.conflicts=[];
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
