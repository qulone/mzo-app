// Static shell only. Never intercept RPCs, Telegram, private media or other GitHub Pages apps.
const prefix='mzo-flight-shell-';
const cacheName=prefix+'20261225.1';
const root=new URL(self.registration.scope);
const assets=['index.html','app.css','app.js','data.js','config.js','daily.js','supabase/functions/mai-timetable/parse.mjs'].map(path=>new URL(path,root).href);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)));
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
    try{
      const response=await fetch(event.request);
      if(!response.ok)throw Error('unavailable');
      return response;
    }catch{
      const cache=await caches.open(cacheName);
      return await cache.match(path)||Response.error();
    }
  })());
});
