import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,changeCP,calculateCP,skillBase,trainedStyles} from '../cp2020.js'
import {trainingChange,studyInfo,studyLimit,sessionAwards} from '../cp2020-training.js'

function train(h,...args){
  const before=structuredClone(h)
  const patch=trainingChange(h,...args)
  assert.deepEqual(h,before)
  Object.assign(h,patch)
}

test('CP2020 skill awards and general IP transfers fund exactly one rank at a time',()=>{
  const h=createCP()
  h.ip=25
  h.ranks.handgun=3
  const before=calculateCP(h)
  train(h,'handgun','award',12)
  assert.equal(h.ip,25)
  assert.throws(()=>trainingChange(h,'handgun','raise'))
  train(h,'handgun','transfer',20)
  assert.equal(h.ip,5)
  assert.deepEqual(h.training.handgun,{levels:0,points:32})
  train(h,'handgun','raise')
  assert.equal(h.ranks.handgun,4)
  assert.deepEqual(h.training.handgun,{levels:1,points:2})
  assert.equal(h.ip,5)
  train(h,'handgun','award',90)
  train(h,'handgun','raise')
  assert.equal(h.ranks.handgun,5)
  assert.deepEqual(h.training.handgun,{levels:2,points:52})
  const after=calculateCP(h)
  assert.equal(skillBase(h,after,'handgun'),after.current.ref+5)
  assert.deepEqual(after.budgets,before.budgets)
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
  changeCP(h,'ranks.handgun',1)
  assert.equal(h.ranks.handgun,5)
  changeCP(h,'ranks.handgun',2)
  assert.equal(h.ranks.handgun,2)
  assert.deepEqual(calculateCP(h).budgets.career,[0,40])
})

test('CP2020 primary and extra styles use independent IP and never spend creation points on training',()=>{
  const h=createCP()
  changeCP(h,'choice.0','martialArts')
  changeCP(h,'school','karate')
  changeCP(h,'ranks.martialArts',2)
  const before=calculateCP(h).budgets
  train(h,'karate','award',45)
  train(h,'karate','raise')
  assert.deepEqual(h.training.karate,{levels:1,points:5})
  train(h,'aikido','award',39)
  train(h,'aikido','raise')
  assert.deepEqual(h.training.aikido,{levels:1,points:29})
  assert.throws(()=>trainingChange(h,'aikido','raise'))
  train(h,'aikido','award',1)
  train(h,'aikido','raise')
  assert.deepEqual(h.training.aikido,{levels:2,points:0})
  assert.deepEqual(trainedStyles(h),{karate:3,aikido:2})
  assert.deepEqual(calculateCP(h).budgets,before)
  changeCP(h,'school','boxing')
  changeCP(h,'school','')
  changeCP(h,'ranks.martialArts',0)
  changeCP(h,'extraStyles.aikido',1)
  changeCP(h,'extraStyles.aikido',0)
  assert.equal(h.school,'karate')
  assert.deepEqual(trainedStyles(h),{karate:3,aikido:2})
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
})

test('CP2020 a style can be studied on its own without assigning the generic martial arts skill',()=>{
  const h=createCP()
  train(h,'boxing','award',10)
  train(h,'boxing','raise')
  assert.equal(h.school,'')
  assert.deepEqual(h.extraStyles,{boxing:1})
  assert.equal(h.ranks.martialArts,undefined)
  assert.deepEqual(calculateCP(h).budgets.pickup,[0,15])
  assert.deepEqual(readCP(h),h)
})

test('CP2020 only the active special ability can advance and its new rank affects initiative',()=>{
  const h=createCP(),before=calculateCP(h)
  train(h,'combatSense','award',20)
  train(h,'combatSense','raise')
  assert.equal(calculateCP(h).initiative,before.initiative+1)
  changeCP(h,'role','netrunner')
  assert.throws(()=>trainingChange(h,'combatSense','raise'))
  assert.equal(calculateCP(h).sense,0)
  assert.deepEqual(readCP(h),h)
  train(h,'interface','award',10)
  train(h,'interface','raise')
  assert.equal(h.ranks.interface,1)
  assert.deepEqual(calculateCP(h).budgets,before.budgets)
})

test('CP2020 physics and pharmaceuticals require rank four in the corresponding science',()=>{
  for(const [id,required] of [['physics','math'],['pharmaceuticals','chemistry']]){
    const h=createCP()
    h.ranks[required]=3
    train(h,id,'award',10)
    assert.throws(()=>trainingChange(h,id,'raise'))
    assert.equal(h.training[id].points,10)
    changeCP(h,'ranks.'+required,4)
    train(h,id,'raise')
    assert.equal(h.ranks[id],1)
    assert.deepEqual(calculateCP(h).budgets.pickup,[4,15])
  }
})

test('CP2020 language difficulty changes the cost of improving an existing skill',()=>{
  for(const factor of [1,2,3]){
    const h=createCP()
    h.ranks.language=2
    train(h,'language','award',60)
    train(h,'language','raise',undefined,factor)
    assert.equal(h.ranks.language,3)
    assert.deepEqual(h.training.language,{levels:1,points:60-20*factor})
    assert.deepEqual(calculateCP(h).budgets.pickup,[2,15])
  }
})

test('CP2020 invalid IP operations cannot duplicate points, overflow a skill or exceed rank ten',()=>{
  const h=createCP()
  h.ip=10
  h.ranks.rifle=9
  train(h,'rifle','award',99999)
  const before=structuredClone(h)
  assert.throws(()=>trainingChange({...h,system:'red'},'handgun','award',1))
  for(const action of ['award','transfer']){
    for(const n of [0,-1,1.5,'1',NaN,Infinity,100000])assert.throws(()=>trainingChange(h,'handgun',action,n))
    assert.throws(()=>trainingChange(h,'rifle',action,1))
  }
  for(const id of ['martialArts','interface','missing','constructor','__proto__'])assert.throws(()=>trainingChange(h,id,'award',10))
  assert.throws(()=>trainingChange(h,'handgun','transfer',11))
  assert.throws(()=>trainingChange(h,'rifle','unknown',1))
  assert.deepEqual(h,before)
  train(h,'rifle','raise')
  assert.equal(h.ranks.rifle,10)
  assert.throws(()=>trainingChange(h,'rifle','raise'))
})

test('CP2020 old files retain all starting ranks and invalid training records fail import',()=>{
  const h=createCP()
  h.ip=40
  h.ranks.handgun=2
  h.school='karate'
  h.ranks.martialArts=2
  h.extraStyles.aikido=1
  const old=structuredClone(h)
  delete old.training
  assert.deepEqual(readCP(old),h)
  const row={levels:1,points:4}
  for(const training of [null,[],42,{missing:row},{constructor:row},{['__proto__']:row},{martialArts:row},
    {boxing:row},{aikido:{...row,levels:2}},{karate:{...row,levels:3}},{handgun:{...row,levels:3}},
    {handgun:null},{handgun:[]},{handgun:{}},{handgun:{points:1}},{handgun:{levels:1}},{handgun:{...row,extra:1}}])
    assert.throws(()=>readCP({...old,training}))
  for(const key of ['levels','points']){
    for(const value of [-1,0.5,'1',null,100000])
      assert.throws(()=>readCP({...old,training:{handgun:{...row,[key]:value}}}))
  }
})

test('CP2020 practice counts one IP per day through +2 and includes points waiting for a raise',()=>{
  const h=createCP()
  h.ip=7
  const remaining=()=>studyLimit('handgun',studyInfo(h,'handgun'),'self').remaining
  assert.equal(remaining(),20)
  train(h,'handgun','transfer',7)
  train(h,'handgun','self',11)
  assert.deepEqual(h.training.handgun,{levels:0,points:18})
  assert.equal(remaining(),2)
  const before=structuredClone(h)
  assert.throws(()=>trainingChange(h,'handgun','self',3))
  assert.deepEqual(h,before)
  train(h,'handgun','self',2)
  for(const rank of [1,2]){
    assert.equal(remaining(),0)
    assert.throws(()=>trainingChange(h,'handgun','self',1))
    train(h,'handgun','raise')
    assert.equal(h.ranks.handgun,rank)
  }
  assert.throws(()=>trainingChange(h,'handgun','self',1))
  assert.equal(h.ip,0)
  train(h,'handgun','award',23)
  train(h,'handgun','raise')
  assert.deepEqual(h.training.handgun,{levels:3,points:3})
  assert.deepEqual(readCP(h),h)
})

test('CP2020 lessons use the rounded-down mean, charge one lesson at a time and preserve every surplus IP',()=>{
  const h=createCP(),teacher={rank:7,teaching:4}
  h.ranks.rifle=3
  const limit=()=>studyLimit('rifle',studyInfo(h,'rifle'),'teacher',teacher)
  const lesson=n=>train(h,'rifle','teacher',n,undefined,teacher)
  assert.deepEqual(limit(),{limit:5,remaining:70})
  assert.throws(()=>lesson(6))
  lesson(5)
  train(h,'rifle','award',63)
  assert.deepEqual(limit(),{limit:5,remaining:2})
  const before=structuredClone(h)
  assert.throws(()=>lesson(3))
  assert.deepEqual(h,before)
  train(h,'rifle','raise')
  assert.deepEqual(limit(),{limit:5,remaining:2})
  lesson(2)
  assert.throws(()=>lesson(1))
  train(h,'rifle','raise')
  assert.equal(h.ranks.rifle,5)
  assert.throws(()=>lesson(1))
  train(h,'rifle','award',57)
  assert.throws(()=>lesson(1))
  assert.deepEqual(h.training.rifle,{levels:2,points:57})
  assert.deepEqual(readCP(h),h)
})

test('CP2020 instructors need a higher skill and must use one consistent rank for the Teaching skill',()=>{
  const h=createCP()
  h.ranks.rifle=3
  const lesson=(rank,teaching,id='rifle')=>train(h,id,'teacher',1,undefined,{rank,teaching})
  for(const [rank,teaching] of [[3,10],[2,10],[4,3],[6,0],[11,10],[5,11],[10,-1],[7.5,8],[6,7.5],['7',8],[8,'7']])
    assert.throws(()=>lesson(rank,teaching))
  assert.throws(()=>lesson(8,9,'teaching'))
  assert.deepEqual(h.training,{})
  lesson(8,0)
  lesson(6,6,'teaching')
  assert.deepEqual(h.training,{rifle:{levels:0,points:1},teaching:{levels:0,points:1}})
})

test('CP2020 banked lessons never fund a step at which the instructor is no longer ahead',()=>{
  const h=createCP(),teacher={rank:3,teaching:9}
  h.ranks.rifle=2
  const lesson=n=>train(h,'rifle','teacher',n,undefined,teacher)
  assert.deepEqual(studyLimit('rifle',studyInfo(h,'rifle'),'teacher',teacher),{limit:3,remaining:20})
  for(let i=0;i<4;i++)lesson(5)
  assert.throws(()=>lesson(1))
  assert.deepEqual(h.training.rifle,{levels:0,points:20})
  train(h,'rifle','raise')
  assert.throws(()=>lesson(1))
  assert.deepEqual(h.training.rifle,{levels:1,points:0})
})

test('CP2020 study limits respect primary and additional styles and language family factors',()=>{
  const h=createCP(),teacher={rank:4,teaching:2}
  h.school='karate'
  h.ranks.martialArts=1
  h.extraStyles.aikido=1
  train(h,'aikido','award',22)
  const left=(id,factor)=>studyLimit(id,studyInfo(h,id,factor),'self').remaining
  assert.equal(left('aikido'),8)
  assert.equal(left('karate'),20)
  train(h,'karate','self',20)
  train(h,'aikido','self',8)
  for(const id of ['karate','aikido'])train(h,id,'raise')
  assert.deepEqual(trainedStyles(h),{karate:2,aikido:2})
  assert.deepEqual([1,2,3].map(n=>left('language',n)),[20,30,40])
  train(h,'language','self',40,3)
  assert.throws(()=>trainingChange(h,'language','self',1,3))
  for(let i=0;i<2;i++)train(h,'language','raise',undefined,3)
  assert.deepEqual(studyLimit('language',studyInfo(h,'language',3),'teacher',teacher),{limit:3,remaining:60})
  train(h,'language','teacher',5,3,teacher)
  assert.deepEqual(h.training.language,{levels:2,points:5})
  assert.deepEqual(readCP(h),h)
})

test('CP2020 session recommendations include exceptional awards without limiting manual Referee entries',()=>{
  const h=createCP()
  h.ip=12
  assert.equal(sessionAwards.length,9)
  for(let n=1;n<=9;n++)train(h,'combatSense','session',n)
  assert.equal(h.training.combatSense.points,45)
  assert.throws(()=>trainingChange(h,'combatSense','session',10))
  train(h,'combatSense','award',100)
  assert.equal(h.training.combatSense.points,145)
  assert.equal(h.ip,12)
  assert.deepEqual(readCP(h),h)
})

test('CP2020 alternate IP sources cannot bypass prerequisites, role, rank or numeric validation',()=>{
  const teacher={rank:10,teaching:10}
  for(const method of ['self','teacher','session']){
    const h=createCP()
    h.ranks.handgun=10
    const attempt=(id,n,hero=h)=>trainingChange(hero,id,method,n,undefined,teacher)
    for(const n of [0,-1,0.5,'1',NaN,Infinity])assert.throws(()=>attempt('rifle',n))
    for(const id of ['interface','handgun','martialArts','missing'])assert.throws(()=>attempt(id,1))
    assert.throws(()=>attempt('rifle',1,{...h,system:'red'}))
    train(h,'physics','award',9)
    Object.assign(h,attempt('physics',1))
    assert.throws(()=>trainingChange(h,'physics','raise'))
    assert.deepEqual(h.training.physics,{levels:0,points:10})
    train(h,'rifle','award',99998)
    assert.throws(()=>attempt('rifle',2))
    assert.deepEqual(readCP(h),h)
  }
})
