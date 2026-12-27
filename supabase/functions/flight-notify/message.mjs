// Plain text only. Never accept a destination, markup or link from a client.
const base = 'https://qulone.github.io/mzo-app/';
const status = {
  late: 'Преподаватель задерживается', here: 'Преподаватель на месте',
  absent: 'Преподавателя не будет', confirmed: 'Преподаватель подтвердил',
  cancelled: 'Пара отменена', unknown: 'Статус уточняется'
};
const clean = (s, n = 90) => {
  const value = String(s ?? '').replace(/[\s\u0000-\u001f\u202a-\u202e\u2066-\u2069]+/gu,' ').trim();
  return [...value].length > n ? [...value].slice(0,n-1).join('')+'…' : value;
};
const day = d => d ? d.slice(8,10)+'.'+d.slice(5,7) : '';
const room = value => clean(value,45) || 'уточняется';
function detail(item) {
  const {kind, before:a, after:b} = item;
  const removed = b.archived, added = !a || a.archived;
  const title = [clean(b.subject,72),clean(b.subgroup,24)].filter(Boolean).join(' · ');
  if(kind === 'task') {
    const changed = !added && a.deadline !== b.deadline;
    const label = removed ? 'Задание снято' : added ? 'Новое задание' : changed ? 'Срок изменился' : 'Задание обновлено';
    const due = removed ? '' : changed ? '\n'+(day(a.deadline)||'Без срока')+' → '+(day(b.deadline)||'без срока')
      : b.deadline ? '\nСдать до '+day(b.deadline) : '';
    return label+' · '+title+'\n'+clean(b.text,136)+due;
  }
  const lines = [];
  if (removed) lines.push('Пара убрана из расписания');
  else {
    if (added && b.status !== 'cancelled') lines.push('Новая пара');
    if (b.status === 'cancelled' || !added && a.status !== b.status)
      lines.push(status[b.status] || status.unknown);
    if (!added && (a.date !== b.date || a.start !== b.start || a.end !== b.end))
      lines.push('Было '+day(a.date)+' · '+a.start+'–'+a.end);
    if (!added && a.room !== b.room) lines.push('Аудитория '+room(a.room)+' → '+room(b.room));
    else if (b.room && b.status !== 'cancelled') lines.push('Аудитория '+room(b.room));
    if (!added && a.brief !== b.brief) lines.push('Обновлена подготовка');
    if (!added && a.teacher !== b.teacher) lines.push('Преподаватель · '+(clean(b.teacher,60)||'уточняется'));
  }
  return (added || removed || b.status === 'cancelled' ? lines.shift() : 'Изменение')+
    ' · '+title+'\n'+day(b.date)+' · '+b.start+'–'+b.end+(lines.length ? '\n'+lines.join('\n') : '');
}
export function message(job) {
  const p = job.payload;
  let label = 'Открыть расписание', route = '', text;
  if (job.kind === 'test') {
    text = 'Полётный лист · Уведомления подключены\nТеперь сообщения будут приходить в этот чат.';
    label = 'Настроить уведомления'; route = 'settings';
  } else if (job.kind === 'reminder') {
    // When several subgroups start together, avoid guessing a student's room.
    const single = !p.parallel && /^[a-zA-Z0-9_-]{1,100}$/.test(p.id || '');
    route = single ? 'pair-'+p.id : 'day-'+p.date;
    label = single ? 'Открыть пару' : 'Расписание дня';
    const when = day(p.date)+' · '+p.start+' мск';
    const lines = p.parallel ? ['Начало занятий · '+when,'Несколько пар одновременно. Посмотри свою подгруппу.']
      : ['Первая пара · '+when,[clean(p.subject,110),clean(p.subgroup,36)].filter(Boolean).join(' · '),
        'Аудитория '+room(p.room)];
    if (!p.parallel && p.status && p.status!=='unknown' && status[p.status]) lines.push(status[p.status]);
    text = lines.join('\n');
  } else if (job.kind === 'digest') {
    route = 'day-'+p.date;
    label = 'План на '+day(p.date);
    const lines = ['На завтра · '+day(p.date)];
    if (p.pairs.length) lines.push(...p.pairs.map(r => r.start+'  '+clean(r.subject,72)+' · '+room(r.room)));
    if (p.more) lines.push('Ещё занятий · '+p.more);
    if (p.tasks.length) {
      lines.push('\nСдать завтра',...p.tasks.map(r=>'• '+clean(r,96)));
      if(p.extra) lines.push('Ещё заданий · '+p.extra);
    }
    text = lines.join('\n');
  } else {
    if (!p.items?.length) throw Error('EMPTY');
    const first = p.items[0];
    const tasks = p.items.every(x=>x.kind==='task');
    if (p.total === 1 && !first.after.archived && /^[a-zA-Z0-9_-]{1,100}$/.test(first.id)) {
      route = first.kind+'-'+first.id;
      label = tasks ? 'Открыть задание' : 'Открыть пару';
    } else if(p.total > 1) { label = 'Все изменения'; route = 'inbox' }
    else if (tasks) { label = 'Открыть задания'; route = 'tasks' }
    text = p.items.map(detail).join('\n\n');
    if (p.total > p.items.length) text += '\n\nЕщё изменений · '+(p.total-p.items.length);
  }
  return {
    chat_id:job.chat, text:cleanLength(text), disable_notification:!!job.silent,
    link_preview_options:{is_disabled:true},
    reply_markup:{inline_keyboard:[[{text:label,web_app:{url:base+(route?'?open='+encodeURIComponent(route):'')}}]]}
  };
}
function cleanLength(text){
  return text.length<=3900 ? text : text.slice(0,3898).replace(/[\ud800-\udbff]$/,'')+'…';
}

// A timeout after sendMessage may mean Telegram accepted it. Do not retry blindly.
export async function deliver(job, secret, request = fetch) {
  const probe = job.kind === 'probe';
  const unavailable=reason=>probe?{state:'unconfigured',reason}:{state:'unconfigured'};
  if(!secret)return unavailable('missing');
  if(!/^\d+:[\w-]{25,}$/.test(secret))return unavailable('format');
  if(secret.split(':')[0]!==String(job.bot))return unavailable('bot_id');
  try {
    const response = await request('https://api.telegram.org/bot'+secret+'/'+(probe?'getMe':'sendMessage'),{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(8500),
      headers:{'Content-Type':'application/json'}, body:JSON.stringify(probe?{}:message(job))
    });
    const data = await response.json();
    if(response.ok && data.ok) {
      if(probe) return data.result?.id===job.bot?{state:'ready'}:unavailable('identity');
      return {state:data.result?.message_id?'sent':'unknown'};
    }
    if(data.error_code === 401 || data.error_code === 404) return unavailable('rejected');
    if(data.error_code === 403 || data.error_code === 400 && /chat not found/i.test(data.description))
      return {state:'blocked'};
    if(data.error_code === 429)
      return {state:'limited',wait:Math.min(86400,Math.max(60,Number(data.parameters?.retry_after)||60))};
    return {state:response.status>=500?'unknown':'failed'};
  } catch { return {state:'unknown'} }
}
