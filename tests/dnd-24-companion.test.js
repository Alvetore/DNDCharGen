import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {wowJobs,wowSpells} from '../dnd-career.js'
import {createHero,readHero,calculate,castingOptions,castSpell,useClassPower,rest} from '../rules.js'
import {applyCast,stopFocus,timedSpell,tickSession} from '../dnd-session.js'
import {tickEffects} from '../dnd-effects.js'
import {summonSpells,spiritPreset,saveSummon,changeSummonHP,summonStats} from '../dnd-summons.js'
import {castMenu,summonEditor,summonMenu,sheet,article} from '../views.js'
import {fromLss,toLss} from '../lss.js'

const sorcerer=classes.findIndex(c=>c.id==='sorcerer')
const draconic=classes[sorcerer].sub.findIndex(s=>s.name==='Драконье чародейство')
const evoker=wowJobs.findIndex(c=>c.evoker)
const make=(level,wow=false,extra={})=>readHero({...createHero(),wow,wowJob:wow,wowRace:false,race:3,bg:11,
  level,job:wow?evoker:sorcerer,subclass:wow?2:draconic,...extra})
const dragon='10662-summon-dragon'
const token='job||'+dragon
const spell=en=>spells.find(s=>s.en===en)
const cast=h=>castingOptions(h,calculate(h),token)
const left=(h,key)=>calculate(h).resources.find(r=>r.key===key)?.left
function saveDragon(h,level,minuteDragon){
  const d=calculate(h)
  const row={...spiritPreset(d,dragon,'Дракон',level,'job'),spell:dragon,spiritForm:'Дракон',level,minuteDragon,bound:true}
  assert.ok(saveSummon(h,d,row))
  return h.summons.at(-1)
}

for(const wow of [false,true]){
  const name=wow?'Evoker':'Draconic Sorcerer'
  test(name+' receives exactly one free Dragon Companion per long rest even with spent spell slots',()=>{
    const h=make(18,wow)
    const early=make(17,wow)
    assert.ok(!cast(early).dragonCompanion)
    assert.equal(castSpell(early,token,'slot4',{minuteDragon:true}),null)
    assert.equal(left(early,'slot4'),2)
    const choice=cast(h)
    assert.ok(choice.dragonCompanion)
    assert.match(castMenu(choice),/без материального компонента/)
    assert.match(castMenu(choice),/1 минута · без концентрации/)
    for(const slot of calculate(h).magic.slotPools)h.spent[slot.key]=slot.max
    assert.deepEqual(cast(h).options.map(o=>o.method),['free10662'])
    assert.match(castSpell(h,token,'free10662'),/Дракон-спутник/)
    assert.equal(h.focus.left,600)
    assert.equal(h.focus.level,5)
    assert.equal(castSpell(h,token,'free10662'),null)
    assert.equal(left(readHero(h),'free10662'),0)
    assert.equal(left(fromLss(toLss(h)).hero,'free10662'),0)
    rest(h,calculate(h),false)
    assert.equal(left(h,'free10662'),0)
    rest(h,calculate(h),true)
    assert.equal(left(h,'free10662'),1)
  })

  test(name+' keeps a concentrating dragon and a one-minute dragon independent, including reload and expiry',()=>{
    const h=make(18,wow)
    assert.ok(castSpell(h,token,'slot5'))
    assert.ok(saveDragon(h,6,false).bound)
    const focus=structuredClone(h.focus)
    assert.equal(focus.level,6)
    assert.match(castMenu(cast(h),h.focus),/value="minute" selected/)
    assert.match(castSpell(h,token,'free10662',{minuteDragon:true}),/без концентрации/)
    assert.deepEqual(h.focus,focus)
    const row=saveDragon(h,5,true)
    assert.ok(!row.bound)
    assert.equal(row.left,10)
    assert.equal(row.hp,50)
    assert.match(summonMenu(h,calculate(h)),/без концентрации · осталось раундов 10/)
    assert.doesNotMatch(summonEditor(h,calculate(h),1),/name="bound"/)
    tickSession(h,4)
    const copy=readHero(JSON.parse(JSON.stringify(h)))
    assert.equal(copy.summons[1].left,6)
    assert.ok(saveSummon(copy,calculate(copy),{...copy.summons[1],name:'Страж'},1))
    assert.equal(copy.summons[1].left,6)
    stopFocus(copy)
    assert.deepEqual(copy.summons.map(s=>s.name),['Страж'])
    tickSession(copy,6)
    assert.deepEqual(copy.summons,[])
    tickSession(h,6)
    assert.equal(h.summons.length,1)
    assert.equal(h.focus.left,590)
    assert.ok(castSpell(h,token,'slot4',{minuteDragon:true}))
    saveDragon(h,5,true)
    assert.ok(changeSummonHP(h,calculate(h),1,-50))
    assert.equal(h.summons.length,1)
    assert.ok(h.summons[0].bound)
  })

  test(name+' grows and dismisses wings, restores the use for three points and tracks flying speed separately',()=>{
    const h=make(14,wow),walk=calculate(h).speed
    assert.equal(left(make(13,wow),'dragonWings'),undefined)
    assert.equal(useClassPower(h,'restoreWings'),null)
    assert.ok(useClassPower(h,'dragonWings'))
    assert.equal(calculate(h).flight,60)
    assert.equal(calculate(h).speed,walk)
    assert.match(sheet(h,calculate(h)),/Полёт<\/strong> 60 фт./)
    tickEffects(h,5)
    assert.equal(readHero(h).effects.dragonWings,595)
    assert.ok(useClassPower(h,'dismissWings'))
    assert.equal(calculate(h).flight,undefined)
    assert.equal(useClassPower(h,'dragonWings'),null)
    assert.ok(useClassPower(h,'restoreWings'))
    const points=calculate(h).resources.find(r=>r.action==='points')
    assert.equal(points.left,11)
    assert.ok(useClassPower(h,'dragonWings'))
    tickEffects(h,600)
    h.spent[points.key]=12
    assert.equal(useClassPower(h,'restoreWings'),null)
    assert.equal(left(h,points.key),2)
    assert.equal(calculate(h).flight,undefined)
    rest(h,calculate(h),true)
    assert.equal(left(h,'dragonWings'),1)
  })
}

test('only actual Draconic Sorcerer levels qualify, including when secondary',()=>{
  const fighter=classes.findIndex(c=>c.id==='fighter')
  const h=make(20,false,{job:fighter,path:['fighter',...Array(18).fill('sorcerer')],choices:{sub_sorcerer:draconic}})
  assert.ok(castingOptions(h,calculate(h),'sorcerer_job||'+dragon).dragonCompanion)
  h.path[1]='fighter'
  assert.ok(!castingOptions(h,calculate(h),'sorcerer_job||'+dragon).dragonCompanion)
  const other=make(20,false,{subclass:draconic?0:1,picks:{prepared:[dragon]}})
  assert.ok(!castingOptions(other,calculate(other),'job|prepared|'+dragon)?.dragonCompanion)
  assert.equal(left(other,'dragonWings'),undefined)
})

test('the 514 spells agree with their concentration fields, including all 15 from Warcraft',()=>{
  for(const s of [...spells,...wowSpells]){
    const duration=book.get('spells/'+s.id).fields.Длительность
    assert.equal(timedSpell(s),duration.includes('Концентрация'),s.id)
    if(!s.wow||!timedSpell(s))continue
    const h=make(20,true)
    applyCast(h,s,s.level)
    assert.equal(h.focus.left,duration.includes('час')?600:duration.includes('10 минут')?100:10,s.id)
    assert.equal(readHero(h).focus.id,s.id)
  }
  assert.equal(wowSpells.filter(timedSpell).length,15)
})

test('slot-dependent concentration lengths and concentration-free upcasts preserve other summons',()=>{
  const h=make(20)
  for(const [en,expected] of [
    ['Dominate Beast',[10,100,600,4800,4800,4800]],['Dominate Person',[10,100,600,4800,4800]],['Dominate Monster',[600,4800]],
    ['Hex',[600,2400,4800,4800,14400]],["Hunter's Mark",[600,600,4800,4800,14400]],['Bestow Curse',[10,100]],['Major Image',[100]]
  ]){
    const s=spell(en)
    for(const [i,n] of expected.entries()){
      applyCast(h,s,s.level+i)
      assert.equal(h.focus.left,n)
      assert.equal(readHero(h).focus.left,n)
    }
  }
  for(const [en,threshold] of [['Major Image',4],['Bestow Curse',5]]){
    applyCast(h,spell('Summon Dragon'),5)
    saveDragon(h,5,false)
    applyCast(h,spell(en),threshold)
    assert.equal(h.focus.id,dragon)
    assert.equal(h.summons.length,1)
    applyCast(h,spell(en),threshold-1)
    assert.equal(h.focus.id,spell(en).id)
    assert.equal(h.summons.length,0)
  }
})

test('every Azeroth spell has an offline Russian explanation and its numeric effects',()=>{
  for(const s of wowSpells){
    const e=book.get('spells/'+s.id)
    assert.ok(e.full.slice(s.en.length).match(/[а-яё]/gi)?.length>35,s.name)
    assert.ok(e.fields['Числовые эффекты'],s.name)
    assert.ok(e.related.every(k=>book.has(k)),s.name)
    assert.ok(article(e.key).includes(e.fields['Числовые эффекты']),s.name)
  }
})

test('Warcraft mounts add the undead form without changing the PHB mount',()=>{
  const h=make(10,true),d=calculate(h),id='15529-find-steed'
  assert.ok(summonSpells.some(s=>s.id===id))
  const holy=spell('Find Steed')
  assert.equal(spiritPreset(d,holy.id,'Нежить',4,'job'),undefined)
  const preset=spiritPreset(d,id,'Нежить',4,'job')
  assert.equal(preset.ac,14)
  assert.equal(preset.hp,45)
  assert.match(preset.speed,/полёт 60 фт./)
  assert.ok(saveSummon(h,d,{...preset,spell:id,spiritForm:'Нежить',level:4}))
  assert.equal(summonStats(d,readHero(h).summons[0]).rolls[0].sides,10)
  assert.ok(book.get('spells/'+id).related.includes(preset.key))
  assert.ok(book.get(preset.key).wow)
})
