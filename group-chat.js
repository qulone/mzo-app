// Proposals belong to the currently open panel only. No local storage, telemetry
// or network inference. When a hint is ambiguous, leave it for the reviewer.
const normalize=s=>String(s||'').toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/gu,' ').trim();
const aliases=[
  [/математическ\S* анализ/u,/^матан(а|у|ом|е)?$/u],
  [/линейн\S* алгебр/u,/^линал(а|у|ом|е)?$/u],
  [/информационн\S* технолог/u,/^ит$/u],
  [/иностранн\S* язык|английск\S* язык/u,/^англ(у|а|ийский|ийскому)?$/u],
  [/основы российской государственности/u,/^орг$/u],
  [/математическ\S* логик/u,/^матлог(а|у|ике)?$/u]
];
export function suggestSubject(text,subjects){
  const value=normalize(text),words=value.split(' ');
  const hits=subjects.filter(s=>{
    const name=normalize(s.name);
    if(!name)return false;
    if((' '+value+' ').includes(' '+name+' '))return true;
    if(aliases.some(([nameRule,word])=>nameRule.test(name)&&words.some(w=>word.test(w))))return true;
    const initial=name.split(' ').filter(x=>x.length>1).map(x=>x[0]).join('');
    return initial.length>=3&&words.includes(initial);
  });
  return hits.length===1?hits[0].id:'';
}
export function suggestDeadline(text,sentAt){
  const d=new Date(sentAt);
  if(!Number.isFinite(+d))return '';
  const day=new Date(d.getTime()+3*3600000);
  const hits=[...String(text).toLowerCase().matchAll(/(?:^|[^а-яёa-z0-9.])(послезавтра|завтра|сегодня|\d{1,2}\.\d{1,2}(?:\.\d{4})?)(?![а-яёa-z0-9]|\.\d)/gu)];
  if(hits.length!==1)return '';
  const hint=hits[0][1];
  if(!hint.includes('.')){
    day.setUTCDate(day.getUTCDate()+({сегодня:0,завтра:1,послезавтра:2})[hint]);
    return day.toISOString().slice(0,10);
  }
  const [dd,mm,year]=hint.split('.').map(Number);
  const yyyy=year??(day.getUTCFullYear()+Number(day.getUTCMonth()===11&&mm===1));
  if(yyyy<2000||yyyy>2100||mm<1||mm>12||dd<1)return '';
  const parsed=new Date(Date.UTC(yyyy,mm-1,dd));
  return parsed.getUTCDate()===dd?parsed.toISOString().slice(0,10):'';
}

export function createGroupChat({esc,ic,call,openSheet,confirm,copy,toast,error,canManage,user,subjects,stamp,sync,telegram}){
  let count=0,lastRead=0,serial=0;
  const btn=(key,label,style='ghost')=>'<button type="button" class="btn '+style+'" data-chat="'+key+'">'+label+'</button>';
  function badge(n){
    count=Number(n)||0;
    document.querySelectorAll('[data-act="admin-open"]').forEach(el=>{
      el.classList.toggle('has-review',count>0);
      el.setAttribute('aria-label',count?'Управление · на проверке '+count:'Панель управления');
    });
    const text=document.querySelector('[data-chat-count]');
    if(text)text.textContent=count?'На проверке · '+count:'Подключение и проверка';
  }
  async function check(force=false){
    if(!canManage()){badge(0);return}
    if(!force&&lastRead&&Date.now()-lastRead<45000)return;
    lastRead=Date.now();
    const seq=++serial;
    try{
      const data=await call('chat_counts');
      if(seq===serial&&canManage())badge(data?.count);
    }catch{lastRead=0} // A separate inbox cannot block the academic snapshot.
  }
  function entry(){
    return '<button class="chat-entry card" data-act="chat-admin">'+ic('plane',21)+
      '<span><b>Чат группы</b><small data-chat-count>'+(count?'На проверке · '+count:'Подключение и проверка')+
      '</small></span>'+ic('right',16)+'</button>';
  }
  function requests(p){
    if(!p.owner)return '';
    const queue=p.requests||[];
    return '<section class="chat-section"><h4>Заявки групп · '+queue.length+'</h4>'+
      (queue.length?queue.map(r=>{
        const pending=['approved','checking'].includes(r.state);
        return '<article class="chat-item" data-request="'+esc(r.id)+'"><b>'+esc(r.label)+'</b><span>'+
          esc(r.name)+(r.username?' · @'+esc(r.username):'')+'</span><small>'+
          (r.existing?'Связать существующую группу':'Создать группу и назначить старосту')+' · '+esc(stamp(r.at))+'</small>'+
          (pending?'<p role="status">Снова проверяем права в Telegram. Обнови через пару минут.</p>':
            (r.state==='failed'?'<p>Подключение не удалось. Проверь права админа и код группы.</p>':'')+
            '<div class="chat-actions">'+btn('approve',r.state==='failed'?'Повторить':'Одобрить','')+btn('decline','Отклонить')+'</div>')+
          '</article>';
      }).join(''):'<p>Новых заявок нет. Заявка действует 48 часов.</p>')+'</section>';
  }
  function settings(p){
    const command='/flight@'+p.bot;
    if(!p.linked)return '<section class="chat-section"><h4>Подключить '+esc(user().group)+'</h4>'+
      '<p>Заявку подаёт админ чата с привязанным Telegram. Владелец сервиса проверит имя, ник и группу.</p>'+
      (user().linked?btn('link','Выбрать чат в Telegram',''):'<p>Сначала привяжи свой Telegram в профиле.</p>')+
      '<p>Если бот уже в чате, отправь команду от своего имени.</p><code>'+esc('/group@'+p.bot+' '+user().group)+'</code>'+
      btn('copy-group','Скопировать команду')+'</section>';
    return '<section class="chat-section"><h4>'+esc(user().group)+' · чат подключён</h4>'+
      '<p>Участники с привязанным Telegram могут прислать свой текст на проверку.</p><code>'+esc(command)+' По матану решить № 8 до завтра</code>'+
      btn('copy','Скопировать команду')+
      '<details><summary>Настроить сбор · '+(p.automatic?'автопоиск':'по команде')+'</summary>'+
      '<p>Для автопоиска бот должен видеть сообщения в этом чате. Предупреди группу и выдай боту минимум прав администратора. Общую настройку приватности менять не нужно.</p>'+
      '<p>Каждый участник сам включает обработку своих сообщений в профиле. До публикации их видят староста и админ приложения.</p>'+
      btn('mode',p.automatic?'Оставить только команды':'Включить автопоиск')+btn('unlink','Отключить чат')+'</details></section>';
  }
  function personal(p){
    if(!p.linked)return '<p>Староста ещё не подключил чат группы.</p>';
    if(!user().linked)return '<p>Сначала привяжи Telegram в профиле.</p>';
    return '<section class="chat-section"><h4>Свои сообщения</h4><p>Чтобы предложить текст, начни сообщение в чате с команды.</p>'+
      '<code>'+esc('/flight@'+p.bot)+'</code>'+btn('copy','Скопировать команду')+
      '<h4>Автопоиск · '+(p.opted?'согласие дано':'согласия нет')+'</h4>'+
      '<p>В группе автопоиск '+(p.automatic?'включён':'выключен')+'. С твоего согласия бот сможет находить учебные объявления в твоих новых сообщениях, а участники смогут предлагать их ответом на сообщение.</p>'+
      '<p>Текст увидят староста и админ. Через 7 дней или после решения исходник удаляется. После публикации отредактированную запись увидит группа. Отзыв согласия очистит твои оставшиеся предложения.</p>'+
      btn('consent',p.opted?'Отозвать согласие':'Разрешить обработку моих сообщений','')+'</section>';
  }
  function queue(p){
    if(!p.linked)return '';
    return '<section class="chat-section"><h4>На проверке · '+p.drafts.length+'</h4>'+
      (p.drafts.length?'<p>Проверь предмет, текст и срок. Удали личные данные. Черновики хранятся до 7 дней.</p>':
        '<p>Пока нет предложений. Публикация возможна только после твоей проверки.</p>')+
      p.drafts.map(d=>{
        const subject=suggestSubject(d.body,subjects()),name=subjects().find(s=>s.id===subject)?.name;
        return '<button class="chat-item" data-chat="review" data-id="'+esc(d.id)+'"><small>'+
          esc(stamp(d.date))+' · '+(d.manual?'По команде':'Автопоиск')+'</small><b>'+
          esc(name||'Выбери предмет')+'</b><span>'+esc(d.body.slice(0,180))+(d.body.length>180?'…':'')+'</span><small>'+
          (d.kind==='homework'?'Задание':'Материал')+' · Проверить →</small></button>';
      }).join('')+'</section>';
  }
  function review(root,p,d,save){
    const match=suggestSubject(d.body,subjects()),deadline=suggestDeadline(d.body,d.date);
    const options=subjects().map(s=>'<option value="'+esc(s.id)+'"'+(match===s.id?' selected':'')+'>'+esc(s.name)+'</option>').join('');
    root.innerHTML='<div class="chat-section">'+btn('return','← К списку')+
      '<p>'+esc(stamp(d.date))+' МСК · '+(d.manual?'По команде':'Автопоиск')+'</p>'+
      '<label class="field">Предмет<select class="inp" name="subject"><option value="">Выбери предмет</option>'+options+'</select></label>'+
      (!options?'<p>Сначала добавь предмет в управлении.</p>':'')+
      '<label class="field">Куда добавить<select class="inp" name="kind"><option value="homework">Задания</option><option value="materials">Материалы · заметка</option></select></label>'+
      '<label class="field">Текст для группы<textarea class="inp" rows="5" name="text" maxlength="4096">'+esc(d.body)+'</textarea></label>'+
      '<div class="stack" data-task><label class="field">Сдать до · необязательно<input class="inp" type="date" name="deadline" value="'+deadline+'"></label>'+
      '<label class="field">Подгруппа<input class="inp" name="subgroup" maxlength="80" placeholder="Для всех"></label></div>'+
      '<label class="field" data-caption>Название материала<input class="inp" name="caption" maxlength="150" value="'+esc(d.body.split('\n')[0].slice(0,100))+'"></label>'+
      '<p>Предмет и срок могут быть определены неточно. Сверь их с сообщением.</p>'+
      btn('publish','Опубликовать для группы','')+btn('reject','Отклонить')+'</div>';
    const field=k=>root.querySelector('[name="'+k+'"]');
    field('kind').value=d.kind;
    const update=()=>{
      root.querySelector('[data-task]').hidden=field('kind').value!=='homework';
      root.querySelector('[data-caption]').hidden=field('kind').value!=='materials';
    };
    field('kind').onchange=update;update();
    root.closest('.body').scrollTop=0;
    root.onclick=e=>{
      const key=e.target.closest('[data-chat]')?.dataset.chat;
      if(key==='return')return open(true);
      const base={binding:p.binding,id:d.id,revision:d.revision};
      if(key==='reject')return confirm('Отклонить запись?','Исходный текст будет удалён из очереди.','Отклонить',
        ()=>save('chat_review',{...base,action:'reject'},'Предложение отклонено'));
      if(key!=='publish')return;
      const fields=Object.fromEntries(['subject','kind','text','deadline','subgroup','caption'].map(k=>[k,field(k).value.trim()]));
      if(!fields.subject||fields.text.length<2)return toast('Выбери предмет и проверь текст','err');
      const name=field('subject').selectedOptions[0].textContent;
      confirm('Опубликовать запись?',user().group+' · '+name+' · '+(fields.kind==='homework'?'Задания':'Материалы'),
        'Опубликовать',()=>save('chat_review',{...base,...fields,action:'publish'},'Опубликовано в предмете «'+name+'»'));
    };
  }
  async function open(staff){
    if(staff&&!canManage())return;
    openSheet(staff?'Чат группы':'Сообщения из чата','<div class="chat-panel" role="region"><p role="status">Загружаем…</p></div>');
    const root=document.querySelector('#sheetBody .chat-panel');
    const active=()=>root.isConnected&&root.closest('.sheet.on')&&(!staff||canManage());
    const reload=()=>open(staff);
    let p;
    try{
      p=await call(staff?'chat_list':'chat_status');
      if(!active())return;
      if(staff){serial++;badge((p.drafts||[]).length+(p.requests||[]).filter(r=>['pending','failed'].includes(r.state)).length)}
      root.innerHTML=(!p.ready?'<p>Приём сообщений пока недоступен. Попробуй обновить позже.</p>':
        staff?requests(p)+queue(p)+settings(p):personal(p))+btn('refresh','Обновить');
      root.closest('.body').scrollTop=0;
    }catch(e){
      if(!active())return;
      root.innerHTML='<p>Не удалось загрузить данные чата.</p>'+btn('refresh','Повторить');
      root.querySelector('button').onclick=reload;
      error(e);return;
    }
    const save=async(op,args,message)=>{
      if(!active()||root.inert)return;
      root.inert=true;
      try{
        await call(op,args);
        toast(message,'ok');
        if(active())reload();
        if(staff){lastRead=0;sync()}
      }catch(e){if(active())root.inert=false;error(e)}
    };
    root.onclick=e=>{
      const el=e.target.closest('[data-chat]');if(!el||!active())return;
      const key=el.dataset.chat;
      if(key==='refresh')return reload();
      if(key==='review')return review(root,p,p.drafts.find(d=>d.id===el.dataset.id),save);
      if(key==='link'){
        const url='https://t.me/'+p.bot+'?startgroup=connect';
        const tg=telegram();
        if(tg?.openTelegramLink)tg.openTelegramLink(url);else window.open(url,'_blank','noopener,noreferrer');
      }
      if(key==='copy'||key==='copy-group')copy(key==='copy'?'/flight@'+p.bot+' ':'/group@'+p.bot+' '+user().group)
        .then(ok=>{if(ok)toast('Команда скопирована','ok')});
      if(key==='approve'||key==='decline'){
        const r=p.requests.find(r=>r.id===el.closest('[data-request]').dataset.request),yes=key==='approve';
        confirm(yes?'Одобрить заявку?':'Отклонить заявку?',r.label+' · '+r.name+'. '+
          (yes?(r.existing?'Привяжем чат после повторной проверки прав.':'Человек станет старостой новой группы. Сверь его личность и код группы.'):'Группа не будет подключена.'),
          yes?'Одобрить':'Отклонить',()=>save('chat_decide',{id:r.id,action:yes?'approve':'reject'},yes?'Заявка на повторной проверке':'Заявка отклонена'));
      }
      if(key==='unlink')confirm('Отключить чат?','Все предложения и согласия этой группы будут удалены. Опубликованные записи останутся.',
        'Отключить',()=>save('chat_unlink',{binding:p.binding},'Чат отключён'));
      if(key==='mode')confirm(p.automatic?'Выключить автопоиск?':'Включить автопоиск?',p.automatic?'Останутся только команды.':
        'Убедись, что группа предупреждена. Бот будет искать задания только у согласившихся участников.','Подтвердить',
        ()=>save('chat_mode',{binding:p.binding,enabled:!p.automatic},'Режим обновлён'));
      if(key==='consent')confirm(p.opted?'Отозвать согласие?':'Разрешить обработку?',p.opted?'Твои черновики удалятся. Опубликованные записи сохранятся.':
        'Староста и админ увидят предложенные тексты из этого чата. Согласие можно отозвать здесь.','Подтвердить',
        ()=>save('chat_consent',{binding:p.binding,enabled:!p.opted},'Выбор сохранён'));
    };
  }
  return {entry,open,check};
}
