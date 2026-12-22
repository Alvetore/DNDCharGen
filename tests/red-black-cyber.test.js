import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {items,market} from '../red-market.js'
import {blackCyberLore} from '../red-black-cyber.js'
import {equipment,changePurchase,toggleFrame,toggleGlove,repairArmor} from '../red-gear.js'
import {zoneInfo} from '../red-cyber-map.js'
import {info,marketRows,loadout,installedZone,blackCyberAction} from '../red-gear-views.js'
import {sheetHit} from '../red-sheet.js'
import {combatWeapon,planShot,consumeShot,matchesAmmo,aimBonus} from '../red-ammo.js'
import {compatibleMounts} from '../red-mounts.js'
import {freePlugs} from '../red-exotics.js'
import {deckInfo} from '../red-net-data.js'
import {startMission,missionPurchase,finishMission} from '../red-missions.js'
import {pdfGear} from '../red-pdf-gear.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:50000}
  buy(h,...keys)
  return h
}
function blocked(h,key,delta=1){
  const before=structuredClone(h)
  assert.ok(items.has(key),key)
  assert.ok(changePurchase(h,key,delta),key)
  assert.deepEqual(h,before)
}
function print(h){
  const values={},extra=[]
  pdfGear(h,calculateRed(h),values,extra)
  return {values,text:[...Object.values(values),...extra].join('\n')}
}

test('RED Чёрный хром — киберпальцы, источники и округление ПЧ',()=>{
  const rows=marketRows(true,'finger','','black')
  assert.equal(rows.length,15)
  assert.equal(new Set(rows.map(r=>r.id)).size,15)
  for(const {choices} of rows){
    assert.equal(choices.length,4)
    for(const item of choices){
      assert.equal(item.sources.interface,419)
      assert.ok(item.sources.black>=24&&item.sources.black<=26)
      assert.ok(item.stand&&item.alias&&blackCyberLore[item.id],item.key)
      if(item.loss===2)assert.match(info(item),/округлением вниз/)
    }
  }
  const listings=market.filter(row=>Object.hasOwn(blackCyberLore,row.id))
  assert.equal(listings.length,Object.keys(blackCyberLore).length)
  for(const {choices} of listings)for(const item of choices){
    assert.ok(item.sources.black&&item.tip&&item.stand&&item.alias,item.key)
    assert.equal(items.get(item.key),item)
    if(item.protects)assert.ok(items.has(item.protects),item.key)
  }
})

test('RED Чёрный хром — кисть в живой руке, независимые места и единая ПЧ за ножницы',()=>{
  const h=hero()
  blocked(h,'fingerPen.armL')
  blocked(h,'enthusiastHand.armL')
  buy(h,'modularHand.armL','fingerSnips.armL','fingerPen.armL','fingerPick.armL','fingerMic.armL')
  blocked(h,'fingerPaint.armL')
  blocked(h,'fingerPen.armR')
  blocked(h,'modularHand.armL',-1)
  blocked(h,'hand.armL')
  blocked(h,'grip.armL')
  const g=equipment(h)
  assert.equal(g.used.armL,1)
  assert.equal(g.used['finger.armL'],5)
  assert.equal(g.loss,10)
  assert.equal(g.limitLoss,8)
  assert.equal(g.cashCost,500)
  assert.ok(zoneInfo(g,'armL').names.includes('Киберпальцы · 5/5'))
  assert.match(print(h).text,/пальцы 5\/5/)
  assert.deepEqual(readRed(h),h)
  assert.throws(()=>readRed({...h,kit:{...h.kit,'fingerPen.armL':2}}),/Cyberpunk RED/)
})

test('RED Чёрный хром — Enthusiast, экран конкретного боргирования, крепления и предел бонуса',()=>{
  const h=hero('neoArm.armL','enthusiastHand.armL','extraJoint.armL')
  blocked(h,'arm.armL')
  blocked(h,'modularHand.armL')
  blocked(h,'extraJoint.armL')
  blocked(h,'borgShield.enthusiastHand.armR')
  buy(h,'borgShield.enthusiastHand.armL')
  blocked(h,'borgShield.enthusiastHand.armL')
  blocked(h,'enthusiastHand.armL',-1)
  assert.equal(equipment(h).limitLoss,12)
  for(let i=0;i<8;i++)buy(h,'fingerLaser.armL')
  blocked(h,'fingerLaser.armL')
  buy(h,'arm.armR','leg.legL','leg.legR','shoulder','arm.arm3')
  for(const part of ['armR','legL','legR','arm3'])buy(h,'extraJoint.'+part)
  const g=equipment(h)
  assert.equal(g.count.arm,3)
  assert.equal(g.bonuses.Акробатика,8)
  assert.equal(g.used.armL,3)
  assert.equal(g.capacity.armL,3)
  assert.equal(g.capacity['finger.armL'],8)
  assert.deepEqual(readRed(h),h)
})

test('RED Чёрный хром — бюджетные основы, несъёмный Хирон и требования к Биомонитору',()=>{
  const h=hero('budgetAudio','stress','sponsoredEye.eyeR','target.eyeR','micro.eyeR')
  blocked(h,'audio')
  blocked(h,'audioMusic')
  blocked(h,'eye.eyeR')
  blocked(h,'color.eyeR')
  blocked(h,'healthTracker')
  blocked(h,'budgetSocket')
  buy(h,'link','budgetSocket','memoryBooster','monitor','healthTracker','internalShield')
  blocked(h,'memoryBooster')
  blocked(h,'monitor',-1)
  blocked(h,'budgetSocket',-1)
  assert.equal(equipment(h).count.chyron,1)
  assert.equal(equipment(h).capacity.chip,1)
  assert.equal(equipment(h).bonuses.Концентрация,undefined)
  const {values,text}=print(h)
  assert.equal(values['Флажок 15'],true)
  assert.equal(values['Флажок 14'],true)
  assert.match(text,/Хирон/)
  assert.deepEqual(readRed(h),h)
})

test('RED Чёрный хром — Xtra-Dex и модули внешней кисти не забирают ПЧ и не смешиваются с пальцами руки',()=>{
  const h=hero('link','plugs','modularHand.armL','fingerPistol.armL','xtraDex.armL')
  const loss=equipment(h).loss
  for(let i=0;i<5;i++)buy(h,'gloveFinger.fingerDart-armL')
  blocked(h,'gloveFinger.fingerPen-armL')
  blocked(h,'xtraDex.armL',-1)
  assert.ok(combatWeapon(h,'fingerPistol.armL'))
  assert.equal(combatWeapon(h,'gloveFinger.fingerDart-armL'),undefined)
  assert.equal(toggleGlove(h,'armL'),'')
  const dart=combatWeapon(h,'gloveFinger.fingerDart-armL')
  assert.equal(combatWeapon(h,'fingerPistol.armL'),undefined)
  assert.equal(matchesAmmo(dart,items.get('basic.arrow')),false)
  assert.equal(matchesAmmo(dart,items.get('sleep.arrow')),true)
  assert.equal(equipment(h).loss,loss)
  assert.equal(freePlugs(h.kit,h.gloves),0)
  buy(h,'glove.armR','glovePart.modularHand-armR','gloveFinger.fingerPick-armR')
  assert.equal(equipment(h).used['gloveFinger.armR'],1)
  blocked(h,'glovePart.modularHand-armR',-1)
  assert.deepEqual(readRed(h),h)
})

test('RED Чёрный хром — MechaMan, Смартлинк выкидного дробовика и дальность сеткомёта',()=>{
  const h=hero('arm.armL','popupShotgun.armL','arm.armR','popupNet.armR','replacementNet','smartLink.shotgun')
  const net=combatWeapon(h,'popupNet.armR')
  assert.ok(planShot(h,net,'single',3).error)
  const shot=planShot(h,net,'single',2)
  assert.equal(shot.dc,20)
  assert.equal(shot.skill,'Длинноствольное оружие')
  assert.equal(shot.round.id,'replacementNet')
  consumeShot(h,shot,5)
  assert.equal(h.ammo.spent.replacementNet,1)
  assert.deepEqual([...compatibleMounts(h)],['smartLink.shotgun'])
  h.mounts['popupShotgun.armL:1']=['smartLink']
  buy(h,'mechaGlove.armR','glovePart.knuckles-armR')
  blocked(h,'glovePart.knuckles-armR')
  assert.equal(toggleGlove(h,'armR'),'')
  const weapon=combatWeapon(h,'popupShotgun.armL')
  assert.equal(combatWeapon(h,'popupNet.armR'),undefined)
  assert.equal(aimBonus(h,weapon),0)
  buy(h,'link')
  assert.equal(aimBonus(h,weapon),1)
  assert.deepEqual(readRed(h),h)
  assert.throws(()=>readRed({...h,kit:{...h.kit,'scope.shotgun':1},mounts:{'popupShotgun.armL:1':['scope']}}),/Cyberpunk RED/)
})

test('RED Чёрный хром — внешние рамы, питание и встроенные клинки сохраняются на листе',()=>{
  const h=hero('link','plugs')
  const before=calculateRed(h)
  blocked(h,'exoFuma')
  buy(h,'plugs','exoFuma')
  blocked(h,'exoElephant')
  blocked(h,'plugs',-1)
  const active=calculateRed(h)
  assert.equal(active.hp,before.hp)
  assert.equal(active.gear.body,before.gear.body)
  assert.equal(active.effective.ТЕЛО,12)
  assert.equal(active.bases.Скрытность,before.bases.Скрытность+2)
  assert.equal(combatWeapon(h,'exoFuma:light').dice,1)
  assert.equal(combatWeapon(h,'exoFuma:great').dice,4)
  assert.match(loadout(h,active,false,'play'),/redBlackFrame/)
  assert.equal(toggleFrame(h),'')
  assert.equal(combatWeapon(h,'exoFuma:light'),undefined)
  assert.equal(calculateRed(h).effective.ТЕЛО,before.effective.ТЕЛО)
  assert.equal(calculateRed(h).bases.Скрытность,before.bases.Скрытность)
  assert.match(print(h).text,/выключен/)
  assert.deepEqual(readRed(h),h)
  assert.equal(changePurchase(h,'exoFuma',-1),'')
  assert.equal(h.frameOff,false)
  assert.throws(()=>readRed({...h,frameOff:true}),/Cyberpunk RED/)
  assert.equal(equipment(hero('exoElephant')).count.multitool,2)
  assert.equal(equipment(hero('link','plugs','plugs','exoVermilion')).count.skate,1)
})

test('RED Чёрный хром — внутренняя рама поднимает ПЗ и спасбросок, не складывается с Сигмой',()=>{
  const h=hero('muscle')
  blocked(h,'endoSwat')
  buy(h,'muscle')
  const before=calculateRed(h)
  buy(h,'endoSwat')
  blocked(h,'sigma')
  blocked(h,'endoVermilion')
  blocked(h,'muscle',-1)
  const d=calculateRed(h)
  assert.equal(d.gear.body,12)
  assert.equal(d.hp,before.hp+5)
  assert.equal(d.gear.loss,before.gear.loss+14)
  assert.equal(d.gear.limitLoss,before.gear.limitLoss+4)
  assert.equal(d.gear.count.web,1)
  assert.equal(d.gear.count.climb,1)
  assert.deepEqual(readRed(h),h)
})

test('RED Чёрный хром — выданные на миссию модули читаются, выводятся на печать и возвращаются',()=>{
  const h=hero()
  assert.equal(startMission(h,{title:'Ночной рынок',tier:'easy',away:false,budget:10000,pay:500}),'')
  for(const key of ['neoArm.armL','enthusiastHand.armL','fingerLight.armL','exoElephant'])
    assert.equal(missionPurchase(h,key,1),'',key)
  assert.equal(toggleFrame(h),'')
  assert.deepEqual(readRed(h),h)
  assert.match(print(h).text,/Выдано на миссию · Киберпалец-Фонарь/)
  assert.equal(finishMission(h,500),'')
  assert.deepEqual(h.kit,{})
  assert.equal(h.frameOff,false)
  assert.deepEqual(readRed(h),h)
})

test('RED Чёрный хром — парный ремонт костюмов и открытое ношение гитары',()=>{
  for(const id of ['bcTactical','bcLotos','bcBunker']){
    const h=hero(id)
    h.wear.body=2
    h.wear.head=1
    repairArmor(h,'head')
    assert.equal(h.wear.body,1,id)
    assert.equal(h.wear.head,0,id)
  }
  const h=hero('tattoo','bcJacket','bcGuitar.case')
  assert.equal(equipment(h).bonuses['Гардероб и стиль'],undefined)
  buy(h,'bcGuitar.open')
  assert.equal(equipment(h).bonuses['Гардероб и стиль'],2)
})

test('RED Чёрный хром — Симулятор Памяти и вылет щепки при пробитии брони головы',()=>{
  const h=hero('link','budgetSocket','memoryBooster','kevlar.head')
  const d=calculateRed(h)
  const panel=installedZone(h,d,'zone:chip')
  assert.match(panel,/Запомнить · Концентрация \+2/)
  assert.match(panel,/Вылет щепки/)
  assert.equal(blackCyberAction(h,d,'memory',{rollRedCheck:x=>x.base}),d.bases.Концентрация+2)
  const blocked=sheetHit(h,d,'head',4,'normal')
  assert.doesNotMatch(blocked.message(calculateRed(h)),/разъёмах/)
  const hit=sheetHit(h,d,'head',8,'normal')
  assert.match(hit.message(calculateRed(h)),/бюджетных разъёмах/)
  const eject=face=>blackCyberAction(h,d,'eject',{
    askDice:(label,dice,done)=>{
      assert.deepEqual(dice,[{count:1,sides:10}])
      done(()=>face)
      return result
    },show:(title,text)=>{result=text}
  })
  let result
  assert.match(eject(1),/уничтожена/)
  assert.match(eject(2),/цела/)
  assert.equal(h.kit.memoryBooster,1)
  hit.undo()
  assert.equal(h.damage,0)
  assert.deepEqual(readRed(h),h)
})

test('RED Чёрный хром — доступные указки пересчитываются при смене перчатки и меняют длительность травмы',()=>{
  const h=hero('arm.armL','enthusiastHand.armL','glove.armL','modularHand.armR')
  for(let i=0;i<4;i++)buy(h,'fingerLaser.armL','fingerLaser.armR')
  const laser=()=>blackCyberAction(h,calculateRed(h),'laser',{show:(title,text)=>text})
  assert.match(laser(),/до лечения/)
  assert.match(installedZone(h,calculateRed(h),'zone:armR'),/Ослепить · указок 8/)
  assert.equal(toggleGlove(h,'armL'),'')
  assert.match(laser(),/на одну минуту/)
  assert.equal(changePurchase(h,'fingerLaser.armR',-1),'')
  assert.equal(laser(),undefined)
  assert.match(installedZone(h,calculateRed(h),'zone:armR'),/доступно 3/)
})

test('RED Чёрный хром — встроенное оружие руки из Нео-Советов получает штраф только при ТЕЛО ниже 8',()=>{
  const h=hero('neoArm.armL','popupShotgun.armL')
  assert.equal(combatWeapon(h,'popupShotgun.armL').bonus,-1)
  assert.match(print(h).text,/атака −1/)
  buy(h,'muscle')
  assert.equal(combatWeapon(h,'popupShotgun.armL').bonus||0,0)
  assert.doesNotMatch(print(h).text,/атака −1/)
})

test('RED Чёрный хром — тактическая броня принимает две опции очков по цене одного глаза, без ПЧ',()=>{
  const h=hero('smartGlasses')
  blocked(h,'bcTacticalPart.image')
  blocked(hero('bcHelmet'),'bcTacticalPart.image')
  const parts=marketRows(false,'electronics','','black').find(row=>row.id==='bcTacticalPart').choices
  for(const item of parts){
    assert.equal(item.device,'bcTactical')
    assert.equal(item.cyber,false)
    assert.deepEqual(item.sources,items.get('bcTactical').sources)
    assert.equal(item.stand,'F3')
    assert.ok(item.slots<=2)
  }
  assert.ok(!items.has('bcTacticalPart.dart'))
  assert.ok(!items.has('bcTacticalPart.chipCache'))
  assert.ok(!items.has('lensPart.image-eyeL'))
  buy(h,'bcTactical')
  const before=calculateRed(h)
  buy(h,'bcTacticalPart.image','bcTacticalPart.virtuality')
  const after=calculateRed(h)
  assert.equal(after.gear.cashCost-before.gear.cashCost,600)
  assert.equal(after.humanity,before.humanity)
  assert.equal(after.gear.limitLoss,before.gear.limitLoss)
  assert.equal(after.bases['Чтение по губам'],before.bases['Чтение по губам']+2)
  assert.equal(after.bases['Скрытие/обнаружение объекта'],before.bases['Скрытие/обнаружение объекта']+2)
  assert.equal(deckInfo(h.net,h.kit).virtual,true)
  blocked(h,'bcTacticalPart.chyron')
  blocked(h,'bcTactical',-1)
  assert.deepEqual(readRed(h),h)
  assert.throws(()=>readRed({...h,kit:{...h.kit,'bcTacticalPart.dazzle':1}}),/Cyberpunk RED/)
  assert.equal(changePurchase(h,'bcTacticalPart.virtuality',-1),'')
  assert.equal(deckInfo(h.net,h.kit).virtual,false)
  assert.equal(changePurchase(h,'bcTacticalPart.image',-1),'')
  assert.equal(changePurchase(h,'bcTactical',-1),'')
})

test('RED Чёрный хром — ПНВ занимает оба слота очков, прицельный модуль и телеоптика работают раздельно',()=>{
  const h=hero('bcTactical','bcTacticalPart.night')
  assert.equal(equipment(h).cashCost,1500)
  assert.equal(equipment(h).count.night,1)
  blocked(h,'bcTacticalPart.color')
  assert.equal(changePurchase(h,'bcTacticalPart.night',-1),'')
  buy(h,'bcTacticalPart.tele','heavyPistol.normal','smart.heavy')
  const shot=band=>planShot(h,combatWeapon(h,'heavyPistol.normal'),'single',band,undefined,true,{zone:'head',sp:7})
  assert.match(shot(4).error,/прицельный модуль/)
  buy(h,'bcTacticalPart.target')
  assert.equal(shot(3).bonus,1)
  assert.equal(shot(4).bonus,2)
  buy(h,'eye.eyeL','target.eyeL','tele.eyeL')
  assert.equal(shot(4).bonus,2)
  assert.deepEqual(readRed(h),h)
})
