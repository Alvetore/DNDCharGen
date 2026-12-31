import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateCP,changeCP,createCP,readCP} from '../cp2020.js'
import {careKinds,carePlan,careRate,readCare,recover,resolveCare,stable,traumaArrival,deathStage,resuscitate,untreatedDay} from '../cp2020-care.js'
import {incomingHit} from '../cp2020-hit.js'
import {acquire,drugStock} from '../cp2020-market.js'
import {drugResult,turns} from '../cp2020-drug-effects.js'
import {sheet,action} from '../cp2020-views.js'
import {cpGuide} from '../cp2020-book.js'
import {careDialog} from '../cp2020-care-views.js'

const patient=wounds=>({...createCP(),wounds})
const stabilize={kind:'stabilize',base:12}
const first={kind:'firstAid',base:12}
const med={kind:'medicalTech',base:12}
const apply=(h,result)=>Object.assign(h,result.changes)

test('CP2020 days of care advance effects once independently of wounds and preserve permanent losses',()=>{
  const h=patient(3)
  apply(h,resolveCare(h,med,4))
  apply(h,drugResult(h,'g-speedheal',{duration:3,risk:6}))
  apply(h,drugResult(h,'g-dorph',{duration:1,risk:1}))
  const current=structuredClone(h)
  const plan=recover(h,2)
  assert.deepEqual(h,current)
  apply(h,plan)
  assert.equal(h.wounds,0)
  assert.equal(h.care,null)
  assert.equal(h.drugs.refLoss,1)
  assert.deepEqual(h.drugs.active,[{id:'g-speedheal',face:6,hours:4,left:turns.day*5}])
  assert.equal(calculateCP(h).current.ref,5)
  assert.deepEqual(readCP(h),h)
  changeCP(h,'wounds',17)
  apply(h,resolveCare(h,stabilize,5))
  apply(h,untreatedDay(h,7))
  assert.equal(h.drugs.active[0].left,turns.day*4)
  assert.equal(stable(h),true)
  apply(h,untreatedDay(h,8))
  assert.equal(h.drugs.active[0].left,turns.day*3)
  assert.equal(stable(h),false)
  apply(h,resolveCare(h,stabilize,7))
  apply(h,resolveCare(h,{...med,base:19},4))
  apply(h,recover(h,3))
  assert.deepEqual(h.drugs.active,[])
  assert.equal(h.drugs.refLoss,1)
})

test('CP2020 medical course commits both Speedheal dice, stock and care together, with a single undo',()=>{
  const h=patient(6)
  acquire(h,'g-speedheal',{qty:1,free:true})
  const before=structuredClone(h)
  let fields,next,requested
  const root={isConnected:true,querySelector:key=>fields[key.slice('[data-care-'.length,-1)]}
  const modal={open:true,querySelector:()=>root,addEventListener(){},close(){this.open=false}}
  const tools={
    modal,render(){},toast(msg){assert.fail(msg)},
    askDice:(_,groups,done)=>{
      requested=groups.map(g=>g.sides)
      next=(...faces)=>done(()=>faces.shift(),true)
    },
    show(_,html){
      modal.open=true
      fields=Object.fromEntries([...html.matchAll(/data-care-(\w+)/g)].map(([,id])=>[id,{parentElement:{}}]))
      if(fields.kind){
        fields.kind.value='medicalTech'
        fields.base.valueAsNumber=6
        fields.speed.checked=fields.nano.checked=true
        fields.stock.value='0'
      }
    }
  }
  careDialog(h,tools)
  fields.check.onclick()
  next(1)
  next(6)
  assert.deepEqual(h,before)
  careDialog(h,tools)
  fields.check.onclick()
  next(10)
  assert.deepEqual(requested,[10])
  next(2)
  assert.deepEqual(requested,[6,6])
  assert.deepEqual(h,before)
  fields.check.onclick()
  next(3)
  next(1,6)
  assert.equal(h.drugs.active[0].face,6)
  assert.equal(h.drugs.active[0].hours,2)
  assert.equal(careRate(h.care),3)
  assert.equal(drugStock(h.inventory[0]),0)
  assert.equal(h.money,before.money)
  assert.deepEqual(readCP(h),h)
  fields.undo.onclick()
  assert.deepEqual(h,before)
})

test('CP2020 printed drug effects distinguish stun immunity from remaining death saves without controls',()=>{
  const h=patient(17)
  apply(h,drugResult(h,'g-black-lace',{duration:4,risk:9,empathy:2}))
  const d=calculateCP(h)
  for(const print of [true,false]){
    const body=sheet(h,d,print)
    assert.match(body,/Чёрное кружево · КРУТ \+2/)
    assert.match(body,/Постоянно · ЭМП −2/)
    assert.match(body,/Смерть ≤ 7/)
    assert.doesNotMatch(body,/Оглушение ≤|data-value="stun"/)
    assert.equal(body.includes('data-action="cpDrugs"'),!print)
  }
  for(const id of ['drugs','pharmacy']){
    const article=cpGuide.book.get('cp2020/rule/'+id)
    assert.equal(article.related.filter(key=>cpGuide.book.get(key).group==='Препараты').length,9)
  }
})

test('CP2020 Trauma Team distinguishes response time from full minutes of clinical death',()=>{
  for(let n=1;n<=6;n++)assert.deepEqual(traumaArrival(n),{minutes:n+1,rounds:6*(n+1)})
  for(const n of [0,7,'4',NaN,1.5,undefined])assert.throws(()=>traumaArrival(n))
  for(const n of [-1,0.5,'18',null,Infinity,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>deathStage(n))
  assert.deepEqual(deathStage(5),{minutes:0,level:0,possible:true})
  assert.deepEqual(deathStage(18),{minutes:3,level:6,possible:true})
  assert.deepEqual(deathStage(29),{minutes:4,level:8,possible:true})
  for(const n of [30,31,42,60]){
    assert.equal(deathStage(n).level,10)
    assert.equal(deathStage(n).possible,false)
    assert.throws(()=>resuscitate(patient(17),n,10),/невозможна/)
  }
})

test('CP2020 resuscitation requires exceeding the stage and only stabilizes an untreated mortal wound',()=>{
  const h=patient(24),before=structuredClone(h)
  for(let round=0;round<30;round++)for(let face=1;face<=10;face++){
    const result=resuscitate(h,round,face)
    const success=face>2*Math.floor(round/6)
    assert.equal(result.success,success)
    assert.deepEqual(result.changes,success?{care:{kind:'stabilize'}}:{})
  }
  for(const face of [0,11,NaN,'7',6.5])assert.throws(()=>resuscitate(h,18,face))
  assert.throws(()=>resuscitate({...h,system:'red'},18,7))
  assert.deepEqual(h,before)
  apply(h,resuscitate(h,18,7))
  assert.equal(calculateCP(h).death,null)
  assert.equal(h.wounds,24)
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
  assert.deepEqual(resuscitate(h,18,7).changes,{})
  apply(h,resolveCare(h,{...med,base:24,speed:true},5))
  for(const subject of [h,patient(0),patient(12)])assert.deepEqual(resuscitate(subject,18,7).changes,{})
})

test('CP2020 one untreated day bypasses armor and BTM, requires stabilization again on crossing 13',()=>{
  const h=patient(11)
  h.armor.torso=40
  const before=structuredClone(h)
  const plan=untreatedDay(h)
  assert.deepEqual(plan,{target:null,damage:2,overflow:0,changes:{wounds:13,care:null}})
  assert.deepEqual(h,before)
  assert.throws(()=>untreatedDay(h,1))
  apply(h,plan)
  assert.equal(calculateCP(h).death,8)
  assert.throws(()=>untreatedDay(h,5),/стабилизируйте/)
  for(const n of [0,-1,41,1.5,'3'])assert.throws(()=>untreatedDay(patient(n)))
  for(const options of [first,med]){
    const cared=patient(5)
    apply(cared,resolveCare(cared,options,4))
    assert.throws(()=>untreatedDay(cared))
  }
})

test('CP2020 daily save at equality preserves stabilization, failure breaks it even at maximum wounds',()=>{
  for(const wounds of [13,17,25,39,40]){
    const h=patient(wounds)
    const target=calculateCP(h).death
    apply(h,resolveCare(h,{...stabilize,base:40},5))
    assert.equal(calculateCP(h).death,null)
    for(const n of [0,11,3.5,'1',undefined])assert.throws(()=>untreatedDay(h,n))
    assert.deepEqual(untreatedDay(h,target),{target,damage:0,overflow:0,changes:{}})
    const day=untreatedDay(h,target+1)
    assert.equal(day.overflow,Math.max(0,wounds+2-40))
    assert.equal(stable(h),true)
    apply(h,day)
    assert.equal(h.wounds,Math.min(wounds+2,40))
    assert.equal(h.care,null)
    assert.ok(calculateCP(h).death)
    assert.deepEqual(readCP(h),h)
  }
})

test('CP2020 links medical tools on screen and offers rescue after a failed death save only',()=>{
  const h=patient(17),d=calculateCP(h)
  const printed=sheet(h,d,true),live=sheet(h,d)
  for(const name of ['cpTrauma','cpSurgery','cpMedicalBill']){
    assert.ok(live.includes('data-action="'+name+'"'))
    assert.ok(!printed.includes(name))
  }
  const {book}=cpGuide
  assert.ok(book.get('cp2020/rule/care').related.includes('cp2020/rule/trauma'))
  assert.ok(book.get('cp2020/rule/medicalBill').related.includes('cp2020/item/g-trauma-team'))
  const before=structuredClone(h)
  function report(value,n){
    let markup
    action(h,d,{dataset:{action:'cpRoll',value}},{askDice:(_,dice,f)=>f(()=>n),show:(_,html)=>{markup=html}})
    return markup
  }
  assert.doesNotMatch(report('stun',10),/cpTrauma/)
  assert.doesNotMatch(report('death',d.death),/cpTrauma/)
  assert.match(report('death',d.death+1),/cpTrauma/)
  assert.deepEqual(h,before)
})

test('CP2020 available care respects stabilization and upgrades without duplicate treatments',()=>{
  assert.deepEqual(careKinds(patient(0)),[])
  assert.deepEqual(careKinds(patient(12)),['firstAid','medicalTech'])
  const h=patient(13)
  assert.deepEqual(careKinds(h),['stabilize'])
  apply(h,resolveCare(h,stabilize,2))
  assert.deepEqual(careKinds(h),['firstAid','medicalTech'])
  apply(h,resolveCare(h,first,2))
  assert.deepEqual(careKinds(h),['medicalTech'])
  apply(h,resolveCare(h,med,2))
  assert.deepEqual(careKinds(h),[])
})

test('CP2020 stabilization accepts equality and stops death saves only until a new wound',()=>{
  const h=patient(20),before=structuredClone(h)
  assert.equal(calculateCP(h).death,7)
  assert.throws(()=>carePlan(h,first),/стабилизируйте/)
  assert.throws(()=>carePlan(h,med),/стабилизируйте/)
  assert.equal(resolveCare(h,stabilize,7).success,false)
  const result=resolveCare(h,stabilize,8)
  assert.equal(result.success,true)
  assert.deepEqual(h,before)
  apply(h,result)
  assert.equal(stable(h),true)
  assert.equal(calculateCP(h).death,null)
  assert.throws(()=>carePlan(h,stabilize))
  assert.throws(()=>recover(h,1))
  assert.equal(resolveCare(h,first,8).success,false)
  apply(h,resolveCare(h,first,9))
  assert.equal(stable(h),true)
  assert.deepEqual(readCP(h),h)
  const hit=damage=>incomingHit(h,{zone:'torso',kind:'normal',damage})
  h.armor.torso=10
  apply(h,hit(10))
  assert.equal(stable(h),true)
  apply(h,hit(11))
  assert.equal(h.care,null)
  assert.equal(calculateCP(h).death,6)
})

test('CP2020 stabilization bonuses, critical rolls and failed checks leave unrelated resources intact',()=>{
  const h=patient(26),options={...stabilize,hospital:true,ambulance:true,cryo:true}
  assert.equal(carePlan(h,options).bonus,11)
  assert.equal(resolveCare(h,options,3).success,true)
  assert.equal(resolveCare(h,{...stabilize,base:6},10,10).success,true)
  const fail=resolveCare(h,{...stabilize,base:30},1,8)
  assert.deepEqual([fail.total,fail.fumble,fail.success,fail.changes],[31,8,false,{}])
  for(const key of ['hospital','ambulance','cryo'])assert.throws(()=>carePlan(patient(8),{...first,[key]:true}))
  assert.throws(()=>carePlan(patient(12),stabilize))
  assert.throws(()=>carePlan(h,{...stabilize,self:true}))
  assert.throws(()=>carePlan(h,{...stabilize,luck:1}))
})

test('CP2020 self aid uses current TECH and first aid, spending luck only when confirmed',()=>{
  const h=patient(12)
  h.ranks.firstAid=2
  h.luckSpent=5
  const before=structuredClone(h),self={kind:'firstAid',self:true,luck:1}
  const plan=carePlan(h,{...self,base:99})
  assert.deepEqual([plan.base,plan.luck,plan.difficulty,plan.rate],[8,1,13,0.5])
  assert.throws(()=>carePlan(h,{...med,self:true}))
  for(const luck of [-1,0.5,2,'1'])assert.throws(()=>carePlan(h,{...self,luck}))
  for(const n of [0,1,10,11,NaN])assert.throws(()=>resolveCare(h,self,n))
  const miss=resolveCare(h,self,3)
  assert.deepEqual(miss.changes,{luckSpent:6})
  const success=resolveCare(h,self,4)
  assert.deepEqual(h,before)
  apply(h,success)
  assert.deepEqual(h.care,{kind:'firstAid',half:false})
  assert.equal(calculateCP(h).luck,0)
  assert.throws(()=>carePlan(h,first))
})

test('CP2020 half points survive reload, switch to medical care and do not stack rates',()=>{
  const h=patient(12)
  apply(h,resolveCare(h,first,6))
  const one=recover(h,1)
  assert.deepEqual([h.wounds,h.care.half,one.healed],[12,false,0])
  apply(h,one)
  assert.equal(h.care.half,true)
  const loaded=readCP(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(recover(loaded,1).changes,{wounds:11,care:{kind:'firstAid',half:false}})
  assert.deepEqual(recover(loaded,23).changes,{wounds:0,care:null})
  apply(loaded,resolveCare(loaded,{...med,base:8},4))
  assert.deepEqual(loaded,h)
  apply(loaded,resolveCare(loaded,{...med,base:8},5))
  assert.equal(loaded.care.half,true)
  assert.equal(recover(loaded,2).healed,2)
  for(const options of [first,med])assert.throws(()=>carePlan(loaded,options))
  changeCP(loaded,'wounds',12)
  assert.equal(loaded.care.kind,'medicalTech')
  changeCP(loaded,'wounds',11)
  assert.equal(loaded.care,null)
})

test('CP2020 recovery rates and transitions update critical wounds, reflexes and death checks',()=>{
  for(const [speed,nano,rate] of [[false,false,1],[true,false,2],[false,true,2],[true,true,3]]){
    const h=patient(13)
    apply(h,resolveCare(h,stabilize,2))
    apply(h,resolveCare(h,{...med,speed,nano},2))
    assert.equal(careRate(h.care),rate)
    assert.equal(calculateCP(h).current.ref,3)
    assert.deepEqual(readCP(h),h)
    apply(h,recover(h,1))
    assert.equal(h.wounds,13-rate)
    assert.equal(stable(h),false)
    assert.equal(calculateCP(h).death,null)
    assert.equal(calculateCP(h).current.ref,4)
    assert.equal(recover(h,80).healed,h.wounds)
    apply(h,recover(h,80))
    assert.deepEqual(h,patient(0))
  }
})

test('CP2020 care validates state, helper inputs and intervals while accepting old saves',()=>{
  const h=patient(4)
  const legacy={...h}
  delete legacy.care
  assert.deepEqual(readCP(legacy),h)
  for(const raw of [false,[],{},'firstAid',{kind:'stabilize'},{kind:'firstAid',half:1},
    {kind:'medicalTech',half:false,speed:1,nano:true},{kind:'firstAid',half:true,speed:true}]){
    assert.throws(()=>readCP({...h,care:raw}))
  }
  assert.throws(()=>readCare({kind:'firstAid',half:false},0))
  assert.throws(()=>carePlan(patient(0),first))
  for(const options of [{...first,self:'yes'},{...first,speed:true},{...first,nano:true},{kind:'constructor'}])
    assert.throws(()=>carePlan(h,options))
  for(const base of [undefined,0,-1,'8',1.25,100])assert.throws(()=>carePlan(h,{...first,base}))
  apply(h,resolveCare(h,first,2))
  for(const days of [0,-1,'2',1.5,81,Infinity])assert.throws(()=>recover(h,days))
})

test('CP2020 legacy wounds, care status and half points appear on the sheet and in print',()=>{
  const legacy=patient(13)
  delete legacy.care
  const h=readCP(legacy)
  const page=print=>sheet(h,calculateCP(h),print)
  assert.match(page(false),/data-action="cpCare"/)
  assert.match(page(true),/Нужна стабилизация.*Смерть ≤ 8/)
  apply(h,resolveCare(h,stabilize,2))
  assert.match(page(false),/Состояние стабилизировано · требуется лечение/)
  apply(h,resolveCare(h,first,2))
  apply(h,recover(h,1))
  for(const print of [false,true]){
    assert.match(page(print),/Состояние стабилизировано · Первая помощь · 0,5 в день · Накоплено 0,5/)
    assert.doesNotMatch(page(print),/Смерть ≤/)
  }
  assert.doesNotMatch(page(true),/data-action="cpCare"/)
  apply(h,recover(h,25))
  assert.doesNotMatch(page(false),/data-action="cpCare"|Накоплено 0,5/)
  assert.match(page(true),/Без ранений · 0 \/ 40/)
})

test('CP2020 damage at the wound cap still breaks stabilization and restores the death save',()=>{
  const h=patient(40)
  apply(h,resolveCare(h,{...stabilize,base:32},8))
  assert.deepEqual(readCP(h),h)
  const hit=incomingHit(h,{zone:'torso',kind:'normal',damage:4})
  assert.deepEqual(hit.changes,{wounds:40,care:null})
  assert.equal(hit.overflow,1)
  assert.equal(calculateCP(h).death,null)
  assert.deepEqual(hit.saves.at(-1),['Смерть · в конце раунда',2])
  apply(h,hit)
  assert.equal(calculateCP(h).death,2)
})

test('CP2020 manual care cancellation and undo restore luck, wounds and half points',()=>{
  const h=patient(6),before=structuredClone(h)
  let fields,next
  const root={isConnected:true,querySelector:key=>fields[key.slice('[data-care-'.length,-1)]}
  const modal={open:true,querySelector:()=>root,addEventListener(){},close(){this.open=false}}
  const tools={
    modal,render(){},askDice:(_,groups,done)=>{next=n=>done(()=>n,true)},
    show(_,html){
      modal.open=true
      fields=Object.fromEntries([...html.matchAll(/data-care-(\w+)/g)].map(([,id])=>[id,{parentElement:{}}]))
      if(fields.kind)fields.kind.value='firstAid'
      if(fields.self)fields.self.checked=true
      if(fields.luck)fields.luck.value='1'
      if(fields.days)fields.days.valueAsNumber=1
    }
  }
  careDialog(h,tools)
  fields.check.onclick()
  next(10)
  assert.deepEqual(h,before)
  fields.check.onclick()
  next(4)
  assert.equal(h.luckSpent,1)
  assert.equal(h.care.kind,'firstAid')
  fields.undo.onclick()
  assert.deepEqual(h,before)
  apply(h,resolveCare(h,first,4))
  apply(h,recover(h,1))
  apply(h,resolveCare(h,med,4))
  const treated=structuredClone(h)
  careDialog(h,tools)
  fields.rest.onclick()
  assert.equal(h.wounds,5)
  fields.undo.onclick()
  assert.deepEqual(h,treated)
})
