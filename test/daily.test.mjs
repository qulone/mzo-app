import test from 'node:test';
import assert from 'node:assert/strict';
import {myGroup,mainPair,lecture,changeNotes,fileChanges,stageOf,parseDebt,parseGroupTable,tableHeader,filePairId} from '../daily.js';
import {parseCalendar,mergeRows,parseMai,compare406} from '../supabase/functions/mai-timetable/parse.mjs';

const code='М3О-000БВ-26';
const first={date:'2027-02-08',time_start:'09:00',time_end:'10:30',subject:'Алгебра',type:'ЛК',room:'А-101',teacher:'А. А.'};
const next={...first,time_start:'10:45',time_end:'12:15'};
const ics=(group=code)=>[
  'BEGIN:VCALENDAR','X-WR-CALNAME:Расписание '+group,'BEGIN:VEVENT',
  'DTSTART;TZID=Europe/Moscow:20270208T090000','DTEND;TZID=Europe/Moscow:20270208T103000',
  'SUMMARY:[ЛК] Алге',' бра','LOCATION:А-101','DESCRIPTION:Преподаватель: А. А.\\nТип занятия: ЛК',
  'BEGIN:VALARM','DESCRIPTION:Ignored','END:VALARM','END:VEVENT','END:VCALENDAR'
].join('\r\n');
test('calendar checks group, timezone, dates and supported event format',()=>{
  assert.deepEqual(parseCalendar(ics(),code),[first]);
  assert.throws(()=>parseCalendar(ics('М1О-123'),code),/GROUP/);
  assert.throws(()=>parseCalendar(ics().replace('Moscow','Paris'),code),/FORMAT/);
  assert.throws(()=>parseCalendar(ics().replaceAll('20270208','20270230'),code),/FORMAT/);
  assert.throws(()=>parseCalendar(ics().replace('END:VEVENT',''),code),/FORMAT/);
  assert.throws(()=>parseCalendar(ics().replace('BEGIN:VEVENT','BEGIN:VEVENT\nSTATUS:CANCELLED'),code),/EMPTY/);
});
test('department matches only the same time, subject, type and room',()=>{
  const text=ics().replace(/^X-WR-CALNAME:.+$/m,'PRODID:-//MAI-dep406//TEST')
    .replace('DTEND;TZID=Europe/Moscow:20270208T103000','DURATION:PT1H30M')
    .replace('SUMMARY:[ЛК] Алге\r\n бра','SUMMARY:[ЛК 1п.]Алгебра (А. А.)');
  assert.deepEqual(compare406(text,[first,next,{...first,room:'Б-404'},{...first,type:'ПЗ'}]).map(x=>x.checked),[true,false,false,false]);
});
test('coalesce adjacent exam slots, preserve labs, parallel subgroups and different rooms',()=>{
  const a={...first,type:'Экзамен'},b={...next,type:'Экзамен'};
  assert.deepEqual(mergeRows([b,a,a]),[{...a,time_end:'12:15'}]);
  assert.equal(mergeRows([first,next]).length,2);
  assert.equal(mergeRows([a,{...b,room:'А-205'}]).length,2);
  assert.equal(mergeRows([a,{...a,teacher:'Другой'}]).length,2);
});
test('MAI map import validates ownership, preserves time and ignores links',()=>{
  const item={time_start:'09:00:00',time_end:'10:30:00',room:{1:'А-101'},lector:{1:'А. А.'},type:{ЛК:1},lms:'ignored'};
  const feed=JSON.stringify({group:code,'08.02.2027':{pairs:{1:{Алгебра:item}}}});
  assert.deepEqual(parseMai(feed,code),[first]);
  assert.throws(()=>parseMai(feed,'М1О-000'),/GROUP/);
  assert.throws(()=>parseMai(feed.replace('10:30','08:00'),code),/FORMAT/);
  assert.throws(()=>parseMai(feed.replace('Алгебра','<script>'),code),/FORMAT/);
});
test('focus leaves cancelled and finished classes out, and looks ahead past a day off',()=>{
  assert.equal(mainPair([next,first],first.date,'09:30'),first);
  assert.equal(mainPair([next,first],first.date,'10:30'),next);
  assert.equal(mainPair([{...first,teacher_status:'cancelled'},next],first.date,'08:00'),next);
  assert.equal(mainPair([first],'2027-02-06','21:00'),first);
  assert.equal(mainPair([first],first.date,'12:00'),undefined);
  assert.ok(lecture(first));assert.ok(!lecture({...first,type:'ЛР'}));assert.ok(!lecture({...first,teacher_status:'cancelled'}));
});
test('optional English filter keeps shared and unassigned classes',()=>{
  assert.ok(myGroup(first,'Иванова'));assert.ok(myGroup({subgroup:'Иванова'},''));
  assert.ok(myGroup({subgroup:'Иванова'},' иванова '));assert.ok(!myGroup({subgroup:'Б'},'А'));
});
test('an import avoids overlaps and old entries and keeps local copies',()=>{
  const conflict={...first,room:'Б-200'},prev={...first,date:'2027-02-07'};
  assert.deepEqual(fileChanges([next,first,prev,conflict,next],[first],first.date),{fresh:[next],conflicts:[conflict]});
});
test('personal status takes precedence over old completion flag and bad drafts are ignored',()=>{
  assert.equal(stageOf('',true),'accepted');assert.equal(stageOf('ready',true),'ready');
  assert.equal(stageOf('sent',false),'sent');assert.equal(stageOf('constructor',false),'active');
  assert.equal(parseDebt('{}'),null);assert.equal(parseDebt('{"text":"x","date":"2027-02-30"}'),null);
  const x={text:'Защитить работу',date:''};assert.deepEqual(parseDebt(JSON.stringify(x)),x);
});
test('notifications target changed visible future classes, never a first import',()=>{
  const changed={...first,id:'z',room:'Б-404'};
  const original={...first,id:'z'};
  assert.equal(changeNotes([], [changed],first.date,()=>true).length,0);
  assert.equal(changeNotes([original],[changed],first.date,()=>false).length,0);
  assert.match(changeNotes([original],[changed],first.date,()=>true)[0],/А-101 → Б-404/);
});
test('dated group tables accept spreadsheets with empty teacher fields and quoted names',()=>{
  const text='\ufeff'+tableHeader+'\r\n'+code+';08.02.2027;9:00;10:30;Алгебра;ЛК;А-101;А. А.\r\n';
  for(const sep of [';','\t',','])assert.deepEqual(parseGroupTable(text.replaceAll(';',sep),code),[first]);
  assert.equal(parseGroupTable(text.replace('А. А.',''),code)[0].teacher,'');
  assert.equal(parseGroupTable(text.replace('Алгебра','"Язык; ""проект"""'),code)[0].subject,'Язык; "проект"');
  assert.equal(filePairId('a',first),filePairId('a',{...first,room:'B'}));
  assert.notEqual(filePairId('a',first),filePairId('b',first));
  assert.notEqual(filePairId('a',first),filePairId('a',next));
});
test('a malformed or mixed group table fails before the preview',()=>{
  const header=tableHeader+'\n', line=code+';2027-02-08;09:00;10:30;Алгебра;ЛК;А-101;';
  for(const invalid of ['09:00','ЛК','Алгебра','2027-02-08','А-101;']){
    assert.throws(()=>parseGroupTable(header+line.replace(invalid,''),code),/TABLE/);
  }
  for(const invalid of ['2027-02-30','14:45','<test>','"открыто']){
    const field=invalid.startsWith('2')?'2027-02-08':invalid.startsWith('1')?'09:00':'Алгебра';
    assert.throws(()=>parseGroupTable(header+line.replace(field,invalid),code),/TABLE/);
  }
  assert.throws(()=>parseGroupTable(header+line+'\n'+line.replace(code,'other'),code),/GROUP/);
});
