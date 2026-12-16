-- Privileged entry points belong to an unprivileged NOLOGIN role with RLS.
-- Device and invitation keys have separate purposes. Only SHA-256 digests are retained.
create function flight.hash(value text) returns bytea language sql immutable strict set search_path='' as
$$ select sha256(convert_to(value,'UTF8')) $$;

create function flight.issue(who uuid, kind text) returns text language plpgsql set search_path='' as $$
declare secret text := replace(gen_random_uuid()::text,'-','');
begin
  if kind='session' then
    secret:=secret||replace(gen_random_uuid()::text,'-','');
  else
    update flight.access_keys set revoked_at=now() where member_id=who and purpose=kind and revoked_at is null;
  end if;
  insert into flight.access_keys(digest,member_id,purpose,expires_at)
  values(flight.hash(secret),who,kind,now()+case kind
    when 'session' then interval '30 days' when 'device' then interval '5 minutes'
    when 'recovery' then interval '180 days' else interval '72 hours' end);
  return secret;
end $$;

create function flight.context(m flight.members) returns void language plpgsql set search_path='' as $$
begin
  perform set_config('flight.member_id',m.id::text,true);
  perform set_config('flight.group_id',m.group_id::text,true);
  perform set_config('flight.role',m.role,true);
end $$;

create function flight.record_event(kind text, target_id text, meta jsonb default '{}')
returns void language plpgsql set search_path='' as $$
begin
  insert into flight.audit(group_id,actor,action,target,details)
  values(flight.gid(),flight.mid(),kind,target_id,meta);
  update flight.groups set version=version+1 where id=flight.gid();
end $$;

create function flight.check_device(token text) returns flight.members language plpgsql set search_path='' as $$
declare m flight.members;
begin
  if length(token)=64 then
    select u.* into m from flight.access_keys k join flight.members u on u.id=k.member_id
      where k.digest=flight.hash(token) and k.purpose='session' and k.revoked_at is null
      and k.expires_at>now() and u.status='active';
  end if;
  if m.id is null then raise exception 'LOGIN_REQUIRED'; end if;
  perform flight.context(m);
  return m;
end $$;

create function flight.login(code text, tg bigint default null) returns jsonb language plpgsql set search_path='' as $$
declare m flight.members; k flight.access_keys;
begin
  if coalesce(code,'')<>'' then
    if length(code)<>32 then raise exception 'INVALID_CODE'; end if;
    select * into k from flight.access_keys where digest=flight.hash(code) and purpose in ('invite','device','recovery')
      and revoked_at is null and expires_at>now() for update;
    if not found then raise exception 'INVALID_CODE'; end if;
    select * into m from flight.members where id=k.member_id for update;
    if m.status<>(case when k.purpose='invite' then 'pending' else 'active' end)
       or (k.purpose='invite' and m.telegram_id is not null and tg is distinct from m.telegram_id)
       or (tg is not null and m.telegram_id is not null and m.telegram_id<>tg) then raise exception 'INVALID_CODE'; end if;
    update flight.access_keys set revoked_at=now() where digest=k.digest;
    if k.purpose='recovery' then
      update flight.access_keys set revoked_at=now() where member_id=m.id and revoked_at is null;
    end if;
    update flight.members set status='active',telegram_id=coalesce(telegram_id,tg),version=version+1
      where id=m.id returning * into m;
  elsif tg is not null then
    select * into m from flight.members where telegram_id=tg and status='active' for update;
    if not found then raise exception 'INVITE_REQUIRED'; end if;
  else
    raise exception 'INVALID_CODE';
  end if;
  perform flight.context(m);
  insert into flight.profile(member_id) values(m.id) on conflict do nothing;
  perform flight.record_event('login.'||coalesce(k.purpose,'telegram'),m.id::text);
  return jsonb_build_object('token',flight.issue(m.id,'session'),'id',m.id,'group_id',m.group_id);
end $$;

create function flight.telegram(op text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare tid bigint:=(args->>'telegram_id')::bigint; m flight.members; bot bigint;
begin
  select bot_id into bot from flight.telegram_config;
  if op='config' then return jsonb_build_object('bot_id',bot); end if;
  if bot is null or bot is distinct from (args->>'bot_id')::bigint or tid is null or tid<=0
    or coalesce(args->>'proof','') !~ '^[a-f0-9]{64}$' then raise exception 'TELEGRAM_DISABLED'; end if;
  delete from flight.telegram_proofs where created_at<now()-interval '10 minutes';
  insert into flight.telegram_proofs(digest) values(decode(args->>'proof','hex')) on conflict do nothing;
  if not found then raise exception 'REPLAY'; end if;
  if op='login' then return flight.login(args->>'code',tid); end if;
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

create function flight.roster(op text, args jsonb, me flight.members)
returns jsonb language plpgsql set search_path='' as $$
declare m flight.members; code text; new_role text:=coalesce(args->>'role','student');
  full_name text:=btrim(args->>'name'); handle text:=ltrim(btrim(coalesce(args->>'username','')),'@');
begin
  if not flight.staff() then raise exception 'DENIED'; end if;
  if op='invite' then
    if new_role not in ('student','starosta') or (new_role='starosta' and me.role<>'admin') then raise exception 'DENIED'; end if;
    insert into flight.members(group_id,name,username,role) values(me.group_id,full_name,handle,new_role) returning * into m;
    code:=flight.issue(m.id,'invite');
  else
    select * into m from flight.members where id=(args->>'id')::uuid and group_id=me.group_id for update;
    if not found or m.id=me.id or m.role='admin' or (me.role<>'admin' and m.role<>'student') then raise exception 'DENIED'; end if;
    if m.version is distinct from (args->>'version')::integer then raise exception 'CONFLICT'; end if;
    if op='rename' then
      update flight.members set name=full_name,username=handle,version=version+1 where id=m.id;
    elsif op='role' and me.role='admin' and new_role in ('starosta','student') and m.status='active' then
      update flight.members set role=new_role,version=version+1 where id=m.id;
    elsif op='revoke' or (op='reissue' and (m.status='pending' or me.role='admin')) then
      update flight.access_keys set revoked_at=now() where member_id=m.id and revoked_at is null;
      update flight.members set status=case when op='revoke' then 'revoked' else 'pending' end,
        version=version+1 where id=m.id;
      if op='reissue' then code:=flight.issue(m.id,'invite'); end if;
    else raise exception 'DENIED';
    end if;
  end if;
  perform flight.record_event('member.'||op,m.id::text,jsonb_build_object('role',case when op='role' then new_role else m.role end));
  return jsonb_build_object('id',m.id,'code',code,'bound',m.telegram_id is not null);
end $$;

-- Compare each modified field with its base. Concurrent edits of independent fields merge.
create function flight.patch(changes jsonb) returns jsonb language plpgsql set search_path='' as $$
declare p flight.profile; key_name text; item jsonb; conflicts text[]:='{}';
begin
  if jsonb_typeof(changes) is distinct from 'object' or octet_length(changes::text)>550000 then raise exception 'INVALID_DATA'; end if;
  select * into strict p from flight.profile where member_id=flight.mid() for update;
  for key_name,item in select * from jsonb_each(changes) loop
    if key_name !~ '^(done|pins_hw|pins_subj|auto_done|order|views|dismissed|(points|notes)_[A-Za-z0-9_-]{1,100})$'
      or jsonb_typeof(item->'value') is distinct from
        (case when key_name like 'points\_%' or key_name like 'notes\_%' then 'string' else 'array' end)
      then raise exception 'INVALID_DATA'; end if;
    if coalesce(p.data->key_name,'null'::jsonb)<>coalesce(item->'base','null'::jsonb)
       and (p.data->key_name) is distinct from item->'value' then
      conflicts:=array_append(conflicts,key_name);
    else p.data:=jsonb_set(p.data,array[key_name],item->'value'); end if;
  end loop;
  update flight.profile set data=p.data,version=version+1 where member_id=flight.mid() and data<>p.data;
  return jsonb_build_object('data',p.data,'conflicts',conflicts);
end $$;


create function flight.attend(op text, args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare a public.attendance; pair public.schedule; student flight.members;
  local_now timestamp:=clock_timestamp() at time zone 'Europe/Moscow'; source_name text;
begin
  if op='mark' then
    select * into pair from public.schedule where id=args->>'pair' and archived_at is null for share;
    if not found or pair.date::date>local_now::date or pair.date is null or
      (coalesce(pair.w,'both')<>'both' and (pair.w='num')<>(extract(week from pair.date::date)::int%2=1))
      then raise exception 'INVALID_PAIR'; end if;
    source_name:=case when args->>'member' is null then 'self' else 'manual' end;
    if source_name='manual' and not flight.staff() then raise exception 'DENIED'; end if;
    if source_name='self' and (pair.date::date<>local_now::date or pair.time_start is null or pair.time_end is null or
      local_now::time<pair.time_start::time or local_now::time>=pair.time_end::time) then raise exception 'OUTSIDE_CLASS'; end if;
    select * into student from flight.members where id=coalesce((args->>'member')::uuid,flight.mid())
      and status='active' and group_id=flight.gid();
    if not found then raise exception 'DENIED'; end if;
    insert into public.attendance(group_id,member_id,pair_id,day,subject,student,time,start,source)
    values(flight.gid(),student.id,pair.id,pair.date,pair.subject,student.name,to_char(local_now,'HH24:MI'),pair.time_start,source_name)
      on conflict (group_id,member_id,pair_id) do nothing returning * into a;
    if not found then raise exception 'ALREADY_MARKED'; end if;
  elsif flight.staff() and op in ('unmark','restore_mark') then
    update public.attendance set archived_at=case when op='unmark' then now() else null end,revision=revision+1
      where id=(args->>'id')::uuid and (archived_at is null)=(op='unmark')
      and revision=(args->>'revision')::int returning * into a;
    if not found then raise exception 'CONFLICT'; end if;
  else raise exception 'DENIED';
  end if;
  perform flight.record_event('attendance.'||op,a.id::text,to_jsonb(a) ||
    jsonb_build_object('action',case op when 'unmark' then 'delete' when 'restore_mark' then 'restore' else 'add' end));
  return to_jsonb(a);
end $$;

-- The only dynamic identifiers below come from fixed allowlists, never a request field.
create function flight.edit(op text, args jsonb, me flight.members) returns jsonb language plpgsql set search_path='' as $$
declare t text:=args->>'table'; r jsonb; fields text[]; names text; result jsonb:='[]'; new_rev int;
  rid text; rev int; img text; utc_time timestamptz;
begin
  if not flight.staff() or (op<>'save' and me.role<>'admin') then raise exception 'DENIED'; end if;
  fields:=case t
    when 'schedule' then array['date','time_start','time_end','subject','type','teacher','room','note','w']
    when 'homework' then array['subject','text','deadline','urgent']
    when 'subjects' then array['name','color','auto','teacher','lessons','exam','cheat','sc']
    when 'materials' then array['subject','category','caption','url','kind','body'] end;
  if fields is null or jsonb_typeof(args->'rows') is distinct from 'array' or jsonb_array_length(args->'rows') not between 1 and 150
    or octet_length(args::text)>6000000 then raise exception 'INVALID_DATA'; end if;
  select string_agg(quote_ident(f),',') into names from unnest(fields) f;
  -- Serialize group edits, including checks for a subject that is still in use.
  perform 1 from flight.groups where id=me.group_id for update;
  for r in select * from jsonb_array_elements(args->'rows') loop
    rid:=r->>'id'; rev:=coalesce((r->>'revision')::int,0);new_rev:=null;
    if coalesce(rid,'') !~ '^[A-Za-z0-9_-]{1,100}$' then raise exception 'INVALID_DATA'; end if;
    if op='save' then
      if t in ('homework','materials') and not exists
        (select 1 from public.subjects where id=r->>'subject' and archived_at is null) then raise exception 'INVALID_SUBJECT'; end if;
      if t='schedule' and (coalesce(trim(r->>'subject'),'')='' or coalesce(r->>'date','') !~ '^\d{4}-\d\d-\d\d$'
          or (r->>'date')::date is null or coalesce(r->>'w','') not in ('num','den','both')
          or coalesce(r->>'time_start','') !~ '^([01]\d|2[0-3]):[0-5]\d$' or coalesce(r->>'time_end','') !~ '^([01]\d|2[0-3]):[0-5]\d$'
          or (r->>'time_start')>=(r->>'time_end')) then raise exception 'INVALID_PAIR'; end if;
      if t='homework' and (coalesce(trim(r->>'text'),'')='' or (nullif(r->>'deadline','') is not null and
        (r->>'deadline' !~ '^\d{4}-\d\d-\d\d$' or (r->>'deadline')::date is null))) then raise exception 'INVALID_DATA'; end if;
      if t='subjects' and coalesce(trim(r->>'name'),'')='' then raise exception 'INVALID_SUBJECT'; end if;
      if t='materials' then
        if coalesce(trim(r->>'caption'),'')='' then raise exception 'INVALID_DATA'; end if;
        if r->>'kind'='photo' then
          img:=r->>'url';
          if rev=0 then
            if coalesce(img,'') !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or length(img)>1250000 then raise exception 'INVALID_IMAGE'; end if;
            insert into flight.photos(group_id,id,data) values(me.group_id,rid,img);
          elsif not exists(select 1 from flight.photos where id=rid) then raise exception 'INVALID_IMAGE'; end if;
          r:=r||'{"url":"","body":""}'::jsonb;
        elsif r->>'kind'='link' and coalesce(r->>'url','') ~ '^https?://[^[:space:]]+$' then
          r:=r||'{"body":""}'::jsonb;
        elsif r->>'kind'='note' and coalesce(trim(r->>'body'),'')<>'' then
          r:=r||'{"url":""}'::jsonb;
        else raise exception 'INVALID_LINK'; end if;
      end if;
      if octet_length(r::text)>120000 then raise exception 'INVALID_DATA'; end if;
      if rev=0 then
        execute format('insert into public.%1$I (id,group_id,%2$s) select $1,flight.gid(),%2$s from jsonb_populate_record(null::public.%1$I,$2) returning revision',t,names)
          into new_rev using rid,r;
      else
        execute format('update public.%1$I set (%2$s)=(select %2$s from jsonb_populate_record(null::public.%1$I,$2)), revision=revision+1 where id=$1 and revision=$3 and archived_at is null returning revision',t,names)
          into new_rev using rid,r,rev;
      end if;
    else
      if op='archive' and t='subjects' and (exists(select 1 from public.homework where subject=rid and archived_at is null)
        or exists(select 1 from public.materials where subject=rid and archived_at is null)) then raise exception 'SUBJECT_IN_USE'; end if;
      if op='restore' and t in ('homework','materials') then
        if not exists(select 1 from public.subjects where archived_at is null and id=case t
          when 'homework' then (select subject from public.homework where id=rid) else (select subject from public.materials where id=rid) end)
          then raise exception 'INVALID_SUBJECT'; end if;
      end if;
      utc_time:=case when op='archive' then now() else null end;
      execute format('update public.%I set archived_at=$3, revision=revision+1 where id=$1 and revision=$2 and (archived_at is null)=$4 returning revision',t)
        into new_rev using rid,rev,utc_time,op='archive';
    end if;
    if new_rev is null then raise exception 'CONFLICT'; end if;
    perform flight.record_event(t||'.'||op,rid,jsonb_build_object('revision',new_rev));
    result:=result||jsonb_build_object('id',rid,'revision',new_rev);
  end loop;
  return result;
end $$;


create function flight.snapshot(me flight.members, args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare g flight.groups; p flight.profile; v text; result jsonb;
begin
  select * into strict g from flight.groups where id=me.group_id;
  select * into strict p from flight.profile where member_id=me.id;
  v:=concat(g.version,':',me.version,':',p.version);
  result:=jsonb_build_object('version',v,'time',clock_timestamp());
  if v=args->>'version' then return result; end if;
  result:=result||jsonb_build_object(
    'me',jsonb_build_object('id',me.id,'name',me.name,'role',me.role,'group_id',g.id,'group',g.label,'linked',me.telegram_id is not null),
    'profile',p.data,'contacts',g.contacts,'events',g.events,
    'db',jsonb_build_object(
      'schedule',coalesce((select jsonb_agg(s order by s.date,s.time_start) from public.schedule s where archived_at is null),'[]'),
      'subjects',coalesce((select jsonb_agg(s order by s.name) from public.subjects s where archived_at is null),'[]'),
      'materials',coalesce((select jsonb_agg(s order by s.created_at desc) from public.materials s where archived_at is null),'[]'),
      'homework',coalesce((select jsonb_agg(s order by s.deadline,s.id) from public.homework s where archived_at is null),'[]')),
    'marks',coalesce((select jsonb_agg(to_jsonb(a)||jsonb_build_object('at',a.created_at at time zone 'Europe/Moscow') order by a.created_at)
        from public.attendance a where archived_at is null and a.member_id=me.id),'[]'));
  if flight.staff() then
    result:=result||jsonb_build_object(
      'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'role',m.role,'status',m.status,'name',m.name,
        'username',m.username,'linked',m.telegram_id is not null,'version',m.version) order by m.name)
        from flight.members m where m.group_id=me.group_id),'[]'),
      'history',coalesce((select jsonb_agg(x) from (
         select a.action,a.target,a.at at time zone 'Europe/Moscow' as at,m.name as actor
         from flight.audit a join flight.members m on a.actor=m.id
         order by a.seq desc limit 100) x),'[]'));
  end if;
  return result;
end $$;

create function flight.journal(day_key text) returns jsonb language plpgsql set search_path='' as $$
begin
  if not flight.staff() then raise exception 'DENIED'; end if;
  return jsonb_build_object(
    'marks',coalesce((select jsonb_agg(to_jsonb(a)||jsonb_build_object('at',a.created_at at time zone 'Europe/Moscow') order by a.created_at)
      from public.attendance a where a.day=day_key and a.archived_at is null),'[]'),
    'events',coalesce((select jsonb_agg(a.details||jsonb_build_object('at',a.at at time zone 'Europe/Moscow','actor',m.name) order by a.seq)
      from flight.audit a join flight.members m on m.id=a.actor where a.action like 'attendance.%' and a.details->>'day'=day_key),'[]'));
end $$;

create function flight.dispatch(op text, token text, args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare me flight.members;
begin
  if op='login' then return flight.login(args->>'code'); end if;
  me:=flight.check_device(token);
  case
    when op='snapshot' then return flight.snapshot(me,args);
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
end $$;

create function public.flight(op text, token text default '', args jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$ select flight.dispatch(op,token,args) $$;
create function public.flight_telegram(op text, args jsonb)
returns jsonb language sql security invoker set search_path='' as $$ select flight.telegram(op,args) $$;
revoke all on function public.flight(text,text,jsonb), public.flight_telegram(text,jsonb) from public,anon,authenticated,service_role;
revoke execute on all functions in schema flight from public, anon,authenticated,service_role;
grant execute on all functions in schema flight to flight_runtime;
grant create on schema flight to flight_runtime;
alter function flight.dispatch(text,text,jsonb) owner to flight_runtime;
alter function flight.telegram(text,jsonb) owner to flight_runtime;
revoke create on schema flight from flight_runtime;
grant execute on function flight.dispatch(text,text,jsonb) to anon;
grant execute on function flight.telegram(text,jsonb) to service_role;

