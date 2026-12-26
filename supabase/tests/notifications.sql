-- Synthetic memberships and claimed tickets only. No HTTP, no real recipient.
begin;
do $test$
declare g uuid; who uuid; other uuid; editor_token text; other_token text; o jsonb; info jsonb; token uuid;
  s text:='sub_'||gen_random_uuid(); p text:='sc_'||gen_random_uuid(); h text:='hw_'||gen_random_uuid();
  tomorrow text:=((now() at time zone 'Europe/Moscow')::date+1)::text;
  evening timestamptz:=(((now() at time zone 'Europe/Moscow')::date+time '20:01') at time zone 'Europe/Moscow');
  options jsonb:='{"classes":true,"tasks":true,"digest":true,"night":true,"enabled":true,"version":0}';
  rev int; subscription uuid;
begin
  if has_function_privilege('anon','public.flight_notify_claim(uuid)','execute')
    or has_function_privilege('authenticated','public.flight_notify_claim(uuid)','execute')
    or has_table_privilege('anon','flight.bot_outbox','select') then raise exception 'exposed';end if;
  insert into flight.groups(label) values(gen_random_uuid()::text) returning id into g;
  insert into flight.members(name,group_id,role) values('Test Owner',g,'admin') returning id into who;
  editor_token:=public.flight('login','',jsonb_build_object('code',flight.issue(who,'invite')))->>'token';
  o:=public.flight('invite',editor_token,'{"name":"Test Student"}');
  other:=(o->>'id')::uuid; other_token:=public.flight('login','',o)->>'token';
  if public.flight('preferences',other_token)->>'enabled' is distinct from 'false' then raise exception 'default opt in';end if;
  begin perform public.flight('subscribe',other_token,options);raise exception 'no link';
    exception when others then if sqlerrm<>'BIND_DENIED' then raise;end if;end;
  update flight.members set telegram_id=9000000000000012 where id=other;
  perform public.flight('profile',other_token,'{"changes":{"english_group":{"base":null,"value":"B"}}}');
  info:=public.flight('subscribe',other_token,options||'{"member_id":"ignored","chat_id":123}');
  if info->>'enabled' is distinct from 'true' or (select count(*) from flight.bot_preferences where group_id=g)<>1
    or exists(select from flight.bot_preferences where member_id=who) then raise exception 'identity mismatch';end if;
  begin perform public.flight('subscribe',other_token,options);raise exception 'stale version';
    exception when others then if sqlerrm<>'CONFLICT' then raise;end if;end;
  perform public.flight('save',editor_token,jsonb_build_object('table','subjects','rows',
    jsonb_build_array(jsonb_build_object('id',s,'name','Physics'))));
  o:=jsonb_build_object('id',p,'subject','Physics','type','ЛК','date',tomorrow,'time_start','09:00','time_end','10:30','room','A','w','both');
  perform public.flight('save',editor_token,jsonb_build_object('table','schedule','rows',jsonb_build_array(o,
    o||jsonb_build_object('id',p||'a','subgroup','A'),o||jsonb_build_object('id',p||'b','subgroup','b','teacher_status','cancelled'))));
  perform public.flight('save',editor_token,jsonb_build_object('table','homework','rows',
    jsonb_build_array(jsonb_build_object('id',h,'subject',s,'text','Exercise 1','deadline',tomorrow),
      jsonb_build_object('id',h||'d','subject',s,'text','Already accepted','deadline',tomorrow))));
  perform public.flight('profile',other_token,jsonb_build_object('changes',jsonb_build_object('stage_'||h||'d',
    jsonb_build_object('base',null,'value','accepted'))));
  info:=public.flight('preferences',other_token);
  if jsonb_array_length(info->'changes')<>4 then raise exception 'wrong subgroup in inbox';end if;
  perform flight.notify_collect();perform flight.notify_collect();
  if (select count(*) from flight.bot_outbox where member_id=other and kind='changes')<>1 or
     (select payload->>'total' from flight.bot_outbox where member_id=other and kind='changes')<>'4'
     then raise exception 'duplicate / wrong group';end if;
  perform public.flight('save',editor_token,jsonb_build_object('table','schedule','rows',jsonb_build_array(o||'{"revision":1,"room":"B"}')));
  perform public.flight('save',editor_token,jsonb_build_object('table','schedule','rows',jsonb_build_array(o||'{"revision":2,"room":"C"}')));
  perform flight.notify_collect();
  select payload into info from flight.bot_outbox where member_id=other and kind='changes' and payload->>'total'='1';
  if info#>>'{items,0,before,room}' is distinct from 'A' or info#>>'{items,0,after,room}' is distinct from 'C'
    then raise exception 'no consolidated diff';end if;
  perform flight.notify_collect(evening); perform flight.notify_collect(evening);
  select payload into strict info from flight.bot_outbox where member_id=other and kind='digest';
  if jsonb_array_length(info->'pairs')<>1 or info->'tasks'<>'["Exercise 1"]' then raise exception 'wrong plan';end if;
  insert into flight.bot_outbox(kind,state,finished_at) values('probe','ready',clock_timestamp());
  perform public.flight('notify_test',other_token);
  begin perform public.flight('notify_test',other_token);raise exception 'test flood';
    exception when others then if sqlerrm<>'BUSY' then raise;end if;end;
  token:=gen_random_uuid();
  update flight.bot_outbox set state='running',started_at=clock_timestamp(),ticket_hash=flight.hash(token::text)
    where member_id=other and kind='test';
  set local role service_role;
  info:=public.flight_notify_claim(token);
  if info->>'chat' is distinct from '9000000000000012' or public.flight_notify_claim(token) is not null then
    raise exception 'bad claim or replay';end if;
  reset role;
  token:=gen_random_uuid();
  update flight.bot_outbox set state='running',started_at=clock_timestamp(),ticket_hash=flight.hash(token::text)
    where member_id=other and kind='digest';
  perform public.flight('subscribe',other_token,options||'{"enabled":false,"version":1}');
  if public.flight_notify_claim(token)->>'kind' is distinct from 'skip' then raise exception 'sent after opt out';end if;
  perform public.flight('subscribe',other_token,options||'{"version":2}');
  perform public.flight('profile',other_token,'{"changes":{"english_group":{"base":"B","value":"A"}}}');
  if (select subgroup from flight.bot_preferences where member_id=other) is distinct from 'A' then raise exception 'stale subgroup';end if;
  select version into rev from flight.members where id=other;
  perform public.flight('revoke',editor_token,jsonb_build_object('id',other,'version',rev));
  if (select enabled from flight.bot_preferences where member_id=other) then raise exception 'subscription survived revocation';end if;
end $test$;
select true as passed;
rollback;
