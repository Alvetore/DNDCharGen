import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {races14,racialFeatAllowed14} from '../dnd-14-origins.js'
import {applySpell14} from '../dnd-14-effects.js'
import {spellById14} from '../dnd-14-magic.js'

const raceIndex=id=>races14.findIndex(r=>r.id===id)
function hero(id,job='fighter',level=1,extra={}){
  const race=raceIndex(id)
  assert.ok(race>=0,id)
  return read14({...create14(),race,path:Array(level).fill(job),level,mode:'manual',scores:[14,14,16,10,10,10],
    armor:'none',shield:'off',bag:{'leather-armor':1,'scale-mail':1,'plate-armor':1},...extra,
    choices:{style_fighter:'Дуэлянт',...extra.choices}})
}
function receive(h,id){
  const spell=spellById14.get(id)
  applySpell14(h,spell,spell.level)
}

test('Setting races distinguish alternate AC bases from armor usable only while unarmored',()=>{
  for(const [id,base,stat] of [['loxodon',12,2],['locathah',12,1],['lizardfolk-vgm',13,1],
    ['autognome',13,1],['thri-kreen',13,1]]){
    const h=hero(id,'fighter',1,{shield:'on',acBonus:1})
    const d=calculate14(h)
    const natural=base+d.mods[stat]
    assert.equal(d.ac,natural+3,id)
    h.armor='leather-armor'
    assert.equal(calculate14(h).ac,(['autognome','thri-kreen'].includes(id)?11+d.mods[1]:natural)+3,id)
    h.armor='plate-armor'
    assert.equal(calculate14(h).ac,21,id)
  }
  const tortle=calculate14(hero('tortle-tp','fighter',1,{armor:'plate-armor',shield:'on'}))
  assert.equal(tortle.ac,19)
  assert.equal(tortle.worn,undefined)
  assert.ok(tortle.items.some(x=>x.item.id==='plate-armor'))
})

test('Integrated Protection adds one to unarmored and trained armor, and excludes untrained armor',()=>{
  const h=hero('warforged','wizard',1,{armor:'plate-armor'})
  const d=calculate14(h)
  assert.equal(d.worn,undefined)
  assert.ok(d.canCast)
  assert.equal(d.ac,11+d.mods[1])
  receive(h,'mage-armor')
  assert.equal(calculate14(h).ac,14+d.mods[1])
  h.path=['fighter']
  h.shield='on'
  assert.equal(calculate14(h).ac,21)
})

test('Simic enhancements follow both level choices and Carapace excludes heavy armor',()=>{
  const choices={'race.simic.1':'Проворный скалолаз','race.simic.5':'Панцирь'}
  const early=calculate14(hero('simic-hybrid','fighter',4,{choices}))
  assert.equal(early.climb,early.speed)
  assert.equal(early.ac,10+early.mods[1])
  const h=hero('simic-hybrid','fighter',5,{choices})
  receive(h,'mage-armor')
  const mage=calculate14(h)
  assert.equal(mage.ac,14+mage.mods[1])
  h.armor='scale-mail'
  assert.equal(calculate14(h).ac,17)
  h.armor='plate-armor'
  assert.equal(calculate14(h).ac,18)
  h.armor='none'
  h.choices['race.simic.5']='Подводная адаптация'
  const adapted=calculate14(read14(h))
  assert.equal(adapted.ac,10+adapted.mods[1])
  assert.equal(adapted.swim,adapted.speed)
  assert.equal(adapted.climb,adapted.speed)
})

test('Original aarakocra keeps a distinct flight speed through effects, immobilization and armor changes',()=>{
  const h=hero('aarakocra-poa','monk',4,{advances:{4:{feat:'mobile'}}})
  const speeds=()=>{const d=calculate14(h);return [d.speed,d.fly]}
  assert.deepEqual(speeds(),[45,70])
  receive(h,'longstrider')
  receive(h,'haste')
  assert.deepEqual(speeds(),[110,160])
  h.exhaustion=2
  assert.deepEqual(speeds(),[55,80])
  h.conditions=['restrained']
  assert.deepEqual(speeds(),[0,0])
  h.conditions=[]
  h.armor='scale-mail'
  assert.equal(calculate14(h).fly,undefined)
  h.armor='none'
  h.race=raceIndex('aarakocra')
  assert.deepEqual(speeds(),[60,60])
  for(const id of ['fairy-wbw','owlin']){
    const flyer=hero(id)
    assert.equal(calculate14(flyer).fly,30,id)
    flyer.armor='plate-armor'
    assert.equal(calculate14(flyer).fly,undefined,id)
  }
})

test('Climbing, swimming and the chosen genasi lineage respect fixed and walking-based speeds',()=>{
  for(const id of ['triton-vgm','lizardfolk-vgm','locathah','giff']){
    const h=hero(id,'monk',2)
    assert.equal(calculate14(h).swim,40,id)
    receive(h,'feign-death')
    assert.equal(calculate14(h).swim,0,id)
  }
  const genasi=hero('genasi-poa')
  genasi.line=races14[genasi.race].sub.findIndex(s=>s.id==='water')
  assert.equal(calculate14(genasi).swim,30)
  genasi.line=0
  assert.equal(calculate14(genasi).swim,undefined)
  const tabaxi=hero('tabaxi-vgm')
  assert.equal(calculate14(tabaxi).climb,20)
  receive(tabaxi,'spider-climb')
  assert.equal(calculate14(tabaxi).climb,30)
  const grung=calculate14(hero('grung','fighter',4,{advances:{4:{feat:'squat-nimbleness'}}}))
  assert.deepEqual([grung.speed,grung.climb],[30,25])
  for(const [id,speed] of [['hadozee',40],['dhampir',45]]){
    const d=calculate14(hero(id,'monk',2))
    assert.deepEqual([d.speed,d.climb],[speed,speed],id)
  }
})

test('Poison immunity covers both damage and condition and stays separate from MPMM resistance',()=>{
  for(const id of ['grung','yuan-ti-pureblood-vgm']){
    const h=hero(id,'fighter',1,{conditions:['poisoned']})
    receive(h,'protection-from-poison')
    const d=calculate14(h)
    assert.ok(d.wards.immune.includes('Яд'))
    assert.ok(!d.wards.resist.includes('Яд'))
    assert.ok(d.immuneConditions.has('poisoned')&&!d.conditions.has('poisoned'))
    h.race=raceIndex('yuan-ti')
    const revised=calculate14(h)
    assert.ok(revised.wards.resist.includes('Яд')&&!revised.wards.immune.includes('Яд'))
    assert.ok(!revised.immuneConditions.has('poisoned'))
  }
})

test('Harengon, giff, astral elves and verdan retain the appropriate traits as levels and race change',()=>{
  const hare=calculate14(hero('harengon-wbw','bard',5))
  assert.equal(hare.initiative,hare.mods[1]+hare.pb)
  const giff=hero('giff','wizard')
  assert.ok(calculate14(giff).prof.arms.includes('Огнестрельное оружие'))
  giff.race=raceIndex('astral-elf')
  assert.ok(!calculate14(giff).prof.arms.includes('Огнестрельное оружие'))
  assert.ok(racialFeatAllowed14('revenant-blade','astral-elf'))
  assert.ok(!racialFeatAllowed14('fey-teleportation','astral-elf'))
  const verdan=hero('verdan','fighter',4,{advances:{4:{feat:'squat-nimbleness'}}})
  const small=calculate14(verdan)
  assert.equal(small.feats[0]?.id,'squat-nimbleness')
  verdan.level++
  verdan.path.push('fighter')
  const medium=calculate14(read14(verdan))
  assert.equal(medium.origin.size,'Средний')
  assert.equal(medium.feats.length,0)
  assert.equal(medium.speed,small.speed-5)
  assert.ok(medium.warnings.some(w=>w.includes('Маленького размера')))
})
