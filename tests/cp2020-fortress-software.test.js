import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP} from '../cp2020.js'
import {copyGuard,guardProgram,newFortress,readFortress,fortressStats} from '../cp2020-fortress.js'
import {guardsPanel} from '../cp2020-fortress-views.js'

const design=()=>({
  name:'Страж <зала>',note:'Запоминает «гостей» <img src=x>',functions:['detect'],params:['memory'],
  power:4,icon:1,adjust:0,parts:[]
})
const hero=()=>({...createCP(),role:'netrunner',software:[
  {id:'soft-1',ready:true,design:design()},
  {id:'soft-2',ready:false,design:{...design(),name:'Черновик'}}
]})
const panel=(f,h)=>guardsPanel(f,fortressStats(f),{pos:0,slot:1},h)

test('CP2020 fortress copies a ready program independently of hero edits, deletion and locally reused IDs',()=>{
  const h=hero(),saved=structuredClone(h),f=newFortress(1)
  const guard=copyGuard(h,'soft-1',2,399)
  assert.deepEqual(guard,{slot:2,pos:399,id:'soft-1',power:null,design:design()})
  assert.deepEqual(h,saved)
  assert.notEqual(guard.design.functions,h.software[0].design.functions)
  f.guards.push(guard)
  h.software[0].design.name='Новая программа'
  h.software[0].design.params=[]
  f.guards.push(copyGuard(h,'soft-1',1,20))
  h.software=[]
  const loaded=readFortress(JSON.parse(JSON.stringify(f)))
  assert.deepEqual(loaded,f)
  assert.deepEqual(loaded.guards.map(g=>guardProgram(g).name),['Страж <зала>','Новая программа'])
  const s=fortressStats(loaded)
  assert.deepEqual(s.used,[1,2,0,0])
  assert.equal(s.costs.Программы,700)
  assert.deepEqual(s.warnings,[])
  loaded.guards[0].design.params.length=0
  assert.deepEqual(f.guards[0].design.params,['memory'])
})

test('CP2020 custom guards with unknown prices still consume memory and do not inflate the budget',()=>{
  const h=hero(),f=newFortress(1)
  h.software[0].design.functions=['interactive','alert']
  f.guards=[copyGuard(h,'soft-1',1,0),copyGuard(h,'net-shield',1,0)]
  assert.equal(guardProgram(f.guards[0]).price,null)
  assert.deepEqual(f.guards[1],{id:'net-shield',slot:1,pos:0,power:null})
  const s=fortressStats(f)
  assert.equal(s.costs.Программы,150)
  assert.equal(s.mu,6)
  assert.match(s.warnings.join(' '),/Цена программы.*неизвестна/)
  const html=panel(f,h)
  assert.match(html,/optgroup label="Свои программы"/)
  assert.ok(html.includes('Страж &lt;зала&gt;')&&html.includes('&lt;img src=x&gt;'))
  assert.doesNotMatch(html,/<img|<зала>|Черновик|soft-2/)
  const another=panel(f,createCP())
  assert.doesNotMatch(another,/optgroup label="Свои программы"/)
  assert.match(another,/Копия · Страж/)
})

test('CP2020 custom guard storage requires an exact local design, legal slot and null override',()=>{
  const h=hero(),f=newFortress(1),guard=copyGuard(h,'soft-1',1,0)
  for(const id of ['soft-2','soft-3','soft-01','constructor',['soft-1']])
    assert.throws(()=>copyGuard(h,id,1,0))
  assert.throws(()=>copyGuard({...h,system:'red'},'soft-1',1,0))
  const {design:source,...missing}=guard
  for(const invalid of [missing,{...guard,power:1},{...guard,id:'net-shield'},{...guard,id:'soft-0'},
    {...guard,slot:5},{...guard,pos:400},{...guard,ready:true},{...guard,mu:0},{...guard,price:0},
    {...guard,design:null},{...guard,design:{...source,power:0}},{...guard,design:{...source,price:0}},
    {...guard,design:{...source,functions:['unknown']}}])
    assert.throws(()=>readFortress({...f,guards:[invalid]}))
})
