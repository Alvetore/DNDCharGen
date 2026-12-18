import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,spells,classes} from '../pf2-play.js'
import {archetypeExtras,focusGrants,futureSpells} from '../pf2-tables.js'
import {createPF,readPF,calculatePF,editPF,moveArchetypes,castPF,undoAction,endEncounter,beginDay,spellDice} from '../pf2.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'
import {spellChoices,selectSpell,refocus} from '../pf2-magic.js'
import {hands,spiritShield,healAnimal,healCompanion,shadowBlast} from '../pf2-spellcasting.js'

const en=k=>pfGuide.book.get('pf/'+k)?.en
const feats=new Map(Object.keys(abilities).map(k=>[en(k),k]))
const feat=name=>{const key=feats.get(name);assert.ok(key,name);return key}
const spellsByName=new Map(Object.keys(spells).map(k=>[en(k),k]))
const spell=name=>{const key=spellsByName.get(name);assert.ok(key,name);return key}
function build(list,options={}){
  const picks=Object.fromEntries(Object.entries(list).map(([level,n])=>['classFeat'+level,feat(n)]))
  return readPF({...createPF(),level:20,picks,...options})
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const magic=h=>calculatePF(h).magic
const rows=h=>magic(h).rows
const index=(h,key)=>rows(h).findIndex(r=>r.key===key)
const cast=(h,key,cost=1)=>castPF(h,index(h,key),{cost},()=>1)
const blessed={2:'Blessed One Dedication',4:'Blessed Sacrifice'}
const companion={2:'Beastmaster Dedication',4:'Initiate Warden',6:'Advanced Warden'}
const trained={trained:['Природа']}
const shadow={8:'Shadowdancer Dedication',10:'Shadow Magic',12:'Additional Shadow Magic',14:'Shadow Illusion',16:'Shadow Power',18:'Shadow Sneak Attack'}
const dancer={trained:['Скрытность','Исполнение'],increases:{3:'Скрытность',5:'Исполнение',7:'Скрытность'}}
const time={6:'Time Mage Dedication',8:"Chronomancer's Secrets",10:"Chronomancer's Secrets",12:'Future Spell Learning'}
const wizard={profession:'wizard'}

test('every archetype focus spell and borrowed class feat has its original local article',()=>{
  assert.equal(Object.keys(focusGrants).length,18)
  assert.equal(Object.keys(archetypeExtras).length,11)
  for(const [id,rule] of Object.entries(focusGrants)){
    assert.ok(abilities[id]&&abilities[rule.dedication])
    assert.equal(abilities[rule.dedication][2],'Посвящение')
    for(const k of rule.spells)assert.ok(spells[k].owner&&spells[k].rank>0&&en(k))
  }
  for(const [k,[id,n]] of Object.entries(archetypeExtras)){
    assert.equal(abilities[k][2],'Класс')
    assert.ok(abilities[id]&&abilities[k][1]<=n)
  }
})

test('Blessed One offers Mercy at its own level, counts toward a new dedication and moves with the borrowed feats',()=>{
  const early=build({2:blessed[2],4:'Mercy'})
  assert.equal(early.pendingFeats.classFeat4,feat('Mercy'))
  assert.match(calculatePF(early).advanced.review.classFeat4,/6 ур/)
  const h=build({...blessed,6:'Mercy',8:'Dragon Disciple Dedication',10:'Greater Mercy',14:'Affliction Mercy',20:'Ultimate Mercy'})
  assert.equal(Object.keys(h.picks).length,7)
  assert.equal(calculatePF(h).advanced.archetypes[0].count,5)
  assert.ok(moveArchetypes(h))
  assert.equal(h.picks.archetypeFeat6,feat('Mercy'))
  assert.match(advancePicker(h,calculatePF(h),'archetypeFeat6'),/data-borrowed="Посвящение благословленного"/)
  assert.deepEqual(reload(h),h)
  editPF(h,'picks.archetypeFeat2','')
  assert.ok(!h.picks.archetypeFeat6)
  assert.equal(h.pendingFeats.archetypeFeat6,feat('Mercy'))
  assert.equal(h.magic,null)
})

test('Blessed One and Champion share Lay on Hands, react once, undo and refocus without inventing spell slots',()=>{
  for(const profession of ['fighter','champion']){
    const h=build(blessed,{profession,level:6})
    assert.equal(rows(h).filter(r=>r.key===hands).length,1)
    assert.equal(magic(h).focusMax,2)
    assert.deepEqual(h.magic.ranks,[])
    const key=spell("Protector's Sacrifice")
    assert.equal(rows(h).find(r=>r.key===key).grant.dc,10+6+2+calculatePF(h).mods[5])
    assert.ok(cast(h,key))
    assert.ok(!h.reaction&&!cast(h,key))
    assert.deepEqual(reload(h),h)
    undoAction(h)
    assert.ok(h.reaction&&!h.magic.focusUsed)
    assert.ok(cast(h,hands)&&cast(h,key))
    assert.equal(magic(h).focus,0)
    endEncounter(h)
    assert.ok(refocus(h))
    assert.equal(magic(h).focus,1)
    const html=sheet(h,calculatePF(h),true)
    assert.match(html,/Лечение 18 ПЗ/)
    assert.match(html,/до 9 урона/)
  }
  const h=build(blessed)
  assert.ok(cast(h,spell("Protector's Sacrifice")))
  editPF(h,'picks.classFeat4','')
  assert.ok(!h.log.length&&h.reaction)
  assert.deepEqual(reload(h),h)
})

test('Devout Magic, deity and actual devotion choice determine eligibility for touch feats',()=>{
  const h=build({2:'Champion Dedication',4:'Devout Magic'},{free:[0,1,3,5],folk:[0,5]})
  assert.equal(h.study.classFeat4_focusSpell,hands)
  editPF(h,'study.classFeat4_focusSpell',spiritShield)
  assert.equal(rows(h)[0].key,spiritShield)
  assert.deepEqual(reload(h),h)
  const c=build({4:'Mercy'},{profession:'champion',magic:{special:spiritShield}})
  assert.equal(c.pendingFeats.classFeat4,feat('Mercy'))
  assert.match(calculatePF(c).advanced.review.classFeat4,/Наложение рук/)
  const full=build({4:'Mercy'},{profession:'champion',magic:{special:hands}})
  assert.equal(full.picks.classFeat4,feat('Mercy'))
  assert.ok(!moveArchetypes(full))
})

test('Beastmaster uses Charisma and the two healing spells have different dice and action bonuses',()=>{
  const h=build({...companion,8:'Initiate Warden',10:'Heal Animal',12:'Spirit of the Beast',14:"Beastmaster's Trance"},trained)
  assert.equal(rows(h).length,6)
  assert.equal(magic(h).focusMax,3)
  assert.equal(new Set(rows(h).map(r=>r.key)).size,6)
  assert.ok(rows(h).every(r=>r.grant.attribute===5&&r.grant.tradition==='Природная'))
  for(const [k,die] of [[healAnimal,'d8'],[healCompanion,'d10']]){
    const r=rows(h).find(row=>row.key===k)
    assert.deepEqual(spellDice(null,r,{cost:2}),['10'+die+'+80'])
    assert.ok(cast(h,k,1))
    assert.equal(h.log.at(-1).amount,10)
    undoAction(h)
    assert.ok(cast(h,k,2))
    assert.equal(h.log.at(-1).amount,90)
    assert.deepEqual(reload(h),h)
    undoAction(h)
  }
  editPF(h,'study.classFeat4_focusSpell',spell('Magic Hide'))
  assert.equal(h.study.classFeat8_focusSpell,healCompanion)
  assert.ok(moveArchetypes(h))
  assert.equal(h.study.archetypeFeat8_focusSpell,healCompanion)
  assert.deepEqual(reload(h),h)
  assert.equal(build({2:companion[2]},trained).magic,null)
})

test('Shadowdancer grants vision, never stacks sneak dice, handles repeated choice and separate daily Shadow Blast',()=>{
  const h=build(shadow,dancer)
  assert.equal(calculatePF(h).vision,'Высшее ночное зрение')
  assert.equal(calculatePF(h).sneakDie,6)
  assert.equal(calculatePF(h).sneakDice,1)
  assert.equal(magic(h).focusMax,3)
  const jump=spell('Shadow Jump'),dance=spell('Dance of Darkness')
  editPF(h,'study.classFeat10_focusSpell',jump)
  assert.equal(h.study.classFeat12_focusSpell,dance)
  assert.ok(cast(h,jump,2))
  editPF(h,'study.classFeat10_focusSpell',dance)
  assert.equal(h.study.classFeat10_focusSpell,jump)
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.ok(cast(h,shadowBlast,2))
  assert.equal(h.magic.gifts[0].used,1)
  assert.equal(h.magic.focusUsed,0)
  assert.equal(h.log.at(-1).amount,10)
  assert.deepEqual(reload(h),h)
  beginDay(h)
  assert.equal(h.magic.gifts[0].used,0)
  for(let n=20;n>=16;n--){
    editPF(h,'level',n)
    assert.equal(h.magic.gifts[0].rank,Math.ceil(n/2)-1)
    assert.equal(rows(h)[0].grant.dc,10+n+4+calculatePF(h).mods[5])
  }
  const rogue=build(shadow,{...dancer,profession:'rogue'})
  assert.ok(rogue.picks.classFeat18)
  assert.equal(calculatePF(rogue).sneakDice,4)
})

test('Time Mage needs spellcasting at dedication, and inherits a real source even when it comes from an archetype',()=>{
  const h=build({6:time[6]})
  assert.equal(h.pendingFeats.classFeat6,feat(time[6]))
  assert.equal(h.magic,null)
  const multi=build({2:'Wizard Dedication',4:'Basic Wizard Spellcasting',6:'Basic Arcana',8:time[6],10:time[12]},{free:[0,1,3,5],folk:[0,3]})
  assert.equal(multi.study.classFeat8_source,'wizard')
  assert.equal(multi.magic.gifts[0].tradition,'arcane')
  assert.equal(rows(multi).find(r=>r.grant).grant.attribute,3)
  assert.deepEqual(multi.magic.archetypes.wizard.future,futureSpells)
  assert.ok(spellChoices(multi,'wizard:prepared',2).includes('haste'))
  assert.deepEqual(reload(multi),multi)
  for(const [profession,c] of Object.entries(classes))if(c.magic){
    const hero=build({6:time[6]},{profession,level:6})
    assert.ok(hero.picks.classFeat6,profession)
    const d=calculatePF(hero)
    const row=d.magic.rows.find(r=>r.grant)
    assert.equal(row.grant.tradition,d.c.magic)
    assert.equal(row.grant.dc,d.magic.dc)
    assert.equal(hero.magic.gifts[0].uses,0)
    assert.deepEqual(reload(hero),hero)
  }
})

test('Time Mage choices are distinct, capped and persistent, never recharging a magus with an unrelated focus spell',()=>{
  const h=build({...time,14:time[8]},wizard)
  assert.equal(h.pendingFeats.classFeat14,feat(time[8]))
  assert.notEqual(h.study.classFeat8_focusSpell,h.study.classFeat10_focusSpell)
  const path=spell('Path of Least Resistance')
  editPF(h,'study.classFeat8_focusSpell',path)
  assert.equal(h.study.classFeat10_focusSpell,spell('Stasis'))
  assert.equal(magic(h).focusMax,3)
  assert.ok(cast(h,spell('Delay Consequence')))
  assert.ok(!h.reaction)
  editPF(h,'study.classFeat8_focusSpell',spell('Stasis'))
  assert.equal(h.study.classFeat8_focusSpell,path)
  assert.deepEqual(reload(h),h)
  const magus=build(time,{profession:'magus'})
  magus.battle.discharged=true
  assert.ok(cast(magus,path))
  assert.ok(magus.battle.discharged)
  assert.deepEqual(reload(magus),magus)
})

test('Time Mage with two spellcasting sources only expands the selected one and cannot switch away a spent spell',()=>{
  const h=build({2:'Wizard Dedication',4:'Basic Wizard Spellcasting',6:'Basic Arcana',8:time[6],10:time[12]},
    {profession:'cleric',free:[0,1,3,5],folk:[0,3]})
  const i=h.magic.ranks.indexOf(3)
  assert.equal(h.study.classFeat8_source,'cleric')
  assert.equal(h.magic.gifts[0].tradition,'divine')
  assert.ok(selectSpell(h,'prepared',i,'haste'))
  const pos=rows(h).findIndex(r=>r.key==='haste'&&r.slot===i)
  assert.ok(castPF(h,pos,{cost:2}))
  editPF(h,'study.classFeat8_source','wizard')
  assert.equal(h.study.classFeat8_source,'cleric')
  assert.equal(h.magic.spent[i],'haste')
  assert.deepEqual(reload(h),h)
  undoAction(h)
  editPF(h,'study.classFeat8_source','wizard')
  assert.equal(h.magic.gifts[0].tradition,'arcane')
  assert.equal(rows(h).find(r=>r.grant).grant.attribute,3)
  assert.ok(!spellChoices(h,'prepared',i).includes('haste'))
  assert.deepEqual(h.magic.archetypes.wizard.future,futureSpells)
  assert.deepEqual(reload(h),h)
})

test('Future Spell Learning adds seven options, respects rank and school slots, and keeps the original spellbook',()=>{
  const h=build(time,wizard),control=build({6:time[6]},wizard)
  assert.deepEqual(h.magic.ranks,control.magic.ranks)
  assert.deepEqual(h.magic.book,control.magic.book)
  assert.equal(futureSpells.length,7)
  for(const k of futureSpells){
    const rank=spells[k].rank,i=h.magic.ranks.indexOf(rank)
    assert.ok(spellChoices(h,'prepared',i).includes(k),en(k))
    assert.ok(!spellChoices(h,'prepared',h.magic.ranks.indexOf(rank-1)).includes(k))
  }
  const [school,options]=classes.wizard.paths[0]
  const specialist=build(time,{...wizard,paths:{[school]:options.find(x=>x[2]==='School of Battle Magic')[0]}})
  assert.ok(specialist.magic.school)
  for(const key of futureSpells){
    const choices=spellChoices(specialist,'prepared',specialist.magic.ranks.lastIndexOf(spells[key].rank))
    assert.equal(choices.includes(key),magic(specialist).extra.curriculum.includes(key))
  }
  const k=spell('Cast into Time'),i=h.magic.ranks.indexOf(6)
  assert.ok(selectSpell(h,'prepared',i,k))
  assert.deepEqual(reload(h),h)
  assert.match(editor(h,calculatePF(h),{step:9}),/Заклинания из будущего/)
  const altered=structuredClone(h)
  altered.study.classFeat8_focusSpell='constructor'
  altered.study.classFeat6_source='__proto__'
  altered.study.classFeat6_tradition='primal'
  assert.deepEqual(readPF(altered),h)
  assert.ok(moveArchetypes(h))
  assert.equal(h.study.archetypeFeat6_source,'wizard')
  assert.equal(h.magic.prepared[i],k)
})
