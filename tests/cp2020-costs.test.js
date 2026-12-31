import test from 'node:test'
import assert from 'node:assert/strict'
import {skills} from '../cp2020-data.js'
import {styles} from '../cp2020-martial.js'
import {skillFactor,trainingCost} from '../cp2020-costs.js'

test('CP2020 skill descriptions on pp. 46–53 give fourteen fixed multipliers above one',()=>{
  const ids=Object.keys(skills).filter(id=>id!=='martialArts')
  assert.deepEqual(ids.filter(id=>skillFactor(id)===2),[
    'pilotFixed','pilotDirigible','stealth','aeroTech','basicTech','cyberTech','demolitions',
    'electronicSecurity','pharmaceuticals','weaponsmith'
  ])
  assert.deepEqual(ids.filter(id=>skillFactor(id)===3),['pilotRotor','pilotAV','avTech','gyroTech'])
  for(const id of ids)assert.ok([1,2,3].includes(skillFactor(id)),id)
  for(const [id,style] of Object.entries(styles))assert.equal(skillFactor(id),style.factor)
})

test('CP2020 training starts at ten IP, then multiplies the current rank as on pp. 53–54',()=>{
  for(const id of [...Object.keys(skills),...Object.keys(styles)]){
    if(id==='martialArts')continue
    assert.equal(trainingCost(id,0),10,id)
    assert.equal(trainingCost(id,9),90*skillFactor(id),id)
  }
  assert.equal(trainingCost('brawling',4),40)
  assert.equal(trainingCost('brawling',5),50)
  assert.equal(trainingCost('choyLiFut',4),120)
  assert.equal(trainingCost('taekwondo',1),40)
  assert.equal(trainingCost('electronicSecurity',3),60)
})

test('CP2020 only language permits a choice of family factor',()=>{
  assert.equal(trainingCost('language',2),20)
  for(const n of [1,2,3]){
    assert.equal(trainingCost('language',0,n),10)
    assert.equal(trainingCost('language',2,n),20*n)
  }
  for(const n of [0,4,1.5,'1',true,null,NaN])assert.throws(()=>trainingCost('language',0,n))
  assert.equal(trainingCost('pilotAV',2,3),60)
  assert.throws(()=>trainingCost('pilotAV',2,1))
  assert.throws(()=>trainingCost('boxing',1,3))
})

test('CP2020 training rejects missing styles, invalid IDs and out-of-range ranks',()=>{
  for(const id of ['martialArts','unknown','constructor','__proto__',null,undefined,['boxing'],['rifle']]){
    assert.throws(()=>skillFactor(id))
    assert.throws(()=>trainingCost(id,0,1))
  }
  for(const n of [-1,10,0.5,'3',null,undefined,true,Infinity,NaN])assert.throws(()=>trainingCost('melee',n))
})
