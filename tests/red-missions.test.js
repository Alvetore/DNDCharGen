import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed} from '../red.js'
import {changePurchase,maxMoney,takeHit} from '../red-gear.js'
import {items,kitItem} from '../red-market.js'
import {startMission,missionExpense,missionPurchase,missionSuit,remaining,finishMission} from '../red-missions.js'
import {pilotAcpa,returnAcpa,buyAcpa,logAcpaTime} from '../red-acpa.js'
import {transfer} from '../red-fbc.js'
import {housingBill,updateHousing} from '../red-housing.js'
import {changeMount} from '../red-mounts.js'
import {stock,reload,planShot,consumeShot} from '../red-ammo.js'
import {missionView,chargeCheck} from '../red-mission-views.js'
import {shop,combatLoadout,loadout} from '../red-gear-views.js'

const base={tier:'danger',title:'Второй шанс',away:true,budget:30000,pay:6000}
const open=(h=createRed(),params=base)=>{
  assert.equal(startMission(h,params),'')
  return h
}
const loan=(h,...keys)=>{for(const key of keys)assert.equal(missionPurchase(h,key,1),'',key)}
const blocked=(h,f)=>{
  const before=structuredClone(h)
  assert.ok(f())
  assert.deepEqual(h,before)
}
const copy=h=>readRed(JSON.parse(JSON.stringify(h)))

test('RED mission dates waive rent only on deployment, keep food and credit the negotiated pay once',()=>{
  const h=open(),before=h.money
  blocked(h,()=>startMission(h,base))
  assert.equal(missionExpense(h,'Связь',100),'')
  assert.equal(remaining(h),29900)
  blocked(h,()=>missionExpense(h,'Транспорт',30000))
  assert.equal(housingBill(h,calculateRed(h)).rent,0)
  assert.equal(updateHousing(h,calculateRed(h),'next'),'')
  assert.equal(updateHousing(h,calculateRed(h),'pay'),'')
  assert.equal(h.money,before-100)
  assert.equal(finishMission(h,7000),'')
  assert.equal(h.money,before-100+7000)
  assert.equal(housingBill(h,calculateRed(h)).rent,1000)
  assert.deepEqual(h.missions.history,[{...base,spent:100,earned:7000}])
  blocked(h,()=>finishMission(h,7000))
  assert.deepEqual(copy(h),h)
  open(h,{...base,away:false})
  assert.equal(housingBill(h,calculateRed(h)).rent,1000)
  assert.equal(finishMission(h,0),'')
  assert.equal(h.money,before+6900)
})

test('RED employer equipment does not consume cash or style and cannot be sold to the personal market',()=>{
  const h=open()
  h.money=0
  loan(h,'generic.g1','bigBoomer','link','plugs','plugs')
  const d=calculateRed(h)
  assert.equal(d.gear.cashCost,0)
  assert.equal(d.gear.styleLeft,800)
  assert.ok(d.gear.loss>0)
  const neural=shop(h,d,true,false,'neural')
  assert.match(loadout(h,d,true,'edit'),/data-value="loanCyber"/)
  assert.match(loadout(h,d,false,'edit'),/data-value="loanGear"/)
  assert.match(neural,/Выдано на миссию · 2 из 2/)
  assert.doesNotMatch(neural,/data-action="redBuy"[^>]+data-value="plugs"/)
  assert.equal(h.money,0)
  blocked(h,()=>changePurchase(h,'link',-1))
  blocked(h,()=>changePurchase(h,'plugs',1))
  blocked(h,()=>missionPurchase(h,'link',-1))
  blocked(h,()=>missionPurchase(h,'frost',1))
  blocked(h,()=>missionPurchase(h,'bowString.bow',1))
  assert.equal(missionPurchase(h,'plugs',-1),'')
  assert.equal(h.money,0)
  assert.deepEqual(copy(h),h)
  h.money=100000
  blocked(h,()=>transfer(h,'alpha'))
  // The sequence of keys in the file is deliberately different.
  h.missions.active.loans=Object.fromEntries(Object.entries(h.missions.active.loans).reverse())
  assert.equal(finishMission(h,0),'')
  assert.deepEqual(h.kit,{})
  assert.equal(h.money,100000)
  assert.equal(calculateRed(h).gear.loss,0)
  assert.deepEqual(copy(h),h)
})

test('RED mission weapon returns are atomic if a private module is still attached',()=>{
  const h=open(),slot='assault.normal:1'
  assert.equal(changePurchase(h,'scope.assault',1),'')
  loan(h,'assault.normal','basic.rifle','link','plugs','plugs')
  assert.equal(missionSuit(h,'guardian'),'')
  assert.equal(pilotAcpa(h,0),'')
  assert.equal(changeMount(h,{dataset:{value:slot},closest:()=>({querySelector:()=>({value:'scope'})})},kitItem),'')
  const before=h.money
  blocked(h,()=>finishMission(h,6000))
  assert.equal(changeMount(h,{dataset:{value:slot+':scope'}},kitItem),'')
  assert.equal(finishMission(h,6000),'')
  assert.deepEqual(h.kit,{'scope.assault':1})
  assert.equal(h.money,before+6000)
  assert.equal(h.acpa.active,-1)
  assert.deepEqual(copy(h),h)
})

test('RED spent personal rounds and starter grants survive overlapping issued packs and duplicate weapons',()=>{
  const h=createFromTemplate({role:'solo',method:'street',rolls:[1]}),gun=items.get('assault.normal')
  const initial=structuredClone(h.kit)
  const fire=mode=>{
    const shot=planShot(h,gun,mode,1)
    assert.equal(shot.error,undefined)
    consumeShot(h,shot)
  }
  assert.equal(reload(h,gun,'basic.rifle'),'')
  fire('single')
  open(h)
  loan(h,'assault.normal','basic.rifle')
  fire('auto')
  fire('single')
  assert.equal(stock(h,'basic.rifle').spent,12)
  assert.deepEqual(copy(h),h)
  assert.equal(finishMission(h,0),'')
  assert.deepEqual(h.kit,initial)
  assert.deepEqual(h.creation.issued,initial)
  assert.deepEqual(stock(h,'basic.rifle'),{total:70,spent:2,loaded:0,reserve:68})
  assert.equal(h.money,500)
  assert.deepEqual(copy(h),h)
})

test('RED return issued ACPA restores budget and preserves private suits, pilot injury and fatigue',()=>{
  const h=open()
  h.money=50000
  assert.equal(buyAcpa(h,'grasshopper'),'')
  const balance=h.money
  loan(h,'link','plugs','plugs')
  const start=remaining(h)
  blocked(h,()=>missionSuit(h,'daioni'))
  assert.equal(missionSuit(h,'guardian'),'')
  assert.equal(remaining(h),start-17900)
  assert.equal(returnAcpa(h,1),'')
  assert.equal(remaining(h),start)
  assert.equal(missionSuit(h,'guardian'),'')
  assert.equal(pilotAcpa(h,1),'')
  assert.equal(logAcpaTime(h,250), '')
  assert.equal(takeHit(h,'head',20,'normal').damage,4)
  assert.equal(h.acpa.suits[1].damage,4)
  assert.equal(h.damage,0)
  takeHit(h,'body',3,'direct')
  const hero=copy(h)
  assert.equal(finishMission(hero,1000),'')
  assert.equal(hero.acpa.suits.length,1)
  assert.equal(hero.acpa.suits[0].id,'grasshopper')
  assert.equal(hero.money,balance+1000)
  assert.equal(hero.damage,3)
  assert.equal(calculateRed(hero).fatigue,1)
  assert.deepEqual(copy(hero),hero)
})

test('RED hybrid and heavy Metalgear have separate REF and DEX/MOVE penalties without stacking zones',()=>{
  const h=createRed()
  h.money=20000
  assert.equal(changePurchase(h,'hybridMetalgear.body',1),'')
  assert.equal(h.money,17448)
  const read=()=>['РЕФ','ЛВК','СКО'].map(k=>calculateRed(h).effective[k])
  assert.deepEqual(read(),[3,2,2])
  assert.equal(changePurchase(h,'heavyMetalgear.head',1),'')
  assert.deepEqual(read(),[2,1,1])
  assert.deepEqual(calculateRed(h).gear.sp,{body:17,head:19,shield:0})
  assert.match(combatLoadout(h,calculateRed(h)),/−4 к РЕФ, −5 к ЛВК и СКО/)
  assert.deepEqual(copy(h),h)
})

test('RED mission ledger validates import, prices, payout limits and escapes player text on paper and screen',()=>{
  const legacy=createRed()
  delete legacy.missions
  delete legacy.acpa
  assert.deepEqual(copy(legacy),createRed())
  const h=open(createRed(),{...base,title:'<i>проект</i>'})
  loan(h,'link')
  missionExpense(h,'<img>',55)
  assert.equal(missionSuit(h,'guardian'),'')
  assert.match(shop(h,calculateRed(h),false,true),/Оперативный бюджет/)
  for(const print of [true,false]){
    const html=missionView(h,print)
    assert.match(html,/&lt;i&gt;проект/)
    assert.doesNotMatch(html,/<img>|<i>/)
  }
  for(const bad of [{budget:1},{tier:'constructor'},{away:1},{title:''},{pay:-1},
      {loans:{link:{count:2,before:0}}},{loans:{link:{count:1,before:4}}},{expenses:[{title:'x',price:-5}]}]){
    assert.throws(()=>readRed({...h,missions:{active:{...h.missions.active,...bad},history:[]}}))
  }
  assert.throws(()=>readRed({...h,missions:undefined}))
  h.money=maxMoney
  blocked(h,()=>finishMission(h,1))
  assert.deepEqual(copy(h),h)
})

test('RED mission C9 check spends one available unit only after the check and cannot be refunded as unused',()=>{
  const h=open()
  loan(h,'miniC9')
  let check,result
  const tools={rollRedCheck:s=>{check=s},show:(title,body)=>{result=body},done:()=>{}}
  chargeCheck(h,calculateRed(h),'miniC9',tools)
  assert.equal(stock(h,'miniC9').reserve,1)
  check.onResult({total:18,face:10,extra:2},0)
  assert.equal(stock(h,'miniC9').reserve,0)
  assert.match(result,/6к6/)
  blocked(h,()=>missionPurchase(h,'miniC9',-1))
  assert.equal(finishMission(h,0),'')
  assert.deepEqual(h.ammo.spent,{})
  assert.deepEqual(copy(h),h)
})
