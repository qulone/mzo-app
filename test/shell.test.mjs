import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';

const base='https://example.test/mzo-app/';
const root=new URL('../',import.meta.url);
const file=path=>readFileSync(new URL(path,root),'utf8');

function worker(fetch){
  const events={},files=new Set();
  const cache={
    addAll(paths){for(const request of paths)files.add(request.url)},
    async match(path){return files.has(path)?new Response('saved:'+path):undefined}
  };
  vm.runInNewContext(file('sw.js'),{
    self:{registration:{scope:base},addEventListener:(name,cb)=>events[name]=cb},
    caches:{open:async()=>cache},fetch,URL,Request,Response,
    setTimeout:cb=>setTimeout(cb,5),clearTimeout
  });
  return {files, install:()=>new Promise(resolve=>events.install({waitUntil:resolve})),
    request:(path,method='GET')=>{
      let value;
      events.fetch({request:new Request(new URL(path,base),{method}),respondWith:v=>value=v});
      return value;
    }};
}
test('offline shell includes HTML, both styles, all imports and no account data',async()=>{
  const w=worker(async()=>{throw Error('offline')});
  await w.install();
  for(const path of w.files)assert.ok(existsSync(new URL(path.slice(base.length),root)));
  for(const source of ['index.html','app.js','daily.js','data.js','motion.js','launch.js']){
    for(const m of file(source).matchAll(/['"]\.\/([^'"?]+\.(?:css|m?js))(?:\?[^'"]*)?['"]/g)){
      if(m[1]!=='sw.js')assert.ok(w.files.has(base+m[1]),m[1]);
    }
  }
  assert.equal(await (await w.request('?tgWebAppStartParam=private')).text(),'saved:'+base+'index.html');
  assert.equal(await (await w.request('app.js?v=1')).text(),'saved:'+base+'app.js');
  assert.equal(w.request('app.js','POST'),undefined);
  assert.equal(w.request('../site/app.js'),undefined);
  assert.equal(w.request('https://telegram.org/js/telegram-web-app.js'),undefined);
  assert.equal(w.request('https://example.org/rest/v1/rpc/flight','POST'),undefined);
  assert.equal(w.request('uploads/photo.jpg'),undefined);
});
test('an active worker pins all assets until the next complete release activates',async()=>{
  const slow=worker(()=>new Promise(()=>{}));await slow.install();
  assert.equal(await (await slow.request('index.html')).text(),'saved:'+base+'index.html');
  const online=worker(async()=>new Response('new'));await online.install();
  assert.equal(await (await online.request('')).text(),'saved:'+base+'index.html');
});
