import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {races14,racialFeatAllowed14} from '../dnd-14-origins.js'

const raceIndex=id=>races14.findIndex(r=>r.id===id)
function hero(id,job='fighter',level=1,extra={}){
  const race=raceIndex(id)
  assert.ok(race>=0,id)
  return read14({...create14(),race,path:Array(level).fill(job),level,...extra})
}

test('MPMM natural armor uses the best permitted base and counts shields and flat bonuses once',()=>{
  const shell=hero('tortle','fighter',1,{armor:'chain-mail',acBonus:1})
  let d=calculate14(shell)
  assert.equal(d.ac,20)
  assert.ok(d.items.some(x=>x.item.id==='chain-mail'))
  assert.deepEqual(d.armors,[])
  assert.equal(d.worn,undefined)
  assert.ok(d.shield&&!d.noisy&&!d.untrained)
  shell.shield='off'
  shell.armor='auto'
  assert.equal(calculate14(shell).ac,18)
  shell.race=raceIndex('human')
  assert.equal(calculate14(shell).worn.id,'chain-mail')

  const scales=hero('lizardfolk','fighter',1,{bag:{'leather-armor':1,'plate-armor':1},
    armor:'leather-armor',choices:{style_fighter:'Дуэлянт'}})
  d=calculate14(scales)
  assert.equal(d.ac,13+d.mods[1]+2)
  scales.armor='plate-armor'
  assert.equal(calculate14(scales).ac,20)
  scales.armor='none'
  scales.shield='off'
  assert.equal(calculate14(scales).ac,13+d.mods[1])
})

test('Hare-Trigger replaces half proficiency on initiative and keeps unrelated bonuses',()=>{
  const h=hero('harengon','bard',5,{advances:{4:{feat:'alert'}}})
  const d=calculate14(h)
  assert.equal(d.initiative,d.mods[1]+d.pb+5)
  assert.equal(d.checks[1],d.mods[1]+Math.floor(d.pb/2))
  h.race=raceIndex('changeling')
  const other=calculate14(h)
  assert.equal(other.initiative,other.checks[1]+5)
  const champion=calculate14(hero('harengon','fighter',9))
  assert.equal(champion.initiative,champion.mods[1]+champion.pb)
})

test('MPMM walking-based movement respects armor, exhaustion, the chosen genasi and immobilization',()=>{
  for(const id of ['aarakocra','fairy']){
    const h=hero(id,'fighter',1,{bag:{'leather-armor':1,'scale-mail':1}})
    assert.equal(calculate14(h).fly,undefined)
    h.armor='scale-mail'
    assert.equal(calculate14(h).fly,undefined)
    h.armor='leather-armor'
    assert.equal(calculate14(h).fly,30)
    h.exhaustion=2
    assert.equal(calculate14(h).fly,15)
    h.conditions=['restrained']
    assert.equal(calculate14(h).fly,0)
  }
  for(const id of ['sea-elf','triton','lizardfolk','tabaxi']){
    const d=calculate14(hero(id,'monk',3))
    assert.equal(d.speed,40)
    assert.equal(id==='tabaxi'?d.climb:d.swim,d.speed,id)
  }
  const h=hero('genasi','wizard')
  const line=id=>races14[h.race].sub.findIndex(s=>s.id===id)
  h.line=line('water')
  const water=calculate14(h)
  assert.equal(water.swim,30)
  assert.deepEqual(water.wards.resist,['Кислота'])
  h.line=line('air')
  const air=calculate14(h)
  assert.equal(air.swim,undefined)
  assert.equal(air.speed,35)
  assert.deepEqual(air.wards.resist,['Электричество'])
})

test('Racial movement does not leak into a druid form or a Wild Magic sheep',()=>{
  const h=hero('fairy','druid',2,{shape:{id:'wolf',hp:5,left:5}})
  const d=calculate14(h)
  assert.equal(d.shape.id,'wolf')
  assert.equal(d.fly,undefined)
  const w=hero('tabaxi','sorcerer',3,{subclasses:{sorcerer:1},wild:{effects:{77:1},sheepHp:3}})
  const transformed=calculate14(w)
  assert.ok(transformed.sheep)
  assert.equal(transformed.climb,undefined)
  assert.equal(calculate14(w,false).climb,30)
})

test('MPMM counts eligible elves, gnomes and dwarves for XGE prerequisites without granting other lineages',()=>{
  for(const id of ['eladrin','sea-elf','shadar-kai']){
    assert.ok(racialFeatAllowed14('elven-accuracy',id))
    for(const feat of ['drow-high-magic','wood-elf-magic','fey-teleportation'])
      assert.ok(!racialFeatAllowed14(feat,id))
  }
  assert.ok(racialFeatAllowed14('fade-away','deep-gnome'))
  assert.ok(racialFeatAllowed14('dwarven-fortitude','duergar'))
  assert.ok(!racialFeatAllowed14('orcish-fury','orc'))
  assert.ok(!racialFeatAllowed14('elven-accuracy','fairy'))
  for(const id of ['duergar','deep-gnome','goblin','kobold','fairy'])
    assert.ok(racialFeatAllowed14('squat-nimbleness',id))
})

test('Squat Nimbleness follows the selected MPMM size on reload and after changing it',()=>{
  const flexible=races14.filter(r=>r.source==='MPMM'&&r.flexibleSize)
  assert.equal(flexible.length,8)
  for(const r of flexible){
    const h=hero(r.id,'fighter',4,{armor:'none',choices:{'race.size':'Маленький'},advances:{4:{feat:'squat-nimbleness'}}})
    const small=calculate14(h)
    assert.equal(small.feats[0]?.id,'squat-nimbleness',r.id)
    h.choices['race.size']='Средний'
    const medium=calculate14(h)
    assert.equal(medium.feats.length,0,r.id)
    assert.equal(small.speed,medium.speed+5,r.id)
    assert.ok(medium.warnings.some(w=>w.includes('Маленького размера')))
  }
})

test('Racial spellcasting qualifies for War Caster but does not confer class spellcasting',()=>{
  for(const id of ['fairy','aasimar','duergar','aarakocra','deep-gnome','githyanki','githzerai','genasi','firbolg','triton','yuan-ti']){
    const h=hero(id,'fighter',6,{advances:{4:{feat:'war-caster'},6:{feat:'metamagic-adept'}}})
    assert.deepEqual(calculate14(h).feats.map(f=>f.id),['war-caster'],id)
    h.race=raceIndex('eladrin')
    assert.deepEqual(calculate14(h).feats,[])
  }
  const h=hero('kobold','fighter',4,{advances:{4:{feat:'war-caster'}},choices:{'race.kobold.variant':'Драконье чародейство'}})
  assert.equal(calculate14(h).feats[0]?.id,'war-caster')
  h.choices['race.kobold.variant']='Хитрость'
  assert.deepEqual(calculate14(h).feats,[])
})
