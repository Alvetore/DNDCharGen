import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items,market,kitItem} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {sheet} from '../red-views.js'
import {changeMount,mountOptions} from '../red-mounts.js'
import {mountView,changeMountRoll} from '../red-mount-views.js'
import {combatWeapon,magazine,stock,planShot,consumeShot,reload,shotOutcome,recoverArrows,rangesFor,selectGun} from '../red-ammo.js'
import {shotResult,weaponControls,rollDamage,readShotOptions,supplyInfo} from '../red-ammo-views.js'
import {doseCount} from '../red-street.js'
import {buyAcpa,pilotAcpa} from '../red-acpa.js'
import {changeTrauma} from '../red-trauma-views.js'
import {startMission,missionPurchase,finishMission} from '../red-missions.js'

function buy(...keys){
  const h={...createRed(),money:500000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const gun=combatWeapon
const mag=(h,key)=>magazine(h,gun(h,key))
const controls=(h,key)=>weaponControls(h,calculateRed(h),gun(h,key),h.kit[key])
const load=(h,key,id)=>assert.equal(reload(h,gun(h,key),id),'',id)
const plan=(h,key,...args)=>planShot(h,gun(h,key),...args)
function fire(h,key,...args){
  const shot=plan(h,key,...args)
  assert.equal(shot.error,undefined,key+' '+shot.error)
  assert.equal(consumeShot(h,shot),undefined)
  return shot
}
function target(key,id,n=1){
  const parent={querySelector:q=>q==='[data-red-mount]'?{value:id}:null}
  return {dataset:{value:key+':'+n},closest:()=>parent}
}
const attach=(h,key,id,n)=>changeMount(h,target(key,id,n),kitItem)
const remove=(h,key,id,n=1)=>changeMount(h,{dataset:{value:key+':'+n+':'+id}},kitItem)
function damage(h,key,round,faces,extra={}){
  let html
  const dice=(_,groups,done)=>{
    assert.deepEqual(groups,[{count:faces.length,sides:6}])
    let i=0
    done(()=>faces[i++])
  }
  rollDamage(calculateRed(h),gun(h,key),{dataset:{round,...extra}},dice,(_,body)=>{html=body})
  return html
}

test('RED Solo of Fortune has 13 weapons, 9 round types and 8 attachment families with printable source pages',()=>{
  const section=market.filter(r=>r.section==='soloWeapon')
  const all=section.flatMap(row=>row.choices)
  assert.equal(section.filter(r=>r.choices[0].skill).length,13)
  assert.equal(section.filter(r=>r.choices[0].pack).length,9)
  assert.equal(section.filter(r=>r.choices[0].mount).length,8)
  assert.equal(all.length,117)
  const h=buy(...all.map(it=>it.key))
  for(const item of all){
    assert.ok(item.price>0&&item.tip&&item.sources.interface>=192&&item.sources.interface<=208,item.key)
    if(item.skill){
      assert.equal(item.factoryMag,mag(h,item.key).limit)
      const {used,limit}=mountOptions(h,item,item.key+':1')
      assert.equal(limit-used,item.freeSlots)
    }
  }
  for(const print of [false,true]){
    const html=sheet(h,calculateRed(h),print)
    for(const row of section)assert.ok(html.includes(row.name),row.name)
    assert.doesNotMatch(html,/undefined|NaN/)
    if(print)assert.doesNotMatch(html,/<input|<button|<select/)
  }
  roundtrip(h)
})

test('RED machine guns enforce distinct skills, costs, multipliers, positions, suppressive fire and damage dice',()=>{
  for(const [key,limit,dice,dc,max,cost] of [
    ['victoria',100,0,18,5,20],['midnightHB',60,5,18,5,10],['mk27',80,4,18,4,10],
    ['bmg500',500,5,17,5,10],['helixCitrus',40,0,17,5,10],['scatterRatter',56,4,20,5,10]
  ]){
    const h=buy(key,...Array(4).fill('basic.rifle'))
    assert.equal(mag(h,key).limit,limit)
    assert.match(plan(h,key,'auto',2).error,/ТЕЛО/)
    const single=plan(h,key,'single',1,undefined,true)
    if(!dice)assert.ok(single.error)
    else{
      assert.equal(single.skill,'Тяжёлое оружие')
      assert.equal(shotOutcome(single,40).dice,dice)
    }
    const shot=fire(h,key,'auto',2,undefined,true)
    assert.equal(shot.dc,dc)
    assert.equal(shot.skill,'Автоогонь')
    assert.equal(shot.cost,cost)
    assert.equal(stock(h,'basic.rifle').spent,cost)
    assert.equal(shotOutcome(shot,40).multiplier,max)
    assert.equal(shotOutcome(shot,40).dice,2)
    assert.ok(plan(h,key,'auto',5,undefined,true).error)
    if(key==='helixCitrus'){
      assert.ok(plan(h,key,'suppress',0,undefined,true).error)
      assert.doesNotMatch(controls(h,key),/data-mode="suppress"/)
    }else{
      assert.match(controls(h,key),/data-mode="suppress"/)
      assert.equal(fire(h,key,'suppress',0,undefined,true).cost,cost)
    }
    roundtrip(h)
  }
})

test('RED new pistols, SMGs, rifles and launchers can use their printed range and factory options independently',()=>{
  const h=buy('bigBoomer','takanami','mountainGoat','dawnmaker','highland','miniC9',
    'basic.veryHeavy','basic.heavy','basic.rifle','link','plugs')
  assert.equal(mag(h,'bigBoomer').limit,28)
  assert.equal(plan(h,'bigBoomer','single',0).dc,12)
  assert.equal(shotOutcome(fire(h,'bigBoomer','auto',0),40).multiplier,4)
  assert.equal(plan(h,'takanami','single',3).dc,21)
  assert.equal(mag(h,'takanami').limit,50)
  assert.equal(shotOutcome(fire(h,'takanami','auto',0),40).multiplier,4)
  const goat=plan(h,'mountainGoat','single',4)
  assert.equal(goat.bonus,2)
  assert.equal(goat.dc,14)
  const dawn=plan(h,'dawnmaker','single',5)
  assert.equal(dawn.dc,15)
  assert.equal(dawn.skill,'Тяжёлое оружие')
  assert.equal(dawn.weapon.dice,6)
  assert.ok(remove(h,'dawnmaker','sniperCaliber'))
  assert.deepEqual(mag(h,'highland').choices,['miniC9'])
  assert.ok(plan(h,'highland','auto',0,undefined,true).error)
  const bomb=fire(h,'highland','single',0,undefined,true)
  assert.equal(bomb.dc,16)
  assert.equal(shotOutcome(bomb,40).dice,0)
  assert.equal(stock(h,'miniC9').spent,1)
  assert.doesNotMatch(shotResult(bomb,40),/redDamage/)
  roundtrip(h)
})

test('RED Neo Rapid and fitted shotguns use four shells, a fixed area DC and no autofire multiplier on shot',()=>{
  const h=buy('neoRapid','shotgun.normal','basic.slug','basic.shot','slugAuto.shotgun')
  assert.equal(mag(h,'neoRapid').limit,16)
  const aimed=plan(h,'neoRapid','single',0,undefined,false,{zone:'head'})
  assert.ok(aimed.aim)
  const slug=fire(h,'neoRapid','auto',0)
  assert.equal(slug.dc,17)
  assert.equal(slug.cost,4)
  assert.equal(shotOutcome(slug,40).multiplier,4)
  assert.ok(plan(h,'neoRapid','suppress').error)
  load(h,'neoRapid','basic.shot')
  const shot=fire(h,'neoRapid','auto',0)
  assert.equal(shot.skill,'Автоогонь')
  assert.equal(shot.dc,13)
  assert.equal(shot.cost,4)
  assert.equal(shotOutcome(shot,40).multiplier,0)
  assert.equal(shotOutcome(shot,40).dice,3)
  assert.match(shotResult(shot,40),/Уклонение цели −3/)
  assert.ok(plan(h,'neoRapid','auto',1).error)
  assert.ok(plan(h,'neoRapid','auto',0,19).error)
  assert.equal(attach(h,'shotgun.normal','slugAuto'),'')
  assert.equal(shotOutcome(fire(h,'shotgun.normal','auto',1),40).multiplier,3)
  roundtrip(h)
})

test('RED zero-slot mods honor exotic rail, caliber restrictions, installation checks, locks, copies and imports',()=>{
  const h=buy('hellbringer','hellbringer','basic.veryHeavy','fire.veryHeavy','scope.veryHeavyPistol',
    'opticRail.veryHeavyPistol','ammoModule.veryHeavyPistol','rangeMod.veryHeavyPistol-longPistol',
    'rangeMod.veryHeavyPistol-pocket','pistolAuto.veryHeavyPistol','crusherSlug','dartgun','flamer','ammoModule.shotgun')
  const key='hellbringer'
  assert.ok(attach(h,'flamer','ammoModule'))
  assert.ok(attach(h,'crusherSlug','pistolAuto'))
  assert.ok(attach(h,'dartgun','pistolAuto'))
  assert.ok(attach(h,key,'scope'))
  assert.equal(attach(h,key,'opticRail'),'')
  assert.equal(attach(h,key,'scope'),'')
  assert.ok(remove(h,key,'opticRail'))
  assert.ok(attach(h,key,'opticRail',2))
  assert.equal(attach(h,key,'range-longPistol'),'')
  assert.ok(attach(h,key,'range-pocket'))
  assert.equal(plan(h,key,'single',6).dc,30)
  assert.match(mountView(h,gun(h,key),key+':1',true),/Удлинённый пистолет/)
  assert.deepEqual(mag(h,key).choices,['basic.veryHeavy'])
  const check=total=>changeMountRoll(h,calculateRed(h),target(key,'ammoModule'),kitItem,{
    show(){},done(){},rollRedCheck(c){assert.equal(c.dc,17);c.onResult({total})}
  })
  check(17)
  assert.deepEqual(mag(h,key).choices,['basic.veryHeavy'])
  check(18)
  load(h,key,'fire.veryHeavy')
  assert.ok(remove(h,key,'ammoModule'))
  assert.ok(changePurchase(h,'ammoModule.veryHeavyPistol',-1))
  const copy=structuredClone(h)
  copy.mounts[key+':1'].pop()
  assert.throws(()=>readRed(copy),/боеприпасы/)
  selectGun(h,gun(h,key),2)
  assert.deepEqual(mag(h,key).choices,['basic.veryHeavy'])
  assert.ok(plan(h,key,'single',6).error)
  roundtrip(h)
})

test('RED pistol trigger, cyclic assembly, range tables and bow changes affect only permitted modes',()=>{
  const h=buy('pistol.normal','pistolAuto.pistol','heavySmg.normal','smgCycle.heavySmg-autoPistol',
    'smgCycle.heavySmg-smg','bow.normal','bowString.bow','sniper.normal','sniperCaliber.sniper',
    'basic.medium','basic.heavy','basic.arrow','basic.rifle')
  assert.equal(attach(h,'pistol.normal','pistolAuto'),'')
  assert.deepEqual(rangesFor(gun(h,'pistol.normal'),'auto'),[17,20,22,27,30])
  assert.equal(plan(h,'pistol.normal','suppress').cost,10)
  assert.equal(shotOutcome(fire(h,'pistol.normal','auto',2),40).multiplier,3)
  assert.equal(attach(h,'heavySmg.normal','cycle-autoPistol'),'')
  assert.ok(attach(h,'heavySmg.normal','cycle-smg'))
  assert.equal(plan(h,'heavySmg.normal','auto',0).dc,17)
  assert.equal(shotOutcome(plan(h,'heavySmg.normal','auto',0),40).multiplier,4)
  assert.equal(attach(h,'bow.normal','bowString'),'')
  assert.equal(gun(h,'bow.normal').dice,5)
  const kyudo=plan(h,'bow.normal','single',0,undefined,false,undefined,{kyudo:true})
  assert.equal(kyudo.weapon.dice,4)
  assert.match(shotResult(kyudo,40),/data-kyudo="yes"/)
  assert.match(damage(h,'bow.normal','basic.arrow',[3,3,3,3],{kyudo:'yes'}),/4к6/)
  assert.equal(attach(h,'sniper.normal','sniperCaliber'),'')
  assert.equal(gun(h,'sniper.normal').dice,6)
  assert.ok(remove(h,'sniper.normal','sniperCaliber'))
  roundtrip(h)
})

test('RED Deathwind and Scatter Ratter use selected conditions, mounted optics and powered armor connections',()=>{
  const h=buy('deathwind','scatterRatter','link','plugs','claws.armL','basic.rifle')
  assert.equal(plan(h,'scatterRatter','single',0,undefined,true,undefined,{previous:'single'}).weapon.bonus,1)
  assert.ok(plan(h,'scatterRatter','single',0,undefined,true,undefined,{previous:'auto'}).error)
  assert.ok(plan(h,'deathwind','single',0,undefined,true).error)
  assert.equal(changePurchase(h,'plugs',1),'')
  assert.match(plan(h,'deathwind','single',0,undefined,true).error,/ТЕЛО/)
  assert.equal(buyAcpa(h,'guardian'),'')
  assert.equal(pilotAcpa(h,0),'')
  assert.equal(gun(h,'claws.armL'),undefined)
  assert.ok(plan(h,'deathwind','single',0).error)
  assert.ok(plan(h,'deathwind','single',0,undefined,true,{zone:'head'}).error)
  const hot=plan(h,'deathwind','single',0,undefined,true,undefined,{hot:true})
  assert.equal(hot.dc,21)
  assert.equal(hot.weapon.bonus,0)
  assert.equal(hot.weapon.low,true)
  assert.ok(remove(h,'deathwind','smartLink'))
  assert.equal(pilotAcpa(h,-1),'')
  assert.ok(gun(h,'claws.armL'))
  assert.equal(buyAcpa(h,'daioni'),'')
  assert.equal(pilotAcpa(h,1),'')
  assert.equal(plan(h,'deathwind','single',4).bonus,2)
  assert.equal(plan(h,'scatterRatter','single',4,undefined,false,{zone:'head'}).bonus,2)
  roundtrip(h)
})

test('RED precision, velocity, tracer and rupture ammunition change the intended roll only',()=>{
  const h=buy('assault.normal','precisionAmmo.rifle','velocity.rifle','tracer.rifle','rupture.rifle','heavyBlade.normal')
  const key='assault.normal'
  assert.ok(plan(h,key,'single',0).error)
  h.skills['Длинноствольное оружие']=7
  assert.equal(plan(h,key,'single',0).bonus,1)
  assert.equal(plan(h,key,'single',0,undefined,false,{zone:'head'}).bonus,2)
  assert.ok(plan(h,key,'auto',0).error)
  h.role='solo'
  assert.equal(plan(h,key,'auto',0).bonus,0)
  load(h,key,'velocity.rifle')
  assert.equal(plan(h,key,'single',0).dc,17)
  assert.equal(plan(h,key,'single',0,19).dc,17)
  load(h,key,'tracer.rifle')
  assert.equal(plan(h,key,'single',0).bonus,0)
  assert.equal(plan(h,key,'auto',0).bonus,1)
  assert.equal(plan(h,key,'suppress').bonus,0)
  load(h,key,'rupture.rifle')
  assert.equal(plan(h,key,'single',0).bonus,-2)
  assert.ok(plan(h,key,'single',0,undefined,false,{zone:'leg'}).error)
  assert.doesNotMatch(controls(h,key),/data-red-aim/)
  h.tarot.enabled=true
  const html=damage(h,key,'rupture.rifle',[5,5,5,1,1])
  assert.match(html,/<b>17<\/b>/)
  assert.match(html,/target:body/)
  assert.doesNotMatch(html,/redTarotPrompt/)
  assert.doesNotMatch(damage(h,'heavyBlade.normal','',[5,5,1]),/target:body/)
  h.street.doses.redLace=1
  assert.match(damage(h,'heavyBlade.normal','',[5,5,1]),/target:body/)
})

test('RED airburst and hypo shots charge actual doses only after attack, cannot reuse them or recover unrelated arrows',()=>{
  const h=buy('launcher.normal','airburst.grenade','hypoArrow.arrow','bow.normal','boost','boost','boost')
  const key='launcher.normal'
  assert.ok(plan(h,key,'single',0).error)
  const fields={'[data-red-drug]':{value:'boost'}}
  const options=readShotOptions({closest:()=>({querySelector:k=>fields[k]})})
  assert.match(controls(h,key),/data-red-drug/)
  assert.equal(plan(h,key,'single',0,undefined,false,undefined,options).doses,3)
  assert.equal(doseCount(h.street,h.kit,'boost'),3)
  const arrow=fire(h,'bow.normal','single',1,undefined,false,undefined,options)
  assert.equal(shotOutcome(arrow,40).dice,0)
  assert.equal(doseCount(h.street,h.kit,'boost'),2)
  assert.ok(plan(h,key,'single',0,undefined,false,undefined,options).error)
  assert.equal(stock(h,'airburst.grenade').spent,0)
  assert.match(supplyInfo(h,items.get('hypoArrow.arrow'),'play'),/data-value="hypoArrow.arrow"/)
  recoverArrows(h,'hypoArrow.arrow')
  assert.equal(stock(h,'hypoArrow.arrow').reserve,1)
  assert.equal(doseCount(h.street,h.kit,'boost'),2)
  assert.equal(changePurchase(h,'boost',1),'')
  const burst=fire(h,key,'single',0,undefined,false,undefined,options)
  assert.equal(doseCount(h.street,h.kit,'boost'),0)
  assert.equal(stock(h,'airburst.grenade').spent,1)
  assert.doesNotMatch(shotResult(burst,40),/data-action="redDamage"/)
  roundtrip(h)
})

test('RED special target injury rolls correct treatment, death penalties, repeats and extra injury damage',()=>{
  const h=buy('heavyPistol.normal','hollow.heavy','hyperExpanding.heavy','penetrating.heavy')
  const before=structuredClone(h)
  function trauma(value,a,b){
    let response
    changeTrauma(h,calculateRed(h),{dataset:{value}},{
      askDice(title,groups,done){const faces=[a,b];done(()=>faces.shift())},
      show(title,html){response=html}
    })
    return response
  }
  assert.match(damage(h,'heavyPistol.normal','hollow.heavy',[6,6,1]),/target:body:hollow/)
  const hollow=trauma('target:body:hollow',3,4)
  assert.match(hollow,/Штраф к спасброску от смерти \+1/)
  assert.match(hollow,/target:body:hollow:7/)
  assert.match(trauma('target:body:hollow:7',6,1),/Снова/)
  const second=trauma('target:body:hollow:7',1,5)
  assert.match(second,/Цель теряет 5 ПЗ/)
  assert.doesNotMatch(second,/Штраф к спасброску/)
  assert.match(trauma('target:head:hyperExpanding',4,4),/target:head:hyperExpanding:8/)
  assert.match(trauma('target:head:hyperExpanding:8',3,3),/без дополнительного урона/)
  assert.match(trauma('target:body:penetrating',3,4),/Быстрая помощь · Первая помощь или Парамедицина СЛ15/)
  const serious=trauma('target:body:penetrating',3,3)
  assert.match(serious,/Парамедицина СЛ17 или Хирургия СЛ19/)
  assert.doesNotMatch(serious,/Быстрая помощь ·/)
  assert.deepEqual(h,before)
})

test('RED a permanent mod can fit a personal weapon but cannot prevent return of a loaned copy',()=>{
  const key='sniper.normal',h=buy(key,'sniperCaliber.sniper')
  assert.equal(startMission(h,{title:'Контракт',tier:'easy',away:false,budget:2000,pay:2000}),'')
  assert.equal(missionPurchase(h,key,1),'')
  assert.match(attach(h,key,'sniperCaliber',2),/выданное оружие/)
  assert.equal(attach(h,key,'sniperCaliber',1),'')
  roundtrip(h)
  const invalid=structuredClone(h)
  invalid.mounts={[key+':2']:['sniperCaliber']}
  assert.throws(()=>readRed(invalid),/миссий/)
  assert.equal(finishMission(h,2000),'')
  assert.equal(h.kit[key],1)
  assert.equal(gun(h,key).dice,6)
  roundtrip(h)
})
