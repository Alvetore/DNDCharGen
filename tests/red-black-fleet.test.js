import test from 'node:test'
import assert from 'node:assert/strict'
import {blackVehicles} from '../red-black-fleet.js'
import {changeFleet,fleetVehicles,privateVehicles,readFleet,fits,upgrades} from '../red-fleet.js'
import {privateFleetView,fleetView} from '../red-fleet-views.js'
import {prepareRedGuide} from '../red-guide.js'
import {findEntries} from '../book.js'
import {items,marketBooks} from '../red-market.js'
import {department} from '../red-gear-filters.js'
import {changePurchase,changeBackpack,equipBackpack,unequipBackpack} from '../red-gear.js'
import {calculateRed,createRed,readRed} from '../red.js'
import {chaseSources,newDriver,chaseBase} from '../red-chase.js'
import {pdfValues} from '../red-pdf-values.js'

const hero=()=>({...createRed(),money:999999})
const family=()=>({...hero(),role:'nomad',rank:10})
const choose=(h,rank,value)=>changeFleet(h,{dataset:{redFleet:String(rank)},value})
const act=(h,value,amount=1,kind='normal')=>changeFleet(h,{dataset:{value},closest:()=>({
  querySelector:key=>({value:key==='[name=fleetKind]'?kind:String(amount)})
})})
const restored=h=>readRed(JSON.parse(JSON.stringify(h)))
const sources=h=>chaseSources(h,calculateRed(h))
const buy=(h,...ids)=>ids.forEach(id=>assert.equal(changePurchase(h,id,1),'',id))

test('RED · 31 Black Chrome vehicles have one linked guide article each and a matching market price',()=>{
  const guide=prepareRedGuide(),models=Object.entries(blackVehicles)
  assert.equal(models.length,31)
  for(const [id,v] of models){
    const item=items.get(id),entry=guide.book.get('red/14/vehicle-'+id)
    assert.equal(department(item),'transport')
    assert.equal(item.price,v.price)
    assert.ok(item.tip.includes(v.tip))
    assert.equal(entry.name,v.name)
    assert.equal(entry.fields['Стенд'],v.stand)
    assert.equal(entry.fields['Мото'],v.rank?v.rank+'+':'Нет доступа')
    assert.ok(entry.lore.length>100,id)
    assert.equal(entry.publication,marketBooks.interface+' · стр. '+v.sources.interface+' / '+marketBooks.black+' · стр. '+v.sources.black)
    assert.ok(findEntries(14,v.alias,{source:marketBooks.black},new Set(),guide).includes(entry),id)
    for(const key of entry.related)assert.ok(guide.book.has(key),key)
    assert.ok(!guide.book.has('red/10/'+id))
  }
})

test('RED · Moto unlocks the complete factory configuration in a single rank',()=>{
  for(const [id,v] of Object.entries(blackVehicles)){
    const h=family()
    if(v.rank===null){
      assert.ok(choose(h,10,id))
      continue
    }
    if(v.rank>1)assert.ok(choose(h,v.rank-1,id))
    assert.equal(choose(h,v.rank,id),'',id)
    const [vehicle]=fleetVehicles(h.fleet,10)
    assert.deepEqual(vehicle.mods,v.stock)
    assert.equal(vehicle.sp,v.stock.armor?13:0)
    assert.deepEqual([vehicle.hp,vehicle.seats,vehicle.speed,vehicle.km],[v.hp,v.seats,v.speed,v.km])
    assert.deepEqual(readFleet(h.fleet),h.fleet)
    for(const key of v.blocked||[])assert.ok(!fits(vehicle,key,10))
  }
  const h=family()
  assert.equal(choose(h,4,'bcHarveyMerc'),'')
  assert.ok(choose(h,5,'4:rocket'))
  assert.equal(choose(h,6,'bcDestination'),'')
  assert.equal(choose(h,7,'6:cabin'),'')
  assert.equal(choose(h,8,'bcArtemis'),'')
  assert.ok(choose(h,9,'8:glass'))
  assert.equal(choose(h,10,'bcMegaHauler'),'')
  assert.equal(fleetVehicles(h.fleet,10).at(-1).hp,200)
  assert.match(fleetView(h,calculateRed(h),'edit'),/Чёрный хром/)
  assert.match(fleetView(h,calculateRed(h),'play'),/без камуфляжа/)
})

test('RED · Dayton and Volkov apply factory upgrades once, with the supplied BMG-500 on board',()=>{
  const h=hero()
  buy(h,'bcDayton','bcVolkov')
  assert.equal(h.money,999999-43000-41000)
  const [heli,car]=privateVehicles(h)
  assert.deepEqual([heli.hp,heli.seats,heli.speed,heli.km,heli.rank],[80,8,40,322,7])
  assert.deepEqual(heli.mods,{heavy:1,seats:2})
  assert.deepEqual([car.hp,car.sp,car.seats,car.speed,car.rank],[70,13,4,20,7])
  assert.deepEqual(car.mods,{heavy:1,armor:1,turret:1})
  assert.deepEqual(h.kit,{bcDayton:1,bcVolkov:1})
  assert.ok(changePurchase(h,'bmg500Standard',-1))
  const html=privateFleetView(h,calculateRed(h),'play')
  assert.match(html,/500 обычных винтовочных патронов/)
  assert.match(html,/настоящей водки/)
  assert.match(html,/Техтроника Россия BMG-500/)
  const {book}=prepareRedGuide()
  assert.ok(book.get('red/14/vehicle-bcVolkov').related.includes('red/9/bmg500Standard'))
  assert.equal(act(h,'hit:bcVolkov.1',17),'')
  assert.deepEqual(restored(h),h)
  const pdf=pdfValues(h).values
  assert.equal(pdf['ПСП_1 (лист 2)'],66)
  assert.equal(pdf['ПСП (лист 2)'],70)
  assert.match(pdf['Названия_оружия_транспорта_1 (лист 2)'],/BMG-500/)
  assert.equal(pdf['Боепр_оружия_транспорта_1 (лист 2)'],500)
  assert.equal(pdf['Навык_оружия_транспорта_1 (лист 2)'],'Тяжёлое оружие')
})

test('RED · JetBoy uses Athletics in play, pursuit and PDF, without Moto or tuning',()=>{
  const h=family()
  buy(h,'bcJetBoy')
  assert.equal(h.money,999999-1000)
  const [board]=privateVehicles(h)
  assert.deepEqual([board.hp,board.seats,board.speed,board.km],[10,1,15,48])
  for(const key of Object.keys(upgrades))assert.ok(!fits(board,key,10))
  assert.doesNotMatch(fleetView(h,calculateRed(h),'edit'),/bcJetBoy|JetBoy/)
  assert.ok(choose(h,10,'bcJetBoy'))
  assert.throws(()=>readFleet({slots:[{id:'bcJetBoy',damage:0,wear:0}],active:1}),/Cyberpunk RED/)
  const entry=prepareRedGuide().book.get('red/14/vehicle-bcJetBoy')
  assert.match(entry.full,/ЛВК \+ Атлетика/)
  assert.match(entry.brief,/премиальная покраска/)
  assert.doesNotMatch(entry.full,/за один выбор|тюнинг доступен|РЕФ|null/)
  assert.ok(entry.related.includes('red/4/Атлетика'))
  const html=privateFleetView(h,calculateRed(h),'play')
  assert.match(html,/data-value="Атлетика"/)
  assert.doesNotMatch(html,/data-value="Вождение"/)
  const [jet]=sources(h)
  assert.equal(jet.skill,'Атлетика')
  assert.equal(jet.speed,15)
  h.chase.rows.push(newDriver(jet,0,true))
  const d=calculateRed(h)
  assert.equal(chaseBase(h.chase.rows[0],d),d.bases.Атлетика)
  assert.deepEqual(restored(h),h)
  const pdf=pdfValues(h).values
  assert.equal(pdf.Тип_транспорта,'Ховерборд')
  assert.match(pdf.Навык_управления,/Атлетика/)
  assert.equal(pdf.Скорость_повествовательная,'48 км/ч')
})

test('RED · personal vehicles keep separate damage, armor and PDF pages for every copy',()=>{
  const h=hero()
  buy(h,'bcPaladin','bcPaladin')
  assert.equal(h.money,999999-2*59000)
  assert.equal(act(h,'hit:bcPaladin.2',16),'')
  assert.deepEqual(privateVehicles(h).map(v=>[v.current,v.sp]),[[50,13],[47,12]])
  assert.deepEqual(restored(h),h)
  const pdf=pdfValues(h)
  assert.equal(pdf.pages.transport,2)
  assert.match(pdf.values['Название_транспорта (лист 2)'],/Личный №2.*Paladin/)
  assert.equal(pdf.values['ПСП_1 (лист 2)'],47)
  assert.equal(sources(h)[1].nos,2)
  assert.equal(sources(h)[1].hp,47)
  const html=privateFleetView(h,calculateRed(h),'play')
  assert.match(html,/hit:bcPaladin.2/)
  assert.doesNotMatch(privateFleetView(h,calculateRed(h),'print'),/<button|<input|undefined|NaN/)
  assert.equal(act(h,'hit:bcPaladin.2',999,'direct'),'')
  assert.ok(act(h,'restore:bcPaladin.2'))
  assert.ok(changePurchase(h,'bcPaladin',-1))
  assert.equal(act(h,'repair:bcPaladin.2',50),'')
  assert.equal(act(h,'armor:bcPaladin.2'),'')
  assert.equal(changePurchase(h,'bcPaladin',-1),'')
  assert.equal(h.fleet.owned,undefined)
  assert.equal(h.money,999999-59000)
})

test('RED · folding, detachable seats and daily overloads survive changes to the family fleet',()=>{
  const h=family()
  buy(h,'bcBellhop','bcRickshaw')
  assert.equal(act(h,'fold:bcBellhop.1'),'')
  assert.ok(!sources(h).some(v=>v.name.includes('Bellhop')))
  assert.equal(act(h,'cart:bcRickshaw.1'),'')
  assert.equal(privateVehicles(h)[1].seats,2)
  assert.equal(choose(h,5,'bcArtemis'),'')
  assert.deepEqual(restored(h),h)
  assert.equal(act(h,'visor:5'),'')
  assert.equal(act(h,'race:5'),'')
  assert.equal(sources(h)[0].speed,60)
  assert.equal(fleetVehicles(h.fleet,10)[0].km,483)
  assert.ok(act(h,'day:5'))
  assert.equal(act(h,'finish:5'),'')
  assert.equal(sources(h)[0].speed,20)
  assert.equal(act(h,'race:5'),'')
  assert.deepEqual(restored(h),h)
  assert.equal(act(h,'finish:5'),'')
  assert.equal(fleetVehicles(h.fleet,10)[0].current,0)
  assert.ok(!sources(h).some(v=>v.name.includes('Artemis')))
  assert.equal(act(h,'day:5'),'')
  assert.equal(act(h,'fold:bcBellhop.1'),'')
  assert.equal(act(h,'cart:bcRickshaw.1'),'')
  assert.ok(sources(h).some(v=>v.name.includes('Bellhop')))
  assert.equal(privateVehicles(h)[1].seats,4)
})

test('RED · assigned vehicles cannot lose damage via the backpack or import invented tuning',()=>{
  const h=hero()
  assert.equal(changeBackpack(h,'bcMolly',1),'')
  assert.equal(equipBackpack(h,'bcMolly'),'')
  assert.equal(act(h,'hit:bcMolly.1',2),'')
  assert.ok(unequipBackpack(h,'bcMolly'))
  assert.deepEqual(restored(h),h)
  const state={damage:2,wear:0}
  for(const invalid of [{damage:51},{wear:1},{mods:{heavy:1}},{racing:true},{folded:true},{overloads:1}]){
    h.fleet.owned['bcMolly.1']={...state,...invalid}
    assert.throws(()=>restored(h),/Cyberpunk RED/)
  }
  h.fleet.owned={'bcMolly.2':state}
  assert.throws(()=>restored(h),/Cyberpunk RED/)
  h.fleet.owned={'bcMolly.1':state}
  assert.equal(act(h,'repair:bcMolly.1',2),'')
  assert.equal(unequipBackpack(h,'bcMolly'),'')
  assert.equal(h.money,999999)
  assert.equal(h.fleet.owned,undefined)
})

test('RED · bus and pickup include accessories without crediting a second sale',()=>{
  const h=hero()
  buy(h,'bcBadger','bcZacatzontli')
  assert.equal(h.money,999999-50000-27000)
  assert.deepEqual(h.kit,{bcBadger:1,bcZacatzontli:1})
  const [bus,pickup]=privateVehicles(h)
  assert.equal(bus.seats,12)
  assert.equal(bus.mods.seats,4)
  assert.equal(pickup.mods.cabin,1)
  const html=privateFleetView(h,calculateRed(h),'play')
  assert.match(html,/KillStrom Banshee ×2/)
  assert.match(html,/Everest VentureWare ×5/)
  assert.match(html,/Mr\. Biscuit/)
  assert.match(html,/WorldSat/)
  assert.match(html,/Drink Master 3000/)
  for(const id of ['bcWell','bcDrinkMaster','bcBanshee','bcBiscuit','bcWorldSat']){
    assert.ok(changePurchase(h,id,-1))
    assert.ok(html.includes(items.get(id).tip))
  }
  assert.equal(changePurchase(h,'bcBadger',-1),'')
  assert.equal(changePurchase(h,'bcZacatzontli',-1),'')
  assert.equal(h.money,999999)
  assert.deepEqual(privateVehicles(h),[])
})

test('RED · Nitro Ultra9 consumes one can per vehicle, adds 5 combat MOVE only and expires manually',()=>{
  const h=family()
  assert.equal(choose(h,1,'metrocar'),'')
  buy(h,'bcNitro','bcNitro','bcBadger')
  const money=h.money
  assert.match(privateFleetView(h,calculateRed(h),'play'),/fuel:bcBadger.1/)
  assert.equal(act(h,'fuel:bcBadger.1'),'')
  assert.ok(act(h,'fuel:bcBadger.1'))
  assert.equal(h.kit.bcNitro,1)
  assert.equal(act(h,'fuel:1'),'')
  assert.equal(h.kit.bcNitro,undefined)
  assert.equal(h.money,money)
  const [bus]=privateVehicles(h),[car]=fleetVehicles(h.fleet,10)
  assert.deepEqual([bus.speed,bus.km,car.speed,car.km],[25,161,15,48])
  assert.deepEqual(restored(h),h)
  assert.match(privateFleetView(h,calculateRed(h),'play'),/12к6 вместо 6к6/)
  assert.match(fleetView(h,calculateRed(h),'play'),/empty:1/)
  assert.equal(pdfValues(h).values['Скорость_боевая (лист 2)'],25)
  assert.equal(sources(h)[0].speed,15)
  assert.equal(sources(h)[1].speed,20)
  assert.match(sources(h)[1].name,/Nitro СКО 25/)
  assert.ok(sources(h)[1].name.length<=60)
  assert.equal(act(h,'empty:1'),'')
  assert.equal(act(h,'empty:bcBadger.1'),'')
  assert.equal(privateVehicles(h)[0].speed,20)
  assert.equal(fleetVehicles(h.fleet,10)[0].speed,10)
  assert.ok(act(h,'fuel:1'))
  assert.ok(act(h,'fuel:bcBadger.1'))
  assert.equal(h.money,money)
  h.fleet.owned['bcBadger.1'].nitro=5
  assert.throws(()=>restored(h),/Cyberpunk RED/)
})
