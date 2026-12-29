import test from 'node:test'
import assert from 'node:assert/strict'
import {readHero,createHero,calculate,resolveFocus,changeMagicItem,rest} from '../rules.js'
import {classes,spells} from '../catalog.js'
import {book} from '../book.js'
import {create14,calculate14} from '../dnd-14.js'
import {focusItems,prepareFocusItem,prepareRollItem} from '../dnd-item-reactions.js'
import {focusCheck} from '../views.js'
import {fromLss,toLss} from '../lss.js'

const gear=name=>[...book.values()].find(e=>e.magicItem&&e.en===name)
const ring=gear('Ring of Dedicated Focus'),bangle=gear("Scholar's Anchoring Bangle"),sharpener=gear('Mind Sharpener')
const hero=(items,extra={})=>readHero({...createHero(),race:3,bg:11,level:5,job:classes.findIndex(c=>c.id==='wizard'),
  magicItems:items.map(e=>({key:e.key,equipped:true})),attunements:items.map(e=>({name:e.name,checked:true})),
  focus:{id:spells.find(s=>s.en==='Web').id,level:2,left:50,checks:[17,17]},...extra})
const keys=h=>focusItems(h).map(o=>o.key)
const noDice=()=>assert.fail('unexpected roll')
const fail=h=>assert.ok(resolveFocus(h,'fail',noDice,calculate(h),!!keys(h).length)?.pending)

test('Dedicated Focus adds the actual dice to a failed roll once, without healing or adding Constitution',()=>{
  const h=hero([ring],{damage:2})
  assert.equal(prepareFocusItem(h,'hitDice'),undefined)
  assert.ok(resolveFocus(h,'roll',()=>8,calculate(h),true).pending)
  const total=h.focus.failedCheck.total
  assert.doesNotMatch(focusCheck(h),/focusTotal|sharpenerReaction|bangle/)
  assert.match(focusCheck(h),/Добавить 2к6/)
  const plan=prepareFocusItem(h,'hitDice+hitDice',16)
  assert.deepEqual(plan.dice,[{sides:6,count:2}])
  const result=plan.apply(n=>n)
  assert.ok(result.success)
  assert.ok(result.message.includes(total+' + 6 + 6 = '+(total+12)))
  assert.equal(plan.apply(noDice),undefined)
  assert.equal(h.damage,2)
  assert.equal(h.spent.hitDice,2)
  assert.deepEqual(h.focus.checks,[17])
  assert.equal(h.focus.failedCheck,undefined)
})

test('a table failure requires the real prior total and a multiclass hero can spend two different Hit Dice',()=>{
  const h=hero([ring],{path:['fighter','fighter'],spent:{hitDice:2,hitDice10:1}})
  fail(h)
  assert.deepEqual(keys(h),['hitDice','hitDice+hitDice10','hitDice10'])
  const html=focusCheck(h)
  assert.match(html,/name="focusTotal"/)
  assert.match(html,/1к6 \+ 1к10/)
  for(const n of [undefined,17,100,NaN,null,2.4,'10'])assert.equal(prepareFocusItem(h,'hitDice',n),undefined)
  assert.equal(prepareFocusItem(h,'hitDice10+hitDice10',15),undefined)
  const plan=prepareFocusItem(h,'hitDice+hitDice10',1)
  assert.deepEqual(plan.dice,[{count:1,sides:6},{count:1,sides:10}])
  assert.ok(plan.apply(n=>n).success)
  assert.equal(h.spent.hitDice,3)
  assert.equal(h.spent.hitDice10,2)
  assert.deepEqual(keys(h),[])
  assert.ok(!resolveFocus(h,'fail',noDice,calculate(h),!!keys(h).length).success)
  assert.equal(h.focus,null)
})

test('insufficient Hit Dice still cost the die and immediately end concentration without another option',()=>{
  const h=hero([ring])
  fail(h)
  h.summons.push({bound:true})
  const result=prepareFocusItem(h,'hitDice',6).apply(()=>1)
  assert.equal(result.success,false)
  assert.equal(h.focus,null)
  assert.deepEqual(h.summons,[])
  assert.equal(h.spent.hitDice,1)
})

test('failed ring bonus persists until a different reaction is used, including across saved games',()=>{
  const h=hero([ring,bangle,sharpener])
  fail(h)
  assert.ok(prepareFocusItem(h,'hitDice',6).apply(()=>2).pending)
  for(const saved of [h,readHero(JSON.parse(JSON.stringify(h))),fromLss(toLss(h)).hero]){
    assert.deepEqual(saved.focus.failedCheck.ring,{base:6,rolls:[2]})
    assert.equal(prepareFocusItem(saved,'hitDice',6),undefined)
    const html=focusCheck(saved)
    assert.match(html,/6 \+ 2 = 8/)
    assert.match(html,/sharpenerReaction/)
    assert.match(html,/bangle/)
    assert.doesNotMatch(html,/focusTotal|Добавить 1к6/)
    const plan=prepareFocusItem(saved,'bangle')
    assert.deepEqual(plan.dice,[])
    assert.ok(plan.apply(noDice).success)
    assert.equal(plan.apply(noDice),undefined)
    assert.deepEqual(saved.focus.checks,[17])
    assert.deepEqual(saved.magicItems[1].usedPowers,['focus'])
    assert.equal(saved.spent.hitDice,1)
    fail(saved)
    assert.doesNotMatch(focusCheck(saved),/bangle/)
    assert.ok(prepareRollItem(saved,{kind:'concentration',key:2},sharpener.key).apply(noDice))
    assert.ok(resolveFocus(saved,'keep').success)
    assert.equal(saved.magicItems[2].charges,3)
  }
})

test('the bangle uses a reaction once per dawn even for a Thief, with no free-charge roll',()=>{
  const job=classes.findIndex(c=>c.id==='rogue')
  const h=hero([bangle],{job,level:13,subclass:classes[job].sub.findIndex(s=>s.name==='Вор')})
  fail(h)
  assert.doesNotMatch(focusCheck(h),/focusTotal|sharpenerReaction/)
  assert.ok(prepareFocusItem(h,'bangle').apply(noDice).success)
  assert.deepEqual(keys(h),[])
  const back=readHero(h)
  rest(back,calculate(back),true)
  assert.deepEqual(back.magicItems[0].usedPowers,['focus'])
  assert.equal(changeMagicItem(back,bangle.key,'resetPowers','dusk'),false)
  assert.ok(changeMagicItem(back,bangle.key,'resetPowers','dawn'))
  assert.equal(back.magicItems[0].usedPowers,undefined)
})

test('Slow blocks both reactions but not the ring, incapacitation and 5e14 never offer these choices',()=>{
  const h=hero([ring,bangle,sharpener])
  fail(h)
  h.effects.slow=1
  assert.deepEqual(keys(h),['hitDice','hitDice+hitDice'])
  assert.equal(prepareFocusItem(h,'bangle'),undefined)
  assert.doesNotMatch(focusCheck(h),/sharpenerReaction|bangle/)
  assert.ok(prepareFocusItem(h,'hitDice',16).apply(()=>1).success)
  h.conditions.push('incapacitated')
  assert.deepEqual(keys(h),[])
  const old=create14()
  assert.deepEqual(focusItems(old,calculate14(old)),[])
})

test('cancelled, stale and invalid rolls leave both Hit Die pools untouched',()=>{
  const h=hero([ring],{path:['fighter']})
  fail(h)
  const plan=()=>prepareFocusItem(h,'hitDice+hitDice10',5)
  const canceled=plan()
  assert.deepEqual(h.spent,{})
  for(const n of [0,11,0.5,undefined])assert.equal(plan().apply(sides=>sides===6?6:n),undefined)
  assert.deepEqual(h.spent,{})
  h.spent.hitDice10=1
  assert.equal(canceled.apply(noDice),undefined)
  assert.equal(h.spent.hitDice,undefined)
  for(const change of [h=>h.focus.checks.push(20),h=>h.attunements=[],h=>h.magicItems[0].equipped=false,
    h=>h.magicItems[0]={...h.magicItems[0]},h=>h.damage=calculate(h).hp,h=>h.focus={...h.focus}]){
    const copy=hero([ring])
    fail(copy)
    const stale=prepareFocusItem(copy,'hitDice',5)
    change(copy)
    assert.equal(stale.apply(noDice),undefined)
    assert.deepEqual(copy.spent,{})
  }
})
