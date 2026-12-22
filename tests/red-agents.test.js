import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items,market} from '../red-market.js'
import {changePurchase,equipment,toggleGlove,toggleChair,maxMoney} from '../red-gear.js'
import {agentView,changeAgent,saveProfile} from '../red-agent-views.js'
import {agentCheck,apps,assignApp,courseDays,devices,renewInspirer} from '../red-agents.js'
import {updateHousing} from '../red-housing.js'
import {changeProgram} from '../red-net.js'
import {restoreHumanity} from '../red-therapy.js'
import {clinicNights} from '../red-therapy-views.js'
import {treatAddiction} from '../red-street.js'

const buy=(h,...keys)=>{
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:30000}
  buy(h,...keys)
  return h
}
function blocked(h,action){
  const before=structuredClone(h)
  assert.ok(action())
  assert.deepEqual(h,before)
}
const refund=(h,key)=>assert.equal(changePurchase(h,key,-1),'',key)
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const agent=h=>equipment(h).agent
const move=(h,id)=>assignApp(h,agent(h),id,'move')
const search=h=>calculateRed(h).bases['Поиск информации']
const style=h=>calculateRed(h).bases['Гардероб и стиль']

test('RED Agent models retain book prices and quality, and internal devices require cyberaudio',()=>{
  assert.equal(Object.keys(devices).length,11)
  for(const [id,price,quality] of [
    ['doubleAgent',50,0],['merlyn',1000,2],['gradeA',100,1],['gradePlus',500,2],
    ['pir2',500,2],['brainGen',50,0],['drake',100,1],['neuron',1000,2]
  ]){
    const item=items.get(id),h=hero()
    assert.equal(item.sources.interface,137)
    assert.equal(item.price,price)
    if(devices[id].internal){
      blocked(h,()=>changePurchase(h,id,1))
      buy(h,'audio')
      assert.equal(item.section,'audio')
      assert.equal(item.slots,1)
      assert.equal(item.loss,3)
    }else assert.equal(item.section,'devices')
    const before=equipment(h),money=h.money
    buy(h,id)
    assert.equal(h.money,money-price)
    assert.equal(equipment(h).loss-before.loss,item.loss||0)
    assert.equal(agent(h).key,id)
    assert.equal(agent(h).device.quality,quality)
    assert.equal(agent(h).video,!devices[id].internal||id==='neuron')
    if(devices[id].internal)blocked(h,()=>changePurchase(h,'audio',-1))
    roundtrip(h)
  }
})

test('RED Agent bonuses replace one another and wearing Merlyn adds style independently',()=>{
  const h=hero(),base=search(h),outfit=style(h)
  buy(h,'agent','agent','audio','internalAgent','merlyn')
  assert.equal(search(h),base+2)
  assert.equal(style(h),outfit)
  h.agent.outfit=h.agent.watch=true
  assert.equal(style(h),outfit+3)
  buy(h,'moreAI')
  assert.equal(search(h),base+3)
  h.agent.selected='internalAgent'
  assert.equal(search(h),base+2)
  assert.equal(agent(h).video,false)
  buy(h,'eye.eyeL','chyron.eyeL')
  assert.equal(agent(h).video,true)
  assert.equal(move(h,'moreAI'),'')
  assert.equal(search(h),base+3)
  h.agent.selected='agent'
  assert.equal(search(h),base+2)
  refund(h,'merlyn')
  assert.equal(h.agent.watch,false)
  assert.equal(style(h),outfit+2)
  roundtrip(h)
})

test('RED Watch-Man follows the active arm, worn glove or chair without losing its applications',()=>{
  const h=hero('glove.armL','glovePart.watchMan-armL','spider','spiderPart.watchMan')
  assert.equal(agent(h).key,undefined)
  blocked(h,()=>changePurchase(h,'moreAI',1))
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(agent(h).key,'watchMan')
  assert.equal(agent(h).video,true)
  buy(h,'moreAI')
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(agent(h).search,0)
  assert.equal(h.agent.apps.moreAI,'watchMan')
  roundtrip(h)
  assert.equal(toggleChair(h,'spider'),'')
  assert.equal(agent(h).search,3)
  assert.equal(toggleChair(h,'spider'),'')
  refund(h,'glovePart.watchMan-armL')
  buy(h,'arm.armL','watchMan.armL')
  assert.equal(agent(h).search,3)
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(agent(h).search,0)
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(agent(h).search,3)
  roundtrip(h)
})

test('RED Smart Ears support internal Agents without humanity loss and smart lenses provide video',()=>{
  const h=hero('smartEars','earsPart.drake','earsPart.neuron')
  assert.equal(equipment(h).loss,0)
  assert.deepEqual(agent(h).available,['drake','neuron'])
  assert.equal(agent(h).video,false)
  blocked(h,()=>changePurchase(h,'earsPart.pir2',1))
  blocked(h,()=>changePurchase(h,'smartEars',-1))
  blocked(h,()=>changePurchase(h,'alarmBox',1))
  buy(h,'smartLens.eyeL','lensPart.chyron-eyeL','moreAI')
  assert.equal(agent(h).video,true)
  refund(h,'earsPart.drake')
  assert.equal(agent(h).key,'neuron')
  assert.equal(agent(h).video,true)
  assert.equal(agent(h).search,2)
  assert.equal(move(h,'moreAI'),'')
  assert.equal(agent(h).search,3)
  assert.equal(equipment(h).loss,0)
  roundtrip(h)
})

test('RED paid applications are single purchases with reversible costs and transfer only to compatible Agents',()=>{
  const h=hero('gradeA','doubleAgent','audio','drake')
  h.agent.selected='gradeA'
  const paid={sendMe:10,moreAI:100,inspirer:50,elfTracker:50,husTool:20,roach:20,alarmBox:50,
    palmScanner:20,retinaScanner:50,shiningFinger:50,bcGladiator:20,bcFortify:100,bcNcpd:500,bcMedScan:20,bcCity:100}
  assert.deepEqual(market.filter(row=>row.section==='apps').map(row=>row.id).sort(),Object.keys(paid).sort())
  const initial=h.money
  for(const [id,price] of Object.entries(paid)){
    const money=h.money
    buy(h,id)
    assert.equal(h.money,money-price)
    assert.equal(h.agent.apps[id],'gradeA')
    assert.equal(items.get(id).sources.interface,apps[id].page)
    blocked(h,()=>changePurchase(h,id,1))
  }
  for(const id of ['askSasha','babel','garden','zMail']){
    assert.equal(items.has(id),false)
    blocked(h,()=>move(h,id))
  }
  const money=h.money
  h.agent.armed=true
  h.agent.selected='drake'
  blocked(h,()=>move(h,'alarmBox'))
  assert.equal(move(h,'sendMe'),'')
  h.agent.selected='doubleAgent'
  assert.equal(move(h,'alarmBox'),'')
  assert.equal(h.agent.armed,false)
  assert.equal(h.money,money)
  roundtrip(h)
  h.agent.armed=true
  for(const id of Object.keys(paid))refund(h,id)
  assert.equal(h.money,initial)
  assert.equal(h.agent.paidMonth,0)
  assert.equal(h.agent.armed,false)
  assert.deepEqual(h.agent.apps,{})
  blocked(h,()=>move(h,'sendMe'))
  roundtrip(h)
})

test('RED removing the last Agent disables its bonuses and alarm but keeps the profile and paid licenses',()=>{
  const h=hero('gradePlus','gradePlus','alarmBox','moreAI')
  h.agent.selected='gradePlus'
  h.agent.profiles.gradePlus={name:'Мира',voice:'Низкий',traits:'Напоминает о встречах'}
  h.agent.outfit=h.agent.armed=true
  refund(h,'gradePlus')
  assert.equal(h.agent.armed,true)
  assert.equal(agent(h).search,3)
  refund(h,'gradePlus')
  assert.equal(h.agent.armed,false)
  assert.equal(h.agent.outfit,false)
  assert.equal(agent(h).style,0)
  assert.equal(agent(h).search,0)
  assert.deepEqual(agent(h).active,[])
  assert.throws(()=>readRed({...h,agent:{...h.agent,armed:true}}),/Агент/)
  blocked(h,()=>move(h,'moreAI'))
  roundtrip(h)
  buy(h,'agent')
  assert.equal(agent(h).key,'agent')
  assert.equal(agent(h).search,2)
  assert.equal(move(h,'moreAI'),'')
  assert.equal(agent(h).search,3)
  assert.equal(h.agent.profiles.gradePlus.name,'Мира')
  roundtrip(h)
})

test('RED Inspirer expires at the housing month boundary and transfer never renews it for free',()=>{
  const h=hero('agent','inspirer','gradePlus')
  const renew=()=>renewInspirer(h,agent(h))
  assert.equal(h.agent.paidMonth,1)
  blocked(h,renew)
  assert.equal(updateHousing(h,calculateRed(h),'next'),'')
  assert.deepEqual(agent(h).active,[])
  h.agent.selected='gradePlus'
  blocked(h,renew)
  assert.equal(move(h,'inspirer'),'')
  assert.deepEqual(agent(h).active,[])
  h.money=49
  blocked(h,renew)
  h.money=50
  assert.equal(renew(),'')
  assert.equal(h.money,0)
  assert.equal(h.agent.paidMonth,2)
  assert.deepEqual(agent(h).active,['inspirer'])
  blocked(h,renew)
  roundtrip(h)
})

test('RED expired subscriptions and pending therapy rolls cannot be refunded and bought again for free',()=>{
  for(const pending of [false,true]){
    const h=hero('agent','inspirer')
    if(pending)h.agent.therapyRoll=8
    else assert.equal(updateHousing(h,calculateRed(h),'next'),'')
    const money=h.money
    refund(h,'inspirer')
    assert.equal(h.money,money)
    assert.equal(h.agent.paidMonth,0)
    assert.equal(h.agent.apps.inspirer,undefined)
    roundtrip(h)
    buy(h,'inspirer')
    assert.equal(h.money,money-50)
    assert.equal(h.agent.paidMonth,h.housing.month)
    roundtrip(h)
  }
})

test('RED Inspirer adjusts clinic limits for one course and clears only after successful therapy',()=>{
  const h=hero('agent','inspirer')
  const nights=value=>clinicNights({closest:()=>({querySelector:()=>({value:String(value)})})},h)
  for(const [roll,days] of [[0,7],[1,8],[9,8],[2,6],[10,6]]){
    h.agent.therapyRoll=roll
    assert.equal(courseDays(h),days)
    assert.equal(nights(days),days)
    for(const n of [days+1,-1,0.5])assert.ok(Number.isNaN(nights(n)))
  }
  roundtrip(h)
  h.loss=4
  assert.equal(restoreHumanity(h,equipment(h),4,h.money+1),0)
  assert.equal(courseDays(h),6)
  assert.equal(restoreHumanity(h,equipment(h),4),4)
  assert.equal(courseDays(h),7)
  h.agent.therapyRoll=3
  blocked(h,()=>treatAddiction(h,'boost',true))
  h.street.addicted.push('boost')
  assert.equal(treatAddiction(h,'boost',true),'')
  assert.equal(courseDays(h),7)
  roundtrip(h)
})

test('RED agentCheck applies tabletop difficulty, command time, tool and Interface rank by mode',()=>{
  const h=hero('deck.normal')
  h.role='netrunner'
  h.skills['Электроника/безопасность']=4
  const base=calculateRed(h).bases['Электроника/безопасность']
  const check=options=>agentCheck(calculateRed(h),{mode:'remote',visible:true,quality:1,task:0,
    whistle:h.net.loadout.some(row=>row.id==='whistle'),...options})
  assert.ok(check().error)
  assert.ok(check({mode:'direct',tool:true}).error)
  assert.deepEqual(check({mode:'direct'}),{base,dc:17,bonus:0,time:'1 мин 3 с'})
  buy(h,'agentTool')
  assert.equal(agent(h).key,undefined)
  assert.ok(check({visible:false}).error)
  assert.equal(check({intel:true}).base,base+2)
  const money=h.money
  assert.equal(changeProgram(h,'whistle'),'')
  assert.equal(h.money,money-100)
  for(const [quality,dc,direct,time] of [[0,17,15,'1 мин 3 с'],[1,21,17,'2 мин'],[2,24,21,'6 мин']]){
    const settings={quality,task:quality,intel:true}
    assert.deepEqual(check(settings),{base:base+6,bonus:4,dc,time})
    assert.deepEqual(check({...settings,mode:'direct'}),{base:base+2,bonus:0,dc:direct,time})
    assert.deepEqual(check({...settings,mode:'direct',tool:true}),{base:base+6,bonus:4,dc:direct,time})
  }
  assert.deepEqual(check({mode:'detect',dc:19,intel:true,tool:true}),{base,dc:19})
  for(const invalid of [{mode:'bad'},{mode:['remote'],visible:false},{mode:'detect',dc:0},
    {mode:'detect',dc:2.5},{task:3},{quality:'1'},{quality:-1}])
    assert.ok(check(invalid).error)
  roundtrip(h)
})

test('RED Agent import migrates older sheets and rejects malformed or contradictory state',()=>{
  const old=hero('agent')
  delete old.agent
  assert.deepEqual(readRed(old).agent,createRed().agent)
  const h=hero('agent','moreAI')
  const bad=[
    {selected:'toString'},{selected:['agent']},{profiles:{agent:[]}},{profiles:{bad:{}}},
    {profiles:{agent:{unknown:''}}},{profiles:{agent:{voice:5}}},{profiles:{agent:{name:'x'.repeat(61)}}},
    {apps:{}},{apps:{moreAI:'fake'}},{apps:{moreAI:'agent',babel:'agent'}},{apps:{moreAI:'agent',husTool:'agent'}},
    {outfit:1},{armed:true},{watch:true},{paidMonth:1},{paidMonth:-1},{therapyRoll:11},{therapyRoll:2.5},{usedInspirer:true}
  ]
  for(const raw of [null,undefined,[],...bad.map(change=>({...h.agent,...change}))])
    assert.throws(()=>readRed({...h,agent:raw}),/Агент/)
  assert.throws(()=>readRed({...h,kit:{...h.kit,moreAI:2}}),/Агент/)
  buy(h,'inspirer','alarmBox','audio','drake')
  for(const paidMonth of [0,2,1.5])assert.throws(()=>readRed({...h,agent:{...h.agent,paidMonth}}),/Агент/)
  h.agent.apps.alarmBox='drake'
  assert.throws(()=>readRed(h),/Агент/)
})

function command(h,value,face){
  const result={rolls:0}
  changeAgent(h,calculateRed(h),{dataset:{value}},{
    done:message=>{result.message=message},
    show:(title,body)=>{result.body=body},
    askDice:(label,[group],done)=>{
      result.rolls++
      assert.deepEqual(group,{count:1,sides:10})
      if(face)done(()=>face)
    }
  })
  return result
}

test('RED Agent saves a separate, escaped profile per model and keeps the selected Agent when buying another',()=>{
  const h=hero('merlyn','moreAI','agent')
  assert.equal(agent(h).key,'merlyn')
  const setName=value=>saveProfile(h,calculateRed(h),{dataset:{redAgentNote:'name'},value})
  setName('"<имя>"')
  for(const print of [true,false]){
    const view=agentView(h,calculateRed(h),print)
    assert.match(view,/&lt;имя&gt;/)
    assert.doesNotMatch(view,/<имя>/)
  }
  h.agent.selected='agent'
  setName('Саша')
  assert.equal(h.agent.profiles.merlyn.name,'"<имя>"')
  assert.equal(h.agent.profiles.agent.name,'Саша')
  roundtrip(h)
})

test('RED Inspirer cannot be refunded after a completed course, cancellation is free and the next roll is independent',()=>{
  const h=hero('agent','inspirer')
  const before=structuredClone(h)
  command(h,'therapy')
  assert.deepEqual(h,before)
  command(h,'therapy',3)
  assert.equal(courseDays(h),8)
  assert.equal(command(h,'therapy',4).rolls,0)
  h.loss=4
  assert.equal(restoreHumanity(h,equipment(h),4),4)
  assert.equal(courseDays(h),7)
  roundtrip(h)
  refund(h,'inspirer')
  assert.equal(h.money,before.money)
  buy(h,'inspirer')
  command(h,'therapy',4)
  assert.equal(courseDays(h),6)
  roundtrip(h)
})

test('RED HusTool pays only for completed jobs, reports trouble on a ten and respects the money limit',()=>{
  const h=hero('agent','husTool')
  const before=structuredClone(h)
  command(h,'job')
  assert.deepEqual(h,before)
  assert.match(command(h,'job',1).body,/сорвалось/)
  assert.equal(h.money,before.money)
  assert.doesNotMatch(command(h,'job',9).body,/417/)
  assert.match(command(h,'job',10).body,/417/)
  assert.equal(h.money,before.money+20)
  h.money=maxMoney-10
  command(h,'job',2)
  assert.equal(command(h,'job',2).rolls,0)
  assert.equal(h.money,maxMoney)
  blocked(h,()=>changePurchase(h,'agent',-1))
  roundtrip(h)
})
