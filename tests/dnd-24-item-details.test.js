import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {createHero,readHero,calculate,changeMagicItem,d20Test,rest,setCondition} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {castFromItem,itemCasting,prepareItemEffect} from '../dnd-gear-casting.js'
import {sheet,settingsMenu} from '../views.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const items=[...book.values()].filter(e=>e.magicItem)
const entry=en=>items.find(e=>e.en===en)
const key=en=>entry(en).key
const hero=(names,extra={})=>readHero({...createHero(),race:3,bg:11,level:5,job:classes.findIndex(c=>c.id==='wizard'),
  mode:'manual',scores:[10,13,14,16,12,8],armor:'none',shield:'no',
  magicItems:names.map(en=>({key:key(en),equipped:true})),
  attunements:names.filter(en=>entry(en).attune).map(en=>({name:entry(en).name,checked:true})),...extra})
const load=h=>readHero(JSON.parse(JSON.stringify(h)))
const change=(h,action,value)=>changeMagicItem(h,h.magicItems[0].key,action,value)
const start=(h,stop=false)=>prepareItemEffect(h,h.magicItems[0].key,stop)
const record=h=>h.magicItems[0]
const current=h=>calculate(h).magicGear.items[0]

test('item settings are local to the carried item, safely displayed and bounded on import',()=>{
  const values=[
    ['Charlatan’s Die',['5']],['Cloak of Many Fashions',['Синий']],['Pipe of Smoke Monsters',['Слон']],
    ['Harper Pin',['Дара','Добрая','Гуманоид']],['Silver Harper Pin',['Ал','Добрый','Гуманоид','Найду друга']],
    ['Talking Doll',['В доме гость','Открылась дверь',...Array(10).fill('')]],
    ["Elocutionist's Lexicon",['Дуб','Дерево']],['Ensorcelled Missive',['Щелчок']],['Homeward Compass',['<img src=x>']],
    ["Secret Keeper's Circlet",['Выход из храма']],["Magewright's Gloves",['Инструменты ювелира','25']],['Prosthetic Limb',['Рука']]
  ]
  for(const [en,fields] of values){
    const h=hero([en])
    assert.ok(change(h,'configureItem',fields),en)
    const m=current(h)
    assert.deepEqual(m.details.values,fields)
    assert.ok(sheet(h,calculate(h)).includes('data-action="settingsItem"'),en)
    assert.doesNotMatch(settingsMenu(m),/<img src=x>/)
    if(en==="Magewright's Gloves")assert.match(m.effect,/12[.,]5 ч/)
    for(const copy of [load(h),fromLss(toLss(h)).hero])assert.deepEqual(record(copy).settings,fields,en)
    assert.equal(change(h,'configureItem',['wrong',...fields]),false)
    record(h).settings[0]='x'.repeat(181)
    assert.equal(record(load(h)).settings,undefined)
  }
})

test('the doll and pins discard secrets on loss of attunement, not when put away',()=>{
  const empty=Array(10).fill('')
  for(const [en,good,bad] of [
    ['Talking Doll',['Раз два три четыре пять шесть','Вход',...empty],['Раз два три четыре пять шесть семь','',...empty]],
    ['Silver Harper Pin',['А','Б','В','мысль'],['А','Б','В','слово '.repeat(26)]],
    ['Harper Pin',['А','Б','В'],['А','','В']]
  ]){
    const h=hero([en])
    assert.equal(change(h,'configureItem',bad),false)
    assert.ok(change(h,'configureItem',good))
    assert.ok(change(h,'equip'))
    assert.deepEqual(record(load(h)).settings,good)
    assert.ok(change(h,'attune'))
    assert.equal(record(h).settings,undefined)
  }
  for(const [en,bad] of [['Charlatan’s Die',['7']],["Magewright's Gloves",['Инструменты кузнеца','1']]])
    assert.equal(change(hero([en]),'configureItem',bad),false)
})

test('the cane supplies one ordinary longsword only while transformed and the cloak expires',()=>{
  const h=hero(['Veteran’s Cane'])
  const swords=h=>calculate(h).attacks.filter(a=>a.item?.name==='Длинный меч')
  assert.equal(swords(h).length,0)
  assert.ok(start(h).apply())
  assert.equal(swords(load(h)).length,1)
  assert.ok(start(h,true).apply())
  assert.equal(swords(h).length,0)
  const c=hero(['Cloak of Billowing'])
  assert.ok(start(c).apply())
  tickEffects(c,9)
  assert.equal(record(load(c)).effectRounds,1)
  tickEffects(c)
  assert.equal(record(c).effectRounds,undefined)
})

test('well cooldown starts on opening and canopy cooldown starts after expiry or early dismissal',()=>{
  for(const [en,die,fromStart] of [['Well of Many Worlds',8,true],["Conjurer's Canopy",12,false]]){
    const h=hero([en])
    assert.equal(start(h).apply(()=>die+1),undefined)
    assert.equal(record(h).cooldown,undefined)
    assert.ok(start(h).apply(n=>{assert.equal(n,die);return 2}))
    tickEffects(h,300)
    const copy=load(h)
    assert.equal(record(copy).cooldown,fromStart?900:1200)
    assert.ok(start(copy,true).apply())
    assert.equal(start(copy),undefined)
    tickEffects(copy,fromStart?900:1200)
    assert.ok(start(copy))
    tickEffects(h,900)
    if(fromStart){
      assert.equal(record(h).effectRounds,true)
      assert.ok(start(h,true).apply())
      assert.ok(start(h))
    }else assert.equal(record(h).cooldown,600)
  }
  const h=hero(["Secret Keeper's Circlet"])
  assert.ok(start(h).apply())
  assert.equal(record(load(h)).effectRounds,14400)
  assert.ok(start(h,true).apply())
  assert.equal(start(h),undefined)
  assert.ok(change(h,'resetPowers','dawn'))
  assert.ok(start(h))
})

test('sphere, talisman and lock apply only to their own checks',()=>{
  const h=hero(['Talisman of the Sphere','Sphere of Annihilation','Lock of Trickery'])
  const d=calculate(h)
  const roll=(base,kind,key)=>d20Test(base,kind,key,()=>1)
  assert.deepEqual(roll(d,'skill','Тайная магия').rolls,[1])
  const fail=roll({...d,sphereControl:true},'skill','Тайная магия')
  assert.deepEqual(fail.rolls,[1,1])
  assert.match(fail.notes.join(),/Преимущество.*10 фт/)
  assert.match(d20Test({...d,sphereControl:true,skillBonus:{'Тайная магия':5}},'skill','Тайная магия',()=>20).notes.join(),/под контролем/)
  assert.deepEqual(roll(d,'test',1).rolls,[1])
  assert.match(roll({...d,pickingLock:true},'test',1).notes.join(),/Помеха/)
})

test('perfume uses one vial, applies in range on two social checks only and expires after an hour',()=>{
  const h=hero(['Perfume of Bewitching'])
  assert.ok(change(h,'perfume'))
  assert.equal(change(h,'perfume'),false)
  const copy=load(h)
  assert.equal(current(copy).active,false)
  const count=(s,influence)=>d20Test({...calculate(copy),influence},'skill',s,()=>9).rolls.length
  assert.equal(count('Обман',false),1)
  assert.equal(count('Обман',true),2)
  assert.equal(count('Убеждение',true),2)
  assert.equal(count('Запугивание',true),1)
  tickEffects(copy,600)
  assert.equal(count('Убеждение',true),1)
  assert.equal(change(copy,'perfume'),false)
})

test('dream die replaces the whole d20 group, keeps bonus dice and survives recalculation during an item cast',()=>{
  const h=hero(['Dream Weaver','Hat of Wizardry'])
  for(const bad of [0,21,2.5])assert.equal(change(h,'recordDream',bad),false)
  assert.ok(change(h,'recordDream',17))
  assert.equal(change(h,'resetPowers','long'),false)
  const saved=load(h)
  delete record(saved).usedPowers
  assert.deepEqual(record(load(saved)).usedPowers,['dream'])
  assert.equal(change(h,'recordDream',20),false)
  assert.equal(change(h,'useDream',1),false)
  setCondition(h,'unconscious',1)
  const unconscious=calculate(h)
  for(const stat of [3,4,5])assert.equal(d20Test(unconscious,'saveRoll',stat,()=>5).rolls.length,2)
  assert.equal(d20Test(unconscious,'saveRoll',2,()=>5).rolls.length,1)
  const next=Object.assign(n=>{assert.equal(n,4);return 3},{dream24:17})
  const save=d20Test({...unconscious,effects:{bless:true}},'saveRoll',4,next)
  assert.deepEqual(save.rolls,[17])
  assert.equal(save.total,17+save.modifier+3)
  setCondition(h,'unconscious',0)
  const cast=itemCasting(h,calculate(h),key('Hat of Wizardry'),spells.find(s=>s.en==='Blade Ward').id)
  assert.ok(change(h,'useDream',17))
  const result=castFromItem(h,cast.token,cast.options[0].method,{},next)
  assert.equal(result.success,true)
  assert.match(result.message,/Мудрость снов.*17/)
  assert.equal(change(h,'useDream',17),false)
  assert.equal(change(h,'recordDream',17),false)
  rest(h,calculate(h),false)
  assert.equal(change(h,'recordDream',17),false)
  rest(h,calculate(h),true)
  assert.ok(change(h,'recordDream',20))
  rest(h,calculate(h),true)
  assert.equal(record(h).dream,undefined)
})

test('the lucky foot cannot be spent twice or restored by resting',()=>{
  const h=hero(['Lucky Foot'])
  const before=calculate(h)
  assert.ok(before.magicGear.foot)
  assert.ok(change(h,'useFoot'))
  const next=Object.assign(()=>14,{foot24:14})
  assert.match(d20Test(before,'saveRoll',2,next).notes.join(),/лапка · 1 → 14/)
  rest(h,calculate(h),true)
  const back=load(h)
  assert.equal(calculate(back).magicGear.foot,undefined)
  assert.equal(change(back,'useFoot'),false)
})

test('standalone LSS keeps limited resources and independently spent powers even for destroyed items',()=>{
  const rows=[
    ['Helm of Brilliance',{gems:[0,12,1,40]}],['Necklace of Prayer Beads',{beads:[2,2,3,6],usedPowers:['bead2']}],
    ['Thayan Spell Tattoo',{tattoo:'10270-cure-wounds'}],['Wind Fan',{fanUses:3,usedPowers:['fan']}],
    ['Dream Weaver',{dream:20,usedPowers:['dream']}],['Candle of Invocation',{candleLeft:2198}],
    ['Lucky Foot',{consumed:true}],['Perfume of Bewitching',{consumed:true}],
    ['Mechanical Domestic Wonder',{deviceDamage:4}],['Mechanical Flying Wonder',{deviceDamage:1}],
    ['Efreeti Bottle',{efreetUses:2,summonWait:[99]}],['Horn of Blasting',{broken:true}],['Pot of Awakening',{broken:true}]
  ]
  for(const entries of [rows,[['Helm of Brilliance',{gems:[0,0,0,0]}],['Wind Fan',{fanUses:6}],
    ['Efreeti Bottle',{broken:true}],['Candle of Invocation',{candleLeft:0}],['Mechanical Domestic Wonder',{broken:true}]]]){
    const h=hero([],{magicItems:entries.map(([en,state])=>({key:key(en),equipped:true,...state}))})
    for(const [en,state] of entries)assert.deepEqual(h.magicItems.find(m=>m.key===key(en)),{key:key(en),equipped:true,...state})
    const f=toLss(h)
    for(const src of [f,{...f,forge24:undefined},JSON.parse(f.data)]){
      const copy=fromLss(src).hero
      assert.deepEqual(copy.magicItems,h.magicItems)
      assert.equal(copy.blocks.find(b=>b.key==='items'),undefined)
    }
  }
})

test('incorrect LSS statuses cannot overwrite existing records and remain in personal notes',()=>{
  const h=hero(['Dream Weaver','Helm of Brilliance','Lucky Foot'])
  assert.ok(change(h,'recordDream',17))
  h.magicItems[1].gems=[10,20,30,40]
  h.magicItems[2].consumed=true
  const f=toLss(h),data=JSON.parse(f.data)
  const bad=getText(data,'items').replace('снов 17','снов 21').replace('10, 20','11, 20').replace('израсходовано','открытия бутылки 2')
  data.text.items=makeText('items',bad.split('\n'))
  const back=fromLss({...f,data:JSON.stringify(data)}).hero
  assert.deepEqual(back.magicItems,h.magicItems)
  assert.equal(back.blocks.find(b=>b.key==='items').text,bad)
})
