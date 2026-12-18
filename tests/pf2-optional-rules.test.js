import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {featRules,abilities} from '../pf2-tables.js'
import {createPF,readPF,calculatePF,editPF,packPF} from '../pf2.js'
import {advancement} from '../pf2-advance.js'
import {firstFrost} from '../pf2-archetype-magic.js'
import {splinterItem} from '../pf2-qualifications.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'

const [speed,words,circus,resolve,breadth,aura,blow,dagger,domora,blessing,adept]=["db/8NnIrUijGD2Chl55","db/dUnT3HWMFD3d2eBJ","db/HCEKLGrnvu8RbfzM","db/jFmdevE4nKevovzo","db/Mvay7CiSN8snJ7DK","db/b5K067Pma4Il9IeD","db/dwloLQzWgwjJWzXt","db/ZbK0WZRDjm1sfOKD","db/R56DLSqoBG8dX4Zv","db/lIpfj1JeFFS7Zn6D","db/PVx3D9ndoytRAPca"]
const master='db/4zaU3GlTGMNqLFS8',knight='db/1YFrl8I6ZGo7BIM9',emissary='db/H8w717IWBRyg8ugO'
const make=(props={})=>readPF({...createPF(),level:20,...props})
const again=h=>readPF(JSON.parse(JSON.stringify(h)))
const pick=(h,n,key)=>editPF(h,'picks.classFeat'+n,key)
const mark=(h,key,value)=>editPF(h,'qualification.'+key,value)
const story=(h,key,value)=>editPF(h,'event.'+key,value)
const card=k=>pfGuide.book.get('pf/'+k)
const option=(h,slot,k)=>{
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,slot,true).find(row=>row.k===k)
}
const slot=(h,n,k)=>option(h,'classFeat'+n,k)
const print=h=>sheet(h,calculatePF(h),true)

test('every former manual requirement now has a check or an explicit use reminder',()=>{
  assert.deepEqual(Object.keys(featRules).filter(k=>featRules[k].manual),[])
  assert.deepEqual([speed,words,resolve,breadth,aura,blow,blessing].map(k=>featRules[k].qualification),
    ['speedrun','stamina','stamina','infusions','fiendsbane','fiendsbane','benediction'])
  assert.deepEqual([circus,domora,adept].map(k=>featRules[k].events),[['circusTrick'],['guideFriend','guideBond'],['rivethun']])
  assert.equal(card(dagger).fields['При применении'],featRules[dagger].onUse)
  assert.equal(card(dagger).fields.Требования,undefined)
  assert.ok(card(breadth).related.includes('pf/db/ZqwHAoIZrI1dGoqK'))
  assert.match(card(blessing).fields.Требования,/мировоззрение/)
  assert.match(card(adept).fields.Требования,/Согласуйте/)
})

test('old hero keeps unconfirmed options, disabling stamina affects both feats and leaves the joke rule alone',()=>{
  const h=make({trained:['Дипломатия'],picks:{generalFeat3:resolve,skillFeat4:words,generalFeat7:speed}})
  assert.equal(Object.keys(h.picks).length,3)
  assert.equal(option(h,'skillFeat4',words).qualification.unknown,true)
  assert.match(print(h),/Уточните условие/)
  mark(h,'stamina',0)
  assert.deepEqual(h.pendingFeats,{generalFeat3:resolve,skillFeat4:words})
  assert.deepEqual(h.picks,{generalFeat7:speed})
  mark(h,'stamina',1)
  assert.equal(h.picks.generalFeat3,undefined)
  editPF(h,'picks.generalFeat3',resolve)
  editPF(h,'picks.skillFeat4',words)
  mark(h,'speedrun',0)
  assert.deepEqual(again(h).picks,{generalFeat3:resolve,skillFeat4:words})
  assert.match(print(h),/Играем с очками выносливости/)
  const novice=make({qualifications:{stamina:1}})
  assert.match(option(novice,'skillFeat4',words).reason,/Дипломатия/)
})

test('the first general and second skill slots keep a temporary replacement until their optional rule returns',()=>{
  const name=abilities[words][0]
  for(const [field,source] of [['general',{heritage:'versatile'}],['bonusGeneral',{ancestryFeat:'feat4476'}]]){
    const h=make({...source,[field]:speed,secondSkill:name,trained:['Дипломатия']})
    assert.equal(h[field],speed)
    assert.equal(h.secondSkill,name)
    assert.match(print(h),/Уточните вариант правил/)
    mark(h,'speedrun',0)
    mark(h,'stamina',0)
    const saved=again(h)
    assert.notEqual(saved[field],speed)
    assert.notEqual(saved.secondSkill,name)
    assert.equal(saved.pendingFeats[field],speed)
    assert.equal(saved.pendingFeats.secondSkill,name)
    assert.match(editor(saved,calculatePF(saved),{step:5}),/qualification.stamina/)
    mark(saved,'speedrun',1)
    mark(saved,'stamina',1)
    assert.equal(saved[field],speed)
    assert.equal(saved.secondSkill,name)
    assert.deepEqual(saved.pendingFeats,{})
    mark(saved,'speedrun',0)
    editPF(saved,field,'tough')
    mark(saved,'speedrun',1)
    assert.equal(saved[field],'tough')
  }
})

test('a later signature trick cannot grant an earlier general feat',()=>{
  const h=make({picks:{generalFeat3:circus}})
  assert.ok(option(h,'generalFeat3',circus).unconfirmedEvent)
  story(h,'circusTrick',4)
  assert.equal(again(h).pendingFeats.generalFeat3,circus)
  assert.equal(option(h,'generalFeat7',circus).reason,'')
  story(h,'circusTrick',3)
  editPF(h,'picks.generalFeat3',circus)
  assert.equal(h.picks.generalFeat3,circus)
  assert.match(print(h),/коронный цирковой трюк/)
})

test('old alchemical infusions are independent of remastered features and date from at least level seven',()=>{
  const h=make({profession:'alchemist',picks:{classFeat8:breadth}})
  assert.equal(slot(h,8,breadth).qualification.unknown,true)
  mark(h,'infusions',6)
  assert.equal(h.qualifications.infusions,undefined)
  mark(h,'infusions',9)
  assert.equal(h.pendingFeats.classFeat8,breadth)
  assert.match(slot(h,8,breadth).reason,/с 9 ур/)
  mark(h,'infusions',7)
  pick(h,8,breadth)
  assert.equal(again(h).picks.classFeat8,breadth)
  assert.match(print(h),/Вечные настои/)
})

test('a nested alchemist selection is suspended without losing the parent multiclass feat',()=>{
  const advanced='db/HtH8MONAzx4eYuJY'
  const h=make({profession:'wizard',free:[0,1,3,4],key:3,freeArchetype:true,
    picks:{archetypeFeat2:'db/CJMkxlxHiHZQYDCz',archetypeFeat4:'db/h5ZT9i79BFVJ0VfE',archetypeFeat16:advanced},
    study:{archetypeFeat16_class:breadth}})
  assert.equal(h.study.archetypeFeat16_class,breadth)
  mark(h,'infusions',17)
  assert.equal(h.picks.archetypeFeat16,advanced)
  assert.equal(again(h).pendingFeats.archetypeFeat16_class,breadth)
  assert.match(editor(h,calculatePF(h),{step:5}),/qualification.infusions/)
  mark(h,'infusions',16)
  assert.equal(again(h).study.archetypeFeat16_class,breadth)
})

test('a single Fiendsbane Oath date is compared independently at levels 14 and 20',()=>{
  const h=make({profession:'champion',picks:{classFeat14:aura,classFeat20:blow}})
  assert.equal(h.picks.classFeat14,aura)
  assert.equal(h.picks.classFeat20,blow)
  mark(h,'fiendsbane',15)
  assert.equal(h.pendingFeats.classFeat14,aura)
  assert.equal(h.picks.classFeat20,blow)
  mark(h,'fiendsbane',0)
  assert.equal(again(h).pendingFeats.classFeat20,blow)
  mark(h,'fiendsbane',14)
  pick(h,14,aura)
  pick(h,20,blow)
  assert.deepEqual(again(h).picks,{classFeat14:aura,classFeat20:blow})
})

test('blessing checks the selected grantor separately from the patron, and consent follows neither a new god nor a new alignment',()=>{
  const h=make({profession:'cleric',memberships:{knight:6},legacyAlignment:'good',picks:{classFeat6:knight,classFeat12:blessing}})
  const patron=h.deity
  assert.ok(slot(h,12,blessing).qualification.unknown)
  const donor=patron==='db/eErEiVmBqltYXFJ6'?'db/qqqrbq4uCrelQvgH':'db/eErEiVmBqltYXFJ6'
  mark(h,'grantor',donor)
  mark(h,'benediction',13)
  assert.equal(h.pendingFeats.classFeat12,blessing)
  mark(h,'benediction',12)
  pick(h,12,blessing)
  assert.equal(h.deity,patron)
  assert.equal(again(h).picks.classFeat12,blessing)
  assert.ok(print(h).includes(card(donor).name))
  mark(h,'grantor','other')
  assert.equal(h.qualifications.benediction,undefined)
  mark(h,'benediction',12)
  editPF(h,'legacyAlignment','evil')
  assert.equal(h.qualifications.benediction,undefined)
  assert.equal(h.pendingFeats.classFeat6,knight)
})

test('friendship and bonding are distinct, neither can bypass Familiar Master',()=>{
  const h=make({events:{guideFriend:2,guideBond:5}})
  assert.ok(slot(h,4,domora).reason)
  pick(h,2,master)
  assert.match(slot(h,4,domora).reason,/с 5 ур/)
  story(h,'guideBond',4)
  story(h,'guideFriend',0)
  assert.match(slot(h,4,domora).reason,/Подружился/)
  story(h,'guideFriend',3)
  assert.equal(slot(h,4,domora).reason,'')
  pick(h,4,domora)
  assert.equal(again(h).picks.classFeat4,domora)
  story(h,'guideBond',0)
  assert.equal(h.pendingFeats.classFeat4,domora)
  assert.match(advancePicker(h,calculatePF(h),'classFeat4'),/Узы со смертным/)
})

test('Domora bypasses only the initial Familiar Master lock, later dedications count both paths together',()=>{
  const h=make({picks:{classFeat2:master,classFeat4:domora,classFeat6:'db/x7EGJYZQuxHbP50X',classFeat8:'db/Hwvrive2vBIqZUcE'},
    events:{guideFriend:1,guideBond:4},trained:['Религия','Дипломатия']})
  assert.match(slot(h,6,emissary).reason,/0\/2/)
  assert.match(slot(h,8,emissary).reason,/1\/2/)
  assert.equal(slot(h,10,emissary).reason,'')
  assert.deepEqual(calculatePF(h).advanced.archetypes.map(row=>row.count),[2,2])
  const free=make({freeArchetype:true,picks:{archetypeFeat2:master,archetypeFeat4:domora}})
  assert.equal(free.picks.archetypeFeat4,domora)
  assert.match(print(free),/Уточните условие/)
})

test('a similarly translated Rivethun feat does not prove Practitioner status on its own',()=>{
  const h=make({trained:['Дипломатия','Религия'],picks:{classFeat2:emissary,classFeat8:'db/ESSdufyTeO6h4H5W',classFeat16:adept}})
  assert.ok(slot(h,16,adept).unconfirmedEvent)
  story(h,'rivethun',17)
  assert.equal(again(h).pendingFeats.classFeat16,adept)
  assert.equal(slot(h,18,adept).reason,'')
  story(h,'rivethun',16)
  pick(h,16,adept)
  assert.equal(again(h).picks.classFeat16,adept)
  assert.match(advancePicker(h,calculatePF(h),'classFeat16'),/Rivethun Practitioner/)
})

test('Spectral Dagger checks artifact access, never the active weapon or shield, and keeps the use reminder offline',()=>{
  const h=make()
  assert.equal(slot(h,2,dagger),undefined)
  assert.ok(packPF(h,splinterItem,1))
  assert.match(slot(h,2,dagger).reason,/инвестирование/)
  mark(h,'splinter',3)
  assert.match(slot(h,2,dagger).reason,/с 3 ур/)
  mark(h,'splinter',2)
  pick(h,2,dagger)
  pick(h,4,'db/7DKcoEIqpa8JUvYF')
  editPF(h,'shield',1)
  editPF(h,'kit','dagger')
  assert.ok(packPF(h,splinterItem,-1))
  const restored=again(h)
  assert.equal(restored.picks.classFeat2,dagger)
  assert.equal(restored.picks.classFeat4,'db/7DKcoEIqpa8JUvYF')
  for(const html of [print(restored),sheet(restored,calculatePF(restored)),editor(restored,calculatePF(restored),{step:5})]){
    assert.match(html,/нужна свободная рука/)
  }
  mark(restored,'splinter',0)
  assert.equal(restored.pendingFeats.classFeat2,dagger)
  assert.equal(restored.pendingFeats.classFeat4,'db/7DKcoEIqpa8JUvYF')
  assert.ok(!print(restored).includes('нужна свободная рука'))
})

test('the two archetype artifacts cannot be used together',()=>{
  const bag={['db/e6lhw1SPdq3koAqG']:1,[splinterItem]:1}
  const ice=make({bag,picks:{classFeat2:firstFrost}})
  const spells=structuredClone(ice.magic.archetypes.gelid)
  mark(ice,'splinter',2)
  mark(ice,'splinter',4)
  assert.equal(ice.qualifications.splinter,undefined)
  assert.deepEqual(again({...ice,qualifications:{splinter:2}}).magic.archetypes.gelid,spells)
  assert.match(slot(ice,4,dagger).reason,/Застывшим осколком/)
  const blade=make({bag,qualifications:{splinter:2},picks:{classFeat2:dagger}})
  assert.match(slot(blade,4,firstFrost).reason,/Осколком неизбежности/)
})

test('malformed variant dates, unknown gods and incomplete legacy confirmations do not survive import',()=>{
  const h=make({qualifications:{stamina:2,speedrun:'1',grantor:'constructor',benediction:12,splinter:1,infusions:6,fiendsbane:20.5},
    events:{guideFriend:0,guideBond:'2',circusTrick:-1,rivethun:25}})
  assert.deepEqual(h.qualifications,{})
  assert.deepEqual(h.events,{guideFriend:0})
  assert.equal(Object.values(featRules).filter(rule=>rule.qualification==='splinter').length,10)
})
