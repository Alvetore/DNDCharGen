import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {createHero,readHero,calculate,rest,changeMagicItem,setCondition} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {applyCast,endInvisibility} from '../dnd-session.js'
import {magicReaderTools} from '../views.js'

const items=[...book.values()].filter(e=>e.magicItem)
const entry=en=>items.find(e=>e.en===en)
const hero=(en,job='wizard',extra={})=>{
  const e=entry(en)
  return readHero({...createHero(),race:3,bg:11,level:13,subclass:0,job:classes.findIndex(c=>c.id===job),
    armor:'none',shield:'no',magicItems:[{key:e.key,equipped:true}],
    attunements:e.attune?[{name:e.name,checked:true}]:[],...extra})
}
const start=(h,stop=false)=>prepareItemEffect(h,h.magicItems[0].key,stop)
const use=(h,stop=false)=>assert.ok(start(h,stop).apply(()=>assert.fail('unexpected roll')))
const view=h=>magicReaderTools(book.get(h.magicItems[0].key),false,calculate(h))

test('six timed properties spend a charge, survive reload and expire without ending concentration',()=>{
  for(const [name,time] of [['Winged Boots',600],['Mythallar Cloak',10],['Gem of Seeing',100],
    ['Cloak of Invisibility',600],['Wand of Enemy Detection',10],['Mask of Changed Appearance',600]]){
    const h=hero(name),item=h.magicItems[0],initial=item.charges
    const spell=spells.find(s=>s.en==='Web')
    applyCast(h,spell,2)
    assert.match(view(h),/data-action="itemEffect"/)
    const stale=start(h)
    use(h)
    assert.equal(start(h),undefined)
    assert.equal(stale.apply(),undefined)
    assert.equal(item.charges,initial-1)
    assert.equal(item.effectRounds,time)
    assert.equal(h.focus.id,spell.id)
    assert.match(view(h),/data-action="stopItemEffect"/)
    tickEffects(h,time-1)
    const back=readHero(JSON.parse(JSON.stringify(h))),d=calculate(back)
    assert.equal(back.magicItems[0].effectRounds,1)
    if(name==='Winged Boots'||name==='Mythallar Cloak'){
      assert.equal(d.flight,30)
      assert.equal(!!d.magicGear.hover,name==='Mythallar Cloak')
    }
    if(name==='Gem of Seeing')assert.equal(d.truesight,120)
    if(name==='Cloak of Invisibility')assert.ok(d.conditions.has('invisible'))
    tickEffects(back)
    assert.equal(back.magicItems[0].effectRounds,undefined)
    assert.equal(back.magicItems[0].charges,initial-1)
    assert.equal(start(back,true),undefined)
    assert.ok(!calculate(back).flight&&!calculate(back).truesight&&!calculate(back).conditions.has('invisible'))
  }
})

test('invisibility from the ring is independent of casting, attacking, spells and rest',()=>{
  const h=hero('Ring of Invisibility')
  use(h)
  applyCast(h,spells.find(s=>s.en==='Invisibility'),2,{self:true})
  endInvisibility(h)
  assert.ok(calculate(h).conditions.has('invisible'))
  rest(h,calculate(h),true)
  const back=readHero(h)
  assert.ok(calculate(back).conditions.has('invisible'))
  applyCast(back,spells.find(s=>s.en==='Invisibility'),2,{self:true})
  use(back,true)
  assert.ok(calculate(back).conditions.has('invisible'))
  endInvisibility(back)
  assert.ok(!calculate(back).conditions.has('invisible'))
})

test('Boots of Speed retain only the unused part of ten minutes between activations',()=>{
  const h=hero('Boots of Speed'),speed=calculate(h).speed
  use(h)
  assert.equal(calculate(h).speed,speed*2)
  tickEffects(h,29)
  use(h,true)
  assert.equal(calculate(h).speed,speed)
  rest(h,calculate(h),false)
  const back=readHero(h),item=back.magicItems[0]
  use(back)
  assert.equal(item.effectRounds,71)
  tickEffects(back,70)
  assert.ok(changeMagicItem(back,item.key,'equip'))
  assert.ok(changeMagicItem(back,item.key,'equip'))
  assert.equal(item.effectRounds,undefined)
  use(back)
  assert.equal(item.effectRounds,1)
  rest(back,calculate(back),false)
  assert.equal(item.speedSpent,100)
  assert.equal(start(back),undefined)
  rest(back,calculate(back),true)
  use(back)
  assert.equal(item.effectRounds,100)
})

test('a stale action, lost attunement or incapacitated wearer cannot use an item',()=>{
  const h=hero('Winged Boots'),item=h.magicItems[0]
  const plan=start(h)
  item.charges--
  assert.equal(plan.apply(),undefined)
  const next=start(h)
  setCondition(h,'incapacitated',true)
  assert.equal(next.apply(),undefined)
  assert.equal(start(h),undefined)
  setCondition(h,'incapacitated',false)
  assert.equal(item.charges,3)
  use(h)
  assert.ok(changeMagicItem(h,item.key,'attune'))
  assert.equal(item.effectRounds,undefined)
  assert.equal(start(h),undefined)
  assert.ok(changeMagicItem(h,item.key,'attune'))
  use(h)
  h.attunements.unshift(...['a','b','c'].map(name=>({name,checked:true})))
  assert.ok(!calculate(h).flight)
  h.attunements.splice(0,3)
  assert.ok(!calculate(h).flight)
  use(h)
  use(h,true)
  assert.equal(start(h),undefined)
})

test('a Thief checks once per activation, with no side effects on invalid dice',()=>{
  const h=hero('Gem of Seeing','rogue'),item=h.magicItems[0]
  const plan=start(h)
  assert.deepEqual(plan.dice,[{count:1,sides:6}])
  assert.equal(plan.apply(()=>7),undefined)
  assert.equal(plan.apply(()=>6),undefined)
  assert.equal(item.effectRounds,undefined)
  assert.equal(item.charges,3)
  assert.ok(start(h).apply(n=>{assert.equal(n,6);return 6}))
  assert.equal(item.charges,3)
  use(h,true)
  assert.ok(start(h).apply(()=>5))
  assert.equal(item.charges,2)
  assert.equal(calculate(h).truesight,120)
})

test('invalid or out of range durations are discarded or capped on load',()=>{
  for(const [name,n,left] of [['Ring of Invisibility',1,undefined],['Gem of Seeing',true,undefined],
    ['Winged Boots',900,600],['Boots of Speed',500,23],['Cloak of Invisibility',-1,undefined],
    ['Wand of Fireballs',10,undefined],['Mythallar Cloak',1.5,undefined]]){
    const h=hero(name)
    Object.assign(h.magicItems[0],{effectRounds:n,speedSpent:77})
    const item=readHero(h).magicItems[0]
    assert.equal(item.effectRounds,left,name)
    assert.equal(item.speedSpent,name==='Boots of Speed'?77:undefined)
  }
})

test('replica flight and time belong to the replica and survive a save',()=>{
  const key=entry('Winged Boots').key
  const h=hero('Winged Boots','artificer',{magicItems:[{key}],replicas:{plans:[key],items:[{key,copy:1,equipped:true}]},
    attunements:[{name:'Реплика №1 · '+entry('Winged Boots').name,checked:true}]})
  assert.ok(prepareItemEffect(h,'replica-1').apply())
  tickEffects(h,40)
  const back=readHero(h)
  assert.equal(calculate(back).flight,30)
  assert.equal(back.magicItems[0].charges,4)
  assert.equal(back.replicas.items[0].charges,3)
  assert.equal(back.replicas.items[0].effectRounds,560)
  assert.ok(changeMagicItem(back,'replica-1','equip'))
  assert.ok(!calculate(back).flight)
})

test('the robe empowers spell damage once, even alongside unused armor',()=>{
  const h=hero('Robe of Thayan Arcana'),key=entry('Spell-Fueling Armor').key
  for(const action of ['take','equip','attune'])assert.ok(changeMagicItem(h,key,action))
  const gear=calculate(h).magicGear
  assert.ok(gear.spellFuel)
  assert.equal(gear.spell,1)
  assert.equal(gear.dc,1)
  assert.ok(changeMagicItem(h,h.magicItems[0].key,'attune'))
  assert.ok(!calculate(h).magicGear.spellFuel)
  assert.equal(prepareItemEffect(h,key),undefined)
})
