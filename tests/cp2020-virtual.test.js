import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP} from '../cp2020.js'
import {newFortress,editCell,fortressStats,readFortress} from '../cp2020-fortress.js'
import {virtualStats,creationPlan,checkCreation} from '../cp2020-virtual.js'
import {heroCreator,virtualPanel} from '../cp2020-virtual-views.js'

const space=(type=0,quality=1)=>({slot:1,type,quality})
const object=(type,quality=1)=>({...space(type,quality),title:''})
const crowd=(count,quality=1)=>({...object(8,quality),count})
const lead={int:7,rank:3}
const file=slot=>({slot,type:0,title:''})

test('CP2020 pp. 171–173 six size limits scale memory and budget without scaling time or difficulty',()=>{
  const rows=[
    [100,1,10000,10,2],[1000,2,50000,15,15],[10000,4,100000,20,7200],
    [100000,8,500000,25,86400],[1000000,16,1000000,30,864000],[1000000000,32,10000000,35,8640000]
  ]
  for(const [type,[objects,mu,price,difficulty,seconds]] of rows.entries()){
    for(let q=1;q<=5;q++)assert.deepEqual(virtualStats(space(type,q)),{objects,mu:mu*q,price:price*q,difficulty,seconds})
  }
})

test('CP2020 single objects take a second without a die and keep hundredths of MU in filled modules',()=>{
  assert.deepEqual(virtualStats(object(6)),{objects:1,mu:0.01,price:null,difficulty:null,seconds:1})
  assert.equal(virtualStats(object(7,4)).mu,0.08)
  assert.deepEqual(checkCreation(creationPlan(object(7),lead)),{success:true,total:null})
  const f=newFortress(1)
  f.files=Array.from({length:9},()=>file(1))
  f.virtuals=[...Array.from({length:10},()=>object(7,5)),object(6),object(6,2)]
  const stats=fortressStats(f)
  assert.deepEqual(stats.used,[10,0.03,0,0])
  assert.equal(stats.mu,10.03)
  assert.equal(stats.costs.Виртуальности,0)
  assert.deepEqual(stats.warnings,[])
  assert.deepEqual(stats.placements[10],{parts:[{slot:2,mu:0.01}],overflow:0})
})

test('CP2020 pp. 173–174 crowd batches and individuals scale check thresholds independently of their MU',()=>{
  for(const [count,mu] of [[1,1],[99,1],[100,1],[101,2],[200,2],[28000,280]]){
    for(let q=1;q<=5;q++){
      assert.deepEqual(virtualStats(crowd(count,q)),{mu,price:null,objects:null,difficulty:16*q,seconds:null})
      assert.deepEqual(virtualStats(object(9,q)),{mu:2,price:null,objects:null,difficulty:21*q,seconds:null})
    }
  }
  assert.equal(creationPlan(crowd(100,5),lead,[lead]).seconds,null)
})

test('CP2020 Creator uses current hero INT and Interface, one die per team and strict success above difficulty',()=>{
  const h={...createCP(),role:'netrunner',ranks:{interface:3},wounds:9}
  const before=structuredClone(h)
  assert.deepEqual(heroCreator(h),{int:4,rank:3})
  assert.equal(heroCreator({...h,role:'solo'}),null)
  assert.equal(heroCreator({...h,system:'red'}),null)
  const solo=creationPlan(space(1),lead)
  assert.deepEqual(checkCreation(solo,5),{success:false,total:15})
  assert.deepEqual(checkCreation(solo,6),{success:true,total:16})
  const team=creationPlan(space(1),heroCreator(h),[{int:4,rank:1}])
  assert.deepEqual(team,{base:12,difficulty:15,seconds:8,people:2})
  assert.deepEqual(checkCreation(team,3),{success:false,total:15})
  assert.deepEqual(checkCreation(team,4),{success:true,total:16})
  const boosted=creationPlan(space(1),{int:11,rank:3})
  assert.deepEqual(checkCreation(boosted,1),{success:false,total:15})
  assert.deepEqual(checkCreation(boosted,2),{success:true,total:16})
  assert.equal(creationPlan(space(2),lead,[lead,lead]).seconds,2400)
  assert.equal(creationPlan(space(0),lead,Array(10).fill(lead)).seconds,1)
  assert.deepEqual(h,before)
  for(const face of [0,11,'3',null,1.5,NaN])assert.throws(()=>checkCreation(team,face))
  for(const helpers of [null,Array(1),[null],Array(11).fill(lead),[{int:11,rank:1}],[{int:1,rank:-1}],[{int:'7',rank:4}]])
    assert.throws(()=>creationPlan(space(),lead,helpers))
  assert.equal(creationPlan(space(1),{int:13,rank:3}).base,16)
  for(const bad of [{int:0,rank:1},{int:14,rank:1},{int:7,rank:11},{int:1.5,rank:2},undefined])
    assert.throws(()=>creationPlan(space(),bad))
})

test('CP2020 Hunting Club takes eight connected memories and warns if a full module separates the free spaces',()=>{
  const hall=newFortress(4)
  hall.virtuals=[{...space(4,5),title:'Охотничий клуб'}]
  const s=fortressStats(hall)
  assert.equal(s.mu,80)
  assert.equal(s.placements[0].parts.length,8)
  assert.ok(s.placements[0].parts.every(p=>p.mu===10))
  assert.deepEqual(s.warnings,[])
  const initial=newFortress(1)
  const f=editCell(initial,initial.cells.indexOf('m3'),initial.cells.indexOf('m2')-20)
  f.files=Array.from({length:10},()=>file(2))
  f.virtuals=[space(4)]
  const separated=fortressStats(f)
  assert.deepEqual(separated.used,[16,10,0,0])
  assert.equal(separated.placements[0].overflow,6)
  assert.match(separated.warnings.join(' '),/10 MU/)
  f.files.pop()
  const connected=fortressStats(f)
  assert.deepEqual(connected.used,[10,10,5,0])
  assert.equal(connected.placements[0].overflow,0)
})

test('CP2020 legacy rooms, named virtual objects and inhabitants round-trip without derived or foreign fields',()=>{
  const f=newFortress(1)
  f.virtuals=[space(0),{...space(1),title:'<Комната>'},object(6),object(7),crowd(131,2),object(9)]
  const restored=readFortress(JSON.parse(JSON.stringify(f)))
  assert.deepEqual(restored,f)
  const html=virtualPanel(restored,fortressStats(restored))
  assert.match(html,/cp2020\/rule\/virtual/)
  assert.match(html,/&lt;Комната&gt;/)
  assert.doesNotMatch(html,/<Комната>/)
  restored.virtuals[4].count=200
  assert.equal(f.virtuals[4].count,131)
  for(const v of [space(6),space(8),object(8),object(10),object(6,0),object(7,6),{...object(9),count:1},
    {...object(9),slot:5},{...space(),title:null},{...object(6),title:'a'.repeat(101)},{...space(),mu:2},
    ...[0,28001,null,1.5,'100'].map(n=>crowd(n))]){
    assert.throws(()=>readFortress({...f,virtuals:[v]}))
  }
})
