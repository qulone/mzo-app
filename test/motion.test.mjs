import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindMotion, cascade, moveTab} from '../motion.js';

test('motion respects the system preference and interrupts old animations',()=>{
  let reduce=true,started=0,cancelled=0;
  globalThis.window={matchMedia:()=>({matches:reduce})};
  const items=Array.from({length:10},()=>({animate(){started++;return {cancel(){cancelled++}}}}));
  cascade(items);assert.equal(started,0);
  reduce=false;cascade(items);assert.equal(started,7);
  cascade(items);assert.equal(started,14);assert.equal(cancelled,7);
  assert.doesNotThrow(()=>cascade([{}, {animate(){throw Error('unsupported WebView')}}]));
});
test('downward pull dismisses an open mobile sheet but buttons, horizontal moves and cancelled pulls do not',()=>{
  globalThis.window={innerWidth:390,matchMedia:()=>({matches:false})};
  globalThis.document={addEventListener(){}};
  const listeners={},classes=new Set(['on']),props=new Map();
  const sheet={offsetHeight:320,style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)},
    classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)},
    addEventListener:(type,fn)=>{listeners[type]=fn}};
  let closed=0;
  bindMotion(sheet,()=>closed++);
  const send=(type,x,y,button=false)=>listeners[type]({
    button:0,clientX:x,clientY:y,timeStamp:50+y*3,pointerId:1,
    target:{closest:q=>q.includes('button')?button:true}
  });
  send('pointerdown',0,0,true);send('pointermove',0,120);send('pointerup',0,120);
  send('pointerdown',0,0);send('pointermove',60,3);send('pointerup',70,140);
  send('pointerdown',0,0);send('pointermove',0,130);send('pointercancel',0,130);send('pointerup',0,130);
  assert.equal(closed,0);
  send('pointerdown',0,0);send('pointermove',0,130);
  assert.equal(props.get('--pull'),'130px');send('pointerup',0,130);assert.equal(closed,1);
  assert.equal(props.size,0);assert.equal(classes.has('dragging'),false);
  window.innerWidth=1366;
  send('pointerdown',0,0);send('pointermove',0,130);send('pointerup',0,130);
  assert.equal(closed,1);
});

test('the admin selection slides in a row and settles in place across rows',()=>{
  let frame;
  globalThis.window={matchMedia:()=>({matches:false})};
  const surface={animate(keyframes){frame=keyframes[0];return {cancel(){}}}};
  const button={querySelector:()=>surface,getBoundingClientRect:()=>({left:35,top:40,width:100,height:44})};
  moveTab(button,{top:40,left:145,width:80});
  assert.equal(frame.transform,'translateX(100px) scaleX(0.8)');
  moveTab(button,{top:87,left:145,width:80});
  assert.equal(frame.transform,'scale(.89)');
});

test('rapid day switches continue from the moving highlight and sheets respect reduced motion',async()=>{
  const {calendarMotion,panelMotion}=await import('../motion.js');
  let reduced=false,frames=[],cancelled=0;
  const surface={animate(list){frames.push(list[0].transform);return {cancel(){cancelled++}}}};
  const day={getBoundingClientRect:()=>({left:144}),querySelector:()=>surface};
  globalThis.window={matchMedia:()=>({matches:reduced})};
  globalThis.document={querySelector:s=>s.startsWith('#weekGrid ')?day:null};
  calendarMotion(1,true,'2027-01-15',104);
  calendarMotion(1,true,'2027-01-16',133);
  assert.deepEqual(frames,['translateX(-40px)','translateX(-11px)']);
  assert.equal(cancelled,1);
  panelMotion(surface,-1);
  assert.equal(frames[2],'translate3d(-14px,0,0)');
  reduced=true;
  panelMotion(surface,1);calendarMotion(1,true,'2027-01-17',124);
  assert.equal(frames.length,3);
});
