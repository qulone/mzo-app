// https://core.telegram.org/bots/webapps#validating-data-for-third-party-use
const publicKey = 'e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const utf8 = new TextEncoder();
const invalid = () => { throw Error('TELEGRAM_INVALID'); };

export async function verify(raw, botId, now = Date.now(), keyHex = publicKey) {
  if (typeof raw !== 'string' || raw.length > 16384 || !Number.isSafeInteger(botId) || botId <= 0) invalid();
  const data = new URLSearchParams(raw);
  const fields = [...data.keys()];
  if (fields.some(k => !/^\w+$/.test(k) || /[\r\n]/.test(data.get(k))) || new Set(fields).size !== fields.length) invalid();
  const time = Number(data.get('auth_date'));
  const age = Math.floor(now / 1000) - time;
  if (!Number.isSafeInteger(time) || !time || age < -30) invalid();
  if (age > 300) throw Error('TELEGRAM_EXPIRED');
  const sig = data.get('signature') || '';
  if (!/^[\w-]{86}={0,2}$/.test(sig)) invalid();
  const signature = Uint8Array.from(atob(sig.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  data.delete('signature');
  data.delete('hash');
  data.sort();
  const message = utf8.encode([botId + ':WebAppData', ...Array.from(data, ([k,v]) => k + '=' + v)].join('\n'));
  const bytes = Uint8Array.from(keyHex.match(/../g), b => parseInt(b, 16));
  const key = await crypto.subtle.importKey('raw', bytes, 'Ed25519', false, ['verify']);
  if (!await crypto.subtle.verify('Ed25519', key, signature, message)) invalid();
  const user = JSON.parse(data.get('user') || '{}');
  if (!Number.isSafeInteger(user?.id) || user.id <= 0 || user.is_bot) invalid();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', message));
  return { telegram_id: user.id, bot_id: botId, proof: Array.from(digest, b => b.toString(16).padStart(2,'0')).join('') };
}
