import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {bodies} from '../red-fbc-data.js'
import {bodyPrice,transfer,fitPacked,repairBody,feedBio,clampReserve} from '../red-fbc.js'
import {equipment,changePurchase,takeHit,repairArmor} from '../red-gear.js'
import {addInjury,injuryScale,endDay,deathSave} from '../red-trauma.js'
import {restoreHumanity} from '../red-therapy.js'
import {updateHousing,hasMaintenance} from '../red-housing.js'
import {loadInjector} from '../red-street.js'
import {deckAction} from '../red-net.js'

const hero=()=>({...createRed(),money:500000})
const buy=(h,...keys)=>{
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
const enter=(h,id,bio)=>assert.equal(transfer(h,id,bio),'',id)
const bill=(h,op,value)=>assert.equal(updateHousing(h,calculateRed(h),op,value),'',op)
const roundtrip=h=>{
  const result=readRed(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(result,h)
  return result
}
function blocked(h,operation){
  const before=structuredClone(h)
  assert.ok(operation())
  assert.deepEqual(h,before)
}

test('RED all thirteen conversions charge the biosystem once and activate the actual chassis kit',()=>{
  let h=hero()
  const original=structuredClone(h.stats)
  const ids=Object.keys(bodies)
  assert.equal(ids.length,13)
  let money=h.money,loss=0
  for(const [index,id] of ids.entries()){
    const b=bodies[id],price=b.price+(index===0?10000:0)
    assert.equal(bodyPrice(h,id),price)
    enter(h,id)
    money-=price
    loss+=b.loss+(index===0?14:0)
    assert.equal(h.money,money)
    assert.deepEqual(h.stats,original)
    assert.deepEqual(h.kit,b.kit,id)
    assert.equal(h.fbc.model,id)
    assert.equal(h.fbc.bio,14)
    assert.equal(Object.keys(h.fbc.reserve).length,index)
    assert.equal(h.fbc.reserve[id],undefined)
    const d=calculateRed(h)
    assert.equal(d.gear.problem,'')
    assert.equal(d.gear.body,b.body)
    assert.equal(d.effective.ТЕЛО,b.body)
    assert.equal(d.hp,10+5*Math.ceil((original.ВОЛЯ+b.body)/2))
    assert.equal(d.current,d.hp)
    assert.equal(d.humanity,60-loss)
    assert.equal(d.gear.limitLoss,4+b.limitLoss)
    assert.equal(d.gear.cashCost,0)
    assert.equal(d.gear.capacity.internal,14)
    assert.equal(d.gear.capacity.external,14)
    assert.equal(d.gear.capacity.armL,8)
    assert.equal(d.gear.capacity.neural,10)
    for(const key of Object.keys(b.kit))blocked(h,()=>changePurchase(h,key,-1))
    h=roundtrip(h)
  }
  for(const id of ids.reverse().slice(1)){
    assert.equal(bodyPrice(h,id),0)
    enter(h,id)
    assert.equal(h.money,money)
    assert.equal(calculateRed(h).humanity,60-loss)
    assert.deepEqual(h.kit,bodies[id].kit)
  }
  roundtrip(h)
})

test('RED therapy follows the current body, and a familiar chassis only clamps humanity to its own maximum',()=>{
  const h=hero()
  h.stats.ЭМП=8
  enter(h,'enforcer',18)
  assert.equal(h.money,500000-10000-16800)
  assert.equal(calculateRed(h).humanity,80-18-53)
  assert.equal(restoreHumanity(h,equipment(h),24),24)
  assert.equal(restoreHumanity(h,equipment(h),24),17)
  assert.equal(calculateRed(h).humanity,50)
  enter(h,'alpha')
  assert.equal(calculateRed(h).humanity,29)
  assert.equal(restoreHumanity(h,equipment(h),24),24)
  assert.equal(restoreHumanity(h,equipment(h),24),19)
  assert.equal(calculateRed(h).humanity,72)
  const money=h.money
  enter(h,'enforcer')
  assert.equal(h.money,money)
  assert.equal(h.fbc.bio,18)
  assert.equal(calculateRed(h).humanity,50)
  assert.equal(restoreHumanity(h,equipment(h),24),0)
  enter(h,'alpha')
  assert.equal(calculateRed(h).humanity,50)
  roundtrip(h)
})

test('RED discarded organic implants are packed and refitted without a second payment or second loss',()=>{
  const h=hero()
  buy(h,'agent','link','kerenzikov','monitor','arm.armL','knuckles.armL')
  const before=calculateRed(h).humanity
  h.damage=31
  assert.equal(addInjury(h,calculateRed(h),'body.4',false),'')
  enter(h,'alpha',18)
  assert.equal(h.damage,0)
  assert.deepEqual(h.trauma.wounds,{})
  assert.equal(h.kit.agent,1)
  assert.equal(h.kit.kerenzikov,undefined)
  assert.deepEqual(h.fbc.packed,{link:1,kerenzikov:1,monitor:1,'arm.armL':1,'knuckles.armL':1})
  const cash=h.money
  for(const key of ['link','arm.armL','agent','unknown'])blocked(h,()=>fitPacked(h,key))
  for(const key of ['kerenzikov','monitor','knuckles.armL']){
    assert.equal(fitPacked(h,key),'')
    assert.equal(h.kit[key],1)
    assert.equal(h.fbc.packed[key],undefined)
    assert.equal(h.money,cash)
    assert.equal(calculateRed(h).humanity,before-18-21)
    blocked(h,()=>fitPacked(h,key))
  }
  enter(h,'gemini')
  assert.equal(h.kit.kerenzikov,undefined)
  assert.equal(h.fbc.reserve.alpha.kit.kerenzikov,1)
  assert.equal(h.kit.agent,1)
  enter(h,'alpha')
  assert.equal(h.kit.kerenzikov,1)
  assert.equal(h.kit['knuckles.armL'],1)
  assert.equal(calculateRed(h).humanity,before-18-21-14)
  roundtrip(h)
})

test('RED conversion rejects insufficient funds, unknown shells, unavailable implants and unsafe transfers atomically',()=>{
  const h=hero()
  for(const key of ['constructor','__proto__','',null])blocked(h,()=>transfer(h,key))
  for(const bio of [3,25,4.5,'14',NaN])blocked(h,()=>transfer(h,'alpha',bio))
  for(const key of ['hydraulics.max','empCoat','brimstone','gemini','fbcSuit'])blocked(h,()=>changePurchase(h,key,1))
  h.money=19899
  blocked(h,()=>transfer(h,'alpha'))
  h.money++
  enter(h,'alpha',4)
  assert.equal(h.money,0)
  assert.equal(calculateRed(h).humanity,35)
  blocked(h,()=>transfer(h,'alpha'))
  blocked(h,()=>transfer(h,'gemini'))
  h.money=100000
  buy(h,'autoInjector','monitor','timeWarp')
  assert.equal(loadInjector(h,'timeWarp','initiative'),'')
  blocked(h,()=>transfer(h,'gemini'))
  const online=hero()
  online.role='netrunner'
  buy(online,'link','plugs','deck.normal')
  assert.equal(deckAction(online,'enter'),'')
  blocked(online,()=>transfer(online,'alpha'))
  const dead=hero()
  dead.trauma.failed=true
  blocked(dead,()=>transfer(dead,'alpha'))
  roundtrip(h)
})

test('RED removing a refitted implant returns it to storage, with no duplicate payment or loss',()=>{
  const h=hero()
  buy(h,'link','kerenzikov')
  enter(h,'alpha')
  const cash=h.money,before=calculateRed(h).humanity
  for(let i=0;i<2;i++){
    assert.equal(fitPacked(h,'kerenzikov'),'')
    assert.equal(changePurchase(h,'kerenzikov',-1),'')
    assert.equal(h.fbc.packed.kerenzikov,1)
    assert.equal(h.money,cash)
    assert.equal(calculateRed(h).humanity,before)
  }
  const wrong=structuredClone(h)
  wrong.fbc.refitted.link=1
  assert.throws(()=>readRed(wrong))
  roundtrip(h)
})

test('RED lowering WILL keeps stored damage within the new maximum on reload',()=>{
  const h=hero()
  h.stats.ВОЛЯ=8
  enter(h,'dragoon')
  h.damage=calculateRed(h).hp
  enter(h,'alpha')
  h.stats.ВОЛЯ=2
  clampReserve(h)
  const loaded=roundtrip(h)
  enter(loaded,'dragoon')
  assert.equal(loaded.damage,55)
  assert.equal(calculateRed(loaded).current,0)
})

test('RED stores shell damage, trauma, plate state and expended EMP coatings independently of carried gear',()=>{
  let h=hero()
  buy(h,'denseShield')
  enter(h,'alpha')
  assert.equal(takeHit(h,'head',15,'normal').damage,4)
  assert.equal(h.wear.skinHead,1)
  assert.equal(addInjury(h,calculateRed(h),'body.8'),'')
  assert.equal(h.damage,9)
  takeHit(h,'shield',3,'normal')
  enter(h,'dragoon')
  assert.equal(h.damage+h.wear.skinHead,0)
  assert.deepEqual(h.trauma.wounds,{})
  assert.equal(h.wear.shield,3)
  assert.equal(takeHit(h,'body',19,'normal').damage,4)
  assert.equal(h.wear.plateBody,1)
  assert.equal(equipment(h).sp.body,14)
  h.platesOff=true
  h.fbc.spent=2
  assert.equal(equipment(h).sp.body,0)
  assert.equal(equipment(h).armorPenalty,0)
  assert.equal(takeHit(h,'body',7,'normal').damage,7)
  assert.equal(h.wear.plateBody,1)
  enter(h,'alpha')
  assert.equal(h.damage,9)
  assert.equal(h.wear.skinHead,1)
  assert.equal(h.trauma.wounds['body.8'],false)
  assert.equal(h.platesOff,false)
  assert.equal(h.fbc.spent,0)
  h=roundtrip(h)
  enter(h,'dragoon')
  assert.equal(h.damage,11)
  assert.equal(h.platesOff,true)
  assert.equal(h.fbc.spent,2)
  assert.equal(h.wear.plateBody,1)
  assert.equal(h.wear.shield,3)
  h.platesOff=false
  repairArmor(h,'plateBody')
  assert.equal(equipment(h).sp.body,15)
  roundtrip(h)
})

test('RED chassis blocks specified injuries and wound penalties without preventing death saves',()=>{
  const h=hero()
  enter(h,'alpha')
  for(const key of ['body.4','body.9','body.10','head.5','head.6','head.8','head.9','head.11','head.12']){
    const zone=key.split('.')[0]
    h.trauma.pending[zone]=1
    assert.equal(injuryScale(h,key),0,key)
    assert.equal(addInjury(h,calculateRed(h),key),'')
    assert.equal(h.trauma.pending[zone],0)
    assert.equal(h.damage,0)
    assert.deepEqual(h.trauma.wounds,{})
  }
  assert.equal(injuryScale(h,'body.6'),1)
  assert.equal(addInjury(h,calculateRed(h),'head.3'),'')
  assert.equal(h.damage,5)
  h.damage=48
  assert.equal(calculateRed(h).woundPenalty,0)
  assert.equal(calculateRed(h).penalty,2)
  enter(h,'dragoon')
  assert.equal(injuryScale(h,'body.6'),0)
  assert.equal(injuryScale(h,'body.8'),0)
  takeHit(h,'body',100,'direct')
  const d=calculateRed(h)
  assert.equal(d.current,0)
  assert.equal(d.woundPenalty,0)
  assert.equal(d.effective.СКО,4)
  assert.equal(deathSave(h,d,9).failed,false)
  assert.equal(deathSave(h,calculateRed(h),10).failed,true)
  blocked(h,()=>transfer(h,'alpha'))
  roundtrip(h)
})

test('RED implanted and external Omega differ on HP, death saves, plugs and armor prerequisites',()=>{
  const h=hero()
  buy(h,'link','plugs','plugs')
  blocked(h,()=>changePurchase(h,'exoOmega',1))
  buy(h,'plugs','exoOmega')
  const external=calculateRed(h)
  assert.equal(external.effective.ТЕЛО,16)
  assert.equal(external.gear.body,6)
  assert.equal(external.hp,40)
  blocked(h,()=>changePurchase(h,'plugs',-1))
  blocked(h,()=>changePurchase(h,'dragoonMetal',1))
  assert.equal(changePurchase(h,'exoOmega',-1),'')
  buy(h,'muscle','muscle')
  blocked(h,()=>changePurchase(h,'omega',1))
  const previous=equipment(h).limitLoss
  buy(h,'muscle','omega')
  assert.equal(equipment(h).limitLoss,previous+2+8)
  assert.equal(calculateRed(h).gear.body,16)
  assert.equal(calculateRed(h).hp,65)
  buy(h,'dragoonMetal')
  assert.equal(equipment(h).sp.head,18)
  blocked(h,()=>changePurchase(h,'dragoonArmor',1))
  blocked(h,()=>changePurchase(h,'omega',-1))
  blocked(h,()=>changePurchase(h,'muscle',-1))
  roundtrip(h)
})

test('RED hydraulic floors are applied before armor and injury penalties, expire on transfer and persist per shell',()=>{
  const h=hero()
  h.stats.РЕФ=2
  h.stats.ЛВК=4
  h.stats.СКО=5
  const physical=()=>{
    const {РЕФ,ЛВК,СКО}=calculateRed(h).effective
    return [РЕФ,ЛВК,СКО]
  }
  enter(h,'alpha')
  buy(h,'hydraulics.max','dragoonMetal')
  assert.deepEqual(physical(),[5,5,5])
  assert.equal(addInjury(h,calculateRed(h),'body.8'),'')
  assert.deepEqual(physical(),[5,5,1])
  h.platesOff=true
  assert.deepEqual(physical(),[8,8,4])
  enter(h,'gemini')
  assert.deepEqual(physical(),[2,4,5])
  enter(h,'alpha')
  assert.deepEqual(physical(),[8,8,4])
  roundtrip(h)
})

test('RED paid maintenance gates natural recovery and four-hour repairs, with a tie restoring only half HP',()=>{
  let h=hero()
  enter(h,'alpha')
  const hp=calculateRed(h).hp
  h.damage=hp-1
  h.trauma.stable=true
  assert.equal(hasMaintenance(h),false)
  assert.equal(endDay(h,calculateRed(h),true),0)
  assert.equal(repairBody(h,16),undefined)
  bill(h,'lifestyle','good')
  assert.equal(hasMaintenance(h),false)
  bill(h,'next')
  assert.equal(h.fbc.missed,1)
  bill(h,'pay')
  assert.equal(h.fbc.missed,0)
  assert.equal(hasMaintenance(h),true)
  assert.equal(repairBody(h,15),hp-1-Math.floor(hp/2))
  assert.equal(h.damage,Math.floor(hp/2))
  assert.equal(endDay(h,calculateRed(h),true),12)
  const injury=h.damage
  assert.equal(repairBody(h,3),0)
  assert.equal(h.damage,injury)
  assert.equal(repairBody(h,16),injury)
  assert.equal(h.damage,0)
  assert.equal(h.trauma.stable,false)
  enter(h,'samson')
  h.damage=17
  enter(h,'alpha')
  assert.equal(h.damage,0)
  h=roundtrip(h)
  enter(h,'samson')
  assert.equal(h.damage,17)
  assert.equal(repairBody(h,18),17)
  roundtrip(h)
})

test('RED biopod nutrition follows months and ignores uncomfortable sleep but not missed nights',()=>{
  const h=hero()
  bill(h,'tired',true)
  assert.equal(calculateRed(h).sleep,2)
  enter(h,'alpha')
  assert.equal(calculateRed(h).sleep,0)
  blocked(h,()=>updateHousing(h,calculateRed(h),'tired',true))
  bill(h,'short')
  assert.equal(calculateRed(h).sleep,2)
  bill(h,'rest')
  bill(h,'next')
  assert.equal(h.fbc.missed,1)
  assert.equal(calculateRed(h).penalty,2)
  h.money=99
  blocked(h,()=>feedBio(h))
  h.money=100000
  assert.equal(feedBio(h),'')
  assert.equal(h.money,99900)
  assert.equal(calculateRed(h).penalty,0)
  blocked(h,()=>feedBio(h))
  bill(h,'pay')
  enter(h,'samson')
  assert.equal(h.fbc.fed,true)
  bill(h,'next')
  assert.equal(h.fbc.fed,false)
  assert.equal(h.fbc.missed,0)
  bill(h,'pay')
  bill(h,'next')
  bill(h,'pay')
  bill(h,'next')
  assert.equal(h.fbc.missed,2)
  blocked(h,()=>feedBio(h))
  blocked(h,()=>transfer(h,'alpha'))
  bill(h,'lifestyle','good')
  bill(h,'pay')
  assert.equal(h.fbc.missed,2)
  assert.equal(hasMaintenance(h),false)
  h.damage=12
  h.trauma.stable=true
  assert.equal(repairBody(h,16),undefined)
  assert.equal(endDay(h,calculateRed(h),true),0)
  assert.equal(h.damage,12)
  blocked(h,()=>updateHousing(h,calculateRed(h),'next'))
  roundtrip(h)
  const exec=hero()
  exec.role='exec'
  enter(exec,'alpha')
  assert.equal(hasMaintenance(exec),true)
  blocked(exec,()=>feedBio(exec))
})

test('RED legacy sheets gain empty conversion fields and malformed active, packed or reserved data cannot be imported',()=>{
  const h=hero(),old=structuredClone(h)
  delete old.fbc
  delete old.platesOff
  delete old.wear.plateBody
  delete old.wear.plateHead
  assert.deepEqual(readRed(old),h)
  enter(h,'dragoon')
  enter(h,'alpha')
  roundtrip(h)
  for(const mutate of [
    file=>file.fbc.model='constructor',file=>file.fbc.bio=25,file=>file.fbc.loss=2,
    file=>file.fbc.spent=1,file=>file.fbc.missed=3,file=>file.fbc.fed=1,
    file=>Object.assign(file.fbc,{fed:true,missed:1}),
    file=>file.fbc.packed={'agent':1},file=>file.fbc.packed={'link':0.5},
    file=>file.fbc.reserve.alpha=file.fbc.reserve.dragoon,file=>file.fbc.reserve.bad={},
    file=>delete file.kit.link,file=>delete file.wear,
    file=>file.platesOff=true,file=>file.wear.plateHead=1,
    (file,s)=>s.damage=66,(file,s)=>s.wear.plateHead=16,(file,s)=>s.spent=3,
    (file,s)=>s.kit.empCoat=1,(file,s)=>s.kit.agent=1,(file,s)=>delete s.kit.cyberSkull,
    (file,s)=>s.trauma.failed='yes',(file,s)=>s.presets={invalid:{}}
  ]){
    const file=structuredClone(h)
    mutate(file,file.fbc.reserve.dragoon)
    assert.throws(()=>readRed(file),/Cyberpunk RED/,String(mutate))
  }
})
