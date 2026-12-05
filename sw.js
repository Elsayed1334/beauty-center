const C='beauty-v4',F=['./','index.html','admin.html','style.css','app.js','admin.js','data.js','fb.js','manifest.json','icon-192.png','icon-512.png','img/massage.jpg','img/loofah.jpg','img/fitness.jpg','img/hammam.jpg','img/beauty.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.url.includes('firestore.googleapis.com')||e.request.url.includes('fonts.g')){e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));return}e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
