import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,calculate14,rest14} from '../dnd-14.js'
import {rage14} from '../dnd-14-rage.js'
import {recovery14} from '../dnd-14-recovery.js'
import {cast14} from '../dnd-14-magic.js'
import {readNative,toLss,importFile} from '../lss.js'

const emptySlots=[0,0,0,0,0]
const reload=h=>readNative(JSON.parse(JSON.stringify(h)))
const resource=(h,key)=>calculate14(h).resources.find(r=>r.key===key)
const cast=(h,slot)=>cast14(h,calculate14(h),'sorcerer','magic-missile',slot)
const exchange=(h,key)=>recovery14(h,calculate14(h),key,null,{show(){},render:()=>calculate14(h)})
const rage=(h,key)=>rage14(h,calculate14(h),key)
const rest=(h,long)=>rest14(h,calculate14(h),long)
function mixed(){
  const path=[...Array(6).fill('barbarian'),...Array(7).fill('sorcerer')]
  return reload({...create14(),name:'Тора',level:path.length,path,subclasses:{barbarian:0,sorcerer:0},
    picks:{sorcerer_known:['magic-missile','blur']},conditions:['frightened']})
}
function roundTrip(h){
  const saved=reload(h)
  assert.deepEqual(saved,h)
  const file=toLss(saved)
  assert.equal(file.edition,'2014')
  assert.deepEqual(file.forge14,saved)
  const {hero,missing,warnings}=importFile(JSON.stringify(file))
  assert.deepEqual(missing,[])
  assert.deepEqual(warnings,[])
  assert.deepEqual(hero,saved)
  return reload(hero)
}

test('active rage keeps its rounds, suppressed conditions and expended uses after repeated native and LSS saves',()=>{
  let h=mixed()
  assert.equal(cast14(h,calculate14(h),'sorcerer','blur','slot2'),true)
  assert.equal(h.focus.id,'blur')
  rage(h,'start')
  for(let n=0;n<3;n++)rage(h,'round')
  h=roundTrip(h)
  assert.equal(h.rage,7)
  assert.equal(h.spent.rage,1)
  assert.equal(h.focus,null)
  assert.equal(calculate14(h).effects.rage,7)
  assert.ok(h.conditions.includes('frightened'))
  assert.equal(calculate14(h).conditions.has('frightened'),false)
  assert.equal(cast(h,'slot1'),false)
  assert.equal(h.spent.slot1,undefined)
  rage(h,'round')
  h=roundTrip(h)
  assert.equal(h.rage,6)
  rest(h,false)
  h=roundTrip(h)
  assert.equal(h.rage,0)
  assert.equal(h.spent.rage,1)
  assert.equal(h.focus,null)
  assert.equal(calculate14(h).conditions.has('frightened'),true)
  assert.equal(cast(h,'slot1'),true)
  rage(h,'start')
  assert.equal(h.spent.rage,2)
  rest(h,true)
  h=roundTrip(h)
  assert.equal(h.rage,0)
  assert.equal(h.spent.rage,undefined)
  assert.equal(resource(h,'rage').left,resource(h,'rage').max)
})

test('a stale rage in forge14 cannot survive zero current HP or unconsciousness in the edited sheet',()=>{
  const h=mixed()
  rage(h,'start')
  for(const field of ['hp','condition']){
    const file=toLss(h),data=JSON.parse(file.data)
    if(field==='hp')data.vitality['hp-current'].value=0
    else data.conditions.push('unconscious')
    file.data=JSON.stringify(data)
    assert.equal(file.forge14.rage,10)
    const copy=roundTrip(importFile(JSON.stringify(file)).hero)
    assert.equal(copy.rage,0)
    assert.equal(copy.spent.rage,1)
    assert.equal(calculate14(copy).effects.rage,undefined)
    assert.equal(calculate14(copy).conditions.has('frightened'),true)
  }
})

test('a created slot above natural spell level remains usable once, even across a saved rage and a short rest',()=>{
  let h=mixed()
  assert.equal(resource(h,'slot5'),undefined)
  exchange(h,'create:5')
  rage(h,'start')
  h=roundTrip(h)
  assert.equal(h.rage,10)
  assert.deepEqual(h.createdSlots,[0,0,0,0,1])
  assert.equal(resource(h,'sorcery').left,0)
  assert.equal(resource(h,'slot5').left,1)
  assert.equal(cast(h,'slot5'),false)
  rage(h,'end')
  assert.equal(cast(h,'slot5'),true)
  const data=JSON.parse(toLss(h).data)
  assert.deepEqual(data.spells['slots-5'],{value:1,filled:1})
  assert.equal(Object.values(data.resources).find(r=>r.name==='Очки чародейства').current,0)
  h=roundTrip(h)
  rest(h,false)
  h=roundTrip(h)
  assert.equal(h.rage,0)
  assert.equal(resource(h,'slot5').left,0)
  assert.equal(cast(h,'slot5'),false)
  assert.equal(h.spent.slot5,1)
  rest(h,true)
  h=roundTrip(h)
  assert.deepEqual(h.createdSlots,emptySlots)
  assert.equal(h.spent.slot5,undefined)
  assert.equal(resource(h,'slot5'),undefined)
  assert.equal(resource(h,'sorcery').left,7)
  assert.equal(JSON.parse(toLss(h).data).spells['slots-5'],undefined)
})

test('native and created slots share one pool and external spending overrides the forge14 snapshot',()=>{
  let h=mixed()
  for(let n=0;n<4;n++)assert.equal(cast(h,'slot1'),true)
  exchange(h,'create:1')
  exchange(h,'create:1')
  h=roundTrip(h)
  assert.equal(resource(h,'slot1').max,6)
  assert.equal(resource(h,'slot1').left,2)
  assert.equal(resource(h,'sorcery').left,3)
  assert.equal(cast(h,'slot1'),true)
  h=roundTrip(h)
  const file=toLss(h),data=JSON.parse(file.data)
  assert.deepEqual(data.spells['slots-1'],{value:6,filled:5})
  data.spells['slots-1'].filled=6
  Object.values(data.resources).find(r=>r.name==='Очки чародейства').current=2
  file.data=JSON.stringify(data)
  h=roundTrip(importFile(JSON.stringify(file)).hero)
  assert.deepEqual(h.createdSlots,[2,0,0,0,0])
  assert.equal(h.spent.sorcery,5)
  assert.equal(h.spent.slot1,6)
  assert.equal(cast(h,'slot1'),false)
  rest(h,true)
  h=roundTrip(h)
  assert.equal(resource(h,'slot1').max,4)
  assert.equal(resource(h,'slot1').left,4)
})

test('pre-automation version-one heroes load with no active rage or created slots, preserving spent resources',()=>{
  const old=mixed()
  old.spent={rage:1,sorcery:2,slot1:1}
  delete old.rage
  delete old.createdSlots
  const file=toLss(old)
  delete file.forge14.rage
  delete file.forge14.createdSlots
  for(const copy of [reload(old),importFile(JSON.stringify(old)).hero,importFile(JSON.stringify(file)).hero]){
    const h=roundTrip(copy)
    assert.equal(h.rage,0)
    assert.deepEqual(h.createdSlots,emptySlots)
    assert.deepEqual(h.spent,old.spent)
    assert.equal(resource(h,'slot1').left,3)
    assert.equal(resource(h,'sorcery').left,5)
    exchange(h,'create:3')
    rage(h,'start')
    assert.equal(roundTrip(h).rage,10)
    assert.deepEqual(h.createdSlots,[0,0,1,0,0])
  }
})
