import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {createPF,readPF,calculatePF,editPF,castPF,undoAction,beginDay,moveArchetypes} from '../pf2.js'
import {deities,domains} from '../pf2-tables.js'
import {spells,abilities} from '../pf2-play.js'
import {divineFeats} from '../pf2-faith.js'
import {spellChoices,selectSpell} from '../pf2-magic.js'
import {hands,voidTouch,spiritShield} from '../pf2-spellcasting.js'
import {deityPicker,editor,sheet} from '../pf2-views.js'
import {spellEditor} from '../pf2-magic-views.js'

const ids=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k)?.en,k]))
const deity=en=>Object.keys(deities).find(k=>deities[k].en===en)
const set=(h,n)=>editPF(h,'deity',deity(n))
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
function hero(job='cleric',level=10){
  const h=readPF({...createPF(),level})
  editPF(h,'profession',job)
  return h
}
const pick=(h,n,k)=>editPF(h,'picks.classFeat'+n,k)
const rows=h=>calculatePF(h).magic.rows
const cast=(h,filter)=>castPF(h,rows(h).findIndex(filter),{cost:2},n=>n)
const focus=h=>rows(h).filter(r=>r.source==='focus').map(r=>r.key)

test('each of the 476 patrons has verified training, font, domains and linked preparation grants',()=>{
  assert.equal(Object.keys(deities).length,476)
  assert.equal(Object.keys(domains).length,64)
  for(const [,initial,advanced] of Object.values(domains)){
    assert.equal(spells[initial].rank,1)
    assert.equal(spells[advanced].rank,4)
    for(const key of [initial,advanced])assert.ok(spells[key].owner&&pfGuide.book.has('pf/'+key))
  }
  const h=hero('cleric',20)
  let gifts=0,raised=0,lowered=0
  for(const [id,a] of Object.entries(deities)){
    editPF(h,'deity',id)
    const card=pfGuide.book.get('pf/'+id)
    assert.equal(card.name,a.name)
    assert.ok(a.skills.includes(h.baseSkill))
    assert.ok(a.fonts.includes(h.font))
    assert.ok(a.primary.includes(h.domains[0]))
    assert.deepEqual(focus(h),[domains[h.domains[0]][1]])
    assert.ok(rows(h).some(r=>r.source==='font'&&r.key===h.font))
    for(const [key,rank] of a.grants){
      gifts++
      const s=spells[key],min=Math.max(s.rank,rank)
      assert.ok(card.related.includes('pf/'+key))
      if(rank>s.rank)raised++
      if(rank<s.rank)lowered++
      assert.ok(spellChoices(h,'prepared',h.magic.ranks.indexOf(min)).includes(key),a.name+' '+s.name)
      if(min>1&&!s.tradition.includes('Божественная'))assert.ok(!spellChoices(h,'prepared',h.magic.ranks.indexOf(min-1)).includes(key))
    }
    assert.deepEqual(reload(h),h)
  }
  assert.deepEqual([gifts,raised,lowered],[1478,10,2])
})

test('old Sun clerics keep their spells, separate daily uses and undo history',()=>{
  const h=hero('cleric',2)
  assert.ok(cast(h,r=>r.source==='font'))
  for(const field of ['deity','font','domains','alternateDomain','advancedDomains'])delete h[field]
  const saved=reload(h)
  assert.equal(saved.deity,deity('Sarenrae'))
  assert.equal(saved.baseSkill,'Медицина')
  assert.deepEqual(saved.domains,['sun'])
  assert.deepEqual(focus(saved),['spell1836'])
  assert.equal(saved.magic.fontUsed,1)
  assert.ok(saved.magic.prepared.includes('spell1457'))
  undoAction(saved)
  assert.equal(saved.magic.fontUsed,0)
  assert.deepEqual(reload(saved),saved)
  saved.deity='__proto__'
  saved.domains=['bogus','<img>']
  saved.advancedDomains='unknown'
  saved.font='harm'
  const repaired=reload(saved)
  assert.deepEqual(repaired.domains,['sun'])
  assert.equal(repaired.font,'heal')
  assert.deepEqual(repaired.advancedDomains,[])
})

test('a different deity replaces the granted list and skill, preserving spent slots and recovering a suspended feat',()=>{
  const h=hero()
  assert.ok(spellChoices(h,'prepared',6).includes('fireball'))
  assert.ok(selectSpell(h,'prepared',6,'fireball'))
  assert.ok(cast(h,r=>r.slot===6&&r.source==='prepared'))
  set(h,'Norgorber')
  assert.equal(h.deity,deity('Sarenrae'))
  const saved=reload(h)
  assert.deepEqual(saved,h)
  undoAction(saved)
  set(saved,'Norgorber')
  assert.equal(saved.font,'harm')
  assert.equal(saved.baseSkill,'Скрытность')
  assert.ok(!saved.magic.prepared.includes('fireball'))
  assert.ok(!saved.magic.prepared.includes('spell1457'))
  assert.ok(spellChoices(saved,'prepared',3).includes('invisibility'))
  assert.equal(saved.pendingFeats.secondFeat,'hands')
  assert.ok(!calculatePF(saved).initial.second.includes('hands'))
  set(saved,'Sarenrae')
  assert.equal(saved.secondFeat,'hands')
  set(saved,'Norgorber')
  editPF(saved,'secondFeat',divineFeats.harm)
  assert.ok(cast(saved,r=>r.source==='font'))
  assert.equal(saved.log.at(-1).key,'harm')
  assert.equal(saved.log.at(-1).amount,50)
  assert.equal(saved.magic.fontUsed,1)
  assert.deepEqual(reload(saved),saved)
  undoAction(saved)
  assert.equal(saved.magic.fontUsed,0)
  beginDay(saved)
  assert.doesNotMatch(sheet(saved,calculatePF(saved),true),/Саренрэй|Ослепительная вспышка/)
})

test('multiple domains have distinct choices, an alternative, advanced spells and a single capped focus pool',()=>{
  const h=hero('cleric',14)
  editPF(h,'secondFeat','domain')
  pick(h,4,divineFeats.alternate)
  pick(h,8,divineFeats.advanced)
  pick(h,10,divineFeats.advanced)
  assert.deepEqual(h.domains,['sun','fire'])
  assert.equal(h.alternateDomain,'repose')
  editPF(h,'domains.1','healing')
  editPF(h,'domains.0','healing')
  assert.deepEqual(h.domains,['sun','healing'])
  editPF(h,'advancedDomains.1','repose')
  assert.deepEqual(h.advancedDomains,['sun','repose'])
  assert.deepEqual(focus(h),[domains.sun[1],domains.healing[1],domains.repose[1],domains.sun[2],domains.repose[2]])
  assert.equal(calculatePF(h).magic.focusMax,3)
  assert.deepEqual(reload(h),h)
  const html=editor(h,calculatePF(h),{step:9})+sheet(h,calculatePF(h),true)
  for(const key of focus(h))assert.ok(html.includes('pf/'+key))
  assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/)
  pick(h,4,'')
  assert.equal(h.alternateDomain,'')
  assert.ok(!focus(h).includes(domains.repose[1]))
  assert.ok(!focus(h).includes(domains.repose[2]))
})

test('Versatile Font uses separate prepared slots and never duplicates Battle Creed auras',()=>{
  const h=hero()
  assert.ok(!calculatePF(h).initial.second.includes(divineFeats.versatile))
  set(h,'Nethys')
  editPF(h,'font','harm')
  assert.ok(calculatePF(h).initial.second.includes(divineFeats.versatile))
  editPF(h,'secondFeat',divineFeats.versatile)
  assert.deepEqual(h.magic.auras,Array(5).fill('harm'))
  assert.ok(selectSpell(h,'auras',0,'heal'))
  assert.ok(!selectSpell(h,'auras',1,'bless'))
  assert.ok(!rows(h).some(r=>r.source==='font'))
  assert.ok(cast(h,r=>r.aura===0))
  assert.equal(h.magic.auraSpent[0],'heal')
  assert.ok(!selectSpell(h,'auras',0,'harm'))
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.ok(cast(h,r=>r.aura===1))
  assert.deepEqual(reload(h),h)
  beginDay(h)
  assert.ok(!h.magic.auraSpent.some(Boolean))
  editPF(h,'paths.cleric-doctrine','db/49CkgA3kj7Im6gZ5')
  assert.equal(h.font,'')
  assert.deepEqual(spellChoices(h,'auras',0),['bless','spell1447'])
  assert.ok(!calculatePF(h).initial.second.includes(divineFeats.versatile))
  assert.deepEqual(reload(h),h)
})

test('adding or removing separate font preparations preserves spent uses and their undo',()=>{
  const h=hero()
  set(h,'Nethys')
  assert.ok(cast(h,r=>r.source==='font'))
  editPF(h,'secondFeat',divineFeats.versatile)
  assert.equal(h.magic.auraSpent[0],'heal')
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.ok(!h.magic.auraSpent.some(Boolean))
  assert.ok(cast(h,r=>r.aura===2))
  editPF(h,'secondFeat','hands')
  assert.equal(h.magic.fontUsed,1)
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.equal(h.magic.fontUsed,0)
})

test('champion devotion follows available fonts, and its own domain feats grant focus but no slots',()=>{
  const h=hero('champion')
  assert.deepEqual(focus(h),[hands])
  set(h,'Norgorber')
  assert.equal(h.baseSkill,'Скрытность')
  assert.deepEqual(calculatePF(h).magic.extra.options,[voidTouch,spiritShield])
  editPF(h,'special',hands)
  assert.equal(h.magic.special,voidTouch)
  pick(h,8,divineFeats.championAdvanced)
  assert.deepEqual(focus(h),[voidTouch,domains.death[1],domains.death[2]])
  assert.deepEqual(h.magic.ranks,[])
  assert.equal(calculatePF(h).magic.font,null)
  set(h,'Shelyn')
  editPF(h,'baseSkill','Исполнение')
  assert.equal(h.baseSkill,'Исполнение')
  assert.deepEqual(calculatePF(h).magic.extra.options,[hands,spiritShield])
  assert.deepEqual(reload(h),h)
  assert.match(spellEditor(h,calculatePF(h)),/Заклинания преданности/)
  assert.match(deityPicker(h),/Показано · 476/)
})

test('cleric dedication gains the deity skill without the full cleric font or additional spell list',()=>{
  const h=hero('fighter')
  pick(h,2,ids.get('Cleric Dedication'))
  set(h,'Shelyn')
  editPF(h,'study.classFeat2_divine','Исполнение')
  assert.ok(calculatePF(h).advanced.ranks.Исполнение)
  assert.equal(h.font,'')
  assert.deepEqual(h.domains,[])
  assert.deepEqual(calculatePF(h).magic.extra.divine,[])
  assert.ok(moveArchetypes(h))
  assert.equal(h.study.archetypeFeat2_divine,'Исполнение')
  assert.deepEqual(reload(h),h)
})
