// Static shell only. Never intercept RPCs, Telegram, private media or other GitHub Pages apps.
const prefix='mzo-flight-shell-';
const cacheName=prefix+'20261226.1';
const root=new URL(self.registration.scope);
const assets=['index.html','app.css','interface.css','app.js','motion.js','notifications.js','launch.js','data.js','config.js','daily.js','supabase/functions/mai-timetable/parse.mjs'].map(path=>new URL(path,root).href);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k))
  )));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==root.origin)return;
  const path=url.pathname===root.pathname?assets[0]:url.origin+url.pathname;
  if(!assets.includes(path))return;
  event.respondWith((async()=>{
    // Only the clean paths above enter the cache. A launch query is never persisted.
    const copy=caches.open(cacheName).then(cache=>cache.match(path)).catch(()=>undefined);
    let timer;
    try{
      const network=fetch(event.request,{cache:'no-cache'}).then(response=>response.ok?response:undefined);
      const timeout=new Promise(resolve=>{
        timer=setTimeout(()=>resolve(copy.then(hit=>hit||network)),2200);
      });
      return (await Promise.race([network,timeout]))||await copy||Response.error();
    }catch{
      return await copy||Response.error();
    }finally{clearTimeout(timer)}
  })());
});
