const NAME='ember-72823da49f',CORE=['./','manifest.webmanifest','icons/192.png','icons/512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
// other sites share this address, so only Ember's own old caches are cleared
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ember-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(r.mode==='navigate'){e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(NAME).then(c=>c.put('./',y)))}return x}).catch(()=>caches.open(NAME).then(c=>c.match('./'))));return}
  if(u.origin!==location.origin&&!/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
  e.respondWith(caches.open(NAME).then(c=>c.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok||x.type==='opaque')e.waitUntil(c.put(r,x.clone()));return x}))));
});
