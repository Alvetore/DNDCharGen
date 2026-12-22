import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items,market} from '../red-market.js'
import {equipment,changePurchase,takeHit,repairArmor,toggleGlove} from '../red-gear.js'
import {restoreHumanity} from '../red-therapy.js'
import {addInjury,deathSave} from '../red-trauma.js'
import {traumaView} from '../red-trauma-views.js'
import {roleCheck} from '../red-abilities.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:50000}
  buy(h,...keys)
  return h
}
function blocked(h,...keys){
  const before=structuredClone(h)
  for(const k of keys){
    assert.ok(items.has(k),k)
    assert.ok(changePurchase(h,k,1),k)
    assert.deepEqual(h,before)
  }
}

test('RED DLC cyberware has distinct listings, print references and variant prices',()=>{
  const rows=market.filter(row=>row.choices[0].cyber&&row.choices[0].sources)
  assert.equal(rows.length,99)
  assert.equal(rows.filter(row=>row.choices[0].sources.edge).length,10)
  assert.equal(new Set(rows.map(row=>row.name)).size,rows.length)
  const both=rows.filter(({choices:[v]})=>v.sources.interface&&v.sources.danger)
  assert.deepEqual(both.map(row=>row.id).sort(),['fleshweave','microWaldo','optiShield','reflexCoProcessor','watchMan'])
  for(const row of rows)for(const item of row.choices){
    assert.ok(item.tip&&item.sources&&Number.isInteger(item.loss),item.key)
    assert.equal(items.get(item.key),item)
  }
  assert.equal(items.get('poserChip.public').price,500)
  assert.equal(items.get('poserChip.private').price,1000)
  const h=hero('link','socket','poserChip.private')
  blocked(h,'poserChip.public')
  assert.equal(h.money,48000)
  assert.deepEqual(readRed(h),h)
})

test('RED MonoVision uses one copy of paired options and doubles eye loss only while the sole source of vision',()=>{
  const h=hero('monoVision','dazzle.mono','sparkleIze.mono')
  blocked(h,'eye.eyeR','bugEye.eyeL','bugEye.eye1','target.mono')
  const d=calculateRed(h)
  assert.equal(h.money,49150)
  assert.equal(d.gear.used.mono,3)
  assert.equal(d.gear.loss,19)
  assert.equal(d.gear.limitLoss,8)
  assert.equal(addInjury(h,d,'head.2'),'')
  assert.equal(h.damage,5)
  assert.equal(calculateRed(h).trauma.ranged,8)
  assert.equal(calculateRed(h).trauma.death,2)
  assert.match(traumaView(h,calculateRed(h),true),/−8/)
  buy(h,'face','bugEye.eye1','dart.eye1','sparkleIze.eye1')
  assert.equal(equipment(h).used.eye1,5)
  assert.equal(calculateRed(h).trauma.ranged,4)
  blocked(h,'eye.eye1','tele.eye1')
  assert.ok(changePurchase(h,'face',-1))
  assert.deepEqual(readRed(h),h)
  assert.throws(()=>readRed({...h,kit:{...h.kit,'eye.eyeL':1}}),/Cyberpunk RED/)
})

test('RED Romanova and Skydivers replace both legs, with separate capacity and one price and humanity loss',()=>{
  for(const [id,capacity,duplicate] of [['romanova',3,'talon.legL'],['skydivers',2,'jump.legL-legR']]){
    const h=hero(id)
    assert.equal(h.money,49000)
    assert.equal(equipment(h).loss,14)
    assert.equal(equipment(h).capacity.legL,capacity)
    assert.equal(equipment(h).capacity.legR,capacity)
    blocked(h,'leg.legL','leg.legR','romanova','skydivers',duplicate)
    buy(h,'climb.legL-legR','perfectFit.legL')
    assert.equal(equipment(h).used.legL,2)
    assert.equal(equipment(h).used.legR,1)
    assert.ok(changePurchase(h,id,-1))
    assert.deepEqual(readRed(h),h)
  }
})

test('RED Blitzkrieg has no hand, ChainRipp fills all slots and microWaldo occupies arm and neural slots',()=>{
  const h=hero('blitzkrieg.armL','arm.armR','chainRipp.armR')
  blocked(h,'glove.armL','arm.armL','jazzler.armL','chrome.armL','monoPaw.armR')
  assert.equal(equipment(h).capacity.armL,0)
  assert.equal(equipment(h).used.armR,4)
  const m=hero('arm.armL','watchMan.armL','cyberScannerArm.armL')
  blocked(m,'microWaldo.armL','deathTrance','reflexCoProcessor')
  buy(m,'link','microWaldo.armL','reflexCoProcessor','glove.armL')
  m.role='medtech'
  m.training.medtech={surgery:2}
  assert.equal(equipment(m).used.neural,2)
  assert.equal(equipment(m).bonuses['Поиск информации'],2)
  assert.equal(roleCheck(m,calculateRed(m),'surgery').base,11)
  assert.equal(toggleGlove(m,'armL'),'')
  assert.equal(roleCheck(m,calculateRed(m),'surgery').base,10)
  assert.equal(equipment(m).bonuses['Поиск информации'],undefined)
  assert.deepEqual(readRed(m),m)
})

test('RED Quick Fingers, Lead nails and Sycust spine give only their applicable bonuses',()=>{
  const h=hero('quickFingers.armL','leadNails','tattoo')
  assert.equal(equipment(h).bonuses['Первая помощь'],undefined)
  assert.equal(equipment(h).bonuses['Гардероб и стиль'],undefined)
  buy(h,'quickFingers.armR','tattoo','cyberSpine','integratedConductor.fbc','faceplateMount')
  blocked(h,'snake','deckSwitch','cyberSpine')
  const g=equipment(h)
  assert.equal(g.used.internal,7)
  assert.equal(g.styleLeft,500)
  assert.equal(g.bonuses['Гардероб и стиль'],2)
  for(const name of ['Акробатика','Скрытие/обнаружение объекта','Взлом замков','Первая помощь','Фальсификация','Парамедицина','Карманная кража'])
    assert.equal(g.bonuses[name],1,name)
  h.trauma.pending.body=1
  assert.equal(addInjury(h,calculateRed(h),'body.10'),'')
  assert.equal(h.damage,0)
  assert.equal(h.trauma.pending.body,0)
  assert.equal(calculateRed(h).trauma.death,0)
  assert.deepEqual(h.trauma.wounds,{})
  assert.deepEqual(readRed(h),h)
})

test('RED FleshWeave regenerates both skin zones, not armor, and therapy credit follows the remaining implants',()=>{
  const h=hero('fleshweave','scavenger.body')
  takeHit(h,'head',8,'normal')
  takeHit(h,'body',13,'normal')
  assert.equal(h.wear.skinHead,1)
  assert.equal(h.wear.skinBody,1)
  repairArmor(h,'fleshweave')
  repairArmor(h,'body')
  assert.equal(h.wear.skinHead+h.wear.skinBody,0)
  assert.equal(h.wear.body,1)
  assert.equal(restoreHumanity(h,equipment(h),12),5)
  assert.equal(changePurchase(h,'fleshweave',-1),'')
  assert.equal(h.therapy.restored,0)
  assert.deepEqual(readRed(h),h)
})

test('RED Esporma repair covers both zones and hydraulic lining never helps a death save',()=>{
  const h=hero('esporma','husafell')
  takeHit(h,'body',10,'normal')
  takeHit(h,'head',10,'normal')
  repairArmor(h,'head')
  assert.equal(h.wear.head+h.wear.body,0)
  h.damage=40
  const d=calculateRed(h)
  assert.equal(d.hp,40)
  assert.equal(d.effective.ТЕЛО,8)
  assert.equal(d.gear.body,6)
  assert.equal(deathSave(h,d,6).failed,true)
})
