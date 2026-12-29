import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,equipment} from '../catalog.js'
import {calculate,campaignReward,changeHitPoints,changeMagicItem,createHero,readHero,setHitPoints} from '../rules.js'
import {damageAfter,tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {fromLss,toLss} from '../lss.js'
import {counters,magicReaderTools,sheet} from '../views.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const make=opts=>readHero({...createHero(),race:3,bg:11,level:5,job:classes.findIndex(c=>c.id==='fighter'),
  gear:-1,noBgPack:true,armor:'none',shield:'no',...opts})
function equip(h,name){
  const item=items.get(name)
  for(const action of ['take','equip',...(item.attune?['attune']:[])])
    assert.ok(changeMagicItem(h,item.key,action),name+' '+action)
  return item.key
}
const wear=(h,key)=>assert.ok(changeMagicItem(h,key,'equip'))
const activate=(h,key,stop=false)=>assert.ok(prepareItemEffect(h,key,stop)?.apply())

test('Adamantine Armor removes critical death failures only with eligible medium or heavy armor',()=>{
  for(const [armor,valid] of [['none',false],['Кожаный доспех',false],['Шкурный доспех',false],
    ['Кольчужная рубаха',true],['Латный доспех',true]]){
    const h=make({armor}),before=calculate(h)
    const key=equip(h,'Adamantine Armor')
    setHitPoints(h,before,0)
    const d=calculate(h)
    assert.equal(d.ac,before.ac)
    assert.equal(counters(h,d,false).includes('id="hpCritical"'),!valid,armor)
    assert.ok(changeHitPoints(h,d,-1,true))
    assert.equal(h.deathFails,valid?1:2,armor)
    if(valid){
      wear(h,key)
      assert.match(counters(h,calculate(h),false),/id="hpCritical"/)
      assert.ok(changeHitPoints(h,calculate(h),-1,true))
      assert.equal(h.deathFails,3)
    }
  }
})

test('Shield of Missile Attraction protects against ranged weapon attacks only while held and attuned',()=>{
  const h=make(),key=equip(h,'Shield of Missile Attraction')
  const hit=(type='Колющий',source='rangedWeapon')=>damageAfter(calculate(h),11,type,undefined,source)
  assert.equal(hit(),11)
  h.shield='yes'
  assert.match(counters(h,calculate(h),false),/id="missileHit24"/)
  for(const type of ['Колющий','Огонь',''])assert.equal(hit(type),5)
  for(const source of ['attack','mundane','spell','magicWeapon'])assert.equal(hit('Колющий',source),11)
  assert.equal(damageAfter(calculate(h),11,'Колющий'),11)
  assert.ok(changeMagicItem(h,key,'attune'))
  assert.equal(hit(),11)
  assert.ok(changeMagicItem(h,key,'attune'))
  wear(h,key)
  assert.equal(hit(),11)
  assert.doesNotMatch(counters(h,calculate(h),false),/id="missileHit24"/)
})

test('ranged hits apply Heavy Armor Master before resistance and never halve the same damage twice',()=>{
  const h=make({shield:'yes',armor:'Латный доспех',level:9,wards:{resist:['Колющий'],weak:['Рубящий'],immune:['Яд']},
    rewards:[campaignReward({id:'c',feat:'Мастер тяжёлых доспехов'})]})
  equip(h,'Shield of Missile Attraction')
  const d=calculate(h),hit=type=>damageAfter(d,11,type,undefined,'rangedWeapon')
  assert.equal(d.pb,4)
  assert.equal(hit('Дробящий'),3)
  assert.equal(hit('Колющий'),3)
  assert.equal(hit('Рубящий'),6)
  assert.equal(hit('Огонь'),5)
  assert.equal(hit('Яд'),0)
})

test('underwater breathing needs an active bubble and never grants a swimming speed',()=>{
  const h=make(),key=equip(h,'Cap of Water Breathing')
  const before=calculate(h)
  assert.ok(!before.magicGear.waterBreathing)
  activate(h,key)
  const saved=readHero(h),d=calculate(saved)
  assert.ok(d.magicGear.waterBreathing)
  assert.equal(d.swim,before.swim)
  assert.match(sheet(saved,d,true),/Под водой/)
  activate(saved,key,true)
  assert.ok(!calculate(saved).magicGear.waterBreathing)
  activate(saved,key)
  wear(saved,key)
  assert.ok(!calculate(saved).magicGear.waterBreathing)
  assert.equal(prepareItemEffect(saved,key),undefined)
  wear(saved,key)
  assert.ok(!calculate(saved).magicGear.waterBreathing)
})

test('Ear Horn suppresses Deafened without erasing the timer, renewing it or suppressing other conditions',()=>{
  const h=make({conditions:['deafened','blinded'],conditionRounds:{deafened:3}})
  const key=equip(h,'Ear Horn of Hearing')
  assert.ok(calculate(h).conditions.has('deafened'))
  activate(h,key)
  tickEffects(h)
  const saved=readHero(h),d=calculate(saved)
  assert.ok(!d.conditions.has('deafened'))
  assert.ok(d.conditions.has('blinded'))
  assert.ok(saved.conditions.includes('deafened'))
  assert.equal(saved.conditionRounds.deafened,2)
  activate(saved,key,true)
  assert.ok(calculate(saved).conditions.has('deafened'))
  activate(saved,key)
  wear(saved,key)
  assert.ok(calculate(saved).conditions.has('deafened'))
  wear(saved,key)
  activate(saved,key)
  tickEffects(saved,2)
  activate(saved,key,true)
  assert.ok(!calculate(saved).conditions.has('deafened'))
  assert.ok(!saved.conditions.includes('deafened'))
})

test('Manifold Tool grants one chosen artisan proficiency only while active and preserves the original list through LSS',()=>{
  const base=['Инструменты кузнеца'],first='Инструменты алхимика',next='Инструменты каменщика'
  const h=make({adjustments:{toolList:base}}),key=equip(h,'Manifold Tool')
  const choose=tool=>changeMagicItem(h,key,'tool',tool)
  const profile=h=>calculate(h).prof.toolList
  const d=calculate(h)
  assert.deepEqual(d.prof.toolList,base)
  assert.deepEqual(d.magicGear.items[0].toolOptions,equipment.filter(e=>e.group==='artisan_tool').map(e=>e.name))
  assert.match(magicReaderTools(book.get(key),false,d),/data-magic-choice="tool"/)
  assert.ok(choose(base[0]))
  assert.deepEqual(profile(h),base)
  assert.ok(choose(first))
  assert.deepEqual(profile(h),[...base,first])
  assert.ok(choose(next))
  for(const bad of ['Воровские инструменты','__proto__',null,2,[next]])assert.ok(!choose(bad))
  assert.deepEqual(profile(h),[...base,next])
  const malformed=readHero({...h,magicItems:[{...h.magicItems[0],tool:'Воровские инструменты'}]})
  assert.equal(malformed.magicItems[0].tool,undefined)
  assert.deepEqual(profile(malformed),base)
  const file=toLss(h)
  assert.ok(file.forge24)
  const saved=fromLss(file).hero
  assert.equal(saved.magicItems[0].tool,next)
  assert.deepEqual(profile(saved),[...base,next])
  wear(saved,key)
  assert.deepEqual(profile(saved),base)
  wear(saved,key)
  assert.deepEqual(profile(saved),[...base,next])
  assert.ok(changeMagicItem(saved,key,'attune'))
  assert.deepEqual(profile(saved),base)
  assert.ok(choose(''))
  assert.deepEqual(profile(h),base)
})

test('a Manifold Tool replica ignores non-artisan forms and keeps its own chosen form after LSS',()=>{
  const key=items.get('Manifold Tool').key,base=['Инструменты каменщика'],tool='Инструменты кузнеца'
  const h=make({job:classes.findIndex(c=>c.id==='artificer'),adjustments:{toolList:base},
    replicas:{plans:[key],items:[{key,copy:2,equipped:true,tool:'Воровские инструменты'}]}})
  assert.ok(changeMagicItem(h,'replica-2','attune'))
  assert.deepEqual(calculate(h).prof.toolList,base)
  assert.ok(changeMagicItem(h,'replica-2','tool',tool))
  assert.match(sheet(h,calculate(h)),/data-magic-choice="tool" data-item-key="replica-2"/)
  const saved=fromLss(toLss(h)).hero
  assert.equal(saved.replicas.items[0].tool,tool)
  assert.deepEqual(calculate(saved).prof.toolList,[...base,tool])
  wear(saved,'replica-2')
  assert.deepEqual(calculate(saved).prof.toolList,base)
})

test('a checked attunement outside the limit grants neither missile resistance nor tool proficiency',()=>{
  const h=make({shield:'yes',adjustments:{toolList:['Инструменты каменщика']}})
  equip(h,'Shield of Missile Attraction')
  const tool=equip(h,'Manifold Tool')
  assert.ok(changeMagicItem(h,tool,'tool','Инструменты алхимика'))
  h.attunements.unshift(...['A','B','C'].map(name=>({name,checked:true})))
  const d=calculate(readHero(h))
  assert.equal(d.magicGear.limit,3)
  assert.equal(d.magicGear.count,5)
  assert.equal(damageAfter(d,11,'Колющий',undefined,'rangedWeapon'),11)
  assert.deepEqual(d.prof.toolList,['Инструменты каменщика'])
})
