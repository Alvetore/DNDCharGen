import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareRedGuide} from '../red-guide.js'
import {groups,martialForms,martialSkills} from '../red-skills.js'
import {martialMoves} from '../red-martial.js'
import {animals} from '../red-martial-dlc.js'
import {marketBooks as books} from '../red-market.js'
import {findEntries} from '../book.js'
import {article} from '../views.js'

const guide=prepareRedGuide()
const lookup=(type,query,filter={})=>findEntries(type,query,filter,new Set(),guide)
const style=name=>guide.book.get('red/8/'+name)

test('all RED skills have individual uses, examples, sources and sheet-compatible formulas',()=>{
  const skills=lookup(4,'')
  assert.equal(skills.length,93)
  assert.equal(new Set(skills.map(e=>e.brief)).size,skills.length)
  assert.equal(new Set(skills.map(e=>e.full)).size,skills.length)
  for(const [group,list] of Object.entries(groups)){
    for(const [name,stat,minimum,cost=1] of list){
      const e=guide.book.get('red/4/'+name)
      assert.equal(e.group,group)
      assert.equal(e.stat,stat)
      assert.equal(e.fields.Проверка,stat+' + уровень навыка + 1к10')
      assert.equal(e.fields['Стоимость уровня'],cost===2?'2 очка':'1 очко')
      if(minimum)assert.ok(e.fields['На старте'].includes(minimum))
      assert.ok(e.brief&&e.full&&e.related.length,name)
      assert.match(e.publication,/стр\. \d+/)
      for(const key of e.related)assert.ok(guide.book.has(key),key)
    }
  }
  assert.ok(lookup(4,'спрятанного пистолета').some(e=>e.name==='Восприятие'))
  assert.match(article('red/4/Драка'),/Захват.*−2.*Удушение.*Бросок/s)
})

test('four core and 23 Interface styles link back to skills and preserve all move checks',()=>{
  assert.equal(lookup(8,'',{source:books.core}).length,4)
  assert.equal(lookup(8,'',{source:books.interface}).length,23)
  for(const [i,name] of martialForms.entries()){
    const e=style(name),skill=guide.book.get('red/4/'+martialSkills[i])
    assert.ok(e.related.includes(skill.key)&&skill.related.includes(e.key))
    assert.match(e.full,/Восстановление · СЛ 13/)
    for(const move of martialMoves[name]){
      const block=e.full.split('\n\n').find(text=>text.startsWith(move.title+'\n'))
      assert.ok(block?.includes(move.condition),move.title)
      if(move.dc)assert.ok(block.includes('СЛ '+move.dc),move.title)
      if(move.stat)assert.ok(block.includes(move.stat+' '+(move.min??8)+'+'),move.title)
      if(move.skill)assert.ok(block.includes(move.skill+' '+move.rank+'+'),move.title)
      if(move.opposed)assert.ok(block.includes(move.opposed),move.title)
      if(move.attack)assert.match(block,/против Уклонения/)
      if(move.effect)assert.ok(block.includes(move.effect),move.title)
      if(move.failure)assert.ok(block.includes(move.failure),move.title)
    }
  }
})

test('RED guide shows variable difficulties, risks, choices and critical injuries without a hero',()=>{
  const [kendo]=lookup(8,'Разрез пули')
  assert.equal(kendo,style('Кендо'))
  assert.match(article(kendo.key),/ВОЛЯ 8\+.*Холодное оружие 6\+.*Атака противника.*При провале.*эпицентром/s)
  assert.match(style('Многорукий ближний бой').full,/СЛ 15.*повторе.*СЛ 17/)
  assert.match(style('Панцерфауст').full,/СЛ 11 \+ 2.*выше 15.*до конца боя/s)
  for(const animal of Object.keys(animals))assert.ok(style('Кунг-фу').full.includes(animal))
  assert.match(style('Каратэ').full,/Перелом рёбер.*−8.*Трещина черепа/)
  assert.match(style('Тхэквондо').full,/Травма позвоночника.*−8.*Травма мозга/)
  assert.match(style('Дзюдо').full,/Перелом руки/)
  assert.match(style('Бокс').full,/Перелом челюсти/)
})
