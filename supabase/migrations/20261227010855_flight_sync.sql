-- Additive, backwards-compatible RPC upgrade. No changes to existing rows or sessions.
alter table flight.groups add column study_version bigint not null default 1,
  add column assessments jsonb not null default '{}';
grant update(study_version,assessments) on flight.groups to flight_runtime;
-- Keep an independent revision for the four academic lists, even for an import.
create function flight.study_changed() returns trigger language plpgsql set search_path='' as $$
begin
  update flight.groups set study_version=study_version+1 where id=new.group_id;
  return new;
end $$;
revoke all on function flight.study_changed() from public,anon,authenticated,service_role;
do $$
declare t text;
begin
  foreach t in array array['schedule','subjects','homework','materials'] loop
    execute format('create trigger study_changed after insert or update on public.%I for each row execute function flight.study_changed()',t);
  end loop;
end $$;

-- Admin aggregate only. No payload, ticket, job identifier or recipient in the result.
alter table flight.bot_outbox add column probe_reason text;
grant select(probe_reason) on flight.bot_outbox to flight_runtime;
create policy group_pending_for_admin on flight.bot_outbox for select to flight_runtime using (
  (select current_setting('flight.role',true))='admin' and state in ('pending','running')
  and exists(select from flight.members m where m.id=member_id and m.group_id=(select flight.gid()))
);
create or replace function flight.notify_finish() returns void language plpgsql set search_path='' as $$
declare j record; info jsonb; outcome text; pause_for int;
begin
  for j in
    select o.*,r.status_code,r.content from flight.bot_outbox o
      left join net._http_response r on r.id=o.job
      where o.state='running' and (r.id is not null or o.started_at<now()-interval '90 seconds')
      for update of o skip locked
  loop
    info:='{}';
    if j.status_code=200 and j.content is json object then info:=j.content::jsonb;end if;
    outcome:=info->>'state';
    if j.claimed_at is null then outcome:='unclaimed';
    elsif outcome is null or outcome not in ('sent','ready','blocked','skipped','limited','failed','unconfigured','unknown') then
      outcome:='unknown';
    end if;
    pause_for:=case when outcome='limited' and info->>'wait' ~ '^[0-9]{1,5}$'
      then greatest(60,(info->>'wait')::int) else 60 end;
    if outcome in ('unclaimed','limited') and j.attempts<3 then
      update flight.bot_outbox set state='pending',ticket_hash=null,job=null,
        due_at=now()+make_interval(secs=>pause_for) where id=j.id;
    else
      update flight.bot_outbox set state=outcome,
        probe_reason=case when j.kind='probe' and info->>'reason' in ('missing','format','bot_id','identity','rejected') then info->>'reason' end,
        finished_at=clock_timestamp(),payload='{}',ticket_hash=null where id=j.id;
      if outcome='blocked' then
        update flight.bot_preferences set enabled=false,version=version+1 where member_id=j.member_id and version=j.version;
      end if;
    end if;
  end loop;
  update flight.bot_outbox set state='expired',payload='{}',finished_at=now()
    where state='pending' and created_at<=now()-interval '3 hours';
  -- Retain the delivery ledger. Content is cleared on completion.
end $$;

-- Prevent an accidental recovery from the normal device form. Older clients
-- without a purpose still use the original single-use key validation.
create function flight.check_purpose(args jsonb) returns void language plpgsql set search_path='' as $$
begin
  if coalesce(args->>'code','')<>'' and args?'purpose' and not exists(
    select 1 from flight.access_keys where digest=flight.hash(args->>'code')
      and purpose=args->>'purpose' and purpose in ('invite','device','recovery')
      and revoked_at is null and expires_at>now() for update
  ) then raise exception 'INVALID_CODE'; end if;
end $$;
revoke all on function flight.check_purpose(jsonb) from public,anon,authenticated,service_role;
grant execute on function flight.check_purpose(jsonb) to flight_runtime;
create or replace function flight.telegram(op text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare tid bigint:=(args->>'telegram_id')::bigint; m flight.members; bot bigint;
begin
  select bot_id into bot from flight.telegram_config;
  if op='config' then return jsonb_build_object('bot_id',bot); end if;
  if bot is null or bot is distinct from (args->>'bot_id')::bigint or tid is null or tid<=0
    or coalesce(args->>'proof','') !~ '^[a-f0-9]{64}$' then raise exception 'TELEGRAM_DISABLED'; end if;
  delete from flight.telegram_proofs where created_at<now()-interval '10 minutes';
  insert into flight.telegram_proofs(digest) values(decode(args->>'proof','hex')) on conflict do nothing;
  if not found then raise exception 'REPLAY'; end if;
  if op='login' then perform flight.check_purpose(args); return flight.login(args->>'code',tid); end if;
  if op='bind' then
    m:=flight.check_device(args->>'token');
    update flight.members set telegram_id=tid,version=version+1 where id=m.id
      and status='active' and (telegram_id is null or telegram_id=tid);
    if not found then raise exception 'BIND_DENIED'; end if;
    perform flight.record_event('telegram.bind',m.id::text);
    return '{"ok":true}';
  end if;
  raise exception 'DENIED';
end $$;
CREATE OR REPLACE FUNCTION flight.patch(changes jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare p flight.profile; key_name text; item jsonb; conflicts text[]:='{}';
begin
  if jsonb_typeof(changes) is distinct from 'object' or octet_length(changes::text)>550000 then raise exception 'INVALID_DATA'; end if;
  select * into strict p from flight.profile where member_id=flight.mid() for update;
  for key_name,item in select * from jsonb_each(changes) loop
    if key_name !~ '^(done|pins_hw|pins_subj|auto_done|order|views|dismissed|english_group|(points|notes|stage|debt)_[A-Za-z0-9_-]{1,100})$'
      or jsonb_typeof(item->'value') is distinct from
        (case when key_name='english_group' or key_name ~ '^(points|notes|stage|debt)_' then 'string' else 'array' end)
      then raise exception 'INVALID_DATA'; end if;
    if (key_name like 'stage\_%' and item->>'value' not in ('active','ready','sent','accepted'))
       or (key_name='english_group' and length(item->>'value')>80)
       or (key_name like 'debt\_%' and length(item->>'value')>3000) then raise exception 'INVALID_DATA'; end if;
    if coalesce(p.data->key_name,'null'::jsonb)<>coalesce(item->'base','null'::jsonb)
       and (p.data->key_name) is distinct from item->'value' then
      conflicts:=array_append(conflicts,key_name);
    else p.data:=jsonb_set(p.data,array[key_name],item->'value'); end if;
  end loop;
  update flight.profile set data=p.data,version=version+1 where member_id=flight.mid() and data<>p.data;
  return jsonb_build_object('data',p.data,'conflicts',conflicts,
    'profile_version',(select version from flight.profile where member_id=flight.mid()));
end $function$;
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
CREATE OR REPLACE FUNCTION flight.snapshot(me flight.members, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare g flight.groups; p flight.profile; v text; result jsonb;
begin
  select * into strict g from flight.groups where id=me.group_id;
  select * into strict p from flight.profile where member_id=me.id;
  v:=concat(g.version,':',me.version,':',p.version);
  result:=jsonb_build_object('version',v,'time',clock_timestamp(),'study',g.study_version,
    'news',(select coalesce(max(seq),0) from flight.bot_events where group_id=me.group_id
      and at>now()-interval '48 hours' and item is not null
      and flight.notify_matches(coalesce(p.data->>'english_group',''),item#>>'{after,subgroup}')));
  if args->>'delta'='true' and split_part(args->>'version',':',1)=g.version::text
    and split_part(args->>'version',':',2)=me.version::text then
    if v<>args->>'version' then result:=result||jsonb_build_object('profile',p.data);end if;
    return result;
  end if;
  if v=args->>'version' then return result; end if;
  result:=result||jsonb_build_object(
    'me',jsonb_build_object('id',me.id,'name',me.name,'role',me.role,'group_id',g.id,'group',g.label,'editor',me.editor,'linked',me.telegram_id is not null),
    'timetable',(select jsonb_build_object('code',s.code,'enabled',s.enabled,'checked',s.checked_at,'pending',s.job is not null,
      'error',s.last_error,'report',case when flight.staff() then s.report else s.report-'review' end)
        from flight.mai_sources s where s.group_id=g.id),
    'profile',p.data,'assessments',g.assessments,'contacts',g.contacts,'events',g.events,
    'db',case when args->>'delta'='true' and args->>'study'=g.study_version::text and coalesce(args->>'version','')<>''
      then null else jsonb_build_object(
      'schedule',coalesce((select jsonb_agg(s order by s.date,s.time_start) from public.schedule s where archived_at is null),'[]'),
      'subjects',coalesce((select jsonb_agg(s order by s.name) from public.subjects s where archived_at is null),'[]'),
      'materials',coalesce((select jsonb_agg(s order by s.created_at desc) from public.materials s where archived_at is null),'[]'),
      'homework',coalesce((select jsonb_agg(s order by s.deadline,s.id) from public.homework s where archived_at is null),'[]')) end,
    'marks',coalesce((select jsonb_agg(to_jsonb(a)||jsonb_build_object('at',a.created_at at time zone 'Europe/Moscow') order by a.created_at)
        from public.attendance a where archived_at is null and a.member_id=me.id),'[]'));
  if flight.staff() then
    result:=result||jsonb_build_object(
      'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'role',m.role,'editor',m.editor,'status',m.status,'name',m.name,
        'username',m.username,'linked',m.telegram_id is not null,'version',m.version) order by m.name)
        from flight.members m where m.group_id=me.group_id),'[]'),
      'history',coalesce((select jsonb_agg(x) from (
         select a.action,a.target,a.at at time zone 'Europe/Moscow' as at,m.name as actor
         from flight.audit a join flight.members m on a.actor=m.id
         order by a.seq desc limit 100) x),'[]'));
  end if;
  return result;
end $function$;
CREATE OR REPLACE FUNCTION flight.dispatch(op text, token text, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare me flight.members;
begin
  if op='login' then perform flight.check_purpose(args); return flight.login(args->>'code'); end if;
  me:=flight.check_device(token);
  case
    when op in ('preferences','subscribe','notify_test') then return flight.notify_settings(op,args,me);
    when op='system' and me.role='admin' then
      return jsonb_build_object('ready',flight.notify_ready(),
        'last_success',(select max(finished_at) from flight.bot_outbox where kind='probe' and state='ready'),
        'probe',(select jsonb_build_object('state',state,'at',finished_at,'reason',probe_reason) from flight.bot_outbox
          where kind='probe' and finished_at is not null order by created_at desc limit 1),
        'waiting',(select count(*) from flight.bot_outbox o join flight.members m on m.id=o.member_id
          where m.group_id=me.group_id and o.state in ('pending','running')));
    when op='archives' and me.role='admin' then
      return coalesce((select jsonb_agg(x order by x.at desc) from (
        select 'schedule' as kind,id,revision,archived_at as at,concat_ws(' · ',date,time_start,subject) as title from public.schedule where archived_at is not null
        union all select 'homework',id,revision,archived_at,left(text,150) from public.homework where archived_at is not null
        union all select 'subjects',id,revision,archived_at,name from public.subjects where archived_at is not null
        union all select 'materials',id,revision,archived_at,caption from public.materials where archived_at is not null
      ) x),'[]'::jsonb);
    when op='assessment' and flight.staff() then
      if coalesce(args->>'term','') !~ '^20[0-9]{2}-(autumn|spring)$'
        or jsonb_typeof(args->'ids') is distinct from 'array' or jsonb_array_length(args->'ids')>200
        or exists(select from jsonb_array_elements_text(args->'ids') i where not exists(
          select 1 from public.subjects s where s.id=i and s.archived_at is null)) then raise exception 'INVALID_DATA';end if;
      update flight.groups set assessments=jsonb_set(assessments,array[args->>'term'],args->'ids')
        where id=me.group_id and version::text=split_part(args->>'version',':',1);
      if not found then raise exception 'CONFLICT';end if;
      perform flight.record_event('assessment.save',args->>'term');
      return '{"ok":true}';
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

notify pgrst,'reload schema';
