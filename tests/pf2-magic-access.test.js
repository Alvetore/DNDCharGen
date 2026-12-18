import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,spells,classes} from '../pf2-play.js'
import {classFocusGrants,fullRefocus} from '../pf2-tables.js'
import {createPF,readPF,calculatePF,editPF,castPF,undoAction} from '../pf2.js'
import {advancement} from '../pf2-advance.js'
import {editor,sheet} from '../pf2-views.js'
import {refocus,refocusAmount} from '../pf2-magic.js'
import {sheetRoll} from '../pf2-sheet.js'

function lookup(data){
  const ids=new Map(Object.keys(data).map(k=>[pfGuide.book.get('pf/'+k)?.en,k]))
  return name=>{assert.ok(ids.has(name),name);return ids.get(name)}
}
const feat=lookup(abilities),spell=lookup(spells)
const path=(job,name)=>classes[job].paths[0][1].find(x=>x[2]===name)[0]
const picks=list=>Object.fromEntries(Object.entries(list).map(([n,name])=>['classFeat'+n,feat(name)]))
function hero(job,options={}){
  const h=createPF()
  editPF(h,'profession',job)
  return readPF({...h,level:20,...options})
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
function reason(h,n,name){
  const d=calculatePF(h)
  const row=advancement(h,d.c,d.learned,d.folk,'classFeat'+n,true).find(r=>r.k===feat(name))
  assert.ok(row,name)
  return row.reason
}
const focus=h=>calculatePF(h).magic.rows.filter(r=>r.source==='focus')
const cat={ancestry:'catfolk',ancestryFeat:'feat5543',picks:{ancestryFeat5:'feat2318'}}

test('first-level human magic checks the actual class tradition, including variable casters',()=>{
  for(const [job,cantrip,carver] of [['fighter',false,false],['champion',false,false],['wizard',true,false],['cleric',true,true],['druid',true,true]]){
    const h=hero(job,{level:1}),d=calculatePF(h)
    assert.equal(!!d.feats.feat4474,cantrip,job)
    assert.equal(!!d.feats.feat947,carver,job)
  }
  const h=hero('sorcerer',{ancestryFeat:'feat947',paths:{'sorcerer-bloodline':path('sorcerer','Bloodline: Angelic')}})
  assert.equal(h.ancestryFeat,'feat947')
  editPF(h,'paths.sorcerer-bloodline',path('sorcerer','Bloodline: Imperial'))
  assert.equal(h.pendingFeats.ancestryFeat1,'feat947')
  assert.deepEqual(reload(h),h)
  editPF(h,'paths.sorcerer-bloodline',path('sorcerer','Bloodline: Angelic'))
  assert.equal(h.ancestryFeat,'feat947')
})

test('an empty pool is still a pool, psi amps alone are not focus spells, later dedications cannot qualify earlier feats',()=>{
  const psychic=hero('psychic',cat)
  assert.equal(psychic.picks.ancestryFeat5,'feat2318')
  assert.match(reason(psychic,2,'Magic Warrior Dedication'),/фокусировки/)
  const later=hero('fighter',{...cat,picks:{...cat.picks,...picks({6:'Blessed One Dedication'})}})
  assert.equal(later.pendingFeats.ancestryFeat5,'feat2318')
  assert.deepEqual(reload(later),later)
  const h=hero('fighter',{...cat,picks:{...cat.picks,...picks({2:'Blessed One Dedication'})}})
  h.magic.focusUsed=1
  const copy=reload(h)
  assert.equal(calculatePF(copy).magic.focus,0)
  assert.equal(copy.picks.ancestryFeat5,'feat2318')
  const fake=hero('fighter',{...cat,magic:{focusUsed:1,special:'spell1860',archetypes:{psychic:{amp:true}}},study:{classFeat4_focusSpell:'spell1860'}})
  assert.equal(fake.magic,null)
  assert.equal(fake.pendingFeats.ancestryFeat5,'feat2318')
})

test('gnome traditions follow the heritage, never the default spell list or a later gift',()=>{
  const gnome={ancestry:'gnome',heritage:'h249',ancestryFeat:'feat4425',picks:{ancestryFeat5:'feat4430',ancestryFeat9:'feat4432'}}
  const h=hero('wizard',gnome)
  assert.deepEqual(h.picks,gnome.picks)
  assert.ok(h.magic.gifts.every(g=>g.tradition==='arcane'))
  editPF(h,'giftTradition.0','divine')
  assert.deepEqual(h.pendingFeats,gnome.picks)
  assert.match(calculatePF(h).advanced.review.ancestryFeat5,/совпадать/)
  assert.deepEqual(reload(h),h)
  const druid=hero('druid',{...gnome,heritage:'h246',picks:{ancestryFeat5:'feat4430',ancestryFeat9:'feat4433'}})
  assert.equal(druid.picks.ancestryFeat5,'feat4430')
  assert.equal(druid.picks.ancestryFeat9,'feat4433')
  const later=hero('druid',{ancestry:'gnome',picks:{ancestryFeat5:'feat4430',ancestryFeat9:'feat4425'}})
  assert.equal(later.pendingFeats.ancestryFeat5,'feat4430')
})

test('innate prerequisites respect the source, including the elf feat vs heritage distinction',()=>{
  for(const [ancestry,base,next] of [['kitsune','feat2619','feat2624'],['nagaji','feat3984','feat3988'],['elf','feat4410','feat4417']]){
    const slot=ancestry==='elf'?'ancestryFeat9':'ancestryFeat5'
    const options={ancestry,heritage:ancestry==='elf'?'h242':'',picks:{[slot]:next}}
    const h=hero('fighter',{...options,ancestryFeat:base})
    assert.equal(h.picks[slot],next)
    assert.ok(h.magic.gifts.some(g=>g.id===next+'#0'))
    assert.deepEqual(reload(h),h)
    const fake=hero('wizard',{...options,magic:{gifts:h.magic.gifts}})
    assert.equal(fake.pendingFeats[slot],next)
  }
})

test('the spellbook, curriculum, casting ability, slots and proficiency each use their own threshold',()=>{
  const wizard=hero('wizard')
  assert.match(reason(wizard,4,'Linked Focus'),/учебной программы/)
  editPF(wizard,'paths.wizard-arcane-school',path('wizard','School of Battle Magic'))
  assert.equal(reason(wizard,4,'Linked Focus'),'')
  const h=hero('fighter',{folk:[1,3],free:[0,1,3,4],trained:['Мистицизм','Ремесло'],
    increases:{3:'Мистицизм',5:'Ремесло',7:'Мистицизм'},study:{classFeat2_branch:'unified'},
    picks:picks({2:'Wizard Dedication',4:'Basic Wizard Spellcasting',12:'Expert Wizard Spellcasting',16:'Lich Dedication',18:'Drain Soul Cage'})})
  assert.match(reason(h,12,'Lich Dedication'),/6-го ранга · сейчас 3/)
  assert.equal(h.picks.classFeat16,feat('Lich Dedication'))
  // The dedication grants a spellbook but not the wizard's bonded item.
  assert.equal(h.pendingFeats.classFeat18,feat('Drain Soul Cage'))
  assert.match(calculatePF(h).advanced.review.classFeat18,/Магическая связь/)
  assert.doesNotMatch(calculatePF(h).advanced.review.classFeat18,/книга заклинаний/)
  const lich=hero('wizard',{trained:['Ремесло'],increases:{3:'Ремесло'},picks:picks({12:'Lich Dedication',14:'Drain Soul Cage'})})
  assert.equal(lich.picks.classFeat14,feat('Drain Soul Cage'))
  assert.deepEqual(reload(h),h)
  const magus=hero('magus',{picks:picks({6:'Spellmaster Dedication',16:"Master's Counterspell"})})
  assert.match(calculatePF(magus).advanced.review.classFeat16,/Мастер/)
  assert.equal(reason(magus,18,"Master's Counterspell"),'')
  assert.match(reason(hero('fighter'),2,'Shadowcaster Dedication'),/творить заклинания/)
  assert.equal(reason(hero('champion'),2,'Shadowcaster Dedication'),'')
  assert.equal(reason(hero('fighter',{ancestry:'elf',heritage:'h242'}),2,'Shadowcaster Dedication'),'')
})

test('a ranger can learn distinct warden spells, a later Animal Feature never enables Animal Strength retroactively',()=>{
  const start=feat('Initiate Warden'),h=hero('ranger',{classFeat:start,secondFeat:start,
    picks:picks({4:'Advanced Warden',6:'Animal Strength',8:'Advanced Warden',10:'Initiate Warden',12:"Warden's Focus",14:'Initiate Warden'})})
  assert.equal(h.picks.classFeat6,feat('Animal Strength'))
  assert.equal(new Set(focus(h).map(r=>r.key)).size,5)
  assert.equal(calculatePF(h).magic.focusMax,3)
  assert.equal(h.pendingFeats.classFeat14,start)
  assert.match(editor(h,calculatePF(h),{step:5}),/study.classFeat1_focusSpell/)
  editPF(h,'study.classFeat4_focusSpell',spell('Enlarge Companion'))
  assert.equal(h.study.classFeat8_focusSpell,spell('Animal Feature'))
  assert.equal(h.pendingFeats.classFeat6,feat('Animal Strength'))
  assert.deepEqual(reload(h),h)
  h.magic.focusUsed=3
  editPF(h,'study.classFeat4_focusSpell',spell('Animal Feature'))
  assert.equal(h.study.classFeat4_focusSpell,spell('Enlarge Companion'))
  assert.ok(refocus(h))
  assert.equal(h.magic.focusUsed,0)
  editPF(h,'picks.classFeat12','')
  assert.equal(refocusAmount(h),1)
})

test('Vindicator uses divine Wisdom and the ranger proficiency for sheet and assisted attacks',()=>{
  const h=hero('ranger',{paths:{'ranger-hunters-edge':path('ranger','Vindicator')},picks:picks({10:"Vindicator's Judgment"})})
  assert.equal(focus(h).length,2)
  for(const [level,rank] of [[1,1],[9,2],[17,3]]){
    editPF(h,'level',level)
    const d=calculatePF(h),i=d.magic.rows.findIndex(r=>r.key===spell("Vindicator's Mark"))
    const r=d.magic.rows[i],attack=level+rank*2+d.mods[4]
    assert.equal(r.grant.tradition,'Божественная')
    assert.equal(r.grant.dc,10+attack)
    assert.equal(d.magic.dc,r.grant.dc)
    assert.equal(sheetRoll(h,d,'spellAttack:focus:'+i,()=>10).total,10+attack)
    assert.ok(castPF(h,i,{},()=>10))
    assert.equal(h.log.at(-1).bonus,attack)
    assert.deepEqual(reload(h),h)
    undoAction(h)
  }
})

test('monk qi has one shared tradition, correct proficiency and no repeated choice after import',()=>{
  const h=hero('monk',{picks:picks({4:'Qi Spells',6:'Advanced Qi Spells',10:"Wronged Monk's Wrath"})})
  editPF(h,'study.qiTradition','occult')
  editPF(h,'study.classFeat1_focusSpell',spell('Qi Rush'))
  assert.equal(h.study.classFeat4_focusSpell,spell('Inner Upheaval'))
  assert.equal(focus(h).length,4)
  assert.ok(focus(h).every(r=>r.grant.tradition==='Оккультная'&&r.grant.attribute===4))
  assert.equal(calculatePF(h).c.ranks.spellcasting,3)
  assert.match(sheet(h,calculatePF(h),true),/Оккультная/)
  assert.match(sheet(h,calculatePF(h),true),/Заклинания фокусировки/)
  assert.deepEqual(reload(h),h)
  h.study.qiTradition='constructor'
  h.study.classFeat1_focusSpell='constructor'
  const repaired=reload(h)
  assert.equal(repaired.study.qiTradition,'divine')
  assert.equal(repaired.study.classFeat1_focusSpell,spell('Inner Upheaval'))
})

test('Order Explorer alone gives no spell, Order Magic grants it and opens the dependent feat',()=>{
  const h=hero('druid',{paths:{'druid-order':path('druid','Wave Order')},secondFeat:feat('Order Explorer'),
    study:{classFeat2_path:'stormOrder'},picks:picks({4:'Order Magic',6:'Storm Retribution'})})
  assert.equal(h.picks.classFeat6,feat('Storm Retribution'))
  assert.ok(focus(h).some(r=>r.key==='spell1860'))
  editPF(h,'picks.classFeat4','')
  assert.match(calculatePF(h).advanced.review.classFeat6,/Натиск бури/)
  assert.deepEqual(reload(h),h)
})

test('a domain must exist before Domain Focus, a late or stale domain list cannot supply it',()=>{
  const war={paths:{'cleric-doctrine':path('cleric','Warpriest')},domains:['sun']}
  const invalid=hero('cleric',{...war,picks:picks({12:'Domain Focus',14:'Domain Initiate'})})
  assert.equal(invalid.pendingFeats.classFeat12,feat('Domain Focus'))
  assert.deepEqual(reload(invalid),invalid)
  const valid=hero('cleric',{...war,picks:picks({4:'Domain Initiate',12:'Domain Focus'})})
  assert.equal(valid.picks.classFeat12,feat('Domain Focus'))
})

test('all 19 wizard schools require the advanced feat and the runelord has seven distinct initial spells',()=>{
  const tag='wizard-arcane-school',advanced=feat('Advanced School Spell')
  assert.equal(classes.wizard.paths[0][1].length,19)
  for(const [key,,name] of classes.wizard.paths[0][1]){
    const h=hero('wizard',{paths:{[tag]:key},level:8})
    assert.equal(focus(h).length,1,name)
    if(name==='School of Shadow Veils')assert.equal(focus(h)[0].key,spell('The Night is Mine'))
    editPF(h,'picks.classFeat8',advanced)
    assert.equal(focus(h).length,2,name)
    assert.equal(calculatePF(h).magic.focusMax,2)
    if(name==='Runelord'){
      const selected=new Set()
      for(let i=0;i<7;i++){
        editPF(h,'variant',i)
        const [initial,extra]=focus(h)
        selected.add(initial.key)
        assert.equal(extra.key,spell('Personal Runewell'))
        assert.equal(reason(h,4,'Linked Focus'),'')
        assert.deepEqual(reload(h),h)
      }
      assert.equal(selected.size,7)
    }
    editPF(h,'picks.classFeat8','')
    assert.equal(focus(h).length,1)
  }
})

test('a spent non-arcane school spell cannot be erased by switching the sin',()=>{
  const h=hero('wizard',{paths:{'wizard-arcane-school':path('wizard','Runelord')}})
  editPF(h,'variant',6)
  const key=spell('Blistering Invective')
  assert.ok(calculatePF(h).magic.extra.curriculum.includes(key))
  const i=h.magic.ranks.indexOf(spells[key].rank)
  h.magic.spent[i]=key
  const saved=reload(h)
  editPF(saved,'variant',0)
  assert.equal(saved.magic.variant,6)
  assert.equal(saved.magic.spent[i],key)
})

test('multiclass training keeps the original spell list and attribute, including nested class feats',()=>{
  const fighter={folk:[1,3],free:[0,1,3,4]}
  const h=hero('fighter',{...fighter,picks:picks({2:'Ranger Dedication',4:"Basic Hunter's Trick"}),
    study:{classFeat4_class:feat('Initiate Warden')}})
  assert.equal(focus(h)[0].grant.attribute,4)
  editPF(h,'study.classFeat4_class_focusSpell',spell('Magic Hide'))
  assert.equal(focus(h)[0].key,spell('Magic Hide'))
  assert.deepEqual(reload(h),h)
  const wizard=hero('fighter',{...fighter,picks:picks({2:'Wizard Dedication',4:'Arcane School Spell'}),
    study:{classFeat2_branch:path('wizard','School of Battle Magic')}})
  assert.equal(focus(wizard)[0].key,spell('Force Bolt'))
  assert.equal(focus(wizard)[0].grant.attribute,3)
  assert.equal(wizard.magic.ranks.length,0)
  assert.equal(wizard.magic.archetypes.wizard.ranks.length,0)
  assert.deepEqual(reload(wizard),wizard)
})

test('new class focus grants resolve locally and magus conflux spells recharge Spellstrike across a reload',()=>{
  assert.equal(Object.keys(classFocusGrants).length,31)
  for(const [key,g] of Object.entries(classFocusGrants)){
    assert.ok(abilities[key]&&classes[g.job])
    for(const k of g.spells||[])assert.ok(spells[k].owner&&spells[k].rank>0&&pfGuide.book.has('pf/'+k))
  }
  assert.equal(new Set(fullRefocus).size,13)
  for(const k of fullRefocus)assert.ok(abilities[k])
  const h=hero('magus',{secondFeat:feat('Force Fang')})
  h.battle.discharged=true
  const index=calculatePF(h).magic.rows.findIndex(r=>r.key===spell('Force Fang'))
  assert.ok(castPF(h,index,{},()=>3))
  assert.equal(h.battle.discharged,false)
  assert.ok(h.log[0].recharged)
  const saved=reload(h)
  assert.deepEqual(saved,h)
  undoAction(saved)
  assert.equal(saved.battle.discharged,true)
})
