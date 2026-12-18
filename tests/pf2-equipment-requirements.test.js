import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,armor,kit} from '../pf2-play.js'
import {featRules,otherCasting,weaponFamiliarity} from '../pf2-tables.js'
import {readPF,createPF,editPF,calculatePF,beginDay} from '../pf2.js'
import {requirementsAt} from '../pf2-advance.js'
import {armorRankFor} from '../pf2-effects.js'
import {editor,advancePicker,sheet} from '../pf2-views.js'

const ids=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k).en,k]))
function feat(en){assert.ok(ids.has(en),en);return ids.get(en)}
const picks=names=>Object.fromEntries(Object.entries(names).map(([n,name])=>['classFeat'+n,feat(name)]))
const make=(profession,options={})=>readPF({...createPF(),profession,level:20,...options})
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const pick=(h,n,name)=>editPF(h,'picks.classFeat'+n,feat(name))
const review=(h,n)=>calculatePF(h).advanced.review['classFeat'+n]
const check=(h,n,prior=[],ranks={})=>requirementsAt(h,calculatePF(h).c,n,new Set(prior.map(feat)),ranks,[4,4,4,4,4,4])
const blade='db/JuR0cug2xq4sWxHR',saber='db/wkzxLpSe7LN6c5Ld',training='talent5239'
const archer='Eldritch Archer Dedication',gunner='Beast Gunner Dedication',butterfly='Butterfly Blade Dedication'

test('weapon groups use proficiency at the chosen level, without consulting the readied weapon',()=>{
  const h=make('wizard',{kit:'fist',trained:['Ремесло'],picks:picks({6:archer,12:archer})})
  assert.equal(h.pendingFeats.classFeat6,feat(archer))
  assert.match(review(h,6),/Лук или арбалет · Эксперт/)
  assert.equal(h.picks.classFeat12,feat(archer))
  assert.match(check(h,6,[],{Ремесло:1})(feat(gunner)),/Огнестрельное.*Эксперт/)
  assert.equal(check(h,11,[],{Ремесло:1})(feat(gunner)),'')
  const fighter=make('fighter',{kit:'fist',weaponGroup:'sword'})
  assert.equal(check(fighter,6)(feat(butterfly)),'')
  assert.equal(check(fighter,12,['Staff Acrobat Dedication'])(feat('Whirlwind Stance')),'')
  const monk=make('monk',{kit:blade,classFeat:feat('Monastic Weaponry'),picks:picks({4:butterfly,6:'Advanced Monastic Weaponry',8:butterfly})})
  assert.equal(monk.pendingFeats.classFeat4,feat(butterfly))
  assert.equal(monk.picks.classFeat8,feat(butterfly))
  assert.equal(calculatePF(monk).attackRank,3)
  assert.deepEqual(reload(monk),monk)
})

test('martial firearms, one-handed firearms and mixed skill requirements remain distinct',()=>{
  const h=make('wizard'),agent=feat('Alkenstar Agent Dedication')
  assert.match(check(h,2)(agent),/Обман/)
  assert.equal(check(h,2,[],{Обман:1})(agent),'')
  assert.equal(check(h,2,[],{Обман:1,Исполнение:1})(feat('Pistol Phenom Dedication')),'')
  const armed=feat('Armed And Armored')
  assert.match(check(h,20)(armed),/Воинское огнестрельное/)
  const pistol=Object.values(kit).find(w=>w.uncommon&&w.oneHand&&w.category==='martial')
  const one=make('wizard',{ancestryFeat:'feat4480',study:{ancestryFeat1_weapon:pistol.ref}})
  assert.match(requirementsAt(one,calculatePF(one).c,20,new Set(['feat4480']),{},[],{},new Set(),one.study)(armed),/Воинское огнестрельное/)
  assert.doesNotMatch(check(make('gunslinger'),20)(armed),/Воинское огнестрельное/)
  assert.ok(Object.values(kit).some(w=>w.oneHand&&w.category==='simple'))
  assert.match(check(h,20)(feat('Hair Trigger')),/Стрелок/)
  assert.equal(check(make('gunslinger'),20)(feat('Hair Trigger')),'')
})

test('weapon proficiency repeats independently, never grants every advanced weapon, and rejects forged choices',()=>{
  const h=make('wizard',{level:10,heritage:'versatile',general:training,ancestryFeat:'feat4476',bonusGeneral:training,kit:blade,
    picks:{generalFeat3:training,...picks({4:butterfly})},study:{generalFeat1_weapon:blade,bonusGeneral1_weapon:saber,generalFeat3_weapon:blade}})
  assert.equal(h.study.generalFeat1_weapon,'martial')
  assert.equal(h.study.bonusGeneral1_weapon,saber)
  assert.equal(h.study.generalFeat3_weapon,blade)
  assert.equal(h.picks.classFeat4,feat(butterfly))
  assert.equal(calculatePF(h).attackRank,1)
  editPF(h,'level',11)
  const d=calculatePF(h)
  assert.equal(d.protection.martial,2)
  assert.equal(d.protection.advanced,0)
  assert.equal(d.attackRank,2)
  assert.match(editor(h,d,{step:0}),/study.bonusGeneral1_weapon/)
  assert.match(editor(h,d,{step:5}),/study.generalFeat3_weapon/)
  for(const key of [saber,'gear/dagger','constructor',{},[blade]]){
    const bad=readPF({...h,study:{...h.study,generalFeat3_weapon:key}})
    assert.equal(bad.study.generalFeat3_weapon,undefined)
    assert.equal(calculatePF(bad).attackRank,0)
    assert.equal(bad.pendingFeats.classFeat4,feat(butterfly))
  }
  editPF(h,'study.generalFeat3_weapon','')
  assert.match(review(h,4),/Меч-бабочка/)
  editPF(h,'study.generalFeat3_weapon',blade)
  assert.match(review(h,4),/Подтвердите/)
  pick(h,4,butterfly)
  assert.deepEqual(reload(h),h)
})

test('ancestral access and the exact uncommon weapon affect class feats and attacks',()=>{
  const h=make('ranger',{level:13,kit:blade,ancestryFeat:'feat4480',study:{ancestryFeat1_weapon:blade},
    picks:{...picks({4:butterfly}),ancestryFeat13:'feat78'}})
  assert.equal(h.picks.ancestryFeat13,'feat78')
  assert.equal(calculatePF(h).attackRank,calculatePF(h).protection.martial)
  editPF(h,'study.ancestryFeat1_weapon','gear/dagger')
  assert.equal(h.study.ancestryFeat1_weapon,undefined)
  assert.equal(h.pendingFeats.ancestryFeat13,'feat78')
  assert.equal(h.pendingFeats.classFeat4,feat(butterfly))
  const monk=make('monk'),ancestral=feat('Ancestral Weaponry')
  assert.equal(check(monk,2,['Monastic Weaponry','Elven Weapon Familiarity'])(ancestral),'')
  assert.match(check(monk,2,['Monastic Weaponry','Wayang Weapon Familiarity'])(ancestral),/признаком народа/)
  assert.equal(Object.values(weaponFamiliarity).filter(r=>r.access).length,20)
  assert.deepEqual(featRules.feat2441.groups,[[['feat',feat('Tengu Weapon Familiarity')]]])
  assert.equal(make('wizard',{ancestryFeat:'feat4480',study:{ancestryFeat1_weapon:blade}}).study.ancestryFeat1_weapon,undefined)
})

test('a patron grants its favored weapon to a cleric or champion, not to every worshipper',()=>{
  const mantis='Red Mantis Assassin Dedication'
  for(const profession of ['cleric','champion','wizard']){
    const h=make(profession,{level:4,deity:'db/51kMMWaT6CqpGlGk',kit:saber,picks:picks({2:mantis})})
    assert.equal(calculatePF(h).attackRank,profession==='wizard'?0:1)
    assert.equal(h.picks.classFeat2,profession==='wizard'?undefined:feat(mantis))
    assert.deepEqual(reload(h),h)
  }
})

test('Armiger’s Protection grants only the named pieces and scales without backdating expertise',()=>{
  const breast='db/LF7HSNnlGxLJyDZS',plate='db/lCgXeV52eYYl5cUX',half='db/U6XqhSFUUowHnnkk',full='db/Gq1cZWSKOtJhKd2p'
  const start={2:'Hellknight Dedication',4:"Armiger's Protection"}
  const h=make('ranger',{level:14,armor:plate,picks:picks({...start,6:'Hellknight Preferment',8:'Hellknight Mobility',14:'Hellknight Mobility'})})
  const d=calculatePF(h)
  assert.equal(h.armor,plate)
  assert.equal(armorRankFor(d.protection,armor[plate]),2)
  assert.equal(armorRankFor(d.protection,armor[half]),2)
  assert.equal(armorRankFor(d.protection,armor[full]),0)
  assert.ok(h.picks.classFeat6&&h.picks.classFeat14)
  assert.match(review(h,8),/Эксперт.*Обучен/)
  assert.match(editor(h,d,{step:6}),new RegExp(half))
  assert.notEqual(readPF({...h,armor:full}).armor,full)
  const w=make('wizard',{level:13,armor:breast,picks:picks({...start,6:'Hellknight Signifer Preferment',8:'Hellknight Preferment'})})
  assert.equal(w.armor,breast)
  assert.equal(calculatePF(w).protection.medium,0)
  assert.equal(armorRankFor(calculatePF(w).protection,armor[breast]),2)
  assert.notEqual(readPF({...w,armor:'breastplate'}).armor,'breastplate')
  assert.ok(w.picks.classFeat6)
  assert.match(review(w,8),/Латы/)
  assert.deepEqual(reload(w),w)
})

test('all nine animal forms use only animal attacks, size and movement; changing form suspends incompatible feats',()=>{
  const names=['Feral Toss','Feral Lunge','Feral Scramble','Dire Growth','Wings of the Moon','Pouncing Transformation','Shared Tide']
  const matrix={werebat:'134',werebear:'1235',wereboar:'035',werecrocodile:'136',weremoose:'035',wererat:'125',wereshark:'136',weretiger:'1235',werewolf:'135'}
  const h=make('fighter',{level:12,picks:picks({2:'Werecreature Dedication',10:names[1],12:names[6]}),study:{classFeat2_shape:'wereshark'}})
  for(const [key,expected] of Object.entries(matrix)){
    const x=readPF({...h,study:{classFeat2_shape:key}})
    const allowed=requirementsAt(x,calculatePF(x).c,12,new Set([x.picks.classFeat2]),{},[],x.picks,new Set(),x.study)
    assert.equal(names.map((name,i)=>allowed(feat(name))?'':i).join(''),expected,key)
  }
  const d=calculatePF(h)
  assert.match(editor(h,d,{step:5}),/плавание 35 фт/)
  for(const paper of [false,true])assert.match(sheet(h,d,paper),/Звериный облик · Акула/)
  editPF(h,'study.classFeat2_shape','werewolf')
  assert.ok(h.picks.classFeat10)
  assert.match(review(h,12),/плавания.*Волк/)
  editPF(h,'study.classFeat2_shape','constructor')
  assert.equal(h.study.classFeat2_shape,undefined)
  assert.match(review(h,10),/укажите при посвящении/)
  assert.deepEqual(reload(h),h)
})

test('living vessel accepts only the chosen entity and no implicit default',()=>{
  const cases={demon:'Exude Demonic Corruption',fey:"Fey's Trickery",aberration:'Warped Constriction',outer:'Warped Constriction'}
  for(const [key,name] of Object.entries(cases)){
    const h=make('fighter',{level:8,picks:picks({2:'Living Vessel Dedication',8:name}),study:{classFeat2_entity:key}})
    assert.equal(h.picks.classFeat8,feat(name))
    editPF(h,'study.classFeat2_entity','other')
    assert.match(review(h,8),/Другая сущность/)
    assert.equal(h.picks.classFeat8,undefined)
    const old=readPF({...h,study:{}})
    assert.match(review(old,8),/укажите при посвящении/)
    assert.deepEqual(reload(old),old)
  }
})

test('companions require a grant; wings, flight and dragon support are distinct',()=>{
  const makePet=model=>({animal:{model,enabled:false}})
  const h=make('fighter',{trained:['Природа'],folk:[1,5],partners:makePet('ac/HKhug57z7GS07TM7'),
    picks:picks({2:'Drake Rider Dedication',4:'Winged Leap',6:'War Rider Stance'})})
  assert.ok(h.picks.classFeat4&&h.picks.classFeat6)
  const wolf=readPF({...h,partners:makePet('ac/vbBkKVl9tgnVasFU')})
  assert.match(review(wolf,4),/Ездовой/)
  assert.match(review(wolf,6),/уроном от поддержки/)
  assert.match(advancePicker(wolf,calculatePF(wolf),'classFeat4'),/Спутник/)
  for(const [model,valid] of [['ac/UAYfpvQykPEDngco',false],['ac/HKhug57z7GS07TM7',true],['ac/Qwm9g6hS7f45sAIj',true],['ac/2nVLooSZdV9tJw9E',false]]){
    const x=make('fighter',{partners:makePet(model)})
    assert.equal(!check(x,12,['Beastmaster Dedication'])(feat('Billowing Wings')),valid)
    assert.match(check(x,12)(feat('Billowing Wings')),/Нужен верный зверь/)
  }
})

test('a captain may have a familiar, but companion restrictions work both ways',()=>{
  const captain=feat('Captain Dedication')
  const h=make('fighter',{partners:{animal:{externalAt:4,enabled:false},familiar:{externalAt:1}}})
  assert.equal(check(h,2)(captain),'')
  assert.match(check(h,4)(captain),/спутника/)
  for(const name of ['Beastmaster Dedication','Prototype Companion','Undead Master Dedication']){
    assert.match(check(h,2,[name])(captain),/спутника/)
    assert.match(check(h,20,['Captain Dedication'])(feat(name)),/Капитан/)
  }
})

test('named terrain is player-confirmed from existing Lore; a willing ally remains a legal alternative',()=>{
  const h=make('fighter',{level:6,picks:{skillFeat4:feat('Ambush Tactics')}})
  const d=calculatePF(h),field=d.advanced.training.find(t=>t.id==='skillFeat4_topic')
  assert.equal(field.key,'')
  assert.match(field.hint,/местностью/)
  editPF(h,'study.skillFeat4_topic',field.list[1][0])
  assert.equal(h.study.skillFeat4_topic,field.list[1][0])
  editPF(h,'study.skillFeat4_topic','Знание · Несуществующее')
  assert.equal(h.study.skillFeat4_topic,undefined)
  assert.match(check(h,4)(feat('Ambush Tactics')),/Знание/)
  assert.equal(check(h,8)(feat('Golem Grafter Dedication')),'')
  assert.equal(featRules[feat('Golem Grafter Dedication')].qualification,'grafter')
})

test('legacy spell lists remain dormant until a legal dedication and tier are reconfirmed',()=>{
  const id=feat(gunner),basic=otherCasting[id].basic
  const h=make('wizard',{level:14,trained:['Ремесло'],picks:{classFeat12:id,classFeat14:basic},study:{classFeat12_attribute:'5',classFeat12_tradition:'primal'}})
  const original=h.magic.archetypes.gunner
  original.spent[0]=original.book[0]
  const bad=readPF({...h,picks:{classFeat6:id,classFeat8:basic}})
  assert.equal(bad.magic.archetypes,undefined)
  assert.deepEqual(bad.deferredMagic.gunner.book,original.book)
  assert.deepEqual(reload(bad),bad)
  editPF(bad,'picks.classFeat12',id)
  assert.equal(bad.study.classFeat12_attribute,'5')
  assert.equal(bad.study.classFeat12_tradition,'primal')
  assert.deepEqual(bad.magic.archetypes.gunner.ranks,[])
  const fixed=reload(bad)
  editPF(fixed,'picks.classFeat14',basic)
  assert.deepEqual(fixed.magic.archetypes.gunner.book,original.book)
  assert.deepEqual(fixed.magic.archetypes.gunner.spent,original.spent)
  beginDay(bad)
  assert.ok(bad.deferredMagic.gunner.spent.every(k=>!k))
  editPF(fixed,'picks.classFeat6','')
  editPF(fixed,'picks.classFeat8','')
  assert.equal(fixed.deferredMagic,undefined)
  assert.deepEqual(reload(fixed),fixed)
})
