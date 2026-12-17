const C='lavera-v5',F=['./','index.html','admin.html','style.css?v=25','lavera.css?v=2','app.js?v=27','admin.js?v=25','data.js?v=25','fb.js?v=25','wa.js?v=4','manifest.json','img/icon-192.png','img/icon-512.png','img/favicon.png','img/apple-touch-icon.png','img/logo.png','img/og.png','fonts/amiri-700-ar.woff2','fonts/cairo-400.woff2','fonts/cairo-700.woff2','img/massage.jpg','img/loofah.jpg','img/fitness.jpg','img/hammam.jpg','img/beauty.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url); if(u.origin!==location.origin)return;
  if(e.request.mode==='navigate'||u.pathname.endsWith('.html')||u.pathname.endsWith('/')){
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(ca=>ca.put(e.request,c)).catch(()=>{})}return r})
      .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(h=>h||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(h=>h||fetch(e.request)));
});
