const CACHE='dlv-v175';
const PROPIOS=['','index.html','nueva.html','motor.js','icon.png','pdf.min.js','pdf.worker.min.js','ocr.bin'];
const PDFJS=/^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/3\.11\.174\//;
function base(){ return new URL(self.registration.scope).pathname; }
function relativa(url){
  if(url.origin!==self.location.origin)return null;
  const b=base();
  if(!url.pathname.startsWith(b))return null;
  const r=url.pathname.slice(b.length);
  return PROPIOS.includes(r)?r:null;
}
function clave(url){ return url.origin+url.pathname; }
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>Promise.all(PROPIOS.map(r=>fetch(base()+r,{cache:'no-cache'})
      .then(res=>{ if(res&&res.ok)return c.put(self.location.origin+base()+r,res); })
      .catch(()=>{})))));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k.startsWith('dlv-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(relativa(url)!=null){
    e.respondWith(fetch(url.href,{cache:'no-cache',credentials:'same-origin'})
      .then(res=>{
        if(res&&res.ok){ const cp=res.clone(); e.waitUntil(caches.open(CACHE).then(c=>c.put(clave(url),cp))); }
        return res;
      })
      .catch(()=>caches.match(clave(url)).then(r=>r||caches.match(req,{ignoreSearch:true}))
        .then(r=>r||new Response('Sin conexión y sin copia guardada de este archivo.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}))));
    return;
  }
  if(PDFJS.test(req.url)){
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{
      if(res&&res.ok){ const cp=res.clone(); e.waitUntil(caches.open(CACHE).then(c=>c.put(req,cp))); }
      return res;
    })));
  }
});
