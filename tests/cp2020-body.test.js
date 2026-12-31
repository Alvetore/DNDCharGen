import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,calculateCP,skillBase} from '../cp2020.js'
import {acquire,removeItem,quote,catalog,readInventory} from '../cp2020-market.js'
import {bankParts,bankReward,appearances,bodyRollKind,bodyRollResult} from '../cp2020-gear.js'
import {cpGuide,itemKey} from '../cp2020-book.js'
import {sheet} from '../cp2020-views.js'
import {askCPCheck} from '../cp2020-check-views.js'
import {surgeryResult} from '../cp2020-surgery.js'
import {careProfile,recover} from '../cp2020-care.js'

const patient=()=>({...createCP(),money:50000.23})
const reload=h=>readCP(JSON.parse(JSON.stringify(h)))
const arm='g-bank-arm',leg='g-bank-leg',skin='g-sculpt-skin'
const bank=id=>catalog.get('g-bank-'+id)
const rendered=h=>[sheet(h,calculateCP(h)),sheet(h,calculateCP(h),true)]

test('CP2020 p.120 separates sale prices and rewards in every condition from the flat p.68 service',()=>{
  const h=patient()
  assert.equal(bankParts.length,6)
  assert.deepEqual(bankParts.map(item=>[item.price??item.priceText,item.reward]),
    [[1000,500],[1200,600],[1400,700],[400,200],[1000,800],['400–600 eb',[200,300]]])
  assert.equal(quote(h,'g-cloned-limb').row.paid,1500)
  for(const [variant,factor] of [1,0.5,2,4].entries()){
    assert.equal(quote(h,arm,{variant}).row.paid,1000*factor)
    assert.equal(quote(h,leg,{variant}).row.paid,1200*factor)
    assert.equal(quote(h,'g-bank-eyes',{variant}).row.paid,1000*factor)
    assert.equal(bankReward(bank('eyes'),variant),variant===3?'':800*factor+' eb')
    assert.equal(bankReward(bank('other'),variant),variant===3?'':200*factor+'–'+300*factor+' eb')
  }
  assert.deepEqual(h,patient())
})

test('CP2020 bank price ranges apply before grading and cash rounds exactly once to cents',()=>{
  const h=patient(),id='g-bank-other'
  for(const price of [0,399.99,600.01,400.001,NaN,undefined,'500'])
    assert.throws(()=>acquire(h,id,{price,variant:1}))
  for(const [price,variant,paid] of [[400.01,1,200.01],[600,1,300],[478.13,0,478.13],[493.25,2,986.5],[555.55,3,2222.2]]){
    const row=acquire(h,id,{price,variant})
    assert.equal(row.paid,paid)
    assert.deepEqual(reload(h),h)
    removeItem(h,0,true)
    assert.deepEqual(h,patient())
  }
  for(const paid of [199.99,300.01])assert.throws(()=>readInventory([{id,variant:1,paid,qty:1}]))
  assert.throws(()=>readInventory([{id,variant:3,paid:1600.01,qty:1}]))
})

test('CP2020 limb availability uses the d10 boundaries, never rolls for a vat or other organs and does not heal',()=>{
  for(const id of [arm,leg]){
    const h=patient()
    h.wounds=11
    h.care={kind:'firstAid',half:true}
    const before=structuredClone(h)
    for(let face=1;face<=10;face++){
      const bodyRoll={face},item=catalog.get(id)
      const result=bodyRollResult(item,0,bodyRoll)
      assert.equal(result.available,face>3)
      if(face<=3){
        assert.throws(()=>acquire(h,id,{bodyRoll}),/нет в наличии/)
        assert.throws(()=>acquire(h,id,{bodyRoll,free:true}))
        assert.deepEqual(h,before)
        continue
      }
      const row=acquire(h,id,{bodyRoll})
      assert.deepEqual(row.bodyRoll,{face})
      assert.notEqual(row.bodyRoll,bodyRoll)
      assert.equal(h.wounds,11)
      assert.deepEqual(h.care,before.care)
      assert.equal(h.money,before.money-item.price)
      for(const html of rendered(h))assert.match(html,face<=5?/небольшой дефект/:/без замечаний/)
      assert.deepEqual(reload(h),h)
      removeItem(h,0,true)
      assert.deepEqual(h,before)
    }
    assert.equal(bodyRollKind(catalog.get(id),3),undefined)
    assert.throws(()=>acquire(h,id,{variant:3,bodyRoll:{face:10}}))
  }
  for(const id of ['heart','liver','eyes','other'])assert.equal(bodyRollKind(bank(id),0),undefined)
})

test('CP2020 skin risk stores the chosen number and die, without borrowing pharmaceutical damage',()=>{
  const h=patient()
  const before=structuredClone(h)
  const row=acquire(h,skin,{bodyRoll:{risk:10,face:10}})
  assert.equal(row.paid,10000)
  assert.equal(h.wounds,0)
  assert.deepEqual(h.drugs,before.drugs)
  assert.deepEqual(reload(h),h)
  for(const html of rendered(h))assert.match(html,/выбрано 10 · рак кожи/)
  removeItem(h,0,true)
  assert.deepEqual(h,before)
  acquire(h,skin,{free:true,bodyRoll:{risk:2,face:1}})
  for(const html of rendered(h))assert.match(html,/выбрано 2 · без осложнений/)
  assert.deepEqual(reload(h),h)
})

test('CP2020 body roll data cannot cross items, sources or limits on purchase and import',()=>{
  const h=patient()
  for(const [id,bodyRoll] of [[arm,{face:1}],[leg,{face:5,risk:2}],[arm,{face:6,extra:1}],
    ['g-bank-other',{face:4}],['g-cloned-limb',{face:6}],['g-blank',{face:9}],
    [skin,{}],[skin,null],[skin,undefined],[skin,[]],[skin,{face:5}],[skin,{face:2,risk:1,paid:2}]]){
    assert.throws(()=>acquire(h,id,{bodyRoll,free:true}))
    assert.throws(()=>readInventory([{id,bodyRoll,paid:0,qty:1,variant:0}]))
  }
  for(const value of [0,11,-2,NaN,1.3,'4',true,null]){
    assert.throws(()=>acquire(h,arm,{bodyRoll:{face:value}}))
    assert.throws(()=>acquire(h,skin,{bodyRoll:{face:1,risk:value}}))
    assert.throws(()=>acquire(h,skin,{bodyRoll:{face:value,risk:1}}))
  }
  assert.throws(()=>acquire(h,arm,{qty:2}))
  assert.throws(()=>acquire(h,skin,{qty:2}))
  assert.throws(()=>acquire(h,arm,{variant:4}))
  assert.deepEqual(h,patient())
  assert.throws(()=>readInventory([{id:arm,variant:3,qty:1,paid:4000,bodyRoll:{face:6}}]))
  assert.throws(()=>readInventory([{id:skin,qty:1,paid:100,bodyRoll:{face:10,risk:10}}]))
})

test('CP2020 p.121 sculpting changes current ATTR and REF, stacks with European services and respects wounds',()=>{
  const h=patient(),start=calculateCP(h)
  assert.equal(acquire(h,'g-sculpt-attr',{qty:4}).paid,2400)
  assert.equal(acquire(h,'g-sculpt-limbs').paid,8000)
  assert.equal(acquire(h,'g-sculpt-tail').paid,3000)
  assert.equal(acquire(h,'g-sculpt-face').paid,5000)
  assert.equal(calculateCP(h).current.attr,9)
  assert.equal(calculateCP(h).current.ref,6)
  assert.equal(calculateCP(h).initiative,start.initiative-2)
  assert.equal(skillBase(h,calculateCP(h),'handgun'),skillBase(h,start,'handgun')-2)
  assert.deepEqual(calculateCP(h).budgets,start.budgets)
  assert.deepEqual(h.stats,patient().stats)
  assert.equal(calculateCP(h).loss,0)
  assert.equal(calculateCP(h).humanity,start.humanity)
  assert.throws(()=>acquire(h,'g-sculpt-limbs',{free:true}))
  assert.throws(()=>readInventory([...h.inventory,h.inventory[1]]))
  for(const html of rendered(h)){
    assert.match(html,/ПРВЛ \+4/)
    assert.match(html,/РЕФ −2/)
    assert.match(html,/230 г/)
  }
  acquire(h,'eu-bio-attr',{qty:3,free:true})
  acquire(h,'eu-bio-ref',{free:true})
  assert.equal(calculateCP(h).current.attr,12)
  assert.equal(calculateCP(h).current.ref,7)
  h.wounds=10
  assert.equal(calculateCP(h).current.ref,4)
  assert.deepEqual(reload(h),h)
  while(h.inventory.length)removeItem(h,0,true)
  assert.deepEqual(h,{...patient(),wounds:10})
})

test('CP2020 all four detection difficulties link back to the rule and support clean print',()=>{
  const h=patient()
  assert.deepEqual(appearances.map(item=>[item.price,item.detect]),[[1200,15],[2400,20],[3600,25],[5000,30]])
  for(const {id,detect} of appearances){
    acquire(h,id)
    const [screen,print]=rendered(h)
    assert.match(screen,/data-action="cpDetect"/)
    assert.doesNotMatch(print,/data-action="cpDetect"/)
    assert.ok(print.includes('СЛ '+detect))
  }
  for(const [key,items] of [['bodyBank',bankParts],['sculpting',appearances]]){
    const rule='cp2020/rule/'+key
    for(const {id} of items){
      assert.ok(cpGuide.book.get(rule).related.includes(itemKey(id)))
      assert.ok(cpGuide.book.get(itemKey(id)).related.includes(rule))
    }
  }
  assert.deepEqual(reload(h),h)
})

test('CP2020 standard d10 checks only ask for critical or fumble dice when needed and respect cancellation',()=>{
  for(const manual of [true,false])for(const face of [1,3,10]){
    let calls=0
    const values=[face,8],result=[]
    const ask=(_label,groups,done)=>{
      calls++
      assert.deepEqual(groups,[{sides:10,count:1}])
      done(()=>values.shift(),manual?[face]:undefined)
    }
    askCPCheck(ask,'Проверка',(...args)=>result.push(args))
    assert.deepEqual(result,face===3?[[3]]:[[face,8]])
    assert.equal(calls,manual&&face!==3?2:1)
  }
  let calls=0
  askCPCheck((_label,_groups,done)=>{if(++calls===1)done(()=>10,[10])},'Проверка',()=>assert.fail())
  assert.equal(calls,2)
})

test('CP2020 post-surgery day estimate is consistent with nanotech recovery',()=>{
  for(const id of [null,'c-antibodies','c-nanosurgeons']){
    const h=patient()
    if(id)acquire(h,id,{free:true},()=>1)
    Object.assign(h,surgeryResult(h,'М',[6]).changes)
    const {rate}=careProfile(h.care,h.inventory)
    assert.equal(rate,id?2:1)
    const days=Math.ceil(h.wounds/rate)
    assert.ok(recover(h,days-1).changes.wounds>0)
    assert.equal(recover(h,days).changes.wounds,0)
  }
})
