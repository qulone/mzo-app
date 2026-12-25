// MAI publishes a date -> slot -> subject map. Never import external links, IDs or HTML.
export const maxBytes = 3 * 1024 * 1024;
function check(ok, reason='FORMAT') { if (!ok) throw Error(reason) }
function obj(o) { check(o && typeof o==='object' && !Array.isArray(o)); return o }

export async function readFeed(response) {
  check(Number(response.headers.get('content-length')) <= maxBytes,'SIZE');
  const chunks=[];
  let size=0;
  for await (const chunk of response.body) {
    size+=chunk.length;
    check(size<=maxBytes,'SIZE');
    chunks.push(chunk);
  }
  return new Blob(chunks).text();
}
function clean(s, n=180) {
  check(typeof s==='string' && !/[<>\u0000-\u0008\u000e-\u001f\ufffd]/.test(s));
  const result=s.replace(/\s+/g,' ').trim();
  check(result.length<=n);
  return result;
}
function entries(field) {
  if (field==null || field==='') return [];
  return Array.isArray(field) ? field : Object.values(obj(field));
}
function join(field) {
  return clean([...new Set(entries(field).filter(Boolean).map(s=>clean(s)).filter(Boolean))].sort().join(', '),450);
}
function time(s) {
  check(typeof s==='string' && /^([01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(s));
  return s.slice(0,5);
}
function day(s) {
  const match=/^(\d\d)\.(\d\d)\.(20\d\d)$/.exec(s);
  check(match);
  const iso=[match[3],match[2],match[1]].join('-');
  check(Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().slice(0,10)===iso);
  return iso;
}
const names=new Map([['ЛЕК','ЛК'],['ЭКЗ','Экзамен'],['ЭКЗАМЕН','Экзамен'],['ЗАЧ','Зачёт'],
  ['ЗАЧЕТ','Зачёт'],['ЗАЧЁТ','Зачёт'],['КОНС','Консультация']]);
export function parseMai(raw, code) {
  check(typeof raw==='string' && raw.length<=maxBytes,'SIZE');
  let feed;
  try { feed=JSON.parse(raw.replace(/^\uFEFF/,'')) } catch { throw Error('FORMAT') }
  check(typeof obj(feed).group==='string' && feed.group.trim().toUpperCase()===code,'GROUP');
  const rows=[];
  for(const [key,value] of Object.entries(feed)) {
    if(key==='group') continue;
    const date=day(key);
    const pairs=obj(value).pairs;
    if(Array.isArray(pairs) && !pairs.length) continue;
    for(const slot of Object.values(obj(pairs))) {
      for(const [title,values] of Object.entries(obj(slot))) {
        const subject=clean(title), item=obj(values);
        const time_start=time(item.time_start), time_end=time(item.time_end);
        check(subject && time_start<time_end);
        const kinds=Object.keys(obj(item.type)).map(k=>clean(k,40)).filter(Boolean);
        check(kinds.length>0 && kinds.length<=5);
        for(const kind of kinds) {
          const type=names.get(kind.toUpperCase().replace(/\.$/,'')) || kind;
          rows.push({date,time_start,time_end,subject,type,teacher:join(item.lector),room:join(item.room)});
          check(rows.length<=1200,'SIZE');
        }
      }
    }
  }
  check(rows.length,'EMPTY');
  return rows.sort((a,b)=>(a.date+a.time_start).localeCompare(b.date+b.time_start));
}

// Only calendars bound to the requested group are accepted as input.
const unescapeICS = s=>s.replace(/\\([nN,;\\])/g,(_,x)=>/n/i.test(x)?' ':x);
function asTime(raw) {
  check(/^\d{8}T\d{4}00$/.test(raw));
  return {date:day(raw.slice(6,8)+'.'+raw.slice(4,6)+'.'+raw.slice(0,4)),
    time:time(raw.slice(9,11)+':'+raw.slice(11,13))};
}
function events(text) {
  check(typeof text==='string' && text.length<=maxBytes,'SIZE');
  const flat=text.replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'').replace(/\r/g,'').trim();
  check(flat.startsWith('BEGIN:VCALENDAR\n')&&flat.endsWith('\nEND:VCALENDAR'));
  const [header,...parts]=flat.split('\nBEGIN:VEVENT\n');
  check(parts.length>0&&parts.length<=1200,'EMPTY');
  const items=parts.map(part=>{
    check(part.includes('\nEND:VEVENT'));
    const o=new Map();
    for(const line of part.split('\nEND:VEVENT')[0].split('\nBEGIN:VALARM')[0].split('\n')){
      const k=line.indexOf(':');
      if(k>0) o.set(line.slice(0,k),line.slice(k+1));
    }
    return o;
  });
  return {header,items};
}
export function parseCalendar(text,code) {
  const {header,items}=events(text);
  check(header.split('\n').includes('X-WR-CALNAME:Расписание '+code),'GROUP');
  const rows=[];
  for(const item of items) {
    if(item.get('STATUS')==='CANCELLED')continue;
    check(!item.has('RRULE'));
    const a=asTime(item.get('DTSTART;TZID=Europe/Moscow')),b=asTime(item.get('DTEND;TZID=Europe/Moscow'));
    const title=/^\[([^\]]+)\]\s*(.+)$/.exec(item.get('SUMMARY')||'');
    check(a.date===b.date && a.time<b.time && title);
    const kind=clean(title[1],40),subject=clean(unescapeICS(title[2]));
    const teaching=(item.get('DESCRIPTION')||'').split('\\n').find(x=>x.startsWith('Преподаватель:'));
    const teacher=clean(unescapeICS((teaching||'').replace(/^Преподаватель:\s*/,'')),450);
    const room=clean(unescapeICS(item.get('LOCATION')||''),450);
    check(kind&&subject);
    rows.push({date:a.date,time_start:a.time,time_end:b.time,subject,type:names.get(kind.toUpperCase())||kind,teacher,room});
  }
  check(rows.length,'EMPTY');
  return rows;
}
const minute=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
const norm=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[,;\s]+/g,' ').trim();
const same=(a,b)=>a.date===b.date&&a.type===b.type&&norm(a.subject)===norm(b.subject)&&norm(a.room)===norm(b.room);
export function mergeRows(rows) {
  const result=[];
  const seen=new Set();
  for(const item of rows.slice().sort((a,b)=>(a.date+a.time_start).localeCompare(b.date+b.time_start))){
    const key=JSON.stringify(item);
    if(seen.has(key))continue;
    seen.add(key);
    // The examination is often represented as two adjacent 90-minute slots.
    const prev=item.type==='Экзамен' && result.find(p=>same(p,item)&&p.teacher===item.teacher&&
      minute(item.time_start)-minute(p.time_end)===15 && minute(p.time_end)-minute(p.time_start)===90 &&
      minute(item.time_end)-minute(item.time_start)===90);
    if(prev) prev.time_end=item.time_end;
    else result.push({...item});
  }
  return result;
}
// Department 406 groups some classes together. Only compare matching individual
// slots, never guess which room belongs to which teacher in a combined entry.
export function compare406(text,rows) {
  const {header,items}=events(text);
  check(header.includes('PRODID:-//MAI-dep406//'));
  const matches=[];
  for(const item of items){
    if(item.get('STATUS')==='CANCELLED')continue;
    const match=/^\[([^\]]+) \d+п\.\]\s*(.*?)\s+\([^()]*\)$/.exec(item.get('SUMMARY')||'');
    const duration=/^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(item.get('DURATION')||'');
    if(!match||!duration||!item.has('DTSTART;TZID=Europe/Moscow'))continue;
    const a=asTime(item.get('DTSTART;TZID=Europe/Moscow'));
    const end=minute(a.time)+Number(duration[1]||0)*60+Number(duration[2]||0);
    matches.push({date:a.date,time_start:a.time,end,subject:unescapeICS(match[2]),type:match[1],room:unescapeICS(item.get('LOCATION')||'')});
  }
  return rows.map(r=>({...r,checked:matches.some(x=>same(x,r)&&x.time_start===r.time_start&&x.end===minute(r.time_end))}));
}
