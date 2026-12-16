create or replace function flight.attend(op text, args jsonb) returns jsonb language plpgsql set search_path='' as $$
declare a public.attendance; pair public.schedule; student flight.members;
  local_now timestamp:=clock_timestamp() at time zone 'Europe/Moscow'; source_name text;
begin
  if op='mark' then
    perform 1 from flight.groups where id=flight.gid() for update;
    select * into pair from public.schedule where id=args->>'pair' and archived_at is null;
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


