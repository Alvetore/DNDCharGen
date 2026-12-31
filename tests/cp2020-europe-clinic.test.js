import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../cp2020-market.js'
import {clinicPanel,clinicQuote,clinicResult} from '../cp2020-europe-clinic.js'

const kerenzikov='c-kerenzikov'
function resolve(plan,...faces){
  const result=clinicResult(plan,sides=>{
    assert.equal(sides,6)
    return faces.shift()
  })
  assert.deepEqual(faces,[])
  return result
}

test('CP2020 clinic · duration uses maximum cost and only scales per-level implants',()=>{
  assert.equal(clinicQuote(kerenzikov,1,1000).days,6)
  const plan=clinicQuote(kerenzikov,2,899,true)
  assert.equal(plan.days,12)
  assert.equal(plan.price,11866.8)
  assert.equal(plan.penalty,2)
  assert.deepEqual(resolve(plan,6,4,3,6,4),{
    firstFaces:[6,4],secondFaces:[3,6],first:10,second:5,loss:5,months:2
  })
  assert.equal(clinicQuote('c-grafted-muscle',2,1000).days,12)
})

test('CP2020 clinic · each started 100 eb saved affects each repeat die before scaling and modifiers',()=>{
  for(const [rate,penalty] of [[1000,0],[999.99,1],[900,1],[899.99,2],[800,2],[0.01,10]]){
    assert.equal(clinicQuote(kerenzikov,1,rate).penalty,penalty)
  }
  const half=clinicQuote('cb-cutter',1,999.99)
  assert.equal(half.days,4)
  assert.equal(half.price,3999.96)
  assert.equal(resolve(half,6,4).loss,1.5)
  const minus=clinicQuote('cb-tazer-grip',1,800)
  assert.equal(minus.days,10)
  assert.equal(resolve(minus,6,6,1,6).second,2)
  assert.equal(resolve(minus,6,6,1,1).loss,10)
})

test('CP2020 clinic · neither gain humanity nor wait a negative number of months',()=>{
  const standard=resolve(clinicQuote(kerenzikov,1,1000),1,6)
  assert.equal(standard.months,6)
  assert.equal(standard.loss,0)
  const fast=resolve(clinicQuote(kerenzikov,1,1000,true),1,6,6)
  assert.equal(fast.months,0)
  assert.equal(fast.loss,0)
})

test('CP2020 clinic · fixed costs require no humanity dice, half-day rounds money once',()=>{
  const half=clinicQuote('c-light-tattoo',1,999.99)
  assert.equal(half.days,0.5)
  assert.equal(half.price,500)
  assert.equal(resolve(half).loss,0)
  const one=resolve(clinicQuote('c-biomonitor',1,500,true),5)
  assert.equal(one.months,1)
  assert.equal(one.loss,0)
})

test('CP2020 clinic · reject invalid rates, levels, d6 results and unsuitable catalog items',()=>{
  for(const rate of [0,-1,'900',999.999,1000.01,Infinity,NaN])assert.equal(clinicQuote(kerenzikov,1,rate),null)
  for(const level of [0,1.5,3,'1',NaN])assert.equal(clinicQuote(kerenzikov,level,1000),null)
  for(const id of ['absent','c-hand','c-realskinn',catalog.keys().next().value])assert.equal(clinicQuote(id,1,1000),null)
  const plan=clinicQuote(kerenzikov,1,1000,true)
  for(const face of [0,7,'2',2.5,NaN,undefined]){
    assert.throws(()=>resolve(plan,face,1,1),/1к6/)
    assert.throws(()=>resolve(plan,1,face,1),/1к6/)
    assert.throws(()=>resolve(plan,1,1,face),/1к6/)
  }
  const html=clinicPanel()
  assert.match(html,/value="c-kerenzikov" selected/)
  assert.doesNotMatch(html,/value="c-(hand|realskinn)"/)
})
