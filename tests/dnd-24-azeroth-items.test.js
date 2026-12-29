import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {createHero,readHero,calculate,changeMagicItem,castingOptions,castSpell,endOgreCurse,preparePotion,rest,setCondition} from '../rules.js'
import {prepareItemAction,prepareItemEffect} from '../dnd-gear-casting.js'
import {potionChoices,resolvePotionAction} from '../dnd-potions.js'
import {tickEffects} from '../dnd-effects.js'
import {castMenu,sheet} from '../views.js'
import {fromLss,toLss} from '../lss.js'

const gear=en=>[...book.values()].find(e=>e.magicItem&&e.en===en)
const feather=gear("Aviana's Feather"),crown=gear('Crown of the Ogre King'),cables=gear('Goblin Jumper Cables')
const staff=gear('Staff of Light and Shadow'),armor=gear('Judgment Armor'),stone=gear("Philosopher's Stone")
const hero=(items,extra={},job='cleric')=>readHero({...createHero(),wow:true,wowJob:false,wowRace:false,race:3,bg:11,level:5,subclass:0,gear:-1,noBgPack:true,
  mode:'manual',scores:[15,10,14,16,12,8],armor:'none',shield:'no',job:classes.findIndex(c=>c.id===job),
  magicItems:items.map(e=>({key:e.key,equipped:true})),attunements:items.filter(e=>e.attune).map(e=>({name:e.name,checked:true})),...extra})
const load=h=>readHero(JSON.parse(JSON.stringify(h)))
const record=(h,e)=>h.magicItems.find(m=>m.key===e.key)
const state=(h,e)=>calculate(h).magicGear.items.find(m=>m.id===e.key)
const change=(h,e,action,value)=>changeMagicItem(h,e.key,action,value)
const use=(h,e,ally=false)=>{
  const d=calculate(h),item=d.magicGear.items.find(m=>m.id===e.key)
  return preparePotion(h,e.key,potionChoices(item,d)[0].key,ally)
}
const throws=(...ns)=>()=>ns.shift()
const token='job|prepared|10553-inflict-wounds',heal='job|prepared|10270-cure-wounds'
const dark='Анафема',light='Благодарение'

test('Aviana wings rely on the bond, need no charge or flight timer, and never confer hovering',()=>{
  let h=hero([feather])
  assert.ok(change(h,feather,'equip'))
  assert.ok(!record(h,feather).equipped)
  assert.ok(prepareItemEffect(h,feather.key).apply())
  tickEffects(h,50000)
  h=load(h)
  const d=calculate(h)
  assert.equal(d.flight,80)
  assert.ok(!d.magicGear.hover)
  const imported=fromLss({...toLss(h),forge24:undefined}).hero
  assert.equal(record(imported,feather).equipped,false)
  assert.equal(calculate(imported).flight,80)
  imported.attunements[0].checked=false
  assert.equal(calculate(imported).flight,undefined)
  assert.match(sheet(h,d),/снижение при падении 60 фт./)
  assert.ok(prepareItemEffect(h,feather.key,true).apply())
  assert.equal(calculate(h).flight,undefined)
  assert.ok(prepareItemEffect(h,feather.key).apply())
  h.attunements[0].checked=false
  assert.equal(calculate(h).flight,undefined)
  assert.equal(record(h,feather).effectRounds,undefined)
  assert.equal(prepareItemEffect(h,feather.key),undefined)
})

test('the ogre curse survives unequipping and discarding the crown. Removing it also ends the bond',()=>{
  let h=hero([crown])
  const outcome=prepareItemAction(h,crown.key,'belch').apply()
  assert.match(outcome.note,/300 фт.*20 фт.*Силы Сл 17.*20 фт./)
  assert.equal(h.choices.ogreCurse,1)
  assert.ok(change(h,crown,'equip'))
  assert.equal(prepareItemAction(h,crown.key,'belch'),undefined)
  assert.ok(change(h,crown,'attune')&&change(h,crown,'remove'))
  h=load(h)
  assert.match(sheet(h,calculate(h)),/Пищи нужно втрое больше/)
  assert.ok(endOgreCurse(h))
  assert.equal(h.choices.ogreCurse,undefined)
  assert.ok(change(h,crown,'take')&&change(h,crown,'attune'))
  assert.ok(endOgreCurse(h))
  assert.equal(state(h,crown).bonded,false)
  assert.equal(h.choices.ogreCurse,undefined)
})

test('Jumper Cables check tools and skill, deal lightning damage once on failure and recover only at dawn',()=>{
  const h=hero([cables],{wards:{resist:['Электричество']},adjustments:{toolList:[],trained:[]}})
  const shock=()=>prepareItemAction(h,cables.key,'shock',true)
  assert.equal(prepareItemAction(h,cables.key,'shock'),undefined)
  for(const faces of [[2,6,9],[0,2,3]])assert.equal(shock().apply(throws(...faces)),undefined)
  assert.equal(h.damage,0)
  const plan=shock(),fail=plan.apply(throws(2,4,5))
  assert.equal(fail.success,false)
  assert.equal(fail.damage,4)
  assert.equal(h.damage,4)
  assert.equal(plan.apply(),undefined)
  rest(h,calculate(h),true)
  assert.equal(shock(),undefined)
  assert.deepEqual(record(load(h),cables).usedPowers,['shock'])
  assert.ok(change(h,cables,'resetPowers','dawn'))
  h.adjustments.toolList=['Инструменты ремонтника']
  const total=calculate(h).skillBonus['Тайная магия']+calculate(h).pb
  assert.equal(shock().apply(throws(15-total)).success,true)
  assert.ok(change(h,cables,'resetPowers','dawn'))
  h.adjustments.trained=['Тайная магия']
  const result=shock().apply(throws(2,15-total))
  assert.ok(result.success)
  assert.match(result.result,/Преимущество/)
  assert.match(result.note,/1 хитом/)
})

test('Judgment Armor needs plate, never replaces concentration, and shares protection only through an active aura',()=>{
  const h=hero([armor],{level:6,focus:{id:'10445-bless',level:1,left:10}},'paladin')
  assert.equal(calculate(h).magicGear.judgment,undefined)
  h.armor='Латный доспех'
  const d=calculate(h)
  assert.ok(d.magicGear.judgment)
  assert.equal(h.focus.id,'10445-bless')
  assert.match(state(h,armor).effect,/Ауре защиты/)
  assert.match(sheet(h,d),/10478-detect-evil-and-good.*10226-protection-from-evil-and-good/s)
  h.choices.aura='off'
  assert.doesNotMatch(state(h,armor).effect,/Ауре защиты/)
  assert.ok(change(h,armor,'equip'))
  assert.equal(calculate(h).magicGear.judgment,undefined)
})

test('Azeroth class requirements stored only in Классы apply to equipping and imported bonds',()=>{
  for(const [e,job] of [[gear('Ashbringer'),'paladin'],[gear('Doomhammer'),'barbarian'],[staff,'cleric']]){
    const wrong=hero([e],{},'wizard')
    assert.ok(!state(wrong,e).active)
    assert.match(state(wrong,e).reason,/Нужна настройка/)
    assert.ok(change(wrong,e,'attune'))
    assert.equal(change(wrong,e,'attune'),false)
    assert.ok(state(hero([e],{},job),e).active)
    for(const [index,c] of wowJobs.entries()){
      const character=hero([e],{wowJob:true,job:index})
      assert.equal(state(character,e).active,c.id===job,e.name+' · '+c.name)
    }
  }
})

test('Staff of Light and Shadow requires a Cleric. Mode survives reload. Resistance requires the bond and spell benefits require holding it',()=>{
  const wrong=hero([staff],{},'wizard')
  assert.equal(change(wrong,staff,'staffMode',dark),false)
  let h=hero([staff])
  assert.equal(change(h,staff,'staffMode','reaction'),false)
  assert.ok(change(h,staff,'staffMode',light))
  h=load(h)
  assert.deepEqual(calculate(h).wards.resist,['Излучение'])
  assert.equal(castingOptions(h,calculate(h),heal).staff,light)
  assert.equal(castingOptions(h,calculate(h),token).staff,undefined)
  assert.match(castSpell(h,heal,'slot0',{staff:light}),/эффект 2 ур/)
  assert.deepEqual(h.spent,{slot0:1})
  assert.ok(change(h,staff,'equip'))
  assert.deepEqual(calculate(h).wards.resist,['Излучение'])
  assert.equal(castSpell(h,heal,'slot0',{staff:light}),null)
  assert.ok(change(h,staff,'staffMode',dark))
  assert.deepEqual(calculate(h).wards.resist,['Некротический'])
  assert.ok(change(h,staff,'attune'))
  assert.deepEqual(calculate(h).wards.resist,[])
})

test('Anathema saves a slot only above the cast level. Higher slots, cantrips and non-necromancy are excluded',()=>{
  const h=hero([staff],{level:11})
  assert.ok(change(h,staff,'staffMode',dark))
  const d=calculate(h),cast=castingOptions(h,d,token)
  assert.match(castMenu(cast),/к6 выше уровня/)
  assert.equal(cast.options.find(o=>o.method==='slot5').staff,undefined)
  assert.equal(castSpell(h,token,'slot5',{staff:dark,staffDie:6}),null)
  assert.equal(castSpell(h,heal,'slot0',{staff:dark,staffDie:6}),null)
  for(const staffDie of [0,7,3.5,undefined])assert.equal(castSpell(h,token,'slot1',{staff:dark,staffDie}),null)
  assert.match(castSpell(h,token,'slot1',{staff:dark,staffDie:3}),/сохранена/)
  assert.deepEqual(h.spent,{})
  assert.match(castSpell(h,token,'slot1',{staff:dark,staffDie:2}),/потрачена/)
  assert.deepEqual(h.spent,{slot1:1})
})

test('Anathema can preserve an entire substitute slot from a Rod of Absorption',()=>{
  const rod=gear('Rod of Absorption'),h=hero([staff,rod])
  assert.ok(change(h,staff,'staffMode',dark))
  assert.ok(change(h,rod,'setEnergy',{total:4,left:4}))
  const choice=castingOptions(h,calculate(h),token).options.find(o=>o.pool?.rod&&o.pool.level===2)
  assert.ok(choice)
  for(const staffDie of [3,2]){
    assert.ok(castSpell(h,token,choice.method,{staff:dark,staffDie}))
    assert.equal(record(h,rod).energy.left,staffDie===3?4:2)
  }
  assert.deepEqual(h.spent,{})
})

test('Mixology doubles the duration at consumption, even after removal and reload. Oils and allies are excluded',()=>{
  const water=gear('Potion of Water Breathing'),oil=gear('Oil of Etherealness'),heal=gear('Potion of Healing')
  const h=hero([stone,water,oil,heal],{damage:12})
  assert.ok(use(h,water).mixology)
  assert.ok(!use(h,oil).mixology)
  assert.ok(!use(h,heal,true).mixology)
  assert.ok(use(h,heal).mixology)
  assert.ok(use(h,oil).apply())
  assert.equal(h.effects.potionEthereal,600)
  assert.ok(use(h,water).apply())
  assert.equal(h.effects.potionWater,28800)
  const plan=use(h,heal)
  assert.ok(change(h,stone,'equip'))
  assert.equal(plan.apply(()=>4),undefined)
  assert.ok(record(h,heal))
  assert.equal(load(h).effects.potionWater,28800)
})

test('Mixology also doubles delayed love and poison durations and variable durations, without adding extra uses',()=>{
  const love=gear('Philter of Love'),poison=gear('Potion of Poison'),small=gear('Potion of Diminution')
  const h=hero([stone,love,poison,small])
  assert.ok(use(h,love).apply())
  assert.equal(h.effects.potionLove,200)
  assert.ok(use(h,poison).apply(()=>1))
  assert.ok(use(h,small).apply(()=>4))
  assert.equal(load(h).effects.potionDiminution,4800)
  assert.ok(change(h,stone,'equip'))
  assert.match(resolvePotionAction(h,calculate(h),'love',null,setCondition),/2 часа/)
  assert.match(resolvePotionAction(h,calculate(h),'poison',{total:1},setCondition),/2 часа/)
  assert.equal(h.conditionRounds.charmed,1200)
  assert.equal(h.conditionRounds.poisoned,1200)
})

test('WoW state is kept when hiding the expansion and round-tripping native JSON or LSS with a Forge copy',()=>{
  const h=hero([feather,cables,staff,crown])
  assert.ok(change(h,staff,'staffMode',light))
  assert.ok(prepareItemEffect(h,feather.key).apply())
  assert.ok(prepareItemAction(h,cables.key,'shock',true).apply(()=>20))
  h.wow=false
  for(const copy of [load(h),fromLss(toLss(h)).hero]){
    assert.equal(calculate(copy).flight,80)
    assert.equal(record(copy,staff).staffMode,light)
    assert.deepEqual(record(copy,cables).usedPowers,['shock'])
    assert.equal(copy.choices.ogreCurse,1)
  }
})
