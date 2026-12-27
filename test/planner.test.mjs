import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campusDay,deadlineInfo,orderedIds,termOf,coursePassed,recordSource,searchEntry,highlightMatch,searchPage} from '../planner.js';
import {readFileSync} from 'node:fs';

const date='2026-12-31',pair={date,time_start:'09:00',time_end:'10:30'},later={...pair,time_start:'12:00',time_end:'13:30'},next={...pair,date:'2027-01-02'};
const day=(rows,time,report)=>campusDay(rows,date,date,time,report);
test('day states, cancellation and next date cross midnight and the year boundary',()=>{
  assert.equal(day([pair,later],'08:01').kind,'upcoming');
  assert.equal(day([pair,later],'09:01').kind,'live');
  assert.equal(day([pair,later],'10:30').kind,'break');
  assert.equal(day([pair,next],'10:30').kind,'ended');
  assert.equal(day([pair,next],'10:30').target,next);
  assert.equal(day([{...pair,teacher_status:'cancelled'}],'09:10').kind,'cancelled');
  assert.equal(day([next],'08:00').kind,'unknown');
  assert.equal(day([next],'08:00',{from:date,through:next.date}).kind,'free');
  assert.equal(day([next],'08:00',{stale:true}).kind,'stale');
  assert.equal(recordSource(pair),'Источник не указан');
});
test('past urgency never inflates the badge. Current work, future and missing deadlines remain distinct',()=>{
  assert.deepEqual(deadlineInfo({deadline:date,urgent:true},'2027-01-01'),{days:-1,past:true,group:'Срок прошёл',hot:false});
  assert.equal(deadlineInfo({deadline:date},date).hot,true);
  assert.equal(deadlineInfo({deadline:date},date,true).hot,false);
  assert.equal(deadlineInfo({deadline:next.date},date).group,'На неделе');
  assert.equal(deadlineInfo({},date).group,'Без срока');
  assert.equal(deadlineInfo({deadline:'2027-02-01'},date).group,'Позже');
});
test('filtered personal order changes visible positions only',()=>{
  assert.deepEqual(orderedIds(['A','B','C','D'],['A','B','C','D','E'],['D','B']),['A','D','C','B','E']);
});
test('winter marks stay with their original semester',()=>{
  assert.equal(termOf('2027-01-15'),'2026-autumn');
  assert.equal(termOf('2027-02-08'),'2027-spring');
  assert.ok(coursePassed(new Set(['it']),'it','2026-autumn'));
  assert.ok(!coursePassed(new Set(['it']),'it','2027-spring'));
});
test('search matches aliases, room and spelling without echoing titles or teachers',()=>{
  const parts=['Линейная алгебра','Соколова А. В.','Соколова А. В.',''];
  assert.equal(searchEntry(parts[0],parts,'линал').s,parts[1]);
  assert.ok(searchEntry('Матан',['Г-316'],'г316'));
  assert.equal(highlightMatch('Зачёт','зачет',x=>x),'<mark>Зачёт</mark>');
  assert.ok(searchEntry('Линейная алгебра',parts,'линейная   алгебра'));
});
test('static DOM identifiers are unique',()=>{
  const ids=[...readFileSync(new URL('../index.html',import.meta.url),'utf8').matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
});

test('a whole semester never buries matching tasks or files, and filters keep paging',()=>{
  const results=Array.from({length:85},(_,i)=>({k:'Пары',i}));
  const task={k:'Задания'},file={k:'Материалы'};
  results.push(task,file);
  const all=searchPage(results);
  assert.deepEqual(all.visible,[...results.slice(0,3),task,file]);
  assert.equal(all.counts[0][1],85);
  assert.equal(searchPage(results,'Пары').more,45);
  assert.equal(searchPage(results,'Пары',80).more,5);
  assert.deepEqual(searchPage(results,'Задания').visible,[task]);
  assert.deepEqual(searchPage([file],'Задания').visible,[file]);
  assert.equal(searchPage([]).more,0);
});
