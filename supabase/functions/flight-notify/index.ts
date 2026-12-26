import {deliver} from './message.mjs';

const reply = (state: string, code = 200) =>
  Response.json({state},{status:code,headers:{'Cache-Control':'no-store'}});

Deno.serve(async req => {
  if(req.method!=='POST' || req.headers.has('origin') || Number(req.headers.get('content-length'))>128)
    return reply('denied',403);
  try {
    const reader = req.body?.getReader();
    if(!reader) return reply('denied',403);
    const decoder = new TextDecoder();
    let raw = '';
    for(;;) {
      const {value,done} = await reader.read();
      if(done) break;
      if(raw.length + value.byteLength > 128) {await reader.cancel();return reply('denied',403)}
      raw += decoder.decode(value);
    }
    const {ticket} = JSON.parse(raw);
    if(typeof ticket!=='string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ticket))
      return reply('denied',403);
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if(!key) return reply('unavailable',503);
    // This atomic claim verifies a short-lived, single-use server ticket and
    // resolves both the recipient and the contents from the database.
    const response = await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/flight_notify_claim',{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(4500),
      headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({ticket})
    });
    if(!response.ok) return reply('unavailable',503);
    const job = await response.json();
    if(!job) return reply('denied',403);
    if(job.kind==='skip') return reply('skipped');
    const result = await deliver(job,Deno.env.get('TELEGRAM_BOT_TOKEN')?.trim());
    return Response.json(result,{headers:{'Cache-Control':'no-store'}});
  } catch { return reply('unavailable',503) }
});
