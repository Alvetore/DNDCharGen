import test from 'node:test'
import assert from 'node:assert/strict'
import {spellData14} from '../dnd-14-spell-data.js'
import {xgeSpellData14 as xge} from '../dnd-14-xge-spells.js'

const spell=id=>xge.find(row=>row[0]===id)

test('Xanathar adds 95 distinct 2014 cards with Russian text and dnd.su references',()=>{
  assert.equal(xge.length,95)
  const all=[...spellData14,...xge]
  for(const key of [0,1,2,13,14])assert.equal(new Set(all.map(row=>row[key])).size,all.length,'field '+key)
  for(const row of xge){
    const [id,name,en,level,school,classes,time,range,components,duration,ritual,concentration,checks,brief,path,lssId]=row
    assert.equal(row.length,16,id)
    assert.match(id,/^[a-z]+(-[a-z]+)*$/)
    assert.match(en,/[A-Za-z]/)
    assert.ok(Number.isInteger(level)&&level>=0&&level<=9,id)
    assert.ok(classes.length&&classes.length===new Set(classes).size,id)
    for(const field of [name,school,time,range,components,duration,brief])assert.match(field,/[а-яё]/i,id)
    assert.equal(checks.includes('Ритуал'),ritual,id)
    assert.equal(checks.includes('Концентрация'),concentration,id)
    assert.match(path,/^\/spells\/\d+-[^/]+\/$/,id)
    assert.equal(lssId,null,id)
  }
})

test('Xanathar class lists only include spells granted by this book',()=>{
  const counts={}
  for(const row of xge)for(const id of row[5])counts[id]=(counts[id]||0)+1
  assert.deepEqual(counts,{bard:12,cleric:7,druid:40,paladin:3,ranger:9,sorcerer:55,warlock:36,wizard:77})
  assert.deepEqual(spell('chaos-bolt')[5],['sorcerer'])
  assert.deepEqual(spell('find-greater-steed')[5],['paladin'])
  assert.deepEqual(spell('healing-spirit')[5],['druid','ranger'])
  assert.deepEqual(spell('toll-the-dead')[5],['cleric','warlock','wizard'])
  assert.deepEqual(Array.from({length:10},(_,i)=>xge.filter(row=>row[3]===i).length),[12,10,12,12,10,16,12,4,4,3])
  assert.deepEqual(xge.filter(row=>row[10]).map(row=>row[0]).sort(),['ceremony','skywrite'])
  assert.equal(xge.filter(row=>row[11]).length,50)
})

test('Xanathar spell summaries distinguish costs, expendable components and saving throws',()=>{
  assert.match(spell('ceremony')[8],/25 зм, расход/)
  assert.match(spell('infernal-calling')[8],/999 зм/)
  assert.match(spell('steel-wind-strike')[8],/1 серебряной монеты/)
  for(const id of ['summon-greater-demon','summon-lesser-demons'])assert.match(spell(id)[8],/расход при создании защитного круга/)
  assert.equal(spell('synaptic-static')[12],'Спасбросок Интеллекта')
  assert.match(spell('tensers-transformation')[12],/Свой спасбросок Телосложения/)
  assert.match(spell('healing-spirit')[13],/минимум два/)
  assert.match(spell('toll-the-dead')[13],/1к8.+1к12/)
})
