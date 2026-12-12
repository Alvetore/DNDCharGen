// Bump the revision when publishing changed app files. The previous worker
// keeps its complete version until all tabs using it have closed.
const prefix='forge24:'+self.registration.scope+':'
const version=prefix+'2026-12-12.3'
const root=new URL(self.registration.scope)
const files=[
  './','style.css','app.js','views.js','book.js','book-data.js','catalog.js',
  'rules.js','species.js','lss.js','lss-cards.js',
  'assets/mark.svg','assets/support.svg','assets/icons.svg',
  'assets/portraits.webp','assets/classes.webp','assets/valley.webp','assets/reference.webp',
  'assets/lora-latin.woff2','assets/lora-cyrillic.woff2',
  'assets/manrope-latin.woff2','assets/manrope-cyrillic.woff2'
]
const urls=new Set(files.map(path=>new URL(path,root).href))
self.addEventListener('install',event=>{
  const requests=[...urls].map(url=>new Request(url,{cache:'reload'}))
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(requests)))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()){
      if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  url.search=url.hash=''
  if(url.href===root.href+'index.html')url.href=root.href
  if(!urls.has(url.href))return
  event.respondWith(caches.open(version).then(async cache=>
    (await cache.match(url.href))||fetch(request)))
})
