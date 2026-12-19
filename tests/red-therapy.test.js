import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {takeDose,finishDose} from '../red-street.js'
import {changeStreet} from '../red-street-views.js'
import {recoverable,psychosis} from '../red-therapy.js'
import {therapyView,changeTherapy} from '../red-therapy-views.js'

function command(h,value,rolls=[],n=0){
  const messages=[],dialogs=[],prices={}
  const field={value:String(n),valueAsNumber:n}
  const el={dataset:value==='nights'?{redTherapy:value}:{value},
    closest:()=>({dataset:{},querySelector:selector=>selector==='[data-red-clinic]'?prices:field})}
  changeTherapy(h,calculateRed(h),el,{
    done:msg=>messages.push(msg),show:(title,body)=>dialogs.push(body),
    askDice:(label,[g],done)=>{
      const faces=rolls.shift()
      if(!faces)return // Закрыли окно броска.
      assert.equal(faces.length,g.count)
      done(sides=>{assert.equal(sides,g.sides);return faces.shift()},true)
      assert.equal(faces.length,0)
    }
  })
  assert.equal(rolls.length,0)
  return {messages,dialogs,prices:prices.innerHTML}
}

test('RED therapy honors paired, borg and zero-loss implants on purchase, refund and re-import',()=>{
  const h=createRed()
  h.money=5000
  for(const key of ['eye.eyeL','eye.eyeR','dazzle.eyeL-eyeR','face','monitor'])
    assert.equal(changePurchase(h,key,1),'',key)
  const d=calculateRed(h),balance=h.money
  assert.equal(d.gear.limitLoss,12)
  assert.equal(d.humanity,28)
  assert.equal(recoverable(h,d.gear),20)
  command(h,'clinic:extreme',[[6,6,6,6]])
  assert.equal(h.therapy.restored,20)
  assert.equal(calculateRed(h).humanity,48)
  assert.equal(calculateRed(h).effective.ЭМП,4)
  assert.equal(h.money,balance-1000)
  const saved=readRed(h)
  command(h,'clinic:standard')
  assert.deepEqual(h,saved)
  assert.ok(changePurchase(h,'eye.eyeL',-1))
  assert.deepEqual(h,saved)
  assert.equal(changePurchase(h,'face',-1),'')
  assert.equal(h.therapy.restored,10)
  assert.equal(calculateRed(h).humanity,52)
  assert.equal(changePurchase(h,'face',1),'')
  assert.equal(calculateRed(h).humanity,38)
  assert.deepEqual(readRed(h),h)
})

test('RED therapy charges for clinic nights and never spends on a cancelled, invalid or unaffordable course',()=>{
  const h=createRed()
  h.loss=30
  h.money=700
  const before=structuredClone(h)
  const {prices}=command(h,'nights',[],2)
  assert.match(prices,/700 eb/)
  assert.match(prices,/1200 eb/)
  assert.match(prices,/data-value="clinic:extreme" disabled/)
  command(h,'clinic:standard',[],2)
  command(h,'clinic:standard',[],3)
  assert.deepEqual(h,before)
  for(const n of [1,25,4.5,NaN])command(h,'record',[],n)
  assert.deepEqual(h,before)
  command(h,'clinic:standard',[[5,4]],2)
  assert.equal(h.money,0)
  assert.equal(h.loss,21)
  command(h,'paid:extreme',[[3,2,4,1]])
  command(h,'record',[],12)
  assert.equal(h.money,0)
  assert.equal(h.loss,0)
  assert.equal(h.therapy.restored,0)
})

test('RED therapy heals lasting losses once and excludes pending Black Lace humanity',()=>{
  const h=createRed()
  for(const key of ['link','blackLace','blackLace'])assert.equal(changePurchase(h,key,1),'')
  assert.equal(takeDose(h,'blackLace',5),'')
  assert.equal(finishDose(h,'blackLace',17),true)
  assert.equal(takeDose(h,'blackLace',8),'')
  command(h,'stress:1',[[4]])
  command(h,'stress:2',[[1,1]])
  assert.equal(h.loss,6)
  command(h,'paid:standard',[[5,4]])
  assert.equal(h.loss,0)
  assert.equal(h.street.loss,2)
  command(h,'record',[],24)
  assert.equal(h.street.loss,0)
  assert.equal(h.therapy.restored,5)
  assert.equal(h.street.temp,8)
  assert.equal(calculateRed(h).humanity,50)
  assert.equal(recoverable(h,calculateRed(h).gear),0)
  assert.equal(finishDose(h,'blackLace',18),false)
  assert.equal(calculateRed(h).humanity,58)
  assert.deepEqual(h.street.addicted,['blackLace'])
  assert.deepEqual(readRed(h),h)
})

test('RED addiction clinic adds only selected nights to the course and never charges on failure',()=>{
  const h=createRed()
  h.street.addicted=['boost']
  h.money=1299
  const control={value:'3'},prices={}
  const menu={dataset:{redClinicMenu:'boost'},querySelector:selector=>selector==='[data-red-clinic]'?prices:control}
  const el={closest:()=>menu,dataset:{redTherapy:'stay'}}
  changeTherapy(h,calculateRed(h),el,{})
  assert.match(prices.innerHTML,/1300 eb/)
  assert.match(prices.innerHTML,/data-value="clinic:boost" disabled/)
  el.dataset={value:'clinic:boost'}
  const apply=()=>changeStreet(h,calculateRed(h),el,{done:()=>{}})
  apply()
  assert.equal(h.money,1299)
  assert.deepEqual(h.street.addicted,['boost'])
  h.money=2700
  apply()
  assert.equal(h.money,1400)
  assert.deepEqual(h.street.risk,['boost'])
  apply()
  assert.equal(h.money,1400)
})

test('RED Medtech can treat another patient only, loses materials even on a tie, and may cancel before committing',()=>{
  const h={...createRed(),role:'medtech',loss:12}
  h.training.medtech={surgery:4}
  assert.doesNotMatch(therapyView(h,calculateRed(h)),/doctor:/)
  command(h,'doctor:standard')
  h.training.medtech={pharma:2,cryo:2}
  h.street.addicted=['boost']
  h.damage=25
  const before=structuredClone(h)
  command(h,'doctor:standard',[[1]])
  command(h,'doctor:extreme',[[10],[4]])
  assert.deepEqual(h,before)
  assert.match(command(h,'doctor:standard',[[7]]).dialogs[0],/Провал/)
  assert.equal(h.money,2450)
  assert.match(command(h,'doctor:extreme',[[10],[4],[4,2,6,3]]).dialogs[0],/до 15 ЧЕЛ/)
  assert.equal(h.money,1950)
  assert.match(command(h,'doctor:addiction',[[8]]).dialogs[0],/одну зависимость/)
  assert.equal(h.money,1450)
  assert.deepEqual(h,{...before,money:1450})
  assert.deepEqual(readRed(h),h)
})

test('RED previous Medtech uses active medical training and sleep penalties',()=>{
  const h=createRed()
  h.previousRoles.medtech=4
  h.training.medtech={cryo:4}
  h.housing.tired=true
  assert.match(therapyView(h,calculateRed(h)),/doctor:standard/)
  assert.match(command(h,'doctor:standard',[[7]]).dialogs[0],/Провал/)
  assert.match(command(h,'doctor:standard',[[8],[6,5]]).dialogs[0],/до 11 ЧЕЛ/)
  assert.equal(h.money,2350)
  assert.deepEqual(readRed(h),h)
})

test('RED therapy handles negative humanity, prints threshold guidance and rejects forged implant recovery',()=>{
  const h=createRed(),legacy=structuredClone(h)
  delete legacy.therapy
  assert.deepEqual(readRed(legacy),h)
  assert.equal(changePurchase(h,'link',1),'')
  for(const therapy of [null,[],{},5,{restored:1.5},{restored:-1},{restored:6}]){
    assert.throws(()=>readRed({...h,therapy}),/Cyberpunk RED/)
  }
  for(const [humanity,warning] of [[30,/^$/],[29,/расстройство/],[19,/трёх/],[0,/пяти/],[-1,/рефери/]]){
    h.loss=53-humanity
    const d=calculateRed(h)
    assert.match(psychosis(d),warning)
    assert.doesNotMatch(therapyView(h,d,true),/<input|<button|<select|NaN|undefined/)
  }
  command(h,'record',[],2)
  assert.equal(calculateRed(h).humanity,1)
  assert.deepEqual(readRed(h),h)
})
