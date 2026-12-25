-- One source per existing group. A short-lived job ticket is the only credential sent to the worker.
create table flight.mai_sources (
  group_id uuid primary key references flight.groups,
  code text unique not null check (code ~ '^[А-ЯЁ0-9а-яё-]{5,32}$'),
  enabled boolean not null default false,
  due_at timestamptz not null default now(), requested_at timestamptz, checked_at timestamptz,
  job bigint, ticket_hash bytea unique, failures int not null default 0,
  last_error text, report jsonb not null default '{}'
);
alter table flight.mai_sources enable row level security;
revoke all on flight.mai_sources from public,anon,authenticated,service_role,flight_runtime;
create policy group_source on flight.mai_sources for select to flight_runtime using (group_id=(select flight.gid()));
grant select(group_id,code,enabled,due_at,requested_at,checked_at,job,failures,last_error,report) on flight.mai_sources to flight_runtime;
grant select(code,requested_at,ticket_hash,job), update(ticket_hash) on flight.mai_sources to service_role;
insert into flight.mai_sources(group_id,code)
 select id,'М3О-122БВ-26' from flight.groups where id='c068034c-7506-47c2-906e-28871ec3b87c' and label in ('МЗО-122БВ-26','М3О-122БВ-26');

create function public.flight_mai_claim(ticket uuid) returns jsonb language sql security invoker set search_path='' as $$
  update flight.mai_sources set ticket_hash=null
  where ticket_hash=sha256(convert_to(ticket::text,'UTF8')) and job is not null and requested_at > now()-interval '75 seconds'
  returning jsonb_build_object('code',code,'file',md5(code))
$$;
revoke all on function public.flight_mai_claim(uuid) from public,anon,authenticated,flight_runtime;
grant execute on function public.flight_mai_claim(uuid) to service_role;

create function flight.mai_request(g uuid) returns bigint language plpgsql set search_path='' as $$
declare secret uuid:=gen_random_uuid(); request_id bigint;
begin
  perform 1 from flight.mai_sources where group_id=g and job is null for update;
  if not found then return null; end if;
  request_id:=net.http_post(
    url:='https://mvtccnknrdvoqykoojbd.supabase.co/functions/v1/mai-timetable',
    body:=jsonb_build_object('ticket',secret), timeout_milliseconds:=35000);
  update flight.mai_sources set job=request_id, ticket_hash=flight.hash(secret::text), requested_at=now() where group_id=g;
  return request_id;
end $$;
revoke all on function flight.mai_request(uuid) from public,anon,authenticated,service_role,flight_runtime;
notify pgrst,'reload schema';
