import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {article} from '../views.js'
import {createPF,editPF,calculatePF,readPF,moveArchetypes} from '../pf2.js'
import {advancement} from '../pf2-advance.js'
import {advancePicker,editor,disableFree} from '../pf2-views.js'
import {abilities,archetypeRules} from '../pf2-tables.js'
import {classes,byKind} from '../pf2-play.js'

const feats=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k).en,k]))
function make(job='fighter',level=8){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',level)
  editPF(h,'freeArchetype',1)
  return h
}
function options(h,id){
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,id)
}
function pick(h,slot,name){
  const k=feats.get(name)
  assert.ok(k&&options(h,slot).includes(k),slot+' · '+name)
  editPF(h,'picks.'+slot,k)
  assert.equal(h.picks[slot],k)
}
function study(h,id){
  return calculatePF(h).advanced.training.find(t=>t.id===id).list
}
const roundTrip=h=>assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)

test('Free Archetype is optional, per character, and adds exactly ten even slots for every class',()=>{
  const legacy=createPF()
  delete legacy.freeArchetype
  assert.equal(readPF(legacy).freeArchetype,false)
  assert.match(editor(legacy,calculatePF(legacy),{step:5}),/Свободный архетип/)
  for(const job of Object.keys(classes)){
    const h=make(job,20)
    const extra=calculatePF(h).advanced.timeline.filter(s=>s.free)
    assert.deepEqual(extra.map(s=>s.level),[2,4,6,8,10,12,14,16,18,20],job)
    roundTrip(h)
    editPF(h,'level',3)
    assert.equal(calculatePF(h).advanced.timeline.filter(s=>s.free).length,1)
    editPF(h,'level',1)
    assert.ok(!calculatePF(h).advanced.timeline.length)
    assert.equal(h.freeArchetype,true)
  }
})

test('ordinary class choice survives, dedication lock is shared and Free Archetype never grants unrelated feats',()=>{
  const h=make(),second=h.secondFeat
  pick(h,'archetypeFeat2','Acrobat Dedication')
  assert.ok(calculatePF(h).classFeats.includes(second))
  for(const id of ['classFeat2','classFeat4','archetypeFeat4']){
    assert.ok(!options(h,id).some(k=>abilities[k][2]==='Посвящение'))
  }
  pick(h,'classFeat4','Contortionist')
  pick(h,'archetypeFeat6','Dodge Away')
  assert.equal(calculatePF(h).advanced.archetypes[0].count,2)
  assert.ok(options(h,'archetypeFeat8').includes(feats.get('Bastion Dedication')))
  assert.ok(options(h,'archetypeFeat8').every(k=>['Посвящение','Архетип'].includes(abilities[k][2])&&!archetypeRules[k]?.skill))
  assert.match(advancePicker(h,calculatePF(h),'archetypeFeat8'),/data-advance-kind/)
  assert.match(disableFree(h),/Создать копию/)
  assert.match(editor(h,calculatePF(h),{step:8}),/Свободный архетип/)
  roundTrip(h)
  editPF(h,'freeArchetype',0)
  assert.deepEqual(h.picks,{})
  assert.equal(h.secondFeat,second)
  assert.deepEqual(calculatePF(h).advanced.archetypes,[])
  assert.deepEqual(options(h,'archetypeFeat8'),[])
  roundTrip(h)
})

test('same-level prerequisites resolve in either slot order and never across future levels',()=>{
  for(const [a,b] of [['classFeat4','archetypeFeat4'],['archetypeFeat4','classFeat4']]){
    const h=make()
    pick(h,a,'Acrobat Dedication')
    pick(h,b,'Contortionist')
    assert.equal(calculatePF(h).advanced.archetypes[0].count,1)
    roundTrip(h)
    const mixed=readPF({...h,picks:{[b]:h.picks[b],[a]:h.picks[a]}})
    assert.deepEqual(mixed.picks,h.picks)
    const later=readPF({...h,picks:{[b]:h.picks[b],archetypeFeat6:h.picks[a]}})
    assert.equal(later.picks[b],undefined)
  }
})

test('move preserves training, releases a class slot and leaves the original intact if there is no space',()=>{
  const h=make('investigator')
  editPF(h,'freeArchetype',0)
  editPF(h,'folk.1',1)
  pick(h,'classFeat2','Fighter Dedication')
  const skill=study(h,'classFeat2_0')[0]
  editPF(h,'study.classFeat2_0',skill)
  pick(h,'classFeat4','Basic Maneuver')
  editPF(h,'study.classFeat4_class','sudden')
  const before=structuredClone(h)
  editPF(h,'freeArchetype',1)
  assert.deepEqual(h.picks,before.picks)
  assert.ok(moveArchetypes(h))
  assert.equal(h.picks.classFeat2,undefined)
  assert.equal(h.picks.archetypeFeat2,before.picks.classFeat2)
  assert.deepEqual(h.study,{archetypeFeat2_0:skill,archetypeFeat4_class:'sudden'})
  assert.ok(calculatePF(h).classFeats.includes(h.secondFeat))
  pick(h,'classFeat4','Fighter Resiliency')
  const full=structuredClone(h)
  assert.equal(moveArchetypes(h),false)
  assert.deepEqual(h,full)
  roundTrip(h)
})

test('multiclass feats give a basic pick and repeatable advanced picks, bounded at the acquisition level',()=>{
  const h=make('investigator',10)
  editPF(h,'folk.1',1)
  pick(h,'archetypeFeat2','Fighter Dedication')
  pick(h,'archetypeFeat4','Basic Maneuver')
  assert.ok(study(h,'archetypeFeat4_class').every(k=>abilities[k][1]<=2&&abilities[k][3].includes('fighter')))
  editPF(h,'study.archetypeFeat4_class','sudden')
  pick(h,'archetypeFeat6','Advanced Maneuver')
  assert.ok(study(h,'archetypeFeat6_class').every(k=>k!=='sudden'&&abilities[k][1]<=3))
  editPF(h,'study.archetypeFeat6_class','vicious')
  pick(h,'archetypeFeat8','Advanced Maneuver')
  const more=study(h,'archetypeFeat8_class')
  const level4=more.find(k=>abilities[k][1]===4)
  assert.ok(level4)
  assert.ok(!more.includes('vicious'))
  editPF(h,'study.archetypeFeat8_class',level4)
  assert.ok(calculatePF(h).classFeats.includes('vicious'))
  assert.ok(calculatePF(h).features.some(t=>t[2]===level4))
  roundTrip(h)
  const bad=readPF({...h,study:{...h.study,archetypeFeat4_class:level4,archetypeFeat6_class:'constructor'}})
  assert.ok(!bad.study.archetypeFeat4_class&&!bad.study.archetypeFeat6_class)
  editPF(h,'level',5)
  assert.ok(!h.study.archetypeFeat6_class&&!h.picks.archetypeFeat8)
  roundTrip(h)
})

test('Resiliency counts both kinds of class slot but is capped at half level only under the variant',()=>{
  const h=make('investigator',4)
  editPF(h,'folk.1',1)
  const hp=calculatePF(h).hp
  pick(h,'archetypeFeat2','Fighter Dedication')
  pick(h,'classFeat4','Basic Maneuver')
  pick(h,'archetypeFeat4','Fighter Resiliency')
  assert.equal(calculatePF(h).hp,hp+6)
  editPF(h,'level',6)
  const level6=calculatePF(h).hp
  editPF(h,'picks.archetypeFeat4','')
  assert.equal(calculatePF(h).hp,level6-9)
})

test('dedication specializations unlock the right class choices, and skill archetypes stay in skill slots',()=>{
  const h=make()
  pick(h,'archetypeFeat2','Druid Dedication')
  editPF(h,'study.archetypeFeat2_branch','stormOrder')
  pick(h,'archetypeFeat4','Basic Wilding')
  assert.ok(study(h,'archetypeFeat4_class').includes('stormBorn'))
  editPF(h,'study.archetypeFeat4_class','stormBorn')
  editPF(h,'study.archetypeFeat2_branch','db/FuUXyv2yBs7zRgqT')
  assert.equal(h.study.archetypeFeat4_class,undefined)
  assert.ok(!study(h,'archetypeFeat4_class').includes('stormBorn'))
  roundTrip(h)
  const m=make('champion')
  editPF(m,'secondSkill','Боевая медицина')
  pick(m,'archetypeFeat2','Medic Dedication')
  assert.ok(!options(m,'archetypeFeat4').includes(feats.get('Treat Condition')))
  pick(m,'skillFeat4','Treat Condition')
  roundTrip(m)
})

test('inactive and forged slots cannot add feats or benefits',()=>{
  const h=make('fighter',4)
  const invalid={archetypeFeat1:'sudden',archetypeFeat2:'vicious',archetypeFeat3:feats.get('Acrobat Dedication'),archetypeFeat4:'tough',archetypeFeat6:feats.get('Acrobat Dedication')}
  for(const enabled of [true,false,'true']){
    const bad=readPF({...h,freeArchetype:enabled,picks:invalid,study:{archetypeFeat2_class:'sudden'}})
    assert.deepEqual(bad.picks,{})
    assert.deepEqual(bad.study,{})
    assert.equal(bad.freeArchetype,enabled===true)
  }
})

test('guide filters group shared paths, Vigilante organization feats and all 29 multiclass pairs',()=>{
  const lookup=tag=>findEntries(12,'',{archetype:tag},new Set(),pfGuide).map(e=>e.key.slice(3))
  const multi=byKind.Посвящение.filter(k=>abilities[k][7])
  assert.equal(multi.length,29)
  for(const key of multi){
    const job=abilities[key][7],pool=lookup(abilities[key][3])
    const pair=pool.filter(k=>archetypeRules[k]?.classFeat===job)
    assert.equal(pair.length,2,job)
    assert.equal(pair.filter(k=>archetypeRules[k].advanced).length,1)
  }
  const shared='db/0IVnIC6gQUdQyM8b'
  for(const k of archetypeRules[shared].paths)assert.ok(lookup(abilities[k][3]).includes(shared))
  const vigilante=feats.get('Vigilante Dedication')
  assert.ok(lookup(abilities[vigilante][3]).includes('db/UsEGem9s9ElaTS0d'))
  assert.match(article('pf/'+vigilante),/pfArchetypeList/)
})
