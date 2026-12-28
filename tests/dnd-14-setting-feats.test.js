import test from 'node:test'
import assert from 'node:assert/strict'
import {abilities} from '../dnd-skills.js'
import {create14,read14,calculate14} from '../dnd-14.js'
import {backgrounds14,races14,feats14} from '../dnd-14-origins.js'
import {settingFeats14} from '../dnd-14-setting-feats.js'
import {guide14} from '../dnd-14-book.js'
import {editor,sheet} from '../dnd-14-views.js'
import {article} from '../views.js'
import {findEntries,entryFor} from '../book.js'
import {importFile,toLss} from '../lss.js'

const entry=id=>entryFor('14/feats/'+id)
const search=(q,filters={})=>findEntries(1,q,filters,new Set(),guide14)
const isChosen=(h,id)=>calculate14(h).feats.some(f=>f.id===id)
function hero(id,{race='human',bg='sage',job='fighter',level=4,advances={},choices={}}={}){
  return read14({...create14(),level,path:Array(level).fill(job),race:races14.findIndex(r=>r.id===race),
    bg:backgrounds14.findIndex(b=>b.id===bg),advances:{...advances,[level===1?0:level]:{feat:id}},choices})
}

test('the 2014 index contains all 105 original addresses and searches both languages across 11 books',()=>{
  const counts={PHB:42,XGE:15,TCE:15,RLW:2,FTD:3,SCAG:1,SCC:2,BPGG:8,PAM:7,BMT:1,SDQ:9}
  assert.equal(search('').length,105)
  assert.equal(new Set(feats14.map(f=>f.url)).size,105)
  for(const [bookCode,n] of Object.entries(counts))assert.equal(search('',{bookCode}).length,n,bookCode)
  for(const f of feats14){
    const e=entry(f.id)
    assert.equal(e.source,f.url)
    assert.match(e.source,/^https:\/\/dnd\.su\/feats\/\d+-[a-z0-9-]+\/$/)
    for(const name of [f.name,f.en,f.alias].filter(Boolean))assert.equal(search(name)[0].key,e.key,name)
    assert.equal(e.prerequisite,f.requirement?'С требованиями':'Без требований')
    assert.deepEqual(e.increases,f.stats.map(i=>abilities[i]))
  }
  assert.deepEqual(search('',{bookCode:'FTD',increases:'Харизма',prerequisite:'Без требований'}).map(e=>e.name),['Дар самоцветного дракона'])
  assert.equal(search('Ember of the Fire Giant')[0].source,'https://dnd.su/feats/217-embar-of-the-fire-giant/')
})

test('the rune, moon, college and plane tables link only to local 2014 spells',()=>{
  const links=[]
  for(const f of settingFeats14){
    const e=entry(f.id),html=article(e.key)
    for(const key of Object.values(e.linkedFields||{}).flat()){
      assert.match(key,/^14\/spells\//)
      assert.ok(entryFor(key).spell&&html.includes('data-value="'+key+'"'),f.id+' → '+key)
      links.push(key)
    }
  }
  assert.equal(links.length,56)
  assert.equal(new Set(links).size,44)
  assert.equal(Object.keys(entry('rune-shaper').linkedFields).length,14)
  assert.deepEqual(entry('rune-shaper').linkedFields['Руна «Холод»'],['14/spells/armor-of-agathys'])
  assert.deepEqual(Object.values(entry('initiate-of-high-sorcery').linkedFields).map(g=>g.length),[4,4,4])
  assert.deepEqual(Object.values(entry('strixhaven-initiate').linkedFields).map(g=>g.length),[3,3,3,3,3])
  assert.equal(Object.keys(entry('scion-of-the-outer-planes').linkedFields).length,5)
})

test('background grants open in both directions and never spend a level advancement',()=>{
  const rows=backgrounds14.filter(b=>b.bonusFeats)
  assert.equal(rows.length,15)
  assert.equal(rows.flatMap(b=>b.bonusFeats).length,19)
  for(const b of rows){
    const h={...create14(),bg:backgrounds14.indexOf(b)},d=calculate14(h)
    const key='14/bg/'+b.id
    assert.deepEqual(d.advancement,[])
    assert.deepEqual(d.feats,[])
    for(const id of b.bonusFeats){
      const f=entry(id)
      assert.ok(f.related.includes(key))
      for(const html of [article(key),editor(h,d,{step:2}),sheet(h,d)])
        assert.ok(html.includes('data-value="'+f.key+'"'),b.id+' → '+id)
    }
  }
})

test('all 19 follow-up feats require a prior feat or the corresponding background, with reciprocal links',()=>{
  const backgrounds={'scion-of-the-outer-planes':'gate-warden','strike-of-the-giants':'giant-foundling',
    'initiate-of-high-sorcery':'mage-of-high-sorcery','squire-of-solamnia':'knight-of-solamnia','strixhaven-initiate':'prismari-student'}
  const rows=settingFeats14.filter(f=>f.requiresFeat)
  assert.equal(rows.length,19)
  for(const {id,requiresFeat} of rows){
    assert.ok(entry(id).related.includes(entry(requiresFeat).key))
    assert.ok(entry(requiresFeat).related.includes(entry(id).key))
    assert.ok(!isChosen(hero(id),id),id)
    const bg=backgrounds[requiresFeat]
    assert.ok(isChosen(hero(id,{bg}),id),id)
    assert.ok(!isChosen(hero(id,{bg,level:1,race:'custom-lineage'}),id),id)
    const h=hero(id,{job:requiresFeat==='initiate-of-high-sorcery'?'wizard':'fighter',level:8,advances:{4:{feat:requiresFeat}}})
    assert.ok(isChosen(h,id),id)
    const swapped=hero(requiresFeat,{level:8,advances:{4:{feat:id}}})
    assert.ok(!isChosen(swapped,id),id)
  }
})

test('2014 character creation respects race, level, class, weapon and Spellcasting requirements',()=>{
  for(const id of ['svirfneblin-magic','revenant-blade','cartomancer','rune-shaper','initiate-of-high-sorcery'])
    assert.ok(!isChosen(hero(id),id),id)
  assert.ok(isChosen(hero('revenant-blade',{race:'sea-elf'}),'revenant-blade'))
  assert.ok(!isChosen(hero('revenant-blade',{race:'half-elf'}),'revenant-blade'))
  assert.ok(!isChosen(hero('divinely-favored',{race:'custom-lineage',level:1}),'divinely-favored'))
  assert.ok(!isChosen(hero('strike-of-the-giants',{job:'wizard'}),'strike-of-the-giants'))
  assert.ok(!isChosen(hero('cartomancer',{job:'warlock'}),'cartomancer'))
  assert.ok(isChosen(hero('rune-shaper',{bg:'rune-carver'}),'rune-shaper'))
  const h=hero('strixhaven-initiate',{level:1,race:'custom-lineage'}),html=editor(h,calculate14(h),{step:3})
  assert.match(html,/value="strixhaven-initiate"/)
  assert.doesNotMatch(html,/value="strixhaven-mascot"/)
})

test('33 setting feats survive JSON and both LSS paths, including the 17 ability increases',()=>{
  let increases=0
  for(const f of settingFeats14){
    const {id,requiresFeat}=f
    const race=id==='svirfneblin-magic'?'deep-gnome':id==='revenant-blade'?'elf':'human'
    const job=['cartomancer','rune-shaper','initiate-of-high-sorcery'].includes(id)||requiresFeat==='initiate-of-high-sorcery'?'wizard':'fighter'
    const stat=f.stats.at(-1),choices=f.stats.length>1?{['feat.'+id+'.stat']:abilities[stat]}:{}
    const h=hero(id,{race,job,choices,level:requiresFeat?8:4,advances:requiresFeat?{4:{feat:requiresFeat}}:{}})
    const d=calculate14(h)
    assert.equal(d.feats.at(-1)?.id,id,id)
    if(f.stats.length){
      increases++
      assert.equal(d.origin.featStats[id],stat,id)
    }
    assert.ok(editor(h,d,{step:3}).includes('14/feats/'+id),id)
    const file=toLss(h)
    const load=file=>importFile(JSON.stringify(file)).hero
    assert.deepEqual(load(h),h)
    assert.deepEqual(load(file),h)
    delete file.forge14
    const copy=load(file)
    assert.deepEqual(copy.advances,h.advances,id)
    assert.deepEqual(calculate14(copy).origin.featStats,d.origin.featStats,id)
    const external=JSON.stringify(file).replaceAll(f.name,f.en)
    assert.deepEqual(importFile(external).hero.advances,h.advances,id+' · English')
  }
  assert.equal(increases,17)
})
