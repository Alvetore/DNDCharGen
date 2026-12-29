import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {calculate,createHero,readHero,d20Test,changeMagicItem,setCondition} from '../rules.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {tickEffects} from '../dnd-effects.js'
import {livingStrike,hurtAdder} from '../dnd-living-weapons.js'
import {sheet} from '../views.js'

const staff='items/16117-staff-of-the-adder',rod='items/16138-tentacle-rod'
const hero=(key,item={})=>readHero({...createHero(),race:3,bg:11,level:10,job:3,gear:-1,noBgPack:true,armor:'none',shield:'no',
  magicItems:[{key,equipped:true,...item}],attunements:[{name:book.get(key).name,checked:true}]})
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const activate=(h,stop=false)=>prepareItemEffect(h,h.magicItems[0].key,stop)?.apply()
const state=h=>calculate(h).magicGear.items[0]
const strike=h=>livingStrike(calculate(h),state(h))

test('adder uses a staff base, then one Wisdom attack with proficiency, no Wisdom damage',()=>{
  const h=hero(staff)
  assert.deepEqual(state(h).enhancement.bases,[1])
  assert.equal(strike(h),undefined)
  assert.equal(hurtAdder(h,staff,7),undefined)
  assert.ok(activate(h))
  const d=calculate(h),a=strike(h)
  assert.equal(a.attacks,1)
  assert.equal(a.key.stat,4)
  assert.equal(a.key.attack,d.pb+d.mods[4])
  assert.deepEqual(a.extras,[['Яд',6,1,3]])
  assert.equal(a.damage,'1к6 Колющий + 3к6 Яд')
  assert.equal(d20Test(d,a.kind,a.key,()=>20).critical,true)
  assert.equal(d20Test(d,a.kind,a.key,()=>1).miss,true)
  assert.match(sheet(h,d),/Укус гадюки/)
  assert.doesNotMatch(sheet(h,d,true),/data-adder-damage|data-action="livingAttack"/)
})

test('adder head takes separate damage, immunities, expiration and early reversion',()=>{
  let h=hero(staff)
  assert.ok(activate(h))
  for(const n of [0,-15,2.1,'12',NaN])assert.equal(hurtAdder(h,staff,n),undefined)
  assert.equal(hurtAdder(h,staff,2,'other'),undefined)
  for(const type of ['Яд','Психический'])assert.match(hurtAdder(h,staff,20,type),/Иммунитет/)
  assert.equal(h.magicItems[0].adderDamage,undefined)
  hurtAdder(h,staff,19,'Холод')
  assert.equal(h.damage,0)
  tickEffects(h,9)
  h=reload(h)
  assert.equal(h.magicItems[0].effectRounds,1)
  assert.match(state(h).activation.status,/КЗ 15 .* 1\/20/)
  tickEffects(h,1)
  assert.equal(h.magicItems[0].adderDamage,undefined)
  assert.equal(strike(h),undefined)
  assert.ok(activate(h))
  assert.match(state(h).activation.status,/20\/20/)
  hurtAdder(h,staff,15)
  assert.ok(activate(h,true))
  assert.equal(h.magicItems[0].adderDamage,undefined)
  assert.ok(activate(h))
  assert.match(state(h).activation.status,/20\/20/)
})

test('a destroyed staff stays broken and has no attack, even after reattunement',()=>{
  let h=hero(staff)
  assert.ok(activate(h))
  hurtAdder(h,staff,11)
  assert.match(hurtAdder(h,staff,9),/уничтожен/)
  tickEffects(h,6000,true)
  changeMagicItem(h,staff,'attune')
  changeMagicItem(h,staff,'attune')
  h=reload(h)
  assert.ok(state(h).broken)
  assert.equal(strike(h),undefined)
  assert.equal(activate(h),undefined)
  assert.equal(h.magicItems[0].effectRounds,undefined)
  assert.equal(h.magicItems[0].adderDamage,undefined)
  assert.ok(!calculate(h).attacks.some(a=>a.weaponId===staff))
  for(const data of [{effectRounds:8,adderDamage:20},{broken:true,effectRounds:8,adderDamage:2}]){
    const imported=hero(staff,data)
    assert.ok(state(imported).broken)
    assert.equal(imported.magicItems[0].effectRounds,undefined)
  }
  assert.equal(hero(staff,{adderDamage:19}).magicItems[0].adderDamage,undefined)
})

test('Tentacle Rod three fixed +9 rolls, held target persists across turns until released',()=>{
  let h=hero(rod)
  const d=calculate(h),a=strike(h)
  assert.equal(a.attacks,3)
  assert.equal(a.reach,15)
  assert.equal(a.key.attack,9)
  assert.equal(d20Test(d,a.kind,a.key,()=>10).total,19)
  assert.equal(d20Test(d,a.kind,a.key,()=>20).critical,true)
  assert.equal(hurtAdder(h,rod,15),undefined)
  assert.ok(activate(h))
  tickEffects(h,20)
  h=reload(h)
  assert.equal(state(h).activation.left,true)
  assert.match(sheet(h,calculate(h)),/Начало хода цели · 3к6/)
  assert.ok(activate(h,true))
  assert.equal(h.magicItems[0].effectRounds,undefined)
  assert.ok(activate(h))
  setCondition(h,'incapacitated',true)
  assert.ok(!state(h).activation.left)
  assert.equal(h.magicItems[0].effectRounds,undefined)
  assert.equal(activate(h),undefined)
})

test('incapacitation prevents reversion, zero hp releases a held target',()=>{
  const h=hero(staff)
  assert.ok(activate(h))
  hurtAdder(h,staff,12)
  setCondition(h,'incapacitated',true)
  assert.equal(activate(h,true),undefined)
  assert.equal(h.magicItems[0].adderDamage,12)
  const wielder=hero(rod)
  assert.ok(activate(wielder))
  wielder.damage=calculate(wielder).hp
  assert.ok(!state(wielder).activation.left)
  assert.equal(wielder.magicItems[0].effectRounds,undefined)
})

test('putting either weapon away stops attacks but does not restore hp or free its target',()=>{
  for(const key of [staff,rod]){
    let h=hero(key)
    assert.ok(activate(h))
    if(key===staff)hurtAdder(h,staff,10)
    changeMagicItem(h,key,'equip')
    tickEffects(h,2)
    h=reload(h)
    assert.equal(strike(h),undefined)
    assert.equal(state(h).activation.left,key===staff?8:true)
    if(key===staff)assert.match(sheet(h,calculate(h)),/data-action="tick"/)
    if(key===staff)hurtAdder(h,staff,4)
    changeMagicItem(h,key,'equip')
    assert.ok(strike(h))
    if(key===staff)assert.equal(h.magicItems[0].adderDamage,14)
    changeMagicItem(h,key,'attune')
    assert.equal(h.magicItems[0].effectRounds,undefined)
    assert.equal(strike(h),undefined)
  }
})
