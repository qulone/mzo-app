-- Only synthetic groups. The collector does not make HTTP requests.
begin;
do $$
declare
  g uuid; who uuid; auth_key text; pref jsonb; info jsonb; id1 text:='sc_'||gen_random_uuid();
  today date:=(now() at time zone 'Europe/Moscow')::date;
  day date:=today+1; moment timestamptz:=(day+time '08:00') at time zone 'Europe/Moscow';
  opts jsonb:='{"classes":false,"tasks":false,"digest":false,"night":true,"enabled":true,"version":0}';
  r jsonb; ticket uuid:=gen_random_uuid();
begin
  if has_function_privilege('anon','flight.notify_first(timestamptz)','execute')
    or has_function_privilege('flight_runtime','flight.notify_first(timestamptz)','execute')
    then raise exception 'unexpected execution grant';end if;
  insert into flight.groups(label) values(gen_random_uuid()::text) returning id into g;
  insert into flight.members(name,group_id,role) values('Owner',g,'admin') returning id into who;
  auth_key:=public.flight('login','',jsonb_build_object('code',flight.issue(who,'invite')))->>'token';
  update flight.members set telegram_id=9000000000000015 where id=who;
  perform public.flight('profile',auth_key,'{"changes":{"english_group":{"base":null,"value":"B"}}}');
  if public.flight('preferences',auth_key)->>'reminder' is distinct from '0' then raise exception 'not opt in';end if;
  foreach r in array array['0'::jsonb,'10'::jsonb,'null'::jsonb,'"60"'::jsonb] loop
    begin
      perform public.flight('subscribe',auth_key,opts||jsonb_build_object('reminder',r));raise exception 'invalid reminder';
    exception when others then if sqlerrm<>'INVALID_DATA' then raise;end if;end;
  end loop;
  pref:=public.flight('subscribe',auth_key,opts||'{"reminder":60}');
  pref:=public.flight('subscribe',auth_key,opts||'{"version":1,"classes":true}');
  if pref->>'reminder' is distinct from '60' then raise exception 'old client lost reminder';end if;
  r:=jsonb_build_object('id',id1,'subject','Physics','type','ЛК','date',day::text,'time_start','09:00','time_end','10:30','room','A','w','both');
  perform public.flight('save',auth_key,jsonb_build_object('table','schedule','rows',jsonb_build_array(
    r,r||jsonb_build_object('id',id1||'a','subgroup','A','time_start','07:59'),
    r||jsonb_build_object('id',id1||'b','teacher_status','cancelled','time_start','07:00'),
    r||jsonb_build_object('id',id1||'c','time_start','08:00','w',case when extract(week from day)::int%2=1 then 'den' else 'num' end),
    r||jsonb_build_object('id',id1||'d','time_start','10:45','time_end','12:15'))));
  perform flight.notify_first(moment-interval '1 minute');
  perform flight.notify_first(moment+interval '105 minutes');
  if exists(select from flight.bot_outbox where member_id=who) then raise exception 'early or second class';end if;
  perform flight.notify_first(moment);
  perform flight.notify_first(moment+interval '2 minutes');
  select payload into strict info from flight.bot_outbox where member_id=who and reminder_for=day;
  if info->>'id' is distinct from id1 or info->>'parallel' is distinct from 'false' then raise exception 'wrong first class';end if;
  perform public.flight('save',auth_key,jsonb_build_object('table','schedule','rows',jsonb_build_array(r||'{"revision":1,"room":"B"}')));
  perform flight.notify_first(moment+interval '3 minutes');
  if (select payload->>'room' from flight.bot_outbox where member_id=who) is distinct from 'B' then raise exception 'stale room';end if;
  perform public.flight('save',auth_key,jsonb_build_object('table','schedule','rows',jsonb_build_array(r||'{"revision":2,"teacher_status":"cancelled"}')));
  perform flight.notify_first(moment+interval '4 minutes');
  if exists(select from flight.bot_outbox where member_id=who and state='pending') then raise exception 'cancelled in queue';end if;
  -- Midnight crossover and simultaneous slots. The student can opt out even after queuing.
  day:=day+1;
  r:=r||jsonb_build_object('id',id1||'e','date',day::text,'time_start','00:30','time_end','02:00');
  perform public.flight('save',auth_key,jsonb_build_object('table','schedule','rows',jsonb_build_array(r,r||jsonb_build_object('id',id1||'f'))));
  perform flight.notify_first(moment+interval '15 hours 30 minutes');
  select payload into strict info from flight.bot_outbox where member_id=who and reminder_for=day;
  if info->>'parallel' is distinct from 'true' then raise exception 'parallel slots';end if;
  update flight.bot_outbox set state='running',ticket_hash=flight.hash(ticket::text),started_at=clock_timestamp()
    where member_id=who and reminder_for=day;
  perform public.flight('subscribe',auth_key,opts||'{"version":2,"enabled":false,"reminder":0}');
  set local role service_role;
  if public.flight_notify_claim(ticket)->>'kind' is distinct from 'skip' then raise exception 'delivery after opt out';end if;
  reset role;
end $$;
rollback;
