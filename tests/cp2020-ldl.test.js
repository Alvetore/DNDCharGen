import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP} from '../cp2020.js'
import {importFile} from '../lss.js'
import {resolveNet} from '../cp2020-net.js'
import {ldlNodes,ldlDistance,ldlPlan,readLDL,routeValues} from '../cp2020-ldl.js'
import {ldlDialog,ldlSummary} from '../cp2020-ldl-views.js'

const example=()=>({route:['night-city','new-york','london'],rounds:2})
const runner=()=>({...createCP(),role:'netrunner',money:123.45})

test('CP2020 p. 147 lists 34 terrestrial and two orbital LDLs with independent security and trace values',()=>{
  const all=[...ldlNodes.values()]
  assert.equal(all.length,36)
  assert.deepEqual(all.filter(n=>n.orbit).map(n=>n.id),['crystal-palace','moon'])
  assert.equal(new Set(all.map(n=>n.code)).size,36)
  assert.equal(all.map(n=>String(n.security)+n.trace).join(' '),
    '23 23 33 14 23 44 22 23 22 21 12 23 22 23 24 32 22 32 22 12 22 32 23 31 22 22 13 32 32 22 22 21 22 22 32 32')
  for(const node of all){
    assert.ok(node.name&&node.region&&node.id)
    assert.ok(Number.isInteger(node.x)&&node.x>=0&&node.x<21,node.name)
    assert.ok(Number.isInteger(node.y)&&node.y>=0&&node.y<13,node.name)
    assert.ok(all.some(other=>other!==node&&other.orbit===node.orbit&&ldlDistance(node,other)<=5),node.name)
  }
})

test('CP2020 p. 144 Night City to London via New York covers eight spaces and costs 3.2 eb in two rounds',()=>{
  const route=example()
  const {steps,distance,trace,fee}=ldlPlan(route)
  assert.deepEqual(steps,[0,3,5])
  assert.deepEqual([distance,trace,fee],[8,5,3.2])
  assert.equal(ldlPlan({...route,rounds:10}).fee,16)
  assert.equal(routeValues(route),'2 + 1 + 2')
  const summary=ldlSummary(route)
  assert.match(summary,/Найт-Сити → Нью-Йорк .* → Лондон/)
  assert.ok(summary.includes('3,2 eb')&&summary.includes('2 + 1 + 2 = 5'))
  assert.doesNotMatch(summary,/<button|<input|<select/)
  assert.equal(ldlSummary(null),'')
  assert.equal(routeValues(null),'')
  assert.equal(ldlPlan(null).fee,0)
})

test('CP2020 trace uses the Denver table value even where the p. 152 example differs by one',()=>{
  const ldl={route:['salt-lake','denver','new-orleans','havana','bogota','rio'],rounds:5}
  assert.equal(routeValues(ldl),'1 + 1 + 3 + 3 + 4 + 2')
  assert.equal(ldlPlan(ldl).trace,14)
  const h={...runner(),ldl},before=structuredClone(h)
  const opts={mode:'trace',power:6,route:routeValues(ldl)}
  assert.equal(resolveNet(h,opts,7).success,false)
  assert.equal(resolveNet(h,opts,8).success,true)
  assert.deepEqual(h,before)
})

test('CP2020 LDL jumps follow grid edges, allow revisiting an LDL and keep orbital travel on its own chart',()=>{
  const single=ldlPlan({route:['rome'],rounds:1})
  assert.deepEqual([single.distance,single.trace,single.fee],[0,2,0])
  const shared=ldlPlan({route:['london','paris','london'],rounds:2})
  assert.deepEqual([shared.distance,shared.trace,shared.fee],[0,6,0])
  const orbit=ldlPlan({route:['moon','crystal-palace'],rounds:1})
  assert.deepEqual([orbit.distance,orbit.trace,orbit.fee],[4,7,0.8])
  assert.equal(ldlDistance(ldlNodes.get('london'),ldlNodes.get('moon')),null)
  assert.throws(()=>readLDL({route:['moon','london'],rounds:2}))
  assert.throws(()=>readLDL({route:['night-city','london'],rounds:9}))
  const route=Array.from({length:100},(_,i)=>i%2?'new-york':'london')
  const max=readLDL({route,rounds:9999})
  assert.equal(ldlPlan(max).distance,495)
  assert.equal(resolveNet(runner(),{mode:'trace',power:1,route:routeValues(max)},1).opposingTotal,150)
  assert.throws(()=>readLDL({route:[...route,'london'],rounds:100}))
})

test('CP2020 LDL input rejects invalid routes and rounds and never trusts saved totals or aliases',()=>{
  assert.equal(readLDL(null),null)
  const saved={...example(),fee:0,trace:99,steps:[-1]}
  const copy=readLDL(saved)
  assert.deepEqual(copy,example())
  copy.route.pop()
  assert.deepEqual(saved.route,example().route)
  for(const raw of [undefined,false,1,{},[],{rounds:1},{route:['moon']}])assert.throws(()=>readLDL(raw))
  for(const route of [null,{},'rome',[],Array(1),['rome','rome'],['unknown'],['constructor'],[['rome']],[null]])
    assert.throws(()=>readLDL({route,rounds:3}))
  for(const rounds of [-1,0,1,2.1,10000,'2',null,true,NaN])assert.throws(()=>readLDL({...example(),rounds}))
})

test('CP2020 saved LDLs survive import and a role change while legacy heroes have no route',()=>{
  const h=runner(),old={...h}
  delete old.ldl
  assert.equal(readCP(old).ldl,null)
  h.ldl=example()
  for(const role of ['netrunner','solo']){
    const saved={...h,role}
    assert.deepEqual(importFile(JSON.stringify(saved)),{hero:saved,native:true})
    assert.notEqual(readCP(saved).ldl.route,saved.ldl.route)
  }
  for(const ldl of [{},{route:['rome','moon'],rounds:1},{route:['night-city'],rounds:0}])
    assert.throws(()=>importFile(JSON.stringify({...h,ldl})),/Cyberpunk 2020/)
})

test('CP2020 LDL dialog restricts access and keeps edits and dice local until an explicit save or confirmed reset',()=>{
  const h=runner(),messages=[]
  const toast=msg=>messages.push(msg)
  for(const invalid of [{...h,role:'solo'},{...h,system:'red'}])ldlDialog(invalid,{toast})
  assert.equal(messages.length,2)
  const fields=new Map()
  const get=key=>{
    if(!fields.has(key))fields.set(key,{dataset:{},focus(){},get valueAsNumber(){return Number(this.value)},querySelector:()=>({})})
    return fields.get(key)
  }
  const root={querySelector:s=>get(s.slice(10,-1))}
  let html='',renders=0,face=2
  ldlDialog(h,{toast,render(){renders++},modal:{querySelector:()=>root,close(){}},show(_title,body){html=body},
    askDice(_label,groups,done){assert.deepEqual(groups,[{sides:10,count:1}]);done(()=>face)}})
  assert.match(html,/cp2020\/rule\/ldl/)
  assert.match(html,/Деньги не списываются/)
  for(const id of example().route){
    get('city').value=id
    get('city').onchange()
    assert.equal(get('add').disabled,false)
    get('add').onclick()
  }
  assert.equal(h.ldl,null)
  get('roll').onclick()
  assert.match(get('result').textContent,/Неудача/)
  face=3
  get('roll').onclick()
  assert.match(get('result').textContent,/Успех/)
  get('save').onclick()
  assert.deepEqual(h.ldl,example())
  get('clear').onclick()
  get('no').onclick()
  assert.deepEqual(h.ldl,example())
  get('clear').onclick()
  get('yes').onclick()
  assert.equal(h.ldl,null)
  assert.equal(h.money,123.45)
  assert.equal(renders,2)
})
