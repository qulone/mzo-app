-- Explicitly replace only the 11 policies reviewed at onboarding. Abort if drift is detected.
do $$
declare t text; p record;
begin
  foreach t in array array['schedule','subjects','homework','materials','attendance'] loop
    for p in select policyname from pg_policies where schemaname='public' and tablename=t and not ('flight_runtime'=any(roles)) loop
      if p.policyname not in ('mzo_all_'||t,'anon_all_'||t,'Allow public select','Allow public insert') then
        raise exception 'Unexpected legacy policy on %',t;
      end if;
      execute format('drop policy %I on public.%I',p.policyname,t);
    end loop;
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('alter table public.%I alter column group_id drop default',t);
  end loop;
end $$;
grant execute on function public.flight(text,text,jsonb) to anon;
grant execute on function public.flight_telegram(text,jsonb) to service_role;

-- Snapshot is retained solely for an owner recovery. There is no client restore path.
alter table flight.before_access add primary key (taken_at);
create policy owner_backup_is_private on flight.before_access for select to flight_runtime using(false);
create index audit_by_day on flight.audit(group_id, (details->>'day'), seq desc) where action like 'attendance.%';
-- A separate API for a private server, never for a browser or logged-in JWT.
do $$
begin
  if not exists(
    select 1 from flight.members m join flight.profile p on p.member_id=m.id
    where m.role='admin' and m.status='active' and m.telegram_id is not null
  ) or not exists(select 1 from flight.telegram_config) then
    raise exception 'Missing owner or bot';
  end if;
  if exists(
    select 1 from pg_policies where schemaname='public' and
      tablename in ('schedule','subjects','homework','materials','attendance')
      and not ('flight_runtime'=any(roles))
  ) then raise exception 'Unexpected data access'; end if;
end $$;
