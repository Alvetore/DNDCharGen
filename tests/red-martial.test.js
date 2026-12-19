import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed,redCheck} from '../red.js'
import {martialForms,martialSkills} from '../red-skills.js'
import {changePurchase} from '../red-gear.js'
import {roleCheck} from '../red-abilities.js'
import {improve} from '../red-advancement.js'
import {fightingStyles,martialPlan,martialDamage,unarmedDice} from '../red-martial.js'
import {martialView,changeMartial} from '../red-martial-views.js'

function trained(){
  const h=createRed()
  for(const name of martialSkills)h.skills[name]=4
  return h
}

test('RED forms cost double independently and a chip only unlocks its own form',()=>{
  const h=createRed()
  h.role='solo'
  assert.equal(fightingStyles(calculateRed(h)).length,1)
  assert.equal(martialPlan(calculateRed(h),'Дзюдо','strike'),undefined)
  assert.equal(roleCheck(h,calculateRed(h),'attack',martialSkills[2]),undefined)
  for(const key of ['link','socket','skillChip.'+martialSkills[2]])assert.equal(changePurchase(h,key,1),'')
  const d=calculateRed(h)
  assert.deepEqual(fightingStyles(d).map(s=>s.name),['Драка','Дзюдо'])
  assert.equal(martialPlan(d,'Дзюдо','strike').base,9)
  assert.equal(roleCheck(h,d,'attack',martialSkills[2]).base,9)
  h.skills[martialSkills[0]]=2
  h.ip=40
  assert.equal(improve(h,'skill',martialSkills[2]),'')
  assert.equal(h.ip,0)
  assert.equal(calculateRed(h).skillPoints,30)
  assert.equal(h.skills[martialSkills[2]],1)
  assert.equal(martialPlan(calculateRed(h),'Дзюдо','strike').base,9)
  assert.deepEqual(readRed(h),h)
})

test('RED unarmed damage respects BODY thresholds, cyberarms, muscle and frames',()=>{
  const h=createRed()
  for(const [body,dice] of [[2,1],[4,1],[5,2],[6,2],[7,3],[8,3]]){
    h.stats.ТЕЛО=body
    assert.equal(unarmedDice(calculateRed(h)),dice)
  }
  h.stats.ТЕЛО=4
  assert.equal(changePurchase(h,'arm.armL',1),'')
  assert.equal(unarmedDice(calculateRed(h)),2)
  h.money=5000
  h.stats.ТЕЛО=8
  assert.equal(changePurchase(h,'muscle',1),'')
  assert.equal(unarmedDice(calculateRed(h)),3)
  assert.equal(changePurchase(h,'sigma',1),'')
  const d=calculateRed(h)
  assert.equal(unarmedDice(d),4)
  for(const id of ['throw','choke']){
    const plan=martialPlan(d,'Драка',id)
    assert.equal(plan.check,false)
    assert.equal(plan.direct,d.effective.ТЕЛО)
    assert.equal(plan.dice,0)
  }
})

test('RED all four styles get recovery and two unique moves, only permitted zones are accepted',()=>{
  const h=trained(),d=calculateRed(h)
  const forms=fightingStyles(d).slice(1)
  assert.deepEqual(forms.map(s=>s.name),martialForms)
  for(const {name,moves} of forms){
    assert.equal(moves.length,4)
    assert.equal(martialPlan(d,name,'recover',{opposed:1}).dc,13)
  }
  assert.equal(martialPlan(d,'Драка','recover'),undefined)
  assert.equal(martialPlan(d,'Дзюдо','grip'),undefined)
  assert.equal(martialPlan(d,'Айкидо','disarm').dc,15)
  assert.equal(martialPlan(d,'Айкидо','grip').base,8)
  assert.equal(martialPlan(d,'Каратэ','breakArmor').dc,15)
  assert.equal(martialPlan(d,'Дзюдо','counter').direct,6)
  assert.equal(martialPlan(d,'Дзюдо','escape',{grapple:true}).base,8)
  assert.equal(martialPlan(d,'Дзюдо','escape').injury,'body.6')
  assert.equal(martialPlan(d,'Тхэквондо','fly',{zone:'head'}),undefined)
  for(const [style,id,body,head] of [['Каратэ','bone','body.5','head.9'],['Тхэквондо','pressure','body.10','head.3']]){
    const p=martialPlan(d,style,id)
    assert.match(p.blocked,/ВОЛЯ/)
    assert.equal(martialDamage(p,[6,6]),undefined)
    assert.equal(p.injury,body)
    assert.equal(martialPlan(d,style,id,{zone:'head'}).injury,head)
    assert.equal(martialPlan(d,style,id,{zone:'leg'}),undefined)
  }
  h.stats.ВОЛЯ=h.stats.СКО=8
  assert.equal(martialPlan(calculateRed(h),'Каратэ','bone').blocked,'')
  assert.equal(martialPlan(calculateRed(h),'Тхэквондо','fly').blocked,'')
  assert.equal(changePurchase(h,'mediumJack.body',1),'')
  assert.match(martialPlan(calculateRed(h),'Тхэквондо','fly').blocked,/СКО/)
})

test('RED Solo and torn muscles affect attacks only. Armor is rounded up before a head hit doubles',()=>{
  const h=trained()
  h.role='solo'
  h.training.solo={precision:1,weakness:1}
  h.trauma.wounds['body.9']=false
  const d=calculateRed(h)
  assert.equal(martialPlan(d,'Айкидо','recover').base,10)
  assert.equal(martialPlan(d,'Драка','grab').base,8)
  assert.equal(martialPlan(d,'Драка','grab',{grapple:true}).base,6)
  const aim=martialPlan(d,'Айкидо','strike',{zone:'head',sp:11,first:true})
  assert.equal(aim.base,1)
  assert.deepEqual(martialDamage(aim,[5,6]),{total:12,critical:false,hit:{damage:12,absorbed:6,wear:1}})
  assert.deepEqual(martialDamage(martialPlan(d,'Драка','strike',{sp:11}),[5,6]),
    {total:11,critical:false,hit:{damage:0,absorbed:11,wear:0}})
  assert.equal(martialDamage(martialPlan(d,'Драка','strike',{sp:20}),[6,6]).critical,true)
  assert.equal(martialDamage(aim,[7,6]),undefined)
  assert.equal(martialPlan(d,'Драка','strike',{sp:-1}),undefined)
  assert.equal(martialPlan(d,'Драка','strike',{opposed:1.5}),undefined)
})

test('RED martial actions resolve tied defenses, hits and critical damage without changing the user sheet',()=>{
  const h=trained()
  h.stats.ВОЛЯ=8
  const before=structuredClone(h),d=calculateRed(h)
  const fields={style:{value:'Каратэ'},move:{value:'bone'},zone:{value:'head'},
    opposed:{value:'8',valueAsNumber:8,reportValidity:()=>true},armor:{value:'11',valueAsNumber:11,reportValidity:()=>true}}
  const panel={querySelector:key=>fields[key.match(/(?:=|=")(\w+)/)?.[1]]}
  let html,face=6
  const run=value=>changeMartial(h,d,{dataset:{value},closest:()=>panel},{
    rollRedCheck:check=>check.onResult(redCheck(check.base,d.penalty,face,()=>assert.fail()),d.penalty),
    askDice:(label,[group],done)=>{assert.equal(group.count,2);done(()=>6)},
    show:(title,body)=>{html=body}
  })
  run('roll')
  assert.match(html,/Провал/)
  assert.doesNotMatch(html,/data-value="damage"/)
  face=7
  run('roll')
  assert.match(html,/Трещина черепа/)
  assert.match(html,/data-value="damage"/)
  run('damage')
  assert.match(html,/урон после брони 12/)
  assert.match(html,/target:head/)
  assert.deepEqual(h,before)
  const print=martialView(h,d,true)
  assert.match(print,/Летящий удар ногой/)
  assert.doesNotMatch(print,/<input|<button|<select|NaN|undefined/)
})
