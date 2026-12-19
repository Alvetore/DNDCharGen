import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {updateHousing} from '../red-housing.js'
import {upkeepView,changeUpkeep} from '../red-upkeep-views.js'
import {upkeepTypes,malfunctions,upkeepRule,readUpkeep,trackUpkeep,upkeepValue,upkeepCheck,finishUpkeep,
  addFault,advanceUpkeep,resolveFault,setCondition} from '../red-upkeep.js'

const hero=()=>({...createRed(),money:50000})
function add(h,type='weapon',price=500,purpose='own',state='damaged'){
  assert.equal(trackUpkeep(h,{type,price,purpose,state,name:'Тест'}),'')
  return h.upkeep.at(-1)
}
const plan=(h,item,op,value)=>upkeepCheck(h,calculateRed(h),item,op,value)
const rule=(h,item)=>upkeepRule(h,calculateRed(h),item)
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)

test('RED upkeep uses actual paid lifestyle and separate thresholds for drones and vehicles',()=>{
  const h=hero()
  for(const [index,[cost,transport,dc,time]] of [[0,0,13,'30 мин'],[500,20000,15,'1 ч'],[1000,50000,17,'3 ч'],[5000,100000,21,'1 день']].entries()){
    for(const type of ['armor','deck','drone','ground','air','sea']){
      const price=['drone','ground','air','sea'].includes(type)?transport:cost
      const r=rule(h,add(h,type,price))
      assert.equal(r.dc,dc)
      assert.equal(r.time,time)
      assert.equal(r.covered,!index)
      if(price)assert.ok(rule(h,add(h,type,price-1)).dc<dc)
    }
  }
  const item=add(h,'weapon',5000)
  const housing=(op,key)=>assert.equal(updateHousing(h,calculateRed(h),op,key),'')
  housing('lifestyle','fresh')
  assert.equal(rule(h,item).covered,false)
  housing('next')
  assert.equal(rule(h,add(h,'gear',10)).covered,false)
  housing('food')
  assert.equal(rule(h,item).covered,true)
  assert.equal(rule(h,add(h,'gear',10,'other')).covered,false)
  const wallet=h.money
  assert.equal(finishUpkeep(h,item,plan(h,item,'service')).success,true)
  assert.equal(item.serviced,2)
  assert.equal(h.money,wallet)
  roundtrip(h)
})

test('RED upkeep checks role benefits and exemptions without stacking or borrowing another lifestyle',()=>{
  for(const [role,type,purpose,price] of [
    ['tech','drone','own',20000],['solo','armor'],['lawman','weapon'],['netrunner','deck'],
    ['netrunner','electronics','netrunner'],['media','gear','media'],['rockerboy','electronics','rockerboy'],
    ['exec','gear','exec',50000],['medtech','gear','medtech',50000],['nomad','sea','nomad',100000]
  ]){
    const h=hero()
    h.role=role
    assert.equal(rule(h,add(h,type,price,purpose)).covered,true,role)
    assert.equal(rule(h,add(h,type,price,'other')).covered,false)
  }
  const h=hero()
  h.previousRoles={tech:4,solo:4}
  assert.equal(rule(h,add(h,'weapon')).covered,true)
  assert.equal(rule(h,add(h,'weapon',1000)).covered,false)
})

test('RED upkeep tracks copies separately without refunding or changing armor wear, and quotes materials',()=>{
  const h=hero()
  changePurchase(h,'assault.normal',1)
  changePurchase(h,'assault.normal',1)
  const wallet=h.money,wear={...h.wear},a=add(h),b=add(h)
  assert.equal(upkeepValue(a),100)
  const service=plan(h,a,'service')
  assert.deepEqual(finishUpkeep(h,a,service,15),{success:false,time:'30 мин'})
  assert.equal(a.state,'damaged')
  addFault(a,4)
  assert.deepEqual(finishUpkeep(h,a,service,16),{success:true,time:'1 ч'})
  assert.equal(a.faults.length,0)
  assert.equal(a.state,'ok')
  assert.equal(b.state,'damaged')
  setCondition(b,'broken')
  assert.equal(upkeepValue(b),50)
  assert.ok(plan(h,b,'service').error)
  assert.equal(plan(h,b,'repair').dc,21)
  assert.equal(finishUpkeep(h,b,plan(h,b,'repair'),22).success,true)
  assert.equal(b.serviced,0)
  const v=add(h,'air',100000,'own','broken')
  assert.equal(plan(h,v,'repair').dc,17)
  assert.equal(plan(h,v,'repair').time,'1 неделя')
  setCondition(v,'lost')
  assert.equal(upkeepValue(v),0)
  assert.ok(plan(h,v,'repair').error)
  assert.equal(h.money,wallet)
  assert.deepEqual(h.wear,wear)
  assert.equal(h.kit['assault.normal'],2)
  roundtrip(h)
})

test('RED inspection takes one minute and ignores Fixer recognition for concealed damage',()=>{
  const h=hero(),a=add(h)
  assert.equal(plan(h,a,'inspect').dc,13)
  h.role='fixer'
  assert.ok(plan(h,a,'inspect').auto)
  const hidden=plan(h,a,'inspect',19)
  assert.equal(hidden.auto,false)
  assert.equal(hidden.dc,19)
  assert.equal(finishUpkeep(h,a,hidden,19).success,false)
  assert.equal(plan(h,a,'inspect',0).dc,0)
  assert.ok(plan(h,a,'inspect',1.25).error)
})

test('RED eleven malfunction tables support all six results and secondary skill checks',()=>{
  const h=hero()
  assert.equal(Object.keys(malfunctions).length,11)
  for(const type of Object.keys(upkeepTypes)){
    const a=add(h,type)
    for(let n=1;n<=6;n++)assert.equal(addFault(a,n),'')
    if(type==='explosive')assert.equal(a.state,'lost')
    else assert.equal(a.faults.length,6)
    if(type==='gear'||type==='electronics')assert.ok(plan(h,a,'service').error)
    if(type==='deck')assert.equal(plan(h,a,'fault',3).dc,15)
    if(type==='neural')assert.equal(plan(h,a,'fault',2).dc,13)
    if(type==='sea')assert.equal(plan(h,a,'fault',0).skill,'Судовождение')
  }
  assert.doesNotThrow(()=>upkeepView(h,calculateRed(h)))
  roundtrip(h)
})

test('RED field repair suppresses faults for ten minutes per rank and pending effects return afterward',()=>{
  const h=hero(),a=add(h,'limb')
  addFault(a,2)
  assert.ok(plan(h,a,'field').error)
  h.role='tech'
  h.training.tech={field:2}
  const work=plan(h,a,'field')
  assert.equal(work.base,8)
  assert.equal(finishUpkeep(h,a,work,15).success,false)
  assert.equal(a.field,0)
  assert.equal(finishUpkeep(h,a,work,16).success,true)
  assert.equal(a.field,400)
  assert.ok(addFault(a,3))
  roundtrip(h)
  for(let i=0;i<20;i++)advanceUpkeep(h,20)
  assert.equal(a.field,0)
  assert.equal(a.faults[0].left,20)
  advanceUpkeep(h,1)
  assert.equal(a.faults[0].left,19)
  advanceUpkeep(h,20)
  assert.equal(a.state,'damaged')
  assert.equal(a.faults.length,0)
  roundtrip(h)
})

test('RED one-off malfunction effects require explicit confirmation and cannot be applied twice',()=>{
  const h=hero(),a=add(h,'gear')
  addFault(a,2)
  assert.equal(h.damage,0)
  assert.equal(resolveFault(h,a,0,true),'')
  assert.equal(h.damage,5)
  assert.ok(resolveFault(h,a,0,true))
  addFault(a,3)
  resolveFault(h,a,0,true)
  assert.equal(a.state,'broken')
  assert.ok(addFault(a,1))
  roundtrip(h)
})

test('RED upkeep view rolls through the usual dice and Luck callback, escapes text in print and play',()=>{
  const h=hero(),a=add(h)
  a.name='<script>опасно</script>'
  addFault(a,0,'<img onerror=alert()>')
  for(const print of [true,false]){
    const html=upkeepView(h,calculateRed(h),print)
    assert.doesNotMatch(html,/<script>|<img /)
    assert.match(html,/&lt;img/)
    if(print)assert.doesNotMatch(html,/data-action|<button|<select|<input/)
  }
  let check,last
  const el={closest:()=>null,dataset:{value:'service:0'}}
  changeUpkeep(h,calculateRed(h),el,{rollRedCheck:c=>check=c,done:()=>{},show:(_,s)=>last=s})
  assert.equal(a.state,'damaged')
  check.onResult({total:16,face:9,luck:1},0)
  assert.match(last,/УДЧ/)
  assert.equal(a.state,'ok')
  roundtrip(h)
})

test('RED upkeep old sheets initialize empty and reject malformed, future or contradictory entries',()=>{
  const h=hero()
  delete h.upkeep
  assert.deepEqual(readRed(h).upkeep,[])
  h.upkeep=readUpkeep()
  const a=add(h)
  addFault(a,1)
  for(const patch of [{type:'constructor'},{price:null},{price:-1},{name:' '},{purpose:'toString'},{serviced:2},
    {state:'ok'},{field:2001},{faults:[{face:1,left:21}]},{faults:[{face:7,left:0}]},{faults:[{face:0,left:0,note:''}]}])
    assert.throws(()=>readRed({...h,upkeep:[{...a,...patch}]}))
  for(const invalid of [null,{},'x',[null]])assert.throws(()=>readUpkeep(invalid))
  roundtrip(h)
})
