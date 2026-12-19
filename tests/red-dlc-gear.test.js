import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items} from '../red-market.js'
import {changePurchase,toggleGlove,toggleChair} from '../red-gear.js'
import {unarmedDice} from '../red-martial.js'
import {roleCheck} from '../red-abilities.js'
import {publishStory} from '../red-ability-views.js'
import {changeFleet,fleetVehicles} from '../red-fleet.js'
import {takeDose,finishDose,treatAddiction} from '../red-street.js'
import {sheet} from '../red-views.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:50000}
  buy(h,...keys)
  return h
}
function blocked(h,key,delta=1){
  const before=structuredClone(h)
  assert.ok(items.has(key),key)
  assert.ok(changePurchase(h,key,delta),key)
  assert.deepEqual(h,before)
}

test('RED Húsafell improves unarmed damage but never stacks with muscles or a frame',()=>{
  const h=hero()
  assert.equal(unarmedDice(calculateRed(h)),2)
  buy(h,'husafell')
  assert.equal(unarmedDice(calculateRed(h)),3)
  blocked(h,'sigma')
  buy(h,'muscle')
  const d=calculateRed(h)
  assert.equal(d.effective.ТЕЛО,8)
  assert.equal(d.hp,45)
  buy(h,'sigma')
  assert.equal(calculateRed(h).effective.ТЕЛО,12)
  assert.equal(calculateRed(h).gear.body,12)
  assert.deepEqual(readRed(h),h)
})

test('RED Spider shares four slots across limb types and applies bonuses only to the seated user',()=>{
  const h=hero('mercurius','lightMetalgear.body')
  assert.ok(toggleChair(h,'spider'))
  blocked(h,'spiderPart.medScanner')
  buy(h,'spider','spiderPart.medScanner','spiderPart.climb')
  blocked(h,'spiderPart.hand')
  blocked(h,'spider',-1)
  const before=calculateRed(h)
  assert.equal(before.effective.СКО,3)
  assert.equal(toggleChair(h,'spider'),'')
  const seated=calculateRed(h)
  assert.equal(seated.effective.СКО,2)
  assert.equal(seated.bases['Первая помощь'],before.bases['Первая помощь']+2)
  assert.equal(seated.gear.loss,0)
  assert.deepEqual(readRed(h),h)
  assert.match(sheet(h,seated,true),/Занято слотов · 4\/4/)
  assert.equal(toggleChair(h,'mercurius'),'')
  blocked(h,'mercurius',-1)
  assert.equal(calculateRed(h).bases['Первая помощь'],before.bases['Первая помощь'])
  assert.equal(calculateRed(h).effective.СКО,2)
  assert.equal(toggleChair(h,'mercurius'),'')
  assert.equal(calculateRed(h).effective.СКО,3)
  assert.throws(()=>readRed({...h,chair:'other'}),/Cyberpunk RED/)
})

test('RED MonoVision variants cannot bypass the smart lens restriction on paired cyberoptics',()=>{
  for(const id of ['image','dazzle','virtuality','night'])assert.ok(!items.has('lensPart.'+id+'-eyeL'),id)
})

test('RED smart lenses and ears have independent slots, no humanity cost and visible skill bonuses',()=>{
  const h=hero('smartLens.eyeL','smartEars')
  const before=calculateRed(h)
  blocked(h,'lensPart.tele-eyeR')
  blocked(h,'smartLens.eyeL')
  buy(h,'lensPart.target-eyeL','smartLens.eyeR','lensPart.tele-eyeR','earsPart.stress','earsPart.internalAgent')
  blocked(h,'lensPart.micro-eyeL')
  blocked(h,'smartLens.eyeR',-1)
  blocked(h,'earsPart.hearing')
  blocked(h,'smartEars',-1)
  const d=calculateRed(h)
  assert.equal(d.humanity,before.humanity)
  assert.equal(d.gear.limitLoss,0)
  assert.equal(d.gear.count.target,1)
  assert.equal(d.gear.count.tele,1)
  const html=sheet(h,d)
  for(const skill of ['Проницательность','Допрос','Поиск информации']){
    assert.equal(d.bases[skill],before.bases[skill]+2)
    assert.ok(html.includes('Проверка · '+skill+' · '+d.bases[skill]))
  }
  assert.deepEqual(readRed(h),h)
  assert.throws(()=>readRed({...h,kit:{...h.kit,'earsPart.hearing':1}}),/Cyberpunk RED/)
})

test('RED CyberDude preserves finger options, Xtra-Dex occupies a plug and both cap added options at two slots',()=>{
  const h=hero('quickFingers.armL','quickFingers.armR','cyberDude.armL','xtraDex.armR')
  blocked(h,'glove.armL')
  blocked(h,'cyberDude.armR')
  assert.ok(toggleGlove(h,'armL'))
  buy(h,'link','glovePart.medScanner-armL','glovePart.armScanner-armR')
  blocked(h,'glovePart.hand-armL')
  blocked(h,'glovePart.hand-armR')
  assert.ok(toggleGlove(h,'armR'))
  assert.deepEqual(h.gloves,[])
  assert.equal(toggleGlove(h,'armL'),'')
  const left=calculateRed(h).gear
  assert.equal(left.count.grip,1)
  assert.equal(left.used.neural,1)
  assert.equal(left.count.quickFingers,2)
  assert.equal(left.bonuses['Первая помощь'],3)
  assert.equal(left.bonuses['Основы техники'],undefined)
  buy(h,'plugs')
  assert.equal(toggleGlove(h,'armR'),'')
  const both=calculateRed(h).gear
  assert.equal(both.count.quickFingers,1)
  assert.equal(both.bonuses['Первая помощь'],2)
  assert.equal(both.bonuses['Основы техники'],2)
  blocked(h,'plugs',-1)
  assert.deepEqual(readRed(h),h)
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(calculateRed(h).gear.count.grip,undefined)
})

test('RED Piranha Smash uses DC 9, shares addiction and relapse with Smash and never doubles their bonus',()=>{
  const h=hero('smash','smash','piranhaSmash','piranhaSmash')
  const base=calculateRed(h).bases['Убеждение']
  assert.equal(takeDose(h,'piranhaSmash'),'')
  assert.equal(finishDose(h,'piranhaSmash',10),false)
  assert.equal(takeDose(h,'piranhaSmash'),'')
  assert.equal(takeDose(h,'smash'),'')
  assert.equal(calculateRed(h).bases['Убеждение'],base+2)
  assert.equal(finishDose(h,'piranhaSmash',9),true)
  assert.equal(calculateRed(h).bases['Убеждение'],base)
  assert.deepEqual(h.street.addicted,['smash'])
  assert.ok(treatAddiction(h,'piranhaSmash',true))
  assert.equal(finishDose(h,'smash',17),true)
  assert.deepEqual(h.street.addicted,['smash'])
  assert.equal(calculateRed(h).bases['Убеждение'],base-2)
  assert.equal(treatAddiction(h,'piranhaSmash',true),'')
  assert.deepEqual(h.street.risk,['smash'])
  assert.deepEqual(readRed(h),h)
  assert.equal(takeDose(h,'smash'),'')
  assert.equal(finishDose(h,'smash',30),true)
  assert.deepEqual(h.street.addicted,['smash'])
  blocked(h,'piranhaSmash',-1)
  assert.throws(()=>readRed({...h,street:{...h.street,addicted:['piranhaSmash']}}),/Cyberpunk RED/)
})

test('RED Zonda Metrocar is available at Moto 1 without aftermarket seats or heavy chassis',()=>{
  const h={...hero(),role:'nomad'}
  const set=(slot,value)=>changeFleet(h,{dataset:{redFleet:String(slot)},value})
  assert.equal(set(1,'metrocar'),'')
  assert.ok(set(2,'1:seats'))
  assert.ok(set(2,'1:heavy'))
  assert.equal(set(2,'1:glass'),'')
  const [car]=fleetVehicles(h.fleet,h.rank)
  assert.deepEqual([car.hp,car.seats,car.speed,car.km],[25,2,10,48])
  assert.deepEqual(car.mods,{glass:1})
  assert.deepEqual(readRed(h),h)
})

test('RED Master Mechanic and live EX-1 bonuses require ownership and an explicit choice',()=>{
  const h={...hero(),role:'tech',previousRoles:{media:4},training:{tech:{field:3,upgrade:2}}}
  const upgrade=use=>roleCheck(h,calculateRed(h),'upgrade','Оружейная техника',use).base
  const publish=live=>{
    let output
    publishStory(h,3,(_,dice,roll)=>roll(()=>7),(_,html)=>{output=html},live)
    return output
  }
  assert.equal(upgrade(true),8)
  assert.match(publish(true),/не поверила/)
  buy(h,'masterMechanic','ex1')
  assert.equal(upgrade(false),8)
  assert.equal(upgrade(true),12)
  assert.equal(calculateRed(h).bases['Оружейная техника'],9)
  assert.match(publish(false),/не поверила/)
  assert.match(publish(true),/Аудитория поверила истории/)
  assert.match(publish(true),/Прямой эфир \+1/)
  assert.deepEqual(readRed(h),h)
})
