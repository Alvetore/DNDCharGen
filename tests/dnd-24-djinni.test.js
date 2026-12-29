import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {createHero,readHero,calculate,changeMagicItem,changeHitPoints,resolveFocus} from '../rules.js'
import {prepareItemAction} from '../dnd-gear-casting.js'
import {tickEffects} from '../dnd-effects.js'
import {applyCast,focusSource,stopFocus} from '../dnd-session.js'
import {changeSummonHP,dismissSummon,summonStats} from '../dnd-summons.js'
import {sheet,focusCheck,summonMenu} from '../views.js'
import {toLss,fromLss} from '../lss.js'

const key='items/16050-ring-of-djinni-summoning'
const ring=book.get(key)
const wizard=classes.findIndex(c=>c.id==='wizard')
const web=spells.find(s=>s.en==='Web')
const hero=()=>readHero({...createHero(),race:3,bg:11,level:14,job:wizard,
  subclass:classes[wizard].sub.findIndex(s=>s.name==='Призыватель'),
  magicItems:[{key,equipped:true}],attunements:[{name:ring.name,checked:true}]})
const plan=h=>prepareItemAction(h,key,'summon')
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
function summon(h){
  const action=plan(h)
  assert.ok(action)
  assert.deepEqual(action.dice,[])
  assert.ok(action.apply().summoned)
  assert.equal(action.apply(),undefined)
  assert.equal(plan(h),undefined)
  assert.equal(focusSource(h),ring)
  assert.equal(h.focus.left,600)
  return h.summons.at(-1)
}

test('the worn and attuned ring replaces concentration only on success and the djinni uses its own profile',()=>{
  const h=hero()
  applyCast(h,web,2)
  const focus=h.focus
  const stale=plan(h)
  assert.ok(changeMagicItem(h,key,'equip'))
  assert.equal(plan(h),undefined)
  assert.equal(stale.apply(),undefined)
  assert.equal(h.focus,focus)
  assert.ok(changeMagicItem(h,key,'equip'))
  assert.ok(changeMagicItem(h,key,'attune'))
  assert.equal(plan(h),undefined)
  assert.ok(changeMagicItem(h,key,'attune'))
  h.effects.rage=10
  assert.equal(plan(h),undefined)
  delete h.effects.rage
  applyCast(h,web,2)
  const pending=plan(h)
  applyCast(h,web,2)
  assert.equal(pending.apply(),undefined)
  h.summons.push({name:'Другое существо',hp:5,ac:10,bound:false},{name:'Связанный призыв',hp:5,ac:10,bound:true})
  const row=summon(h)
  assert.deepEqual(h.summons.map(s=>s.name),['Другое существо','Джинн'])
  assert.deepEqual(h.spent,{})
  assert.equal(row.bound,true)
  assert.equal(row.slotted,false)
  const d=calculate(h),stats=summonStats(d,row)
  assert.deepEqual([stats.ac,stats.hp,stats.attack,stats.damage],[17,218,9,'2к6+5'])
  assert.deepEqual(stats.rolls.map(r=>[r.count,r.sides]),[[2,6],[3,8],[6,6]])
  assert.deepEqual(stats.immune,['Звук','Электричество'])
  assert.ok(changeSummonHP(h,d,1,-40,'Звук'))
  assert.equal(row.lost,0)
  assert.match(sheet(h,d),/class="focusCard"[\s\S]*Кольцо призыва джинна/)
  assert.match(summonMenu(h,d),/Грозовой разряд/)
  stopFocus(h)
  assert.deepEqual(h.summons.map(s=>s.name),['Другое существо'])
  assert.deepEqual(h.magicItems[0].summonWait,[14400])
})

test('the item is not a Conjuration spell, and pending saves and the djinni survive native and forge24 reloads',()=>{
  const h=hero()
  summon(h)
  const d=calculate(h)
  assert.ok(d.jobs.some(j=>j.sub?.name==='Призыватель'&&j.levels>=10))
  assert.ok(changeSummonHP(h,d,0,-12))
  tickEffects(h,108)
  changeHitPoints(h,d,-6)
  changeHitPoints(h,d,-24)
  assert.deepEqual(h.focus.checks,[10,12])
  assert.match(focusCheck(h),/Кольцо призыва джинна · Сл 10/)
  assert.ok(resolveFocus(h,'fail',undefined,d,true).pending)
  for(const copy of [reload(h),fromLss(toLss(h)).hero]){
    assert.deepEqual(copy.focus,h.focus)
    assert.deepEqual(copy.summons,h.summons)
    assert.equal(copy.focus.left,492)
    assert.equal(copy.summons[0].lost,12)
    assert.ok(resolveFocus(copy,'keep').success)
    assert.deepEqual(copy.focus.checks,[12])
    assert.equal(resolveFocus(copy,'fail').success,false)
    assert.equal(copy.focus,null)
    assert.deepEqual(copy.summons,[])
    assert.deepEqual(copy.magicItems[0].summonWait,[14400])
  }
})

test('dismissal, concentration loss and time skips start exactly one day of waiting after the return',()=>{
  for(const [end,wait] of [
    [h=>dismissSummon(h,0),14400],
    [h=>applyCast(h,web,2),14400],
    [h=>changeHitPoints(h,calculate(h),-calculate(h).hp),14400],
    [h=>{h.conditions.push('incapacitated');calculate(h)},14400],
    [h=>tickEffects(h,599),14400],
    [h=>tickEffects(h,14400),599],
    [h=>tickEffects(h,15000),0]
  ]){
    const h=hero()
    summon(h)
    tickEffects(h,1)
    assert.equal(h.focus.left,599)
    end(h)
    assert.notEqual(h.focus?.id,key)
    assert.equal(h.summons.length,0)
    assert.deepEqual(h.magicItems[0].summonWait,wait?[wait]:undefined)
    if(wait){
      assert.equal(plan(h),undefined)
      const bare=fromLss({...toLss(h),forge24:undefined}).hero
      assert.deepEqual(bare.magicItems[0].summonWait,[wait])
      tickEffects(h,wait-1)
      assert.equal(plan(h),undefined)
      tickEffects(h)
    }
    if(!h.conditions.length&&!h.damage)summon(h)
  }
})

test('reducing the djinni to zero strips magic permanently instead of starting the timer',()=>{
  const h=hero()
  summon(h)
  assert.ok(changeSummonHP(h,calculate(h),0,-218))
  assert.equal(h.focus,null)
  assert.equal(h.summons.length,0)
  tickEffects(h,30000)
  const file=toLss(h)
  for(const copy of [h,reload(h),fromLss(file).hero,fromLss({...file,forge24:undefined}).hero]){
    assert.equal(copy.magicItems[0].broken,true)
    assert.equal(copy.magicItems[0].summonWait,undefined)
    const item=calculate(copy).magicGear.items[0]
    assert.equal(item.active,false)
    assert.match(item.effect,/Кольцо лишилось магии/)
    assert.equal(plan(copy),undefined)
  }
})

test('reading an orphaned, duplicated or corrupted djinni cannot create a free creature or a phantom focus',()=>{
  const h=hero()
  const row=summon(h)
  for(const edit of [{focus:null},{summons:[]},{magicItems:[]},{summons:[{...row,itemCopy:1}]},
    {summons:[{...row,left:0}]},{magicItems:[{key,broken:true}]},{magicItems:[{key,summonWait:[100]}]}]){
    const copy=reload({...h,...edit})
    assert.equal(copy.focus,null)
    assert.deepEqual(copy.summons,[])
  }
  const saved=reload({...h,focus:{...h.focus,left:15},summons:[{...row,bound:false,hp:9000},row]})
  assert.equal(saved.summons.length,1)
  assert.equal(saved.summons[0].hp,218)
  assert.ok(saved.summons[0].bound)
  tickEffects(saved,15)
  assert.equal(saved.focus,null)
  assert.equal(saved.summons.length,0)
  assert.deepEqual(saved.magicItems[0].summonWait,[14400])
})
