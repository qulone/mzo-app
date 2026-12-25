-- Keep existing membership, personal progress and manual changes intact.
alter table flight.members add column editor boolean not null default false;
alter table public.schedule
  add column teacher_status text check(teacher_status in ('unknown','confirmed','late','here','absent','cancelled')),
  add column plan text, add column questions text, add column source_link text,
  add column subgroup text, add column previous_room text, add column updated_at timestamptz,
  add column updated_by_role text, add column origin text;
alter table public.homework add column subgroup text;
update flight.groups g set label=s.code,version=g.version+1 from flight.mai_sources s
  where g.id=s.group_id and g.label='МЗО-122БВ-26' and s.code='М3О-122БВ-26';
insert into public.subjects(id,name,group_id,color)
  select 'lang','Иностранный язык',group_id,'#0E7C86' from flight.mai_sources
  where code='М3О-122БВ-26' and not exists(select 1 from public.subjects where id='lang');

create function flight.can_edit() returns boolean language sql stable set search_path='' as $$
 select flight.staff() or exists(select 1 from flight.members where id=flight.mid() and group_id=flight.gid()
   and status='active' and role='student' and editor)
$$;
revoke all on function flight.can_edit() from public,anon,authenticated,service_role;
grant execute on function flight.can_edit() to flight_runtime;
do $$
declare t text;
begin
  foreach t in array array['schedule','subjects','homework','materials'] loop
    execute format('alter policy staff_add on public.%I with check(group_id=(select flight.gid()) and (select flight.can_edit()))',t);
    execute format('alter policy staff_edit on public.%I using(group_id=(select flight.gid()) and (select flight.can_edit())) with check(group_id=(select flight.gid()) and (select flight.can_edit()))',t);
  end loop;
end $$;
alter policy photos_insert on flight.photos with check(group_id=(select flight.gid()) and (select flight.can_edit()));
-- Revoking membership must also clear the limited permission.
create function flight.reset_editor() returns trigger language plpgsql set search_path='' as $$
begin
  if new.status<>'active' or new.role<>'student' then new.editor:=false; end if;
  return new;
end $$;
revoke all on function flight.reset_editor() from public,anon,authenticated,service_role;
create trigger reset_editor before update of role,status on flight.members for each row execute function flight.reset_editor();

create function flight.editor_access(me flight.members,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare who uuid;
begin
  if me.role<>'admin' or jsonb_typeof(args->'editor') is distinct from 'boolean' then raise exception 'DENIED'; end if;
  update flight.members set editor=(args->>'editor')::boolean,version=version+1
    where id=(args->>'id')::uuid and group_id=me.group_id and role='student' and status='active'
      and version=(args->>'version')::int returning id into who;
  if not found then raise exception 'CONFLICT'; end if;
  perform flight.record_event('member.editor',who::text,jsonb_build_object('editor',args->'editor'));
  return '{"ok":true}';
end $$;
revoke all on function flight.editor_access(flight.members,jsonb) from public,anon,authenticated,service_role;
grant execute on function flight.editor_access(flight.members,jsonb) to flight_runtime;
-- Preserve the prior room until the next real room change.
create function flight.update_brief() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and coalesce(old.room,'')<>coalesce(new.room,'') then new.previous_room:=old.room; end if;
 new.updated_at:=clock_timestamp();
 new.updated_by_role:=case when current_user='flight_runtime' then
      case when flight.staff() then current_setting('flight.role',true) else 'editor' end else 'feed' end;
 return new;
end $$;
revoke all on function flight.update_brief() from public,anon,authenticated,service_role;
create trigger update_brief before update or insert on public.schedule for each row execute function flight.update_brief();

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
  return jsonb_build_object('data',p.data,'conflicts',conflicts);
end $function$;

CREATE OR REPLACE FUNCTION flight.edit(op text, args jsonb, me flight.members)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare t text:=args->>'table'; r jsonb; fields text[]; names text; result jsonb:='[]'; new_rev int;
  rid text; rev int; img text; utc_time timestamptz;
begin
  if not flight.can_edit() or (op<>'save' and me.role<>'admin') then raise exception 'DENIED'; end if;
  fields:=case t
    when 'schedule' then array['date','time_start','time_end','subject','type','teacher','room','note','w','teacher_status','plan','questions','source_link','subgroup']
    when 'homework' then array['subject','text','deadline','urgent','subgroup']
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
      -- Older clients omit the lesson brief and subgroup. Never blank them on such edits.
      if rev>0 and t='schedule' then
        select jsonb_build_object('teacher_status',teacher_status,'plan',plan,'questions',questions,'source_link',source_link,'subgroup',subgroup)||r
          into r from public.schedule where id=rid and revision=rev;
        if not found then raise exception 'CONFLICT'; end if;
      elsif rev>0 and t='homework' and not (r?'subgroup') then
        select jsonb_build_object('subgroup',subgroup)||r into r from public.homework where id=rid and revision=rev;
        if not found then raise exception 'CONFLICT'; end if;
      end if;
      if length(r->>'subgroup')>80 or length(r->>'plan')>1200 or length(r->>'questions')>1200
        or length(r->>'source_link')>700 or (coalesce(r->>'source_link','')<>'' and r->>'source_link' !~ '^https://t\.me/[A-Za-z0-9_+/-]+([?][^[:space:]]*)?$')
        then raise exception 'INVALID_DATA'; end if;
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
end $function$;

CREATE OR REPLACE FUNCTION flight.attend(op text, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare a public.attendance; pair public.schedule; student flight.members;
  local_now timestamp:=clock_timestamp() at time zone 'Europe/Moscow'; source_name text;
begin
  if op='mark' then
    perform 1 from flight.groups where id=flight.gid() for update;
    select * into pair from public.schedule where id=args->>'pair' and archived_at is null;
    if not found or pair.date::date>local_now::date or pair.date is null or
      (coalesce(pair.w,'both')<>'both' and (pair.w='num')<>(extract(week from pair.date::date)::int%2=1))
      then raise exception 'INVALID_PAIR'; end if;
    if not flight.staff() or args->>'member' is null then raise exception 'DENIED'; end if;
    if coalesce(pair.type,'') not in ('ЛК','Лекция') or pair.teacher_status='cancelled'
       or (pair.date=local_now::date::text and local_now::time<pair.time_start::time)
       then raise exception 'INVALID_PAIR'; end if;
    source_name:='manual';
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
end $function$;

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
  result:=jsonb_build_object('version',v,'time',clock_timestamp());
  if v=args->>'version' then return result; end if;
  result:=result||jsonb_build_object(
    'me',jsonb_build_object('id',me.id,'name',me.name,'role',me.role,'group_id',g.id,'group',g.label,'editor',me.editor,'linked',me.telegram_id is not null),
    'timetable',(select jsonb_build_object('code',s.code,'enabled',s.enabled,'checked',s.checked_at,'pending',s.job is not null,
      'error',s.last_error,'report',case when flight.staff() then s.report else s.report-'review' end)
        from flight.mai_sources s where s.group_id=g.id),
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

-- Owner-only worker. A missing, partial or stale feed never deletes a class.
create index schedule_group_date_start on public.schedule(group_id,date,time_start);
create function flight.mai_apply(g uuid,payload jsonb) returns jsonb language plpgsql set search_path='' as $$
declare src flight.mai_sources; i jsonb; item jsonb; old_row public.schedule; incoming jsonb;
  local_day date:=(now() at time zone 'Europe/Moscow')::date;
  ident text; high date; low date; d date; is_verified boolean; collision boolean;
  todo jsonb:='[]'; imported int:=0; n int:=0; matching int:=0; feed text:=payload->>'source';
  stats jsonb; stale_count int:=0; first_teaching text;
begin
  select * into strict src from flight.mai_sources where group_id=g for update;
  if src.code is distinct from payload->>'group' or coalesce(feed,'') not in ('mai','maisch')
    or jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items') not between 1 and 1200
    then raise exception 'INVALID_FEED'; end if;
  perform 1 from flight.groups where id=g for update;
  for i in select value from jsonb_array_elements(payload->'items') loop
    if coalesce(i->>'date','') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$'
      or coalesce(i->>'time_start','') !~ '^([01]\d|2[0-3]):[0-5]\d$'
      or coalesce(i->>'time_end','') !~ '^([01]\d|2[0-3]):[0-5]\d$' or i->>'time_start'>=i->>'time_end'
      or length(btrim(coalesce(i->>'subject',''))) not between 1 and 180
      or length(btrim(coalesce(i->>'type',''))) not between 1 and 40 or length(i->>'room')>450 or length(i->>'teacher')>450
      then raise exception 'INVALID_FEED'; end if;
    d:=(i->>'date')::date; high:=greatest(d,high); low:=least(d,low);
    if d<local_day or d>local_day+365 then continue; end if;
    n:=n+1;
    is_verified:=feed='mai' or coalesce((i->>'checked')::boolean,false);
    ident:='mai_'||md5(concat_ws('|',g,i->>'date',i->>'time_start',i->>'subject',i->>'type'));
    item:=jsonb_build_object('date',i->>'date','time_start',i->>'time_start','time_end',i->>'time_end',
      'subject',i->>'subject','type',i->>'type','room',coalesce(i->>'room',''),'teacher',coalesce(i->>'teacher',''));
    if item->>'type' in ('ЛК','ПЗ','ЛР') then first_teaching:=least(first_teaching,item->>'date'); end if;
    -- Match manual rows too. Stable IDs preserve moved and archived imports.
    select s.* into old_row from public.schedule s where s.group_id=g and
       (s.id=ident or (s.date=i->>'date' and s.time_start=i->>'time_start' and s.type=i->>'type'
        and lower(trim(s.subject))=lower(trim(i->>'subject'))))
      order by (s.id=ident) desc, (s.archived_at is null) desc,(s.room=i->>'room') desc limit 1;
    if found then
      if old_row.archived_at is not null then continue; end if;
      if old_row.date=i->>'date' and old_row.time_start=i->>'time_start' and old_row.time_end=i->>'time_end'
        and lower(trim(coalesce(old_row.room,'')))=lower(trim(coalesce(i->>'room','')))
        and (coalesce(i->>'teacher','')='' or replace(lower(trim(coalesce(old_row.teacher,''))),'ё','е')=replace(lower(trim(i->>'teacher')),'ё','е')) then
        matching:=matching+1; continue;
      end if;
      todo:=todo||jsonb_build_object('kind','change','id',old_row.id,'revision',old_row.revision,'item',item);
      continue;
    end if;
    collision:=exists(select 1 from public.schedule s where s.group_id=g and s.archived_at is null
         and s.date=i->>'date' and s.time_start<i->>'time_end' and s.time_end>i->>'time_start');
    if not is_verified or collision then
      todo:=todo||jsonb_build_object('kind',case when collision then 'overlap' else 'new' end,
        'id',ident,'revision',0,'item',item);
    else
      insert into public.schedule(id,group_id,date,time_start,time_end,subject,type,teacher,room,note,w,origin)
        values(ident,g,item->>'date',item->>'time_start',item->>'time_end',item->>'subject',item->>'type',
          item->>'teacher',item->>'room','','both',feed);
      imported:=imported+1;
    end if;
  end loop;
  if high<local_day and exists(select from public.schedule s where s.group_id=g and s.archived_at is null
      and s.date>=local_day::text) then raise exception 'STALE_FEED'; end if;
  -- Disappearances are presented to staff separately. Absence is not a cancellation.
  for old_row in select s.* from public.schedule s where s.group_id=g and s.archived_at is null
      and s.origin in ('mai','maisch') and s.date between local_day::text and high::text
      and coalesce(s.teacher_status,'')<>'cancelled'
      and not exists(select from jsonb_array_elements(payload->'items') rowdata where
        s.date=rowdata->>'date' and s.time_start=rowdata->>'time_start' and s.subject=rowdata->>'subject'
        and s.type=rowdata->>'type')
  loop
    stale_count:=stale_count+1;
    todo:=todo||jsonb_build_object('kind','missing','id',old_row.id,'revision',old_row.revision,
      'item',jsonb_build_object('date',old_row.date,'time_start',old_row.time_start,'subject',old_row.subject,'room',old_row.room));
  end loop;
  stats:=jsonb_build_object('source',feed,'first',low,'through',high,'teaching',first_teaching,'upcoming',n,
    'imported',imported,'matched',matching,'count',jsonb_array_length(todo),'review',todo);
  update flight.mai_sources set checked_at=clock_timestamp(),last_error=null,failures=0,
    job=null,ticket_hash=null,due_at=now()+interval '2 hours',report=stats where group_id=g;
  update flight.groups set version=version+1 where id=g;
  return stats-'review';
end $$;
revoke all on function flight.mai_apply(uuid,jsonb) from public,anon,authenticated,service_role,flight_runtime;

create function flight.mai_tick() returns void language plpgsql set search_path='' as $$
declare src flight.mai_sources; res record; fault text;
begin
  for src in select * from flight.mai_sources where enabled and (job is not null or due_at<=now())
      for update skip locked loop
    fault:=null;
    begin
      if src.job is null then
        perform flight.mai_request(src.group_id);
        continue;
      end if;
      select status_code,content into res from net._http_response where id=src.job;
      if not found then
        if src.requested_at>now()-interval '3 minutes' then continue; end if;
        fault:='TIMEOUT';
      elsif res.status_code=200 and octet_length(res.content)<3500000 then
        perform flight.mai_apply(src.group_id,res.content::jsonb);
      else fault:='SOURCE_UNAVAILABLE'; end if;
    exception when others then
      fault:=case when sqlerrm='STALE_FEED' then 'STALE_FEED' else 'IMPORT_FAILED' end;
    end;
    if fault is not null then
      update flight.mai_sources set last_error=fault,failures=failures+1,job=null,ticket_hash=null,
        due_at=now()+least(interval '2 hours',interval '15 minutes'*(failures+1)) where group_id=src.group_id;
      if src.last_error is distinct from fault then update flight.groups set version=version+1 where id=src.group_id; end if;
    end if;
  end loop;
end $$;
revoke all on function flight.mai_tick() from public,anon,authenticated,service_role,flight_runtime;

grant update(due_at,report) on flight.mai_sources to flight_runtime;
create policy manage_source on flight.mai_sources for update to flight_runtime
  using(group_id=(select flight.gid()) and (select flight.staff()))
  with check(group_id=(select flight.gid()) and (select flight.staff()));
create function flight.mai_review(me flight.members,args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare src flight.mai_sources; p jsonb; keep jsonb:='[]'; rows jsonb:='[]'; old_row public.schedule;
  result jsonb; op text:=args->>'action';
begin
  if not flight.staff() then raise exception 'DENIED'; end if;
  select group_id,code,enabled,due_at,requested_at,checked_at,job,failures,last_error,report
   into src.group_id,src.code,src.enabled,src.due_at,src.requested_at,src.checked_at,src.job,src.failures,src.last_error,src.report
    from flight.mai_sources where group_id=me.group_id and enabled for update;
  if not found then raise exception 'INVALID_DATA'; end if;
  if op='refresh' then
    if src.job is not null or src.requested_at>now()-interval '5 minutes' then raise exception 'WAIT_FEED'; end if;
    update flight.mai_sources set due_at=now() where group_id=me.group_id;
    perform flight.record_event('schedule.refresh','mai');
    return '{"ok":true}';
  end if;
  if src.last_error is not null or src.checked_at is distinct from (args->>'checked')::timestamptz
      or coalesce(op,'') not in ('accept','add_new') then raise exception 'CONFLICT'; end if;
  perform 1 from flight.groups where id=me.group_id for update;
  for p in select value from jsonb_array_elements(src.report->'review') loop
    if (op='add_new' and p->>'kind'='new' and jsonb_array_length(rows)<150)
      or (op='accept' and p->>'id'=args->>'id' and p->>'kind' in ('change','new')) then
      if (p#>>'{item,date}')::date<(now() at time zone 'Europe/Moscow')::date then raise exception 'CONFLICT'; end if;
      if exists(select from public.schedule s where s.archived_at is null and s.id<>p->>'id' and s.date=p#>>'{item,date}'
          and s.time_start<p#>>'{item,time_end}' and s.time_end>p#>>'{item,time_start}') or exists(
        select from jsonb_array_elements(rows) x where x->>'date'=p#>>'{item,date}'
          and x->>'time_start'<p#>>'{item,time_end}' and x->>'time_end'>p#>>'{item,time_start}') then raise exception 'CONFLICT'; end if;
      select * into old_row from public.schedule where id=p->>'id' and archived_at is null;
      if coalesce(old_row.revision,0)<>(p->>'revision')::int then raise exception 'CONFLICT'; end if;
      rows:=rows||(jsonb_build_object('id',p->>'id','revision',p->'revision','note',coalesce(old_row.note,''),
        'w',coalesce(old_row.w,'both'))||(p->'item'));
    else keep:=keep||p; end if;
  end loop;
  if jsonb_array_length(rows)=0 then raise exception 'CONFLICT'; end if;
  result:=flight.edit('save',jsonb_build_object('table','schedule','rows',rows),me);
  update public.schedule s set origin=src.report->>'source' where s.group_id=me.group_id and s.origin is null
    and s.id in (select x->>'id' from jsonb_array_elements(rows) x where (x->>'revision')::int=0);
  update flight.mai_sources set report=report||jsonb_build_object('review',keep,'count',jsonb_array_length(keep))
    where group_id=me.group_id;
  return jsonb_build_object('saved',jsonb_array_length(result));
end $$;
revoke all on function flight.mai_review(flight.members,jsonb) from public,anon,authenticated,service_role;
grant execute on function flight.mai_review(flight.members,jsonb) to flight_runtime;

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
update flight.mai_sources set enabled=true,due_at=now() where code='М3О-122БВ-26';
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('flight-mai-timetable','*/2 * * * *','select flight.mai_tick()');
notify pgrst,'reload schema';
