// All inputs are ISO dates and local HH:MM campus times, independent of the device zone.
export function deadlineInfo(item,today,closed=false){
  const days=item.deadline?Math.round((Date.parse(item.deadline)-Date.parse(today))/86400000):null;
  const past=days!==null&&days<0;
  const group=days===null?'Без срока':past?'Срок прошёл':days===0?'Сегодня':days<=7?'На неделе':'Позже';
  return {days,past,group,hot:!closed&&!past&&(!!item.urgent||days!==null&&days<=3)};
}
export function orderedIds(order,all,visible){
  const ids=[...new Set([...order,...all])],changes=new Set(visible);
  let i=0;
  return ids.map(id=>changes.has(id)?visible[i++]:id);
}
export function campusDay(rows,chosen,today,now,coverage={}){
  const onDay=rows.filter(r=>r.date===chosen),live=onDay.filter(r=>r.teacher_status!=='cancelled');
  const current=chosen===today&&live.find(r=>r.time_start<=now&&now<r.time_end);
  const later=live.find(r=>chosen!==today||r.time_start>now);
  const target=current||later||(chosen>=today?rows.find(r=>r.date>chosen&&r.teacher_status!=='cancelled'):null);
  const known=coverage.from&&coverage.through&&coverage.from<=chosen&&chosen<=coverage.through;
  const past=onDay.filter(r=>r.teacher_status!=='cancelled'&&(r.date<today||r.date===today&&r.time_end<=now)&&r!==target);
  const kind=current?'live':!live.length?onDay.length?'cancelled':coverage.stale?'stale':known?'free':'unknown':
    chosen!==today?'other':!later?'ended':past.length?'break':'upcoming';
  return {kind,target,current,past,live,onDay,stale:!!coverage.stale};
}
export function termOf(date){
  const year=Number(date.slice(0,4)),month=Number(date.slice(5,7));
  return (year-(month===1?1:0))+(month>=2&&month<=7?'-spring':'-autumn');
}
export function termName(term){
  const [year,part]=term.split('-');
  return part==='spring'?'Весна '+year:'Осень '+year+' · январь '+(+year+1);
}
export function coursePassed(marks,id,term){
  return marks.has(term+':'+id)||(term==='2026-autumn'&&marks.has(id));
}
export function recordSource(row){
  return ({lk:'ЛК МАИ · вручную',mai:'МАИ',maisch:'MAI Schedule',file:'Импорт из файла'})[row?.origin]||'Источник не указан';
}
const aliases=new Map([['матан','математический анализ'],['линал','линейная алгебра'],['англ','иностранный язык'],['ит','информационные технологии'],['физра','физическая культура']]);
export const compact=s=>String(s??'').toLowerCase().replace(/ё/g,'е').replace(/[\s–—-]+/g,' ').trim();
export const searchTerm=s=>aliases.get(compact(s))||compact(s);
export function searchEntry(title,fields,query){
  const label=String(title||'').trim();
  const values=[...new Map(fields.filter(Boolean).flatMap(v=>String(v).split(' · ')).map(v=>[compact(v),v.trim()])).entries()]
    .filter(([k])=>k&&k!==compact(label));
  const q=searchTerm(query),matches=v=>v.includes(q)||v.replaceAll(' ','').includes(q.replaceAll(' ',''));
  const detail=values.find(([k])=>matches(k));
  if(!matches(compact(label))&&!detail&&!matches([compact(label),...values.map(([k])=>k)].join(' ')))return null;
  let excerpt=detail?.[1]||values.slice(0,3).map(([,v])=>v).join(' · ');
  const start=Math.max(0,compact(excerpt).indexOf(q)-26);
  return {t:label,s:(start?'…':'')+excerpt.slice(start,start+115)};
}
export function highlightMatch(text,query,esc){
  const q=searchTerm(query);
  if(!q)return esc(text);
  const pattern=q.split(' ').map(v=>v.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&').replaceAll('е','[её]')).join('[\\s–—-]*');
  const match=String(text).match(new RegExp(pattern,'iu'));
  return !match?esc(text):esc(text.slice(0,match.index))+'<mark>'+esc(match[0])+'</mark>'+esc(text.slice(match.index+match[0].length));
}

// Let every section surface in the overview, even after a semester import.
export function searchPage(results,filter='',limit=40){
  const sections=new Map();
  for(const item of results){
    if(!sections.has(item.k))sections.set(item.k,[]);
    sections.get(item.k).push(item);
  }
  const scope=sections.has(filter)?filter:'';
  const mixed=!scope&&sections.size>1;
  const rows=scope?sections.get(scope):results;
  const visible=mixed?[...sections.values()].flatMap(list=>list.slice(0,3)):rows.slice(0,limit);
  return {scope,mixed,visible,more:mixed?0:rows.length-visible.length,
    counts:Array.from(sections,([label,items])=>[label,items.length])};
}
