import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {effects14,advance14,applySpell14,breakInvisibility14,duration14} from '../dnd-14-effects.js'
import {spellById14,cast14} from '../dnd-14-magic.js'
import {sheet,castMenu14,spellHit14,nextBeam14} from '../dnd-14-views.js'
import {d20Test,changeHitPoints,resolveFocus} from '../rules.js'
import {damageAfter} from '../dnd-effects.js'
import {extraDamage} from '../dnd-session.js'
import {readNative,toLss,importFile} from '../lss.js'
import {focusCheck} from '../views.js'

const spell=id=>spellById14.get(id)
const wizard=(...list)=>({...create14(),name:'Дара',level:11,path:Array(11).fill('wizard'),
  picks:{wizard_book:list,wizard_prepared:list}})
const cast=(h,id,self=true)=>cast14(h,calculate14(h),'wizard',id,'slot'+spell(id).level,{self})
const effect=(h,id,options={},level=spell(id).level)=>applySpell14(h,spell(id),level,options)
const roll=(d,kind,i)=>d20Test(d,kind,i,sides=>sides===20?10:3)

test('every PHB and XGE concentration spell has a duration, with 2014 upcast exceptions',()=>{
  for(const s of spellById14.values())if(s.concentration||effects14.has(s.id))
    assert.ok(duration14(s,s.level)>0,s.id)
  for(const [id,level,rounds] of [['hex',2,600],['hex',3,4800],['hunters-mark',5,14400],
    ['bestow-curse',4,100],['bestow-curse',5,0],['major-image',6,0],['dominate-person',8,4800],
    ['dominate-monster',9,4800],['tsunami',8,6]]){
    assert.equal(duration14(spell(id),level),rounds,id)
  }
  const h=wizard('haste','major-image')
  assert.ok(cast(h,'haste'))
  assert.ok(cast14(h,calculate14(h),'wizard','major-image','slot6'))
  assert.equal(h.focus.id,'haste')
})

test('beneficial spells distinguish an ally from self while keeping costs and concentration',()=>{
  const h=wizard('haste','longstrider','shield','mage-armor')
  const base=calculate14(h)
  assert.match(castMenu14(h,base,'wizard','haste'),/name="self14"/)
  assert.doesNotMatch(castMenu14(h,base,'wizard','shield'),/name="self14"/)
  assert.ok(cast(h,'haste',false))
  assert.equal(h.focus.self,false)
  assert.equal(h.spent.slot3,1)
  assert.equal(calculate14(h).speed,base.speed)
  assert.match(sheet(h,calculate14(h)),/Другая цель/)
  assert.ok(cast(h,'longstrider',false))
  assert.deepEqual(h.ongoing,[])
  assert.ok(cast(h,'haste'))
  assert.ok(cast(h,'longstrider'))
  assert.ok(cast(h,'mage-armor'))
  assert.ok(cast(h,'shield'))
  const d=calculate14(h)
  assert.equal(d.ac,13+d.mods[1]+2+5)
  assert.equal(d.speed,(base.speed+10)*2)
  assert.equal(roll(d,'saveRoll',1).rolls.length,2)
  advance14(h,1)
  assert.equal(calculate14(h).ac,d.ac-5)
  assert.equal(h.focus.left,9)
  advance14(h,9)
  assert.equal(h.focus,null)
  assert.equal(calculate14(h).speed,base.speed+10)
  rest14(h,calculate14(h),false)
  assert.equal(h.ongoing.length,1)
  assert.equal(h.ongoing[0].left,4190)
  rest14(h,calculate14(h),true)
  assert.equal(calculate14(h).ac,base.ac)
  assert.deepEqual(h.ongoing,[])
})

test('recasting refreshes one effect, wearing armor ends mage armor, barkskin sets a floor',()=>{
  const h=wizard('mage-armor','longstrider')
  assert.ok(cast(h,'mage-armor'))
  advance14(h,250)
  assert.ok(cast(h,'mage-armor'))
  assert.equal(h.ongoing.length,1)
  assert.equal(h.ongoing[0].left,4800)
  h.bag={'leather-armor':1}
  h.armor='leather-armor'
  const worn=calculate14(h)
  assert.ok(worn.worn)
  assert.deepEqual(h.ongoing,[])
  h.armor='none'
  effect(h,'barkskin')
  assert.equal(calculate14(h).ac,16)
  effect(h,'shield')
  assert.equal(calculate14(h).ac,Math.max(16,15+calculate14(h).mods[1]))
})

test('bless affects attacks and saves including concentration but not ordinary checks',()=>{
  const h=create14(),base=calculate14(h)
  effect(h,'bless')
  const d=calculate14(h)
  for(const kind of ['attack','saveRoll','concentration','test'])
    assert.equal(roll(d,kind,0).total-roll(base,kind,0).total,kind==='test'?0:3,kind)
  assert.ok(changeHitPoints(h,d,-2))
  assert.equal(h.focus.checks[0],10)
  assert.ok(resolveFocus(h,'roll',n=>n===20?8:4,d).success)
  assert.equal(h.focus.checks.length,0)
  changeHitPoints(h,d,-1)
  assert.equal(resolveFocus(h,'fail',undefined,d).success,false)
  assert.equal(calculate14(h).effects.bless,undefined)
})

test('2014 concentration can exceed DC 30 and its reminder agrees with the actual check',()=>{
  const h=wizard('haste')
  h.temp=80
  assert.ok(cast(h,'haste'))
  changeHitPoints(h,calculate14(h),-71)
  assert.equal(h.focus.checks[0],35)
  assert.match(focusCheck(h),/Ускорение · Сл 35/)
  assert.doesNotMatch(focusCheck(h),/максимум 30/)
})

test('chosen ability and elemental resistance survive reload and cannot leak across effects',()=>{
  const h=create14(),base=calculate14(h)
  effect(h,'enhance-ability',{choice:'Мудрость'})
  let d=calculate14(read14(h))
  assert.equal(roll(d,'skill','Восприятие').rolls.length,2)
  assert.equal(roll(d,'saveRoll',4).rolls.length,1)
  assert.deepEqual(d.passive,base.passive.map((n,i)=>n+(i<2?5:0)))
  effect(h,'protection-from-energy',{choice:'Огонь'})
  effect(h,'fire-shield',{choice:'Холод'})
  effect(h,'protection-from-poison')
  d=calculate14(read14(h))
  assert.deepEqual(d.passive,base.passive)
  for(const type of ['Огонь','Холод','Яд'])assert.equal(damageAfter(d,9,type),4)
  assert.equal(damageAfter(d,9,'Кислота'),9)
  effect(h,'pass-without-trace')
  d=calculate14(h)
  assert.equal(damageAfter(d,9,'Огонь'),9)
  assert.equal(d.skillBonus['Скрытность'],base.skillBonus['Скрытность']+10)
  effect(h,'darkvision')
  assert.equal(calculate14(h).dark,60)
})

test('weapon effects, ordinary and greater invisibility use separate 2014 flags',()=>{
  const h=create14()
  effect(h,'enlarge-reduce',{choice:'Уменьшение'})
  let d=calculate14(h)
  assert.equal(extraDamage(d,d.attacks[0])[0][2],-1)
  assert.deepEqual(extraDamage(d,d.attacks.at(-1)),[])
  assert.deepEqual(roll(d,'test',0).notes,['Помеха'])
  for(const id of ['divine-favor','crusaders-mantle']){
    effect(h,id)
    d=calculate14(h)
    assert.equal(extraDamage(d,d.attacks[0])[0][1],4)
    assert.deepEqual(extraDamage(d,{spell:true}),[])
  }
  effect(h,'invisibility')
  assert.equal(roll(calculate14(h),'attack',0).rolls.length,2)
  effect(h,'shield')
  assert.equal(h.focus,null)
  effect(h,'greater-invisibility')
  effect(h,'shield')
  d=calculate14(h)
  assert.equal(d.effects.invisible,undefined)
  assert.equal(roll(d,'attack',0).rolls.length,2)
})

test('Focused Conjuration protects only conjuration spells from damage, starting at wizard 10',()=>{
  const h=wizard('conjure-elemental','haste')
  h.subclasses.wizard=2
  for(const [level,id,protectedSpell] of [[9,'conjure-elemental',false],[10,'conjure-elemental',true],[10,'haste',false]]){
    h.level=level
    h.path=Array(level).fill('wizard')
    assert.ok(cast(h,id))
    const d=calculate14(h)
    assert.equal(d.sub.id,'conjuration')
    changeHitPoints(h,d,-1)
    assert.deepEqual(h.focus.checks,protectedSpell?[]:[10])
  }
  effect(h,'conjure-elemental')
  const d=calculate14(h)
  changeHitPoints(h,d,-d.hp)
  assert.equal(h.focus,null)
})

test('one target breaking Invisibility can leave allies invisible and checks pending',()=>{
  const h=wizard('invisibility','shield')
  assert.match(castMenu14(h,calculate14(h),'wizard','invisibility'),/name="allies14"/)
  assert.equal(cast14(h,calculate14(h),'wizard','invisibility','slot2',{self:true,allies:true}),false)
  assert.equal(h.spent.slot2,undefined)
  assert.ok(cast14(h,calculate14(h),'wizard','invisibility','slot3',{self:true,allies:true}))
  advance14(h,5)
  changeHitPoints(h,calculate14(h),-1)
  const copy=read14(h)
  breakInvisibility14(copy)
  assert.ok(cast(h,'shield'))
  for(const hero of [copy,h]){
    assert.deepEqual(hero.focus,{id:'invisibility',self:false,checks:[10],left:595,level:3})
    assert.equal(calculate14(hero).conditions.has('invisible'),false)
  }
  effect(h,'invisibility',{allies:true},2)
  breakInvisibility14(h)
  assert.equal(h.focus,null)
})

test('pending concentration and timed bonuses persist in native and embedded LSS data',()=>{
  const h=wizard('haste','shield','mage-armor')
  assert.ok(cast(h,'haste'))
  assert.ok(cast(h,'mage-armor'))
  advance14(h,3)
  assert.ok(cast(h,'shield'))
  changeHitPoints(h,calculate14(h),-4)
  for(const loaded of [readNative(h),importFile(JSON.stringify(toLss(h))).hero]){
    assert.deepEqual(loaded.focus,h.focus)
    assert.deepEqual(loaded.ongoing,h.ongoing)
    assert.equal(loaded.acBonus,0)
    const d=calculate14(loaded)
    assert.match(sheet(loaded,d),/Спасбросок · Сл 10/)
    const print=sheet(loaded,d,true)
    assert.match(print,/7 раунд/)
    assert.doesNotMatch(print,/data-action="(?:time14|endEffect14|endFocus)"/)
  }
})

test('old saves keep pending checks but never infer self or start a fresh timer',()=>{
  const old=wizard('haste')
  delete old.ongoing
  old.focus={id:'haste',checks:[16]}
  const h=read14(old)
  advance14(h,10)
  assert.deepEqual(h.focus,old.focus)
  assert.deepEqual(h.ongoing,[])
  assert.equal(calculate14(h).effects.haste,undefined)
  const bad=read14({...h,focus:{id:'haste',checks:[],level:1,left:10,self:true},
    ongoing:[null,{id:'__proto__',level:1,left:12},{id:'haste',level:3,left:5},
      {id:'shield',left:99,level:1},{id:'shield',left:99,level:1},{id:'shield-of-faith',left:1,level:1}]})
  assert.equal(bad.focus,null)
  assert.deepEqual(bad.ongoing,[{id:'shield',level:1,left:1,self:true}])
})

test('critical spell attacks double hit dice only, preserve spell level and offer Hex separately',()=>{
  const h=wizard('scorching-ray','melfs-acid-arrow')
  effect(h,'hex')
  const d=calculate14(h),source=d.magic.sources[0]
  const hit=spellHit14(h,d,{source,spell:spell('melfs-acid-arrow'),level:4},true)
  assert.match(hit,/12к4/)
  assert.match(hit,/Сглаз · 2к6/)
  assert.match(hit,/wizard\|melfs-acid-arrow\|4\|0/)
  assert.doesNotMatch(hit,/wizard\|melfs-acid-arrow\|4\|1/)
  assert.match(castMenu14(h,d,'wizard','scorching-ray',5),/data-action="spellAttack14"[^>]+wizard\|scorching-ray\|5/)
  h.focus=null
  assert.doesNotMatch(spellHit14(h,d,{source,spell:spell('scorching-ray'),level:5},false),/Сглаз/)
})

test('individual rays preserve their index through a critical hit and stop after the final attack',()=>{
  const h=wizard('scorching-ray'),d=calculate14(h),source=d.magic.sources[0]
  const s=spell('scorching-ray')
  const hit=spellHit14(h,d,{source,spell:s,level:5,beam:5},true)
  assert.match(hit,/data-beam="5"/)
  assert.match(hit,/4к6/)
  const next=nextBeam14(source,s,5,5,6)
  assert.match(next,/Следующий луч · 6\/6/)
  assert.match(next,/data-beam="6"/)
  assert.match(next,/wizard\|scorching-ray\|5/)
  assert.equal(nextBeam14(source,s,5,6,6),'')
  assert.equal(nextBeam14(source,spell('eldritch-blast'),0,1,1),'')
})
