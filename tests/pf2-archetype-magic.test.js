import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF,castPF,undoAction,beginDay,moveArchetypes} from '../pf2.js'
import {spellChoices,selectSpell} from '../pf2-magic.js'
import {signatureKey} from '../pf2-archetype-magic.js'
import {sheetRoll,adjustSheet} from '../pf2-sheet.js'
import {spellEditor,spellPicker,magicSheet} from '../pf2-magic-views.js'
import {sheet,editor} from '../pf2-views.js'
import {classes,abilities,traditions,traditionSkills} from '../pf2-play.js'
import {pfGuide} from '../pf2-book.js'

const ids=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k).en,k]))
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const magic=h=>calculatePF(h).magic
const row=(h,job,key)=>magic(h).rows.findIndex(r=>r.archetype===job&&r.key===key&&!r.exhausted)
function base(level=20){
  return readPF({...createPF(),level,folk:[3,5],free:[0,3,4,5],origin:[0,4],trained:['Религия','Медицина']})
}
function take(h,level,id){
  const slot='classFeat'+level
  editPF(h,'picks.'+slot,id)
  assert.equal(h.picks[slot],id,abilities[id][0])
}
function dedicate(h,job,level=2,path){
  const id=Object.keys(abilities).find(k=>abilities[k][7]===job)
  take(h,level,id)
  const branch=classes[job].paths[0]?.[1]
  if(branch)editPF(h,'study.classFeat'+level+'_branch',path||branch[0][0])
}
function build(job,n=20,path){
  const h=base(n),rule=classes[job].archetypeCasting
  dedicate(h,job,2,path)
  if(['sorcerer','summoner','witch'].includes(job))editPF(h,'study.classFeat2_tradition','arcane')
  const min=abilities[rule.basic][1]
  if(n>=min)take(h,min,rule.basic)
  if(n>=8&&rule.breadth)take(h,8,rule.breadth)
  if(n>=6&&rule.psi)take(h,6,rule.psi)
  const source=h.magic?.archetypes[job]
  if(!source)return h
  const skill=traditionSkills[traditions.indexOf(source.tradition)]
  for(const l of [3,7,15])if(n>=l)editPF(h,'increases.'+l,skill)
  if(n>=12)take(h,12,rule.expert)
  if(n>=18)take(h,18,rule.master)
  return h
}

test('all twelve multiclass spell progressions on a noncaster, including late magus and summoner entry',()=>{
  const jobs=Object.keys(classes).filter(k=>classes[k].archetypeCasting)
  assert.equal(jobs.length,12)
  for(const job of jobs){
    const first=build(job,2)
    if(job==='summoner')assert.equal(first.magic,null)
    else{
      const m=first.magic.archetypes[job]
      assert.deepEqual(m.ranks,[])
      assert.equal(m.cantrips.length+m.psi.length,['psychic','witch'].includes(job)?1:2)
      if(['wizard','magus','necromancer'].includes(job))assert.equal(m.known.length,4)
      if(job==='witch')assert.equal(m.known.length,2)
    }
    const h=build(job),d=calculatePF(h),m=h.magic.archetypes[job]
    const wide=!['magus','necromancer','summoner','psychic'].includes(job)
    assert.deepEqual(m.ranks,wide?[1,1,2,2,3,3,4,4,5,5,6,6,7,8]:[1,2,3,4,5,6,7,8],job)
    assert.equal(d.c.ranks.spellcasting,3)
    assert.equal(d.magic.sources[job].dc,36+d.mods[m.attribute])
    assert.equal(m.book.length,m.bookCaster?16:m.spontaneous?m.ranks.length:0)
    assert.equal(m.prepared.length,m.spontaneous?0:m.ranks.length)
    assert.equal(m.signatureCount,m.spontaneous?3:0)
    assert.deepEqual(h.magic.ranks,[])
    const html=editor(h,d,{step:9})+sheet(h,d)+sheet(h,d,true)
    assert.ok(html.includes('Магия архетипов')&&html.includes(abilities[m.id][0]))
    assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/)
    assert.deepEqual(reload(h),h)
  }
  assert.deepEqual(build('magus',4).magic.archetypes.magus.ranks,[])
  assert.deepEqual(build('magus',6).magic.archetypes.magus.ranks,[1,2])
  assert.equal(build('summoner',4).magic.archetypes.summoner.cantrips.length,2)
})

test('higher ranks require progression feats and the right skill at the level of selection',()=>{
  const h=base(),rule=classes.wizard.archetypeCasting
  dedicate(h,'wizard')
  take(h,4,rule.basic)
  editPF(h,'picks.classFeat12',rule.expert)
  assert.equal(h.pendingFeats.classFeat12,rule.expert)
  assert.deepEqual(h.magic.archetypes.wizard.ranks,[1,2,3])
  assert.equal(calculatePF(h).c.ranks.spellcasting,1)
  for(const [level,top,rank] of [[4,1,1],[6,2,1],[8,3,1],[12,4,2],[14,5,2],[16,6,2],[18,7,3],[20,8,3]]){
    const v=build('wizard',level)
    assert.equal(v.magic.archetypes.wizard.ranks.at(-1),top)
    assert.equal(calculatePF(v).c.ranks.spellcasting,rank)
  }
})

test('same spell in the main class and a dedication has independent spending, attacks, reload and undo',()=>{
  const h=base(8)
  editPF(h,'profession','bard')
  editPF(h,'folk.1',3)
  editPF(h,'free.2',3)
  dedicate(h,'wizard')
  take(h,4,classes.wizard.archetypeCasting.basic)
  const source=h.magic.archetypes.wizard
  assert.ok(selectSpell(h,'wizard:book',0,'barrage'))
  assert.ok(selectSpell(h,'wizard:prepared',0,'barrage'))
  if(!h.magic.book.includes('barrage'))assert.ok(selectSpell(h,'book',0,'barrage'))
  const d=calculatePF(h)
  assert.equal(d.magic.sources.wizard.dc-d.magic.dc,d.mods[3]-d.mods[5])
  assert.notEqual(d.mods[3],d.mods[5])
  assert.equal(sheetRoll(h,d,'spellAttack:wizard',()=>10).total,d.magic.sources.wizard.dc)
  assert.equal(sheetRoll(h,d,'spellAttack:constructor'),undefined)
  assert.match(spellEditor(h,d),/data-value="magic-wizard"/)
  assert.ok(castPF(h,row(h,undefined,'barrage'),{cost:1}))
  assert.equal(h.magic.archetypes.wizard.spent[0],'')
  assert.ok(castPF(h,row(h,'wizard','barrage'),{cost:1}))
  assert.equal(h.magic.spent[0],'barrage')
  assert.equal(h.magic.archetypes.wizard.spent[0],'barrage')
  assert.deepEqual(spellChoices(h,'wizard:prepared',0),[])
  const saved=reload(h)
  assert.deepEqual(saved,h)
  assert.deepEqual(saved.log.map(x=>x.slot),[0,0])
  undoAction(saved)
  assert.equal(saved.magic.spent[0],'barrage')
  assert.equal(saved.magic.archetypes.wizard.spent[0],'')
  assert.ok(adjustSheet(saved,calculatePF(saved),row(saved,'wizard','barrage')+':-1'))
  beginDay(saved)
  assert.ok(!saved.magic.spent.some(Boolean))
  assert.ok(!saved.magic.archetypes.wizard.spent.some(Boolean))
  assert.equal(source.attribute,3)
})

test('multiclass Cantrip Expansion belongs to the dedication and preserves displaced pre-2.70 choices',()=>{
  const h=base(8)
  editPF(h,'profession','bard')
  dedicate(h,'sorcerer')
  take(h,4,ids.get('Basic Blood Potency'))
  editPF(h,'study.classFeat4_class','expanded')
  assert.equal(h.magic.known.length,5)
  assert.equal(h.magic.archetypes.sorcerer.known.length,4)
  const previous=spellChoices(h,'known',0).filter(k=>!h.magic.known.includes(k)).slice(-2)
  assert.equal(previous.length,2)
  h.magic.known.push(...previous)
  delete h.magic.archetypes
  const restored=reload(h)
  assert.equal(restored.magic.known.length,5)
  assert.equal(restored.magic.archetypes.sorcerer.known.length,4)
  assert.deepEqual(restored.magic.archive,previous)
  assert.deepEqual(reload(restored),restored)
})

test('breadth remaps the spent copy and its undo, Free Archetype keeps the same spellbook',()=>{
  const h=build('wizard',8)
  editPF(h,'picks.classFeat8','')
  assert.ok(selectSpell(h,'wizard:book',0,'barrage'))
  assert.ok(selectSpell(h,'wizard:prepared',1,'barrage'))
  const index=magic(h).rows.findIndex(r=>r.archetype==='wizard'&&r.slot===1)
  assert.ok(castPF(h,index,{cost:1}))
  take(h,8,classes.wizard.archetypeCasting.breadth)
  assert.equal(h.log[0].slot,2)
  assert.equal(h.magic.archetypes.wizard.spent[2],'barrage')
  const old=structuredClone(h.magic)
  assert.ok(moveArchetypes(h))
  assert.deepEqual(h.magic,old)
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.ok(!h.magic.archetypes.wizard.spent.some(Boolean))
  editPF(h,'freeArchetype',0)
  assert.equal(h.magic,null)
  assert.equal(reload(h).magic,null)
})

test('signature choices belong to one repertoire, preserve rank on reload and use the selected slot',()=>{
  const h=build('bard')
  const key=h.magic.archetypes.bard.book[0]
  const token=signatureKey(h.magic.archetypes.bard,0)
  editPF(h,'signature.0.bard',token)
  editPF(h,'signature.1.bard',token)
  editPF(h,'heighten.0.bard',8)
  assert.deepEqual(h.magic.archetypes.bard.signature,[token,'',''])
  const i=row(h,'bard',key)
  assert.equal(magic(h).rows[i].rank,8)
  assert.ok(castPF(h,i))
  assert.equal(h.magic.archetypes.bard.spent.at(-1),key)
  assert.ok(!h.magic.spent.length)
  assert.deepEqual(reload(h),h)
  assert.match(magicSheet(h,calculatePF(h),false),/heighten\.0\.bard/)
  assert.match(spellPicker(h,'bard:book.0'),/Бард/)
  const forged=structuredClone(h)
  forged.magic.archetypes.bard.proficiency=4
  forged.magic.archetypes.bard.attribute=0
  forged.magic.archetypes.bard.ranks.push(10)
  forged.magic.archetypes.bard.heighten[0]=10
  forged.magic.archetypes.wizard=forged.magic.archetypes.bard
  forged.log.push({...h.log[0],archetype:'constructor'})
  const saved=reload(forged)
  assert.equal(saved.log.length,1)
  assert.equal(saved.magic.archetypes.bard.attribute,5)
  assert.equal(saved.magic.archetypes.bard.proficiency,3)
  assert.equal(saved.magic.archetypes.bard.heighten[0],0)
  assert.equal(saved.magic.archetypes.bard.ranks.at(-1),8)
  assert.equal(saved.magic.archetypes.wizard,undefined)
  assert.deepEqual(spellChoices(saved,'constructor:prepared',0),[])
})

test('apparition-only slots, psychic choice and amp respect the individual dedication',()=>{
  const h=build('animist',8)
  const spirit=h.magic.archetypes.animist.spirit
  assert.deepEqual(spellChoices(h,'animist:prepared',1),[spirit[1]])
  assert.ok(!selectSpell(h,'animist:prepared',1,'heal'))
  assert.ok(selectSpell(h,'animist:prepared',0,'heal'))
  assert.match(spellPicker(h,'animist:prepared.1'),/Только заклинания явления/)
  const p=build('psychic',4)
  assert.equal(magic(p).focusMax,0)
  assert.ok(!selectSpell(p,'psychic:psi',0,p.magic.archetypes.psychic.psiOptions[2]))
  editPF(p,'level',6)
  take(p,6,classes.psychic.archetypeCasting.psi)
  editPF(p,'study.classFeat2_attribute','5')
  assert.equal(p.magic.archetypes.psychic.attribute,5)
  assert.equal(magic(p).focusMax,1)
  assert.ok(castPF(p,row(p,'psychic','guidance'),{amp:true}))
  assert.equal(p.magic.focusUsed,1)
  assert.deepEqual(reload(p),p)
  undoAction(p)
  assert.equal(p.magic.focusUsed,0)
})

test('two distinct dedications share proficiency but keep different traditions and resources',()=>{
  const h=build('wizard',12)
  dedicate(h,'bard',10)
  editPF(h,'freeArchetype',1)
  editPF(h,'picks.archetypeFeat12',classes.bard.archetypeCasting.basic)
  assert.equal(h.magic.archetypes.bard.ranks.length,3)
  const d=calculatePF(h)
  assert.deepEqual(Object.keys(d.magic.sources),['wizard','bard'])
  assert.equal(h.magic.archetypes.bard.tradition,'Оккультная')
  assert.equal(d.magic.sources.bard.dc,10+12+4+d.mods[5])
  assert.match(magicSheet(h,d,false),/magic-bard/)
  assert.deepEqual(reload(h),h)
})
