import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {species} from '../species.js'
import {calculate,changeMagicItem,createHero,readHero,rest,setCondition} from '../rules.js'
import {itemCasting,castFromItem} from '../dnd-gear-casting.js'

const items=[...book.values()].filter(e=>e.magicItem)
const key=name=>items.find(e=>e.en===name).key
const spell=name=>spells.find(s=>s.en===name).id
const hero=(job='bard',race='human')=>readHero({...createHero(),level:13,bg:11,
  race:species.findIndex(r=>r.id===race),job:classes.findIndex(c=>c.id===job),
  subclass:job==='rogue'?classes.find(c=>c.id===job).sub.findIndex(s=>s.name==='Вор'):0,
  armor:'none',shield:'no'})
const add=(h,name,attune=true)=>{
  const id=key(name)
  assert.ok(changeMagicItem(h,id,'take'),name)
  assert.ok(changeMagicItem(h,id,'equip'),name)
  if(attune&&book.get(id).attune)assert.ok(changeMagicItem(h,id,'attune'),name)
  return id
}
const menu=(h,id,name)=>itemCasting(h,calculate(h),id,spell(name))
const cast=(h,c,options={},roll=()=>assert.fail('unexpected roll'))=>castFromItem(h,c.token,c.options[0].method,options,roll)
const reset=(h,id,when='dawn')=>changeMagicItem(h,id,'resetPowers',when)
const slots=h=>calculate(h).magic.slotPools.map(p=>p.left)

test('bard instruments track each spell separately until dawn, even across a save and both rests',()=>{
  const h=hero(),harp=add(h,'Anstruth harp'),lute=add(h,'Doss lute'),before=slots(h)
  const fly=menu(h,harp,'Fly')
  assert.ok(cast(h,fly).success)
  assert.equal(h.focus.id,spell('Fly'))
  assert.equal(cast(h,fly),undefined)
  assert.ok(menu(h,harp,'Fly').options[0].unavailable)
  assert.equal(cast(h,menu(h,harp,'Cure Wounds')).level,5)
  assert.ok(cast(h,menu(h,lute,'Fly')).success)
  assert.deepEqual(slots(h),before)
  const copy=readHero(h)
  for(const long of [false,true]){
    rest(copy,calculate(copy),long)
    assert.ok(menu(copy,harp,'Fly').options[0].unavailable)
    assert.ok(menu(copy,harp,'Cure Wounds').options[0].unavailable)
    assert.ok(!menu(copy,harp,'Ice Storm').options[0].unavailable)
  }
  assert.equal(reset(copy,harp,'dusk'),false)
  assert.equal(cast(copy,fly),undefined)
  assert.equal(reset(copy,harp),true)
  assert.equal(reset(copy,harp),false)
  assert.ok(!menu(copy,harp,'Cure Wounds').options[0].unavailable)
  assert.ok(cast(copy,fly).success)
  assert.ok(menu(copy,lute,'Fly').options[0].unavailable)
})

test('a Thief saving a Luck Blade charge still expends the daily Wish, but an invalid roll spends neither',()=>{
  const h=hero('rogue'),id=add(h,'Luck Blade'),item=h.magicItems[0]
  assert.ok(menu(h,id,'Wish').options[0].unavailable)
  assert.ok(changeMagicItem(h,id,'charges',{key:'charges',action:'recover',roll:n=>{
    assert.equal(n,3)
    return 2
  }}))
  const wish=menu(h,id,'Wish')
  assert.equal(item.charges,2)
  assert.equal(cast(h,wish,{},()=>7),undefined)
  assert.equal(item.charges,2)
  assert.equal(item.usedPowers,undefined)
  const rolls=[]
  const saved=cast(h,wish,{},n=>{rolls.push(n);return 6})
  assert.deepEqual(rolls,[6])
  assert.match(saved.message,/сохранены/)
  assert.equal(item.charges,2)
  assert.deepEqual(item.usedPowers,[spell('Wish')])
  assert.equal(cast(h,wish),undefined)
  for(const left of [1,0]){
    assert.equal(reset(h,id),true)
    assert.ok(cast(h,wish,{},()=>1).success)
    assert.equal(item.charges,left)
    assert.equal(cast(h,wish),undefined)
  }
  assert.equal(reset(h,id),true)
  assert.equal(cast(h,wish),undefined)
  assert.equal(item.charges,0)
  assert.equal(calculate(h).magicGear.items[0].active,true)
})

test('Ring of Three Wishes spends all three charges without a daily lock and becomes nonmagical',()=>{
  const h=hero(),id=add(h,'Ring of Three Wishes'),c=menu(h,id,'Wish')
  const item=h.magicItems[0],before=slots(h)
  assert.equal(item.charges,3)
  for(const left of [2,1,0]){
    const result=cast(h,c)
    assert.equal(result.level,9)
    assert.equal(item.charges,left)
    assert.equal(item.usedPowers,undefined)
    if(!left)assert.match(result.message,/теряет магию/)
  }
  assert.deepEqual(slots(h),before)
  assert.equal(reset(h,id),false)
  assert.equal(changeMagicItem(h,id,'charges',{key:'charges',action:'recover'}),false)
  assert.equal(cast(h,c),undefined)
  const copy=readHero(h)
  assert.equal(copy.magicItems[0].charges,0)
  assert.equal(calculate(copy).magicGear.items[0].active,false)
  assert.equal(cast(copy,c),undefined)
})

test('an empty Wave can still create a level 9 globe once per dawn without a charge roll',()=>{
  const h=hero('rogue'),id=add(h,'Wave')
  assert.ok(changeMagicItem(h,id,'charges',{key:'charges',action:'adjust',amount:-3}))
  assert.ok(menu(h,id,'Dominate Beast').options[0].unavailable)
  const globe=menu(h,id,'Globe of Invulnerability')
  assert.equal(cast(h,globe).level,9)
  assert.equal(h.focus.level,9)
  assert.equal(cast(h,globe),undefined)
  assert.ok(reset(h,id))
  assert.ok(cast(h,globe).success)
  assert.equal(h.magicItems[0].charges,0)
})

test('the casting path enforces the target and energy type even if submitted choices disagree',()=>{
  const h=hero(),crystal=add(h,'Calimemnon Crystal'),lute=add(h,'Doss lute'),mandolin=add(h,'Canaith mandolin')
  const own=menu(h,crystal,'Invisibility')
  assert.ok(cast(h,own,{self:false}).success)
  assert.equal(h.focus.self,true)
  assert.ok(calculate(h).conditions.has('invisible'))
  for(const [id,type] of [[lute,'Огонь'],[mandolin,'Электричество']]){
    const energy=menu(h,id,'Protection from Energy')
    assert.ok(cast(h,energy,{choice:'Холод',self:true}).success)
    assert.equal(h.focus.choice,type)
    assert.deepEqual(calculate(h).wards.resist,[type])
    assert.deepEqual(calculate(readHero(h)).wards.resist,[type])
    assert.equal(cast(h,energy),undefined)
  }
  assert.ok(cast(h,menu(h,lute,'Invisibility'),{self:false}).success)
  assert.equal(h.focus.self,false)
  assert.ok(!calculate(h).conditions.has('invisible'))
})

test('Whelm requires a dwarf or a current belt attunement, including when a cast menu is stale',()=>{
  const dwarf=hero('fighter','dwarf'),id=add(dwarf,'Whelm')
  assert.ok(cast(dwarf,menu(dwarf,id,'Locate Object')).success)
  const h=hero('fighter'),belt=add(h,'Belt of Dwarvenkind',false)
  add(h,'Whelm',false)
  assert.equal(changeMagicItem(h,id,'attune'),false)
  assert.match(menu(h,id,'Locate Object').reason,/Дварф/i)
  assert.ok(changeMagicItem(h,belt,'attune'))
  assert.ok(changeMagicItem(h,id,'attune'))
  const c=menu(h,id,'Locate Object')
  assert.ok(!c.reason)
  assert.ok(changeMagicItem(h,belt,'attune'))
  assert.equal(cast(h,c),undefined)
  assert.equal(h.magicItems[1].usedPowers,undefined)
  assert.ok(changeMagicItem(h,belt,'attune'))
  assert.ok(cast(h,c).success)
})

test('only valid spent spell IDs survive loading, and rejected casts do not alter the remaining uses',()=>{
  const original=hero(),id=add(original,'Anstruth harp'),wrong=spell('Wish'),fly=spell('Fly')
  original.magicItems[0].usedPowers=[fly,fly,wrong,'recovery','__proto__',null,{}]
  const h=readHero(original),item=h.magicItems[0]
  assert.deepEqual(item.usedPowers,[fly])
  for(const key of [fly,wrong,'__proto__',undefined])assert.equal(changeMagicItem(h,id,'usePower',key),false)
  assert.equal(reset(h,id,'long'),false)
  assert.equal(cast(h,menu(h,id,'Fly')),undefined)
  const storm=menu(h,id,'Ice Storm')
  assert.equal(castFromItem(h,storm.token,'charges:9:0'),undefined)
  assert.equal(castFromItem(h,storm.token+'|extra',storm.options[0].method),undefined)
  setCondition(h,'incapacitated',true)
  assert.equal(cast(h,storm),undefined)
  setCondition(h,'incapacitated',false)
  assert.deepEqual(item.usedPowers,[fly])
  assert.ok(cast(h,storm).success)
  assert.deepEqual(item.usedPowers,[fly,spell('Ice Storm')])
  const fighter=hero('fighter')
  add(fighter,'Anstruth harp',false)
  assert.equal(changeMagicItem(fighter,id,'attune'),false)
  assert.equal(cast(fighter,storm),undefined)
  assert.equal(fighter.magicItems[0].usedPowers,undefined)
})
