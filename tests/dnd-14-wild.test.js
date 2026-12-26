import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {advance14,breakInvisibility14} from '../dnd-14-effects.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {surge14,chaosRoll14,lowestSlots14} from '../dnd-14-wild.js'
import {wildControls14,wildAction14} from '../dnd-14-wild-views.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {d20Test,changeHitPoints} from '../rules.js'
import {damageAfter,damageTypes} from '../dnd-effects.js'
import {toLss,fromLss} from '../lss.js'

const missile='magic-missile'
function hero(n=14,extra={}){
  return read14({...create14(),name:'Тест',level:n,path:Array(n).fill('sorcerer'),subclasses:{sorcerer:1},
    picks:{sorcerer_known:[missile,'blur','invisibility'],sorcerer_cantrips:['fire-bolt']},...extra})
}
function use(h,op,faces,target={}){
  const d=calculate14(h),ui={}
  wildAction14(h,d,op,target,{
    show(title,html){Object.assign(ui,{title,html})},
    askDice(label,groups,finish){Object.assign(ui,{label,groups,finish})},
    rollTest(label,test,stats){Object.assign(ui,{label,test,stats})},
    done(message){ui.done=true;ui.message=message}
  })
  if(faces){
    assert.ok(ui.finish,'No dice for '+op)
    assert.equal(ui.groups[0].count,faces.length)
    let i=0
    ui.finish(()=>faces[i++])
  }
  return ui
}
function cast(h,id=missile,key='slot1',src='sorcerer'){
  assert.equal(cast14(h,calculate14(h),src,id,key),true)
}
function wave(h,face,values){
  h.wild??={effects:{}}
  h.wild.pending={reason:'surge',faces:[face]}
  return use(h,'pick:0',values)
}

test('All 100 faces resolve into 50 PHB pairs with references to real 2014 spells and no missing outcomes',()=>{
  const keys=new Set()
  for(let n=1;n<=100;n++){
    const row=surge14(n)
    assert.equal(row,surge14(n%2?n+1:n-1))
    keys.add(row.id)
    if(row.spell)assert.ok(spellById14.has(row.spell))
    const h=hero()
    const ui=wave(h,n,row.dice?Array(row.dice.count).fill(1):undefined)
    assert.ok(ui.done,row.name)
    assert.ok(ui.html.includes(row.name))
    assert.ok(!h.wild.pending)
  }
  assert.equal(keys.size,50)
  for(const n of [0,101,-1,1.2,'31',NaN])assert.equal(surge14(n),undefined)
  assert.match(use(hero(),'table').html,/99–00/)
})
test('Only a successful levelled sorcerer spell enables a check, never a cantrip or another source',()=>{
  const h=hero()
  assert.equal(use(h,'check').finish,undefined)
  assert.equal(cast14(h,calculate14(h),'sorcerer',missile,'slot9'),false)
  assert.equal(h.wild,null)
  cast(h,'fire-bolt','free')
  assert.equal(use(h,'check').finish,undefined)
  cast(h)
  const d=calculate14(h)
  assert.doesNotMatch(castMenu14(h,d,'sorcerer',missile),/Проверить волну/)
  assert.match(castMenu14(h,d,'sorcerer',missile,1),/Проверить волну/)
  assert.doesNotMatch(sheet(h,d,true),/data-action="wild14"/)
  const mixed=hero(5,{path:['sorcerer','wizard','wizard','wizard','wizard'],
    picks:{wizard_book:[missile],wizard_prepared:[missile],sorcerer_known:[missile]}})
  cast(mixed,missile,'slot1','wizard')
  assert.ok(!mixed.wild?.cast)
  const dragon=hero(14,{subclasses:{sorcerer:0}})
  cast(dragon)
  assert.equal(dragon.wild,null)
  assert.equal(wildControls14(dragon,calculate14(dragon)),'')
  assert.equal(use(dragon,'table').html,undefined)
})
test('Check once per turn, no automatic wave on a hit, no duplicate resolution and cancellation costs nothing',()=>{
  const h=hero(1)
  cast(h)
  const initial=JSON.stringify(h)
  const prompt=use(h,'check')
  assert.equal(JSON.stringify(h),initial)
  prompt.finish(()=>15)
  prompt.finish(()=>1)
  assert.ok(!h.wild.required)
  assert.equal(h.wild.checked,true)
  assert.equal(use(h,'surge').finish,undefined)
  cast(h)
  assert.equal(use(h,'check').finish,undefined)
  use(h,'later',[1])
  assert.equal(h.wild.required,true)
  assert.equal(use(h,'surge:one').finish,undefined)
  use(h,'surge',[51])
  assert.ok(!h.wild.effects[51])
  use(h,'pick:0')
  assert.equal(h.wild.effects[51],10)
  assert.equal(h.spent.slot1,2)
  advance14(h,1)
  assert.ok(!h.wild.checked)
  assert.equal(h.wild.effects[51],9)
})
test('Tides of Chaos grants one advantage, cancels disadvantage, spends once and skips Portent',()=>{
  const h=hero(),d=calculate14(h)
  for(const [kind,key] of [['skill','Восприятие'],['initiative'],['attack',0],['spellAttack',0],['saveRoll',3],['concentration',2],['deathSave']]){
    const context=chaosRoll14(h,d,{kind,key,chaos14:true})
    const values=[7,18]
    const result=d20Test(context.stats,kind,key,()=>values.shift())
    assert.equal(result.face,18,kind)
    assert.equal(d20Test(d,kind,key,()=>7).rolls.length,1)
    assert.equal(context.spend({portent14:14}),false)
  }
  const context=chaosRoll14(h,d,{chaos14:true})
  context.stats.conditions.add('poisoned')
  assert.equal(d20Test(context.stats,'attack',0,()=>7).rolls.length,1)
  assert.equal(context.spend({}),true)
  assert.equal(context.spend({}),false)
  assert.equal(chaosRoll14(h,d,{chaos14:true}),undefined)
  rest14(h,calculate14(h),false)
  assert.equal(h.spent.chaos,1)
  rest14(h,calculate14(h),true)
  assert.ok(!h.spent.chaos)
})
test('Only the GM-requested direct surge restores Tides, and only the chosen result applies',()=>{
  const h=hero(14,{spent:{chaos:1,sorcery:5},damage:30})
  cast(h)
  use(h,'check',[1])
  use(h,'surge',[53,52])
  use(h,'pick:1')
  assert.equal(h.spent.chaos,1)
  cast(h)
  use(h,'chaos',[99,39])
  const prompt=use(h,'pick:1')
  assert.equal(h.damage,30)
  const saved=read14(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(saved.wild.pending,{reason:'chaos',faces:[99,39]})
  prompt.finish(()=>8)
  prompt.finish(()=>9)
  assert.equal(h.damage,14)
  assert.equal(h.spent.sorcery,5)
  assert.ok(!h.spent.chaos)
  assert.equal(use(h,'pick:0').done,undefined)
  use(saved,'pick:0')
  assert.equal(saved.damage,30)
  assert.ok(!saved.spent.sorcery&&!saved.spent.chaos)
  assert.equal(use(saved,'chaos').finish,undefined)
})
test('A direct wave can follow Tides spent on its spell attack and returns the use when rolling, not again after a rest',()=>{
  const h=hero(6,{picks:{sorcerer_known:['scorching-ray']}})
  cast(h,'scorching-ray','slot2')
  const d=calculate14(h),cast14={spell:spellById14.get('scorching-ray'),source:d.magic.sources[0]}
  chaosRoll14(h,d,{kind:'spellAttack',chaos14:true,cast14}).spend({})
  assert.equal(h.spent.chaos,1)
  use(h,'chaos',[39])
  assert.ok(!h.spent.chaos)
  rest14(h,calculate14(h),true)
  chaosRoll14(h,calculate14(h),{kind:'skill',chaos14:true}).spend({})
  use(h,'pick:0',[7,3])
  assert.equal(h.spent.chaos,1)
})
test('Bubbles blocks verbal casting before any costs, except valid Subtle Spell',()=>{
  const h=hero()
  wave(h,49)
  const d=calculate14(h)
  assert.equal(cast14(h,d,'sorcerer',missile,'slot1'),false)
  assert.doesNotMatch(castMenu14(h,d,'sorcerer',missile),/data-action="use14"/)
  h.choices.meta0='Неуловимое заклинание'
  const silent=calculate14(h)
  assert.match(castMenu14(h,silent,'sorcerer',missile),/value="subtle"/)
  assert.equal(cast14(h,silent,'sorcerer',missile,'slot1'),false)
  assert.deepEqual(h.spent,{})
  assert.equal(cast14(h,silent,'sorcerer',missile,'slot1',{meta:'subtle'}),true)
  assert.equal(h.spent.sorcery,1)
  advance14(h,10)
  cast(h)
  assert.equal(h.spent.slot1,2)
})
test('Controlled Chaos uses class level, can opt for one die and refuses stale or invalid results',()=>{
  const h=hero(14,{spent:{chaos:1}})
  cast(h)
  use(h,'chaos',[3,0])
  assert.ok(!h.wild.pending)
  use(h,'chaos',[3,101])
  assert.ok(!h.wild.pending)
  const target={isConnected:true},pending=use(h,'chaos',null,target)
  target.isConnected=false
  pending.finish(()=>40)
  assert.ok(!h.wild.pending)
  use(h,'chaos:one',[95])
  assert.equal(h.wild.pending.faces.length,1)
  const mixed=hero(14,{path:[...Array(13).fill('sorcerer'),'fighter'],spent:{chaos:1}})
  cast(mixed)
  assert.equal(use(mixed,'chaos').groups[0].count,1)
})
test('Wave spell bypasses costs and concentration, with correct missile, area and recovery dice',()=>{
  const h=hero()
  cast(h,'blur','slot2')
  const before=structuredClone(h.focus)
  assert.match(wave(h,9,[4]).html,/всего за семь · 35/)
  assert.match(wave(h,7,[1,1,1,1,1,1,1,2]).html,/спасброске · 4/)
  wave(h,13)
  assert.deepEqual(h.focus,before)
  assert.equal(h.wild.effects[13],10)
  assert.deepEqual(h.spent,{slot2:1})
  h.damage=20
  h.ongoing=[{id:'regenerate',level:7,self:true,left:3}]
  wave(h,15)
  assert.equal(advance14(h,2),12)
  assert.equal(advance14(h,10),8)
  assert.equal(h.damage,0)
  assert.deepEqual(h.wild.effects,{})
})
test('Wave restores only one lowest spent slot, including equal-level Pact Magic choices',()=>{
  const h=hero(7,{path:[...Array(6).fill('sorcerer'),'warlock'],spent:{slot1:2,slot2:2,pact:1}})
  assert.deepEqual(lowestSlots14(h,calculate14(h)).map(r=>r.key),['slot1','pact'])
  assert.equal(wave(h,59).done,undefined)
  assert.equal(use(h,'pick:0:slot2').done,undefined)
  use(h,'pick:0:pact')
  assert.deepEqual(h.spent,{slot1:2,slot2:2,pact:0})
  assert.equal(use(h,'pick:0:slot1').done,undefined)
})
test('Surges last independently of spell timers, with resistance, vulnerability, invisibility and loss of control at zero HP',()=>{
  const h=hero(),base=calculate14(h)
  for(const n of [51,69,71,89,95])wave(h,n)
  let d=calculate14(h)
  assert.equal(d.ac,base.ac+2)
  assert.ok(d.conditions.has('invisible'))
  for(const t of damageTypes)assert.equal(damageAfter(d,15,t),t==='Колющий'?14:7)
  breakInvisibility14(h)
  assert.ok(!calculate14(h).conditions.has('invisible'))
  wave(h,41)
  d=calculate14(h)
  assert.equal(d.canAct,false)
  assert.equal(damageAfter(d,10,'Огонь'),10)
  changeHitPoints(h,d,-d.hp)
  calculate14(h)
  assert.ok(!h.wild.effects[41])
  advance14(h,10)
  assert.equal(calculate14(h).ac,base.ac)
})
test('A repeating surge queues each elapsed turn and ignores 01–02 without extending itself',()=>{
  const h=hero()
  wave(h,1)
  advance14(h,1)
  assert.equal(h.wild.due,1)
  use(h,'repeat',[2,99])
  use(h,'pick:0')
  assert.equal(h.wild.effects[1],9)
  assert.equal(use(h,'repeat').finish,undefined)
  advance14(h,100)
  assert.equal(h.wild.due,9)
  assert.ok(!h.wild.effects[1])
})
test('Native and embedded LSS round trips keep timers and pending choices, without baking temporary AC into the public sheet',()=>{
  const h=hero()
  const base=calculate14(h).ac
  wave(h,51)
  wave(h,25)
  h.spent.chaos=1
  cast(h)
  use(h,'chaos',[77,87])
  const file=toLss(h)
  for(const saved of [read14(h),fromLss(file).hero]){
    assert.deepEqual(saved.wild,h.wild)
    assert.equal(calculate14(saved).ac,base+2)
    assert.ok(use(saved,'sight').stats.bonuses.some(b=>b.mode==='adv'))
    advance14(saved,10)
    assert.equal(calculate14(saved).ac,base)
  }
  const dirty={effects:{51:300,42:15,999:20,15:-2},cast:'bad-id',pending:{reason:'chaos',faces:[0,101]}}
  const saved=hero(14,{wild:dirty})
  calculate14(saved)
  assert.deepEqual(saved.wild,{effects:{51:10}})
  assert.equal(hero(14,{wild:dirty,subclasses:{sorcerer:0}}).wild,null)
})
