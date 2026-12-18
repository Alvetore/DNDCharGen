import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,spells,classes,traditions,traditionSkills} from '../pf2-play.js'
import {featRules,spellTraits} from '../pf2-tables.js'
import {createPF,readPF,calculatePF,editPF,normalizePF} from '../pf2.js'
import {magicAccess,spellChoices,selectSpell} from '../pf2-magic.js'
import {advancement,requirementsAt,modifiers} from '../pf2-advance.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'

function lookup(data){
  const ids=new Map(Object.keys(data).map(k=>[pfGuide.book.get('pf/'+k)?.en,k]))
  return name=>{assert.ok(ids.has(name),name);return ids.get(name)}
}
const feat=lookup(abilities),spell=lookup(spells)
const picks=list=>Object.fromEntries(Object.entries(list).map(([n,name])=>['classFeat'+n,feat(name)]))
function hero(job,options={}){
  const h=createPF()
  editPF(h,'profession',job)
  return readPF({...h,level:20,...options})
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
function check(h,n=h.level){
  const d=calculatePF(h)
  const test=requirementsAt(h,d.c,n,new Set(Object.values(h.picks)),d.advanced.ranks,modifiers(h,d.folk,n),h.picks,new Set(),h.study)
  return name=>test(feat(name))
}
const step=h=>editor(h,calculatePF(h),{step:5})
const trickster=picks({2:'Spell Trickster Dedication'})
const trick1='classFeat2_trick1',trick2='classFeat2_trick2'

test('legacy spell requirements follow the referenced spell including the legacy tentacles',()=>{
  for(const [name,target] of Object.entries({
    'Wild Lights':'Light','Agile Hand':'Telekinetic Hand','Forceful Push':'Telekinetic Hand',
    'Disk Rider':'Carryall','Obscured Terrain':'Mist','Drenching Mist':'Mist',
    'Siphoning Touch':'Vampiric Feast','Directed Poison':'Toxic Cloud',
    'Reanimator Dedication':'Summon Undead','Toppling Tentacles':'Black Tentacles','Surrounding Flames':'Wall of Fire'
  })){
    const rule=featRules[feat(name)]
    assert.equal(rule.groups.flat().find(([type])=>type==='spell')[1],spell(target),name)
    assert.ok(!rule.manual)
  }
  for(const [k,traits] of Object.entries(spellTraits)){
    assert.ok(spells[k])
    assert.ok(traits.length)
  }
})

test('reanimator uses slots available at dedication, never preparation, expenditure, archive, forged slots or later learning',()=>{
  const desired=picks({2:'Reanimator Dedication'}),undead=spell('Summon Undead')
  const h=hero('wizard',{level:6})
  h.magic.book[h.magic.bookRanks.indexOf(2)]=undead
  h.magic.archive=[undead]
  h.magic.spent[0]=undead
  h.magic.prepared[0]=undead
  h.magic.archetypes={cleric:{book:[undead],ranks:[1]}}
  h.magic.gifts=[{id:'fake',key:undead}]
  const late=readPF({...h,picks:desired})
  assert.deepEqual(late.pendingFeats,desired)
  assert.match(calculatePF(late).advanced.review.classFeat2,/Призыв нежити.*ячейки/)
  assert.equal(check(late)('Reanimator Dedication'),'')
  const book=hero('wizard',{level:6,picks:desired,magic:{book:[undead],bookRanks:[1],spent:[undead],ranks:[1]}})
  assert.deepEqual(book.picks,desired)
  assert.ok(!book.magic.prepared.slice(1).includes(undead))
  assert.deepEqual(reload(book),book)
  const cleric=hero('cleric',{level:2,picks:desired})
  assert.ok(!cleric.magic.prepared.includes(undead))
  assert.deepEqual(cleric.picks,desired)
  const druid=hero('druid',{level:2,picks:desired})
  assert.deepEqual(druid.pendingFeats,desired)
})

test('Interweave Dispel needs an actual repertoire entry, including heightened copies up to the acquisition rank',()=>{
  const desired=picks({14:'Interweave Dispel'})
  for(const rank of [1,2,7,8]){
    const h=hero('sorcerer',{picks:desired,magic:{book:['dispel'],bookRanks:[rank],archive:['dispel']}})
    assert.deepEqual(rank===2||rank===7?h.picks:h.pendingFeats,desired)
    assert.deepEqual(reload(h),h)
  }
  const wizard=hero('wizard',{magic:{book:['dispel'],bookRanks:[2]}})
  assert.match(check(wizard)('Interweave Dispel'),/репертуаре/)
  const h=hero('sorcerer',{picks:desired,magic:{book:['dispel'],bookRanks:[2]}})
  const i=h.magic.book.indexOf('dispel')
  assert.ok(selectSpell(h,'book',i,spellChoices(h,'book',i).find(k=>k!=='dispel')))
  normalizePF(h)
  assert.deepEqual(h.pendingFeats,desired)
  assert.ok(selectSpell(h,'book',i,'dispel'))
  normalizePF(h)
  assert.deepEqual(h.pendingFeats,desired)
  assert.match(calculatePF(h).advanced.review.classFeat14,/Снова доступно/)
  editPF(h,'picks.classFeat14',desired.classFeat14)
  assert.deepEqual(h.picks,desired)
})

test('named alternatives, conjunctions and spell traits use accessible magic, including unprepared cantrips and focus',()=>{
  const cleric=hero('cleric'),druid=hero('druid'),wizard=hero('wizard')
  assert.equal(check(cleric)('Twist Healing'),'')
  assert.ok(check(druid)('Twist Healing').includes(spells.harm.name))
  assert.equal(check(druid)('Malleable Form'),'')
  assert.ok(!check(cleric)('Speak for the Gravelands').includes('жизнен'))
  assert.ok(!check(hero('champion'))('Speak for the Gravelands').includes('жизнен'))
  assert.match(check(hero('fighter'))('Speak for the Gravelands'),/жизненность/)
  assert.ok(check(wizard,9)('Slip Into Shadow').includes('тьма'))
  const dark=hero('wizard',{magic:{book:[spell('Darkness')],bookRanks:[2]}})
  assert.equal(check(dark,9)('Slip Into Shadow'),'')
  assert.ok(check(wizard)('Unyielding Disguise').includes(' или '))
  for(const name of ['Humanoid Form','Illusory Disguise']){
    const key=spell(name)
    assert.equal(check(hero('wizard',{magic:{book:[key],bookRanks:[spells[key].rank]}}))('Unyielding Disguise'),'')
  }
  const fly={ancestryFeat13:feat('Shory Aerialist')}
  assert.deepEqual(hero('fighter',{picks:fly}).pendingFeats,fly)
  assert.equal(hero('fighter',{picks:{ancestryFeat9:feat('Shory Aeromancer'),...fly}}).picks.ancestryFeat13,fly.ancestryFeat13)
  assert.deepEqual(hero('wizard',{picks:fly,magic:{book:[spell('Fly')],bookRanks:[4]}}).picks,fly)
  assert.ok(!wizard.magic.cantrips.includes('hand'))
  assert.ok(magicAccess(wizard,2,new Set(),{},{}).spells([]).any.has('hand'))
  assert.equal(check(druid,2)('Geomancer Dedication'),'')
  assert.match(check(hero('fighter',{trained:['Природа']}),2)('Geomancer Dedication'),/признаком/)
})

test('multiclass sources distinguish preparation, spellbooks and spontaneous repertoires at the correct ranks',()=>{
  for(const name of ['Cleric','Wizard','Bard']){
    const job=name.toLowerCase(),book=['dispel']
    const h=hero('fighter',{level:8,free:[0,3,4,5],folk:[3,4],origin:[0,5],
      picks:picks({2:name+' Dedication',4:'Basic '+name+' Spellcasting'}),
      magic:{archetypes:{[job]:{book,bookRanks:[2],spent:book,ranks:[2]}}}})
    const m=h.magic.archetypes[job]
    assert.equal(m.spent[1],'dispel')
    const access=n=>magicAccess(h,n,new Set(Object.values(h.picks)),h.picks,h.study).spells([])
    assert.ok(!access(4).any.has('dispel'))
    assert.ok(access(6).slot.has('dispel'))
    assert.equal(access(6).repertoire.has('dispel'),job==='bard')
    assert.equal(access(6).slot.has(spell('Summon Undead')),job==='cleric')
    assert.deepEqual(reload(h),h)
  }
})

test('an earlier prerequisite never borrows a later dedication or an auto-heightened cantrip for ranked casting',()=>{
  const choice={ancestryFeat13:feat('Arcane Sight')}
  const goloma=hero('fighter',{ancestry:'goloma',heritage:'db/x5S4MNQ0aqUmgHcC',folk:[3,4],free:[0,3,4,5],
    picks:{...choice,...picks({14:'Wizard Dedication'})},
    magic:{archetypes:{wizard:{known:['detect']}}}})
  assert.equal(goloma.pendingFeats.ancestryFeat13,choice.ancestryFeat13)
  assert.ok(goloma.magic.archetypes.wizard.known.includes('detect'))
  assert.equal(magicAccess(goloma,20,new Set(Object.values(goloma.picks)),goloma.picks,goloma.study).highest,0)
  const vigilant=hero('fighter',{ancestry:'goloma',heritage:'db/sGzhnQpgWErX1bmx',picks:choice})
  assert.deepEqual(vigilant.picks,choice)
  const before=hero('wizard',{level:5,ancestryFeat:feat('Adapted Cantrip'),picks:{ancestryFeat5:feat('Adaptive Adept')}})
  assert.equal(before.picks.ancestryFeat5,feat('Adaptive Adept'))
})

test('trickster grants two distinct optional modifications, never two paid archetype feats',()=>{
  const first=feat('Agile Hand'),second=feat('Wild Lights')
  const h=hero('wizard',{level:8,picks:trickster})
  assert.ok(!step(h).includes('2 ур. · Класс · Уточните выбор'))
  assert.ok(step(h).includes('data-value="pf/'+spell('Sigil')+'"'))
  editPF(h,'study.'+trick1,first)
  editPF(h,'study.'+trick2,first)
  assert.equal(h.study[trick2],undefined)
  editPF(h,'study.'+trick2,second)
  const d=calculatePF(h)
  for(const k of [first,second]){
    assert.equal(d.advanced.lines.filter(row=>row[2]===k).length,1)
    assert.ok(sheet(h,d).includes(abilities[k][0]))
    assert.ok(sheet(h,d,true).includes(abilities[k][0]))
  }
  assert.equal(d.advanced.archetypes[0].count,0)
  const rows=advancement(h,d.c,d.learned,d.folk,'classFeat4',true)
  assert.equal(rows.find(x=>x.k===first).reason,'Уже получено')
  const next=feat('Familiar Master Dedication')
  assert.match(rows.find(x=>x.k===next).reason,/0\/2/)
  assert.match(advancePicker(h,d,'classFeat4'),/Нужно заклинание <button[^>]*data-value="pf\/spell1673"/)
  editPF(h,'picks.classFeat4',feat('Barrier Shield'))
  editPF(h,'picks.classFeat6',feat('Forceful Push'))
  editPF(h,'picks.classFeat8',next)
  assert.equal(h.picks.classFeat8,next)
  assert.deepEqual(reload(h),h)
})

test('an innate cantrip can grant a trick, changing it preserves the prior choice for review',()=>{
  const barrier=feat('Barrier Shield')
  const h=hero('fighter',{level:4,ancestry:'elf',ancestryFeat:feat('Otherworldly Magic'),trained:['Мистицизм'],
    magic:{gifts:[{id:'feat4410#0',key:'shield'}]},picks:trickster,study:{[trick1]:barrier}})
  assert.equal(h.study[trick1],barrier)
  assert.ok(selectSpell(h,'gifts',0,'light'))
  normalizePF(h)
  assert.equal(h.pendingFeats[trick1],barrier)
  assert.equal(h.study[trick1],undefined)
  assert.ok(step(h).includes('data-value="pf/shield"'))
  assert.deepEqual(reload(h),h)
  editPF(h,'study.'+trick1,'')
  assert.deepEqual(h.pendingFeats,{})
  editPF(h,'study.'+trick2,feat('Wild Lights'))
  assert.equal(h.study[trick2],feat('Wild Lights'))
  assert.ok(!magicAccess(h,h.level,new Set(),{},{}).spells(h.magic.gifts).slot.size)
})

test('bloodrager uses the matching skill, two cantrips with an attack, Charisma and extra slots without extra known spells',()=>{
  const paths={'barbarian-instinct':classes.barbarian.paths[0][1].find(x=>x[2]==='Bloodrager')[0]}
  const tiers=picks({4:'Rising Blood Magic',12:'Surging Blood Magic',18:'Exultant Blood Magic'})
  for(const [i,t] of ['arcane','divine'].entries()){
    const s=traditionSkills[i],increases={3:s,7:s,15:s}
    const h=hero('barbarian',{paths,picks:tiers,increases})
    assert.equal(h.study.classFeat2_tradition,t)
    const m=h.magic.archetypes.bloodrager
    assert.equal(m.attribute,5)
    assert.equal(m.tradition,traditions[i])
    assert.equal(m.known.length,2)
    assert.ok(spells[m.known[0]].attack)
    assert.ok(spellChoices(h,'bloodrager:known',0).every(k=>spells[k].attack&&spells[k].tradition.includes(m.tradition)))
    assert.equal(m.proficiency,3)
    assert.deepEqual(m.bookRanks,[1,2,3,4,5,6,7,8])
    assert.deepEqual(m.ranks,m.bookRanks.flatMap(n=>[n,n]))
    assert.deepEqual(reload(h),h)
    const wrong=hero('barbarian',{paths,picks:tiers,trained:[s],increases,study:{classFeat2_tradition:i?'arcane':'divine'}})
    assert.equal(wrong.pendingFeats.classFeat12,tiers.classFeat12)
    assert.ok(calculatePF(wrong).advanced.review.classFeat12.includes(traditionSkills[1-i]))
    assert.deepEqual(wrong.magic.archetypes.bloodrager.ranks,[1,2,3])
    const trained=hero('barbarian',{paths,level:2,trained:[s],study:{classFeat2_tradition:t}})
    const extra=calculatePF(trained).advanced.training.find(f=>f.id==='classFeat2_0')
    assert.ok(extra.list.length)
    editPF(trained,'study.classFeat2_0',extra.list[0])
    assert.equal(calculatePF(trained).advanced.ranks[extra.list[0]],1)
  }
})

test('elementalist philosophies share three elements and preserve a previous air selection',()=>{
  const old=picks({2:'Elementalist Dedication',4:'Dousing Spell',6:'Burning Spell',10:'Rockslide Spell',14:'Wind-Tossed Spell'})
  const h=hero('wizard',{picks:old})
  assert.equal(h.study.classFeat2_philosophy,'sea')
  assert.ok(step(h).includes('Стихии · воздух, земля, огонь, вода'))
  assert.deepEqual(h.picks,old)
  editPF(h,'study.classFeat2_philosophy','cycle')
  assert.ok(step(h).includes('Стихии · земля, огонь, металл, вода, дерево'))
  assert.equal(h.pendingFeats.classFeat14,old.classFeat14)
  assert.match(calculatePF(h).advanced.review.classFeat14,/воздух/)
  editPF(h,'picks.classFeat12',feat('Reverberating Spell'))
  editPF(h,'picks.classFeat16',feat('Growth Spell'))
  assert.equal(h.picks.classFeat16,feat('Growth Spell'))
  editPF(h,'study.classFeat2_philosophy','sea')
  assert.equal(h.pendingFeats.classFeat12,feat('Reverberating Spell'))
  assert.equal(h.pendingFeats.classFeat16,feat('Growth Spell'))
  for(const n of [4,6,10])assert.equal(h.picks['classFeat'+n],old['classFeat'+n])
  assert.deepEqual(reload(h),h)
})
