import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateCP,changeCP,createCP,readCP,skillBase} from '../cp2020.js'
import {incomingHit} from '../cp2020-hit.js'
import {acquire,drugStock} from '../cp2020-market.js'
import {careRate} from '../cp2020-care.js'
import {drugPlan,drugResult,elapseDrugs,newDrugs,readDrugs,speedheal,speedLeft,turns} from '../cp2020-drug-effects.js'

const week=7*turns.day
const dose=(h,id,options={})=>drugResult(h,id,{duration:1,...options})
function apply(h,id,options){
  const result=dose(h,id,options)
  Object.assign(h,result.changes)
  return result
}
const tick=(h,n,unit)=>Object.assign(h,elapseDrugs(h,n,unit))
const patient=speed=>({...createCP(),wounds:3,care:{kind:'medicalTech',half:true,speed,nano:true}})

test('CP2020 legacy care does not invent a Speedheal roll and new heroes own their own timers',()=>{
  const h=patient(true)
  delete h.drugs
  const restored=readCP(h)
  assert.deepEqual(restored.drugs,newDrugs())
  assert.equal(calculateCP(restored).current.ref,restored.stats.ref)
  assert.equal(careRate(restored.care),3)
  assert.deepEqual(elapseDrugs(restored,1,'day'),{})
  acquire(restored,speedheal,{qty:1,free:true})
  assert.throws(()=>drugPlan(restored,speedheal,0))
  assert.equal(dose(restored,speedheal,{risk:5}).changes.care,undefined)
  apply(restored,speedheal,{risk:5})
  assert.equal(drugStock(restored.inventory[0]),1)
  assert.deepEqual(createCP().drugs,newDrugs())
})

test('CP2020 import validates effect-specific fields, units, durations and permanent losses',()=>{
  const h=createCP()
  const speed={id:speedheal,face:6,hours:7,left:week}
  const boost={id:'g-boost',affected:false,left:7*turns.hour}
  const glass={id:'g-blue-glass',affected:true,left:7*turns.minute}
  const turn={id:'g-syncomp',left:7}
  const valid={active:[speed,boost,glass,turn],refLoss:10,empLoss:10}
  const copy=readCP({...h,drugs:valid})
  assert.deepEqual(copy.drugs,valid)
  copy.drugs.active[0].left=2
  assert.equal(speed.left,week)
  const invalid=drugs=>assert.throws(()=>readCP({...h,drugs}),/Cyberpunk 2020/)
  for(const drugs of [null,[],{},true,{...valid,active:null},{...valid,stun:20}])invalid(drugs)
  for(const loss of [-1,11,0.5,true,'1',NaN]){
    invalid({...valid,refLoss:loss})
    invalid({...valid,empLoss:loss})
  }
  for(const row of [speed,boost,glass,turn]){
    for(const left of [0,-1,row.left+1,1.5,'1',Infinity])invalid({...valid,active:[{...row,left}]})
  }
  for(const row of [null,{},[],{...turn,id:'g-medkit'},{...turn,id:'unknown'},{...turn,affected:true},
    {...speed,face:0},{...speed,face:7},{...speed,hours:1},{...speed,hours:8},
    {...boost,affected:1},{id:glass.id,left:3}])invalid({...valid,active:[row]})
  invalid({...valid,active:[speed,speed]})
  const full=Array(50).fill(turn)
  assert.equal(readDrugs({...valid,active:full}).active.length,50)
  invalid({...valid,active:[...full,turn]})
  h.drugs.active=full
  assert.throws(()=>drugPlan(h,'g-stim'))
})

test('CP2020 effect plans reject bad dice, side inputs, foreign systems and invalid stock slots',()=>{
  const h=createCP()
  const before=structuredClone(h)
  for(const id of ['g-medkit','constructor','',null])assert.throws(()=>drugPlan(h,id))
  assert.throws(()=>drugPlan({...h,system:'red'},'g-boost'))
  assert.throws(()=>drugPlan(h,speedheal))
  for(const index of [0,-1,1.5,'1'])assert.throws(()=>drugPlan(h,'g-smash',index))
  for(const duration of [undefined,0,7,'4',1.5,NaN])assert.throws(()=>dose(h,'g-stim',{duration}))
  for(const risk of [undefined,0,11,'1',1.5])assert.throws(()=>dose(h,'g-blue-glass',{risk}))
  assert.throws(()=>dose(h,'g-boost',{dependent:1}))
  for(const data of [{risk:1},{empathy:3},{dependent:true}])assert.throws(()=>dose(h,'g-stim',data))
  assert.throws(()=>dose(patient(false),speedheal,{risk:7}))
  for(const unit of ['constructor','week',null,1])assert.throws(()=>elapseDrugs(h,1,unit))
  for(const n of [0,-1,week+1,1.5,'2'])assert.throws(()=>elapseDrugs(h,n,'turn'))
  assert.throws(()=>elapseDrugs({...h,system:'red'},1,'turn'))
  assert.deepEqual(h,before)
})

test('CP2020 one Smash pack supplies six cans and a failed risk roll never spends more than one',()=>{
  const h=createCP()
  h.money=100.25
  acquire(h,'g-smash',{qty:1})
  assert.equal(h.money,0.25)
  assert.equal(drugStock(h.inventory[0]),6)
  assert.throws(()=>drugPlan(h,'g-stim',0))
  for(let n=0;n<6;n++){
    const before=structuredClone(h)
    const result=dose(h,'g-smash',{index:0,risk:8+n%2})
    assert.equal(result.target,8)
    assert.equal(result.failed,n%2===1)
    assert.deepEqual(h,before)
    Object.assign(h,result.changes)
    assert.equal(drugStock(h.inventory[0]),5-n)
    assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
  }
  assert.throws(()=>dose(h,'g-smash',{index:0,risk:10}))
  assert.equal(h.money,0.25)
  assert.equal(h.drugs.active.length,6)
})

test('CP2020 mixed turn, minute and hour clocks retain partial periods and expire exactly on the deadline',()=>{
  const h=createCP()
  assert.deepEqual(turns,{turn:1,minute:6,hour:360,day:8640})
  apply(h,'g-syncomp')
  apply(h,'g-stim')
  apply(h,'g-synthcoke',{duration:6})
  apply(h,'g-boost')
  const before=structuredClone(h)
  const delta=elapseDrugs(h,1,'turn')
  assert.deepEqual(h,before)
  Object.assign(h,delta)
  const left=()=>h.drugs.active.map(x=>x.left)
  assert.deepEqual(left(),[1,11,41,719])
  tick(h,1,'minute')
  assert.deepEqual(left(),[5,35,713])
  tick(h,5,'turn')
  assert.deepEqual(left(),[30,708])
  tick(h,1,'hour')
  assert.deepEqual(left(),[348])
  tick(h,348,'turn')
  assert.deepEqual(h.drugs,newDrugs())
})

test('CP2020 Speedheal has a separate duration and weekly penalty even if care is interrupted',()=>{
  for(const [risk,penalty] of [[1,1],[2,1],[3,1],[4,1],[5,1],[6,2]]){
    const h=patient(false)
    acquire(h,speedheal,{free:true})
    const before=structuredClone(h)
    const result=dose(h,speedheal,{duration:3,risk,index:0})
    assert.deepEqual(h,before)
    assert.deepEqual(result.entry,{id:speedheal,left:week,face:risk,hours:4})
    Object.assign(h,result.changes)
    assert.equal(drugStock(h.inventory[0]),0)
    assert.deepEqual(h.care,{...before.care,speed:true})
    assert.equal(speedLeft(h.drugs.active[0]),4*turns.hour)
    tick(h,4,'hour')
    assert.equal(speedLeft(h.drugs.active[0]),0)
    assert.equal(calculateCP(h).current.ref,8-penalty)
    assert.throws(()=>drugPlan(h,speedheal))
    changeCP(h,'wounds',0)
    assert.equal(h.care,null)
    assert.deepEqual(readCP(h),h)
    tick(h,week-4*turns.hour-1,'turn')
    assert.equal(h.drugs.active[0].left,1)
    assert.equal(calculateCP(h).current.ref,8-penalty)
    tick(h,1,'turn')
    assert.deepEqual(h.drugs,newDrugs())
    assert.equal(calculateCP(h).current.ref,8)
  }
  const h=patient(false)
  apply(h,speedheal,{risk:3})
  tick(h,7,'day')
  assert.deepEqual(h.drugs,newDrugs())
  assert.equal(careRate(h.care),3)
})

test('CP2020 Boost does not stack and loses its bonus with dependency, flashes stack only on 1 to 3',()=>{
  const h=createCP()
  apply(h,'g-boost',{dependent:true})
  assert.equal(calculateCP(h).current.int,7)
  apply(h,'g-boost')
  apply(h,'g-boost')
  assert.equal(calculateCP(h).current.int,8)
  for(const risk of [4,10,3,1]){
    const {entry}=apply(h,'g-blue-glass',{risk})
    assert.equal(entry.affected,risk<=3)
  }
  assert.equal(calculateCP(h).current.int,6)
  tick(h,2,'minute')
  assert.equal(calculateCP(h).current.int,8)
  tick(h,2,'hour')
  assert.equal(calculateCP(h).current.int,7)
})

test('CP2020 temporary modifiers precede wound division and never change character creation budgets',()=>{
  const h=createCP(),before=calculateCP(h)
  apply(h,'g-syncomp')
  apply(h,'g-syncomp')
  apply(h,'g-boost')
  apply(h,'g-black-lace',{risk:8})
  apply(h,'g-black-lace',{risk:1})
  for(const [wounds,ref,int,cool] of [[0,6,8,9],[5,4,8,9],[9,3,4,5],[13,2,3,3]]){
    changeCP(h,'wounds',wounds)
    const d=calculateCP(h)
    assert.deepEqual([d.current.ref,d.current.int,d.current.cool],[ref,int,cool])
    assert.equal(d.initiative,ref)
    assert.equal(skillBase(h,d,'brawling'),ref)
    assert.equal(skillBase(h,d,'awareness'),int)
    assert.deepEqual(d.budgets,before.budgets)
  }
  changeCP(h,'wounds',0)
  for(let i=0;i<10;i++){
    apply(h,'g-syncomp')
    apply(h,'g-blue-glass',{risk:2})
  }
  const d=calculateCP(h)
  assert.equal(d.current.int,1)
  assert.equal(d.current.ref,1)
  assert.deepEqual(h.stats,createCP().stats)
})

test('CP2020 Dorph risk on 1 permanently reduces REF, while stun protection is temporary and non-stacking',()=>{
  const h=createCP()
  apply(h,'g-dorph',{risk:2})
  assert.equal(h.drugs.refLoss,0)
  apply(h,'g-dorph',{risk:1})
  apply(h,'g-dorph',{risk:1})
  assert.equal(calculateCP(h).stun,10)
  assert.equal(calculateCP(h).current.ref,6)
  tick(h,2,'turn')
  assert.equal(calculateCP(h).stun,8)
  assert.equal(calculateCP(h).current.ref,6)
  assert.deepEqual(h.drugs,{refLoss:2,empLoss:0,active:[]})
  h.drugs.refLoss=10
  apply(h,'g-dorph',{risk:1})
  assert.equal(h.drugs.refLoss,10)
  assert.equal(calculateCP(h).current.ref,1)
})

test('CP2020 Black Lace saves against current BODY and permanently lowers EMP without rewriting humanity loss',()=>{
  const h=createCP()
  h.nwCold=3
  h.loss=12.5
  const before=structuredClone(h)
  const id='g-black-lace'
  const safe=dose(h,id,{risk:7})
  assert.equal(safe.target,7)
  assert.equal(safe.failed,false)
  assert.throws(()=>dose(h,id,{risk:7,empathy:1}))
  for(const empathy of [undefined,0,7,'1',2.5])assert.throws(()=>dose(h,id,{risk:8,empathy}))
  assert.deepEqual(h,before)
  const failed=apply(h,id,{risk:8,empathy:3})
  assert.equal(failed.failed,true)
  tick(h,2,'hour')
  const d=calculateCP(h)
  assert.equal(d.current.emp,2)
  assert.equal(d.humanity,17.5)
  assert.equal(h.loss,12.5)
  assert.equal(h.stats.emp,6)
  assert.deepEqual(readCP(h),h)
  apply(h,id,{risk:10,empathy:6})
  apply(h,id,{risk:10,empathy:6})
  assert.equal(h.drugs.empLoss,10)
  assert.equal(calculateCP(h).current.emp,0)
  assert.ok(calculateCP(h).issues.some(issue=>issue.includes('киберпсихоз')))
})

test('CP2020 Black Lace suppresses only stun saves, takes precedence over Dorph and expires',()=>{
  const h=createCP()
  apply(h,'g-dorph',{risk:2})
  apply(h,'g-black-lace',{risk:8})
  assert.equal(calculateCP(h).stun,null)
  const hit=()=>incomingHit(h,{zone:'rightArm',kind:'normal',damage:16})
  assert.deepEqual(hit().saves,[['Смерть · потеря конечности',8],['Смерть · в конце раунда',8]])
  tick(h,2,'hour')
  assert.equal(calculateCP(h).stun,8)
  assert.deepEqual(hit().saves,[['Смерть · потеря конечности',8],['Оглушение',5],['Смерть · в конце раунда',8]])
})
