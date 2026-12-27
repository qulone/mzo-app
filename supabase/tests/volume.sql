-- Compare serialized snapshot bodies on synthetic data. No production calls.
begin;
do $$
declare
  g uuid; who uuid; admin text; student text; a jsonb; delta jsonb;
  full_bytes int; delta_bytes int; unchanged int;
begin
  insert into flight.groups(label) values (gen_random_uuid()::text) returning id into g;
  insert into flight.members(name,group_id,role) values ('Demo Admin',g,'admin') returning id into who;
  admin:=public.flight('login','',jsonb_build_object('code',flight.issue(who,'invite')))->>'token';
  student:=public.flight('login','',public.flight('invite',admin,'{"name":"Sample Student"}'))->>'token';
  for i in 0..1 loop
    perform public.flight('save',admin,jsonb_build_object('table','schedule','rows',(
      select jsonb_agg(jsonb_build_object('id','slot_'||gen_random_uuid(),'date',('2027-02-01'::date+n)::text,
        'time_start','09:00','time_end','10:30','subject','Алгебра','room','А-123','teacher','Пример',
        'type','ЛК','w','both')) from generate_series(i*130,i*130+129) n
    )));
  end loop;
  a:=public.flight('snapshot',student);
  if jsonb_array_length(a#>'{db,schedule}')<>260 then raise exception 'fixture size';end if;
  delta:=jsonb_build_object('version',a->'version','study',a->'study','delta',true);
  unchanged:=octet_length(public.flight('snapshot',student,delta)::text);
  perform public.flight('profile',student,'{"changes":{"notes_x":{"value":"train","base":null}}}');
  full_bytes:=octet_length(public.flight('snapshot',student,delta-'delta')::text);
  delta_bytes:=octet_length(public.flight('snapshot',student,delta)::text);
  raise notice 'Flight volume, 260 synthetic rows. Legacy % B, delta % B, unchanged % B.',full_bytes,delta_bytes,unchanged;
  if delta_bytes>=full_bytes/10 then raise exception 'excessive delta response';end if;
end $$;
rollback;
