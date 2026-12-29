import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero,changeMagicItem,preparePotion,rest,setCondition} from '../rules.js'
import {takeForm,recoverFormGear} from '../dnd-forms.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {potionChoices} from '../dnd-potions.js'
import {fromLss,toLss} from '../lss.js'
import {sheet,wildMenu} from '../views.js'

const job=classes.findIndex(c=>c.id==='druid')
const entry=en=>[...book.values()].find(e=>e.magicItem&&e.en===en)
const ring=entry('Ring of Protection'),cloak=entry('Cloak of Protection'),boots=entry('Winged Boots')
const healing=entry('Potion of Healing'),scroll=entry('Scroll of Protection')
const wolf='bestiary/21631-wolf'
const hero=(items=[],extra={})=>readHero({...createHero(),race:3,bg:11,level:6,job,subclass:1,gear:0,
  magicItems:items.map(e=>({key:e.key,equipped:true})),attunements:items.filter(e=>e.attune).map(e=>({name:e.name,checked:true})),...extra})
const state=(d,e)=>d.magicGear.items.find(m=>m.id===e.key)
const save=h=>readHero(JSON.parse(JSON.stringify(h)))
const choose=(h,...choices)=>takeForm(h,calculate(h),wolf,new Map(choices))
const pick=(h,id)=>recoverFormGear(h,calculate(h),id)

test('Boon of Fortitude adds 5 temporary HP to a new shape without stacking or erasing a larger pool',()=>{
  const h=hero([],{rewards:[{id:'boon',feat:'Дар изобильного здоровья'}]})
  const d=calculate(h)
  assert.ok(d.traits.includes('Дар изобильного здоровья'))
  assert.ok(wildMenu(h,d).includes('+'+(d.wildShape.temp+5)+' врем. хитов'))
  assert.ok(takeForm(h,d,wolf))
  assert.equal(h.temp,d.wildShape.temp+5)
  h.temp=80
  assert.ok(takeForm(h,calculate(h),wolf))
  assert.equal(h.temp,80)
})

test('a worn ring and a shield protect the wolf while the cloak, armor and other weapons stay merged',()=>{
  const h=hero([ring,cloak]),base=calculate(h)
  const noGear=hero([ring,cloak])
  assert.ok(takeForm(noGear,calculate(noGear),wolf))
  const bare=calculate(noGear)
  assert.ok(choose(h,[ring.key,'wear'],['kit:0:щит','wear'],['kit:0:копье','wear']))
  const d=calculate(h)
  assert.equal(d.ac,bare.ac+3)
  assert.equal(d.worn,false)
  assert.equal(d.shield,true)
  assert.equal(state(d,ring).active,true)
  assert.equal(state(d,cloak).active,false)
  assert.equal(d.magicGear.count,2)
  assert.deepEqual(d.attacks.map(a=>a.name),['Укус','Копьё'])
  assert.equal(d.hp,base.hp)
  assert.match(sheet(h,d),/При себе · Кольцо защиты/)
  assert.match(wildMenu(h,d),/data-form-item="items\/16058-ring-of-protection"/)
  for(const copy of [save(h),fromLss(toLss(h)).hero]){
    assert.deepEqual(copy.beastForm,h.beastForm)
    assert.equal(calculate(copy).ac,d.ac)
    tickEffects(copy,1800)
    assert.equal(calculate(copy).ac,base.ac)
    assert.ok(calculate(copy).worn)
  }
})

test('dropped gear survives a timeout, forced reversion and rest until the player returns each item',()=>{
  const h=hero([ring,cloak]),base=calculate(h)
  assert.ok(choose(h,[ring.key,'wear'],[cloak.key,'drop'],['kit:0:щит','drop']))
  assert.equal(state(calculate(h),cloak).away,'drop')
  assert.match(sheet(h,calculate(h)),/На земле · 2/)
  const f=toLss(h)
  for(const [index,copy] of [save(h),fromLss(f).hero,save(h)].entries()){
    if(index===0)tickEffects(copy,1800)
    else if(index===1)setCondition(copy,'stunned',true)
    else rest(copy,calculate(copy),true)
    let d=calculate(copy)
    assert.equal(copy.beastForm,null)
    assert.equal(d.shield,false)
    assert.equal(state(d,cloak).active,false)
    assert.equal(d.ac,base.ac-3)
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.deepEqual(copy.attunements,h.attunements)
    if(index===1){
      assert.equal(pick(copy,cloak.key),false)
      setCondition(copy,'stunned',false)
    }
    assert.equal(pick(copy,'unknown'),false)
    assert.ok(pick(copy,cloak.key))
    assert.equal(pick(copy,cloak.key),false)
    assert.equal(calculate(copy).ac,base.ac-2)
    assert.ok(pick(copy,'kit:0:щит'))
    assert.equal(calculate(copy).ac,base.ac)
    assert.deepEqual(copy.droppedGear,[])
  }
})

test('merged active boots keep ticking without granting flight, dropped boots cannot follow a later shape',()=>{
  const h=hero([boots])
  assert.ok(prepareItemEffect(h,boots.key).apply())
  assert.ok(calculate(h).flight)
  assert.ok(choose(h))
  assert.ok(!calculate(h).flight)
  tickEffects(h,7)
  assert.equal(h.magicItems[0].effectRounds,593)
  assert.ok(choose(h,[boots.key,'drop']))
  assert.ok(!calculate(h).flight)
  assert.ok(choose(h,[boots.key,'wear']))
  assert.ok(!calculate(h).flight)
  assert.ok(pick(h,boots.key))
  assert.ok(calculate(h).flight)
  assert.equal(h.magicItems[0].effectRounds,593)
})

test('two carried consumables have independent access in a partial loadout',()=>{
  for(const keep of [scroll,healing]){
    const h=hero([healing,scroll],{damage:5})
    assert.ok(changeMagicItem(h,scroll.key,'wardType',{from:'',type:'Нежить'}))
    assert.ok(choose(h,[keep.key,'wear']))
    const d=calculate(h)
    const option=potionChoices(state(d,healing),d)[0]
    assert.equal(!!preparePotion(h,healing.key,option.key),keep===healing)
    assert.equal(changeMagicItem(h,scroll.key,'readWard','Нежить'),keep===scroll)
  }
})

test('custom entries, repeated purchases, manual armor, manual attacks and untrusted choices are handled independently',()=>{
  const h=hero([],{gear:-1,noBgPack:true,loot:[3,3],extra:'<b>Нить</b>',armor:'Кожаный доспех',
    attacks:[{name:'Лук Петра',stat:1,damage:'1к8+2',trained:true,bonus:0}]})
  const d=calculate(h)
  assert.match(wildMenu(h,d),/&lt;b&gt;нить&lt;\/b&gt;/i)
  assert.ok(!choose(h,['kit:0:кинжал','unknown']))
  assert.deepEqual(h.spent,{})
  assert.ok(choose(h,['kit:0:кинжал','drop'],['kit:1:кинжал','wear'],['kit:0:кожаный доспех','wear'],['attack:0:лук петра','wear']))
  const f=calculate(h)
  assert.equal(f.worn.name,'Кожаный доспех')
  assert.ok(f.attacks.some(a=>a.name==='Лук Петра'))
  assert.equal(f.carried.filter(t=>t==='кинжал').length,1)
  h.beastForm.kept.push('__proto__',null,123,'kit:1:кинжал','kit:0:кинжал','kit:0:отсутствует')
  h.droppedGear.push({},true,'kit:0:отсутствует')
  const copy=save(h)
  assert.deepEqual(copy.droppedGear,['kit:0:кинжал'])
  assert.deepEqual(copy.beastForm.kept,['kit:1:кинжал','kit:0:кожаный доспех','attack:0:лук петра'])
  assert.ok(pick(copy,'kit:0:кинжал'))
  assert.equal(calculate(copy).carried.filter(t=>t==='кинжал').length,2)
})

test('legacy all-or-nothing shapes restore without any new fields on beastForm',()=>{
  for(const wear of [false,true]){
    const beastForm={key:wolf,left:100,wear}
    const h=hero([ring],{beastForm,droppedGear:'not an array'})
    assert.deepEqual(h.beastForm,beastForm)
    const d=calculate(h)
    assert.equal(state(d,ring).active,wear)
    assert.equal(!!d.worn,wear)
    assert.equal(!!d.shield,wear)
  }
})

test('a long inventory description keeps its placement across reloads',()=>{
  const extra='Свиток с картой '+ 'руин '.repeat(88)
  const h=hero([],{gear:-1,noBgPack:true,extra}),id='kit:0:'+extra.toLowerCase().trim()
  assert.ok(choose(h,[id,'drop']))
  assert.deepEqual(save(h).droppedGear,[id])
})
