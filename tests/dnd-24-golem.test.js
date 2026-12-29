import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero,changeMagicItem} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemAction} from '../dnd-gear-casting.js'
import {dismissSummon,changeSummonHP,summonStats} from '../dnd-summons.js'
import {fromLss,toLss} from '../lss.js'
import {sheet,summonMenu} from '../views.js'
const manuals=[...book.values()].filter(e=>e.magicItem&&e.en.startsWith('Manual of Golems'))
const key=id=>manuals.find(e=>e.key.startsWith('items/'+id+'-')).key
const job=id=>classes.findIndex(c=>c.id===id)
const hero=(id,level=10,career='wizard',extra={})=>readHero({...createHero(),race:3,bg:11,level,job:job(career),
  armor:'none',shield:'no',magicItems:[{key:key(id)}],...extra})
const plan=(h,done=true)=>prepareItemAction(h,h.magicItems[0].key,'construct',done)

const types=[
  [17744,'Глиняный голем','1–5',30,'65 000',123,14,9,'Кислота',1,12],
  [17745,'Мясной голем','6–17',60,'50 000',127,9,7,'Электричество',1,8],
  [17746,'Железный голем','18',120,'100 000',252,20,12,'Огонь',3,6],
  [17747,'Каменный голем','19–20',90,'80 000',220,18,10,'Силовой',2,8]
]

test('all four manuals resolve the DMG table, time, material price and permanent golem profile',()=>{
  const base=hero(15986)
  const d=calculate(base),html=sheet(base,d)
  assert.equal(d.magicGear.items[0].variants.length,4)
  assert.equal(plan(base),undefined)
  for(const [id,name,range,days,gold,hp,ac,attack,damage,count,sides] of types){
    assert.ok(html.includes('к20 · '+range+' · '+name))
    const h=readHero(base)
    assert.ok(changeMagicItem(h,key(15986),'specifyVariant',key(id)))
    const item=calculate(h).magicGear.items[0]
    assert.ok(item.carriedUse)
    assert.ok(item.effect.includes(days+' дней · '+gold+' зм'))
    assert.match(sheet(h,calculate(h)),/name="golemReady"/)
    assert.equal(plan(h,false),undefined)
    assert.equal(prepareItemAction(h,key(id),'construct'),undefined)
    const {coins,spent}=structuredClone(h),build=plan(h)
    assert.ok(build.apply()?.summoned)
    assert.equal(build.apply(),undefined)
    assert.equal(h.magicItems.length,0)
    assert.deepEqual(h.coins,coins)
    assert.deepEqual(h.spent,spent)
    tickEffects(h,14400*10)
    assert.equal(h.summons.length,1)
    const s=summonStats(calculate(h),h.summons[0])
    assert.deepEqual([s.name,s.hp,s.ac,s.attack],[name,hp,ac,attack])
    assert.equal(s.left,undefined)
    assert.equal(s.bound,false)
    assert.ok(s.rolls.some(r=>r.label.includes(damage)&&r.count===count&&r.sides===sides))
    assert.doesNotMatch(summonMenu(h,calculate(h)),/Отпустить Бонусным действием|Вернуть предмет/)
    assert.deepEqual(fromLss(toLss(h)).hero.summons,h.summons)
    assert.deepEqual(readHero(h).summons,h.summons)
    assert.ok(dismissSummon(h,0))
    assert.equal(h.magicItems.length,0)
  }
})

test('ineligible readers see 6d6 psychic damage and keep the book, even with no room for a creature',()=>{
  for(const [career,level] of [['wizard',9],['ranger',17],['warlock',8],['fighter',20]]){
    const h=hero(17744,level,career)
    h.summons=Array.from({length:20},()=>({name:'Дух',hp:5,ac:10}))
    assert.equal(plan(h),undefined)
    const html=sheet(h,calculate(h))
    assert.match(html,/6к6 Психического/)
    assert.doesNotMatch(html,/name="golemReady"|Не хватает места в «Призыве»/)
    const read=()=>prepareItemAction(h,key(17744),'readManual')
    assert.equal(read().apply(()=>7),undefined)
    const attempt=read()
    assert.equal(attempt.dice[0].count,6)
    assert.equal(attempt.dice[0].sides,6)
    assert.equal(attempt.apply(()=>4).total,24)
    assert.equal(h.magicItems.length,1)
    assert.equal(h.damage,0)
    assert.equal(h.summons.length,20)
  }
})

test('the prerequisite counts 5th-level slot capacity including Pact Magic without spending slots',()=>{
  for(const [career,level,path] of [['wizard',10,[]],['warlock',9,[]],['wizard',10,Array(9).fill('warlock')]]){
    const h=hero(17746,level,career,{path,spent:{slot4:2,pact4:2}})
    const d=calculate(h)
    assert.ok(d.magic.slotPools.some(p=>p.level===5&&p.left===0))
    assert.equal(prepareItemAction(h,key(17746),'readManual'),undefined)
    assert.ok(plan(h).apply()?.summoned)
  }
  const h=hero(17744,20,'fighter',{adjustments:{slots:[0,0,0,0,2,0,0,0,0]}})
  assert.equal(calculate(h).magic.slots[4],2)
  assert.equal(calculate(h).magicGear.spellcaster,false)
  assert.equal(plan(h),undefined)
})

test('stale construction, a full summon list, or an incapacitated reader cannot consume a manual',()=>{
  for(const change of [
    h=>h.level=9,
    h=>h.summons=Array.from({length:20},()=>({name:'Дух',hp:5,ac:10})),
    h=>h.conditions.push('incapacitated'),
    h=>h.magicItems[0]={key:key(17746)}
  ]){
    const h=hero(17746),before=plan(h)
    change(h)
    const n=h.summons.length
    assert.equal(before.apply(),undefined)
    assert.equal(h.magicItems.length,1)
    assert.equal(h.summons.length,n)
  }
})

test('typed damage heals only the matching clay, flesh or iron golem and respects the maximum',()=>{
  for(const [id,,,,,hp,,,type] of types){
    const h=hero(id)
    assert.ok(plan(h).apply().summoned)
    const d=calculate(h)
    const hurt=(amount,t)=>assert.ok(changeSummonHP(h,d,0,-amount,t))
    hurt(5,'Дробящий')
    const row=h.summons[0]
    const before=row.lost
    assert.equal(before,id===17744?2:5)
    hurt(3,type)
    assert.equal(row.lost,id===17747?8:Math.max(0,before-3))
    hurt(20,'Яд')
    assert.equal(row.lost,id===17747?8:Math.max(0,before-3))
    hurt(Math.ceil(hp/2))
    assert.equal(summonStats(d,row).rolls.some(r=>r.label.includes('Берсерк')),id===17744||id===17745)
    hurt(hp)
    assert.equal(h.summons.length,0)
    assert.equal(h.magicItems.length,0)
  }
})
