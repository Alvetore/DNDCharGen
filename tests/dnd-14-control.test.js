import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {cast14} from '../dnd-14-magic.js'
import {advance14} from '../dnd-14-effects.js'
import {controlRules14,controlSpell14} from '../dnd-14-control.js'
import {controlAction14,controlMenu14,controlPanel14} from '../dnd-14-control-views.js'
import {fromLss,toLss} from '../lss.js'

function hero(id,...others){
  const job=['wizard','druid','cleric','bard','paladin'].find(k=>controlSpell14({id}).classes.includes(k))
  const ids=[id,...others]
  return read14({...create14(),name:'Тест',level:17,path:Array(17).fill(job),
    picks:{[job+'_prepared']:ids,[job+'_known']:ids,wizard_book:ids}})
}
function act(h,key,data={}){
  const alert={}
  const elements=Object.fromEntries(Object.entries({confirmed:true,modifier:0,mode:'normal',...data})
    .map(([k,v])=>[k,{value:String(v),valueAsNumber:Number(v),checked:v===true}]))
  const target={form:{elements,querySelector:()=>alert}}
  const render=()=>calculate14(h)
  const tools={render,show:(_,html)=>html,done:message=>{render();return message},
    askDice:(label,dice,done)=>({dice,roll:(...faces)=>done(()=>faces.shift())})}
  return controlAction14(h,render(),key,target,tools)??alert.textContent
}
function start(h,id,level=controlSpell14({id}).level){
  const job=h.path[0],s=controlSpell14({id})
  assert.equal(controlMenu14(h,{id:job},s,level),'',id)
  assert.ok(cast14(h,calculate14(h),job,id,'slot'+level),id)
  const key=['start',job,id,level].join('|')
  assert.ok(controlMenu14(h,{id:job},s,level).includes(key),id)
  const html=act(h,key)
  assert.match(html,/Имя или номер цели/,id)
  assert.equal(act(h,key),undefined,id)
  return html
}
function setup(id,level){
  const h=hero(id)
  start(h,id,level)
  return h
}
const save=(h,victim='Страж',opts={})=>act(h,'save:0',{victim,...opts})
const group=h=>h.control[0]
const row=h=>group(h).rows[0]
function exportCheck(h){
  const copy=read14(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy.control,h.control)
  assert.deepEqual(fromLss(toLss(h)).hero.control,h.control)
  return copy
}

test('All 31 control spells take a real cast through targeting, print, saves and expiry',()=>{
  assert.equal(controlRules14.size,31)
  for(const [id,rule] of controlRules14){
    const h=setup(id)
    const result=save(h,'<Дух>',{known:0,link:0,choice:rule.choices?.[0]})
    if(rule.direct)assert.equal(typeof result,'string',id)
    else result.roll(1)
    assert.equal(row(h).status,'active',id)
    assert.match(controlPanel14(h,true),/&lt;Дух&gt;/,id)
    assert.doesNotMatch(controlPanel14(h,true),/<Дух>|<button/,id)
    const copy=exportCheck(h)
    assert.match(act(copy,'open:0'),/Снять эффект с цели/,id)
    advance14(copy,group(copy).left)
    assert.deepEqual(copy.control,[],id)
  }
})

test('Upcasting checks distinct eligible targets at cast time, including saves that succeeded',()=>{
  const h=setup('hold-person',4)
  assert.match(save(h,'Цель',{confirmed:false}),/Подтвердите/)
  assert.match(save(h,'Цель',{modifier:2.5}),/Проверьте/)
  assert.match(save(h,'  '),/Укажите/)
  save(h,'  Капитан  ').roll(20)
  assert.match(save(h,'капитан'),/уже проверена/)
  save(h,'Второй').roll(1)
  advance14(h,1)
  assert.equal(save(h,'Третий'),undefined)
  assert.deepEqual(group(h).rows.map(r=>r.status),['pass','active'])
  assert.doesNotMatch(controlPanel14(h,true),/Капитан/)
  act(h,'release:0:1')
  assert.equal(group(h).rows[1].status,'ended')
  act(h,'close:0')
  assert.equal(h.focus.id,'hold-person')
  assert.deepEqual(h.control,[])
})

test('Replacing concentration invalidates late dice even at the same slot and retains non-concentration',()=>{
  const h=hero('hold-person','blindness-deafness')
  start(h,'blindness-deafness')
  save(h,'Маг',{choice:'Глухота'}).roll(1)
  start(h,'hold-person')
  const late=save(h)
  start(h,'hold-person')
  late.roll(1)
  assert.equal(group(h).rows.length,0)
  const now=save(h)
  now.roll(1)
  now.roll(20)
  assert.equal(group(h).rows.length,1)
  const end=act(h,'end:0:0')
  h.focus=null
  end.roll(20)
  calculate14(h)
  assert.equal(h.control.length,1)
  assert.equal(row(h).choice,'Глухота')
  assert.equal(row(h).status,'active')
  exportCheck(h)
})

test('Laughter repeats after each hit independently from its one end-of-turn save',()=>{
  const h=setup('tashas-hideous-laughter')
  save(h).roll(1)
  const hurt=act(h,'damage:0:0')
  assert.equal(hurt.dice[0].count,2)
  hurt.roll(1,2)
  act(h,'end:0:0').roll(2)
  const copy=exportCheck(h)
  assert.equal(act(copy,'end:0:0'),undefined)
  const cancel=act(copy,'damage:0:0',{mode:'dis'})
  assert.equal(cancel.dice[0].count,1)
  cancel.roll(2)
  advance14(copy,1)
  assert.equal(act(copy,'end:0:0').dice[0].count,1)
  act(copy,'damage:0:0').roll(2,20)
  assert.equal(row(copy).status,'ended')
  exportCheck(copy)
})

test('Dominate grants combat advantage initially and normal saves only after damage',()=>{
  const h=setup('dominate-person')
  const check=save(h,'Маг',{combat:true})
  assert.equal(check.dice[0].count,2)
  check.roll(2,3)
  assert.equal(act(h,'end:0:0'),undefined)
  const again=act(h,'damage:0:0',{combat:true})
  assert.equal(again.dice[0].count,1)
  again.roll(20)
  assert.equal(row(h).status,'ended')
})

test('A duel continues after moving out, Compulsion saves after movement, Fear only out of sight',()=>{
  for(const [id,op,text] of [['compelled-duel','duel',/30 фт/],['compulsion','move',/после вынужденного/i],['fear','end',/вне прямой видимости/]]){
    const h=setup(id)
    save(h).roll(1)
    assert.match(act(h,'open:0'),text)
    assert.equal(act(h,'damage:0:0'),undefined)
    act(h,op+':0:0').roll(20)
    assert.equal(row(h).status,id==='compelled-duel'?'active':'ended')
  }
})

test('Entangle frees a creature with a Strength check and keeps the difficult terrain',()=>{
  const h=setup('entangle')
  assert.match(save(h).dice[0].label,/Спасбросок Силы/)
  save(h).roll(1)
  const escape=act(h,'strength:0:0')
  assert.match(escape.dice[0].label,/Проверка Силы/)
  escape.roll(group(h).dc)
  assert.equal(row(h).status,'ended')
  assert.equal(h.focus.id,'entangle')
})

test('Maze has no initial save and uses DC 20 or automatic escape',()=>{
  for(const automatic of [true,false]){
    const h=setup('maze')
    save(h)
    const check=act(h,'maze:0:0')
    assert.match(check.dice[0].label,/Проверка Интеллекта · Сл 20/)
    check.roll(19)
    assert.equal(row(h).status,'active')
    if(automatic)assert.match(act(h,'maze:0:0',{automatic}),/Автоматический успех/)
    else act(h,'maze:0:0',{modifier:1}).roll(19)
    assert.equal(h.focus,null)
    assert.deepEqual(h.control,[])
  }
})

test('Flesh to Stone counts the initial failure and subsequent nonconsecutive successes or failures',()=>{
  for(const petrify of [true,false]){
    const h=setup('flesh-to-stone')
    save(h).roll(1)
    for(const n of [20,1,20]){
      act(h,'end:0:0').roll(n)
      assert.equal(act(h,'end:0:0'),undefined)
      advance14(h,1)
    }
    assert.equal(row(h).failures,2)
    assert.equal(row(h).successes,2)
    const copy=exportCheck(h)
    act(copy,'end:0:0').roll(petrify?1:20)
    if(petrify){
      assert.deepEqual(row(copy),{name:'Страж',status:'stone'})
      assert.equal(act(copy,'end:0:0'),undefined)
      exportCheck(copy)
    }else{
      assert.equal(copy.focus,null)
      assert.deepEqual(copy.control,[])
    }
  }
})

test('Scrying combines familiarity with physical link and rejects forged modifiers',()=>{
  const h=setup('scrying')
  assert.match(save(h,'Маг',{known:0,link:-11}),/Проверьте/)
  const check=save(h,'Маг',{known:-5,link:-10,modifier:2})
  assert.equal(check.dice[0].bonus,-13)
  check.roll(20)
  assert.equal(row(h).status,'active')
})

test('Calm Emotions allows a voluntary failure with a valid choice and no dice',()=>{
  const h=setup('calm-emotions')
  assert.match(save(h,'Друг',{voluntary:true,choice:'???'}),/Выберите/)
  assert.match(save(h,'Друг',{voluntary:true,choice:'Безразличие'}),/Добровольный провал/)
  assert.equal(row(h).choice,'Безразличие')
  exportCheck(h)
})

test('Restore discards mismatched spells, times and invalid or duplicate rows',()=>{
  const h=setup('hold-person',4)
  save(h).roll(2)
  const g=group(h)
  const modified={...g,rows:[row(h),{...row(h),name:'страж'},{...row(h),status:'stone',name:'Тень'}]}
  const data=[null,{...g,id:'unknown'},{...g,dc:NaN},{...g,level:1},{...g,left:g.left-1},modified,g]
  assert.deepEqual(read14({...h,control:data}).control,[g])
  assert.deepEqual(read14({...h,focus:null}).control,[])
  assert.deepEqual(read14({...h,control:'x'}).control,[])
})
