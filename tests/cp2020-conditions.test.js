import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,calculateCP,changeCP} from '../cp2020.js'
import {conditionAction,conditionTime,readConditions,recoveryCheck} from '../cp2020-conditions.js'
import {pharmacyOrder} from '../cp2020-pharmacy.js'
import {customDrug} from '../cp2020-formula.js'
import {drugResult,elapseDrugs,hasDrugTimers} from '../cp2020-drug-effects.js'
import {careKinds,recover,untreatedDay} from '../cp2020-care.js'
import {removeItem} from '../cp2020-market.js'
import {sheet} from '../cp2020-views.js'
import {conditionList} from '../cp2020-condition-views.js'

const physical='physical',psychological='psychological'
function patient(side,name='Контур'){
  const h=createCP()
  Object.assign(h,pharmacyOrder(h,{name,side,effects:['euphoria'],strength:1,unit:'turn'},{source:'referee',qty:4}))
  return h
}
const dose=(h,risks,index=0)=>Object.assign(h,drugResult(h,customDrug,{index,duration:1,risks}).changes)
const tick=(h,n=1,unit='turn')=>Object.assign(h,elapseDrugs(h,n,unit))
const advance=(h,index,action,face,damageDice)=>Object.assign(h,conditionAction(h,index,{action,face,damageDice}).changes)
const clocks=h=>h.drugs.conditions.map(conditionTime)

test('CP2020 dependency clocks survive a short dose, deletion of stock, export and the final cleared condition',()=>{
  const h=dose(patient([physical,psychological]))
  removeItem(h,0)
  tick(h,2)
  assert.deepEqual(h.drugs.active,[])
  assert.equal(hasDrugTimers(h.drugs),true)
  tick(h,357)
  assert.deepEqual(clocks(h),[{due:0,left:1},{due:0,left:1}])
  assert.throws(()=>conditionAction(h,0,{action:'check',face:1}))
  tick(h)
  assert.deepEqual(clocks(h),[{due:1,left:360},{due:1,left:360}])
  const restored=readCP(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(restored,h)
  assert.notEqual(restored.drugs.conditions[0],h.drugs.conditions[0])
  advance(h,1,'clear')
  advance(h,0,'clear')
  assert.deepEqual(h,createCP())
  assert.equal(hasDrugTimers(h.drugs),false)
})

test('CP2020 a new dose resets only the partial hour of the corresponding dependency',()=>{
  const h=dose(patient([physical,psychological]))
  tick(h,70,'minute')
  const row=structuredClone(h.inventory[0])
  row.formula.name='Другая'
  h.inventory.push(row)
  dose(h,undefined,1)
  tick(h,15,'minute')
  dose(h)
  assert.deepEqual(h.drugs.conditions.map(r=>r.elapsed),[360,360,90,90])
  assert.equal(h.drugs.conditions.length,4)
  tick(h,43,'minute')
  advance(h,1,'acknowledge')
  assert.deepEqual(h.drugs.conditions.map(r=>r.elapsed),[618,258,348,348])
  tick(h,12)
  assert.deepEqual(clocks(h).map(c=>c.due),[1,0,1,1])
  assert.deepEqual(readCP(h),h)
})

test('CP2020 hourly checks are strictly below current COOL and BODY; physical damage follows confirmation only',()=>{
  const h=dose(patient([physical,psychological]))
  h.wounds=10
  h.care={kind:'medicalTech',speed:false,half:true,nano:false}
  tick(h,2,'hour')
  const before=structuredClone(h)
  const act=(i,face,damageDice)=>conditionAction(h,i,{action:'check',face,damageDice})
  assert.equal(calculateCP(h).current.cool,4)
  assert.equal(act(0,3).failed,false)
  assert.equal(act(0,4).failed,true)
  assert.equal(act(0,4).damage,0)
  assert.equal(act(1,7).failed,false)
  assert.deepEqual(act(1,8),{needsDamage:true,threshold:8})
  assert.throws(()=>act(0,5,[1,2]))
  assert.throws(()=>act(1,2,[1,2]))
  for(const faces of [[1],[],[1,7],[1,1,1],[0,2],[1,1.5],['1',2],null,Array(2)])
    assert.throws(()=>act(1,8,faces))
  const result=act(1,8,[3,5])
  assert.deepEqual(h,before)
  assert.equal(result.damage,8)
  Object.assign(h,result.changes)
  assert.equal(h.wounds,18)
  assert.equal(h.care,null)
  assert.equal(calculateCP(h).death,7)
  assert.deepEqual(clocks(h).map(c=>c.due),[2,1])
  assert.deepEqual(readCP(h),h)
})

test('CP2020 p.125 one permanent wound stays after recovery, without daily damage or duplicate conditions',()=>{
  const h=patient(['infertility','cancer'])
  dose(h,{infertility:4,cancer:4})
  assert.equal(h.drugs.conditions,undefined)
  h.wounds=7
  h.care={kind:'firstAid',half:false}
  dose(h,{infertility:3,cancer:3})
  assert.equal(h.wounds,8)
  assert.equal(h.care,null)
  tick(h,23,'hour')
  dose(h,{infertility:1,cancer:2})
  assert.deepEqual(clocks(h),[null,null])
  assert.equal(h.wounds,8)
  assert.throws(()=>advance(h,1,'damage'))
  tick(h,1,'hour')
  h.care={kind:'firstAid',half:false}
  Object.assign(h,recover(h,3).changes)
  assert.equal(h.wounds,7)
  assert.equal(h.care.half,true)
  Object.assign(h,recover(h,50).changes)
  assert.equal(h.wounds,1)
  assert.equal(h.care,null)
  assert.deepEqual(careKinds(h),[])
  assert.equal(hasDrugTimers(h.drugs),false)
  assert.deepEqual(elapseDrugs(h,1,'day'),{})
  assert.deepEqual(readCP(h),h)
  assert.throws(()=>untreatedDay(h))
  assert.throws(()=>readCP({...h,wounds:0}))
  assert.throws(()=>readCP({...h,care:{kind:'firstAid',half:false}}))
  changeCP(h,'wounds',0)
  assert.equal(h.wounds,1)
  assert.match(sheet(h,calculateCP(h),true),/1 постоянный пункт урона/)
  advance(h,1,'clear')
  assert.equal(h.wounds,1)
  changeCP(h,'wounds',0)
  assert.equal(h.wounds,0)
  assert.equal(h.drugs.conditions[0].kind,'infertility')
  assert.deepEqual(readCP(h),h)
})

test('CP2020 damage above the wound cap still interrupts care; the Referee can account for periods separately',()=>{
  const h=dose(patient([physical]))
  h.wounds=40
  h.care={kind:'stabilize'}
  tick(h,7,'day')
  const result=conditionAction(h,0,{action:'check',face:9,damageDice:[2,5]})
  assert.equal(result.damage,7)
  assert.equal(result.overflow,7)
  assert.equal(result.changes.care,null)
  assert.equal(result.changes.wounds,40)
  advance(h,0,'acknowledge')
  assert.equal(h.care.kind,'stabilize')
  assert.deepEqual(readCP(h),h)
})

test('CP2020 conditions reject unsupported time data, unknown keys, duplicate records and crossed actions',()=>{
  const h=dose(patient([physical]))
  tick(h,1,'day')
  const before=structuredClone(h),row=h.drugs.conditions[0]
  const reject=conditions=>assert.throws(()=>readCP({...h,drugs:{...h.drugs,conditions}}))
  for(const invalid of [null,undefined,[],[null],{},[row,row],[row,{...row,name:row.name.toLowerCase()}],
    Array.from({length:101},(_,i)=>({...row,name:'A'+i}))])reject(invalid)
  for(const props of [{kind:'constructor'},{kind:'death'},{kind:'infertility'},{name:''},{name:' x'},
    {elapsed:-1},{elapsed:'3'},{elapsed:NaN},{elapsed:0.5},{elapsed:Number.MAX_SAFE_INTEGER+1},{damage:4}])reject([{...row,...props}])
  assert.throws(()=>readConditions([row,{kind:'cancer',elapsed:0,name:'a'},{kind:'cancer',elapsed:0,name:'b'}]))
  for(const index of [1,-1,'0',0.5,NaN])assert.throws(()=>conditionAction(h,index,{action:'clear'}))
  for(const face of [0,11,1.5,'1',NaN])assert.throws(()=>conditionAction(h,0,{action:'check',face}))
  for(const action of ['damage','constructor',null])assert.throws(()=>conditionAction(h,0,{action}))
  assert.throws(()=>conditionAction(h,0,{action:'clear',face:3}))
  assert.throws(()=>conditionAction({...h,system:'red'},0,{action:'clear'}))
  assert.deepEqual(h,before)
})

test('CP2020 conditions persist in play and print without embedding untrusted names or interactive print controls',()=>{
  const h=dose(patient([physical],'<script>1</script>'))
  tick(h,1,'hour')
  const d=calculateCP(h)
  for(const html of [sheet(h,d),sheet(h,d,true),conditionList(h.drugs.conditions,true)]){
    assert.match(html,/Длительные последствия/)
    assert.match(html,/Физиологическая зависимость/)
    assert.match(html,/&lt;script&gt;/)
    assert.doesNotMatch(html,/<script>/)
  }
  assert.doesNotMatch(sheet(h,d,true),/data-follow/)
  assert.match(conditionList(h.drugs.conditions,true),/data-follow="check"/)
})

test('CP2020 p.123 Boost reminder persists for twelve hours, tolerates skipped time and resets only on a new dose',()=>{
  const h=createCP()
  const take=dependent=>Object.assign(h,drugResult(h,'g-boost',{duration:1,dependent}).changes)
  take(false)
  assert.equal(calculateCP(h).current.int,8)
  const before=structuredClone(h)
  const change=drugResult(h,'g-boost',{duration:2,dependent:true})
  assert.deepEqual(h,before)
  Object.assign(h,change.changes)
  assert.equal(calculateCP(h).current.int,7)
  assert.deepEqual(clocks(h),[{due:0,left:4320}])
  tick(h,4319)
  assert.deepEqual(h.drugs.active,[])
  assert.deepEqual(clocks(h),[{due:0,left:1}])
  assert.ok(hasDrugTimers(h.drugs))
  assert.deepEqual(readCP(h),h)
  tick(h,8,'day')
  assert.deepEqual(clocks(h),[{due:0,left:0}])
  assert.ok(!hasDrugTimers(h.drugs))
  assert.deepEqual(readCP(h),h)
  assert.match(sheet(h,calculateCP(h),true),/12 ч без Буста/)
  assert.throws(()=>advance(h,0,'acknowledge'))
  assert.throws(()=>recoveryCheck(h,0,{face:10,extra:9}))
  take(true)
  assert.deepEqual(clocks(h),[{due:0,left:4320}])
  tick(h,12,'hour')
  assert.equal(clocks(h)[0].left,0)
  take(false)
  assert.equal(h.drugs.conditions,undefined)
  assert.equal(calculateCP(h).current.int,8)
  for(const entry of [{kind:'boost',name:'Ошибка',elapsed:1},{kind:'boost',name:'Буст',elapsed:4321}])
    assert.throws(()=>readConditions([entry]))
})

test('CP2020 recovery uses current Endurance against 25 and preserves unconfirmed records and unrelated clocks',()=>{
  const h=dose(patient([physical,psychological]))
  h.ranks.endurance=8
  tick(h,2,'hour')
  const before=structuredClone(h)
  assert.equal(recoveryCheck(h,0,{face:8}).changes,null)
  assert.equal(recoveryCheck(h,0,{face:1,extra:5}).fumble,5)
  assert.throws(()=>recoveryCheck(h,0,{face:10}))
  assert.throws(()=>recoveryCheck(h,0,{helper:88,face:2}))
  assert.throws(()=>recoveryCheck({...h,system:'red'},0,{face:10,extra:5}))
  const plan=recoveryCheck(h,1,{face:9})
  assert.equal(plan.base,16)
  assert.equal(plan.total,25)
  assert.ok(plan.success)
  assert.deepEqual(h,before)
  Object.assign(h,plan.changes)
  assert.equal(h.drugs.conditions.length,1)
  assert.deepEqual(h.drugs.conditions[0],before.drugs.conditions[0])
  Object.assign(h,recoveryCheck(h,0,{face:10,extra:7}).changes)
  assert.equal(h.drugs.conditions,undefined)
  assert.deepEqual(readCP(h),h)
})

test('CP2020 cancer needs a helper, failure never deletes the hero and success unlocks the existing wound',()=>{
  const h=dose(patient(['infertility','cancer']),{infertility:1,cancer:2})
  const before=structuredClone(h)
  assert.throws(()=>recoveryCheck(h,0,{helper:25,face:7}))
  for(const helper of [undefined,0,100,23.5,'18'])assert.throws(()=>recoveryCheck(h,1,{helper,face:7}))
  assert.equal(recoveryCheck(h,1,{helper:17,face:7}).changes,null)
  assert.equal(recoveryCheck(h,1,{helper:25,face:1,extra:3}).success,false)
  const success=recoveryCheck(h,1,{helper:9,face:10,extra:6})
  assert.equal(success.total,25)
  assert.deepEqual(h,before)
  Object.assign(h,success.changes)
  assert.equal(h.drugs.conditions.length,1)
  assert.equal(h.drugs.conditions[0].kind,'infertility')
  assert.equal(h.wounds,1)
  assert.ok(careKinds(h).length)
  assert.deepEqual(readCP(h),h)
})
