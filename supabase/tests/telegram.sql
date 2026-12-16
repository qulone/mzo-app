-- Owner-only integration test of the post-verification handoff. No real identity is used.
begin;
do $$
declare
  gid uuid; mid uuid; bot bigint; args jsonb; outp jsonb; token text;
begin
  bot:=(flight.telegram('config','{}')->>'bot_id')::bigint;
  if bot is null then raise exception 'Missing bot configuration'; end if;
  insert into flight.groups(label) values(gen_random_uuid()::text) returning id into gid;
  insert into flight.members(group_id, name) values(gid,'Test Account') returning id into mid;
  args:=jsonb_build_object('telegram_id', 9000000000000001, 'bot_id',bot, 'proof',encode(flight.hash(gen_random_uuid()::text),'hex'),
    'code',flight.issue(mid,'invite'));
  outp:=flight.telegram('login',args);
  token:=outp->>'token';
  if public.flight('snapshot',token)#>>'{me,linked}' is distinct from 'true' then raise exception 'missing link'; end if;
  begin
    perform flight.telegram('login',args);
    raise exception 'replay accepted';
  exception when others then if sqlerrm<>'REPLAY' then raise; end if;
  end;
  args:=(args-'code')||jsonb_build_object('proof',encode(flight.hash(gen_random_uuid()::text),'hex'));
  begin
    perform flight.telegram('login',args||jsonb_build_object('bot_id',bot+1));
    raise exception 'other bot accepted';
  exception when others then if sqlerrm<>'TELEGRAM_DISABLED' then raise; end if;
  end;
  if flight.telegram('login',args)->>'id' is distinct from mid::text then raise exception 'wrong profile';end if;
  perform public.flight('logout_all',token);
  begin
    perform public.flight('snapshot',token);
    raise exception 'logout failed';
  exception when others then if sqlerrm<>'LOGIN_REQUIRED' then raise; end if;
  end;
end $$;
select true as passed;
rollback;
