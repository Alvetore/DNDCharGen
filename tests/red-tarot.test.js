import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed} from '../red.js'
import {readNative} from '../lss.js'
import {sheet} from '../red-views.js'
import {items} from '../red-market.js'
import {rollDamage} from '../red-ammo-views.js'
import {changeMartial} from '../red-martial-views.js'
import {arcana,readTarot,tarotTrigger,drawTarot,nextTarotSession} from '../red-tarot.js'
import {tarotReference,tarotView,tarotPrompt,changeTarot} from '../red-tarot-views.js'

const deck=()=>({...readTarot(),enabled:true})
const triple=[6,6,6]
function command(h,value,choice='',checked=true){
  const hit={},output={},saved=[]
  const panel={
    dataset:{total:'18'},closest:()=>hit,
    querySelector:selector=>selector.includes('eligible')?{checked,reportValidity:()=>checked}:{value:choice}
  }
  changeTarot(h,{dataset:{value},closest:selector=>selector==='.redTarotPrompt'?panel:{querySelector:()=>output}},{
    done:msg=>saved.push(msg),
    askDice:(label,groups,done)=>{
      assert.deepEqual(groups,[{count:3,sides:6}])
      const faces=[6,4,1]
      done(sides=>{assert.equal(sides,6);return faces.shift()})
      assert.equal(faces.length,0)
    }
  })
  return {html:hit.innerHTML,roll:output.textContent,saves:saved.length}
}

test('RED Night City Tarot is optional and rejects inconsistent decks without repairing the original',()=>{
  assert.deepEqual(readTarot(),{enabled:false,order:[],seen:0,used:false})
  const state=deck()
  drawTarot(state,true,16)
  const copy=readTarot(state)
  assert.deepEqual(copy,state)
  nextTarotSession(copy)
  drawTarot(copy,true,3)
  assert.equal(state.seen,1)
  assert.notEqual(copy.order,state.order)
  const {order}=state,missing=[...order]
  delete missing[4]
  for(const bad of [null,[],{},true,{...state,enabled:1},{...state,used:'yes'},{...state,seen:0},
    {...state,seen:0.5},{...state,seen:-1},{...state,seen:23},{...state,seen:22,used:false},
    {...deck(),used:true},{...state,order:order.slice(1)},{...state,order:missing},
    ...[order[1],-1,22,'16',1.2,null].map(first=>({...state,order:[first,...order.slice(1)]}))
  ])assert.throws(()=>readTarot(bad),/Таро Найт-Сити/)
})

test('RED Tarot offers a choice on three or more sixes, leaves ordinary crits intact in other cases',()=>{
  const state=deck(),ordinary='Обычная травма'
  for(const [s,values,area] of [[undefined,triple],[readTarot(),triple],[state,[6,2,6]],[state,triple,true]]){
    assert.equal(tarotTrigger(s,values,area),false)
    assert.equal(tarotPrompt(s,values,ordinary,area),ordinary)
  }
  const html=tarotPrompt(state,[6,2,6,6,6],ordinary,false,26)
  assert.match(html,/4 × 6/)
  assert.match(html,/data-total="26"/)
  assert.match(html,/required data-red-tarot="eligible"/)
  assert.match(html,/<details>.*Обычная травма<\/details>/)
  assert.equal(state.seen,0)
  assert.equal(drawTarot(state,false),undefined)
  assert.equal(drawTarot(state,'yes'),undefined)
  assert.deepEqual(state,deck())
  drawTarot(state,true)
  assert.equal(tarotPrompt(state,triple,ordinary),ordinary)
})

test('RED Tarot shuffles exactly once across 22 saved sessions, then starts a fresh deck',()=>{
  let state=deck(),calls=0
  const random=()=>{calls++;return .4}
  const picked=[]
  for(let i=0;i<22;i++){
    const card=drawTarot(state,true,undefined,random)
    picked.push(card.id)
    assert.equal(calls,21)
    assert.equal(state.seen,i+1)
    assert.equal(drawTarot(state,true,undefined,random),undefined)
    state=readTarot(JSON.parse(JSON.stringify(state)))
    assert.deepEqual(state.order.slice(0,state.seen),picked)
    nextTarotSession(state)
  }
  assert.equal(new Set(picked).size,22)
  assert.deepEqual(state,deck())
  assert.ok(drawTarot(state,true,undefined,random))
  assert.equal(calls,42)
})

test('RED physical cards preserve the remaining order, toggling cannot bypass the session limit',()=>{
  const h={tarot:deck()},s=h.tarot
  for(const invalid of [-1,22,0.5,'0',null])assert.equal(drawTarot(s,true,invalid),undefined)
  assert.deepEqual(s,deck())
  assert.equal(drawTarot(s,true,0).name,'Шут')
  const order=[...s.order]
  command(h,'toggle')
  command(h,'session')
  assert.equal(tarotView(h,true),'')
  command(h,'toggle')
  assert.equal(drawTarot(s,true,16),undefined)
  assert.match(tarotView(h),/0 · Шут/)
  command(h,'session')
  assert.doesNotMatch(tarotView(h),/option value="0"/)
  assert.equal(drawTarot(s,true,0),undefined)
  assert.equal(drawTarot(s,true,16).name,'Башня')
  assert.deepEqual(s.order.slice(2),order.filter(id=>id!==0&&id!==16))
  const printed=tarotView(h,true)
  assert.match(printed,/XVI · Башня/)
  assert.match(printed,/не наносят бонусного урона/)
  assert.doesNotMatch(printed,/5 ПЗ|button|<svg|select|<input/)
})

test('RED Tarot confirmation replaces the ordinary roll once and shows Strength before armor',()=>{
  const h={tarot:deck(),damage:9}
  assert.equal(command(h,'draw','8',false).saves,0)
  assert.deepEqual(h.tarot,deck())
  const {html,saves}=command(h,'draw','8')
  assert.equal(saves,1)
  assert.match(html,/VIII · Сила/)
  assert.match(html,/До брони · 18 \+ 25 = 43/)
  assert.doesNotMatch(html,/redTarotPrompt|<details>|redTrauma/)
  assert.equal(command(h,'draw').saves,0)
  assert.equal(h.damage,9)
  assert.equal(h.tarot.seen,1)
  command(h,'session')
  assert.equal(command(h,'draw').saves,1)
  assert.equal(h.tarot.seen,2)
})

test('RED Tarot uses Interface numbering, page references and effect dice',()=>{
  const names='Шут|Маг|Верховная жрица|Императрица|Император|Верховный жрец|Влюблённые|Колесница|Сила|Отшельник|Колесо Фортуны|Справедливость|Повешенный|Смерть|Умеренность|Дьявол|Башня|Звезда|Луна|Солнце|Страшный суд|Мир'
  assert.equal(arcana.map(c=>c.name).join('|'),names)
  const subjects=[]
  tarotReference((title,html)=>{subjects.push({title,html});return ''})
  assert.equal(subjects.length,23)
  assert.match(subjects[0].html,/стр. 13–16/)
  for(const {id,name} of arcana){
    const ref=subjects[id+1]
    assert.ok(ref.title.endsWith(name))
    assert.ok(ref.html.includes('стр. '+(id<=6?14:id<=13?15:16)))
    const h={tarot:deck()}
    const {html}=command(h,'draw',String(id))
    assert.ok(html.includes(name))
    const roll=command(h,'roll')
    assert.equal(roll.roll,[0,2,13].includes(id)?'6 + 4 + 1 = 11':undefined)
    assert.equal(roll.saves,0)
  }
})

test('RED native sheets migrate without Tarot, save the drawn card and print no interactive controls',()=>{
  const legacy=createRed()
  delete legacy.tarot
  const h=readNative(legacy)
  assert.deepEqual(h.tarot,readTarot())
  assert.doesNotMatch(sheet(h,calculateRed(h),true),/Таро Найт-Сити/)
  command(h,'toggle')
  command(h,'draw','12')
  const restored=readNative(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(restored,h)
  const d=calculateRed(restored)
  assert.match(sheet(restored,d),/XII · Повешенный/)
  const printed=sheet(restored,d,true)
  assert.match(printed,/XII · Повешенный/)
  assert.match(printed,/ещё 10 ПЗ напрямую/)
  assert.doesNotMatch(printed,/data-red-tarot|data-action="redTarot"/)
  assert.throws(()=>readNative({...h,tarot:{...h.tarot,seen:23}}),/Таро Найт-Сити/)
})

test('RED Tarot supports single-target weapons and unarmed attacks, excludes area and non-critical attacks',()=>{
  const h=createRed()
  h.stats.ТЕЛО=7
  h.tarot.enabled=true
  const before=structuredClone(h),d=calculateRed(h)
  let html
  const show=(title,body)=>{html=body}
  const askDice=(title,groups,done)=>done(()=>6)
  const damage=(weapon,round)=>{
    html=''
    rollDamage(d,items.get(weapon+'.normal'),{dataset:{round}},askDice,show)
    assert.match(html,/diceResult/)
    return html
  }
  assert.match(damage('heavyPistol','basic.heavy'),/redTarotPrompt/)
  assert.match(damage('shotgun','basic.slug'),/redTarotPrompt/)
  for(const [weapon,round] of [['shotgun','basic.shot'],['rocket','smart.rocket'],['heavyPistol','rubber.heavy'],['bow','toxin.arrow']]){
    assert.doesNotMatch(damage(weapon,round),/redTarotPrompt/,round)
  }
  const fields={style:{value:'Драка'},move:{value:'strike'},zone:{value:'body'}}
  const panel={querySelector:key=>fields[key.split('"')[1]]}
  html=''
  changeMartial(h,d,{dataset:{value:'damage'},closest:()=>panel},{askDice,show})
  assert.match(html,/redTarotPrompt/)
  assert.match(html,/data-total="18"/)
  assert.deepEqual(h,before)
  drawTarot(h.tarot,true,9)
  const ordinary=damage('heavyPistol','basic.heavy')
  assert.doesNotMatch(ordinary,/redTarotPrompt/)
  assert.match(ordinary,/target:head/)
})
