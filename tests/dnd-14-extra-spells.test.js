import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {spells14} from '../dnd-14-spells.js'
import {spellById14} from '../dnd-14-magic.js'
import {guide14} from '../dnd-14-book.js'
import {spellRows14} from '../dnd-14-views.js'
import {article} from '../views.js'
import {findEntries,dndGuide} from '../book.js'
import {importFile,toLss} from '../lss.js'

const pages={
  AI:[1921,1922,1923,2018,2340,2341,2344],
  EGW:[2441,2442,2444,2445,2446,2447,2448,2449,2450,2451,2452,2453,2454,2455,2456],
  IDRF:[3022,3023],FTD:[3813,3814,3815,3816,3817,3818,3819],
  'AL00-06':[3847,3848,3849],SAS:[4760,4761],PAM:[6578,6579],BMT:[4660,4663,4664]
}
const extra=spells14.filter(s=>pages[s.source])
const spell=id=>spellById14.get(id)
const card=id=>guide14.book.get('14/spells/'+id)
const search=(query,filters={})=>findEntries(0,query,filters,new Set(),guide14)
const hero=(job,level,options={})=>read14({...create14(),level,path:Array(level).fill(job),...options})
const group=(d,key)=>d.magic.groups.find(g=>g.key===key)
const choices={'egwSpells.wizard':'С разрешения мастера'}
const egw=s=>s.source==='EGW'

test('all eight additional 2014 spell books resolve to their own indexed pages and offline cards',()=>{
  assert.equal(extra.length,41)
  assert.equal(new Set(spells14.map(s=>s.source)).size,13)
  assert.equal(spells14.filter(s=>s.lssId).length,318)
  for(const [bookCode,ids] of Object.entries(pages)){
    const entries=search('',{bookCode})
    assert.deepEqual(entries.map(e=>Number(e.source.match(/spells\/(\d+)-/)[1])).sort(),ids,bookCode)
    for(const e of entries){
      const s=spell(e.spell.id)
      assert.equal(s.source,bookCode)
      assert.equal(s.lssId,null)
      assert.equal(s.url,e.source)
      assert.ok(e.fields['Источник']&&s.brief.length>80,s.id)
      assert.equal(dndGuide.book.has(e.key),false)
      for(const q of [s.name,s.en,s.alias].filter(Boolean))assert.equal(search(q)[0],e,q)
      for(const k of ['time','range','components','duration','checks'])assert.ok(s.info.includes(s[k]),s.id+' '+k)
      assert.equal(s.concentration,s.checks.includes('Концентрация'),s.id)
    }
  }
})

test('2014 class lists include the spells from Fizban and the Deck but keep dunamancy separate',()=>{
  const counts={artificer:3,bard:8,cleric:3,druid:3,ranger:2,sorcerer:15,warlock:10,wizard:25}
  for(const [job,total] of Object.entries(counts))assert.equal(extra.filter(s=>s.classes.includes(job)).length,total,job)
  assert.deepEqual(extra.filter(s=>s.classes.includes('artificer')).map(s=>s.id),['ashardalons-stride','air-bubble','create-spelljamming-helm'])
  assert.deepEqual(spell('spray-of-cards').classes,['bard','sorcerer','warlock','wizard'])
  assert.deepEqual(search('',{job:'Друид',bookCode:'FTD'}).map(e=>e.spell.id).sort(),['draconic-transformation','summon-draconic-spirit'])
  assert.equal(extra.filter(s=>s.concentration).length,15)
  assert.deepEqual(extra.filter(s=>s.attack).map(s=>s.id),['jims-magic-missile'])
  assert.equal(spell('wristpocket').school,'Вызов')
  assert.deepEqual(search('',{ritual:true,bookCode:'EGW'}).map(e=>e.spell.id),['wristpocket'])
})

test('priced components, random outcomes, creature statistics and references are available offline',()=>{
  assert.equal(spell('gift-of-gab').components,'В, С, А (2 зм)')
  assert.equal(spell('jims-glowing-coin').components,'С, М (монета), А (2 зм)')
  assert.match(spell('jims-magic-missile').components,/А .*1 зм.*1 зм/)
  assert.match(spell('create-spelljamming-helm').components,/5 000 зм.*расход/)
  assert.match(spell('nathairs-mischief').components,/^С, М/)
  for(const id of ['nathairs-mischief','reality-break'])assert.equal(Object.keys(card(id).fields).filter(k=>/^\d/.test(k)).length,4)
  assert.match(card('create-magen').fields['Гальван (Galvan Magen)'],/ПО 3.*68 хитов/)
  assert.match(card('summon-draconic-spirit').fields['Дух дракона'],/КД 14.*50 хитов/)
  assert.match(card('spirit-of-death').fields['Дух жнеца'],/КД 11.*40 хитов/)
  for(const s of extra){
    const html=article(card(s.id).key)
    for(const label of Object.keys(s.fields||{}))assert.ok(html.includes('class="pfProseField"><dt>'+label+'</dt>'),label)
  }
  assert.match(article(card('create-magen').key),/class="pfProseField"><dt>Компоненты/)
  assert.match(article(card('wristpocket').key),/<div><dt>Компоненты<\/dt><dd>С<\/dd>/)
  const linked=id=>card(id).linkedFields['Связанные заклинания']
  assert.deepEqual(linked('flock-of-familiars'),['14/spells/find-familiar'])
  assert.deepEqual(linked('gate-seal'),['14/spells/gate','14/spells/plane-shift'])
  assert.deepEqual(linked('time-ravage'),['14/spells/wish','14/spells/greater-restoration'])
})

test('dunamancy requires explicit wizard permission and respects the class level and spellbook',()=>{
  assert.equal(search('дюнамантия').length,15)
  for(const [name,count] of [['Хронургия',4],['Гравитургия',6]])assert.equal(extra.filter(s=>s.direction===name).length,count)
  const picks={wizard_book:['wristpocket'],wizard_cantrips:['sapping-sting']}
  const closed=calculate14(hero('wizard',20,{picks}))
  assert.ok(!closed.magic.groups.some(g=>g.pool.some(egw)))
  const first=calculate14(hero('wizard',1,{choices}))
  assert.deepEqual(group(first,'wizard_book').pool.filter(egw).map(s=>s.id),['gift-of-alacrity','magnify-gravity'])
  assert.ok(!first.magic.sources.some(src=>src.spells.some(r=>egw(r.spell))))
  const d=calculate14(hero('wizard',20,{choices,picks,advances:{4:{feat:'fey-touched'}}}))
  assert.equal(group(d,'wizard_book').pool.filter(egw).length,14)
  assert.equal(spellRows14(d,{group:'wizard_book',query:'дюнамантия'}).match(/data-action="spell14"/g).length,14)
  assert.deepEqual(group(d,'wizard_cantrips').selected,[spell('sapping-sting')])
  assert.deepEqual(group(d,'wizard_prepared').pool.filter(egw),[spell('wristpocket')])
  assert.ok(!group(d,'fey-touched_first').pool.some(egw))
  const warlock=calculate14(hero('warlock',5,{choices:{...choices,pact:'Договор гримуара',invocation0:'Книга древних секретов'}}))
  assert.ok(!group(warlock,'warlock_copied').pool.some(egw))
  assert.ok(!calculate14(hero('bard',20,{choices})).magic.groups.some(g=>g.pool.some(egw)))
})

test('wizard builder aliases and LSS names preserve new spells with and without forge14',()=>{
  const picks={wizard_cantrips:['sapping-sting'],wizard_book:['wristpocket','create-spelljamming-helm','jims-magic-missile'],wizard_prepared:['jims-magic-missile']}
  const h=hero('wizard',10,{choices,picks})
  const d=calculate14(h)
  for(const query of ['Jims Magic Missile',"Jim's Magic Missile",'Creating spelljamming helm','Create Spelljamming Helm']){
    assert.match(spellRows14(d,{group:'wizard_book',query}),/data-action="spell14"/,query)
  }
  const file=toLss(h)
  for(const embedded of [true,false]){
    if(!embedded)delete file.forge14
    const copy=importFile(JSON.stringify(file).replaceAll('Сотворение магического руля','Creating spelljamming helm')).hero
    const after=calculate14(copy)
    assert.equal(copy.choices['egwSpells.wizard'],choices['egwSpells.wizard'])
    for(const [key,ids] of Object.entries(picks))assert.deepEqual(group(after,key).selected.map(s=>s.id).sort(),[...ids].sort(),key)
  }
})
