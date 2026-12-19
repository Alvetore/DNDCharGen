import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,roles,readRed,calculateRed} from '../red.js'
import {methods,templateChanges} from '../red-templates.js'
import {templateSkills,templateStats} from '../red-template-skills.js'
import {awardIP,improve,undoAdvancement} from '../red-advancement.js'
import {editor,sheet} from '../red-views.js'

const street={role:'solo',method:'street',rolls:[6]}
const levels=role=>Object.fromEntries(templateSkills(role).map(row=>[row.name,row.level]))
const edge={role:'solo',method:'edge',rolls:[1,2,3,4,5,6,7,8,9,10],skills:levels('solo')}

test('RED both templates give complete and independently editable sheets in all ten roles',()=>{
  for(const role of Object.keys(roles))for(const method of Object.keys(methods)){
    const rolls=method==='street'?[6]:edge.rolls
    const h=createFromTemplate({name:'Флюс',role,method,skills:levels(role),rolls}),d=calculateRed(h)
    assert.equal(h.name,'Флюс')
    assert.equal(h.role,role)
    assert.equal(h.rank,4)
    assert.equal(h.money,500)
    assert.equal(h.skills['Язык (культурные корни)'],4)
    assert.equal(d.skillPoints,86)
    assert.equal(d.gear.cashCost,0)
    assert.equal(d.gear.styleLeft,0)
    assert.deepEqual(h.stats,templateStats(role,rolls))
    assert.deepEqual(h,readRed(JSON.parse(JSON.stringify(h))))
    assert.deepEqual(templateChanges(h,d),{stats:false,skills:false})
    assert.match(sheet(h,d,true),new RegExp(methods[method]))
    assert.doesNotMatch(editor(h,d,{step:0}),/data-action="redRole"/)
    assert.doesNotMatch(editor(h,d,{step:1}),/62 очка|\/ 62/)
    assert.doesNotMatch(editor(h,d,{step:3}),/800 eb на стиль/)
    assert.notEqual(h.kit,h.creation.issued)
    assert.notEqual(h.creation.rolls,rolls)
  }
})
test('RED Streetrat uses one row and fixed skill levels even if supplied with custom numbers',()=>{
  const h=createFromTemplate({...street,skills:{'Автоогонь':3}})
  assert.deepEqual(Object.values(h.stats),[7,7,6,5,7,6,6,7,7,5])
  assert.equal(h.skills['Автоогонь'],6)
  const rocker=createFromTemplate({...street,role:'rockerboy',focus:'Гитара'})
  assert.equal(rocker.skillNames['Игра на инструменте'],'Гитара')
  const tech=createFromTemplate({...street,role:'tech',focus:'Биология'})
  assert.equal(tech.skillNames['Наука'],'Биология')
  assert.equal(tech.skills['Наука'],6)
})
test('RED Edgerunner uses a roll per column, 20 listed skills only and strict 86 point double cost budget',()=>{
  const skills={...edge.skills,'Атлетика':4,'Автоогонь':5}
  const h=createFromTemplate({...edge,skills})
  assert.equal(h.skills['Автоогонь'],5)
  assert.equal(calculateRed(h).skillPoints,86)
  assert.equal(templateChanges(h,calculateRed(h)).skills,false)
  for(const override of [{'Атлетика':3},{'Автоогонь':6},{'Атлетика':1},{'Атлетика':7},{'Атлетика':3.5},{'Атлетика':'4'},{'Акробатика':2}]){
    assert.throws(()=>createFromTemplate({...edge,skills:{...skills,...override}}))
  }
  assert.throws(()=>createFromTemplate({...edge,skills:undefined}))
  assert.throws(()=>createFromTemplate({...edge,rolls:[3]}))
  assert.throws(()=>createFromTemplate({...street,rolls:edge.rolls}))
  assert.throws(()=>createFromTemplate({...street,method:'constructor'}))
})
test('RED advancement, multiclass and manual corrections preserve method and starting values',()=>{
  const h=createFromTemplate(street)
  awardIP(h,500)
  assert.equal(improve(h,'skill','Наука'),'')
  assert.equal(improve(h,'career','fixer'),'')
  assert.equal(h.creation.role,'solo')
  assert.equal(h.role,'fixer')
  assert.deepEqual(templateChanges(h,calculateRed(h)),{stats:false,skills:false})
  assert.deepEqual(readRed(h),h)
  undoAdvancement(h)
  assert.equal(h.role,'solo')
  h.stats.РЕФ=8
  h.skills['Уклонение']--
  h.skills['Атлетика']++
  assert.deepEqual(templateChanges(h,calculateRed(h)),{stats:true,skills:true})
  assert.deepEqual(readRed(h),h)
})
test('RED legacy Ideal keeps original money, style and editable role, malformed grants cannot enter a save',()=>{
  const h=createRed()
  delete h.creation
  const old=readRed(h)
  assert.equal(old.creation,null)
  assert.equal(old.money,2550)
  assert.equal(calculateRed(old).gear.styleLeft,800)
  assert.match(editor(old,calculateRed(old),{step:0}),/data-action="redRole"/)
  const hero=createFromTemplate({...street,role:'netrunner'})
  for(const change of [{issued:{agent:2}},{issued:{agent:-1}},{issued:{constructor:1}},{issued:{hair:1}},{issued:[]},
    {method:'ideal'},{rolls:[11]},{role:'nomad'},{choices:{program3:42}},{choices:null}]){
    assert.throws(()=>readRed({...hero,creation:{...hero.creation,...change}}))
  }
  assert.throws(()=>readRed({...hero,creation:null}))
  hero.net.loadout[0].issued='true'
  assert.throws(()=>readRed(hero))
  hero.net.loadout[0]={...hero.net.loadout[1]}
  assert.throws(()=>readRed(hero))
})
