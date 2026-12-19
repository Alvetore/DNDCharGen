import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed,roles,stats} from '../red.js'
import {skills,nameSkill,skillLabel} from '../red-skills.js'
import {templateSkills,templateStats} from '../red-template-skills.js'

test('RED Streetrat reads one complete row and Edgerunner uses the indicated row of each column',()=>{
  const keys=Object.keys(stats)
  assert.deepEqual(templateStats('solo',[6]),{ИНТ:7,РЕФ:7,ЛВК:6,ТЕХ:5,КРУТ:7,ВОЛЯ:6,УДЧ:6,СКО:7,ТЕЛО:7,ЭМП:5})
  const diagonal={
    rockerboy:'7777687657',solo:'6874767665',netrunner:'5687747566',tech:'6658437576',medtech:'7758558557',
    media:'6775876666',lawman:'5676787756',exec:'8665876557',fixer:'8565676757',nomad:'6764677564'
  }
  for(const role of Object.keys(roles)){
    const mixed=templateStats(role,[1,2,3,4,5,6,7,8,9,10])
    assert.equal(Object.values(mixed).join(''),diagonal[role],role)
    for(let n=1;n<=10;n++){
      const row=templateStats(role,[n])
      assert.deepEqual(Object.keys(row),keys)
      assert.ok(Object.values(row).every(v=>Number.isInteger(v)&&v>=2&&v<=8))
      assert.deepEqual(templateStats(role,Array(10).fill(n)),row)
      assert.equal(row[keys[n-1]],mixed[keys[n-1]])
    }
  }
})

test('RED templates give 20 distinct skills per role and spend 86 points plus the free heritage language',()=>{
  const mandatory=skills.filter(([,,min])=>min===2).map(([name])=>name)
  assert.equal(mandatory.length,13)
  const doubled={solo:'Автоогонь',lawman:'Автоогонь',netrunner:'Электроника/безопасность',
    tech:'Электроника/безопасность',medtech:'Парамедицина'}
  for(const role of Object.keys(roles)){
    const rows=templateSkills(role)
    assert.equal(rows.length,20)
    const keys=new Set(rows.map(r=>r.name))
    assert.equal(keys.size,20)
    assert.ok(mandatory.every(key=>keys.has(key)))
    assert.equal(keys.has('Язык (культурные корни)'),false)
    assert.deepEqual(rows.filter(r=>r.cost===2).map(r=>r.name),doubled[role]?[doubled[role]]:[])
    assert.equal(rows.reduce((sum,r)=>sum+r.level*r.cost,0),86,role)
    const h=createRed()
    h.role=role
    h.stats=templateStats(role,[10])
    for(const {name,stat,level,min,max,cost} of rows){
      assert.ok(Object.hasOwn(h.skills,name))
      assert.equal(stat,skills.find(row=>row[0]===name)[1])
      assert.equal(min,2)
      assert.equal(max,6)
      assert.ok(Number.isInteger(level)&&level>=min&&level<=max)
      assert.ok(cost===1||cost===2)
      h.skills[name]=level
    }
    assert.equal(h.skills['Язык (культурные корни)'],4)
    assert.equal(calculateRed(h).skillPoints,86)
    assert.deepEqual(readRed(h),h)
  }
})

test('RED Solo Edgerunner example on page 89 pays double for autofire',()=>{
  const levels=[4,6,2,2,4,6,4,4,4,4,6,4,6,2,4,4,6,4,4,4]
  const rows=templateSkills('solo')
  assert.equal(rows[13].name,'Автоогонь')
  assert.equal(levels[13]*rows[13].cost,4)
  assert.equal(rows.reduce((sum,row,i)=>sum+levels[i]*row.cost,0),86)
})

test('RED template specializations use existing named slots and never charge for a duplicate skill',()=>{
  for(const [role,id,key,name] of [['rockerboy','music','Игра на инструменте','Гитара'],
    ['tech','science','Наука','Физика'],['medtech','science','Наука','Биология']]){
    const h=createRed()
    h.role=role
    for(const row of templateSkills(role))h.skills[row.name]=row.level
    assert.equal(nameSkill(h,id,name),'')
    assert.deepEqual(h.skillNames,{[key]:name})
    assert.equal(skillLabel(h,key),key+' ('+name+')')
    assert.equal(h.skills[key],6)
    assert.equal(calculateRed(h).skillPoints,86)
    assert.deepEqual(readRed(h),h)
  }
})

test('RED template rows reject impossible dice and unknown roles and are fresh for each use',()=>{
  for(const role of ['constructor','__proto__','bad',['solo'],null]){
    assert.throws(()=>templateStats(role,[1]))
    assert.throws(()=>templateSkills(role))
  }
  for(const rolls of [1,null,'3',[],[0],[1.5],[11],['1'],[2,3],new Array(10),Array(11).fill(2),[1,2,3,4,5,6,7,8,9,0]])
    assert.throws(()=>templateStats('tech',rolls))
  const dice=Object.freeze([1])
  templateStats('tech',dice).ТЕХ=1
  templateSkills('tech')[19].level=1
  assert.equal(templateStats('tech',dice).ТЕХ,8)
  assert.equal(templateSkills('tech')[19].level,6)
})
