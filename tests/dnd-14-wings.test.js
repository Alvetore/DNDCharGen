import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {draconicControls14,wingsAction14} from '../dnd-14-draconic-views.js'
import {sheet} from '../dnd-14-views.js'
import {applySpell14,advance14} from '../dnd-14-effects.js'
import {spellById14} from '../dnd-14-magic.js'
import {importFile,toLss} from '../lss.js'

function sorcerer(n=14,other=[]){
  return {...create14(),name:'Тэрин',level:n+other.length,path:[...Array(n).fill('sorcerer'),...other]}
}
const ui=(h,paper=false)=>draconicControls14(h,calculate14(h),paper)
const fly=h=>calculate14(h).effects.dragonWings
function act(h,key='sprout',value,checked=true,d=calculate14(h)){
  const result={},form={elements:{compatible:{value,checked}},querySelector:()=>result}
  wingsAction14(h,d,key,{form},{done:message=>{result.message=message}})
  return result
}

test('Dragon Wings require fourteen draconic sorcerer levels, including the default origin',()=>{
  const mixed=sorcerer(13,Array(7).fill('fighter'))
  const wild={...sorcerer(20),subclasses:{sorcerer:1}}
  for(const h of [mixed,wild]){
    assert.equal(ui(h),'')
    assert.equal(act(h).message,undefined)
    assert.equal(read14({...h,wings:true}).wings,null)
  }
  const h=sorcerer(14,['fighter'])
  assert.match(ui(h),/Расправить крылья/)
  act(h)
  assert.equal(fly(h),30)
  h.subclasses.sorcerer=1
  assert.equal(fly(h),undefined)
  assert.equal(h.wings,null)
  h.subclasses.sorcerer=0
  assert.equal(fly(h),undefined)
  act(h)
  h.path[0]='fighter'
  assert.equal(fly(h),undefined)
  assert.equal(h.wings,null)
})

test('Dragon Wings copy current speed once and retain the effect at speed zero',()=>{
  const h=sorcerer()
  act(h)
  for(const id of ['longstrider','haste'])applySpell14(h,spellById14.get(id),spellById14.get(id).level)
  assert.equal(fly(h),80)
  h.exhaustion=2
  assert.equal(fly(h),40)
  h.conditions=['restrained']
  assert.equal(fly(h),0)
  assert.match(ui(h),/Скорость полёта<\/strong> 0 фт\./)
  h.conditions=[]
  advance14(h,10)
  assert.equal(fly(h),20)
  advance14(h,590)
  assert.equal(fly(h),15)
  h.exhaustion=5
  assert.equal(fly(h),0)
  assert.equal(h.wings,true)
})

test('Dragon Wings require explicit confirmation for the actual worn armor but not a shield',()=>{
  const h=sorcerer()
  h.bag={'leather-armor':1,'plate-armor':1,shield:1}
  h.shield='on'
  h.armor='leather-armor'
  const d=calculate14(h)
  assert.match(ui(h),/специально изготовлен/)
  assert.match(act(h,'sprout',h.armor,false).textContent,/снимите/)
  assert.equal(h.wings,null)
  h.armor='plate-armor'
  act(h,'sprout','leather-armor',true,d)
  assert.equal(h.wings,null)
  assert.equal(calculate14(h).canCast,false)
  act(h,'sprout',h.armor)
  assert.equal(fly(h),20)
  act(h,'dismiss')
  h.armor='none'
  assert.equal(calculate14(h).shield,true)
  assert.doesNotMatch(ui(h),/name="compatible"/)
  act(h)
  assert.equal(fly(h),30)
  h.armor='leather-armor'
  assert.equal(fly(h),30)
  act(h,'dismiss')
  act(h)
  assert.equal(h.wings,null)
})

test('Dragon Wings validate both bonus actions even after the sheet becomes stale',()=>{
  const h=sorcerer()
  const d=calculate14(h)
  h.conditions=['incapacitated']
  assert.match(ui(h),/data-value="sprout" disabled/)
  act(h,'sprout',null,false,d)
  assert.equal(h.wings,null)
  h.conditions=[]
  act(h)
  assert.equal(h.wings,true)
  for(const key of ['sprout','unknown'])assert.equal(act(h,key).message,undefined)
  h.damage=d.hp
  act(h,'dismiss')
  assert.equal(h.wings,true)
  h.damage=0
  act(h,'dismiss')
  assert.equal(fly(h),undefined)
  assert.deepEqual(h.spent,{})
})

test('Dragon Wings in Wild Shape check physical compatibility and use the form speed',()=>{
  const h=sorcerer(14,['druid','druid'])
  h.subclasses.druid=1
  h.shape={id:'brown-bear',hp:30,left:600}
  assert.match(ui(h),/в этом облике/)
  act(h)
  assert.equal(h.wings,null)
  act(h,'sprout','brown-bear')
  assert.equal(fly(h),40)
  advance14(h,600)
  assert.equal(fly(h),30)
})

test('Dragon Wings persist through rests, JSON, LSS 2014 and print without accepting forged state',()=>{
  const h=sorcerer()
  for(const wings of [undefined,1,'true',{},[]])assert.equal(read14({...h,wings}).wings,null)
  assert.match(sheet(h,calculate14(h)),/data-action="wings14"/)
  act(h)
  for(const long of [false,true])rest14(h,calculate14(h),long)
  for(const saved of [read14(JSON.parse(JSON.stringify(h))),importFile(JSON.stringify(toLss(h))).hero]){
    assert.equal(fly(saved),30)
    const print=sheet(saved,calculate14(saved),true)
    assert.match(print,/Скорость полёта<\/strong> 30 фт\./)
    assert.doesNotMatch(print,/data-action="wings14"/)
    assert.match(ui(saved),/Развеять крылья/)
  }
})
