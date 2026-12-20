import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed,changeRedHealth,changeRedHumanity} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {spendLuck} from '../red-check.js'
import {takeDose,finishDose} from '../red-street.js'
import {restoreHumanity} from '../red-therapy.js'
import {sheet,sheetNav,summary,humanityDialog} from '../red-views.js'

test('RED sheet and quick bar apply final HP changes and refresh mortal wounds without damaging armor',()=>{
  const h=createRed(),d=calculateRed(h)
  const change=delta=>changeRedHealth(h,calculateRed(h),delta)
  for(const delta of [0,1.5,NaN,'4',Infinity,-Infinity,Number.MAX_SAFE_INTEGER+1])assert.equal(change(delta),0)
  assert.equal(change(1),0)
  assert.match(sheet(h,d),/data-action="redHealHit"[^>]+disabled/)
  assert.match(sheetNav(h,d),/data-action="redQuickHp"[^>]+data-value="\+1"[^>]+disabled/)
  assert.match(sheetNav(h,d),/data-action="redQuickHp"[^>]+data-value="-1"/)
  assert.equal(change(-21),-21)
  assert.equal(calculateRed(h).woundPenalty,2)
  assert.doesNotMatch(sheet(h,calculateRed(h)),/data-action="redHealHit"[^>]+disabled/)
  h.trauma.stable=true
  assert.equal(change(-100),-19)
  assert.equal(h.trauma.stable,false)
  assert.equal(calculateRed(h).woundPenalty,4)
  assert.equal(change(-1),0)
  const nav=sheetNav(h,calculateRed(h))
  assert.match(nav,/data-action="redQuickHp"[^>]+data-value="-1"[^>]+disabled/)
  assert.doesNotMatch(nav,/data-action="redQuickHp"[^>]+data-value="\+1"[^>]+disabled/)
  h.trauma.penalty=2
  h.trauma.pending.head=1
  assert.equal(change(1),1)
  assert.equal(h.trauma.penalty,0)
  assert.equal(h.trauma.pending.head,1)
  assert.equal(change(999),39)
  assert.deepEqual(h.wear,createRed().wear)
  assert.deepEqual(readRed(h),h)
})

test('RED manual healing never clears a failed death save or a destroyed biosystem',()=>{
  const h=createRed()
  h.damage=calculateRed(h).hp
  h.trauma.failed=true
  const d=calculateRed(h)
  assert.equal(changeRedHealth(h,d,1),0)
  assert.equal(h.trauma.failed,true)
  const html=sheet(h,d)
  assert.doesNotMatch(html,/id="hpAmount"/)
  assert.match(html,/data-action="redHealHit"[^>]+disabled/)
  assert.match(html,/name="amount"[^>]+disabled/)
  assert.equal(sheetNav(h,d).match(/data-action="redQuickHp"[^>]+disabled/g)?.length,2)
  h.trauma.failed=false
  h.fbc={missed:2}
  assert.equal(changeRedHealth(h,d,1),0)
})

test('RED manual humanity changes preserve temporary effects, empathy, implant limits and paid therapy rules',()=>{
  const h=createRed()
  for(const key of ['link','blackLace','blackLace'])assert.equal(changePurchase(h,key,1),'')
  assert.equal(takeDose(h,'blackLace',5),'')
  assert.equal(finishDose(h,'blackLace',17),true)
  assert.equal(takeDose(h,'blackLace',8),'')
  const money=h.money,change=delta=>changeRedHumanity(h,calculateRed(h),delta)
  for(const n of [NaN,Infinity,-Infinity,1.5,'1',Number.MAX_SAFE_INTEGER+1])assert.equal(change(n),0)
  assert.equal(change(-30),-30)
  assert.equal(restoreHumanity(h,calculateRed(h).gear,25),0)
  assert.equal(change(29),29)
  assert.deepEqual([h.loss,h.street.loss,h.therapy.restored],[1,5,0])
  assert.equal(change(100),11)
  assert.deepEqual([h.loss,h.street.loss,h.therapy.restored,h.street.temp],[0,0,5,8])
  const d=calculateRed(h)
  assert.equal(d.humanity,50)
  assert.equal(d.effective.ЭМП,5)
  assert.equal(h.money,money)
  assert.equal(change(10),0)
  assert.match(humanityDialog(h,d),/data-value="gain" disabled/)
  assert.equal(change(-1500),-999)
  assert.equal(change(-1),0)
  assert.match(humanityDialog(h,calculateRed(h)),/data-value="loss" disabled/)
  assert.equal(change(999),999)
  assert.deepEqual(readRed(h),h)
})

test('RED sheet exposes per-point luck spending and humanity dialog only while playing',()=>{
  const h=createRed(),d=calculateRed(h)
  const html=sheet(h,d),nav=sheetNav(h,d)
  assert.match(nav,/data-action="redHumanity"[^>]+aria-haspopup="dialog"/)
  assert.match(nav,/data-action="redSpendLuck"/)
  assert.doesNotMatch(nav,/data-action="redSpendLuck"[^>]+disabled/)
  assert.match(html,/data-action="redResetLuck"[^>]+disabled/)
  assert.doesNotMatch(html,/data-action="(?:redHumanity|redSpendLuck)"|id="hpAmount"/)
  assert.match(html,/id="redHit"/)
  assert.match(html,/id="hpResult" role="status"/)
  assert.doesNotMatch(html,/data-red-number="(?:spentLuck|damage|loss)"/)
  for(const text of [sheet(h,d,true),summary(h,d)]){
    assert.doesNotMatch(text,/redHumanity|redSpendLuck|redResetLuck|hpAmount|hpResult/)
    assert.match(text,/Человечность/)
  }
  for(let i=0;i<d.luck;i++)assert.equal(spendLuck(h,1),1)
  assert.equal(spendLuck(h,1),0)
  assert.match(sheetNav(h,calculateRed(h)),/data-action="redSpendLuck"[^>]+disabled/)
  assert.doesNotMatch(sheet(h,calculateRed(h)),/data-action="redResetLuck"[^>]+disabled/)
  assert.deepEqual(readRed(h),h)
})
