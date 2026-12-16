-- Run after cutover. The only open web entry must be the device-authenticated dispatcher.
begin;
set local role anon;
do $$
declare t text;
begin
  foreach t in array array['schedule','subjects','homework','materials','attendance'] loop
    if has_table_privilege('anon','public.'||t,'SELECT,INSERT,UPDATE,DELETE') or
       has_table_privilege('authenticated','public.'||t,'SELECT,INSERT,UPDATE,DELETE') then
       raise exception 'Legacy table grant on %',t;
    end if;
  end loop;
  if has_function_privilege('anon','public.flight_telegram(text,jsonb)','execute')
    or has_function_privilege('authenticated','public.flight_telegram(text,jsonb)','execute')
    or has_function_privilege('anon','flight.issue(uuid,text)','execute')
    then raise exception 'Private operation exposed';end if;
  begin
    perform public.flight('snapshot','','{}');
    raise exception 'Guest access';
  exception when others then if sqlerrm<>'LOGIN_REQUIRED' then raise; end if;
  end;
  begin
    perform public.flight('login','','{"code":"invalid"}');
    raise exception 'Invalid code accepted';
  exception when others then if sqlerrm<>'INVALID_CODE' then raise; end if;
  end;
end $$;
reset role;
set local role service_role;
select public.flight_telegram('config','{}')->>'bot_id' is not null as server_configured;
rollback;
