import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14} from '../dnd-14.js'
import {damageAfter,damageTypes} from '../dnd-effects.js'
import {calculate,changeHitPoints,createHero} from '../rules.js'
import {counters} from '../views.js'

const trap={kind:undefined,trap:true}
const delver={feat:'dungeon-delver'}
const hero=(extra={})=>({...create14(),level:4,path:Array(4).fill('fighter'),advances:{4:delver},...extra})

test('Dungeon Delver trap control only appears on a playable 2014 sheet with the feat',()=>{
  const h=hero(),d=calculate14(h)
  assert.match(counters(h,d),/id="trap14" type="checkbox">Урон от ловушки · сопротивление/)
  assert.doesNotMatch(counters(h,d,true),/id="trap14"/)
  h.damage=d.hp
  assert.match(counters(h,calculate14(h)),/id="trap14"/)
  h.deathFails=3
  assert.doesNotMatch(counters(h,calculate14(h)),/id="trap14"/)
  const plain=hero({advances:{}}),modern=createHero()
  for(const [h,d] of [[plain,calculate14(plain)],[modern,calculate(modern)]]){
    assert.doesNotMatch(counters(h,d),/id="trap14"/)
    assert.equal(damageAfter(d,15,'',undefined,trap),15)
    assert.equal(damageAfter(d,15,'Колющий',undefined,trap),15)
  }
})

test('Only a marked trap is resisted with or without a damage type, with immunity taking priority',()=>{
  const d=calculate14(hero())
  for(const type of ['',...damageTypes]){
    assert.equal(damageAfter(d,15,type,undefined,trap),7,type)
    assert.equal(damageAfter(d,15,type),15,type)
    assert.equal(damageAfter(d,15,type,undefined,{trap:false}),15,type)
  }
  d.wards.resist.push('Огонь')
  assert.equal(damageAfter(d,15,'Огонь',undefined,trap),7)
  d.wards.weak.push('Огонь')
  assert.equal(damageAfter(d,15,'Огонь',undefined,trap),14)
  d.wards.immune.push('Огонь')
  assert.equal(damageAfter(d,15,'Огонь',undefined,trap),0)
})

test('Nonmagical trap weapon damage is reduced by heavy armor before a single halving',()=>{
  const h=hero({level:6,path:Array(6).fill('fighter'),advances:{4:delver,6:{feat:'heavy-armor-master'}}})
  const d=calculate14(h),mundane={kind:'mundane',trap:true}
  assert.match(counters(h,d),/id="mundane14"[\s\S]*id="trap14"/)
  assert.equal(damageAfter(d,14,'Колющий',undefined,'mundane'),11)
  assert.equal(damageAfter(d,14,'Колющий',undefined,trap),7)
  assert.equal(damageAfter(d,14,'Огонь',undefined,mundane),7)
  assert.equal(damageAfter(d,14,'',undefined,mundane),7)
  assert.equal(damageAfter(d,2,'Колющий',undefined,mundane),0)
  d.wards.resist.push('Колющий')
  assert.ok(changeHitPoints(h,d,-14,false,'Колющий',mundane))
  assert.equal(h.damage,5)
})

test('Trap resistance at zero HP can prevent death save failures and instant death',()=>{
  const h=hero(),d=calculate14(h)
  h.damage=d.hp
  assert.equal(changeHitPoints(h,calculate14(h),-1,true,'',trap),false)
  assert.equal(h.deathFails,0)
  assert.ok(changeHitPoints(h,calculate14(h),-d.hp,true,'Колющий',trap))
  assert.equal(h.massiveDamage,false)
  assert.equal(h.deathFails,2)
})

test('An abjurer takes trap damage after the ward, then checks concentration before temporary HP',()=>{
  const h=hero({level:14,path:Array(14).fill('wizard'),subclasses:{wizard:1},spent:{ward:0},
    temp:10,focus:{id:'haste',checks:[],self:true,left:5}})
  const d=calculate14(h),spell={kind:'spell',trap:true}
  assert.match(counters(h,d),/id="spellDamage14"[\s\S]*id="trap14"/)
  assert.equal(damageAfter(d,15,'',undefined,'spell'),7)
  assert.equal(damageAfter(d,15,'Огонь',undefined,spell),7)
  assert.ok(d.ward.left>0)
  assert.ok(changeHitPoints(h,d,-d.ward.left-1,false,'',trap))
  assert.equal(h.spent.ward,d.ward.max)
  assert.deepEqual(h.focus.checks,[])
  assert.equal(h.temp,10)
  assert.ok(changeHitPoints(h,calculate14(h),-49,false,'',trap))
  assert.deepEqual(h.focus.checks,[12])
  assert.equal(h.temp,0)
  assert.equal(h.damage,14)
})
