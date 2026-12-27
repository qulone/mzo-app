// Transitions are interruptible. The UI never waits for a timeline to finish.
const ease='cubic-bezier(.18,.8,.23,1)';
const spring='cubic-bezier(.19,.85,.23,1.08)';
const playing=new WeakMap();
export const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function play(el,frames,duration=280,delay=0,easing=ease){
  if(globalThis.document?.hidden||!el?.animate || reduced())return;
  playing.get(el)?.cancel();
  try{
    const animation=el.animate(frames,{duration,delay,easing,fill:'backwards'});
    playing.set(el,animation);
  }catch{} // Navigation must still work on older WebViews.
}
export function cascade(nodes,delay=0,offset=12){
  if(reduced())return;
  Array.from(nodes).slice(0,7).forEach((el,i)=>play(el,[
    {opacity:.05,transform:'translateY('+offset+'px) scale(.985)'},
    {opacity:1,transform:'translateY(0) scale(1)'}
  ],300,delay+i*30));
}
export function pageMotion(view,dir){
  if(!view||reduced())return;
  play(view,[{opacity:.35,transform:'translate3d('+dir*22+'px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],240);
}
export function panelMotion(el,dir){
  play(el,[{opacity:.42,transform:'translate3d('+dir*14+'px,0,0)'},
           {opacity:1,transform:'translate3d(0,0,0)'}],205);
}
export function calendarMotion(dir,sameWeek,previous,fromLeft){
  if(reduced())return;
  const get=selector=>document.querySelector(selector);
  const old=get('#weekGrid [data-date="'+previous+'"]'),active=get('#weekGrid .on');
  // A second tap continues from the moving highlight, not from its destination.
  if(sameWeek&&old&&active){
    const shift=Number.isFinite(fromLeft)?fromLeft-active.getBoundingClientRect().left:old.offsetLeft-active.offsetLeft;
    // Only the selection surface travels. Numbers stay fixed.
    play(active.querySelector('.date-surface'),[
      {transform:'translateX('+shift+'px)'},{transform:'translateX(0)'}
    ],210,0,spring);
  }else{
    play(get('#weekGrid'),[{transform:'translateX('+dir*14+'px)',opacity:.45},{transform:'translateX(0)',opacity:1}],235);
  }
  play(get('#heroDate'),[{opacity:.25,transform:'translateY('+dir*8+'px)'},{opacity:1,transform:'translateY(0)'}],220);
  play(get('#brief .focus-open'),[
    {opacity:.55,transform:'translateX('+dir*10+'px)'},{opacity:1,transform:'translateX(0)'}
  ],215);
  play(get('#dayList'),[{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],225,18);
  if(sameWeek)return;
  play(get('.sky .orbit-line'),[
    {strokeDashoffset:dir*150,opacity:.2},{strokeDashoffset:0,opacity:1}
  ],625);
  play(get('.sky .flight'),[
    {transform:'translate(0,-50%) rotate(0)'},
    {transform:'translate('+dir*9+'px,-56%) rotate('+dir*6+'deg)',offset:.46},
    {transform:'translate(0,-50%) rotate(0)'}
  ],310);
}
export function slideChoice(track,from){
  const active=track?.querySelector('.on');
  if(!active)return;
  if(active.offsetLeft<track.scrollLeft||active.offsetLeft+active.offsetWidth>track.scrollLeft+track.clientWidth){
    track.scrollLeft=active.offsetLeft-(track.clientWidth-active.offsetWidth)/2;
  }
  if(reduced()||!from||!active.getBoundingClientRect)return;
  const rect=active.getBoundingClientRect();
  if(rect.width>0)play(active,[
    {transform:'translateX('+(from.left-rect.left)+'px) scaleX('+from.width/rect.width+')'},
    {transform:'translateX(0) scaleX(1)'}
  ],240);
}
export function bindMotion(sheet,close){
  let drag;
  const reset=()=>{
    drag=null;
    sheet.classList.remove('dragging');
    sheet.style.removeProperty('--pull');
  };
  sheet.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||window.innerWidth>=1080||!sheet.classList.contains('on'))return;
    if(!e.target.closest('.grab,.head')||e.target.closest('button,input,textarea,a'))return;
    drag={id:e.pointerId,y:e.clientY,x:e.clientX,time:e.timeStamp};
    try{sheet.setPointerCapture(e.pointerId)}catch{}
  });
  sheet.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dy=Math.max(0,e.clientY-drag.y);
    if(!drag.started){
      if(Math.abs(e.clientX-drag.x)>dy+10)return reset();
      if(dy<5)return;
      drag.started=true;
      sheet.classList.add('dragging');
    }
    if(!reduced())sheet.style.setProperty('--pull',Math.round(dy)+'px');
  });
  sheet.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dy=e.clientY-drag.y;
    const dismiss=drag.started&&(dy>Math.min(105,sheet.offsetHeight*.28)||(dy>38&&dy/(e.timeStamp-drag.time)>.65));
    reset();
    if(dismiss)close();
  });
  for(const name of ['pointercancel','lostpointercapture'])sheet.addEventListener(name,reset);
  document.addEventListener('toggle',event=>{
    const el=event.target;
    if(el.tagName==='DETAILS'&&el.open)cascade(el.querySelectorAll(':scope > :not(summary)'),0,7);
  },true);
}

// A new lesson or changed status gets a single reveal. The minute timer
// never restarts it. Transforms stay on decorative layers, outside hit areas.
export function shiftFocus(card){
  if(!card||reduced())return;
  play(card,[
    {opacity:.55,transform:'translateY(9px) scale(.989)'},
    {opacity:1,transform:'translateY(0) scale(1)'}
  ],330);
  play(card.querySelector('.was-room,.focus-state'),[
    {opacity:0,transform:'translateX(-7px)'},{opacity:1,transform:'translateX(0)'}
  ],290,75);
}
export function ringBell(icon){
  play(icon,[0,-17,13,-8,4,0].map(angle=>({
    transformOrigin:'50% 17%', transform:'rotate('+angle+'deg)'
  })),490,0,'ease-in-out');
}
export function moveTab(button,before){
  if(!button||!before||reduced())return;
  const after=button.getBoundingClientRect();
  const distance=before.left+before.width/2-after.left-after.width/2;
  const surface=button.querySelector('.tab-surface');
  if(!surface||!after.width)return;
  if(Math.abs(before.top-after.top)>after.height/2){
    play(surface,[{opacity:.3,transform:'scale(.89)'},{opacity:1,transform:'scale(1)'}],240,0,spring);
    return;
  }
  play(surface,[
    {transform:'translateX('+distance+'px) scaleX('+before.width/after.width+')'},
    {transform:'translateX(0) scaleX(1)'}
  ],300,0,spring);
}
