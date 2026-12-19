import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed,roles,skills} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {awardIP,improve,maxIP,nextImprovement,readAdvancement,startingLevels,undoAdvancement} from '../red-advancement.js'
import {advancementView} from '../red-advancement-views.js'

const blocked=(h,act)=>{
  const before=structuredClone(h)
  assert.ok(act())
  assert.deepEqual(h,before)
}

test('RED advancement charges only the next level at the printed rate and never overspends',()=>{
  const h=createRed()
  assert.equal(awardIP(h,120),'')
  assert.equal(improve(h,'skill','Восприятие'),'')
  assert.equal(h.skills.Восприятие,3)
  assert.equal(h.ip,60)
  assert.equal(improve(h,'skill','Автоогонь'),'')
  assert.equal(h.ip,20)
  assert.equal(improve(h,'skill','Торговля'),'')
  assert.equal(h.ip,0)
  assert.equal(calculateRed(h).skillPoints,26)
  blocked(h,()=>improve(h,'skill','Торговля'))
  blocked(h,()=>improve(h,'role',h.role))
  const copy=readRed(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy,h)
  for(const amount of [20,60,120,0]){
    assert.equal(undoAdvancement(copy),'')
    assert.equal(copy.ip,amount)
  }
  assert.deepEqual(copy,createRed())
})

test('RED price tables cover all skills and every role up to 10, with no role switching',()=>{
  const h=createRed()
  for(const [name,,min=0,cost=1] of skills){
    for(let n=min;n<10;n++){
      h.skills[name]=n
      assert.equal(nextImprovement(h,'skill',name).cost,(n+1)*20*cost)
    }
    h.skills[name]=10
    blocked(h,()=>improve(h,'skill',name))
  }
  h.ip=10000
  blocked(h,()=>improve(h,'role','tech'))
  blocked(h,()=>improve(h,'skill','constructor'))
  for(const role of Object.keys(roles)){
    h.role=role
    for(let rank=1;rank<10;rank++){
      h.rank=rank
      assert.equal(nextImprovement(h,'role',role).cost,60*(rank+1))
    }
    h.rank=10
    blocked(h,()=>improve(h,'role',role))
  }
})

test('RED role advancement recalculates rank benefits, preserves allocations and protects manual edits',()=>{
  const h=createRed()
  h.role='tech'
  h.ip=300
  h.training.tech={field:4,fabrication:4}
  assert.equal(improve(h,'role','tech'),'')
  assert.equal(h.rank,5)
  assert.equal(h.ip,0)
  assert.equal(calculateRed(h).training.budget,10)
  h.rank=6
  blocked(h,()=>undoAdvancement(h))
  h.rank=5
  h.role='solo'
  blocked(h,()=>undoAdvancement(h))
  assert.deepEqual(readRed(h),h)
  h.role='tech'
  h.ip=50
  blocked(h,()=>undoAdvancement(h))
  h.ip=0
  assert.equal(undoAdvancement(h),'')
  assert.equal(h.ip,300)
  assert.equal(h.rank,4)
  assert.equal(calculateRed(h).training.spent,8)
})

test('RED skill chips do not inflate purchase prices and manual changes never double-discount creation points',()=>{
  const h=createRed()
  for(const key of ['link','socket','skillChip.Автоогонь'])assert.equal(changePurchase(h,key,1),'')
  h.ip=500
  assert.equal(calculateRed(h).levels.Автоогонь,3)
  assert.equal(improve(h,'skill','Автоогонь'),'')
  assert.equal(h.ip,460)
  assert.equal(h.skills.Автоогонь,1)
  assert.equal(calculateRed(h).levels.Автоогонь,3)
  h.skills.Автоогонь=0
  blocked(h,()=>undoAdvancement(h))
  assert.equal(startingLevels(h).Автоогонь,0)
  assert.equal(improve(h,'skill','Автоогонь'),'')
  assert.equal(calculateRed(h).skillPoints,26)
  h.skills.Автоогонь=4
  assert.equal(calculateRed(h).skillPoints,32)
  assert.equal(calculateRed(h).levels.Автоогонь,4)
})

test('RED legacy sheets retain points, and malformed awards, prices and levels are rejected',()=>{
  const legacy=createRed()
  legacy.ip=200
  delete legacy.advancement
  const h=readRed(legacy)
  assert.deepEqual(h.advancement,[])
  assert.equal(h.ip,200)
  for(const n of [0,-5,1.3,NaN,'5',maxIP])blocked(h,()=>awardIP(h,n))
  assert.equal(awardIP(h,maxIP-h.ip),'')
  assert.equal(h.ip,maxIP)
  blocked(h,()=>awardIP(h,1))
  const valid={before:400,kind:'skill',key:'Восприятие',delta:-60,level:3}
  for(const invalid of [{},null,[null],[[]],[{kind:'award',before:maxIP,delta:1}],
    [{kind:'award',before:400,delta:-30}],
    ...[{delta:-30},{level:2,delta:-40},{level:11,delta:-220},{key:'__proto__'},
      {key:'<script>'},{before:50},{level:3.5},{level:1,key:'solo',kind:'role'},
      {kind:'role',key:'constructor',delta:-180}].map(patch=>[{...valid,...patch}])]){
    assert.throws(()=>readRed({...h,advancement:invalid}),/Cyberpunk RED/)
  }
  assert.deepEqual(readAdvancement([valid]),[valid])
})

test('RED session history displays prices and resulting balances, and prints totals without controls',()=>{
  const h=createRed()
  awardIP(h,120)
  improve(h,'skill','Восприятие')
  const d=calculateRed(h)
  const html=advancementView(h,d)
  assert.match(html,/Восприятие · 2 → 3/)
  assert.match(html,/Повысить · 80/)
  assert.match(html,/Повысить · 300/)
  const print=advancementView(h,d,true)
  assert.match(print,/получено 120 О.Р. · потрачено 60 О.Р./)
  assert.doesNotMatch(print,/<select|<button|<input|undefined|NaN/)
})
