-- Disposable fixture only. No Telegram requests, no delivery.
begin;
do $$
declare
  owner_id uuid; owner_token text; leader_id uuid; leader_token text; student_token text; student uuid;
  a uuid; b uuid; bot bigint; owner_tg bigint; r jsonb; meta jsonb; request_id uuid; binding uuid; s jsonb;
  stamp bigint:=floor(extract(epoch from clock_timestamp())); ticket uuid; row_id uuid;
begin
  if has_function_privilege('anon','public.flight_chat_receive(text,jsonb)','execute')
    or has_function_privilege('authenticated','public.flight_chat_receive(text,jsonb)','execute')
    or has_function_privilege('service_role','flight.chat_tick()','execute')
    or has_function_privilege('anon','flight.setup_chat()','execute')
    or has_table_privilege('anon','flight.chat_drafts','SELECT,INSERT,UPDATE,DELETE')
    or has_table_privilege('authenticated','flight.chat_requests','SELECT,UPDATE') then raise exception 'exposed';end if;
  select g.owner_id,m.group_id,m.telegram_id into owner_id,a,owner_tg from flight.chat_gateway g
    join flight.members m on m.id=g.owner_id;
  owner_token:=flight.issue(owner_id,'session');
  select bot_id into bot from flight.telegram_config;
  ticket:=gen_random_uuid();
  update flight.chat_gateway set ticket_hash=flight.hash(ticket::text),expires_at=now()+interval '60 seconds';
  set local role service_role;
  begin perform public.flight_chat_receive('configured','{"username":"fixture_bot","state":"ready"}');
    raise exception 'changed setup with unclaimed ticket';
    exception when others then if sqlerrm<>'SETUP_EXPIRED' then raise;end if;end;
  if public.flight_chat_receive('claim',jsonb_build_object('ticket',ticket))->>'bot' is distinct from bot::text
    or public.flight_chat_receive('claim',jsonb_build_object('ticket',ticket))<>'{}' then raise exception 'setup replay';end if;
  perform public.flight_chat_receive('configured','{"username":"fixture_bot","state":"ready"}');
  meta:=jsonb_build_object('bot','fixture_bot','date',stamp,'sender',777,'chat',-10,'label','М3О-987БВ-26','name','Fixture Head');
  perform public.flight_chat_receive('request',meta);
  perform public.flight_chat_receive('request',meta);
  perform public.flight_chat_receive('request',meta||jsonb_build_object('chat',-11,'sender',778,'label','М3О-122БВ-26'));
  reset role;
  if exists(select from flight.chat_links) or exists(select from flight.members where telegram_id=777)
    or (select count(*) from flight.chat_requests)<>1 then raise exception 'premature access or collision';end if;
  set local role anon;
  r:=public.flight('chat_list',owner_token);
  request_id:=(r#>>'{requests,0,id}')::uuid;
  if request_id is null or r->>'owner' is distinct from 'true' or r::text like '%"applicant"%' then raise exception 'queue';end if;
  if public.flight('chat_counts',owner_token)->>'count' is distinct from '1' then raise exception 'request badge';end if;
  perform public.flight('chat_decide',owner_token,jsonb_build_object('id',request_id,'action','approve'));
  reset role;
  perform flight.chat_tick();
  if exists(select from flight.chat_links) then raise exception 'missed recheck';end if;
  insert into net._http_response(id,status_code,content) values(1,200,'{"state":"verified"}');
  perform flight.chat_tick();
  if exists(select from flight.chat_links) then raise exception 'unclaimed recheck';end if;
  perform public.flight('chat_decide',owner_token,jsonb_build_object('id',request_id,'action','approve'));
  perform flight.chat_tick();
  ticket:=gen_random_uuid();
  update flight.chat_requests set ticket_hash=flight.hash(ticket::text) where id=request_id;
  set local role service_role;
  if public.flight_chat_receive('verify',jsonb_build_object('ticket',ticket))->>'sender' is distinct from '777'
    or public.flight_chat_receive('verify',jsonb_build_object('ticket',ticket))<>'{}' then raise exception 'verify replay';end if;
  reset role;
  perform flight.chat_tick();
  select id,group_id into strict leader_id,b from flight.members where telegram_id=777 and role='starosta';
  if a=b or not exists(select from flight.profile where member_id=leader_id) then raise exception 'isolation';end if;
  leader_token:=flight.issue(leader_id,'session');
  insert into flight.members(group_id,name,status,telegram_id,editor) values(b,'Student','active',779,true) returning id into student;
  student_token:=flight.issue(student,'session');
  insert into public.subjects(group_id,id,name) values(b,'math_fixture','Math'),(a,'other_fixture','Other');
  set local role anon;
  r:=public.flight('chat_list',leader_token);
  binding:=(r->>'binding')::uuid;
  if binding is null or r->>'requests' is not null or r->>'automatic'<>'false' then raise exception 'leader access';end if;
  begin perform public.flight('chat_decide',leader_token,jsonb_build_object('id',request_id,'action','approve'));
    raise exception 'operator bypass';exception when others then if sqlerrm<>'DENIED' then raise;end if;end;
  begin perform public.flight('chat_list',student_token);
    raise exception 'editor read';exception when others then if sqlerrm<>'DENIED' then raise;end if;end;
  s:=jsonb_build_object('binding',binding,'enabled',true);
  perform public.flight('chat_mode',leader_token,s);
  reset role;
  meta:=jsonb_build_object('date',floor(extract(epoch from clock_timestamp())),'sender',779,'chat',-10,
    'source',11,'manual',false,'binding',binding,'body','Решить пример','kind','homework');
  set local role service_role;
  if public.flight_chat_receive('draft',meta)<>'{}' then raise exception 'no consent';end if;
  reset role;
  set local role anon;
  perform public.flight('chat_consent',student_token,s);
  reset role;
  set local role service_role;
  meta:=meta||jsonb_build_object('date',floor(extract(epoch from clock_timestamp())));
  if public.flight_chat_receive('route',meta)->>'binding' is distinct from binding::text
    or public.flight_chat_receive('draft',meta||'{"chat":-99}')<>'{}'
    or public.flight_chat_receive('draft',meta||jsonb_build_object('sender',owner_tg))<>'{}'
    or public.flight_chat_receive('draft',meta)->>'queued' is distinct from 'true'
    or public.flight_chat_receive('draft',meta)<>'{}' then raise exception 'routing';end if;
  reset role;
  if exists(select from public.homework where group_id=b) or exists(select from flight.bot_events where group_id=b)
    or (select count(*) from flight.chat_drafts)<>1 then raise exception 'unapproved';end if;
  if public.flight('chat_counts',leader_token)->>'count' is distinct from '1' or public.flight('chat_counts',owner_token)->>'count' is distinct from '0' then raise exception 'badge isolation';end if;
  if public.flight('chat_list',owner_token)->'drafts'<>'[]' or public.flight('snapshot',leader_token)::text like '%Решить пример%' then raise exception 'draft leak';end if;
  row_id:=(public.flight('chat_list',leader_token)#>>'{drafts,0,id}')::uuid;
  s:=jsonb_build_object('id',row_id,'binding',binding,'revision',1,'action','publish','kind','homework','subject','math_fixture',
    'text','Проверенное задание','deadline','2027-01-05');
  begin perform public.flight('chat_review',student_token,s);
    raise exception 'editor publish';exception when others then if sqlerrm<>'DENIED' then raise;end if;end;
  begin perform public.flight('chat_review',owner_token,s);
    raise exception 'cross-group publish';exception when others then if sqlerrm<>'CONFLICT' then raise;end if;end;
  begin perform public.flight('chat_review',leader_token,s||'{"subject":"other_fixture"}');
    raise exception 'other subject';exception when others then if sqlerrm<>'INVALID_SUBJECT' then raise;end if;end;
  perform public.flight_chat_receive('draft',meta||jsonb_build_object('edited',stamp+10,'body','Решить другое'));
  begin perform public.flight('chat_review',leader_token,s);
    raise exception 'stale approval';exception when others then if sqlerrm<>'CONFLICT' then raise;end if;end;
  s:=s||'{"revision":2}';
  set local role anon;
  perform public.flight('chat_review',leader_token,s);
  begin perform public.flight('chat_review',leader_token,s);
    raise exception 'double publish';exception when others then if sqlerrm<>'CONFLICT' then raise;end if;end;
  reset role;
  if (select count(*) from public.homework where group_id=b and text='Проверенное задание')<>1
    or (select count(*) from flight.bot_events where group_id=b)<>1 or exists(select from flight.chat_drafts where body is not null or author is not null)
    or public.flight_chat_receive('draft',meta||jsonb_build_object('edited',stamp+20))<>'{}' then raise exception 'published twice';end if;
  perform public.flight_chat_receive('draft',meta||'{"source":12}');
  perform public.flight('chat_consent',student_token,jsonb_build_object('binding',binding,'enabled',false));
  if exists(select from flight.chat_drafts where body is not null) then raise exception 'revocation';end if;
  meta:=meta||'{"source":13,"sender":777,"submitter":777,"manual":true,"bot":"fixture_bot"}';
  perform public.flight_chat_receive('draft',meta);
  row_id:=(public.flight('chat_list',leader_token)#>>'{drafts,0,id}')::uuid;
  perform public.flight('chat_review',leader_token,s||jsonb_build_object('id',row_id,'revision',1,'kind','materials'));
  if not exists(select from public.materials where group_id=b and kind='note' and body='Проверенное задание') then raise exception 'material';end if;
  perform public.flight_chat_receive('draft',meta||'{"source":14}');
  row_id:=(public.flight('chat_list',leader_token)#>>'{drafts,0,id}')::uuid;
  perform public.flight('chat_review',leader_token,s||jsonb_build_object('id',row_id,'revision',1,'action','reject'));
  if public.flight('chat_list',leader_token)->'drafts'<>'[]' then raise exception 'rejection';end if;
  perform public.flight('chat_unlink',leader_token,jsonb_build_object('binding',binding));
  if exists(select from flight.chat_drafts) or exists(select from flight.chat_links) or public.flight_chat_receive('draft',meta)<>'{}'
    then raise exception 'unlink';end if;
  -- A fresh approval is also required for the original group. Linking must
  -- reuse the existing workspace and member, and preserve its previous data.
  set local role service_role;
  meta:=jsonb_build_object('bot','fixture_bot','date',floor(extract(epoch from clock_timestamp())),
    'sender',owner_tg,'chat',-14,'name','Existing Owner');
  perform public.flight_chat_receive('request',meta);
  reset role;
  select id into strict request_id from flight.chat_requests where existing_group=a;
  perform public.flight('chat_decide',owner_token,jsonb_build_object('id',request_id,'action','reject'));
  perform flight.chat_tick();
  if exists(select from flight.chat_links) then raise exception 'rejected link';end if;
  update flight.chat_requests set created_at=now()-interval '2 hours';
  perform flight.chat_tick();
  perform public.flight_chat_receive('request',meta);
  select id into strict request_id from flight.chat_requests where existing_group=a;
  perform public.flight('chat_decide',owner_token,jsonb_build_object('id',request_id,'action','approve'));
  perform flight.chat_tick();
  ticket:=gen_random_uuid();
  update flight.chat_requests set ticket_hash=flight.hash(ticket::text) where id=request_id;
  perform public.flight_chat_receive('verify',jsonb_build_object('ticket',ticket));
  perform flight.chat_tick();
  if public.flight('chat_status',owner_token)->>'linked' is distinct from 'true'
    or not exists(select from public.subjects where group_id=a and id='other_fixture') then raise exception 'existing link';end if;
  perform public.flight_chat_receive('removed',meta||jsonb_build_object('date',stamp+20));
  if exists(select from flight.chat_links) then raise exception 'removed chat';end if;
end $$;
rollback;
