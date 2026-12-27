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
const adminHints={
  missing:'На сервере пока нет токена бота.',
  format:'Проверь, что токен вставлен целиком, без кавычек и пробелов.',
  bot_id:'Этот токен от другого бота. Выбери в BotFather бота, который открывает приложение.',
  identity:'Telegram вернул другой номер бота. Проверь выбранного бота в BotFather.',
  rejected:'Telegram отклонил токен. Проверь актуальный токен в BotFather.'
};
export function botHealthView(p,{esc,ic,time,project}){
  const reason=p.probe?.reason, setup=!p.ready&&Object.hasOwn(adminHints,reason);
  const title=p.ready?'Бот подключён':setup?'Подключи бота':'Нет связи с ботом';
  const hint=p.ready?'Telegram подтвердил подключение. Доставку в свой чат можно проверить в настройках.':
    setup?adminHints[reason]:'Проверка Telegram не прошла. Статус обновится автоматически.';
  const stamp=time(p.probe?.at||p.last_success);
  const badge=p.ready?'verify':setup?'key':'clock';
  const setupLink=/^[a-z0-9]{20}$/.test(project)?project:'_';
  const link='https://supabase.com/dashboard/project/'+setupLink+'/functions/secrets';
  return '<div class="health-head" data-state="'+(p.ready?'ready':'waiting')+'"><span>'+ic(badge,21)+'</span>'+
    '<div><small>Telegram</small><b>'+title+'</b></div></div><p>'+esc(hint)+'</p>'+
    (setup?'<ol class="bot-steps"><li>В <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer">BotFather</a> открой /mybots, выбери бота и скопируй API Token.</li>'+
      '<li>В Supabase вставь токен в Value и нажми Save. Имя для поля Key можно скопировать здесь.</li></ol>'+
      '<button class="secret-name" data-act="copy-key" aria-label="Скопировать имя секрета">TELEGRAM_BOT_TOKEN'+ic('copy',16)+'</button>'+
      '<a class="btn" href="'+link+'" rel="noopener noreferrer" target="_blank">Открыть секреты Supabase'+ic('link',16)+'</a>'+
      '<small>Сохрани токен только в Supabase. Проверка обычно занимает до 7 минут.</small>':
      p.ready?'<button class="btn ghost" data-act="bot-settings">Мои уведомления'+ic('right',16)+'</button>':'')+
    '<div class="health-meta"><small>'+(stamp?'Проверка · '+esc(stamp):'Ждём первую проверку')+
    (p.waiting?'<br>В очереди группы · '+esc(p.waiting):'')+'</small>'+
    '<button data-act="health">Обновить</button></div>';
}
export const reminderChoices=[0,30,60,90];
const queued=report=>report?.state==='pending'||report?.state==='running';
const receipt=p=>p.test||(p.last?.kind==='test'?p.last:null);
const checks=new WeakMap();
const fields=[
  ['classes','Расписание','Переносы, аудитории, статус пары'],
  ['tasks','Задания','Новые задания и изменения сроков'],
  ['digest','План на завтра','В 20:00 по Москве, если есть пары или сроки'],
  ['night','Без звука ночью','С 23:00 до 08:00 по Москве']
];
const lastStatus={
  pending:'Сообщение в очереди',running:'Отправляем сообщение',sent:'Telegram принял сообщение',
  skipped:'Отправка отменена',blocked:'Открой чат и запусти бота снова',
  expired:'Истекло время отправки',unconfigured:'Бот пока недоступен',unclaimed:'Сервер не смог отправить сообщение',
  failed:'Не получилось отправить сообщение',unknown:'Telegram не подтвердил доставку',limited:'Telegram временно ограничил отправку'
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
    const linked=getMe().linked,test=receipt(p), waiting=queued(test);
    const hint=!linked?'Сначала привяжи Telegram в профиле. Открой приложение из меню бота.':
      !p.ready&&p.enabled?'Подписка сохранена, отправка пока недоступна. Когда бот подключится, подписываться заново не придётся.':
      !p.ready?'Бот ещё не подключён к отправке. Можно сохранить подписку заранее. Сообщения начнут приходить после подключения.':
      p.enabled&&waiting?'Проверяем отправку в твой чат. Результат появится здесь автоматически.':
      p.enabled&&test?.state==='sent'?'Бот может присылать тебе выбранные уведомления.':
      p.enabled?'Проверь, может ли бот тебе писать. Нажми «Отправить мне тест».':
      'Открой чат с ботом и нажми «Старт», если ещё не запускал его.';
    const option=([key,title,desc])=>'<label class="bot-toggle"><span><b>'+title+'</b><small>'+desc+
      '</small></span><input type="checkbox" role="switch" name="'+key+'" aria-label="'+title+'"'+(p[key]?' checked':'')+'></label>';
    const lead=reminderChoices.includes(p.reminder)?'<fieldset class="remind"><legend>До первой пары</legend>'+
      '<div>'+reminderChoices.map(n=>'<label><input type="radio" name="reminder" value="'+n+'"'+
        (p.reminder===n?' checked':'')+'><span>'+(n?n+' мин':'Выкл.')+'</span></label>').join('')+
      '</div><small>Один раз в учебный день, с учётом подгруппы и отмен.</small></fieldset>':'';
    const status=test&&(!p.last||waiting||p.last.kind==='test')?{...test,kind:'test'}:p.last;
    root.innerHTML='<div class="bot-summary"><span class="bot-icon">'+ic('plane',23)+'</span><b>'+
      (!linked?'Telegram не привязан':!p.ready?(p.enabled?'Подписка сохранена':'Ждём подключения'):p.enabled?'Уведомления включены':'Сообщения от бота')+
      '</b><p>'+esc(hint)+'</p></div>'+
      (status?'<div class="bot-receipt" role="status">'+(status.kind==='test'?'Тест · ':'')+
        esc(lastStatus[status.state]||'Сообщение не отправлено')+' · '+esc(time(status.at))+
        (waiting?'':' <button data-act="bot-settings">Обновить</button>')+'</div>':'')+
      (linked?'<form><fieldset class="bot-options">'+fields.map(option).join('')+'</fieldset>'+lead+
        '<div class="bot-footer"><p role="status" class="bot-info"></p><button class="btn" type="submit">'+
        (p.enabled?'Сохранить':p.ready?'Включить уведомления':'Подписаться заранее')+'</button>'+
        (p.enabled&&p.ready?'<button type="button" class="btn ghost" name="test"'+(waiting?' disabled':'')+'>'+
          (waiting?'Проверяем отправку…':'Отправить мне тест')+'</button>':'')+
        (p.enabled?'<button type="button" class="bot-disable" name="disable">Отключить уведомления</button>':'')+
        '</div></form>':'')+
      (!p.ready?retry:'');
    if(!linked)return;
    const form=root.querySelector('form'), feedback=root.querySelector('.bot-info');
    const changed=()=>fields.some(([key])=>form.elements[key].checked!==p[key])||
      !!lead&&Number(form.elements.reminder.value)!==p.reminder;
    let busy=false,checking=false;
    // Use the app's foreground timer only while a result is pending. Never send
    // another test from a refresh or replace unsaved changes in this sheet.
    checks.set(root,async()=>{
      if(busy||checking||changed()||(p.ready&&!waiting))return;
      checking=true;
      try{
        const data=await preferences(true);
        if(!active(root)||!form.isConnected||busy||changed())return;
        if(data.ready!==p.ready||data.version!==p.version||receipt(data)?.state!==test?.state){
          const focused=document.activeElement?.name;
          paint(root,data);
          if(focused)root.querySelector('form')?.elements.namedItem(focused)?.focus?.({preventScroll:true});
        }
      }catch(e){if(['LOGIN_REQUIRED','STALE'].includes(e.code))report(e)}
      finally{checking=false}
    });
    const save=async mode=>{
      if(busy)return;
      const enabled=mode!=='disable';
      const options=Object.fromEntries(fields.map(([key])=>[key,form.elements[key].checked]));
      if(lead)options.reminder=Number(form.elements.reminder.value);
      if(mode==='save'&&!options.classes&&!options.tasks&&!options.digest&&!options.reminder){
        feedback.textContent='Выбери хотя бы один тип сообщений.';return;
      }
      busy=true;feedback.textContent='';
      const controls=form.querySelectorAll('button:not(:disabled),fieldset');
      controls.forEach(el=>el.disabled=true);
      try {
        if(enabled&&!p.enabled&&!(await writeAccess(telegram()))){
          feedback.textContent='Telegram не дал разрешение. Подписку не включили.';return;
        }
        if(!active(root))return;
        const updated=mode==='test'?await call('notify_test'):await call('subscribe',{enabled,version:p.version,...options});
        last=updated;until=Date.now()+15000;
        if(!active(root)||!form.isConnected)return;
        paint(root,updated);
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
      form.onchange=()=>{form.elements.test.hidden=changed()};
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
  function checkDelivery(){
    const root=get('#botOptions');
    if(active(root))checks.get(root)?.();
  }
  return {banner,loadInbox,settings,checkDelivery,invalidate(){until=0}};
}
