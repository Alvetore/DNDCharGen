import test from 'node:test'
import assert from 'node:assert/strict'
import {roles} from '../cp2020-data.js'
import {createCP,calculateCP,readCP} from '../cp2020.js'
import {maxMoney} from '../cp2020-market.js'
import {income,salaryFor,readStartFund,startAmount,incomeInfo,incomePreview,incomeChange} from '../cp2020-income.js'
import {incomeSummary} from '../cp2020-income-views.js'

const hero=()=>({...createCP(),role:'media',ranks:{credibility:6},money:10.01})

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
