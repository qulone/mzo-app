import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verify} from '../supabase/functions/telegram-access/verify.mjs';

test('Telegram signs the sorted fields and the configured bot ID', async () => {
  const keys = await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);
  const pub = Buffer.from(await crypto.subtle.exportKey('raw',keys.publicKey)).toString('hex');
  const user = JSON.stringify({id:42,first_name:'Анна + МАИ'});
  const data = new URLSearchParams({user,auth_date:'1700000000',query_id:'test',hash:'not-a-secret'});
  const msg = '123:WebAppData\nauth_date=1700000000\nquery_id=test\nuser='+user;
  data.set('signature',Buffer.from(await crypto.subtle.sign('Ed25519',keys.privateKey,Buffer.from(msg))).toString('base64url'));
  const check=(s,bot=123,delta=0)=>verify(s,bot,1700000000000+delta,pub);
  const proof=await check(String(data));
  assert.equal(proof.telegram_id,42);
  assert.equal(proof.proof.length,64);
  await assert.rejects(check(String(data),456));
  await assert.rejects(check(String(data),123,301000));
  await assert.rejects(check(String(data),123,-31000));
  await assert.rejects(check(data+'&user=bad'));
  await assert.rejects(check(String(data).replace('42','43')));
  await assert.rejects(verify(String(data),123,1700000000000));
});
