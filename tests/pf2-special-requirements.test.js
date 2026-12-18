import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,classes,kit,optionalArchetype,spells} from '../pf2-play.js'
import {featRules,featureOptions} from '../pf2-tables.js'
import {editor,sheet,advancePicker} from '../pf2-views.js'
import {createPF,readPF,calculatePF,editPF,limit} from '../pf2.js'
import {requirementsAt} from '../pf2-advance.js'
import {runes} from '../pf2-runes.js'
import {weaponRanks} from '../pf2-combat.js'
import {voidTouch,spiritShield} from '../pf2-spellcasting.js'

const ids=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k).en,k]))
function feat(en){assert.ok(ids.has(en),en);return ids.get(en)}
const picks=names=>Object.fromEntries(Object.entries(names).map(([n,name])=>['classFeat'+n,feat(name)]))
function hero(job,options={}){
  const h=createPF()
  editPF(h,'profession',job)
  return readPF({...h,level:20,...options})
}
const reload=h=>assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
const path=(job,name)=>classes[job].paths[0][1].find(row=>row[2]===name)[0]
const check=(h,prior=[])=>requirementsAt(h,calculatePF(h).c,h.level,
  new Set([h.ancestryFeat,h.classFeat,h.secondFeat,...Object.values(h.picks),...prior.map(feat)]),{},[4,4,4,4,4,4],h.picks,new Set(),h.study)
const [weapon,shield,swift]=featureOptions.blessing.map(([id])=>id)

test('a champion picks distinct blessings and can qualify for Shield of Reckoning without multiclassing',()=>{
  const h=hero('champion',{picks:picks({6:'Shield Warden',8:'Second Blessing',10:'Shield of Reckoning',
    12:'Spectral Advance',14:'Radiant Armament',20:'Shield Paragon'}),
    study:{classFeature3_blessing:shield,classFeat8_blessing:swift}})
  const d=calculatePF(h)
  assert.ok(h.picks.classFeat10&&h.picks.classFeat12&&h.pendingFeats.classFeat14&&h.picks.classFeat20)
  for(const step of [2,5])assert.match(editor(h,d,{step}),/study.classFeature3_blessing/)
  assert.match(sheet(h,d,true),/Благословлённая стремительность/)
  assert.equal(d.advanced.training.find(t=>t.id==='classFeat8_blessing').list.length,3)
  editPF(h,'study.classFeat8_blessing',shield)
  assert.equal(h.study.classFeat8_blessing,undefined)
  assert.equal(calculatePF(h).speed,d.speed-5)
  assert.ok(h.pendingFeats.classFeat12)
  editPF(h,'study.classFeature3_blessing',weapon)
  assert.ok(h.pendingFeats.classFeat10&&h.pendingFeats.classFeat20)
  assert.match(calculatePF(h).advanced.review.classFeat14,/Подтвердите/)
  editPF(h,'picks.classFeat14',feat('Radiant Armament'))
  assert.ok(h.picks.classFeat14)
  reload(h)
})

test('blessings are not inferred from equipment, unsupported IDs or a future grant',()=>{
  for(const invalid of ['constructor',null,[shield],weapon]){
    const h=hero('champion',{picks:picks({10:'Spectral Advance',12:'Second Blessing',14:'Spectral Advance'}),
      study:{classFeature3_blessing:invalid,classFeat12_blessing:swift}})
    assert.ok(h.pendingFeats.classFeat10&&h.picks.classFeat14)
    assert.equal(h.study.classFeature3_blessing,invalid===weapon?weapon:undefined)
    assert.equal(check(h)(feat('Swift Paragon')),'')
    assert.equal(!check(h)(feat('Armament Paragon')),invalid===weapon)
    reload(h)
  }
  const h=hero('fighter',{folk:[0,5],free:[0,1,3,5],picks:picks({2:'Champion Dedication',6:'Devout Blessing'}),
    study:{classFeat6_blessing:weapon}})
  assert.equal(check(h)(feat('Radiant Armament')),'')
  assert.equal(check(h)(feat('Second Blessing')),'')
  editPF(h,'picks.classFeat6','')
  assert.ok(check(h)(feat('Radiant Armament')))
})

test('all seven causes distinguish protective and offensive reactions, and Justice bypasses only Counterstrike',()=>{
  for(const [cause,,name] of classes.champion.paths[0][1]){
    const h=hero('champion',{paths:{'champion-cause':cause}})
    const protect=['Grandeur','Justice','Liberation','Redemption'].includes(name)
    for(const n of ['Blessed Counterstrike','Gruesome Strike','Instrument of Slaughter']){
      assert.equal(!check(h)(feat(n)),n==='Blessed Counterstrike'?protect:!protect,name+' '+n)
    }
    const zeal=feat('Instrument of Zeal')
    assert.equal(!check(h)(zeal),name==='Justice')
    assert.equal(!check(h,['Blessed Counterstrike'])(zeal),protect)
  }
})

test('changing actual devotion and qi spells invalidates dependent choices, including at level two',()=>{
  const h=hero('champion',{picks:picks({4:'Cruelty',6:'Security'}),magic:{special:voidTouch}})
  assert.ok(h.picks.classFeat4&&h.pendingFeats.classFeat6)
  editPF(h,'special',spiritShield)
  assert.ok(h.pendingFeats.classFeat4)
  editPF(h,'picks.classFeat6',feat('Security'))
  assert.ok(h.picks.classFeat6)
  const monk=hero('monk',{classFeat:feat('Qi Spells'),secondFeat:feat('Elemental Fist'),picks:picks({6:'Ki Cutting Sight'})})
  assert.ok(monk.picks.classFeat6)
  editPF(monk,'study.classFeat1_focusSpell','db/ps0nmhclT6aIXgd8')
  assert.ok(monk.pendingFeats.secondFeat&&monk.pendingFeats.classFeat6)
  assert.match(calculatePF(monk).advanced.review.classFeat6,/Внутреннее потрясение/)
  reload(monk)
})

test('all eight dominion epithets open only their own feat and missing choices stay unset on upgrade',()=>{
  const names=['Raise Island','Rejoice in Solstice Storm','Battle Hymn to the Lost','Battle Hymn to the Lost',
    'As a Thousand Soldiers','Raise Island','Forward Gaze Into Life','Rejoice in Solstice Storm']
  for(const [i,[id,name]] of featureOptions.epithet.entries()){
    const h=hero('exemplar',{level:8,study:{classFeature7_epithet:id},picks:picks({8:names[i]})})
    assert.ok(h.picks.classFeat8,name)
    assert.match(editor(h,calculatePF(h),{step:5}),/study.classFeature7_epithet/)
    for(const n of new Set(names))assert.equal(!check(h)(feat(n)),n===names[i],name)
    editPF(h,'study.classFeature7_epithet',shield)
    assert.equal(h.study.classFeature7_epithet,undefined)
    assert.match(calculatePF(h).advanced.review.classFeat8,/Эпитет/)
    editPF(h,'level',6)
    assert.doesNotMatch(editor(h,calculatePF(h),{step:2}),/study.classFeature7_epithet/)
    reload(h)
  }
})

test('thaumaturge reaction comes only from an eligible implement already owned, never from mere dedication',()=>{
  const item=k=>path('thaumaturge',k)
  for(const [k,,name] of classes.thaumaturge.paths[0][1]){
    const h=hero('thaumaturge',{paths:{'thaumaturge-implement':k}})
    assert.equal(!check(h)(feat('Esoteric Reflexes')),['Bell','Shield','Weapon','Amulet'].includes(name),name)
    for(const n of ['Twin Weakness','Share Weakness','Sympathetic Vulnerabilities'])assert.equal(check(h)(feat(n)),'')
  }
  const h=hero('thaumaturge',{paths:{'thaumaturge-implement':item('Tome')},
    study:{classFeature5_implement:item('Tome'),classFeature15_implement:item('Shield')},
    picks:picks({14:'Esoteric Reflexes',16:'Esoteric Reflexes'})})
  assert.equal(h.study.classFeature5_implement,undefined)
  assert.ok(h.pendingFeats.classFeat14&&h.picks.classFeat16)
  assert.ok(calculatePF(h).canBlock)
  editPF(h,'study.classFeature15_implement',item('Lantern'))
  assert.ok(h.pendingFeats.classFeat16)
  assert.equal(calculatePF(h).canBlock,false)
  assert.ok(check(hero('fighter'),['Thaumaturge Dedication'])(feat('Twin Weakness')))
  reload(h)
})

test('witch armaments have independent attacks, including second level and nested witch feats',()=>{
  const names=["Syu Tak-nwa's Skillful Tresses","Syu Tak-nwa's Deadly Hair","Syu Tak-nwa's Hexed Locks","Demon's Hair"]
  const arms="Witch's Armaments"
  const h=hero('witch',{heritage:'dragonblood',ancestryFeat:'feat5731',secondFeat:feat(arms),picks:picks({4:names[0],6:arms,8:arms,10:arms}),
    study:{ancestryFeat1_attack:'claw',classFeat2_witchAttack:'hair',classFeat6_witchAttack:'nails',classFeat8_witchAttack:'teeth'}})
  for(const n of names)assert.equal(check(h)(feat(n)),'')
  assert.ok(h.picks.classFeat4&&h.pendingFeats.classFeat10)
  assert.match(editor(h,calculatePF(h),{step:5}),/study.classFeat2_witchAttack/)
  editPF(h,'study.classFeat2_witchAttack','teeth')
  assert.equal(check(h)('feat8081'),'')
  assert.equal(h.study.classFeat8_witchAttack,undefined)
  assert.ok(h.pendingFeats.classFeat4)
  for(const n of names)assert.match(check(h)(feat(n)),/волосы/)
  reload(h)
  const f=hero('fighter',{folk:[1,3],free:[0,1,3,4],picks:picks({2:'Witch Dedication',4:'Basic Witchcraft'}),
    study:{classFeat4_class:feat(arms),classFeat4_witchAttack:'hair'}})
  assert.equal(check(f)(feat(names[0])),'')
  editPF(f,'study.classFeat4_class','')
  assert.ok(check(f)(feat(names[0])))
  reload(f)
})

test('Warrior of Legend has its own proficiencies, weakness and mandatory slot without mutating a normal fighter',()=>{
  const h=hero('fighter',{level:13,classArchetype:optionalArchetype.fighter,legendWeakness:'piercing',weaponGroup:'sword'})
  const d=calculatePF(h)
  assert.equal(h.picks.classFeat2,optionalArchetype.fighter)
  assert.equal(d.c.ranks.heavy,0)
  assert.deepEqual(d.c.skills,['Атлетика','Акробатика'])
  assert.equal(d.canBlock,false)
  assert.equal(d.passive.weak.piercing,6)
  assert.equal(limit(h),5)
  const {rank}=weaponRanks(h,d.c,[])
  for(const group of ['spear','polearm','sword']){
    const w=Object.values(kit).find(v=>v.group===group&&v.category==='martial')
    assert.ok(w,group)
    assert.equal(rank(w),group==='sword'?3:4)
  }
  assert.match(editor(h,d,{step:2}),/legendWeakness/)
  assert.doesNotMatch(editor(h,d,{step:2}),/data-key="weaponGroup"/)
  reload(h)
  editPF(h,'legendWeakness','toString')
  assert.equal(h.legendWeakness,'')
  editPF(h,'classArchetype','')
  assert.equal(calculatePF(h).c.ranks.heavy,2)
  assert.ok(calculatePF(h).canBlock)
  assert.equal(limit(h),4)
  assert.equal(h.picks.classFeat2,undefined)
  assert.equal(h.pendingFeats.classFeat2,undefined)
  reload(h)
})

test('Seneschal preserves the patron and tradition, replacing the lesson with Manifest Will and a common spell',()=>{
  const key=optionalArchetype.witch
  for(const [patron] of classes.witch.paths[0][1]){
    const h=hero('witch',{level:2,paths:{'witch-patron':patron}})
    const original=calculatePF(h).c
    editPF(h,'classArchetype',key)
    const d=calculatePF(h)
    assert.deepEqual(d.c.chosen[0][7],['db/IqBfoUaWDennHYoZ'])
    assert.equal(d.c.primary,original.primary)
    assert.equal(d.c.magic,original.magic)
    assert.ok(d.c.grants.some(([k])=>k===feat("Witch's Charge")))
    assert.ok(d.magic.extra.labels.length>1)
    editPF(h,'variant',1)
    assert.equal(h.magic.book[0],calculatePF(h).magic.extra.lesson)
    assert.ok(!spells[h.magic.book[0]].rare)
    assert.equal(spells[h.magic.book[0]].rank,1)
    assert.match(editor(h,calculatePF(h),{step:9}),/Заклинание сенешаля/)
    reload(h)
    editPF(h,'classArchetype','')
    assert.deepEqual(calculatePF(h).c.chosen[0][7],original.chosen[0][7])
  }
})

test('old dedications are kept for review rather than silently changing the base class',()=>{
  for(const [job,k] of Object.entries(optionalArchetype)){
    const h=hero(job,{level:4,picks:{classFeat2:k}})
    assert.equal(h.classArchetype,'')
    assert.equal(h.pendingFeats.classFeat2,k)
    assert.match(calculatePF(h).advanced.review.classFeat2,/специализация/)
    editPF(h,'classArchetype',k)
    assert.equal(h.picks.classFeat2,k)
    assert.equal(h.pendingFeats.classFeat2,undefined)
    editPF(h,'profession','rogue')
    assert.equal(h.classArchetype,'')
    assert.equal(h.picks.classFeat2,undefined)
    reload(h)
  }
  const h=hero('rogue',{classArchetype:optionalArchetype.fighter,legendWeakness:'slashing'})
  assert.equal(h.classArchetype,'')
  assert.equal(h.legendWeakness,'')
})

test('only level-appropriate diacritics in the repertoire and stances affecting the aura count',()=>{
  const rank=n=>runes.find(r=>r.level===n&&r.diacritic)
  for(const [name,early] of [[rank(5).name,true],[rank(5).en,true],[rank(13).name,false]]){
    const h=hero('runesmith',{battle:{runes:[name]},picks:picks({6:'Diacritic Fluency',14:'Diacritic Fluency'})})
    assert.equal(!!h.picks.classFeat6,early)
    assert.equal(!!h.picks.classFeat14,!early)
    reload(h)
  }
  const smith=hero('runesmith',{battle:{runes:['Моя руна'],etched:[rank(5).name]}})
  assert.match(check(smith)(feat('Diacritic Fluency')),/репертуар/)
  const k=feat('Imperious Aura'),kin=hero('kineticist')
  assert.ok(check(kin)(k))
  for(const n of ['Drowning Mist','Thermal Nimbus','Sea Glass Guardians'])assert.equal(check(kin,[n])(k),'')
  assert.ok(check(kin,["Assume Earth's Mantle"])(k))
  assert.equal(featRules[k].groups[0][0][1].length,16)
})

test('Scouring Rage needs the damage-changing instinct, Guard’s Fury excludes existing Rage',()=>{
  for(const [id,,name] of classes.barbarian.paths[0][1]){
    const h=hero('barbarian',{paths:{'barbarian-instinct':id},picks:picks({6:'Scouring Rage'})})
    assert.equal(!!h.picks.classFeat6,['Dragon Instinct','Spirit Instinct','Decay Instinct','Elemental Instinct'].includes(name),name)
    assert.match(check(h,['Ulfen Guard Dedication'])(feat("Guard's Fury")),/Ярость/)
  }
  const f=hero('fighter')
  assert.equal(check(f,['Ulfen Guard Dedication'])(feat("Guard's Fury")),'')
  assert.match(check(f,['Ulfen Guard Dedication','Barbarian Dedication'])(feat("Guard's Fury")),/Ярость/)
})

test('bomber discovery and two independent bomb feats open Controlled Blast',()=>{
  const k=feat('Controlled Blast'),dem='Demolitionist Dedication'
  const f=hero('fighter')
  assert.ok(check(f,[dem])(k))
  const efficient=feat('Efficient Alchemy (Alchemist)')
  assert.ok(check(f)(efficient))
  for(const n of ['Advanced Alchemy','Herbalist Dedication','Poisoner Dedication','Munitions Crafter','Morning Side Dishes'])
    assert.equal(check(f,[n])(efficient),'')
  for(const n of ['Directional Bombs','Expanded Splash'])assert.equal(check(f,[dem,n])(k),'')
  for(const [key,,name] of classes.alchemist.paths[0][1]){
    const h=hero('alchemist',{paths:{'alchemist-research-field':key},picks:picks({4:'Efficient Alchemy (Alchemist)',10:'Advanced Efficient Alchemy'})})
    assert.ok(h.picks.classFeat10)
    assert.equal(!check(h,[dem])(k),name==='Bomber')
    editPF(h,'picks.classFeat4','')
    assert.ok(h.pendingFeats.classFeat10)
  }
})

test('a spell, an animist feat or a cleric class must really be present',()=>{
  const echo=feat('Echoing Channel'),voice=feat('Discordant Voice')
  assert.equal(check(hero('bard'))(voice),'')
  assert.ok(check(hero('fighter'))(voice))
  assert.equal(check(hero('cleric'))(echo),'')
  const h=hero('animist')
  assert.ok(check(h)(echo))
  assert.equal(check(h,['Embodiment of the Balance'])(echo),'')
})

test('ancestry features, adopted kin, Beastkin and kobold wing progression come from earlier choices',()=>{
  const animal=hero('fighter',{ancestry:'awakened-animal',heritage:'h289',picks:{ancestryFeat5:'feat5309'}})
  assert.equal(animal.picks.ancestryFeat5,'feat5309')
  const kobold=hero('fighter',{ancestry:'kobold',heritage:'h334',picks:{ancestryFeat5:'feat5621',ancestryFeat9:'feat5627',ancestryFeat17:'feat2392'}})
  assert.equal(calculatePF(kobold).fly,calculatePF(kobold).speed)
  editPF(kobold,'picks.ancestryFeat9','')
  assert.ok(kobold.pendingFeats.ancestryFeat17)
  assert.equal(calculatePF(kobold).fly,undefined)
  const k=feat('Different Worlds'),normal=hero('fighter')
  assert.ok(check(normal)(k))
  assert.equal(check(normal,['Adopted Ancestry'])(k),'')
  for(const heritage of ['aiuvarin','dromaar'])assert.equal(check(hero('fighter',{heritage}))(k),'')
  const beast=hero('fighter',{heritage:'db/GAn2cdhBE9Bqa85s',picks:picks({2:'Werecreature Dedication',4:'Beastkin Resilience'})})
  assert.ok(beast.picks.classFeat4)
  editPF(beast,'heritage','skilled')
  assert.ok(beast.pendingFeats.classFeat4)
  reload(beast)
})

test('a prior undead dedication or a skeleton excludes Lich, a dhampir remains living',()=>{
  const key=feat('Lich Dedication')
  for(const [ancestry,heritage] of [['human','dhampir'],['human','skilled'],['skeleton','h202']]){
    const h=hero('wizard',{ancestry,heritage,trained:['Ремесло'],increases:{3:'Ремесло'},picks:{classFeat12:key}})
    assert.equal(!!h.picks.classFeat12,ancestry==='human')
    for(const n of ['Vampire','Zombie','Mummy','Ghost','Ghoul'])
      assert.match(check(h,[n+' Dedication'])(key),/нежити/)
  }
})

test('legacy and story requirements keep specific checks and guidance in the picker',()=>{
  const cases=['Additional Circus Trick','Perpetual Breadth','Anchoring Aura','Banishing Blow','Scion of Domora Dedication','Rivethun Adept']
  for(const n of cases){
    const rule=featRules[feat(n)]
    assert.ok(rule.events||rule.qualification,n)
    assert.equal(rule.manual,undefined)
  }
  const h=hero('champion')
  assert.match(advancePicker(h,calculatePF(h),'classFeat14'),/Клятва изгоняющего бесов/)
})
