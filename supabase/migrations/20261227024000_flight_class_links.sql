-- Stable subject link where confirmed. Legacy names are retained.
alter table public.schedule add column subject_id text;
alter policy my_delivery_status on flight.bot_outbox using (
  kind='probe' or member_id=(select flight.mid()) or (
    (select current_setting('flight.role',true))='admin' and state in ('pending','running')
    and exists(select from flight.members m where m.id=member_id and m.group_id=(select flight.gid()))
  )
);
drop policy group_pending_for_admin on flight.bot_outbox;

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
    when 'schedule' then array['date','time_start','time_end','subject','subject_id','type','teacher','room','note','w','teacher_status','plan','questions','source_link','subgroup']
    when 'homework' then array['subject','text','deadline','urgent','subgroup']
    when 'subjects' then array['name','color','auto','teacher','lessons','exam','cheat','sc']
    when 'materials' then array['subject','category','caption','url','kind','body'] end;
  if fields is null or jsonb_typeof(args->'rows') is distinct from 'array' or jsonb_array_length(args->'rows') not between 1 and 150
    or octet_length(args::text)>6000000 then raise exception 'INVALID_DATA'; end if;
  select string_agg(quote_ident(f),',') into names from unnest(fields) f;
  -- Serialize group edits, including checks for a subject that is still in use.
  perform 1 from flight.groups where id=me.group_id for update;
  if t='schedule' and args?'expected_study' and (select study_version::text from flight.groups where id=me.group_id)
    is distinct from (args->>'expected_study') then raise exception 'CONFLICT';end if;
  for r in select * from jsonb_array_elements(args->'rows') loop
    rid:=r->>'id'; rev:=coalesce((r->>'revision')::int,0);new_rev:=null;
    if coalesce(rid,'') !~ '^[A-Za-z0-9_-]{1,100}$' then raise exception 'INVALID_DATA'; end if;
    if op='save' then
      -- Older clients omit the lesson brief and subgroup. Never blank them on such edits.
      if rev>0 and t='schedule' then
        select jsonb_build_object('subject_id',case when subject=r->>'subject' then subject_id end,'teacher_status',teacher_status,'plan',plan,'questions',questions,'source_link',source_link,'subgroup',subgroup)||r
          into r from public.schedule where id=rid and revision=rev;
        if not found then raise exception 'CONFLICT'; end if;
      elsif rev>0 and t='homework' and not (r?'subgroup') then
        select jsonb_build_object('subgroup',subgroup)||r into r from public.homework where id=rid and revision=rev;
        if not found then raise exception 'CONFLICT'; end if;
      end if;
      if length(r->>'subgroup')>80 or length(r->>'plan')>1200 or length(r->>'questions')>1200
        or length(r->>'source_link')>700 or (coalesce(r->>'source_link','')<>'' and r->>'source_link' !~ '^https://t\.me/[A-Za-z0-9_+/-]+([?][^[:space:]]*)?$')
        then raise exception 'INVALID_DATA'; end if;
      if t='schedule' and r->>'subject_id' is not null and not exists(
        select from public.subjects where id=r->>'subject_id' and group_id=me.group_id and archived_at is null
      ) then raise exception 'INVALID_SUBJECT';end if;
      if t='schedule' and rev=0 and r->>'subject_id' is null then
        select r||jsonb_build_object('subject_id',case when count(*)=1 then min(id) end) into r
          from public.subjects where group_id=me.group_id and archived_at is null and lower(btrim(name))=lower(btrim(r->>'subject'));
      end if;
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
    if not flight.staff() or args->>'member' is null or (args->>'member')::uuid=flight.mid() then raise exception 'DENIED'; end if;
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
      where id=(args->>'id')::uuid and member_id is distinct from flight.mid() and (archived_at is null)=(op='unmark')
      and revision=(args->>'revision')::int returning * into a;
    if not found then raise exception 'CONFLICT'; end if;
  else raise exception 'DENIED';
  end if;
  perform flight.record_event('attendance.'||op,a.id::text,to_jsonb(a) ||
    jsonb_build_object('action',case op when 'unmark' then 'delete' when 'restore_mark' then 'restore' else 'add' end));
  return to_jsonb(a);
end $function$;


notify pgrst,'reload schema';
