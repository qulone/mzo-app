-- Private notifications. No Telegram token in SQL, in the queue or in the web client.
create table flight.bot_preferences (
  member_id uuid primary key, group_id uuid not null,
  foreign key(group_id,member_id) references flight.members(group_id,id),
  enabled boolean not null default false, classes boolean not null default true,
  tasks boolean not null default true, digest boolean not null default false,
  night boolean not null default true, version integer not null default 1,
  since timestamptz not null default clock_timestamp(), tested_at timestamptz,
  subgroup text not null default '',
  check (not enabled or classes or tasks or digest)
);
create index bot_group on flight.bot_preferences(group_id,member_id);
create table flight.bot_outbox (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references flight.members(id), version int,
  kind text not null check (kind in ('probe','test','changes','digest')),
  check ((kind='probe')=(member_id is null)),
  payload jsonb not null default '{}', subgroup text, digest_for date,
  created_at timestamptz not null default clock_timestamp(),
  state text not null default 'pending', attempts int not null default 0,
  due_at timestamptz not null default now(), job bigint, ticket_hash bytea unique,
  started_at timestamptz, claimed_at timestamptz, finished_at timestamptz,
  unique(member_id,digest_for)
);
create index bot_by_member on flight.bot_outbox(member_id,created_at desc);
create index bot_outgoing on flight.bot_outbox(due_at) where state='pending';
create index bot_working on flight.bot_outbox(job) where state='running';
create index bot_probes on flight.bot_outbox(created_at desc) where kind='probe';
alter table flight.bot_preferences enable row level security;
alter table flight.bot_outbox enable row level security;
revoke all on flight.bot_preferences, flight.bot_outbox from public,anon,authenticated,service_role,flight_runtime;
create policy my_alerts on flight.bot_preferences to flight_runtime
  using (group_id=(select flight.gid()) and member_id=(select flight.mid()))
  with check (group_id=(select flight.gid()) and member_id=(select flight.mid()));
create policy my_delivery_status on flight.bot_outbox for select to flight_runtime
  using (kind='probe' or member_id=(select flight.mid()));
create policy my_test on flight.bot_outbox for insert to flight_runtime
  with check (kind='test' and member_id=(select flight.mid()));
grant select,insert,update on flight.bot_preferences to flight_runtime;
grant select(member_id,kind,state,created_at,finished_at),insert(member_id,kind,version) on flight.bot_outbox to flight_runtime;
-- Changing subgroups invalidates pending deliveries without exposing profile data.
create function flight.notify_subgroup() returns trigger language plpgsql set search_path='' as $$
begin
  update flight.bot_preferences set subgroup=coalesce(new.data->>'english_group','')
    where member_id=new.member_id;
  return new;
end $$;
revoke all on function flight.notify_subgroup() from public,anon,authenticated,service_role,flight_runtime;
create trigger notify_subgroup after update of data on flight.profile for each row
  when ((old.data->>'english_group') is distinct from (new.data->>'english_group')) execute function flight.notify_subgroup();
-- The existing service role is server-only. Grant just the columns needed by the claim.
grant select(bot_id) on flight.telegram_config to service_role;
grant select(id,group_id,telegram_id,status) on flight.members to service_role;
grant select(group_id,member_id,version,enabled,night,subgroup) on flight.bot_preferences to service_role;
grant select, update(ticket_hash,claimed_at) on flight.bot_outbox to service_role;

create function public.flight_notify_claim(ticket uuid) returns jsonb language plpgsql
security invoker set search_path='' as $$
declare work flight.bot_outbox; bot bigint; chat bigint; night boolean;
begin
  update flight.bot_outbox set ticket_hash=null,claimed_at=clock_timestamp()
    where ticket_hash=sha256(convert_to(ticket::text,'UTF8')) and state='running'
      and started_at>clock_timestamp()-interval '45 seconds' and claimed_at is null
    returning * into work;
  if not found then return null; end if;
  select bot_id into bot from flight.telegram_config;
  if work.kind='probe' then return jsonb_build_object('kind','probe','bot',bot); end if;
  select m.telegram_id,b.night into chat,night
    from flight.members m join flight.bot_preferences b on b.member_id=m.id and b.group_id=m.group_id
    where m.id=work.member_id and m.status='active' and b.enabled and b.version=work.version
      and (work.kind='test' or b.subgroup=work.subgroup);
  if chat is null or bot is null then return '{"kind":"skip"}'; end if;
  return jsonb_build_object('bot',bot,'kind',work.kind,'chat',chat,'payload',work.payload,
    'silent',night and extract(hour from clock_timestamp() at time zone 'Europe/Moscow') not between 8 and 22);
end $$;
revoke all on function public.flight_notify_claim(uuid) from public,anon,authenticated,flight_runtime;
grant execute on function public.flight_notify_claim(uuid) to service_role;

-- Called only by the scheduler. No message, user or permanent secret crosses pg_net.
create function flight.notify_ship() returns void language plpgsql set search_path='' as $$
declare row_id uuid; secret uuid; request_id bigint;
begin
  for row_id in
    select o.id from flight.bot_outbox o
      where o.state='pending' and o.due_at<=now() and o.created_at>now()-interval '3 hours'
        and not exists(select 1 from flight.bot_outbox running where running.member_id=o.member_id and running.state='running')
        and not exists(select 1 from flight.bot_outbox earlier where earlier.member_id=o.member_id
          and earlier.state='pending' and (earlier.created_at,earlier.id)<(o.created_at,o.id))
      order by o.created_at limit 18 for update of o skip locked
  loop
    secret:=gen_random_uuid();
    request_id:=net.http_post(
      url:='https://mvtccnknrdvoqykoojbd.supabase.co/functions/v1/flight-notify',
      body:=jsonb_build_object('ticket',secret),timeout_milliseconds:=21000);
    update flight.bot_outbox set state='running',started_at=clock_timestamp(),claimed_at=null,
      job=request_id, ticket_hash=flight.hash(secret::text), attempts=attempts+1 where id=row_id;
  end loop;
end $$;
revoke all on function flight.notify_ship() from public,anon,authenticated,service_role,flight_runtime;

-- Only an unclaimed ticket or Telegram's explicit 429 can be retried safely.
create function flight.notify_finish() returns void language plpgsql set search_path='' as $$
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
      update flight.bot_outbox set state=outcome,finished_at=clock_timestamp(),payload='{}',ticket_hash=null where id=j.id;
      if outcome='blocked' then
        update flight.bot_preferences set enabled=false,version=version+1 where member_id=j.member_id and version=j.version;
      end if;
    end if;
  end loop;
  update flight.bot_outbox set state='expired',payload='{}',finished_at=now()
    where state='pending' and created_at<=now()-interval '3 hours';
  -- Retain the delivery ledger. Content is cleared on completion.
end $$;
revoke all on function flight.notify_finish() from public,anon,authenticated,service_role,flight_runtime;
notify pgrst,'reload schema';
