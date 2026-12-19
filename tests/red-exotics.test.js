import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {market,items,kitItem} from '../red-market.js'
import {changePurchase,toggleGlove} from '../red-gear.js'
import {changeMount} from '../red-mounts.js'
import {combatWeapon,magazine,stock,reload,selectGun,planShot,consumeShot,damageProfile,shotOutcome} from '../red-ammo.js'
import {changeProgram} from '../red-net.js'
import {sheet} from '../red-views.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:100000}
  buy(h,...keys)
  return h
}
function fire(h,key,...args){
  const shot=planShot(h,combatWeapon(h,key),...args)
  assert.equal(shot.error,undefined,key)
  consumeShot(h,shot)
  return shot
}
function install(h,id,slot='assault.normal:1'){
  const target={dataset:{value:slot},closest:()=>({querySelector:()=>({value:id})})}
  assert.equal(changeMount(h,target,kitItem),'')
}
const remove=(h,id)=>changeMount(h,{dataset:{value:'assault.normal:1:'+id}},kitItem)
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)

test('RED all core exotics are purchasable, printable and kept separate from normal weapon upgrades',()=>{
  const exotics=market.filter(row=>row.section==='exotic')
  assert.equal(exotics.length,14)
  const h=hero(...exotics.map(row=>row.choices[0].key),'extended.assault','scope.assault')
  for(const print of [false,true]){
    const html=sheet(h,calculateRed(h),print)
    for(const {name} of exotics)assert.ok(html.includes(name),name)
    assert.doesNotMatch(html,/undefined|NaN|data-red-mount/)
    if(print)assert.doesNotMatch(html,/<input|<button|<textarea/)
  }
  assert.throws(()=>readRed({...h,mounts:{'helix:1':['extended']}}),/приспособления/)
  roundtrip(h)
})

test('RED Helix needs a support or BODY 11 and spends 20 per burst up to x5, EMG-86 never fires bursts',()=>{
  const h=hero('helix','railgun','piercing.rifle',...Array(5).fill('basic.rifle'))
  const helix=items.get('helix'),rail=items.get('railgun')
  assert.deepEqual(magazine(h,helix).choices,['basic.rifle'])
  assert.match(planShot(h,helix,'auto',2).error,/ТЕЛО/)
  const shot=fire(h,'helix','auto',2,undefined,true)
  assert.equal(shot.dc,17)
  assert.equal(shotOutcome(shot,30).multiplier,5)
  assert.equal(shotOutcome(shot,17).dice,0)
  assert.equal(stock(h,'basic.rifle').spent,20)
  buy(h,'muscle','sigma')
  assert.ok(planShot(h,helix,'single',2).error)
  assert.ok(planShot(h,helix,'suppress').error)
  fire(h,'helix','auto',2)
  assert.ok(planShot(h,helix,'auto',2).error)
  assert.ok(planShot(h,rail,'auto',2).error)
  assert.equal(fire(h,'railgun','single',3).skill,'Тяжёлое оружие')
  assert.equal(stock(h,'basic.rifle').spent,41)
  roundtrip(h)
})

test('RED special calibers, no-damage rounds and non-lethal damage use the correct profiles',()=>{
  const h=hero('dartgun','flamer','airPistol','cowboy','hurricane','muscle','sigma',
    'basic.arrow','poison.arrow','fire.shot','basic.slug','basic.shot','paintball.acid','smoke.grenade')
  assert.deepEqual(magazine(h,items.get('dartgun')).choices,['poison.arrow'])
  assert.equal(shotOutcome(fire(h,'dartgun','single',1),16).dice,2)
  assert.equal(magazine(h,items.get('dartgun')).qty,7)
  assert.deepEqual(magazine(h,items.get('flamer')).choices,['fire.shot'])
  assert.deepEqual(magazine(h,items.get('hurricane')).choices,['basic.slug','basic.shot'])
  const flame=fire(h,'flamer','single',0)
  assert.equal(flame.skill,'Тяжёлое оружие')
  const hit=shotOutcome(flame,14)
  assert.equal(hit.dice,3)
  assert.equal(hit.critical,false)
  assert.match(hit.effect,/4 ПЗ/)
  assert.equal(flame.dc,13)
  const acid=shotOutcome(fire(h,'airPistol','single',0),19)
  assert.equal(acid.dice,0)
  assert.match(acid.effect,/1 ОС/)
  const grenade=shotOutcome(fire(h,'cowboy','single',2),10)
  assert.equal(grenade.dice,0)
  assert.equal(grenade.scatter,true)
  assert.equal(damageProfile(items.get('stunBaton')).critical,false)
  assert.equal(items.get('monoThree').bonus,1)
  roundtrip(h)
})

test('RED battery weapons have eight shots per copy and do not spend conventional ammunition',()=>{
  const h=hero('taser','taser','microwave','shrieker','basic.heavy')
  const weapon=items.get('taser')
  for(let i=0;i<8;i++)fire(h,'taser')
  assert.match(planShot(h,weapon).error,/аккумулятор/)
  assert.equal(damageProfile(weapon).critical,false)
  assert.equal(shotOutcome(fire(h,'microwave'),10).dice,0)
  assert.equal(shotOutcome(fire(h,'shrieker'),10).dice,0)
  selectGun(h,weapon,2)
  assert.equal(magazine(h,weapon).qty,8)
  fire(h,'taser')
  assert.deepEqual(h.ammo.spent,{})
  roundtrip(h)
  selectGun(h,weapon,1)
  assert.equal(reload(h,weapon),'')
  assert.equal(magazine(h,weapon).qty,8)
  assert.throws(()=>readRed({...h,ammo:{...h.ammo,mags:{'taser:1':{key:'',qty:9}}}}),/боеприпасы/)
})

test('RED optics never double stack and smart weapons require a working connection',()=>{
  const h=hero('malorian','assault.normal','scope.assault','smartLink.assault')
  const rifle=items.get('assault.normal')
  install(h,'scope')
  install(h,'smartLink')
  assert.equal(planShot(h,rifle,'single',3).bonus,0)
  assert.equal(planShot(h,rifle,'single',4).bonus,1)
  assert.ok(planShot(h,items.get('malorian')).error)
  buy(h,'link','grip.armL','eye.eyeL','tele.eyeL','glove.armL')
  assert.equal(planShot(h,rifle,'single',4).bonus,2)
  assert.equal(planShot(h,rifle,'auto',4).bonus,1)
  assert.equal(fire(h,'malorian').bonus,1)
  assert.equal(toggleGlove(h,'armL'),'')
  assert.ok(planShot(h,items.get('malorian')).error)
  buy(h,'plugs')
  assert.equal(fire(h,'malorian').bonus,1)
  roundtrip(h)
})

test('RED extended magazine and underbarrel retain distinct loads and enforce capacity on import and removal',()=>{
  const h=hero('assault.normal','assault.normal','extended.assault','subShotgun.assault',
    'basic.shot',...Array(4).fill('basic.rifle'))
  const rifle=items.get('assault.normal')
  install(h,'extended')
  install(h,'subShotgun')
  const sub=combatWeapon(h,'assault.normal:sub')
  assert.equal(reload(h,rifle,'basic.rifle'),'')
  assert.equal(magazine(h,rifle).qty,35)
  assert.equal(magazine(h,sub).limit,2)
  fire(h,sub.key,'single',0)
  assert.equal(stock(h,'basic.shot').loaded,1)
  assert.equal(stock(h,'basic.rifle').loaded,35)
  assert.ok(remove(h,'extended'))
  assert.ok(remove(h,'subShotgun'))
  assert.throws(()=>readRed({...h,mounts:{'assault.normal:1':['extended']}}),/боеприпасы/)
  assert.throws(()=>readRed({...h,mounts:{'assault.normal:1':['subShotgun']}}),/боеприпасы/)
  selectGun(h,rifle,2)
  assert.equal(magazine(h,rifle).limit,25)
  assert.equal(combatWeapon(h,'assault.normal:sub'),undefined)
  roundtrip(h)
  const print=sheet(h,calculateRed(h),true)
  assert.match(print,/35 \/ 35/)
  assert.match(print,/Подствольный магазин · 1/)
  selectGun(h,rifle,1)
  assert.equal(reload(h,sub,''),'')
  assert.equal(remove(h,'subShotgun'),'')
  assert.equal(stock(h,'basic.shot').reserve,9)
  buy(h,'bayonet.assault')
  install(h,'bayonet')
  assert.equal(combatWeapon(h,'assault.normal:blade').dice,1)
  roundtrip(h)
})

test('RED battle gloves have three separate slots and suppress underlying options only while worn',()=>{
  const h=hero('arm.armL','medScanner.armL','glove.armL','glovePart.armDeck-armL','deck.low','link','plugs')
  h.role='netrunner'
  assert.equal(calculateRed(h).bases['Первая помощь'],10)
  const human=calculateRed(h).humanity
  assert.ok(changePurchase(h,'glovePart.knuckles-armL',1))
  assert.ok(changePurchase(h,'glove.armL',-1))
  assert.ok(changePurchase(h,'glovePart.knuckles-armR',1))
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(calculateRed(h).bases['Первая помощь'],8)
  assert.equal(calculateRed(h).humanity,human)
  for(let i=0;i<6;i++)assert.equal(changeProgram(h,'worm'),'')
  assert.ok(toggleGlove(h,'armL'))
  assert.ok(changePurchase(h,'glovePart.armDeck-armL',-1))
  assert.equal(changeProgram(h,null,5),'')
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(calculateRed(h).bases['Первая помощь'],10)
  assert.throws(()=>readRed({...h,gloves:['armR']}),/снаряжение/)
  roundtrip(h)
})

test('RED cyberarm attacks switch with the glove and repeated scanners never stack',()=>{
  const h=hero('arm.armR','rippers.armR','glove.armR','glovePart.knuckles-armR',
    'glovePart.armScanner-armR','agent','techScanner','scanner','medScanner.armR')
  assert.equal(combatWeapon(h,'rippers.armR').dice,3)
  assert.equal(combatWeapon(h,'glovePart.knuckles-armR'),undefined)
  assert.equal(calculateRed(h).bases['Первая помощь'],10)
  assert.equal(toggleGlove(h,'armR'),'')
  assert.equal(combatWeapon(h,'rippers.armR'),undefined)
  assert.equal(combatWeapon(h,'glovePart.knuckles-armR').dice,2)
  const d=calculateRed(h)
  assert.equal(d.bases['Автомеханика'],8)
  assert.equal(d.bases['Поиск информации'],8)
  assert.equal(d.bases['Первая помощь'],10)
  assert.match(sheet(h,d),/data-action="redAttack"[^>]*data-value="glovePart\.knuckles-armR"/)
  roundtrip(h)
})
