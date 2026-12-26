import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14,read14,rest14} from '../dnd-14.js'
import {races14} from '../dnd-14-origins.js'
import {luckyTest14,luckyDefense14} from '../dnd-14-luck.js'
import {talents14} from '../dnd-14-talents.js'
import {d20Test,deathSave,resolveFocus} from '../rules.js'

const hero=(id='fighter',level=4)=>({...create14(),level,path:Array(level).fill(id),advances:{4:{feat:'lucky'}}})
function controls(){
  const ui={
    saves:0,refreshes:0,completed:0,
    save(){ui.saves++},refresh(){ui.refreshes++},
    askDice(label,groups,done,red,offer){
      assert.deepEqual(groups.map(g=>[g.count,g.sides]),[[1,20]])
      ui.offer=offer
      ui.draw=n=>done(()=>n)
    },
    choose(title,options,original,pick){Object.assign(ui,{options,original,pick})},
    show(title,html){ui.html=html}
  }
  return ui
}
function start(h,d,kind,key,roll,apply){
  const ui=controls(),calls=[]
  const next=typeof roll==='function'?roll:n=>{calls.push(n);return roll.shift()}
  luckyTest14(h,d,'Проверка',{kind,key},next,final=>{
    ui.completed++
    ui.result=apply?apply(final):d20Test(d,kind,key,final)
  },ui)
  ui.calls=calls
  return ui
}

test('Lucky can select any of three attack dice with disadvantage, preserving Bless and Bane',()=>{
  for(const [pick,critical,miss] of [[19,true,false],[1,false,true],[12,false,false]]){
    const h=hero()
    h.conditions=['prone']
    const d=calculate14(h)
    d.effects.bless=d.effects.bane=true
    const ui=start(h,d,'attack',0,[19,1,4,2])
    assert.equal(ui.completed,0)
    assert.equal(h.spent.featLucky,undefined)
    assert.match(ui.offer.html,/Помеха.*Благословение.*Порча/)
    ui.draw(12)
    assert.equal(ui.original,1)
    assert.deepEqual(ui.options.map(c=>c.face),[19,1,12])
    assert.equal(ui.saves,1)
    assert.equal(ui.completed,0)
    ui.draw(20)
    ui.offer.keep()
    ui.pick(7)
    assert.equal(ui.completed,0)
    ui.pick(pick)
    ui.pick(1)
    assert.equal(ui.completed,1)
    assert.equal(ui.refreshes,1)
    assert.equal(ui.saves,1)
    assert.equal(h.spent.featLucky,1)
    assert.deepEqual(ui.calls,[20,20,4,4])
    assert.deepEqual(ui.result.rolls,[19,1,12])
    assert.equal(ui.result.total,pick+d.attacks[0].attack+2)
    assert.equal(ui.result.critical,critical)
    assert.equal(ui.result.miss,miss)
  }
})

test('Keeping advantage before rolling Lucky costs nothing, while choosing the original after drawing still costs one',()=>{
  const h=hero(),d=calculate14(h)
  d.conditions.add('invisible')
  const ui=start(h,d,'attack',0,[4,18])
  ui.offer.keep()
  ui.draw(20)
  ui.offer.keep()
  assert.equal(ui.result.face,18)
  assert.equal(ui.completed,1)
  assert.equal(ui.saves,0)
  assert.deepEqual(h.spent,{})
  const paid=start(h,d,'attack',0,[4,18])
  paid.draw(1)
  paid.pick(paid.original)
  assert.equal(paid.result.face,18)
  assert.equal(h.spent.featLucky,1)
  assert.equal(paid.saves,1)
})

test('Lucky applies Reliable Talent to the selected die and uses the original contextual modifier',()=>{
  const h=hero('rogue',11),d=calculate14(h),skill=d.prof.trained[0]
  d.skillBonus[skill]+=4
  const ui=start(h,d,'skill',skill,[17])
  ui.draw(3)
  ui.pick(3)
  assert.equal(ui.result.total,10+d.skillBonus[skill])
  assert.match(ui.result.notes.join(),/Надежный талант/)
  const high=start(h,calculate14(h),'skill',skill,[2])
  high.draw(20)
  high.pick(20)
  assert.equal(high.result.total,20+d.skillBonus[skill]-4)
  assert.doesNotMatch(high.result.notes.join(),/Надежный талант/)
})

test('Halfling Luck precedes Lucky and is available at most once on the same check',()=>{
  const h=hero()
  h.race=races14.findIndex(r=>r.id==='halfling')
  const d=calculate14(h)
  let ui=start(h,d,'saveRoll',3,[1,7])
  ui.draw(1)
  assert.equal(ui.original,7)
  ui.pick(7)
  assert.deepEqual(ui.result.rolls,[7,1])
  assert.match(ui.result.notes.join(),/1 → 7/)
  ui=start(h,calculate14(h),'initiative',1,[5])
  ui.draw(1)
  assert.equal(ui.completed,0)
  assert.equal(ui.options,undefined)
  ui.draw(16)
  ui.pick(16)
  assert.equal(ui.result.face,16)
  assert.match(ui.result.notes.join(),/1 → 16/)
  assert.equal(h.spent.featLucky,2)
})

test('Lucky resolves a death save and concentration only once after the final choice',()=>{
  const h=hero()
  h.damage=calculate14(h).hp
  const d=calculate14(h)
  const ui=start(h,d,'deathSave',undefined,[1],next=>deathSave(h,d,'roll',next))
  ui.draw(20)
  assert.equal(h.damage,d.hp)
  assert.equal(h.deathFails,0)
  ui.pick(20)
  ui.pick(1)
  assert.equal(h.damage,d.hp-1)
  assert.equal(h.deathFails,0)
  h.focus={id:'bless',checks:[15,12],self:true}
  const stats=calculate14(h)
  const focus=start(h,stats,'concentration',2,[1,2],next=>resolveFocus(h,'roll',next,stats))
  focus.draw(19)
  assert.deepEqual(h.focus.checks,[15,12])
  focus.pick(19)
  assert.deepEqual(h.focus.checks,[12])
  assert.equal(h.spent.featLucky,2)
})

test('No offer for Portent, automatic failure, another ruleset, missing feat or depleted resource',()=>{
  const h=hero(),d=calculate14(h)
  const portent=Object.assign(()=>assert.fail(),{portent14:9})
  assert.equal(start(h,d,'test',0,portent).result.face,9)
  d.conditions.add('paralyzed')
  assert.equal(start(h,d,'saveRoll',0,[]).result.autoFail,true)
  const other=start(h,{...d,classic:false},'test',0,[8])
  assert.equal(other.result.face,8)
  const plain=create14()
  assert.equal(start(plain,calculate14(plain),'test',0,[7]).result.face,7)
  h.spent.featLucky=3
  const loaded=read14(JSON.parse(JSON.stringify(h)))
  rest14(loaded,calculate14(loaded),false)
  assert.equal(start(loaded,calculate14(loaded),'test',0,[13]).result.face,13)
  assert.doesNotMatch(talents14(loaded,calculate14(loaded),false),/lucky14/)
  rest14(loaded,calculate14(loaded),true)
  assert.match(talents14(loaded,calculate14(loaded),false),/lucky14/)
  assert.doesNotMatch(talents14(loaded,calculate14(loaded),true),/lucky14/)
})

test('Incoming attack uses an unmodified enemy d20 and consumes one point only on a valid draw',()=>{
  const h=hero(),d=calculate14(h),ui=controls()
  const enemy={valueAsNumber:21,reportValidity:()=>true},target={form:{elements:{enemy}}}
  const press=key=>luckyDefense14(h,d,key,target,ui)
  press('open')
  assert.match(ui.html,/без модификаторов/)
  press('draw')
  assert.equal(ui.draw,undefined)
  enemy.valueAsNumber=18
  press('draw')
  ui.draw(0)
  assert.equal(ui.saves,0)
  press('draw')
  ui.draw(2)
  ui.draw(8)
  assert.deepEqual(ui.options.map(c=>c.face),[18,2])
  ui.pick(2)
  assert.match(ui.html,/Выбран к20.*2/)
  assert.equal(ui.saves,1)
  assert.deepEqual(h.spent,{featLucky:1})
  assert.equal(h.damage,0)
})
