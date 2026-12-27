import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarPreview,overlaps,tableHeader,parseGroupTable} from '../daily.js';

const date='2027-01-19';
const lesson={subject:'Иностранный язык',type:'ПЗ',date,time_start:'09:00',time_end:'10:30',room:'А-1',teacher:'Петров'};
const second={...lesson,room:'А-2',teacher:'Иванов'};
test('no automatic winner for simultaneous lessons, distinct subgroups are allowed',()=>{
  let result=calendarPreview([lesson,second],[],date);
  assert.equal(result.fresh.length,0);
  assert.equal(result.parallel.length,2);
  const a={...lesson,subgroup:'А'},b={...second,subgroup:'Б'};
  assert.deepEqual(calendarPreview([a,b],[],date).fresh,[a,b]);
  assert.ok(overlaps(a,{...b,subgroup:' а '}));
  assert.ok(overlaps(a,lesson));
  assert.ok(!overlaps(a,{...lesson,teacher_status:'cancelled'}));
  assert.ok(!overlaps(a,{...lesson,time_start:'10:30',time_end:'12:00'}));
});
test('compare without replacing stored rows, including changed, past and missing entries',()=>{
  const move={...lesson,time_start:'12:15',time_end:'13:45'};
  const r=calendarPreview([move],[lesson],date);
  assert.deepEqual(r.moved,[{row:move,hits:[lesson]}]);
  assert.deepEqual(r.missing,[lesson]);
  assert.deepEqual(r.fresh,[]);
  assert.deepEqual(calendarPreview([lesson],[lesson],date).same,[lesson]);
  assert.deepEqual(calendarPreview([lesson],[second],date).conflicts,[{row:lesson,hits:[second]}]);
  assert.deepEqual(calendarPreview([lesson],[],date,'10:30').past,[lesson]);
  assert.deepEqual(calendarPreview([lesson,lesson],[],date).fresh,[lesson]);
});
test('retake is a dated event, not an ordinary class',()=>{
  const rows=parseGroupTable(tableHeader+'\nA;19.01.2027;9:00;10:30;Алгебра;Пересдача;А-1;', 'A');
  assert.equal(rows[0].type,'Пересдача');
});
