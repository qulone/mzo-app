// Pure calendar and personal-planning rules. Dates and times are Moscow-local ISO strings.
export const teacherStates=Object.freeze({
  unknown:'Пока нет подтверждения',confirmed:'Преподаватель подтвердил',late:'Преподаватель задерживается',
  here:'Преподаватель на месте',absent:'Преподавателя не будет',cancelled:'Пара отменена'
});
export const stages=Object.freeze({active:'В работе',ready:'Сделал',sent:'Отправил',accepted:'Зачли'});
export const livePair=r=>r.teacher_status!=='cancelled';
export const lecture=r=>livePair(r)&&['ЛК','Лекция'].includes(r.type);
export const byStart=(a,b)=>(a.date+a.time_start).localeCompare(b.date+b.time_start);
export const normalize=s=>String(s||'').trim().toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ');
export function myGroup(row,chosen){
  return !chosen||!row.subgroup||normalize(row.subgroup)===normalize(chosen);
}
export function mainPair(pairs,date,now){
  return pairs.filter(r=>livePair(r)&&(r.date>date||r.date===date&&r.time_end>now)).sort(byStart)[0];
}
export function stageOf(key,done){
  return Object.prototype.hasOwnProperty.call(stages,key)?key:done?'accepted':'active';
}
export function parseDebt(value){
  if(!value)return null;
  try{
    const x=JSON.parse(value);
    if(typeof x?.text!=='string'||!x.text.trim()||typeof x.date!=='string')return null;
    if(x.date && (!/^20\d\d-\d\d-\d\d$/.test(x.date)||new Date(x.date).toISOString().slice(0,10)!==x.date))return null;
    return {text:x.text,date:x.date};
  }catch{return null}
}
export function fileChanges(rows,existing,today){
  const fresh=[], conflicts=[];
  for(const row of rows.filter(x=>x.date>=today).sort(byStart)){
    const overlap=[...existing,...fresh].filter(s=>s.date===row.date&&s.time_start<row.time_end&&s.time_end>row.time_start);
    if(overlap.some(s=>['subject','type','time_start','time_end','room','teacher'].every(k=>normalize(s[k])===normalize(row[k]))))continue;
    (overlap.length?conflicts:fresh).push(row);
  }
  return {fresh,conflicts};
}
export function changeNotes(before,after,day,allow){
  const old=new Map(before.map(r=>[r.id,r]));
  const notes=[];
  for(const r of after){
    const was=old.get(r.id);
    if(!was||r.date<day||!allow(r))continue;
    const differences=[];
    if(was.room!==r.room)differences.push((was.room||'без аудитории')+' → '+(r.room||'уточняется'));
    if(was.date!==r.date||was.time_start!==r.time_start)differences.push('перенос на '+r.date+' в '+r.time_start);
    if(was.teacher_status!==r.teacher_status)differences.push(teacherStates[r.teacher_status]||teacherStates.unknown);
    if(was.plan!==r.plan||was.questions!==r.questions)differences.push('обновлена подготовка');
    if(differences.length)notes.push(r.subject+' · '+differences.join(' · '));
  }
  return notes;
}

// Import only dated rows from an explicit group table. Ignore no columns silently.
export const tableHeader='Группа;Дата;Начало;Конец;Предмет;Тип;Аудитория;Преподаватель';
function cells(line,sep){
  const values=[];
  let quoted=false,closed=false,value='';
  for(let i=0;i<line.length;i++){
    const c=line[i];
    if(quoted){
      if(c!=='"')value+=c;
      else if(line[i+1]==='"'){value+='"';i++}
      else {quoted=false;closed=true}
    }else if(c===sep){values.push(value.trim());value='';closed=false}
    else if(c==='"'&&!value&&!closed)quoted=true;
    else if(c==='"'||closed)throw Error('TABLE');
    else value+=c;
  }
  if(quoted)throw Error('TABLE');
  values.push(value.trim());
  if(values.length!==8||values.some(s=>/[<>\u0000-\u001f\ufffd]/.test(s)))throw Error('TABLE');
  return values;
}
export function parseGroupTable(text,code){
  const lines=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/).filter(s=>s.trim());
  if(lines.length>1201)throw Error('SIZE');
  if(lines.length<2)throw Error('TABLE');
  const header=lines.shift();
  const sep=[';','\t',','].find(char=>header.includes(char));
  if(!sep||normalize(cells(header,sep).join(';'))!==normalize(tableHeader))throw Error('TABLE');
  const clock=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  return lines.map(line=>{
    const [group,d,from,to,subject,type,room,teacher]=cells(line,sep);
    if(!group||normalize(group)!==normalize(code))throw Error('GROUP');
    const date=d.replace(/^(\d\d)\.(\d\d)\.(20\d\d)$/,'$3-$2-$1');
    const time_start=from.replace(/^(\d):/,'0$1:'),time_end=to.replace(/^(\d):/,'0$1:');
    if(!/^20\d\d-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||
      !clock(time_start)||!clock(time_end)||time_start>=time_end||!subject||subject.length>180||room.length>450||teacher.length>450||
      !['ЛК','ЛР','ПЗ','Экзамен','Зачёт','Консультация','Коллоквиум','Доп. ПЗ','Пересдача'].includes(type))throw Error('TABLE');
    return {date,time_start,time_end,subject,type,room,teacher};
  });
}
export function filePairId(group,row){
  return 'file_'+group+'_'+row.date+'_'+row.time_start.replace(':','');
}

// Adjacent slots are allowed. A shared class occupies the whole group.
export function overlaps(a,b){
  return livePair(a)&&livePair(b)&&a.date===b.date&&a.time_start<b.time_end&&b.time_start<a.time_end&&
    (!normalize(a.subgroup)||!normalize(b.subgroup)||normalize(a.subgroup)===normalize(b.subgroup));
}
export function calendarPreview(rows,existing,today,time='00:00'){
  const fresh=[],conflicts=[],past=[],same=[],moved=[],parallel=[],missing=[];
  const identical=(a,b)=>['date','time_start','time_end','type','subject','room','teacher','subgroup'].every(k=>normalize(a[k])===normalize(b[k]));
  const relevant=rows.filter(r=>r.date>today||r.date===today&&r.time_end>time).sort(byStart);
  const candidates=[];
  for(const r of rows)if(r.date<today||r.date===today&&r.time_end<=time)past.push(r);
  for(const r of relevant){
    if(existing.some(x=>identical(x,r))||candidates.some(x=>identical(x,r)))same.push(r);
    else candidates.push(r);
  }
  for(const r of candidates){
    const hits=existing.filter(p=>overlaps(r,p));
    if(hits.length){
      conflicts.push({row:r,hits});
      continue;
    }
    const others=candidates.filter(p=>p!==r&&overlaps(r,p));
    if(others.length){
      parallel.push(r);
      continue;
    }
    const previous=existing.filter(x=>livePair(x)&&x.date===r.date&&x.time_start!==r.time_start&&
      normalize(x.subject)===normalize(r.subject)&&normalize(x.type)===normalize(r.type)&&
      normalize(x.subgroup)===normalize(r.subgroup)&&!relevant.some(y=>identical(x,y)));
    if(previous.length)moved.push({row:r,hits:previous});
    else fresh.push(r);
  }
  const days=new Set(relevant.map(r=>r.date));
  for(const r of existing)if(livePair(r)&&days.has(r.date)&&(r.date>today||r.time_end>time)&&!relevant.some(x=>identical(r,x)))missing.push(r);
  return {fresh,conflicts,past,same,moved,parallel,missing};
}
