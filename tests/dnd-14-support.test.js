import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,inventory14,rest14} from '../dnd-14.js'
import {support14,supportControls14,kitLabel14} from '../dnd-14-support.js'
import {applySpell14} from '../dnd-14-effects.js'
import {spellById14} from '../dnd-14-magic.js'
import {sheet,editor} from '../dnd-14-views.js'
import {toLss,importFile} from '../lss.js'

const kit='healers-kit'
const hero=(extra={})=>({...create14(),name:'Дара',level:8,path:[...Array(4).fill('fighter'),...Array(4).fill('cleric')],
  advances:{4:{feat:'healer'},8:{feat:'inspiring-leader'}},mode:'manual',scores:[15,10,14,10,13,15],
  bag:{[kit]:1},damage:25,...extra})
const trade=(h,key,d=calculate14(h))=>inventory14(h,d,kit,key)
const status=h=>calculate14(h).support
const rest=(h,long=false)=>rest14(h,calculate14(h),long)
const ui=(h,paper=false)=>supportControls14(h,calculate14(h),paper)
const form=elements=>{
  const alert={textContent:''}
  return {form:{elements,querySelector:()=>alert},alert}
}
const person=(value='Мира',valueAsNumber=3)=>form({ally:{value},hitDice:{valueAsNumber}})
const speech=(value='',checked=false)=>form({allies:{value},includeSelf:{checked}})
function press(h,key,target=null,d=calculate14(h)){
  const result={messages:[]}
  support14(h,d,key,target,{
    done:message=>result.messages.push(message),
    show:(title,html)=>{result.title=title;result.html=html},
    askDice:(label,dice,resolve)=>Object.assign(result,{label,dice,resolve})
  })
  return result
}

test('one kit grants ten uses, buying adds ten, selling preserves an open kit and cannot refund used supplies',()=>{
  const h=hero({bag:{}})
  assert.equal(status(h).left,0)
  assert.match(ui(h),/нужен комплект/)
  const gold=calculate14(h).gold
  trade(h,'buy')
  assert.equal(calculate14(h).gold,gold-5)
  for(let i=0;i<3;i++)press(h,'stabilize',person())
  assert.equal(status(h).left,7)
  trade(h,'buy')
  assert.equal(status(h).left,17)
  const stale=calculate14(h)
  trade(h,'sell')
  assert.equal(status(h).left,7)
  assert.equal(calculate14(h).gold,gold-7.5)
  trade(h,'sell',stale)
  assert.equal(status(h).left,7)
  assert.match(kitLabel14(calculate14(h),kit),/продажа за 1.75 ЗМ/)
  trade(h,'sell')
  assert.equal(calculate14(h).gold,gold-5.75)
  assert.equal(h.bag[kit],undefined)
  assert.equal(h.support,undefined)
  assert.match(trade(h,'buy'),/Не хватает золота/)
  trade(h,'take')
  assert.equal(status(h).left,10)
  assert.equal(calculate14(h).gold,gold-5.75)
})

test('stabilization works without a feat and dropping or spending the last kit clears its counter',()=>{
  const h=hero({advances:{},bag:{[kit]:2}})
  assert.equal(status(h).healer,false)
  assert.doesNotMatch(press(h,'kit').html,/Вылечить/)
  assert.match(press(h,'stabilize',person()).html,/0 хитов/)
  assert.equal(press(h,'self').resolve,undefined)
  assert.equal(press(h,'ally',person()).resolve,undefined)
  trade(h,'drop')
  assert.equal(status(h).left,9)
  trade(h,'drop')
  assert.equal(h.support,undefined)
  assert.equal(ui(h),'')
  trade(h,'take')
  trade(h,'take')
  for(let i=0;i<20;i++){
    assert.equal(status(h).left,20-i)
    press(h,'stabilize',person())
  }
  assert.equal(h.bag[kit],undefined)
  assert.equal(press(h,'stabilize',person()).messages.length,0)
  assert.equal(h.damage,25)
})

test('Healer uses total Hit Dice including spent dice and commits only one valid roll, capped by missing HP',()=>{
  const h=hero({spent:{hit10:4,hit8:4},temp:7})
  const before=structuredClone(h)
  const action=press(h,'self')
  assert.deepEqual(action.dice,[{count:1,sides:6,bonus:12}])
  assert.deepEqual(h,before)
  action.resolve(()=>0)
  action.resolve(()=>7)
  assert.deepEqual(h,before)
  action.resolve(()=>4)
  action.resolve(()=>5)
  assert.equal(action.messages.length,1)
  assert.equal(h.damage,9)
  assert.equal(h.temp,7)
  assert.deepEqual(h.spent,before.spent)
  assert.equal(status(h).left,9)
  assert.equal(press(h,'self').resolve,undefined)
  rest(h)
  assert.equal(status(h).left,9)
  const second=press(h,'self')
  second.resolve(()=>6)
  assert.equal(h.damage,0)
  assert.match(second.html,/Восстановлено себе<\/strong> 9/)
  rest(h)
  assert.equal(press(h,'self').resolve,undefined)
  assert.equal(status(h).left,8)
})

test('the ally gets a separate use, only stabilization is repeatable, and rest is per recipient',()=>{
  const h=hero()
  const action=press(h,'ally',person(' Мира  Лесная ',5))
  assert.deepEqual(action.dice,[{count:1,sides:6,bonus:9}])
  action.resolve(()=>4)
  assert.equal(h.damage,25)
  assert.match(action.html,/Мира Лесная<\/strong> 13/)
  const again=person('мира лесная')
  assert.equal(press(h,'ally',again).resolve,undefined)
  assert.match(again.alert.textContent,/после её отдыха/)
  assert.match(press(h,'stabilize',again).html,/1 хит/)
  assert.equal(status(h).left,8)
  press(h,'ally',person('Леон')).resolve(()=>1)
  rest(h,true)
  assert.equal(status(h).left,7)
  assert.equal(press(h,'ally',again).resolve,undefined)
  press(h,'rest:0')
  assert.deepEqual(status(h).treated,['Леон'])
  assert.ok(press(h,'ally',again).resolve)
  assert.equal(press(h,'ally',person('Леон')).resolve,undefined)
})

test('invalid or stale rolls, missing kits and incapacitation never mutate the inventory or heal the actor',()=>{
  const h=hero()
  for(const target of [person(''),person(' Дара '),person('Мира',NaN),person('Мира',0),person('Мира',1.5)]){
    assert.equal(press(h,'ally',target).resolve,undefined)
    assert.ok(target.alert.textContent)
  }
  for(const change of [
    h=>trade(h,'drop'),h=>{h.conditions=['paralyzed']},h=>{h.damage=calculate14(h).hp},
    h=>{h.advances={}},h=>{h.temp=1;press(h,'stabilize',person())}
  ]){
    const h=hero(),pending=press(h,'self')
    change(h)
    const expected=structuredClone(h)
    pending.resolve(()=>5)
    assert.deepEqual(h,expected)
  }
  assert.equal(status(h).left,10)
  const disabled=hero({conditions:['stunned']})
  assert.equal(press(disabled,'stabilize',person()).messages.length,0)
  assert.equal(press(disabled,'inspire',speech('',true)).messages.length,0)
  assert.equal(status(disabled).left,10)
})

test('Beacon of Hope maximizes local healing only and never grants a second use',()=>{
  const h=hero()
  applySpell14(h,spellById14.get('beacon-of-hope'),3)
  const action=press(h,'self')
  assert.equal(action.resolve,undefined)
  assert.equal(h.damage,7)
  press(h,'self')
  assert.equal(h.damage,7)
  assert.ok(press(h,'ally',person()).resolve)
})

test('Inspiring Leader advances ten minutes, counts self among six, and never stacks temporary HP',()=>{
  const h=hero({temp:2})
  applySpell14(h,spellById14.get('haste'),3)
  applySpell14(h,spellById14.get('longstrider'),1)
  const before=structuredClone(h)
  assert.match(press(h,'speech').html,/10 минут/)
  for(const target of [speech(),speech('A,B,C,D,E,F',true),speech('Аня\nАНЯ'),speech('Дара')]){
    press(h,'inspire',target)
    assert.ok(target.alert.textContent)
    assert.deepEqual(h,before)
  }
  press(h,'inspire',speech('A,B,C,D,E',true))
  assert.equal(h.temp,11)
  assert.equal(h.focus,null)
  assert.equal(h.ongoing[0].left,500)
  assert.equal(h.damage,25)
  assert.equal(status(h).inspired.length,6)
  const duplicate=speech('a,F')
  press(h,'inspire',duplicate)
  assert.match(duplicate.alert.textContent,/повторно/)
  assert.equal(h.ongoing[0].left,500)
  press(h,'inspire',speech('F'))
  assert.equal(status(h).inspired.length,7)
  h.temp=0
  press(h,'inspire',speech('',true))
  assert.equal(h.temp,0)
  rest(h)
  press(h,'inspire',speech('',true))
  assert.equal(h.temp,11)
  rest(h)
  h.temp=23
  press(h,'inspire',speech('',true))
  assert.equal(h.temp,23)
  assert.equal(status(h).inspired.includes(''),false)
  rest(h,true)
  assert.equal(h.temp,0)
})

test('support targets and kit charges persist across native and LSS saves without leaking HTML',()=>{
  const h=hero(),name='<Мира & Лес>'
  press(h,'ally',person(name)).resolve(()=>4)
  press(h,'inspire',speech(name,true))
  assert.equal(status(h).left,9)
  const native=read14(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(native.support,h.support)
  const lss=importFile(JSON.stringify(toLss(h)))
  assert.deepEqual(lss.hero.support,h.support)
  assert.match(ui(native),/&lt;Мира &amp; Лес&gt;/)
  assert.doesNotMatch(ui(native,true),/<button|<input|<Мира/)
  const d=calculate14(native)
  assert.match(sheet(native,d),/data-action="support14"/)
  assert.match(editor(native,d,{step:6,query:'',queryFilter:''}),/Осталось применений · 9 \/ 10/)
  press(native,'rest:0')
  assert.deepEqual(status(native).treated,[])
  assert.deepEqual(status(native).inspired,[''])
  assert.equal(status(native).left,9)
  const invalid=read14({...h,support:{used:123,treated:[2,{},null,' Мира ','мира'],inspired:'да'}})
  assert.equal(status(invalid).left,10)
  assert.deepEqual(invalid.support,{treated:['мира']})
})
