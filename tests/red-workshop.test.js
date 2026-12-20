import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {transfer} from '../red-fbc.js'
import {endDay,stabilize} from '../red-trauma.js'
import {updateHousing} from '../red-housing.js'
import {sheet} from '../red-views.js'
import {readWorkshop,quoteProject,planProject,recordProject,forgetProject,completed,planSynthesis,synthesize,changeStock,useMedicine} from '../red-workshop.js'
import {captureWorkshop,changeWorkshop,restoreWorkshop,workshopView} from '../red-workshop-views.js'

function hero(){
  const h={...createRed(),role:'medtech',rank:4,previousRoles:{tech:4},money:50000}
  h.training={tech:{field:3,fabrication:2,invention:1,upgrade:2},medtech:{pharma:2,cryo:1,surgery:1}}
  h.recipes=['stim','veritas']
  return h
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
function unchanged(h,fn){
  const before=structuredClone(h)
  assert.ok(fn())
  assert.deepEqual(h,before)
}
const sample={name:'Модуль',kind:'fabrication',skill:'Основы техники',price:100,notes:''}
const project=(h,p,toolkit=false)=>planProject(h,calculateRed(h),typeof p==='number'?p:{...sample,...p},toolkit)

test('RED Maker quotes use core price brackets, half time on failures and vehicle damage for repairs',()=>{
  for(const [price,dc,time,materials] of [
    [10,9,'1 ч',5],[20,9,'1 ч',10],[50,13,'6 ч',20],[100,17,'1 день',50],
    [500,21,'1 неделя',100],[1000,24,'2 недели',500],[5000,29,'1 месяц',1000],
    [10000,29,'1 мес.',5000],[20000,29,'2 мес.',10000],[25000,29,'3 мес.',12500]
  ]){
    const q=quoteProject({...sample,price})
    assert.equal(q.dc,dc)
    assert.equal(q.time,time)
    assert.equal(q.materials,materials)
    assert.equal(quoteProject({...sample,price,kind:'upgrade',mod:'simple'}).materials,price)
    assert.equal(quoteProject({...sample,price,kind:'repair'}).materials,0)
    if(price<500)assert.ok(quoteProject({...sample,price,kind:'invention'}).error)
    else assert.equal(quoteProject({...sample,price,kind:'invention'}).materials,0)
  }
  for(const [damage,dc,time] of [['minor',9,'3 ч'],['serious',13,'1 день'],['destroyed',17,'1 неделя']]){
    const q=quoteProject({...sample,kind:'repair',price:0,skill:'Авиатехника',damage})
    assert.equal(q.dc,dc)
    assert.equal(q.time,time)
  }
  assert.equal(quoteProject({...sample,kind:'upgrade',mod:'blueprint',extra:5000}).materials,5100)
  const vehicle={kind:'upgrade',mod:'vehicle',skill:'Судоремонт',price:1000}
  assert.equal(quoteProject(vehicle).dc,24)
  for(const p of [{...vehicle,price:500},{...vehicle,skill:'Основы техники'},{kind:'upgrade',mod:'blueprint',extra:100},
    {kind:'invention',price:0},{kind:'__proto__'},{kind:'repair',skill:'Автомеханика'},{skill:'Танец'},
    {price:600},{price:NaN},{price:5000.5},{extra:500},{damage:'minor'},{mod:'bad'}])
    assert.ok(quoteProject({...sample,...p}).error)
})

test('RED Maker charges once after a completed attempt, keeps materials on ties and never credits the shop',()=>{
  const h=hero()
  h.money=49
  unchanged(h,()=>project(h,{}).error)
  h.money=50
  const p=project(h,{})
  assert.equal(p.base,8)
  assert.equal(p.spend,50)
  assert.equal(h.money,50)
  assert.equal(recordProject(h,p,17).success,false)
  assert.equal(h.money,0)
  assert.deepEqual(h.kit,{})
  roundtrip(h)
  unchanged(h,()=>recordProject(h,p,20).error)
  unchanged(h,()=>project(h,{name:' МОДУЛЬ '}).error)
  const retry=project(h,0)
  assert.equal(retry.spend,0)
  assert.equal(recordProject(h,retry,18).success,true)
  assert.equal(h.workshop.projects[0].attempts,2)
  assert.ok(completed(h.workshop.projects[0]))
  unchanged(h,()=>project(h,0).error)
  unchanged(h,()=>changePurchase(h,'agent',-1))
  assert.equal(forgetProject(h,0),'')
  assert.equal(h.money,0)
  roundtrip(h)
})

test('RED Tech can use tools and past roles, cannot modify an item twice or repeat an emergency repair without a real repair',()=>{
  const h=hero()
  assert.equal(changePurchase(h,'masterMechanic',1),'')
  assert.equal(project(h,{kind:'invention',price:500},true).base,11)
  const mod={kind:'upgrade',mod:'quality',skill:'Оружейная техника'}
  assert.equal(recordProject(h,project(h,mod),18).success,true)
  unchanged(h,()=>project(h,{...mod,mod:'slot'}).error)
  const fix=kind=>project(h,{kind})
  assert.equal(fix('field').base,9)
  assert.equal(recordProject(h,fix('field'),18).success,true)
  unchanged(h,()=>fix('field').error)
  assert.equal(recordProject(h,fix('repair'),9).success,false)
  unchanged(h,()=>fix('field').error)
  assert.equal(recordProject(h,project(h,2),18).success,true)
  assert.equal(recordProject(h,fix('field'),20).success,true)
  unchanged(h,()=>forgetProject(h,2))
  roundtrip(h)
  h.previousRoles={}
  unchanged(h,()=>project(h,{}).error)
  roundtrip(h)
})

test('RED retrying an earlier full repair after a field repair restores eligibility in chronological order',()=>{
  const h=hero()
  assert.equal(recordProject(h,project(h,{kind:'repair'}),12).success,false)
  assert.equal(recordProject(h,project(h,{kind:'field'}),18).success,true)
  unchanged(h,()=>project(h,{kind:'field'}).error)
  assert.equal(recordProject(h,project(h,0),18).success,true)
  assert.equal(recordProject(h,project(h,{kind:'field'}),18).success,true)
  assert.deepEqual(h.workshop.projects.map(p=>p.kind),['field','repair','field'])
  roundtrip(h)
})

test('RED workshop prioritizes the latest entry while keeping earlier projects and their original indices',()=>{
  const h=hero()
  for(const name of ['Дрон','Агент'])recordProject(h,project(h,{name}),5)
  const html=workshopView(h,calculateRed(h))
  assert.match(html,/Агент[\s\S]*retry:1[\s\S]*Предыдущие проекты · 1[\s\S]*Дрон[\s\S]*retry:0[\s\S]*Новый проект/)
  const paper=workshopView(h,calculateRed(h),true)
  assert.match(paper,/Агент[\s\S]*Дрон/)
  assert.doesNotMatch(paper,/details|Новый проект/)
})

test('RED workshop restores text, selections and checkbox states and resets only a recorded new draft',()=>{
  const h=hero(),d=calculateRed(h)
  const values={...sample,price:'100',notes:'Черновик',stock:'stim',toolkit:false,port:true}
  const fields=Object.fromEntries(Object.entries(values).map(([key,v])=>[key,{dataset:{redWorkshop:key},
    ...typeof v==='boolean'?{type:'checkbox',checked:v}:{value:v}}]))
  fields.price.options=[{value:'100'}]
  const panel={dataset:{},querySelectorAll:()=>Object.values(fields),querySelector:s=>{
    if(s==='.redWorkshop')return panel
    return fields[s.match(/data-red-workshop="(\w+)"/)?.[1]]||{}
  }}
  const snapshot=captureWorkshop(panel)
  fields.name.value=fields.notes.value=fields.price.value=fields.stock.value=''
  fields.port.checked=false
  fields.toolkit.checked=true
  restoreWorkshop(panel,snapshot)
  assert.deepEqual(captureWorkshop(panel),snapshot)
  const target={dataset:{value:'start'},closest:()=>panel}
  changeWorkshop(h,d,target,{rollRedCheck(){}})
  assert.equal(panel.dataset.projectRecorded,undefined)
  const tools={rollRedCheck:check=>check.onResult({total:10,face:2,extra:0},0),done(){},show(){}}
  changeWorkshop(h,d,target,tools)
  assert.equal(h.workshop.projects[0].notes,'Черновик')
  assert.equal(panel.dataset.projectRecorded,'1')
  delete panel.dataset.projectRecorded
  target.dataset.value='retry:0'
  changeWorkshop(h,d,target,tools)
  assert.equal(h.workshop.projects[0].attempts,2)
  assert.equal(panel.dataset.projectRecorded,undefined)
})

test('RED Medtech synthesis uses learned formulas and combined levels, consumes 200 eb on a miss, never dips below zero',()=>{
  const h=hero(),make=(id,n)=>synthesize(h,calculateRed(h),id,n)
  h.money=400
  for(const key of ['detox','smash','toString'])unchanged(h,()=>make(key,30).error)
  assert.equal(make('stim',13).made,0)
  assert.equal(h.money,200)
  assert.equal(make('veritas',14).made,3)
  assert.deepEqual(h.workshop.stock,{veritas:3})
  assert.equal(h.money,0)
  unchanged(h,()=>make('veritas',14).error)
  h.money=500
  h.role='solo';h.previousRoles.medtech=4
  assert.equal(planSynthesis(h,calculateRed(h),'stim').base,9)
  assert.equal(make('stim',18).made,3)
  assert.equal(changeStock(h,calculateRed(h),'stim',-1),'')
  assert.equal(h.workshop.stock.stim,2)
  h.role='rockerboy';delete h.previousRoles.medtech
  unchanged(h,()=>make('stim',20).error)
  unchanged(h,()=>changeStock(h,calculateRed(h),'stim',-1))
  roundtrip(h)
})

test('RED Medtech synthesis view honors cancellation and existing dice, including Luck',()=>{
  const h=hero()
  const el={dataset:{value:'synthesis'},closest:()=>({querySelector:()=>({value:'stim'})})}
  const before=structuredClone(h)
  changeWorkshop(h,calculateRed(h),el,{rollRedCheck(){}})
  assert.deepEqual(h,before)
  let result
  changeWorkshop(h,calculateRed(h),el,{
    rollRedCheck:check=>check.onResult({total:14,face:4,extra:0,luck:1},0),
    done(){},show:(title,body)=>{result=body}
  })
  assert.match(result,/УДЧ/)
  assert.match(result,/Доз изготовлено · 3/)
  assert.equal(h.workshop.stock.stim,3)
  roundtrip(h)
})

test('RED pharmaceuticals track effects for hours and days, and keep the weekly restriction after reload',()=>{
  const h=hero()
  const take=id=>useMedicine(h,calculateRed(h),id)
  h.workshop.stock={stim:2,speedheal:3,antibiotics:2,surge:2}
  const d=()=>calculateRed(h)
  h.damage=d().hp
  unchanged(h,()=>take('speedheal'))
  stabilize(h,d())
  assert.equal(d().woundPenalty,2)
  assert.equal(take('stim'),'')
  assert.equal(d().woundPenalty,0)
  h.workshop.stim=false
  assert.equal(d().woundPenalty,2)
  unchanged(h,()=>take('stim'))
  assert.equal(take('speedheal'),'')
  assert.equal(d().current,13)
  unchanged(h,()=>take('speedheal'))
  assert.equal(take('antibiotics'),'')
  unchanged(h,()=>take('antibiotics'))
  assert.equal(updateHousing(h,d(),'short'),'')
  assert.equal(d().sleep,2)
  assert.equal(take('surge'),'')
  assert.equal(d().sleep,0)
  unchanged(h,()=>updateHousing(h,d(),'short'))
  roundtrip(h)
  assert.equal(endDay(h,d(),true),8)
  assert.equal(h.workshop.antibiotics,6)
  assert.equal(d().sleep,2)
  assert.equal(take('speedheal'),'')
  assert.equal(h.workshop.speedhealUsed,true)
  for(let i=0;i<6;i++){
    unchanged(h,()=>take('surge'))
    endDay(h,d(),true)
  }
  assert.equal(take('surge'),'')
  assert.equal(h.workshop.antibiotics,0)
  assert.equal(h.damage,0)
  roundtrip(h)
})

test('RED converted bodies require the bio port and cannot heal chassis damage with Speedheal',()=>{
  const h=hero()
  assert.equal(transfer(h,'alpha'),'')
  h.damage=12
  h.workshop.stock={stim:2,speedheal:1,surge:1}
  unchanged(h,()=>useMedicine(h,calculateRed(h),'speedheal',true))
  unchanged(h,()=>useMedicine(h,calculateRed(h),'surge'))
  assert.equal(useMedicine(h,calculateRed(h),'surge',true),'')
  assert.equal(h.workshop.surge,7)
  roundtrip(h)
})

test('RED workshop migrates legacy sheets, validates its journal and escapes user text on screen and paper',()=>{
  const old=hero()
  delete old.workshop
  const h=readRed(old)
  assert.deepEqual(h.workshop,readWorkshop())
  recordProject(h,project(h,{name:'<test>',notes:'<script>bad</script>'}),21)
  h.workshop.stock={speedheal:1}
  roundtrip(h)
  const d=calculateRed(h)
  for(const print of [true,false]){
    const html=sheet(h,d,print)
    assert.match(html,/&lt;test&gt;/)
    assert.doesNotMatch(html,/<script>/)
    assert.match(html,/Спидхил ×1/)
    if(print)assert.doesNotMatch(html,/<button|<select|<textarea|<input|undefined|NaN/)
  }
  const p=h.workshop.projects[0]
  for(const patch of [{stock:{bad:2}},{stock:{stim:0}},{stock:{stim:1.5}},{stock:{stim:1000}},{stim:true},
    {surge:8},{antibiotics:-1},{projects:{}},...['bad',{...p,attempts:0},{...p,total:null},{...p,mod:'__proto__'},
      {...p,price:'100'},{...p,name:' '},{...p,notes:'x'.repeat(361)}].map(row=>({projects:[row]}))])
    assert.throws(()=>readRed({...h,workshop:{...h.workshop,...patch}}),/мастерской/)
})
