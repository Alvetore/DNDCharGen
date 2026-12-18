import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {createPF,readPF,calculatePF,editPF,castPF,undoAction} from '../pf2.js'
import {castingVariants,featRules,ritualTeachers,focusGrants} from '../pf2-tables.js'
import {advancement,requirementsAt,movableArchetypes} from '../pf2-advance.js'
import {classes,classInfo} from '../pf2-play.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'

const ids=new Map([...pfGuide.book.values()].filter(e=>e.en).map(e=>[e.en,e.key.slice(3)]))
const id=name=>{const key=ids.get(name);assert.ok(key,name);return key}
const flex=id('Flexible Spellcaster Dedication'),well=id('Wellspring Mage Dedication'),element=id('Elementalist Dedication')
const entreat=id('Entreat with Forebears'),mutation=id('Bloodline Mutation')
const holy=id('Hallowed Necromancer Dedication'),init=id('Hallowed Initiate'),advanced=id('Advanced Hallowed Spell')
const sage=id('Familiar Sage Dedication'),ritual=id('Familiar Ritualist')
const grave=id('Call of the Grave'),death=id("Death's Call"),sacred=id('Hallowed Ground')
const hero=(options={})=>readPF({...createPF(),level:12,profession:'wizard',legacyAlignment:'good',
  trained:['Религия'],increases:{3:'Религия'},...options})
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const pick=(h,n,key)=>editPF(h,'picks.classFeat'+n,key)
const mark=(h,key,value)=>editPF(h,'magicEvidence.'+key,value)
function row(h,n,k,free=false){
  const d=calculatePF(h)
  const item=advancement(h,d.c,d.learned,d.folk,(free?'archetypeFeat':'classFeat')+n,true).find(r=>r.k===k)
  assert.ok(item,k+' at '+n)
  return item
}
const granted=h=>calculatePF(h).magic.rows.filter(r=>r.grant?.feat&&focusGrants[r.grant.feat]?.dedication===holy)
const sorcerer=(path,options={})=>hero({level:20,profession:'sorcerer',paths:{'sorcerer-bloodline':id('Bloodline: '+path)},...options})

test('eight casting prerequisites are linked to their local articles without the old catch-all prompt',()=>{
  const keys=Object.keys(featRules).filter(k=>featRules[k].magicCheck)
  assert.deepEqual(new Set(keys),new Set([entreat,mutation,flex,well,element,holy,advanced,ritual]))
  for(const key of keys){
    assert.ok(!featRules[key].manual)
    assert.ok(pfGuide.book.get('pf/'+key).fields.Требования)
  }
  for(const [key,name] of Object.values(castingVariants))assert.equal(pfGuide.book.get('pf/'+key).name,name)
})

test('sorcerer distinguishes a creature type from a trait and keeps GM rulings scoped to their bloodline',()=>{
  const options=classes.sorcerer.paths[0][1]
  assert.equal(options.length,18)
  for(const [key,,en] of options){
    const h=sorcerer(en.slice('Bloodline: '.length))
    assert.equal(h.paths['sorcerer-bloodline'],key)
    for(const k of [mutation,entreat]){
      const {magic,reason}=row(h,20,k)
      assert.ok(magic.note||magic.unknown)
      assert.equal(reason,'')
    }
  }
  assert.match(row(sorcerer('Demonic'),20,mutation).magic.note,/демон/)
  const phoenix=sorcerer('Phoenix')
  assert.ok(row(phoenix,4,entreat).magic.unknown)
  assert.match(row(phoenix,20,mutation).magic.note,/феникс/)
  let h=sorcerer('Imperial',{secondFeat:entreat})
  const key='bloodTrait-'+h.paths['sorcerer-bloodline']
  mark(h,key,0)
  assert.equal(h.pendingFeats.secondFeat,entreat)
  assert.ok(row(h,20,mutation).magic.unknown)
  h=reload(h)
  assert.ok(editor(h,calculatePF(h),{step:5}).includes('magicEvidence.'+key))
  editPF(h,'paths.sorcerer-bloodline',id('Bloodline: Draconic'))
  assert.equal(h.secondFeat,entreat)
  editPF(h,'paths.sorcerer-bloodline',id('Bloodline: Imperial'))
  assert.equal(h.pendingFeats.secondFeat,entreat)
  mark(h,key,1)
  assert.equal(h.secondFeat,entreat)
})

test('a borrowed bloodline feat uses the selected sorcerer branch and can be restored after review',()=>{
  let h=hero({profession:'fighter',free:[0,1,2,5],folk:[0,5],
    picks:{classFeat2:id('Sorcerer Dedication'),classFeat4:id('Basic Blood Potency')},
    study:{classFeat2_branch:id('Bloodline: Imperial'),classFeat4_class:entreat}})
  assert.equal(h.study.classFeat4_class,entreat)
  const key='bloodTrait-'+h.study.classFeat2_branch
  mark(h,key,0)
  assert.equal(h.pendingFeats.classFeat4_class,entreat)
  assert.equal(h.study.classFeat4_class,undefined)
  h=reload(h)
  assert.ok(editor(h,calculatePF(h),{step:5}).includes('magicEvidence.'+key))
  mark(h,key,1)
  assert.equal(h.study.classFeat4_class,entreat)
  assert.equal(h.pendingFeats.classFeat4_class,undefined)
})

test('every first-level spell variant commits the second-level class slot and cannot be moved to a free slot',()=>{
  for(const [profession,k] of [['wizard',flex],['druid',element],['sorcerer',well],['witch',flex],['bard',well]]){
    const h=hero({profession,level:1,freeArchetype:true})
    editPF(h,'classArchetype',k)
    assert.equal(h.classArchetype,k)
    assert.equal(h.picks.classFeat2,undefined)
    assert.ok(calculatePF(h).features.some(t=>t[2]===castingVariants[k][0]))
    editPF(h,'level',10)
    assert.equal(h.picks.classFeat2,k)
    assert.deepEqual(movableArchetypes(h),[])
    assert.equal(advancePicker(h,calculatePF(h),'classFeat2'),'')
    assert.match(row(h,2,k,true).reason,/ячейка черты класса/)
    assert.match(row(h,4,k).reason,/ячейка черты класса/)
    assert.ok(sheet(h,calculatePF(h),true).includes(castingVariants[k][1]))
    assert.deepEqual(reload(h),h)
    editPF(h,'level',1)
    assert.equal(h.picks.classFeat2,undefined)
    editPF(h,'level',2)
    assert.equal(h.picks.classFeat2,k)
    editPF(h,'classArchetype','')
    assert.equal(h.picks.classFeat2,undefined)
  }
})

test('slot access alone cannot create a casting variant. The tradition and casting mode come from the main class',()=>{
  for(const [profession,k] of [['fighter',flex],['wizard',well],['bard',element],['magus',flex],['sorcerer',flex]]){
    const h=hero({profession,classArchetype:k})
    assert.equal(h.classArchetype,'')
    assert.ok(row(h,2,k).reason)
    editPF(h,'classArchetype',k)
    assert.equal(h.classArchetype,'')
  }
  const h=hero()
  assert.match(row(h,2,element).reason,/на 1-м уровне/)
  pick(h,2,element)
  assert.ok(!h.picks.classFeat2)
  const s=sorcerer('Draconic',{tradition:'Арканная',classArchetype:element})
  assert.equal(s.picks.classFeat2,element)
  editPF(s,'tradition','Оккультная')
  assert.equal(s.classArchetype,'')
  assert.equal(s.pendingFeats.classFeat2,element)
})

test('old casting choices stay visible for review. Flexible Spellcaster has no two-feat dead end',()=>{
  const old=hero({picks:{classFeat2:element},study:{classFeat2_philosophy:'sea'}})
  assert.equal(old.classArchetype,'')
  assert.equal(old.picks.classFeat2,element)
  assert.ok(row(old,2,element).magic.unknown)
  editPF(old,'classArchetype',element)
  assert.equal(old.study.classFeat2_philosophy,'sea')
  assert.match(row(old,4,id('Celebrity Dedication')).reason,/две черты/)
  const h=hero({picks:{classFeat2:id('Celebrity Dedication')}})
  editPF(h,'classArchetype',flex)
  assert.equal(h.pendingFeats.classFeat2,id('Celebrity Dedication'))
  assert.equal(row(h,4,id('Celebrity Dedication')).reason,'')
  editPF(h,'classArchetype','')
  assert.equal(h.picks.classFeat2,id('Celebrity Dedication'))
  assert.deepEqual(reload(h),h)
})

test('ritual teachers count only after acquisition. A date for a personal ritual survives reload and can be cleared',()=>{
  let h=hero({profession:'witch',picks:{classFeat4:sage}})
  assert.equal(ritualTeachers.length,18)
  for(const key of ritualTeachers){
    assert.ok(pfGuide.book.has('pf/'+key))
    const check=requirementsAt(h,classInfo(h),20,new Set([sage,key]),{},[])
    assert.match(check.magic(ritual).note,/Ритуал от черты/)
  }
  assert.ok(row(h,8,ritual).magic.unknown)
  pick(h,8,ritual)
  mark(h,'ritual',9)
  assert.equal(h.pendingFeats.classFeat8,ritual)
  assert.match(row(h,8,ritual).reason,/с 9 ур/)
  assert.equal(row(h,10,ritual).reason,'')
  h=reload(h)
  mark(h,'ritual',0)
  assert.ok(row(h,10,ritual).reason)
  mark(h,'ritual',8)
  pick(h,8,ritual)
  assert.equal(h.picks.classFeat8,ritual)
  mark(h,'ritual','')
  assert.ok(row(h,8,ritual).magic.unknown)
  const real=hero({profession:'witch',ancestry:'yaksha',picks:{classFeat4:sage,ancestryFeat9:id('Witness of Earth')}})
  assert.ok(row(real,8,ritual).magic.unknown)
  assert.match(row(real,10,ritual).magic.note,/Свидетель|черты/)
})

test('legacy necromancy checks level, alignment, actual slots and Religion independently',()=>{
  const h=hero({profession:'fighter',legacyAlignment:'evil',trained:['Акробатика'],magicEvidence:{necromancy:6}})
  const reason=row(h,4,holy).reason
  assert.match(reason,/с 6 ур/)
  assert.match(reason,/доброе|доброго/i)
  assert.match(reason,/ячеек/)
  assert.match(reason,/Религия/)
  assert.ok(row(hero({profession:'necromancer'}),4,holy).magic.unknown)
  const wizard=hero({legacySchool:'yes'})
  assert.match(row(wizard,4,holy).magic.note,/Могильный зов/)
  assert.equal(row(wizard,4,holy).reason,'')
  const later=hero({picks:{classFeat4:holy,classFeat6:init}})
  assert.ok(row(later,4,holy).magic.unknown)
  assert.match(row(later,8,advanced).magic.note,/Могильный зов/)
})

test('both initial and both advanced hallowed choices grant distinct, castable focus spells from the earlier class',()=>{
  const h=hero({magicEvidence:{necromancy:3},picks:{classFeat4:holy,classFeat6:init,classFeat8:advanced,classFeat10:init,classFeat12:advanced}})
  const keys=granted(h).map(r=>r.key)
  assert.deepEqual(new Set(keys),new Set([sacred,grave,death,id('Life Siphon'),id('Eradicate Undeath')]))
  assert.equal(keys.length,5)
  assert.ok(granted(h).every(r=>r.grant.source==='wizard'&&r.grant.attribute===3&&r.grant.tradition==='Арканная'))
  const m=calculatePF(h).magic
  assert.equal(m.focusMax,3)
  assert.ok(castPF(h,m.rows.findIndex(r=>r.key===sacred),{cost:3},()=>1))
  assert.equal(h.magic.focusUsed,1)
  editPF(h,'study.classFeat6_focusSpell',death)
  assert.equal(h.study.classFeat6_focusSpell,grave)
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.equal(h.magic.focusUsed,0)
  editPF(h,'level',14)
  assert.match(row(h,14,init).reason,/уже получены/)
  assert.match(row(h,14,advanced).reason,/уже получены/)
})

test('a later initiation cannot qualify an earlier spell, and an external initial spell has its own date',()=>{
  const h=hero({magicEvidence:{initialSpell:10},picks:{classFeat4:holy,classFeat8:advanced,classFeat10:init}})
  assert.equal(h.pendingFeats.classFeat8,advanced)
  assert.match(row(h,8,advanced).reason,/с 10 ур/)
  assert.equal(row(h,12,advanced).reason,'')
  mark(h,'initialSpell',8)
  pick(h,8,advanced)
  assert.equal(h.picks.classFeat8,advanced)
})

test('blocking the dedication suspends all dependent spells and retains both choices across JSON',()=>{
  let h=hero({picks:{classFeat4:holy,classFeat6:init,classFeat8:advanced},study:{classFeat6_focusSpell:death,classFeat8_focusSpell:id('Eradicate Undeath')}})
  const before=granted(h).map(r=>r.key)
  assert.ok(before.includes(death))
  assert.match(row(h,8,advanced).magic.note,/Зов смерти/)
  mark(h,'necromancy',0)
  assert.equal(granted(h).length,0)
  assert.equal(h.pendingFeats.classFeat8,advanced)
  h=reload(h)
  mark(h,'necromancy',4)
  for(const [n,k] of [[4,holy],[6,init],[8,advanced]])pick(h,n,k)
  assert.deepEqual(granted(h).map(r=>r.key),before)
  assert.deepEqual(reload(h),h)
})

test('invalid and unrelated magic answers cannot grant access or modify other answers',()=>{
  const h=hero({magicEvidence:{ritual:'1',necromancy:-1,initialSpell:21,constructor:1,unknown:3,'bloodType-evil':1}})
  for(const [key,value] of [['ritual',1.5],['ritual.sub',3],['necromancy',true],['__proto__',1],['bloodTrait-'+id('Bloodline: Imperial'),2]])mark(h,key,value)
  assert.deepEqual(h.magicEvidence,{})
  assert.deepEqual(hero({magicEvidence:['yes']}).magicEvidence,{})
  mark(h,'initialSpell',10)
  editPF(h,'level',2)
  assert.deepEqual(reload(h).magicEvidence,{initialSpell:10})
})
