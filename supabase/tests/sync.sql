-- No external I/O. Exercise the same RPC as both devices and another group.
begin;
do $$
declare g uuid; who uuid; g2 uuid; other uuid; admin text; rival text; student text; a jsonb; b jsonb; c jsonb;
  s text:='sub_'||gen_random_uuid(); mark text; part jsonb;
begin
  insert into flight.groups(label) values(gen_random_uuid()::text) returning id into g;
  insert into flight.groups(label) values(gen_random_uuid()::text) returning id into g2;
  insert into flight.members(name,group_id,role) values('Test Owner',g,'admin') returning id into who;
  insert into flight.members(name,group_id,role) values('Other Group',g2,'admin') returning id into other;
  admin:=public.flight('login','',jsonb_build_object('code',flight.issue(who,'invite'),'purpose','invite'))->>'token';
  rival:=public.flight('login','',jsonb_build_object('code',flight.issue(other,'invite')))->>'token';
  student:=public.flight('login','',public.flight('invite',admin,'{"name":"Test Student"}'))->>'token';
  mark:=flight.issue(who,'recovery');
  begin
    perform public.flight('login','',jsonb_build_object('code',mark,'purpose','device'));raise exception 'wrong login mode';
  exception when others then if sqlerrm<>'INVALID_CODE' then raise;end if;end;
  a:=public.flight('snapshot',student);
  part:=jsonb_build_object('version',a->>'version','delta',true,'study',a->'study');
  b:=public.flight('profile',student,'{"changes":{"notes_x":{"value":"train","base":null}}}');
  c:=public.flight('snapshot',student,part);
  if c?'db' or c#>>'{profile,notes_x}' is distinct from 'train'
    or split_part(c->>'version',':',3) is distinct from b->>'profile_version' then raise exception 'personal delta';end if;
  if not (public.flight('snapshot',student,part-'delta')?'db') then raise exception 'legacy response';end if;
  perform public.flight('device',admin);
  c:=public.flight('snapshot',student,part);
  if c->>'db' is not null or c#>>'{me,role}' is distinct from 'student' then raise exception 'service delta';end if;
  b:=jsonb_build_object('id',s,'name','Sample');
  perform public.flight('save',admin,jsonb_build_object('table','subjects','rows',jsonb_build_array(b)));
  c:=public.flight('snapshot',student,part);
  if c#>>'{db,subjects,0,id}' is distinct from s then raise exception 'parallel update lost';end if;
  b:=jsonb_build_object('id','class_'||gen_random_uuid(),'date',((now() at time zone 'Europe/Moscow')::date-1)::text,
    'w','both','time_start','09:00','time_end','10:30','type','ЛК','subject','Sample');
  part:=jsonb_build_object('table','schedule','rows',jsonb_build_array(b),'expected_study',c->>'study');
  begin
    perform public.flight('save',admin,jsonb_build_object('table','schedule','rows',
      jsonb_build_array(b||jsonb_build_object('subject_id','missing_'||gen_random_uuid()))));
    raise exception 'unknown subject accepted';
  exception when others then if sqlerrm<>'INVALID_SUBJECT' then raise;end if;end;
  perform public.flight('save',admin,part);
  c:=public.flight('snapshot',student);
  if c#>>'{db,schedule,0,subject_id}' is distinct from s then raise exception 'missing link';end if;
  begin
    perform public.flight('save',admin,part);raise exception 'stale preview accepted';
  exception when others then if sqlerrm<>'CONFLICT' then raise;end if;end;
  begin
    perform public.flight('mark',admin,jsonb_build_object('pair',b->>'id','member',who));raise exception 'self-mark';
  exception when others then if sqlerrm<>'DENIED' then raise;end if;end;
  b:=jsonb_build_object('id',s,'name','Sample');
  perform public.flight('assessment',admin,jsonb_build_object('version',c->>'version','term','2026-autumn','ids',jsonb_build_array(s)));
  if public.flight('snapshot',student)#>>'{assessments,2026-autumn,0}' is distinct from s then raise exception 'assessment';end if;
  perform public.flight('archive',admin,jsonb_build_object('table','subjects','rows',jsonb_build_array(b||'{"revision":1}')));
  if public.flight('archives',admin)#>>'{0,id}' is distinct from s or public.flight('archives',rival)<>'[]' then raise exception 'archive isolation';end if;
  insert into flight.bot_outbox(member_id,kind) values(who,'test');
  if public.flight('system',admin)->>'waiting' is distinct from '1' or public.flight('system',rival)->>'waiting' is distinct from '0' then raise exception 'outbox isolation';end if;
  foreach mark in array array['system','archives','assessment'] loop
    begin perform public.flight(mark,student);raise exception 'student access';exception when others then if sqlerrm<>'DENIED' then raise;end if;end;
  end loop;
end $$;
rollback;
