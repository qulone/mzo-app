import {handle} from './incoming.mjs';

const project=Deno.env.get('SUPABASE_URL')!;
const token=Deno.env.get('TELEGRAM_BOT_TOKEN')?.trim()||'';
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const url=project+'/functions/v1/flight-chat';
async function post(target:string,data:object,headers:Record<string,string>={}){
  const res=await fetch(target,{method:'POST',redirect:'error',signal:AbortSignal.timeout(4200),
    headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(!res.ok)throw Error('UNAVAILABLE');
  return res.json();
}
async function api(method:string,body:object){
  const out=await post('https://api.telegram.org/bot'+token+'/'+method,body);
  if(!out?.ok)throw Error('TELEGRAM');
  return out.result;
}
const rpc=(op:string,args:object)=>post(project+'/rest/v1/rpc/flight_chat_receive',{op,args},
  {apikey:key,Authorization:'Bearer '+key});
Deno.serve(req=>handle(req,{api,rpc,token,url}));
