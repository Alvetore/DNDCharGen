import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items} from '../red-market.js'
import {equipment,changePurchase,implantProblem,toggleTechSlot} from '../red-gear.js'
import {installedZone,loadout,shop} from '../red-gear-views.js'
import {zoneInfo} from '../red-cyber-map.js'
import {transfer} from '../red-fbc.js'
import {setEra} from '../red-edgerunner.js'
import {pdfGear} from '../red-pdf-gear.js'
import {planProject,recordProject} from '../red-workshop.js'
import {workshopView} from '../red-workshop-views.js'

const buy=(h,...keys)=>{
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:500000}
  buy(h,...keys)
  return h
}
function blocked(h,fn){
  const previous=structuredClone(h)
  assert.ok(fn())
  assert.deepEqual(h,previous)
}
const reload=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)

test('RED a completed Tech upgrade adds one usable slot to the chosen base only, with no second charge',()=>{
  const h=hero('eye.eyeL','eye.eyeR','dart.eyeL','dart.eyeR')
  const {money}=h,loss=equipment(h).loss
  assert.ok(implantProblem(h,items.get('chyron.eyeL')))
  blocked(h,()=>changePurchase(h,'chyron.eyeL',1))
  assert.equal(toggleTechSlot(h,'eyeL'),'')
  assert.equal(h.money,money)
  assert.equal(equipment(h).loss,loss)
  assert.equal(implantProblem(h,items.get('chyron.eyeL')),'')
  buy(h,'chyron.eyeL')
  blocked(h,()=>changePurchase(h,'color.eyeL',1))
  blocked(h,()=>changePurchase(h,'chyron.eyeR',1))
  blocked(h,()=>toggleTechSlot(h,'eyeL'))
  blocked(h,()=>changePurchase(h,'eye.eyeL',-1))
  const d=calculateRed(h)
  assert.equal(zoneInfo(d.gear,'eyeL').status,'4/4')
  assert.equal(zoneInfo(d.gear,'eyeR').status,'3/3')
  assert.match(installedZone(h,d,'zone:eyeL'),/data-action="redTechSlot"[^>]+disabled[\s\S]*освободите один слот/)
  assert.match(installedZone(h,d,'zone:eyeL'),/Слотов 4/)
  assert.match(shop(h,d,true,false,'zone:eyeR'),/Техник · \+1 слот/)
  assert.match(loadout(h,d,true,'play'),/Техник \+1/)
  assert.doesNotMatch(loadout(h,d,true,'print'),/redTechSlot/)
  const extra=[]
  pdfGear(h,d,{},extra)
  assert.ok(extra.some(row=>row.includes('Модификация Техника +1 слот')&&row.includes('Левый глаз')))
  reload(h)
  assert.throws(()=>readRed({...h,techSlots:{}}),/Cyberpunk RED/)
  assert.equal(changePurchase(h,'chyron.eyeL',-1),'')
  assert.equal(toggleTechSlot(h,'eyeL'),'')
  assert.equal(equipment(h).capacity.eyeL,3)
  reload(h)
})

test('RED Tech slots cannot create a new slot type or persist on a removed implant',()=>{
  const h=hero('blitzkrieg.armL','eye.eyeR')
  for(const part of ['armL','armR','legL','fashion','internal','external','chip','__proto__','toString']){
    blocked(h,()=>toggleTechSlot(h,part))
  }
  assert.doesNotMatch(installedZone(h,calculateRed(h),'zone:armL'),/redTechSlot/)
  assert.equal(toggleTechSlot(h,'eyeR'),'')
  assert.equal(changePurchase(h,'eye.eyeR',-1),'')
  assert.deepEqual(h.techSlots,{})
  buy(h,'eye.eyeR')
  assert.equal(equipment(h).capacity.eyeR,3)
  const old=structuredClone(h)
  delete old.techSlots
  assert.deepEqual(readRed(old),h)
  for(const techSlots of [null,[],0,'eyeR',{eyeR:2},{eyeR:'eye.eyeL'},{armL:'blitzkrieg.armL'},
    {eyeL:'eye.eyeL'},{internal:'internal'},JSON.parse('{"__proto__":"eye.eyeR"}')])
    assert.throws(()=>readRed({...h,techSlots}),/Cyberpunk RED/)
})

test('RED Tech slots combine with a sensor array and paired legs while keeping each side separate',()=>{
  const h=hero('audio','array','romanova')
  assert.equal(toggleTechSlot(h,'audio'),'')
  assert.equal(toggleTechSlot(h,'legR'),'')
  const gear=equipment(h)
  assert.deepEqual([gear.capacity.audio,gear.capacity.legL,gear.capacity.legR],[9,3,4])
  assert.equal(changePurchase(h,'romanova',-1),'')
  assert.deepEqual(h.techSlots,{audio:'audio'})
  reload(h)
})

test('RED a Tech slot stays with its own chassis and is added after the FBC multiplier',()=>{
  const h=hero()
  assert.equal(transfer(h,'alpha'),'')
  assert.equal(toggleTechSlot(h,'armL'),'')
  assert.equal(toggleTechSlot(h,'neural'),'')
  assert.equal(equipment(h).capacity.armL,9)
  assert.equal(equipment(h).capacity.neural,11)
  assert.equal(transfer(h,'gemini'),'')
  assert.equal(equipment(h).capacity.armL,8)
  assert.deepEqual(h.techSlots,{})
  reload(h)
  const bad=structuredClone(h)
  bad.fbc.reserve.alpha.techSlots.armL='arm.armR'
  assert.throws(()=>readRed(bad),/Cyberpunk RED/)
  assert.equal(transfer(h,'alpha'),'')
  assert.equal(equipment(h).capacity.armL,9)
  assert.equal(equipment(h).capacity.neural,11)
  reload(h)
})

test('RED a Tech upgrade on a Neuroport moves with the owner and does not add chip slots',()=>{
  const h=hero()
  assert.equal(setEra(h,'starter'),'')
  assert.equal(toggleTechSlot(h,'neural'),'')
  assert.equal(equipment(h).capacity.neural,6)
  assert.equal(equipment(h).capacity.chip,2)
  assert.equal(transfer(h,'alpha'),'')
  assert.equal(transfer(h,'gemini'),'')
  assert.equal(equipment(h).capacity.neural,11)
  reload(h)
})

test('RED the workshop points to the cyberware map after a successful slot project',()=>{
  const h={...hero('link'),role:'tech',training:{tech:{upgrade:4}}}
  const plan=planProject(h,calculateRed(h),{name:'Нейролинк',kind:'upgrade',mod:'slot',skill:'Кибертехника',price:500,notes:''})
  assert.equal(plan.error,undefined)
  assert.equal(recordProject(h,plan,25).error,undefined)
  assert.match(workshopView(h,calculateRed(h)),/Отметить \+1 слот на схеме имплантов/)
  assert.equal(equipment(h).capacity.neural,5)
  const balance=h.money
  assert.equal(toggleTechSlot(h,'neural'),'')
  assert.equal(equipment(h).capacity.neural,6)
  assert.equal(h.money,balance)
  reload(h)
})
