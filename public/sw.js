const V='zest-__VERSION__'
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(['/','/recipes/','/planner/','/saved/'])).catch(()=>{}))})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Prozest.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return
  const api=e.request.url.includes('themealdb.com/api')
  e.respondWith(api
    ? fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request))
    : caches.match(e.request,{ignoreVary:true}).then(h=>h||fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match('/'))))
})
