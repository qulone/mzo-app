-- One Bot API webhook for the deployment. No bot credentials, chat titles,
-- participant lists or unfiltered Telegram updates are kept here.
create table flight.chat_gateway (
  singleton boolean primary key default true check(singleton),
  state text not null default 'off' check(state in ('off','ready','occupied','disabled','failed')),
  username text check(username ~ '^[A-Za-z0-9_]{5,32}$'),
  owner_id uuid not null references flight.members,
  ticket_hash bytea, expires_at timestamptz, checked_at timestamptz
);
-- This is the original workspace, not a rule that makes every local admin
-- an operator. Abort on missing/ambiguous ownership instead of guessing.
insert into flight.chat_gateway(owner_id) values ((select id from flight.members where role='admin'
  and status='active' and telegram_id is not null and group_id='c068034c-7506-47c2-906e-28871ec3b87c'));

create index chat_owner_member on flight.chat_gateway(owner_id);
create table flight.chat_requests (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default clock_timestamp(),
  chat_id bigint unique not null check(chat_id<0), applicant bigint unique not null check(applicant>0),
  label text not null, display_name text not null check(length(display_name) between 2 and 100),
  handle text, existing_group uuid references flight.groups,
  state text not null default 'pending' check(state in ('pending','approved','checking','failed','rejected')),
  ticket_hash bytea unique, job bigint, submitted_at timestamptz
);
create index chat_request_group on flight.chat_requests(existing_group);
create index chat_request_approval on flight.chat_requests(state,created_at);
create table flight.chat_links (
  group_id uuid primary key references flight.groups,
  binding uuid unique not null default gen_random_uuid(),
  chat_id bigint unique not null check(chat_id < 0),
  linked_at timestamptz not null default clock_timestamp(), automatic boolean not null default false,
  auto_since timestamptz, unique(group_id,binding), check(automatic=(auto_since is not null))
);
create table flight.chat_optins (
  group_id uuid not null, binding uuid not null, member_id uuid primary key,
  since timestamptz not null default clock_timestamp(),
  foreign key(group_id,binding) references flight.chat_links(group_id,binding) on delete cascade,
  foreign key(group_id,member_id) references flight.members(group_id,id)
);
create index chat_optins_group on flight.chat_optins(group_id,binding);
create index chat_optins_member on flight.chat_optins(group_id,member_id);
create table flight.chat_drafts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null, binding uuid not null,
  source bigint not null check(source>0), author uuid,
  sent_at timestamptz not null, edited_at timestamptz not null,
  created_at timestamptz not null default clock_timestamp(),
  revision integer not null default 1,
  body text check(length(body) between 2 and 4096),
  kind text not null check(kind in ('homework','materials')),
  manual boolean not null,
  unique(binding,source),
  foreign key(group_id,binding) references flight.chat_links(group_id,binding) on delete cascade,
  foreign key(group_id,author) references flight.members(group_id,id)
);
create index chat_drafts_binding on flight.chat_drafts(group_id,binding);
create index chat_by_group on flight.chat_drafts(group_id,created_at desc) where body is not null;
create index chat_by_author on flight.chat_drafts(group_id,author);
create index chat_expiry on flight.chat_drafts(created_at);
alter table flight.chat_requests enable row level security;
alter table flight.chat_gateway enable row level security;
alter table flight.chat_links enable row level security;
alter table flight.chat_optins enable row level security;
alter table flight.chat_drafts enable row level security;
revoke all on flight.chat_requests,flight.chat_gateway,flight.chat_links,flight.chat_optins,flight.chat_drafts
  from public,anon,authenticated,service_role,flight_runtime;

grant select(id,created_at,label,display_name,handle,existing_group,state),update(state) on flight.chat_requests to flight_runtime;
grant select(state,username,owner_id) on flight.chat_gateway to flight_runtime;
grant select,update(automatic,auto_since),delete on flight.chat_links to flight_runtime;
grant select,insert,delete on flight.chat_optins to flight_runtime;
grant select,update(body,author) on flight.chat_drafts to flight_runtime;
create policy gateway_status on flight.chat_gateway for select to flight_runtime using(true);
create policy group_link_read on flight.chat_links for select to flight_runtime using(group_id=(select flight.gid()));
create policy operator_requests on flight.chat_requests to flight_runtime using (
  (select current_setting('flight.role',true))='admin' and (select flight.mid())=(select owner_id from flight.chat_gateway)
) with check ((select current_setting('flight.role',true))='admin'
  and (select flight.mid())=(select owner_id from flight.chat_gateway) and state in ('approved','rejected'));
create policy group_link_update on flight.chat_links for update to flight_runtime
  using(group_id=(select flight.gid()) and (select flight.staff()))
  with check(group_id=(select flight.gid()) and (select flight.staff()));
create policy group_link_delete on flight.chat_links for delete to flight_runtime
  using(group_id=(select flight.gid()) and (select flight.staff()));
create policy own_optin on flight.chat_optins to flight_runtime
  using(group_id=(select flight.gid()) and member_id=(select flight.mid()))
  with check(group_id=(select flight.gid()) and member_id=(select flight.mid()));
create policy review_read on flight.chat_drafts for select to flight_runtime
  using(group_id=(select flight.gid()) and ((select flight.staff()) or author=(select flight.mid()) or (author is null and body is null)));
create policy review_clear on flight.chat_drafts for update to flight_runtime
  using(group_id=(select flight.gid()) and ((select flight.staff()) or author=(select flight.mid())))
  with check(group_id=(select flight.gid()) and body is null and author is null);

-- Worker grants are confined to the private schema. No auth directory write.
grant select(state,username,expires_at,ticket_hash),update(ticket_hash,expires_at,state,username,checked_at) on flight.chat_gateway to service_role;
grant select,update,delete on flight.chat_links to service_role;
grant select on flight.chat_optins to service_role;
grant select,insert,update on flight.chat_drafts to service_role;
grant select(role) on flight.members to service_role;
grant select(id,label) on flight.groups to service_role;
grant select,insert,update(ticket_hash),delete on flight.chat_requests to service_role;

-- Only the database operator can request setup. The one-use ticket travels
-- through pg_net, while the actual token stays inside the Edge Function.
create function flight.setup_chat() returns bigint language plpgsql set search_path='' as $$
declare ticket uuid:=gen_random_uuid();
begin
  update flight.chat_gateway set ticket_hash=flight.hash(ticket::text),expires_at=now()+interval '60 seconds'
    where ticket_hash is null or expires_at<now();
  if not found then raise exception 'BUSY';end if;
  return net.http_post(url:='https://mvtccnknrdvoqykoojbd.supabase.co/functions/v1/flight-chat/setup',
    body:=jsonb_build_object('ticket',ticket),timeout_milliseconds:=25000);
end $$;
revoke all on function flight.setup_chat() from public,anon,authenticated,flight_runtime,service_role;

create function public.flight_chat_receive(op text,args jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  link flight.chat_links; author_id uuid; stamp timestamptz; modified timestamptz;
  cid bigint:=(args->>'chat')::bigint; sender bigint:=(args->>'sender')::bigint;
  msg bigint:=(args->>'source')::bigint; manual boolean:=coalesce((args->>'manual')::boolean,false);
  prior flight.chat_drafts; handle text; member_group uuid; group_label text; req flight.chat_requests;
begin
  if op='claim' then
    update flight.chat_gateway set ticket_hash=null,expires_at=null
      where ticket_hash=sha256(convert_to(args->>'ticket','UTF8')) and expires_at>clock_timestamp();
    if not found then return '{}'; end if;
    return jsonb_build_object('bot',(select bot_id from flight.telegram_config));
  elsif op='verify' then
    update flight.chat_requests set ticket_hash=null where state='checking'
      and ticket_hash=sha256(convert_to(args->>'ticket','UTF8')) and submitted_at>clock_timestamp()-interval '60 seconds'
      returning * into req;
    if not found then return '{}'; end if;
    return jsonb_build_object('bot',(select bot_id from flight.telegram_config),'chat',req.chat_id,'sender',req.applicant);
  elsif op='configured' then
    update flight.chat_gateway set state=args->>'state',username=args->>'username',checked_at=clock_timestamp();
    return '{}';
  end if;
  select g.username into handle from flight.chat_gateway g where state='ready';
  if handle is null or cid is null or cid>=0 then return '{}';end if;
  stamp:=to_timestamp((args->>'date')::bigint);
  if stamp is null or stamp>clock_timestamp()+interval '60 seconds' then return '{}';end if;
  if op='request' then
    if stamp<now()-interval '10 minutes' or sender is null or sender<=0
      or lower(handle)<>lower(coalesce(args->>'bot',''))
      or exists(select from flight.chat_links where chat_id=cid)
      or (select count(*) from flight.chat_requests)>=100 then return '{}';end if;
    select m.group_id,g.label into member_group,group_label from flight.members m join flight.groups g on g.id=m.group_id
      where m.telegram_id=sender and m.status='active' and m.role in ('starosta','admin');
    if member_group is null then
      group_label:=args->>'label';
      if coalesce(group_label,'') !~ '^[А-ЯЁ0-9]{2,8}-[А-ЯЁ0-9]{2,12}-[0-9]{2}$'
        or exists(select from flight.members where telegram_id=sender)
        or exists(select from flight.groups where label=group_label) then return '{}';end if;
    elsif exists(select from flight.chat_links where group_id=member_group)
      or (args->>'label' is not null and args->>'label'<>group_label) then return '{}';end if;
    insert into flight.chat_requests(chat_id,applicant,label,display_name,handle,existing_group)
      values(cid,sender,group_label,args->>'name',args->>'handle',member_group)
      on conflict do nothing;
    return jsonb_build_object('requested',found);
  end if;
  if op='removed' then
    delete from flight.chat_requests where chat_id=cid and created_at<=stamp+interval '1 second';
  end if;
  select * into link from flight.chat_links where chat_id=cid for update;
  if not found or stamp<date_trunc('second',link.linked_at) then return '{}';end if;
  if op='removed' then
    delete from flight.chat_links where group_id=link.group_id;
    return '{}';
  end if;
  if op='demoted' then
    update flight.chat_links set automatic=false,auto_since=null where group_id=link.group_id;
    return '{}';
  end if;
  if op is null or op not in ('route','draft') or msg is null or msg<=0 or sender is null or sender<=0
    or stamp<now()-interval '7 days' then return '{}';end if;
  select id into author_id from flight.members where telegram_id=sender and group_id=link.group_id and status='active';
  if not found then return '{}';end if;
  perform pg_advisory_xact_lock(hashtextextended(author_id::text,0));
  if not manual and not (link.automatic and stamp>=date_trunc('second',link.auto_since)
      and exists(select from flight.chat_optins o where o.binding=link.binding and o.member_id=author_id
        and stamp>=date_trunc('second',o.since))) then return '{}';end if;
  if manual and (lower(handle)<>lower(coalesce(args->>'bot','')) or not exists(
    select from flight.members m where m.telegram_id=(args->>'submitter')::bigint and m.status='active'
      and m.group_id=link.group_id)) then return '{}';end if;
  if manual and (args->>'submitter')::bigint<>sender and not exists(
    select from flight.chat_optins o where o.binding=link.binding and o.member_id=author_id
      and stamp>=date_trunc('second',o.since)) then return '{}';end if;
  if op='route' then return jsonb_build_object('binding',link.binding);end if;
  if link.binding::text is distinct from args->>'binding' then return '{}';end if;
  modified:=coalesce(to_timestamp((args->>'edited')::bigint),stamp);
  select * into prior from flight.chat_drafts where binding=link.binding and source=msg for update;
  if found then
    if prior.body is null or prior.author<>author_id or modified<=prior.edited_at then return '{}';end if;
    update flight.chat_drafts set revision=revision+1,edited_at=modified,body=args->>'body',
      author=case when args->>'body' is not null then author_id end,
      kind=coalesce(args->>'kind',kind) where id=prior.id;
  else
    if args->>'body' is null or
      (select count(*) from flight.chat_drafts where group_id=link.group_id and body is not null)>=50
      or (select count(*) from flight.chat_drafts where group_id=link.group_id and author=author_id
            and created_at>now()-interval '1 minute')>=5 then return '{}';end if;
    insert into flight.chat_drafts(group_id,binding,source,author,sent_at,edited_at,body,kind,manual)
      values(link.group_id,link.binding,msg,author_id,stamp,modified,args->>'body',args->>'kind',manual);
  end if;
  return '{"queued":true}';
end $$;
revoke all on function public.flight_chat_receive(text,jsonb) from public,anon,authenticated,flight_runtime;
grant execute on function public.flight_chat_receive(text,jsonb) to service_role;

-- No operator can grant themselves membership in the new group. A separate
-- server job checks the Telegram role again *after* operator approval.
create function flight.chat_tick() returns void language plpgsql set search_path='' as $$
declare req flight.chat_requests; ticket uuid; result record; group_key uuid; leader uuid;
begin
  delete from flight.chat_drafts where created_at<now()-interval '7 days';
  delete from flight.chat_requests where created_at<now()-interval '48 hours'
    or (state='rejected' and created_at<now()-interval '1 hour');
  if not exists(select from flight.chat_gateway g join flight.members m on m.id=g.owner_id
    where g.state='ready' and m.status='active' and m.role='admin') then return;end if;
  for req in select * from flight.chat_requests where state in ('approved','checking')
    order by created_at limit 12 for update skip locked loop
    begin
      if req.state='approved' then
        ticket:=gen_random_uuid();
        update flight.chat_requests set state='checking',submitted_at=clock_timestamp(),ticket_hash=flight.hash(ticket::text),
          job=net.http_post(url:='https://mvtccnknrdvoqykoojbd.supabase.co/functions/v1/flight-chat/verify',
            body:=jsonb_build_object('ticket',ticket),timeout_milliseconds:=18000) where id=req.id;
        continue;
      end if;
      select status_code,content into result from net._http_response where id=req.job;
      if not found and req.submitted_at>now()-interval '90 seconds' then continue;end if;
      if req.ticket_hash is not null or result.status_code is distinct from 200
        or result.content::jsonb->>'state' is distinct from 'verified' then raise exception 'NOT_VERIFIED';end if;
      group_key:=req.existing_group;
      if group_key is null then
        insert into flight.groups(label) values(req.label) returning id into group_key;
        insert into flight.members(group_id,name,telegram_id,status,role)
          values(group_key,req.display_name,req.applicant,'active','starosta') returning id into leader;
        insert into flight.profile(member_id) values(leader);
      else
        select m.id into strict leader from flight.members m join flight.groups g on m.group_id=g.id
          where m.group_id=group_key and m.telegram_id=req.applicant and m.role in ('starosta','admin')
            and m.status='active' and g.label=req.label for update of m;
      end if;
      insert into flight.chat_links(group_id,chat_id) values(group_key,req.chat_id);
      insert into flight.audit(group_id,actor,action,target) values(group_key,leader,'chat.link',req.id::text);
      update flight.groups set version=version+1 where id=group_key;
      delete from flight.chat_requests where id=req.id;
    exception when others then
      -- A failure rolls back the entire provision, never a partial workspace.
      update flight.chat_requests set state='failed',ticket_hash=null,job=null where id=req.id;
    end;
  end loop;
end $$;
revoke all on function flight.chat_tick() from public,anon,authenticated,service_role,flight_runtime;
select cron.schedule('flight-chat-review','* * * * *','select flight.chat_tick()');

-- Keep auth, membership, cache and existing academic write paths unchanged.
-- No operation accepts a group ID from a web client.
create function flight.chat_manage(op text,token text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  me flight.members:=flight.check_device(token); link flight.chat_links; draft flight.chat_drafts;
  is_owner boolean; info jsonb; requests jsonb; drafts jsonb; choice text:=args->>'action';
  v boolean; entry jsonb; detail text; subject_id text; published_id text;
begin
  if octet_length(args::text)>24000 then raise exception 'INVALID_DATA';end if;
  select owner_id=me.id and me.role='admin', jsonb_build_object('ready',state='ready','bot',username)
    into is_owner,info from flight.chat_gateway;
  select * into link from flight.chat_links where group_id=me.group_id;
  if op in ('chat_status','chat_list') then
    info:=info||jsonb_build_object('linked',link.binding is not null,'binding',link.binding,
      'automatic',coalesce(link.automatic,false),'opted',exists(select from flight.chat_optins where member_id=me.id));
    if op='chat_status' then return info;end if;
  end if;
  if op='chat_consent' then
    if me.telegram_id is null or link.binding is null or link.binding::text is distinct from args->>'binding'
      or jsonb_typeof(args->'enabled') is distinct from 'boolean' then raise exception 'DENIED';end if;
    perform pg_advisory_xact_lock(hashtextextended(me.id::text,0));
    if (args->>'enabled')::boolean then
      insert into flight.chat_optins(group_id,binding,member_id) values(me.group_id,link.binding,me.id)
        on conflict do nothing;
    else
      delete from flight.chat_optins where member_id=me.id;
      update flight.chat_drafts set author=null,body=null where author=me.id and body is not null;
    end if;
    return '{"ok":true}';
  end if;
  if not flight.staff() then raise exception 'DENIED';end if;
  if op='chat_counts' then
    return jsonb_build_object('count',
      (select count(*) from flight.chat_drafts where group_id=me.group_id and body is not null and created_at>now()-interval '7 days')
      +case when is_owner then (select count(*) from flight.chat_requests where state in ('pending','failed')
        and created_at>now()-interval '48 hours') else 0 end);
  end if;
  if op='chat_list' then
    if is_owner then
      select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',display_name,'username',handle,'label',label,
        'existing',existing_group is not null,'state',state,'at',created_at) order by created_at),'[]')
        into requests from flight.chat_requests where state<>'rejected' and created_at>now()-interval '48 hours';
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('id',d.id,'revision',d.revision,'body',d.body,'kind',d.kind,
      'manual',d.manual,'date',d.sent_at) order by d.created_at desc),'[]') into drafts
      from flight.chat_drafts d where d.group_id=me.group_id and d.binding=link.binding and d.body is not null
      and d.created_at>now()-interval '7 days';
    return info||jsonb_build_object('owner',is_owner,'requests',requests,'drafts',drafts);
  end if;
  if op='chat_decide' and is_owner and choice in ('approve','reject') then
    update flight.chat_requests set state=case when choice='approve' then 'approved' else 'rejected' end
      where id=(args->>'id')::uuid and state in ('pending','failed') and created_at>now()-interval '48 hours';
    if not found then raise exception 'CONFLICT';end if;
    perform flight.record_event('chat.'||choice,args->>'id');
    return '{"ok":true}';
  end if;
  if op not in ('chat_mode','chat_unlink','chat_review') then raise exception 'DENIED';end if;
  select * into link from flight.chat_links where group_id=me.group_id and binding::text=args->>'binding' for update;
  if not found then raise exception 'CONFLICT';end if;
  if op='chat_unlink' then
    delete from flight.chat_links where group_id=me.group_id;
    perform flight.record_event('chat.unlink',link.binding::text);
  elsif op='chat_mode' then
    if jsonb_typeof(args->'enabled') is distinct from 'boolean' then raise exception 'INVALID_DATA';end if;
    v:=(args->>'enabled')::boolean;
    update flight.chat_links set automatic=v,auto_since=case when v then clock_timestamp() end
      where group_id=me.group_id and automatic<>v;
    if found then perform flight.record_event(case when v then 'chat.auto' else 'chat.manual' end,link.binding::text);end if;
  else
    select * into draft from flight.chat_drafts where id=(args->>'id')::uuid and binding=link.binding
      and revision=(args->>'revision')::int and body is not null and created_at>now()-interval '7 days' for update;
    if not found then raise exception 'CONFLICT';end if;
    if choice='publish' then
      detail:=btrim(args->>'text');subject_id:=args->>'subject';published_id:='chat_'||draft.id::text;
      if length(coalesce(detail,'')) not between 2 and 4096 then raise exception 'INVALID_DATA';end if;
      entry:=jsonb_build_object('id',published_id,'subject',subject_id);
      if args->>'kind'='homework' then
        entry:=entry||jsonb_build_object('text',detail,'deadline',coalesce(args->>'deadline',''),'urgent',false,
          'subgroup',btrim(coalesce(args->>'subgroup','')));
      elsif args->>'kind'='materials' then
        entry:=entry||jsonb_build_object('caption',left(coalesce(nullif(btrim(args->>'caption'),''),detail),150),
          'category','Из чата','kind','note','body',detail,'url','');
      else raise exception 'INVALID_DATA';end if;
      perform flight.edit('save',jsonb_build_object('table',args->>'kind','rows',jsonb_build_array(entry)),me);
    elsif choice is distinct from 'reject' then raise exception 'INVALID_DATA';end if;
    update flight.chat_drafts set body=null,author=null where id=draft.id;
    perform flight.record_event('chat.'||case when choice='publish' then 'publish' else 'dismiss' end,draft.id::text);
  end if;
  return jsonb_build_object('ok',true,'published',published_id);
end $$;
revoke all on function flight.chat_manage(text,text,jsonb) from public,anon,authenticated,service_role;
grant create on schema flight to flight_runtime;
alter function flight.chat_manage(text,text,jsonb) owner to flight_runtime;
revoke create on schema flight from flight_runtime;
grant execute on function flight.chat_manage(text,text,jsonb) to anon;

create or replace function public.flight(op text,token text default '',args jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
  select case when left(op,5)='chat_' then flight.chat_manage(op,token,args) else flight.dispatch(op,token,args) end
$$;
notify pgrst,'reload schema';
