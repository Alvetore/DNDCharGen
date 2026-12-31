import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP} from '../cp2020.js'
import {catalog,maxMoney,acquire} from '../cp2020-market.js'
import {medicalPrices,medicalBill,medicalPayment} from '../cp2020-medical-bill.js'
import {medicalBillDialog} from '../cp2020-medical-bill-views.js'

const hero=money=>({...createCP(),money})

test('CP2020 medical charges use clinic tariffs, uncovered minutes and one payment per selected course',()=>{
  assert.deepEqual(medicalPrices,{
    clinic:catalog.get('g-clinic').price,hospital:catalog.get('g-hospital').price,
    intensive:catalog.get('g-intensive-care').price,minutes:100,speed:1650,nano:1500
  })
  const h=hero(10000.23)
  acquire(h,'g-trauma-team',{})
  acquire(h,'g-hospital',{qty:2})
  h.wounds=11
  h.care={kind:'medicalTech',speed:true,nano:true,half:true}
  const original=structuredClone(h)
  const empty=medicalBill(h,{})
  assert.equal(empty.amount,0)
  assert.equal(empty.available,false)
  assert.throws(()=>medicalPayment(h,{},empty))
  assert.equal(medicalBill(h,{minutes:4}).amount,400)
  const items={clinic:2,hospital:3,intensive:2,minutes:7,speed:true,nano:true}
  const bill=medicalBill(h,items)
  assert.deepEqual(bill,{items,amount:7150,before:8900.23,after:1750.23,available:true})
  const change=medicalPayment(h,items,bill)
  assert.deepEqual(change,{money:1750.23})
  assert.deepEqual(h,original)
  Object.assign(h,change)
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),{...original,...change})
  assert.throws(()=>medicalPayment(h,items,bill))
})

test('CP2020 medical charges check the cash balance in cents and never alter inventory',()=>{
  const items={hospital:2,speed:true}
  for(const money of [2249.99,2250,2250.01,maxMoney]){
    const h=hero(money)
    h.inventory=Array.from({length:500},()=>({id:'g-hospital',qty:1,paid:0}))
    const before=structuredClone(h)
    const bill=medicalBill(h,items)
    assert.equal(bill.available,money>=2250)
    if(bill.available)assert.deepEqual(medicalPayment(h,items,bill),{money:Math.round((money-2250)*100)/100})
    else {
      assert.equal(bill.after,-0.01)
      assert.throws(()=>medicalPayment(h,items,bill),/наличных/)
    }
    assert.deepEqual(h,before)
  }
})

test('CP2020 medical payments reject malformed input, stale cash, equal-price substitutions and tampered totals',()=>{
  const h=hero(1000.27)
  const items={clinic:2,hospital:1}
  const bill=medicalBill(h,items)
  for(const money of [0.001,-1,NaN,Infinity,'10',maxMoney+1])assert.throws(()=>medicalBill(hero(money),items))
  assert.throws(()=>medicalBill({...h,system:'red'},items))
  for(const bad of [false,null,[],1,'1',{price:1},{constructor:1},{speed:'1'},{nano:0}]){
    assert.throws(()=>medicalBill(h,bad))
  }
  for(const key of ['clinic','hospital','intensive','minutes']){
    for(const n of [undefined,NaN,-1,1.1,null,'3',false,Infinity,Number.MAX_SAFE_INTEGER]){
      assert.throws(()=>medicalBill(h,{[key]:n}))
    }
  }
  for(const patch of [{amount:1},{before:1000},{after:999},{items:null}]){
    assert.throws(()=>medicalPayment(h,items,{...bill,...patch}))
  }
  assert.throws(()=>medicalPayment(hero(1001.27),items,bill))
  assert.throws(()=>medicalPayment(h,{minutes:7},bill))
  items.clinic=0
  items.minutes=4
  assert.throws(()=>medicalPayment(h,items,bill))
  assert.equal(h.money,1000.27)
})

test('CP2020 medical bill dialog resets on payment, protects against double clicks and cancels without side effects',()=>{
  const h=hero(2400.01)
  h.wounds=9
  h.care={kind:'medicalTech',half:false,speed:true,nano:false}
  const before=structuredClone(h)
  let html,renders=0,warning
  const fields={}
  const root={querySelector:key=>fields[key.split('"')[1]]}
  medicalBillDialog(h,{
    modal:{querySelector:()=>root},render(){renders++},toast(message){warning=message},
    show(title,body){
      html=body
      for(const [,key] of html.matchAll(/data-bill="(\w+)"/g)){
        fields[key]={value:'0',checked:false,focus(){},get valueAsNumber(){return Number(this.value)}}
      }
    }
  })
  assert.match(html,/cp2020\/rule\/medicalBill/)
  assert.match(html,/назначено · Спидхил\./)
  assert.equal(fields.preview.disabled,true)
  fields.minutes.value='25'
  fields.fields.oninput()
  assert.equal(fields.preview.disabled,true)
  assert.match(fields.total.innerHTML,/Не хватает/)
  fields.minutes.value='4'
  fields.speed.checked=true
  fields.fields.oninput()
  assert.equal(fields.preview.disabled,false)
  fields.preview.onclick()
  assert.match(fields.total.innerHTML,/4 × 100 eb = 400 eb/)
  fields.cancel.onclick()
  fields.confirm.onclick()
  assert.equal(fields.minutes.value,'4')
  assert.deepEqual(h,before)
  fields.preview.onclick()
  h.money++
  fields.confirm.onclick()
  assert.equal(h.money,2401.01)
  assert.match(fields.result.textContent,/изменились/)
  h.money=before.money
  fields.preview.onclick()
  fields.confirm.onclick()
  fields.confirm.onclick()
  assert.equal(renders,1)
  assert.equal(h.money,350.01)
  assert.equal(fields.minutes.value,'0')
  assert.equal(fields.speed.checked,false)
  assert.equal(fields.preview.disabled,true)
  fields.undo.onclick()
  fields.undo.onclick()
  assert.equal(renders,2)
  assert.deepEqual(h,before)
  fields.nano.checked=true
  fields.preview.onclick()
  fields.confirm.onclick()
  h.money=1
  fields.undo.onclick()
  assert.match(warning,/Отмена недоступна/)
  assert.equal(h.money,1)
})
