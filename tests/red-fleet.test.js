import test from 'node:test'
import assert from 'node:assert/strict'
import {changeFleet,fleetVehicles,readFleet,vehicles,upgrades} from '../red-fleet.js'
import {fleetView} from '../red-fleet-views.js'
import {createRed,calculateRed,readRed} from '../red.js'

const nomad=(rank=10)=>({...createRed(),role:'nomad',rank})
const choose=(h,num,value)=>changeFleet(h,{dataset:{redFleet:String(num)},value})
const set=(h,num,value)=>assert.equal(choose(h,num,value),'',value)
const list=h=>fleetVehicles(h.fleet,h.rank)
const view=(h,mode)=>fleetView(h,calculateRed(h),mode)
function command(h,value,amount=0,kind='normal'){
  return changeFleet(h,{dataset:{value},closest:()=>({
    querySelector:key=>({value:key==='[name=fleetKind]'?kind:String(amount)})
  })})
}
function blocked(h,num,value){
  const before=structuredClone(h)
  assert.ok(choose(h,num,value),value)
  assert.deepEqual(h,before)
}

test('RED family vehicle choices use the rank at which they were granted',()=>{
  const h=nomad()
  assert.equal(Object.keys(vehicles).length,15)
  assert.equal(Object.keys(upgrades).length,19)
  for(const [key,v] of Object.entries(vehicles)){
    if(v.rank>1)blocked(h,v.rank-1,key)
    set(h,v.rank,key)
    assert.equal(list(h).at(-1).hp,v.hp)
    assert.equal(list(h).at(-1).seats,v.seats)
    set(h,v.rank,'')
  }
  assert.deepEqual(h.fleet,readFleet())
  set(h,1,'car')
  blocked(h,2,'3:seats')
  blocked(h,2,'1:armor')
  set(h,2,'1:heavy')
  set(h,3,'1:seats')
  set(h,4,'bike')
  set(h,5,'1:armor')
  const [car,bike]=list(h)
  assert.deepEqual([car.hp,car.sp,car.seats,car.speed,car.km],[70,13,6,20,161])
  assert.deepEqual([bike.hp,bike.sp,bike.seats,bike.speed,bike.km],[35,0,2,20,161])
  assert.deepEqual(readFleet(JSON.parse(JSON.stringify(h.fleet))),h.fleet)
  blocked(h,2,'1:rocket')
  set(h,6,'1:rocket')
  blocked(h,2,'')
  blocked(h,1,'gyro')
  set(h,7,'1:rocket')
  assert.equal(list(h)[0].mods.rocket,2)
})
test('RED upgrades check size, type, repeated fittings and previous equipment',()=>{
  const h=nomad()
  set(h,1,'bike')
  blocked(h,2,'1:heavy')
  blocked(h,2,'1:spikes')
  set(h,2,'1:seats')
  blocked(h,3,'1:seats')
  set(h,3,'1:glass')
  set(h,4,'1:glass')
  blocked(h,5,'1:glass')
  set(h,5,'1:plugs')
  set(h,6,'1:hover')
  set(h,7,'1:avEngine')
  assert.equal(list(h)[0].mods.glass,2)
  const car=nomad()
  set(car,1,'car')
  blocked(car,2,'1:cabin')
  set(car,2,'1:heavy')
  set(car,5,'1:turret')
  blocked(car,6,'1:turret')
  set(car,6,'1:cabin')
  set(car,7,'1:turret')
  blocked(car,6,'')
  const sea=nomad()
  set(sea,9,'yacht')
  set(sea,10,'9:cabin')
  assert.deepEqual([list(sea)[0].rooms,list(sea)[0].seats],[5,20])
  blocked(sea,10,'9:plugs')
  blocked(sea,10,'9:avEngine')
})
test('RED rank loss hides unavailable choices and restores selection on return, rank 10 activates every vehicle',()=>{
  const h=nomad(7)
  set(h,1,'bike');set(h,5,'heli');set(h,6,'5:heavy');set(h,7,'5:armor')
  set(h,'active','5')
  assert.equal(command(h,'hit:5',21),'')
  assert.ok(command(h,'hit:1',21))
  const original=structuredClone(h.fleet)
  h.rank=4
  assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
  assert.equal(list(h).length,1)
  assert.ok(list(h)[0].active)
  blocked(h,'active','5')
  blocked(h,6,'car')
  assert.doesNotMatch(view(h,'print'),/Вертолёт|Тяжёлое шасси/)
  h.fleet=readFleet(h.fleet)
  h.rank=7
  assert.equal(list(h)[1].current,72)
  assert.equal(list(h)[1].sp,12)
  assert.deepEqual(h.fleet,original)
  h.role='solo'
  assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
  assert.equal(view(h,'play'),'')
  blocked(h,1,'car')
  h.role='nomad'
  h.rank=10
  assert.ok(list(h).every(v=>v.active))
  assert.equal((view(h,'play').match(/name="fleetAmount"/g)||[]).length,2)
  assert.doesNotMatch(view(h,'print'),/<button|<select|<input|undefined|NaN/)
})
test('RED vehicle damage doubles only after SP, family restoration never charges twice',()=>{
  const h=nomad(5)
  set(h,1,'car');set(h,5,'1:armor')
  assert.equal(command(h,'hit:1',13),'')
  assert.equal(list(h)[0].sp,13)
  assert.equal(command(h,'hit:1',16,'weak'),'')
  assert.deepEqual([list(h)[0].sp,list(h)[0].current],[12,44])
  assert.equal(command(h,'hit:1',15,'piercing'),'')
  assert.deepEqual([list(h)[0].sp,list(h)[0].current],[10,41])
  assert.equal(command(h,'armor:1'),'')
  assert.equal(command(h,'hit:1',8,'melee'),'')
  assert.deepEqual([list(h)[0].sp,list(h)[0].current],[10,39])
  assert.equal(command(h,'hit:1',1,'direct'),'')
  assert.equal(command(h,'repair:1',3),'')
  assert.equal(list(h)[0].current,41)
  blocked(h,1,'')
  blocked(h,5,'')
  assert.ok(command(h,'hit:1',-5))
  assert.ok(command(h,'hit:1',1.5))
  assert.equal(command(h,'hit:1',999),'')
  assert.equal(list(h)[0].current,0)
  assert.equal(h.damage,0)
  h.money=499
  assert.ok(command(h,'restore:1'))
  assert.equal(h.money,499)
  h.money=1000
  assert.equal(command(h,'restore:1'),'')
  assert.ok(command(h,'restore:1'))
  assert.equal(h.money,500)
  assert.deepEqual([list(h)[0].sp,list(h)[0].current],[13,50])
})
test('RED fleet import rejects invalid ranks, references, wear, shape and unknown keys',()=>{
  assert.deepEqual(readFleet(),{slots:[],active:0})
  const {fleet,...legacy}=nomad()
  assert.deepEqual(readRed(legacy).fleet,fleet)
  const car={id:'car',damage:0,wear:0}
  const bad=[
    [{...car,id:'supercar'}],[{...car,id:'__proto__'}],[{...car,wear:1}],[{...car,damage:51}],
    [{...car,damage:-1}],[{...car,wear:1.5}],[{...car,mod:'glass'}],[{...car,target:1}],
    [car,{target:1,mod:'armor'}],[car,{target:1,mod:'constructor'}],[car,{target:3,mod:'heavy'}],
    [car,{target:1,mod:'heavy'},{target:1,mod:'heavy'}],Array(11).fill(car)
  ]
  for(const slots of bad)assert.throws(()=>readFleet({slots,active:1}),/Cyberpunk RED/)
  for(const raw of [null,{},[],{slots:[],active:1},{slots:[car],active:0},{slots:[car],active:'1'}]){
    assert.throws(()=>readFleet(raw),/Cyberpunk RED/)
  }
})
