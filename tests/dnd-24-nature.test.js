import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells} from '../catalog.js'
import {calculate,castingOptions,castSpell,changeHitPoints,createHero,readHero,rest,setCondition} from '../rules.js'
import {canCastInForm,exchangeWild,takeForm,wildExchanges} from '../dnd-forms.js'
import {changeCompanion} from '../dnd-companions.js'
import {summonPreset,summonStats,saveSummon} from '../dnd-summons.js'
import {tickEffects} from '../dnd-effects.js'
import {fromLss,toLss} from '../lss.js'
import {sheet,wildMenu} from '../views.js'

const make=(name,level,extra={})=>{
  const job=classes.findIndex(c=>c.sub.some(s=>s.name===name))
  const subclass=classes[job].sub.findIndex(s=>s.name===name)
  return readHero({...createHero(),race:3,bg:11,level,job,subclass,...extra})
}
const moon='Круг луны',land='Круг земли',master='Повелитель зверей',smith='Боевой кузнец'
const pool=h=>calculate(h).resources.find(r=>r.action==='shape')
const change=(h,id,op,value,roll)=>changeCompanion(h,calculate(h),id,op,value,roll)
const wolf='bestiary/21631-wolf'
const transform=h=>takeForm(h,calculate(h),wolf)
const exchange=(h,key)=>exchangeWild(h,calculate(h),key)
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))

test('known forms respect level, CR, flight, duplicate and untrusted choices',()=>{
  assert.equal(calculate(make(land,1)).wildShape,undefined)
  for(const [name,l,n,max] of [[land,2,4,.25],[land,4,6,.5],[land,8,8,1],[moon,3,4,1],[moon,7,6,2],[moon,18,8,6]]){
    const h=make(name,l,{choices:{beast0:'not-a-beast',beast1:wolf,beast2:wolf}})
    const {known,options}=calculate(h).wildShape
    assert.equal(new Set(known).size,n)
    assert.equal(known[1].key,wolf)
    assert.equal(Math.max(...options.map(f=>f.cr)),max)
    assert.equal(options.some(f=>f.fly),l>=8)
    assert.ok(!options.some(f=>f.entry.en.startsWith('Swarm of ')))
    assert.ok(!takeForm(h,calculate(h),options.find(f=>!known.includes(f)).key))
    assert.equal(h.beastForm,null)
  }
  const h=make(moon,20),wild=calculate(h).wildShape
  for(const form of wild.options){
    h.choices.beast0=form.key
    h.beastForm={key:form.key,left:9000,wear:false}
    const d=calculate(h)
    assert.equal(d.wildShape.active,form)
    assert.equal(h.beastForm.left,6000)
    assert.ok([d.ac,d.speed,d.initiative,...d.saves,...d.scores,...d.attacks.map(a=>a.attack)].every(Number.isFinite),form.key)
    if(form.entry.en!=='Seahorse')assert.ok(d.attacks.length,form.key)
  }
})

test('Moon druid keeps hit points and concentration, uses beast attacks, and exports normal LSS scores',()=>{
  const h=make(moon,6,{damage:5}),base=calculate(h)
  assert.ok(castSpell(h,'job||10232-moonbeam','slot1'))
  const focus=structuredClone(h.focus)
  assert.ok(transform(h))
  const d=calculate(h)
  assert.deepEqual(h.focus,focus)
  assert.deepEqual(d.scores,[14,15,12,...base.scores.slice(3)])
  assert.deepEqual([h.damage,h.temp,d.hp,d.ac,d.speed,d.saves[2]],[5,18,base.hp,13+d.mods[4],40,1+d.mods[4]])
  assert.deepEqual(d.attacks.map(a=>[a.name,a.attack,a.damage]),[['Укус',4,'1к6+2']])
  assert.ok(d.skillBonus.Восприятие>=5)
  assert.equal(d.worn,false)
  assert.match(sheet(h,d),/Снаряжение слилось/)
  assert.equal(castingOptions(h,d,'job||10270-cure-wounds').options[0].method,'slot0')
  assert.match(castingOptions(h,d,'wildCompanion||10508-find-familiar').reason,/Диком облике/)
  tickEffects(h)
  const file=toLss(h),data=JSON.parse(file.data)
  assert.deepEqual(['str','dex','con'].map(k=>data.stats[k].score),base.scores.slice(0,3))
  assert.ok(!data.weaponsList.some(w=>w.name?.value==='Укус'))
  const copy=fromLss(file).hero
  assert.deepEqual(copy.beastForm,{key:wolf,left:1799,wear:false})
  assert.equal(calculate(copy).ac,d.ac)
  tickEffects(copy,1799)
  assert.equal(copy.beastForm,null)
  assert.deepEqual(calculate(copy).scores,base.scores)
  assert.equal(copy.damage,5)
  delete file.forge24
  const plain=fromLss(file).hero
  assert.deepEqual(calculate(plain).scores,base.scores)
  assert.equal(plain.beastForm,null)
})

test('shape breaks on incapacitation or zero HP, not on loss of temporary HP',()=>{
  const h=make(land,3,{temp:9})
  assert.ok(takeForm(h,calculate(h),wolf,true))
  assert.ok(calculate(h).worn)
  assert.equal(h.temp,9)
  changeHitPoints(h,calculate(h),-10)
  assert.equal(h.damage,1)
  assert.ok(calculate(h).wildShape.active)
  setCondition(h,'stunned',true)
  assert.equal(calculate(h).wildShape.active,undefined)
  assert.ok(!transform(h))
  setCondition(h,'stunned',false)
  assert.ok(transform(h))
  assert.equal(h.temp,3)
  const d=calculate(h)
  changeHitPoints(h,d,-d.hp-3)
  assert.equal(calculate(h).wildShape.active,undefined)
  assert.equal(h.damage,d.hp)
})

test('Beast Spells, duration and the common pool depend on druid levels only',()=>{
  const spell=en=>spells.find(s=>s.en===en)
  for(const level of [17,18]){
    const h=make(land,20,{path:Array(20-level).fill('fighter')})
    assert.ok(transform(h))
    const {wildShape}=calculate(h)
    assert.equal(wildShape.level,level)
    assert.equal(h.beastForm.left,Math.floor(level/2)*600)
    assert.equal(canCastInForm(wildShape,spell('Polymorph')),level>=18)
    assert.equal(canCastInForm(wildShape,spell('Revivify')),false)
  }
  const h=make(land,5),token='wildCompanion||10508-find-familiar'
  assert.ok(!castingOptions(h,calculate(h),token).options.some(o=>o.method==='ritual'))
  assert.ok(castSpell(h,token,pool(h).key))
  const key=calculate(h).wildShape.known.find(f=>f.entry.en==='Rat').key
  assert.ok(saveSummon(h,calculate(h),{...summonPreset(key),key,spell:'10508-find-familiar',level:1,wildCompanion:true}))
  assert.equal(summonStats(calculate(h),h.summons[0]).type,'Фея')
  assert.ok(transform(h))
  assert.equal(pool(h).left,0)
  assert.ok(!transform(h))
  rest(h,calculate(h),false)
  assert.equal(pool(h).left,1)
  assert.equal(h.summons.length,1)
  rest(h,calculate(h),true)
  assert.equal(pool(h).left,2)
  assert.equal(h.beastForm,null)
  assert.equal(h.summons.length,0)
})

test('Wild Resurgence and Archdruid spend exactly the chosen resource and persist independently until long rest',()=>{
  const low=make(moon,4)
  assert.deepEqual(wildExchanges(low,calculate(low)),[])
  const h=make(moon,5)
  assert.ok(!exchange(h,'slot0'))
  assert.ok(exchange(h,'create1'))
  assert.equal(calculate(h).magic.slots[0],5)
  assert.ok(!exchange(h,'create1'))
  assert.ok(transform(h))
  assert.equal(pool(h).left,0)
  assert.match(wildMenu(h,calculate(h)),/Вернуть 1 применение/)
  assert.ok(exchange(h,'slot1'))
  assert.ok(!exchange(h,'slot1'))
  assert.equal(pool(h).left,1)
  assert.equal(calculate(h).magic.slotPools[1].left,2)
  const elder=make(moon,20)
  assert.ok(!exchange(elder,'create7'))
  assert.ok(exchange(elder,'create6'))
  assert.equal(pool(elder).left,1)
  assert.ok(!exchange(elder,'create2'))
  assert.ok(exchange(elder,'create1'))
  const copy=fromLss(toLss(elder)).hero
  rest(copy,calculate(copy),false)
  assert.equal(calculate(copy).magic.slots[5],3)
  assert.ok(!exchange(copy,'create1'))
  rest(copy,calculate(copy),true)
  assert.deepEqual(copy.wildSlots,[])
  assert.equal(calculate(copy).magic.slots[5],2)
  assert.deepEqual(reload({...copy,wildSlots:[1,1,8,4,0,9]}).wildSlots,[1,8])
})

test('ordinary Beast Master has three forms, and a multiclass tracks both companions separately',()=>{
  const sub=classes.find(c=>c.id==='artificer').sub.findIndex(s=>s.name===smith)
  const h=make(master,12,{path:Array(3).fill('artificer'),choices:{sub_artificer:sub}})
  const d=calculate(h)
  assert.deepEqual(d.companions.map(c=>[c.id,c.hp,c.ac]),[['ranger',50,13+d.mods[4]],['artificer',20,12+d.mods[3]]])
  for(const [form,hp,dark,die] of [['land',50,60,8],['sea',50,90,6],['sky',40,60,4]]){
    assert.ok(change(h,'ranger','form',form))
    const c=calculate(h).companions[0]
    assert.deepEqual([c.hp,c.dark,c.damage],[hp,dark,'1к'+die+'+'+(d.mods[4]+(form==='sky'?3:2))])
    assert.equal(c.checks[4],d.pb+2)
  }
  assert.ok(!change(h,'artificer','form','sea'))
  assert.ok(!change(h,'ranger','form','__proto__'))
  assert.ok(change(h,'ranger','name','<Туман>'))
  assert.ok(change(h,'ranger','damage',8))
  assert.ok(change(h,'artificer','damage',1))
  const copy=fromLss(toLss(h)).hero
  assert.deepEqual(calculate(copy).companions.map(c=>c.current),[32,19])
  assert.match(sheet(copy,calculate(copy)),/&lt;Туман&gt;/)
  assert.equal(copy.damage,0)
  rest(copy,calculate(copy),true)
  assert.deepEqual(calculate(copy).companions.map(c=>c.current),[40,20])
})

test('steel defender repairs, death and revival never change the hero’s hit points',()=>{
  const h=make(smith,5),id='artificer'
  const pet=()=>calculate(h).companions[0]
  assert.equal(pet().hp,30)
  assert.ok(change(h,id,'damage',29))
  for(let i=0;i<3;i++)assert.ok(change(h,id,'repair',null,()=>1))
  assert.equal(pet().current,1+3*(2+pet().mod))
  assert.ok(!change(h,id,'repair',null,()=>1))
  assert.ok(change(h,id,'damage',99))
  rest(h,calculate(h),true)
  assert.equal(pet().current,0)
  assert.equal(pet().repairs,3)
  assert.ok(!change(h,id,'heal',1))
  assert.ok(!change(h,id,'revive','slot8'))
  assert.ok(change(h,id,'revive','slot0'))
  assert.equal(h.spent.slot0,1)
  assert.equal(pet().current,30)
  assert.ok(!change(h,id,'revive','slot0'))
  assert.equal(h.damage,0)
})
