import test from 'node:test'
import assert from 'node:assert/strict'
import {arcaneShots14,xgeSubclasses14} from '../dnd-14-xge-classes.js'

const expected={
  barbarian:['ancestral-guardian','storm-herald','zealot'],
  bard:['glamour','swords','whispers'],
  cleric:['forge','grave'],
  druid:['dreams','shepherd'],
  fighter:['arcane-archer','cavalier','samurai'],
  monk:['drunken-master','kensei','sun-soul'],
  paladin:['conquest','redemption'],
  ranger:['gloom-stalker','horizon-walker','monster-slayer'],
  rogue:['inquisitive','mastermind','scout','swashbuckler'],
  sorcerer:['divine-soul','shadow-magic','storm-sorcery'],
  warlock:['celestial','hexblade'],
  wizard:['war-magic']
}
const stages={
  barbarian:[3,6,10,14],bard:[3,6,14],cleric:[1,2,6,8,17],druid:[2,6,10,14],
  fighter:[3,7,10,15,18],monk:[3,6,11,17],paladin:[3,7,15,20],ranger:[3,7,11,15],
  rogue:[3,9,13,17],sorcerer:[1,6,14,18],warlock:[1,6,10,14],wizard:[2,6,10,14],
  // Arcane Archer gains more shots at 10 and 18. Eyes of the Dark grants Darkness at 3.
  'arcane-archer':[3,7,15],'shadow-magic':[1,3,6,14,18]
}

test('XGE lists all 31 paths in stable order, including the four SCAG reprints',()=>{
  const paths=Object.values(xgeSubclasses14).flat()
  assert.equal(new Set(paths.map(p=>p.name)).size,31)
  assert.deepEqual(Object.keys(xgeSubclasses14).sort(),Object.keys(expected).sort())
  for(const [job,ids] of Object.entries(expected)){
    assert.deepEqual(xgeSubclasses14[job].map(p=>p.id),ids,job)
  }
})

test('XGE features have Russian summaries at the appropriate class levels',()=>{
  for(const [job,paths] of Object.entries(xgeSubclasses14)){
    for(const {id,name,source,features} of paths){
      assert.equal(source,'XGE',id)
      assert.match(name,/[А-ЯЁ]/u,id)
      const levels=features.map(([level])=>level)
      assert.deepEqual(levels,[...levels].sort((a,b)=>a-b),id)
      assert.deepEqual([...new Set(levels)],stages[id]||stages[job],id)
      const titles=new Set()
      for(const [level,title,brief] of features){
        assert.match(title,/[А-ЯЁ]/u,id)
        assert.match(brief,/[А-ЯЁа-яё]/u,id+' '+title)
        assert.ok(!titles.has(level+title),id+' '+title)
        titles.add(level+title)
      }
    }
  }
})

test('each of the eight Arcane Shot choices has a 3rd-level entry and its 18th-level upgrade',()=>{
  const archer=xgeSubclasses14.fighter.find(p=>p.id==='arcane-archer')
  assert.deepEqual(arcaneShots14,['Взрывная стрела','Изгоняющая стрела','Ищущая стрела','Обманная стрела',
    'Ослабляющая стрела','Пронзающая стрела','Сжимающая стрела','Теневая стрела'])
  for(const shot of arcaneShots14){
    const row=archer.features.find(([level,title])=>level===3&&title===shot)
    assert.ok(row,shot)
    assert.match(row[2],/18-го/,shot)
  }
})
