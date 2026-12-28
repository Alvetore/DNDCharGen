import test from 'node:test'
import assert from 'node:assert/strict'
import {artificer14,tceSubclasses14} from '../dnd-14-tce-classes.js'
import {classes14} from '../dnd-14-classes.js'

const expected={
  artificer:['alchemist','armorer','artillerist','battle-smith'],
  barbarian:['path-of-beast','wild-magic'],
  bard:['creation','eloquence'],
  cleric:['order','peace','twilight'],
  druid:['spores','stars','wildfire'],
  fighter:['psi-warrior','rune-knight'],
  monk:['mercy','astral-self'],
  paladin:['glory','watchers'],
  ranger:['fey-wanderer','swarmkeeper'],
  rogue:['phantom','soulknife'],
  sorcerer:['aberrant-mind','clockwork-soul'],
  warlock:['fathomless','genie'],
  wizard:['bladesinging','scribes']
}
const stages={
  artificer:[3,5,9,15],barbarian:[3,6,10,14],bard:[3,6,14],cleric:[1,2,6,8,17],
  druid:[2,6,10,14],fighter:[3,7,10,15,18],monk:[3,6,11,17],paladin:[3,7,15,20],
  ranger:[3,7,11,15],rogue:[3,9,13,17],sorcerer:[1,6,14,18],warlock:[1,6,10,14],
  wizard:[2,6,10,14]
}

test('TCE adds 26 paths to the original classes and four artificer specialties in stable order',()=>{
  const paths=Object.values(tceSubclasses14).flat()
  assert.equal(paths.length,30)
  assert.equal(new Set(paths.map(p=>p.name)).size,30)
  const all=classes14.flatMap(c=>c.sub)
  for(const [job,ids] of Object.entries(expected)){
    const c=classes14.find(c=>c.id===job)
    assert.deepEqual(tceSubclasses14[job].map(p=>p.id),ids,job)
    assert.deepEqual(c.sub.filter(p=>p.source==='TCE').map(p=>p.id),ids,job)
    for(const id of ids)assert.equal(all.filter(p=>p.id===id).length,1,id)
  }
})

test('TCE summaries and individual features are readable at all subclass milestones',()=>{
  for(const [job,paths] of Object.entries(tceSubclasses14)){
    for(const {id,name,brief,source,features} of paths){
      assert.equal(source,'TCE',id)
      assert.match(name,/[А-ЯЁ]/u,id)
      assert.match(brief,/[А-ЯЁа-яё]/u,id)
      const levels=features.map(([level])=>level)
      assert.deepEqual(levels,[...levels].sort((a,b)=>a-b),id)
      assert.deepEqual([...new Set(levels)],stages[job],id)
      const titles=new Set()
      for(const [level,title,description] of features){
        assert.match(title,/[А-ЯЁ]/u,id)
        assert.match(description,/[А-ЯЁа-яё]/u,id+' '+title)
        assert.ok(!titles.has(level+title),id+' '+title)
        titles.add(level+title)
      }
    }
  }
})

test('artificer includes the base proficiencies, spellcasting, infusions and item milestones',()=>{
  const art=classes14.find(c=>c.id==='artificer')
  assert.equal(art.source,'TCE')
  assert.equal(art.url,'https://dnd.su/class/137-artificer/')
  assert.equal(art.die,8)
  assert.deepEqual(art.saves,[2,3])
  assert.deepEqual(art.tools,['Воровские инструменты','Инструменты ремонтника'])
  assert.deepEqual(art.armor,['Лёгкие доспехи','Средние доспехи','Щиты'])
  assert.equal(art.skillCount,2)
  assert.equal(art.skills.length,7)
  assert.equal(art.subLevel,3)
  assert.deepEqual(art.asi,[4,8,12,16,19])
  assert.deepEqual(artificer14.sub,[])
  assert.deepEqual(artificer14.features.map(([level])=>level),[1,1,1,2,3,3,6,7,10,11,14,18,20])
  const levels=new Map(art.features.map(([level,title])=>[title,level]))
  for(const [level,name] of [[1,'Использование заклинаний'],[2,'Инфузирование предмета'],
    [7,'Проблеск гениальности'],[11,'Хранящий заклинания предмет'],[20,'Душа изобретения']]){
    assert.equal(levels.get(name),level,name)
  }
})

test('each TCE oath describes two separate Channel Divinity options at level three',()=>{
  const names={glory:['Несравненный спортсмен','Впечатляющий удар'],watchers:['Воля смотрителей','Изгнание экстрапланара']}
  for(const {id,features} of tceSubclasses14.paladin){
    const channels=features.filter(([lv,,text])=>lv===3&&text.includes('Божественный канал'))
    assert.deepEqual(channels.map(([,title])=>title),names[id],id)
  }
})

test('all three beast weapons have their own entries and the advanced runes start at level seven',()=>{
  const beast=tceSubclasses14.barbarian.find(p=>p.id==='path-of-beast')
  const knight=tceSubclasses14.fighter.find(p=>p.id==='rune-knight')
  assert.deepEqual(beast.features.filter(([n])=>n===3).map(([,name])=>name),['Форма зверя','Укус','Когти','Хвост'])
  const runes=knight.features.filter(([,title])=>title.startsWith('Руна '))
  assert.deepEqual(runes.map(([level])=>level),[3,3,3,3,7,7])
  assert.deepEqual(runes.slice(4).map(([,name])=>name),['Руна холма','Руна бури'])
})
