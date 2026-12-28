import test from 'node:test'
import assert from 'node:assert/strict'
import {spells14 as catalogue,spellRolls14} from '../dnd-14-spells.js'
import {formula} from '../dnd-dice.js'

const spells14=catalogue.filter(s=>s.source==='PHB')
const spell=id=>catalogue.find(s=>s.id===id)
const dice=(id,slot,level=1,mod=3)=>spellRolls14(spell(id),slot,level,mod).map(formula)

test('PHB 2014 spells have unique sources, complete fields and edition-specific LSS IDs',()=>{
  assert.equal(spells14.length,361)
  for(const key of ['id','name','en','url','brief'])assert.equal(new Set(spells14.map(s=>s[key])).size,361,key)
  const cards=spells14.map(s=>s.lssId).filter(Boolean)
  assert.equal(cards.length,318)
  assert.equal(new Set(cards).size,cards.length)
  assert.equal(spell('acid-splash').lssId,'65d3c170f3d820fa1add476e')
  assert.equal(spell('melfs-acid-arrow').lssId,'65d3c16df3d820fa1add45e6')
  assert.equal(spell('hex').lssId,null)
  assert.deepEqual(Array.from({length:10},(_,i)=>spells14.filter(s=>s.level===i).length),[27,62,59,50,35,42,32,20,18,16])
  assert.equal(spells14.filter(s=>s.ritual).length,31)
  assert.equal(spells14.filter(s=>s.concentration).length,154)
  const counts={}
  for(const s of spells14){
    for(const k of ['name','brief','time','range','duration','components','school'])assert.match(s[k],/[а-яё]/i,s.id+' '+k)
    assert.match(s.id,/^[a-z]+(-[a-z]+)*$/)
    assert.match(s.url,/^https:\/\/dnd\.su\/spells\/\d+-[^/]+\/$/)
    for(const key of ['time','range','duration','components'])assert.ok(s.info.includes(s[key]),s.id)
    assert.ok(s.classes.length)
    for(const id of s.classes)counts[id]=(counts[id]||0)+1
  }
  assert.deepEqual(counts,{bard:120,cleric:106,druid:110,paladin:45,ranger:46,sorcerer:129,warlock:74,wizard:215,artificer:73})
})

test('PHB 2014 spell lists keep Tasha expansions separate and exclude revised rules',()=>{
  assert.deepEqual(spell('aid').classes,['cleric','paladin','artificer'])
  assert.deepEqual(spell('aid').optionalClasses,['bard','ranger'])
  assert.deepEqual(spell('revivify').classes,['cleric','paladin','artificer'])
  assert.deepEqual(spell('revivify').optionalClasses,['druid','ranger'])
  assert.deepEqual(spell('aura-of-vitality').classes,['paladin'])
  assert.deepEqual(spell('aura-of-vitality').optionalClasses,['cleric','druid'])
  assert.equal(spell('spiritual-weapon').concentration,false)
  assert.equal(spell('true-strike').concentration,true)
  assert.equal(spell('divine-smite'),undefined)
  assert.equal(spell('guidance').time,'Действие')
  assert.deepEqual(dice('true-strike',0,17),[])
  assert.deepEqual(dice('cure-wounds',2),['2к8+3'])
  assert.deepEqual(dice('healing-word',1),['1к4+3'])
  assert.deepEqual(dice('sleep',2),['7к8'])
  assert.deepEqual(dice('spiritual-weapon',3),['1к8+3'])
  assert.deepEqual(dice('spiritual-weapon',4),['2к8+3'])
  assert.deepEqual(dice('witch-bolt',3),['3к12','1к12'])
  assert.deepEqual(dice('hail-of-thorns',9),['6к10'])
  assert.deepEqual(dice('counterspell',3),['1к20+3'])
  assert.deepEqual(dice('inflict-wounds',1),['3к10'])
  assert.deepEqual(dice('poison-spray',0,11),['3к12'])
  assert.deepEqual(dice('eldritch-blast',0,17),['1к10'])
  assert.deepEqual(dice('wall-of-ice',7),['12к6','6к6'])
})

test('each PHB 2014 roll remains valid up to the highest slot and character level',()=>{
  assert.equal(spells14.filter(s=>spellRolls14(s).length).length,144)
  for(const s of spells14)for(let slot=s.level;slot<=(s.level?9:0);slot++){
    for(const r of spellRolls14(s,slot,20,-1)){
      assert.ok(r.label&&Number.isInteger(r.count)&&r.count>0&&r.count<=50,s.id)
      assert.ok([4,6,8,10,12,20,100].includes(r.sides)&&Number.isInteger(r.bonus),s.id)
    }
  }
})
