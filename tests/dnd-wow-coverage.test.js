import test from 'node:test'
import assert from 'node:assert/strict'
import {ALL,book,dndGuide,findEntries} from '../book.js'
import {wowSpells} from '../dnd-career.js'
import {spells} from '../catalog.js'

// next.dnd.su/spells/ · World of Warcraft (318) · Demon Hunter (26).
const demonHunter={
  '15856-chaos-nova':4,'15857-collapsing-star':4,'15858-consume-soul':1,
  '15859-demon-spikes':3,'15860-eye-beam':2,'15861-fel-rush':1,
  '15862-fiery-brand':2,'15863-infernal-strike':1,'15864-metamorphosis':3,
  '15865-sigil-of-chains':5,'15866-sigil-of-flame':2,'15868-soul-reap':3,'15870-throw-glaive':1
}

test('Demon Hunter spells are searchable in both languages with standalone offline effects',()=>{
  const rows=findEntries(13,'Охотник на демонов',{group:'Заклинания'})
  assert.deepEqual(Object.fromEntries(rows.map(e=>[e.spell.id,e.spell.level])),demonHunter)
  for(const entry of rows){
    const {spell,key}=entry
    assert.equal(entry.source,'spells/'+spell.id)
    assert.deepEqual(spell.classes,['Охотник на демонов'])
    assert.ok(entry.fields['Дистанция']&&entry.fields['Длительность']&&entry.fields['Компоненты'])
    const [title,...description]=entry.full.split('\n')
    assert.equal(title,spell.en)
    assert.match(description.join(' '),/[А-Яа-яЁё]/,key)
    assert.ok(entry.related.length&&entry.related.every(link=>book.has(link)))
    for(const query of [spell.en,spell.name])assert.equal(findEntries(13,query,{group:'Заклинания'})[0]?.key,key)
  }
  assert.match(book.get('spells/15860-eye-beam').fields['Длительность'],/Концентрация/)
  assert.match(book.get('spells/15864-metamorphosis').full,/Отмщение/)
  assert.match(book.get('spells/15870-throw-glaive').full,/отскок/)
})

test('WoW spells remain separate from the ordinary spell catalogue and default search',()=>{
  assert.equal(new Set([...spells,...wowSpells].map(s=>s.id)).size,514)
  const query='Eye Beam'
  assert.equal(findEntries(0,query).length,0)
  assert.ok(!findEntries(ALL,query).some(e=>e.wow))
  assert.equal(findEntries(ALL,query,{},new Set(),dndGuide,true)[0]?.key,'spells/15860-eye-beam')
})
