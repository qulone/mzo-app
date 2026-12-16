import { verify } from './verify.mjs';

const origin = 'https://qulone.github.io';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'apikey, content-type',
  'Access-Control-Allow-Methods': 'OPTIONS, POST',
  'Cache-Control': 'no-store'
};
const response = (body: object, status = 200) => Response.json(body, { status, headers });

async function rpc(op: string, args: object) {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw Error('NO_SERVICE');
  const r = await fetch(Deno.env.get('SUPABASE_URL') + '/rest/v1/rpc/flight_telegram', {
    method: 'POST', headers: {apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json'},
    body: JSON.stringify({ op, args })
  });
  const result = await r.json();
  if (!r.ok) throw Error(result.message || 'UNAVAILABLE');
  return result;
}

// This endpoint precedes sign-in. Only signed Telegram proofs can reach login/bind.
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, {headers});
  if (req.method !== 'POST' || (req.headers.has('origin') && req.headers.get('origin') !== origin))
    return response({error:'DENIED'}, 403);
  try {
    const raw = await req.text();
    if (raw.length > 32768) return response({error:'INVALID_DATA'}, 413);
    const {op, initData, code, token} = JSON.parse(raw);
    if (!['bind','login'].includes(op) || !initData) return response({error:'INVALID_DATA'}, 400);
    const {bot_id} = await rpc('config', {});
    if (!bot_id) return response({error:'TELEGRAM_DISABLED'}, 503);
    const proof = await verify(initData, bot_id);
    const result = await rpc(op, {...proof, ...(op === 'bind' ? {token} : {code})});
    return response(result);
  } catch (e) {
    const reason = e instanceof Error ? e.message : '';
    const error = ['REPLAY','LOGIN_REQUIRED','INVALID_CODE','INVITE_REQUIRED','TELEGRAM_DISABLED','BIND_DENIED']
      .includes(reason) ? reason : 'TELEGRAM_INVALID';
    return response({error}, 403);
  }
});
