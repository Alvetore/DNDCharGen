import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {createHero,readHero,calculate,changeMagicItem,castingOptions,castSpell,rest,changeHitPoints,d20Test} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {protectionTypes,protectionType} from '../dnd-inscriptions.js'
import {toLss,fromLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'
import {sheet} from '../views.js'

const items=[...book.values()].filter(e=>e.magicItem)
const entry=en=>items.find(e=>e.en===en)
const rod='Rod of Absorption',haven='Rod of Security',ward='Scroll of Protection'
const hero=(en,props={},job='wizard',extra={})=>{
  const e=entry(en)
  return readHero({...createHero(),race:3,bg:11,level:5,job:classes.findIndex(c=>c.id===job),
    mode:'manual',scores:[10,13,14,16,12,8],armor:'none',shield:'no',
    magicItems:[{key:e.key,equipped:true,...props}],
    attunements:e.attune?[{name:e.name,checked:true}]:[],...extra})
}
const record=h=>h.magicItems[0]
const change=(h,action,value)=>changeMagicItem(h,record(h).key,action,value)
const current=h=>calculate(h).magicGear.items[0]
const copies=h=>{
  const f=toLss(h)
  assert.equal(f.forge24TextVersion,12)
  return [readHero(h),...[f,{...f,forge24:undefined},JSON.parse(f.data)].map(src=>fromLss(src).hero)]
}
const token=(h,group='prepared',name)=>{
  const src=calculate(h).magic.sources[0]
  const picked=src.groups.find(g=>g.key===group).selected
  return [src.key,group,(name?picked.find(s=>s.en===name):picked[0]).id].join('|')
}
const slots=(h,t=token(h))=>castingOptions(h,calculate(h),t).options.filter(o=>o.pool?.rod)

test('an absorption rod tracks lifetime capacity and remaining energy independently, including exhausted and failed reactions',()=>{
  const h=hero(rod)
  for(const energy of [{total:5,left:6},{total:51,left:1},{total:2.5,left:1},{total:4,left:-1}])
    assert.equal(change(h,'setEnergy',energy),false)
  assert.equal(change(h,'absorbSpell',1),false)
  assert.ok(change(h,'setEnergy',{total:44,left:1}))
  assert.equal(change(h,'setEnergy',{total:0,left:0}),false)
  assert.ok(change(h,'absorbSpell',0))
  h.effects.slow=1
  assert.equal(change(h,'absorbSpell',2),false)
  tickEffects(h)
  for(const n of [-1,7,10,1.5,null,'3'])assert.equal(change(h,'absorbSpell',n),false)
  assert.deepEqual(record(h).energy,{total:44,left:1})
  assert.ok(change(h,'absorbSpell',6))
  assert.equal(change(h,'absorbSpell',1),false)
  assert.deepEqual(record(h).energy,{total:50,left:7})
  rest(h,calculate(h),true)
  for(const copy of copies(h))assert.deepEqual(record(copy).energy,record(h).energy)
  for(const cost of [3,3,1]){
    const choice=slots(h).find(o=>o.cost===cost)
    assert.ok(castSpell(h,token(h),choice.method))
  }
  assert.equal(current(h).active,false)
  assert.equal(current(h).broken,true)
  assert.equal(slots(h).length,0)
  assert.deepEqual(h.spent,{})
  for(const copy of copies(h))assert.deepEqual(record(copy).energy,{total:50,left:0})
})

test('rod slots follow class level and spell eligibility, bypassing empty slots but not the 5th level cap',()=>{
  for(const [job,level,max] of [['wizard',1,1],['wizard',9,5],['cleric',20,5],['warlock',5,3]]){
    const h=hero(rod,{energy:{total:13,left:9}},job,{level})
    for(const pool of calculate(h).magic.slotPools)h.spent[pool.key]=pool.max
    const before={...h.spent},choices=slots(h)
    assert.deepEqual(choices.map(o=>o.pool.level),Array.from({length:max},(_,i)=>i+1))
    assert.equal(slots(h,token(h,'cantrip')).length,0)
    assert.ok(castSpell(h,token(h),choices.at(-1).method))
    assert.deepEqual(h.spent,before)
    assert.deepEqual(record(h).energy,{total:13,left:9-max})
    change(h,'equip')
    assert.equal(castSpell(h,token(h),choices[0].method),null)
    assert.deepEqual(record(h).energy,{total:13,left:9-max})
  }
  const h=hero(rod,{energy:{total:20,left:2}},'cleric')
  assert.equal(slots(h).length,2)
  const t=token(h,'prepared','Bless'),option=slots(h,t)[1]
  assert.ok(castSpell(h,t,option.method,{self:true}))
  assert.equal(h.focus.level,2)
  assert.equal(castSpell(h,t,option.method),null)
  assert.ok(change(h,'absorbSpell',3))
})

test('security rod counts all visitors and tracks cooldown from entry, keeping the plane after unequipping',()=>{
  for(const [n,days] of [[1,200],[3,66],[21,9],[200,1]]){
    const h=hero(haven)
    for(const bad of [0,201,3.2,NaN])assert.equal(change(h,'enterPlane',bad),false)
    assert.ok(change(h,'enterPlane',n))
    assert.equal(change(h,'remove'),false)
    assert.equal(change(h,'enterPlane',n),false)
    tickEffects(h,599)
    assert.deepEqual(record(h).retreat,{guests:n,left:days*14400-599,wait:144000-599,heals:0})
    change(h,'equip')
    for(const copy of copies(h))assert.deepEqual(record(copy).retreat,record(h).retreat)
    tickEffects(h,days*14400-599)
    assert.equal(record(h).retreat?.left||0,0)
    if(days<10){
      assert.equal(record(h).retreat.wait,(10-days)*14400)
      tickEffects(h,record(h).retreat.wait)
    }
    assert.equal(record(h).retreat,undefined)
    change(h,'equip')
    assert.ok(change(h,'enterPlane',n))
    tickEffects(h,600)
    assert.ok(change(h,'exitPlane'))
    assert.equal(record(h).retreat.wait,239*600)
    assert.equal(change(h,'enterPlane',n),false)
  }
})

test('one healing roll per completed hour on the demiplane, without spending hit dice or banking full-health hours',()=>{
  const h=hero(haven,{},'wizard',{damage:20,spent:{hitDice:5}})
  assert.ok(change(h,'enterPlane',4))
  const heal=()=>change(h,'planeDie',{sides:6,face:4})
  tickEffects(h,599)
  assert.equal(heal(),false)
  tickEffects(h,1)
  assert.equal(change(h,'planeDie',{sides:20,face:20}),false)
  assert.equal(change(h,'planeDie',{sides:6,face:7}),false)
  assert.ok(heal())
  assert.equal(h.damage,14)
  assert.equal(heal(),false)
  assert.equal(h.spent.hitDice,5)
  tickEffects(h,1200)
  assert.equal(record(h).retreat.heals,2)
  for(const copy of copies(h))assert.deepEqual(record(copy).retreat,record(h).retreat)
  changeHitPoints(h,calculate(h),14)
  assert.equal(record(h).retreat.heals,0)
  tickEffects(h,600)
  h.damage=10
  assert.equal(heal(),false)
  rest(h,calculate(h),false)
  assert.equal(record(h).retreat.heals,1)
  rest(h,calculate(h),true)
  assert.equal(record(h).retreat.heals,0)
})

test('immovable rod permits 8000 pounds exactly and has a contextual Athletics check only while fixed',()=>{
  const h=hero('Immovable Rod')
  assert.equal(change(h,'rodLoad',1),false)
  assert.ok(prepareItemEffect(h,record(h).key).apply())
  assert.match(sheet(h,calculate(h)),/data-action="moveRod"/)
  for(const n of [NaN,-1,'8001'])assert.equal(change(h,'rodLoad',n),false)
  assert.ok(change(h,'rodLoad',8000))
  assert.ok(current(readHero(h)).activation.left)
  for(const copy of copies(h))assert.equal(current(copy).activation.left,true)
  const d=calculate(h)
  for(const score of [29,30]){
    const result=d20Test({...d,movingRod:true,skillBonus:{Атлетика:score-20}},'skill','Атлетика',()=>20)
    assert.match(result.notes.join(),score===30?/10 фт/:/на месте/)
  }
  assert.ok(change(h,'rodLoad',8000.1))
  assert.equal(current(h).activation.left,undefined)
})

test('three adornments are escaped, saved with the staff and kept separate from its weapon attack',()=>{
  const en='Staff of Adornment'
  const h=hero(en)
  const fields=['<i>Дракон</i>','Лёд','Перо']
  assert.equal(change(h,'configureItem',[...fields,'Четвёртый']),false)
  assert.ok(change(h,'configureItem',fields))
  const m=current(h)
  assert.ok(change(h,'weaponTarget',m.weaponOptions.find(o=>o.base).value))
  assert.equal(calculate(h).attacks.find(a=>a.weaponKey===record(h).key).item.name,'Боевой посох')
  assert.doesNotMatch(sheet(h,calculate(h)),/<i>Дракон/)
  assert.deepEqual(record(fromLss(toLss(h)).hero).settings,fields)
})

test('all 100 protection scroll rolls, separate copies, consumption, timer and standalone LSS',()=>{
  const counts=protectionTypes.map(()=>0)
  for(let face=1;face<=100;face++)counts[protectionTypes.indexOf(protectionType(face))]++
  assert.deepEqual(counts,[0,10,5,5,5,10,10,5,10,10,5,5,5,5,10])
  for(const n of [0,1.1,101])assert.equal(protectionType(n),undefined)
  const h=hero(ward,{equipped:false})
  const choose=type=>change(h,'wardType',{from:'',type})
  assert.equal(choose('Неизвестный тип'),false)
  assert.equal(change(h,'readWard',''),false)
  assert.ok(choose('Драконы'))
  assert.ok(change(h,'addCopy','Драконы'))
  assert.ok(change(h,'addCopy'))
  assert.ok(choose('Нежить'))
  assert.ok(change(h,'addCopy'))
  assert.deepEqual(record(h).wardScrolls,['Драконы','Драконы','Нежить',''])
  for(const copy of copies(h))assert.deepEqual(copy.magicItems,h.magicItems)
  assert.ok(change(h,'readWard','Драконы'))
  assert.ok(change(h,'consume','Драконы'))
  assert.equal(change(h,'readWard','Драконы'),false)
  tickEffects(h,10)
  assert.ok(change(h,'readWard','Нежить'))
  assert.ok(change(h,'consume',''))
  assert.equal(h.magicItems.length,0)
  const copy=fromLss(toLss(h)).hero
  assert.equal(copy.effects.scrollWard5,40)
  assert.equal(copy.effects.scrollWard14,50)
  tickEffects(copy,40)
  assert.equal(copy.effects.scrollWard5,undefined)
  assert.equal(copy.effects.scrollWard14,10)
  tickEffects(copy,10)
  assert.deepEqual(copy.effects,{})
})

test('all 18 new rows are unambiguous in standalone LSS, including broken adder and WoW staff state',()=>{
  const names=['Animated Shield','Armor of Gleaming','Cast-Off Armor','Shield of Expression','Smoldering Armor',
    rod,haven,'Immovable Rod','Staff of Adornment','Staff of the Adder','Tentacle Rod',ward,
    "Aviana's Feather",'Crown of the Ogre King','Goblin Jumper Cables','Judgment Armor',"Philosopher's Stone",'Staff of Light and Shadow']
  const h=hero(ward,{},'cleric',{wow:true,magicItems:names.map(en=>({key:entry(en).key,equipped:true,
    ...({'Staff of the Adder':{broken:true},'Staff of Light and Shadow':{staffMode:'Анафема'},
      'Goblin Jumper Cables':{usedPowers:['shock']}}[en]||{})}))})
  assert.equal(h.magicItems.length,18)
  for(const copy of copies(h)){
    assert.equal(copy.wow,true)
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.equal(copy.blocks.find(b=>b.key==='items'),undefined)
  }
})

test('version 10 player notes are not confused with inventory and invalid v11 energy edits remain text',()=>{
  const name=entry(rod).name
  const h=hero(rod,{energy:{total:36,left:15}},'wizard',{blocks:[{key:'items',title:'Предметы',text:name}]})
  const f=toLss(h)
  const edit=(version,rows)=>{
    const data=JSON.parse(f.data)
    data.text.items=makeText('items',rows)
    return fromLss({...f,data:JSON.stringify(data),forge24TextVersion:version}).hero
  }
  const bad=getText(JSON.parse(f.data),'items').split('\n').at(-1).replace('15 из 36','40 из 36')
  for(const [copy,notes] of [[edit(10,[name,name+' (надето)','Текст']),name+'\nТекст'],[edit(11,[name,bad]),name+'\n'+bad]]){
    assert.equal(copy.blocks.find(b=>b.key==='items').text,notes)
    assert.deepEqual(copy.magicItems,h.magicItems)
  }
})
