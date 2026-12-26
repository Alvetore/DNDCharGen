import test from 'node:test'
import assert from 'node:assert/strict'
import {act,row,summon} from './dnd-14-summon-fixture.js'
import {read14,calculate14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {fromLss,toLss} from '../lss.js'

const grip=(size=1,name='<Цель>')=>({kind:'grip',size,name})
const bite=(h,ac=13,dis=false,j=0)=>act(h,'swallow:0:'+j,{ac,dis})
const damage=(h,j=0)=>act(h,'roll:0:'+j+':damage')

test('Swallow requires a grapple of the right size and room for one captive',()=>{
  for(const [species,limit] of [['giant-frog',1],['giant-toad',2]]){
    const h=summon(species)
    assert.equal(bite(h),undefined)
    row(h).targets=[grip(limit+1)]
    assert.match(act(h,'edit:0:0'),/слишком велика/)
    assert.equal(bite(h),undefined)
    row(h).targets=[grip(limit)]
    const menu=act(h,'edit:0:0')
    assert.match(menu,/swallow:0:0/)
    assert.match(menu,/&lt;Цель&gt;/)
    assert.doesNotMatch(menu,/<Цель>/)
    row(h).targets.push({kind:'swallowed',size:0,name:'Первая',due:0})
    assert.doesNotMatch(act(h,'edit:0:0'),/swallow:0:0/)
    assert.equal(bite(h),undefined)
  }
  const h=summon('crocodile')
  row(h).targets=[grip(0)]
  assert.equal(bite(h),undefined)
})

test('A frog bites with advantage, swallows on an exact hit and leaves acid for the next turn',()=>{
  const h=summon('giant-frog')
  row(h).targets=[grip()]
  for(const ac of [-1,1.5,100,NaN])assert.match(bite(h,ac),/целый КЗ/)
  const attack=bite(h)
  assert.deepEqual(attack.dice,[{count:2,sides:20,bonus:3}])
  calculate14(h)
  const hit=attack.roll(1,10)
  assert.match(hit,/цель проглочена/)
  assert.match(hit,/roll:0:0:damage/)
  assert.deepEqual(row(h).targets,[{kind:'swallowed',size:1,name:'<Цель>',due:0}])
  assert.equal(attack.roll(20,20),undefined)
  assert.equal(bite(h),undefined)
  const roll=damage(h)
  assert.deepEqual(roll.dice.map(r=>[r.sides,r.count,r.bonus]),[[6,1,1]])
  const result=roll.roll(6)
  assert.match(result,/колющий<\/strong> 7/)
  assert.doesNotMatch(result,/яд|Захват|Проверить освобождение/)
  assert.equal(damage(h),undefined)
  advance14(h,1)
  assert.equal(row(h).targets[0].due,1)
  assert.deepEqual(row(fromLss(toLss(h)).hero).targets,row(h).targets)
})

test('Disadvantage cancels restraint advantage and a miss never releases prey',()=>{
  const h=summon('giant-frog')
  row(h).targets=[grip()]
  const attack=bite(h,0,true)
  assert.equal(attack.dice[0].count,1)
  assert.match(attack.roll(1),/Промах/)
  assert.match(bite(h).roll(8,9),/Промах/)
  assert.equal(damage(h),undefined)
  assert.deepEqual(row(h).targets,[grip()])
})

test('A multiclass druid with Pact of the Chain resolves a summoned frog bite independently of familiar rules',()=>{
  const h=summon('giant-frog',true)
  assert.equal(h.choices.pact,'Договор цепи')
  row(h).targets=[grip()]
  assert.match(bite(h).roll(10,9),/цель проглочена/)
  assert.match(damage(h).roll(3),/колющий<\/strong> 4/)
})

test('The second toad doubles bite and poison dice on a critical hit and commits before damage',()=>{
  const h=summon('giant-toad')
  row(h,1).targets=[grip(2)]
  assert.match(bite(h,99,false,1).roll(20,3),/Критическое попадание/)
  assert.equal(row(h).targets,undefined)
  assert.equal(damage(h),undefined)
  const cancelled=damage(h,1)
  assert.deepEqual(cancelled.dice.map(r=>[r.sides,r.count,r.bonus]),[[10,2,2],[10,2,0]])
  const copy=read14(JSON.parse(JSON.stringify(h)))
  assert.equal(row(copy,1).targets[0].kind,'swallowed')
  assert.equal(damage(copy,1),undefined)
  const result=damage(h,1).roll(1,2,3,4)
  assert.match(result,/колющий<\/strong> 5/)
  assert.match(result,/яд<\/strong> 7/)
  assert.doesNotMatch(result,/Захват|Проверить освобождение/)
  assert.equal(cancelled.roll(1,1,1,1),undefined)
  assert.equal(damage(h,1),undefined)
})

test('Cancelled, invalid or stale dice cannot swallow a replacement target or a released one',()=>{
  const h=summon('giant-frog')
  row(h).targets=[grip()]
  const cancelled=bite(h)
  assert.equal(bite(h).roll(21,1),undefined)
  assert.deepEqual(row(h).targets,[grip()])
  row(h).targets=[grip(0,'Другая')]
  assert.equal(cancelled.roll(20,3),undefined)
  assert.deepEqual(row(h).targets,[grip(0,'Другая')])
  const pending=bite(h)
  delete row(h).targets
  assert.equal(pending.roll(20,6),undefined)
  assert.equal(damage(h),undefined)
})
