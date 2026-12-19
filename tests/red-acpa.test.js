import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {sheet} from '../red-views.js'
import {transfer} from '../red-fbc.js'
import {changePurchase,takeHit} from '../red-gear.js'
import {endDay} from '../red-trauma.js'
import {missionSuit,startMission,remaining} from '../red-missions.js'
import {acpaDodge,acpaModels,acpaParts,activeAcpa,acpaImplant,buyAcpa,designAcpa,discardAcpa,
  finishAcpaWork,hitAcpa,logAcpaTime,pilotAcpa,planAcpaWork,readAcpa,repairQuote,returnAcpa,suitInfo} from '../red-acpa.js'
import {acpaView,onboard} from '../red-acpa-views.js'
import {rangesFor,aimBonus} from '../red-ammo.js'

const hero=()=>({...createRed(),role:'tech',money:200000})
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const buy=(h,...keys)=>keys.forEach(k=>assert.equal(changePurchase(h,k,1),'',k))
const enter=(h,id='guardian')=>{
  assert.equal(buyAcpa(h,id),'')
  assert.equal(pilotAcpa(h,h.acpa.suits.length-1),'')
}
const pilot=()=>{
  const h=hero()
  buy(h,'link','plugs','plugs')
  return h
}
const example={name:'Джереми',frame:'sigma',shell:'marauder',
  tuning:{acceleration:'B',hydraulics:'A',agility:'A',mass:'A'},weapons:['highland'],implants:['skate']}
const fail=(h,fn)=>{
  const before=structuredClone(h)
  assert.ok(fn())
  assert.deepEqual(h,before)
}

test('RED all ten ACPA packages, linked weapons and printed parameters agree with pp. 219–223',()=>{
  const data=[
    ['guardian',17900,25,16,12,0,0,-1],['standard',25100,37,16,14,1,-1,-1],
    ['daioni',61350,39,19,16,-1,0,0],['rat',14104,23,14,10,-2,-1,-1],
    ['nyx',35400,28,16,16,3,0,-1],['commando',25274,30,17,14,0,0,0],
    ['bombardier',32400,51,18,14,-2,-1,-1],['magus',26624,25,17,12,-1,0,0],
    ['grasshopper',11600,18,15,12,1,0,0],['boris',46900,60,19,16,-2,-1,-1]
  ]
  assert.equal(Object.keys(acpaModels).length,data.length)
  for(const [id,...expected] of data){
    const h=pilot(),before=h.money
    enter(h,id)
    const m=activeAcpa(h)
    assert.deepEqual([m.price,m.hp,m.sp,m.body,m.move,m.ref,m.dex],expected)
    assert.equal(h.money,before-expected[0])
    assert.ok(m.weapons.every(k=>acpaParts().weapons.has(k)))
    assert.ok(m.implants.every(k=>acpaParts().implants.has(k)))
    assert.ok(acpaView(h,calculateRed(h)).includes(m.name))
    roundtrip(h)
  }
})

test('RED onboard weapons retain their own factory attachments, ranges and limits independent of held guns',()=>{
  const h=pilot()
  enter(h,'daioni')
  const load=()=>onboard(activeAcpa(h))
  const [neo,auto,,scout]=load()
  assert.equal(neo.smartLink,true)
  assert.equal(auto.auto,4)
  assert.equal(aimBonus(h,neo,'single',0),1)
  assert.equal(aimBonus(h,scout,'single',4),2)
  assert.equal(rangesFor(scout)[0],21)
  pilotAcpa(h,-1)
  enter(h,'nyx')
  assert.equal(load()[0].dice,6)
  assert.equal(load()[1].auto,5)
  pilotAcpa(h,-1)
  enter(h,'bombardier')
  assert.equal(rangesFor(load()[0])[0],30)
  pilotAcpa(h,-1)
  enter(h,'grasshopper')
  assert.equal(load()[1].auto,4)
  roundtrip(h)
})

test('RED ACPA design reproduces Jeremy, prices paired equipment once and rejects forbidden modules',()=>{
  const h=hero(),m=designAcpa(example)
  assert.deepEqual([m.price,m.availability,m.body,m.hp,m.sp,m.dex,m.ref,m.move],[9800,'Роскошь',12,24,13,-1,0,0])
  assert.equal(m.components,4800)
  for(const invalid of [{frame:'constructor'},{shell:'__proto__'},{tuning:{}},{name:''},{name:'a'.repeat(61)},
    {weapons:['skate']},{weapons:Array(7).fill('highland')},{implants:Array(7).fill('skate')},
    ...['sigma','beta','omega','exoOmega','weaving','fleshweave','dragoonMetal','integratedConductor','hydraulics','fbcSuit'].map(k=>({implants:[k]}))])
    fail(h,()=>buyAcpa(h,'custom',{...example,...invalid}))
  h.money=9799
  fail(h,()=>buyAcpa(h,'custom',example))
  h.money=9800
  assert.equal(buyAcpa(h,'custom',example),'')
  assert.equal(h.money,0)
  assert.deepEqual(h.kit,{})
  const model=suitInfo(h.acpa.suits[0])
  assert.equal(model.price,9800)
  assert.equal(model.current,24)
  roundtrip(h)
  assert.equal(discardAcpa(h,0),'')
  assert.equal(h.money,0)
})

test('RED ACPA needs two free plugs, stacks armor penalties, keeps pilot HP and death save and preserves stronger BODY',()=>{
  const h=hero()
  buy(h,'link','plugs','mediumJack.body','xtraDex.armL')
  assert.equal(buyAcpa(h,'guardian'),'')
  fail(h,()=>pilotAcpa(h,0))
  buy(h,'plugs')
  for(const busy of [{gloves:['armL']},{chair:'spider'},{net:{online:true}}])
    fail(h,()=>pilotAcpa({...h,...busy},0))
  const before=calculateRed(h)
  assert.equal(pilotAcpa(h,0),'')
  fail(h,()=>changePurchase(h,'plugs',-1))
  const d=calculateRed(h)
  assert.equal(d.effective.ЛВК,3)
  assert.equal(d.effective.ТЕЛО,12)
  assert.equal(d.hp,before.hp)
  assert.equal(d.gear.body,before.gear.body)
  assert.equal(acpaImplant(h,'target'),true)
  roundtrip(h)
  const other=pilot()
  buy(other,'plugs','plugs','plugs','exoOmega')
  enter(other,'rat')
  assert.equal(calculateRed(other).effective.ТЕЛО,16)
})

test('RED ACPA dodge checks final stats, suit penalties, sensor implant, and prior Solo training',()=>{
  const h=pilot(),can=()=>acpaDodge(h,calculateRed(h))
  enter(h,'nyx')
  assert.equal(can(),true)
  pilotAcpa(h,-1)
  enter(h,'commando')
  assert.equal(can(),false)
  h.stats.ЛВК=8
  assert.equal(can(),true)
  h.stats.ЛВК=6
  h.stats.РЕФ=8
  assert.equal(can(),false)
  buy(h,'reflexCoProcessor')
  assert.equal(can(),true)
  pilotAcpa(h,-1)
  enter(h,'boris')
  assert.equal(can(),false)
  h.previousRoles={solo:6}
  assert.equal(can(),true)
})

test('RED ACPA takes physical hits before worn armor and critical feedback goes directly to organic pilots',()=>{
  const h=pilot()
  buy(h,'lightJack.body','lightJack.head')
  const initialWear={...h.wear}
  enter(h)
  const first=takeHit(h,'head',18,'normal')
  assert.equal(first.damage,2)
  assert.equal(activeAcpa(h).current,23)
  assert.equal(activeAcpa(h).protection,15)
  assert.equal(hitAcpa(h,1,'normal',true).feedback,5)
  assert.equal(h.damage,5)
  assert.equal(hitAcpa(h,19,'piercing',false,2).damage,2)
  assert.equal(activeAcpa(h).protection,13)
  assert.equal(hitAcpa(h,8,'melee').damage,1)
  assert.equal(hitAcpa(h,999,'normal').destroyed,true)
  assert.equal(activeAcpa(h),null)
  assert.equal(calculateRed(h).effective.ТЕЛО,6)
  assert.equal(h.damage,5)
  assert.deepEqual(h.wear,initialWear)
  fail(h,()=>pilotAcpa(h,0))
  assert.equal(takeHit(h,'body',12,'normal').damage,1)
  roundtrip(h)
  const fbc=hero()
  assert.equal(transfer(fbc,'alpha',14),'')
  buy(fbc,'plugs','plugs')
  enter(fbc)
  assert.equal(hitAcpa(fbc,20,'normal',true).feedback,0)
  assert.equal(fbc.damage,0)
  roundtrip(fbc)
})

test('RED ACPA tracks minutes across suits, oxygen per suit and fatigue through non-rest days',()=>{
  for(const adapted of [null,'netrunner','nomad']){
    const h=pilot()
    if(adapted)h.previousRoles={[adapted]:4}
    enter(h)
    assert.equal(logAcpaTime(h,240),'')
    assert.equal(calculateRed(h).penalty,0)
    assert.equal(logAcpaTime(h,1),'')
    assert.equal(calculateRed(h).penalty,adapted?0:1)
    pilotAcpa(h,-1)
    enter(h,'standard')
    assert.equal(logAcpaTime(h,239,false),'')
    assert.equal(calculateRed(h).penalty,adapted?0:1)
    assert.equal(logAcpaTime(h,1),'')
    assert.equal(calculateRed(h).penalty,2)
    fail(h,()=>logAcpaTime(h,1440))
    pilotAcpa(h,-1)
    endDay(h,calculateRed(h),false)
    assert.equal(calculateRed(h).penalty,2)
    roundtrip(h)
    endDay(h,calculateRed(h),true)
    assert.equal(calculateRed(h).penalty,0)
    assert.equal(h.acpa.minutes,0)
    assert.deepEqual(h.acpa.suits.map(s=>s.air),[1199,1439])
    pilotAcpa(h,0)
    fail(h,()=>logAcpaTime(h,1200))
  }
})

test('RED ACPA modular repair takes four hours, a day or a week and ties never repair',()=>{
  const h=pilot()
  enter(h,'nyx')
  pilotAcpa(h,-1)
  const row=h.acpa.suits[0]
  assert.equal(repairQuote(row),null)
  for(const [damage,dc,time] of [[0,9,'4 ч'],[14,9,'4 ч'],[15,13,'1 день'],[28,17,'1 неделя']]){
    row.damage=damage
    row.wear=2
    assert.equal(repairQuote(row).dc,dc)
    const work=planAcpaWork(h,'repair',0)
    assert.equal(finishAcpaWork(h,work,dc).success,false)
    assert.equal(row.damage,damage)
    assert.deepEqual(finishAcpaWork(h,work,dc+1),{success:true,time})
    assert.equal(row.damage+row.wear,0)
    roundtrip(h)
  }
})

test('RED ACPA paid components survive failed assembly or replacement, refit charges only new parts',()=>{
  const h=pilot()
  h.money=10000
  const plan=planAcpaWork(h,'build',-1,example)
  assert.equal(plan.spend,6800)
  assert.equal(planAcpaWork(h,'build',-1,example,true).spend,2000)
  assert.deepEqual(finishAcpaWork(h,plan,24),{success:false,time:'12 ч'})
  assert.equal(h.money,3200)
  roundtrip(h)
  fail(h,()=>pilotAcpa(h,0))
  const act=(op,n,raw)=>finishAcpaWork(h,planAcpaWork(h,op,0,raw),n)
  assert.equal(act('assemble',25).success,true)
  assert.equal(h.money,3200)
  const next={weapons:['highland'],implants:['skate','target']}
  assert.equal(act('refit',21,next).success,false)
  assert.equal(h.money,2700)
  roundtrip(h)
  assert.equal(act('refit',22).success,true)
  assert.equal(h.money,2700)
  pilotAcpa(h,0)
  assert.equal(acpaImplant(h,'target'),true)
  fail(h,()=>planAcpaWork(h,'strip',0).error)
  pilotAcpa(h,-1)
  assert.equal(act('strip',25).success,true)
  fail(h,()=>pilotAcpa(h,0))
  roundtrip(h)
  assert.equal(act('assemble',25).success,true)
  assert.equal(h.money,700)
  roundtrip(h)
})

test('RED mission issue and return cannot transfer ACPA to a private budget or modify its loadout',()=>{
  const h=pilot(),cash=h.money
  assert.equal(startMission(h,{title:'Мост',tier:'danger',budget:100000,pay:5000,away:true}),'')
  assert.equal(missionSuit(h,'guardian'),'')
  assert.equal(remaining(h),82100)
  fail(h,()=>planAcpaWork(h,'strip',0).error)
  fail(h,()=>planAcpaWork(h,'refit',0,example).error)
  fail(h,()=>discardAcpa(h,0))
  assert.equal(pilotAcpa(h,0),'')
  roundtrip(h)
  assert.equal(returnAcpa(h,0),'')
  assert.equal(h.money,cash)
  assert.equal(remaining(h),100000)
  assert.equal(activeAcpa(h),null)
  roundtrip(h)
})

test('RED ACPA import checks indices, parts, loadout, armor, oxygen and escaped print text',()=>{
  const h=pilot()
  delete h.acpa
  assert.deepEqual(readRed(h).acpa,readAcpa())
  h.acpa=readAcpa()
  assert.equal(buyAcpa(h,'custom',{...example,name:'<b>Каркас</b>'}),'')
  pilotAcpa(h,0)
  const html=sheet(h,calculateRed(h),true)
  assert.match(html,/&lt;b&gt;Каркас&lt;\/b&gt;/)
  assert.doesNotMatch(html,/data-red-acpa|data-action="redAcpa"|<b>Каркас/)
  for(const patch of [{id:'unknown'},{issued:true},{air:1441},{stage:'parts'},{damage:24},{damage:25},{wear:14},
    {spec:{...example,implants:['sigma']}},{pending:{weapons:[],implants:['constructor']}}])
    assert.throws(()=>readRed({...h,acpa:{...h.acpa,suits:[{...h.acpa.suits[0],...patch}]}}))
  for(const patch of [{active:1},{minutes:-1},{minutes:481,fatigue:1},{fatigue:3},{suits:[null]}])
    assert.throws(()=>readRed({...h,acpa:{...h.acpa,...patch}}))
  roundtrip(h)
})
