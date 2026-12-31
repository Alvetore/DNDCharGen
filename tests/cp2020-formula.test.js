import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,calculateCP,changeCP,skillBase} from '../cp2020.js'
import {customDrug,formulaItem,formulaRows,pharmacyEffects,pharmacySideEffects} from '../cp2020-formula.js'
import {pharmacyCheck,pharmacyOrder} from '../cp2020-pharmacy.js'
import {catalog,inventoryItem,acquire,removeItem,drugStock,readInventory,toggleArmor} from '../cp2020-market.js'
import {drugPlan,drugResult,elapseDrugs,drugSaves,turns} from '../cp2020-drug-effects.js'
import {effectText,stockOptions} from '../cp2020-drug-views.js'
import {careProfile,carePlan,recover,healingBonus} from '../cp2020-care.js'
import {careSummary} from '../cp2020-care-views.js'
import {meleePlan} from '../cp2020-melee.js'
import {netPrograms} from '../cp2020-net.js'
import {sheet} from '../cp2020-views.js'
import {importFile} from '../lss.js'

const formula=(mods={})=>({name:'Ночной пульс',effects:['ref'],side:[],strength:2,unit:'turn',...mods})
const buy={source:'buy',qty:2},free={source:'referee',qty:1}
const craft=face=>({source:'craft',qty:1,roll:{face}})
const record=(h,mods,options=free)=>Object.assign(h,pharmacyOrder(h,formula(mods),options))
const use=(h,index=0,args={})=>Object.assign(h,drugResult(h,customDrug,{index,duration:1,...args}).changes)
const tick=(h,n=1,unit='turn')=>Object.assign(h,elapseDrugs(h,n,unit))
const reload=h=>importFile(JSON.stringify(h)).hero
const medic=()=>({...createCP(),ranks:{chemistry:4,pharmaceuticals:4},money:1000.27})

test('CP2020 selected properties and active dose use numeric strength without changing the guide',()=>{
  for(const strength of [1,2,3]){
    const f=formula({effects:['ref','sleep','healing'],side:['refLoss','tremor'],strength})
    const rows=formulaRows(f)
    assert.equal(rows[0].note,'+'+strength+' к РЕФ.')
    assert.equal(rows.find(r=>r.id==='sleep').note,'−'+strength+' к спасброску против сна.')
    const h=use(record(medic(),f))
    const label=effectText(h.drugs.active[0])
    assert.ok(label.includes('+'+strength+' к темпу лечения'))
    assert.ok(label.includes('−1 РЕФ'))
    assert.ok(label.includes('−2 РЕФ'))
  }
  assert.equal(pharmacyEffects[0].note,'+Сила к РЕФ.')
})

test('CP2020 buying a personal formula prices the batch once and stores choices, not a catalog entry',()=>{
  const h=medic(),before=structuredClone(h),f=formula()
  const changes=pharmacyOrder(h,f,buy)
  assert.deepEqual(h,before)
  assert.deepEqual(changes,{money:150.27,inventory:[{id:customDrug,qty:2,paid:850,formula:formula()}]})
  f.effects.push('cool')
  f.name='Другая запись'
  Object.assign(h,changes)
  const item=inventoryItem(h.inventory[0])
  assert.equal(item.name,'Ночной пульс')
  assert.equal(item.price,425)
  assert.equal(item.drug.dc,17)
  assert.equal(drugStock(h.inventory[0]),2)
  assert.deepEqual(reload(h),h)
  assert.equal(catalog.has(customDrug),false)
  assert.deepEqual(createCP().inventory,[])
  removeItem(h,0,true)
  assert.deepEqual(h,before)
})

test('CP2020 one successful Pharmacy check yields one dose without charging its street price',()=>{
  const h=medic(),before=structuredClone(h)
  assert.equal(pharmacyCheck(h,formula(),6).success,false)
  assert.equal(pharmacyCheck(h,formula(),7).success,true)
  for(const opts of [craft(6),{...craft(7),qty:2},{...craft(7),roll:{face:1,extra:10}},
    {...craft(7),roll:null},{...craft(7),roll:{face:10}},{...craft(7),roll:{success:true}}])
    assert.throws(()=>pharmacyOrder(h,formula(),opts))
  assert.throws(()=>pharmacyOrder(h,formula({unit:'minute'}),craft(7)))
  assert.deepEqual(h,before)
  for(const opts of [craft(7),{...craft(7),roll:{face:10,extra:1}}]){
    const next=pharmacyOrder(h,formula(),opts)
    assert.equal(next.money,h.money)
    assert.deepEqual(next.inventory,[{id:customDrug,qty:1,paid:0,formula:formula()}])
  }
  for(const ranks of [{},{chemistry:4},{chemistry:3,pharmaceuticals:10}]){
    const novice={...h,ranks}
    assert.throws(()=>pharmacyOrder(novice,formula(),craft(9)))
    assert.equal(pharmacyOrder(novice,formula(),free).money,h.money)
    assert.equal(pharmacyOrder(novice,formula(),buy).money,150.27)
  }
})

test('CP2020 a bad source, quantity, balance or full inventory never records a personal batch',()=>{
  const h=medic(),before=structuredClone(h)
  for(const qty of [NaN,-1,0,1.1,'1',10000,null,undefined])assert.throws(()=>pharmacyOrder(h,formula(),{...free,qty}))
  for(const source of ['constructor','red','',null,1])assert.throws(()=>pharmacyOrder(h,formula(),{...free,source}))
  for(const money of [-1,849.99,0,4.333,NaN])assert.throws(()=>pharmacyOrder({...h,money},formula(),buy))
  assert.throws(()=>pharmacyOrder({...h,system:'red'},formula(),free))
  assert.throws(()=>pharmacyOrder({...h,inventory:Array(500).fill({id:'g-medkit',paid:0,qty:1})},formula(),free))
  assert.deepEqual(h,before)
})

test('CP2020 individual batches are reusable from the bag and never share stock or active effects',()=>{
  const h=medic()
  record(h,{},buy)
  record(h,{effects:['int'],strength:3,unit:'hour'})
  const saved=structuredClone(h)
  const applied=drugResult(h,customDrug,{duration:2,index:1})
  assert.deepEqual(h,saved)
  Object.assign(h,applied.changes)
  assert.deepEqual(h.inventory.map(drugStock),[2,0])
  assert.throws(()=>use(h,1))
  assert.throws(()=>drugPlan(h,customDrug))
  assert.throws(()=>removeItem(h,1,true))
  assert.equal(h.drugs.active[0].left,3*turns.hour)
  assert.ok(!stockOptions(h,null).includes('№ 2'))
  assert.equal(stockOptions(h,'g-speedheal'),'')
  assert.notEqual(h.drugs.active[0].formula,h.inventory[1].formula)
  assert.notEqual(h.drugs.active[0].formula.effects,h.inventory[1].formula.effects)
  removeItem(h,1)
  assert.equal(calculateCP(reload(h)).current.int,10)
  use(h)
  assert.deepEqual(h.inventory.map(drugStock),[1])
  assert.equal(h.money,150.27)
  assert.throws(()=>removeItem(h,0,true))
  removeItem(h,0)
  assert.equal(h.money,150.27)
  assert.equal(calculateCP(reload(h)).current.ref,10)
  tick(h,2)
  assert.equal(calculateCP(h).current.ref,8)
  assert.equal(calculateCP(h).current.int,10)
  tick(h,3,'hour')
  assert.deepEqual(h.drugs,createCP().drugs)
})

test('CP2020 custom formula imports validate choices, paid totals, expiring state and distinct risk results',()=>{
  const h=record(medic(),{side:['aggression']},buy)
  use(h,0,{risks:{aggression:4}})
  const row=h.inventory[0],entry=h.drugs.active[0]
  assert.deepEqual(reload(h),h)
  const restored=readCP(h)
  restored.inventory[0].formula.effects.push('int')
  restored.drugs.active[0].triggered.length=0
  assert.deepEqual(entry.triggered,['aggression'])
  assert.deepEqual(row.formula.effects,['ref'])
  const rejectRow=props=>assert.throws(()=>readCP({...h,inventory:[{...row,...props}]}))
  const rejectEntry=props=>assert.throws(()=>readCP({...h,drugs:{...h.drugs,active:[{...entry,...props}]}}))
  for(const bad of [null,undefined,{},[],formula({name:''}),formula({name:1}),formula({name:' A'}),
    formula({name:'x\ny'}),formula({name:'д'.repeat(81)}),formula({price:1}),formula({strength:4}),
    formula({effects:['cool','cool']}),formula({side:['__proto__']}),formula({unit:'day'}),formula({side:undefined})]){
    rejectRow({formula:bad})
    rejectEntry({formula:bad})
  }
  for(const data of [{paid:1},{paid:row.paid-0.01},{spent:3},{qty:0},{id:'g-stim',paid:0},{load:{}},
    {loss:1},{price:125},{deck:{}},{worn:true},{stat:'body'},{id:'red'}])rejectRow(data)
  for(const props of [{left:8},{id:'g-stim'},{affected:true},{bonus:5},{triggered:null},
    {triggered:['death']},{triggered:['aggression','aggression']},{triggered:['constructor']}])rejectEntry(props)
  assert.throws(()=>readInventory([{id:customDrug,qty:1,paid:0}]))
  assert.throws(()=>readInventory([{id:'g-boost',qty:1,paid:0,formula:row.formula}]))
})

test('CP2020 dose effects apply before injuries and stack only explicit cumulative penalties',()=>{
  const h=medic()
  Object.assign(h.stats,{int:10,ref:10,cool:10})
  h.ranks.combatSense=3
  const starting=calculateCP(h),choices=structuredClone(h.stats)
  const effects=['ref','int','cool','awareness','endurance','pain','stun']
  record(h,{effects,strength:3,unit:'minute'})
  record(h,{effects,strength:2,unit:'hour'})
  record(h,{effects:['depressant'],side:['refLoss','intLoss','tremor']},{...free,qty:2})
  use(h,1);use(h,0)
  Object.assign(h,drugResult(h,'g-boost',{duration:1}).changes)
  Object.assign(h,drugResult(h,'g-dorph',{duration:6,risk:2}).changes)
  let d=calculateCP(h)
  assert.deepEqual([d.current.ref,d.current.int,d.current.cool,d.stun,d.initiative],[13,13,13,11,16])
  assert.deepEqual(d.budgets,starting.budgets)
  assert.equal(skillBase(h,d,'awareness'),19)
  assert.equal(skillBase(h,d,'endurance'),11)
  assert.equal(meleePlan(h,{move:'punch',method:'brawling',opponent:10}).base,13)
  use(h,2);use(h,2)
  d=calculateCP(h)
  assert.deepEqual([d.current.ref,d.current.int,skillBase(h,d,'awareness')],[9,11,15])
  changeCP(h,'wounds',9)
  d=calculateCP(h)
  assert.deepEqual([d.current.ref,d.current.int,d.current.cool,d.stun],[5,6,7,9])
  changeCP(h,'wounds',0)
  tick(h,2)
  assert.equal(calculateCP(h).current.ref,13)
  tick(h,1,'minute')
  tick(h,4)
  assert.equal(calculateCP(h).current.ref,12)
  assert.deepEqual(h.stats,choices)
})

test('CP2020 all four chance effects use independent faces and degeneration survives expiry',()=>{
  const h=record(medic(),{side:['aggression','degeneration','infertility','cancer','death']},{...free,qty:3})
  const dice=drugPlan(h,customDrug,0)
  assert.deepEqual(dice.slice(1).map(d=>d.key),['death','infertility','cancer','aggression'])
  const before=structuredClone(h)
  const risks={death:6,infertility:3,cancer:4,aggression:5}
  for(const invalid of [null,[],{},1,{...risks,extra:1},{...risks,cancer:'4'},{...risks,death:11},{...risks,aggression:0}])
    assert.throws(()=>use(h,0,{risks:invalid}))
  for(const args of [{risks,risk:1},{risks,empathy:4},{risks,dependent:true},{risks,duration:0}])
    assert.throws(()=>use(h,0,args))
  const first=drugResult(h,customDrug,{index:0,risks,duration:1})
  assert.deepEqual(h,before)
  assert.deepEqual(first.checks.map(test=>test.limit),[6,3,3,5])
  assert.deepEqual(first.entry.triggered,['infertility','aggression'])
  assert.match(effectText(first.entry),/спасбросок против смерти пройден/)
  assert.doesNotMatch(effectText(first.entry),/Канцерогенный/)
  Object.assign(h,first.changes)
  use(h,0,{risks:{death:7,infertility:4,cancer:3,aggression:6}})
  assert.deepEqual(h.drugs.active[1].triggered,['death','cancer'])
  assert.deepEqual(reload(h),h)
  assert.equal(h.drugs.refLoss,4)
  tick(h,2)
  assert.equal(calculateCP(h).current.ref,4)
  assert.equal(h.stats.ref,8)
  assert.equal(h.wounds,1)
})

test('CP2020 personal preparations use all table rows, escape names, print properties and do not become equipment',()=>{
  const h=medic()
  h.role='netrunner'
  const f=formula({name:'<b id="mark"> & "Три"',effects:pharmacyEffects.map(x=>x.id),side:pharmacySideEffects.map(x=>x.id)})
  assert.equal(formulaItem(f).name,f.name)
  record(h,f)
  assert.throws(()=>toggleArmor(h,0))
  assert.deepEqual(netPrograms(h),[])
  const screen=()=>sheet(h,calculateCP(h))
  assert.match(screen(),/data-action="cpPharmacy" data-value="0"/)
  assert.match(screen(),/data-action="cpDrugs"[^>]+data-value="0"/)
  use(h,0,{risks:{death:5,infertility:1,cancer:2,aggression:4}})
  assert.doesNotMatch(screen(),/data-action="cpDrugs"[^>]+data-value="0"/)
  assert.match(screen(),/data-action="cpPharmacy" data-value="0"/)
  for(const text of [screen(),sheet(h,calculateCP(h),true)]){
    assert.doesNotMatch(text,/<b id="mark">/)
    assert.match(text,/&lt;b id=&quot;mark&quot;&gt;/)
    assert.match(text,/Осталось доз · 0 \/ 1/)
  }
  const print=sheet(h,calculateCP(h),true)
  for(const row of [...pharmacyEffects,...pharmacySideEffects])assert.ok(print.includes(row.name))
  assert.doesNotMatch(print,/data-action="cp(?:Pharmacy|Drugs)"/)
  assert.deepEqual(reload(h),h)
})

test('CP2020 situational saves use only applicable bonuses and respect stun immunity',()=>{
  const h=medic()
  assert.deepEqual(drugSaves(h),[])
  record(h,{effects:['antidote','antibiotic','sleep']})
  use(h)
  const limits=()=>drugSaves(h).map(x=>x.limit)
  assert.deepEqual(limits(),[10,10,6])
  acquire(h,'c-toxin-binders',{free:true},()=>2)
  acquire(h,'cb-antiplague',{free:true},()=>2)
  assert.deepEqual(limits(),[14,13,10])
  Object.assign(h,drugResult(h,'g-syncomp',{duration:5}).changes)
  assert.deepEqual(limits(),[15,13,10])
  assert.equal(calculateCP(h).stun,8)
  Object.assign(h,drugResult(h,'g-black-lace',{duration:1,risk:1}).changes)
  assert.deepEqual(limits(),[15,13,null])
  tick(h,2)
  assert.deepEqual(limits(),[15,11])
  tick(h,4)
  assert.deepEqual(limits(),[12,11])
})

test('CP2020 recovery uses a short-lived bonus once, by agreement, and takes the best healing drug',()=>{
  const h=record(medic(),{effects:['healing'],unit:'hour',strength:3})
  h.wounds=20
  h.care={kind:'medicalTech',speed:true,nano:false,half:true}
  assert.throws(()=>recover(h,1,true))
  use(h)
  assert.equal(healingBonus(h),2)
  const before=structuredClone(h)
  assert.equal(recover(h,3).healed,6)
  assert.throws(()=>recover(h,3,1))
  const next=recover(h,3,true)
  assert.deepEqual(h,before)
  assert.equal(next.healed,8)
  Object.assign(h,next.changes)
  assert.equal(h.care.half,true)
  assert.equal(h.wounds,12)
  assert.equal(healingBonus(h),0)
  assert.equal(h.drugs.active.length,0)
  assert.throws(()=>recover(h,1,true))
  assert.deepEqual(reload(h),h)
})

test('CP2020 implanted healing modifiers do not replace a medic, duplicate a clinical course or multiply Speedheal',()=>{
  const h=medic()
  h.wounds=10
  acquire(h,'c-nanosurgeons',{free:true},()=>4)
  assert.throws(()=>recover(h,1))
  assert.equal(carePlan(h,{kind:'firstAid',base:12}).rate,1)
  h.care={kind:'firstAid',half:false}
  assert.equal(recover(h,2).healed,2)
  assert.match(careSummary(h),/Нанохирурги/)
  acquire(h,'c-antibodies',{free:true},()=>2)
  assert.equal(recover(h,2).healed,3)
  assert.match(careSummary(h),/Усиленные антитела/)
  h.care={kind:'medicalTech',speed:true,nano:true,half:false}
  assert.equal(careProfile(h.care,h.inventory).rate,3)
  h.care.nano=false
  assert.equal(recover(h,1).healed,3)
  removeItem(h,1)
  assert.equal(recover(h,1).healed,3)
  removeItem(h,0)
  assert.equal(recover(h,1).healed,2)
})
