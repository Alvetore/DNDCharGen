import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells} from '../catalog.js'
import {cards,spellAliases} from '../lss-cards.js'
import {book,findEntries,ALL,SAVED,spellSearch,redGuide} from '../book.js'
import {guide14} from '../dnd-14-book.js'
import {pfGuide} from '../pf2-base.js'
import {createHero,calculate} from '../rules.js'
import {spellRows,rewardSpellOptions,noResults,referenceRows} from '../views.js'

const group=(id,key='prepared',level=3)=>{
  const h={...createHero(),race:3,bg:11,level,job:classes.findIndex(c=>c.id===id)}
  return calculate(h).magic.groups.find(g=>g.key===key)
}
const spell=en=>spells.find(s=>s.en===en)

test('alternative LSS titles resolve to the original 2024 cards and never create duplicates',()=>{
  for(const [id,names] of Object.entries(spellAliases)){
    const entry=book.get('spells/'+id)
    assert.ok(cards[id],id)
    for(const name of names){
      const matches=findEntries(0,name)
      assert.equal(matches[0],entry,name)
      assert.equal(matches.filter(e=>e===entry).length,1)
      assert.ok(spellSearch(name)(entry.spell),name)
    }
  }
  for(const [query,en] of [['Врата [Gate]','Gate'],['Милость божества','Divine Favor'],['Помощь','Aid'],['Рука архимага [Arcane Hand]','Bigby’s Hand']]){
    assert.equal(findEntries(0,query)[0].spell,spell(en),query)
  }
})

test('Shatter is searchable by either translation and a common typo in guides, gifts and spellbooks',()=>{
  const shatter=spell('Shatter'),key='spells/'+shatter.id
  const wizard=group('wizard','book'),bard=group('bard')
  for(const query of ['Дребезги','РАЗБИВАЮЩИЙ   ЗВУК','Shatter','Shutter','Разбивающий звук [Shatter]','Разбивающий звук (Shutter)']){
    assert.equal(findEntries(ALL,query)[0].key,key)
    assert.deepEqual(findEntries(0,query).map(e=>e.key),[key])
    assert.equal(findEntries(SAVED,query,{},new Set([key]))[0].key,key)
    assert.match(spellRows(wizard,{query}),/data-action="spell" data-value="10637-shatter"/)
    assert.match(spellRows(bard,{query}),/Дребезги/)
    assert.match(rewardSpellOptions(query,[],'Бард','2'),/10637-shatter/)
    assert.equal(rewardSpellOptions(query,[shatter.id]),'')
  }
  assert.match(referenceRows(findEntries(0,'Shutter'),new Set(),null,'Shutter'),/Дребезги \(Shatter\)/)
  assert.deepEqual(shatter.classes,['Бард','Волшебник','Чародей'])
  assert.equal(shatter.level,2)
})

test('suggested references cannot be learned via an unavailable class, level, school or spellbook',()=>{
  const query='Разбивающий звук'
  assert.equal(rewardSpellOptions(query,[],'Колдун','2'),'')
  assert.deepEqual(findEntries(0,query,{level:1}),[])
  assert.deepEqual(findEntries(0,query,{job:'Колдун'}),[])
  for(const [g,extra] of [[group('warlock')],[group('wizard','book',1)],[group('bard'),{queryFilter:'Ограждение'}]]){
    const html=spellRows(g,{query,...extra})
    assert.doesNotMatch(html,/data-action="spell"/)
    assert.match(html,/data-action="read" data-value="spells\/10637-shatter"/)
  }
})

test('Divine Aid is a bonus action of three creatures, distinct from Aid and Divine Favor',()=>{
  const names=['Архиепископ','Коатль','Послушник священника']
  for(const query of ['Божественная помощь','divine aid','Божественная помощь (Divine Aid)']){
    const entries=findEntries(ALL,query)
    assert.deepEqual(entries.map(e=>e.name),names)
    assert.equal(findEntries(11,query).length,3)
    assert.deepEqual(findEntries(0,query),[])
    assert.equal(rewardSpellOptions(query),'')
    const rows=referenceRows(entries,new Set(),null,query)
    assert.match(rows,/Бонусное действие · Божественная помощь/)
    for(const times of [1,2,3])assert.ok(rows.includes(times+'/день'))
    for(const html of [noResults(0,query,false),spellRows(group('paladin'),{query})]){
      assert.match(html,/бонусное действие существ/)
      assert.doesNotMatch(html,/data-action="spell"/)
      for(const entry of entries)assert.ok(html.includes(entry.key))
      assert.match(html,/Подмога \(Aid\)/)
      assert.match(html,/Божественное благоволение \(Divine Favor\)/)
    }
  }
  assert.deepEqual(findEntries(0,'Aid').map(e=>e.spell.en),['Aid'])
  assert.deepEqual(findEntries(0,'Divine Favor').map(e=>e.spell.en),['Divine Favor'])
})

test('suggestions remain local to the 2024 guide',()=>{
  for(const guide of [guide14,pfGuide,redGuide]){
    assert.doesNotMatch(noResults(0,'Divine Aid',false,guide),/Архиепископ|бонусное действие существ/)
    assert.ok(!findEntries(0,'Shutter',{},new Set(),guide).some(e=>e.key==='spells/10637-shatter'))
  }
  assert.deepEqual(findEntries(0,'Разбивающий звук',{},new Set(),guide14),[])
})
