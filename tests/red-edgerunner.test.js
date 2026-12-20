import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed,roles,changeRedHealth,changeRedHumanity} from '../red.js'
import {availability,edgeEffect,edgeStatusLines,setEra} from '../red-edgerunner.js'
import {changeEdge,eraPicker} from '../red-edgerunner-views.js'
import {templateSkills} from '../red-template-skills.js'
import {changePurchase,equipment,maxMoney,writeOff} from '../red-gear.js'
import {items} from '../red-market.js'
import {freePlugs} from '../red-exotics.js'
import {loadInjector} from '../red-street.js'
import {updateHousing} from '../red-housing.js'
import {deathSave} from '../red-trauma.js'
import {missionPurchase,startMission,finishMission} from '../red-missions.js'
import {setChromeUpgrade} from '../red-edgerunner-cyber.js'
import {transfer} from '../red-fbc.js'

test('RED 2070 · body swaps keep a single starter port, inactive ICE and valid saves',()=>{
  const h=starter()
  assert.equal(transfer(h,'alpha'),'')
  buy(h,'intraIce')
  assert.equal(transfer(h,'gemini'),'')
  const next=save(h)
  assert.equal(next.fbc.reserve.alpha.kit.intraIce,1)
  assert.equal(next.fbc.reserve.alpha.kit.neuroport,undefined)
  assert.equal(transfer(next,'alpha'),'')
  assert.equal(next.kit.neuroport,1)
  assert.equal(next.kit.intraIce,1)
  assert.equal(equipment(next).capacity.neural,10)
  save(next)
})

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function starter(...keys){
  const h={...createRed(),money:500000}
  assert.equal(setEra(h,'starter'),'')
  buy(h,...keys)
  return h
}
function save(h){
  const next=readRed(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(next,h)
  return next
}
function blocked(h,action){
  const before=structuredClone(h)
  assert.ok(action())
  assert.deepEqual(h,before)
}
const effect=(h,action,roll)=>edgeEffect(h,calculateRed(h),action,roll)
const direct=(h,key,delta=1)=>changePurchase(h,key,delta,false,true)

test('RED era buttons stay visible and reflect the selection with and without a Neuroport',()=>{
  const h=createRed()
  function check(era,port){
    const html=eraPicker(h)
    assert.doesNotMatch(html,/<details|<select/)
    for(const value of ['red','edge']){
      assert.match(html,new RegExp(`data-value="${value}"[^>]*aria-pressed="${value===era}"`))
    }
    assert.equal(html.includes('data-value="starter"'),!port)
  }
  const choose=value=>changeEdge(h,calculateRed(h),{dataset:{value}},{done:error=>assert.equal(error,'')})
  check('red',false)
  choose('edge')
  check('edge',false)
  choose('starter')
  check('edge',true)
  choose('red')
  check('red',true)
  choose('edge')
  check('edge',true)
})

test('RED 2070s starting port is optional, free and removable without a refund',()=>{
  const h=createRed(),money=h.money
  assert.equal(h.edge.enabled,false)
  assert.equal(setEra(h,'edge'),'')
  assert.equal(h.edge.enabled,true)
  assert.equal(h.kit.neuroport,undefined)
  for(const key of ['arm.armL','link','monitor','dataChip','muscle']){
    assert.ok(items.get(key).cyber)
    blocked(h,()=>changePurchase(h,key,1))
  }
  assert.equal(setEra(h,'starter'),'')
  assert.equal(h.kit.neuroport,1)
  assert.equal(h.edge.freePort,true)
  assert.equal(writeOff(h,items.get('neuroport')),true)
  const d=calculateRed(h)
  assert.deepEqual([h.money,d.gear.cashCost,d.gear.loss,d.gear.limitLoss,d.humanity],[money,0,0,0,60])
  blocked(h,()=>setEra(h,'starter'))
  blocked(h,()=>changePurchase(h,'link',1))
  buy(h,'arm.armL')
  blocked(h,()=>changePurchase(h,'neuroport',-1))
  assert.equal(setEra(h,'red'),'')
  assert.equal(h.kit.neuroport,1)
  const before=h.money
  assert.equal(changePurchase(h,'neuroport',-1),'')
  assert.equal(h.money,before)
  assert.equal(h.edge.freePort,false)
  blocked(h,()=>setEra(h,'edge'))
  blocked(h,()=>setEra(h,'unknown'))
  save(h)
})

test('RED 2070s purchased port has full cost and loss, replacing a paid link refunds it once',()=>{
  const h=createRed(),money=h.money
  assert.equal(setEra(h,'edge'),'')
  buy(h,'neuroport')
  const d=calculateRed(h)
  assert.deepEqual([h.money,d.gear.loss,d.gear.limitLoss,d.humanity],[money-1000,7,2,53])
  blocked(h,()=>setEra(h,'starter'))
  assert.equal(changePurchase(h,'neuroport',-1),'')
  assert.equal(h.money,money)
  assert.equal(setEra(h,'red'),'')
  buy(h,'link','plugs')
  h.therapy.restored=9
  assert.equal(setEra(h,'starter'),'')
  assert.equal(h.money,money-500)
  assert.equal(h.kit.link,undefined)
  assert.equal(h.kit.plugs,1)
  assert.equal(h.therapy.restored,5)
  assert.equal(calculateRed(h).humanity,58)
  assert.equal(setEra(h,'red'),'')
  assert.equal(setEra(h,'edge'),'')
  assert.equal(h.money,money-500)
  save(h)
  const rich=createRed()
  buy(rich,'link')
  rich.money=maxMoney
  blocked(rich,()=>setEra(rich,'starter'))
})

test('RED 2070s conversion keeps both creation methods and issued items across all ten roles',()=>{
  for(const role of Object.keys(roles))for(const method of ['street','edge']){
    const rolls=method==='street'?[6]:[1,2,3,4,5,6,7,8,9,10]
    const skills=Object.fromEntries(templateSkills(role).map(row=>[row.name,row.level]))
    const h=createFromTemplate({method,role,rolls,skills})
    const issued={...h.creation.issued},before=calculateRed(h)
    const refundLoss=issued.link?7:0
    delete issued.link
    assert.equal(h.edge.enabled,false)
    assert.equal(setEra(h,'starter'),'',role+' · '+method)
    assert.equal(h.kit.link,undefined)
    assert.equal(h.kit.neuroport,1)
    assert.equal(h.creation.method,method)
    assert.deepEqual(h.creation.issued,issued)
    assert.equal(h.money,500)
    assert.equal(equipment(h).cashCost,0)
    assert.equal(calculateRed(h).humanity,before.humanity+refundLoss)
    save(h)
  }
})

test('RED 2070s temporary equipment cannot turn into a free port or a cash refund',()=>{
  const h=createRed(),money=h.money
  assert.equal(startMission(h,{title:'Куртка',tier:'easy',budget:5000,pay:500,away:false}),'')
  assert.equal(missionPurchase(h,'link',1),'')
  blocked(h,()=>setEra(h,'starter'))
  assert.equal(missionPurchase(h,'link',-1),'')
  assert.equal(setEra(h,'edge'),'')
  assert.equal(missionPurchase(h,'neuroport',1),'')
  assert.equal(calculateRed(h).humanity,53)
  blocked(h,()=>setEra(h,'starter'))
  blocked(h,()=>changePurchase(h,'neuroport',-1))
  blocked(h,()=>changePurchase(h,'rope',1,true,true))
  buy(h,'intraIce')
  blocked(h,()=>finishMission(h,0))
  assert.equal(changePurchase(h,'intraIce',-1),'')
  assert.equal(finishMission(h,0),'')
  assert.equal(h.money,money)
  assert.equal(h.kit.neuroport,undefined)
  assert.equal(calculateRed(h).humanity,60)
  save(h)
})

test('RED Neuroport provides five neural slots, two chip slots, personal plug, HUD and biomonitor',()=>{
  const h=starter('autoInjector','boost')
  assert.equal(loadInjector(h,'boost','initiative'),'')
  assert.equal(freePlugs(h.kit),1)
  const d=equipment(h)
  assert.deepEqual([d.count.link,d.capacity.neural,d.capacity.chip,d.used.neural||0],[1,5,2,0])
  buy(h,'translationChip','dataChip')
  blocked(h,()=>changePurchase(h,'dataChip',1))
  buy(h,'socket','dataChip','plugs','intraIce','intraIce','intraIce')
  assert.equal(freePlugs(h.kit),2)
  assert.equal(equipment(h).used.neural,5)
  assert.equal(equipment(h).used.chip,3)
  blocked(h,()=>changePurchase(h,'socket',-1))
  blocked(h,()=>changePurchase(h,'berserkEdge',1))
  save(h)
})

test('RED manufacturer purchase charges double, refunds list price and excludes unique or unavailable orders',()=>{
  const h=createRed(),money=h.money
  blocked(h,()=>direct(h,'rope'))
  assert.equal(setEra(h,'starter'),'')
  assert.equal(direct(h,'rope'),'')
  assert.equal(h.money,money-40)
  assert.equal(equipment(h).cashCost,20)
  blocked(h,()=>direct(h,'rope',-1))
  assert.equal(changePurchase(h,'rope',-1),'')
  assert.equal(h.money,money-20)
  h.money=39
  blocked(h,()=>direct(h,'rope'))
  h.money=500000
  blocked(h,()=>direct(h,'davidSandy'))
  assert.equal(direct(h,'berserkEdge'),'')
  assert.equal(h.money,498000)
  assert.equal(calculateRed(h).humanity,53)
  save(h)
})

test('RED 2070s availability follows role rank and combines multiple benefits',()=>{
  assert.equal(availability({rockerboy:3,media:3,exec:3,lawman:3}),'')
  for(const role of ['rockerboy','media','exec'])assert.match(availability({[role]:4}),/«Дорого»/)
  for(const [fixer,grade] of [[1,'Дорого'],[4,'Очень дорого'],[7,'Роскошь'],[9,'Супер роскошь']])
    assert.ok(availability({fixer}).includes('«'+grade+'»'))
  const multi=availability({lawman:4,nomad:1,fixer:7})
  assert.match(multi,/Роскошь/)
  assert.match(multi,/Законнику/)
  assert.match(multi,/Кочевнику/)
})

test('RED legacy JSON defaults to 2045 and malformed or incompatible 2070s state is rejected',()=>{
  const h=createRed()
  const old=structuredClone(h)
  delete old.edge
  delete old.chromeMods
  assert.deepEqual(readRed(old),h)
  for(const edge of [null,[],true,{},...[
    {enabled:1},{freePort:true},{berserk:1},{berserk:-1},{berserk:0.5},
    {bonus:2},{doseMonth:1},{doseMonth:2,bonus:3},{doseMonth:1,bonus:13},{doseMonth:1,bonus:-1},
    {withdrawal:21},{withdrawal:-1},{withdrawal:2,doseMonth:1,bonus:2},{rescued:true}
  ].map(patch=>({...h.edge,...patch}))])assert.throws(()=>readRed({...h,edge}))
  buy(h,'arm.armR')
  assert.throws(()=>readRed({...h,edge:{...h.edge,enabled:true}}))
  const mod=starter('arm.armR','gorilla.armR','tungsten')
  assert.equal(setChromeUpgrade(mod,'gorilla.armR:1','tungsten'),'')
  const copy=save(mod)
  copy.chromeMods['gorilla.armR:1']='wireHeat'
  assert.equal(mod.chromeMods['gorilla.armR:1'],'tungsten')
  assert.throws(()=>readRed(copy))
  assert.equal(setEra(mod,'red'),'')
  assert.equal(setEra(mod,'edge'),'')
  assert.deepEqual(save(mod).chromeMods,{'gorilla.armR:1':'tungsten'})
})

test('RED David Sandevistan applies direct damage only if Humanity was already negative',()=>{
  const h=starter('lightJack.body')
  blocked(h,()=>effect(h,'sandy',6))
  buy(h,'davidSandy')
  assert.equal(changeRedHumanity(h,calculateRed(h),-46),-46)
  assert.equal(calculateRed(h).humanity,0)
  for(const roll of [1,13,3.5])blocked(h,()=>effect(h,'sandy',roll))
  assert.equal(effect(h,'sandy',2),'')
  assert.deepEqual([calculateRed(h).humanity,h.damage],[-2,0])
  assert.equal(effect(h,'sandy',12),'')
  assert.deepEqual([calculateRed(h).humanity,h.damage,h.wear.body],[-14,12,0])
  h.loss=998
  blocked(h,()=>effect(h,'sandy',2))
  save(h)
})

test('RED Berserk lasts 20 rounds, suppresses wound but not fatigue or death saves, then needs recovery',()=>{
  const h=starter('immunoblocker')
  blocked(h,()=>effect(h,'start'))
  buy(h,'berserkEdge')
  assert.equal(updateHousing(h,calculateRed(h),'tired',true),'')
  const {hp}=calculateRed(h)
  changeRedHealth(h,calculateRed(h),-hp+1)
  assert.equal(calculateRed(h).woundPenalty,2)
  assert.equal(effect(h,'start'),'')
  assert.equal(h.edge.berserk,20)
  assert.equal(calculateRed(h).woundPenalty,0)
  assert.equal(calculateRed(h).penalty,calculateRed(h).sleep)
  blocked(h,()=>effect(h,'start'))
  blocked(h,()=>changePurchase(h,'berserkEdge',-1))
  changeRedHealth(h,calculateRed(h),-1)
  const d=calculateRed(h)
  assert.equal(d.current,0)
  assert.equal(d.effective.СКО,h.stats.СКО)
  assert.equal(deathSave(h,d,1).failed,false)
  for(let i=0;i<19;i++)assert.equal(effect(h,'round'),'')
  assert.equal(h.edge.berserk,1)
  assert.equal(effect(h,'round'),'')
  assert.equal(h.edge.berserk,-1)
  assert.equal(calculateRed(h).woundPenalty,4)
  assert.equal(calculateRed(h).effective.СКО,1)
  blocked(h,()=>effect(h,'start'))
  blocked(h,()=>changePurchase(h,'berserkEdge',-1))
  save(h)
  assert.equal(effect(h,'cool'),'')
  assert.equal(effect(h,'start'),'')
  assert.equal(effect(h,'end'),'')
  assert.equal(effect(h,'cool'),'')
  assert.equal(changePurchase(h,'berserkEdge',-1),'')
  assert.equal(deathSave(h,calculateRed(h),10).failed,true)
  h.loss=6
  blocked(h,()=>effect(h,'dose',6))
})

test('RED Immunoblocker restores up to the therapy limit and expires with the housing month',()=>{
  const h=starter('immunoblocker','immunoblocker')
  blocked(h,()=>effect(h,'dose',12))
  buy(h,'berserkEdge')
  for(const roll of [1,13])blocked(h,()=>effect(h,'dose',roll))
  assert.equal(effect(h,'dose',12),'')
  assert.equal(h.kit.immunoblocker,1)
  assert.equal(h.edge.bonus,5)
  assert.equal(calculateRed(h).humanity,58)
  assert.equal(changeRedHumanity(h,calculateRed(h),3),3)
  assert.equal(calculateRed(h).blocker,2)
  assert.equal(calculateRed(h).humanity,58)
  blocked(h,()=>effect(h,'dose',6))
  assert.equal(updateHousing(h,calculateRed(h),'next'),'')
  const next=save(h),d=calculateRed(next)
  assert.equal(d.blocker,0)
  assert.equal(d.humanity,56)
  assert.match(edgeStatusLines(next,d).join(' '),/побочный эффект/)
  blocked(next,()=>effect(next,'dose',6))
  assert.equal(effect(next,'expire',22),'')
  assert.equal(next.edge.withdrawal,0)
  assert.equal(effect(next,'dose',2),'')
  assert.equal(next.edge.doseMonth,2)
  assert.equal(next.kit.immunoblocker,undefined)
  save(next)
})

test('RED Immunoblocker DV21 tie triggers a minute of penalties, two rescue doses prevent further loss',()=>{
  const h=starter('immunoblocker','immunoblocker')
  h.loss=12
  assert.equal(effect(h,'dose',6),'')
  assert.equal(effect(h,'expire',21),'')
  assert.equal(h.edge.withdrawal,20)
  assert.equal(calculateRed(h).penalty,2)
  assert.equal(calculateRed(h).humanity,48)
  blocked(h,()=>effect(h,'rescue'))
  blocked(h,()=>effect(h,'dose',6))
  buy(h,'immunoblocker')
  for(let i=0;i<19;i++)assert.equal(effect(h,'tick'),'')
  blocked(h,()=>effect(h,'tick'))
  assert.equal(effect(h,'rescue'),'')
  assert.equal(h.kit.immunoblocker,undefined)
  assert.equal(calculateRed(h).penalty,2)
  const next=save(h)
  blocked(next,()=>effect(next,'rescue'))
  assert.equal(effect(next,'resolve'),'')
  assert.equal(calculateRed(next).penalty,0)
  assert.equal(next.loss,12)
  assert.equal(next.edge.rescued,false)
  save(next)
})

test('RED failed Immunoblocker rescue applies 4d6 once with the Humanity loss limit enforced',()=>{
  const h=starter('immunoblocker')
  h.loss=976
  assert.equal(effect(h,'dose',12),'')
  assert.equal(effect(h,'expire',10),'')
  for(const roll of [3,25,24])blocked(h,()=>effect(h,'resolve',roll))
  assert.equal(effect(h,'resolve',23),'')
  assert.equal(h.loss,999)
  assert.equal(h.edge.withdrawal,0)
  blocked(h,()=>effect(h,'resolve',4))
  save(h)
})
