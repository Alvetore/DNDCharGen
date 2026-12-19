import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {items} from '../red-market.js'
import {updateHousing} from '../red-housing.js'
import {pets,petBill,payPets,petStatus,petSave} from '../red-pets.js'
import {petView,changePet} from '../red-pet-views.js'

function setup(...ids){
  const h={...createRed(),money:100000}
  for(const id of ids)assert.equal(changePurchase(h,id,1),'')
  return h
}
const roundTrip=h=>readRed(JSON.parse(JSON.stringify(h)))
function act(h,value,fields={},dice=[]){
  let out=''
  const panel={querySelectorAll:()=>[],querySelector:selector=>{
    const v=fields[selector.split('"')[1]]
    assert.notEqual(v,undefined,selector)
    return {checked:v===true,valueAsNumber:Number(v),value:String(v)}
  }}
  changePet(h,calculateRed(h),{dataset:{value},closest:()=>panel},{
    askDice:(_,groups,resolve)=>resolve(sides=>{
      const face=dice.shift()
      assert.ok(face>=1&&face<=sides)
      return face
    },true),
    rollRedCheck:check=>check.onResult({total:dice.shift()}),
    done:msg=>out=msg,show:(label,body)=>out=body
  })
  assert.equal(dice.length,0)
  return out
}

test('RED pets have separate stat blocks, expenses and no monthly charge until confirmed',()=>{
  const h=setup(...Object.keys(pets))
  assert.equal(h.pets.length,8)
  assert.equal(h.money,62000)
  assert.deepEqual(petBill(h),{total:8400,due:8400,beds:5})
  assert.deepEqual(roundTrip(h).pets,h.pets)
  assert.equal(payPets(h,0),'')
  assert.equal(h.money,61700)
  assert.ok(payPets(h,0))
  assert.equal(petBill(h).due,8100)
  assert.equal(payPets(h),'')
  assert.equal(h.money,53600)
  assert.ok(payPets(h))
  assert.equal(updateHousing(h,calculateRed(h),'next'),'')
  assert.equal(petBill(h).due,8400)
  h.money=8399
  const before=structuredClone(h)
  assert.ok(payPets(h))
  assert.deepEqual(h,before)
  assert.deepEqual(roundTrip(h).pets,h.pets)
})
test('RED pet purchase cancels untouched copies only, removal requires confirmation and gives no cash',()=>{
  const h=setup('petRat','petRat')
  h.pets[1].name='Фред'
  assert.equal(changePurchase(h,'petRat',-1),'')
  assert.equal(h.pets[0].name,'Фред')
  assert.ok(changePurchase(h,'petRat',-1))
  assert.equal(h.money,99000)
  act(h,'remove:0',{confirm:false})
  assert.equal(h.kit.petRat,1)
  act(h,'remove:0',{confirm:true})
  assert.equal(h.kit.petRat,undefined)
  assert.equal(h.money,99000)
  assert.equal(roundTrip(h).pets.length,0)
  h.money=500
  assert.ok(changePurchase(h,'petRat',1))
  assert.equal(h.pets.length,0)
})
test('RED pet refunds preserve every played copy and its gear after importing a sheet',()=>{
  const h=setup('petTurtle','petTurtle','petTurtle','petTurtle','petTurtle')
  payPets(h,0)
  act(h,'shell:1')
  act(h,'install:2',{mod:'Трекер',slots:1,dc:13})
  act(h,'hit:3',{zone:'body',kind:'normal',amount:12})
  const imported=roundTrip(h)
  assert.equal(changePurchase(imported,'petTurtle',-1),'')
  assert.deepEqual(imported.pets,h.pets.slice(0,4))
  const before=structuredClone(imported)
  assert.ok(changePurchase(imported,'petTurtle',-1))
  assert.deepEqual(imported,before)
  assert.equal(changePurchase(imported,'petTurtle',1),'')
  assert.deepEqual(imported.pets,h.pets)
})
test('RED pet import verifies purchases, status, model fields and implant limits',()=>{
  const old=createRed()
  delete old.pets
  assert.deepEqual(readRed(old).pets,[])
  const h=setup('petBoa','petTurtle')
  const mod={name:'Контейнер',slots:0,ready:true,dc:13}
  for(const pets of [null,{},[],[null,null],[h.pets[0],h.pets[0]],...[
    {id:'constructor'},{id:'petRat'},{id:['petBoa']},{paid:2},{hp:-1},{hp:41},{head:13},{name:null},{trusted:0},
    {rested:null},{notes:[]},{saves:1},{dead:true},{load:'Пусто',doses:6},{doses:2},{mods:[mod,mod]},
    {mods:[{...mod,slots:2},{...mod,slots:2}]},{mods:[{...mod,ready:1}]},{mods:[{...mod,dc:0}]}
  ].map(fields=>[{...h.pets[0],...fields},h.pets[1]])]){
    assert.throws(()=>readRed({...h,pets}),/Cyberpunk RED/)
  }
  h.pets[0].hidden=true
  assert.equal(roundTrip(h).pets[0].hidden,undefined)
  delete h.pets[1].used
  assert.throws(()=>readRed(h),/Cyberpunk RED/)
})
test('RED pet obedience depends on skill base, monthly upkeep, rest and trust',()=>{
  const h=setup('petRabbit'),p=h.pets[0],d={bases:{'Обращение с животными':9}}
  const status=()=>petStatus(h,d,p)
  assert.equal(status().reasons.length,2)
  payPets(h)
  assert.equal(status().reasons.length,1)
  d.bases['Обращение с животными']=10
  assert.equal(status().reasons.length,0)
  p.trusted=false;p.rested=false
  assert.equal(status().reasons.length,2)
})
test('RED pet implants occupy extra slots and require training above the installation DV',()=>{
  const h=setup('petNewt'),p=h.pets[0]
  const mod={mod:'Трекер',slots:1,dc:13}
  act(h,'install:0',mod)
  act(h,'install:0',mod)
  act(h,'install:0',{...mod,slots:0})
  act(h,'install:0',{...mod,slots:0})
  assert.equal(p.mods.length,2)
  act(h,'train:0:0',{},[13])
  assert.equal(p.mods[0].ready,false)
  act(h,'train:0:0',{},[14])
  assert.equal(p.mods[0].ready,true)
  assert.equal(petStatus(h,calculateRed(h),p).training,true)
  act(h,'detach:0:1')
  assert.equal(petStatus(h,calculateRed(h),p).training,false)
  assert.deepEqual(roundTrip(h).pets,h.pets)
})
test('RED pet attacks use the printed combat number, their own wound penalties and critical dice',()=>{
  const h=setup('petOcelot','petBear','petWolf','petNewt')
  h.damage=20
  h.pets[0].hp=19
  assert.match(act(h,'attack:0:0',{},[10,3]),/<b>19<\/b>/)
  assert.match(act(h,'roll:0',{skill:0},[1,6]),/<b>9<\/b>/)
  h.pets[1].hp=27
  assert.match(act(h,'attack:1:0',{},[4]),/<b>20<\/b>/)
  act(h,'strike:1',{},[5])
  assert.equal(h.pets[1].hp,22)
  act(h,'strike:1',{},[6])
  assert.equal(h.pets[1].hp,22)
  h.tarot.enabled=true
  assert.match(act(h,'grapple:2',{},[6,6,6,2,2]),/redTarotHit/)
  assert.doesNotMatch(act(h,'damage:3:0',{},[6,6,6]),/redTarotHit/)
  act(h,'attack:3:0',{},[4])
  assert.equal(h.pets[3].cooling,true)
  act(h,'attack:3:0')
  act(h,'cooled:3')
  assert.equal(h.pets[3].cooling,false)
})
test('RED turtle shell, matrix, direct damage and death checks have separate state',()=>{
  const h=setup('petTurtle','petRabbit'),[p,r]=h.pets
  act(h,'shell:0')
  act(h,'hit:0',{zone:'body',kind:'piercing',amount:13})
  assert.equal(p.hp,13)
  assert.equal(petStatus(h,calculateRed(h),p).head,9)
  act(h,'matrix:0')
  assert.equal(p.body,11)
  assert.equal(p.used,true)
  act(h,'shell:0')
  assert.equal(petStatus(h,calculateRed(h),p).head,0)
  act(h,'hit:1',{zone:'head',kind:'melee',amount:11})
  assert.equal(r.hp,0)
  assert.equal(r.head,10)
  assert.equal(petSave(r,3).dead,false)
  assert.equal(petSave(r,4).dead,true)
  assert.equal(petSave(r,1),undefined)
  assert.deepEqual(petBill(h),{total:600,due:600,beds:0})
  assert.ok(payPets(h,1))
  assert.equal(payPets(h),'')
  assert.equal(h.money,96400)
  assert.doesNotMatch(petView(h,calculateRed(h)),/data-value="pay:1"/)
  assert.deepEqual(roundTrip(h).pets,h.pets)
})
test('RED pet sheet escapes player notes and prints records without controls',()=>{
  const h=setup('petBoa'),p=h.pets[0]
  act(h,'edit:0',{name:'<b>Удав</b>',notes:'</textarea><img src=x>',hp:20,head:11,body:12,trusted:true,rested:true,load:'Пример',doses:5})
  act(h,'inject:0')
  assert.equal(p.doses,4)
  assert.deepEqual(roundTrip(h).pets,h.pets)
  for(const print of [true,false]){
    const html=petView(h,calculateRed(h),print)
    assert.match(html,/&lt;b&gt;Удав/)
    assert.doesNotMatch(html,/<img src=/)
    assert.equal(html.includes('data-action="redPet"'),!print)
    if(print)assert.doesNotMatch(html,/<input|<button|<select|<textarea/)
  }
})
test('RED pet chapter implants use ordinary slot and armor checks independently of pets',()=>{
  const h=setup()
  assert.equal(items.get('chipCache.eyeL').slots,3)
  assert.equal(items.get('strobeLamp.armL').slots,2)
  assert.ok(changePurchase(h,'traumaMatrix',1))
  assert.equal(changePurchase(h,'weaving',1),'')
  assert.equal(changePurchase(h,'traumaMatrix',1),'')
  assert.ok(changePurchase(h,'weaving',-1))
  h.wear.skinHead=2;h.wear.skinBody=1
  act(h,'restore')
  assert.equal(h.wear.skinHead+h.wear.skinBody,0)
  assert.deepEqual(roundTrip(h).pets,[])
})
