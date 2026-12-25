import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {garageModel,garageModels,privateVehicles,changeFleet,readFleet} from '../red-fleet.js'
import {addVehicle,editVehicle,removeVehicle,tuneVehicle,removeTuning,importVehicle} from '../red-garage.js'
import {legacyModels} from '../red-garage-data.js'
import {changePurchase} from '../red-gear.js'
import {chaseSources,newDriver} from '../red-chase.js'
import {pdfValues} from '../red-pdf-values.js'
import {garageView} from '../red-garage-views.js'
import {privateFleetView} from '../red-fleet-views.js'

const hero=()=>({...createRed(),money:100000})
const restore=h=>readRed(JSON.parse(JSON.stringify(h)))
const act=(h,value)=>changeFleet(h,{dataset:{value}})
const spec={name:'Молния',model:'Т-3',type:'auto',hp:50,armor:8,price:2000,seats:2,speed:25,km:180,rank:0}
const legacy={catalogId:'veh-ground-3',name:'Ракета',model:'Автомобиль',sdpCurrent:45,sdpMax:50,armorSp:0,
  speedCombat:'20 СКО',speedNarrative:'161 Км/ч',seats:4,costEb:30000,notes:'Подарок от семьи.'}

test('RED garage covers every old catalog ID, uses local prices and preserves one instance per vehicle',()=>{
  const h=hero()
  assert.equal(Object.keys(garageModels).length,59)
  assert.deepEqual(new Set(Object.values(legacyModels)),new Set(Object.keys(garageModels)))
  assert.equal(garageModel('bcVolkov').hp,70)
  assert.equal(garageModel('bcDayton').price,43000)
  assert.equal(garageModel('bcJetBoy').km,48)
  assert.equal(garageModel('yacht').price,200000)
  for(const id of Object.keys(garageModels)){
    const model=garageModel(id)
    assert.ok(model.name&&model.tip&&model.price>0,id)
    assert.equal(addVehicle(h,id),'',id)
  }
  assert.equal(h.money,100000)
  assert.equal(privateVehicles(h).length,59)
  assert.deepEqual(restore(h),h)
  assert.doesNotMatch(garageView(h,calculateRed(h)),/NaN|undefined|Infinity/)
})

test('RED garage pays once, keeps duplicates independent and refuses to sell free entries',()=>{
  const h=hero(),before=structuredClone(h)
  assert.ok(addVehicle(h,'yacht',true))
  assert.ok(addVehicle(h,'constructor'))
  assert.deepEqual(h,before)
  assert.equal(addVehicle(h,'car',true),'')
  assert.equal(addVehicle(h,'car'),'')
  assert.equal(act(h,'minus5:g1'),'')
  assert.equal(act(h,'minus1:g1'),'')
  assert.equal(tuneVehicle(h,'g2','heavy',true),'')
  assert.equal(h.money,69000)
  assert.deepEqual(privateVehicles(restore(h)).map(v=>[v.num,v.current,v.hp]),[['g1',44,50],['g2',70,70]])
  assert.equal(act(h,'plus5:g1'),'')
  assert.equal(act(h,'full:g1'),'')
  assert.equal(privateVehicles(h)[0].current,50)
  assert.equal(removeVehicle(h,'g1'),'')
  assert.equal(privateVehicles(h)[0].num,'g2')
  assert.equal(removeVehicle(h,'g2'),'')
  assert.equal(h.fleet.garage,undefined)
  assert.equal(h.money,69000)
})

test('RED garage and market share purchased vehicles, tuning, damage and return checks',()=>{
  for(const id of ['bcVolkov','metrocar','bicycle']){
    const h=hero(),num=id+'.1'
    assert.equal(addVehicle(h,id,true),'')
    assert.equal(h.money,100000-garageModel(id).price)
    assert.equal(h.kit[id],1)
    assert.ok(removeVehicle(h,num))
    assert.equal(act(h,'minus1:'+num),'')
    assert.ok(changePurchase(h,id,-1))
    assert.equal(act(h,'plus1:'+num),'')
    if(id==='bicycle')assert.ok(tuneVehicle(h,num,'nos'))
    else{
      assert.equal(tuneVehicle(h,num,'nos'),'')
      assert.ok(changePurchase(h,id,-1))
      assert.deepEqual(restore(h),h)
      assert.equal(removeTuning(h,num,0),'')
    }
    assert.equal(changePurchase(h,id,-1),'')
    assert.deepEqual(restore(h),hero())
  }
})

test('RED mixed personal garage uses distinct numbers on the sheet, in a pursuit and in the PDF',()=>{
  const h=hero()
  addVehicle(h,'bcVolkov')
  addVehicle(h,'bcVolkov',true)
  act(h,'minus5:g1')
  const d=calculateRed(h)
  assert.deepEqual(privateVehicles(h).map(v=>[v.ordinal,v.current]),[[1,70],[2,65]])
  assert.match(garageView(h,d),/№2 · Кавказ/)
  assert.match(chaseSources(h,d)[1].name,/Личный №2 · Кавказ/)
  assert.match(pdfValues(h).values['Название_транспорта (лист 2)'],/Личный №2 · Кавказ/)
})

test('RED garage checks chassis dependencies, budget, state and Moto constraints on personal tuning',()=>{
  const h=hero()
  addVehicle(h,'car')
  assert.ok(tuneVehicle(h,'g1','rocket'))
  assert.equal(tuneVehicle(h,'g1','heavy',true),'')
  assert.ok(tuneVehicle(h,'g1','heavy'))
  assert.equal(tuneVehicle(h,'g1','rocket',true),'')
  assert.equal(h.money,94000)
  assert.ok(removeTuning(h,'g1',0))
  assert.equal(removeTuning(h,'g1',1),'')
  for(let i=0;i<15;i++)act(h,'minus5:g1')
  assert.equal(privateVehicles(h)[0].current,0)
  assert.ok(removeTuning(h,'g1',0))
  act(h,'full:g1')
  assert.equal(removeTuning(h,'g1',0),'')
  assert.equal(h.money,94000)
  h.role='nomad'
  assert.ok(tuneVehicle(h,'g1','armor'))
  h.rank=10
  h.money=999
  const before=structuredClone(h)
  assert.ok(tuneVehicle(h,'g1','armor',true))
  assert.deepEqual(h,before)
  h.money=1000
  assert.equal(tuneVehicle(h,'g1','armor',true),'')
  assert.equal(h.money,0)
  assert.equal(privateVehicles(restore(h))[0].sp,13)
})

test('RED custom vehicles validate edits, keep notes and integrate with pursuits, print and PDF',()=>{
  const h=hero()
  assert.ok(addVehicle(h,'custom',true,{...spec,name:' '}))
  assert.ok(addVehicle(h,'custom',true,{...spec,price:100001}))
  assert.equal(addVehicle(h,'custom',true,spec),'')
  assert.equal(h.money,98000)
  act(h,'minus5:g1')
  const label='<img src=x>'+'А'.repeat(90),notes='</p><script>1</script>'
  assert.ok(editVehicle(h,'g1',{label,notes,spec:{...spec,hp:3}}))
  assert.equal(editVehicle(h,'g1',{label,notes,spec:{...spec,seats:'2 + экипаж'}}),'')
  assert.equal(tuneVehicle(h,'g1',{text:'<turbo>'}),'')
  const d=calculateRed(h),[source]=chaseSources(h,d)
  assert.deepEqual([source.skill,source.speed,source.hp,source.name.length],['Вождение',20,45,60])
  h.chase.rows.push(newDriver(source,0,true))
  assert.deepEqual(restore(h),h)
  const {pages,values}=pdfValues(h)
  assert.equal(pages.transport,1)
  assert.equal(values.ПСП_1,45)
  assert.match(values.Тип_транспорта,/Т-3.*<turbo>/)
  for(const html of [garageView(h,d),privateFleetView(h,d,'print')]){
    assert.doesNotMatch(html,/<script>|<img src=x>|<turbo>|undefined|NaN/)
    assert.match(html,/&lt;turbo&gt;/)
  }
})

test('RED garage rejects invalid save data and references before rendering',()=>{
  const entry={id:'car',no:1,damage:0,wear:0},read=(...garage)=>readFleet({slots:[],active:0,garage})
  for(const variant of [{id:'__proto__'},{no:0},{no:'1'},{damage:51},{wear:1},{mods:{heavy:1}},
    {racing:true},{tuning:['rocket']},{tuning:['heavy','heavy']},{tuning:[{text:' '}]},{tuning:['__proto__']},
    {id:'custom'},{spec:{...spec,type:'air'}},{spec:{...spec,price:-1}},{spec:{...spec,speed:NaN}}]){
    assert.throws(()=>read({...entry,...variant}),/Cyberpunk RED/)
  }
  assert.throws(()=>read(entry,entry),/Cyberpunk RED/)
  assert.throws(()=>readFleet({slots:[],active:0,owned:{'metrocar.1':{damage:0,wear:0}}}),/Cyberpunk RED/)
})

test('RED imported factory values gain old text-only upgrades once and keep previous damage',()=>{
  const h=hero(),upgrades=['Heavy Chassis','Модуль сидений','Armored Chassis','Самодельный багажник']
  assert.equal(importVehicle(h,{...legacy,upgrades}),'')
  assert.equal(importVehicle(h,{...legacy,sdpMax:70,sdpCurrent:65,seats:6,armorSp:13,upgrades}),'')
  for(const v of privateVehicles(restore(h))){
    assert.deepEqual([v.hp,v.current,v.sp,v.seats,v.notes],[70,65,13,6,legacy.notes])
    assert.deepEqual(v.tuning,['heavy','seats','armor',{text:'Самодельный багажник'}])
    for(let i=0;i<3;i++)assert.equal(removeTuning(h,v.num,0),'')
  }
  for(const v of privateVehicles(h))assert.deepEqual([v.hp,v.current,v.sp,v.seats],[50,45,0,4])
  assert.equal(h.money,100000)
})

test('RED imported catalog vehicles retain their factory controls and restrictions',()=>{
  const h=hero()
  for(const catalogId of ['veh-ground-14','veh-air-9','veh-ground-29','veh-bike-1']){
    assert.equal(importVehicle(h,{...legacy,catalogId}),'')
  }
  assert.equal(act(h,'race:g1'),'')
  assert.equal(act(h,'fold:g2'),'')
  assert.ok(tuneVehicle(h,'g3','heavy'))
  const [bike,gyro,,cycle]=privateVehicles(restore(h))
  assert.deepEqual([bike.speed,bike.sp,bike.mods.glass,gyro.folded,cycle.speed,cycle.km],[60,13,2,true,10,32])
})
