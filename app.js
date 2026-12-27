import { createGroupChat } from './group-chat.js?v=2627.5';
import {deadlineInfo,orderedIds,campusDay,termOf,termName,coursePassed,recordSource,searchEntry,highlightMatch,searchPage} from './planner.js?v=2627.5';
import { bindMotion, calendarMotion, cascade, pageMotion, reduced, slideChoice, shiftFocus, ringBell, moveTab, panelMotion } from './motion.js?v=2627.5';
import { createNotifications, notificationRoute, botHealthView } from './notifications.js?v=2627.5';
import { launchContext, signalReady, telegramHost } from './launch.js';
import { FlightStore, checkSite, preferDesktopRoute, legacyProfile, normalizeCode, read } from './data.js?v=2627.5';
import {teacherStates,stages,livePair,lecture,byStart,myGroup,mainPair,stageOf,parseDebt,calendarPreview,changeNotes,parseGroupTable,tableHeader,overlaps} from './daily.js?v=2627.5';
import { endpoint, refreshInterval } from './config.js';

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


let serverOffset=0;
function campusTime(){return new Date(Date.now()+serverOffset+3*3600000)}
const nativeLaunch=telegramHost(window);
const platform=new URLSearchParams(location.hash.slice(1)).get('tgWebAppPlatform')||window.Telegram?.WebApp?.platform||'';
const desktop=nativeLaunch&&['tdesktop','macos','unigram'].includes(platform);
const launch=launchContext(location.hash,window.Telegram?.WebApp?.initData,nativeLaunch);
let proof=launch.proof;
let me=null, storageOK=true, online=false, pendingSync=false, editing=false;
let LS=new FlightStore(launch.scope,()=>{storageOK=false},!launch.mini||nativeLaunch);
function skipAutomaticLogin(){
  if(launch.mini)try{sessionStorage.setItem('flight.skipLogin','1')}catch{}
}
function wantAutomaticLogin(){
  if(!proof||!nativeLaunch)return false;
  try{
    const skip=sessionStorage.getItem('flight.skipLogin');
    sessionStorage.removeItem('flight.skipLogin');
    return !skip;
  }catch{return false}
}
let assessments={},studyTerm='',newsSeq=0,byDate=new Map();
let timetable=null, allHomework=[], selectedGroup='', pendingFile=null;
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
events:{c:'#A2591C',k:'ИВ'},lang:{c:'#0E7C86',k:'ИЯ'},
econ27:{c:'#A55C12',k:'ЭТ'},phys27:{c:'#107764',k:'ОФ'},prob27:{c:'#9651B6',k:'ТВ'},prog27:{c:'#326AC2',k:'ПР'}};
var ALIAS=[['it','информационные технологии'],['infopravo','информационное право'],['cg','компьютерная графика'],['cg','инженерная и компьютерная'],
['history','история'],['matan','математический анализ'],['philosophy','философия'],['org','основы российской'],['varkt','варкт'],
['vpd','введение в проф'],['linal','линейная алгебра'],['matlog','математическая логика'],['pe','физическая культура'],['pe','физкультура'],
['events','ивенты'],['lang','иностранный язык'],['lang','английский язык']];
function sid(t){const direct=db?.subjects.find(row=>norm(row.name)===norm(t));if(direct)return direct.id;var s=String(t||'').toLowerCase();for(var i=0;i<ALIAS.length;i++){if(s.indexOf(ALIAS[i][1])>=0)return ALIAS[i][0]}return null}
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
  adminTab:'schedule',adminQ:'',adminLimit:20,
  matPhotos:[],subjPhotos:[],searchResults:[]
};
var TAB_TITLES={schedule:'Расписание',subjects:'Предметы',tasks:'Задания',session:'Сессия',materials:'Материалы',profile:'Профиль',admin:'Панель управления'};
function canManage(){return me?.role==='admin'||me?.role==='starosta'}
function canEdit(){return online&&(canManage()||me?.editor===true)}
function isAdmin(){return me?.role==='admin'}
function subjectName(id){var i;for(i=0;i<db.subjects.length;i++)if(db.subjects[i].id===id)return db.subjects[i].name;return id}
function daysLeft(deadline){return deadlineInfo({deadline},todayISO()).days}
function dueInfo(h){return deadlineInfo(h,todayISO(),isDone(h))}
function isHot(h){return dueInfo(h).hot}
function taskStage(h){return stageOf(LS.get('stage_'+h.id,''),state.done.has(h.id))}
function isDone(h){return taskStage(h)==='accepted'}
function myName(){return me?.name||''}
function mondayOf(d){var x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
var BASE_MON=mondayOf(parseISO(todayISO()));
function weekMonday(off){var d=new Date(BASE_MON);d.setDate(d.getDate()+off*7);return d}
function weekRange(off){var m=weekMonday(off),s=new Date(m);s.setDate(m.getDate()+6);return fshort(m)+' — '+fshort(s)}
function isoWeek(d){var t=new Date(d);t.setHours(0,0,0,0);t.setDate(t.getDate()+3-((t.getDay()+6)%7));var f=new Date(t.getFullYear(),0,4);return 1+Math.round(((t-f)/864e5-3+((f.getDay()+6)%7))/7)}
function weekKind(off){return isoWeek(weekMonday(off))%2===1?'числитель':'знаменатель'}
function isNumeratorDate(ds){return isoWeek(mondayOf(parseISO(ds)))%2===1}
function pairSubject(r){
  return r.subject_id||sid(r.subject);
}
function pairVisible(r){if(!myGroup(r,selectedGroup))return false;if(!r.w||r.w==='both')return true;return (r.w==='num')===isNumeratorDate(r.date)}
function pairsOn(ds){return (byDate.get(ds)||[]).filter(pairVisible).sort(function(a,b){return String(a.time_start).localeCompare(String(b.time_start))})}
function weekCount(off){var m=weekMonday(off),s=new Date(m);s.setDate(m.getDate()+6);var a=iso(m),b=iso(s);return db.schedule.filter(function(r){return r.date>=a&&r.date<=b&&pairVisible(r)&&livePair(r)}).length}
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
  if(toastQueue[toastQueue.length-1]?.msg!==msg)toastQueue.push({msg,kind,action});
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
const notifications=createNotifications({
  getMe:()=>me, telegram:()=>tg, call:(op,args)=>LS.call(op,args),
  seen:seq=>{
    if(!seq)return;
    const previous=[...state.dismissed].find(x=>x.startsWith('news@'));
    if(Number(previous?.slice(5)||0)>=seq)return;
    state.dismissed.delete(previous);state.dismissed.add('news@'+seq);
    LS.set('dismissed',[...state.dismissed]);updateNews(newsSeq);
  },
  openSheet,esc,ic,date:fdate,time:schoolStamp,toast,report:showError
});
let pendingRoute=notificationRoute(location.search);
function followNotification(){
  if(!pendingRoute||!online||!me)return;
  const route=pendingRoute;
  pendingRoute=null;
  try{
    const url=new URL(location.href);
    url.searchParams.delete('open');
    history.replaceState(history.state,'',url);
  }catch{}
  if(route.kind==='settings')return notifications.settings();
  if(route.kind==='inbox')return inbox();
  if(route.kind==='day'){go('schedule');jumpDay(route.date);return}
  if(route.kind==='tasks')return go('tasks');
  if(route.kind==='pair'){
    const pair=db.schedule.find(r=>r.id===route.id&&pairVisible(r));
    if(pair){go('schedule');jumpDay(pair.date);openPairSheet(pair.id);return}
  }
  if(route.kind==='task'&&db.homework.some(h=>h.id===route.id)){
    go('tasks');openTaskSheet(route.id);return;
  }
  toast('Запись больше недоступна. Показываем свежие изменения.');
  inbox();
}
function updateNews(seq){
  const before=newsSeq;newsSeq=seq;
  const seen=Number([...state.dismissed].find(x=>x.startsWith('news@'))?.slice(5)||0);
  $('#inboxBtn').classList.toggle('unread',seq>seen);
  if(before!==seq){notifications.invalidate();if(seq>seen&&before)ringBell($('#inboxBtn svg'))}
}
function inbox(){
  if(!newsSeq)$('#inboxBtn').classList.remove('unread');
  ringBell($('#inboxBtn svg'));
  const due=db.homework.filter(h=>!isDone(h)&&h.deadline&&isHot(h))
    .sort((a,b)=>a.deadline.localeCompare(b.deadline));
  const html=due.map(h=>'<button class="histitem inbox-item" data-act="task-open" data-id="'+esc(h.id)+'"><b>'+
    esc(fdate(h.deadline))+' · '+esc(subjectName(h.subject))+'</b><span>'+esc(h.text)+'</span></button>').join('');
  openSheet('Уведомления','<div id="news"><div class="bot-slot">'+notifications.banner()+'</div>'+
    '<div class="recent-list"></div></div><div class="card"><div class="ct">Ближайшие сроки</div>'+
    (html||'<p class="muted">На ближайшие три дня всё сделано.</p>')+'</div>'+
    '');
  if(online)notifications.loadInbox($('#news'));
}
function syncLabel(){
  if(LS.volatile)return 'Вход до закрытия страницы';
  if(!storageOK)return 'Нет места для локальной копии';
  if(LS.conflicts.length)return 'Нужно сверить изменения';
  if(Object.keys(LS.queue).length)return 'Ждёт синхронизации';
  return online?'Синхронизировано':connecting?'Проверяем связь…':'Копия на устройстве';
}
function syncBanner(){
  if(!me)return;
  const pending=Object.keys(LS.queue).length, b=$('#banner');
  b.className='banner';
  const review=LS.conflicts.length>0;
  if(LS.volatile||!storageOK||review||!online||pending){
    const message=LS.volatile&&storageOK&&!review&&online&&!pending?'Временный вход. После закрытия понадобится новый код.':
      !storageOK?'Память недоступна. Дождись синхронизации. Вход может не сохраниться.':
      review?'На другом устройстве есть изменения. Выбери версию.':
      !online?(connecting?'Проверяем связь… ':'Нет связи с группой. Повторим автоматически. ')+'Копия · '+(LS.checkedAt?schoolStamp(new Date(LS.checkedAt).toISOString())+' МСК':'без сети')+(pending?' · Есть черновики':''):'Сохраняем изменения…';
    b.innerHTML='<span>'+esc(message)+'</span>'+(review?'<button data-act="review">Сверить</button>':
      !online&&!connecting?'<span class="reconnect"><button data-act="retry">Повторить</button>'+
        (connectionInfo?'<button data-act="diagnose" aria-label="Диагностика подключения">'+ic('info',17)+'</button>':'')+'</span>':'');
  }else b.classList.add('hide');
  const label=$('#profileSync');if(label)label.textContent=syncLabel();
  document.body.classList.toggle('offline',!online);
}
function compareChanges(){
  const k=LS.conflicts[0];
  if(!k){closeSheet();return}
  const task=db.homework.find(h=>'stage_'+h.id===k), subject=db.subjects.find(x=>k.endsWith('_'+x.id));
  const title=task?subjectName(task.subject)+' · '+task.text:subject?subject.name+' · '+({notes:'Заметка',points:'Баллы',debt:'Работа'}[k.split('_')[0]]||'Прогресс'):
    ({done:'Выполненные задания',order:'Мой порядок',english_group:'Подгруппа',auto_done:'Сессия',pins_hw:'Закреплённые задания',pins_subj:'Закреплённые предметы',views:'Сохранённые виды',dismissed:'Прочитано'}[k]||'Личная запись');
  const show=v=>Array.isArray(v)?v.map(x=>x.name||db.homework.find(h=>h.id===x)?.text||subjectName(x)||x).join(' · '):
    task?stages[v]||'В работе':k.startsWith('debt_')?parseDebt(v)?.text||v:v;
  const card=(label,value,id)=>'<div class="card"><div class="ct">'+label+'</div><p class="pre">'+
    esc(show(value)||'Пусто')+'</p><button class="btn" data-act="'+(id?'keep-local':'keep-remote')+'" data-key="'+esc(k)+'" data-id="'+esc(id)+'">Оставить эту версию</button></div>';
  const list=LS.variants[k];
  openSheet('Сверить изменения','<h3>'+esc(title)+'</h3>'+list.map((d,i)=>card('Черновик '+(i+1),d.value,d.id)).join('')+
    (list.some(d=>d.blocked)?card('В облаке',LS.base[k],''):''));
}
function showError(e){
  if(e.code==='LOGIN_REQUIRED'||e.code==='STALE'){
    if(e.code==='LOGIN_REQUIRED')LS.expire();
    skipAutomaticLogin();
    document.body.classList.add('locked');location.reload();return;
  }
  // A single photo, journal or preference request cannot invalidate a
  // completed sync. Check connectivity using a read, never repeat the action.
  if(e.code==='NETWORK'&&me&&!syncing&&online)queueReconnect(2500);
  toast(e.message,'err');
}
function applyPersonal(){
  selectedGroup=LS.get('english_group','');
  db.homework=allHomework.filter(h=>myGroup(h,selectedGroup));
  state.done=new Set(LS.get('done',[]));state.passed=new Set(LS.get('auto_done',[]));
  state.pinsTask=new Set(LS.get('pins_hw',[]));state.pinsSubject=new Set(LS.get('pins_subj',[]));
  state.dismissed=new Set(LS.get('dismissed',[]));state.order=LS.get('order',[]);state.views=LS.get('views',[]);
}
function applySnapshot(data){
  const previous=me?.id===data.me.id?db.schedule:null;
  db={...data.db}; me=data.me;state.role=me.role;allHomework=db.homework;
  timetable=data.timetable||null;assessments=data.assessments||{};
  byDate=new Map();
  for(const row of db.schedule){
    if(!byDate.has(row.date))byDate.set(row.date,[]);
    byDate.get(row.date).push(row);
  }
  if(!studyTerm)studyTerm=termOf(todayISO());
  members=data.members||[];historyRows=data.history||[];myMarks=data.marks||[];
  CONTACTS=data.contacts||[];SESSION_EVENTS=data.events||[];
  applyPersonal();
  const opened=$('#sheetBody').dataset.pair;
  if(opened&&$('#sheet').classList.contains('on')){
    const current=db.schedule.find(x=>x.id===opened),old=previous?.find(x=>x.id===opened);
    if(!current||!pairVisible(current))closeSheet();
    else if(current.revision!==old?.revision)openPairSheet(opened);
  }
  if(data.news!=null)updateNews(data.news);
  if(previous){
    const changes=changeNotes(previous,db.schedule,todayISO(),pairVisible);

    if(changes.length&&data.news==null){
      $('#inboxBtn').classList.add('unread');
      ringBell($('#inboxBtn svg'));
    }
    if(changes.length)toast(changes.length===1?changes[0]:'Изменений в расписании · '+changes.length,'',{label:'Смотреть',fn:inbox});
  }
  if(previous&&layerRole!==roleStamp()){layers.length=0;closeSheet();closeSearch()}
  layerRole=roleStamp();
  if(!canManage()){
    latestJournal++;loadingDay='';audit=[];journalRows=[];loadedDay='';clearSelected();$('#adminBody').replaceChildren();
    if(state.tab==='admin'&&(!canEdit()||!editorTabs.includes(state.adminTab))){closeModal('#mEdit');closeModal('#mAtt');closeSheet();go('schedule')}
  }
  document.body.classList.remove('locked');
  $('#gate').hidden=true;$('#entryCode').value='';
  if(!document.activeElement?.matches('input,textarea,select')||state.tab==='schedule'||$('#mEdit').classList.contains('on'))refresh();
  else {renderChrome();pendingSync=true}
  if(canManage()&&state.tab==='schedule'&&loadedDay===state.date&&previous)loadJournal(state.date);
  syncBanner();
}
let syncing=null,syncAgain=false,saveTimer,connectionAttempt=0,reconnectTimer,failures=0,nextRetry=0;
let connecting=false,connectionInfo='';
function queueReconnect(delay){
  clearTimeout(reconnectTimer);
  reconnectTimer=setTimeout(()=>{
    if(!document.hidden&&!syncing&&LS.session)synchronize();
  },Math.max(500,delay));
}
function offline(){
  online=false;
  if(me){syncBanner();updateChrome()}
  queueReconnect(1500);
}
function resetConnection(){
  connectionInfo='';
  connectionAttempt++;
  clearTimeout(reconnectTimer);
  $('#networkHelp').hidden=$('#retry').hidden=true;
  $('#gate').classList.remove('unreachable');
}
function connectionProblem(e){
  const n=++connectionAttempt, saved=!!LS.session;
  if(!saved)connectionInfo=diagnostic(e);
  $('#networkHelp').hidden=false;
  $('#gate').classList.toggle('unreachable',saved);
  $('#retry').hidden=$('#switchLogin').hidden=!saved;
  $('#openSite').hidden=!launch.mini;
  $('#gateMessage').textContent=saved?'Не удалось загрузить группу. Твой вход сохранён.':'Не удалось связаться с сервером. Проверь сеть и попробуй снова.';
  $('#copyConnection').textContent='Скопировать диагностику';
  // Fixed categories only. No raw exception, client URL, launch data or account id.
  const info=$('#connectionInfo');
  const summary=connectionInfo;
  info.textContent=summary;
  checkSite().then(status=>{
    if(connectionAttempt!==n)return;
    info.textContent=summary+' · '+status;
    if(saved)$('#gateMessage').textContent=status==='Сайт доступен'?
      'Не удалось получить данные группы. Повторим автоматически. Вход сохранён.':
      'Проверь интернет на этом устройстве. Вход сохранён.';
  });
}
function diagnostic(e){
  return 'PL 2627.5 · '+(desktop?'TG Desktop':launch.mini?'TG':'Web')+' · '+
    (LS.session?'Группа':'Вход')+' · '+(e.diagnostic||'NET');
}
function synchronize(force=false){
  if(!LS.session)return;
  if(syncing){if(force||Object.keys(LS.queue).length)syncAgain=true;return syncing}
  if(!force&&!online&&Date.now()<nextRetry)return;
  clearTimeout(reconnectTimer);
  if(force)LS.version='';
  connecting=!online;
  if(me&&connecting){syncBanner();updateChrome()}
  syncing=(async()=>{
    try{
      if(!me){
        $('#retry').disabled=$('#switchLogin').disabled=true;
        $('#gateMessage').textContent='Загружаем группу…';
      }
      // Establish a working read route before uploading pending changes.
      LS.reloadDrafts();
      if((!online||LS.uncertain)&&Object.keys(LS.queue).length){
        const initial=await LS.snapshot();
        if(initial?.db){online=true;applySnapshot(initial)}
      }
      const saved=await LS.flush();
      const data=await LS.snapshot();
      if(!data){syncAgain=true;return}
      online=true;
      if(data.time)serverOffset=Date.parse(data.time)-Date.now();
      if(data.db)applySnapshot(data);
      else {
        if(me&&(data.profile||saved)){
          applyPersonal();
          if(!document.activeElement?.matches('input,textarea,select'))refresh();else pendingSync=true;
        }
        syncBanner();if(me)updateChrome()
      }
      if(data.news!=null)updateNews(data.news);
      groupChat.check();
      failures=nextRetry=0;
      resetConnection();
      followNotification();
    }catch(e){
      if(e.code==='LOGIN_REQUIRED'||e.code==='STALE')return showError(e);
      if(e.code==='NETWORK'){
        online=false;connectionInfo=diagnostic(e);
        nextRetry=Date.now()+Math.min(90000,3000*2**Math.min(5,failures++))*(.8+Math.random()*.4);
        queueReconnect(nextRetry-Date.now()+30);
      }
      if(!me){
        $('#loginForm').hidden=true;$('#retry').hidden=false;
        if(e.code==='NETWORK')connectionProblem(e);
        else $('#gateMessage').textContent=e.message;
      }else{
        updateChrome();syncBanner();
        if(e.code!=='NETWORK')showError(e);
      }
    }
  })().finally(()=>{
    connecting=false;
    $('#retry').disabled=$('#switchLogin').disabled=false;syncing=null;
    if(me&&!online){updateChrome();syncBanner()}
    if(syncAgain){syncAgain=false;synchronize()}
  });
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
  // A read already in flight may have started before this mutation committed.
  if(syncing)syncAgain=true;
  await synchronize();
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
  const rows=(table==='homework'?allHomework:db[table]).filter(x=>ids.includes(x.id)).map(({id,revision})=>({id,revision}));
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
  const account='<div class="settings"><p>Сеанс на 30 дней. Для второго устройства используй кнопку «Подключить устройство».</p>'+
    row('device','Подключить устройство')+
    (proof&&!me.linked?row('bind','Привязать Telegram'):'')+
    (Object.keys(legacyProfile()).length&&!Object.keys(LS.base).length?row('legacy','Перенести старый прогресс'):'')+
    (tg?.isVersionAtLeast?.('8.0')&&tg.requestFullscreen?row('fullscreen',tg.isFullscreen?'Выйти из полного экрана':'На весь экран'):'')+
    row('logout','Выйти здесь')+'</div>';
  const rescue='<div class="settings"><p>При входе с резервным кодом закроются все старые сеансы.</p>'+
    row('recovery','Создать резервный код')+row('logout_all','Завершить все сеансы')+'</div>';
  return fold('access','key','Устройства и вход',account,me.linked?'Telegram привязан':'По коду')+
    fold('rescue','shield','Восстановление',rescue);
}
async function signOut(op){
  if(Object.keys(LS.queue).length){
    await synchronize();
    if(Object.keys(LS.queue).length){toast('Есть неотправленные изменения. Сначала синхронизируй профиль.','err');return}
  }
  try{
    await LS.call(op);
    skipAutomaticLogin();LS.clear();document.body.classList.add('locked');location.reload();
  }catch(e){showError(e)}
}
function revealCode(title,msg,code){
  openSheet(title,'<div class="card settings"><p>'+esc(msg)+'</p><code class="private-code">'+esc(code)+
    '</code><button class="btn" data-act="copy-code">'+ic('copy',17)+'Скопировать код</button></div>');
}
async function deviceCode(action){
  const r=await mutate(action);
  if(r)revealCode(action==='device'?'Новое устройство':'Резервный код',action==='device'?
    'Одно устройство · 5 минут · один вход. На ПК вставь код в браузере. В Telegram привязанный профиль открывается без кода. Никому не передавай код.':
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
  if(!day||!canManage()||!online||loadingDay===day)return;
  loadingDay=day;
  const epoch=++latestJournal;
  if(loadedDay!==day){journalRows=[];audit=[];loadedDay='';loadingDay=day}
  try{
    const data=await LS.call('journal',{day});
    if(epoch!==latestJournal||!canManage())return;
    loadedDay=day;loadingDay='';journalRows=data.marks;audit=data.events;
    if(state.tab==='admin'&&state.adminTab==='journal')renderLogItems();
    if($('#mAtt').classList.contains('on'))renderAttList();
    if(state.tab==='schedule'&&state.date===day){const info=selectedDay();renderBrief(info);renderDay(info)}
  }catch(e){if(epoch===latestJournal){loadingDay='';showError(e)}}
}
function memberOptions(){
  return '<option value="">Выбери студента</option>'+members.filter(m=>m.status==='active'&&m.id!==me.id).map(m=>
    '<option value="'+esc(m.id)+'">'+esc(m.name)+(m.username?' · @'+esc(m.username):' · '+esc(m.id.slice(0,5)))+'</option>').join('');
}
const marking=new Set();
async function addAttendance(member=$('#attInput').value,pair=attPairId,button=null){
  if(!member)return toast('Выбери студента','err');
  const key=pair+'-'+member;
  if(marking.has(key)||!canRecord(pairById(pair)))return;
  marking.add(key);
  if(button){button.disabled=true;button.textContent='Отправляем…'}
  try{
    const ok=await mutate('mark',{pair,member});
    if(ok){
      $('#attInput').value='';toast('Отметка добавлена','ok');
      if(button)button.textContent='Отмечен';
      if(state.tab!=='admin'&&state.date!==pairById(pair)?.date)loadJournal(pairById(pair)?.date);
    }else if(button){button.textContent='Проверить';button.disabled=false}
  }finally{marking.delete(key)}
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
const groupChat=createGroupChat({esc,ic,call:(op,args)=>LS.call(op,args),openSheet,confirm:askConfirm,
  copy:copyText,toast,error:showError,canManage,user:()=>me,subjects:()=>db.subjects,stamp:schoolStamp,
  sync:()=>synchronize(),telegram:()=>tg});
function rosterPanel(){
  const html=members.map(m=>{
    const edit=m.id!==me.id && m.role!=='admin'&&(isAdmin()||m.role==='student');
    const btn=(act,title)=>'<button class="btn ghost xs" data-act="'+act+'" data-id="'+esc(m.id)+'">'+title+'</button>';
    return '<div class="card member" data-member="'+esc(norm(m.name+' '+(m.username||'')))+'"><b>'+esc(m.name)+'</b>'+
      '<p class="muted">'+roleLabel(m.role)+(m.editor?' · Редактор':'')+(m.username?' · @'+esc(m.username):members.some(x=>x.name===m.name&&x.id!==m.id)?' · '+esc(m.id.slice(0,6)):'')+' · '+
      (({pending:'Приглашён',active:'Активен',revoked:'Доступ закрыт'})[m.status]||'Участник')+(m.linked?' · Telegram ✓':'')+'</p>'+
      (edit?'<details class="person-menu"><summary aria-label="Действия · '+esc(m.name)+'">•••</summary><div class="member-actions">'+btn('rename','Изменить')+
        (m.status==='pending'||isAdmin()?btn('reissue','Новый код'):'')+
        (isAdmin()&&m.status==='active'?btn('role',m.role==='student'?'Назначить старостой':'Снять роль'):'')+
        (dailyReady()&&isAdmin()&&m.role==='student'&&m.status==='active'?btn('editor',m.editor?'Снять права редактора':'Сделать редактором'):'')+
        (m.status!=='revoked'?btn('revoke','Отозвать доступ'):'')+'</div></details>':'')+'</div>';
  }).join('');
  return groupChat.entry()+'<div class="toolbar"><input class="inp" type="search" data-field="roster" value="'+esc(state.rosterQ||'')+'" aria-label="Поиск участника" placeholder="ФИО или @username">'+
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
  const title={editor:'Изменить права редактора?',role:'Изменить роль?',revoke:'Закрыть доступ?',reissue:'Выдать новый код?'}[op];
  const msg=op==='editor'?(m.editor?'Будет доступен только режим студента.':'Можно менять пары, задания, материалы и предметы. Журнал и список группы закрыты.'):op==='role'?'Новая роль · '+roleLabel(m.role==='student'?'starosta':'student'):
    'Старые сеансы и коды перестанут работать. Прогресс сохранится.';
  askConfirm(title,m.name+'. '+msg,'Подтвердить',()=>{
    mutate(op,{id,version:m.version,editor:!m.editor,role:m.role==='student'?'starosta':'student'},r=>{
      if(r.code)inviteCode(r);else toast('Права обновлены','ok')
    });
  })
}
async function adminHealth(manual=false){
  const target=$('#view-admin.on #botHealth');
  if(!isAdmin()||!target||target.hasAttribute('aria-busy')||!online)return;
  target.setAttribute('aria-busy','true');
  try{
    const p=await LS.call('system');
    if(!target.isConnected||!isAdmin())return;
    if(target.dataset.ready!==String(p.ready))notifications.invalidate();
    target.dataset.ready=String(p.ready);
    replaceIfChanged(target,botHealthView(p,{esc,ic,time:schoolStamp,project:new URL(endpoint).hostname.split('.')[0]}));
    if(manual)toast(p.ready?'Бот подключён':'Показан результат последней проверки');
  }catch(e){
    if(!target.isConnected)return;
    if(!target.hasAttribute('data-ready'))target.innerHTML='Статус недоступен. <button class="btn ghost" data-act="health">Повторить</button>';
    if(manual||['LOGIN_REQUIRED','STALE'].includes(e.code))showError(e);
  }finally{target.removeAttribute('aria-busy')}
}
async function archivePanel(){
  if(!isAdmin()||!online)return;
  try{
    const rows=await LS.call('archives');
    if(!isAdmin())return;
    openSheet('Архив группы',rows.length?rows.map(r=>'<button class="prep-line" data-act="restore-row" data-id="'+esc(r.id)+'" data-table="'+esc(r.kind)+'" data-rev="'+Number(r.revision)+'"><span>'+esc(r.title)+'<small>'+esc(schoolStamp(r.at))+'</small></span>Вернуть</button>').join(''):'<p>Архив пуст</p>');
  }catch(e){showError(e)}
}
function adminSystem(){
  const verbs={approve:'заявка одобрена',reject:'заявка отклонена',dismiss:'предложение отклонено',publish:'опубликовано',link:'чат подключён',unlink:'чат отключён',auto:'автопоиск',manual:'по команде',editor:'права редактора',refresh:'запрос обновления',save:'сохранение',archive:'в архив',restore:'восстановление',rename:'изменение',revoke:'отзыв',
    reissue:'перевыпуск',invite:'приглашение',bind:'привязка',role:'смена роли',device:'другое устройство',recovery:'резервный код',
    mark:'отметка',unmark:'снятие',restore_mark:'возврат',telegram:'Telegram'};
  const types={chat:'Чат группы',schedule:'Расписание',subjects:'Предметы',materials:'Материалы',homework:'Задания',attendance:'Посещаемость',
    login:'Вход',logout:'Выход',logout_all:'Выход везде',member:'Участник',issue:'Код',telegram:'Telegram'};
  return (isAdmin()?'<div class="card" id="botHealth" role="status">Проверяем отправку…</div><button class="btn ghost" data-act="archive">Архив группы</button>':'')+'<div class="card"><div class="ct">Последние действия</div><p class="muted">До 100 событий · московское время</p>'+
    historyRows.map(x=>{
      const [type,action]=x.action.split('.');
      const who=members.find(m=>m.id===x.target);
      return '<div class="event"><small>'+esc(x.at.slice(0,16).replace('T',' '))+' · '+esc(x.actor)+'</small>'+
      esc(types[type]||type)+(action?' · '+esc(verbs[action]||action):'')+(type==='member'&&who?' · '+esc(who.name):'')+'</div>';
    }).join('')+'</div>'+(isAdmin()?'<button class="btn ghost" data-act="backup">Учебные данные · все подгруппы</button>':'');
}

function attFor(id){return activeMarks().filter(r=>r.pair_id===id).sort((a,b)=>a.time.localeCompare(b.time))}
function pairById(id){return db.schedule.find(r=>r.id===id)}
function entryTitle(x){return x.start+' · '+x.subject}
function openAttModal(pairId){
  if(!canManage())return;
  const r=pairById(pairId);if(!canRecord(r))return;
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
  if(a.member_id===me?.id)return '';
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
  const completed=new Set(db.schedule.filter(r=>lecture(r)&&pairVisible(r) && (r.date<todayISO()||
    (r.date===todayISO()&&toMin(r.time_end)<=nowMin()))).map(r=>r.id));
  const attended=new Set(mine.filter(r=>completed.has(r.pair_id)).map(r=>r.pair_id));
  const rate=$('#attRate');
  if(!online){box.textContent='История доступна при подключении к сети.';return}
  if(rate)rate.textContent=name&&completed.size?String(attended.size):'—';
  const summary=completed.size?'Лекций с отметкой · '+attended.size+'. Отсутствие отметки не считается пропуском.':'Завершённых лекций пока нет';
  box.innerHTML=!name?'Укажи имя в профиле, чтобы увидеть историю.':
    '<p class="muted">'+summary+'</p>'+mine.map(a=>'<div class="histitem">'+ic('check',14)+
    '<span style="flex:1;min-width:0">'+esc(entryTitle(a))+'</span><span class="when">'+esc(fdate(a.day))+' · '+esc(a.time)+'</span></div>').join('');
}
function showLog(r){
  if(!canManage())return;state.adminTab='journal';logFilter.day=r?r.date:todayISO();
  logFilter.pair=r?r.id:'';logFilter.search='';logFilter.mode='list';go('admin')
}
function openAdmin(){
  if(!canEdit())return;
  if(state.tab==='admin'){go('schedule');return}
  clearSelected();state.adminTab='schedule';state.adminQ='';state.adminLimit=20;go('admin');
}
function logPairs(){return pairsOn(logFilter.day).filter(lecture)}
function pairOptions(){
  const pairs=logPairs(), seen=new Set(pairs.map(r=>r.id));
  const options=pairs.map(r=>[r.id,r.time_start+' · '+r.subject]);
  audit.filter(r=>r.day===logFilter.day&&!seen.has(r.pair_id)).forEach(r=>{
    if(!seen.has(r.pair_id)){options.push([r.pair_id,entryTitle(r)+' (архив)']);seen.add(r.pair_id)}
  });
  if(!seen.has(logFilter.pair))logFilter.pair='';
  return '<option value="">Все лекции</option>'+options.map(([id,title])=>
    '<option value="'+esc(id)+'"'+(id===logFilter.pair?' selected':'')+'>'+esc(title)+'</option>').join('')
}
function journalPanel(){
  return '<section id="journal"><div class="card ledger"><div class="ledger-head"><h2>Журнал лекций</h2>'+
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
  const candidates=list&&canRecord(pair)?members.filter(m=>m.status==='active'&&m.id!==me.id&&!journalRows.some(r=>r.member_id===m.id&&r.pair_id===pair.id)&&
    norm(m.name+' '+(m.username||'')).includes(norm(logFilter.search))):[];
  const quick=candidates.length?'<div class="card"><b>Без отметки</b>'+candidates.map(m=>'<button class="prep-line" data-act="mark-now" data-id="'+esc(m.id)+'" data-pair="'+esc(pair.id)+'"'+(marking.has(pair.id+'-'+m.id)?' disabled':'')+'><span>'+esc(m.name)+'<small>'+esc(m.username?'@'+m.username:m.id.slice(0,6))+'</small></span>Отметить</button>').join('')+'</div>':'';
  $('#logItems').innerHTML=quick+'<div class="log-summary"><b>'+lead+'</b>'+
    (pair&&list&&canRecord(pair)?'<button class="btn sm" data-act="att-open" data-id="'+esc(pair.id)+'">'+ic('plus',14)+'Вручную</button>':
    '<button class="btn ghost sm" data-act="log-copy" aria-label="Скопировать список">'+ic('copy',15)+'Копировать</button>')+'</div>'+
    (n?'<div class="card log-rows">'+rows.map(r=>{
      const ini=r.student.split(/\s+/).slice(0,2).map(w=>w.charAt(0)).join('').toUpperCase();
      const label=list?(r.source==='manual'?'Вручную':'Самостоятельно'):actionName(r);
      return '<div class="log-entry '+(list?'':r.action)+'"><span class="initials">'+esc(ini)+'</span>'+
        '<div class="log-who"><b>'+esc(r.student)+'</b><div>'+esc(entryTitle(r))+'</div><small>'+label+(!list?' · '+esc(r.actor):'')+
        (!list && r.at.slice(0,10)!==r.day?' · '+fdate(r.at.slice(0,10)):'')+'</small></div>'+
        '<time>'+esc(list?r.time:r.at.slice(11,19))+'</time>'+(list?deleteButton(r):r.action==='delete'&&audit.filter(x=>x.id===r.id).pop()?.revision===r.revision?'<button class="mini" data-act="restore-mark" data-id="'+esc(r.id)+'" data-revision="'+esc(r.revision)+'" aria-label="Восстановить">'+ic('undo',16)+'</button>':'')+'</div>';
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
  var rb=$('#roleBadge');if(rb){rb.textContent=me?.editor?'Редактор':roleLabel(state.role);rb.className='pill '+(state.role==='student'?'':'info')}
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
  db.homework.slice().sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999')).forEach(function(h){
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
  replaceIfChanged(box,list.map(function(n){
    return '<div class="alert'+(n.fire?' fire':'')+'"><span class="ai">'+ic(n.fire?'flame':'bell',14)+'</span>'+
    '<button class="txt" data-act="task-open" data-id="'+esc(n.h.id)+'"><b>'+n.t+' · '+esc(subjectName(n.h.subject))+'</b><div class="clamp2" style="color:var(--tx2)">'+esc(n.h.text)+'</div></button>'+
    '<button class="ibtn sm" data-act="alert-dismiss" data-key="'+esc(n.key)+'" aria-label="Скрыть">'+ic('x',13)+'</button></div>';
  }).join(''));
}
const palette = {
  econ27:['#ed9449','#8d4510','#f8bf86'],phys27:['#14b8a6','#047661','#82f3da'],lang:['#0caebe','#066478','#85e7f6'],
  prob27:['#ae76e5','#7433a7','#e8c2ff'],prog27:['#6488ff','#254ac1','#bdcbff'],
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
function current(r){return livePair(r)&&r.date===todayISO() && toMin(r.time_start)<=nowMin() && nowMin()<toMin(r.time_end)}
function selectedDay(date=state.date){
  const report=timetable?.report,checked=timetable?.checked;
  const coverage={from:report?.from,through:report?.through,
    stale:!!timetable?.error||!!checked&&Date.now()-Date.parse(checked)>86400000};
  const rows=db.schedule.filter(pairVisible).sort(byStart);
  if(!coverage.from&&coverage.through)coverage.from=rows.find(r=>r.date<=coverage.through&&r.origin===report.source)?.date;
  return campusDay(rows,date,todayISO(),localTime(),coverage);
}
function heroClock({kind,current,live,target,stale}){
  const labels={free:'Сегодня без пар',unknown:'Расписание на дату не загружено',stale:'Расписание требует сверки',
    cancelled:'Занятия отменены',ended:'Пары закончились',other:live.length+' '+plural(live.length,'пара','пары','пар')};
  let status=labels[kind]||'';
  if(current)status='Идёт пара · ещё '+minsLeft(toMin(current.time_end)-nowMin());
  if(kind==='break'||kind==='upcoming')status=(kind==='break'?'Перерыв · ещё ':'До пары ')+minsLeft(toMin(target.time_start)-nowMin());
  if(kind==='free'&&state.date!==todayISO())status='На этот день пар нет';
  replaceIfChanged($('#skyStatus'),(current?'<i class="live-pip"></i>':ic('clock',15))+'<span>'+esc(status)+(stale&&live.length?' · Нужна сверка':'')+'</span>');
}
function dayTarget(){return selectedDay().target}
function attendanceAction(r){
  const marked=lecture(r)&&myMarks.some(x=>x.pair_id===r.id&&x.member_id===me?.id);
  return (marked?'<span class="timeleft">'+ic('verify',15)+'Отмечен</span>':'')+
    (canRecord(r)?'<button class="btn sm ghost" data-act="att-open" data-id="'+esc(r.id)+'">'+ic('users',15)+'Журнал · '+attFor(r.id).length+'</button>':'');
}
function replaceIfChanged(node,html){
  if(viewHTML.get(node)===html)return;
  const focused=node.contains(document.activeElement)?document.activeElement:null;
  const open=node.querySelector('details[open]');
  node.innerHTML=html;viewHTML.set(node,html);
  if(open&&node.querySelector('details'))node.querySelector('details').open=true;
  if(focused)$$('[data-act],summary',node).find(el=>el.dataset.act===focused.dataset.act&&el.dataset.id===focused.dataset.id)?.focus({preventScroll:true});
}
const viewHTML=new WeakMap();
function renderSchedule(){
  if(online&&canManage()&&state.date!==loadedDay&&state.date!==loadingDay)loadJournal(state.date);
  const d=parseISO(state.date),mon=weekMonday(state.weekOffset),grid=$('#weekGrid');
  const sun=new Date(mon);sun.setDate(mon.getDate()+6);
  $('#heroWeekday').textContent=WDL[d.getDay()];
  $('#heroDate').textContent=fdate(state.date);
  const info=selectedDay();heroClock(info);renderBrief(info);
  $('#weekRange').textContent=mon.getMonth()===sun.getMonth()?mon.getDate()+' – '+fdate(iso(sun)):weekRange(state.weekOffset);
  const week=weekKind(state.weekOffset);
  $('#weekKind').textContent=innerWidth<=370?(week==='числитель'?'Числ.':'Знам.'):week;
  $('.weekpick').setAttribute('aria-label',$('#weekRange').textContent+' · '+week);
  $('#scrollDate').textContent=WD[d.getDay()]+', '+fdate(state.date);
  const previous=grid.dataset.date,changed=previous&&previous!==state.date;
  const dir=state.date>previous?1:-1;
  const sameWeek=previous&&iso(mondayOf(parseISO(previous)))===iso(mon);
  const refocus=grid.contains(document.activeElement);
  const fromLeft=changed&&sameWeek&&!reduced()?$('.on .date-surface',grid)?.getBoundingClientRect().left:undefined;
  grid.dataset.date=state.date;
  grid.innerHTML='';
  for(let i=0;i<7;i++){
    const day=new Date(mon);day.setDate(mon.getDate()+i);
    const ds=iso(day),rows=pairsOn(ds).filter(livePair),n=rows.length;
    const b=document.createElement('button');
    b.className='day'+(ds===state.date?' on':'')+(ds===todayISO()?' today':'')+(!n?' off':'');
    b.dataset.act='day-pick';b.dataset.date=ds;b.setAttribute('aria-pressed',String(ds===state.date));
    b.setAttribute('aria-label',WDL[day.getDay()]+', '+fdate(ds)+', '+n+' '+plural(n,'пара','пары','пар'));
    b.innerHTML='<i class="date-surface" aria-hidden="true"></i><span class="n">'+WD[day.getDay()]+'</span><span class="d">'+day.getDate()+'</span>'+
      '<span class="c">'+rows.slice(0,5).map(r=>'<i style="'+ink(pairSubject(r))+'"></i>').join('')+'</span>';
    grid.appendChild(b);
  }
  renderDay(info);
  if(refocus)$('#weekGrid .on')?.focus({preventScroll:true});
  if(changed)calendarMotion(dir,sameWeek,previous,fromLeft);
}
function renderDay({onDay:rows,live:active,target,past,kind}){
  const box=$('#dayList'), today=state.date===todayISO();
  const rest=rows.filter(r=>r!==target&&!past.includes(r));
  const featured=target?.date===state.date;
  const title=featured?(rest.some(r=>r.time_start<target.time_start)?'Другие пары':'Дальше'):(today?'Сегодня':daysLeft(state.date)===1?'Завтра':'Занятия');
  $('#dayTitle').textContent=title;
  $('#dayCount').textContent=rest.length?'· '+rest.length:'';
  $('#dayShare').hidden=rows.length<2;
  $('.dayhead').hidden=!rest.length&&rows.length<2;
  if(!rest.length&&!past.length){
    const message=kind==='free'?'На этот день пар нет':kind==='stale'?'Данные требуют сверки':'На эту дату расписание ещё не загружено';
    replaceIfChanged(box,rows.length||target?'':'<div class="quiet-day">'+ic('calendar',17)+message+'</div>');
    return;
  }
  const line=r=>{
    const sid0=pairSubject(r),id=esc(r.id),live=current(r);
    const before=active[active.indexOf(r)-1];
    const gap=before?toMin(r.time_start)-toMin(before.time_end):0;
    const length=Math.max(1,toMin(r.time_end)-toMin(r.time_start));
    const pct=Math.round(clamp((nowMin()-toMin(r.time_start))/length,0,1)*100);
    const types={'Экзамен':'Экз.','Коллоквиум':'Колл.','Доп. ПЗ':'Доп.'};
    const tags='<span class="tag">'+esc(types[r.type]||r.type)+'</span>';
    const controls=attendanceAction(r);
    return '<article tabindex="0" class="pair'+(live?' live':'')+(!livePair(r)?' cancelled':'')+'" style="'+ink(sid0)+'" data-act="pair-open" data-id="'+id+'">'+
      '<div class="time"><b>'+esc(r.time_start)+'</b><i>'+esc(r.time_end)+'</i>'+tags+'</div>'+
      '<div class="body"><span class="arrow">'+ic('right',17)+'</span><h3>'+esc(r.subject)+(r.subgroup?' · '+esc(r.subgroup):'')+'</h3>'+
      '<div class="meta"><span class="room">'+ic('map',14)+esc(r.room||'Аудитория уточняется')+'</span>'+
      (r.teacher?'<span>'+ic('person',14)+esc(r.teacher)+'</span>':'')+'</div>'+
      (gap>=60?'<span class="class-gap">'+ic('clock',14)+'Окно перед парой · '+minsLeft(gap).trim()+'</span>':'')+
      statusStrip(r)+(r.plan||r.questions||r.note?'<span class="has-plan">'+ic('book',14)+'Есть детали</span>':'')+
      (live?'<div class="runway" role="progressbar" aria-label="Прошло времени на паре" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div>':'')+
      (controls?'<div class="attrow">'+controls+'</div>':'')+'</div></article>';
  };
  replaceIfChanged(box,rest.map(line).join('')+(past.length?'<details class="fold"><summary><b>Прошедшие пары</b><span>'+past.length+'</span>'+ic('down',16)+'</summary>'+past.map(line).join('')+'</details>':''));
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
  const all=db.schedule.filter(pair=>pairVisible(pair)&&livePair(pair)&&pairSubject(pair)===subject.id);
  const upcoming=all.filter(pair=>pair.date>=todayISO());
  return [...new Set((upcoming.length?upcoming:all).map(pair=>pair.teacher).filter(Boolean))].join(' · ');
}
const symbols=new Map(Object.entries({
  matan:'∫',linal:'λ',prog27:'{ }',prob27:'π',econ27:'%',phys27:'Φ',lang:'Aa',history:'Ⅹ',
  it:'01',infopravo:'§',pe:'↗',philosophy:'Ψ',matlog:'∀',org:'◈',cg:'△',varkt:'✧',vpd:'⌘'
}));
function subjectCard(s){
  const files=db.materials.filter(m=>m.subject===s.id).length;
  const next=mainPair(db.schedule.filter(p=>pairVisible(p)&&pairSubject(p)===s.id),todayISO(),localTime());
  const pinned=state.pinsSubject.has(s.id),id=esc(s.id);
  const mark=symbols.get(s.id)||(code(s.id)==='··'?s.name.slice(0,2).toUpperCase():code(s.id));
  const subtitle=coursePassed(state.passed,s.id,studyTerm)?'Сдано':next?fdate(next.date):'';
  return '<article class="subj catalog" tabindex="0" data-act="subject-open" data-id="'+id+'">'+
    '<div class="catalog-head"><span class="monogram" aria-hidden="true">'+esc(mark)+'</span>'+
    '<button class="pinbtn'+(pinned?' on':'')+'" data-act="pin-subject" data-id="'+id+'" aria-label="Закрепить" aria-pressed="'+pinned+'">'+ic('pin',17)+'</button></div>'+
    '<div class="subject-name">'+esc(s.name)+'</div><div class="catalog-bottom"><small>'+esc(subtitle)+'</small>'+
    (files?'<button class="file-link" data-act="subject-links" data-id="'+id+'" aria-label="Материалы · '+files+'">'+ic('folder',15)+files+'</button>':'')+
    '</div></article>';
}

function renderSubjects(){
  var q=state.subjQ.toLowerCase().trim();
  var list=db.subjects.filter(function(s){
    if(!q)return true;
    return (s.name+' '+teachersFor(s)+' '+(s.auto||'')+' '+(s.teacher||'')+' '+(s.lessons||'')+' '+(s.exam||'')+' '+(s.cheat||'')).toLowerCase().indexOf(q)>=0;
  });
  function matN(id){return db.materials.filter(function(m){return m.subject===id}).length}
  function hasExam(id){return db.schedule.some(function(r){return r.type==='Экзамен'&&pairSubject(r)===id})}
  if(state.subjSort==='name')list.sort(function(a,b){return a.name.localeCompare(b.name,'ru')});
  if(state.subjSort==='exam')list.sort(function(a,b){return (hasExam(b.id)-hasExam(a.id))||a.name.localeCompare(b.name,'ru')});
  if(state.subjSort==='materials')list.sort(function(a,b){return matN(b.id)-matN(a.id)});
  var pinned=list.filter(function(s){return state.pinsSubject.has(s.id)});
  var passed=list.filter(function(s){return coursePassed(state.passed,s.id,studyTerm)&&!state.pinsSubject.has(s.id)});
  var rest=list.filter(function(s){return !state.pinsSubject.has(s.id)&&!coursePassed(state.passed,s.id,studyTerm)});
  $('#subjectPinnedHead').classList.toggle('hide',!pinned.length);
  $('#subjectPinned').innerHTML=pinned.map(subjectCard).join('');
  $('#subjectPassedHead').classList.toggle('hide',!passed.length);
  $('#subjectPassed').innerHTML=passed.map(subjectCard).join('');
  $('#subjectCount').textContent=list.length;
  $('#subjectRestHead').hidden=!rest.length||!(pinned.length||passed.length);
  $('#subjectList').innerHTML=rest.map(subjectCard).join('')||(list.length?'':'<div class="empty"><div class="eic">'+ic('search',20)+'</div>Ничего не найдено</div>');
}
const TASK_FILTERS=[['active','Текущие'],['over','Срок прошёл'],['hot','Срочные'],['done','Зачли'],['all','Все']];
function taskMatch(h,f){
  const info=dueInfo(h);
  if(f==='hot')return info.hot;
  if(f==='done')return isDone(h);
  if(f==='over')return info.past&&!isDone(h);
  if(f==='active')return !info.past&&!isDone(h);
  return true;
}
function taskCard(h){
  const done=isDone(h),pinned=state.pinsTask.has(h.id),stage=taskStage(h);
  const {days:d,hot,past}=dueInfo(h),id=esc(h.id);
  const due=done?'Зачли':d===null?'Без срока':d===0?'Сегодня':d===1?'Завтра':(past?'Срок прошёл · ':'')+fdate(h.deadline);
  const label={active:'Сделал',ready:'Отправил',sent:'Статус',accepted:'В работу'}[stage];
  const manual=state.taskSort==='custom';
  return '<article class="task checklist'+(done?' done':'')+'" tabindex="0" data-act="task-open" data-id="'+id+'"'+(manual?' draggable="true" data-drag="'+id+'"':'')+'>'+
    '<div class="task-content"><small>'+esc([subjectName(h.subject),h.subgroup].filter(Boolean).join(' · '))+'</small><p class="clamp2">'+esc(h.text)+'</p>'+
    '<div class="due'+(hot?' late':'')+'">'+ic(done?'check':'calendar',13)+esc(due)+(!done&&stage!=='active'?' · '+esc(stages[stage]):'')+
    (h.urgent&&hot?' · Срочно':'')+'</div></div>'+
    '<button class="pinbtn'+(pinned?' on':'')+'" data-act="pin-task" data-id="'+id+'" aria-pressed="'+pinned+'" aria-label="Закрепить">'+ic('pin',15)+'</button>'+
    '<div class="task-actions"><button class="step-task" data-act="task-check" data-id="'+id+'">'+ic(stage==='sent'?'right':'check',14)+label+'</button>'+
    (manual?['up','down'].map((dir,i)=>'<button data-act="task-'+dir+'" data-id="'+id+'" aria-label="'+(i?'Ниже':'Выше')+'">'+ic(dir,17)+'</button>').join(''):'')+'</div></article>';
}
function taskTimeline(rows){
  if(state.taskSort!=='deadline'||state.taskFilter==='done')return rows.map(taskCard).join('');
  let prev='';
  return rows.map(h=>{
    const key=dueInfo(h).group;
    const title=prev===key?'':'<h3 class="time-group">'+key+'</h3>';
    prev=key;return title+taskCard(h);
  }).join('');
}

function renderTasks(){
  const left=db.homework.filter(h=>taskMatch(h,'active')).length;
  $('#taskSummary').textContent=db.homework.length?'Текущих · '+left:'';
  const chips=TASK_FILTERS.map(([id,label])=>{
    const n=db.homework.filter(h=>taskMatch(h,id)).length;
    return '<button class="chip'+(state.taskFilter===id?' on':'')+'" aria-pressed="'+(state.taskFilter===id)+'" data-act="task-filter" data-f="'+id+'">'+label+' <span class="n">'+n+'</span></button>';
  });
  const active=Number(!!state.taskQ)+Number(state.taskSort!=='deadline')+Number(!['active','over'].includes(state.taskFilter));
  $('#taskQuick').hidden=!db.homework.length;
  if(!db.homework.length)$('#taskOptions').hidden=true;
  $('#taskFiltersBtn').textContent='Фильтры'+(active?' · '+active:'');
  $('#taskShortcuts').innerHTML=chips.slice(0,2).join('');
  $('#taskChips').innerHTML=chips.slice(2).join('');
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
  if(state.taskSort==='deadline')list.sort((a,b)=>Number(dueInfo(a).past)-Number(dueInfo(b).past)||(a.deadline||'9999').localeCompare(b.deadline||'9999'));
  if(state.taskSort==='subject')list.sort(function(a,b){return subjectName(a.subject).localeCompare(subjectName(b.subject),'ru')});
  if(state.taskSort==='custom'){var o=state.order;list.sort(function(a,b){var x=o.indexOf(a.id),y=o.indexOf(b.id);return (x<0?999:x)-(y<0?999:y)})}
  var total=db.homework.length,dn=db.homework.filter(isDone).length,pct=total?Math.round(100*dn/total):0;
  $('#taskProgress').innerHTML=total?'<div class="prog" role="progressbar" aria-label="Выполнено заданий" aria-valuenow="'+dn+'" aria-valuemin="0" aria-valuemax="'+total+'"><i style="width:'+pct+'%"></i></div>':'';
  var pinned=state.taskSort==='custom'?[]:list.filter(function(h){return state.pinsTask.has(h.id)});
  var rest=list.filter(h=>!pinned.includes(h));
  $('#taskPinnedHead').classList.toggle('hide',!pinned.length);
  $('#taskPinned').innerHTML=pinned.map(taskCard).join('');
  var flat=state.taskSort!=='subject'||state.taskFilter==='over'||state.taskFilter==='done';
  $('#taskMainHead').classList.toggle('hide',!rest.length||flat);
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
      '<div class="gh" role="button" tabindex="0" data-act="group-toggle" data-key="'+esc(k)+'"><span class="code">'+code(k)+'</span>'+
      '<b>'+esc(subjectName(k))+'</b><span class="n">'+d2+'/'+items.length+'</span><span class="cv">'+ic('right',15)+'</span></div>'+
      '<div class="gb">'+items.map(taskCard).join('')+'</div></div>';
    }).join('');
  }
  if(!list.length){g.innerHTML='';f.innerHTML='<div class="empty"><div class="eic">'+ic('tasks',20)+'</div>'+(q?'Ничего не найдено':!total?'Заданий пока нет':state.taskFilter==='active'?'Текущих заданий нет':'Здесь пока пусто')+'</div>'}
  if(state.taskSort==='custom')bindDrag();
}
function renderSession(){
  renderDebts();
  const terms=[...new Set([termOf(todayISO()),...db.schedule.map(r=>termOf(r.date)),...Object.keys(assessments),studyTerm])].sort();
  const confirmed=assessments[studyTerm];
  const roster=confirmed?db.subjects.filter(s=>confirmed.includes(s.id)):[];
  $('#studyTerms').innerHTML='<select class="inp" data-field="term" aria-label="Учебный период">'+terms.map(t=>'<option value="'+esc(t)+'"'+(studyTerm===t?' selected':'')+'>'+esc(termName(t))+'</option>').join('')+'</select>'+
    (canManage()&&online?'<button class="btn ghost sm" data-act="assessments">Сверить состав</button>':'');
  $('#assessments').innerHTML=confirmed?fold('composition','book','Предметы с аттестацией',roster.map(s=>
    '<button class="prep-line" data-act="subject-open" data-id="'+esc(s.id)+'">'+esc(s.name)+ic(coursePassed(state.passed,s.id,studyTerm)?'verify':'right',16)+'</button>').join(''),String(roster.length)):
    '<p class="muted">Состав уточняется. Прогресс появится после сверки списка.</p>';
  const dates=db.schedule.filter(r=>termOf(r.date)===studyTerm&&pairVisible(r)&&livePair(r)&&['Экзамен','Зачёт','Консультация','Пересдача'].includes(r.type)).map(r=>({id:r.id,type:r.type,end:r.time_end,d:r.date,s:pairSubject(r)||r.subject,n:r.type+' · '+r.time_start+' · '+r.room}));
  var sorted=SESSION_EVENTS.filter(x=>(x.d?termOf(x.d):x.term||'2026-autumn')===studyTerm&&!dates.some(y=>x.s===y.s&&(x.d===y.d||!x.d))).concat(dates).sort(function(a,b){return (a.d||'9999').localeCompare(b.d||'9999')});
  var next=null;sorted.forEach(function(e){if(!next&&(e.type==='Экзамен'||/^Экзамен/.test(e.n))&&(e.d>todayISO()||e.d===todayISO()&&(!e.end||e.end>localTime())))next=e});
  const doneS=roster.filter(s=>coursePassed(state.passed,s.id,studyTerm)).length,totS=roster.length;
  $('#sessionRing').innerHTML=totS?ringHTML(doneS/totS,'сдано',doneS+'/'+totS,'currentColor',72):ic('plane',38);
  $('#examLabel').textContent=next?'Следующий экзамен':'Прогресс';
  $('#examHead').hidden=!sorted.length;
  $('#sessionTitle').textContent=next?subjectName(next.s):dates.some(e=>e.type==='Экзамен')?'Впереди нет экзаменов':'Ждём даты экзаменов';
  const days=next?daysLeft(next.d):0;
  $('#sessionSub').textContent=next?fdate(next.d)+' · '+(days>1?'через '+days+' '+plural(days,'день','дня','дней'):days===1?'завтра':'сегодня'):'Отмечай сданные предметы в каталоге';
  sorted.sort((a,b)=>Number(!!a.d&&a.d<todayISO())-Number(!!b.d&&b.d<todayISO()));
  const eventRow=function(e){
    var label='скоро',cls='',past=false;
    if(e.d&&(e.d<todayISO()||e.d===todayISO()&&e.end&&e.end<=localTime())){label='прошло';past=true} else if(e.n.indexOf('Экзамен')>=0){label='экзамен';cls='exam'}
    else if(!e.d)label='дата уточняется';

    else if(e.d===todayISO()){label='сегодня';cls='credit'}
    else if(daysLeft(e.d)<=7)cls='colloq';
    var dd=e.d?parseISO(e.d):null;
    const act=e.id?'pair-open':db.subjects.some(s=>s.id===e.s)?'subject-open':'';
    const tag=act?'button':'div';
    return '<div class="tlitem'+(past?' past':'')+'" style="'+scv(e.s)+'"><'+tag+(act?' data-act="'+act+'" data-id="'+esc(e.id||e.s)+'"':'')+' class="tlcard">'+
    '<div class="dt"><b class="mono">'+(dd?dd.getDate():'—')+'</b><span>'+(dd?MS[dd.getMonth()]:'дата')+'</span></div>'+
    '<div class="info"><span class="tag '+cls+'">'+label+'</span><h3>'+esc(subjectName(e.s))+'</h3><p>'+esc(e.n)+'</p></div>'+(act?ic('right',15):'')+'</'+tag+'></div>';
  };
  const passed=e=>e.d&&(e.d<todayISO()||e.d===todayISO()&&e.end&&e.end<=localTime());
  $('#sessionList').innerHTML=sorted.filter(e=>e.d&&!passed(e)).map(eventRow).join('')+
    fold('waiting','clock','Даты уточняются',sorted.filter(e=>!e.d).map(eventRow).join(''))+
    fold('previous','calendar','Прошедшие события',sorted.filter(passed).map(eventRow).join(''));
}
function assessmentEditor(){
  if(!canManage()||!online)return;
  const ids=assessments[studyTerm]||[];
  openSheet('Состав · '+termName(studyTerm),'<p class="muted">Выбери только предметы с аттестацией. Список будет общим для группы.</p>'+
    db.subjects.map(s=>'<label class="bot-toggle">'+esc(s.name)+'<input type="checkbox" name="assessment" value="'+esc(s.id)+'"'+(ids.includes(s.id)?' checked':'')+'></label>').join('')+
    '<button class="btn" data-act="assessment-save" data-version="'+esc(LS.version)+'">Сохранить для группы</button>');
}
var MAT_LABELS={'Домашнее задание':'ДЗ','К сессии / Билеты':'К сессии','Конспект / С пары':'Конспекты'};
function renderMaterials(){
  var sel=$('#materialSubject'),sig=db.subjects.map(function(s){return s.id+s.name}).join(',');
  if(sel.getAttribute('data-sig')!==sig){
    sel.innerHTML='<option value="">Все предметы</option>'+db.subjects.map(function(s){return '<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>'}).join('');
    sel.value=state.matSubject;sel.setAttribute('data-sig',sig);
  }
  var cats=Object.create(null);db.materials.forEach(function(m){if(m.category)cats[m.category]=1});
  if(!cats[state.matCat])state.matCat='all';
  $('#materialChips').parentElement.hidden=!Object.keys(cats).length;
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
    (!q||[m.caption,subjectName(m.subject),m.body].join(' ').toLowerCase().indexOf(q)>=0);
  });
  var links=items.filter(function(m){return m.kind!=='photo'}),photos=items.filter(function(m){return m.kind==='photo'});
  state.matPhotos=photos;
  $('#materialCount').textContent=links.length;
  $('#materialLinks').previousElementSibling.hidden=!links.length;
  $('#materialGallery').previousElementSibling.hidden=!photos.length;
  $('#materialLinks').innerHTML=links.length?links.map(function(l){
    var inner='<span class="mi">'+ic(l.url?'link':'file',16)+'</span><span style="min-width:0"><b>'+esc(l.caption)+'</b>'+
    '<small>'+esc([subjectName(l.subject),l.category].filter(Boolean).join(' · '))+'</small>'+
    (l.url||l.body?'':'<span class="arch">'+ic('folder',11)+'файл в группе</span>')+'</span>'+
    (l.url||l.body?'<span style="color:var(--tx4)">'+ic('right',14)+'</span>':'<span></span>');
    if(l.body)return '<button class="mat" style="text-align:left;'+scv(l.subject)+'" data-act="material-open" data-id="'+esc(l.id)+'">'+inner+'</button>';
    return safeLink(l.url)?'<a class="mat"  style="'+scv(l.subject)+'" href="'+esc(l.url)+'" target="_blank" rel="noopener">'+inner+'</a>':
    '<div class="mat" style="'+scv(l.subject)+'">'+inner+'</div>';
  }).join(''):'';
  $('#materialGallery').innerHTML=photos.map(function(p,i){
    return '<figure role="button" tabindex="0" data-act="photo-open" data-scope="mat" data-i="'+i+'"><img data-photo="'+esc(p.id)+'" alt="'+esc(p.caption)+'" loading="lazy"><figcaption>'+esc(p.caption)+'</figcaption></figure>';
  }).join('');
  observePhotos();
  $('#materialEmpty').innerHTML=items.length?'':'<div class="empty"><div class="eic">'+ic('folder',24)+'</div>'+
    (db.materials.length?'Ничего не найдено':'Материалов пока нет')+'</div>';
}
function renderProfile(){
  const name=myName(),initials=name.split(/ +/).slice(0,2).map(w=>w.charAt(0)).join('').toUpperCase()||'?';
  const filled=db.subjects.filter(s=>LS.get('points_'+s.id,'').trim()||LS.get('notes_'+s.id,'').trim()).length;
  const expanded=$$('#profileBody details[open]').map(x=>x.dataset.section);
  const list=db.subjects.map(s=>{
    const value=LS.get('points_'+s.id,''),note=LS.get('notes_'+s.id,'');
    return '<button class="prep-line" data-act="subject-open" data-id="'+esc(s.id)+'"><span>'+esc(s.name)+
      (value||note?'<small class="clamp1">'+esc([value,note].filter(Boolean).join(' · '))+'</small>':'')+'</span>'+
      (coursePassed(state.passed,s.id,studyTerm)?ic('verify',17):'')+ic('right',14)+'</button>';
  }).join('');
  $('#profileBody').innerHTML='<div class="idcard"><div class="avatar">'+esc(initials)+'</div><div><b>'+esc(name||'Без имени')+'</b>'+
    '<span>'+esc([me.group,me.editor?'Редактор':roleLabel(me.role)].filter(Boolean).join(' · '))+'</span>'+
    '<span id="profileSync">'+esc(syncLabel())+'</span></div></div>'+
    '<div class="profile-menu"><h3 class="section-caption">Учёба</h3>'+
    fold('english','users','Английский',englishPicker(),selectedGroup||'Все подгруппы')+
    fold('notes','pencil','Баллы и заметки',list,filled+' / '+db.subjects.length)+
    fold('marks','verify','Отметки на лекциях','<div id="attHistory"></div>','—')+
    '<button class="settings-link" data-act="bot-settings">'+ic('bell',18)+'<b>Уведомления</b>'+ic('right',16)+'</button>'+
    '<button class="settings-link" data-act="chat-personal">'+ic('plane',18)+'<b>Сообщения из чата</b>'+ic('right',16)+'</button>'+
    profileControls()+'<p class="muted profile-stamp">'+(LS.checkedAt?'Последняя сверка · '+esc(schoolStamp(new Date(LS.checkedAt).toISOString()))+' МСК':'')+'</p>'+
    (LS.prefix&&read(LS.prefix+'notices',[]).length?fold('trouble','info','История устройства',read(LS.prefix+'notices',[]).map(x=>'<p class="event">'+esc(x.at)+' · '+esc(x.msg)+'</p>').join('')):'')+'</div>';
  for(const node of $$('#profileBody details'))if(expanded.includes(node.dataset.section))node.open=true;
  renderAttendanceHistory();
}
function fold(key,icon,title,body,hint=''){
  if(!body)return '';
  return '<details class="fold" data-section="'+key+'"><summary>'+ic(icon,18)+'<b>'+esc(title)+'</b>'+
    '<span'+(key==='marks'?' id="attRate"':'')+'>'+esc(hint)+'</span>'+ic('down',16)+'</summary><div>'+body+'</div></details>';
}
const editorTabs=['schedule','tasks','subjects','materials'];
var ADMIN_TABS=[['journal','Журнал'],['members','Группа'],['schedule','Расписание'],['tasks','Задания'],['subjects','Предметы'],['materials','Материалы'],['system','Система']];
function renderAdmin(){
  var box=$('#adminBody');
  if(!canEdit()){box.innerHTML='';return}
  if(!canManage()&&!editorTabs.includes(state.adminTab))state.adminTab='schedule';
  box.dataset.section=state.adminTab;
  const tabs=canManage()?[ADMIN_TABS[2],ADMIN_TABS[0],ADMIN_TABS[1],...ADMIN_TABS.slice(3)]:ADMIN_TABS.filter(([id])=>editorTabs.includes(id));
  const tabButton=([id,name])=>'<button class="subtab'+(state.adminTab===id?' on':'')+'" data-act="admin-tab" aria-pressed="'+(state.adminTab===id)+'" data-t="'+id+'"><i class="tab-surface" aria-hidden="true"></i>'+name+'</button>';
  const other=canManage()?tabs.slice(3):[],chosen=other.find(([id])=>state.adminTab===id);
  var h='<div class="subtabs" aria-label="Разделы управления" role="group">'+(canManage()?tabs.slice(0,3):tabs).map(tabButton).join('')+
    (canManage()?'<button class="subtab mobile-choice'+(chosen?' on':'')+'" data-act="admin-more" aria-expanded="false" aria-label="Ещё разделы"><i class="tab-surface"></i>'+(chosen?chosen[1]:'Ещё')+ic('down',12)+'</button>':'')+
    '</div>'+(canManage()?'<div class="admin-extra">'+other.map(tabButton).join('')+'</div>':'');
  if(canManage()&&innerWidth>=768)h='<div class="subtabs" aria-label="Разделы управления" role="group">'+tabs.map(tabButton).join('')+'</div>';
  if(state.adminTab==='journal'){box.innerHTML=h+journalPanel();renderLogItems();loadJournal(logFilter.day);return}
  if(state.adminTab==='members'){box.innerHTML=h+rosterPanel();$('[data-field=roster]').dispatchEvent(new Event('input',{bubbles:true}));positionSubtab();return}
  if(state.adminTab==='system'){box.innerHTML=h+adminSystem();adminHealth();paintIcons(box);positionSubtab();return}
  var kind=state.adminTab==='schedule'?'pair':state.adminTab==='tasks'?'task':state.adminTab==='subjects'?'subject':'material';
  h+='<div class="toolbar"><input class="inp" data-field="admin-search" aria-label="Поиск по списку" placeholder="Поиск в списке…" value="'+esc(state.adminQ)+'" style="flex:1">'+
     '<button class="btn sm" data-act="edit-new" data-kind="'+kind+'" style="flex:none">'+ic('plus',13)+'Добавить</button></div>';
  if(state.adminTab==='schedule'&&canManage())h+=feedPanel();
  if(isAdmin())h+='<div class="archive-tools">'+(kind!=='subject'?'<button data-act="bulk-mode">'+(state.bulk?'Готово':'Выбрать')+'</button>':'')+'<button data-act="archive">Архив</button></div>';
  box.classList.toggle('selecting',!!state.bulk&&isAdmin());
  h+='<div id="adminRows">'+adminListBody()+'</div>';
  box.innerHTML=h;paintIcons(box);bindDrag();positionSubtab();
}
function upcomingFirst(a,b){
  const now=todayISO()+localTime();
  const past=r=>r.date+r.time_end<=now;
  return Number(past(a))-Number(past(b))||(past(a)?byStart(b,a):byStart(a,b));
}
function updateAdminRows(){
  const body=$('#adminRows');if(!body)return;
  body.innerHTML=adminListBody();paintIcons(body);bindDrag();
}
function adminListBody(){
  var q=state.adminQ.toLowerCase().trim(),isA=isAdmin(),h='';
  if(state.adminTab==='schedule'){
    var rows=db.schedule.filter(function(r){return !q||(r.subject+' '+r.teacher+' '+r.room+' '+r.date).toLowerCase().indexOf(q)>=0})
      .sort((a,b)=>a.date===b.date?byStart(a,b):Number(a.date<todayISO())-Number(b.date<todayISO())||(a.date<todayISO()?byStart(b,a):byStart(a,b)));
    const total=rows.length;
    rows=rows.slice(0,state.adminLimit);
    const visible=new Set(rows.map(r=>r.id));
    for(const id of state.selSchedule)if(!visible.has(id))state.selSchedule.delete(id);
    h+='<div class="bulkbar"><input type="checkbox" aria-label="Выбрать все видимые строки" data-field="sel-all" data-kind="schedule"'+(rows.length&&state.selSchedule.size===rows.length?' checked':'')+'><span style="flex:1">Выбрано '+state.selSchedule.size+' из '+rows.length+' видимых</span>'+
    (isA&&state.selSchedule.size?'<button class="btn danger xs" data-act="bulk-delete" data-kind="schedule">'+ic('trash',11)+'В архив</button>':'')+'</div>';
    let previous='';
    h+=rows.length?rows.map(r=>{
      const date=WD[parseISO(r.date).getDay()]+', '+fdate(r.date)+(r.date.slice(0,4)!==todayISO().slice(0,4)?' '+r.date.slice(0,4):'');
      const heading=previous===r.date?'':'<h3 class="plan-date">'+esc(date)+'</h3>';
      previous=r.date;
      return heading+'<div class="plan-row">'+(state.bulk&&isA?'<input type="checkbox" aria-label="Выбрать '+esc(r.subject)+'" data-field="sel-row" data-kind="schedule" data-id="'+esc(r.id)+'"'+(state.selSchedule.has(r.id)?' checked':'')+'>':'')+
        '<time>'+esc(r.time_start)+'<small>'+esc(r.time_end)+'</small></time><div><b>'+esc(r.subject)+'</b><small>'+esc([!livePair(r)?'Отменена':'',r.type,r.room||'Аудитория уточняется',r.subgroup].filter(Boolean).join(' · '))+'</small></div>'+
        '<button class="ibtn" data-act="edit-open" data-kind="pair" data-id="'+esc(r.id)+'" aria-label="Править · '+esc(r.subject)+'">'+ic('pencil',17)+'</button>'+
        (isA?'<button class="ibtn" data-act="row-menu" data-id="'+esc(r.id)+'" aria-label="Действия с парой">•••</button>':'')+'</div>';
    }).join(''):'<div class="empty">Ничего не найдено</div>';
    if(total>rows.length)h+='<button class="btn ghost" data-act="more-rows">Показать ещё · '+rows.length+' из '+total+'</button>';
  } else if(state.adminTab==='tasks'){
    var hs=allHomework.filter(function(h){return !q||(h.text+' '+subjectName(h.subject)).toLowerCase().indexOf(q)>=0});
    var o=state.order;if(o.length)hs.sort(function(a,b){var x=o.indexOf(a.id),y=o.indexOf(b.id);return (x<0?999:x)-(y<0?999:y)});
    h+='<div class="bulkbar"><input type="checkbox" aria-label="Выбрать все видимые строки" data-field="sel-all" data-kind="homework"'+(hs.length&&state.selHomework.size===hs.length?' checked':'')+'><span style="flex:1">Выбрано '+state.selHomework.size+' из '+hs.length+'</span>'+
    (isA&&state.selHomework.size?'<button class="btn danger xs" data-act="bulk-delete" data-kind="homework">'+ic('trash',11)+'В архив</button>':'')+'</div>';
    h+='<div class="tblwrap"><table class="tbl"><thead><tr><th class="c-chk"></th><th></th><th>Предмет</th><th>Задание</th><th>Дедлайн</th><th class="c-act"></th></tr></thead><tbody>';
    h+=hs.length?hs.map(function(x,i){
      return '<tr draggable="true" data-drag="'+esc(x.id)+'"><td class="c-chk"><input type="checkbox" aria-label="Выбрать строку" data-field="sel-row" data-kind="homework" data-id="'+esc(x.id)+'"'+(state.selHomework.has(x.id)?' checked':'')+'></td>'+
      '<td data-l=""><span class="grip">⠿</span></td>'+
      '<td data-l="Предмет"><span class="code" style="'+scv(x.subject)+'">'+code(x.subject)+'</span></td>'+
      '<td class="primary-cell" data-l="Задание"><span class="ell">'+esc(x.text)+'</span></td>'+
      '<td data-l="Дедлайн" class="mono">'+esc(x.deadline||'—')+(x.urgent?' <span class="pill hot">срочно</span>':'')+'</td>'+
      '<td class="c-act"><span class="acts">'+
      '<button class="mini" data-act="task-up" data-id="'+esc(x.id)+'" aria-label="Выше"'+(i===0?' disabled':'')+'>'+ic('up',12)+'</button>'+
      '<button class="mini" data-act="task-down" data-id="'+esc(x.id)+'" aria-label="Ниже" style="transform:rotate(180deg)"'+(i===hs.length-1?' disabled':'')+'>'+ic('up',12)+'</button>'+
      '<button class="mini" data-act="edit-open" data-kind="task" data-id="'+esc(x.id)+'" aria-label="Изменить">'+ic('pencil',12)+'</button>'+
      (isA?'<button class="mini danger" data-act="row-delete" data-table="homework" data-id="'+esc(x.id)+'" aria-label="В архив">'+ic('trash',12)+'</button>':'')+'</span></td></tr>';
    }).join(''):'<tr><td colspan="6"><div class="empty">Ничего не найдено</div></td></tr>';
    h+='</tbody></table></div>';
  } else if(state.adminTab==='subjects'){
    var ss=db.subjects.filter(function(s){return !q||s.name.toLowerCase().indexOf(q)>=0});
    h+='<div class="tblwrap"><table class="tbl"><thead><tr><th>Код</th><th>Предмет</th><th>Заполнено</th><th class="c-act"></th></tr></thead><tbody>';
    h+=ss.length?ss.map(function(s){
      var filled=['auto','teacher','lessons','exam','cheat','sc'].filter(function(k){return (s[k]||'').trim()}).length;
      return '<tr><td data-l="Код"><span class="code" style="'+scv(s.id)+'">'+code(s.id)+'</span></td>'+
      '<td class="primary-cell" data-l="Предмет"><span class="ell">'+esc(s.name)+'</span></td>'+
      '<td data-l="Заполнено">'+filled+' из 6 блоков</td>'+
      '<td class="c-act"><span class="acts"><button class="mini" data-act="edit-open" data-kind="subject" data-id="'+esc(s.id)+'" aria-label="Изменить">'+ic('pencil',12)+'</button>'+
      (isA?'<button class="mini danger" data-act="row-delete" data-table="subjects" data-id="'+esc(s.id)+'" aria-label="В архив">'+ic('trash',12)+'</button>':'')+'</span></td></tr>';
    }).join(''):'<tr><td colspan="4"><div class="empty">Ничего не найдено</div></td></tr>';
    h+='</tbody></table></div>';
  } else {
    var ms=db.materials.filter(function(m){return !q||(m.caption+' '+subjectName(m.subject)+' '+m.category).toLowerCase().indexOf(q)>=0});
    h+='<div class="bulkbar"><input type="checkbox" aria-label="Выбрать все видимые строки" data-field="sel-all" data-kind="materials"'+(ms.length&&state.selMaterials.size===ms.length?' checked':'')+'><span style="flex:1">Выбрано '+state.selMaterials.size+' из '+ms.length+'</span>'+
    (isA&&state.selMaterials.size?'<button class="btn danger xs" data-act="bulk-delete" data-kind="materials">'+ic('trash',11)+'В архив</button>':'')+'</div>';
    h+='<div class="tblwrap"><table class="tbl"><thead><tr><th class="c-chk"></th><th>Название</th><th>Предмет</th><th>Категория</th><th>Тип</th><th class="c-act"></th></tr></thead><tbody>';
    h+=ms.length?ms.map(function(m){
      return '<tr><td class="c-chk"><input type="checkbox" aria-label="Выбрать строку" data-field="sel-row" data-kind="materials" data-id="'+esc(m.id)+'"'+(state.selMaterials.has(m.id)?' checked':'')+'></td>'+
      '<td class="primary-cell" data-l="Название"><span class="ell">'+esc(m.caption)+'</span></td>'+
      '<td data-l="Предмет">'+esc(subjectName(m.subject))+'</td><td data-l="Категория">'+esc(m.category)+'</td>'+
      '<td data-l="Тип">'+(m.kind==='photo'?'Фото':(m.url?'Ссылка':'Архив группы'))+'</td>'+
      '<td class="c-act"><span class="acts"><button class="mini" data-act="edit-open" data-kind="material" data-id="'+esc(m.id)+'" aria-label="Изменить">'+ic('pencil',12)+'</button>'+
      (isA?'<button class="mini danger" data-act="row-delete" data-table="materials" data-id="'+esc(m.id)+'" aria-label="В архив">'+ic('trash',12)+'</button>':'')+'</span></td></tr>';
    }).join(''):'<tr><td colspan="6"><div class="empty">Ничего не найдено</div></td></tr>';
    h+='</tbody></table></div>';
  }
  return h;
}
var dragId=null;
function saveOrder(ids){
  state.order=orderedIds(state.order,allHomework.map(h=>h.id),ids);
  LS.set('order',state.order);renderView(state.tab);
}
function bindDrag(){
  $$('.view.on [data-drag]').forEach(function(el){
    el.addEventListener('dragstart',function(){dragId=el.getAttribute('data-drag');el.classList.add('dragging')});
    el.addEventListener('dragend',function(){el.classList.remove('dragging');$$('.dragover').forEach(function(x){x.classList.remove('dragover')})});
    el.addEventListener('dragover',function(e){e.preventDefault();el.classList.add('dragover')});
    el.addEventListener('dragleave',function(){el.classList.remove('dragover')});
    el.addEventListener('drop',function(e){
      e.preventDefault();el.classList.remove('dragover');
      var target=el.getAttribute('data-drag');if(!dragId||dragId===target)return;
      var ids=$$('.view.on [data-drag]').map(function(x){return x.getAttribute('data-drag')});
      ids.splice(ids.indexOf(dragId),1);ids.splice(ids.indexOf(target),0,dragId);
      saveOrder(ids);dragId=null;toast('Мой порядок сохранён','ok');
    });
  });
}
function moveTask(id,dir){
  var ids=$$('.view.on [data-drag]').map(function(x){return x.getAttribute('data-drag')});
  if(!ids.length)ids=db.homework.map(function(h){return h.id});
  var i=ids.indexOf(id),j=i+dir;if(i<0||j<0||j>=ids.length)return;
  ids.splice(i,1);ids.splice(j,0,id);
  saveOrder(ids);hap('light');
}

/* ═════ модальные формы ═════ */
var editCtx={kind:'',id:''};
function subjectOptions(sel){
  return db.subjects.map(function(s){return '<option value="'+esc(s.id)+'"'+(s.id===sel?' selected':'')+'>'+esc(s.name)+'</option>'}).join('');
}
function openEdit(kind,id){
  if(!canEdit())return;
  editing=false;$('#formError').hidden=true;
  editCtx={kind:kind,id:id||''};
  const table=({pair:'schedule',subject:'subjects',task:'homework',material:'materials'})[kind];
  editCtx.revision=(table==='homework'?allHomework:db[table])?.find(r=>r.id===id)?.revision||0;
  var body='',title='',lead='';
  if(kind==='pair'){
    var r=null;db.schedule.forEach(function(x){if(x.id===id)r=x});
    title=r?'Изменить пару':'Новая пара';lead='Время по Москве. Изменения увидит группа.';
    body='<div class="row"><div class="field" style="flex:1"><label>Дата</label><input class="inp" type="date" id="fDate" value="'+esc(r?r.date:state.date)+'"></div>'+
    '<div class="field" style="flex:1"><label>Тип</label><select class="inp" id="fType">'+[...new Set(['ЛК','ПЗ','ЛР','Экзамен','Зачёт','Коллоквиум','Доп. ПЗ','Пересдача','Консультация',r?.type].filter(Boolean))].map(function(t){return '<option'+(r&&r.type===t?' selected':'')+'>'+esc(t)+'</option>'}).join('')+'</select></div></div>'+
    '<div class="row"><div class="field" style="flex:1"><label>Начало</label><input class="inp" type="time" id="fStart" value="'+esc(r?r.time_start:'09:00')+'"></div>'+
    '<div class="field" style="flex:1"><label>Конец</label><input class="inp" type="time" id="fEnd" value="'+esc(r?r.time_end:'10:30')+'"></div></div>'+
    '<div class="field"><label>Предмет</label><input class="inp" id="fSubject" list="fSubjectHints" value="'+esc(r?r.subject:'')+'" placeholder="Математический анализ"><datalist id="fSubjectHints">'+db.subjects.map(function(s){return '<option value="'+esc(s.name)+'"></option>'}).join('')+'<option value="Иностранный язык"></option></datalist></div>'+
    '<div class="field"><label>Преподаватель</label><input class="inp" id="fTeacher" value="'+esc(r?r.teacher:'')+'" maxlength="450" placeholder="Имя и фамилия"></div>'+
    '<div class="field"><label>Аудитория</label><input class="inp" id="fRoom" value="'+esc(r?r.room:'')+'" placeholder="Орш. В-101"></div>'+
    '<div class="field"><label>Примечание</label><input class="inp" id="fNote" value="'+esc(r?r.note:'')+'" placeholder="Необязательно"></div>'+
    '<div class="field"><label>Неделя</label><select class="inp" id="fWeek"><option value="both"'+(!r||r.w==='both'?' selected':'')+'>Обе недели</option><option value="num"'+(r&&r.w==='num'?' selected':'')+'>Только числитель</option><option value="den"'+(r&&r.w==='den'?' selected':'')+'>Только знаменатель</option></select></div>';
  } else if(kind==='task'){
    var t=null;allHomework.forEach(function(x){if(x.id===id)t=x});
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
    title=m?'Изменить материал':'Новый материал';lead='Выбери один формат. Фотографии сохраняются отдельными записями.';
    var cats=['Домашнее задание','К сессии / Билеты','Конспект / С пары','Лекции','Задачник','Образцы','Экзамен','Закон','КР','Теория','Практика','Лабы','Книги','Шпаргалки'];
    body='<div class="field"><label>Предмет</label><select class="inp" id="fSubject">'+subjectOptions(m?m.subject:'')+'</select></div>'+
    '<div class="field"><label>Категория</label><select class="inp" id="fCategory">'+cats.map(function(c){return '<option'+(m&&m.category===c?' selected':'')+'>'+c+'</option>'}).join('')+'</select></div>'+
    '<div class="field"><label>Название</label><input class="inp" id="fCaption" value="'+esc(m?m.caption:'')+'" placeholder="Давыдов: 245 задач"></div>'+
    '<div class="field"><label>Ссылка</label><input class="inp" id="fUrl" value="'+esc(m&&m.kind!=='photo'?m.url:'')+'" placeholder="https://…"></div>'+
    '<div class="field"><label>Фото с пары</label><input class="inp" type="file" id="fFiles" accept="image/*" multiple style="padding:9px;height:auto"></div>'+
    '<div class="prog"><i id="upBar" style="width:0"></i></div><div style="font-size:11.5px;color:var(--tx2)" id="upStatus">До 5 фотографий. Сжатие перед загрузкой.</div>';
  }
  if(dailyReady()&&kind==='pair')body+=briefFields(r);
  if(dailyReady()&&kind==='task')body+=groupInput(t?.subgroup);
  if(kind==='material')body+='<label class="field">Текст материала<textarea id="fBody" class="inp" placeholder="Введи текст">'+esc(m?.body||'')+'</textarea></label>';
  $('#editTitle').textContent=title;$('#editLead').textContent=lead;$('#editBody').innerHTML=body;setGroupField();
  if(kind==='pair'){
    const details=document.createElement('details');
    details.className='edit-options';
    details.innerHTML='<summary>Преподаватель, неделя и подготовка</summary>';
    for(const key of ['fTeacher','fWeek','fNote','fStatus','fPlan','fQuestions','fSource']){
      const field=$('#'+key)?.closest('.field');if(field)details.append(field);
    }
    $('#editBody').append(details);
  }
  if(kind==='material'){
    const field=document.createElement('label');
    field.className='field';
    field.innerHTML='Формат<select id="fKind" class="inp"><option value="link">Ссылка</option><option value="note">Текст</option><option value="photo">Фото</option></select>';
    $('#fUrl').closest('.field').before(field);
    const format=$('#fKind');
    format.value=m?.kind==='photo'?'photo':m?.body?'note':'link';
    format.disabled=!!m;
    const update=()=>{
      const photo=format.value==='photo';
      $('#fUrl').closest('.field').hidden=format.value!=='link';
      $('#fBody').closest('.field').hidden=format.value!=='note';
      $('#fFiles').closest('.field').hidden=!photo||!!m;
      $('#upBar').parentElement.hidden=!photo||!!m;
      $('#upStatus').hidden=!photo;
      if(photo&&m)$('#upStatus').textContent='Фото сохранится. Для нового снимка создай отдельный материал.';
    };
    format.addEventListener('change',update);update();
  }
  for(const label of $$('#editBody .field>label')){
    const control=label.parentElement.querySelector('input,textarea,select');
    if(control?.id)label.htmlFor=control.id;
  }
  openModal('#mEdit');
  setTimeout(function(){var f=$('#editBody input,#editBody textarea,#editBody select');if(f&&window.innerWidth>=1080&&$('#mEdit').classList.contains('on'))f.focus()},120);
}
function fv(id){var e=$('#'+id);return e?e.value:''}
function saveEdit(){
  if(editCtx.kind==='debt'){saveDebt(false);return}
  if(editCtx.kind==='member'){saveMember();return}
  var k=editCtx.kind;
  if(k==='pair'){
    var row={id:editCtx.id||uid('sc'),date:fv('fDate'),time_start:fv('fStart')||'09:00',time_end:fv('fEnd')||'10:30',
      type:fv('fType')||'ПЗ',subject:fv('fSubject').trim(),teacher:fv('fTeacher').trim(),room:fv('fRoom').trim(),note:fv('fNote').trim(),w:fv('fWeek')||'both'};
    if(dailyReady()){
      Object.assign(row,{teacher_status:fv('fStatus'),plan:fv('fPlan').trim(),questions:fv('fQuestions').trim(),source_link:fv('fSource').trim(),subgroup:sid(row.subject)==='lang'?fv('fSubgroup').trim():''});
      if(row.source_link&&!/^https:\/\/t\.me\/[A-Za-z0-9_+/-]+(?:\?\S*)?$/.test(row.source_link))return toast('Вставь ссылку на сообщение вида https://t.me/…','err');
    }
    if(!fv('fStart')||!fv('fEnd'))return toast('Укажи начало и конец пары','err');
    if(toMin(row.time_start)>=toMin(row.time_end)){toast('Конец пары должен быть позже начала','err');return}
    if(!row.date||!row.subject){toast('Нужны дата и предмет','err');return}
    if(row.w!=='both'&&(row.w==='num')!==isNumeratorDate(row.date)){
      $('#fWeek').closest('details').open=true;$('#fWeek').focus();
      return toast('Пара скрылась бы на эту дату. Проверь неделю.','err');
    }
    const save=()=>saveRow('schedule',row).then(ok=>{if(ok){closeModal('#mEdit');toast('Пара сохранена','ok')}});
    const old=db.schedule.find(x=>x.id===row.id);
    const changed=!old||['date','time_start','time_end','subgroup','w'].some(k=>(old[k]||'')!==(row[k]||''))||!livePair(old);
    const other=changed&&db.schedule.find(x=>x.id!==row.id&&overlaps(row,x)&&
      (!x.w||x.w==='both'||(x.w==='num')===isNumeratorDate(x.date)));
    if(other)return askConfirm('Пары пересекаются',other.time_start+'–'+other.time_end+' · '+other.subject+' уже есть. Сохранить обе пары?', 'Оставить обе',save);
    save();
  } else if(k==='task'){
    var u=$('#fUrgent');
    var t={id:editCtx.id||uid('hw'),subject:fv('fSubject'),text:fv('fText').trim(),deadline:fv('fDeadline'),urgent:u?u.checked:false};
    if(dailyReady())t.subgroup=t.subject==='lang'?fv('fSubgroup').trim():'';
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
    const kind=fv('fKind');
    if(kind==='photo'&&!editCtx.id){
      if(!files.length||files.length>5)return toast('Выбери от одной до пяти фотографий','err');
      return uploadMaterials(files,cap);
    }
    var m={id:editCtx.id||uid('ln'),subject:fv('fSubject'),category:fv('fCategory'),caption:cap,
      url:kind==='link'?fv('fUrl').trim():'',body:kind==='note'?fv('fBody').trim():'',kind};
    if(kind==='link'&&!safeLink(m.url))return toast('Нужна ссылка с http или https','err');
    if(kind==='note'&&!m.body)return toast('Введи текст материала','err');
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
function materialType(m){return m.kind==='photo'?'Фото':m.body?'Текст':safeLink(m.url)?'Ссылка':'Архив группы'}
function openMaterial(id){
  const m=db.materials.find(x=>x.id===id);if(!m)return;
  const host=safeLink(m.url)?new URL(m.url).host:'';
  openSheet(m.caption,block('book',[materialType(m),subjectName(m.subject)].join(' · '),[m.category,host,m.body].filter(Boolean).join(NL))+
    (m.body?'':materialRow(m))+(canEdit()?'<button class="btn ghost" data-act="edit-open" data-kind="material" data-id="'+esc(m.id)+'">Изменить материал</button>':''));
}
function positionSubtab(){
  const active=$('#adminBody .subtab.on');
  if(active){
    const track=active.parentElement;
    track.scrollLeft=active.offsetLeft-(track.clientWidth-active.offsetWidth)/2;
  }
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
const returnFocus=new WeakMap();
let clearSheet,layerRole='',drilling=false;
const layers=[];
const roleStamp=()=>[me?.id,me?.role,!!me?.editor,selectedGroup].join('.');
function trackLayer(){
  if(launch.mini||window.parent!==window)return;
  try{history.pushState({flightLayer:true},'')}catch{}
}
function sheetAction(){
  const btn=$('#sheet [data-act="sheet-close"]'),parent=layers.at(-1);
  btn.setAttribute('aria-label',parent?(parent.search?'Назад к поиску':'Назад'):'Закрыть');
  btn.innerHTML=ic(parent?'left':'x',18);
  btn.dataset.painted='1';
  btn.classList.toggle('back',!!parent);
}
function backLayer(){
  const last=layers.pop();
  if(!last||last.role!==roleStamp()){layers.length=0;closeSheet();return}
  if(last.search){
    closeSheet();showPanel($('#searchPane'));tgBack();
    $('#globalSearch').focus({preventScroll:true});$('#searchResults').scrollTop=last.top;
    return;
  }
  const body=$('#sheetBody');
  $('#sheetTitle').textContent=last.title;
  for(const key of Object.keys(body.dataset))delete body.dataset[key];
  Object.assign(body.dataset,last.dataset);
  body.replaceChildren(...last.children);body.scrollTop=last.top;
  sheetAction();panelMotion(body,-1);
  if(last.focus?.isConnected)last.focus.focus({preventScroll:true});else $('#sheet').focus({preventScroll:true});
  if($('#news'))notifications.loadInbox($('#news'));
  if(last.dataset.subject)state.subjPhotos=db.materials.filter(m=>m.subject===last.dataset.subject&&m.kind==='photo');
  observePhotos();syncScrim();
}
function drill(open){
  drilling=true;
  try{open()}finally{drilling=false}
}
function panelBack(){
  if(!launch.mini&&window.parent===window&&history.state?.flightLayer){
    history.back();return;
  }
  if($('#sheet').classList.contains('on'))backLayer();else closeSearch();
}
window.addEventListener('popstate',()=>{
  if($('.modal.on,.lightbox.on')){trackLayer();closeTop();return}
  if($('#sheet.on'))backLayer();else if($('#searchPane.on'))closeSearch();
});
function showPanel(node){
  if(node.classList.contains('on'))return;
  returnFocus.set(node,document.activeElement);
  node.removeAttribute('inert');
  node.classList.add('on');
  node.setAttribute('tabindex','-1');
  node.focus({preventScroll:true});
}
function hidePanel(node){
  if(!node.classList.contains('on'))return;
  node.classList.remove('on');
  node.setAttribute('inert','');
  const origin=returnFocus.get(node);
  if(origin?.isConnected&&!origin.closest('[inert]'))origin.focus({preventScroll:true});
  returnFocus.delete(node);
}
function openSheet(title,html){
  const sheet=$('#sheet'),body=$('#sheetBody'),opened=sheet.classList.contains('on');
  clearTimeout(clearSheet);
  const push=opened&&drilling&&!$('.private-code',body);
  const top=opened&&!push?body.scrollTop:0;
  if(push)layers.push({role:roleStamp(),title:$('#sheetTitle').textContent,dataset:{...body.dataset},
    top:body.scrollTop,focus:document.activeElement,children:[...body.childNodes]});
  if(!opened||push)trackLayer();
  for(const key of Object.keys(body.dataset))delete body.dataset[key];
  $('#sheetTitle').textContent=title;
  body.innerHTML=html;body.scrollTop=top;
  sheetAction();showPanel(sheet);syncScrim();paintIcons(body);
  if(push){sheet.focus({preventScroll:true});panelMotion(body,1)}
}
function closeSheet(){
  layers.length=0;pendingFile=null;
  const body=$('#sheetBody');
  delete body.dataset.pair;
  hidePanel($('#sheet'));syncScrim();
  clearTimeout(clearSheet);
  if(reduced()||$('.private-code,.chat-panel',body))body.replaceChildren();
  else clearSheet=setTimeout(()=>{if(!$('#sheet').classList.contains('on'))body.replaceChildren()},305);
}
function openModal(s){
  if(s==='#mEdit'){editing=false;$('#editSaveBtn').disabled=false}
  showPanel($(s));const mb=$('.mb',$(s));if(mb)mb.scrollTop=0;
  syncScrim();
}
function closeModal(s){hidePanel($(s));syncScrim()}
function tgBack(){

  var any=state.tab!=='schedule'||$('#sheet').classList.contains('on')||$$('.modal.on').length>0||$('#lightbox').classList.contains('on')||$('#searchPane').classList.contains('on');
  document.documentElement.classList.toggle('overlay',!!document.querySelector('.modal.on,.sheet.on,.lightbox.on,.searchpane.on'));
  if(!tg||!tg.BackButton)return;
  try{any?tg.BackButton.show():tg.BackButton.hide()}catch(e){}
}
function block(icon,title,text){
  if(!String(text??'').trim())return '';
  return '<div class="card"><div class="ct"><span class="ci">'+ic(icon,14)+'</span>'+esc(title)+'</div>'+
  '<div class="pre" style="font-size:13px;color:var(--tx2);line-height:1.6;overflow-wrap:anywhere">'+esc(text||'—')+'</div></div>';
}
function dailyReady(){return !!me&&Object.prototype.hasOwnProperty.call(me,'editor')}
function canRecord(r){
  return !!r&&canManage()&&online&&lecture(r)&&(r.date<todayISO()||r.date===todayISO()&&r.time_start<=localTime());
}
function dateAfter(ds,n=1){
  const d=parseISO(ds);d.setDate(d.getDate()+n);return iso(d);
}
function schoolStamp(value){
  if(!value)return '';
  const d=new Date(value);
  return Number.isNaN(+d)?'':d.toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
}
function whoUpdated(r){
  const names={admin:'Администратор',editor:'Редактор',starosta:'Староста',feed:r.origin==='lk'?'ЛК МАИ':'Календарь'};
  return [names[r.updated_by_role],schoolStamp(r.updated_at)].filter(Boolean).join(' · ');
}
function statusLabel(r){
  return teacherStates[r.teacher_status]||teacherStates.unknown;
}
function statusStrip(r){
  const changed=r.previous_room&&r.room&&r.previous_room!==r.room;
  const show=changed||r.teacher_status&&r.teacher_status!=='unknown';
  return (changed?'<span class="room-change">'+ic('map',14)+'Смена аудитории · '+esc(r.previous_room)+' → '+esc(r.room)+'</span>':'')+
    (show?'<div class="state-line" data-tone="'+esc(r.teacher_status||'unknown')+'">'+
      (r.teacher_status&&r.teacher_status!=='unknown'?'<b>'+esc(statusLabel(r))+'</b>':'')+
      '<small>'+esc(whoUpdated(r))+'</small></div>':'');
}
function topics(r){
  const line=(name,value)=>value?'<p><b>'+name+'</b> '+esc(value)+'</p>':'';
  return r.plan||r.questions?'<div class="topics">'+line('На паре',r.plan)+line('Могут спросить',r.questions)+'</div>':'';
}
function renderBrief({target}){
  const today=todayISO(),chosen=state.date,tomorrow=dateAfter(today);
  $('#dayNow').setAttribute('aria-pressed',String(chosen===today));
  $('#dayNext').setAttribute('aria-pressed',String(chosen===tomorrow));
  const box=$('#brief'), closest=mainPair(db.schedule.filter(pairVisible),today,localTime());
  $('#nextClass').disabled=!closest||closest.date===chosen;
  $('#nextClass').title=closest?fdate(closest.date):'Нет ближайших занятий';
  const term=termInfo();
  const debts=openDebts();
  const due=db.homework.filter(h=>!isDone(h)&&h.deadline&&h.deadline>=today&&h.deadline<=tomorrow);
  let html='';
  if(target){
    const t=target, id=esc(t.id), isExam=['Экзамен','Зачёт'].includes(t.type);
    const later=t.date!==chosen, live=current(t);
    const when=later||chosen!==today?fdate(t.date)+(t.date.slice(0,4)!==today.slice(0,4)?' '+t.date.slice(0,4):''):live?'Сейчас':'Дальше';
    const label=isExam?t.type:(t.type==='ЛК'?'Лекция':t.type==='ЛР'?'Лабораторная':t.type==='ПЗ'?'Практика':t.type);
    const verified=t.teacher_status&&t.teacher_status!=='unknown';
    const moved=t.previous_room&&t.room!==t.previous_room;
    const details=[t.subgroup,verified?statusLabel(t):''].filter(Boolean);
    const room=t.room||'Аудитория уточняется',action=attendanceAction(t);

    const progress=live?Math.round(clamp((nowMin()-toMin(t.time_start))/Math.max(1,toMin(t.time_end)-toMin(t.time_start)),0,1)*100):0;
    html='<div class="day-focus'+(live?' in-progress':'')+'"><button class="focus-open" data-act="pair-open" data-id="'+id+'">'+
      '<span class="focus-time"><span>'+(live?'<i class="live-pip"></i> ':'')+esc(when)+' · '+esc(label)+'</span><b>'+esc(t.time_start)+' – '+esc(t.time_end)+'</b></span>'+
      '<span class="room-display"><span class="destination'+(room.length>12?' long':room.length>8?' medium':'')+'">'+esc(room)+'</span>'+
      (moved?'<span class="was-room">'+ic('map',13)+'Было '+esc(t.previous_room)+'</span>':'')+'</span>'+
      '<strong>'+esc(t.subject)+'</strong>'+
      (t.teacher?'<span class="focus-teacher">'+esc(t.teacher)+'</span>':'')+
      (details.length?'<span class="focus-state" data-tone="'+esc(t.teacher_status)+'">'+esc(details.join(' · '))+'</span>':'')+
      '</button>'+
      (live?'<div class="elapsed" role="progressbar" aria-label="Прошло времени на паре" aria-valuenow="'+progress+'"><i style="width:'+progress+'%"></i></div>':'')+
      '<div class="focus-actions"><button data-act="share-pair" data-id="'+id+'">'+ic('copy',16)+'Скопировать</button>'+
      (action||'')+
      (canEdit()?'<button data-act="edit-open" data-kind="pair" data-id="'+id+'" aria-label="Обновить информацию о паре">'+ic('pencil',17)+'</button>':'')+
      '</div></div>';
  }
  if(chosen===today||chosen===tomorrow){
    if(term&&term.first>chosen)html+=termButton(term);
    const action=(act,tab,label,icon)=>'<button data-act="'+act+'" data-tab="'+tab+'">'+ic(icon,15)+esc(label)+ic('right',13)+'</button>';
    const getReady=db.homework.filter(h=>!isDone(h)&&pairsOn(tomorrow).some(r=>livePair(r)&&pairSubject(r)===h.subject)&&(!h.deadline||h.deadline===tomorrow));
    const count=new Set([...due,...getReady].map(x=>x.id)).size;
    const laterRows=pairsOn(tomorrow).filter(livePair);
    const plan=chosen===tomorrow||count||nowMin()>=1080&&laterRows.length;
    if(plan||debts.length){
      html+='<div class="brief-links">'+(plan?action('prep-next','tasks',count?'Подготовка · '+count:'План на завтра','tasks'):'')+
        (debts.length?action('nav','session','Мои долги · '+debts.length,'target'):'')+'</div>';
    }
  }
  const key=target?[target.id,target.room,target.teacher_status,current(target)].join('|'):'empty';
  const previous=box.dataset.focusKey;
  replaceIfChanged(box,html);
  box.dataset.focusKey=key;
  if(previous&&previous!==key&&box.dataset.date===chosen&&target){
    shiftFocus(box.querySelector(previous.split('|')[0]===target.id?'.focus-open':'.day-focus'));
  }
  box.dataset.date=chosen;
  renderFeedLine(target);
}
function shareDay(){
  const rows=pairsOn(state.date);
  if(!rows.length)return;
  const lines=rows.map(r=>[
    r.time_start+'–'+r.time_end, r.type, r.subject, r.subgroup, r.room||'Аудитория уточняется',
    r.teacher_status&&r.teacher_status!=='unknown'?statusLabel(r):''
  ].filter(Boolean).join(' · '));
  const title=fdate(state.date)+' · '+WDL[parseISO(state.date).getDay()];
  copyText([title,...lines].join(NL)).then(ok=>{if(ok)toast('Расписание дня скопировано','ok')});
}
function sharePair(id){
  const r=pairById(id);if(!r)return;
  const info=[fdate(r.date)+' · '+r.time_start+'–'+r.time_end+' · '+r.type,
    r.subject+(r.subgroup?' · '+r.subgroup:''),r.room?'Аудитория '+r.room:'Аудитория уточняется',r.teacher,
    statusLabel(r),r.plan&&'На паре — '+r.plan,r.questions&&'Могут спросить — '+r.questions,r.note,r.source_link].filter(Boolean).join(NL);
  copyText(info).then(ok=>{if(ok)toast('Скопировано. Вставь в чат группы','ok')});
}
function quickStatus(id,value,revision){
  const r=pairById(id);
  if(!r||!canEdit()||!Object.prototype.hasOwnProperty.call(teacherStates,value))return;
  if(r.revision!==revision){openPairSheet(id);return toast('Пару уже изменили. Проверь обновление','err')}
  const save=async()=>{
    if(await mutate('save',{table:'schedule',rows:[{...r,teacher_status:value}]})){
      if($('#sheet').classList.contains('on'))openPairSheet(r.id);
      toast('Статус обновлён для группы','ok');
    }
  };
  if(['cancelled','absent'].includes(value))askConfirm(statusLabel({...r,teacher_status:value})+'?',fdate(r.date)+' · '+r.subject+'. Статус увидит группа.','Подтвердить',save);
  else save();
}
function prepItems(items){
  return items.map(h=>'<button class="prep-line" data-act="task-open" data-id="'+esc(h.id)+'">'+ic('tasks',17)+'<span>'+
    esc(h.text)+'<small>'+esc([subjectName(h.subject),h.subgroup,stages[taskStage(h)],h.deadline&&'до '+fdate(h.deadline)].filter(Boolean).join(' · '))+'</small></span>'+ic('right',15)+'</button>').join('');
}
function prepTomorrow(){
  const day=dateAfter(todayISO()),rows=pairsOn(day).filter(livePair);
  const pending=db.homework.filter(h=>!isDone(h)&&((h.deadline&&h.deadline>=todayISO()&&h.deadline<=day)||
    (rows.some(r=>pairSubject(r)===h.subject)&&(!h.deadline||h.deadline===day))));
  const summary=rows.length?rows.length+' '+plural(rows.length,'пара','пары','пар')+' · '+rows[0].time_start+' – '+rows.at(-1).time_end:selectedDay(day).kind==='free'?'На завтра пар нет':'Пары не подтверждены';
  openSheet('На завтра · '+fdate(day),'<div class="tomorrow-head">'+ic('calendar',19)+'<b>'+esc(summary)+'</b></div>'+
    '<div class="card"><div class="ct">Подготовка</div>'+(prepItems(pending)||'<p class="muted">Ближайших заданий нет</p>')+'</div>'+
    rows.map(r=>'<button class="prep-line" data-act="pair-open" data-id="'+esc(r.id)+'"><span>'+esc(r.time_start+' · '+r.subject)+
      '<small>'+esc(r.room||'Аудитория уточняется')+'</small>'+topics(r)+'</span>'+ic('right',15)+'</button>').join(''));
}
function materialRow(m){
  const label=esc(m.caption||m.category||'Материал');
  if(m.kind==='photo')return '<button class="prep-line" data-act="brief-photo" data-id="'+esc(m.id)+'">'+ic('camera',17)+label+'</button>';
  if(safeLink(m.url))return '<a class="prep-line" href="'+esc(m.url)+'" target="_blank" rel="noopener noreferrer">'+ic('link',17)+label+'</a>';
  if(m.body)return '<button class="prep-line" data-act="material-open" data-id="'+esc(m.id)+'">'+ic('book',17)+label+'</button>';
  return '<p class="muted">'+label+' · нет ссылки</p>';
}
function openPairSheet(id){
  const r=pairById(id);if(!r)return;
  const subject=pairSubject(r),course=db.subjects.find(x=>x.id===subject);
  const pending=db.homework.filter(h=>subject&&h.subject===subject&&!isDone(h)),materials=db.materials.filter(m=>subject&&m.subject===subject);
  const status=Object.entries(teacherStates).map(([v,label])=>'<button data-act="status" data-id="'+esc(id)+'" data-value="'+v+
    '" data-revision="'+r.revision+'" aria-pressed="'+(v===(r.teacher_status||'unknown'))+'">'+esc(label)+'</button>').join('');
  const update=canEdit()&&dailyReady()?'<details class="quick-edit"><summary>'+ic('pencil',16)+'Обновить для группы</summary><div class="status-pick">'+status+'</div>'+
    '<button class="btn ghost" data-act="edit-open" data-kind="pair" data-id="'+esc(id)+'">Аудитория, тема и вопросы</button></details>':'';
  const channel=/^https:\/\/t\.me\//.test(r.source_link||'')?'<a class="prep-line" href="'+esc(r.source_link)+'" target="_blank" rel="noopener noreferrer">'+ic('link',16)+'Сообщение в Telegram</a>':'';
  const manual=whoUpdated(r);
  const info='<div class="card brief-info"><div class="ct">'+ic('clock',16)+esc(fdate(r.date)+' · '+r.time_start+'–'+r.time_end+' · '+r.type)+'</div>'+
    '<strong>'+ic('map',18)+esc(r.room||'Аудитория уточняется')+'</strong>'+
    (r.previous_room&&r.room!==r.previous_room?'<small>Раньше · '+esc(r.previous_room)+'</small>':'')+
    '<p>'+esc([r.teacher,r.subgroup].filter(Boolean).join(' · '))+'</p>'+
    '<div class="state-line" data-tone="'+esc(r.teacher_status)+'"><b>'+esc(statusLabel(r))+'</b>'+
    '<small>'+esc(recordSource(r))+'</small>'+(manual?'<small>'+esc(manual)+'</small>':'')+'</div>'+topics(r)+(r.note?'<p class="pre">'+esc(r.note)+'</p>':'')+channel+
    (subject==='lang'&&!r.subgroup?'<small>Уточни свою аудиторию у преподавателя английского. В расписании может быть несколько подгрупп.</small>':'')+
    '</div>';
  const items=pending.length||materials.length?'<div class="card"><div class="ct">По предмету</div>'+prepItems(pending)+materials.map(materialRow).join('')+'</div>':'';
  openSheet(r.subject,info+update+items+
    (course?'<button class="btn" data-act="goto-subject" data-id="'+esc(subject)+'">'+ic('book',15)+'Карточка предмета</button>':'')+
    '<button class="btn ghost" data-act="share-pair" data-id="'+esc(r.id)+'">'+ic('copy',16)+'Скопировать</button>');
  $('#sheetBody').dataset.pair=id;
}

// English is opt-in. Untagged work remains visible, even with a chosen subgroup.
function englishLabels(){
  return [...new Set([...db.schedule,...allHomework].map(r=>r.subgroup).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
}
function englishPicker(){
  if(!dailyReady())return '';
  const labels=englishLabels();if(!selectedGroup&&!labels.length)return '';
  return '<label class="field">Моя подгруппа'+
    '<select data-field="english" class="inp"><option value="">Показывать все подгруппы</option>'+
    [...new Set([...labels,selectedGroup])].filter(Boolean).map(x=>'<option value="'+esc(x)+'"'+(selectedGroup===x?' selected':'')+'>'+esc(x)+'</option>').join('')+
    '</select></label><p class="muted">'+(labels.length?'Общие пары и задания останутся видны.':
    'Подгруппы ещё не указаны.')+'</p>';
}
function groupInput(value){
  return '<label class="field" id="groupChoice">Подгруппа английского<input class="inp" id="fSubgroup" maxlength="80" list="englishLabels" value="'+esc(value||'')+
    '" placeholder="Например, фамилия преподавателя"><datalist id="englishLabels">'+englishLabels().map(x=>'<option value="'+esc(x)+'"></option>').join('')+
    '</datalist><small>Пустое поле — для всех.</small></label>';
}
function setGroupField(){
  const field=$('#groupChoice');if(!field)return;
  field.hidden=!(editCtx.kind==='pair'?sid(fv('fSubject'))==='lang':fv('fSubject')==='lang');
}
function briefFields(r){
  return '<label class="field">Статус преподавателя<select class="inp" id="fStatus">'+
    Object.entries(teacherStates).map(([v,t])=>'<option value="'+v+'"'+(r?.teacher_status===v?' selected':'')+'>'+esc(t)+'</option>').join('')+
    '</select></label><label class="field">Что будет на паре<textarea class="inp" rows="2" maxlength="1200" id="fPlan" placeholder="Тема, формат, что взять">'+esc(r?.plan||'')+'</textarea></label>'+
    '<label class="field">Что могут спросить<textarea class="inp" rows="2" maxlength="1200" id="fQuestions" placeholder="Вопросы или темы для повторения">'+esc(r?.questions||'')+'</textarea></label>'+
    '<label class="field">Сообщение в Telegram<input type="url" class="inp" id="fSource" maxlength="700" placeholder="https://t.me/…" value="'+esc(r?.source_link||'')+'"></label>'+
    groupInput(r?.subgroup);
}
function setTaskStage(id,stage,redraw,undo=false){
  const h=db.homework.find(t=>t.id===id);if(!h)return;
  const before=taskStage(h);if(before===stage)return;
  const positions=new Map($$('#view-tasks.on .task').map(el=>[el.dataset.id,el.getBoundingClientRect().top]));
  if(!Object.prototype.hasOwnProperty.call(stages,stage))return;
  if(dailyReady())LS.set('stage_'+id,stage);
  else{
    if(stage==='accepted')state.done.add(id);else state.done.delete(id);
    LS.set('done',[...state.done]);
  }
  refresh();if(redraw)openTaskSheet(id);
  if(!reduced()&&positions.size)for(const el of $$('#view-tasks.on .task')){
    const distance=positions.get(el.dataset.id)-el.getBoundingClientRect().top;
    if(distance)el.animate?.([{transform:'translateY('+distance+'px)'},{transform:'translateY(0)'}],{duration:185,easing:'ease-out'});
  }
  if(!undo)toast('Мой статус · '+stages[stage],'ok',{label:'Отменить',fn:()=>{
    if(taskStage(h)===stage)setTaskStage(id,before,$('#sheetBody').dataset.task===id,true);
  }});
}
function openTaskSheet(id){
  const h=db.homework.find(t=>t.id===id);if(!h)return;
  const d=daysLeft(h.deadline),phase=taskStage(h);
  const due=d===null?'Без срока':d===0?'Сдать сегодня':d===1?'Сдать завтра':(d<0?'Срок прошёл · ':'До ')+fdate(h.deadline);
  const controls=dailyReady()?'<div class="card"><div class="ct">Мой статус</div><div class="status-pick">'+
    Object.entries(stages).map(([k,v])=>'<button data-act="stage" data-id="'+esc(id)+'" data-value="'+k+'" aria-pressed="'+(k===phase)+'"><i class="tab-surface" aria-hidden="true"></i>'+esc(v)+'</button>').join('')+
    '</div><p class="muted">Личная отметка. В активных останется до статуса «Зачли».</p></div>':
    '<button class="btn" data-act="task-check" data-id="'+esc(id)+'">'+(isDone(h)?'Вернуть в работу':'Отметить выполненным')+'</button>';
  openSheet(subjectName(h.subject),block('tasks',[due,h.subgroup].filter(Boolean).join(' · '),h.text)+controls+
    '<button class="btn ghost" data-act="goto-subject" data-id="'+esc(h.subject)+'">'+ic('book',15)+'Карточка предмета</button>'+
    (canEdit()?'<button class="btn ghost" data-act="edit-open" data-kind="task" data-id="'+esc(id)+'">'+ic('pencil',14)+'Редактировать</button>':''));
  $('#sheetBody').dataset.task=id;
}
function openDebts(){
  if(!dailyReady())return [];
  const keys=new Set([...Object.keys(LS.base),...Object.keys(LS.queue)]);
  const result=[];
  for(const key of keys){
    if(!/^debt_[A-Za-z0-9_-]{1,100}$/.test(key))continue;
    const value=parseDebt(LS.get(key,''));
    if(value){
      const record=JSON.parse(LS.get(key,''));
      result.push({...value,key:key.slice(5),subject:typeof record.subject==='string'?record.subject:key.slice(5)});
    }
  }
  return result.sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
}
function renderDebts(){
  const rows=openDebts();
  $('#debts').innerHTML=!dailyReady()?'':'<div class="sec"><h2>Мои долги</h2><div class="rule"></div><button class="btn ghost xs" data-act="debt-edit">'+ic('plus',14)+'Добавить</button></div>'+
    (rows.length?'<div class="card debt-list">'+rows.map(r=>'<button class="prep-line" data-act="debt-edit" data-id="'+esc(r.key)+'">'+ic('target',17)+'<span><b>'+
      esc(subjectName(r.subject))+'</b><small class="pre">'+esc(r.text)+'</small><small>'+esc(r.date?'Следующая сдача · '+fdate(r.date):'Дата уточняется')+'</small></span>'+ic('right',15)+'</button>').join('')+'</div>':
      '');
}
function editDebt(key){
  if(!dailyReady())return;
  const debt=openDebts().find(x=>x.key===key),subject=debt?.subject;
  const available=db.subjects;
  if(!debt&&!available.length)return toast('В каталоге пока нет предметов');
  editCtx={kind:'debt',id:key||uid('work'),subject};$('#formError').hidden=true;
  $('#editTitle').textContent=debt?'Личный долг':'Добавить долг';
  $('#editLead').textContent='У каждой работы свой срок. Можно добавить ещё одну по тому же предмету.';
  $('#editBody').innerHTML=(debt?'<strong>'+esc(subjectName(subject))+'</strong>':'<label class="field">Предмет<select class="inp" id="dSubject">'+
    available.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('')+'</select></label>')+
    '<label class="field">Что досдать<textarea id="dText" class="inp" rows="4" maxlength="1000" placeholder="Что осталось сделать или принести">'+esc(debt?.text||'')+'</textarea></label>'+
    '<label class="field">Когда сдавать · необязательно<input class="inp" type="date" id="dDate" min="2000-01-01" max="2099-12-31" value="'+esc(debt?.date||'')+'"></label>'+
    (debt?'<button class="btn ghost" data-act="debt-done">'+ic('check',16)+'Закрыл долг</button>':'');
  openModal('#mEdit');
}
function saveDebt(closed){
  const subject=editCtx.subject||fv('dSubject'),value=JSON.stringify({subject,text:fv('dText').trim(),date:fv('dDate')});
  if(!subject||(!closed&&(!parseDebt(value)||value.length>3000)))return toast('Проверь описание и дату','err');
  LS.set('debt_'+editCtx.id,closed?'':value);
  closeModal('#mEdit');refresh();
  toast(closed?'Долг закрыт':'Сохранено в личных записях','ok');
}

function feedTitle(){
  const rep=timetable?.report;
  if(!timetable?.enabled)return 'Календарь группы · ручное обновление';
  const src=rep?.source==='maisch'?'MAI Schedule · резерв':rep?.source==='mai'?'МАИ':'Расписание';
  return src+' · '+(timetable.error?'сбой проверки':timetable.checked?'проверено '+schoolStamp(timetable.checked):'ждём сверки');
}
function termInfo(){
  const local=db.schedule.filter(r=>r.origin==='lk'&&pairVisible(r)&&livePair(r)).sort(byStart);
  const next=mainPair(local,todayISO(),localTime());
  if(!next)return null;
  const season=d=>d.slice(0,4)+(d.slice(5,7)<='07'?'s':'a');
  const term=local.filter(r=>season(r.date)===season(next.date));
  const first=term[0].date, last=term[term.length-1].date, n=term.length;
  const title=season(first).endsWith('s')?'Весенний семестр':'Осенний семестр';
  const range=fdate(first)+(last===first?'':' – '+fdate(last))+' '+last.slice(0,4);
  return {first,last,next:next.date,title,range,count:n+' '+plural(n,'пара','пары','пар')};
}
function termButton(term){
  return '<button class="term-jump" data-act="first-class" data-date="'+esc(term.next)+'">'+
    '<span class="term-icon">'+ic('calendar',19)+'</span><span><b>'+esc(term.title)+'</b><small>'+
    esc(term.range+' · '+term.count)+'</small></span>'+ic('right',17)+'</button>';
}
function renderFeedLine(target){
  const b=$('#feedLine');
  const title=(target?recordSource(target):'Источники расписания')+(timetable?.error?' · Сбой сверки':'');
  const html='<button data-act="feed-details" class="feed-line">'+ic('calendar',16)+'<span>'+esc(title)+
    '</span>'+ic('right',16)+'</button>';
  if(b.innerHTML!==html&&!b.contains(document.activeElement))b.innerHTML=html;
}
function sourceInfo(){
  const rep=timetable?.report,term=termInfo();
  const next=mainPair(db.schedule.filter(r=>pairVisible(r)&&['ЛК','ПЗ','ЛР'].includes(r.type)),todayISO(),localTime());
  const group=timetable?.code||me.group.replace('МЗО','М3О');
  const url='https://mai.ru/education/studies/schedule/index.php?group='+encodeURIComponent(group);
  return '<div class="card"><div class="ct">Расписание · '+esc(group)+'</div>'+
    '<p>'+esc(recordSource(dayTarget()))+'</p>'+(term?termButton(term)+'<p class="muted">Пары семестра перенесены из записи ЛК МАИ вручную. Прямого подключения к личному кабинету нет.</p>':'')+
    '<p>'+esc(feedTitle())+'</p>'+
    (rep?.through?'<p class="muted">Последняя дата в открытом календаре — '+esc(fdate(rep.through)+' '+rep.through.slice(0,4))+'.</p>':'')+
    (rep?.source==='maisch'?'<p class="muted">Используется schedule.maisch.ru. Для автодобавления сверяем предмет, время, вид занятия и аудиторию с календарём кафедры 406.</p>':'')+
    (timetable?.error?'<p class="muted">Показана последняя сохранённая версия. Повторим проверку автоматически.</p>':'')+
    '<a class="prep-line" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+ic('link',16)+'Открыть расписание МАИ</a>'+
    '<div class="quick"><a href="https://t.me/Timetable_MAI_bot" target="_blank" rel="noopener noreferrer">Timetable МАИ</a>'+
    '<a href="https://max.ru/maischedule_bot" target="_blank" rel="noopener noreferrer">Расписание MAX</a></div>'+
    (!term&&next?'<button class="btn ghost sm" data-act="first-class" data-date="'+esc(next.date)+'">К ближайшей учёбе · '+esc(fdate(next.date))+'</button>':'')+'</div>';
}
function feedPanel(){
  const rep=timetable?.report||{}, queue=rep.review||[];
  const more=queue.filter(x=>x.kind==='new').length;
  return '<details class="sync-panel"><summary>'+ic('calendar',17)+'Сверка расписания'+(queue.length?' · '+queue.length:'')+'</summary>'+
    sourceInfo()+(timetable?.enabled?'<button class="btn ghost sm" data-act="feed-refresh">Проверить обновления</button>':'')+
    '<label class="field">Загрузить файл группы<input type="file" id="calendarFile" data-field="calendar-file" accept=".json,.ics,.csv,.tsv" class="inp">'+
    '<small>JSON МАИ, ICS MAI Schedule или таблица CSV / TSV. Сначала покажем, что изменится.</small></label>'+
    '<details class="table-help"><summary>Формат таблицы</summary><p>Первая строка</p><code>'+esc(tableHeader)+'</code>'+
    '<p>Пример строки</p><code>'+esc(timetable?.code||me.group)+';10.09.2027;09:00;10:30;Пример;ЛК;А-101;</code>'+
    '<p>Кодировка UTF-8. Одна строка на пару, время по Москве. Разделитель — точка с запятой, запятая или табуляция.</p></details>'+
    (queue.length?'<p class="muted">Расхождения требуют проверки. Старые записи сохраняются.</p>':'')+
    (more>1&&!timetable.error?'<button class="btn sm" data-act="feed-bulk">Добавить новые · '+Math.min(more,150)+'</button>':'')+
    queue.map(x=>{
      const r=x.item,old=pairById(x.id);
      const kind=({new:'Новая пара',overlap:'Пересечение по времени',missing:'Нет в источнике',change:'Изменение'})[x.kind];
      return '<div class="feed-row"><b>'+esc(kind+' · '+fdate(r.date)+' · '+r.time_start)+'</b><p>'+esc(r.subject)+'</p>'+
        (old?'<small>В приложении · '+esc([old.date,old.time_start,old.time_end,old.room,old.teacher].filter(Boolean).join(' · '))+'</small>':'')+
        (x.kind!=='missing'?'<small>В источнике · '+esc([r.date,r.time_start,r.time_end,r.room,r.teacher].filter(Boolean).join(' · '))+'</small>':'')+
        (['change','new'].includes(x.kind)&&!timetable.error?'<button class="btn sm" data-act="feed-accept" data-id="'+esc(x.id)+'">Принять</button>':'')+
        '<button class="btn ghost sm" data-act="first-class" data-date="'+esc(r.date)+'">Открыть день</button></div>';
    }).join('')+'</details>';
}
function reviewFeed(action,id){
  if(!canManage()||!timetable?.enabled)return;
  const checked=timetable.checked;
  const save=async()=>{
    const result=await mutate('mai',{action,id,checked});
    if(result)toast(action==='refresh'?'Запрос принят. Проверка займёт несколько минут.':'Сохранено пар · '+result.saved,'ok');
  };
  if(action==='refresh')save();
  else askConfirm('Применить изменения для группы?',action==='add_new'?'Будут добавлены новые занятия без пересечений.':'Сверь время, преподавателя и аудиторию с источником.','Применить',save);
}
async function loadCalendar(file){
  if(!file||!canManage())return;
  const session=me?.id;
  pendingFile=null;
  try{
    const reader=await import('./supabase/functions/mai-timetable/parse.mjs');
    if(file.size>reader.maxBytes)throw Error('SIZE');
    const parse=/\.(csv|tsv)$/i.test(file.name)?parseGroupTable:/\.ics$/i.test(file.name)?reader.parseCalendar:reader.parseMai;
    const rows=reader.mergeRows(parse(await file.text(),timetable?.code||me.group.replace('МЗО','М3О')));
    if(me?.id!==session||!canManage())return;
    pendingFile={rows,session};
    reviewCalendar();
  }catch(e){toast(e.message==='GROUP'?'Это файл другой группы':e.message==='SIZE'?'Слишком большой файл':e.message==='TABLE'?'Проверь шапку, даты и время в таблице':'Проверь файл группы. Подойдут JSON МАИ, ICS, CSV или TSV','err')}
}
function reviewCalendar(){
  const p=pendingFile;
  if(!p||!canManage()||p.session!==me.id)return;
  const report=calendarPreview(p.rows,db.schedule,todayISO(),localTime());
  const {fresh,past,conflicts,same,parallel,missing,moved}=report;
  const line=r=>esc([fdate(r.date)+' '+r.date.slice(0,4),r.time_start+'–'+r.time_end,r.type,r.subject,r.room,r.teacher,r.subgroup].filter(Boolean).join(' · '));
  const show=r=>'<p class="event">'+line(r)+'</p>';
  const diff=({row,hits})=>'<div class="card"><small>В файле</small>'+show(row)+'<small>В группе</small>'+hits.map(show).join('')+'</div>';
  const section=(title,rows,render=show)=>rows.length?'<details class="edit-options"><summary>'+title+' · '+rows.length+'</summary>'+rows.map(render).join('')+'</details>':'';
  p.study=LS.study;p.batch=fresh.slice(0,150);p.busy=false;
  openSheet('Проверить импорт','<div class="card"><b>'+esc(me.group)+'</b><p>Новые · '+fresh.length+' · Совпали · '+same.length+' · Прошли · '+past.length+'</p>'+
    '<p class="muted">Добавятся только новые пары. Изменения и пропуски проверь вручную. Сохранённые занятия останутся на месте.</p></div>'+
    (fresh.length?'<button class="btn" data-act="calendar-apply">Добавить · '+p.batch.length+(fresh.length>150?' из '+fresh.length:'')+'</button>':'')+
    section('Пересечения с расписанием',conflicts,diff)+section('Возможный перенос',moved,diff)+
    (parallel.length?'<details class="edit-options" open><summary>Одновременные пары в файле · '+parallel.length+'</summary>'+
      '<p>Эти пары пропущены. Для параллельных занятий по английскому укажи разные подгруппы и проверь ещё раз.</p>'+
      parallel.map(r=>show(r)+(sid(r.subject)==='lang'?'<label class="field">Подгруппа<input class="inp" data-parallel="'+p.rows.indexOf(r)+'" maxlength="80" value="'+esc(r.subgroup||'')+'"></label>':'')).join('')+
      (parallel.some(r=>sid(r.subject)==='lang')?'<button class="btn ghost" data-act="calendar-review">Проверить ещё раз</button>':'')+'</details>':'')+
    section('Нет точного совпадения в файле за эти дни',missing)+section('Уже есть',same)+section('Прошедшие',past)+
    (fresh.length?'<h3>К добавлению</h3>'+p.batch.map(show).join(''):'<p>Новых пар без пересечений нет.</p>'));
  $('#sheetBody').scrollTop=0;
}
function updateParallel(){
  const p=pendingFile;if(!p||p.busy)return;
  for(const field of $$('#sheetBody [data-parallel]'))p.rows[Number(field.dataset.parallel)].subgroup=field.value.trim();
  reviewCalendar();
}
async function importCalendar(){
  const p=pendingFile;
  if(!canManage()||!p?.batch.length||p.session!==me.id||p.busy)return;
  if($$('#sheetBody [data-parallel]').some(f=>f.value.trim()!==(p.rows[Number(f.dataset.parallel)].subgroup||'')))return updateParallel();
  p.busy=true;
  const btn=$('[data-act=calendar-apply]');btn.disabled=true;
  try{
    if(syncing)await syncing;
    await synchronize();
    if(p!==pendingFile||!canManage()||p.session!==me.id)return;
    const fresh=calendarPreview(p.rows,db.schedule,todayISO(),localTime()).fresh;
    if(p.study!==LS.study||JSON.stringify(fresh.slice(0,150))!==JSON.stringify(p.batch)){
      reviewCalendar();toast('Расписание обновилось. Проверь список ещё раз.');return;
    }
    const rows=p.batch.map(r=>({...r,id:uid('file'),w:'both',revision:0,note:''}));
    const args={table:'schedule',rows};
    if(p.study!=null)args.expected_study=p.study;
    const result=await mutate('save',args);
    if(p!==pendingFile||!result)return;
    toast('Добавлено · '+result.length,'ok');
    if(fresh.length>rows.length){
      if(syncing)await syncing;
      if(p!==pendingFile)return;
      if(!rows.every(row=>db.schedule.some(x=>x.id===row.id))){
        closeSheet();toast('Проверь обновление группы перед следующим импортом.');return;
      }
      reviewCalendar();
    }else{closeSheet();go('schedule');jumpDay(rows[0].date)}
  }finally{p.busy=false;btn.disabled=false}
}

function openSubjectSheet(id){
  var s=null;db.subjects.forEach(function(x){if(x.id===id)s=x});if(!s)return;
  var photos=db.materials.filter(function(m){return m.subject===id&&m.kind==='photo'});state.subjPhotos=photos;
  var links=db.materials.filter(function(m){return m.subject===id&&m.kind!=='photo'});
  var rel=db.schedule.filter(function(r){return pairVisible(r)&&livePair(r)&&pairSubject(r)===id&&(r.date>todayISO()||r.date===todayISO()&&r.time_end>localTime())}).sort(byStart).slice(0,4);
  var tasks=db.homework.filter(h=>h.subject===id&&!isDone(h));
  let html='';
  const extra=fold('rules','trophy','Правила и зачёт',block('trophy','Автомат и зачёт',s.auto)+block('person','Слова преподавателя',s.teacher))+
    fold('history','pencil','История занятий и советы',block('pencil','Что было на паре',s.lessons)+block('flame','Совет',s.sc))+
    fold('exam','cap','К экзамену',block('cap','Подготовка',s.exam)+block('book','Шпаргалка',s.cheat)+
      (s.cheat?'<button class="btn ghost" data-act="share-cheat" data-id="'+esc(s.id)+'">Скопировать шпаргалку</button>':''));
  if(rel.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('calendar',14)+'</span>Ближайшие пары</div>'+
  rel.map(r=>'<button class="prep-line" data-act="pair-open" data-id="'+esc(r.id)+'"><span>'+esc(fdate(r.date)+' · '+r.time_start+' · '+r.type)+'<small>'+esc(r.room||'Аудитория уточняется')+'</small></span>'+ic('right',15)+'</button>').join('')+'</div>';
  if(tasks.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('tasks',14)+'</span>Задания ('+tasks.length+')</div>'+
  '<div style="display:flex;flex-direction:column;gap:6px">'+tasks.map(function(x){
    return '<button class="histitem" style="text-align:left;width:100%;margin:0" data-act="task-open" data-id="'+esc(x.id)+'"><span class="clamp1" style="flex:1;min-width:0">'+esc(x.text)+'</span>'+(isDone(x)?'<span class="pill ok">'+ic('check',10)+'</span>':'')+'</button>';
  }).join('')+'</div></div>';
  const names=teachersFor(s);
  if(names)html+=block('person','Преподаватели',names);
  if(links.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('link',14)+'</span>Материалы</div>'+
  '<div style="font-size:13px;color:var(--tx2);line-height:1.8">'+links.map(function(l){
    if(l.body)return '<button data-act="material-open" data-id="'+esc(l.id)+'">'+esc(l.caption)+'</button>';
    return safeLink(l.url)?'<a href="'+esc(l.url)+'" target="_blank" rel="noopener">• '+esc(l.caption)+'</a>':'• '+esc(l.caption)+' <span style="color:var(--amber)">(архив группы)</span>';
  }).join('<br>')+'</div></div>';
  if(photos.length)html+='<div class="card"><div class="ct"><span class="ci">'+ic('camera',14)+'</span>Фото ('+photos.length+')</div>'+
  '<div class="gallery">'+photos.map(function(p,i){
    return '<figure role="button" tabindex="0" data-act="photo-open" data-scope="subj" data-i="'+i+'"><img data-photo="'+esc(p.id)+'" loading="lazy" alt=""><figcaption>'+esc(p.caption)+'</figcaption></figure>';
  }).join('')+'</div></div>';
  html+=extra;
  var passed=coursePassed(state.passed,s.id,studyTerm);
  html+='<div class="card"><div class="ct"><span class="ci">'+ic('person',14)+'</span>Мои баллы и заметки</div>'+
  '<div class="field"><label>Баллы / рейтинг</label><input class="inp" data-field="points" data-id="'+esc(s.id)+'" value="'+esc(LS.get('points_'+id,''))+'" placeholder="Напр. 120/160"></div>'+
  '<div class="field" style="margin-top:9px"><label>Личная заметка</label><textarea class="inp" rows="3" data-field="notes" data-id="'+esc(s.id)+'" placeholder="Моя тема доклада, вариант ДЗ…">'+esc(LS.get('notes_'+id,''))+'</textarea></div></div>'+
  '<p class="muted">Отметка за период · '+esc(termName(studyTerm))+'</p>'+
  '<button class="btn '+(passed?'ghost':'ok')+'" data-act="passed" data-id="'+esc(s.id)+'">'+ic(passed?'undo':'check',14)+(passed?'Вернуть предмет в список':'Отметить как сданное')+'</button>'+
  (canEdit()?'<button class="btn ghost" data-act="edit-open" data-kind="subject" data-id="'+esc(s.id)+'">'+ic('pencil',14)+'Редактировать карточку</button>':'');
  openSheet(s.name,html);$('#sheetBody').dataset.subject=id;observePhotos();
  for(const node of $$('#sheetBody .field label')){
    const input=node.nextElementSibling;
    if(input?.dataset.field){input.id='personal-'+input.dataset.field;node.htmlFor=input.id}
  }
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
let searchLimit=40,searchFilter='',hits=[];
function runSearch(){
  searchFilter='';searchLimit=40;hits=[];
  $('#clearSearch').hidden=!$('#globalSearch').value;
  const q=$('#globalSearch').value.trim(),box=$('#searchResults');
  box.scrollTop=0;$('#searchFilters').scrollLeft=0;
  if(q.length<2){
    $('#searchFilters').hidden=true;
    const subjects=[...new Set(db.schedule.filter(pairVisible).filter(livePair)
      .sort(upcomingFirst).map(r=>r.subject).filter(Boolean))].slice(0,4);
    box.innerHTML=q?'<div class="empty">Введи ещё один символ</div>':
      (subjects.length?'<h3 class="section-caption">Быстрый поиск</h3>'+subjects.map(name=>
      '<button class="suggestion" data-act="search-fill" data-value="'+esc(name.slice(0,160))+'">'+ic('search',16)+
      '<span>'+esc(name)+'</span>'+ic('right',16)+'</button>').join(''):'')+
      '<p class="search-hint">Можно искать по фамилии преподавателя, номеру аудитории или дате.</p>';
    state.searchResults=[];return;
  }
  const out=[],add=(k,t,fields,go)=>{
    const hit=searchEntry(t,fields,q);
    if(hit)out.push({k,...hit,go});
  };
  db.schedule.filter(pairVisible).sort(upcomingFirst).forEach(r=>{
    const stamp=[r.date===todayISO()?'Сегодня':r.date===dateAfter(todayISO())?'Завтра':fdate(r.date)+
      (r.date.slice(0,4)!==todayISO().slice(0,4)?' '+r.date.slice(0,4):''),r.time_start,r.room,r.subgroup].filter(Boolean).join(' · ');
    const hit=searchEntry(r.subject,[r.teacher,r.plan,r.note,r.questions,r.subgroup,r.date,r.date.split('-').reverse().join('.'),fdate(r.date),r.time_start,r.room],q);
    if(hit)out.push({k:'Пары',t:r.subject,s:stamp+(livePair(r)?'':' · Отменено')+(!stamp.includes(hit.s)&&hit.s&&!hit.s.includes(' · ')?' · '+hit.s:''),go:()=>openPairSheet(r.id)});
  });
  db.subjects.forEach(s=>add('Предметы',s.name,[teachersFor(s),s.teacher,s.auto,s.lessons,s.exam,s.cheat],()=>openSubjectSheet(s.id)));
  db.homework.slice().sort((a,b)=>Number(dueInfo(a).past)-Number(dueInfo(b).past)||(a.deadline||'9999').localeCompare(b.deadline||'9999'))
    .forEach(h=>{
      const title=subjectName(h.subject);
      const hit=searchEntry(title,[h.text],q);
      if(!hit&&!searchEntry(title,[h.deadline,h.deadline&&fdate(h.deadline),h.deadline&&h.deadline.split('-').reverse().join('.')],q))return;
      const d=daysLeft(h.deadline),due=isDone(h)?'Зачли':d===0?'Сегодня':d===1?'Завтра':h.deadline&&fdate(h.deadline);
      out.push({k:'Задания',t:title,s:[due,hit?.s||h.text?.slice(0,115)].filter(Boolean).join(' · '),go:()=>openTaskSheet(h.id)});
    });
  db.materials.forEach(m=>add('Материалы',m.caption,[materialType(m),subjectName(m.subject),m.category,m.body,m.url],()=>openMaterial(m.id)));
  hits=out;renderSearch();
}
function renderSearch(more=false){
  const q=$('#globalSearch').value.trim(),box=$('#searchResults'),filters=$('#searchFilters');
  const before=state.searchResults.length,top=more?box.scrollTop:0;
  const page=searchPage(hits,searchFilter,searchLimit);
  const out=state.searchResults=page.visible;
  filters.hidden=page.counts.length<2;
  const bySection=new Map(page.counts);
  if(!more)filters.innerHTML=filters.hidden?'':[['',hits.length],...page.counts].map(([label,count])=>
    '<button data-act="search-filter" data-filter="'+label+'" aria-pressed="'+(label===page.scope)+'">'+
    (label||'Все')+' <small>'+count+'</small></button>').join('');
  const hi=value=>highlightMatch(value,q,esc);
  box.innerHTML=out.length?out.map((r,i)=>{
    const count=bySection.get(r.k);
    const heading=out[i-1]?.k===r.k?'':'<div class="search-group"><h3 class="section-caption">'+r.k+'</h3>'+
      (page.mixed&&count>3?'<button data-act="search-filter" data-filter="'+r.k+'">Все '+count+ic('right',14)+'</button>':'')+'</div>';
    return heading+'<button class="result" data-act="search-result" data-i="'+i+'"><span><span class="t">'+hi(r.t)+'</span>'+
      (r.s?'<span class="s">'+hi(r.s)+'</span>':'')+'</span>'+ic('right',16)+'</button>';
  }).join('')+(page.more?'<button class="btn ghost" data-act="search-more">Показать ещё · '+page.more+'</button>':''):
    '<div class="empty">Ничего не нашлось по запросу «'+esc(q)+'»</div>';
  box.scrollTop=top;
  if(more)$('[data-i="'+before+'"]',box)?.focus({preventScroll:true});
}
function filterSearch(key){
  searchFilter=key;searchLimit=40;renderSearch();
  const button=$('#searchFilters [aria-pressed=true]');
  button?.focus({preventScroll:true});
  if(button)$('#searchFilters').scrollLeft=button.offsetLeft-(button.parentNode.clientWidth-button.offsetWidth)/2;
  panelMotion($('#searchResults'),key?1:-1);
}
function openSearch(){
  showPanel($('#searchPane'));
  $('#globalSearch').value='';runSearch();$('#globalSearch').focus();tgBack();trackLayer();
}
function closeSearch(){hidePanel($('#searchPane'));tgBack()}

/* ═════ перекличка UI ═════ */
function openWeekPicker(){
  $('#weekList').innerHTML=availableWeeks().map(function(o){
    var n=weekCount(o);
    return '<button class="weekopt'+(o===state.weekOffset?' on':'')+'" data-act="week-set" data-off="'+o+'">'+
    '<span><b>'+weekRange(o)+'</b><span>'+weekKind(o)+(n?' · '+n+' '+plural(n,'пара','пары','пар'):' · пар нет')+'</span></span>'+
    '<span style="display:flex;align-items:center;gap:6px">'+(o===0?'<span class="pill info">текущая</span>':'')+(o===state.weekOffset?ic('check',15):'')+'</span></button>';
  }).join('');
  openModal('#mWeek');
  const currentWeek=$('#weekList .on'),viewport=$('#mWeek .mb');
  if(currentWeek)viewport.scrollTop=currentWeek.offsetTop-viewport.offsetTop-viewport.clientHeight/3;
}
function selectWeek(off){
  state.weekOffset=off;
  var m=weekMonday(off),s=new Date(m);s.setDate(m.getDate()+6);
  const start=iso(m),end=iso(s);
  const first=db.schedule.filter(r=>r.date>=start&&r.date<=end&&pairVisible(r)&&livePair(r)).sort(byStart)[0];
  state.date=todayISO()>=start&&todayISO()<=end?todayISO():first?.date||start;
}

/* ═════ навигация ═════ */
const positions=new Map();
function go(tab,restore=false){
  if(!me||(tab==='admin'&&!canEdit())||!$('#view-'+tab))return;
  const previous=state.tab;
  if(restore&&previous===tab){window.scrollTo(0,0);return}
  if(previous!==tab)positions.set(previous,window.scrollY||0);
  const tabs=Object.keys(TAB_TITLES);
  const direction=tabs.indexOf(tab)>tabs.indexOf(previous)?1:-1;
  state.tab=tab;
  $$('.view').forEach(function(v){v.classList.remove('on')});
  var el=$('#view-'+tab);if(el)el.classList.add('on');
  $$('.tabbtn').forEach(function(n){n.classList.toggle('on',n.getAttribute('data-tab')===tab)});
  $$('.snav[data-tab]').forEach(function(n){n.classList.toggle('on',n.getAttribute('data-tab')===tab)});
  renderChrome();renderView(tab);
  window.scrollTo(0,restore?(positions.get(tab)||0):0);
  if(previous!==tab)pageMotion(el,direction);
}
function togglePin(kind,id){
  var set=kind==='task'?state.pinsTask:state.pinsSubject,key=kind==='task'?'pins_hw':'pins_subj';
  if(set.has(id))set.delete(id);else set.add(id);
  LS.set(key,Array.from(set));refresh();hap('light');
}
function togglePassed(id){
  const key=studyTerm+':'+id,on=!coursePassed(state.passed,id,studyTerm);
  if(on)state.passed.add(key);
  else {state.passed.delete(key);if(studyTerm==='2026-autumn')state.passed.delete(id)}
  LS.set('auto_done',Array.from(state.passed));refresh();
  toast(on?'Предмет отмечен как сданный':'Отметка снята','ok');
  if($('#sheet').classList.contains('on'))openSubjectSheet(id);
}


/* ═════ события ═════ */
document.addEventListener('click',function(e){
  var el=e.target.closest?e.target.closest('[data-act]'):null;if(!el||!me)return;
  var a=el.getAttribute('data-act');
  switch(a){
    case 'next-class':{const next=mainPair(db.schedule.filter(pairVisible),todayISO(),localTime());if(next)jumpDay(next.date);break}
    case 'day-next':jumpDay(dateAfter(todayISO()));break;
    case 'share-pair':sharePair(el.dataset.id);break;
    case 'share-day':shareDay();break;
    case 'prep-next':prepTomorrow();break;
    case 'status':quickStatus(el.dataset.id,el.dataset.value,+el.dataset.revision);break;
    case 'brief-photo':{
      const photo=db.materials.find(m=>m.id===el.dataset.id&&m.kind==='photo');
      if(photo)openLightbox([photo],0);break;
    }
    case 'stage':{
      const before=el.closest('.status-pick')?.querySelector('[aria-pressed=true]')?.getBoundingClientRect();
      setTaskStage(el.dataset.id,el.dataset.value,true);
      const picked=$('#sheetBody .status-pick [aria-pressed=true]');
      if(picked){picked.focus({preventScroll:true});moveTab(picked,before)}
      break;
    }
    case 'assessments':assessmentEditor();break;
    case 'assessment-save':{
      const ids=$$('#sheetBody [name=assessment]:checked').map(i=>i.value);
      if(!ids.length){toast('Выбери предметы с аттестацией','err');break}
      el.disabled=true;
      mutate('assessment',{term:studyTerm,ids,version:el.dataset.version}).then(ok=>{if(ok){closeSheet();renderSession()}else el.disabled=false});
      break;
    }
    case 'debt-edit':editDebt(el.dataset.id);break;
    case 'debt-done':if(editCtx.kind==='debt')saveDebt(true);break;
    case 'feed-details':openSheet('Источник расписания',sourceInfo());break;
    case 'feed-refresh':reviewFeed('refresh');break;
    case 'feed-bulk':reviewFeed('add_new');break;
    case 'feed-accept':reviewFeed('accept',el.dataset.id);break;
    case 'calendar-review':updateParallel();break;
    case 'calendar-apply':importCalendar();break;
    case 'first-class':closeSheet();if(state.tab!=='schedule')go('schedule');jumpDay(el.dataset.date);break;
    case 'nav':go(el.getAttribute('data-tab'),!!el.closest('.tabbar,.side,.topbar'));hap('light');break;
    case 'admin-open':openAdmin();break;
    case 'inbox':inbox();break;
    case 'bot-settings':if($('#news'))drill(()=>notifications.settings());else notifications.settings();break;
    case 'retry':synchronize(true);break;
    case 'diagnose':
      openSheet('Связь с группой','<p>Показываем сохранённую копию. Приложение само проверит связь ещё раз.</p>'+
        '<p class="pre muted">'+esc(connectionInfo)+'</p><button class="btn" data-act="copy-diagnostic">Скопировать диагностику</button>');break;
    case 'copy-diagnostic':copyText(connectionInfo).then(ok=>{if(ok)toast('Диагностика скопирована','ok')});break;
    case 'review':compareChanges();break;
    case 'keep-local':case 'keep-remote':
      LS.resolve(el.dataset.key,a==='keep-local'?el.dataset.id:false);applyPersonal();refresh();compareChanges();synchronize(true);break;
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
        try{await LS.bind(proof);await synchronize(true);toast('Telegram привязан','ok')}catch(e){showError(e)}
      });break;
    case 'copy-code':
      copyText($('.private-code').textContent).then(ok=>toast(ok?'Код скопирован':'Выдели и скопируй код вручную',ok?'ok':'err'));break;
    case 'invite':case 'rename':editMember(el.dataset.id);break;
    case 'editor':case 'reissue':case 'role':case 'revoke':changeMember(a,el.dataset.id);break;
    case 'restore-mark':restoreMark(el.dataset.id,+el.dataset.revision);break;
    case 'fullscreen':
      try{if(tg.isFullscreen)tg.exitFullscreen();else tg.requestFullscreen()}catch{toast('Полный экран недоступен','err')}break;
    case 'subject-links':state.matSubject=el.dataset.id;state.matCat='all';state.matQ='';
      $('[data-field="material-search"]').value='';go('materials');$('#materialSubject').value=state.matSubject;break;

    case 'material-open':drill(()=>openMaterial(el.dataset.id));break;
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
    case 'search-close':panelBack();break;
    case 'search-more':searchLimit+=40;renderSearch(true);break;
    case 'search-clear':case 'search-fill':{
      const input=$('#globalSearch');input.value=el.dataset.value||'';runSearch();input.focus({preventScroll:true});break;
    }
    case 'search-filter':filterSearch(el.dataset.filter);break;
    case 'search-result':{
      const result=state.searchResults[+el.dataset.i];if(!result)break;
      layers.push({search:true,role:roleStamp(),top:$('#searchResults').scrollTop});closeSearch();result.go();
      if(!$('#sheet.on')){backLayer();runSearch();toast('Запись уже изменилась. Результаты обновлены.')}
      break;
    }
    case 'sheet-close':panelBack();break;
    case 'close-all':closeTop();break;
    case 'week-prev':selectWeek(state.weekOffset-1);renderSchedule();paintIcons();hap('light');break;
    case 'week-next':selectWeek(state.weekOffset+1);renderSchedule();paintIcons();hap('light');break;
    case 'week-today':state.weekOffset=0;state.date=todayISO();renderSchedule();paintIcons();break;
    case 'week-open':openWeekPicker();break;
    case 'week-set':selectWeek(+el.getAttribute('data-off'));closeModal('#mWeek');renderSchedule();paintIcons();hap('ok');break;
    case 'week-close':closeModal('#mWeek');break;
    case 'day-pick':state.date=el.getAttribute('data-date');renderSchedule();paintIcons();hap('light');break;
    case 'pair-open':{
      const id=el.getAttribute('data-id');
      if(!pairById(id))toast('Пара больше недоступна.');
      else drill(()=>openPairSheet(id));
      break;
    }
    case 'task-open':{
      const id=el.getAttribute('data-id');
      if(db.homework.some(h=>h.id===id))drill(()=>openTaskSheet(id));
      else toast('Задание больше недоступно.');
      break;
    }
    case 'subject-open':drill(()=>openSubjectSheet(el.dataset.id));break;
    case 'goto-subject':drill(()=>openSubjectSheet(el.dataset.id));break;
    case 'task-check':{
      const h=db.homework.find(t=>t.id===el.dataset.id);if(!h)break;
      const stage=taskStage(h);
      if(stage==='sent'){openTaskSheet(h.id);break}
      setTaskStage(h.id,stage==='active'?'ready':stage==='ready'?'sent':'active',!!el.closest('#sheetBody'));
      break;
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
    case 'task-options':{
      const panel=$('#taskOptions');panel.hidden=!panel.hidden;
      el.setAttribute('aria-expanded',String(!panel.hidden));break;
    }
    case 'task-reset':
      state.taskQ='';state.taskSort='deadline';state.taskFilter='active';
      $('[data-field=task-search]').value='';$('[data-field=task-sort]').value='deadline';
      renderTasks();break;
    case 'task-filter':{
      const track=el.parentElement,rect=$('.on',track)?.getBoundingClientRect?.();
      state.taskFilter=el.dataset.f;renderTasks();paintIcons();
      slideChoice(track,rect);hap('light');break;
    }
    case 'group-toggle':{
      var k=el.getAttribute('data-key');
      if(state.openGroups.has(k))state.openGroups.delete(k);else state.openGroups.add(k);
      var g=el.closest('.group');if(g)g.classList.toggle('open');hap('light');break;
    }
    case 'view-open':$('#viewName').value='';openModal('#mView');$('#viewName').focus();break;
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
    case 'mat-cat':{
      const rect=$('#materialChips .on')?.getBoundingClientRect?.();
      state.matCat=el.dataset.c;renderMaterials();paintIcons();slideChoice($('#materialChips'),rect);
      cascade($$('#materialLinks .mat,#materialGallery figure'));hap('light');break;
    }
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
    case 'att-open':openAttModal(el.getAttribute('data-id'));break;
    case 'att-close':closeModal('#mAtt');break;
    case 'att-add':addAttendance();break;
    case 'att-copy':copyAttendance();break;
    case 'mark-now':addAttendance(el.dataset.id,el.dataset.pair,el);break;
    case 'att-delete':deleteAttendance(el.getAttribute('data-id'));break;
    case 'more-rows':state.adminLimit+=20;updateAdminRows();break;
    case 'admin-more':el.setAttribute('aria-expanded',String($('.admin-extra').classList.toggle('expanded')));break;
    case 'bulk-mode':state.bulk=!state.bulk;clearSelected();renderAdmin();break;
    case 'chat-admin':groupChat.open(true);break;
    case 'chat-personal':groupChat.open(false);break;
    case 'health':adminHealth(true);break;
    case 'copy-key':copyText('TELEGRAM_BOT_TOKEN').then(ok=>toast(ok?'Имя для поля Key скопировано':'Имя для Key — TELEGRAM_BOT_TOKEN',ok?'ok':''));break;
    case 'archive':archivePanel();break;
    case 'row-menu':{
      const r=pairById(el.dataset.id);if(!r)break;
      openSheet(r.subject,'<button class="btn ghost" data-act="pair-open" data-id="'+esc(r.id)+'">Открыть пару</button><button class="btn ghost" data-act="row-delete" data-table="schedule" data-id="'+esc(r.id)+'">В архив</button>');break;
    }
    case 'restore-row':
      if(isAdmin()&&!el.disabled){el.disabled=true;mutate('restore',{table:el.dataset.table,rows:[{id:el.dataset.id,revision:Number(el.dataset.rev)}]}).then(ok=>{
        if(ok){el.remove();toast('Запись восстановлена','ok');if(!$('#sheetBody [data-act=restore-row]'))closeSheet()}
        else el.disabled=false;
      })}break;
    case 'admin-tab':{
      if(el.dataset.t==='journal')logFilter.pair=logPairs().find(current)?.id||'';
      state.bulk=false;
      if(el.dataset.t===state.adminTab)break;
      const before=$('#adminBody .subtab.on')?.getBoundingClientRect();
      clearSelected();state.adminLimit=20;state.adminTab=el.dataset.t;state.adminQ='';renderAdmin();
      const active=$('#adminBody .subtab.on');
      moveTab(active,before);
      if(e.detail===0)active?.focus({preventScroll:true});
      cascade($$('#adminBody .toolbar,#adminBody .tblwrap,#adminBody .member,#journal .ledger,#adminBody>.card'),0,7);break;
    }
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
      askConfirm('В архив?',label,'В архив',function(){if($('#sheetBody [data-act=row-delete]'))closeSheet();deleteRows(tbl,[rid])});break;
    }
    case 'bulk-delete':{
      var kind=el.getAttribute('data-kind');
      var set=kind==='schedule'?state.selSchedule:kind==='homework'?state.selHomework:state.selMaterials;
      var ids=Array.from(set);
      if(!ids.length){toast('Нечего удалять','err');break}
      askConfirm('В архив?','Записей · '+ids.length+'. Восстановление доступно в архиве.','В архив',function(){deleteRows(kind,ids)});break;
    }
    case 'task-up':moveTask(el.getAttribute('data-id'),-1);break;
    case 'task-down':moveTask(el.getAttribute('data-id'),1);break;
    case 'cf-yes':{var cb2=confirmCb;confirmCb=null;closeModal('#mConfirm');if(cb2)cb2();break}
    case 'cf-no':confirmCb=null;closeModal('#mConfirm');break;
    case 'backup':{
      if(!isAdmin()||!online)break;
      var blob=new Blob([JSON.stringify({scope:'Все активные учебные записи группы, все подгруппы, без содержимого фотографий',db:{...db,homework:allHomework}},null,2)],{type:'application/json'});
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
    state.adminQ=e.target.value;state.adminLimit=20;clearSelected();updateAdminRows();
  }
});
document.addEventListener('change',function(e){
  var t=e.target,f=t.getAttribute?t.getAttribute('data-field'):null;if(!f)return;
  if(f==='term'){studyTerm=t.value;renderSession();return}
  if(f==='english'){LS.set('english_group',t.value);applyPersonal();refresh();return}
  if(f==='calendar-file'){loadCalendar(t.files?.[0]);t.value='';return}
  if(f==='log-day'){setLogDay(t.value);return}
  if(f==='log-pair'){logFilter.pair=t.value;renderLogItems();return}
  if(f==='task-sort'){state.taskSort=t.value;renderTasks();paintIcons()}
  else if(f==='subject-sort'){state.subjSort=t.value;renderSubjects();paintIcons()}
  else if(f==='material-subject'){state.matSubject=t.value;renderMaterials();paintIcons()}
  else if(f==='sel-row'){
    var kind=t.getAttribute('data-kind'),id=t.getAttribute('data-id');
    var set=kind==='schedule'?state.selSchedule:kind==='homework'?state.selHomework:state.selMaterials;
    if(t.checked)set.add(id);else set.delete(id);
    updateAdminRows();
  }
  else if(f==='sel-all'){
    var k2=t.getAttribute('data-kind');
    var all=$$('#adminBody [data-field="sel-row"]').filter(r=>r.dataset.kind===k2).map(r=>r.dataset.id);
    var s2=k2==='schedule'?state.selSchedule:k2==='homework'?state.selHomework:state.selMaterials;
    s2.clear();if(t.checked)all.forEach(function(id){s2.add(id)});
    updateAdminRows();
  }
});
$('#viewName').addEventListener('keydown',function(e){
  if(e.key!=='Enter')return;
  var n=e.target.value.trim();if(!n){toast('Введите название','err');return}
  state.views.push({name:n,q:state.taskQ,f:state.taskFilter,s:state.taskSort});LS.set('views',state.views);
  closeModal('#mView');renderTasks();paintIcons();toast('Вид сохранён','ok');
});
document.addEventListener('keydown',function(e){
  if(e.isComposing)return;
  if(me&&(e.ctrlKey||e.metaKey)&&e.code==='KeyK'&&!$('.sheet.on,.modal.on,.lightbox.on,.searchpane.on')){
    e.preventDefault();openSearch();return;
  }
  if($('#searchPane.on')){
    const input=$('#globalSearch');
    if(e.target===input&&e.key==='Enter'){
      e.preventDefault();$('#searchResults .result')?.click();return;
    }
    if(['ArrowDown','ArrowUp'].includes(e.key)&&(e.target===input||e.target.matches('#searchResults .result'))){
      const nodes=[input,...$$('#searchResults .result')],i=nodes.indexOf(e.target);
      e.preventDefault();nodes[clamp(i+(e.key==='ArrowDown'?1:-1),0,nodes.length-1)].focus();return;
    }
  }
  if(e.key==='Escape')closeTop();
  if(e.key==='Tab'){
    const panel=$('.lightbox.on')||$$('.modal.on').pop()||$('.sheet.on,.searchpane.on');
    if(panel){
      const nodes=$$('button:not(:disabled),[href],input:not(:disabled),select,textarea,summary,[tabindex="0"]',panel).filter(n=>n.getClientRects?.().length);
      const first=nodes[0],last=nodes[nodes.length-1];
      if(first&&(!panel.contains(e.target)||e.target===panel||e.target===(e.shiftKey?first:last))){
        e.preventDefault();(e.shiftKey?last:first).focus();
      }
    }
  }
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('.pair,.subj,.task,figure[data-act],.gh')){e.preventDefault();e.target.click()}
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
  $$('[data-act="admin-open"]').forEach(el=>el.classList.toggle('on',state.tab==='admin'));
  $('#barTitle').textContent='Полётный лист';
  $('#barSub').textContent=(me?.group||'МАИ')+(online?'':connecting?' · подключение…':' · офлайн');
  $$('[data-act="admin-open"]').forEach(el=>el.hidden=!canEdit());
  $('.sbhead b').textContent='Полётный лист';
  $('.sbhead span').textContent=me?.group||'МАИ';
  tgBack();
}
function closeTop(){
  if($('#lightbox').classList.contains('on'))return closeLightbox();
  if($('#searchPane').classList.contains('on'))return panelBack();
  const m=$$('.modal.on').pop();
  if(m){if(m.id==='mConfirm')confirmCb=null;if(m.id==='mEdit')return dismissEditor();closeModal('#'+m.id);return}
  if($('#sheet').classList.contains('on'))return panelBack();
  if(state.tab!=='schedule')go('schedule');
}
function applyTheme(){
  const light=document.documentElement.classList.contains('light'),bg=light?'#f7f7f5':'#101011';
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
  const dark=saved?saved==='dark':(inTg?tg.colorScheme==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches);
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
  const v=window.visualViewport,h=v?.height||tg?.viewportStableHeight||window.innerHeight;
  root.style.setProperty('--vh',h+'px');
  root.style.setProperty('--offset',((v&&v.offsetTop)||0)+'px');
  root.classList.toggle('typing',!!(document.activeElement?.matches('textarea,input:not([type="checkbox"])')&&
    (window.innerHeight-h>90||h<530)));
}
function attachTelegram(){
  if(tg)return;
  tg=window.Telegram?.WebApp;inTg=!!tg&&launch.mini;
  if(!inTg)tg=null;
  if(tg){
    try{tg.ready();tg.expand()}catch(e){}
    if(tg.BackButton){try{tg.BackButton.onClick(closeTop)}catch(e){}}
    if(tg.onEvent){
      ['viewportChanged','safeAreaChanged','contentSafeAreaChanged','fullscreenChanged'].forEach(n=>tg.onEvent(n,setViewport));
      tg.onEvent('themeChanged',initialTheme);
      tg.onEvent('activated',()=>{tick();synchronize()});
      tg.onEvent('fullscreenChanged',()=>{if(me&&state.tab==='profile')renderProfile()});
    }
  }
  setViewport();tgBack();
}
function mountTelegram(onSdkReady){
  attachTelegram();
  // Telegram UI features can come online later. Never block local data or sign-in.
  if(launch.mini&&!tg){
    const sdk=document.createElement('script');
    sdk.async=true;
    sdk.onload=()=>{attachTelegram();initialTheme();onSdkReady(tg?.initData)};
    if(nativeLaunch)signalReady(window);
    sdk.src='https://telegram.org/js/telegram-web-app.js?65';
    document.head.append(sdk);
  }
  window.addEventListener('resize',setViewport);
  window.matchMedia('(min-width:768px)').addEventListener?.('change',()=>{if(state.tab==='admin')renderAdmin()});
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
}
function tick(){
  if(document.hidden||!me)return;
  cleanDate();
  if(online){
    notifications.checkDelivery();
    if(state.tab==='admin'&&state.adminTab==='system'&&!$('.sheet.on,.modal.on,.searchpane.on'))adminHealth();
  }
  if(state.tab==='schedule'){
    const info=selectedDay();heroClock(info);renderBrief(info);
    renderDay(info);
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
  bindCalendar();bindMotion($('#sheet'),panelBack);paintIcons();
  const enter=$('#enter'), alternate=$('#codeOnly'), input=$('#entryCode');
  const invitation=$('#inviteMode'),label=$('#entryLabel'),kind=$('#entryKind');
  function codeHint(){
    const type=kind.value;
    const hint={device:'На подключённом телефоне открой «Профиль → Устройства и вход → Подключить устройство». Код действует 5 минут.',
      invite:'Возьми личный код у старосты. Приглашение действует 72 часа.',
      recovery:'Резервный код завершит все предыдущие сеансы и отменит старые коды.'};
    $('#gateIntro').textContent=hint[type];
    input.placeholder=label.textContent={device:'Код устройства',invite:'Код приглашения',recovery:'Резервный код'}[type];
    message.textContent='';input.value='';
    enter.textContent=type==='recovery'?'Завершить сеансы и войти':'Войти';
  }
  kind.onchange=codeHint;
  kind.hidden=$('#kindLabel').hidden=launch.mini;
  if(!launch.mini)codeHint();
  function codeField(shown){
    if(!shown)input.value='';
    input.hidden=label.hidden=!shown;
    if(proof){
      enter.textContent=shown?'Войти и привязать Telegram':'Войти через Telegram';
      invitation.textContent=shown?'Вернуться ко входу без кода':'У меня есть приглашение';
      $('#gateIntro').textContent=shown?'Код приглашения привяжет этот Telegram к профилю.':'Если Telegram привязан, код не нужен.';
    }
  }
  const useCode=()=>{
    // Without a verifiable Telegram launch, never borrow a web or linked user's session.
    proof='';LS.slot=null;LS.scope='temporary';
    alternate.hidden=invitation.hidden=true;codeField(true);
    $('#gateIntro').textContent='Вход до закрытия окна. Создай на телефоне новый код через «Профиль → Подключить устройство».';
    input.placeholder='Код устройства';enter.textContent='Войти по коду';
    message.textContent='';
  };
  function setupTelegramGate(){
    message.textContent='';
    input.placeholder='Код приглашения';
    codeField(false);
    invitation.hidden=alternate.hidden=!!LS.session;
    invitation.onclick=()=>{
      if(enter.disabled||LS.session)return;
      codeField(input.hidden);message.textContent='';
      if(!input.hidden)input.focus();
    };
    alternate.onclick=()=>{if(!enter.disabled&&!LS.session){useCode();input.focus()}};
  }
  if(proof)setupTelegramGate();
  else if(launch.mini){
    useCode();
    message.textContent='Данные Telegram не получены. Для входа без кода запусти приложение через меню бота.';
  }
  $('#openSite').onclick=e=>{
    if(tg?.openLink)try{tg.openLink('https://qulone.github.io/mzo-app/');e.preventDefault()}catch{}
  };
  $('#copyConnection').onclick=async()=>{
    try{await navigator.clipboard.writeText($('#connectionInfo').textContent);$('#copyConnection').textContent='Скопировано'}
    catch{$('#copyConnection').textContent='Выдели строку выше и скопируй'}
  };
  $('#switchLogin').onclick=()=>{
    if(me||syncing||!LS.session||!window.confirm('Сбросить сохранённый вход только в этом окне? Понадобится заново войти. Черновики останутся на устройстве.'))return;
    skipAutomaticLogin();LS.expire();location.reload();
  };
  $('#retry').onclick=()=>synchronize(true);
  async function login(code){
    if(enter.disabled||LS.session)return;
    if(!input.hidden&&!/^[a-f0-9]{32}$/.test(normalizeCode(code))){
      message.textContent='Вставь код целиком. В нём 32 знака без пробелов и дефисов.';return;
    }
    if(!launch.mini&&kind.value==='recovery'&&!confirm('Завершить все предыдущие сеансы и войти по резервному коду?'))return;
    enter.disabled=kind.disabled=true;invitation.disabled=true;alternate.disabled=true;input.disabled=true;
    resetConnection();message.textContent='Проверяем доступ…';
    try{
      if(desktop)await preferDesktopRoute();
      message.textContent=proof?'Подтверждаем Telegram…':'Проверяем код…';
      await LS.login(code,proof||null,!launch.mini?kind.value:proof&&code?'invite':'device');
      input.value='';form.hidden=true;alternate.hidden=invitation.hidden=true;message.textContent='Загружаем группу…';
      await synchronize(true);
    }catch(e){
      if(e.code==='INVITE_REQUIRED')codeField(true);
      message.textContent=(e.code==='REPLAY'||e.code==='TELEGRAM_INVALID')?
        'Закрой окно и запусти приложение заново из меню бота. Можно также взять новый код устройства в профиле на телефоне.':e.message;
      if(e.code==='NETWORK')connectionProblem(e);
      if(['NETWORK','RPC_TIMEOUT','RPC_UNAVAILABLE'].includes(e.code)){
        input.value='';
        if(proof){useCode()}
        message.textContent='Ответ на вход не получен. Заново открой бота или создай новый код на телефоне. Повторно запрос не отправляли.';
      }
    }finally{enter.disabled=kind.disabled=false;alternate.disabled=false;invitation.disabled=false;input.disabled=false}
  }
  form.onsubmit=e=>{e.preventDefault();login(input.hidden?'':input.value)};
  function restoreOrEnter(){
    if(LS.session){
      const cached=LS.cached();
      if(cached){connecting=true;applySnapshot(cached)}
      else {form.hidden=true;message.textContent='Проверяем доступ…';gate.classList.add('loading')}
      const connect=()=>synchronize(true)?.finally(()=>gate.classList.remove('loading'));
      if(desktop)preferDesktopRoute().then(connect,connect);
      else connect();
    }else if(wantAutomaticLogin())login('');
  }
  mountTelegram(raw=>{
    // A native client may restore launch data via the SDK after the shell appears.
    // Never switch accounts or change modes while somebody is entering a code.
    if(!nativeLaunch||!raw||launch.proof||proof||LS.session||enter.disabled||input.value||input===document.activeElement)return;
    const context=launchContext('',raw);
    if(!context.proof)return;
    proof=context.proof;
    const edit=LS.onEdit;
    LS=new FlightStore(context.scope,()=>{storageOK=false});
    LS.onEdit=edit;
    setupTelegramGate();restoreOrEnter();
  });
  initialTheme();restoreOrEnter();
  $('#editBody').addEventListener('input',()=>{editing=true;setGroupField();$('#formError').hidden=true});
  document.addEventListener('input',e=>{
    if(e.target.dataset.field==='roster'){
      state.rosterQ=e.target.value;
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
    if(LS.session&&e.key?.startsWith(LS.prefix+'draft:')){
      LS.reloadDrafts();
      if(me){
        applyPersonal();syncBanner();
        if(document.activeElement?.matches('input,textarea,select'))pendingSync=true;
        else refresh();
      }
    }
    if(LS.slot&&!LS.volatile&&LS.session&&(e.key===LS.slot||e.key===null)&&read(LS.slot)?.token!==LS.session.token){
      skipAutomaticLogin();document.body.classList.add('locked');location.reload();
    }
  });
  window.addEventListener('online',()=>{nextRetry=0;synchronize()});
  window.addEventListener('offline',offline);
  window.addEventListener('focus',()=>{if(!online&&!document.hidden&&LS.session&&!syncing&&Date.now()>=nextRetry)synchronize()});
  setInterval(()=>{if(!document.hidden&&LS.session)synchronize()},refreshInterval);
  setInterval(tick,30000);
}
try{init()}catch(err){
  $('#gateMessage').textContent='Ошибка запуска. Обнови страницу или открой приложение в другом браузере.';
  console.error('Не удалось запустить приложение');
}


if('serviceWorker' in navigator && location.protocol==='https:'){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
    if(LS.session)notice('Офлайн-запуск недоступен. Не закрывай приложение без интернета.');
  });
}
