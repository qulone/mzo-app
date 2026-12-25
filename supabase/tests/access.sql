-- Run as the project owner. Every fixture is inside the rolled-back transaction.
begin;
do $tests$
declare
  g uuid; g2 uuid; ma uuid; mb uuid; c text; a text; b text; s text; star text; sid uuid;
  inv jsonb; outp jsonb; r jsonb; d text; hw text:='hw_'||gen_random_uuid(); sub text:='sub_'||gen_random_uuid();
  pair text:='pair_'||gen_random_uuid(); mat text:='mat_'||gen_random_uuid();
begin
  insert into flight.groups(label) values(gen_random_uuid()::text) returning id into g;
  insert into flight.groups(label) values(gen_random_uuid()::text) returning id into g2;
  insert into flight.members(name,group_id,role) values('Test Owner',g,'admin') returning id into ma;
  insert into flight.members(name,group_id,role) values('Other Group',g2,'admin') returning id into mb;
  a:=public.flight('login','',jsonb_build_object('code',flight.issue(ma,'invite')))->>'token';
  b:=public.flight('login','',jsonb_build_object('code',flight.issue(mb,'invite')))->>'token';
  begin perform public.flight('snapshot','');raise exception 'failed guest'; exception when others then if sqlerrm<>'LOGIN_REQUIRED' then raise; end if; end;
  inv:=public.flight('invite',a,'{"name":"Test Lead","role":"starosta"}');
  star:=public.flight('login','',inv)->>'token';
  begin perform public.flight('invite',star,'{"name":"Test Fake","role":"admin"}');raise exception 'failed role'; exception when others then if sqlerrm<>'DENIED' then raise; end if; end;
  inv:=public.flight('invite',star,'{"name":"Test Student"}');sid:=(inv->>'id')::uuid;
  s:=public.flight('login','',inv)->>'token';
  begin perform public.flight('login','',inv);raise exception 'recycled'; exception when others then if sqlerrm<>'INVALID_CODE' then raise; end if; end;
  begin perform public.flight('save',s,'{}');raise exception 'student save'; exception when others then if sqlerrm<>'DENIED' then raise; end if; end;
  begin perform public.flight('journal',s,'{}');raise exception 'student journal'; exception when others then if sqlerrm<>'DENIED' then raise; end if; end;
  begin perform public.flight('revoke',b,jsonb_build_object('id',sid,'version',2));raise exception 'group revoke'; exception when others then if sqlerrm<>'DENIED' then raise; end if; end;
  perform public.flight('save',star,jsonb_build_object('table','subjects','rows',jsonb_build_array(jsonb_build_object('id',sub,'name','Subject'))));
  r:=jsonb_build_object('id',hw,'subject',sub,'text','First');
  perform public.flight('save',a,jsonb_build_object('table','homework','rows',jsonb_build_array(r)));
  r:=r||'{"revision":1,"text":"Changed"}';
  perform public.flight('save',star,jsonb_build_object('table','homework','rows',jsonb_build_array(r)));
  begin perform public.flight('save',a,jsonb_build_object('table','homework','rows',jsonb_build_array(r)));raise exception 'stale edit'; exception when others then if sqlerrm<>'CONFLICT' then raise; end if;end;
  if public.flight('snapshot',b)#>>'{db,homework,0,id}' is not null then raise exception 'group leak'; end if;
  outp:=public.flight('snapshot',s);
  if outp#>>'{db,homework,0,text}' is distinct from 'Changed' or outp?'members' then raise exception 'read scope'; end if;
  if public.flight('snapshot',s,jsonb_build_object('version',outp->>'version'))?'db' then raise exception 'unchanged'; end if;
  begin perform public.flight('archive',star,jsonb_build_object('table','homework','rows',jsonb_build_array(r)));raise exception 'staff delete'; exception when others then if sqlerrm<>'DENIED' then raise; end if;end;
  outp:=public.flight('archive',a,jsonb_build_object('table','homework','rows',jsonb_build_array(r||'{"revision":2}')));
  if public.flight('snapshot',s)#>'{db,homework}'<>'[]'::jsonb then raise exception 'archive';end if;
  perform public.flight('restore',a,jsonb_build_object('table','homework','rows',outp));
  perform public.flight('save',a,jsonb_build_object('table','materials','rows',jsonb_build_array(
    jsonb_build_object('id',mat,'subject',sub,'caption','Photo','kind','photo','url','data:image/jpeg;base64,QQ=='))));
  if public.flight('photo',b,jsonb_build_object('id',mat)) is not null or public.flight('photo',s,jsonb_build_object('id',mat)) is null then raise exception 'photo scope'; end if;
  d:=((now() at time zone 'Europe/Moscow')::date-1)::text;
  perform public.flight('save',star,jsonb_build_object('table','schedule','rows',jsonb_build_array(jsonb_build_object(
    'id',pair,'subject','Subject','type','ЛК','date',d,'time_start','09:00','time_end','10:30','w','both'))));
  begin perform public.flight('mark',s,jsonb_build_object('pair',pair));raise exception 'time';exception when others then if sqlerrm<>'DENIED' then raise;end if;end;
  r:=public.flight('mark',star,jsonb_build_object('pair',pair,'member',sid));
  begin perform public.flight('mark',star,jsonb_build_object('pair',pair,'member',sid));raise exception 'duplicate';exception when others then if sqlerrm<>'ALREADY_MARKED' then raise;end if;end;
  r:=public.flight('unmark',star,r);
  perform public.flight('restore_mark',a,r);
  if jsonb_array_length(public.flight('journal',a,jsonb_build_object('day',d))->'events')<>3 then raise exception 'journal';end if;
  if jsonb_array_length(public.flight('snapshot',s)->'marks')<>1 or jsonb_array_length(public.flight('snapshot',star)->'marks')<>0 then raise exception 'personal attendance';end if;
  c:=public.flight('device',s)->>'code';
  c:=public.flight('login','',jsonb_build_object('code',c))->>'token';
  perform public.flight('profile',s,'{"changes":{"done":{"base":null,"value":["test"]}}}');
  if public.flight('snapshot',c)#>>'{profile,done,0}' is distinct from 'test' then raise exception 'device sync'; end if;
  if (public.flight('snapshot',a)->'profile')?'done' then raise exception 'personal data';end if;
  if public.flight('profile',c,'{"changes":{"done":{"base":null,"value":[]}}}')#>>'{conflicts,0}' is distinct from 'done' then raise exception 'profile conflict';end if;
  perform public.flight('revoke',a,jsonb_build_object('id',sid,'version',3));
  begin perform public.flight('snapshot',c);raise exception 'revoked';exception when others then if sqlerrm<>'LOGIN_REQUIRED' then raise;end if;end;
end $tests$;
select true as passed;
rollback;
