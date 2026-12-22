import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {market,items} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {blackWeaponLore} from '../red-black-weapons.js'
import {weaponControls,shotResult,supplyInfo,useBlackWeapon,rollDamage} from '../red-ammo-views.js'
import {changeTrauma} from '../red-trauma-views.js'
import {combatWeapon,magazine,reload,stock,selectGun,consumeShot,planShot,shotOutcome,powerLeft,weaponRequirement} from '../red-ammo.js'
import {sheet} from '../red-views.js'

function buy(...keys){
  const h={...createRed(),money:200000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const gun=combatWeapon
const mag=(h,key)=>magazine(h,gun(h,key))
const load=(h,key,round)=>reload(h,gun(h,key),round)
const plan=(h,key,...args)=>planShot(h,gun(h,key),...args)
const controls=(h,key)=>weaponControls(h,calculateRed(h),gun(h,key),h.kit[key]||1)
const use=(h,key,op,tools={})=>useBlackWeapon(h,key,op,{done:message=>message,...tools},calculateRed(h))
function fire(h,key,...args){
  const shot=plan(h,key,...args)
  assert.equal(shot.error,undefined,key)
  consumeShot(h,shot)
  assert.doesNotMatch(shotResult(shot,40),/undefined|NaN/)
  return shot
}

test('RED Black Chrome · 55 entries and 3 supply cards have sources, shop prices and usable sheet entries',()=>{
  const rows=market.filter(r=>['dlcWeapon','ammo'].includes(r.section)&&r.choices[0].sources?.black)
  assert.equal(rows.length,58)
  assert.equal(Object.keys(blackWeaponLore).length,rows.length)
  const h=buy(...rows.map(r=>r.choices[0].key))
  for(const {id,choices} of rows){
    assert.ok(blackWeaponLore[id],id)
    for(const c of choices){
      assert.ok(c.sources.interface&&c.stand&&c.alias&&c.tip,c.key)
      assert.ok(c.price>0||id==='rockerStones',c.key)
    }
  }
  assert.equal(items.get('publicDefender').price,500)
  assert.equal(items.get('bmg500Standard').price,1000)
  assert.equal(items.get('bmg500').price,3000)
  for(const print of [true,false]){
    const html=sheet(h,calculateRed(h),print)
    assert.doesNotMatch(html,/NaN|undefined/)
    if(print)assert.doesNotMatch(html,/<input|<button|<select/)
    else assert.match(html,/data-value="militechFox:second"/)
  }
  roundtrip(h)
})

test('RED Black Chrome · Mono-Guard keeps Foreign Object and adds one different critical injury on the same table',()=>{
  const h=buy('monoGuard','monoWakizashi'),d=calculateRed(h),weapon=gun(h,'monoGuard')
  assert.equal(weapon.name,'Kendachi Mono-Guard')
  assert.equal(weapon.price,1000)
  assert.deepEqual(weapon.sources,{interface:408,black:96})
  assert.equal(weapon.stand,'D2')
  assert.deepEqual([weapon.skill,weapon.hands,weapon.dice,weapon.rof,weapon.concealable],['Холодное оружие',1,3,2,true])
  const before=structuredClone(h)
  let html
  const show=(_,body)=>{html=body}
  const dice=(...faces)=>(_,parts,roll)=>{
    assert.deepEqual(parts,[{count:faces.length,sides:6}])
    roll(()=>faces.shift())
  }
  const injury=(value,a,b)=>changeTrauma(h,d,{dataset:{value}},{askDice:dice(a,b),show})
  rollDamage(d,weapon,{dataset:{}},dice(6,5,3),show)
  assert.doesNotMatch(html,/data-action="redTrauma"/)
  rollDamage(d,gun(h,'monoWakizashi'),{dataset:{}},dice(6,6,3),show)
  assert.doesNotMatch(html,/:expanding/)
  rollDamage(d,weapon,{dataset:{}},dice(6,6,3),show)
  const damage=html
  for(const [zone,next] of [['body','Перелом рёбер'],['head','Сотрясение']]){
    const first='target:'+zone+':expanding',second=first+':7'
    assert.ok(damage.includes('data-value="'+first+'"'))
    injury(first,2,3)
    assert.doesNotMatch(html,/Вторая травма/)
    injury(first,3,4)
    assert.match(html,/Инородное тело/)
    assert.ok(html.includes('data-value="'+second+'"'))
    injury(second,1,6)
    assert.match(html,/нужна другая травма/)
    assert.ok(html.includes('data-value="'+second+'"'))
    injury(second,2,3)
    assert.ok(html.includes(next))
    assert.match(html,/Первая травма · Инородное тело/)
    assert.match(html,/Вторая травма без дополнительного урона/)
  }
  assert.deepEqual(h,before)
  roundtrip(h)
})

test('RED Black Chrome · grenade launcher and hand throw use a single supply',()=>{
  const h=buy('m04','securityGrenade','shurikenGrenade','arachnid')
  assert.equal(load(h,'m04:launcher','securityGrenade'),'')
  assert.match(plan(h,'securityGrenade').error,/исчерпан/)
  const shot=fire(h,'m04:launcher','single',2)
  assert.equal(shotOutcome(shot,40).dice,5)
  assert.equal(shotOutcome(shot,5).scatter,true)
  assert.equal(stock(h,'securityGrenade').spent,1)
  assert.equal(shotOutcome(fire(h,'arachnid','single',0),40).dice,0)
  assert.equal(shotOutcome(fire(h,'shurikenGrenade','single',1),40).dice,6)
  assert.ok(plan(h,'shurikenGrenade').error)
  roundtrip(h)
})

test('RED Black Chrome · charges, katana fluids and thrown blades only spend on use and recover individually',()=>{
  const h=buy('tr4','weepingReaver','arasakaFire','kleaver','powerPack','powerPack','powerPack','monoStar','utilityTomahawk')
  assert.match(supplyInfo(h,items.get('tr4'),'play'),/6к6/)
  use(h,'tr4','damage',{askDice:()=>{}})
  assert.equal(stock(h,'tr4').reserve,1)
  let result
  use(h,'tr4','damage',{askDice:(title,dice,done)=>done(()=>4),show:(title,html)=>{result=html}})
  assert.match(result,/48 ПСП/)
  assert.equal(stock(h,'tr4').spent,1)
  use(h,'arasakaFire','coat')
  assert.equal(stock(h,'arasakaFire').spent,1)
  use(h,'kleaver','heat')
  assert.equal(stock(h,'powerPack').spent,3)
  assert.equal(gun(h,'kleaver:heated').dice,5)
  assert.match(controls(h,'kleaver'),/ТЕЛО 11/)
  assert.equal(gun(h,'utilityTomahawk:melee').rof,2)
  assert.equal(gun(h,'utilityTomahawk').rof,1)
  assert.equal(shotOutcome(fire(h,'monoStar','single',2),5).scatter,false)
  assert.match(controls(h,'monoStar'),/подберите/)
  use(h,'monoStar','recover')
  assert.equal(stock(h,'monoStar').reserve,1)
  roundtrip(h)
})

test('RED Black Chrome · two independent feeds survive switching, copying, reload, sale and import',()=>{
  const h=buy('militechFox','militechFox','basic.heavy','piercing.heavy','modFire10','basic.medium','basic.rifle')
  const fox=items.get('militechFox')
  assert.equal(load(h,fox.key,'basic.heavy'),'')
  assert.equal(load(h,'militechFox:second','piercing.heavy'),'')
  fire(h,'militechFox:second')
  assert.equal(mag(h,'militechFox:second').qty,9)
  assert.equal(mag(h,fox.key).qty,10)
  assert.equal(stock(h,'piercing.heavy').reserve,0)
  selectGun(h,fox,2)
  assert.equal(mag(h,'militechFox:second').slot,'militechFox:2:second')
  assert.equal(mag(h,'militechFox:second').qty,0)
  assert.equal(changePurchase(h,fox.key,-1),'')
  assert.equal(mag(h,'militechFox:second').qty,9)
  assert.equal(shotOutcome(fire(h,'modFire10:smg','auto',1),40).multiplier,3)
  assert.equal(shotOutcome(fire(h,'modFire10:rifle','auto',2),40).multiplier,4)
  assert.ok(plan(h,'modFire10','auto',2).error)
  roundtrip(h)
  assert.equal(changePurchase(h,fox.key,-1),'')
  assert.equal(stock(h,'piercing.heavy').reserve,9)
  roundtrip(h)
})

test('RED Black Chrome · common magazine, two firing profiles and independent power pack',()=>{
  const h=buy('ultraK8','basic.veryHeavy','basic.veryHeavy','avar','basic.rifle','avarParts.base','bouncer','magnaKnuckles')
  assert.equal(shotOutcome(fire(h,'ultraK8'),40).dice,4)
  assert.equal(shotOutcome(fire(h,'ultraK8:smg'),40).dice,3)
  assert.equal(shotOutcome(fire(h,'ultraK8:smg','auto',1),40).multiplier,3)
  assert.equal(mag(h,'ultraK8').qty,8)
  assert.equal(mag(h,'ultraK8:smg').qty,8)
  assert.ok(plan(h,'avar:rail','auto',1).error)
  assert.ok(plan(h,'avar:rail','single',2,undefined,false,{zone:'head'}).error)
  assert.match(plan(h,'avarParts.base:rail').error,/обе сменные/)
  assert.equal(changePurchase(h,'avarParts.receiver',1),'')
  assert.equal(changePurchase(h,'avarParts.barrel',1),'')
  assert.equal(weaponRequirement(h,gun(h,'avarParts.base:rail')),'')
  for(let i=8;i>0;i--)assert.equal(fire(h,'avar:rail').power,i)
  assert.equal(mag(h,'avar').qty,2)
  assert.equal(fire(h,'avar:rail').weapon.key,'avar')
  use(h,'avar','recharge')
  assert.equal(plan(h,'avar:rail').power,8)
  assert.equal(mag(h,'avar').qty,1)
  assert.equal(shotOutcome(fire(h,'bouncer:baton'),40).critical,false)
  assert.equal(mag(h,'bouncer').qty,7)
  assert.equal(shotOutcome(fire(h,'bouncer'),40).dice,0)
  assert.equal(mag(h,'bouncer:baton').qty,6)
  use(h,'magnaKnuckles','pulse')
  assert.equal(powerLeft(h,gun(h,'magnaKnuckles')),7)
  roundtrip(h)
  h.ammo.mags['ultraK8:1:smg']={key:'basic.veryHeavy',qty:1}
  assert.throws(()=>readRed(h),/боеприпасы/)
})

test('RED Black Chrome · loading TechHammer changes capacity, skill, target area and smart rocket requirements',()=>{
  const h=buy('techHammer','basic.slug','smart.rocket','smart.rocket','piercing.rocket','basic.shot')
  assert.ok(load(h,'techHammer','piercing.rocket'))
  assert.equal(load(h,'techHammer','smart.rocket'),'')
  assert.equal(mag(h,'techHammer').limit,2)
  assert.equal(plan(h,'techHammer','single',1,20).error,'Проверьте результат Уклонения.')
  const rocket=fire(h,'techHammer','single',2)
  assert.equal(rocket.skill,'Тяжёлое оружие')
  assert.equal(shotOutcome(rocket,40).dice,8)
  assert.equal(shotOutcome(rocket,rocket.dc).retry,true)
  assert.equal(load(h,'techHammer','basic.shot'),'')
  assert.equal(mag(h,'techHammer').limit,4)
  assert.equal(stock(h,'smart.rocket').reserve,1)
  const shot=fire(h,'techHammer','single',0)
  assert.equal(shot.skill,'Длинноствольное оружие')
  assert.equal(shotOutcome(shot,40).dice,3)
  roundtrip(h)
})

test('RED Black Chrome · Hades admits only five distinct loads and Pepper Shaker spends six or ten',()=>{
  const rounds=['basic.slug','fire.slug','piercing.slug','basic.shot','rubber.slug','fire.shot']
  const h=buy('hades',...rounds,'pepperShaker','basic.medium','basic.medium')
  for(const key of rounds.slice(0,5))assert.equal(load(h,'hades','add:'+key),'')
  assert.match(load(h,'hades','add:fire.shot'),/5/)
  assert.equal(load(h,'hades','add:basic.shot'),'')
  assert.equal(shotOutcome(fire(h,'hades'),40).dice,3)
  assert.ok(plan(h,'pepperShaker').error)
  assert.equal(fire(h,'pepperShaker','auto',2).cost,6)
  assert.equal(fire(h,'pepperShaker','suppress').cost,10)
  assert.equal(mag(h,'pepperShaker').qty,4)
  roundtrip(h)
})

test('RED Black Chrome · GunMart losses affect one copy, bundled rocket does not consume player stock',()=>{
  const h=buy('engage','piercing.rocket','smartSpecial','gunmartSpecial','bubbaBuster','bubbaBuster')
  assert.ok(load(h,'engage',''))
  assert.equal(fire(h,'engage').mag.included,true)
  assert.equal(stock(h,'piercing.rocket').spent,0)
  assert.ok(plan(h,'engage').error)
  assert.equal(load(h,'engage','piercing.rocket'),'')
  for(const key of ['engage','smartSpecial','gunmartSpecial']){
    const shot=plan(h,key)
    consumeShot(h,shot,1)
    assert.equal(shot.broken,true)
    assert.equal(mag(h,key).broken,true)
    assert.ok(plan(h,key).error)
    assert.ok(changePurchase(h,key,-1))
  }
  assert.equal(stock(h,'piercing.rocket').spent,1)
  fire(h,'bubbaBuster')
  use(h,'bubbaBuster','cool')
  fire(h,'bubbaBuster')
  assert.equal(fire(h,'bubbaBuster').broken,false)
  roundtrip(h)
  assert.equal(fire(h,'bubbaBuster').broken,true)
  selectGun(h,gun(h,'bubbaBuster'),2)
  assert.equal(fire(h,'bubbaBuster').broken,false)
  roundtrip(h)
})

test('RED Black Chrome · connection type, wounded shooter, ammunition and range restrictions',()=>{
  const h=buy('publicDefender','smartSpecial','basic.heavy','link','plugs','midnightBeast','bmg500Standard','ulicni','basic.shot')
  assert.match(plan(h,'publicDefender').error,/подкожный/)
  assert.equal(plan(h,'smartSpecial').bonus,1)
  assert.equal(changePurchase(h,'grip.armL',1),'')
  assert.equal(changePurchase(h,'plugs',-1),'')
  assert.equal(plan(h,'smartSpecial').bonus,0)
  const stun=fire(h,'publicDefender:stun')
  assert.equal(stun.bonus,1)
  assert.equal(shotOutcome(stun,40).critical,false)
  assert.equal(mag(h,'publicDefender').qty,8)
  assert.equal(plan(h,'midnightBeast').recoil,'body.6')
  assert.equal(plan(h,'midnightBeast','single',0,undefined,true).recoil,'')
  assert.ok(plan(h,'bmg500Standard').error)
  assert.equal(plan(h,'bmg500Standard','single',3,undefined,true).skill,'Тяжёлое оружие')
  assert.equal(shotOutcome(plan(h,'bmg500Standard','auto',2,undefined,true),40).multiplier,4)
  assert.equal(shotOutcome(fire(h,'ulicni:scrap'),40).dice,4)
  assert.equal(shotOutcome(fire(h,'ulicni'),40).dice,3)
  roundtrip(h)
})

test('RED Black Chrome · shared nets, arm penalty and style bonuses',()=>{
  const h=buy('neoArm.armL','popupNet.armL','replacementNet','deadOrAlive','ultraK8','asia.g0','asia.g1','glamourRifle','nomadRocker','rockerStones')
  assert.equal(gun(h,'popupNet.armL').bonus,-1)
  h.stats.ТЕЛО=8
  assert.ok(!gun(h,'popupNet.armL').bonus)
  assert.ok(plan(h,'deadOrAlive:net','single',3).error)
  assert.equal(shotOutcome(fire(h,'deadOrAlive:net','single',2),40).dice,0)
  assert.ok(plan(h,'popupNet.armL').error)
  assert.equal(mag(h,'nomadRocker').qty,8)
  let check
  const tools={rollRedCheck:c=>{check=c}}
  use(h,'ultraK8','style',tools)
  assert.equal(check,undefined)
  assert.equal(changePurchase(h,'asia.g2',1),'')
  use(h,'ultraK8','style',tools)
  assert.equal(check.base,calculateRed(h).bases['Гардероб и стиль']+2)
  const {base}=check
  use(h,'glamourRifle','style',tools)
  assert.equal(check.base,base)
  roundtrip(h)
})

test('RED Black Chrome · the M-04 shares jams per copy and an explicit extraction destroys only the loaded Engage',()=>{
  const h=buy('m04','m04','basic.rifle','piercing.grenade','engage','engage','piercing.rocket')
  const failure=plan(h,'m04:launcher','single',1)
  consumeShot(h,failure,1)
  assert.match(plan(h,'m04').error,/заблокированы/)
  assert.match(plan(h,'m04:launcher').error,/заблокированы/)
  assert.match(controls(h,'m04'),/Устранить клин обоих/)
  roundtrip(h)
  selectGun(h,gun(h,'m04'),2)
  assert.ok(!plan(h,'m04').error)
  selectGun(h,gun(h,'m04'),1)
  use(h,'m04','clear')
  assert.ok(!plan(h,'m04').error)
  assert.match(controls(h,'engage'),/Подтвердить извлечение/)
  let html
  use(h,'engage','extract',{show:(title,text)=>{html=text}})
  assert.match(html,/8к6/)
  assert.ok(mag(h,'engage').broken)
  assert.equal(stock(h,'piercing.rocket').reserve,1)
  selectGun(h,gun(h,'engage'),2)
  assert.equal(mag(h,'engage').qty,1)
  roundtrip(h)
})
