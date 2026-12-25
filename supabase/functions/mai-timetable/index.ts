// Called by the private schedule queue only. Neither URLs nor group names come from a request.
import { parseMai, parseCalendar, readFeed, mergeRows, compare406 } from './parse.mjs';

const reject = (error: string, status = 400) => Response.json({error}, {status});
async function claim(ticket: string) {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw Error('SERVICE');
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/flight_mai_claim', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(6000),
    headers:{apikey:key, Authorization:'Bearer '+key, 'Content-Type':'application/json'},
    body:JSON.stringify({ticket})
  });
  if (!r.ok) throw Error('SERVICE');
  return await r.json();
}

Deno.serve(async req => {
  if(req.method!=='POST' || !req.headers.get('content-type')?.startsWith('application/json')
      || Number(req.headers.get('content-length'))>256) return reject('DENIED',403);
  const input = await req.json().catch(()=>null);
  if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(input?.ticket)) return reject('DENIED',403);
  let source;
  try { source = await claim(input.ticket); } catch { return reject('SERVICE',503); }
  if(!source || !/^[a-f0-9]{32}$/.test(source.file)) return reject('DENIED',403);
  const group=encodeURIComponent(source.code);
  async function load(url:string,accept:string) {
    const r=await fetch(url,{headers:{Accept:accept},redirect:'error',signal:AbortSignal.timeout(10500)});
    if(!r.ok||r.redirected) throw Error('HTTP');
    return await readFeed(r);
  }
  // Existing sessions check a fixed group only, never a URL supplied by a client.
  try {
    const raw=await load('https://public.mai.ru/schedule/data/'+source.file+'.json','application/json');
    const items=mergeRows(parseMai(raw,source.code));
    return Response.json({group:source.code,source:'mai',items});
  } catch {
    // Keep certificate checks on. Mark any fallback in the public-facing status.
    try {
      const [calendar,reference]=await Promise.all([
        load('https://schedule.maisch.ru/calendar/'+group+'.ics','text/calendar'),
        load('https://kaf406.ru/schedule/student/'+group+'.ics','text/calendar').catch(()=>null)
      ]);
      let items=mergeRows(parseCalendar(calendar,source.code));
      if(reference)try{items=compare406(reference,items)}catch{/* review manually */}
      return Response.json({group:source.code,source:'maisch',items});
    } catch {return reject('SOURCE_UNAVAILABLE',502)}
  }
});
