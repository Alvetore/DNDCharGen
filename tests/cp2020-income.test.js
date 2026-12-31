import test from 'node:test'
import assert from 'node:assert/strict'
import {roles} from '../cp2020-data.js'
import {createCP,calculateCP,readCP} from '../cp2020.js'
import {maxMoney,quote,removeItem,livingBill,payLivingBill} from '../cp2020-market.js'
import {livingCosts,livingRates,rentZones} from '../cp2020-gear.js'
import {editor,sheet} from '../cp2020-views.js'
import {income,salaryFor,readStartFund,startAmount,incomeInfo,incomePreview,incomeChange} from '../cp2020-income.js'
import {incomeSummary} from '../cp2020-income-views.js'

const hero=()=>({...createCP(),role:'media',ranks:{credibility:6},money:10.01})

test('CP2020 living prices match the catalog in all rental zones and keep the original units',()=>{
  const h={...hero(),money:maxMoney}
  const costs=Object.values(livingRates).flat()
  assert.equal(costs.length,21)
  assert.deepEqual(new Set(costs),new Set(livingCosts))
  assert.deepEqual(rentZones.map(([,m])=>m),[1,2,4,6])
  for(const item of costs){
    for(let variant=0;variant<(item.variants?.length??1);variant++){
      const line={id:item.id,qty:3,price:item.minPrice??0,variant}
      const {rows,paid}=livingBill(h,[line])
      assert.deepEqual(rows,[quote(h,item.id,line).row])
      assert.equal(paid,3*(item.price??item.minPrice)*(item.variants?.[variant][1]??1),item.id)
    }
  }
  assert.equal(h.inventory.length,0)
  const d=calculateCP(h)
  for(const html of [editor(h,d,{step:5}),sheet(h,d)])assert.match(html,/data-action="cpLiving"/)
  assert.doesNotMatch(sheet(h,d,true),/cpLiving/)
})

test('CP2020 a combined living bill uses cents, charges once, saves each item and allows individual refunds',()=>{
  const h={...hero(),money:2000},before=structuredClone(h)
  const lines=[
    {id:'g-apartment',qty:2,variant:1},{id:'g-kibble',qty:4},{id:'g-utilities',qty:1},
    {id:'g-phone-service',qty:1,price:30.17},{id:'g-maglev',qty:6},
    {id:'g-dataterm',qty:3},{id:'g-taxi',qty:2}
  ]
  assert.equal(livingBill(h,lines.slice(0,3)).paid,1100)
  assert.equal(livingBill(h,lines.slice(4)).paid,15.5)
  const preview=livingBill(h,lines)
  assert.deepEqual(h,before)
  assert.deepEqual(preview.rows.map(r=>r.paid),[800,200,100,30.17,1.5,3,11])
  assert.equal(preview.paid,1145.67)
  assert.deepEqual(payLivingBill(h,lines),preview)
  assert.equal(h.money,854.33)
  assert.equal(h.inventory.length,7)
  const restored=readCP(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(restored,h)
  assert.match(sheet(restored,calculateCP(restored),true),/комната в месяц ×2 · Умеренная зона/)
  removeItem(restored,0,true)
  assert.equal(restored.money,1654.33)
  while(restored.inventory.length)removeItem(restored,0,true)
  assert.deepEqual(restored,before)
})

test('CP2020 no partial living charges on bad rows, another system, insufficient cash or a full inventory',()=>{
  const taxi={id:'g-taxi',qty:2},meal={id:'g-kibble',qty:1}
  const h={...hero(),money:60.99}
  const reject=(lines,patch={})=>{
    const target={...h,...patch},before=structuredClone(target)
    assert.throws(()=>payLivingBill(target,lines))
    assert.deepEqual(target,before)
  }
  reject([taxi,meal])
  for(const bad of [{id:'g-house',qty:1,variant:4},{id:'g-house',qty:1},{id:'g-call',qty:0},
    {id:'g-maglev',qty:1.5},{id:'g-air',qty:'1'},{id:'g-air',qty:10000},taxi,null,
    {id:'eu-power',qty:1},{id:'w-knife',qty:1},{id:'constructor',qty:1},{id:'g-cell-service',qty:1,price:99.99}
  ])reject([taxi,bad],{money:maxMoney})
  for(const invalid of [[],{},null,undefined,Array(2)])reject(invalid)
  for(const money of [-1,0.123,NaN,'99',maxMoney+1])reject([taxi],{money})
  reject([taxi],{system:'red'})
  reject([taxi,meal],{money:61,inventory:Array(499).fill({id:'g-call',qty:1,paid:0.5})})
  h.money=61
  assert.equal(payLivingBill(h,[{...taxi,price:0,free:true},meal]).paid,61)
  assert.equal(h.money,0)
})

test('CP2020 telephone minimums apply to new bills and purchases without repricing previous saves',()=>{
  for(const [id,minimum] of [['g-cell-service',100],['g-phone-service',30]]){
    const old={...hero(),inventory:[{id,qty:2,paid:50.5}]}
    const h=readCP(old)
    assert.deepEqual(h,old)
    removeItem(h,0,true)
    assert.equal(h.money,60.51)
    for(const price of [0,minimum-0.01,minimum+0.001,undefined,NaN,'120']){
      assert.throws(()=>quote(h,id,{price}))
      assert.throws(()=>livingBill(h,[{id,qty:1,price}]))
    }
    assert.equal(quote(h,id,{price:minimum}).row.paid,minimum)
    assert.throws(()=>readCP({...old,inventory:[{id,qty:2,paid:50.51}]}))
  }
})

test('CP2020 profession table uses the active special ability and the corrected Media rank 6',()=>{
  assert.deepEqual(Object.keys(income).sort(),Object.keys(roles).sort())
  for(const [role,row] of Object.entries(income)){
    assert.equal(row.length,6)
    const h={...hero(),role}
    for(let rank=0;rank<=10;rank++){
      h.ranks[roles[role].skills[0]]=rank
      const expected=rank===0?0:rank<=5?row[0]:row[rank-5]
      assert.equal(salaryFor(role,rank),expected)
      assert.equal(incomeInfo(h).salary,expected)
      assert.equal(calculateCP(h).salary,expected)
      assert.equal(h.money,10.01)
    }
  }
  assert.equal(salaryFor('media',6),1200)
  assert.equal(salaryFor('medtech',10),15000)
  assert.equal(salaryFor('nomad',10),5000)
})

test('CP2020 start fund rounds once, adds to existing cents and records only the original roll and profession',()=>{
  const h={...hero(),role:'nomad',ranks:{family:1}},original=structuredClone(h)
  const amounts=[333.33,666.67,1000,1333.33,1666.67,2000]
  for(let face=1;face<=6;face++){
    const plan=incomePreview(h,'start',face)
    assert.equal(plan.amount,amounts[face-1])
    const change=incomeChange(h,plan)
    assert.equal(change.money,[343.34,676.68,1010.01,1343.34,1676.68,2010.01][face-1])
    assert.deepEqual(change.startFund,{role:'nomad',rank:1,face})
    assert.equal(startAmount(change.startFund),plan.amount)
  }
  assert.deepEqual(h,original)
})

test('CP2020 monthly earnings are explicit, independent of the start grant and calculated at the current rank',()=>{
  const h=hero()
  const month=incomePreview(h,'month')
  assert.equal(month.amount,1200)
  assert.deepEqual(incomeChange(h,month),{money:1210.01})
  assert.equal(h.money,10.01)
  Object.assign(h,incomeChange(h,month))
  assert.throws(()=>incomeChange(h,month))
  Object.assign(h,incomeChange(h,incomePreview(h,'start',2)))
  assert.equal(h.money,2010.01)
  h.role='solo'
  h.ranks.combatSense=7
  const saved=readCP(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(saved.startFund,{role:'media',rank:6,face:2})
  assert.equal(startAmount(saved.startFund),800)
  assert.throws(()=>incomePreview(saved,'start',1))
  assert.deepEqual(incomeChange(saved,incomePreview(saved,'month')),{money:6510.01})
  const text=incomeSummary(saved)
  assert.match(text,/Соло.*4\s?500 eb/)
  assert.match(text,/Начальный фонд зачислен.*800 eb.*Медиа.*\+6.*1к6 = 2/)
  saved.ranks={}
  assert.match(incomeSummary(saved),/Медиа/)
  assert.throws(()=>incomePreview(saved,'month'))
})

test('CP2020 older files keep their balance without an assumed grant, malformed history is rejected',()=>{
  const old=hero()
  delete old.startFund
  assert.equal(incomeInfo(old).fund,null)
  const loaded=readCP(old)
  assert.equal(loaded.money,10.01)
  assert.equal(loaded.startFund,null)
  assert.equal(readStartFund(null),null)
  const f={role:'solo',rank:10,face:6}
  assert.notEqual(readStartFund(f),f)
  for(const invalid of [{},false,[],0,'',undefined,{...f,amount:24000},{role:'solo',rank:10},
    {...f,role:'constructor'},{...f,role:['solo']},{...f,rank:0},{...f,rank:11},{...f,rank:'1'},
    {...f,face:0},{...f,face:7},{...f,face:1.5},{...f,face:'6'}]){
    assert.throws(()=>readStartFund(invalid))
    assert.throws(()=>readCP({...old,startFund:invalid}))
  }
})

test('CP2020 no grant for a missing rank, another system, invalid balances, dice or payment types',()=>{
  assert.equal(incomeSummary(createCP()),'')
  for(const patch of [{ranks:{}},{ranks:null},{role:'constructor'},{role:['solo']},{system:'red'},
    ...[0,11,-1,1.1,null,'6'].map(credibility=>({ranks:{credibility}})),
    ...[0.001,-1,NaN,Infinity,'10',maxMoney+1].map(money=>({money}))]){
    const h={...hero(),...patch}
    assert.throws(()=>incomePreview(h,'month'))
    assert.throws(()=>incomePreview(h,'start',5))
  }
  for(const face of [undefined,0,1.1,7,NaN,'2',null])assert.throws(()=>incomePreview(hero(),'start',face))
  assert.throws(()=>incomePreview(hero(),'month',1))
  assert.throws(()=>incomePreview(hero(),'unknown'))
})

test('CP2020 confirmations reject stale totals and overflow without changing cash or the grant',()=>{
  const h=hero()
  const plan=incomePreview(h,'start',3)
  for(const state of [{money:8},{role:'cop',ranks:{authority:6}},{ranks:{credibility:7}},
    {startFund:{role:'solo',rank:1,face:1}}])assert.throws(()=>incomeChange({...h,...state},plan))
  for(const change of [{amount:2000},{face:5},{after:1}])assert.throws(()=>incomeChange(h,{...plan,...change}))
  for(const args of [['month'],['start',3]]){
    h.money=maxMoney-1200
    assert.equal(incomeChange(h,incomePreview(h,...args)).money,maxMoney)
    h.money=maxMoney-1199.99
    const original=structuredClone(h)
    const over=incomePreview(h,...args)
    assert.equal(over.available,false)
    assert.throws(()=>incomeChange(h,over))
    assert.deepEqual(h,original)
  }
})
