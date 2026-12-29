import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {chooseRune,runeTypes,elementalRings,specifyRing} from '../dnd-item-powers.js'
import {toLss,fromLss} from '../lss.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const hero=(en,props={},job='wizard')=>{
  const entry=items.get(en)
  return readHero({...createHero(),race:3,bg:11,level:14,subclass:0,job:classes.findIndex(c=>c.id===job),
    magicItems:[{key:entry.key,equipped:true,...props}],attunements:entry.attune?[{name:entry.name,checked:true}]:[]})
}
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const prepare=(h,stop=false)=>prepareItemEffect(h,h.magicItems[0].key,stop)
const use=(h,stop=false)=>prepare(h,stop).apply(()=>assert.fail('unexpected die roll'))
const mobility=h=>{
  const d=calculate(h)
  return [d.speed,d.flight,d.magicGear.hover,d.ac,d.hp]
}

test('Windskiff has its own speed and lasts an hour or until dismissed',()=>{
  const h=hero('Windskiff'),before=mobility(h)
  const activation=calculate(h).magicGear.items[0].activation
  assert.match(activation.note,/КЗ 12.*30 хитов.*40 фт/)
  assert.ok(use(h))
  assert.equal(h.magicItems[0].charges,2)
  assert.equal(h.magicItems[0].effectRounds,600)
  assert.deepEqual(mobility(h),before)
  assert.equal(prepare(h),undefined)
  tickEffects(h,599)
  const back=reload(h)
  assert.equal(back.magicItems[0].effectRounds,1)
  tickEffects(back)
  assert.equal(back.magicItems[0].effectRounds,undefined)
  assert.ok(use(back))
  assert.ok(use(back,true))
  assert.equal(back.magicItems[0].charges,1)
  assert.equal(back.magicItems[0].effectRounds,undefined)
  assert.equal(hero('Windskiff',{effectRounds:999}).magicItems[0].effectRounds,600)
})

test('conducting costs a charge, lasts until motion stops and has no passive mobility effect',()=>{
  const h=hero('Wand of Conducting',{charges:1}),before=mobility(h)
  assert.match(use(h),/к20/)
  assert.equal(h.magicItems[0].charges,0)
  tickEffects(h,10)
  const back=reload(h)
  assert.equal(back.magicItems[0].effectRounds,true)
  assert.deepEqual(mobility(back),before)
  assert.ok(use(back,true))
  assert.equal(prepare(back),undefined)
  const fresh=hero('Wand of Conducting')
  assert.ok(use(fresh))
  assert.ok(changeMagicItem(fresh,fresh.magicItems[0].key,'equip'))
  assert.equal(fresh.magicItems[0].effectRounds,undefined)
  assert.equal(fresh.magicItems[0].charges,2)
})

test('Gem of Brightness light is free, even for a Thief, and requires a magical gem',()=>{
  const h=hero('Gem of Brightness',{charges:1},'rogue')
  assert.equal(calculate(h).magicGear.items[0].activation.cost,0)
  assert.deepEqual(prepare(h).dice,[])
  assert.ok(use(h))
  rest(h,calculate(h),true)
  const back=reload(h)
  assert.equal(back.magicItems[0].effectRounds,true)
  assert.equal(back.magicItems[0].charges,1)
  assert.ok(use(back,true))
  assert.equal(back.magicItems[0].charges,1)
  assert.equal(back.magicItems[0].effectRounds,undefined)
  const empty=hero('Gem of Brightness',{charges:0,effectRounds:true})
  assert.equal(prepare(empty),undefined)
  assert.equal(empty.magicItems[0].effectRounds,undefined)
  assert.equal(hero('Gem of Brightness',{effectRounds:10}).magicItems[0].effectRounds,undefined)
})

test('Prismatic Rune accepts exactly the six listed types, never another item or an invalid save',()=>{
  const rune=items.get('Prismatic Rune'),wand=items.get('Wand of Conducting')
  assert.deepEqual(runeTypes,['Звук','Кислота','Огонь','Холод','Электричество','Яд'])
  for(const type of runeTypes){
    const h=hero(rune.en),item=h.magicItems[0]
    assert.ok(chooseRune(rune,item,type))
    assert.equal(item.charges,6)
    assert.equal(reload(h).magicItems[0].runeType,type)
  }
  for(const type of ['Силовой','огонь','',null,2,['Огонь'],{}]){
    const h=hero(rune.en,{runeType:type})
    assert.equal(chooseRune(rune,h.magicItems[0],type),false)
    assert.equal(h.magicItems[0].runeType,undefined)
  }
  const other=hero(wand.en,{runeType:'Звук'}).magicItems[0]
  assert.equal(chooseRune(wand,other,'Яд'),false)
  assert.equal(chooseRune(rune,other,'Яд'),false)
  assert.equal(other.runeType,undefined)
})

test('rune choices on personal items and replicas persist separately until the next long rest',()=>{
  const entry=items.get('Prismatic Rune'),key=entry.key
  const h=readHero({...hero(entry.en,{charges:3},'artificer'),
    replicas:{plans:[key],items:[{key,copy:1,equipped:false}]}})
  assert.ok(chooseRune(entry,h.magicItems[0],'Огонь'))
  assert.ok(chooseRune(entry,h.replicas.items[0],'Яд'))
  assert.equal(chooseRune(entry,h.magicItems[0],'Холод'),false)
  assert.ok(changeMagicItem(h,key,'equip'))
  assert.ok(changeMagicItem(h,key,'charges',{key:'charges',action:'recover',roll:()=>1}))
  rest(h,calculate(h),false)
  const back=reload(h)
  assert.equal(back.magicItems[0].runeType,'Огонь')
  assert.equal(back.replicas.items[0].runeType,'Яд')
  rest(back,calculate(back),true)
  assert.equal(back.magicItems[0].runeType,undefined)
  assert.equal(back.replicas.items[0].runeType,undefined)
  assert.equal(back.magicItems[0].charges,4)
  assert.ok(chooseRune(entry,back.magicItems[0],'Холод'))
})

const ring=items.get('Ring of Elemental Command')
const variants=['air','water','earth','fire'].map(element=>items.get(ring.en+' ('+element+')'))
const spaced=name=>'  '+name.toUpperCase().replaceAll(' ','  ')+'  '

test('only the general ring offers elemental choices, preserving its exact slot and charges through LSS',()=>{
  assert.deepEqual(elementalRings(ring),variants)
  for(const entry of [...variants,items.get('Ring of Invisibility'),undefined])assert.deepEqual(elementalRings(entry),[])
  for(const target of variants){
    const h=hero(ring.en,{charges:2}),item=h.magicItems[0]
    h.refs=[ring.key,target.key]
    h.attunements=[{name:'Другая вещь',checked:true},{name:spaced(ring.name),checked:true}]
    assert.ok(specifyRing(h,item,target.key))
    assert.equal(h.magicItems[0],item)
    assert.deepEqual(item,{key:target.key,equipped:true,charges:2})
    assert.deepEqual(h.attunements,[{name:'Другая вещь',checked:true},{name:target.name,checked:true}])
    assert.deepEqual(h.refs,[ring.key,target.key])
    assert.equal(specifyRing(h,item,variants[0].key),false)
    const file=toLss(h)
    for(const src of [file,{...file,forge24:undefined},JSON.parse(file.data)]){
      const copy=fromLss(src).hero
      assert.deepEqual(copy.magicItems,h.magicItems)
      assert.deepEqual(copy.attunements,h.attunements)
      assert.ok(calculate(copy).magicGear.items[0].active)
    }
  }
})

test('specifying an unworn ring preserves zero charges and never creates an attunement',()=>{
  const [air]=variants
  for(const named of [true,false]){
    const h=hero(ring.en,{charges:0,equipped:false})
    h.attunements=named?[{name:spaced(ring.name),checked:false}]:[]
    assert.ok(specifyRing(h,h.magicItems[0],air.key))
    assert.deepEqual(h.magicItems,[{key:air.key,equipped:false,charges:0}])
    assert.deepEqual(h.attunements,named?[{name:air.name,checked:false}]:[])
    assert.ok(!calculate(h).magicGear.items[0].active)
  }
})

test('wrong keys, replicas, stale records, owned variants and occupied attunements fail atomically',()=>{
  const [air,water]=variants
  const h=hero(ring.en,{charges:1}),item=h.magicItems[0]
  const reject=(record,key)=>{
    const before=JSON.stringify(h)
    assert.equal(specifyRing(h,record,key),false)
    assert.equal(JSON.stringify(h),before)
  }
  for(const key of [undefined,ring.key,'air',items.get('Ring of Invisibility').key])reject(item,key)
  reject({...item},air.key)
  reject(undefined,air.key)
  item.copy=1
  reject(item,air.key)
  delete item.copy
  h.magicItems.push({key:air.key,equipped:false,charges:3})
  reject(item,air.key)
  reject(h.magicItems[1],water.key)
  h.attunements.push({name:spaced(water.name),checked:true})
  reject(item,water.key)
  h.attunements.at(-1).checked=false
  assert.ok(specifyRing(h,item,water.key))
  assert.equal(h.attunements[0].name,water.name)
})
