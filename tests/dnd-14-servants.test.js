import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {advance14} from '../dnd-14-effects.js'
import {cast14} from '../dnd-14-magic.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {animate14 as animate,createUndead14 as create,servantLimits14,servantPlan14} from '../dnd-14-servants.js'
import {servantAction14,servantControls14} from '../dnd-14-servant-views.js'
import {fromLss,toLss,readNative} from '../lss.js'

const school=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='necromancy')
function hero(job='wizard',level=17,extra={}){
  return read14({...create14(),name:'Ника',path:Array(level).fill(job),level,subclasses:{wizard:school},
    picks:{wizard_book:[create],wizard_prepared:[animate,create]},...extra})
}
const cast=(h,servants,id=animate,method='slot3',opts={})=>cast14(h,calculate14(h),h.path[0],id,method,{servants,...opts})
function act(h,key,data={},selected=[]){
  const alert={},ui={}
  const elements=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{value:v,checked:v,valueAsNumber:v}]))
  servantAction14(h,calculate14(h),key,{form:{elements,querySelector:()=>alert,
    querySelectorAll:()=>selected.map(value=>({value}))}},{
      done:msg=>ui.done=msg,show:(title,html)=>ui.html=html
    })
  return {...ui,error:alert.textContent}
}

test('Both spells use the actual method level and different limits for raising and renewing',()=>{
  const wizard=calculate14(hero()),cleric=calculate14(hero('cleric'))
  for(let n=3;n<=9;n++){
    const [normal]=servantLimits14(cleric,animate,n),[school]=servantLimits14(wizard,animate,n)
    assert.deepEqual([normal.create,normal.renew],[1+2*(n-3),4+2*(n-3)])
    assert.deepEqual([school.create,school.renew],[normal.create+1,normal.renew])
    const options=servantLimits14(wizard,create,n)
    assert.deepEqual(options.map(g=>g.create),n<6?[]:n===6?[3]:n===7?[4]:n===8?[5,2]:[6,3,2])
    assert.ok(options.every(g=>g.renew===g.create))
  }
  assert.deepEqual(servantLimits14({classic:false},animate,3),[])
})

test('Raise both kinds, retain separate Command Undead, and apply school bonuses only once',()=>{
  const h=hero()
  h.undead={current:{name:'Страж',int:5,bonus:1,dc:17},immune:[]}
  assert.ok(cast(h,{counts:{zombie:1,skeleton:1}}))
  assert.deepEqual(h.servants.map(t=>[t.id,t.hp,t.damage,t.left]),[[1,39,6,14400],[2,30,6,14400]])
  assert.equal(h.spent.slot3,1)
  assert.equal(h.undead.current.name,'Страж')
  const applied=castMenu14(h,calculate14(h),'wizard',animate,3)
  assert.match(applied,/Новых слуг · 2/)
  assert.doesNotMatch(applied,/data-servant-cast/)
  assert.match(act(h,'list').html,/1к6\+8/)
  advance14(h,601)
  h.servants[0].hp=4
  h.servants[0].order='Стой'
  assert.ok(cast(h,{renew:[1]}))
  assert.deepEqual(h.servants.map(t=>[t.hp,t.left,t.order]),[[4,14400,'Стой'],[30,13799,'']])
  assert.equal(h.spent.slot3,2)
  assert.match(sheet(h,calculate14(h)),/22 ч 59 мин 9 раундов/)
})

test('Invalid choices, mixed modes, unavailable slots and metamagic cannot consume resources or add servants',()=>{
  const h=hero()
  assert.ok(cast(h,{counts:{skeleton:1}}))
  const d=calculate14(h),before=structuredClone(h)
  const bad=[{},null,{counts:{skeleton:3}},{counts:{ghoul:1}},{counts:{skeleton:-1}},{counts:{skeleton:1.5}},
    {counts:{zombie:NaN}},{counts:{constructor:1}},{renew:[2]},{renew:[1,1]},{renew:['1']},{renew:[1],counts:{zombie:1}},
    {manual:true,renew:[1]}]
  for(const servants of bad)assert.equal(cast14(h,d,'wizard',animate,'slot3',{servants}),false)
  for(const servants of [{counts:{ghoul:1}},{night:true,renew:[1]},{night:true,counts:{wight:1}}])
    assert.equal(cast14(h,d,'wizard',create,'slot6',{servants}),false)
  const servants={counts:{zombie:1}}
  assert.equal(cast14(h,d,'wizard',animate,'slot2',{servants}),false)
  assert.equal(cast14(h,d,'wizard',animate,'slot3',{servants,meta:'twinned'}),false)
  assert.deepEqual(h,before)
  assert.ok(cast(h,{manual:true}))
  assert.equal(h.servants.length,1)
  assert.equal(h.spent.slot3,2)
})

test('Night casting, exclusive higher-level groups and expiry work for all four Create Undead creatures',()=>{
  const h=hero()
  const raise=(level,counts)=>cast(h,{night:true,counts},create,'slot'+level)
  assert.equal(raise(9,{ghoul:1,mummy:1}),false)
  assert.equal(raise(8,{mummy:1}),false)
  assert.equal(raise(8,{ghast:2,wight:1}),false)
  assert.ok(raise(6,{ghoul:3}))
  assert.ok(raise(8,{ghast:1,wight:1}))
  assert.ok(raise(9,{mummy:2}))
  assert.deepEqual(h.servants.map(t=>t.hp),[39,39,39,53,62,75,75])
  const d=calculate14(h)
  assert.ok(servantPlan14(h,d,create,8,{night:true,renew:[4,5]}).list)
  for(const renew of [[1,4],[6],[1,1]])assert.ok(servantPlan14(h,d,create,8,{night:true,renew}).error)
  assert.equal(raise(9,{mummy:1}),false)
  assert.match(act(h,'list').html,/120 футов/)
})

test('Arcanum and Magical Secrets work without wizard bonuses. Rest and time never resurrect servants',()=>{
  const h=hero('warlock',11,{picks:{warlock_arcanum6:[create]}})
  assert.ok(cast(h,{night:true,counts:{ghoul:3}},create,'arcanum6'))
  assert.deepEqual(h.spent,{arcanum6:1})
  h.servants[0].order='Сторожить'
  rest14(h,calculate14(h),false)
  assert.equal(h.servants[0].left,13800)
  assert.equal(cast(h,{night:true,renew:[1]},create,'arcanum6'),false)
  rest14(h,calculate14(h),true)
  assert.equal(h.servants[0].left,9000)
  advance14(h,8999)
  assert.ok(cast(h,{night:true,renew:[2]},create,'arcanum6'))
  advance14(h,1)
  assert.deepEqual(h.servants.map(t=>[t.left,t.hp,t.order]),[[0,22,''],[14399,22,''],[0,22,'']])
  assert.ok(servantPlan14(h,calculate14(h),create,6,{night:true,renew:[1]}).error)
  const bard=hero('bard',6,{subclasses:{bard:0},picks:{bard_known:[animate]}})
  assert.equal(cast(bard,{counts:{zombie:2}}),false)
  assert.ok(cast(bard,{counts:{skeleton:1}}))
  assert.deepEqual([bard.servants[0].hp,bard.servants[0].damage],[13,0])
})

test('Group orders stay within one spell and cannot be issued when incapacitated or out of control',()=>{
  const h=hero()
  assert.ok(cast(h,{counts:{skeleton:2}}))
  assert.ok(cast(h,{night:true,counts:{ghoul:1}},create,'slot6'))
  const order=(ids,order14='Охранять ворота')=>act(h,'order:'+animate,{order14},ids)
  for(const ids of [[1,3],[1,1],[],[9]])assert.ok(order(ids).error)
  assert.ok(order([1],' ').error)
  h.conditions=['stunned']
  assert.ok(order([1]).error)
  h.conditions=[]
  assert.ok(order([1,2]).done)
  assert.deepEqual(h.servants.map(t=>t.order),['Охранять ворота','Охранять ворота',''])
  assert.ok(act(h,'save:1',{alias14:'Лис',hp14:3,complete14:true}).done)
  assert.equal(h.servants[0].order,'')
  assert.ok(act(h,'save:2',{alias14:'',hp14:31}).error)
  assert.ok(act(h,'save:2',{alias14:'',hp14:0}).done)
  assert.ok(order([2]).error)
  assert.equal(cast(h,{renew:[2]}),false)
  assert.ok(act(h,'remove:2',{forget14:false}).error)
  assert.ok(act(h,'remove:2',{forget14:true}).done)
  assert.deepEqual(h.servants.map(t=>t.id),[1,3])
})

test('Native and LSS 2014 saves preserve individual HP, names, timers and orders with safe display in print and menus',()=>{
  const h=hero()
  assert.ok(cast(h,{counts:{zombie:1}}))
  assert.ok(act(h,'save:1',{alias14:'<img onerror=alert()>',hp14:2}).done)
  assert.ok(act(h,'order:'+animate,{order14:'<script>bad()</script>'},[1]).done)
  advance14(h,24)
  for(const copy of [readNative(structuredClone(h)),fromLss(toLss(h)).hero]){
    assert.deepEqual(copy.servants,h.servants)
    const d=calculate14(copy),print=servantControls14(copy,d,true)
    assert.match(print,/&lt;script&gt;/)
    assert.doesNotMatch(print,/<button/)
    const castMenu=castMenu14(copy,d,'wizard',animate)
    assert.match(castMenu,/name="renew14"/)
    for(const html of [print,castMenu,act(copy,'list').html,sheet(copy,d,true)])assert.doesNotMatch(html,/<img onerror|<script>bad/)
  }
  const [t]=h.servants
  assert.deepEqual(read14({...h,servants:undefined}).servants,[])
  assert.deepEqual(read14({...h,servants:[null,{},t,t,{...t,id:3,left:14401},{...t,id:4,type:'__proto__'},
    {...t,id:5,hp:40},{...t,id:7,damage:12},{...t,id:8,bonusHp:1}]}).servants,[t])
})
