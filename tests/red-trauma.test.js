import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {attackBase} from '../red-abilities.js'
import {changePurchase,takeHit} from '../red-gear.js'
import {readTrauma,injuries,addInjury,treatInjury,traumaEffects,deathSave,endDay,stabilize,stabilizationDC,syncTrauma} from '../red-trauma.js'
import {targetTrauma,traumaView,changeTrauma} from '../red-trauma-views.js'

function add(h,key,apply=true){
  assert.equal(addInjury(h,calculateRed(h),key,apply),'')
}
function command(h,value,rolls=[],fields={}){
  const messages=[],dialogs=[]
  const el={dataset:{value},closest:()=>({querySelector:selector=>fields[selector.split('"')[1]]})}
  changeTrauma(h,calculateRed(h),el,{
    done:message=>messages.push(message),show:(title,html)=>dialogs.push([title,html]),
    askDice:(label,[g],done)=>{
      const faces=rolls.shift()
      assert.equal(faces.length,g.count)
      done(n=>{assert.equal(n,g.sides);return faces.shift()},[faces])
      assert.equal(faces.length,0)
    }
  })
  assert.equal(rolls.length,0)
  return {messages,dialogs}
}
test('RED distinct zone injuries inflict five direct HP once, even through armor, and can be recorded without damage',()=>{
  const h=createRed()
  assert.equal(changePurchase(h,'lightJack.head',1),'')
  assert.equal(takeHit(h,'head',10,'normal').damage,0)
  add(h,'head.7')
  assert.equal(h.damage,5)
  assert.equal(h.wear.head,0)
  assert.ok(addInjury(h,calculateRed(h),'head.7'))
  assert.equal(h.damage,5)
  add(h,'body.7',false)
  assert.equal(h.damage,5)
  command(h,'walk')
  assert.equal(h.damage,15)
  assert.deepEqual(readRed(h),h)
})
test('RED trauma effects apply to attacks, actions, dodge, movement and aimed damage only while active',()=>{
  const h=createRed()
  for(const key of ['body.9','body.8','head.9','head.4','head.5'])add(h,key,false)
  let d=calculateRed(h)
  assert.equal(d.effective.СКО,2)
  assert.equal(d.penalty,2)
  assert.equal(attackBase(d,'Драка'),6)
  assert.equal(attackBase(d,'Луки и арбалеты'),2)
  assert.equal(d.trauma.death,2)
  assert.equal(takeHit(h,'head',3,'normal').damage,9)
  assert.equal(takeHit(h,'head',3,'direct').damage,3)
  for(const key of Object.keys(h.trauma.wounds))assert.equal(treatInjury(h,key,true),'')
  d=calculateRed(h)
  assert.equal(d.effective.СКО,6)
  assert.equal(d.trauma.death,0)
  assert.equal(d.penalty,0)
  assert.equal(attackBase(d,'Драка'),8)
  assert.equal(attackBase(d,'Луки и арбалеты'),6)
  assert.equal(takeHit(h,'head',3,'normal').damage,6)
  assert.deepEqual(readRed(h),h)
  assert.ok(addInjury(h,d,'body.8'))
  endDay(h,d,false)
  assert.equal(traumaEffects(h).death,2)
  assert.equal(h.trauma.wounds['head.5'],undefined)
  assert.equal(h.trauma.wounds['body.9'],undefined)
  add(h,'body.12',false)
  assert.equal(calculateRed(h).effective.СКО,1)
  assert.equal(traumaEffects(h).evade,false)
  assert.ok(treatInjury(h,'body.12',true))
  assert.equal(treatInjury(h,'body.12',false),'')
  assert.equal(traumaEffects(h).evade,true)
})
test('RED mortal hits queue zone rolls, saves require strict success and stabilization resets only temporary penalties',()=>{
  const h=createRed()
  h.damage=39
  takeHit(h,'body',1,'normal')
  assert.equal(h.trauma.pending.body,0)
  takeHit(h,'head',1,'normal')
  assert.equal(h.trauma.pending.head,1)
  assert.equal(h.trauma.penalty,1)
  takeHit(h,'body',1,'direct')
  assert.equal(h.trauma.penalty,1)
  add(h,'head.8')
  assert.equal(h.trauma.pending.head,0)
  assert.equal(h.damage,40)
  assert.deepEqual(deathSave(h,calculateRed(h),3),{penalty:2,failed:false})
  assert.deepEqual(deathSave(h,calculateRed(h),3),{penalty:3,failed:true})
  assert.equal(deathSave(h,calculateRed(h),1),undefined)
  assert.deepEqual(readRed(h),h)
  command(h,'undo')
  assert.equal(h.trauma.penalty,2)
  const d=calculateRed(h)
  assert.equal(stabilizationDC(d),15)
  stabilize(h,d)
  assert.equal(calculateRed(h).current,1)
  assert.equal(traumaEffects(h).death,1)
  assert.equal(stabilizationDC(calculateRed(h)),13)
  assert.equal(endDay(h,calculateRed(h),true),6)
  assert.equal(calculateRed(h).current,7)
  assert.equal(endDay(h,calculateRed(h),false),0)
  assert.equal(endDay(h,calculateRed(h),true),0)
  assert.deepEqual(deathSave({...h,trauma:readTrauma()},{current:0,effective:{ТЕЛО:14}},10),{penalty:0,failed:true})
})
test('RED import reconciles transient death and stabilization states without healing injuries',()=>{
  const h=createRed()
  add(h,'body.2',false)
  add(h,'head.4',false)
  assert.equal(treatInjury(h,'head.4',true),'')
  h.damage=40
  takeHit(h,'body',1,'normal')
  deathSave(h,calculateRed(h),10)
  assert.deepEqual(readRed(h),h)
  const recovered=readRed({...h,damage:39})
  assert.equal(recovered.trauma.failed,false)
  assert.equal(recovered.trauma.penalty,0)
  assert.equal(recovered.trauma.pending.body,1)
  assert.equal(calculateRed(recovered).trauma.death,1)
  assert.deepEqual(recovered.trauma.wounds,{'body.2':false,'head.4':true})
  assert.equal(h.trauma.failed,true)
  stabilize(recovered,calculateRed(recovered))
  assert.deepEqual(readRed(recovered),recovered)
  assert.equal(readRed({...recovered,damage:0}).trauma.stable,false)
  assert.equal(readRed({...recovered,damage:40}).trauma.stable,false)
  assert.throws(()=>readRed({...recovered,damage:41}),/Cyberpunk RED/)
})
test('RED changing BODY and manual damage reconcile the same wound state as buying and removing implants',()=>{
  const h=createRed()
  add(h,'body.2',false)
  h.damage=40
  deathSave(h,calculateRed(h),1)
  assert.equal(calculateRed(h).trauma.death,2)
  h.stats.ТЕЛО=8
  assert.equal(syncTrauma(h,calculateRed(h).hp),true)
  assert.equal(calculateRed(h).trauma.death,1)
  stabilize(h,calculateRed(h))
  assert.equal(h.trauma.stable,true)
  h.stats.ТЕЛО=6
  syncTrauma(h,calculateRed(h).hp)
  assert.equal(h.trauma.stable,false)
  deathSave(h,calculateRed(h),10)
  assert.equal(h.trauma.failed,true)
  assert.equal(changePurchase(h,'muscle',1),'')
  assert.equal(calculateRed(h).current,5)
  assert.equal(h.trauma.failed,false)
  assert.equal(calculateRed(h).trauma.death,1)
  stabilize(h,calculateRed(h))
  assert.equal(changePurchase(h,'muscle',-1),'')
  assert.equal(calculateRed(h).current,0)
  assert.equal(h.trauma.stable,false)
  deathSave(h,calculateRed(h),10)
  h.damage=35
  syncTrauma(h,40)
  assert.equal(h.trauma.failed,false)
  assert.equal(h.trauma.penalty,0)
  stabilize(h,calculateRed(h))
  h.damage=0
  syncTrauma(h,40)
  assert.equal(h.trauma.stable,false)
  assert.equal(calculateRed(h).trauma.death,1)
  assert.deepEqual(readRed(h),h)
})
test('RED injury roll retries duplicates, target results and print leave the hero unchanged',()=>{
  const h=createRed()
  add(h,'body.5')
  command(h,'roll:body',[[2,3],[6,5]])
  assert.equal(h.trauma.wounds['body.11'],false)
  assert.equal(h.damage,10)
  const snapshot=structuredClone(h)
  const {dialogs}=command(h,'target:head',[[6,6]])
  assert.match(dialogs[0][1],/Потеря уха/)
  assert.match(targetTrauma(),/target:body/)
  const html=traumaView(h,calculateRed(h),true)
  assert.match(html,/Перелом рёбер/)
  assert.doesNotMatch(html,/<button|<select|<input|undefined|NaN/)
  assert.deepEqual(h,snapshot)
})
test('RED first aid checks use actual d10 faces and strict DV, including critical second rolls',()=>{
  const h=createRed(),fields={aid:{value:'Первая помощь'}}
  add(h,'body.7')
  command(h,'quick:body.7',[[5]],fields)
  assert.equal(h.trauma.wounds['body.7'],false)
  command(h,'quick:body.7',[[10],[7]],fields)
  assert.equal(h.trauma.wounds['body.7'],undefined)
  command(h,'aid',[[1],[1]],fields)
  assert.equal(h.trauma.stable,false)
  command(h,'aid',[[6]],fields)
  assert.equal(h.trauma.stable,true)
  command(h,'rest')
  assert.equal(h.damage,0)
  assert.equal(h.trauma.stable,false)
})
test('RED all 22 injuries are valid, invalid patch flags and malformed saves cannot enter the sheet',()=>{
  const h=createRed()
  h.injuries='Старая запись'
  const {trauma,...legacy}=h
  assert.deepEqual(readRed(legacy),h)
  assert.deepEqual(traumaEffects(legacy),traumaEffects(h))
  for(const zone of ['head','body'])for(let i=2;i<=12;i++){
    const row=injuries.get(zone+'.'+i)
    assert.ok(row.name&&row.effect)
    assert.ok(row.cure||row.aid)
    add(h,row.key,false)
  }
  assert.deepEqual(readRed(h),h)
  assert.doesNotMatch(traumaView(h,calculateRed(h)),/undefined|NaN/)
  command(h,'roll:head')
  for(const raw of [null,[],{}, {...trauma,penalty:-1},{...trauma,pending:[]},{...trauma,stable:1},
    {...trauma,wounds:{'body.1':false}},{...trauma,wounds:{'head.7':true}},{...trauma,wounds:{'body.2':true}},
    {...trauma,wounds:JSON.parse('{"__proto__":false}')}]){
    assert.throws(()=>readRed({...h,trauma:raw}),/Cyberpunk RED/)
  }
})
