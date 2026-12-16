-- Existing group only. No seed data or credentials in this migration.
create schema flight;
revoke all on schema flight from public, anon, authenticated;
create role flight_runtime nologin noinherit nobypassrls;
grant flight_runtime to postgres;
grant usage on schema flight, public to flight_runtime;
grant usage on schema flight to anon, service_role;
alter default privileges in schema flight revoke execute on functions from public;

-- Point-in-time recovery for the five original tables. Owner-only, never exposed by the API.
create table flight.before_access as
  select clock_timestamp() as taken_at, jsonb_build_object(
    'schedule',(select jsonb_agg(s) from public.schedule s),
    'homework',(select jsonb_agg(h) from public.homework h),
    'materials',(select jsonb_agg(m) from public.materials m),
    'subjects',(select jsonb_agg(s) from public.subjects s),
    'attendance',(select jsonb_agg(a) from public.attendance a),
    'policies',(select jsonb_agg(p) from pg_policies p where schemaname='public')
  ) as snapshot;
alter table flight.before_access enable row level security;
revoke all on flight.before_access from public, anon, authenticated, flight_runtime, service_role;

create table flight.groups (
  id uuid primary key default gen_random_uuid(),
  label text unique not null, version bigint not null default 1,
  contacts jsonb not null default '[]', events jsonb not null default '[]'
);
insert into flight.groups(id,label) values ('c068034c-7506-47c2-906e-28871ec3b87c','МЗО-122БВ-26');
create table flight.members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references flight.groups,
  name text not null check(length(btrim(name)) between 2 and 100),
  username text not null default '' check(username ~ '^[A-Za-z0-9_]{0,32}$'),
  role text not null default 'student' check(role in ('student','starosta','admin')),
  telegram_id bigint unique check(telegram_id>0),
  status text not null default 'pending' check(status in ('pending','active','revoked')),
  version integer not null default 1,
  unique (group_id,id)
);
create index members_by_group on flight.members(group_id,status);
create table flight.access_keys (
  digest bytea primary key,
  member_id uuid not null references flight.members,
  purpose text not null check(purpose in ('invite','device','session','recovery')),
  expires_at timestamptz not null, revoked_at timestamptz
);
create index keys_by_member on flight.access_keys(member_id);
create table flight.profile (
  member_id uuid primary key references flight.members,
  data jsonb not null default '{}' check(octet_length(data::text)<=262144),
  version bigint not null default 1
);
create table flight.audit (
  seq bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp(), group_id uuid not null references flight.groups,
  actor uuid not null references flight.members, action text not null, target text not null,
  details jsonb not null default '{}'
);
create index audit_by_group on flight.audit(group_id,seq desc);
create index audit_by_actor on flight.audit(actor);
create table flight.telegram_config (
  singleton boolean primary key default true check(singleton), bot_id bigint not null check(bot_id>0)
);
create table flight.telegram_proofs (
  digest bytea primary key, created_at timestamptz not null default clock_timestamp()
);
create table flight.photos (
  group_id uuid not null references flight.groups, id text not null, data text not null,
  primary key (group_id,id)
);

-- These settings are transaction-local and assigned by the authenticated dispatcher only.
create function flight.gid() returns uuid language sql stable set search_path='' as
$$ select nullif(current_setting('flight.group_id',true),'')::uuid $$;
create function flight.mid() returns uuid language sql stable set search_path='' as
$$ select nullif(current_setting('flight.member_id',true),'')::uuid $$;
create function flight.staff() returns boolean language sql stable set search_path='' as
$$ select current_setting('flight.role',true) in ('admin','starosta') $$;

do $$
declare t text;
begin
  foreach t in array array['groups','members','access_keys','profile','audit','telegram_config','telegram_proofs','photos'] loop
    execute format('alter table flight.%I enable row level security',t);
    execute format('revoke all on flight.%I from public, anon, authenticated, service_role',t);
    -- Private authentication directory and replay registry, accessible only inside the gateway.
    if t in ('members','access_keys','telegram_config','telegram_proofs') then
      execute format('create policy internal on flight.%I to flight_runtime using (true) with check (true)',t);
    end if;
  end loop;
end $$;
grant select,insert,update on flight.members,flight.access_keys,flight.profile,flight.photos to flight_runtime;
grant select,insert on flight.audit to flight_runtime;
grant select,insert,delete on flight.telegram_proofs to flight_runtime;
grant select on flight.telegram_config,flight.groups to flight_runtime;
grant update(version) on flight.groups to flight_runtime;
create policy group_context on flight.groups to flight_runtime using (id=(select flight.gid())) with check(id=(select flight.gid()));
create policy own_profile on flight.profile to flight_runtime using(member_id=(select flight.mid())) with check(member_id=(select flight.mid()));
create policy group_history on flight.audit for select to flight_runtime using(group_id=(select flight.gid()) and (select flight.staff()));
create policy record_action on flight.audit for insert to flight_runtime with check(group_id=(select flight.gid()) and actor=(select flight.mid()));
create policy photos_read on flight.photos for select to flight_runtime using (group_id=(select flight.gid()));
create policy photos_insert on flight.photos for insert to flight_runtime with check(group_id=(select flight.gid()) and (select flight.staff()));

-- Scope existing PUBLIC policies to legacy clients while the new gateway is tested.
-- The cutover migration revokes them and enables the gateway atomically.
do $$
declare t text; p record;
begin
  foreach t in array array['schedule','subjects','homework','materials','attendance'] loop
    for p in select policyname from pg_policies where schemaname='public' and tablename=t and 'public'=any(roles) loop
      execute format('alter policy %I on public.%I to anon,authenticated',p.policyname,t);
    end loop;
    execute format('alter table public.%I enable row level security',t);
    execute format('alter table public.%I add column group_id uuid not null default %L references flight.groups, add column revision int not null default 1, add column archived_at timestamptz',t,'c068034c-7506-47c2-906e-28871ec3b87c');
    execute format('create index on public.%I(group_id,archived_at)',t);
    execute format('grant select,insert,update on public.%I to flight_runtime',t);
    if t<>'attendance' then
      execute format('create policy group_read on public.%I for select to flight_runtime using (group_id=(select flight.gid()))',t);
      execute format('create policy staff_add on public.%I for insert to flight_runtime with check (group_id=(select flight.gid()) and (select flight.staff()))',t);
      execute format('create policy staff_edit on public.%I for update to flight_runtime using (group_id=(select flight.gid()) and (select flight.staff())) with check (group_id=(select flight.gid()) and (select flight.staff()))',t);
    end if;
  end loop;
end $$;

alter table public.materials add column body text;
alter table public.attendance
  add column member_id uuid, add column pair_id text, add column start text,
  add column source text, add constraint attendance_member foreign key(group_id, member_id) references flight.members(group_id,id);
create unique index attendance_unique on public.attendance(group_id,member_id,pair_id);
create index attendance_by_day on public.attendance(group_id,day);
create policy attendance_read on public.attendance for select to flight_runtime using
(group_id=(select flight.gid()) and (member_id=(select flight.mid()) or (select flight.staff())));
create policy attendance_insert on public.attendance for insert to flight_runtime with check
(group_id=(select flight.gid()) and (member_id=(select flight.mid()) or (select flight.staff())));
create policy attendance_edit on public.attendance for update to flight_runtime using
(group_id=(select flight.gid()) and (select flight.staff())) with check(group_id=(select flight.gid()) and (select flight.staff()));

