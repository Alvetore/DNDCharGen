import test from 'node:test'
import assert from 'node:assert/strict'
import {backup,credibility,netActions,roleFacts,rolePages,teammates} from '../red-role-tables.js'

const ranks=[1,2,3,4,5,6,7,8,9,10]
const facts=(role,rank)=>roleFacts(role,rank).flat().join(' ')

test('RED role cards have plain text and book references at all ten ranks',()=>{
  const roles=['rockerboy','solo','netrunner','tech','medtech','media','exec','lawman','fixer','nomad']
  assert.deepEqual(Object.keys(rolePages).sort(),roles.sort())
  for(const role of roles){
    assert.match(rolePages[role],/^\d{3}/)
    for(const rank of ranks){
      const rows=roleFacts(role,rank)
      assert.ok(rows.length>=1&&rows.length<=5,role+' '+rank)
      for(const row of rows){
        assert.equal(row.length,2)
        for(const part of row){
          assert.equal(typeof part,'string')
          assert.ok(part.trim().length)
          assert.doesNotMatch(part,/[<>]|undefined|NaN/)
        }
      }
    }
  }
  assert.deepEqual(roleFacts('unknown',4),[])
  for(const invalid of [undefined,0,1.5,11,'4'])assert.deepEqual(roleFacts('lawman',invalid),[])
})

test('RED net actions, publication credibility and corporate benefits follow separate thresholds',()=>{
  assert.deepEqual(ranks.map(netActions),[2,2,2,3,3,3,4,4,4,5])
  assert.deepEqual(ranks.map(credibility),[2,2,3,3,4,4,5,5,6,7])
  assert.deepEqual(ranks.map(teammates),[0,0,1,1,2,2,2,2,3,3])
  for(const rank of ranks){
    assert.ok(roleFacts('netrunner',rank)[0][1].startsWith(String(netActions(rank))))
    assert.ok(roleFacts('media',rank)[0][1].startsWith(credibility(rank)+' из 10'))
    assert.ok(roleFacts('exec',rank)[0][1].startsWith(String(teammates(rank))))
  }
  assert.doesNotMatch(facts('exec',5),/Trauma Team/)
  assert.match(facts('exec',6),/Trauma Team Silver/)
  assert.match(facts('exec',7),/Дом в бивервилле/)
  assert.match(facts('exec',8),/Trauma Team Executive/)
  assert.match(facts('exec',10),/пентхаус/)
})

test('RED lawman rolls of six advance one unit tier, including the three-rank sheriff group',()=>{
  const groups=[
    [1,8,7,20,4],[3,10,7,25,5],[5,14,13,35,4],
    [8,16,15,50,6],[9,15,18,35,4],[10,14,11,35,6]
  ]
  for(const rank of ranks){
    const [start,...stats]=groups.findLast(([min])=>rank>=min)
    const {unit,combat,sp,hp,move}=backup(rank)
    assert.deepEqual([combat,sp,hp,move],stats)
    assert.equal(roleFacts('lawman',rank)[0][0],unit)
    const next=groups.find(([min])=>min>start)?.[0]??10
    assert.deepEqual(backup(rank,true),backup(next))
  }
  assert.match(facts('lawman',10),/две группы/)
})

test('RED stage, market and motorpool limits retain earlier options when appropriate',()=>{
  assert.match(facts('rockerboy',2),/Большой группы пока нет/)
  assert.match(facts('rockerboy',3),/СЛ8.*СЛ10.*СЛ12/)
  assert.match(facts('rockerboy',10),/Стадионы/)
  assert.doesNotMatch(facts('fixer',4),/Ночной рынок/)
  assert.match(facts('fixer',5),/Ночной рынок/)
  assert.match(facts('fixer',7),/очень дорого/)
  assert.match(facts('fixer',9),/полуночный рынок/)
  assert.match(facts('fixer',10),/Удвоить оплату/)
  assert.doesNotMatch(facts('nomad',4),/спорткар/)
  assert.match(facts('nomad',5),/спорткар/)
  assert.match(facts('nomad',7),/AV-4/)
  assert.match(facts('nomad',9),/гирокоптер.*спорткар.*AV-4.*яхта/)
  assert.match(facts('nomad',10),/весь автопарк сразу/)
})
