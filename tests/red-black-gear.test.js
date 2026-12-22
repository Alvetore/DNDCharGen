import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,readRed,calculateRed} from '../red.js'
import {items,market,marketBooks} from '../red-market.js'
import {changePurchase,writeOff,changeBackpack,equipBackpack,unequipBackpack,repairArmor} from '../red-gear.js'
import {combatLoadout,loadout,marketRows} from '../red-gear-views.js'
import {prepareRedGuide} from '../red-guide.js'
import {agentView} from '../red-agent-views.js'
import {useBlackItem} from '../red-black-actions.js'
import {deckInfo} from '../red-net-data.js'
import {selectDeck,changeProgram} from '../red-net.js'
import {netView} from '../red-net-views.js'
import {pdfGear} from '../red-pdf-gear.js'
import {addInjury,injuryScale,mortalHit} from '../red-trauma.js'
import {traumaView} from '../red-trauma-views.js'
import {combatWeapon,reload} from '../red-ammo.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
const remove=(h,key)=>assert.equal(changePurchase(h,key,-1),'',key)
function hero(...keys){
  const h={...createRed(),money:30000}
  buy(h,...keys)
  return h
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
function use(h,value,city){
  const target={dataset:{value},closest:()=>({querySelector:()=>({value:city})})}
  let result
  const report=r=>{result=r}
  useBlackItem(h,calculateRed(h),target,{done:report,rollRedCheck:report,askDice:(title,dice)=>report(dice)})
  return result
}
const book=prepareRedGuide().book
const stock=market.filter(r=>r.choices[0].sources?.black)
const entry=row=>book.get('red/'+(row.choices[0].vehicle?'14/vehicle-':row.choices[0].cyber?'11/':book.has('red/9/'+row.id)?'9/':'10/')+row.id)

test('RED · Black Chrome uses the six Black Chrome prices with Interface names in guide, purchases and refunds',()=>{
  const h=hero()
  for(const [key,cost,page,name] of [
    ['bcShower',10,412,'Душ в банке'],['bcChipVault',100,413,'Хранилище для щепок SecSystems'],
    ['bcSheath',500,413,'Ножны RapiDeploy'],['bcCase',500,413,'Уличный кейс от SecSystems'],
    ['bcWorldSat',1000,412,'Воздушная сфера WorldSat'],['publicDefender',500,402,'E-TACK Public Defender']
  ]){
    const money=h.money,item=items.get(key),e=entry(stock.find(row=>row.id===key))
    assert.equal(item.name,name)
    assert.equal(e.name,name)
    assert.equal(item.price,cost,key)
    assert.equal(item.sources.interface,page,key)
    assert.ok(e.publication.includes('Interface Kr45n1y · стр. '+page))
    assert.equal(e.fields['Цена'].replace(/\s/g,''),cost+'eb')
    buy(h,key)
    assert.equal(h.money,money-cost)
    remove(h,key)
    assert.equal(h.money,money)
  }
  roundtrip(h)
})

test('RED · Black Chrome links existing implants once and includes all six clarified entries',()=>{
  for(const id of ['strobeLamp','reinforcedEye','deckUpgrade','reflexCoProcessor','reinforced','traumaMatrix','beaconFinger']){
    const rows=market.filter(row=>row.id===id)
    assert.equal(rows.length,1,id)
    for(const item of rows[0].choices)assert.ok(item.sources.interface&&item.sources.black)
    const e=entry(rows[0])
    assert.ok(e.source.includes(marketBooks.black))
    assert.ok(e.source.includes(marketBooks.interface))
  }
  assert.match(book.get('red/11/reflexCoProcessor').publication,/Interface Kr45n1y · стр. 285/)
  assert.equal(items.get('reflexCoProcessor').loss,14)
  for(const id of ['racerBracer','bcAirRider','bcDayton','bcVolkov','bcJetBoy','monoGuard']){
    const rows=stock.filter(r=>r.id===id)
    assert.equal(rows.length,1,id)
    assert.equal(entry(rows[0]).name,items.get(id).name)
  }
  for(const name of ['Браслет Гонщика','RacerBracer','Водительский Ошейник'])
    assert.deepEqual(marketRows(true,'',name,'black').map(r=>r.id),['racerBracer'])
  assert.deepEqual(marketRows(false,'','ВорлдСат','market:B').map(r=>r.id),['bcWorldSat'])
  assert.deepEqual(marketRows(false,'','ВорлдСат','market:A'),[])
  for(const name of ['Колонка «Тифоид»','Колонка Тифоид'])assert.ok(marketRows(false,'',name,'black').some(r=>r.id==='bcTyphoid'))
  assert.ok(marketRows(false,'','B2','black').some(r=>r.id==='bcWorldSat'))
  assert.ok(marketRows(true,'','Сопроцессор рефлексов','black').some(r=>r.id==='reflexCoProcessor'))
  for(const row of stock){
    const e=entry(row)
    assert.ok(e?.lore&&e.brief&&e.source.includes(marketBooks.black),row.id)
    assert.doesNotMatch(e.full+JSON.stringify(e.fields),/undefined|NaN/,row.id)
    for(const code of row.choices[0].stand?.split('/')||[])assert.ok(e.related.includes('red/7/market'+code[0]),row.id)
  }
  assert.match(book.get('red/9/techHammer').full,/Ракета · СЛ/)
  assert.ok(stock.filter(r=>r.choices[0].modes).every(r=>entry(r).full.includes('Другие режимы')))
})

test('RED · RacerBracer protects against whiplash without using AirRider or taking bonus damage',()=>{
  const h=hero('racerBracer','bcAirRider')
  assert.equal(items.get('racerBracer').name,'Браслет Гонщика')
  assert.equal(calculateRed(h).gear.loss,7)
  assert.equal(injuryScale(h,'head.8'),0)
  assert.equal(injuryScale(h,'head.9'),1)
  mortalHit(h,'head')
  assert.equal(addInjury(h,calculateRed(h),'head.8'),'')
  assert.deepEqual(h.trauma.wounds,{})
  assert.equal(h.trauma.pending.head,0)
  assert.equal(h.damage,0)
  use(h,'crash')
  assert.equal(h.black.airRider,undefined)
  assert.match(traumaView(h,calculateRed(h)),/Браслет Гонщика/)
  remove(h,'racerBracer')
  assert.equal(injuryScale(h,'head.8'),1)
  assert.equal(addInjury(h,calculateRed(h),'head.8'),'')
  assert.equal(h.damage,5)
  assert.equal(h.trauma.wounds['head.8'],false)
  assert.equal(h.black.airRider,undefined)
  roundtrip(h)
})

test('RED · only a crash triggers AirRider, deflation restores speed and a new cylinder costs 20 eb',()=>{
  const h=hero('bcAirRider'),cost=h.money
  h.stats.СКО=8
  const speed=()=>calculateRed(h).effective.СКО
  assert.equal(calculateRed(h).gear.sp.body,7)
  assert.match(combatLoadout(h,calculateRed(h)),/Авария · защитить шею/)
  assert.match(use(h,'crash'),/предотвратили/)
  assert.deepEqual(h.trauma.wounds,{})
  assert.equal(h.damage,0)
  assert.equal(h.black.airRider,'inflated')
  assert.equal(speed(),3)
  h.stats.СКО=4
  assert.equal(speed(),1)
  assert.ok(writeOff(h,items.get('bcAirRider')))
  const notes=[]
  pdfGear(h,calculateRed(h),{},notes)
  assert.match(notes.join(' '),/AirRider · подушки надуты/)
  roundtrip(h)
  use(h,'canister')
  assert.equal(h.money,cost)
  use(h,'deflate')
  assert.equal(speed(),4)
  assert.equal(h.black.airRider,'empty')
  roundtrip(h)
  use(h,'crash')
  assert.equal(h.black.airRider,'empty')
  h.money=19
  assert.match(use(h,'canister'),/Не хватает/)
  assert.equal(h.money,19)
  h.money=20
  use(h,'canister')
  assert.equal(h.money,0)
  assert.equal(h.black.airRider,undefined)
  use(h,'crash')
  remove(h,'bcAirRider')
  assert.equal(h.money,0)
  assert.equal(speed(),4)
  assert.equal(h.black.airRider,undefined)
  assert.throws(()=>readRed({...h,black:{airRider:'inflated'}}),/Чёрного хрома/)
  roundtrip(h)
})

test('RED · Agent apps require an active device, store city licenses, and charge for services only on success',()=>{
  const h=hero()
  assert.match(changePurchase(h,'bcCity',1),/Агент/)
  buy(h,'agent','bcCity','bcMedScan','bcFortify')
  const money=h.money
  use(h,'license','  Найт-Сити ')
  assert.equal(h.money,money)
  assert.match(use(h,'license','найт-сити'),/уже есть/)
  use(h,'license','Токио')
  assert.deepEqual(h.black.cities,['Найт-Сити','Токио'])
  const area='Знание района (твой дом)'
  assert.equal(use(h,'check:bcCity:'+area).base,calculateRed(h).bases[area]+1)
  assert.equal(use(h,'check:bcCity:Атлетика'),undefined)
  assert.match(agentView(h,calculateRed(h)),/Найт-Сити · Токио/)
  assert.deepEqual(use(h,'scan'),[{count:1,sides:6}])
  use(h,'consult')
  use(h,'procedure')
  assert.equal(h.money,money-700)
  h.money=20
  assert.match(use(h,'license','Бостон'),/Не хватает/)
  assert.match(use(h,'procedure'),/Не хватает/)
  assert.equal(h.money,20)
  assert.equal(h.black.cities.length,2)
  roundtrip(h)
  remove(h,'bcCity')
  assert.equal(h.black.cities,undefined)
  roundtrip(h)
})

test('RED · refills, smoke, and an open pack cannot be turned back into cash',()=>{
  const h=hero('bcDrinkMaster','bcCase','bcScent','bcScent','bcShower')
  const money=h.money
  use(h,'drink')
  use(h,'smoke')
  use(h,'scent')
  assert.match(loadout(h,calculateRed(h),false,'play'),/осталось 9/)
  assert.equal(writeOff(h,items.get('bcDrinkMaster')),true)
  assert.equal(writeOff(h,items.get('bcScent')),false)
  remove(h,'bcCase')
  remove(h,'bcScent')
  assert.equal(h.money,money+50)
  assert.equal(writeOff(h,items.get('bcScent')),true)
  for(let i=1;i<12;i++)use(h,'scent')
  assert.equal(h.kit.bcScent,undefined)
  for(let i=1;i<=10;i++)use(h,'drink')
  assert.equal(h.black.bcDrinkMaster,10)
  roundtrip(h)
  use(h,'fill')
  use(h,'fill')
  assert.equal(h.money,money-50)
  use(h,'use:bcShower')
  assert.equal(h.kit.bcShower,undefined)
  assert.deepEqual(h.black,{})
  roundtrip(h)
  assert.equal(changeBackpack(h,'bcScent',1),'')
  assert.equal(equipBackpack(h,'bcScent'),'')
  use(h,'scent')
  assert.ok(unequipBackpack(h,'bcScent'))
  remove(h,'bcScent')
  assert.equal(h.backpack.bcScent,undefined)
  roundtrip(h)
})

test('RED · each Doberman keeps its own damage, mode and Agent, with independent checks',()=>{
  const h=hero()
  assert.match(changePurchase(h,'bcDoberman',1),/Агент/)
  buy(h,'agent','bcDoberman','bcDoberman','merlyn')
  use(h,'dog:0:1')
  use(h,'dog:1:2')
  use(h,'dog:0:hit')
  use(h,'dog:1:wear')
  assert.deepEqual(h.black.dogs,[{mode:1,hp:24,sp:11,agent:'agent'},{mode:2,hp:25,sp:10,agent:'agent'}])
  assert.equal(use(h,'dog:0:attack').independent,true)
  assert.deepEqual(use(h,'dog:0:damage'),[{count:4,sides:6}])
  assert.equal(use(h,'dog:1:marked').base,14)
  assert.equal(use(h,'dog:0:marked'),undefined)
  h.agent.selected='merlyn'
  assert.equal(use(h,'dog:0:scan'),undefined)
  use(h,'dog:0:pair')
  assert.equal(use(h,'dog:0:scan').base,10)
  roundtrip(h)
  const money=h.money
  remove(h,'bcDoberman')
  assert.equal(h.money,money)
  assert.equal(h.black.dogs[0].agent,'merlyn')
  roundtrip(h)
})

test('RED · Montage variants and Masetto designs persist per garment, Jeeves restores both zones',()=>{
  const h=hero('bcMontage.head1','bcMontage.body0','bcHolo')
  assert.match(use(h,'design:bcHolo'),/Агент/)
  buy(h,'agent')
  const money=h.money
  use(h,'design:bcHolo')
  use(h,'design:bcMontage.head1')
  assert.equal(h.money,money-120)
  assert.match(combatLoadout(h,calculateRed(h)),/Голова · Gang Colors · рисунков 2/)
  assert.match(loadout(h,calculateRed(h),false,'play'),/Нарядов 2/)
  roundtrip(h)
  for(const key of ['bcMontage.head1','bcMontage.body0','bcHolo'])remove(h,key)
  assert.deepEqual(h.black,{})
  buy(h,'bcJeeves','bcTactical')
  h.wear.head=3
  h.wear.body=4
  repairArmor(h,'body')
  assert.deepEqual([h.wear.head,h.wear.body],[2,3])
  use(h,'restore:head')
  assert.deepEqual([h.wear.head,h.wear.body],[0,0])
  remove(h,'bcTactical')
  buy(h,'bcExecutive')
  h.wear.body=2
  use(h,'regen')
  assert.equal(h.wear.body,1)
  roundtrip(h)
})

test('RED · Laser Light style requires three visible tattoos and instruments give situational bonuses',()=>{
  const h=hero('bcJacket','bcGuitar.case','tattoo','bcBanshee','bcSheath')
  const style='Гардероб и стиль',music='Игра на инструменте',hide='Скрытие/обнаружение объекта'
  const d=calculateRed(h)
  assert.equal(d.bases[style],calculateRed(createRed()).bases[style])
  buy(h,'bcGuitar.open')
  assert.equal(calculateRed(h).bases[style],d.bases[style]+2)
  assert.equal(use(h,'check:bcGuitar:'+music).base,d.bases[music]+1)
  assert.equal(use(h,'check:bcBanshee:'+music).base,d.bases[music]+2)
  assert.equal(use(h,'hide').base,d.bases[hide]+2)
  roundtrip(h)
})

test('RED · Lotos supplies its own nine-slot deck and one hardware slot, protected during removal',()=>{
  const h=hero('bcLotos')
  h.role='netrunner'
  assert.equal(selectDeck(h,'bcLotos'),'')
  for(let i=0;i<4;i++)assert.equal(changeProgram(h,'hellhound'),'')
  assert.equal(changeProgram(h,'worm'),'')
  assert.equal(changeProgram(h,'range'),'')
  const deck=deckInfo(h.net,h.kit)
  assert.equal(deck.slots,9)
  assert.equal(deck.suitUsed,true)
  assert.match(netView(h,calculateRed(h)),/Lotos 1\/1/)
  assert.ok(changePurchase(h,'bcLotos',-1))
  assert.equal(h.kit.bcLotos,1)
  roundtrip(h)
})

test('RED · PDF carries device state and distinguishes a loaded auxiliary magazine on the second copy',()=>{
  const h=hero('bcDrinkMaster','agent','bcDoberman','bcCity','bcCase','m04','m04','piercing.grenade')
  use(h,'drink')
  use(h,'dog:0:2')
  use(h,'dog:0:hit')
  use(h,'license','Токио')
  use(h,'smoke')
  h.ammo.active.m04=2
  assert.equal(reload(h,combatWeapon(h,'m04:launcher'),'piercing.grenade'),'')
  const v={},extra=[]
  pdfGear(h,calculateRed(h),v,extra)
  assert.match(v.Заметки_снаряжение_1,/напитков 9/)
  assert.match(v.Заметки_снаряжение_3,/Слежка · ПЗ 24\/25 · ОС 11\/11/)
  assert.match(v.Заметки_снаряжение_4,/Токио/)
  assert.match(v.Заметки_снаряжение_5,/дымовых гранат 0/)
  assert.match(v.Оружие_1,/№2/)
  assert.match(v.Заметки_оружие_1,/Гранатомёт · 1\/2/)
  assert.doesNotMatch(v.Заметки_оружие_2||'',/Гранатомёт/)
  roundtrip(h)
})

test('RED · older sheets have no charges, malformed drones and impossible inventories are rejected',()=>{
  const old=createRed()
  delete old.black
  assert.deepEqual(readRed(old).black,{})
  const h=hero('bcScent','bcScent','bcDrinkMaster','bcCase')
  for(const black of [null,[],{dogs:false},{bcScent:12},{bcDrinkMaster:-1},{bcCase:2},{cities:['Москва']},{designs:{bcCase:1}}])
    assert.throws(()=>readRed({...h,black}),/Чёрного хрома/)
  buy(h,'agent','bcDoberman')
  h.black.dogs[0].hp=26
  assert.throws(()=>readRed(h),/Чёрного хрома/)
})
