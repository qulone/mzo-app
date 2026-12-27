// Telegram is a delivery channel. The server owns the subscription and recipient.
export function notificationRoute(search) {
  const value = new URLSearchParams(search).get('open') || '';
  if (['settings','inbox','tasks'].includes(value)) return {kind:value};
  const item = /^(pair|task)-([a-zA-Z0-9_-]{1,100})$/.exec(value);
  if (item) return {kind:item[1],id:item[2]};
  const day = /^day-(20\d\d-\d\d-\d\d)$/.exec(value)?.[1];
  if (day && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day)
    return {kind:'day',date:day};
  return null;
}
export async function writeAccess(tg) {
  // On the website and older clients the user can start the bot manually.
  if (!tg || tg.initDataUnsafe?.user?.allows_write_to_pm || !tg.requestWriteAccess ||
      tg.isVersionAtLeast && !tg.isVersionAtLeast('6.9')) return true;
  return new Promise(resolve=>{
    const timeout=setTimeout(()=>resolve(false),30000);
    try { tg.requestWriteAccess(allowed=>{clearTimeout(timeout);resolve(allowed===true)}) }
    catch { clearTimeout(timeout);resolve(false) }
  });
}
export function eventLabel({kind,before:a,after:b},format) {
  const added=!a||a.archived;
  if (kind==='task') {
    const due=b.deadline?'до '+format(b.deadline):'без срока';
    return b.archived?'Задание снято':(added?'Новое задание':a.deadline!==b.deadline?'Новый срок':'Задание обновлено')+' · '+due;
  }
  const time=[format(b.date),b.start].join(' · ');
  if(b.archived)return 'Пара убрана · '+time;
  if(b.status==='cancelled')return 'Пара отменена · '+time;
  if(added)return 'Новая пара · '+time;
  const list=[];
  if(a.room!==b.room)list.push((a.room||'Аудитория')+' → '+(b.room||'уточняется'));
  if(a.status!==b.status)list.push(({here:'Преподаватель на месте',late:'Преподаватель задерживается',
    confirmed:'Пара подтверждена',absent:'Преподавателя не будет'})[b.status]||'Статус изменился');
  if(a.start!==b.start||a.date!==b.date||a.end!==b.end)list.push('Было '+format(a.date)+' в '+a.start+' →');
  return (list.join(' · ')||'Пара обновлена')+' · '+time;
}
const fields=[
  ['classes','Расписание','Переносы, аудитории, статус пары'],
  ['tasks','Задания','Новые задания и изменения сроков'],
  ['digest','План на завтра','В 20:00 по Москве, если есть пары или сроки'],
  ['night','Без звука ночью','С 23:00 до 08:00 по Москве']
];
const lastStatus={
  pending:'Сообщение в очереди',running:'Отправляем сообщение',sent:'Telegram принял сообщение',
  skipped:'Отправка отменена',blocked:'Открой чат и запусти бота снова',
  unknown:'Telegram не подтвердил доставку',limited:'Telegram временно ограничил отправку'
};
export function createNotifications({call, getMe, telegram, openSheet, esc, ic, date, time, toast, report, seen}) {
  const active=el=>el?.isConnected&&el.closest('.sheet.on');
  const get=selector=>document.querySelector(selector);
  const retry='<button class="btn ghost" data-act="bot-settings">Проверить ещё раз</button>';
  function banner(options) {
    const status=!getMe().linked?'Нужна привязка':!options?'Настройки':!options.ready?
      (options.enabled?'Ждём подключения':'Подключение бота'):options.enabled?'Включены':'Подключить';
    return '<button class="bot-link" data-act="bot-settings"><span class="bot-icon">'+ic('plane',21)+'</span>'+
      '<span><b>В чат Telegram</b><small>'+status+'</small></span>'+ic('right',17)+'</button>';
  }
  let last=null,until=0,flight=null;
  function preferences(force=false){
    if(flight)return flight;
    if(!force&&last&&Date.now()<until)return Promise.resolve(last);
    flight=call('preferences').then(data=>{last=data;until=Date.now()+15000;return data}).finally(()=>{flight=null});
    return flight;
  }
  async function loadInbox(root) {
    try {
      const options=await preferences();
      if(!active(root))return;
      root.querySelector('.bot-slot').innerHTML=banner(options);
      const list=root.querySelector('.recent-list');
      if(options.changes?.length){
        const relevant=new Set(options.changes.filter(x=>x.kind==='task').map(x=>x.id));
        document.querySelectorAll('.inbox-item').forEach(el=>{if(relevant.has(el.dataset.id))el.hidden=true});
        seen?.(Math.max(...options.changes.map(x=>Number(x.seq)||0)));
        list.innerHTML='<div class="section-caption">Изменения за 48 часов</div>'+options.changes.map(x=>{
          const tag=x.after.archived?'div':'button';
          const attrs=tag==='button'?' data-act="'+(x.kind==='pair'?'pair-open':'task-open')+'" data-id="'+esc(x.id)+'"':'';
          return '<'+tag+attrs+' class="news-item"><span>'+ic(x.kind==='pair'?'calendar':'tasks',18)+'</span><span><small>'+
            esc(time(x.at))+'</small><b>'+esc(x.after.subject)+'</b><span>'+esc(eventLabel(x,date))+'</span></span>'+
            (tag==='button'?ic('right',14):'')+'</'+tag+'>';
        }).join('');
      }
    } catch(e) {
      if(['LOGIN_REQUIRED','STALE'].includes(e.code))report(e);
      else if(active(root))root.querySelector('.recent-list').textContent='История группы временно недоступна.';
    }
  }
  function paint(root,p) {
    const linked=getMe().linked;
    const hint=!linked?'Сначала привяжи Telegram в профиле. Открой приложение из меню бота.':
      !p.ready&&p.enabled?'Подписка сохранена, отправка пока недоступна. Когда бот подключится, подписываться заново не придётся.':
      !p.ready?'Бот ещё не подключён к отправке. Можно сохранить подписку заранее. Сообщения начнут приходить после подключения.':
      p.enabled?'Подписка активна. Проверь разрешение на сообщения кнопкой «Отправить мне тест».':
      'Открой чат с ботом и нажми «Старт», если ещё не запускал его.';
    const option=([key,title,desc])=>'<label class="bot-toggle"><span><b>'+title+'</b><small>'+desc+
      '</small></span><input type="checkbox" role="switch" name="'+key+'" aria-label="'+title+'"'+(p[key]?' checked':'')+'></label>';
    root.innerHTML='<div class="bot-summary"><span class="bot-icon">'+ic('plane',23)+'</span><b>'+
      (!linked?'Telegram не привязан':!p.ready?(p.enabled?'Подписка сохранена':'Ждём подключения'):p.enabled?'Уведомления включены':'Сообщения от бота')+
      '</b><p>'+esc(hint)+'</p></div>'+
      (linked?'<form><fieldset class="bot-options">'+fields.map(option).join('')+'</fieldset>'+
        '<div class="bot-footer"><p role="status" class="bot-info"></p><button class="btn" type="submit">'+
        (p.enabled?'Сохранить':p.ready?'Включить уведомления':'Подписаться заранее')+'</button>'+
        (p.enabled&&p.ready?'<button type="button" class="btn ghost" name="test">Отправить мне тест</button>':'')+
        (p.enabled?'<button type="button" class="bot-disable" name="disable">Отключить уведомления</button>':'')+
        '</div></form>':'')+
      (!p.ready?retry:'')+
      (p.last?'<div class="bot-receipt">'+esc(lastStatus[p.last.state]||'Сообщение не отправлено')+
        ' · '+esc(time(p.last.at))+' <button data-act="bot-settings">Обновить</button></div>':'');
    if(!linked)return;
    const form=root.querySelector('form'), feedback=root.querySelector('.bot-info');
    let busy=false;
    const save=async mode=>{
      if(busy)return;
      const enabled=mode!=='disable';
      const options=Object.fromEntries(fields.map(([key])=>[key,form.elements[key].checked]));
      if(mode==='save'&&!options.classes&&!options.tasks&&!options.digest){
        feedback.textContent='Выбери хотя бы один тип сообщений.';return;
      }
      busy=true;feedback.textContent='';
      const controls=form.querySelectorAll('button,fieldset');
      controls.forEach(el=>el.disabled=true);
      try {
        if(enabled&&!p.enabled&&!(await writeAccess(telegram()))){
          feedback.textContent='Telegram не дал разрешение. Подписку не включили.';return;
        }
        if(!active(root))return;
        const updated=mode==='test'?await call('notify_test'):await call('subscribe',{enabled,version:p.version,...options});
        if(!active(root))return;
        last=updated;until=Date.now()+15000;paint(root,updated);
        root.closest('.body')?.scrollTo?.(0,0);
        toast(mode==='test'?'Тест в очереди. Проверь чат через минуту.':!enabled?'Подписка отключена':
          updated.ready?'Уведомления включены':'Подписка сохранена. Ждём подключения бота.','ok');
      } catch(e) {
        if(['STALE','LOGIN_REQUIRED'].includes(e.code))report(e);
        else if(active(root)){
          feedback.textContent=e.code==='CONFLICT'?'Настройки изменились. Открой их заново.':e.message;
          if(e.code==='CONFLICT')feedback.insertAdjacentHTML('beforeend',retry);
        }
      } finally {busy=false;controls.forEach(el=>el.disabled=false)}
    };
    form.onsubmit=e=>{e.preventDefault();save('save')};
    if(form.elements.disable)form.elements.disable.onclick=()=>save('disable');
    if(form.elements.test){
      form.elements.test.onclick=()=>save('test');
      form.onchange=()=>{form.elements.test.hidden=fields.some(([key])=>form.elements[key].checked!==p[key])};
    }
  }
  async function settings(){
    const refresh=!!get('#botOptions');
    openSheet('В чат Telegram','<section id="botOptions"><div class="bot-loading" role="status">Получаем настройки…</div></section>');
    const root=get('#botOptions');
    try{
      const data=await preferences(refresh);
      if(active(root))paint(root,data);
    }catch(e){
      if(['STALE','LOGIN_REQUIRED'].includes(e.code))report(e);
      else if(active(root))root.innerHTML='<p class="muted">Настройки доступны при подключении к серверу.</p>'+retry;
    }
  }
  return {banner,loadInbox,settings,invalidate(){until=0}};
}
