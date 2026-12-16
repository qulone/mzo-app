import { FlightStore, legacyProfile, read } from './data.js';
import { refreshInterval } from './config.js';

var NL=String.fromCharCode(10);
function L(){return Array.prototype.join.call(arguments,NL)}

var ICONS={
shield:'<path d="M12 2.5c2.8 2.2 5.6 3.2 8.1 3.7v5.6c0 4-3.7 7.8-8.1 9.8-4.4-2-8.1-5.8-8.1-9.8V6.2c2.5-.5 5.3-1.5 8.1-3.7Z"/><path d="m8.7 11.8 2.3 2.4 4.5-4.6"/>',
verify:'<circle cx="12" cy="12" r="9.2"/><path d="m7.7 12.1 2.8 2.8 5.9-6"/>',
plane:'<path d="M10.5 20.5l1.5-5 6.5 4.5 1.5-1-4-6.5 4-3.5c.8-.7.9-1.8.3-2.4-.6-.6-1.7-.5-2.4.3l-3.5 4-6.5-4-1 1.5 4.5 6.5-5 1.5-1.5-1.5-1.2 1.2 2.4 2.4 2.4 2.4 1.2-1.2z"/>',
calendar:'<rect x="3.5" y="5" width="17" height="16" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
book:'<path d="M4 5.5A2.5 2.5 0 016.5 3H20v14H6.5A2.5 2.5 0 004 19.5z"/><path d="M4 19.5A2.5 2.5 0 016.5 17H20v4H6.5A2.5 2.5 0 014 19.5z"/><path d="M9 7.5h7"/>',
tasks:'<path d="M10 6.5h10M10 12h10M10 17.5h10"/><path d="M3.6 6.4l1.3 1.3 2.4-2.6M3.6 11.9l1.3 1.3 2.4-2.6M3.6 17.4l1.3 1.3 2.4-2.6"/>',
target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
folder:'<path d="M3.5 7.5a2 2 0 012-2h3.6l2 2.2h7.4a2 2 0 012 2v8.8a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
person:'<circle cx="12" cy="8" r="3.8"/><path d="M4.8 20.2c.7-3.7 3.6-5.8 7.2-5.8s6.5 2.1 7.2 5.8"/>',
lock:'<rect x="4.5" y="10.5" width="15" height="10.5" rx="3"/><path d="M8 10.5V7.8a4 4 0 018 0v2.7"/><circle cx="12" cy="15.6" r="1.2"/>',
logout:'<path d="M15 4.5h3.5a2 2 0 012 2v11a2 2 0 01-2 2H15"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
sun:'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/>',
moon:'<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',
left:'<path d="M14.5 5.5L8 12l6.5 6.5"/>',right:'<path d="M9.5 5.5L16 12l-6.5 6.5"/>',down:'<path d="M5.5 9.5L12 16l6.5-6.5"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
pin:'<path d="M12 16.5V22"/><path d="M8.4 3h7.2l-1 5.6 3 3.2v2.2H6.4v-2.2l3-3.2z"/>',
trash:'<path d="M4.5 6.5h15M9.5 6.5V4.8a1.3 1.3 0 011.3-1.3h2.4a1.3 1.3 0 011.3 1.3v1.7"/><path d="M6.5 6.5l.9 12.2a2 2 0 002 1.8h5.2a2 2 0 002-1.8l.9-12.2"/><path d="M10.5 10.5v6M13.5 10.5v6"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
copy:'<rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 5.5a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2"/>',
share:'<path d="M12 15V3.5M8.5 7L12 3.5 15.5 7"/><path d="M5 13v5.5a2 2 0 002 2h10a2 2 0 002-2V13"/>',
download:'<path d="M12 3.5V15M8.5 11.5L12 15l3.5-3.5"/><path d="M5 18.5h14"/>',
zoomin:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8.5v5M8.5 11h5"/>',
zoomout:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M8.5 11h5"/>',
clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.2 2"/>',
map:'<path d="M12 21s6.5-5.6 6.5-10.2A6.5 6.5 0 005.5 10.8C5.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.6" r="2.4"/>',
users:'<circle cx="9" cy="8.2" r="3.4"/><path d="M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><path d="M16 5.2a3.4 3.4 0 010 6.4M17.6 14.9c2 .6 3.3 2.2 3.7 4.6"/>',
check:'<path d="M4.5 12.5l5 5 10-11"/>',
undo:'<path d="M4 9h9.5a5.5 5.5 0 010 11H8"/><path d="M7.5 5L3.5 9l4 4"/>',
flame:'<path d="M12 21c3.6 0 6.2-2.4 6.2-5.8 0-4.4-4.3-6.2-4-11.2-2.6 1.2-4.4 3.8-4.4 6.4 0 1.4.5 2.4.5 3.2 0 1-.7 1.7-1.6 1.7-1.1 0-1.8-.9-1.9-2.3-1.1 1.2-1.6 2.6-1.6 4C5.2 18.6 8.4 21 12 21z"/>',
sparkle:'<path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z"/>',
chart:'<path d="M4 20h16"/><rect x="5.5" y="12" width="3.4" height="6" rx="1.2"/><rect x="10.3" y="7.5" width="3.4" height="10.5" rx="1.2"/><rect x="15.1" y="4" width="3.4" height="14" rx="1.2"/>',
camera:'<path d="M3.5 8.8a2 2 0 012-2h1.9l1.3-2.2h6.6l1.3 2.2h1.9a2 2 0 012 2v8.4a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/><circle cx="12" cy="13" r="3.4"/>',
link:'<path d="M10 13.8a3.6 3.6 0 005.4.4l2.6-2.6a3.6 3.6 0 00-5.1-5.1L11.4 8"/><path d="M14 10.2a3.6 3.6 0 00-5.4-.4L6 12.4a3.6 3.6 0 005.1 5.1L12.6 16"/>',
file:'<path d="M13.5 3.5H7a2 2 0 00-2 2v13a2 2 0 002 2h10a2 2 0 002-2V9z"/><path d="M13.5 3.5V9H19"/><path d="M8.5 13h7M8.5 16.5h4.5"/>',
cap:'<path d="M2.8 8.6L12 4.5l9.2 4.1L12 12.8z"/><path d="M6.5 10.6v4.7c0 1.6 2.5 2.9 5.5 2.9s5.5-1.3 5.5-2.9v-4.7"/><path d="M20.5 9.2v5"/>',
trophy:'<path d="M7.5 4h9v5a4.5 4.5 0 01-9 0z"/><path d="M7.5 5.5H5a2.5 2.5 0 002.5 2.5M16.5 5.5H19a2.5 2.5 0 01-2.5 2.5"/><path d="M12 13.5V17M8.5 20h7M9.5 17h5l.7 3h-6.4z"/>',
info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.9" r="1"/>',
bell:'<path d="M6.5 10a5.5 5.5 0 0111 0c0 4 1.5 5.5 1.5 5.5H5S6.5 14 6.5 10z"/><path d="M10.2 19a2 2 0 003.6 0"/>',
bookmark:'<path d="M6.5 4.5h11a1 1 0 011 1v15l-6.5-4-6.5 4v-15a1 1 0 011-1z"/>',
pencil:'<path d="M4 20l.9-3.6L15.6 5.7a2 2 0 012.8 0l1.4 1.4a2 2 0 010 2.8L9.1 20.6z"/><path d="M14.2 7.1l2.7 2.7"/>',
phone:'<rect x="6.5" y="2.8" width="11" height="18.4" rx="3"/><path d="M10.5 18.6h3"/>',
bot:'<rect x="4" y="7.5" width="16" height="12" rx="4"/><path d="M12 3.5v4"/><circle cx="9" cy="13" r="1.2"/><circle cx="15" cy="13" r="1.2"/><path d="M9.5 16.8h5"/>',
mail:'<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M4 8l8 5 8-5"/>',
grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
key:'<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3.2M15.5 12v2.4"/>',
save:'<path d="M5 5.5a2 2 0 012-2h8.2L20.5 8.8V18.5a2 2 0 01-2 2H7a2 2 0 01-2-2z"/><path d="M8.5 3.5v5h7v-5M8.5 20.5v-6h7v6"/>',
upload:'<path d="M12 20V8.5M8.5 12L12 8.5 15.5 12"/><path d="M5 5h14"/>',
up:'<path d="M12 19V6M6 12l6-6 6 6"/>',
rows:'<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
rowsTight:'<path d="M4 5.5h16M4 9h16M4 12.5h16M4 16h16M4 19.5h16"/>',
cloud:'<path d="M7 18.5a4 4 0 01-.4-8A5.5 5.5 0 0117.4 10a3.8 3.8 0 01.6 8.5z"/>',
db:'<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>'
};
function ic(n,s){s=s||18;return '<svg class="i" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[n]||'')+'</svg>'}
function paintIcons(root){var l=(root||document).querySelectorAll('[data-icon]');for(var i=0;i<l.length;i++){var e=l[i];if(e.getAttribute('data-painted'))continue;e.innerHTML=ic(e.getAttribute('data-icon'),parseInt(e.getAttribute('data-size')||'18',10));e.setAttribute('data-painted','1')}}
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function uid(p){return p+'_'+crypto.randomUUID()}
function pad(n){return (n<10?'0':'')+n}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function parseISO(s){var p=String(s||'').split('-');return new Date(+p[0],(+p[1]||1)-1,+p[2]||1)}
var WD=['вс','пн','вт','ср','чт','пт','сб'];
var WDL=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
var MN=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var MS=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
function fdate(s){var d=parseISO(s);return d.getDate()+' '+MN[d.getMonth()]}
function fshort(d){return d.getDate()+' '+MS[d.getMonth()]}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function toMin(t){var p=String(t||'0:0').split(':');return (+p[0]||0)*60+(+p[1]||0)}
function norm(s){return String(s==null?'':s).toLowerCase().split('ё').join('е').split(NL).join(' ').split(String.fromCharCode(9)).join(' ').replace(/ +/g,' ').trim()}
function clone(o){return JSON.parse(JSON.stringify(o))}
/* Данные этой сборки обособлены от рабочего приложения. */

let serverOffset=0;
function campusTime(){return new Date(Date.now()+serverOffset+3*3600000)}
// Normal browsers and offline launches do not wait for Telegram's SDK.
const telegramLaunch=/(?:^|[?#&])tgWebApp(?:Data|Version|Platform)=/.test(location.hash)
  || !!window.Telegram?.WebApp?.initData;
if(telegramLaunch&&!window.Telegram?.WebApp){
  await new Promise(resolve=>{
    const sdk=document.createElement('script');
    const timer=setTimeout(()=>resolve(),6000);
    sdk.onload=sdk.onerror=()=>{clearTimeout(timer);resolve()};
    sdk.src='https://telegram.org/js/telegram-web-app.js?65';
    document.head.append(sdk);
  });
}
const scope=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
const LS=new FlightStore(scope?'tg.'+String(scope):telegramLaunch?'tg.unverified':'web',()=>{storageOK=false});
let me=null, storageOK=true, online=false, pendingSync=false, editing=false;
let CONTACTS=[], SESSION_EVENTS=[], members=[], historyRows=[], myMarks=[];

function todayISO(){return campusTime().toISOString().slice(0,10)}
function nowMin(){const d=campusTime();return 60*d.getUTCHours()+d.getUTCMinutes()}
function localTime(){return campusTime().toISOString().slice(11,16)}
function fbCopy(t){
  const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;left:-9999px;top:0';
  document.body.appendChild(a);a.select();let ok=false;
  try{ok=document.execCommand('copy')}catch(e){}finally{a.remove()}
  if(!ok){openSheet('Скопируйте текст','<textarea readonly class="inp" rows="8">'+esc(t)+'</textarea>');return false}
  return true;
}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);return true}catch(e){return fbCopy(t)}
}
function safeLink(s){try{return /^https?:$/.test(new URL(s).protocol)}catch{return false}}
var tg=null,inTg=false;
function hap(k){try{if(!tg||!tg.HapticFeedback)return;if(k==='ok'||k==='err'||k==='warn')tg.HapticFeedback.notificationOccurred(k==='ok'?'success':k==='err'?'error':'warning');else tg.HapticFeedback.impactOccurred(k||'light')}catch(e){}}
function tint(hex,a){var h=String(hex||'#7B8CA3').replace('#','');if(h.length===3)h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];var n=parseInt(h,16)||0;return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')'}

var META={
it:{c:'#0B57A4',k:'ИТ'},infopravo:{c:'#0E7C86',k:'ИП'},cg:{c:'#5B4B9E',k:'КГ'},history:{c:'#9A6212',k:'ИС'},
matan:{c:'#B03048',k:'МА'},philosophy:{c:'#8E4A72',k:'ФЛ'},org:{c:'#8A6A16',k:'ОР'},varkt:{c:'#14795A',k:'ВР'},
vpd:{c:'#5C7A1E',k:'ВП'},linal:{c:'#1D6FA8',k:'ЛА'},matlog:{c:'#4A4FA8',k:'МЛ'},pe:{c:'#5A6B80',k:'ФК'},
events:{c:'#A2591C',k:'ИВ'},lang:{c:'#0E7C86',k:'ИЯ'}};
var ALIAS=[['it','информационные технологии'],['infopravo','информационное право'],['cg','компьютерная графика'],['cg','инженерная и компьютерная'],
['history','история'],['matan','математический анализ'],['philosophy','философия'],['org','основы российской'],['varkt','варкт'],
['vpd','введение в проф'],['linal','линейная алгебра'],['matlog','математическая логика'],['pe','физическая культура'],['pe','физкультура'],
['events','ивенты'],['lang','иностранный язык']];
function sid(t){var s=String(t||'').toLowerCase();for(var i=0;i<ALIAS.length;i++){if(s.indexOf(ALIAS[i][1])>=0)return ALIAS[i][0]}const found=db && db.subjects.find(r=>norm(r.name)===norm(s));return found?found.id:null}
function col(id){return (META[id]||{}).c||'#5A6B80'}
function code(id){return (META[id]||{}).k||'··'}
function scv(id){var c=col(id);return '--sc:'+c+';--scbg:'+tint(c,.09)+';--scln:'+tint(c,.26)}

var db={schedule:[],homework:[],subjects:[],materials:[]};
var state={
  tab:'schedule',weekOffset:0,date:todayISO(),
  taskQ:'',taskFilter:'active',taskSort:'deadline',
  subjQ:'',subjSort:'name',matQ:'',matCat:'all',matSubject:'',
  done:new Set(LS.get('done',[])),pinsTask:new Set(LS.get('pins_hw',[])),pinsSubject:new Set(LS.get('pins_subj',[])),
  passed:new Set(LS.get('auto_done',[])),order:LS.get('order',[]),views:LS.get('views',[]),
  dismissed:new Set(LS.get('dismissed',[])),
  openGroups:new Set(),selSchedule:new Set(),selHomework:new Set(),selMaterials:new Set(),
  role:'student',density:LS.get('density','cozy'),
  adminTab:'schedule',adminQ:'',
  matPhotos:[],subjPhotos:[],searchResults:[]
};
var TAB_TITLES={schedule:'Расписание',subjects:'Предметы',tasks:'Задания',session:'Сессия',materials:'Материалы',profile:'Профиль',admin:'Панель управления'};
function canManage(){return me?.role==='admin'||me?.role==='starosta'}
function isAdmin(){return me?.role==='admin'}
function subjectName(id){var i;for(i=0;i<db.subjects.length;i++)if(db.subjects[i].id===id)return db.subjects[i].name;return id}
function daysLeft(dl){return dl?Math.round((parseISO(dl)-parseISO(todayISO()))/864e5):null}
function isHot(h){var d=daysLeft(h.deadline);return !!h.urgent||(d!==null&&d>=0&&d<=3)}
function isDone(h){return state.done.has(h.id)}
function myName(){return me?.name||''}
function mondayOf(d){var x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
var BASE_MON=mondayOf(parseISO(todayISO()));
function weekMonday(off){var d=new Date(BASE_MON);d.setDate(d.getDate()+off*7);return d}
function weekRange(off){var m=weekMonday(off),s=new Date(m);s.setDate(m.getDate()+6);return fshort(m)+' — '+fshort(s)}
function isoWeek(d){var t=new Date(d);t.setHours(0,0,0,0);t.setDate(t.getDate()+3-((t.getDay()+6)%7));var f=new Date(t.getFullYear(),0,4);return 1+Math.round(((t-f)/864e5-3+((f.getDay()+6)%7))/7)}
function weekKind(off){return isoWeek(weekMonday(off))%2===1?'числитель':'знаменатель'}
function isNumeratorDate(ds){return isoWeek(mondayOf(parseISO(ds)))%2===1}
function pairVisible(r){if(!r.w||r.w==='both')return true;return (r.w==='num')===isNumeratorDate(r.date)}
function pairsOn(ds){return db.schedule.filter(function(r){return r.date===ds&&pairVisible(r)}).sort(function(a,b){return String(a.time_start).localeCompare(String(b.time_start))})}
function weekCount(off){var m=weekMonday(off),s=new Date(m);s.setDate(m.getDate()+6);var a=iso(m),b=iso(s);return db.schedule.filter(function(r){return r.date>=a&&r.date<=b&&pairVisible(r)}).length}
function availableWeeks(){var set={};db.schedule.forEach(function(r){set[Math.round((mondayOf(parseISO(r.date))-BASE_MON)/6048e5)]=1});for(var i=-1;i<=2;i++)set[i]=1;return Object.keys(set).map(Number).sort(function(a,b){return a-b})}

const toastQueue=[];
let toastBusy=false;
function toast(msg,kind='',action){
  if(kind==='err'){
    notice(msg);
    if($('#mEdit').classList.contains('on')){
      const e=$('#formError');e.textContent=msg;e.hidden=false;return;
    }
  }
  if(toastQueue.at(-1)?.msg!==msg)toastQueue.push({msg,kind,action});
  showToast();
}
function showToast(){
  if(toastBusy||!toastQueue.length)return;
  toastBusy=true;
  const {msg,kind,action}=toastQueue.shift();
  const el=document.createElement('div');el.className='toast '+kind;
  el.innerHTML='<span class="ti">'+ic(kind==='ok'?'check':'info',15)+'</span><span>'+esc(msg)+'</span>';
  let timer;
  function dismiss(){
    clearTimeout(timer);
    el.style.opacity=0;
    setTimeout(()=>{el.remove();toastBusy=false;showToast()},180);
  }
  if(action){
    const button=document.createElement('button');button.textContent=action.label;
    button.onclick=()=>{button.disabled=true;action.fn();dismiss()};el.append(button);
  }
  $('#toasts').replaceChildren(el);
  hap(kind==='err'?'err':kind==='ok'?'ok':'light');
  timer=setTimeout(dismiss,action?7000:2800);
}
function notice(msg){
  if(!LS.session)return;
  const key=LS.prefix+'notices',log=read(key,[]);
  if(log[0]?.msg!==msg)LS.save(key,[{msg,at:todayISO()+' · '+localTime()},...log].slice(0,30));
}
function inbox(){
  const due=db.homework.filter(h=>!isDone(h)&&h.deadline&&daysLeft(h.deadline)<=3)
    .sort((a,b)=>a.deadline.localeCompare(b.deadline));
  const html=due.map(h=>'<button class="histitem inbox-item" data-act="task-open" data-id="'+esc(h.id)+'"><b>'+
    esc(fdate(h.deadline))+' · '+esc(subjectName(h.subject))+'</b><span>'+esc(h.text)+'</span></button>').join('');
  const log=read(LS.prefix+'notices',[]);
  openSheet('Уведомления','<div class="card"><div class="ct">Ближайшие и пропущенные сроки</div>'+
    (html||'<p class="muted">На ближайшие три дня всё сделано.</p>')+'</div><div class="card"><div class="ct">На этом устройстве</div>'+
    (log.map(x=>'<p class="event"><small>'+esc(x.at)+'</small>'+esc(x.msg)+'</p>').join('')||'<p class="muted">Новых сообщений нет</p>')+'</div>');
}
function syncLabel(){
  if(!storageOK)return 'Нет места для локальной копии';
  if(LS.conflicts.length)return 'Нужно сверить изменения';
  if(Object.keys(LS.queue).length)return 'Ждёт синхронизации';
  return online?'Синхронизировано':'Копия на устройстве';
}
function syncBanner(){
  if(!me)return;
  const pending=Object.keys(LS.queue).length, b=$('#banner');
  b.className='banner';
  const review=LS.conflicts.length>0;
  if(!storageOK||review||!online||pending){
    const message=!storageOK?'Хранилище недоступно. Не закрывай страницу до синхронизации.':
      review?'На другом устройстве есть изменения. Выбери версию.':
      !online?'Офлайн. '+(pending?'Изменения ждут отправки.':'Показана последняя копия.'):'Сохраняем изменения…';
    b.innerHTML='<span>'+esc(message)+'</span>'+(review?'<button data-act="review">Сверить</button>':
      !online?'<button data-act="retry">Повторить</button>':'');
  }else b.classList.add('hide');
  const label=$('#profileSync');if(label)label.textContent=syncLabel();
  document.body.classList.toggle('offline',!online);
}
function compareChanges(){
  const k=LS.conflicts[0];
  if(!k){closeSheet();return}
  const show=v=>Array.isArray(v)?v.map(x=>x.name||db.homework.find(h=>h.id===x)?.text||subjectName(x)||x).join(' · '):v;
  const card=(title,value,act)=>'<div class="card"><div class="ct">'+title+'</div><p class="pre">'+
    esc(show(value)||'Пусто')+'</p><button class="btn" data-act="'+act+'">Оставить эту версию</button></div>';
  openSheet('Сверить изменения',card('На этом устройстве',LS.queue[k]?.value,'keep-local')+card('В облаке',LS.base[k],'keep-remote'));
}
function showError(e){
  if(e.code==='LOGIN_REQUIRED'||e.code==='STALE'){
    if(e.code==='LOGIN_REQUIRED')LS.expire();
    document.body.classList.add('locked');location.reload();return;
  }
  if(e.code==='NETWORK'){online=false;syncBanner()}
  toast(e.message,'err');
}
function applyPersonal(){
  state.done=new Set(LS.get('done',[]));state.passed=new Set(LS.get('auto_done',[]));
  state.pinsTask=new Set(LS.get('pins_hw',[]));state.pinsSubject=new Set(LS.get('pins_subj',[]));
  state.dismissed=new Set(LS.get('dismissed',[]));state.order=LS.get('order',[]);state.views=LS.get('views',[]);
}
function applySnapshot(data){
  db=data.db; me=data.me;state.role=me.role;
  members=data.members||[];historyRows=data.history||[];myMarks=data.marks||[];
  CONTACTS=data.contacts||[];SESSION_EVENTS=data.events||[];
  applyPersonal();
  if(!canManage()){
    latestJournal++;loadingDay='';audit=[];journalRows=[];loadedDay='';clearSelected();$('#adminBody').replaceChildren();
    if(state.tab==='admin'){closeModal('#mEdit');closeModal('#mAtt');closeSheet();go('schedule')}
  }
  document.body.classList.remove('locked');
  $('#gate').hidden=true;$('#entryCode').value='';
  if(!document.activeElement?.matches('input,textarea,select')||state.tab==='schedule'||$('#mEdit').classList.contains('on'))refresh();
  else {renderChrome();pendingSync=true}
  if(canManage()&&state.tab==='schedule'&&loadedDay===state.date)loadJournal(state.date);
  syncBanner();
}
let syncing=null,syncAgain=false,saveTimer;
function synchronize(force=false){
  if(!LS.session)return;
  if(force)LS.version='';
  if(syncing){syncAgain=true;return syncing}
  syncing=(async()=>{
    try{
      await LS.flush();
      const data=await LS.snapshot();
      if(!data){syncAgain=true;return}
      online=true;
      if(data.time)serverOffset=Date.parse(data.time)-Date.now();
      if(data.db)applySnapshot(data);
      else {syncBanner();if(me)updateChrome()}
      $('#retry').hidden=true;
    }catch(e){
      if(e.code==='LOGIN_REQUIRED'||e.code==='STALE')return showError(e);
      online=false;
      if(!me){
        $('#gateMessage').textContent=e.message;$('#loginForm').hidden=true;$('#retry').hidden=false;
      }else{
        updateChrome();syncBanner();
        if(e.code!=='NETWORK')showError(e);
      }
    }
  })().finally(()=>{syncing=null;if(syncAgain){syncAgain=false;synchronize(true)}});
  return syncing;
}
LS.onEdit=()=>{
  clearTimeout(saveTimer);syncBanner();
  saveTimer=setTimeout(()=>synchronize(),550);
};
async function mutate(op,args={},success){
  let result;
  try{result=await LS.call(op,args)}
  catch(e){showError(e);if(['CONFLICT','ALREADY_MARKED'].includes(e.code))synchronize(true);return null}
  if(success)success(result);
  await synchronize(true);
  return result;
}
async function saveBatch(table,rows){
  const btn=$('#editSaveBtn');btn.disabled=true;$('#formError').hidden=true;
  try{return !!await mutate('save',{table,rows})}
  finally{btn.disabled=false}
}
function saveRow(table,row){return saveBatch(table,[{...row,revision:editCtx.revision}])}
async function deleteRows(table,ids){
  if(!isAdmin())return;
  const rows=db[table].filter(x=>ids.includes(x.id)).map(({id,revision})=>({id,revision}));
  if(!rows.length)return;
  const archived=await mutate('archive',{table,rows},clearSelected);
  if(archived)toast('В архиве · '+archived.length,'',{label:'Вернуть',fn:async()=>{
    if(await mutate('restore',{table,rows:archived}))toast('Восстановлено','ok')
  }});
}
function dismissEditor(){
  if($('#editSaveBtn').disabled)return;
  if(editing)askConfirm('Закрыть без сохранения?','Введённые данные останутся только в открытой форме.','Закрыть',()=>closeModal('#mEdit'));
  else closeModal('#mEdit');
}
function profileControls(){
  const row=(act,title)=>'<button class="btn ghost" data-act="'+act+'">'+title+'</button>';
  return '<div class="card settings"><div class="ct">Доступ и устройства</div>'+
    '<p class="muted">'+(me.linked?'Telegram привязан. ':'Роль · '+roleLabel(me.role)+'. ')+
    'Сессия на 30 дней. Сохрани резервный код перед выходом.</p>'+
    (inTg&&!me.linked?row('bind','Привязать Telegram'):'')+
    row('device','Войти на другом устройстве')+row('recovery','Создать резервный код')+
    (Object.keys(legacyProfile()).length&&!Object.keys(LS.base).length?row('legacy','Перенести старый прогресс'):'')+
    (tg?.isVersionAtLeast?.('8.0')&&tg.requestFullscreen?row('fullscreen',tg.isFullscreen?'Выйти из полного экрана':'На весь экран'):'')+
    row('inbox','Уведомления')+row('logout','Выйти на этом устройстве')+row('logout_all','Завершить все сеансы')+'</div>';
}
async function signOut(op){
  if(Object.keys(LS.queue).length){
    await synchronize();
    if(Object.keys(LS.queue).length){toast('Есть неотправленные изменения. Сначала синхронизируй профиль.','err');return}
  }
  try{
    await LS.call(op);
    LS.clear();document.body.classList.add('locked');location.reload();
  }catch(e){showError(e)}
}
function revealCode(title,msg,code){
  openSheet(title,'<div class="card settings"><p>'+esc(msg)+'</p><code class="private-code">'+esc(code)+
    '</code><button class="btn" data-act="copy-code">'+ic('copy',17)+'Скопировать код</button></div>');
}
async function deviceCode(action){
  const r=await mutate(action);
  if(r)revealCode(action==='device'?'Новое устройство':'Резервный код',action==='device'?
    'Введи на своём втором устройстве в течение 5 минут. Не отправляй этот код другим людям.':
    'Храни в менеджере паролей. Одноразовый код на 180 дней. Его использование закроет все старые сеансы.',r.code);
}
const photoData=new Map();
async function loadPhoto(img){
  const id=img.dataset.photo;
  if(!id)return;
  if(!photoData.has(id))photoData.set(id,LS.call('photo',{id}));
  try{
    const url=await photoData.get(id);
    if(!/^data:image\/jpeg;base64,/.test(url))throw Error('Фото недоступно');
    if(img.dataset.photo===id)img.src=url;
    if(photoData.size>15)photoData.delete(photoData.keys().next().value);
  }catch(e){photoData.delete(id);img.alt='Не удалось загрузить фото';if(e.code==='LOGIN_REQUIRED')showError(e)}
}
const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);loadPhoto(entry.target)}
}):null;
function observePhotos(){
  observer?.disconnect();
  for(const img of $$('figure img[data-photo]:not([src])'))observer?observer.observe(img):loadPhoto(img)
}

function clearSelected(){[state.selSchedule,state.selHomework,state.selMaterials].forEach(s=>s.clear())}
function cleanDate(){
  const d=todayISO();if(activeDate===d)return;
  const follow=state.date===activeDate;
  if(logFilter.day===activeDate){logFilter.day=d;logFilter.pair=''}
  activeDate=d;BASE_MON=mondayOf(parseISO(d));
  if(follow)state.date=d;
  state.weekOffset=Math.round((mondayOf(parseISO(state.date))-BASE_MON)/6048e5);
  refresh();
}
let activeDate=todayISO();
let audit=[];
const logFilter={day:todayISO(),pair:'',search:'',mode:'list'};
let attPairId=null;
let journalRows=[],loadedDay='',latestJournal=0,loadingDay='';
function activeMarks(){return canManage()?journalRows.slice():myMarks.slice()}
async function loadJournal(day){
  if(!day||!canManage()||!online)return;
  const epoch=++latestJournal;
  if(loadedDay!==day){journalRows=[];audit=[];loadedDay='';loadingDay=day}
  try{
    const data=await LS.call('journal',{day});
    if(epoch!==latestJournal||!canManage())return;
    loadedDay=day;loadingDay='';journalRows=data.marks;audit=data.events;
    if(state.tab==='admin'&&state.adminTab==='journal')renderLogItems();
    if($('#mAtt').classList.contains('on'))renderAttList();
    if(state.tab==='schedule'&&state.date===day)renderDay();
  }catch(e){if(epoch===latestJournal){loadingDay='';showError(e)}}
}
function memberOptions(){
  return '<option value="">Выбери студента</option>'+members.filter(m=>m.status==='active').map(m=>
    '<option value="'+esc(m.id)+'">'+esc(m.name)+(m.username?' · @'+esc(m.username):' · '+esc(m.id.slice(0,5)))+'</option>').join('');
}
async function markAttendance(pair){
  if(!pairById(pair)||!current(pairById(pair)))return toast('Отметиться можно во время пары','err');
  if(await mutate('mark',{pair}))toast('Присутствие подтверждено','ok')
}
async function addAttendance(){
  const member=$('#attInput').value;
  if(!member)return toast('Выбери студента','err');
  if(await mutate('mark',{pair:attPairId,member})){
    $('#attInput').value='';toast('Отметка добавлена','ok');loadJournal(pairById(attPairId).date);
  }
}
function deleteAttendance(id){
  const row=journalRows.find(x=>x.id===id);if(!row||!canManage())return;
  askConfirm('Снять отметку?',row.student+' · '+entryTitle(row),'Снять',async()=>{
    const r=await mutate('unmark',{id,revision:row.revision});
    if(r)toast('Отметка снята','',{label:'Вернуть',fn:()=>restoreMark(id,r.revision)})
  });
}
async function restoreMark(id,revision){
  if(await mutate('restore_mark',{id,revision}))toast('Отметка восстановлена','ok');
}
function roleLabel(role){return ({student:'Студент',starosta:'Староста',admin:'Администратор'})[role]||''}
function rosterPanel(){
  const html=members.map(m=>{
    const edit=m.id!==me.id && m.role!=='admin'&&(isAdmin()||m.role==='student');
    const btn=(act,title)=>'<button class="btn ghost xs" data-act="'+act+'" data-id="'+esc(m.id)+'">'+title+'</button>';
    return '<div class="card member" data-member="'+esc(norm(m.name+' '+m.username))+'"><b>'+esc(m.name)+'</b>'+
      '<p class="muted">'+roleLabel(m.role)+(m.username?' · @'+esc(m.username):'')+' · '+
      (({pending:'Приглашён',active:'Активен',revoked:'Доступ закрыт'})[m.status]||'Участник')+(m.linked?' · Telegram ✓':'')+'</p>'+
      (edit?'<div class="member-actions">'+btn('rename','Изменить')+
        (m.status==='pending'||isAdmin()?btn('reissue','Новый код'):'')+
        (isAdmin()&&m.status==='active'?btn('role',m.role==='student'?'Назначить старостой':'Снять роль'):'')+
        (m.status!=='revoked'?btn('revoke','Отозвать'):'')+'</div>':'')+'</div>';
  }).join('');
  return '<div class="toolbar"><input class="inp" type="search" data-field="roster" placeholder="ФИО или @username">'+
    '<button class="btn sm" data-act="invite">Пригласить</button></div><div class="stack">'+html+'</div>';
}
function editMember(id){
  const m=members.find(x=>x.id===id);
  editCtx={kind:'member',id:m?.id,version:m?.version};
  $('#formError').hidden=true;
  $('#editTitle').textContent=m?'Данные участника':'Пригласить в группу';
  $('#editLead').textContent='ФИО и ник нужны для поиска. Передай одноразовый код участнику лично.';
  $('#editBody').innerHTML='<label class="field">ФИО<input class="inp" id="fMember" value="'+esc(m?.name)+'" maxlength="100"></label>'+
    '<label class="field">Telegram · необязательно<input class="inp" id="fHandle" placeholder="@username" value="'+esc(m?.username)+'" maxlength="33"></label>'+
    (!m&&isAdmin()?'<label class="field">Роль<select class="inp" id="fRole"><option value="student">Студент</option><option value="starosta">Староста</option></select></label>':'');
  openModal('#mEdit');
}
async function saveMember(){
  const {id,version}=editCtx,name=fv('fMember').trim(), username=fv('fHandle').trim().replace(/^@/,'');
  if(name.length<2||!/^[a-zA-Z0-9_]{0,32}$/.test(username))return toast('Проверь ФИО и ник Telegram','err');
  $('#editSaveBtn').disabled=true;
  try{
    await mutate(id?'rename':'invite',{id,version,name,username,role:fv('fRole')||'student'},r=>{
      closeModal('#mEdit');if(r.code)inviteCode(r);else toast('Профиль обновлён','ok')
    });
  }finally{$('#editSaveBtn').disabled=false}
}
function inviteCode(r){
  revealCode('Приглашение','Отправь код лично. Он действует 72 часа и открывает один профиль.'+
    (r.bound?' Вводить только из ранее привязанного Telegram.':''),r.code);
}
function changeMember(op,id){
  const m=members.find(x=>x.id===id);if(!m)return;
  const title={role:'Изменить роль?',revoke:'Закрыть доступ?',reissue:'Выдать новый код?'}[op];
  const msg=op==='role'?'Новая роль · '+roleLabel(m.role==='student'?'starosta':'student'):
    'Старые сеансы и коды перестанут работать. Прогресс сохранится.';
  askConfirm(title,m.name+'. '+msg,'Подтвердить',()=>{
    mutate(op,{id,version:m.version,role:m.role==='student'?'starosta':'student'},r=>{
      if(r.code)inviteCode(r);else toast('Права обновлены','ok')
    });
  })
}
function adminSystem(){
  const verbs={save:'сохранение',archive:'в архив',restore:'восстановление',rename:'изменение',revoke:'отзыв',
    reissue:'перевыпуск',invite:'приглашение',bind:'привязка',role:'смена роли',device:'другое устройство',recovery:'резервный код',
    mark:'отметка',unmark:'снятие',restore_mark:'возврат',telegram:'Telegram'};
  const types={schedule:'Расписание',subjects:'Предметы',materials:'Материалы',homework:'Задания',attendance:'Посещаемость',
    login:'Вход',logout:'Выход',logout_all:'Выход везде',member:'Участник',issue:'Код',telegram:'Telegram'};
  return '<div class="card"><div class="ct">Последние действия</div><p class="muted">До 100 событий · московское время</p>'+
    historyRows.map(x=>{
      const [type,action]=x.action.split('.');
      const who=members.find(m=>m.id===x.target);
      return '<div class="event"><small>'+esc(x.at.slice(0,16).replace('T',' '))+' · '+esc(x.actor)+'</small>'+
      esc(types[type]||type)+(action?' · '+esc(verbs[action]||action):'')+(type==='member'&&who?' · '+esc(who.name):'')+'</div>';
    }).join('')+'</div>'+(isAdmin()?'<button class="btn ghost" data-act="backup">Скачать учебные данные</button>':'');
}

function attFor(id){return activeMarks().filter(r=>r.pair_id===id).sort((a,b)=>a.time.localeCompare(b.time))}
function pairById(id){return db.schedule.find(r=>r.id===id)}
function entryTitle(x){return x.start+' · '+x.subject}
function openAttModal(pairId){
  if(!canManage())return;
  const r=pairById(pairId);if(!r)return;
  attPairId=pairId;$('#attSubject').textContent=fdate(r.date)+' · '+r.time_start+' · '+r.subject;
  $('#attInput').innerHTML=memberOptions();openModal('#mAtt');loadJournal(r.date);renderAttList()
}
function renderAttList(){
  const rows=attFor(attPairId);
  if(pairById(attPairId)?.date!==loadedDay){$('#attList').textContent=online?'Загружаем список…':'Проверь соединение';return}
  $('#attList').innerHTML=rows.length?rows.map(a=>'<div class="histitem"><span style="flex:1;overflow-wrap:anywhere">'+esc(a.student)+'</span>'+
    '<span class="when">'+esc(a.time)+'</span>'+deleteButton(a)+'</div>').join(''):'<div class="empty">Пока нет отметок</div>';
}
function deleteButton(a){
  return '<button class="mini danger" data-act="att-delete" data-id="'+esc(a.id)+'" aria-label="Удалить отметку">'+ic('trash',15)+'</button>'
}
function copyAttendance(){
  const rows=attFor(attPairId);if(!rows.length){toast('Список пуст');return}
  const s=$('#attSubject').textContent+NL+rows.map((r,i)=>(i+1)+'. '+r.student+' ('+r.time+')').join(NL);
  copyText(s).then(ok=>{if(ok)toast('Список скопирован','ok')})
}
function renderAttendanceHistory(){
  const box=$('#attHistory'),name=norm(myName());
  if(!box)return;
  const mine=myMarks.slice()
    .sort((a,b)=>(b.day+b.start).localeCompare(a.day+a.start));
  const completed=new Set(db.schedule.filter(r=>pairVisible(r) && (r.date<todayISO()||
    (r.date===todayISO()&&toMin(r.time_end)<=nowMin()))).map(r=>r.id));
  const attended=new Set(mine.filter(r=>completed.has(r.pair_id)).map(r=>r.pair_id));
  const rate=$('#attRate');
  if(!online){box.textContent='История доступна при подключении к сети.';return}
  if(rate)rate.textContent=name&&completed.size?Math.round(attended.size*100/completed.size)+'%':'—';
  const summary=completed.size?'Завершённые пары с отметкой · '+attended.size+' из '+completed.size:'Завершённых пар пока нет';
  box.innerHTML=!name?'Укажи имя в профиле, чтобы увидеть историю.':
    '<p class="muted">'+summary+'</p>'+mine.map(a=>'<div class="histitem">'+ic('check',14)+
    '<span style="flex:1;min-width:0">'+esc(entryTitle(a))+'</span><span class="when">'+esc(fdate(a.day))+' · '+esc(a.time)+'</span></div>').join('');
}
function showLog(r){
  if(!canManage())return;state.adminTab='journal';logFilter.day=r?r.date:todayISO();
  logFilter.pair=r?r.id:'';logFilter.search='';logFilter.mode='list';go('admin')
}
function openAdmin(){
  if(!canManage())return;
  if(state.tab==='admin'){go('schedule');return}
  showLog(null);
}
function logPairs(){return pairsOn(logFilter.day)}
function pairOptions(){
  const pairs=logPairs(), seen=new Set(pairs.map(r=>r.id));
  const options=pairs.map(r=>[r.id,r.time_start+' · '+r.subject]);
  audit.filter(r=>r.day===logFilter.day&&!seen.has(r.pair_id)).forEach(r=>{
    if(!seen.has(r.pair_id)){options.push([r.pair_id,entryTitle(r)+' (архив)']);seen.add(r.pair_id)}
  });
  if(!seen.has(logFilter.pair))logFilter.pair='';
  return '<option value="">Все пары</option>'+options.map(([id,title])=>
    '<option value="'+esc(id)+'"'+(id===logFilter.pair?' selected':'')+'>'+esc(title)+'</option>').join('')
}
function journalPanel(){
  return '<section id="journal"><div class="card ledger"><div class="ledger-head"><h2>Журнал отметок</h2>'+
    '<button class="btn ghost xs" data-act="export-log" aria-label="Экспорт CSV">'+ic('download',15)+'CSV</button></div>'+
    '<div class="datebar"><button data-act="log-prev" aria-label="День назад">'+ic('left',18)+'</button>'+
    '<label class="input-date">'+ic('calendar',15)+esc(fshort(parseISO(logFilter.day)))+' '+parseISO(logFilter.day).getFullYear()+
    '<input type="date" aria-label="Дата журнала" data-field="log-day" class="inp" value="'+logFilter.day+'"></label>'+
    '<button data-act="log-next" aria-label="День вперёд">'+ic('right',18)+'</button>'+
    '<button class="btn ghost xs" data-act="log-today">Сегодня</button></div>'+
    '<select class="inp" data-field="log-pair" aria-label="Занятие">'+pairOptions()+'</select>'+
    '<div class="log-search">'+ic('search',17)+'<input type="search" class="inp" aria-label="Поиск по имени" data-field="log-search" placeholder="Найти студента" value="'+esc(logFilter.search)+'"></div>'+
    '<div class="segments"><button data-act="log-list">Список</button><button data-act="log-events">Действия</button></div></div>'+
    '<div id="logItems" aria-live="polite"></div></section>';
}
function filteredEntries(){
  const q=norm(logFilter.search);
  return (logFilter.mode==='list'?activeMarks():audit.slice()).reverse().filter(r=>
    r.day===logFilter.day && (!logFilter.pair||r.pair_id===logFilter.pair)&&(!q||norm(r.student).includes(q)))
    .sort((a,b)=>b.at.localeCompare(a.at))
}
function actionName(r){
  if(r.action==='delete')return 'Снято вручную';
  if(r.action==='restore')return 'Восстановлено';
  return r.source==='manual'?'Добавлено вручную':'Самостоятельно'
}
function renderLogItems(){
  if(!canManage()||!$('#logItems'))return;
  if(loadedDay!==logFilter.day){$('#logItems').textContent=online?'Загружаем журнал…':'Журнал доступен при подключении';return}
  const list=logFilter.mode==='list',rows=filteredEntries();
  $$('.segments button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0?list:!list)));
  const n=rows.length,people=new Set(rows.map(r=>r.member_id)).size;
  const pair=pairById(logFilter.pair);
  let lead=n+' '+(list?plural(n,'отметка','отметки','отметок'):plural(n,'действие','действия','действий'));
  if(list)lead+=' · '+people+' '+plural(people,'студент','студента','студентов');
  $('#logItems').innerHTML='<div class="log-summary"><b>'+lead+'</b>'+
    (pair&&list&&pair.date<=todayISO()?'<button class="btn sm" data-act="att-open" data-id="'+esc(pair.id)+'">'+ic('plus',14)+'Вручную</button>':
    '<button class="btn ghost sm" data-act="log-copy" aria-label="Скопировать список">'+ic('copy',15)+'Копировать</button>')+'</div>'+
    (n?'<div class="card log-rows">'+rows.map(r=>{
      const ini=r.student.split(/\s+/).slice(0,2).map(w=>w.charAt(0)).join('').toUpperCase();
      const label=list?(r.source==='manual'?'Вручную':'Самостоятельно'):actionName(r);
      return '<div class="log-entry '+(list?'':r.action)+'"><span class="initials">'+esc(ini)+'</span>'+
        '<div class="log-who"><b>'+esc(r.student)+'</b><div>'+esc(entryTitle(r))+'</div><small>'+label+(!list?' · '+esc(r.actor):'')+
        (!list && r.at.slice(0,10)!==r.day?' · '+fdate(r.at.slice(0,10)):'')+'</small></div>'+
        '<time>'+esc(list?r.time:r.at.slice(11,19))+'</time>'+(list?deleteButton(r):r.action==='delete'&&audit.filter(x=>x.id===r.id).at(-1)?.revision===r.revision?'<button class="mini" data-act="restore-mark" data-id="'+esc(r.id)+'" data-revision="'+esc(r.revision)+'" aria-label="Восстановить">'+ic('undo',16)+'</button>':'')+'</div>';
    }).join('')+'</div>':'<div class="empty"><div class="eic">'+ic('users',21)+'</div>'+
      (logFilter.search?'По этому имени ничего нет':'За выбранную дату записей нет')+'</div>')+
    '<p class="muted footnote">Время по Москве · каждое изменение хранится в журнале.</p>';
}
function exportJournal(toClipboard){
  const rows=filteredEntries(),list=logFilter.mode==='list';
  if(!rows.length){toast('По фильтру нет записей');return}
  if(toClipboard){
    const lines=rows.map(r=>[r.student,entryTitle(r),list?r.time:r.at.replace('T',' '),list?'':actionName(r)].filter(Boolean).join(' · '));
    copyText([fdate(logFilter.day),...lines].join(NL)).then(ok=>{if(ok)toast('Скопировано','ok')});return
  }
  const file=makeReport(rows,list);
  const name='journal-'+logFilter.day+'-'+logFilter.mode+'.csv';
  const href='data:text/csv;charset=utf-8,'+encodeURIComponent(file.csv);
  openSheet('Выгрузка журнала',
    '<div class="card"><div class="ct">'+ic('calendar',16)+esc(fdate(logFilter.day))+' · '+(list?'Список':'Действия')+'</div>'+
    '<p class="muted">Строк в выгрузке · '+rows.length+'. Учтены выбранные фильтры.</p>'+
    '<div class="export-preview">'+rows.slice(0,4).map(r=>'<div><b>'+esc(r.student)+'</b><span>'+esc(list?r.time:r.at.slice(11,19))+'</span></div>').join('')+'</div></div>'+
    '<a class="btn export-btn" download="'+esc(name)+'" href="'+esc(href)+'">'+ic('download',17)+'Скачать CSV</a>'+
    '<button class="btn ghost" id="excelCopy">'+ic('copy',17)+'Скопировать для Excel</button>'+
    '<p class="muted">Если на телефоне файл не скачивается, скопируй таблицу и вставь её в ячейку A1.</p>');
  $('#excelCopy').onclick=()=>copyText(file.tsv).then(ok=>{if(ok)toast('Таблица скопирована','ok')});
}
function makeReport(rows,list){
  const fields=[['Дата пары','Начало','Дисциплина','Имя','Время отметки','Способ','Событие','Время события (МСК)','Автор изменения']];
  for(const r of rows)fields.push([r.day,r.start,r.subject,r.student,r.time,r.source==='manual'?'Вручную':'Самостоятельно',
    list?'Присутствует':actionName(r),r.at.replace('T',' '),r.actor||'']);
  const values=fields.map(row=>row.map(v=>{
    let s=String(v||'').replace(/[\r\n\t]+/g,' ');
    return /^\s*[=+@-]/.test(s)?"'"+s:s;
  }));
  const csvCell=s=>'"'+s.replace(/"/g,'""')+'"';
  const csv='\uFEFF'+values.map(r=>r.map(csvCell).join(';')).join('\r\n');
  return {csv,tsv:values.map(r=>r.join('\t')).join('\r\n')};
}
function setLogDay(ds){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(ds)){renderAdmin();return}
  logFilter.day=ds;logFilter.pair='';renderAdmin()
}
function offsetLogDay(n){
  const d=parseISO(logFilter.day);d.setDate(d.getDate()+n);setLogDay(iso(d))
}

/* ═════ рендер ═════ */
function refresh(){renderChrome();renderView(state.tab)}
function renderChrome(){
  var n=db.homework.filter(h=>isHot(h)&&!isDone(h)).length;
  ['#badge','#badgeDesk'].forEach(function(k){var b=$(k);if(b){b.textContent=n;b.classList.toggle('hide',!n)}});
  updateChrome();
  var rb=$('#roleBadge');if(rb){rb.textContent=state.role==='admin'?'Администратор':state.role==='starosta'?'Староста':'Гость';rb.className='pill '+(state.role==='student'?'':'info')}
  var d=$('#densityBtn');if(d){d.innerHTML=ic(state.density==='compact'?'rowsTight':'rows',17);d.setAttribute('data-painted','1')}
  if(state.tab==='schedule')renderAlerts();
}
function renderView(tab){
  if(tab==='schedule')renderSchedule();
  else if(tab==='subjects')renderSubjects();
  else if(tab==='tasks')renderTasks();
  else if(tab==='session')renderSession();
  else if(tab==='materials')renderMaterials();
  else if(tab==='profile')renderProfile();
  else if(tab==='admin')renderAdmin();
  paintIcons();
}
function ringHTML(pct,label,value,color,size){
  var r=(size-9)/2,c=2*Math.PI*r,off=c*(1-clamp(pct,0,1));
  return '<div class="ring" style="width:'+size+'px;height:'+size+'px">'+
  '<svg width="'+size+'" height="'+size+'"><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" stroke="var(--s4)" stroke-width="6" fill="none"/>'+
  '<circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" stroke="'+color+'" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" style="transition:stroke-dashoffset .45s var(--ease)"/></svg>'+
  '<div class="val"><b>'+esc(value)+'</b><span>'+esc(label)+'</span></div></div>';
}
function renderAlerts(){
  var box=$('#alerts');if(!box)return;
  var by=Object.create(null);
  db.homework.forEach(function(h){
    if(isDone(h))return;
    var d=daysLeft(h.deadline),key='n_'+h.id+'_'+h.deadline;
    if(state.dismissed.has(key))return;
    var t=null,fire=false;
    if(d===0){
      
      t='Сегодня дедлайн';fire=true;
    } else if(d===1)t='Завтра дедлайн';
    else if(d===2)t='Через 2 дня';
    if(t&&!by[h.subject])by[h.subject]={key:key,t:t,fire:fire,h:h};
  });
  var list=Object.keys(by).map(function(k){return by[k]}).slice(0,3);
  box.innerHTML=list.map(function(n){
    return '<div class="alert'+(n.fire?' fire':'')+'"><span class="ai">'+ic(n.fire?'flame':'bell',14)+'</span>'+
    '<button class="txt" data-act="task-open" data-id="'+esc(n.h.id)+'"><b>'+n.t+' · '+esc(subjectName(n.h.subject))+'</b><div class="clamp2" style="color:var(--tx2)">'+esc(n.h.text)+'</div></button>'+
    '<button class="ibtn sm" data-act="alert-dismiss" data-key="'+esc(n.key)+'" aria-label="Скрыть">'+ic('x',13)+'</button></div>';
  }).join('');
}
const palette = {
  org:['#3b94ff','#1863bc','#99d3ff'], philosophy:['#9e75ff','#7246c0','#d0b3ff'],
  history:['#eb984a','#99520c','#ffc088'],linal:['#6076ff','#3c54bb','#afc4ff'],
  matan:['#e77091','#9f3159','#ffb5cc'],it:['#3597f5','#1e57a9','#9fd2ff'],
  infopravo:['#17bdaa','#066854','#84f1dd'],pe:['#20bf95','#157358','#a2f9d7']
};
function ink(id){
  const p=palette[id]||['#608bf4','#2256b7','#b7d5ff'];
  return '--dot:'+p[0]+';--tag:'+p[document.documentElement.classList.contains('dark')?2:1]+';--tint:'+tint(p[0],.135);
}
function plural(n,one,few,many){
  return n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many
}
function minsLeft(n){return (n>=60?Math.floor(n/60)+' ч ':'')+(n%60?n%60+' мин':'')}
function current(r){return r.date===todayISO() && toMin(r.time_start)<=nowMin() && nowMin()<toMin(r.time_end)}
function heroClock(){
  const rows=pairsOn(state.date), today=state.date===todayISO();
  const live=rows.find(current), next=rows.find(r=>toMin(r.time_start)>nowMin());
  let status=rows.length?rows[0].time_start+' – '+rows[rows.length-1].time_end:'Нет занятий';
  let active=false;
  if(today && rows.length){
    if(live){active=true;status='Идёт пара · ещё '+minsLeft(toMin(live.time_end)-nowMin())}
    else if(next){status='До пары '+minsLeft(toMin(next.time_start)-nowMin())}
    else status='Занятия закончились';
  }
  $('#skyStatus').innerHTML=(active?'<i class="live-pip"></i>':ic(rows.length?'clock':'sparkle',15))+'<span>'+esc(status)+'</span>';
  $('#mPairs').textContent=pairsOn(todayISO()).length;
  $('#mDone').textContent=db.homework.filter(isDone).length+'/'+db.homework.length;
  const exams=db.schedule.filter(r=>r.type==='Экзамен' && r.date>=todayISO() && pairVisible(r)).sort((a,b)=>a.date.localeCompare(b.date));
  $('#mExam').textContent=exams.length?(daysLeft(exams[0].date) || 'Сегодня')+(exams[0].date!==todayISO()?' дн.':''):'—';
}
function renderSchedule(){
  if(online&&canManage()&&state.date!==loadedDay&&state.date!==loadingDay)loadJournal(state.date);
  const d=parseISO(state.date),mon=weekMonday(state.weekOffset),grid=$('#weekGrid');
  const sun=new Date(mon);sun.setDate(mon.getDate()+6);
  $('#heroWeekday').textContent=WDL[d.getDay()];
  $('#heroDate').textContent=fdate(state.date);
  heroClock();
  $('#weekRange').textContent=mon.getMonth()===sun.getMonth()?mon.getDate()+' – '+fdate(iso(sun)):weekRange(state.weekOffset);
  $('#weekKind').textContent=weekKind(state.weekOffset);
  grid.innerHTML='';
  for(let i=0;i<7;i++){
    const day=new Date(mon);day.setDate(mon.getDate()+i);
    const ds=iso(day),rows=pairsOn(ds),n=rows.length;
    const b=document.createElement('button');
    b.className='day'+(ds===state.date?' on':'')+(ds===todayISO()?' today':'')+(!n?' off':'');
    b.dataset.act='day-pick';b.dataset.date=ds;b.setAttribute('aria-pressed',String(ds===state.date));
    b.setAttribute('aria-label',WDL[day.getDay()]+', '+fdate(ds)+', '+n+' '+plural(n,'пара','пары','пар'));
    b.innerHTML='<span class="n">'+WD[day.getDay()]+'</span><span class="d">'+day.getDate()+'</span>'+
      '<span class="c">'+rows.slice(0,5).map(r=>'<i style="'+ink(sid(r.subject))+'"></i>').join('')+'</span>';
    grid.appendChild(b);
  }
  renderDay();
}
function renderDay(){
  const rows=pairsOn(state.date), box=$('#dayList'), today=state.date===todayISO();

  $('#dayTitle').textContent=today?'Сегодня':(daysLeft(state.date)===1?'Завтра':'Занятия');
  $('#dayCount').textContent=rows.length?'· '+rows.length+' '+plural(rows.length,'пара','пары','пар'):'';
  $('.today-btn').classList.toggle('hide',today);
  $('#daySpan').classList.toggle('hide',!today||!rows.length);
  $('#daySpan').innerHTML=rows.length?ic('clock',14)+esc(rows[0].time_start)+' – '+esc(rows[rows.length-1].time_end):'';
  if(!rows.length){
    const next=db.schedule.filter(r=>r.date>state.date&&pairVisible(r)).sort((a,b)=>a.date.localeCompare(b.date))[0];
    box.innerHTML=('<div class="empty"><div class="eic">'+ic('sparkle',21)+'</div>В этот день пар нет</div>')+
      (next?'<button class="btn ghost" data-act="jump-day" data-date="'+esc(next.date)+'">Ближайшая пара · '+fdate(next.date)+ic('right',15)+'</button>':'');
    return
  }
  box.innerHTML=rows.map(r=>{
    const sid0=sid(r.subject),id=esc(r.id),live=current(r),manage=canManage(), n=attFor(r.id).length;
    const marked=myMarks.filter(x=>x.pair_id===r.id).some(x=>x.member_id===me?.id);
    const length=Math.max(1,toMin(r.time_end)-toMin(r.time_start));
    const pct=Math.round(clamp((nowMin()-toMin(r.time_start))/length,0,1)*100);
    const types={'Экзамен':'Экз.','Коллоквиум':'Колл.','Доп. ПЗ':'Доп.'};
    const tags='<span class="tag">'+esc(types[r.type]||r.type)+'</span>';
    let controls='';
    if(today){
      if(marked)controls='<button disabled class="btn sm marked">'+ic('verify',16)+'Вы отмечены</button>';
      else if(live)controls='<button class="btn sm" data-act="att-mark" data-id="'+id+'">'+ic('verify',16)+'Я на паре</button>';
      else if(toMin(r.time_start)>nowMin())controls='<button class="btn sm waiting" data-act="pair-open" data-id="'+id+'">'+ic('book',16)+'Что подготовить</button>';
      else controls='<span class="timeleft">'+ic('clock',14)+'Пара завершена</span>';
    }
    if(manage && state.date<=todayISO())controls+='<button class="btn sm people ghost" data-act="att-open" data-id="'+id+'" aria-label="Управлять списком">'+ic('users',15)+n+'</button>';
    return '<article tabindex="0" class="pair'+(live?' live':'')+'" style="'+ink(sid0)+'" data-act="pair-open" data-id="'+id+'">'+
      '<div class="time"><b>'+esc(r.time_start)+'</b><i>'+esc(r.time_end)+'</i>'+tags+'</div>'+
      '<div class="body"><span class="arrow">'+ic('right',17)+'</span><h3>'+esc(r.subject)+'</h3>'+
      '<div class="meta"><span class="room">'+ic('map',14)+esc(r.room||'Аудитория уточняется')+'</span>'+
      (r.teacher?'<span>'+ic('person',14)+esc(r.teacher)+'</span>':'')+'</div>'+
      (r.note?'<div class="note">'+ic('info',14)+'<span>'+esc(r.note)+'</span></div>':'')+
      (live?'<div class="runway" role="progressbar" aria-label="Прошло времени на паре" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div>':'')+
      (controls?'<div class="attrow">'+controls+'</div>':'')+'</div></article>';
  }).join('');
}
function jumpDay(ds){
  state.date=ds;state.weekOffset=Math.round((mondayOf(parseISO(ds))-BASE_MON)/6048e5);
  renderSchedule();window.scrollTo(0,0);
}
function bindCalendar(){
  const calendar=$('.calendar-glass');
  let from=null,swiped=false;
  calendar.addEventListener('touchstart',e=>{
    from=e.touches.length===1?e.touches[0]:null;swiped=false;
  },{passive:true});
  calendar.addEventListener('touchend',e=>{
    if(!from||!e.changedTouches.length)return;
    const dx=e.changedTouches[0].clientX-from.clientX,dy=e.changedTouches[0].clientY-from.clientY;
    from=null;
    if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.7)return;
    swiped=true;
    selectWeek(state.weekOffset+(dx<0?1:-1));renderSchedule();hap('light');
    setTimeout(()=>{swiped=false},350)
  },{passive:true});
  calendar.addEventListener('click',e=>{if(swiped){e.stopPropagation();swiped=false}},true);
}
function teachersFor(subject){
  return [...new Set(db.schedule.filter(pair=>sid(pair.subject)===subject.id).map(pair=>pair.teacher).filter(Boolean))].join(' · ');
}
function subjectCard(s){
  const files=db.materials.filter(m=>m.subject===s.id).length;
  const next=db.schedule.find(p=>p.date>=todayISO()&&pairVisible(p)&&sid(p.subject)===s.id);
  const pinned=state.pinsSubject.has(s.id);
  return '<article class="subj catalog" tabindex="0" style="'+ink(s.id)+'" data-act="subject-open" data-id="'+esc(s.id)+'">'+
    '<div class="catalog-head"><span class="monogram">'+esc(code(s.id)==='··'?s.name.slice(0,2).toUpperCase():code(s.id))+'</span>'+
    '<button class="pinbtn'+(pinned?' on':'')+'" data-act="pin-subject" data-id="'+esc(s.id)+'" aria-label="Закрепить" aria-pressed="'+pinned+'">'+ic('pin',17)+'</button></div>'+
    '<div class="subject-name">'+esc(s.name)+'</div><p>'+esc(teachersFor(s)||'Преподаватель уточняется')+'</p>'+
    '<div class="catalog-bottom"><button class="file-link" data-act="subject-links" data-id="'+esc(s.id)+'">'+ic('folder',15)+'Файлы · '+files+'</button>'+
    '<small>'+(next?esc(fdate(next.date)):state.passed.has(s.id)?'Сдано':'')+'</small></div></article>';
}

function renderSubjects(){
  var q=state.subjQ.toLowerCase().trim();
  var list=db.subjects.filter(function(s){
    if(!q)return true;
    return (s.name+' '+teachersFor(s)+' '+(s.auto||'')+' '+(s.teacher||'')+' '+(s.lessons||'')+' '+(s.exam||'')+' '+(s.cheat||'')).toLowerCase().indexOf(q)>=0;
  });
  function matN(id){return db.materials.filter(function(m){return m.subject===id}).length}
  function hasExam(id){return db.schedule.some(function(r){return r.type==='Экзамен'&&sid(r.subject)===id})}
  if(state.subjSort==='name')list.sort(function(a,b){return a.name.localeCompare(b.name,'ru')});
  if(state.subjSort==='exam')list.sort(function(a,b){return (hasExam(b.id)-hasExam(a.id))||a.name.localeCompare(b.name,'ru')});
  if(state.subjSort==='materials')list.sort(function(a,b){return matN(b.id)-matN(a.id)});
  var pinned=list.filter(function(s){return state.pinsSubject.has(s.id)});
  var passed=list.filter(function(s){return state.passed.has(s.id)&&!state.pinsSubject.has(s.id)});
  var rest=list.filter(function(s){return !state.pinsSubject.has(s.id)&&!state.passed.has(s.id)});
  $('#subjectPinnedHead').classList.toggle('hide',!pinned.length);
  $('#subjectPinned').innerHTML=pinned.map(subjectCard).join('');
  $('#subjectPassedHead').classList.toggle('hide',!passed.length);
  $('#subjectPassed').innerHTML=passed.map(subjectCard).join('');
  $('#subjectCount').textContent=rest.length;
  $('#subjectList').innerHTML=rest.map(subjectCard).join('')||(list.length?'':'<div class="empty"><div class="eic">'+ic('search',20)+'</div>Ничего не найдено</div>');
}
var TASK_FILTERS=[['active','Активные'],['hot','Срочные'],['all','Все'],['over','Просроченные'],['done','Сделанные']];
function taskMatch(h,f){
  var d=daysLeft(h.deadline);
  if(f==='hot')return isHot(h)&&!isDone(h);
  if(f==='done')return isDone(h);
  if(f==='over')return d!==null&&d<0&&!isDone(h);
  if(f==='active')return !isDone(h);
  return true;
}
function taskCard(h){
  const done=isDone(h),pinned=state.pinsTask.has(h.id);
  const d=daysLeft(h.deadline),hot=!done&&(h.urgent||d!==null&&d<1);
  const due=done?'Выполнено':d===null?'Без срока':d===0?'Сегодня':d===1?'Завтра':(d<0?'До ':'')+fdate(h.deadline);
  return '<article class="task checklist'+(done?' done':'')+'" tabindex="0" data-act="task-open" data-id="'+esc(h.id)+'">'+
    '<button class="check-task" data-act="task-check" data-id="'+esc(h.id)+'" aria-pressed="'+done+'" aria-label="'+
    (done?'Вернуть в работу':'Выполнить')+'"><i>'+(done?ic('check',16):'')+'</i></button>'+
    '<div class="task-content"><small>'+esc(subjectName(h.subject))+'</small><p class="clamp2">'+esc(h.text)+'</p>'+
    '<div class="due'+(hot?' late':'')+'">'+ic(done?'check':'calendar',13)+esc(due)+
    (h.urgent&&!done?' · Высокий приоритет':'')+'</div></div>'+
    '<button class="pinbtn'+(pinned?' on':'')+'" data-act="pin-task" data-id="'+esc(h.id)+'" aria-label="Закрепить">'+ic('pin',15)+'</button></article>';
}
function taskTimeline(rows){
  if(state.taskSort!=='deadline'||state.taskFilter==='done')return rows.map(taskCard).join('');
  let prev='';
  return rows.map(h=>{
    const d=daysLeft(h.deadline);
    const key=d===null?'Без срока':d<0?'Пропущенные сроки':d===0?'Сегодня':d<=7?'Ближайшая неделя':'Позже';
    const title=prev===key?'':'<h3 class="time-group">'+key+'</h3>';
    prev=key;return title+taskCard(h);
  }).join('');
}

function renderTasks(){
  const left=db.homework.filter(h=>!isDone(h)).length;
  $('#taskSummary').textContent=left?'Осталось · '+left:'Всё готово';
  $('#taskChips').innerHTML=TASK_FILTERS.map(function(f){
    var n=db.homework.filter(function(h){return taskMatch(h,f[0])}).length;
    return '<button class="chip'+(state.taskFilter===f[0]?' on':'')+'" data-act="task-filter" data-f="'+f[0]+'">'+
    (f[0]==='hot'?ic('flame',12):f[0]==='done'?ic('check',12):'')+f[1]+'<span class="n">'+n+'</span></button>';
  }).join('');
  $('#viewsRail').classList.toggle('hide',!state.views.length);
  $('#taskViews').innerHTML=state.views.map(function(v,i){
    return '<button class="chip" data-act="view-apply" data-i="'+i+'">'+ic('bookmark',12)+esc(v.name)+
    '<span class="kill" data-act="view-delete" data-i="'+i+'">'+ic('x',9)+'</span></button>';
  }).join('');
  var q=state.taskQ.toLowerCase().trim();
  var list=db.homework.filter(function(h){
    if(q&&h.text.toLowerCase().indexOf(q)<0&&subjectName(h.subject).toLowerCase().indexOf(q)<0)return false;
    return taskMatch(h,state.taskFilter);
  });
  if(state.taskSort==='deadline')list.sort(function(a,b){return (a.deadline||'9999').localeCompare(b.deadline||'9999')});
  if(state.taskSort==='subject')list.sort(function(a,b){return subjectName(a.subject).localeCompare(subjectName(b.subject),'ru')});
  if(state.taskSort==='custom'){var o=state.order;list.sort(function(a,b){var x=o.indexOf(a.id),y=o.indexOf(b.id);return (x<0?999:x)-(y<0?999:y)})}
  var total=db.homework.length,dn=db.homework.filter(isDone).length,pct=total?Math.round(100*dn/total):0;
  $('#taskProgress').innerHTML='<div class="progcard"><div class="hd"><b>Выполнено '+dn+' из '+total+'</b><i>'+pct+'%</i></div><div class="prog"><i style="width:'+pct+'%"></i></div></div>';
  var pinned=list.filter(function(h){return state.pinsTask.has(h.id)});
  var rest=list.filter(function(h){return !state.pinsTask.has(h.id)});
  $('#taskPinnedHead').classList.toggle('hide',!pinned.length);
  $('#taskPinned').innerHTML=pinned.map(taskCard).join('');
  var flat=state.taskSort!=='subject'||state.taskFilter==='over'||state.taskFilter==='done';
  $('#taskMainHead').classList.toggle('hide',!rest.length);
  $('#taskMainTitle').textContent=flat?({over:'Просроченные',done:'Сделанные'}[state.taskFilter]||(state.taskSort==='custom'?'Мой порядок':'По дедлайну')):'По предметам';
  $('#taskCount').textContent=rest.length;
  var g=$('#taskGrouped'),f=$('#taskFlat');
  if(flat){g.innerHTML='';f.innerHTML=taskTimeline(rest)}
  else{
    f.innerHTML='';
    var by=Object.create(null);rest.forEach(function(h){(by[h.subject]=by[h.subject]||[]).push(h)});
    g.innerHTML=Object.keys(by).map(function(k){
      var items=by[k],open=state.openGroups.has(k)||state.taskFilter==='hot',d2=items.filter(isDone).length;
      return '<div class="group'+(open?' open':'')+'" style="'+scv(k)+'">'+
      '<div class="gh" data-act="group-toggle" data-key="'+esc(k)+'"><span class="code">'+code(k)+'</span>'+
      '<b>'+esc(subjectName(k))+'</b><span class="n">'+d2+'/'+items.length+'</span><span class="cv">'+ic('right',15)+'</span></div>'+
      '<div class="gb">'+items.map(taskCard).join('')+'</div></div>';
    }).join('');
  }
  if(!list.length){g.innerHTML='';f.innerHTML='<div class="empty"><div class="eic">'+ic('tasks',20)+'</div>Здесь пусто. Смените фильтр или добавьте задание в админ-панели.</div>'}
}
function renderSession(){
  const dates=db.schedule.filter(r=>pairVisible(r)&&['Экзамен','Зачёт'].includes(r.type)).map(r=>({d:r.date,s:sid(r.subject)||r.subject,n:r.type+' · '+r.time_start+' · '+r.room}));
  var sorted=SESSION_EVENTS.filter(x=>!dates.some(y=>x.s===y.s&&(x.d===y.d||!x.d))).concat(dates).sort(function(a,b){return (a.d||'9999').localeCompare(b.d||'9999')});
  var next=null;sorted.forEach(function(e){if(!next&&e.n.indexOf('Экзамен')>=0&&e.d>=todayISO())next=e});
  var doneS=db.subjects.filter(s=>state.passed.has(s.id)).length,totS=db.subjects.length,pctS=totS?doneS/totS:0;
  $('#sessionRing').innerHTML=ringHTML(pctS,'сдано',doneS+'/'+totS,'#0B57A4',64);
  $('#sessionTitle').textContent=next?('Следующий экзамен · '+fdate(next.d)):'Все экзамены позади';
  $('#sessionSub').textContent=(next?(subjectName(next.s)+' · осталось '+Math.max(0,daysLeft(next.d))+' дн. · '):'')+'сдано предметов: '+doneS+' из '+totS;
  $('#sessionList').innerHTML=sorted.map(function(e){
    var label='скоро',cls='',past=false;
    if(e.d&&e.d<todayISO()){label='прошло';past=true} else if(e.n.indexOf('Экзамен')>=0){label='экзамен';cls='exam'}
    else if(!e.d)label='дата уточняется';
    
    else if(e.d===todayISO()){label='сегодня';cls='credit'}
    else if(daysLeft(e.d)<=7)cls='colloq';
    var dd=e.d?parseISO(e.d):null;
    return '<div class="tlitem'+(past?' past':'')+'" style="'+scv(e.s)+'"><div class="tlcard">'+
    '<div class="dt"><b class="mono">'+(dd?dd.getDate():'—')+'</b><span>'+(dd?MS[dd.getMonth()]:'дата')+'</span></div>'+
    '<div class="info"><span class="tag '+cls+'">'+label+'</span><h3>'+esc(subjectName(e.s))+'</h3><p>'+esc(e.n)+'</p></div></div></div>';
  }).join('');
}
var MAT_LABELS={'Домашнее задание':'ДЗ','К сессии / Билеты':'К сессии','Конспект / С пары':'Конспекты'};
function renderMaterials(){
  var sel=$('#materialSubject'),sig=db.subjects.map(function(s){return s.id+s.name}).join(',');
  if(sel.getAttribute('data-sig')!==sig){
    sel.innerHTML='<option value="">Все предметы</option>'+db.subjects.map(function(s){return '<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>'}).join('');
    sel.value=state.matSubject;sel.setAttribute('data-sig',sig);
  }
  var cats=Object.create(null);db.materials.forEach(function(m){if(m.category)cats[m.category]=1});
  $('#materialChips').innerHTML='<button class="chip'+(state.matCat==='all'?' on':'')+'" data-act="mat-cat" data-c="all">'+ic('grid',12)+'Все<span class="n">'+db.materials.length+'</span></button>'+
  Object.keys(cats).sort(function(a,b){return a.localeCompare(b,'ru')}).map(function(c){
    var n=db.materials.filter(function(m){return m.category===c}).length;
    return '<button class="chip'+(state.matCat===c?' on':'')+'" data-act="mat-cat" data-c="'+esc(c)+'">'+esc(MAT_LABELS[c]||c)+'<span class="n">'+n+'</span></button>';
  }).join('');
  var showC=CONTACTS.length>0&&(state.matCat==='all'&&!state.matSubject&&!state.matQ);
  $('#contacts').innerHTML=showC?('<div class="sec"><h2>Контакты и почты</h2><div class="rule"></div><span class="num">'+CONTACTS.length+'</span></div>'+
  CONTACTS.map(function(c){
    return '<div class="contact"><div class="role">'+esc(c.r)+'</div><b>'+esc(c.n)+'</b>'+(c.x?'<p>'+esc(c.x)+'</p>':'')+
    ((c.p||c.e)?'<div class="acts">'+(c.p?'<button class="copybtn" data-act="copy" data-copy="'+esc(c.p.replace(/ /g,''))+'">'+ic('phone',12)+esc(c.p)+'</button>':'')+
    (c.e?'<button class="copybtn" data-act="copy" data-copy="'+esc(c.e)+'">'+ic('mail',12)+esc(c.e)+'</button>':'')+'</div>':'')+'</div>';
  }).join('')):'';
  var q=state.matQ.toLowerCase().trim();
  var items=db.materials.filter(function(m){
    return (state.matCat==='all'||m.category===state.matCat)&&(!state.matSubject||m.subject===state.matSubject)&&
    (!q||(m.caption+' '+subjectName(m.subject)).toLowerCase().indexOf(q)>=0);
  });
  var links=items.filter(function(m){return m.kind!=='photo'}),photos=items.filter(function(m){return m.kind==='photo'});
  state.matPhotos=photos;
  $('#materialCount').textContent=links.length;
  $('#materialLinks').innerHTML=links.length?links.map(function(l){
    var inner='<span class="mi">'+ic(l.url?'link':'file',16)+'</span><span style="min-width:0"><b>'+esc(l.caption)+'</b>'+
    '<small>'+esc(subjectName(l.subject))+' · '+esc(l.category)+'</small>'+
    (l.url||l.body?'':'<span class="arch">'+ic('folder',11)+'файл в группе</span>')+'</span>'+
    (l.url||l.body?'<span style="color:var(--tx4)">'+ic('right',14)+'</span>':'<span></span>');
    if(l.body)return '<button class="mat" style="text-align:left;'+scv(l.subject)+'" data-act="material-open" data-id="'+esc(l.id)+'">'+inner+'</button>';
    return safeLink(l.url)?'<a class="mat"  style="'+scv(l.subject)+'" href="'+esc(l.url)+'" target="_blank" rel="noopener">'+inner+'</a>':
    '<div class="mat" style="'+scv(l.subject)+'">'+inner+'</div>';
  }).join(''):'<div class="empty"><div class="eic">'+ic('link',20)+'</div>Материалов в этой категории пока нет</div>';
  $('#materialGallery').innerHTML=photos.map(function(p,i){
    return '<figure data-act="photo-open" data-scope="mat" data-i="'+i+'"><img data-photo="'+esc(p.id)+'" alt="'+esc(p.caption)+'" loading="lazy"><figcaption>'+esc(p.caption)+'</figcaption></figure>';
  }).join('');
  observePhotos();$('#materialEmpty').innerHTML=photos.length?'':'<div class="empty" style="padding:20px"><div class="eic">'+ic('camera',20)+'</div>Фото ещё не загружены.<br>Админ-панель → Материалы → Добавить.</div>';
}
function renderProfile(){
  var nm=myName();
  var ini=(nm||'?').split(/ +/).slice(0,2).map(function(w){return w.charAt(0)||''}).join('').toUpperCase()||'?';
  var tot=db.subjects.length,dn=db.subjects.filter(s=>state.passed.has(s.id)).length,pct=tot?Math.round(100*dn/tot):0;
  var rows=pairsOn(todayISO()),m=nowMin(),cur=null,next=null;
  rows.forEach(function(r){
    if(toMin(r.time_start)<=m&&toMin(r.time_end)>m&&!cur)cur=r;
    if(toMin(r.time_start)>m&&!next)next=r;
  });
  var widget;
  if(cur)widget='<div class="nextcard"><div class="eb" style="color:var(--amber)">Сейчас идёт</div><b>'+esc(cur.subject)+'</b><p><span>'+ic('clock',12)+'до '+esc(cur.time_end)+'</span><span>'+ic('map',12)+esc(cur.room||'—')+'</span></p></div>';
  else if(next){var df=toMin(next.time_start)-m;widget='<div class="nextcard"><div class="eb">Следующая пара</div><b>'+esc(next.subject)+'</b><p><span>'+ic('clock',12)+'через '+(df>=60?Math.floor(df/60)+' ч ':'')+(df%60)+' мин</span><span>'+ic('map',12)+esc(next.room||'—')+'</span></p></div>'}
  else widget='<div class="nextcard" style="border-left-color:var(--tx4)"><div class="eb" style="color:var(--tx3)">Сегодня пар больше нет</div><b style="color:var(--tx2)">Можно выдохнуть</b><p><span>'+ic('sparkle',12)+'Проверьте задания на завтра</span></p></div>';
  const syncNote='<span id="profileSync" class="pill info">'+esc(syncLabel())+'</span>';
  $('#profileBody').innerHTML=widget+
  '<div class="idcard"><div class="avatar">'+esc(ini)+'</div><div><b>'+esc(nm||'Имя не указано')+'</b><span>'+esc(me?.group)+' · МАИ</span><div style="margin-top:6px">'+syncNote+'</div></div></div>'+
  profileControls()+
  '<div class="stats"><div class="stat"><b style="color:var(--green)">'+dn+'</b><span>сдано предметов</span></div>'+
  '<div class="stat"><b style="color:var(--mai)">'+(tot-dn)+'</b><span>осталось</span></div>'+
  '<div class="stat"><b style="color:var(--tx)" id="attRate">—</b><span>посещаемость</span></div></div>'+
  '<div class="card"><div class="ct"><span class="ci">'+ic('chart',14)+'</span>Прогресс сессии</div>'+
  '<div class="prog"><i style="width:'+pct+'%"></i></div><div style="font-size:12px;color:var(--tx2);margin-top:8px">'+pct+'% предметов отмечено как сданные (автомат / зачёт)</div></div>'+
  '<div class="card"><div class="ct"><span class="ci">'+ic('trophy',14)+'</span>Баллы и заметки по предметам</div>'+
  '<div class="scrollbox">'+db.subjects.map(function(s){
    var passed=state.passed.has(s.id);
    return '<div class="prow"><div class="ph"><b>'+esc(s.name)+'</b><button class="btn '+(passed?'ghost':'ok')+' xs" data-act="passed" data-id="'+esc(s.id)+'">'+ic(passed?'undo':'check',11)+(passed?'Вернуть':'Сдано')+'</button></div>'+
    '<div class="fg"><input class="inp" data-field="points" data-id="'+esc(s.id)+'" value="'+esc(LS.get('points_'+s.id,''))+'" placeholder="Мои баллы / рейтинг">'+
    '<textarea class="inp" rows="2" data-field="notes" data-id="'+esc(s.id)+'" placeholder="Личная заметка: тема доклада, вариант ДЗ…">'+esc(LS.get('notes_'+s.id,''))+'</textarea></div></div>';
  }).join('')+'</div></div>'+
  '<div class="card"><div class="ct"><span class="ci">'+ic('users',14)+'</span>История переклички</div>'+
  '<div class="scrollbox" id="attHistory" style="max-height:240px"></div></div>';
  renderAttendanceHistory();
}
var ADMIN_TABS=[['journal','Журнал'],['members','Группа'],['schedule','Расписание'],['tasks','Задания'],['subjects','Предметы'],['materials','Материалы'],['system','Система']];
function renderAdmin(){
  var box=$('#adminBody');
  if(!canManage()){box.innerHTML="";return}
  var h='<div class="subtabs">'+ADMIN_TABS.map(function(t){
    return '<button class="subtab'+(state.adminTab===t[0]?' on':'')+'" data-act="admin-tab" data-t="'+t[0]+'">'+t[1]+'</button>';
  }).join('')+'</div>';
  if(state.adminTab==='journal'){box.innerHTML=h+journalPanel();renderLogItems();loadJournal(logFilter.day);return}
  if(state.adminTab==='members'){box.innerHTML=h+rosterPanel();positionSubtab();return}
  if(state.adminTab==='system'){box.innerHTML=h+adminSystem();paintIcons(box);positionSubtab();return}
  var kind=state.adminTab==='schedule'?'pair':state.adminTab==='tasks'?'task':state.adminTab==='subjects'?'subject':'material';
  h+='<div class="toolbar"><input class="inp" data-field="admin-search" placeholder="Поиск в списке…" value="'+esc(state.adminQ)+'" style="flex:1">'+
     '<button class="btn sm" data-act="edit-new" data-kind="'+kind+'" style="flex:none">'+ic('plus',13)+'Добавить</button></div>';
  h+=adminListBody();
  box.innerHTML=h;paintIcons(box);bindDrag();positionSubtab();
}
function adminListBody(){
  var q=state.adminQ.toLowerCase().trim(),isA=isAdmin(),h='';
  if(state.adminTab==='schedule'){
    var rows=db.schedule.filter(function(r){return !q||(r.subject+' '+r.teacher+' '+r.room+' '+r.date).toLowerCase().indexOf(q)>=0})
      .sort(function(a,b){return a.date.localeCompare(b.date)||String(a.time_start).localeCompare(String(b.time_start))});
    h+='<div class="bulkbar"><input type="checkbox" data-field="sel-all" data-kind="schedule"'+(rows.length&&state.selSchedule.size===rows.length?' checked':'')+'><span style="flex:1">Выбрано '+state.selSchedule.size+' из '+rows.length+'</span>'+
    (isA&&state.selSchedule.size?'<button class="btn danger xs" data-act="bulk-delete" data-kind="schedule">'+ic('trash',11)+'Удалить</button>':'')+'</div>';
    h+='<div class="tblwrap"><table class="tbl"><thead><tr><th class="c-chk"></th><th>Дата</th><th>Время</th><th>Предмет</th><th>Тип</th><th>Аудитория</th><th class="c-act"></th></tr></thead><tbody>';
    h+=rows.length?rows.map(function(r){
      return '<tr><td class="c-chk"><input type="checkbox" data-field="sel-row" data-kind="schedule" data-id="'+esc(r.id)+'"'+(state.selSchedule.has(r.id)?' checked':'')+'></td>'+
      '<td data-l="Дата" class="mono">'+esc(r.date)+'</td><td data-l="Время" class="mono">'+esc(r.time_start)+'–'+esc(r.time_end)+'</td>'+
      '<td data-l="Предмет"><span class="ell">'+esc(r.subject)+'</span></td><td data-l="Тип">'+esc(r.type)+(r.w&&r.w!=='both'?' <span class="tag">'+(r.w==='num'?'числ':'знам')+'</span>':'')+'</td>'+
      '<td data-l="Аудитория">'+esc(r.room||'—')+'</td>'+
      '<td class="c-act"><span class="acts"><button class="mini" data-act="edit-open" data-kind="pair" data-id="'+esc(r.id)+'" aria-label="Изменить">'+ic('pencil',12)+'</button>'+
      (isA?'<button class="mini danger" data-act="row-delete" data-table="schedule" data-id="'+esc(r.id)+'" aria-label="Удалить">'+ic('trash',12)+'</button>':'')+'</span></td></tr>';
    }).join(''):'<tr><td colspan="7"><div class="empty">Ничего не найдено</div></td></tr>';
    h+='</tbody></table></div>';
  } else if(state.adminTab==='tasks'){
    var hs=db.homework.filter(function(h){return !q||(h.text+' '+subjectName(h.subject)).toLowerCase().indexOf(q)>=0});
    var o=state.order;if(o.length)hs.sort(function(a,b){var x=o.indexOf(a.id),y=o.indexOf(b.id);return (x<0?999:x)-(y<0?999:y)});
    h+='<div class="bulkbar"><input type="checkbox" data-field="sel-all" data-kind="homework"'+(hs.length&&state.selHomework.size===hs.length?' checked':'')+'><span style="flex:1">Выбрано '+state.selHomework.size+' из '+hs.length+' · порядок тяните за ⠿ или стрелками</span>'+
    (isA&&state.selHomework.size?'<button class="btn danger xs" data-act="bulk-delete" data-kind="homework">'+ic('trash',11)+'Удалить</button>':'')+'</div>';
    h+='<div class="tblwrap"><table class="tbl"><thead><tr><th class="c-chk"></th><th></th><th>Предмет</th><th>Задание</th><th>Дедлайн</th><th class="c-act"></th></tr></thead><tbody>';
    h+=hs.length?hs.map(function(x,i){
      return '<tr draggable="true" data-drag="'+esc(x.id)+'"><td class="c-chk"><input type="checkbox" data-field="sel-row" data-kind="homework" data-id="'+esc(x.id)+'"'+(state.selHomework.has(x.id)?' checked':'')+'></td>'+
      '<td data-l=""><span class="grip">⠿</span></td>'+
      '<td data-l="Предмет"><span class="code" style="'+scv(x.subject)+'">'+code(x.subject)+'</span></td>'+
      '<td data-l="Задание"><span class="ell">'+esc(x.text)+'</span></td>'+
      '<td data-l="Дедлайн" class="mono">'+esc(x.deadline||'—')+(x.urgent?' <span class="pill hot">срочно</span>':'')+'</td>'+
      '<td class="c-act"><span class="acts">'+
      '<button class="mini" data-act="task-up" data-id="'+esc(x.id)+'" aria-label="Выше"'+(i===0?' disabled':'')+'>'+ic('up',12)+'</button>'+
      '<button class="mini" data-act="task-down" data-id="'+esc(x.id)+'" aria-label="Ниже" style="transform:rotate(180deg)"'+(i===hs.length-1?' disabled':'')+'>'+ic('up',12)+'</button>'+
      '<button class="mini" data-act="edit-open" data-kind="task" data-id="'+esc(x.id)+'" aria-label="Изменить">'+ic('pencil',12)+'</button>'+
      (isA?'<button class="mini danger" data-act="row-delete" data-table="homework" data-id="'+esc(x.id)+'" aria-label="Удалить">'+ic('trash',12)+'</button>':'')+'</span></td></tr>';
    }).join(''):'<tr><td colspan="6"><div class="empty">Ничего не найдено</div></td></tr>';
    h+='</tbody></table></div>';
  } else if(state.adminTab==='subjects'){
    var ss=db.subjects.filter(function(s){return !q||s.name.toLowerCase().indexOf(q)>=0});
    h+='<div class="tblwrap"><table class="tbl"><thead><tr><th>Код</th><th>Предмет</th><th>Заполнено</th><th class="c-act"></th></tr></thead><tbody>';
    h+=ss.length?ss.map(function(s){
      var filled=['auto','teacher','lessons','exam','cheat','sc'].filter(function(k){return (s[k]||'').trim()}).length;
      return '<tr><td data-l="Код"><span class="code" style="'+scv(s.id)+'">'+code(s.id)+'</span></td>'+
      '<td data-l="Предмет"><span class="ell">'+esc(s.name)+'</span></td>'+
      '<td data-l="Заполнено">'+filled+' из 6 блоков</td>'+
      '<td class="c-act"><span class="acts"><button class="mini" data-act="edit-open" data-kind="subject" data-id="'+esc(s.id)+'" aria-label="Изменить">'+ic('pencil',12)+'</button>'+
      (isA?'<button class="mini danger" data-act="row-delete" data-table="subjects" data-id="'+esc(s.id)+'" aria-label="Удалить">'+ic('trash',12)+'</button>':'')+'</span></td></tr>';
    }).join(''):'<tr><td colspan="4"><div class="empty">Ничего не найдено</div></td></tr>';
    h+='</tbody></table></div>';
  } else {
    var ms=db.materials.filter(function(m){return !q||(m.caption+' '+subjectName(m.subject)+' '+m.category).toLowerCase().indexOf(q)>=0});
    h+='<div class="bulkbar"><input type="checkbox" data-field="sel-all" data-kind="materials"'+(ms.length&&state.selMaterials.size===ms.length?' checked':'')+'><span style="flex:1">Выбрано '+state.selMaterials.size+' из '+ms.length+'</span>'+
    (isA&&state.selMaterials.size?'<button class="btn danger xs" data-act="bulk-delete" data-kind="materials">'+ic('trash',11)+'Удалить</button>':'')+'</div>';
    h+='<div class="tblwrap"><table class="tbl"><thead><tr><th class="c-chk"></th><th>Название</th><th>Предмет</th><th>Категория</th><th>Тип</th><th class="c-act"></th></tr></thead><tbody>';
    h+=ms.length?ms.map(function(m){
      return '<tr><td class="c-chk"><input type="checkbox" data-field="sel-row" data-kind="materials" data-id="'+esc(m.id)+'"'+(state.selMaterials.has(m.id)?' checked':'')+'></td>'+
      '<td data-l="Название"><span class="ell">'+esc(m.caption)+'</span></td>'+
      '<td data-l="Предмет">'+esc(subjectName(m.subject))+'</td><td data-l="Категория">'+esc(m.category)+'</td>'+
      '<td data-l="Тип">'+(m.kind==='photo'?'Фото':(m.url?'Ссылка':'Архив группы'))+'</td>'+
      '<td class="c-act"><span class="acts"><button class="mini" data-act="edit-open" data-kind="material" data-id="'+esc(m.id)+'" aria-label="Изменить">'+ic('pencil',12)+'</button>'+
      (isA?'<button class="mini danger" data-act="row-delete" data-table="materials" data-id="'+esc(m.id)+'" aria-label="Удалить">'+ic('trash',12)+'</button>':'')+'</span></td></tr>';
    }).join(''):'<tr><td colspan="6"><div class="empty">Ничего не найдено</div></td></tr>';
    h+='</tbody></table></div>';
  }
  return h;
}
var dragId=null;
function bindDrag(){
  $$('#adminBody [data-drag]').forEach(function(el){
    el.addEventListener('dragstart',function(){dragId=el.getAttribute('data-drag');el.classList.add('dragging')});
    el.addEventListener('dragend',function(){el.classList.remove('dragging');$$('.dragover').forEach(function(x){x.classList.remove('dragover')})});
    el.addEventListener('dragover',function(e){e.preventDefault();el.classList.add('dragover')});
    el.addEventListener('dragleave',function(){el.classList.remove('dragover')});
    el.addEventListener('drop',function(e){
      e.preventDefault();el.classList.remove('dragover');
      var target=el.getAttribute('data-drag');if(!dragId||dragId===target)return;
      var ids=$$('#adminBody [data-drag]').map(function(x){return x.getAttribute('data-drag')});
      ids.splice(ids.indexOf(dragId),1);ids.splice(ids.indexOf(target),0,dragId);
      state.order=ids;LS.set('order',ids);dragId=null;renderAdmin();toast('Порядок сохранён','ok');
    });
  });
}
function moveTask(id,dir){
  var ids=$$('#adminBody [data-drag]').map(function(x){return x.getAttribute('data-drag')});
  if(!ids.length)ids=db.homework.map(function(h){return h.id});
  var i=ids.indexOf(id),j=i+dir;if(i<0||j<0||j>=ids.length)return;
  ids.splice(i,1);ids.splice(j,0,id);
  state.order=ids;LS.set('order',ids);renderAdmin();hap('light');
}

/* ═════ модальные формы ═════ */
var editCtx={kind:'',id:''};
function subjectOptions(sel){
  return db.subjects.map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===sel?' selected':'')+'>'+esc(s.name)+'</option>'}).join('');
}
function openEdit(kind,id){
  if(!canManage())return;
  editing=false;$('#formError').hidden=true;
  editCtx={kind:kind,id:id||''};
  const table=({pair:'schedule',subject:'subjects',task:'homework',material:'materials'})[kind];
  editCtx.revision=db[table]?.find(r=>r.id===id)?.revision||0;
  var body='',title='',lead='';
  if(kind==='pair'){
    var r=null;db.schedule.forEach(function(x){if(x.id===id)r=x});
    title=r?'Изменить пару':'Новая пара';lead='Расписание группы. Поля «числитель/знаменатель» скрывают пару на чужой неделе.';
    body='<div class="row"><div class="field" style="flex:1"><label>Дата</label><input class="inp" type="date" id="fDate" value="'+esc(r?r.date:todayISO())+'"></div>'+
    '<div class="field" style="flex:1"><label>Тип</label><select class="inp" id="fType">'+['ЛК','ПЗ','ЛР','Экзамен','Зачёт','Коллоквиум','Доп. ПЗ'].map(function(t){return '<option'+(r&&r.type===t?' selected':'')+'>'+t+'</option>'}).join('')+'</select></div></div>'+
    '<div class="row"><div class="field" style="flex:1"><label>Начало</label><input class="inp" type="time" id="fStart" value="'+esc(r?r.time_start:'09:00')+'"></div>'+
    '<div class="field" style="flex:1"><label>Конец</label><input class="inp" type="time" id="fEnd" value="'+esc(r?r.time_end:'10:30')+'"></div></div>'+
    '<div class="field"><label>Предмет</label><input class="inp" id="fSubject" list="fSubjectHints" value="'+esc(r?r.subject:'')+'" placeholder="Математический анализ"><datalist id="fSubjectHints">'+db.subjects.map(function(s){return '<option value="'+esc(s.name)+'"></option>'}).join('')+'<option value="Иностранный язык"></option></datalist></div>'+
    '<div class="field"><label>Преподаватель</label><input class="inp" id="fTeacher" value="'+esc(r?r.teacher:'')+'" maxlength="90" placeholder="Имя и фамилия"></div>'+
    '<div class="field"><label>Аудитория</label><input class="inp" id="fRoom" value="'+esc(r?r.room:'')+'" placeholder="Орш. В-101"></div>'+
    '<div class="field"><label>Примечание</label><input class="inp" id="fNote" value="'+esc(r?r.note:'')+'" placeholder="Необязательно"></div>'+
    '<div class="field"><label>Неделя</label><select class="inp" id="fWeek"><option value="both"'+(!r||r.w==='both'?' selected':'')+'>Обе недели</option><option value="num"'+(r&&r.w==='num'?' selected':'')+'>Только числитель</option><option value="den"'+(r&&r.w==='den'?' selected':'')+'>Только знаменатель</option></select></div>';
  } else if(kind==='task'){
    var t=null;db.homework.forEach(function(x){if(x.id===id)t=x});
    title=t?'Изменить задание':'Новое задание';lead='Текст задания виден всей группе.';
    body='<div class="field"><label>Предмет</label><select class="inp" id="fSubject">'+subjectOptions(t?t.subject:'')+'</select></div>'+
    '<div class="field"><label>Что сделать</label><textarea class="inp" id="fText" rows="5" placeholder="Опишите задание">'+esc(t?t.text:'')+'</textarea></div>'+
    '<div class="row" style="align-items:flex-end"><div class="field" style="flex:1"><label>Дедлайн</label><input class="inp" type="date" id="fDeadline" value="'+esc(t?t.deadline:'')+'"></div>'+
    '<label class="chk" style="height:40px;flex:none"><input type="checkbox" id="fUrgent"'+(t&&t.urgent?' checked':'')+'>Срочно</label></div>';
  } else if(kind==='subject'){
    var s=null;db.subjects.forEach(function(x){if(x.id===id)s=x});
    title=s?'Карточка предмета':'Новый предмет';lead='Эти блоки студенты видят в карточке предмета.';
    body=(s?'':'<div class="field"><label>Название предмета</label><input class="inp" id="fName" placeholder="Например, Дискретная математика"></div>')+
    (s?'<div class="field"><label>Название</label><input class="inp" id="fName" value="'+esc(s.name)+'"></div>':'')+
    '<div class="field"><label>Автомат и зачёт</label><textarea class="inp" id="fAuto" rows="3">'+esc(s?s.auto:'')+'</textarea></div>'+
    '<div class="field"><label>Слова преподавателя</label><textarea class="inp" id="fTeacher" rows="3">'+esc(s?s.teacher:'')+'</textarea></div>'+
    '<div class="field"><label>Что было на паре</label><textarea class="inp" id="fLessons" rows="3">'+esc(s?s.lessons:'')+'</textarea></div>'+
    '<div class="field"><label>К сессии / экзамену</label><textarea class="inp" id="fExam" rows="3">'+esc(s?s.exam:'')+'</textarea></div>'+
    '<div class="field"><label>Шпора к сессии</label><textarea class="inp" id="fCheat" rows="3">'+esc(s?s.cheat:'')+'</textarea></div>'+
    '<div class="field"><label>Фишка предмета</label><input class="inp" id="fSc" value="'+esc(s?s.sc:'')+'"></div>';
  } else {
    var m=null;db.materials.forEach(function(x){if(x.id===id)m=x});
    title=m?'Изменить материал':'Новый материал';lead='Ссылка, файл из архива группы или фото с пары.';
    var cats=['Домашнее задание','К сессии / Билеты','Конспект / С пары','Лекции','Задачник','Образцы','Экзамен','Закон','КР','Теория','Практика','Лабы','Книги','Шпаргалки'];
    body='<div class="field"><label>Предмет</label><select class="inp" id="fSubject">'+subjectOptions(m?m.subject:'')+'</select></div>'+
    '<div class="field"><label>Категория</label><select class="inp" id="fCategory">'+cats.map(function(c){return '<option'+(m&&m.category===c?' selected':'')+'>'+c+'</option>'}).join('')+'</select></div>'+
    '<div class="field"><label>Название</label><input class="inp" id="fCaption" value="'+esc(m?m.caption:'')+'" placeholder="Давыдов: 245 задач"></div>'+
    '<div class="field"><label>Ссылка (можно пусто)</label><input class="inp" id="fUrl" value="'+esc(m&&m.kind!=='photo'?m.url:'')+'" placeholder="https://…"></div>'+
    '<div class="field"><label>Фото с пары (необязательно)</label><input class="inp" type="file" id="fFiles" accept="image/*" multiple style="padding:9px;height:auto"></div>'+
    '<div class="prog"><i id="upBar" style="width:0"></i></div><div style="font-size:11.5px;color:var(--tx2)" id="upStatus">До 5 фотографий. Сжатие перед загрузкой.</div>';
  }
  if(kind==='material')body+='<label class="field">Текст материала<textarea id="fBody" class="inp" placeholder="Вместо ссылки можно оставить текст">'+esc(m?.body||'')+'</textarea></label>';
  $('#editTitle').textContent=title;$('#editLead').textContent=lead;$('#editBody').innerHTML=body;
  openModal('#mEdit');
  setTimeout(function(){var f=$('#editBody input,#editBody textarea,#editBody select');if(f&&window.innerWidth>=1080)f.focus()},120);
}
function fv(id){var e=$('#'+id);return e?e.value:''}
function saveEdit(){
  if(editCtx.kind==='member'){saveMember();return}
  var k=editCtx.kind;
  if(k==='pair'){
    var row={id:editCtx.id||uid('sc'),date:fv('fDate'),time_start:fv('fStart')||'09:00',time_end:fv('fEnd')||'10:30',
      type:fv('fType')||'ПЗ',subject:fv('fSubject').trim(),teacher:fv('fTeacher').trim(),room:fv('fRoom').trim(),note:fv('fNote').trim(),w:fv('fWeek')||'both'};
    if(toMin(row.time_start)>=toMin(row.time_end)){toast('Конец пары должен быть позже начала','err');return}
    if(!row.date||!row.subject){toast('Нужны дата и предмет','err');return}
    saveRow('schedule',row).then(function(ok){if(ok){closeModal('#mEdit');toast('Пара сохранена','ok')}});
  } else if(k==='task'){
    var u=$('#fUrgent');
    var t={id:editCtx.id||uid('hw'),subject:fv('fSubject'),text:fv('fText').trim(),deadline:fv('fDeadline'),urgent:u?u.checked:false};
    if(!t.text){toast('Введите текст задания','err');return}
    saveRow('homework',t).then(function(ok){if(ok){closeModal('#mEdit');toast('Задание сохранено','ok')}});
  } else if(k==='subject'){
    var name=fv('fName').trim();
    if(!name){toast('Введите название предмета','err');return}
    var id=editCtx.id||uid('sub');
    var old=null;db.subjects.forEach(function(x){if(x.id===id)old=x});
    var s={id:id,name:name,color:(old&&old.color)||col(sid(name))||'#0B57A4',auto:fv('fAuto'),teacher:fv('fTeacher'),
      lessons:fv('fLessons'),exam:fv('fExam'),cheat:fv('fCheat'),sc:fv('fSc')};
    saveRow('subjects',s).then(function(ok){if(ok){closeModal('#mEdit');toast('Карточка предмета сохранена','ok')}});
  } else {
    var files=$('#fFiles')&&$('#fFiles').files?Array.prototype.slice.call($('#fFiles').files):[];
    var cap=fv('fCaption').trim();
    if(!cap){toast('Введите название','err');return}
    if(files.length>5){toast('Выбери до пяти фото','err');return}if(files.length){uploadMaterials(files,cap);return}
    var m={id:editCtx.id||uid('ln'),subject:fv('fSubject'),category:fv('fCategory'),caption:cap,url:fv('fUrl').trim(),kind:'link'};
    if(m.url&&!safeLink(m.url)){toast('Нужна ссылка с http или https','err');return}
    const original=db.materials.find(r=>r.id===m.id);
    if(original&&original.kind==='photo'&&!m.url){m.kind='photo';m.url=original.url}
    if(!m.url&&m.kind!=='photo'){m.body=fv('fBody').trim();m.kind='note'}
    if(!m.url&&!m.body&&m.kind!=='photo'){toast('Добавь ссылку или текст','err');return}
    saveRow('materials',m).then(ok=>{if(ok){closeModal('#mEdit');toast('Материал сохранён','ok')}});
  }
}
function compressImage(file){
  return new Promise(function(res,rej){
    var img=new Image(),url=URL.createObjectURL(file);
    img.onload=function(){
      var max=1080,w=img.width,h=img.height;
      if(Math.max(w,h)>max){var k=max/Math.max(w,h);w=Math.round(w*k);h=Math.round(h*k)}
      var cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0,w,h);
      URL.revokeObjectURL(url);cv.toBlob(function(b){b?res(b):rej(new Error('canvas'))},'image/jpeg',.82);
    };
    img.onerror=function(){URL.revokeObjectURL(url);rej(new Error('Не читается: '+file.name))};
    img.src=url;
  });
}
function openMaterial(id){
  const m=db.materials.find(x=>x.id===id);
  if(!m)return;
  if(m.body)openSheet(m.caption,block('book',subjectName(m.subject),m.body));
}
function positionSubtab(){
  const active=$('.subtab.on');
  if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-18;
}
function dataURL(blob){
  return new Promise((resolve,reject)=>{
    const file=new FileReader();file.onload=()=>resolve(file.result);file.onerror=()=>reject(file.error);file.readAsDataURL(blob)
  })
}
async function uploadMaterials(files,cap){
  const subject=fv('fSubject'),category=fv('fCategory'),btn=$('#editSaveBtn');
  btn.disabled=true;
  try{
    const fresh=[];
    for(let i=0;i<files.length;i++){
      const blob=await compressImage(files[i]);
      const url=await dataURL(blob);
      fresh.push({id:uid('img'),subject,category,caption:cap+(files.length>1?' '+(i+1):''),url,kind:'photo'});
      $('#upBar').style.width=(100*(i+1)/files.length)+'%';
    }
    if(await saveBatch('materials',fresh)){closeModal('#mEdit');toast('Фото сохранены','ok')}
  }catch(e){toast('Не получилось прочитать изображение','err')}
  finally{btn.disabled=false}
}
var confirmCb=null;
function askConfirm(title,text,yes,cb){
  $('#cfTitle').textContent=title;$('#cfText').textContent=text;$('#cfYes').textContent=yes||'Удалить';
  confirmCb=cb;openModal('#mConfirm');
}

/* ═════ шторка ═════ */
function syncScrim(){
  var any=$('#sheet').classList.contains('on')||$$('.modal.on').length>0;
  $('#scrim').classList.toggle('on',any);tgBack();
}
function openSheet(title,html){$('#sheetTitle').textContent=title;$('#sheetBody').innerHTML=html;$('#sheetBody').scrollTop=0;$('#sheet').classList.add('on');syncScrim();paintIcons($('#sheetBody'))}
function closeSheet(){$('#sheet').classList.remove('on');$('#sheetBody').replaceChildren();syncScrim()}
function openModal(s){if(s==='#mEdit'){editing=false;$('#editSaveBtn').disabled=false;}$(s).classList.add('on');const mb=$('.mb',$(s));if(mb)mb.scrollTop=0;syncScrim()}
function closeModal(s){$(s).classList.remove('on');syncScrim()}
function tgBack(){

  var any=state.tab!=='schedule'||$('#sheet').classList.contains('on')||$$('.modal.on').length>0||$('#lightbox').classList.contains('on')||$('#searchPane').classList.contains('on');
  document.documentElement.classList.toggle('overlay',!!document.querySelector('.modal.on,.sheet.on,.lightbox.on,.searchpane.on'));
  if(!tg||!tg.BackButton)return;
  try{any?tg.BackButton.show():tg.BackButton.hide()}catch(e){}
}
function block(icon,title,text){
  return '<div class="card"><div class="ct"><span class="ci">'+ic(icon,14)+'</span>'+esc(title)+'</div>'+
  '<div class="pre" style="font-size:13px;color:var(--tx2);line-height:1.6;overflow-wrap:anywhere">'+esc(text||'—')+'</div></div>';
}
function openPairSheet(id){
  var r=null;db.schedule.forEach(function(x){if(x.id===id)r=x});if(!r)return;
  var s=sid(r.subject);
  const prep=db.homework.filter(h=>h.subject===s&&!isDone(h)).map(h=>
    '<button class="histitem" style="text-align:left" data-act="task-open" data-id="'+esc(h.id)+'">'+ic('tasks',17)+'<span>'+esc(h.text)+(h.deadline?' · до '+esc(fdate(h.deadline)):'')+'</span></button>').join('');
  const notes=db.materials.filter(m=>m.subject===s&&m.body).map(m=>
    '<button class="histitem" data-act="material-open" data-id="'+esc(m.id)+'">'+ic('book',17)+esc(m.caption)+'</button>').join('');
  const prepare='<div class="card"><div class="ct">К занятию</div>'+(prep+notes||'<p class="muted">Открытых заданий и конспектов нет.</p>')+'</div>';
  openSheet(r.subject,block('clock',r.time_start+'–'+r.time_end+' · '+r.type,L(fdate(r.date)+' ('+WDL[parseISO(r.date).getDay()]+')',r.teacher||'—',r.room||'—'))+
  prepare+(r.note?'<div class="note">'+ic('info',13)+'<span>'+esc(r.note)+'</span></div>':'')+
  (r.w&&r.w!=='both'?'<div><span class="pill info">'+(r.w==='num'?'Только числитель':'Только знаменатель')+'</span></div>':'')+
  (s&&db.subjects.some(x=>x.id===s)?'<button class="btn" data-act="goto-subject" data-id="'+esc(s)+'">'+ic('book',14)+'Карточка предмета</button>':'')+
  (canManage()?'<button class="btn ghost" data-act="edit-open" data-kind="pair" data-id="'+esc(r.id)+'">'+ic('pencil',14)+'Редактировать пару</button>':''));
}
function openTaskSheet(id){
  var h=null;db.homework.forEach(function(x){if(x.id===id)h=x});if(!h)return;
  var d=daysLeft(h.deadline);
  var txt=h.deadline?('Дедлайн '+fdate(h.deadline)+(d!==null?' · '+(d<0?'просрочено':d+' дн.'):'')):'Дата не назначена';
  openSheet(subjectName(h.subject),block('tasks',code(h.subject)+' · Задание',h.text)+
  '<div><span class="pill '+(isHot(h)?'hot':'ok')+'">'+ic('calendar',11)+esc(txt)+'</span></div>'+
  '<button class="btn '+(isDone(h)?'ghost':'ok')+'" data-act="task-done" data-id="'+esc(h.id)+'">'+ic(isDone(h)?'undo':'check',14)+(isDone(h)?'Снять отметку':'Отметить выполненным')+'</button>'+
  '<button class="btn ghost" data-act="goto-subject" data-id="'+esc(h.subject)+'">'+ic('book',14)+'Карточка предмета</button>'+
  (canManage()?'<button class="btn ghost" data-act="edit-open" data-kind="task" data-id="'+esc(h.id)+'">'+ic('pencil',14)+'Редактировать</button>':''));
}
function openSubjectSheet(id){
  var s=null;db.subjects.forEach(function(x){if(x.id===id)s=x});if(!s)return;
  var photos=db.materials.filter(function(m){return m.subject===id&&m.kind==='photo'});state.subjPhotos=photos;
  var links=db.materials.filter(function(m){return m.subject===id&&m.kind!=='photo'});
  var rel=db.schedule.filter(function(r){return sid(r.subject)===id&&r.date>=todayISO()}).sort(function(a,b){return a.date.localeCompare(b.date)}).slice(0,4);
  var tasks=db.homework.filter(function(h){return h.subject===id});
  var html=(teachersFor(s)?block('person','Преподаватели',teachersFor(s)):'')+block('trophy','Автомат и зачёт',s.auto)+block('person','Слова преподавателя',s.teacher)+
  block('pencil','Что было на паре',s.lessons)+block('cap','К сессии / экзамену',s.exam);
  if(s.cheat)html+='<div class="card"><div class="ct"><span class="ci">'+ic('sparkle',14)+'</span>Шпора к сессии</div>'+
  '<div class="pre" style="font-size:13px;color:var(--tx2);line-height:1.6;overflow-wrap:anywhere">'+esc(s.cheat)+'</div>'+
  '<button class="btn ghost sm" style="margin-top:10px" data-act="share-cheat" data-id="'+esc(s.id)+'">'+ic('share',12)+'Скопировать шпаргалку</button></div>';
  if(s.sc)html+=block('flame','Фишка предмета',s.sc);
  if(rel.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('calendar',14)+'</span>Ближайшие пары</div>'+
  '<div style="font-size:13px;color:var(--tx2);line-height:1.7">'+rel.map(function(r){return '• '+fdate(r.date)+' '+esc(r.time_start)+' · '+esc(r.type)+' · '+esc(r.room)}).join('<br>')+'</div></div>';
  if(tasks.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('tasks',14)+'</span>Задания ('+tasks.length+')</div>'+
  '<div style="display:flex;flex-direction:column;gap:6px">'+tasks.map(function(x){
    return '<button class="histitem" style="text-align:left;width:100%;margin:0" data-act="task-open" data-id="'+esc(x.id)+'"><span class="clamp1" style="flex:1;min-width:0">'+esc(x.text)+'</span>'+(isDone(x)?'<span class="pill ok">'+ic('check',10)+'</span>':'')+'</button>';
  }).join('')+'</div></div>';
  if(links.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('link',14)+'</span>Материалы</div>'+
  '<div style="font-size:13px;color:var(--tx2);line-height:1.8">'+links.map(function(l){
    if(l.body)return '<button data-act="material-open" data-id="'+esc(l.id)+'">'+esc(l.caption)+'</button>';
    return safeLink(l.url)?'<a href="'+esc(l.url)+'" target="_blank" rel="noopener">• '+esc(l.caption)+'</a>':'• '+esc(l.caption)+' <span style="color:var(--amber)">(архив группы)</span>';
  }).join('<br>')+'</div></div>';
  if(photos.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('camera',14)+'</span>Фото ('+photos.length+')</div>'+
  '<div class="gallery">'+photos.map(function(p,i){
    return '<figure data-act="photo-open" data-scope="subj" data-i="'+i+'"><img data-photo="'+esc(p.id)+'" loading="lazy" alt=""><figcaption>'+esc(p.caption)+'</figcaption></figure>';
  }).join('')+'</div></div>';
  var passed=state.passed.has(s.id);
  html+='<div class="card"><div class="ct"><span class="ci">'+ic('person',14)+'</span>Мои баллы и заметки</div>'+
  '<div class="field"><label>Баллы / рейтинг</label><input class="inp" data-field="points" data-id="'+esc(s.id)+'" value="'+esc(LS.get('points_'+id,''))+'" placeholder="Напр. 120/160"></div>'+
  '<div class="field" style="margin-top:9px"><label>Личная заметка</label><textarea class="inp" rows="3" data-field="notes" data-id="'+esc(s.id)+'" placeholder="Моя тема доклада, вариант ДЗ…">'+esc(LS.get('notes_'+id,''))+'</textarea></div></div>'+
  '<button class="btn '+(passed?'ghost':'ok')+'" data-act="passed" data-id="'+esc(s.id)+'">'+ic(passed?'undo':'check',14)+(passed?'Вернуть предмет в список':'Отметить как сданное')+'</button>'+
  (canManage()?'<button class="btn ghost" data-act="edit-open" data-kind="subject" data-id="'+esc(s.id)+'">'+ic('pencil',14)+'Редактировать карточку</button>':'');
  openSheet(s.name,html);observePhotos();
}

/* ═════ фото ═════ */
var lb={i:0,list:[],scale:1,x:0,y:0};
function openLightbox(list,i){if(!list.length)return;lb.list=list;lb.i=i;lb.scale=1;lb.x=0;lb.y=0;$('#lightbox').classList.add('on');paintLightbox();tgBack()}
function paintLightbox(){var p=lb.list[lb.i];if(!p)return;const img=$('#lbImg');img.removeAttribute('src');img.dataset.photo=p.id;loadPhoto(img);$('#lbCap').textContent=p.caption+' · '+subjectName(p.subject);$('#lbCount').textContent=(lb.i+1)+' / '+lb.list.length;applyLightbox()}
function applyLightbox(){$('#lbImg').style.transform='translate('+lb.x+'px,'+lb.y+'px) scale('+lb.scale+')'}
function closeLightbox(){$('#lightbox').classList.remove('on');tgBack()}
function zoomLightbox(k){lb.scale=clamp(lb.scale*k,.5,7);applyLightbox()}
(function(){
  var stage=$('#lbStage'),pts={},count=0,p0=0,s0=1;
  stage.addEventListener('wheel',function(e){e.preventDefault();zoomLightbox(e.deltaY<0?1.16:.86)},{passive:false});
  stage.addEventListener('pointerdown',function(e){
    if(e.target.closest('.nav'))return;
    pts[e.pointerId]={x:e.clientX,y:e.clientY};count++;
    if(count===2){var a=Object.keys(pts).map(function(k){return pts[k]});p0=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);s0=lb.scale}
    try{stage.setPointerCapture(e.pointerId)}catch(_){}
  });
  stage.addEventListener('pointermove',function(e){
    if(!pts[e.pointerId])return;
    var prev=pts[e.pointerId];pts[e.pointerId]={x:e.clientX,y:e.clientY};
    if(count===1){lb.x+=e.clientX-prev.x;lb.y+=e.clientY-prev.y;applyLightbox()}
    else if(count===2&&p0){var a=Object.keys(pts).map(function(k){return pts[k]});lb.scale=clamp(s0*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/p0,.5,7);applyLightbox()}
  });
  ['pointerup','pointercancel','pointerleave'].forEach(function(ev){
    stage.addEventListener(ev,function(e){if(pts[e.pointerId]){delete pts[e.pointerId];count=Math.max(0,count-1)}});
  });
})();

/* ═════ поиск ═════ */
function highlight(t,q){var i=t.toLowerCase().indexOf(q);if(i<0)return esc(t);return esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+q.length))+'</mark>'+esc(t.slice(i+q.length))}
function runSearch(){
  var q=$('#globalSearch').value.toLowerCase().trim(),box=$('#searchResults');
  if(q.length<2){box.innerHTML='<div class="empty"><div class="eic">'+ic('search',20)+'</div>Введите минимум 2 символа.<br>Ищем по предметам, заданиям, расписанию и материалам.</div>';state.searchResults=[];return}
  var out=[];
  db.subjects.forEach(function(s){
    var blob=(s.name+' '+teachersFor(s)+' '+(s.auto||'')+' '+(s.teacher||'')+' '+(s.lessons||'')+' '+(s.exam||'')+' '+(s.cheat||''));
    var i=blob.toLowerCase().indexOf(q);
    if(i>=0)out.push({k:'Предмет',t:s.name,s:blob.slice(Math.max(0,i-30),i+90),go:function(){closeSearch();go('subjects');setTimeout(function(){openSubjectSheet(s.id)},120)}});
  });
  db.homework.forEach(function(h){
    var i=h.text.toLowerCase().indexOf(q);
    if(i>=0||subjectName(h.subject).toLowerCase().indexOf(q)>=0)
      out.push({k:'Задание',t:subjectName(h.subject),s:h.text.slice(Math.max(0,i-20),i+100),go:function(){closeSearch();go('tasks');setTimeout(function(){openTaskSheet(h.id)},120)}});
  });
  db.schedule.forEach(function(r){
    var blob=(r.subject+' '+r.teacher+' '+r.room+' '+(r.note||'')),i=blob.toLowerCase().indexOf(q);
    if(i>=0&&pairVisible(r))out.push({k:'Расписание · '+fdate(r.date),t:r.subject,s:r.time_start+' · '+r.teacher+' · '+r.room,go:function(){
      closeSearch();state.date=r.date;state.weekOffset=Math.round((mondayOf(parseISO(r.date))-BASE_MON)/6048e5);go('schedule');
    }});
  });
  db.materials.forEach(function(m){
    var i=m.caption.toLowerCase().indexOf(q);
    if(i>=0)out.push({k:'Материал',t:m.caption,s:subjectName(m.subject)+' · '+m.category,go:function(){closeSearch();state.matQ=m.caption;state.matSubject='';state.matCat='all';$('[data-field=material-search]').value=m.caption;$('#materialSubject').value='';go('materials');if(m.body)openMaterial(m.id)}});
  });
  state.searchResults=out;
  box.innerHTML=out.length?out.slice(0,40).map(function(r,i){
    return '<button class="result" data-act="search-result" data-i="'+i+'"><div class="k">'+esc(r.k)+'</div><div class="t">'+highlight(r.t,q)+'</div><div class="s">'+highlight(r.s,q)+'</div></button>';
  }).join(''):'<div class="empty"><div class="eic">'+ic('info',20)+'</div>Ничего не нашлось по запросу «'+esc(q)+'»</div>';
}
function openSearch(){$('#searchPane').classList.add('on');$('#globalSearch').value='';runSearch();setTimeout(function(){$('#globalSearch').focus()},70);tgBack()}
function closeSearch(){$('#searchPane').classList.remove('on');tgBack()}

/* ═════ перекличка UI ═════ */
function openWeekPicker(){
  $('#weekList').innerHTML=availableWeeks().map(function(o){
    var n=weekCount(o);
    return '<button class="weekopt'+(o===state.weekOffset?' on':'')+'" data-act="week-set" data-off="'+o+'">'+
    '<span><b>'+weekRange(o)+'</b><span>'+weekKind(o)+(n?' · '+n+' '+(n===1?'пара':n<5?'пары':'пар'):' · пар нет')+'</span></span>'+
    '<span style="display:flex;align-items:center;gap:6px">'+(o===0?'<span class="pill info">текущая</span>':'')+(o===state.weekOffset?ic('check',15):'')+'</span></button>';
  }).join('');
  openModal('#mWeek');
}
function selectWeek(off){
  state.weekOffset=off;
  var m=weekMonday(off),s=new Date(m);s.setDate(m.getDate()+6);
  state.date=(todayISO()>=iso(m)&&todayISO()<=iso(s))?todayISO():iso(m);
}

/* ═════ навигация ═════ */
function go(tab){
  if(!me||(tab==='admin'&&!canManage()))return;
  state.tab=tab;
  $$('.view').forEach(function(v){v.classList.remove('on')});
  var el=$('#view-'+tab);if(el)el.classList.add('on');
  $$('.tabbtn').forEach(function(n){n.classList.toggle('on',n.getAttribute('data-tab')===tab)});
  $$('.snav[data-tab]').forEach(function(n){n.classList.toggle('on',n.getAttribute('data-tab')===tab)});
  window.scrollTo({top:0,behavior:'instant'});
  renderChrome();renderView(tab);
}
function togglePin(kind,id){
  var set=kind==='task'?state.pinsTask:state.pinsSubject,key=kind==='task'?'pins_hw':'pins_subj';
  if(set.has(id))set.delete(id);else set.add(id);
  LS.set(key,Array.from(set));refresh();hap('light');
}
function togglePassed(id){
  if(state.passed.has(id))state.passed.delete(id);else state.passed.add(id);
  LS.set('auto_done',Array.from(state.passed));
  var on=state.passed.has(id);refresh();
  toast(on?'Предмет отмечен как сданный':'Отметка снята','ok');
  if($('#sheet').classList.contains('on'))openSubjectSheet(id);
}


/* ═════ события ═════ */
document.addEventListener('click',function(e){
  var el=e.target.closest?e.target.closest('[data-act]'):null;if(!el||!me)return;
  var a=el.getAttribute('data-act');
  switch(a){
    case 'nav':go(el.getAttribute('data-tab'));hap('light');break;
    case 'admin-open':openAdmin();break;
    case 'inbox':inbox();break;
    case 'retry':synchronize(true);break;
    case 'review':compareChanges();break;
    case 'keep-local':case 'keep-remote':
      LS.resolve(LS.conflicts[0],a==='keep-local');applyPersonal();refresh();compareChanges();synchronize(true);break;
    case 'legacy':
      askConfirm('Это твой личный браузер?','Перенесутся отметки выполнения, избранное и заметки старой версии. Убедись, что ими пользовался только ты. Доступ и посещаемость не переносятся.','Перенести',()=>{
        for(const [key,value] of Object.entries(legacyProfile()))if(LS.get(key,null)===null)LS.set(key,value);
        applyPersonal();refresh();synchronize(true)
      });break;
    case 'logout':case 'logout_all':
      askConfirm('Выйти из профиля?',(a==='logout_all'?'Все сеансы будут закрыты. ':'')+'Сохрани резервный код или привяжи Telegram до выхода. Копия этого профиля на устройстве будет очищена.','Выйти',()=>signOut(a));break;
    case 'device':case 'recovery':deviceCode(a);break;
    case 'bind':
      askConfirm('Привязать Telegram?','Этот аккаунт Telegram сможет открывать профиль '+myName()+'.','Привязать',async()=>{
        try{await LS.bind(tg.initData);await synchronize(true);toast('Telegram привязан','ok')}catch(e){showError(e)}
      });break;
    case 'copy-code':
      copyText($('.private-code').textContent).then(ok=>toast(ok?'Код скопирован':'Выдели и скопируй код вручную',ok?'ok':'err'));break;
    case 'invite':case 'rename':editMember(el.dataset.id);break;
    case 'reissue':case 'role':case 'revoke':changeMember(a,el.dataset.id);break;
    case 'restore-mark':restoreMark(el.dataset.id,+el.dataset.revision);break;
    case 'fullscreen':
      try{if(tg.isFullscreen)tg.exitFullscreen();else tg.requestFullscreen()}catch{toast('Полный экран недоступен','err')}break;
    case 'subject-links':state.matSubject=el.dataset.id;state.matCat='all';state.matQ='';
      $('[data-field="material-search"]').value='';go('materials');$('#materialSubject').value=state.matSubject;break;

    case 'material-open':openMaterial(el.dataset.id);break;
    case 'jump-day':jumpDay(el.dataset.date);break;
    case 'log-prev':offsetLogDay(-1);break;
    case 'log-next':offsetLogDay(1);break;
    case 'log-today':setLogDay(todayISO());break;
    case 'log-list':case 'log-events':logFilter.mode=a==='log-list'?'list':'events';renderLogItems();break;
    case 'log-copy':exportJournal(true);break;
    case 'export-log':exportJournal(false);break;
    case 'theme':{
      var light=document.documentElement.classList.toggle('light');
      document.documentElement.classList.toggle('dark',!light);
      LS.set('theme',light?'light':'dark');applyTheme();hap('light');break;
    }
    case 'density':state.density=state.density==='compact'?'cozy':'compact';LS.set('density',state.density);
      document.body.classList.toggle('compact',state.density==='compact');renderChrome();
      toast(state.density==='compact'?'Компактный список':'Обычный список','ok');break;
    case 'search-open':openSearch();break;
    case 'search-close':closeSearch();break;
    case 'search-result':{var r=state.searchResults[+el.getAttribute('data-i')];if(r)r.go();break}
    case 'sheet-close':closeSheet();break;
    case 'close-all':closeTop();break;
    case 'week-prev':selectWeek(state.weekOffset-1);renderSchedule();paintIcons();hap('light');break;
    case 'week-next':selectWeek(state.weekOffset+1);renderSchedule();paintIcons();hap('light');break;
    case 'week-today':state.weekOffset=0;state.date=todayISO();renderSchedule();paintIcons();break;
    case 'week-open':openWeekPicker();break;
    case 'week-set':selectWeek(+el.getAttribute('data-off'));closeModal('#mWeek');renderSchedule();paintIcons();hap('ok');break;
    case 'week-close':closeModal('#mWeek');break;
    case 'day-pick':state.date=el.getAttribute('data-date');renderSchedule();paintIcons();hap('light');break;
    case 'pair-open':openPairSheet(el.getAttribute('data-id'));break;
    case 'task-open':openTaskSheet(el.getAttribute('data-id'));break;
    case 'subject-open':openSubjectSheet(el.getAttribute('data-id'));break;
    case 'goto-subject':{var s2=el.getAttribute('data-id');closeSheet();go('subjects');setTimeout(function(){openSubjectSheet(s2)},120);break}
    case 'task-check':case 'task-done':{
      var id=el.getAttribute('data-id');
      if(state.done.has(id))state.done.delete(id);else state.done.add(id);
      LS.set('done',Array.from(state.done));refresh();if(a==='task-done')openTaskSheet(id);
      toast(state.done.has(id)?'Задание выполнено':'Снова в работе','ok');break;
    }
    case 'pin-task':togglePin('task',el.getAttribute('data-id'));break;
    case 'pin-subject':togglePin('subject',el.getAttribute('data-id'));break;
    case 'passed':togglePassed(el.getAttribute('data-id'));break;
    case 'share-cheat':{
      var s=null;db.subjects.forEach(function(x){if(x.id===el.getAttribute('data-id'))s=x});
      if(s&&s.cheat)copyText(s.name+NL+s.cheat).then(function(ok){if(ok)toast('Шпаргалка скопирована','ok')});break;
    }
    case 'copy':{var cv=el.getAttribute('data-copy');copyText(cv).then(function(ok){if(ok)toast('Скопировано: '+cv,'ok')});break}
    case 'alert-dismiss':{
      state.dismissed.add(el.getAttribute('data-key'));LS.set('dismissed',Array.from(state.dismissed));
      var b=el.closest('.alert');if(b){b.style.transition='.24s';b.style.opacity='0';b.style.transform='translateY(-6px)';setTimeout(function(){b.remove()},250)}break;
    }
    case 'task-filter':state.taskFilter=el.getAttribute('data-f');renderTasks();paintIcons();hap('light');break;
    case 'group-toggle':{
      var k=el.getAttribute('data-key');
      if(state.openGroups.has(k))state.openGroups.delete(k);else state.openGroups.add(k);
      var g=el.closest('.group');if(g)g.classList.toggle('open');hap('light');break;
    }
    case 'view-open':$('#viewName').value='';openModal('#mView');setTimeout(function(){var i=$('#viewName');if(i)i.focus()},140);break;
    case 'view-save':{
      var n=$('#viewName').value.trim();if(!n){toast('Введите название','err');break}
      state.views.push({name:n,q:state.taskQ,f:state.taskFilter,s:state.taskSort});LS.set('views',state.views);
      closeModal('#mView');renderTasks();paintIcons();toast('Вид сохранён','ok');break;
    }
    case 'view-close':closeModal('#mView');break;
    case 'view-apply':{
      var v=state.views[+el.getAttribute('data-i')];
      if(v){state.taskQ=v.q;state.taskFilter=v.f;state.taskSort=v.s;
        var qi=$('[data-field="task-search"]');if(qi)qi.value=v.q;
        var so=$('[data-field="task-sort"]');if(so)so.value=v.s;
        renderTasks();paintIcons()}break;
    }
    case 'view-delete':state.views.splice(+el.getAttribute('data-i'),1);LS.set('views',state.views);renderTasks();paintIcons();break;
    case 'mat-cat':state.matCat=el.getAttribute('data-c');renderMaterials();paintIcons();hap('light');break;
    case 'photo-open':openLightbox(el.getAttribute('data-scope')==='mat'?state.matPhotos:state.subjPhotos,+el.getAttribute('data-i'));break;
    case 'lb-in':zoomLightbox(1.3);break;
    case 'lb-out':zoomLightbox(.77);break;
    case 'lb-close':closeLightbox();break;
    case 'lb-prev':lb.i=(lb.i-1+lb.list.length)%lb.list.length;lb.scale=1;lb.x=lb.y=0;paintLightbox();break;
    case 'lb-next':lb.i=(lb.i+1)%lb.list.length;lb.scale=1;lb.x=lb.y=0;paintLightbox();break;
    case 'lb-download':{
      var p=lb.list[lb.i];
      if(p&&$('#lbImg').getAttribute('src'))fetch($('#lbImg').src).then(function(r){return r.blob()}).then(function(b){
        var x=document.createElement('a');x.href=URL.createObjectURL(b);x.download=(p.caption||'photo')+'.jpg';x.click();toast('Фото скачано','ok');
      }).catch(function(){toast('Не удалось скачать фото','err')});break;
    }
    case 'att-mark':markAttendance(el.getAttribute('data-id'));break;
    case 'att-open':openAttModal(el.getAttribute('data-id'));break;
    case 'att-close':closeModal('#mAtt');break;
    case 'att-add':addAttendance();break;
    case 'att-copy':copyAttendance();break;
    case 'att-delete':deleteAttendance(el.getAttribute('data-id'));break;
    case 'admin-tab':clearSelected();state.adminTab=el.getAttribute('data-t');state.adminQ='';renderAdmin();break;
    case 'edit-new':closeSheet();openEdit(el.getAttribute('data-kind'),'');break;
    case 'edit-open':closeSheet();openEdit(el.getAttribute('data-kind'),el.getAttribute('data-id'));break;
    case 'edit-save':saveEdit();break;
    case 'edit-close':dismissEditor();break;
    case 'row-delete':{
      var tbl=el.getAttribute('data-table'),rid=el.getAttribute('data-id'),label='запись';
      if(tbl==='schedule'){db.schedule.forEach(function(x){if(x.id===rid)label=x.subject+' · '+x.date})}
      if(tbl==='homework'){db.homework.forEach(function(x){if(x.id===rid)label=x.text.slice(0,70)})}
      if(tbl==='subjects'){label=subjectName(rid)}
      if(tbl==='materials'){db.materials.forEach(function(x){if(x.id===rid)label=x.caption})}
      askConfirm('Удалить запись?',label,'Удалить',function(){deleteRows(tbl,[rid])});break;
    }
    case 'bulk-delete':{
      var kind=el.getAttribute('data-kind');
      var set=kind==='schedule'?state.selSchedule:kind==='homework'?state.selHomework:state.selMaterials;
      var ids=Array.from(set);
      if(!ids.length){toast('Нечего удалять','err');break}
      askConfirm('Удалить выбранное?','Записей · '+ids.length+'. Действие можно отменить сразу после удаления.','Удалить',function(){deleteRows(kind,ids)});break;
    }
    case 'task-up':moveTask(el.getAttribute('data-id'),-1);break;
    case 'task-down':moveTask(el.getAttribute('data-id'),1);break;
    case 'cf-yes':{var cb2=confirmCb;confirmCb=null;closeModal('#mConfirm');if(cb2)cb2();break}
    case 'cf-no':confirmCb=null;closeModal('#mConfirm');break;
    case 'backup':{
      var blob=new Blob([JSON.stringify({db},null,2)],{type:'application/json'});
      var x=document.createElement('a');x.href=URL.createObjectURL(blob);x.download='flight-backup-'+todayISO()+'.json';x.click();setTimeout(()=>URL.revokeObjectURL(x.href),15000);
      toast('Файл подготовлен','ok');break;
    }
  }
});
document.addEventListener('input',function(e){
  var f=e.target.getAttribute?e.target.getAttribute('data-field'):null;if(!f)return;
  if(f==='notes'||f==='points')LS.set(f+'_'+e.target.dataset.id,e.target.value);
  else if(f==='task-search'){state.taskQ=e.target.value;renderTasks();paintIcons()}
  else if(f==='subject-search'){state.subjQ=e.target.value;renderSubjects();paintIcons()}
  else if(f==='material-search'){state.matQ=e.target.value;renderMaterials();paintIcons()}
  else if(f==='global-search')runSearch();
  else if(f==='log-search'){logFilter.search=e.target.value;renderLogItems()}
  else if(f==='admin-search'){
    state.adminQ=e.target.value;clearSelected();
    var box=$('#adminBody'),active=document.activeElement,pos=active&&active.selectionStart;
    renderAdmin();
    var again=$('[data-field="admin-search"]');if(again){again.focus();try{again.setSelectionRange(pos,pos)}catch(_){}}
  }
});
document.addEventListener('change',function(e){
  var t=e.target,f=t.getAttribute?t.getAttribute('data-field'):null;if(!f)return;
  if(f==='log-day'){setLogDay(t.value);return}
  if(f==='log-pair'){logFilter.pair=t.value;renderLogItems();return}
  if(f==='task-sort'){state.taskSort=t.value;renderTasks();paintIcons()}
  else if(f==='subject-sort'){state.subjSort=t.value;renderSubjects();paintIcons()}
  else if(f==='material-subject'){state.matSubject=t.value;renderMaterials();paintIcons()}
  else if(f==='sel-row'){
    var kind=t.getAttribute('data-kind'),id=t.getAttribute('data-id');
    var set=kind==='schedule'?state.selSchedule:kind==='homework'?state.selHomework:state.selMaterials;
    if(t.checked)set.add(id);else set.delete(id);
    renderAdmin();
  }
  else if(f==='sel-all'){
    var k2=t.getAttribute('data-kind');
    var all=$$('#adminBody [data-field="sel-row"]').filter(r=>r.dataset.kind===k2).map(r=>r.dataset.id);
    var s2=k2==='schedule'?state.selSchedule:k2==='homework'?state.selHomework:state.selMaterials;
    s2.clear();if(t.checked)all.forEach(function(id){s2.add(id)});
    renderAdmin();
  }
});
$('#viewName').addEventListener('keydown',function(e){
  if(e.key!=='Enter')return;
  var n=e.target.value.trim();if(!n){toast('Введите название','err');return}
  state.views.push({name:n,q:state.taskQ,f:state.taskFilter,s:state.taskSort});LS.set('views',state.views);
  closeModal('#mView');renderTasks();paintIcons();toast('Вид сохранён','ok');
});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape')closeTop();
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.pair,.subj,.task')){e.preventDefault();e.target.click()}
  if($('#lightbox').classList.contains('on')){
    if(e.key==='ArrowRight'){lb.i=(lb.i+1)%lb.list.length;lb.scale=1;lb.x=lb.y=0;paintLightbox()}
    if(e.key==='ArrowLeft'){lb.i=(lb.i-1+lb.list.length)%lb.list.length;lb.scale=1;lb.x=lb.y=0;paintLightbox()}
  }
});
function updateChrome(){
  const tabs=$$('.tabbtn'),index=tabs.findIndex(b=>b.dataset.tab===state.tab);
  const nav=$('.tabbar');nav.style.setProperty('--tab',String(Math.max(0,index)));
  nav.querySelector('.tab-lens').style.opacity=index===-1?'0':'1';
  tabs.forEach((t,i)=>{if(i===index)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')});
  const profile=$('#profileBtn');
  profile.classList.toggle('on',state.tab==='profile');
  profile.innerHTML=myName()?esc(myName().split(/\s+/).slice(0,2).map(s=>s.charAt(0)).join('').toUpperCase()):ic('person',20);
  $('.utilities [data-act="admin-open"]').classList.toggle('on',state.tab==='admin');
  $('#barTitle').textContent=state.tab==='schedule'?'Полётный лист':(state.tab==='admin'?'Управление':TAB_TITLES[state.tab]);
  $('#barSub').textContent=(me?.group||'МАИ')+(online?'':' · офлайн');
  $$('[data-act="admin-open"]').forEach(el=>el.hidden=!canManage());
  $('.sbhead b').textContent=me?.group||'Полётный лист';
  tgBack();
}
function closeTop(){
  if($('#lightbox').classList.contains('on'))return closeLightbox();
  if($('#searchPane').classList.contains('on'))return closeSearch();
  const m=$$('.modal.on').pop();
  if(m){if(m.id==='mConfirm')confirmCb=null;if(m.id==='mEdit')return dismissEditor();closeModal('#'+m.id);return}
  if($('#sheet').classList.contains('on'))return closeSheet();
  if(state.tab!=='schedule')go('schedule');
}
function applyTheme(){
  const light=document.documentElement.classList.contains('light'),bg=light?'#E2EDFF':'#0B1530';
  const b=$('#themeBtn');b.innerHTML=ic(light?'moon':'sun',20);
  b.title=light?'Включить тёмную тему':'Включить светлую тему';
  document.querySelector('meta[name="theme-color"]').content=bg;
  if(inTg){
    for(const k of ['setHeaderColor','setBackgroundColor','setBottomBarColor']){
      try{if(typeof tg[k]==='function'&&(k!=='setBottomBarColor'||!tg.isVersionAtLeast||tg.isVersionAtLeast('7.10')))tg[k](bg)}catch(e){}
    }
  }
  if(me&&state.tab==='schedule'&&$('#weekGrid').childElementCount)renderSchedule()
}
function initialTheme(){
  const saved=LS.get('theme',null);
  const dark=saved?saved==='dark':(inTg?tg.colorScheme==='dark':true);
  document.documentElement.classList.toggle('dark',dark);
  document.documentElement.classList.toggle('light',!dark);
  applyTheme()
}
function setViewport(){
  const root=document.documentElement;
  for(const side of ['top','bottom','left','right']){
    const safe=(inTg&&tg.safeAreaInset&&Number(tg.safeAreaInset[side]))||0;
    const control=(inTg&&tg.contentSafeAreaInset&&Number(tg.contentSafeAreaInset[side]))||0;
    root.style.setProperty('--safe'+side[0].toUpperCase()+side.slice(1),Math.max(0,safe+control)+'px');
  }
  const v=window.visualViewport,h=v?v.height:window.innerHeight;
  root.style.setProperty('--vh',h+'px');
  root.style.setProperty('--offset',((v&&v.offsetTop)||0)+'px');
  root.classList.toggle('typing',!!(document.activeElement.matches('textarea,input:not([type="checkbox"])')&&
    (window.innerHeight-h>90||h<530)));
}
function mountTelegram(){
  tg=window.Telegram?.WebApp;inTg=!!tg?.initData;
  if(!inTg)tg=null;
  if(tg){
    try{tg.ready();tg.expand()}catch(e){}
    if(tg.BackButton){try{tg.BackButton.onClick(closeTop)}catch(e){}}
    if(tg.onEvent){
      ['viewportChanged','safeAreaChanged','contentSafeAreaChanged','fullscreenChanged'].forEach(n=>tg.onEvent(n,setViewport));
      tg.onEvent('themeChanged',initialTheme);
      tg.onEvent('activated',()=>{tick();synchronize()});
    }
  }
  setViewport();
  window.addEventListener('resize',setViewport);
  document.addEventListener('focusin',setViewport);document.addEventListener('focusout',setViewport);
  if(window.visualViewport){visualViewport.addEventListener('resize',setViewport);visualViewport.addEventListener('scroll',setViewport)}
  let scrolling=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const plane=$('.sky .flight');
  const onScroll=()=>{
    if(scrolling)return;
    scrolling=true;
    requestAnimationFrame(()=>{
      scrolling=false;
      document.documentElement.classList.toggle('scrolled',window.scrollY>5);
      if(!motion.matches&&state.tab==='schedule'&&plane){
        const d=clamp(window.scrollY,0,180)/180;
        plane.style.translate=(d*12)+'px '+(-d*16)+'px';
        plane.style.rotate=(-d*6)+'deg';
      }
    });
  };
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  tg?.onEvent?.('fullscreenChanged',()=>{if(me&&state.tab==='profile')renderProfile()});
}
function tick(){
  if(document.hidden||!me)return;
  cleanDate();
  if(state.tab==='schedule'){
    heroClock();
    if(!$('#dayList').contains(document.activeElement))renderDay();
    renderAlerts();
  }
}
function init(){
  const gate=$('#gate'),form=$('#loginForm'),message=$('#gateMessage');
  const plane=$('.sky .flight').cloneNode(true);
  for(const node of plane.querySelectorAll('[id]')){
    const name=node.id;
    for(const use of plane.querySelectorAll('[fill],[href],[stroke]')){
      for(const field of ['fill','href','stroke']){
        const v=use.getAttribute(field);
        if(v?.includes('#'+name))use.setAttribute(field,v.replace('#'+name,'#gate-'+name));
      }
    }
    node.id='gate-'+name;
  }
  $('.gate-visual').append(plane);
  document.body.classList.toggle('compact',state.density==='compact');
  mountTelegram();initialTheme();bindCalendar();paintIcons();
  if(inTg){
    $('#gateIntro').textContent='Если профиль уже привязан, нажми «Войти». При первом входе вставь свой код. Этот Telegram будет привязан к профилю.';
    $('#entryCode').placeholder='Если есть код';
    $('#enter').textContent='Войти через Telegram';
  }
  $('#retry').onclick=()=>synchronize(true);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(telegramLaunch&&!inTg){message.textContent='Данные Telegram недоступны. Открой Mini App заново через бота.';return}
    if(!inTg&&!fv('entryCode').trim()){message.textContent='Вставь код приглашения или код с другого устройства.';return}
    $('#enter').disabled=true;message.textContent='Проверяем доступ…';
    try{
      await LS.login(fv('entryCode'),inTg?tg.initData:null);
      form.hidden=true;message.textContent='Загружаем твою группу…';
      await synchronize(true);
    }catch(e){message.textContent=e.message}
    finally{$('#enter').disabled=false}
  };
  if(LS.session){
    const cached=LS.cached();
    if(cached)applySnapshot(cached);
    else {form.hidden=true;message.textContent='Проверяем доступ…';gate.classList.add('loading')}
    synchronize(true)?.finally(()=>gate.classList.remove('loading'));
  }
  $('#editBody').addEventListener('input',()=>{editing=true;$('#formError').hidden=true});
  document.addEventListener('input',e=>{
    if(e.target.dataset.field==='roster'){
      const q=norm(e.target.value.replace(/^@/,''));
      $$('[data-member]').forEach(x=>x.hidden=!x.dataset.member.includes(q));
    }
  });
  document.addEventListener('focusout',()=>{
    if(pendingSync)setTimeout(()=>{
      if(!document.activeElement?.matches('input,textarea,select')&&pendingSync){pendingSync=false;refresh()}
    },200)
  });
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){tick();synchronize()}
    else if(LS.session&&Object.keys(LS.queue).length)synchronize();
  });
  window.addEventListener('storage',e=>{
    if(e.key===LS.slot&&LS.session&&read(LS.slot)?.token!==LS.session.token)location.reload();
  });
  window.addEventListener('online',()=>synchronize(true));
  window.addEventListener('offline',()=>{online=false;syncBanner();if(me)updateChrome()});
  setInterval(()=>{if(!document.hidden&&LS.session)synchronize()},refreshInterval);
  setInterval(tick,30000);
}
try{init()}catch(err){
  $('#gateMessage').textContent='Ошибка запуска. Обнови страницу или открой приложение в другом браузере.';
  console.error(err);
}


if('serviceWorker' in navigator && location.protocol==='https:'){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
    if(LS.session)notice('Офлайн-запуск недоступен. Не закрывай приложение без интернета.');
  });
}
