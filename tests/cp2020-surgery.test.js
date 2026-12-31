import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,calculateCP,readCP} from '../cp2020.js'
import {acquire} from '../cp2020-market.js'
import {recover,stable} from '../cp2020-care.js'
import {surgeryPlan,surgeryResult} from '../cp2020-surgery.js'
import {surgeryDialog} from '../cp2020-surgery-views.js'

test('CP2020 surgical codes match clinic, time, fee, difficulty and damage on pp. 118–119',()=>{
  const h=createCP()
  for(const [code,place,hours,fee,dc,count] of [
    ['Н',/Медпункт/,1,0,10,0],['М',/клиника/,2,500,15,1],
    ['ЗН',/хирургическим/,4,1500,20,2],['КР',/хирургическим/,6,2500,25,3]
  ]){
    const plan=surgeryPlan(h,code)
    assert.match(plan.facility,place)
    assert.deepEqual([plan.hours,plan.fee,plan.dc],[hours,fee,dc])
    assert.deepEqual(plan.dice,count?{count,sides:6,bonus:1}:null)
    for(let n=1;n<=6;n++)assert.equal(surgeryResult(h,code,Array(count).fill(n)).damage,count*n+1)
  }
})

test('CP2020 paid cyberarm uses its actual code, bypasses armor and BTM and starts ordinary medical care',()=>{
  const h=createCP()
  h.money=5500.03
  acquire(h,'c-cyberarm',{},()=>3)
  assert.equal(h.money,0.03)
  h.armor.rightArm=50
  const before=structuredClone(h)
  const plan=surgeryPlan(h,'c-cyberarm')
  assert.equal(plan.code,'КР')
  assert.equal(plan.fee,2500)
  const {damage,changes}=surgeryResult(h,'c-cyberarm',[4,1,5])
  assert.deepEqual(h,before)
  assert.equal(damage,11)
  assert.deepEqual(changes,{wounds:11,care:{kind:'medicalTech',half:false,speed:false,nano:false}})
  Object.assign(h,changes)
  assert.equal(calculateCP(h).wound,'Критическое')
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
  Object.assign(h,recover(h,7).changes)
  assert.equal(calculateCP(h).wound,'Лёгкое')
  Object.assign(h,recover(h,4).changes)
  assert.deepEqual(h,before)
})

test('CP2020 high surgical damage is under care, pre-existing wounds are estimate-only',()=>{
  const h=createCP()
  Object.assign(h,surgeryResult(h,'КР',[6,6,6]).changes)
  assert.equal(h.wounds,19)
  assert.ok(stable(h))
  assert.equal(calculateCP(h).death,null)
  for(const [wounds,care] of [[19,h.care],[5,{kind:'firstAid',half:true}],[15,{kind:'stabilize'}],[40,null]]){
    const patient={...h,wounds,care}
    const before=structuredClone(patient)
    assert.deepEqual(surgeryResult(patient,'ЗН',[6,6]),{damage:13,changes:null})
    assert.deepEqual(patient,before)
  }
})

test('CP2020 surgery rejects other systems, absent or uncoded items, invalid rolls and inconsistent patients',()=>{
  const h=createCP()
  acquire(h,'c-chip-grooming',{free:true})
  acquire(h,'g-medkit',{free:true})
  for(const choice of ['c-cyberarm','g-medkit','c-chip-grooming','constructor','__proto__','H',['Н'],null]){
    assert.throws(()=>surgeryResult(h,choice))
  }
  for(const fields of [{system:'red'},{inventory:null},{care:{kind:'stabilize'}},{wounds:-1},{wounds:41},{wounds:'0'}]){
    assert.throws(()=>surgeryResult({...h,...fields},'Н'))
  }
  for(const faces of [[1],[],[1,2,3],['2',5],[1.5,2],[0,2],[6,7],Array(2),null,'34']){
    assert.throws(()=>surgeryResult(h,'ЗН',faces))
  }
  assert.throws(()=>surgeryResult(h,'Н',[1]))
})

function dialog(h){
  const fields={},messages=[]
  const root={isConnected:true,querySelector:key=>fields[key.split('"')[1]]}
  const modal={open:true,querySelector:()=>root,close(){this.open=false}}
  let dice
  surgeryDialog(h,{
    modal,render(){},toast:msg=>messages.push(msg),
    askDice(_,groups,done){dice={groups,done}},
    show(_,html){
      for(const [,key] of html.matchAll(/data-surgery="(\w+)"/g))fields[key]={focus(){},replaceChildren(){}}
      fields.choice.value='Н'
    }
  })
  return {fields,messages,modal,dice:()=>dice}
}

test('CP2020 surgery requests individual dice, discards pending rolls on cancel or code change and can undo once',()=>{
  const h=createCP(),before=structuredClone(h)
  const {fields:f,dice,modal}=dialog(h)
  f.roll.onclick()
  assert.equal(dice(),undefined)
  assert.equal(f.confirm.hidden,false)
  f.cancel.onclick()
  f.confirm.onclick()
  assert.deepEqual(h,before)
  f.choice.value='КР'
  f.choice.onchange()
  f.roll.onclick()
  assert.deepEqual(dice().groups,[{count:3,sides:6}])
  assert.deepEqual(h,before)
  dice().done(()=>4)
  assert.match(f.result.innerHTML,/4 \+ 4 \+ 4 \+ 1 = 13/)
  f.choice.value='М'
  f.choice.onchange()
  f.confirm.onclick()
  assert.deepEqual(h,before)
  f.roll.onclick()
  dice().done(()=>6)
  assert.deepEqual(h,before)
  f.confirm.onclick()
  assert.equal(h.wounds,7)
  f.confirm.onclick()
  assert.equal(h.wounds,7)
  f.undo.onclick()
  assert.deepEqual(h,before)
  assert.equal(modal.open,false)
})

test('CP2020 surgery never overwrites later wounds, removed implants or a different care plan',()=>{
  const h=createCP()
  acquire(h,'c-biomonitor',{free:true})
  const {fields:f,messages}=dialog(h)
  f.choice.value='c-biomonitor'
  f.choice.onchange()
  f.roll.onclick()
  h.inventory.pop()
  f.confirm.onclick()
  assert.equal(h.wounds,0)
  assert.equal(messages.length,1)
  f.choice.value='Н'
  f.choice.onchange()
  f.roll.onclick()
  h.wounds=16
  f.confirm.onclick()
  assert.equal(h.wounds,16)
  assert.equal(h.care,null)
  f.cancel.onclick()
  f.roll.onclick()
  assert.equal(f.confirm.hidden,true)
  assert.match(f.result.innerHTML,/Рефери/)
  h.wounds=0
  f.cancel.onclick()
  f.roll.onclick()
  f.confirm.onclick()
  h.care=null
  f.undo.onclick()
  assert.equal(h.wounds,1)
  assert.equal(h.care,null)
  assert.equal(messages.length,3)
})
