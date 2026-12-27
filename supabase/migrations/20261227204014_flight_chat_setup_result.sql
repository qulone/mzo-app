-- The API role loads safeupdate. Target the single configuration row explicitly.
-- Leave a newer setup ticket intact if an older check finishes late.
grant select(singleton) on flight.chat_gateway to service_role;
do $$
declare
  original text:=pg_get_functiondef('public.flight_chat_receive(text,jsonb)'::regprocedure);
  needle text:='username=args->>''username'',checked_at=clock_timestamp();';
  replacement text:='username=args->>''username'',checked_at=clock_timestamp()
      where singleton and ticket_hash is null;
    if not found then raise exception ''SETUP_EXPIRED'';end if;';
begin
  if position(needle in original)=0 then raise exception 'Unexpected chat handler';end if;
  execute replace(original,needle,replacement);
end $$;
notify pgrst,'reload schema';
