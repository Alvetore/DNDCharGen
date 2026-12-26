import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {cast14} from '../dnd-14-magic.js'
import {presenceAction14} from '../dnd-14-draconic-views.js'
import {sheet,castMenu14} from '../dnd-14-views.js'
import {changeHitPoints,resolveFocus} from '../rules.js'
import {focusCheck} from '../views.js'
import {toLss,importFile} from '../lss.js'

const hero=(n=18,other=[])=>({...create14(),name:'Тэрин',level:n+other.length,
  path:[...Array(n).fill('sorcerer'),...other],picks:{sorcerer_known:['haste','jump']}})
const dc=h=>calculate14(h).magic.sources.find(s=>s.id==='sorcerer').dc
function act(h,key,values={},d=calculate14(h)){
  const result={},form={elements:{},querySelector:()=>result}
  for(const [name,v] of Object.entries(values))form.elements[name]={value:v,valueAsNumber:v,checked:v===true}
  const tools={
    done:message=>{result.done=message},
    show:(title,html)=>{result.html=html},
    askDice:(label,dice,resolve)=>{
      result.dice=dice
      result.roll=(...faces)=>resolve(()=>faces.shift())
    }
  }
  result.press=()=>presenceAction14(h,d,key,{form},tools)
  result.press()
  return result
}
const start=(h,aura='awe',replace=false)=>act(h,'start',{aura,replace})
const save=(h,creature,opts={})=>act(h,'save',{creature,bonus:0,mode:'normal',hostile:true,...opts})

test('Draconic Presence costs five sorcery points only on activation and needs 18 draconic levels',()=>{
  const mixed=hero(17,['bard','bard','bard'])
  for(const h of [mixed,{...hero(18),subclasses:{sorcerer:1}}]){
    assert.doesNotMatch(sheet(h,calculate14(h)),/data-action="presence14"/)
    start(h)
    assert.equal(h.focus,null)
    assert.deepEqual(h.spent,{})
  }
  const h=hero()
  assert.match(act(h,'open').html,/Трепет/)
  start(h,'__proto__')
  assert.deepEqual(h.spent,{})
  h.spent.sorcery=14
  assert.match(sheet(h,calculate14(h)),/data-value="open" disabled/)
  start(h)
  assert.equal(h.focus,null)
  h.spent.sorcery=13
  start(h,'fear')
  assert.deepEqual(h.spent,{sorcery:18})
  assert.deepEqual(h.focus,{id:'draconic-presence',mode:'fear',left:10,checks:[],affected:[]})
  assert.equal(save(h,'Кобольд').dice[0].sides,20)
  advance14(h,9)
  assert.equal(h.focus.left,1)
  advance14(h,1)
  assert.equal(h.focus,null)
})

test('Aura and spells replace each other through the same concentration slot',()=>{
  const h=hero()
  assert.ok(cast14(h,calculate14(h),'sorcerer','haste','slot3'))
  assert.match(start(h).textContent,/Подтвердите/)
  assert.equal(h.focus.id,'haste')
  assert.equal(h.spent.sorcery,undefined)
  const action=start(h,'fear',true)
  action.press()
  assert.equal(h.spent.sorcery,5)
  assert.ok(cast14(h,calculate14(h),'sorcerer','jump','slot1'))
  assert.equal(h.focus.id,'draconic-presence')
  assert.match(castMenu14(h,calculate14(h),'sorcerer','haste'),/Концентрация на «Драконье присутствие»/)
  assert.ok(cast14(h,calculate14(h),'sorcerer','haste','slot3'))
  assert.equal(h.focus.id,'haste')
})

test('Each hostile turn uses the sorcerer DC, advantage or disadvantage and one normalized target name',()=>{
  const h=hero(18,['wizard'])
  start(h)
  const first=save(h,'  Воин   А ',{mode:'dis',bonus:1})
  assert.equal(first.dice[0].count,2)
  first.roll(20,1)
  assert.match(first.html,/Очарована/)
  assert.deepEqual(h.focus.affected,['Воин А'])
  assert.match(act(h,'turn:0').html,/value="Воин А"/)
  save(h,'воин А').roll(1)
  save(h,'Воин Б').roll(2)
  assert.deepEqual(h.focus.affected,['Воин А','Воин Б'])
  advance14(h,1)
  const second=save(h,'ВОИН А',{mode:'adv',bonus:3})
  second.roll(1,dc(h)-3)
  assert.match(second.html,/Успех/)
  assert.deepEqual(h.focus.affected,['Воин Б'])
  assert.deepEqual(h.presenceImmunity,[{name:'ВОИН А',left:14400}])
  start(h,'fear',true)
  assert.match(save(h,' воин А ').textContent,/иммунитет/)
  const third=save(h,'Воин Б')
  third.roll(1)
  assert.match(third.html,/Испугана/)
  assert.equal(h.spent.sorcery,10)
})

test('Aura immunities expire individually across concentration failure and both kinds of rest',()=>{
  const h=hero()
  start(h)
  save(h,'Один').roll(20)
  advance14(h,4)
  save(h,'Два').roll(20)
  save(h,'Три').roll(1)
  const d=calculate14(h)
  changeHitPoints(h,d,-26)
  assert.match(focusCheck(h),/Драконье присутствие · Сл 13/)
  assert.match(sheet(h,d),/Спасбросок · Сл 13/)
  assert.equal(resolveFocus(h,'fail',undefined,d).success,false)
  assert.equal(h.focus,null)
  assert.match(sheet(h,calculate14(h)),/data-action="time14"/)
  for(const long of [false,true])rest14(h,calculate14(h),long)
  assert.deepEqual(h.presenceImmunity.map(e=>e.left),[8996,9000])
  advance14(h,8996)
  assert.deepEqual(h.presenceImmunity,[{name:'Два',left:4}])
  advance14(h,4)
  assert.deepEqual(h.presenceImmunity,[])
})

test('Immunity to a single condition does not give protection against the other aura',()=>{
  const h=hero()
  start(h)
  save(h,'Страж',{immune:true}).roll(1)
  assert.deepEqual(h.focus.affected,[])
  assert.deepEqual(h.presenceImmunity,[])
  start(h,'fear',true)
  save(h,'Страж').roll(1)
  assert.deepEqual(h.focus.affected,['Страж'])
  save(h,'Лучник',{immune:true}).roll(20)
  advance14(h,1)
  assert.match(sheet(h,calculate14(h)),/23 ч 59 мин 9 раундов/)
})

test('Canceled, malformed, repeated and expired aura rolls cannot alter a later state',()=>{
  const h=hero()
  start(h)
  for(const bad of [{creature:'  '},{creature:'я'.repeat(61)},{bonus:100},{bonus:2.5},{hostile:false},{mode:'other'}])
    assert.equal(save(h,'Кот',bad).roll,undefined)
  const stale=save(h,'Кот')
  stale.roll(21)
  assert.deepEqual(h.presenceImmunity,[])
  advance14(h,1)
  stale.roll(20)
  const previous=save(h,'Кот')
  start(h,'fear',true)
  previous.roll(20)
  const current=save(h,'Кот')
  current.roll(1)
  current.roll(20)
  assert.deepEqual(h.focus.affected,['Кот'])
  assert.deepEqual(h.presenceImmunity,[])
  h.conditions=['stunned']
  start(h,'awe',true)
  assert.equal(h.focus,null)
  assert.equal(h.spent.sorcery,10)
})

test('Presence restores sanitized targets and pending checks in native and embedded LSS data',()=>{
  const h=hero()
  start(h)
  save(h,'<b>Страж</b>').roll(1)
  save(h,'Лучник').roll(20)
  advance14(h,3)
  changeHitPoints(h,calculate14(h),-1)
  for(const copy of [read14(JSON.parse(JSON.stringify(h))),importFile(JSON.stringify(toLss(h))).hero]){
    assert.deepEqual(copy.focus,h.focus)
    assert.deepEqual(copy.presenceImmunity,h.presenceImmunity)
    const print=sheet(copy,calculate14(copy),true)
    assert.match(print,/&lt;b&gt;Страж&lt;\/b&gt;/)
    assert.match(print,/Концентрация · 7 раундов/)
    assert.doesNotMatch(print,/data-action="(endFocus|focusCheck|presence14)"/)
  }
  const malformed=read14({...h,presenceImmunity:[...h.presenceImmunity,{name:'ЛУЧНИК',left:10},{name:'А',left:14401}],
    focus:{...h.focus,affected:['Лучник',' бард','Бард',null],checks:[9,10,'12',10000]}})
  assert.deepEqual(malformed.presenceImmunity,h.presenceImmunity)
  assert.deepEqual(malformed.focus.affected,['бард'])
  assert.deepEqual(malformed.focus.checks,[10])
  assert.equal(read14({...h,focus:{...h.focus,left:11}}).focus,null)
  h.subclasses.sorcerer=1
  calculate14(h)
  assert.equal(h.focus,null)
  assert.deepEqual(h.presenceImmunity,[])
})
