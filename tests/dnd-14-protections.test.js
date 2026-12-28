import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,change14} from '../dnd-14.js'
import {applySpell14,advance14} from '../dnd-14-effects.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {damageAfter,damageTypes} from '../dnd-effects.js'
import {changeHitPoints,d20Test} from '../rules.js'
import {counters,saveContext} from '../views.js'
import {fromLss,toLss} from '../lss.js'

function hero(job,...ids){
  return read14({...create14(),name:'Тест',level:17,path:Array(17).fill(job),
    picks:{[job+'_prepared']:ids,[job+'_known']:ids,wizard_book:ids,wizard_cantrips:ids}})
}
const level=id=>spellById14.get(id).level
const cast=(h,id,opts={})=>cast14(h,calculate14(h),h.path[0],id,level(id)?'slot'+level(id):'free',opts)
const receive=(h,id)=>applySpell14(h,spellById14.get(id),level(id))
const roll=(d,kind,key,face=5)=>d20Test(d,kind,key,()=>face)

test('Blade Ward distinguishes weapons from other physical damage, lasts one round and survives LSS',()=>{
  const h=hero('wizard','blade-ward')
  assert.ok(cast(h,'blade-ward'))
  assert.deepEqual(h.ongoing,[{id:'blade-ward',left:1,level:0,self:true}])
  const copy=fromLss(toLss(h)).hero
  assert.deepEqual(copy.ongoing,h.ongoing)
  const d=calculate14(copy)
  assert.match(counters(copy,d),/Магическая атака оружием/)
  for(const [kind,result] of [['mundane',6],['magicWeapon',6],['nonmagical',13],['spell',13],[undefined,13]]){
    assert.equal(damageAfter(d,13,'Колющий',undefined,kind),result)
    assert.equal(damageAfter(d,13,'Огонь',undefined,kind),13)
  }
  assert.equal(damageAfter(d,13,'',undefined,'mundane'),13)
  advance14(copy,1)
  assert.equal(damageAfter(calculate14(copy),13,'Колющий',undefined,'mundane'),13)
  assert.deepEqual(read14({...h,ongoing:[{...h.ongoing[0],level:2}]}).ongoing,[])
})

test('Stoneskin covers nonmagical environmental damage, never magical weapons or spell damage',()=>{
  const h=hero('wizard','stoneskin')
  assert.ok(cast(h,'stoneskin',{self:false}))
  assert.equal(calculate14(h).effects.stoneskin,undefined)
  assert.ok(cast(h,'stoneskin'))
  const d=calculate14(h)
  assert.match(counters(h,d),/Другой немагический урон/)
  for(const type of damageTypes){
    const phys=['Дробящий','Колющий','Рубящий'].includes(type)
    for(const kind of ['nonmagical','mundane','magicWeapon','spell',undefined]){
      const reduced=phys&&['nonmagical','mundane'].includes(kind)
      assert.equal(damageAfter(d,11,type,undefined,kind),reduced?5:11,type+' '+kind)
    }
  }
  assert.ok(changeHitPoints(h,d,-50,false,'Дробящий','nonmagical'))
  assert.equal(h.damage,25)
  assert.deepEqual(h.focus.checks,[12])
})

test('Physical sources share one resistance and apply Heavy Armor Master before it',()=>{
  const h=create14()
  receive(h,'stoneskin')
  receive(h,'blade-ward')
  const d=calculate14(h)
  d.effects.heavyMaster=true
  d.wards.resist.push('Рубящий')
  assert.equal(damageAfter(d,15,'Рубящий',undefined,'mundane'),6)
  assert.equal(damageAfter(d,15,'Рубящий',undefined,'nonmagical'),7)
  assert.equal(damageAfter({...d,classic:false,wards:{immune:[],resist:[],weak:[]}},15,'Рубящий',undefined,'mundane'),15)
})

test('Aura of Purity grants poison resistance and advantage only against the specified conditions',()=>{
  const h=hero('paladin','aura-of-purity')
  assert.ok(cast(h,'aura-of-purity'))
  const d=calculate14(h)
  assert.match(saveContext(d,2),/conditionSave/)
  assert.equal(damageAfter(d,21,'Яд'),10)
  assert.equal(roll(d,'conditionSave',2).rolls.length,2)
  assert.equal(roll(d,'saveRoll',2).rolls.length,1)
  h.focus=null
  assert.equal(damageAfter(calculate14(h),21,'Яд'),21)
})

test('Mind Blank suppresses a tracked charm and blocks psychic damage, even after reloading',()=>{
  const h=hero('wizard','mind-blank')
  h.conditions.push('charmed')
  assert.ok(cast(h,'mind-blank'))
  const copy=read14(h),d=calculate14(copy)
  assert.ok(d.immuneConditions.has('charmed'))
  assert.ok(!d.conditions.has('charmed'))
  assert.equal(changeHitPoints(copy,d,-18,false,'Психический'),false)
  assert.equal(copy.damage,0)
  assert.equal(damageAfter(d,12,'Силовой'),12)
  advance14(copy,14400)
  assert.ok(calculate14(copy).conditions.has('charmed'))
  assert.equal(damageAfter(calculate14(copy),18,'Психический'),18)
})

test('Feign Death incapacitates the caster, suppresses poison, and ends concentration without removing saved conditions',()=>{
  const h=hero('wizard','feign-death','stoneskin')
  h.conditions=['poisoned']
  assert.ok(cast(h,'stoneskin'))
  assert.ok(cast(h,'feign-death',{self:false}))
  assert.equal(calculate14(h).canAct,true)
  assert.ok(cast(h,'feign-death'))
  const copy=read14(h),d=calculate14(copy)
  assert.equal(copy.focus,null)
  assert.equal(d.canAct,false)
  assert.equal(d.canCast,false)
  assert.equal(d.speed,0)
  assert.ok(d.conditions.has('blinded')&&d.conditions.has('incapacitated'))
  assert.ok(!d.conditions.has('poisoned'))
  for(const type of damageTypes)assert.equal(damageAfter(d,9,type),type==='Психический'?9:4)
  advance14(copy,600)
  const awake=calculate14(copy)
  assert.ok(awake.canAct&&awake.canCast&&awake.speed>0)
  assert.deepEqual([...awake.conditions],['poisoned'])
})

test('Foresight grants a single advantage to attacks, checks, initiative, saves and passive skills',()=>{
  const h=hero('wizard','foresight')
  const base=calculate14(h)
  assert.ok(cast(h,'foresight'))
  receive(h,'enhance-ability')
  h.focus.choice='Мудрость'
  const d=calculate14(h)
  for(const [kind,key] of [['attack',0],['spellAttack',0],['test',3],['initiative',1],['skill','Восприятие'],['saveRoll',2],['concentration',2],['deathSave']])
    assert.equal(roll(d,kind,key).rolls.length,2,kind)
  assert.deepEqual(d.passive,base.passive.map(n=>n+5))
  h.conditions.push('poisoned')
  assert.deepEqual(calculate14(h).passive,base.passive)
  assert.equal(roll(calculate14(h),'skill','Восприятие').rolls.length,1)
  applySpell14(h,spellById14.get('foresight'),9,{self:false})
  assert.equal(calculate14(h).effects.foresight,undefined)
})

test('Glibness improves only low Charisma checks and leaves real d20 faces intact',()=>{
  const h=hero('bard','glibness')
  const base=calculate14(h)
  assert.ok(cast(h,'glibness'))
  const d=calculate14(h)
  for(const [kind,key] of [['test',5],['skill','Обман'],['skill','Убеждение']]){
    const low=roll(d,kind,key,4)
    assert.equal(low.face,4)
    assert.equal(low.total,roll(base,kind,key,15).total)
    assert.equal(roll(d,kind,key,19).total,roll(base,kind,key,19).total)
  }
  for(const [kind,key] of [['spellAttack',0],['saveRoll',5],['test',4],['skill','Восприятие']])
    assert.equal(roll(d,kind,key).total,roll(base,kind,key).total)
})

test('Spider Climb tracks actual walking speed, exhaustion, restraint and target choice',()=>{
  const h=hero('wizard','spider-climb')
  assert.ok(cast(h,'spider-climb',{self:false}))
  assert.equal(calculate14(h).climb,undefined)
  assert.ok(cast(h,'spider-climb'))
  receive(h,'longstrider')
  const d=calculate14(h)
  assert.equal(d.climb,d.speed)
  assert.match(sheet(h,d,true),/Лазание.*стены и потолок/)
  h.exhaustion=2
  assert.equal(calculate14(h).climb,Math.floor(d.speed/2))
  change14(h,d,'condition','grappled')
  assert.equal(calculate14(h).climb,0)
})

test('Effects follow the walking speed of the current form, even when all movement stops',()=>{
  const h=hero('druid')
  h.shape={id:'brown-bear',hp:6,left:250}
  receive(h,'spider-climb')
  const d=calculate14(h)
  assert.ok(d.speed>0)
  assert.equal(d.shape.movement.climb,d.shape.movement.speed)
  receive(h,'feign-death')
  const still=calculate14(h)
  assert.equal(still.speed,0)
  assert.ok(Object.values(still.shape.movement).every(n=>n===0))
  const sheep=read14({...hero('sorcerer'),subclasses:{sorcerer:1},wild:{effects:{77:600},sheepHp:3}})
  receive(sheep,'mind-blank')
  receive(sheep,'spider-climb')
  const changed=calculate14(sheep)
  assert.ok(changed.sheep)
  assert.equal(changed.climb,changed.speed)
  assert.ok(changed.wards.immune.includes('Психический'))
})

test('Restoration offers one tracked condition and never spends a slot for a stale or invalid choice',()=>{
  const low='lesser-restoration',high='greater-restoration'
  const h=hero('cleric',low,high)
  h.conditions=['poisoned','blinded','charmed']
  h.exhaustion=2
  const menu=id=>castMenu14(h,calculate14(h),'cleric',id)
  assert.match(menu(low),/value="poisoned"/)
  assert.doesNotMatch(menu(low),/value="charmed"/)
  assert.match(menu(high),/Моё истощение · 2 → 1/)
  assert.equal(cast(h,low,{choice:'exhaustion'}),false)
  assert.equal(cast(h,low,{self:false,choice:'blinded'}),false)
  assert.ok(cast(h,low,{choice:'poisoned'}))
  assert.match(castMenu14(h,calculate14(h),'cleric',low,2),/Снято состояние/)
  assert.deepEqual(h.conditions,['blinded','charmed'])
  assert.equal(cast(h,low,{choice:'poisoned'}),false)
  assert.equal(h.spent.slot2,1)
  assert.ok(cast(h,high,{choice:'exhaustion'}))
  assert.equal(h.exhaustion,1)
  assert.ok(cast(h,high,{choice:'charmed'}))
  assert.ok(cast(h,low))
  assert.deepEqual(h.conditions,['blinded'])
  assert.deepEqual(fromLss(toLss(h)).hero.conditions,h.conditions)
})
