import test from 'node:test'
import assert from 'node:assert/strict'
import {drugs} from '../cp2020-drugs.js'

test('CP2020 pp. 122–123 list nine preparations with distinct header values, units and pack prices',()=>{
  assert.deepEqual(drugs.map(({id,page,name,price,drug:{type,strength,dc,unit,pack}})=>
    [id,page,name,type,strength,dc,price,unit,pack]),[
    ['g-synthcoke',122,'СинтКокс','Стимулятор',1,20,1000,'minute',1],
    ['g-stim',122,'Стим','Стимулятор',3,10,500,'minute',1],
    ['g-syncomp',122,'Синкамп 15','Противоядие',3,13,650,'turn',1],
    ['g-speedheal',122,'Спидхил','Лечебный препарат',2,33,1650,'hour',1],
    ['g-boost',123,'Буст','Усилитель INT',4,12,600,'hour',1],
    ['g-blue-glass',123,'Голубое Стекло','Галлюциноген',1,18,990,'minute',1],
    ['g-smash',123,'Смэш','Эйфорический',1,2,100,'minute',6],
    ['g-dorph',123,"'Дорфы",'Анальгетик',2,5,250,'turn',1],
    ['g-black-lace',123,'Чёрное кружево','Анальгетик',3,13,650,'hour',1]
  ])
  for(const item of drugs){
    assert.equal(item.kind,'gear')
    assert.equal(item.group,'Препараты')
    assert.ok(item.note.trim(),item.name)
  }
})
