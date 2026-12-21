import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed} from '../red.js'
import {changeBackpack,equipBackpack,unequipBackpack,grantedOnly,changePurchase,equipment,takeHit,repairArmor} from '../red-gear.js'
import {items} from '../red-market.js'
import {planShot,consumeShot,reload,stock} from '../red-ammo.js'
import {takeDose} from '../red-street.js'
import {startMission,missionPurchase,finishMission} from '../red-missions.js'
import {setEra,edgeEffect} from '../red-edgerunner.js'
import {transfer,fitPacked} from '../red-fbc.js'

function receive(h,...keys){
  for(const key of keys){
    assert.equal(changeBackpack(h,key,1),'',key)
    assert.equal(equipBackpack(h,key),'',key)
  }
}
function blocked(h,action){
  const before=structuredClone(h)
  assert.ok(action())
  assert.deepEqual(h,before)
}
function saved(h){
  const copy=readRed(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy,h)
  return copy
}

test('RED backpack stores catalog variants without slots, effects, payment or a change to the style budget',()=>{
  const h=createRed(),before=calculateRed(h)
  for(const key of ['smartGlasses','heavyPistol.normal','lightJack.body','highFashion.g0','plugs','arm.armL'])
    assert.equal(changeBackpack(h,key,3),'')
  assert.equal(changeBackpack(h,'arm.armL',-2),'')
  assert.equal(changeBackpack(h,'highFashion.g0',-3),'')
  assert.equal(h.backpack['arm.armL'],1)
  assert.equal(h.backpack['highFashion.g0'],undefined)
  assert.deepEqual(calculateRed(h),before)
  assert.equal(h.money,2550)
  assert.equal(changeBackpack(h,'rope',999),'')
  for(const n of [0,-1000,1.5,1,NaN,'2'])blocked(h,()=>changeBackpack(h,'rope',n))
  for(const key of ['__proto__','bad','bodyweight.head'])blocked(h,()=>changeBackpack(h,key,1))
  blocked(h,()=>equipBackpack(h,'agent'))
  blocked(h,()=>unequipBackpack(h,'rope'))
  saved(h)
})

test('RED backpack activates implants and armor only when compatible and checks dependents before removal',()=>{
  const h={...createRed(),money:0}
  assert.equal(changeBackpack(h,'plugs',1),'')
  blocked(h,()=>equipBackpack(h,'plugs'))
  receive(h,'link')
  assert.equal(equipBackpack(h,'plugs'),'')
  assert.equal(calculateRed(h).humanity,46)
  assert.equal(equipment(h).used.neural,1)
  blocked(h,()=>unequipBackpack(h,'link'))
  assert.equal(changePurchase(h,'plugs',-1),'')
  assert.equal(unequipBackpack(h,'link'),'')
  assert.equal(calculateRed(h).humanity,60)
  assert.deepEqual(h.backpack,{link:1,plugs:1})
  receive(h,'lightJack.body')
  assert.equal(equipment(h).sp.body,11)
  assert.equal(changeBackpack(h,'kevlar.body',1),'')
  blocked(h,()=>equipBackpack(h,'kevlar.body'))
  takeHit(h,'body',12,'normal')
  blocked(h,()=>unequipBackpack(h,'lightJack.body'))
  repairArmor(h,'body')
  assert.equal(unequipBackpack(h,'lightJack.body'),'')
  assert.equal(equipment(h).sp.body,0)
  assert.equal(h.money,0)
  saved(h)
})

test('RED paid and free copies can leave in either order and only paid copies use style credit',()=>{
  for(const paidFirst of [true,false]){
    const h=createRed(),key='highFashion.g0'
    assert.equal(changePurchase(h,key,1),'')
    receive(h,key)
    assert.equal(grantedOnly(h,key),false)
    assert.equal(h.money,2350)
    assert.equal(equipment(h).cashCost,200)
    assert.equal(equipment(h).styleLeft,0)
    if(paidFirst){
      assert.equal(changePurchase(h,key,-1),'')
      assert.equal(h.money,2550)
      assert.equal(grantedOnly(h,key),true)
      assert.equal(equipment(h).styleLeft,800)
      assert.equal(changePurchase(h,key,-1),'')
    }else{
      assert.equal(unequipBackpack(h,key),'')
      assert.equal(h.money,2350)
      assert.equal(equipment(h).styleLeft,0)
      blocked(h,()=>unequipBackpack(h,key))
      assert.equal(changePurchase(h,key,-1),'')
    }
    assert.deepEqual(h.backpack,{[key]:1})
    assert.deepEqual(h.kit,{})
    assert.deepEqual(h.granted,{})
    assert.equal(h.money,2550)
    saved(h)
  }
})

test('RED template and mission copies stay independent of backpack and paid copies',()=>{
  const h=createFromTemplate({method:'street',role:'solo',rolls:[5]}),key='leisure.g0'
  const issued=h.creation.issued[key]
  blocked(h,()=>unequipBackpack(h,key))
  receive(h,key)
  assert.equal(changePurchase(h,key,1),'')
  assert.equal(h.money,400)
  assert.equal(startMission(h,{title:'Наряд',tier:'easy',away:false,budget:500,pay:500}),'')
  assert.equal(missionPurchase(h,key,1),'')
  blocked(h,()=>unequipBackpack(h,key))
  assert.equal(changeBackpack(h,key,1),'')
  blocked(h,()=>equipBackpack(h,key))
  const next=saved(h)
  assert.throws(()=>readRed({...h,granted:{[key]:3}}))
  assert.equal(finishMission(next,0),'')
  assert.equal(changePurchase(next,key,-1),'')
  assert.equal(changePurchase(next,key,-1),'')
  assert.equal(next.money,500)
  assert.equal(next.kit[key],issued)
  assert.equal(next.creation.issued[key],issued)
  assert.equal(next.backpack[key],2)
  assert.equal(changePurchase(next,key,-1),'')
  assert.equal(next.money,500)
  assert.equal(next.creation.issued[key],issued-1)
  saved(next)
})

test('RED spent rounds, doses and used prefilled magazines cannot be refreshed via the backpack',()=>{
  const h=createRed(),weapon=items.get('heavyPistol.normal'),ammo='basic.heavy',single='onlyChance.fire-shot'
  receive(h,weapon.key,ammo,'boost',single)
  assert.equal(reload(h,weapon,ammo),'')
  blocked(h,()=>unequipBackpack(h,ammo))
  consumeShot(h,planShot(h,weapon))
  assert.equal(unequipBackpack(h,weapon.key),'')
  assert.equal(stock(h,ammo).reserve,9)
  blocked(h,()=>changePurchase(h,ammo,-1))
  assert.equal(takeDose(h,'boost'),'')
  blocked(h,()=>unequipBackpack(h,'boost'))
  consumeShot(h,planShot(h,items.get(single)))
  blocked(h,()=>unequipBackpack(h,single))
  assert.equal(changePurchase(h,single,-1),'')
  assert.equal(h.granted[single],undefined)
  assert.equal(h.backpack[single],undefined)
  assert.equal(h.money,2550)
  saved(h)
})

test('RED depleted armor and immunoblockers leave no phantom grants',()=>{
  const h=createRed()
  receive(h,'scavenger.body','immunoblocker')
  h.wear.body=10
  takeHit(h,'body',2,'normal')
  assert.equal(h.kit['scavenger.body'],undefined)
  h.loss=4
  assert.equal(edgeEffect(h,calculateRed(h),'dose',4),'')
  assert.deepEqual(h.kit,{})
  assert.deepEqual(h.granted,{})
  assert.deepEqual(h.backpack,{})
  saved(h)
})

test('RED spending a paid dose cannot turn its free counterpart into a refund',()=>{
  const h=createRed()
  assert.equal(changePurchase(h,'immunoblocker',1),'')
  receive(h,'immunoblocker')
  h.loss=4
  assert.equal(edgeEffect(h,calculateRed(h),'dose',4),'')
  assert.equal(changePurchase(h,'immunoblocker',-1),'')
  assert.equal(h.money,2450)
  assert.deepEqual(h.backpack,{immunoblocker:1})
  saved(h)
})

test('RED installing a starter port returns a free link without a refund and checks bag capacity first',()=>{
  const h=createRed()
  receive(h,'link')
  assert.equal(changeBackpack(h,'link',999),'')
  blocked(h,()=>setEra(h,'starter'))
  assert.equal(changeBackpack(h,'link',-999),'')
  assert.equal(setEra(h,'starter'),'')
  assert.deepEqual(h.backpack,{link:1})
  assert.deepEqual(h.granted,{})
  assert.equal(h.money,2550)
  assert.throws(()=>readRed({...h,granted:{neuroport:1}}))
  saved(h)
})

test('RED body conversions separate the backpack from paid refits and preserve grants on stored chassis',()=>{
  const h={...createRed(),money:100000}
  assert.equal(changePurchase(h,'tattoo',1),'')
  receive(h,'tattoo','rope')
  assert.equal(transfer(h,'alpha'),'')
  assert.deepEqual(h.fbc.packed,{tattoo:1})
  assert.deepEqual(h.backpack,{tattoo:1})
  assert.deepEqual(h.granted,{rope:1})
  assert.equal(fitPacked(h,'tattoo'),'')
  assert.throws(()=>readRed({...h,granted:{tattoo:1}}))
  assert.throws(()=>readRed({...h,granted:{link:1}}))
  assert.equal(equipBackpack(h,'tattoo'),'')
  assert.equal(transfer(h,'gemini'),'')
  assert.deepEqual(h.fbc.reserve.alpha.granted,{tattoo:1})
  assert.deepEqual(h.granted,{rope:1})
  const file=structuredClone(h)
  file.fbc.reserve.alpha.granted.tattoo=2
  assert.throws(()=>readRed(file))
  const next=saved(h),money=h.money
  assert.equal(transfer(next,'alpha'),'')
  assert.equal(next.granted.tattoo,1)
  assert.equal(changePurchase(next,'tattoo',-1),'')
  assert.equal(changePurchase(next,'tattoo',-1),'')
  assert.deepEqual(next.fbc.packed,{tattoo:1})
  assert.deepEqual(next.backpack,{tattoo:1})
  assert.equal(next.money,money)
  saved(next)
})

test('RED old saves default to empty storage and invalid or overlapping sources are rejected',()=>{
  const h=createRed(),{backpack,granted,...old}=h
  assert.deepEqual(readRed(old),h)
  for(const field of ['backpack','granted']){
    for(const bad of [null,[],1,'x',{unknown:1},{rope:0},{rope:1.5},{rope:-2},{rope:1000},{rope:'1'},{['__proto__']:1}])
      assert.throws(()=>readRed({...h,[field]:bad}),/рюкзак/)
  }
  assert.throws(()=>readRed({...h,granted:{rope:1}}),/рюкзак/)
  const solo=createFromTemplate({method:'street',role:'solo',rolls:[1]})
  assert.throws(()=>readRed({...solo,granted:{link:1}}),/рюкзак/)
})
