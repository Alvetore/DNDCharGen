import test from 'node:test'
import assert from 'node:assert/strict'
import {mpmmRaces14 as races} from '../dnd-14-mpmm.js'
import {skills} from '../dnd-skills.js'
import {damageTypes} from '../dnd-effects.js'
import {spells14} from '../dnd-14-spells.js'

const race=id=>races.find(r=>r.id===id)
const branches=races.flatMap(r=>[r,...r.sub])
const ids=predicate=>races.filter(predicate).map(r=>r.id)

test('MPMM saves use the 30 original catalogue positions, including all four genasi',()=>{
  const keys=['278-aarakocra','280-aasimar','281-bugbear','293-githzerai','292-githyanki','286-deep-gnome',
    '294-goblin','295-goliath','291-genasi','287-duergar','296-harengon','298-kenku','282-centaur','299-kobold',
    '300-lizardfolk','301-minotaur','304-sea-elf','302-orc','303-satyr','307-tabaxi','309-tortle','310-triton',
    '290-firbolg','289-fairy','297-hobgoblin','283-changeling','305-shadar-kai','306-shifter','288-eladrin','311-yuan-ti']
  assert.deepEqual(races.map(r=>r.url),keys.map(key=>'https://dnd.su/multiverse/race/'+key+'/'))
  assert.deepEqual(races.map(r=>r.id),keys.map(key=>key.slice(4)))
  assert.deepEqual(ids(r=>r.sub.length),['genasi'])
  assert.deepEqual(race('genasi').sub.map(s=>s.id),['air','earth','fire','water'])
  assert.equal(new Set(branches.map(x=>x.name)).size,34)
  assert.equal(new Set(branches.map(x=>x.en)).size,34)
  for(const r of races){
    assert.equal(r.source,'MPMM')
    assert.equal(r.languages,1)
  }
})

test('MPMM sizes, movement and senses stay distinct from earlier versions of these races',()=>{
  assert.deepEqual(ids(r=>r.flexibleSize),['aasimar','genasi','harengon','kenku','tabaxi','tortle','changeling','yuan-ti'])
  assert.deepEqual(ids(r=>r.size==='Маленький'),['deep-gnome','goblin','kobold','fairy'])
  assert.deepEqual(ids(r=>r.fey),['centaur','satyr','fairy','changeling'])
  assert.deepEqual(ids(r=>r.dark===120),['deep-gnome','duergar'])
  assert.equal(ids(r=>r.dark===60).length,14)
  assert.deepEqual(ids(r=>r.fly),['aarakocra','fairy'])
  assert.deepEqual(ids(r=>r.climb),['tabaxi'])
  assert.deepEqual(ids(r=>r.swim),['lizardfolk','sea-elf','triton'])
  assert.deepEqual(ids(r=>r.speed!==30),['centaur','satyr'])
  assert.equal(race('centaur').speed,40)
  assert.equal(race('satyr').speed,35)
  const genasi=race('genasi')
  assert.deepEqual(genasi.sub.map(s=>[s.speed??genasi.speed,!!s.swim,s.resist||[]]),
    [[35,false,['электричество']],[30,false,[]],[30,false,['огонь']],[30,true,['кислота']]])
})

test('MPMM trait choices have descriptions, valid skills and standard resistances',()=>{
  assert.deepEqual(ids(r=>r.variants),['aasimar','kobold','shifter','eladrin'])
  assert.equal(race('aasimar').variants.level,3)
  assert.equal(race('eladrin').variantStat,'Фейский шаг')
  assert.deepEqual(race('kobold').variants.options,['Хитрость','Неповиновение','Драконье чародейство'])
  assert.equal(branches.flatMap(x=>x.traits).length,129)
  for(const r of branches){
    assert.ok(r.name&&r.en&&r.brief&&r.traits.length,r.id)
    const descriptions=new Map(r.traits)
    assert.equal(descriptions.size,r.traits.length,r.id)
    for(const [name,brief] of descriptions)assert.ok(name&&brief,r.id)
    if(r.variants){
      const {options,level}=r.variants
      assert.equal(level,r.id==='aasimar'?3:1)
      assert.equal(options.length,['shifter','eladrin'].includes(r.id)?4:3)
      for(const name of options)assert.ok(descriptions.has(name),r.id+' '+name)
    }
    for(const skill of [...r.skills||[],...r.skillOptions||[]])assert.ok(skills.includes(skill),r.id+' '+skill)
    for(const type of r.resist||[])assert.ok(damageTypes.some(t=>t.toLowerCase()===type),r.id+' '+type)
  }
})

test('the 34 named innate grants across MPMM trait descriptions resolve to 29 spells in 5e14',()=>{
  const titles=branches.flatMap(r=>r.traits.flatMap(([,brief])=>[...brief.matchAll(/«([^»]*)»/g)]
    .map(m=>m[1]).filter(x=>x!=='Книги игрока')))
  assert.equal(titles.length,34)
  assert.equal(new Set(titles).size,29)
  for(const title of titles)assert.ok(spells14.some(s=>s.name===title),title)
  assert.deepEqual(ids(r=>r.spellChoice),['aarakocra','githzerai','githyanki','deep-gnome','genasi','duergar','triton','firbolg','fairy','yuan-ti'])
})
