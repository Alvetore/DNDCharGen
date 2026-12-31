import test from 'node:test'
import assert from 'node:assert/strict'
import {moves,styles,styleBonus,bodyBonus} from '../cp2020-martial.js'

test('CP2020 style factors and all ten key attacks follow the table on page 100',()=>{
  const keys=['punch','kick','block','dodge','throw','hold','escape','choke','sweep','grapple']
  assert.deepEqual(Object.keys(moves),keys)
  const rows=Object.entries(styles).map(([id,{name,factor,bonuses}])=>{
    for(const [move,n] of Object.entries(bonuses))assert.ok(keys.includes(move)&&n>0)
    return [name,factor,keys.map(move=>styleBonus(id,move)).join('')]
  })
  assert.deepEqual(rows,[
    ['Каратэ',2,'2220000000'],['Дзюдо',1,'0001320022'],['Бокс',1,'3031000000'],
    ['Тайский бокс',4,'3320000001'],['Чой Ли Фут',3,'2221100020'],['Айкидо',3,'0043331132'],
    ['Звериное Кунг-Фу',3,'2220000010'],['Тхэквондо',4,'3321000020'],['Сават',2,'0411000000'],
    ['Борьба',1,'0000342224'],['Капоэйра',3,'1222000030']
  ])
})

test('CP2020 no style or a move outside the key attacks adds no bonus',()=>{
  assert.equal(styleBonus('karate','disarm'),0)
  assert.equal(styleBonus('boxing','grapple'),0)
  for(const key of ['',undefined,null,'__proto__','constructor',['karate'],['punch']]){
    assert.equal(styleBonus(key,'punch'),0)
    assert.equal(styleBonus('karate',key),0)
  }
})

test('CP2020 melee damage uses actual BODY including cold and linear frames',()=>{
  assert.deepEqual(Array.from({length:17},(_,body)=>bodyBonus(body)),[-2,-2,-2,-1,-1,0,0,0,1,1,2,4,4,6,6,8,8])
  for(const n of [-1,3.5,NaN,Infinity,'10',null])assert.throws(()=>bodyBonus(n),/ТЕЛО/)
})
