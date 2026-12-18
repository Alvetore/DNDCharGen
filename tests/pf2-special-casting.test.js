import test from 'node:test'
import assert from 'node:assert/strict'
import {readPF,createPF,editPF,calculatePF,packPF,castPF,undoAction,beginDay,moveArchetypes} from '../pf2.js'
import {abilities,spells,classes,traditions,traditionKeys} from '../pf2-play.js'
import {coldSpells,otherCasting,pathMagic} from '../pf2-tables.js'
import {pfGuide} from '../pf2-book.js'
import {spellChoices,selectSpell} from '../pf2-magic.js'
import {spellEditor,magicSheet,spellPicker} from '../pf2-magic-views.js'
import {sheet} from '../pf2-views.js'
import {advancement} from '../pf2-advance.js'

const ids=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k)?.en,k]))
const pick=(h,n,key)=>editPF(h,'picks.classFeat'+n,ids.get(key))
const hero=(level=20,profession='fighter')=>{
 const h=readPF({...createPF(),level,folk:[3,5],free:[0,3,4,5],origin:[0,4],trained:['Мистицизм','Природа','Религия','Ремесло']})
 if(profession!=='fighter')editPF(h,'profession',profession)
 return h
}
const ruleFor=job=>Object.entries(otherCasting).find(([k,r])=>r.job===job)
function build(job,level=20,profession='fighter'){
 let h=hero(level,profession)
 if(profession==='wizard')editPF(h,'paths.wizard-arcane-school','unified')
 if(job==='gelid')packPF(h,'db/e6lhw1SPdq3koAqG',1)
 if(job==='halcyon')pick(h,2,'Magaambyan Attendant Dedication')
 const [k,r]=ruleFor(job)
 for(const [n,s] of [[3,'Природа'],[7,'Мистицизм'],[9,'Природа'],[11,'Мистицизм'],[15,'Мистицизм']])if(n<=level)editPF(h,'increases.'+n,s)
 for(const key of [k,r.basic,r.breadth,r.expert,r.master]){
   const n=abilities[key]?.[1]
   if(n<=level)editPF(h,'picks.classFeat'+n,key)
 }
 return h
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))

test('additional archetypes retain their own spell progressions and recoverable choices at levels 2–20',()=>{
  for(const job of ['archer','gunner','cathartic','gelid','attendant','halcyon']){
    const [key]=ruleFor(job)
    for(let n=abilities[key][1];n<=20;n++){
      const h=build(job,n),m=h.magic.archetypes[job],d=calculatePF(h)
      const top=job==='attendant'?0:job==='halcyon'?1+2*Math.floor((n-6)/4):
        n<8&&['archer','gunner'].includes(job)?0:[4,6,8,12,14,16,18,20].filter(l=>n>=l).length
      const extra=job==='gelid'?top-2:job==='halcyon'&&n>=12?top-1:0
      const ranks=Array.from({length:top},(_,i)=>i+1).flatMap(r=>r<=extra?[r,r]:[r])
      assert.deepEqual(m.ranks,ranks,job+' '+n)
      assert.equal(m.book.length,ranks.length+(job==='halcyon'?top:0))
      assert.equal(m.signatureCount,['halcyon','attendant'].includes(job)||n<6||!top?0:1+Number(n>=12)+Number(n>=18))
      assert.equal(d.magic.sources[job].dc,10+n+2*m.proficiency+d.mods[m.attribute])
      assert.ok(d.magic.rows.every(r=>spells[r.key].rank<=r.rank))
      assert.deepEqual(reload(h),h)
      if(n===20){
        assert.doesNotMatch(spellEditor(h,d)+sheet(h,d)+sheet(h,d,true),/NaN|undefined|\[object Object\]/)
      }
    }
  }
})

test('attack cantrips respect tradition, attribute and the presence of earlier slots',()=>{
  for(const job of ['archer','gunner']){
    const h=build(job,8)
    for(const t of job==='archer'?traditionKeys:['arcane','primal']){
      editPF(h,'study.classFeat6_tradition',t)
      const options=spellChoices(h,job+':known',0)
      assert.ok(options.length>0&&options.every(k=>spells[k].attack&&spells[k].tradition.includes(traditions[traditionKeys.indexOf(t)])))
      assert.match(spellPicker(h,job+':known.0'),/Только с броском атаки/)
      assert.ok(!selectSpell(h,job+':known',0,'detect'))
      h.magic.archetypes[job].known=['detect']
      assert.ok(spells[reload(h).magic.archetypes[job].known[0]].attack)
    }
  }
  // Full casters reach expert proficiency with simple weapons at 11.
  function caster(job,profession,level=14){
    const h=hero(level,profession)
    if(profession==='wizard')editPF(h,'paths.wizard-arcane-school','unified')
    const [key,rule]=ruleFor(job)
    editPF(h,'picks.classFeat12',key)
    assert.equal(h.picks.classFeat12,key)
    if(level>=14)editPF(h,'picks.classFeat14',rule.basic)
    return h
  }
  for(const job of ['gunner','archer']){
    const early=build(job,8,'wizard')
    assert.equal(early.pendingFeats.classFeat6,ruleFor(job)[0])
    assert.match(calculatePF(early).advanced.review.classFeat6,/Эксперт/)
    assert.equal(early.magic.archetypes,undefined)
  }
  const wizard=caster('gunner','wizard')
  editPF(wizard,'study.classFeat12_attribute','5')
  assert.equal(wizard.magic.archetypes.gunner.attribute,5)
  assert.equal(wizard.magic.archetypes.gunner.known.length,1)
  assert.equal(wizard.magic.known.length,11)
  assert.equal(wizard.magic.cantrips.length,6)
  assert.equal(caster('gunner','bard').magic.cantrips.length,5)
  assert.equal(caster('archer','wizard',12).magic.archetypes,undefined)
  assert.deepEqual(caster('archer','wizard').magic.archetypes.archer.known,[])
  const later=build('archer',14)
  pick(later,14,'Cathartic Mage Dedication')
  assert.equal(later.study.classFeat14_source,'archer')
  assert.equal(later.magic.archetypes.archer.known.length,2)
  assert.ok(spellChoices(later,'archer:known',1).includes('detect'))
  assert.deepEqual(reload(later),later)
})

test('ten catharsis emotions pair a conditional reference with one granted focus spell and a shared pool',()=>{
  const poor=readPF({...hero(2),folk:[0,1],free:[0,1,2,3],origin:[0,4]})
  pick(poor,2,'Cathartic Mage Dedication')
  assert.ok(!poor.picks.classFeat2)
  editPF(poor,'profession','wizard')
  pick(poor,2,'Cathartic Mage Dedication')
  assert.equal(poor.study.classFeat2_source,'wizard')
  assert.equal(poor.magic.cantrips.length,6)
  assert.equal(poor.magic.archetypes,undefined)
  assert.match(spellEditor(poor,calculatePF(poor)),/Катарсис · Гнев/)
  const bard=build('cathartic',6,'bard'),before=calculatePF(bard).magic.focusMax
  pick(bard,6,'Cathartic Focus Spell')
  assert.equal(calculatePF(bard).magic.focusMax,before)
  const emotions=ruleFor('cathartic')[1].emotions
  assert.equal(Object.keys(emotions).length,10)
  for(const [emotion,[spell,focus]] of Object.entries(emotions)){
    const h=build('cathartic',6)
    editPF(h,'study.classFeat2_emotion',emotion)
    assert.equal(calculatePF(h).magic.focusMax,0)
    pick(h,6,'Cathartic Focus Spell')
    const d=calculatePF(h),i=d.magic.rows.findIndex(r=>r.source==='focus')
    assert.equal(d.magic.rows[i].key,focus)
    assert.equal(d.magic.focusMax,1)
    const html=magicSheet(h,d,false,{assist:true})
    assert.ok(html.includes('pf/'+spell)&&html.includes('pf/'+focus)&&html.includes('при эмоциональном подъёме'))
    assert.ok(castPF(h,i))
    assert.equal(h.magic.focusUsed,1)
    const saved=reload(h)
    assert.deepEqual(saved,h)
    undoAction(saved)
    assert.equal(saved.magic.focusUsed,0)
    h.log[0].key=focus===emotions['Гнев'][1]?emotions['Страх'][1]:emotions['Гнев'][1]
    assert.equal(reload(h).log.length,0)
  }
})

test('affiliation, early speaker access and Cascade Bearer spells survive old and new saves',()=>{
  const h=build('attendant',10)
  editPF(h,'study.classFeat2_branch','2')
  pick(h,6,'Rain-Scribe Sustenance')
  assert.equal(h.picks.classFeat6,ids.get('Rain-Scribe Sustenance'))
  delete h.study.classFeat2_branch
  const legacy=reload(h)
  assert.equal(legacy.study.classFeat2_branch,'2')
  editPF(legacy,'study.classFeat2_branch','0')
  assert.equal(legacy.pendingFeats.classFeat6,h.picks.classFeat6)
  assert.ok(calculatePF(legacy).advanced.review.classFeat6.includes('Магаамбии'))
  const c=build('attendant',10,'wizard')
  pick(c,10,"Cascade Bearer's Spellcasting")
  assert.equal(c.magic.archetypes.halcyon.book.length,1)
  assert.deepEqual(c.magic.archetypes.halcyon.ranks,[])
  assert.equal(c.magic.shared.length,1)
  assert.ok(!calculatePF(c).magic.rows.some(r=>r.archetype==='halcyon'&&r.source==='slot'))
  const speaker=build('halcyon',10)
  assert.equal(speaker.magic.archetypes.halcyon.known.length,2)
  assert.ok(!speaker.magic.archetypes.halcyon.known.includes(speaker.magic.archetypes.attendant.known[0]))
  const old=spellChoices(speaker,'halcyon:book',0)
  editPF(speaker,'freeArchetype',1)
  editPF(speaker,'picks.archetypeFeat10',ids.get("Cascade Bearer's Spellcasting"))
  const extra=spellChoices(speaker,'halcyon:book',0).filter(k=>!old.includes(k))
  assert.ok(extra.length&&extra.every(k=>!spells[k].rare&&spells[k].tradition.every(t=>['Божественная','Оккультная'].includes(t))))
  assert.equal(speaker.magic.archetypes.halcyon.known.length,3)
  assert.equal(speaker.magic.archetypes.halcyon.book.length,7)
  assert.deepEqual(speaker.magic.archetypes.halcyon.ranks,[1,2,3])
  assert.deepEqual(reload(speaker),speaker)
})

test('halcyon spells share with eligible classes only, retain their rank cap and never refund spent slots on edits',()=>{
  for(const job of ['wizard','sorcerer','bard']){
    const h=build('halcyon',6,job)
    if(job==='sorcerer')editPF(h,'paths.sorcerer-bloodline','db/tYOMBiH3HbViNWwn')
    assert.ok(selectSpell(h,'halcyon:book',0,'heal'))
    const m=h.magic.archetypes.halcyon
    assert.deepEqual(m.signature,[])
    if(job==='bard'){
      assert.ok(!h.magic.shared)
      assert.ok(!calculatePF(h).magic.rows.some(r=>!r.archetype&&r.key==='heal'))
      continue
    }
    if(job==='wizard'){
      assert.ok(selectSpell(h,'prepared',0,'heal'))
      assert.ok(!spellChoices(h,'prepared',h.magic.ranks.indexOf(2)).includes('heal'))
    }
    const idx=calculatePF(h).magic.rows.findIndex(r=>!r.archetype&&r.key==='heal')
    assert.ok(idx>=0)
    assert.ok(castPF(h,idx))
    assert.ok(h.magic.spent.includes('heal'))
    assert.deepEqual(h.magic.archetypes.halcyon.spent,[''])
    assert.deepEqual(spellChoices(h,'halcyon:book',0),[])
    assert.ok(!selectSpell(h,'halcyon:book',0,'fright'))
    const saved=reload(h)
    assert.deepEqual(saved,h)
    undoAction(saved)
    const i=calculatePF(saved).magic.rows.findIndex(r=>r.archetype==='halcyon'&&r.key==='heal')
    assert.ok(castPF(saved,i))
    editPF(saved,'study.classFeat6_tradition','primal')
    const after=reload(saved)
    assert.deepEqual(after,saved)
    assert.equal(after.magic.archetypes.halcyon.attribute,4)
    assert.deepEqual(after.magic.archetypes.halcyon.spent,['heal'])
    assert.deepEqual(spellChoices(after,'halcyon:book',0),[])
    const d=calculatePF(after)
    assert.match(magicSheet(after,d,false),/Традиция при сотворении/)
    assert.doesNotMatch(magicSheet(after,d,true),/Традиция при сотворении/)
    beginDay(after)
    assert.ok(spellChoices(after,'halcyon:book',0).length)
  }
})

test('changing halcyon tradition for a cast leaves later repertoires and their spent slots intact',()=>{
  const h=build('halcyon')
  pick(h,16,'Cathartic Mage Dedication')
  pick(h,20,'Basic Cathartic Spellcasting')
  assert.equal(h.study.classFeat16_source,'halcyon')
  assert.ok(selectSpell(h,'cathartic:book',0,'barrage'))
  const i=calculatePF(h).magic.rows.findIndex(r=>r.archetype==='cathartic'&&r.key==='barrage')
  assert.ok(castPF(h,i))
  const prior=structuredClone(h.magic.archetypes.cathartic)
  editPF(h,'study.classFeat6_tradition','primal')
  assert.deepEqual(reload(h).magic.archetypes.cathartic,prior)
  assert.equal(h.magic.archetypes.cathartic.spent[0],'barrage')
  undoAction(h)
  assert.equal(h.magic.archetypes.cathartic.spent[0],'')
})

test('gelid shard access, fixed and additional cantrips, cold repertoire, breadth and independent tiers',()=>{
  const initial=hero(),d=calculatePF(initial),[first,rule]=ruleFor('gelid')
  assert.ok(!advancement(initial,d.c,d.learned,d.folk,'classFeat2').includes(first))
  const h=build('gelid')
  const m=h.magic.archetypes.gelid
  assert.deepEqual(m.known,rule.fixed)
  for(const i of [0,1])assert.deepEqual(spellChoices(h,'gelid:known',i),[])
  assert.equal(m.book.length,14)
  for(const [i,k] of m.book.entries()){
    assert.ok(coldSpells.includes(k)&&spells[k].rank<=m.bookRanks[i])
    assert.ok(spellChoices(h,'gelid:book',i).every(s=>coldSpells.includes(s)))
  }
  assert.ok(!selectSpell(h,'gelid:book',0,'fright'))
  pick(h,10,'Cathartic Mage Dedication')
  assert.equal(h.study.classFeat10_source,'gelid')
  assert.ok(selectSpell(h,'gelid:known',2,'detect'))
  packPF(h,rule.item,-1)
  assert.deepEqual(reload(h).magic.archetypes.gelid.known,[...rule.fixed,'detect'])
  editPF(h,'picks.classFeat4','')
  assert.ok(h.magic.archetypes.gelid.ranks.every(n=>n>3))
})

test('all 15 genie, elemental and draconic options feed the sorcerer dedication selection without granting extra slots',()=>{
  let checked=0
  for(const [key,,en] of classes.sorcerer.paths[0][1].filter(b=>/Genie|Elemental|Draconic/.test(b[2]))){
    const path=pathMagic[key],h=hero()
    pick(h,2,'Sorcerer Dedication')
    editPF(h,'study.classFeat2_branch',key)
    for(const [i,list] of path.variants.entries()){
      if(en==='Bloodline: Draconic')editPF(h,'study.classFeat2_tradition',traditionKeys[i])
      else editPF(h,'study.classFeat2_variant',String(i))
      const m=h.magic.archetypes.sorcerer
      assert.deepEqual(m.additional,[...path.granted,...list])
      assert.deepEqual(m.ranks,[])
      assert.deepEqual(reload(h),h)
      checked++
    }
  }
  assert.equal(checked,15)
  const h=hero()
  pick(h,2,'Sorcerer Dedication')
  editPF(h,'study.classFeat2_branch','db/tYOMBiH3HbViNWwn')
  const grant='db/wi405lBjPcbF1DeR'
  const variant=pathMagic[h.study.classFeat2_branch].variants.findIndex(list=>list.includes(grant))
  editPF(h,'study.classFeat2_variant',String(variant))
  for(const n of [3,7,15])editPF(h,'increases.'+n,'Мистицизм')
  for(const tier of ['basic','expert','master']){
    const feat=classes.sorcerer.archetypeCasting[tier]
    editPF(h,'picks.classFeat'+abilities[feat][1],feat)
  }
  assert.ok(selectSpell(h,'sorcerer:book',7,grant))
  assert.ok(moveArchetypes(h))
  assert.equal(h.magic.archetypes.sorcerer.book[7],grant)
  editPF(h,'study.archetypeFeat2_variant',String((variant+1)%5))
  assert.ok(!spellChoices(h,'sorcerer:book',7).includes(grant))
  assert.deepEqual(reload(h),h)
})
