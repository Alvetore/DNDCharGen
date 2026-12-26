import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'

const items=[...book.values()].filter(e=>e.magicItem)
const tips=new Map(items.map(e=>[e.en,e.brief]))

test('all 2024 magic items have a Russian quick rule, including general family cards',()=>{
  assert.ok(items.length>=602)
  for(const item of items){
    assert.match(item.brief,/[а-яё]{3,}/i,item.key)
    assert.doesNotMatch(item.brief,/undefined|NaN|\[object|^[A-Z]/,item.key)
  }
  assert.match(tips.get('Potion of Heroism'),/10 временных хитов/)
  assert.match(tips.get('Spell Scroll'),/Сл 10/)
  assert.match(tips.get('Wand of the War Mage, +2'),/\+2 к атакам заклинаниями/)
  assert.match(tips.get('Ring of Evasion'),/Реакцией.*Ловкости/)
  assert.match(tips.get('Manual of Quickness of Action'),/Ловкость/)
})

test('enspelling tables agree across armor, weapons and staves at each spell level',()=>{
  for(const base of ['Armor','Staff','Weapon'])for(const [level,dc] of [13,13,13,15,15,17,17,18,18].entries()){
    const key='Enspelled '+base+' ('+(level?'level '+level:'cantrip')+')'
    assert.ok(tips.get(key)?.includes('Сл '+dc+', атака +'+(dc-8)),key)
  }
})
