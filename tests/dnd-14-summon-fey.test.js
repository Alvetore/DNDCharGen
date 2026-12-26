import test from 'node:test'
import assert from 'node:assert/strict'
import {feyMenu14,feyAction14} from '../dnd-14-summon-fey.js'

function use(form,op,input={},options={}){
  const h={system:options.system||'dnd5e14',damage:7,conditions:['poisoned'],spent:{}}
  const t={form,scare:options.spent}
  const values={modifier:0,mode:'normal',distance:30,confirmed:true,...input}
  const elements=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:String(v),valueAsNumber:Number(v),checked:v===true}]))
  const alert={},result={alert,h,t,commits:0,shows:0}
  const target={form:{elements,querySelector:()=>alert},isConnected:true,...options.attrs}
  const tools={
    askDice:(label,groups,finish)=>{
      result.groups=groups
      result.roll=(...faces)=>finish(()=>faces.shift())
    },
    show:(_,html)=>{result.shows++;result.html=html;return html}
  }
  const commit=()=>{
    if(result.commits||options.stale)return false
    result.commits++
    if(op==='scare')t.scare=true
    return true
  }
  feyAction14(h,t,2,3,op,target,tools,commit)
  return result
}

test('Special actions are scoped to their creature and unavailable across systems or detached menus',()=>{
  assert.equal(feyMenu14({form:'wolf'},2,3),'')
  const hag=feyMenu14({form:'sea-hag'},2,3)
  assert.match(hag,/fey:2:3:appearance/)
  assert.match(hag,/fey:2:3:glare/)
  assert.match(hag,/отвести взгляд/)
  assert.doesNotMatch(hag,/fey:2:3:charm/)
  for(const action of [
    use('sea-hag','charm'),use('sea-hag','unknown'),use('sprite','glare'),
    use('sea-hag','glare',{},{system:'dnd5e24'}),
    use('sea-hag','glare',{},{attrs:{disabled:true}}),
    use('sea-hag','glare',{},{attrs:{isConnected:false}})
  ]){
    assert.equal(action.roll,undefined)
    assert.equal(action.commits,0)
    assert.equal(action.shows,0)
  }
})

test('Fey Charm checks creature type, charm limit, line of sight and distance before the Wisdom save',()=>{
  const attempt=values=>use('dryad','charm',{kind:'beast',charmed:2,...values})
  for(const v of [{kind:'undead'},{kind:'humanoid',charmed:1},{charmed:3},{charmed:-1},{charmed:1.5},
    {charmed:NaN},{confirmed:false},{distance:30.1},{distance:-1},{distance:NaN}]){
    const invalid=attempt(v)
    assert.ok(invalid.alert.textContent)
    assert.equal(invalid.roll,undefined)
  }
  const beast=attempt({mode:'dis',modifier:2})
  assert.deepEqual(beast.groups,[{label:'Спасбросок Мудрости · Сл 14',count:2,sides:20,bonus:2}])
  assert.match(beast.roll(17,11),/очарована на 24 часа/)
  assert.match(beast.html,/может повторить спасбросок/)
  const human=attempt({kind:'humanoid',charmed:0})
  assert.match(human.roll(14),/иммунитет к очарованию этой дриады на 24 часа/)
})

test('Horrific Appearance and Death Glare have distinct conditions and outcomes at the same DC',()=>{
  for(const op of ['appearance','glare']){
    assert.equal(use('sea-hag',op,{confirmed:false}).roll,undefined)
    assert.equal(use('sea-hag',op,{distance:31}).roll,undefined)
  }
  const fear=use('sea-hag','appearance')
  assert.match(fear.roll(10),/Испуг на 1 минуту/)
  assert.match(fear.html,/с помехой, если карга/)
  assert.match(use('sea-hag','appearance').roll(11),/иммунитет.*на 24 часа/)
  const glare=use('sea-hag','glare')
  assert.match(glare.roll(10),/до 0/)
  assert.equal(glare.h.damage,7)
  assert.match(use('sea-hag','glare').roll(11),/Хиты цели остаются прежними/)
})

test('Heart Sight needs contact, skips dice only for three automatic failures, and respects a rejected commit',()=>{
  const heart=(kind,data={},options)=>use('sprite','heart',{kind,...data},options)
  for(const kind of ['fiend','celestial','undead']){
    const reveal=heart(kind,{modifier:NaN})
    assert.equal(reveal.roll,undefined)
    assert.match(reveal.html,/Автоматический провал/)
    assert.match(reveal.html,/эмоциональное состояние и мировоззрение/)
    assert.match(reveal.html,/edit:2:3/)
    assert.equal(reveal.commits,1)
  }
  assert.equal(heart('fiend',{confirmed:false}).commits,0)
  assert.equal(heart('invalid').commits,0)
  assert.equal(heart('undead',{},{stale:true}).shows,0)
  const regular=heart('other',{mode:'adv'})
  assert.match(regular.groups[0].label,/Харизмы · Сл 10/)
  assert.doesNotMatch(regular.roll(3,10),/мировоззрение/)
  assert.match(regular.html,/эмоциональное состояние/)
  assert.match(heart('other').roll(9),/мировоззрение/)
})

test('Quasit Scare commits once, only after a valid die, including when the save succeeds',()=>{
  const scare=(data={},options)=>use('quasit','scare',{distance:20,...data},options)
  for(const data of [{distance:21},{mode:'other'},{modifier:1.5},{modifier:NaN}])assert.equal(scare(data).roll,undefined)
  const cancelled=scare(),bad=scare(),stale=scare({},{stale:true})
  assert.equal(cancelled.commits,0)
  assert.equal(bad.roll(21),undefined)
  assert.equal(bad.commits,0)
  assert.equal(stale.roll(1),undefined)
  assert.equal(stale.shows,0)
  const action=scare()
  assert.match(feyMenu14(action.t,2,3),/продолжительного отдыха квазита/)
  assert.match(action.roll(10),/избежала испуга/)
  action.roll(1)
  assert.equal(action.shows,1)
  assert.equal(feyMenu14(action.t,2,3),'')
  assert.equal(scare({},{spent:true}).roll,undefined)
  assert.match(scare().roll(9),/с помехой, если квазит/)
})
