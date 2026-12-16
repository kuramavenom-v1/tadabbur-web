'use strict';
importScripts('./offline-assets.js');
const root=new URL(self.registration.scope), documentUrl=new URL('index.html',root).href;
const name='tadabbar-web:'+root.pathname+':'+self.TAD_OFFLINE.revision;
const prefix='tadabbar-web:'+root.pathname+':';
const urls=new Map(Object.entries(self.TAD_OFFLINE.files).map(([x,sha])=>[new URL(x,root).href,sha]));
async function validate(response,sha){
 if(!response.ok||response.type==='opaque')return false;
 const bytes=await response.clone().arrayBuffer();
 const hex=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 return hex===sha;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(name);
 try{
  const entries=[...urls];
  for(let i=0;i<entries.length;i+=4){
   const batch=await Promise.allSettled(entries.slice(i,i+4).map(async([url,sha])=>{
    const response=await fetch(url,{cache:'reload',credentials:'same-origin',redirect:'error'});
    if(!await validate(response,sha))throw Error('offline asset did not match this version');
    await cache.put(url,response);
   }));if(batch.some(x=>x.status==='rejected'))throw Error('offline install incomplete');
  }
 }catch(error){await caches.delete(name);throw error;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()){if(key.startsWith(prefix)&&key!==name)await caches.delete(key);}
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request;if(r.method!=='GET'||r.headers.has('range'))return;
 const u=new URL(r.url);if(u.origin!==root.origin)return;
 const key=r.mode==='navigate'&&(u.pathname===root.pathname||u.pathname===new URL(documentUrl).pathname)?documentUrl:u.href;
 if(!urls.has(key))return;
 event.respondWith((async()=>{const c=await caches.open(name);const cached=await c.match(key);if(cached)return cached;
  const response=await fetch(key,{credentials:'same-origin',redirect:'error'});if(!await validate(response,urls.get(key)))return Response.error();
  await c.put(key,response.clone());return response;})());
});
