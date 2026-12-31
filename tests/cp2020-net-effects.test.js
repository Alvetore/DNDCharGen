import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,calculateCP} from '../cp2020.js'
import {acquire,catalog,deckChange,discardProject} from '../cp2020-market.js'
import {saveProject} from '../cp2020-software.js'
import {readNative} from '../lss.js'
import {netPrograms,netPlan,resolveNet} from '../cp2020-net.js'
import {effectPlan,effectText,effectDemon,addEffect,nextEffectDice,nextNetRound,readNetLog} from '../cp2020-net-effects.js'
import {sheet} from '../cp2020-views.js'

function runner(){
  const h={...createCP(),role:'netrunner'}
  for(const id of ['deck-portable','net-imp','net-killer-vi','net-wizards-book','net-stun'])acquire(h,id,{free:true})
  const deck={active:true,mu:10,speed:0,wall:2,programs:['net-imp','net-stun'],demons:{'net-imp':['net-killer-vi','net-wizards-book']}}
  return Object.assign(h,deckChange(h,0,deck).changes)
}
function faces(...values){
  return sides=>{
    const n=values.shift()
    assert.ok(n>0&&n<=sides)
    return n
  }
}
const add=(log,id,...rolls)=>addEffect(log,{id},faces(...rolls))

test('CP2020 personal effects stay descriptive after a project is removed and its ID is reused',()=>{
  const h=runner()
  const design={name:'<Страж>',note:'<img src=x>',functions:['detect'],params:['speed'],power:5,icon:0,adjust:0,parts:[]}
  h.software=saveProject(h,'',design,true)
  const deck={...h.inventory[0].deck,demons:{'net-imp':['soft-1']}}
  Object.assign(h,deckChange(h,0,deck).changes)
  const custom={name:design.name,note:'Обнаружение · Сила 3 · '+design.note}
  const demon=effectDemon(h,'soft-1')
  assert.equal(demon,'net-imp')
  const log=addEffect(add(null,'net-zombie',2),{id:'custom',demon,target:'<цель>',custom},faces())
  custom.name='Изменено'
  assert.deepEqual(nextEffectDice(log).map(x=>x.count),[1])
  h.netLog=nextNetRound(log,faces(4))
  assert.match(effectText(h.netLog.entries[0],2),/всего 6/)
  assert.deepEqual(h.netLog.entries[1],log.entries[1])
  Object.assign(h,discardProject(h,'soft-1'))
  h.software=saveProject(h,'',{...design,name:'Другая программа'},false)
  assert.equal(h.software[0].id,'soft-1')
  const restored=readNative(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(restored,h)
  const print=sheet(restored,calculateCP(restored),true)
  assert.match(print,/&lt;Страж&gt; · через Бес · &lt;цель&gt; · Обнаружение · Сила 3 · &lt;img src=x&gt;/)
  assert.match(print,/Другая программа<\/strong> · Черновик/)
  assert.doesNotMatch(print,/<Страж>|<img src=x>|<цель>|data-action=/)
})

test('CP2020 personal snapshots cannot inject catalog effects, invalid dice or extra fields',()=>{
  const custom={name:'<Адская гончая>',note:'Запись'}
  const log=addEffect(null,{id:'custom',custom},faces())
  const row=log.entries[0]
  assert.deepEqual(nextEffectDice(log),[])
  assert.equal(effectText(row,1),'<Адская гончая> · Запись')
  for(const patch of [{id:'net-hellhound'},{id:'net-shield'},{id:'soft-1'},{demon:'net-worm'},{faces:[1]},
    {noise:1},{prior:1},{custom:null},{custom:{...custom,price:2}},{custom:{...custom,name:' '}},
    {custom:{...custom,name:'x'.repeat(81)}},{custom:{...custom,note:'я'.repeat(2501)}},{custom:{...custom,note:3}}]){
    assert.throws(()=>readNetLog({round:1,entries:[{...row,...patch}]}))
  }
  assert.throws(()=>effectPlan('custom'))
  assert.throws(()=>effectPlan('net-hellhound',null,custom))
})

test('CP2020 print keeps escaped Demon details and deck names, the editor button belongs to the Netrunner',()=>{
  const h=runner()
  const d={name:'<Демон>',note:'</textarea><svg>',functions:['compiler'],params:[],power:3,icon:0,adjust:0,
    parts:[{name:'<модуль>',complexity:11}]}
  h.software=saveProject(h,'',d,true)
  Object.assign(h,deckChange(h,0,{...h.inventory[0].deck,programs:['soft-1'],demons:{}}).changes)
  const printed=sheet(h,calculateCP(h),true)
  assert.match(printed,/&lt;Демон&gt;<\/strong> · Готова/)
  assert.match(printed,/Подпрограммы · &lt;модуль&gt; \(11\)/)
  assert.match(printed,/Сложность 18,5 · 2 MU · Сила 2/)
  assert.match(printed,/Загружено · &lt;Демон&gt;/)
  assert.doesNotMatch(printed,/<Демон>|<модуль>|<\/textarea>|<svg>|data-action=/)
  assert.match(sheet(h,calculateCP(h)),/data-action="cpSoftware"/)
  h.role='solo'
  const copy=readNative(h)
  assert.deepEqual(copy.software,h.software)
  assert.doesNotMatch(sheet(copy,calculateCP(copy)),/data-action="cpSoftware"/)
})

test('CP2020 preconfigured demons grant their own combat power and reduce effective speed only',()=>{
  const h=runner()
  assert.equal(h.inventory[0].deck.speed,0)
  assert.equal(netPlan(h,{mode:'initiative',foe:6}).base,6)
  assert.equal(netPlan(h,{mode:'initiative',foe:6,speed:1}).base,9)
  assert.equal(netPrograms(h).find(p=>p.id==='net-wizards-book').powers,undefined)
  assert.equal(netPlan(h,{mode:'wall',foe:5,program:'net-wizards-book',power:6}).power,3)
  const id='net-killer-vi',demon=effectDemon(h,id)
  assert.equal(effectPlan(id,demon).count,3)
  assert.equal(effectPlan(id).count,6)
  assert.match(effectText(addEffect(null,{id,demon},faces(1,2,3)).entries[0],1),/через Бес.*Потеря Силы программы 6/)
  assert.throws(()=>effectPlan('net-imp','net-efreet'))
  assert.throws(()=>effectPlan('net-shield','w-grenade'))
  assert.throws(()=>effectPlan('cb-vampyre-ii','net-imp'))
  assert.equal(effectPlan('cb-wolf').count,4)
})

test('CP2020 subroutines, itinerary, durations and escaped notes survive JSON and print independently of the Referee',()=>{
  const h=runner()
  h.ldl={route:['night-city','new-york','london'],rounds:2}
  h.netLog=addEffect(null,{id:'net-stun',target:'<цель>'},faces(2))
  const copy=readNative(JSON.parse(JSON.stringify({...h,fortress:{name:'Секреты Рефери'}})))
  assert.deepEqual(copy,h)
  assert.equal(resolveNet(copy,{mode:'trace',power:3},2).success,true)
  assert.equal(resolveNet(copy,{mode:'trace',power:3,route:'7'},2).success,false)
  const html=sheet(copy,calculateCP(copy),true)
  assert.match(html,/Найт-Сити → Нью-Йорк.*Лондон/)
  assert.match(html,/Трассировка · 2 \+ 1 \+ 2 = 5/)
  assert.match(html,/Оглушение · &lt;цель&gt;.*Осталось раундов · 2/)
  assert.doesNotMatch(html,/<цель>|Секреты Рефери|data-action=/)
  const legacy={...h}
  delete legacy.ldl
  delete legacy.netLog
  assert.deepEqual(readNative(legacy),{...h,netLog:null,ldl:null})
  assert.throws(()=>readNative({...h,ldl:{route:['night-city','london'],rounds:1}}))
})

test('CP2020 effects follow alert thresholds and the correct duration or damage dice for each table',()=>{
  for(const [id,n] of [['net-jackhammer',8],['net-worm',9]]){
    const row=face=>add(null,id,...(id==='net-worm'?[face]:[6,face])).entries[0]
    assert.match(effectText(row(n-1),1),/Без тревоги/)
    assert.match(effectText(row(n),1),/Тревога/)
  }
  assert.match(effectText(add(null,'net-hammer',5,4).entries[0],1),/Потеря Силы стены 9 · Тревога/)
  assert.match(effectText(add(null,'net-crash',5).entries[0],1),/Осталось раундов · 6/)
  assert.match(effectText(add(null,'net-knockout',5).entries[0],1),/Осталось раундов · 5/)
  assert.match(effectText(add(null,'cb-psychodrome',5).entries[0],2),/Без сознания, ч 5/)
  assert.match(effectText(add(null,'net-worm',2).entries[0],2),/Осталось раундов · 1/)
  assert.match(effectText(add(null,'net-file-packer').entries[0],3),/Отсчёт завершён/)
  const all=[...catalog.values()].filter(p=>p.group==='Программы')
  assert.equal(all.length,79)
  for(const item of all){
    const groups=effectPlan(item.id).dice
    const values=groups.flatMap(({count,sides})=>Array(count).fill(sides))
    const entry=add(null,item.id,...values).entries[0]
    assert.ok(effectText(entry,1).startsWith(item.name))
  }
})

test('CP2020 round transitions are atomic, count down effects and accumulate repeated rolls independently',()=>{
  const a=add(null,'net-stun',2)
  const b=add(a,'net-hellhound',6,7)
  const log=add(b,'net-zombie',2)
  const copy=structuredClone(log)
  assert.deepEqual(nextEffectDice(log).map(g=>[g.count,g.sides]),[[2,10],[1,6]])
  assert.throws(()=>nextNetRound(log,faces(10,9)))
  const turn=nextNetRound(log,faces(4,5,3))
  assert.deepEqual(log,copy)
  assert.equal(turn.round,2)
  assert.match(effectText(turn.entries[0],2),/Осталось раундов · 1/)
  assert.match(effectText(turn.entries[1],2),/всего 22/)
  assert.match(effectText(turn.entries[2],2),/всего 5/)
  const end=nextNetRound(turn,faces(1,2,1))
  assert.match(effectText(end.entries[0],3),/Отсчёт завершён/)
  assert.equal(end.entries[1].prior,22)
  assert.deepEqual(readNetLog(end),end)
})

test('CP2020 validates saved effects, including ownership-independent opponent effects and earlier rounds',()=>{
  const h=runner(),log=add(null,'net-hellhound',3,4)
  assert.deepEqual(readNative({...h,netLog:log}).netLog,log)
  const row=log.entries[0]
  for(const patch of [{id:'__proto__'},{id:'w-grenade'},{target:22},{demon:'net-worm'},{start:2},{prior:1},
    {faces:[0,1]},{faces:[2,11]},{faces:[2]},{noise:8},{target:'x'.repeat(81)},{extra:1}]){
    assert.throws(()=>readNative({...h,netLog:{round:1,entries:[{...row,...patch}]}}),/Cyberpunk 2020/)
  }
  for(const raw of [[],{round:1,entries:[]},{round:0,entries:[row]},{round:2,entries:[row]},{...log,entries:Array(51).fill(row)}])
    assert.throws(()=>readNetLog(raw))
  const saved=readNetLog(log)
  saved.entries[0].faces[0]=10
  assert.equal(log.entries[0].faces[0],3)
})
