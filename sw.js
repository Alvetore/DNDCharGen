// Bump the revision when publishing changed app files.
const prefix='forge24:'+self.registration.scope+':'
const version=prefix+'3.0.0-3'
const root=new URL(self.registration.scope)
const files=[
  'dnd-spells.js','dnd-dice.js','dnd-spirits.js','dnd-check.js',
  './','style.css','app.js','views.js','book.js','book-data.js','catalog.js',
  'rules.js','species.js','lss.js','lss-cards.js','portrait.js',
  'dnd-facts.js','dnd-atlas.js','dnd-glossary.js','dnd-options.js','dnd-reference.js','assets/portraits-expansion.webp',
  'dnd-career.js','dnd-effects.js','dnd-session.js','dnd-summons.js','dnd-azeroth.js','dnd-table.js','dnd-skills.js',
  'pf2.js','pf2-data.js','pf2-options.js','pf2-training.js','pf2-views.js','pf2.css','assets/leshy.webp',
  'pf2-folk.js','pf2-feats.js','pf2-licenses.js','pf2-skill-actions.js',
  'pf2-spells.js','pf2-magic.js','pf2-magic-views.js','pf2-sheet.js',
  'pf2-magic-data.js','pf2-magic-guide.js','pf2-archetype-magic.js',
  'pf2-play.js','pf2-tables.js','pf2-aliases.js','pf2-advance.js','pf2-combat.js','pf2-wear.js','pf2-spellcasting.js','pf2-faith.js','pf2-innate.js','pf2-lineage.js','pf2-dragons.js','pf2-focus.js',
  'pf2-tactics.js','pf2-companions.js','pf2-companion-data.js','pf2-companion-views.js',
  'pf2-bonds.js','pf2-effects.js','pf2-disciplines.js','pf2-discipline-data.js','pf2-discipline-views.js','pf2-runes.js',
  'pf2-base.js','pf2-atlas.js','pf2-chapters.js','pf2-dictionary.js','pf2-membership.js','pf2-origins.js','pf2-magic-conditions.js','pf2-gates.js','pf2-qualifications.js',
  'assets/pf2-folk-1.webp','assets/pf2-folk-2.webp','assets/pf2-folk-3.webp','assets/pf2-folk-4.webp',
  'assets/pf2-folk-5.webp','assets/pf2-classes.webp',
  'pf2-book.js','pf2-reference.js','assets/pf2-reference.webp',
  'assets/mark.svg','assets/support.svg','assets/icons.svg',
  'assets/portraits.webp','assets/portraits-alt.webp','assets/classes.webp','assets/valley.webp','assets/reference.webp',
  'assets/lora-latin.woff2','assets/lora-cyrillic.woff2',
  'assets/manrope-latin.woff2','assets/manrope-cyrillic.woff2'
]
const urls=new Set(files.map(path=>new URL(path,root).href))
self.addEventListener('install',event=>{
  const requests=[...urls].map(url=>new Request(url,{cache:'reload'}))
  event.waitUntil((async()=>{
    const cache=await caches.open(version)
    await cache.addAll(requests)
    // Let the next navigation use the complete update even with other tabs open.
    await self.skipWaiting()
  })())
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
