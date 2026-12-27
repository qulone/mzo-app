// Static shell only. Never intercept RPCs, Telegram, private media or other GitHub Pages apps.
const prefix='mzo-flight-shell-';
const cacheName=prefix+'20261227.5';
const root=new URL(self.registration.scope);
const assets=['index.html','app.css','interface.css','app.js','group-chat.js','motion.js','notifications.js','launch.js','data.js','config.js','daily.js','planner.js','supabase/functions/mai-timetable/parse.mjs'].map(path=>new URL(path,root).href);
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
    // A worker serves its own complete release until every old client closes.
    // The browser installs the next cache in parallel, never mixing modules.
    const hit=await caches.open(cacheName).then(cache=>cache.match(path)).catch(()=>null);
    if(hit)return hit;
    return Response.error();
  })());
});
