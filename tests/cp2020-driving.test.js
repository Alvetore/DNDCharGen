import test from 'node:test'
import assert from 'node:assert/strict'
import {checkCP,createCP} from '../cp2020.js'
import {catalog} from '../cp2020-market.js'
import {vehicleProfile} from '../cp2020-transport.js'
import {
  controls,vehicleTypes,vehicleExamples,drivePlan,lossDice,controlLoss,collisionPlan,collisionDamage,vehicleHits
} from '../cp2020-driving.js'

const simple={type:'car',skill:'driving',difficulty:15}

test('CP2020 p. 113 applies each vehicle modifier once and subtracts 0, 2, 4 or 6 for speed',()=>{
  const h=createCP()
  for(const [type,bonus,skill] of [
    ['car',0,'driving'],['limo',-3,'driving'],['sport',2,'driving'],['truck',-4,'driving'],
    ['motorcycle',1,'motorcycle'],['rotor',0,'pilotRotor'],['tilt',0,'pilotRotor'],
    ['av4',-2,'pilotAV'],['av6',2,'pilotAV'],['av7',1,'pilotAV'],['boat',-1,null],['other',0,null]
  ]){
    assert.equal(vehicleTypes[type][2],skill)
    for(const [speed,penalty] of [[1,0],[2,2],[3,4],[4,6]]){
      const plan=drivePlan(h,{...simple,type,skill:skill??'driving',speed})
      assert.deepEqual([plan.typeBonus,plan.penalty,plan.base],[bonus,penalty,8+bonus-penalty],type)
    }
  }
  for(const skill of controls){
    const plan=drivePlan(h,{...simple,skill,type:'other',difficulty:25})
    assert.equal(plan.air,['pilotRotor','pilotFixed','pilotDirigible','pilotAV'].includes(skill),skill)
  }
  for(const [id,base] of [['cb-shiva',14],['cb-bell-spy-eye',6],['uk-pursuit',10],['nw-wolverine',9]]){
    const {type,skill,handling}=vehicleProfile(catalog.get(id))
    assert.equal(drivePlan(h,{type,skill,handling,difficulty:15}).base,base,id)
  }
})

test('CP2020 control uses current REF, rank, remaining luck and manoeuvre difficulty without spending anything',()=>{
  const h=createCP()
  h.wounds=5
  h.ranks.driving=4
  h.luckSpent=4
  const before=structuredClone(h)
  const plan=drivePlan(h,{...simple,type:'sport',difficulty:20,speed:3,handling:-1,luck:2,mod:3})
  assert.deepEqual(plan,{
    base:12,skill:'driving',skillTotal:10,typeBonus:2,handling:-1,penalty:4,mod:3,difficulty:20,luck:2,air:false
  })
  assert.equal(checkCP(plan.base,plan.difficulty,7).success,false)
  assert.equal(checkCP(plan.base,plan.difficulty,8).success,true)
  assert.throws(()=>drivePlan(h,{...simple,luck:3}))
  assert.deepEqual(h,before)
})

test('CP2020 control rejects foreign systems, missing skills and invalid difficulty or modifier choices',()=>{
  const h=createCP()
  for(const [field,values] of Object.entries({
    type:['constructor','__proto__',['car'],null,'av9'],skill:[null,'rifle',['driving'],'constructor'],
    difficulty:[10,16,30,'15'],speed:[0,5,1.5,'1'],handling:[-100,100,0.5,'1'],
    mod:[-100,100,0.5,'1'],luck:[-1,7,0.1,'2']
  }))for(const value of values)assert.throws(()=>drivePlan(h,{...simple,[field]:value}))
  assert.throws(()=>drivePlan({...h,system:'red'},simple))
  assert.equal(drivePlan(h,{...simple,handling:-99,mod:99,luck:6}).base,14)
})

test('CP2020 loss of control uses the correct dice in order for all six ground and air results',()=>{
  for(const air of [false,true])for(const face of [1,2,3,4,5,6]){
    const groups=lossDice(face,air).map(({count,sides})=>[count,sides])
    const damage=!air&&face>=5
    assert.deepEqual(groups,face<=2?[]:damage?[[1,10],[5,6]]:[[1,10]])
    const sides=[],faces=[1,6,2,5,3],roll=n=>{
      sides.push(n)
      return sides.length===1?10:faces[sides.length-2]
    }
    const result=controlLoss(face,air,roll)
    assert.deepEqual(sides,face<=2?[]:damage?[10,6,6,6,6,6]:[10])
    const meters=(air?[0,0,150,150,300,300]:[0,0,30,30,30,30])[face-1]
    assert.deepEqual(result,{face,distance:face<=2?0:10,meters,faces:damage?faces:[],loss:damage?17:0})
  }
  for(const face of [0,7,'1',1.5,null,NaN])assert.throws(()=>controlLoss(face,false,()=>1))
  assert.throws(()=>lossDice(3,1))
  assert.throws(()=>controlLoss(4,true,()=>11))
  assert.throws(()=>controlLoss(6,false,n=>n===10?1:7))
})

test('CP2020 p. 113 collision counts complete groups of 20 speed units before multiplying by object weight',()=>{
  for(const [weight,factor,whole] of [['tiny',0.5,1],['light',1,3],['medium',2,6],['heavy',3,9],['huge',4,12]]){
    for(const speed of [60,79])assert.deepEqual(collisionPlan(speed,weight),{speed,factor,whole,half:weight==='tiny'})
    for(const speed of [0,19])assert.deepEqual(collisionDamage(speed,weight,()=>assert.fail('unexpected die')),
      {faces:[],last:0,loss:0,passenger:0})
  }
  assert.deepEqual(collisionPlan(40,'tiny'),{speed:40,factor:0.5,whole:1,half:false})
  assert.deepEqual(collisionPlan(9999,'tiny'),{speed:9999,factor:0.5,whole:249,half:true})
  const max=collisionDamage(9999,'huge',sides=>sides)
  assert.deepEqual([max.faces.length,max.loss,max.passenger],[1996,11976,5988])
  for(const speed of [-1,1.5,10000,'20',null,NaN,Infinity])assert.throws(()=>collisionPlan(speed,'light'))
  for(const weight of ['constructor','__proto__','car',['heavy'],null])assert.throws(()=>collisionPlan(20,weight))
})

test('CP2020 very light objects halve only the last die, then passengers take half of the total rounded down',()=>{
  for(const [last,loss] of [[1,0],[2,1],[3,1],[4,2],[5,2],[6,3]]){
    assert.deepEqual(collisionDamage(20,'tiny',()=>last),{faces:[],last,loss,passenger:Math.floor(loss/2)})
  }
  const dice=[3,5]
  assert.deepEqual(collisionDamage(60,'tiny',sides=>{
    assert.equal(sides,6)
    return dice.shift()
  }),{faces:[3],last:5,loss:5,passenger:2})
  let face=0
  assert.deepEqual(collisionDamage(60,'medium',()=>++face),{faces:[1,2,3,4,5,6],last:0,loss:21,passenger:10})
  for(const n of [0,7,2.5,'3',null])for(const weight of ['tiny','light'])assert.throws(()=>collisionDamage(20,weight,()=>n))
})

test('CP2020 vehicle SP applies separately to every hit, and only AP bullets halve penetrating damage',()=>{
  assert.deepEqual(vehicleHits([8,14],10,'normal'),{protection:10,hits:[0,4],loss:4})
  const shots=Object.freeze([4,5,6,8,30])
  assert.deepEqual(vehicleHits(shots,11,'normal'),{protection:11,hits:[0,0,0,0,19],loss:19})
  assert.deepEqual(vehicleHits(shots,11,'ap'),{protection:5,hits:[0,0,1,1,12],loss:14})
  assert.deepEqual(vehicleHits(shots,11,'piercing'),{protection:5,hits:[0,0,1,3,25],loss:29})
  assert.deepEqual(vehicleHits([1,2],1,'ap'),{protection:1,hits:[0,1],loss:1})
  assert.deepEqual(vehicleHits([30],0,'ap'),{protection:0,hits:[15],loss:15})
  assert.equal(vehicleHits(Array(100).fill(9999),0,'normal').loss,999900)
  for(const shots of [null,1,'4',[],Array(1),Array(101).fill(1),[0],[1,1.5],[1,'2'],[10000],[NaN]])
    assert.throws(()=>vehicleHits(shots,0,'normal'))
  for(const sp of [-1,1000,1.5,'10',null])assert.throws(()=>vehicleHits([1],sp,'normal'))
  for(const kind of ['blade','slug',['normal'],null])assert.throws(()=>vehicleHits([1],0,kind))
})

test('CP2020 pp. 181–182 manual examples keep unspecified armour distinct from an unarmoured hull',()=>{
  for(const [key,type,sp,sdp] of [
    ['car','car',0,50],['osprey','tilt',0,200],['train','other',null,80],['bell','rotor',null,40],
    ['av4','av4',40,100],['av6','av6',40,100],['av7','av7',null,50]
  ])assert.deepEqual(vehicleExamples[key].slice(1),[type,sp,sdp],key)
})
