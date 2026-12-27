import {snapshotPage,maxParts} from './parts.mjs';
// A second ingress for desktop WebViews. No privileged credentials, redirects,
// client-specified host or arbitrary RPC. The database enforces the same session.
const origin = 'https://qulone.github.io';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
};
const reply = (data: object, status = 200) => Response.json(data, { headers, status });
Deno.serve(async req => {
  if(req.headers.has('origin') && req.headers.get('origin') !== origin) return reply({error:'DENIED'},403);
  if(req.method === 'OPTIONS') return new Response(null,{headers});
  if(req.method === 'GET') return reply({flight:'ready'});
  const path = new URL(req.url).pathname.split('/').pop();
  const paged=path==='snapshot', name=paged?'flight':path;
  if(req.method !== 'POST' || !name || !['flight','flight_connect'].includes(name))
    return reply({error:'DENIED'},403);
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  if(!key) return reply({error:'UNAVAILABLE'},503);
  try {
    const limit = !paged && name === 'flight' ? 8 * 1024 * 1024 : 32768;
    if(Number(req.headers.get('content-length')) > limit) return reply({error:'INVALID_DATA'},413);
    const reader = req.body?.getReader();
    if(!reader) return reply({error:'INVALID_DATA'},400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    for(;;){
      const step = await reader.read();
      if(step.done)break;
      size += step.value.byteLength;
      if(size > limit){await reader.cancel();return reply({error:'INVALID_DATA'},413)}
      chunks.push(step.value);
    }
    let body: BodyInit=new Blob(chunks);
    let index=0;
    if(paged){
      // This route can never submit an edit, sign-in or one-time code.
      const input=await new Response(body).json().catch(()=>null);
      if(input?.op!=='snapshot'||typeof input.token!=='string'||!Number.isInteger(input.part)
        ||input.part<0||input.part>=maxParts)return reply({error:'INVALID_DATA'},400);
      index=input.part;
      body=JSON.stringify({op:'snapshot',token:input.token,args:input.args||{}});
    }
    const result = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/' + name, {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(12500),
      headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body
    });
    if(!result.headers.get('content-type')?.includes('application/json'))return reply({error:'UNAVAILABLE'},502);
    if(paged&&result.ok){
      const page=await snapshotPage(await result.json(),index);
      return page?reply(page):reply({error:'UNAVAILABLE'},503);
    }
    return new Response(result.body,{status:result.status,headers:{...headers,'Content-Type':'application/json'}});
  }catch{return reply({error:'UNAVAILABLE'},502)}
});
