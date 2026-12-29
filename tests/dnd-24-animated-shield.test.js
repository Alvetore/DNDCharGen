import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,equipment} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,setHitPoints} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {fromLss,toLss} from '../lss.js'
import {settingsMenu,sheet} from '../views.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const shield=items.get('Animated Shield').key
const job=id=>classes.findIndex(c=>c.id===id)
const gear=name=>equipment.findIndex(e=>e.name===name)
const make=opts=>readHero({...createHero(),race:3,bg:11,level:5,job:job('fighter'),gear:-1,noBgPack:true,
  armor:'none',shield:'yes',mode:'manual',scores:[16,14,13,12,10,8],...opts})
function equip(h,name='Animated Shield'){
  const e=items.get(name)
  for(const action of ['take','equip',...(e.attune?['attune']:[])])
    assert.ok(changeMagicItem(h,e.key,action),name+' '+action)
  return e.key
}
const record=(h,key=shield)=>h.magicItems.find(m=>m.key===key)
const state=(h,key=shield)=>calculate(h).magicGear.items.find(m=>m.id===key)
const animate=(h,mode)=>assert.ok(prepareItemEffect(h,shield,false,{mode})?.apply())
const save=h=>fromLss(JSON.parse(JSON.stringify(toLss(h)))).hero

test('Animated Shield needs a held and attuned shield, keeps armor and changes grip without granting more AC',()=>{
  const h=make({armor:'Латный доспех',shield:'no',style:'Сражение без оружия',loot:[gear('Длинный лук')]})
  equip(h,'Wraps of Unarmed Power, +1')
  const base=calculate(h).ac
  equip(h)
  assert.equal(prepareItemEffect(h,shield),undefined)
  assert.ok(changeMagicItem(h,shield,'holdShield'))
  assert.equal(calculate(h).ac,base+2)
  const strike=()=>calculate(h).attacks.find(a=>a.unarmed)
  assert.match(strike().damage,/^1к6/)
  const stale=prepareItemEffect(h,shield)
  assert.ok(changeMagicItem(h,shield,'attune'))
  assert.ok(!stale.apply())
  assert.equal(prepareItemEffect(h,shield),undefined)
  assert.ok(changeMagicItem(h,shield,'attune'))
  animate(h)
  assert.equal(prepareItemEffect(h,shield),undefined)
  assert.equal(calculate(h).ac,base+2)
  assert.match(strike().damage,/^1к8/)
  assert.match(sheet(h,calculate(h)),/Живой щит парит · обе руки доступны/)
  h.choices.unarmedHand='held'
  assert.match(strike().damage,/^1к6/)
  tickEffects(h,9)
  assert.equal(state(h).activation.left,1)
  animate(h,'shieldDrop')
  animate(h,'shieldCatch')
  assert.equal(state(h).activation.left,1)
  tickEffects(h)
  assert.ok(!calculate(h).magicGear.animatedShield)
  assert.equal(calculate(h).ac,base+2)
  assert.ok(record(h).equipped)
})

test('only the airborne shield protects its wearer, independently of inventory order or training',()=>{
  for(const first of [true,false]){
    const h=make(),base=calculate(h).ac
    if(first)equip(h)
    equip(h,'Shield, +2')
    equip(h,'Sentinel Shield')
    if(!first)equip(h)
    assert.equal(calculate(h).ac,base+2)
    animate(h)
    assert.equal(calculate(h).ac,base)
    assert.ok(!calculate(h).magicGear.sentinel)
    assert.ok(prepareItemEffect(h,shield,true).apply())
    assert.ok(!calculate(h).magicGear.animatedShield)
  }
  const h=make({job:job('wizard'),shield:'no'}),base=calculate(h).ac
  equip(h)
  assert.ok(changeMagicItem(h,shield,'holdShield'))
  animate(h)
  assert.equal(calculate(h).ac,base)
  assert.ok(!calculate(h).free)
})

test('airborne shield allows two-handed Serpent Style but does not restore unarmored defenses',()=>{
  const monk=job('monk')
  const h=make({job:monk,subclass:classes[monk].sub.findIndex(s=>s.name==='Воин змеи'),
    choices:{serpentGrip:'two'},loot:[gear('Трезубец')]})
  const trident=()=>calculate(h).attacks.find(a=>a.name==='Трезубец')
  equip(h)
  assert.equal(trident().mastered,false)
  animate(h)
  assert.equal(trident().mastered,true)
  assert.match(trident().properties,/Досягаемость/)
  assert.ok(!calculate(h).free)
  tickEffects(h,10)
  assert.equal(trident().mastered,false)
})

test('busy hands persist through LSS, dropping the shield ends its AC benefit and keeps the attuned item',()=>{
  for(const end of ['manual','timeout','incapacitated','paralyzed','stunned','petrified','unconscious','zero','dead','unattune']){
    const h=make(),base=calculate(h).ac
    equip(h)
    animate(h)
    tickEffects(h,3)
    animate(h,'shieldDrop')
    const saved=save(h)
    assert.equal(record(saved).shieldDrop,true)
    assert.equal(record(saved).effectRounds,7)
    if(end==='manual')assert.match(prepareItemEffect(saved,shield,true).apply(),/на земле/)
    else if(end==='timeout')tickEffects(saved,7)
    else if(end==='zero')setHitPoints(saved,calculate(saved),0)
    else if(end==='dead')saved.exhaustion=6
    else if(end==='unattune')assert.ok(changeMagicItem(saved,shield,'attune'))
    else saved.conditions=[end]
    const d=calculate(saved)
    assert.ok(!d.magicGear.animatedShield,end)
    assert.equal(d.ac,base-2,end)
    assert.equal(saved.shield,'no',end)
    assert.equal(record(saved).equipped,false,end)
    assert.equal(record(saved).effectRounds,undefined)
    assert.equal(record(saved).shieldDrop,undefined)
    assert.equal(state(saved).attuned,end!=='unattune')
  }
})

test('Shield of Expression needs a worn shield and an available bonus action, preserves custom expressions safely',()=>{
  const h=make({shield:'no'}),key=equip(h,'Shield of Expression')
  const change=face=>changeMagicItem(h,key,'configureItem',[face])
  assert.equal(change('Гнев'),false)
  assert.ok(!state(h,key).details)
  assert.ok(changeMagicItem(h,key,'holdShield'))
  assert.ok(change('Лёгкая <улыбка>'))
  assert.match(settingsMenu(state(h,key)),/Лёгкая &lt;улыбка&gt;/)
  assert.equal(change('x'.repeat(181)),false)
  h.conditions=['stunned']
  assert.equal(change('Смех'),false)
  h.conditions=[]
  const saved=save(h)
  assert.deepEqual(record(saved,key).settings,['Лёгкая <улыбка>'])
  assert.match(sheet(saved,calculate(saved)),/Выражение лица · Лёгкая &lt;улыбка&gt;/)
  assert.ok(changeMagicItem(h,key,'equip'))
  assert.equal(change('Смех'),false)
})

test('Cast-Off Armor removes every armor category with Magic and preserves loot, shield and the cosmetic pieces',()=>{
  for(const armor of ['Кожаный доспех','Кольчужная рубаха','Латный доспех']){
    const h=make({armor:'auto',loot:[gear(armor)]}),base=calculate(h).ac
    const key=equip(h,'Cast-Off Armor'),clean=equip(h,'Armor of Gleaming'),smoke=equip(h,'Smoldering Armor')
    assert.equal(calculate(h).ac,base)
    assert.match(state(h,clean).effect,/Никогда не пачкается/)
    assert.match(state(h,smoke).effect,/дыма без запаха/)
    assert.match(sheet(h,calculate(h)),/Сбросить доспех · Магия/)
    assert.equal(changeMagicItem(h,clean,'castOffArmor'),false)
    h.conditions=['paralyzed']
    assert.equal(changeMagicItem(h,key,'castOffArmor'),false)
    h.conditions=[]
    assert.ok(changeMagicItem(h,key,'castOffArmor'))
    assert.equal(changeMagicItem(h,key,'castOffArmor'),false)
    const saved=save(h),d=calculate(saved)
    assert.equal(saved.armor,'none')
    assert.ok(!d.worn&&d.shield)
    assert.deepEqual(saved.loot,[gear(armor)])
    assert.equal(record(saved,key).equipped,false)
    assert.equal(d.ac,10+d.mods[1]+2)
    assert.match(state(saved,clean).effect,/Выберите доспех/)
    assert.match(state(saved,smoke).effect,/Выберите доспех/)
  }
})
