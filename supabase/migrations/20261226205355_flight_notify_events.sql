-- Shared, short-lived change history. Only academic fields enter the queue.
create table flight.bot_events (
  seq bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp(), group_id uuid not null references flight.groups,
  item jsonb, batched boolean not null default false
);
alter table flight.bot_events enable row level security;
revoke all on flight.bot_events from public,anon,authenticated,service_role,flight_runtime;
create index bot_events_group on flight.bot_events(group_id,at desc);
create index bot_events_batch on flight.bot_events(seq) where not batched;
create index bot_events_retention on flight.bot_events(at) where item is not null;
grant insert(group_id,item),select on flight.bot_events to flight_runtime;
create policy group_events_read on flight.bot_events for select to flight_runtime using(group_id=(select flight.gid()));
create policy group_events_write on flight.bot_events for insert to flight_runtime
  with check (group_id=(select flight.gid()) and (select flight.can_edit()));

create function flight.notify_fields(t text,r jsonb) returns jsonb language sql stable strict set search_path='' as $$
  select jsonb_build_object('subgroup',coalesce(r->>'subgroup',''),'archived',r->>'archived_at' is not null) ||
    case when t='schedule' then jsonb_build_object(
      'subject',left(r->>'subject',180),'date',r->>'date','start',r->>'time_start','end',r->>'time_end',
      'room',coalesce(r->>'room',''),'status',coalesce(r->>'teacher_status','unknown'),
      'teacher',coalesce(r->>'teacher',''),'type',r->>'type','week',coalesce(r->>'w','both'),
      'brief',md5(jsonb_build_array(coalesce(r->>'plan',''),coalesce(r->>'questions',''),coalesce(r->>'note',''),coalesce(r->>'source_link',''))::text))
    else jsonb_build_object(
      'subject',coalesce((select left(s.name,180) from public.subjects s
         where s.id=r->>'subject' and s.group_id=(r->>'group_id')::uuid),r->>'subject'),
      'deadline',coalesce(r->>'deadline',''),'text',left(r->>'text',240),
      'urgent',coalesce(r->>'urgent','false'),'brief',md5(r->>'text'))
    end
$$;
revoke all on function flight.notify_fields(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function flight.notify_fields(text,jsonb) to flight_runtime;
create function flight.notify_record() returns trigger language plpgsql set search_path='' as $$
declare a jsonb; b jsonb; kind text; today text:=(now() at time zone 'Europe/Moscow')::date::text;
begin
  if tg_table_name='schedule' then
    kind:='pair';
    if new.w in ('num','den') and new.date ~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$'
       and (new.w='num')<>(extract(week from new.date::date)::int%2=1) then return new;end if;
    if new.date<today and (tg_op='INSERT' or old.date<today) then return new; end if;
  else
    kind:='task';
  end if;
  b:=flight.notify_fields(tg_table_name,to_jsonb(new));
  if tg_op='UPDATE' then a:=flight.notify_fields(tg_table_name,to_jsonb(old));end if;
  if a is not distinct from b or (a is null and new.archived_at is not null) then return new;end if;
  insert into flight.bot_events(group_id,item) values(new.group_id,jsonb_build_object(
    'kind',kind,'id',new.id,'before',a,'after',b));
  return new;
end $$;
revoke all on function flight.notify_record() from public,anon,authenticated,service_role,flight_runtime;
create trigger notify_class after insert or update on public.schedule for each row execute function flight.notify_record();
create trigger notify_task after insert or update on public.homework for each row execute function flight.notify_record();

-- A reissued invitation cannot revive an earlier subscription.
create policy suspended_read on flight.bot_preferences for select to flight_runtime using(
  group_id=(select flight.gid()) and (select flight.staff()) and
  exists(select from flight.members m where m.id=member_id and m.status<>'active'));
create policy suspended_pause on flight.bot_preferences for update to flight_runtime using(
  group_id=(select flight.gid()) and (select flight.staff()) and
  exists(select from flight.members m where m.id=member_id and m.status<>'active'))
  with check (not enabled and group_id=(select flight.gid()) and (select flight.staff()));
create function flight.notify_pause() returns trigger language plpgsql set search_path='' as $$
begin
  update flight.bot_preferences set enabled=false,version=version+1 where member_id=new.id and enabled;
  return new;
end $$;
revoke all on function flight.notify_pause() from public,anon,authenticated,service_role,flight_runtime;
create trigger notify_pause after update of status,telegram_id on flight.members for each row
  when (new.status<>'active' or (old.telegram_id is not null and old.telegram_id is distinct from new.telegram_id))
  execute function flight.notify_pause();

create function flight.notify_matches(chosen text,subgroup text) returns boolean language sql immutable set search_path='' as $$
  select coalesce(chosen,'')='' or coalesce(subgroup,'')='' or
    replace(lower(regexp_replace(btrim(chosen),'[[:space:]]+',' ','g')),'ё','е')=
    replace(lower(regexp_replace(btrim(subgroup),'[[:space:]]+',' ','g')),'ё','е')
$$;
revoke all on function flight.notify_matches(text,text) from public,anon,authenticated,service_role;
grant execute on function flight.notify_matches(text,text) to flight_runtime;
create function flight.notify_ready() returns boolean language sql stable set search_path='' as $$
  select coalesce((select o.state='ready' and o.finished_at>now()-interval '25 minutes'
    from flight.bot_outbox o where o.kind='probe' and o.finished_at is not null order by o.created_at desc limit 1),false)
$$;
revoke all on function flight.notify_ready() from public,anon,authenticated,service_role;
grant execute on function flight.notify_ready() to flight_runtime;
create function flight.notify_settings(op text,args jsonb, me flight.members) returns jsonb language plpgsql set search_path='' as $$
declare p flight.bot_preferences; ready boolean:=flight.notify_ready(); g text; last_delivery jsonb; changes jsonb;
begin
  select coalesce(data->>'english_group','') into g from flight.profile where member_id=me.id;
  if op='subscribe' then
    if jsonb_typeof(args) is distinct from 'object' or exists (
      select from unnest(array['enabled','night','classes','tasks','digest']) key
        where jsonb_typeof(args->key) is distinct from 'boolean')
       or ((args->>'enabled')::boolean and not ((args->>'classes')::boolean or
            (args->>'tasks')::boolean or (args->>'digest')::boolean)) then raise exception 'INVALID_DATA'; end if;
    perform 1 from flight.members where id=me.id and status='active'
      and (telegram_id is not null or not (args->>'enabled')::boolean) for update;
    if not found then raise exception 'BIND_DENIED';end if;
    select * into p from flight.bot_preferences where member_id=me.id for update;
    if coalesce(p.version,0) is distinct from (args->>'version')::int then raise exception 'CONFLICT';end if;
    insert into flight.bot_preferences as cur(member_id,group_id,enabled,classes,tasks,digest,night,subgroup)
    values(me.id,me.group_id,(args->>'enabled')::boolean,(args->>'classes')::boolean,(args->>'tasks')::boolean,
      (args->>'digest')::boolean,(args->>'night')::boolean,g)
    on conflict(member_id) do update set enabled=excluded.enabled,classes=excluded.classes,tasks=excluded.tasks,
      digest=excluded.digest,night=excluded.night,version=cur.version+1,subgroup=excluded.subgroup,since=clock_timestamp();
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
    select seq,jsonb_build_object('at',at,'kind',item->>'kind','id',item->>'id',
      'before',nullif(item->'before','null'::jsonb)- 'brief','after',(item->'after')- 'brief') as entry
      from flight.bot_events where group_id=me.group_id and item is not null
        and at>now()-interval '48 hours' and flight.notify_matches(g,item#>>'{after,subgroup}')
      order by at desc,seq desc limit 30
  ) x;
  return jsonb_build_object('ready',ready,'version',coalesce(p.version,0),'enabled',coalesce(p.enabled,false),
    'classes',coalesce(p.classes,true),'tasks',coalesce(p.tasks,true),'night',coalesce(p.night,true),
    'digest',coalesce(p.digest,false),'last',last_delivery,'changes',changes);
end $$;
revoke all on function flight.notify_settings(text,jsonb,flight.members) from public,anon,authenticated,service_role;
grant execute on function flight.notify_settings(text,jsonb,flight.members) to flight_runtime;

-- One summary per minute and member. Multiple edits of the same lesson collapse into a single diff.
create function flight.notify_collect(moment timestamptz default now()) returns void language plpgsql set search_path='' as $$
declare local_now timestamp:=moment at time zone 'Europe/Moscow'; tomorrow date:=local_now::date+1;
begin
  with fresh as (
    update flight.bot_events set batched=true where not batched returning group_id,seq,at,item
  ), per_person as (
    select b.member_id,b.version,b.subgroup,e.seq,e.item,
      first_value(e.item->'before') over changes as original,
      row_number() over backwards as pos
    from fresh e join flight.bot_preferences b on b.group_id=e.group_id and b.enabled and e.at>=b.since
      join flight.members m on m.id=b.member_id and m.status='active' and m.telegram_id is not null
    where e.at>moment-interval '2 hours'
      and case when e.item->>'kind'='pair' then b.classes else b.tasks end
      and flight.notify_matches(b.subgroup,e.item#>>'{after,subgroup}')
    window changes as (partition by b.member_id,e.item->>'kind',e.item->>'id' order by e.seq),
      backwards as (partition by b.member_id,e.item->>'kind',e.item->>'id' order by e.seq desc)
  ), final as (
    select member_id,version,subgroup,jsonb_set(item,'{before}',original) as data,
      row_number() over(partition by member_id order by seq desc) as n
    from per_person where pos=1 and (item->'after') is distinct from original
      and not (original='null'::jsonb and item#>>'{after,archived}'='true')
  )
  insert into flight.bot_outbox(member_id,version,kind,subgroup,payload)
    select member_id,version,'changes',subgroup,jsonb_build_object('total',count(*),
      'items',jsonb_agg(data order by n) filter(where n<=4))
    from final group by member_id,version,subgroup;

  if local_now::time>=time '20:00' and local_now::time<time '20:15' then
    with plans as (
      select b.member_id,b.version,b.subgroup,
        array(select jsonb_build_object('start',s.time_start,'subject',left(s.subject,120),'room',s.room)
          from public.schedule s where s.group_id=b.group_id and s.archived_at is null
            and s.date=tomorrow::text and coalesce(s.teacher_status,'')<>'cancelled'
            and (coalesce(s.w,'both')='both' or (s.w='num')=(extract(week from tomorrow)::int%2=1))
            and flight.notify_matches(b.subgroup,s.subgroup) order by s.time_start,s.id) as pairs,
        array(select left(h.text,160) from public.homework h where h.group_id=b.group_id and h.archived_at is null
          and h.deadline=tomorrow::text and flight.notify_matches(b.subgroup,h.subgroup)
          and coalesce(p.data->>('stage_'||h.id),case when (p.data->'done') ? h.id then 'accepted' else 'active' end)<>'accepted'
          order by h.urgent desc nulls last,h.id) as tasks
      from flight.bot_preferences b join flight.members m on b.member_id=m.id
        join flight.profile p on p.member_id=m.id
        where b.enabled and b.digest and m.status='active' and m.telegram_id is not null and
        not exists(select 1 from flight.bot_outbox where member_id=b.member_id and digest_for=tomorrow)
    )
    insert into flight.bot_outbox(member_id,version,kind,subgroup,payload,digest_for)
      select member_id,version,'digest',subgroup,jsonb_build_object('date',tomorrow,'pairs',pairs[1:8],
        'more',greatest(0,cardinality(pairs)-8),'tasks',tasks[1:5],'extra',greatest(0,cardinality(tasks)-5)),tomorrow
      from plans where cardinality(pairs)+cardinality(tasks)>0 on conflict(member_id,digest_for) do nothing;
  end if;
end $$;
revoke all on function flight.notify_collect(timestamptz) from public,anon,authenticated,service_role,flight_runtime;
create function flight.notify_tick() returns void language plpgsql set search_path='' as $$
begin
  if not pg_try_advisory_xact_lock(716448056) then return;end if;
  perform flight.notify_finish();
  if not exists(select 1 from flight.bot_outbox where kind='probe' and
        (state in ('pending','running') or created_at>now()-case when flight.notify_ready()
            then interval '15 minutes' else interval '5 minutes' end)) then
    insert into flight.bot_outbox(kind) values('probe');
  end if;
  if flight.notify_ready() then perform flight.notify_collect();
  else
    -- Do not send an old backlog on initial configuration.
    update flight.bot_events set batched=true where not batched;
  end if;
  update flight.bot_events set item=null where item is not null and at<now()-interval '48 hours';
  perform flight.notify_ship();
end $$;
revoke all on function flight.notify_tick() from public,anon,authenticated,service_role,flight_runtime;

CREATE OR REPLACE FUNCTION flight.dispatch(op text, token text, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me flight.members;
begin
  if op='login' then return flight.login(args->>'code'); end if;
  me:=flight.check_device(token);
  case
    when op in ('preferences','subscribe','notify_test') then return flight.notify_settings(op,args,me);
    when op='snapshot' then return flight.snapshot(me,args);
    when op='editor' then return flight.editor_access(me,args);
    when op='mai' then return flight.mai_review(me,args);
    when op='journal' then return flight.journal(args->>'day');
    when op='photo' then return (select to_jsonb(p.data) from flight.photos p join public.materials m on m.id=p.id
      where p.id=args->>'id' and m.kind='photo' and m.archived_at is null);
    when op='profile' then return flight.patch(args->'changes');
    when op in ('invite','reissue','revoke','role','rename') then return flight.roster(op,args,me);
    when op in ('save','archive','restore') then return flight.edit(op,args,me);
    when op in ('mark','unmark','restore_mark') then return flight.attend(op,args);
    when op in ('device','recovery') then
      perform 1 from flight.members where id=me.id for update;
      perform flight.record_event('issue.'||op,me.id::text);
      return jsonb_build_object('code',flight.issue(me.id,op));
    when op in ('logout','logout_all') then
      update flight.access_keys set revoked_at=now() where member_id=me.id and revoked_at is null
        and (digest=flight.hash(token) or (op='logout_all' and purpose in ('device','session')));
      perform flight.record_event(op,me.id::text);
      return '{"ok":true}';
    else raise exception 'DENIED';
  end case;
end $function$;
select cron.schedule('flight-telegram-notifications','* * * * *','select flight.notify_tick()');
notify pgrst,'reload schema';
