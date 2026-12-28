import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {races14} from '../dnd-14-origins.js'
import {cast14,methods14,spellById14} from '../dnd-14-magic.js'
import {castMenu14} from '../dnd-14-views.js'
import {importFile,toLss} from '../lss.js'

const index=id=>races14.findIndex(r=>r.id===id)
function hero(id,level,extra={}){
  const [base,sub]=id.split('.'),race=index(base)
  const line=sub?races14[race].sub.findIndex(s=>s.id===sub):0
  assert.ok(race>=0&&line>=0,id)
  return read14({...create14(),name:'Тест',race,line,level,path:Array(level).fill('wizard'),
    choices:{'race.spellStat':'Мудрость'},...extra})
}
const source=d=>d.magic.sources.find(s=>s.id==='race')
const row=(d,id)=>source(d).spells.find(r=>r.spell.id===id)
const grants=d=>source(d)?.spells.map(r=>r.spell.id).sort()||[]
const methods=(d,id)=>methods14(d,row(d,id)).map(m=>m.key)
function roundTrip(h){
  const file=toLss(h)
  assert.deepEqual(importFile(JSON.stringify(file)).hero,h)
  delete file.forge14
  const copy=importFile(JSON.stringify(file)).hero
  assert.equal(copy.race,h.race)
  assert.equal(copy.line,h.line)
  assert.deepEqual(grants(calculate14(copy)),grants(calculate14(h)))
  assert.doesNotMatch(copy.notes,/Заклинания LSS/)
}

test('MTF, VGM and POA use their own abilities and unlock levels, without granting slot casting',()=>{
  const table={
    'gith.githzerai':[4,'mage-hand','shield','detect-thoughts'],
    'gith.githyanki':[3,'mage-hand','jump','misty-step'],
    'aasimar-vgm.protector':[5,'light'],'aasimar-vgm.scourge':[5,'light'],'aasimar-vgm.fallen':[5,'light'],
    'yuan-ti-pureblood-vgm':[5,'poison-spray animal-friendship','suggestion'],
    'firbolg-vgm':[4,'detect-magic disguise-self'],
    'triton-vgm':[5,'fog-cloud','gust-of-wind','wall-of-water'],
    'genasi-poa.air':[2,'levitate'],'genasi-poa.earth':[2,'pass-without-trace'],
    'genasi-poa.fire':[2,'produce-flame','burning-hands'],'genasi-poa.water':[2,'shape-water','create-or-destroy-water']
  }
  for(const [race,[stat,...levels]] of Object.entries(table))for(const level of [1,2,3,4,5,20]){
    const h=hero(race,level),d=calculate14(h),src=source(d)
    const ids=levels.slice(0,Math.ceil(level/2)).join(' ').split(' ').sort()
    assert.deepEqual(grants(d),ids,race+' '+level)
    assert.equal(src.stat,stat)
    assert.equal(src.dc,8+d.pb+d.mods[stat])
    for(const id of ids){
      const r=row(d,id)
      assert.equal(r.spell,spellById14.get(id))
      if(!r.spell.level||id==='animal-friendship')assert.deepEqual(methods(d,id),['free'])
      else{
        assert.ok(r.daily)
        assert.deepEqual(methods(d,id),[r.daily])
      }
      assert.doesNotMatch(castMenu14(h,d,'race',id),/undefined|NaN/)
    }
    if(level===5)roundTrip(h)
  }
  const water=calculate14(hero('genasi-poa.water',3))
  assert.equal(methods14(water,row(water,'create-or-destroy-water'))[0].level,2)
  for(const [sub,id] of [['air','levitate'],['earth','pass-without-trace']]){
    const h=hero('genasi-poa.'+sub,1)
    assert.match(castMenu14(h,calculate14(h),'race',id),/ · В, С · /)
    assert.equal(spellById14.get(id).components,'В, С, М')
  }
  assert.match(row(calculate14(hero('yuan-ti-pureblood-vgm',1)),'animal-friendship').hint,/змей/)
})

test('MTF psionics need no components, while the same wizard spell still needs speech',()=>{
  for(const sub of ['githzerai','githyanki']){
    const h=hero('gith.'+sub,5,{picks:{wizard_cantrips:['mage-hand']}}),d=calculate14(h)
    d.effects.bubbles=true
    for(const r of source(d).spells){
      const menu=castMenu14(h,d,'race',r.spell.id)
      assert.match(menu,/ · Без компонентов · /)
      assert.doesNotMatch(menu,/Пузырьки/)
      assert.ok(cast14(h,d,'race',r.spell.id,r.daily||'free'))
    }
    const wizard=d.magic.sources.find(s=>s.id==='wizard')
    const hand=wizard.spells.find(r=>r.spell.id==='mage-hand')
    assert.ok(hand)
    assert.deepEqual(methods14(d,hand),[])
    assert.ok(!cast14(h,d,'wizard','mage-hand','free'))
    assert.match(row(d,'mage-hand').hint,/невидима/)
  }
})

test('VGM firbolg magic recharges separately on a short rest, other VGM spells need a long rest',()=>{
  const h=hero('firbolg-vgm',5),d=calculate14(h),r=row(d,'disguise-self'),detect=row(d,'detect-magic')
  assert.ok(cast14(h,d,'race','disguise-self',r.daily))
  assert.deepEqual(methods(calculate14(h),'disguise-self'),[])
  assert.ok(cast14(h,calculate14(h),'race','detect-magic',detect.daily))
  assert.ok(!cast14(h,calculate14(h),'race','detect-magic','slot1'))
  rest14(h,calculate14(h),false)
  assert.deepEqual(methods(calculate14(h),'disguise-self'),[r.daily])
  assert.deepEqual(methods(calculate14(h),'detect-magic'),[detect.daily])
  const t=hero('triton-vgm',5),key=row(calculate14(t),'fog-cloud').daily
  assert.ok(cast14(t,calculate14(t),'race','fog-cloud',key))
  rest14(t,calculate14(t),false)
  assert.deepEqual(methods(calculate14(t),'fog-cloud'),[])
  t.race=index('triton')
  assert.deepEqual(grants(calculate14(t)),['fog-cloud','gust-of-wind','water-walk'])
  assert.notEqual(row(calculate14(t),'fog-cloud').daily,key)
  t.race=index('triton-vgm')
  rest14(t,calculate14(t),true)
  assert.deepEqual(methods(calculate14(t),'fog-cloud'),[key])
})

test('WBW fairy and VRGR hexblood can use class and pact slots after a free casting',()=>{
  for(const [id,spell,ids] of [['fairy-wbw','faerie-fire',['druidcraft','enlarge-reduce','faerie-fire']],
    ['hexblood','hex',['disguise-self','hex']]]){
    const h=hero(id,5,{path:['warlock','fighter','fighter','fighter','wizard'],choices:{'race.spellStat':'Харизма'}})
    const d=calculate14(h),r=row(d,spell)
    assert.equal(source(d).stat,5)
    assert.deepEqual(grants(d),ids)
    assert.deepEqual(methods(d,spell),[r.daily,'slot1','pact'])
    assert.ok(cast14(h,d,'race',spell,r.daily))
    rest14(h,calculate14(h),false)
    assert.deepEqual(methods(calculate14(h),spell),['slot1','pact'])
    assert.ok(cast14(h,calculate14(h),'race',spell,'slot1'))
    assert.ok(cast14(h,calculate14(h),'race',spell,'pact'))
    roundTrip(h)
    rest14(h,calculate14(h),true)
    assert.deepEqual(methods(calculate14(h),spell),[r.daily,'slot1','pact'])
  }
  assert.deepEqual(grants(calculate14(hero('fairy-wbw',1))),['druidcraft'])
  assert.deepEqual(grants(calculate14(hero('fairy-wbw',3))),['druidcraft','faerie-fire'])
  assert.deepEqual(grants(calculate14(hero('hexblood',1))),['disguise-self','hex'])
})

test('astral elf chooses one of three cantrips independently from the PHB high elf',()=>{
  const h=hero('astral-elf',1,{picks:{race_astral:['fire-bolt','sacred-flame','light'],race_cantrip:['minor-illusion']}})
  const d=calculate14(h),group=source(d).groups[0]
  assert.equal(group.max,1)
  assert.deepEqual(group.pool.map(s=>s.id).sort(),['dancing-lights','light','sacred-flame'])
  assert.equal(source(d).stat,4)
  assert.deepEqual(grants(d),['sacred-flame'])
  roundTrip(h)
  h.race=index('elf')
  assert.deepEqual(grants(calculate14(h)),['minor-illusion'])
})
