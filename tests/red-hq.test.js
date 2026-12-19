import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {sheet} from '../red-views.js'
import {pdfValues} from '../red-pdf-values.js'
import {readHQ,hqAward,buildRoom,rooms,changeHQAccess,train,hqHumanity} from '../red-hq.js'
import {changeHQ,hqView,hqChecks} from '../red-hq-views.js'
import {housingBill,rentFor,updateHousing} from '../red-housing.js'
import {earnWeek,undoWeek} from '../red-reputation.js'
import {spendLuck} from '../red-check.js'
import {dailyRecovery,endDay} from '../red-trauma.js'
import {changePurchase,maxMoney} from '../red-gear.js'

function team(points=1000){
  const h=createRed()
  assert.equal(hqAward(h,points),'')
  return h
}
function add(h,id,n=1){
  for(let i=0;i<n;i++)assert.equal(buildRoom(h,id),'',id)
}
function keep(h,fn){
  const before=structuredClone(h)
  assert.ok(fn())
  assert.deepEqual(h,before)
}
test('RED HQ points are separate, 12 rooms have distinct limits and upgrades, garage loss has no refund',()=>{
  const h=team(30)
  keep(h,()=>buildRoom(h,'garage'))
  for(const n of [0,-5,1.5,NaN,Infinity,'10',999999])keep(h,()=>hqAward(h,n))
  assert.equal(hqAward(h,2000),'')
  assert.equal(h.ip,0)
  assert.equal(h.money,2550)
  assert.equal(Object.keys(rooms).length,12)
  keep(h,()=>buildRoom(h,'rent'))
  h.hq.tenancy='apartment'
  for(const id of Object.keys(rooms)){
    add(h,id,id==='rent'?3:id==='morale'?11:2)
    keep(h,()=>buildRoom(h,id))
  }
  assert.equal(h.hq.points,2030-34*40)
  assert.equal(changeHQAccess(h,'garage'),'')
  assert.equal(h.hq.rooms.garage,undefined)
  add(h,'garage')
  assert.equal(h.hq.points,2030-35*40)
  assert.deepEqual(readRed(h),h)
})
test('RED HQ discounts match residence, do not charge twice or bypass free housing',()=>{
  const h=team(),d=calculateRed(h)
  add(h,'morale')
  h.hq.tenancy='cube'
  add(h,'rent')
  assert.equal(rentFor(h,d,'cube'),500)
  h.hq.resident=true
  for(const [key,cost] of Object.entries({cube:100,container:500,studio:1000,apartment:1500,upscale:2500,penthouse:7500})){
    h.hq.tenancy=key
    assert.equal(rentFor(h,d,key),cost,key)
  }
  h.hq.tenancy='studio'
  assert.equal(rentFor(h,d,'apartment'),2500)
  h.housing.owned.push('studio')
  assert.equal(rentFor(h,d,'studio'),0)
  h.housing.owned=[]
  assert.equal(updateHousing(h,d,'home','studio'),'')
  assert.equal(updateHousing(h,d,'next'),'')
  assert.equal(housingBill(h,d).total,1050)
  assert.equal(updateHousing(h,d,'food'),'')
  assert.equal(housingBill(h,d).total,1000)
  assert.equal(changeHQAccess(h,'lost'),'')
  assert.equal(housingBill(h,d).total,1500)
  assert.equal(updateHousing(h,d,'pay'),'')
  assert.equal(h.money,1000)
  assert.deepEqual(readRed(h),h)
})
test('RED HQ training affects bases only and ends on the next team award',()=>{
  const h=team(),d=calculateRed(h)
  add(h,'training',2)
  keep(h,()=>train(h,['Драка','Уклонение']))
  h.role='solo'
  keep(h,()=>train(h,['Драка','Драка']))
  keep(h,()=>train(h,['Бизнес']))
  assert.equal(train(h,['Драка','Уклонение']),'')
  for(const key of ['Драка','Уклонение'])assert.equal(calculateRed(h).bases[key],d.bases[key]+1)
  assert.equal(calculateRed(h).skillPoints,d.skillPoints)
  assert.equal(pdfValues(h).values['ОСН. Драка'],d.bases['Драка']+1)
  changeHQAccess(h,'lost')
  assert.equal(calculateRed(h).bases['Драка'],d.bases['Драка'])
  changeHQAccess(h,'back')
  assert.equal(calculateRed(h).bases['Уклонение'],d.bases['Уклонение']+1)
  assert.equal(hqAward(h,40),'')
  assert.deepEqual(h.hq.trained,[])
  assert.deepEqual(readRed(h),h)
})
test('RED HQ recovery stacks without changing BODY or HP and extra luck stays spent through loss of access',()=>{
  const h=team()
  h.damage=20
  h.trauma.stable=true
  add(h,'medical')
  const d=calculateRed(h)
  assert.equal(dailyRecovery(h,d),8)
  add(h,'morale',4)
  assert.equal(calculateRed(h).luck,7)
  add(h,'morale',4)
  const next=calculateRed(h)
  assert.equal(next.hp,d.hp)
  assert.equal(next.statPoints,d.statPoints)
  assert.equal(next.effective.ТЕЛО,d.effective.ТЕЛО)
  assert.equal(endDay(h,next,true),9)
  assert.equal(spendLuck(h,8),8)
  assert.equal(spendLuck(h,1),0)
  assert.equal(pdfValues(h).values['УДЧ2'],8)
  changeHQAccess(h,'lost')
  assert.equal(dailyRecovery(h,calculateRed(h)),6)
  assert.deepEqual(readRed(h),h)
  changeHQAccess(h,'back')
  assert.equal(calculateRed(h).luck,0)
  const balance=h.hq.points
  changeHQAccess(h,'destroy')
  assert.equal(h.spentLuck,6)
  assert.deepEqual(h.hq,{...readHQ(),points:balance})
  assert.deepEqual(readRed(h),h)
})
test('RED morale humanity tiers replace earlier rolls, respect the installed limit and leave the therapy bonus alone',()=>{
  const h=team()
  h.loss=12
  add(h,'morale',2)
  const recover=(...dice)=>hqHumanity(h,calculateRed(h),dice)
  assert.equal(recover(1),1)
  assert.equal(recover(6),0)
  h.housing.month++
  assert.equal(recover(5),3)
  h.housing.month++
  add(h,'morale',3)
  assert.equal(recover(5),5)
  assert.equal(changePurchase(h,'link',1),'')
  h.housing.month++
  add(h,'morale',5)
  assert.equal(recover(6),0)
  assert.equal(recover(2,6),6)
  h.housing.month++
  assert.equal(recover(6,4),2)
  assert.equal(calculateRed(h).humanity,58)
  assert.equal(recover(6,6),0)
  assert.deepEqual(readRed(h),h)
})
test('RED doubled hustle is one reversible week even after losing HQ and rejects wallet overflow',()=>{
  const h=team()
  add(h,'morale',8)
  keep(h,()=>earnWeek(h,'rockerboy',1,3).error)
  add(h,'morale')
  const start=h.money
  assert.equal(earnWeek(h,'rockerboy',1,3).pay,500)
  assert.equal(h.money,start+500)
  assert.equal(h.reputationLog.weeks.length,1)
  changeHQAccess(h,'lost')
  assert.deepEqual(readRed(h),h)
  assert.equal(undoWeek(h),'')
  assert.equal(h.money,start)
  changeHQAccess(h,'back')
  h.money=maxMoney-300
  keep(h,()=>earnWeek(h,'rockerboy',1,3).error)
  keep(h,()=>earnWeek(h,'rockerboy',1,0).error)
})
test('RED HQ checks include the deal rank, and server projects replace field expertise with Interface',()=>{
  const h=team()
  h.role='fixer'
  h.rank=5
  h.skills['Торговля']=3
  add(h,'morale',6)
  assert.equal(hqChecks(h,calculateRed(h))[0].base,16)
  h.role='netrunner'
  h.rank=4
  h.previousRoles={tech:4}
  h.training.tech={field:3}
  add(h,'server',2)
  const d=calculateRed(h)
  assert.equal(d.bases['Электроника/безопасность'],9)
  assert.equal(hqChecks(h,d)[0].base,10)
})
test('RED studio check resets a failed project on natural 1 and never changes the general base',()=>{
  const h=team(),d=calculateRed(h)
  add(h,'studio',2)
  const run=value=>changeHQ(h,d,{dataset:{value},closest:()=>({querySelector:()=>({value:'0'})})},{
    done(){},show(){},rollRedCheck(check){
      assert.equal(check.base,d.bases['Актёрское мастерство']+4)
      check.onResult({face:1,total:0},0)
    }
  })
  run('week');run('week')
  assert.equal(h.hq.weeks,2)
  run('check')
  assert.equal(h.hq.weeks,0)
  assert.equal(calculateRed(h).bases['Актёрское мастерство'],d.bases['Актёрское мастерство'])
})
test('RED imports pre-Interface sheets, rejects corrupted rooms, escapes names and omits idle trackers in print',()=>{
  const h=createRed(),old=structuredClone(h)
  for(const key of ['hq','chase','guns','elf','upkeep'])delete old[key]
  assert.deepEqual(readRed(old),h)
  assert.equal(hqView(h,calculateRed(h),true),'')
  for(const patch of [{rooms:{studio:3}},{rooms:{unknown:1}},{rooms:{rent:1}},{notes:[]},{points:-1},{access:1},
    {trained:['Атлетика']},{recovered:2},{tenancy:'toString'},{weeks:2},{rooms:{morale:12}},{tenancy:'cube',rooms:{rent:3}}]){
    assert.throws(()=>readRed({...h,hq:{...h.hq,...patch}}),/штаб-квартир/)
  }
  h.hq.name='<img onerror=alert()>'
  h.hq.notes='</textarea><script>alert()</script>'
  for(const print of [true,false]){
    const html=sheet(h,calculateRed(h),print)
    assert.match(html,/&lt;img onerror/)
    assert.doesNotMatch(html,/<script>|<img onerror/)
  }
})
