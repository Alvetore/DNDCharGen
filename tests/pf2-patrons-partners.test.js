import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,classes} from '../pf2-play.js'
import {deities,causeTraits,partnerSources,otherCasting} from '../pf2-tables.js'
import {readPF,createPF,editPF,calculatePF,moveArchetypes,normalizePF} from '../pf2.js'
import {requirementsAt} from '../pf2-advance.js'
import {sanctity,faithLocked} from '../pf2-faith.js'
import {editor,advancePicker,sheet} from '../pf2-views.js'
import {evo,familiarSlots} from '../pf2-bonds.js'
import {configurePartner,partnerRequirement} from '../pf2-companions.js'
import {animals} from '../pf2-companion-data.js'
import {partnerForm} from '../pf2-companion-views.js'

const feats=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k).en,k]))
function feat(en){assert.ok(feats.has(en),en);return feats.get(en)}
const deity=name=>Object.keys(deities).find(k=>deities[k].en===name)
const path=(job,en)=>classes[job].paths.flatMap(([,paths])=>paths).find(o=>o[2]===en)[0]
const make=(profession,options={},picks={})=>readPF({...createPF(),profession,level:20,
  picks:Object.fromEntries(Object.entries(picks).map(([n,name])=>['classFeat'+n,feat(name)])),...options})
const reload=h=>assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
const review=(h,n)=>calculatePF(h).advanced.review['classFeat'+n]
const pick=(h,n,name)=>editPF(h,'picks.classFeat'+n,feat(name))
const worship=(h,en)=>editPF(h,'deity',en?deity(en):'')
const trait=h=>sanctity(h).trait
function animal(h,model,extra={}){
  assert.ok(configurePartner(h,calculatePF(h),'animal',{model,...extra}))
  normalizePF(h)
}
const horse='ac/8gSeDqJLLQRlQWis',wolf='ac/vbBkKVl9tgnVasFU'
const nature={trained:['Природа']}
const beast='Beastmaster Dedication',more='Additional Companion',mature='Mature Beastmaster Companion'

test('all patrons distinguish worship, optional and mandatory sanctification, and allow only legal choices',()=>{
  const cleric=make('cleric',{level:2}),fighter=make('fighter',{level:2})
  assert.equal(Object.keys(deities).length,476)
  for(const [key,d] of Object.entries(deities)){
    editPF(fighter,'deity',key)
    editPF(cleric,'deity',key)
    assert.equal(trait(fighter),'')
    const required=d.sanctify?.modal==='must'?d.sanctify.what[0]:''
    assert.equal(trait(cleric),required,d.en)
    for(const v of ['holy','unholy','']){
      editPF(cleric,'sanctification','')
      editPF(cleric,'sanctification',v)
      assert.equal(trait(cleric),required||(d.sanctify?.what.includes(v)?v:''),d.en)
    }
  }
  assert.equal(trait(make('cleric',{deity:deity('Pharasma'),sanctification:'holy'})),'')
  assert.equal(trait(make('cleric',{deity:deity('Abadar'),sanctification:'__proto__'})),'')
})

test('champion cause, permitted trait and conflicting deity are shown without overwriting the chosen cause',()=>{
  for(const [id,,name] of classes.champion.paths[0][1]){
    const h=make('champion',{deity:deity('Abadar'),paths:{'champion-cause':id}})
    assert.equal(trait(h),causeTraits[id]||'',name)
    assert.equal(sanctity(h).conflict,'')
    if(causeTraits[id]){
      worship(h,'Pharasma')
      assert.equal(h.paths['champion-cause'],id)
      assert.match(editor(h,calculatePF(h),{step:2}),/Для призвания нужно/)
      assert.equal(trait(h),'')
    }
    reload(h)
  }
  const h=make('champion',{deity:deity('Abadar'),paths:{'champion-cause':path('champion','Justice')}})
  editPF(h,'sanctification','holy')
  pick(h,4,'Aura of Courage')
  assert.equal(h.picks.classFeat4,feat('Aura of Courage'))
  editPF(h,'sanctification','unholy')
  assert.equal(h.pendingFeats.classFeat4,feat('Aura of Courage'))
  assert.match(review(h,4),/святое освящение/)
  pick(h,4,'Aura of Despair')
  assert.equal(h.picks.classFeat4,feat('Aura of Despair'))
  assert.match(sheet(h,calculatePF(h)),/Нечестивое/)
  reload(h)
})

test('deity prerequisites respect named alternatives, exclusions and the patron font instead of the personal one',()=>{
  const h=make('fighter')
  const check=(name,ranks={})=>requirementsAt(h,calculatePF(h).c,20,new Set(),ranks,[3,3,3,3,3,3])(feat(name))
  assert.match(check('Chosen of Lamashtu'),/Ламашту/)
  worship(h,'Lamashtu')
  assert.equal(check('Chosen of Lamashtu'),'')
  for(const en of ['Torag','Angradd']){
    worship(h,en)
    assert.equal(check('Forge-Blessed Shot'),'')
  }
  worship(h,'Walkena')
  assert.match(check('Bright Lion Dedication',{Скрытность:1}),/Уокена/)
  worship(h,'Abadar')
  assert.equal(h.font,'')
  assert.equal(check('Bless Tonic',{Ремесло:3}),'')
  assert.equal(check('Bless Toxin',{Ремесло:3}),'')
  assert.equal(check('Mortal Herald Dedication',{Общество:3}),'')
  assert.equal(check('Mortal Herald Dedication',{Религия:3}),'')
  assert.match(check('Mortal Herald Dedication',{Общество:2}),/Мастер/)
  worship(h,'Pharasma')
  assert.match(check('Bless Toxin',{Ремесло:3}),/ранящий/)
  assert.match(check('Sanctify Water',{Религия:2}),/освящение/)
  reload(h)
})

test('dedication sanctification is not retroactive and a feat can grant a trait without a cleric class',()=>{
  const h=make('fighter',{deity:deity('Milani')},{2:'Rose Warden Dedication',4:'Holy Bloom'})
  assert.equal(trait(h),'holy')
  const check=(picks)=>requirementsAt(h,calculatePF(h).c,4,new Set(Object.values(picks)),{},[],picks)(feat('Divine Castigation'))
  assert.equal(check(h.picks),'')
  assert.match(check({classFeat2:h.picks.classFeat2}),/освящение/)
  worship(h,'Torag')
  assert.equal(trait(h),'')
  assert.match(review(h,2),/Милани/)
  assert.ok(h.pendingFeats.classFeat4)
  assert.match(advancePicker(h,calculatePF(h),'classFeat2'),/data-value="deity.classFeat2\./)
  reload(h)
  const multi=make('fighter',{deity:deity('Droskar'),folk:[0,5],free:[0,1,3,5]},{2:'Champion Dedication'})
  assert.equal(trait(multi),'unholy')
  editPF(multi,'study.classFeat2_branch',path('champion','Grandeur'))
  assert.match(sanctity(multi).conflict,/святое/)
  assert.ok(moveArchetypes(multi))
  assert.match(sanctity(multi).conflict,/святое/)
  reload(multi)
})

test('early skills survive a temporary loss of a patron requirement and can be explicitly replaced',()=>{
  const h=make('rogue',{level:2,skillFeat:'Боевая медицина',secondSkill:'Безбожное исцеление'})
  assert.equal(h.secondSkill,'Безбожное исцеление')
  worship(h,'Milani')
  assert.notEqual(h.secondSkill,'Безбожное исцеление')
  assert.equal(h.pendingFeats.secondSkill,'Безбожное исцеление')
  assert.match(editor(h,calculatePF(h),{step:5}),/Нельзя иметь божество/)
  reload(h)
  worship(h,'')
  assert.equal(h.secondSkill,'Безбожное исцеление')
  worship(h,'Pharasma')
  editPF(h,'secondSkill',h.secondSkill)
  worship(h,'')
  assert.notEqual(h.secondSkill,'Безбожное исцеление')
  const rogue=make('rogue',{trained:['Религия'],expert:'Религия',deity:deity('Pharasma')})
  const water=()=>calculatePF(rogue).learned.slots.secondSkill.options.includes('Освятить воду')
  assert.equal(water(),false)
  worship(rogue,'Milani')
  assert.equal(water(),true)
})

test('old Red Mantis casting saves retain their required patron and spells, and an explicit choice wins',()=>{
  const key=feat('Red Mantis Assassin Dedication')
  const h=make('fighter',{level:4,trained:['Религия'],deity:deity('Achaekek'),picks:{classFeat2:key,classFeat4:otherCasting[key].basic}})
  assert.ok(h.magic.archetypes.mantis)
  const raw=structuredClone(h)
  delete raw.sanctification
  raw.deity=''
  const restored=readPF(raw)
  assert.deepEqual(restored.magic,h.magic)
  assert.equal(restored.deity,h.deity)
  assert.equal(readPF({...raw,deity:deity('Torag')}).pendingFeats.classFeat2,key)
  assert.equal(readPF({...raw,sanctification:''}).pendingFeats.classFeat2,key)
  restored.magic.archetypes.mantis.spent[0]='spell1528'
  assert.equal(faithLocked(restored),true)
  worship(restored,'Pharasma')
  assert.equal(restored.deity,h.deity)
})

test('ranger and druid use their own companion feat progression, not another class with the same label',()=>{
  for(const [job,first,opts] of [
    ['ranger','Animal Companion (Ranger)',{classFeat:feat('Animal Companion (Ranger)')}],
    ['druid','Animal Companion',{paths:{'druid-order':path('druid','Animal Order')}}]
  ]){
    const who=job==='ranger'?'Ranger':'Druid'
    const chain=['Mature Animal Companion','Incredible Companion','Specialized Companion'].map(s=>s+' ('+who+')')
    const h=make(job,opts,{6:chain[0],10:chain[1],16:chain[2]})
    assert.equal(abilities[feat(chain[0])][4][0][0],feat(first))
    assert.equal(h.picks.classFeat16,feat(chain[2]))
    editPF(h,'picks.classFeat6','')
    assert.equal(h.pendingFeats.classFeat10,feat(chain[1]))
    assert.equal(h.pendingFeats.classFeat16,feat(chain[2]))
    reload(h)
  }
})

test('a later companion cannot qualify earlier feats, a manual grant has a validated starting level',()=>{
  const h=make('fighter',nature,{2:'Nidalese Horselord Dedication',8:beast})
  animal(h,horse)
  assert.match(review(h,2),/Нужен верный зверь/)
  assert.match(partnerForm(h,calculatePF(h),'animal'),/name="externalAt"/)
  animal(h,horse,{externalAt:3})
  pick(h,2,'Nidalese Horselord Dedication')
  assert.ok(h.pendingFeats.classFeat2)
  animal(h,horse,{externalAt:2})
  pick(h,2,'Nidalese Horselord Dedication')
  assert.ok(h.picks.classFeat2)
  reload(h)
  const copy=structuredClone(h)
  copy.partners.animal.externalAt='1'
  assert.equal(readPF(copy).pendingFeats.classFeat2,feat('Nidalese Horselord Dedication'))
  animal(h,wolf)
  assert.match(review(h,2),/лошадь/)
})

test('the 108 profiles and their 158 attacks keep the source distinctions including claw and talon',()=>{
  const h=make('fighter',nature,{2:beast}),d=calculatePF(h)
  const taken=new Set(Object.values(h.picks))
  assert.equal(Object.values(partnerSources).flat().length,67)
  for(const key of Object.values(partnerSources).flat())assert.ok(abilities[key])
  const match=key=>!partnerRequirement(h,d.c,10,taken,key)
  assert.equal(match('foot'),false)
  let count=0
  for(const [model,entry] of Object.entries(animals)){
    configurePartner(h,d,'animal',{model})
    const strikes=entry[4],names=strikes.map(t=>t[4])
    count+=strikes.length
    assert.ok(names.every(Boolean))
    assert.equal(match('foot'),names.some(x=>['foot','talon','hoof'].includes(x)),entry[0])
    assert.equal(match('claw'),names.some(x=>['claw','claws','talon','fist','pincer'].includes(x)),entry[0])
    assert.equal(match('jaws'),names.some(x=>['jaws','fangs'].includes(x)),entry[0])
    assert.equal(match('tail'),names.includes('tail'),entry[0])
    assert.equal(match('horn'),names.some(x=>['antler','head','horn'].includes(x)),entry[0])
    assert.equal(match('agile'),strikes.some(t=>t[2].some(x=>x==='agile'||x==='finesse')),entry[0])
  }
  assert.equal(count,158)
})

test('a Beastmaster counts up to four animals, checks calls and size at the feat level and keeps the selected animal',()=>{
  const h=make('fighter',{...nature,partners:{animal:{model:horse,stage:1}}},
    {2:beast,4:mature,6:'Bestial Protection',8:more,10:'Running Kick',12:"Beastmaster's Call",14:more,16:'Lead the Pack',18:more,20:more})
  assert.equal(calculatePF(h).advanced.pack,4)
  assert.equal(Object.keys(h.picks).length,9)
  assert.match(review(h,20),/четыре/)
  assert.ok(moveArchetypes(h))
  assert.equal(calculatePF(h).advanced.pack,4)
  reload(h)
  const single=make('fighter',{...nature,partners:{animal:{model:horse,stage:3}}},{2:beast,6:'Bestial Protection',8:mature,12:"Beastmaster's Call"})
  assert.match(review(single,6),/Большой/)
  assert.match(review(single,12),/два верных зверя/)
  assert.match(advancePicker(single,calculatePF(single),'classFeat10'),/data-value="animal.classFeat10\./)
  const ranger=make('ranger',{classFeat:feat('Animal Companion (Ranger)')},{2:beast,4:more,6:'Swift Guardian',8:more,10:more})
  assert.equal(calculatePF(ranger).advanced.pack,4)
  assert.ok(ranger.picks.classFeat6)
  assert.match(review(ranger,10),/четыре/)
})

test('construct improvements require a construct and the correct inventor feat, including suspended first-level choices',()=>{
  const clever='No! No! I Created You!'
  const h=make('inventor',{paths:{'inventor-innovation':path('inventor','Construct Innovation')},classFeat:feat(clever)},
    {4:'Advanced Construct Companion',8:'Incredible Construct Companion',14:'Paragon Companion'})
  assert.equal(h.classFeat,feat(clever))
  assert.equal(h.picks.classFeat14,feat('Paragon Companion'))
  editPF(h,'paths.inventor-innovation',path('inventor','Armor Innovation'))
  assert.equal(h.pendingFeats.classFeat,feat(clever))
  assert.match(review(h,4),/конструкт/)
  assert.match(review(h,14),/Невероятный конструкт/)
  assert.match(editor(h,calculatePF(h),{step:5}),/Прежняя черта/)
  reload(h)
  editPF(h,'paths.inventor-innovation',path('inventor','Construct Innovation'))
  assert.equal(h.classFeat,feat(clever))
  assert.ok(!h.pendingFeats.classFeat)
  reload(h)
})

test('Familiar Sage and Master can follow each other, share two required feats and grant the right familiar abilities',()=>{
  const master='Familiar Master Dedication',sage='Familiar Sage Dedication'
  const h=make('wizard',{}, {2:master,4:sage,6:'Familiar Mascot',8:'Familiar Conduit',10:'Incredible Familiar (Familiar Master)',12:'Blessed One Dedication'})
  assert.equal(Object.keys(h.picks).length,6)
  assert.equal(familiarSlots(h,calculatePF(h)),6)
  assert.equal(calculatePF(h).advanced.lines.filter(t=>t[2]===feat('Enhanced Familiar')).length,1)
  reload(h)
  const reverse=make('witch',{}, {4:sage,6:master,8:'Blessed One Dedication'})
  assert.ok(reverse.picks.classFeat6)
  assert.match(review(reverse,8),/две черты/)
  assert.equal(familiarSlots(reverse,calculatePF(reverse)),8)
  const none=make('fighter',{}, {4:sage})
  assert.match(review(none,4),/фамильяр/)
  const wizard=make('wizard',{paths:{'wizard-arcane-thesis':path('wizard','Improved Familiar Attunement')}},{2:master})
  assert.ok(calculatePF(wizard).advanced.enhancedFamiliar)
})

test('eidolon strike requires both the evolution and a shove or trip trait',()=>{
  const h=make('summoner',{evolution:evo.weapon,partners:{eidolon:{trait:'Толчок'}}},{10:'Weighty Impact'})
  assert.ok(h.picks.classFeat10)
  assert.ok(configurePartner(h,calculatePF(h),'eidolon',{trait:'Захват'}))
  normalizePF(h)
  assert.match(review(h,10),/Толчок/)
  assert.ok(configurePartner(h,calculatePF(h),'eidolon',{trait:'Опрокидывание'}))
  pick(h,10,'Weighty Impact')
  assert.ok(h.picks.classFeat10)
  editPF(h,'evolution',evo.heart)
  assert.ok(h.pendingFeats.classFeat10)
  reload(h)
})
