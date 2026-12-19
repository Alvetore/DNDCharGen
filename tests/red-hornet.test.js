import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items} from '../red-market.js'
import {marketRows} from '../red-gear-views.js'
import {changePurchase} from '../red-gear.js'
import {takeDose,finishDose,treatAddiction,loadInjector,doseCount} from '../red-street.js'
import {streetView,changeStreet} from '../red-street-views.js'
import {initiative,roleCheck,toggleDrug} from '../red-abilities.js'
import {ability} from '../red-ability-views.js'
import {addInjury} from '../red-trauma.js'
import {recoverable,restoreHumanity} from '../red-therapy.js'

function hero(...keys){
  const h={...createRed(),money:50000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
function command(h,value,...faces){
  const messages=[]
  changeStreet(h,calculateRed(h),{dataset:{value}},{
    askDice:(title,[group],done)=>{
      if(faces.length<group.count)return
      done(n=>{assert.equal(n,group.sides);return faces.shift()},true)
    },
    done:msg=>messages.push(msg),show:(title,body)=>messages.push(body)
  })
  assert.equal(faces.length,0)
  return messages.at(-1)
}

test('Hornet market distinguishes four street drugs, three reagents, drone and implant options',()=>{
  const keys=['berserker','primeTime','sixgun','timeWarp']
  assert.deepEqual(marketRows(false,'street','','interface').filter(r=>r.choices[0].sources.interface<=122).map(r=>r.id),keys)
  for(const id of keys)assert.match(items.get(id).tip,/СЛ17/)
  for(const [key,price] of Object.entries({distillation:100,osmotic:50,delaying:50,
    suzumebachi:5000,autoInjector:100,'gasSprayer.armL':500})){
    assert.equal(items.get(key).price,price)
    assert.ok(items.get(key).sources.interface>=122)
  }
  const h=hero('autoInjector')
  assert.ok(changePurchase(h,'gasSprayer.armL',1))
  assert.equal(changePurchase(h,'arm.armL',1),'')
  assert.equal(changePurchase(h,'gasSprayer.armL',1),'')
  const gear=calculateRed(h).gear
  assert.equal(gear.used.armL,2)
  assert.equal(gear.used.internal,1)
  assert.equal(gear.loss,items.get('arm.armL').loss+10)
  assert.deepEqual(readRed(h),h)
})

test('Hornet Prime Time caps temporary loss, keeps HP and checks resistance after WILL returns to normal',()=>{
  const h=hero('primeTime','primeTime','primeTime')
  h.skills['Сопротивление пыткам/наркотикам']=4
  h.loss=54
  const before=structuredClone(h),hp=calculateRed(h).hp
  command(h,'take:primeTime')
  assert.deepEqual(h,before)
  assert.match(command(h,'take:primeTime',4,4,4,4),/ПЧ 6/)
  assert.match(command(h,'take:primeTime',1,1,1,1),/ПЧ 0/)
  const d=calculateRed(h)
  assert.equal(d.humanity,0)
  assert.equal(d.effective.ВОЛЯ,8)
  assert.equal(d.effective.КРУТ,8)
  assert.equal(d.hp,hp)
  assert.equal(recoverable(h,d.gear),54)
  assert.match(streetView(h,d,true),/8 ч/)
  assert.deepEqual(readRed(h),h)
  const pending=structuredClone(h)
  command(h,'end:primeTime',10)
  assert.deepEqual(h,pending)
  assert.match(command(h,'end:primeTime',7),/Провал/)
  assert.equal(h.street.loss,2)
  assert.equal(calculateRed(h).humanity,4)
  assert.equal(calculateRed(h).effective.КРУТ,4)
  command(h,'take:primeTime',1,1,1,1)
  assert.equal(calculateRed(h).effective.КРУТ,8)
  assert.equal(finishDose(h,'primeTime',18),false)
  assert.equal(calculateRed(h).effective.КРУТ,4)
  assert.deepEqual(readRed(h),h)
})

test('Hornet Berserker protects against critical bonus damage, halves wound penalties and penalizes death saves',()=>{
  const h=hero('berserker','berserker','blackLace')
  const hp=calculateRed(h).hp
  h.damage=hp-5
  assert.equal(takeDose(h,'berserker'),'')
  assert.equal(calculateRed(h).woundPenalty,1)
  assert.equal(addInjury(h,calculateRed(h),'body.2'),'')
  assert.equal(h.damage,hp-5)
  assert.equal(h.trauma.wounds['body.2'],false)
  assert.equal(takeDose(h,'blackLace',6),'')
  assert.equal(calculateRed(h).woundPenalty,0)
  h.damage=hp
  assert.equal(calculateRed(h).woundPenalty,2)
  assert.equal(calculateRed(h).effective.СКО,h.stats.СКО-3)
  const death=calculateRed(h).trauma.death
  assert.equal(finishDose(h,'berserker',17),true)
  assert.equal(calculateRed(h).trauma.death,death+1)
  assert.equal(h.street.loss,2)
  assert.equal(restoreHumanity(h,calculateRed(h).gear,4),2)
  assert.equal(h.street.temp,6)
  assert.equal(treatAddiction(h,'berserker',true),'')
  assert.equal(calculateRed(h).trauma.death,death)
  assert.equal(takeDose(h,'berserker'),'')
  assert.equal(finishDose(h,'berserker',24),true)
  assert.equal(h.street.loss,2)
  assert.deepEqual(readRed(h),h)
})

test('Hornet Sixgun and Time Warp distinguish network reaction, movement, reflexes and initiative',()=>{
  const h=hero('sixgun','sixgun','timeWarp','timeWarp','timeWarp','link','kerenzikov')
  h.stats.СКО=h.stats.РЕФ=2
  assert.equal(takeDose(h,'sixgun'),'')
  assert.equal(takeDose(h,'timeWarp'),'')
  assert.equal(takeDose(h,'timeWarp'),'')
  const d=calculateRed(h)
  assert.equal(d.effective.СКО,1)
  assert.equal(d.effective.РЕФ,1)
  assert.equal(d.street.netSpeed,2)
  assert.equal(initiative(d),6)
  assert.match(streetView(h,d,true),/2 мин/)
  assert.equal(finishDose(h,'sixgun',17),true)
  assert.equal(finishDose(h,'timeWarp',17),true)
  assert.equal(initiative(calculateRed(h)),2)
  assert.equal(calculateRed(h).street.netSpeed,-2)
  assert.equal(takeDose(h,'sixgun'),'')
  assert.equal(takeDose(h,'timeWarp'),'')
  assert.equal(calculateRed(h).street.netSpeed,2)
  assert.equal(initiative(calculateRed(h)),6)
  assert.deepEqual(readRed(h),h)
})

test('Hornet Medtech learns two additional recipes with standard ranks, checks and surgery options',()=>{
  const h=hero()
  h.role='medtech'
  h.training.medtech={surgery:2,pharma:2}
  for(const id of ['sedative','veritas'])assert.equal(toggleDrug(h,id),'')
  assert.ok(toggleDrug(h,'stim'))
  const d=calculateRed(h)
  assert.equal(roleCheck(h,d,'surgerySedated').base,roleCheck(h,d,'surgery').base+2)
  for(const id of h.recipes)assert.equal(roleCheck(h,d,'synthesis',id).dc,13)
  assert.match(ability(h,d,'play'),/surgerySedated/)
  const paper=ability(h,d,'print')
  assert.match(paper,/Седатив/)
  assert.match(paper,/Веритас/)
  assert.doesNotMatch(paper,/<button|<input|undefined|NaN/)
  assert.deepEqual(readRed(h),h)
})

test('Hornet imported temporary losses are bounded and port confirmation is required in a converted body',()=>{
  const h=hero('primeTime','berserker')
  const old=structuredClone(h)
  delete old.street.primeTemp
  delete old.street.injectors
  assert.deepEqual(readRed(old),h)
  assert.equal(takeDose(h,'primeTime',9,{humanity:60}),'')
  for(const patch of [{primeTemp:25},{primeTemp:-1},{primeTemp:undefined},{loss:1}]){
    assert.throws(()=>readRed({...h,street:{...h.street,...patch}}),/Cyberpunk RED/)
  }
  h.fbc={model:'alpha'}
  const before=structuredClone(h)
  assert.match(takeDose(h,'berserker'),/порт/)
  assert.deepEqual(h,before)
  assert.match(streetView(h,{},false),/data-red-port/)
  assert.equal(takeDose(h,'berserker',0,{port:true}),'')
})

test('Hornet auto-injectors reserve individual doses and keep monitor, stock and trigger consistent',()=>{
  const h=hero('autoInjector','autoInjector','primeTime','timeWarp')
  assert.ok(loadInjector(h,'primeTime','critical'))
  assert.equal(changePurchase(h,'monitor',1),'')
  assert.equal(loadInjector(h,'primeTime','critical'),'')
  assert.ok(loadInjector(h,'primeTime','manual'))
  assert.equal(loadInjector(h,'timeWarp','manual'),'')
  assert.ok(changePurchase(h,'monitor',-1))
  assert.ok(changePurchase(h,'autoInjector',-1))
  assert.ok(changePurchase(h,'timeWarp',-1))
  assert.ok(takeDose(h,'timeWarp'))
  const loaded=structuredClone(h)
  command(h,'inject:primeTime:0')
  assert.deepEqual(h,loaded)
  assert.deepEqual(readRed(h),loaded)
  const paper=streetView(h,calculateRed(h),true)
  assert.match(paper,/АвтоИнъектор 1 · Критическая травма/)
  assert.doesNotMatch(paper,/<button|<input|<select|undefined|NaN/)
  for(const injectors of [null,[null],[{id:'boost',trigger:'manual'}],[{id:'timeWarp',trigger:'invalid'}],
    [h.street.injectors[0],h.street.injectors[0]]]){
    assert.throws(()=>readRed({...h,street:{...h.street,injectors}}),/Cyberpunk RED/)
  }
  command(h,'inject:primeTime:0',2,3,4,5)
  assert.equal(h.street.primeTemp,14)
  assert.equal(h.street.spent.primeTime,1)
  assert.equal(changePurchase(h,'monitor',-1),'')
  assert.equal(changePurchase(h,'autoInjector',-1),'')
  assert.equal(doseCount(h.street,h.kit,'timeWarp'),0)
  command(h,'eject:timeWarp:0')
  assert.equal(doseCount(h.street,h.kit,'timeWarp'),1)
  assert.equal(changePurchase(h,'autoInjector',-1),'')
  assert.deepEqual(readRed(h),h)
})
