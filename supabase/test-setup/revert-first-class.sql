-- Restore the two older handlers, keep user settings and the delivery ledger.
create or replace function flight.notify_tick() returns void language plpgsql set search_path='' as $$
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
create or replace function flight.notify_settings(op text,args jsonb, me flight.members) returns jsonb language plpgsql set search_path='' as $$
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
    select seq,jsonb_build_object('seq',seq,'at',at,'kind',item->>'kind','id',item->>'id',
      'before',nullif(item->'before','null'::jsonb)- 'brief','after',(item->'after')- 'brief') as entry
      from flight.bot_events where group_id=me.group_id and item is not null
        and at>now()-interval '48 hours' and flight.notify_matches(g,item#>>'{after,subgroup}')
      order by at desc,seq desc limit 30
  ) x;
  return jsonb_build_object('ready',ready,'version',coalesce(p.version,0),'enabled',coalesce(p.enabled,false),
    'classes',coalesce(p.classes,true),'tasks',coalesce(p.tasks,true),'night',coalesce(p.night,true),
    'digest',coalesce(p.digest,false),'last',last_delivery,'changes',changes);
end $$;
