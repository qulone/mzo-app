-- Use the existing minute job. No change to subscriptions until a member opts in.
alter table flight.bot_preferences
  add column reminder_minutes smallint not null default 0 check(reminder_minutes in (0,30,60,90)),
  drop constraint bot_preferences_check,
  add constraint bot_channels check(not enabled or classes or tasks or digest or reminder_minutes>0);
alter table flight.bot_outbox
  add column reminder_for date,
  drop constraint bot_outbox_kind_check,
  add constraint bot_outbox_kind_check check(kind in ('probe','test','changes','digest','reminder')),
  add constraint reminder_date check((kind='reminder')=(reminder_for is not null));
create unique index bot_first_day on flight.bot_outbox(member_id,reminder_for) where reminder_for is not null;

create or replace function flight.notify_settings(op text,args jsonb, me flight.members) returns jsonb language plpgsql set search_path='' as $$
declare p flight.bot_preferences; ready boolean:=flight.notify_ready(); g text; last_delivery jsonb; changes jsonb; lead_minutes int;
begin
  select coalesce(data->>'english_group','') into g from flight.profile where member_id=me.id;
  if op='subscribe' then
    if jsonb_typeof(args) is distinct from 'object' or exists (
      select from unnest(array['enabled','night','classes','tasks','digest']) key
        where jsonb_typeof(args->key) is distinct from 'boolean')
       or (args?'reminder' and (jsonb_typeof(args->'reminder')<>'number'
            or (args->>'reminder') not in ('0','30','60','90'))) then raise exception 'INVALID_DATA'; end if;
    perform 1 from flight.members where id=me.id and status='active'
      and (telegram_id is not null or not (args->>'enabled')::boolean) for update;
    if not found then raise exception 'BIND_DENIED';end if;
    select * into p from flight.bot_preferences where member_id=me.id for update;
    if coalesce(p.version,0) is distinct from (args->>'version')::int then raise exception 'CONFLICT';end if;
    -- Old clients do not include this field. Do not lose a choice made on another device.
    lead_minutes:=coalesce((args->>'reminder')::int,p.reminder_minutes,0);
    if (args->>'enabled')::boolean and not ((args->>'classes')::boolean or (args->>'tasks')::boolean
      or (args->>'digest')::boolean or lead_minutes>0) then raise exception 'INVALID_DATA';end if;
    insert into flight.bot_preferences as cur(member_id,group_id,enabled,classes,tasks,digest,night,subgroup,reminder_minutes)
    values(me.id,me.group_id,(args->>'enabled')::boolean,(args->>'classes')::boolean,(args->>'tasks')::boolean,
      (args->>'digest')::boolean,(args->>'night')::boolean,g,lead_minutes)
    on conflict(member_id) do update set enabled=excluded.enabled,classes=excluded.classes,tasks=excluded.tasks,
      digest=excluded.digest,reminder_minutes=excluded.reminder_minutes,night=excluded.night,version=cur.version+1,subgroup=excluded.subgroup,since=clock_timestamp();
  elsif op='notify_test' then
    if not ready then raise exception 'BOT_OFFLINE'; end if;
    update flight.bot_preferences set tested_at=clock_timestamp() where member_id=me.id and enabled
      and (tested_at is null or tested_at<now()-interval '1 minute') returning * into p;
    if not found then raise exception 'BUSY';end if;
    insert into flight.bot_outbox(member_id,kind,version) values(me.id,'test',p.version);
  end if;
  select * into p from flight.bot_preferences where member_id=me.id;
  select jsonb_build_object('state',state,'kind',kind,'at',coalesce(finished_at,created_at)) into last_delivery
    from flight.bot_outbox where member_id=me.id order by created_at desc limit 1;
  select coalesce(jsonb_agg(x.entry order by x.seq desc),'[]') into changes from (
    select seq,jsonb_build_object('seq',seq,'at',at,'kind',item->>'kind','id',item->>'id',
      'before',nullif(item->'before','null'::jsonb)- 'brief','after',(item->'after')- 'brief') as entry
      from flight.bot_events where group_id=me.group_id and item is not null
        and at>now()-interval '48 hours' and flight.notify_matches(g,item#>>'{after,subgroup}')
      order by at desc,seq desc limit 30
  ) x;
  return jsonb_build_object('ready',ready,'version',coalesce(p.version,0),'enabled',coalesce(p.enabled,false),
    'classes',coalesce(p.classes,true),'tasks',coalesce(p.tasks,true),'night',coalesce(p.night,true),
    'reminder',coalesce(p.reminder_minutes,0),
    'test',(select jsonb_build_object('state',state,'at',coalesce(finished_at,created_at))
       from flight.bot_outbox where member_id=me.id and kind='test' order by created_at desc limit 1),
    'digest',coalesce(p.digest,false),'last',last_delivery,'changes',changes);
end $$;
-- Select the first visible slot *before* checking its time. A later class is
-- never a substitute just because the student subscribed in the afternoon.
create function flight.notify_first(moment timestamptz) returns void language plpgsql set search_path='' as $$
declare local_now timestamp:=moment at time zone 'Europe/Moscow';
begin
  -- Refresh pending messages from the current timetable on each retry. A cancelled
  -- class, a changed subgroup or a missed window must not leave a stale message.
  with due as (
    select b.member_id, b.version, b.subgroup, d.day,
      jsonb_build_object('date',d.day,'start',s.time_start,'parallel',s.parallel,
        'id',s.id,'subject',left(s.subject,120),'room',s.room,'status',s.teacher_status,
        'subgroup',s.subgroup) as body
    from flight.bot_preferences b
    join flight.members m on m.id=b.member_id and m.group_id=b.group_id
    cross join lateral (values(local_now::date),(local_now::date+1)) d(day)
    cross join lateral (
      select r.*,count(*) over(partition by r.time_start)>1 as parallel
      from public.schedule r
      where r.group_id=b.group_id and r.date=d.day::text and r.archived_at is null
        and r.time_start ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        and coalesce(r.teacher_status,'')<>'cancelled'
        and (coalesce(r.w,'both')='both' or (r.w='num')=(extract(week from d.day)::int%2=1))
        and flight.notify_matches(b.subgroup,r.subgroup)
      order by r.time_start,r.id limit 1
    ) s
    where b.enabled and b.reminder_minutes>0 and m.status='active' and m.telegram_id is not null
      and d.day<= (local_now+interval '90 minutes')::date
      and d.day+s.time_start::time <= local_now+make_interval(mins=>b.reminder_minutes)
      and d.day+s.time_start::time > local_now+make_interval(mins=>b.reminder_minutes-10)
  ), refreshed as (
    insert into flight.bot_outbox as o(member_id,version,kind,subgroup,reminder_for,payload)
      select member_id,version,'reminder',subgroup,day,body from due
      on conflict(member_id,reminder_for) where reminder_for is not null
      do update set payload=excluded.payload, version=excluded.version, subgroup=excluded.subgroup
        where o.state='pending' and (o.payload,o.version,o.subgroup) is distinct from
          (excluded.payload,excluded.version,excluded.subgroup)
  )
  update flight.bot_outbox o set state='skipped',finished_at=moment,payload='{}'
    where o.kind='reminder' and o.state='pending'
      and not exists(select from due where member_id=o.member_id and day=o.reminder_for);
end $$;
revoke all on function flight.notify_first(timestamptz) from public,anon,authenticated,service_role,flight_runtime;

create or replace function flight.notify_tick() returns void language plpgsql set search_path='' as $$
begin
  if not pg_try_advisory_xact_lock(716448056) then return;end if;
  perform flight.notify_finish();
  if not exists(select 1 from flight.bot_outbox where kind='probe' and
        (state in ('pending','running') or created_at>now()-case when flight.notify_ready()
            then interval '15 minutes' else interval '5 minutes' end)) then
    insert into flight.bot_outbox(kind) values('probe');
  end if;
  if flight.notify_ready() then
    perform flight.notify_collect();
    perform flight.notify_first(now());
  else
    update flight.bot_outbox set state='skipped',finished_at=now(),payload='{}'
      where kind='reminder' and state='pending';
    -- Do not send an old backlog on initial configuration.
    update flight.bot_events set batched=true where not batched;
  end if;
  update flight.bot_events set item=null where item is not null and at<now()-interval '48 hours';
  perform flight.notify_ship();
end $$;
