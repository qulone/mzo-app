import {endpoint, publishableKey, cacheTTL} from './config.js';

const messages = {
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
  NETWORK: 'Сервер не ответил. Проверь интернет и повтори попытку.',
  STALE: 'Сессия на устройстве изменилась. Обнови страницу.',
};
export class RequestError extends Error {
  constructor(code) {
    super(messages[code] || 'Не удалось выполнить действие. Проверь данные и обнови страницу.');
    this.code=code;
  }
}
async function post(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(), 15000);
  try {
    const response=await fetch(endpoint+path, {
      method:'POST', cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
      signal:controller.signal, headers:{apikey:publishableKey, 'Content-Type':'application/json'},
      body:JSON.stringify(body)
    });
    const data=await response.json();
    if (!response.ok) throw new RequestError(data.error || data.message || 'INVALID_DATA');
    return data;
  } catch(e) {
    if(e instanceof RequestError) throw e;
    throw new RequestError('NETWORK');
  } finally {clearTimeout(timer)}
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
