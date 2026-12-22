import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,readRed,calculateRed} from '../red.js'
import {changePurchase,takeHit,repairArmor} from '../red-gear.js'
import {combatLoadout,loadout} from '../red-gear-views.js'
import {currentWear,customDamage,importCustom,saveCustom} from '../red-custom.js'
import {changeCustom} from '../red-custom-views.js'
import {pdfGear} from '../red-pdf-gear.js'
import {pdfPages} from '../red-pdf-pages.js'

const pistol={kind:'weapon',name:'Кобра',damage:'3к6+1',skill:'Короткоствольное оружие',type:'piercing',
  rof:2,mag:8,ammo:2,round:'9 мм',quality:'excellent',concealable:true,noCrit:false,ready:true,note:'Особая рукоять',cost:500}
const armor={kind:'armor',name:'Полевая броня',zone:'body',sp:12,penalty:2,wear:2,ready:true,cost:300,note:'Потрёпана'}
const gear={kind:'gear',name:'Бинты',qty:3,storage:'carried',slot:'medical',cost:0,note:'Стерильные'}
const add=(h,...items)=>items.forEach(item=>assert.equal(saveCustom(h,item),''))
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const click=(h,value,tools={})=>changeCustom(h,calculateRed(h),{dataset:{value}},{done:message=>assert.ok(!message,message),...tools})

test('RED custom items survive a save without purchases or refunds and reject invalid edits atomically',()=>{
  const h=createRed(),money=h.money
  const old=structuredClone(h)
  delete old.custom
  old.weapons='Клинок, особое правило'
  assert.deepEqual(readRed(old).custom,[])
  assert.equal(readRed(old).weapons,old.weapons)
  add(h,gear,pistol,armor)
  click(h,'more:1')
  assert.equal(h.custom[0].qty,4)
  click(h,'less:1')
  assert.equal(h.custom[0].qty,3)
  assert.equal(calculateRed(h).gear.cashCost,0)
  assert.deepEqual(h.kit,{})
  assert.equal(saveCustom(h,{...pistol,damage:'1d6',name:'Беретта'},2),'')
  assert.equal(h.custom[1].name,'Беретта')
  const before=structuredClone(h)
  for(const patch of [{name:''},{type:'__proto__'},{skill:'ТЕЛО'},{ammo:9},{rof:1.2},{mag:-2},{note:null}]){
    assert.ok(saveCustom(h,{...pistol,...patch},2))
    const bad=structuredClone(h)
    Object.assign(bad.custom[1],patch)
    assert.throws(()=>readRed(bad))
  }
  assert.deepEqual(h,before)
  assert.throws(()=>readRed({...h,custom:[...h.custom,h.custom[0]]}))
  assert.throws(()=>readRed({...h,custom:[...h.custom,{...h.custom[2],id:99}]}))
  roundtrip(h)
  for(const id of [1,2,3])assert.equal(saveCustom(h,null,id),'')
  assert.equal(h.money,money)
  assert.equal(h.wear.body,0)
  roundtrip(h)
})

test('RED custom protection applies penalties, ablates, repairs and follows the owner on unequip',()=>{
  const h=createRed()
  add(h,armor,{...armor,zone:'shield',sp:10,penalty:0,wear:1,name:'Баклер'})
  const d=calculateRed(h)
  assert.equal(d.gear.sp.body,10)
  assert.equal(d.gear.sp.shield,9)
  assert.equal(d.effective.РЕФ,h.stats.РЕФ-2)
  assert.equal(takeHit(h,'body',14,'piercing').damage,4)
  takeHit(h,'shield',3,'normal')
  assert.equal(currentWear(h,h.custom[0]),4)
  assert.equal(currentWear(h,h.custom[1]),4)
  repairArmor(h,'body')
  assert.equal(calculateRed(h).gear.sp.body,9)
  roundtrip(h)
  assert.ok(changePurchase(h,'lightJack.body',1))
  assert.equal(h.wear.body,3)
  click(h,'toggle:1')
  assert.equal(h.wear.body,0)
  assert.equal(h.custom[0].wear,3)
  assert.equal(calculateRed(h).effective.РЕФ,h.stats.РЕФ)
  assert.equal(changePurchase(h,'lightJack.body',1),'')
  assert.ok(saveCustom(h,{...armor,wear:3},1))
  assert.equal(h.custom[0].wear,3)
  assert.equal(changePurchase(h,'lightJack.body',-1),'')
  click(h,'toggle:1')
  assert.equal(h.wear.body,3)
  assert.equal(h.custom[0].wear,0)
  assert.equal(saveCustom(h,{...armor,zone:'head',wear:3},1),'')
  assert.equal(h.wear.body,0)
  assert.equal(h.wear.head,3)
  roundtrip(h)
})

test('RED manual entries appear in the right combat sections and inventory and escape user text',()=>{
  const h=createRed()
  add(h,{...pistol,name:'Кобра <img>',note:'<script>'},armor,gear,{...gear,name:'Картечь',slot:'ammo'},
    {...pistol,name:'Запасной револьвер',ready:false},{...gear,name:'Марля',storage:'home'})
  const d=calculateRed(h)
  const gearPage=loadout(h,d,false,'play'),battle=combatLoadout(h,d)
  assert.match(gearPage,/data-value="kit:medical"[^]*?Бинты ×3/)
  assert.match(gearPage,/Марля<small>Медицина · Дома/)
  assert.match(gearPage,/Запасной револьвер<small>В рюкзаке/)
  assert.match(gearPage,/data-value="new:weapon"/)
  assert.doesNotMatch(loadout(h,d,true,'play'),/data-action="redCustom"/)
  assert.doesNotMatch(loadout(h,d,false,'print'),/data-action="redCustom"/)
  assert.match(battle,/redDefense[^]*?Полевая броня/)
  assert.match(battle,/redWeaponHead[^]*?Кобра &lt;img&gt;[^]*?3к6\+1[^]*?2\/8[^]*?СКОР · 2/)
  assert.match(battle,/redSupplyHead[^]*?Картечь/)
  assert.doesNotMatch(gearPage+battle,/<script>|<img>/)
  assert.doesNotMatch(battle,/Запасной револьвер|Бинты|Марля/)
  click(h,'toggle:1')
  assert.doesNotMatch(combatLoadout(h,calculateRed(h)),/Кобра/)
  for(const kind of ['weapon','gear','armor'])click(h,'new:'+kind,{show:(title,body)=>{
    assert.match(body,/name="name"/)
    if(kind==='weapon')for(const key of ['damage','rof','type','skill','quality','mag','ammo'])assert.ok(body.includes('name="'+key+'"'))
  }})
})

test('RED custom weapon attack commits one shot only on a completed roll, damage uses k6 and critical rules',()=>{
  const h=createRed()
  add(h,pistol)
  let check,result
  const tools={rollRedCheck:c=>check=c,show:(title,html)=>result=html}
  click(h,'attack:1',tools)
  assert.equal(h.custom[0].ammo,2)
  assert.equal(check.base,calculateRed(h).bases[pistol.skill]+1)
  check.onResult({face:8,total:check.base+8},0)
  assert.equal(h.custom[0].ammo,1)
  assert.match(result,/data-value="damage:1"/)
  assert.deepEqual(customDamage('3d6'),{count:3,bonus:0})
  assert.deepEqual(customDamage('2к6 − 3'),{count:2,bonus:-3})
  assert.equal(customDamage('Только ЭМИ'),null)
  assert.equal(customDamage('90к6'),null)
  const askDice=(title,[dice],done)=>{
    assert.deepEqual(dice,{count:3,sides:6,bonus:1})
    done(()=>6)
  }
  click(h,'damage:1',{...tools,askDice})
  assert.match(result,/<b>19<\/b>/)
  assert.match(result,/Критическая травма/)
  assert.match(result,/Бронебойный/)
  assert.equal(h.custom[0].ammo,1)
  click(h,'reload:1')
  assert.equal(h.custom[0].ammo,8)
  roundtrip(h)
})

test('RED old sheet keeps selected profile, spare armor, stored gear and current ammo. PDF preserves user damage and notes',()=>{
  const h=createRed(),money=h.money
  const warnings=importCustom(h,{
    weapons:[{name:'Двустволка',category:'Shotgun',damage:'5d6',magCapacity:2,currentAmmo:2,ammoType:'Slug',
      standardRof:1,damageProfiles:[{name:'Пуля',damage:'5d6'},{name:'Дробь',damage:'3d6+1',magCapacity:4,ammoType:'Shot'}],
      selectedProfile:1,profileAmmo:{'["Shot",4]':3},notes:'Гравировка'},
      {name:'Тесак',category:'Heavy Melee Weapon',damage:'3d6',standardRof:2,quality:'Excellent',isEquipped:false}],
    armor:{body:{name:'Куртка',spMax:11,spCurrent:8,penalty:-2}},
    spareArmor:[{name:'Каска',location:'head',spMax:8,spCurrent:7,penalty:0}],
    gear:[{name:'Трос',quantity:2,storage:'vehicle',notes:'30 м',costEb:100},{name:'Пули',quantity:4,category:'Боеприпасы'}]
  })
  assert.match(warnings.join(' '),/режим/)
  assert.equal(h.money,money)
  assert.equal(h.custom[0].ammo,3)
  assert.equal(h.custom[1].type,'melee')
  assert.equal(h.custom[1].ready,false)
  assert.equal(h.wear.body,3)
  assert.equal(h.wear.head,0)
  roundtrip(h)
  const d=calculateRed(h),v={},extra=[]
  const guns=pdfGear(h,d,v,extra)
  pdfPages(h,d,guns,v,{})
  assert.equal(v.Оружие_1,'Двустволка')
  assert.equal(v.Урон_оружие_1,'3d6+1')
  assert.equal(v.Боепр_оружие_1,'3/4')
  assert.match(v.Заметки_оружие_1,/Гравировка/)
  assert.equal(v.Навык_оружия_1,'Длинноствольное оружие')
  assert.equal(v.Броня_тело,'Куртка')
  assert.equal(v.ОС_броня_тело,8)
  assert.match(v.Боеприпасы,/Пули ×4/)
  const all=Object.values(v).join(' ')
  assert.match(all,/Трос ×2[^]*?В транспорте · 30 м/)
  assert.match(all,/Каска[^]*?ОС 7\/8/)
  assert.match(all,/Тесак[^]*?В рюкзаке/)
})

test('RED import handles old English equipment categories, zero reserves and incompatible magazine counts',()=>{
  const h=createRed()
  const warnings=importCustom(h,{
    weapons:[{name:'Дробовик',damage:'5d6',magCapacity:4,currentAmmo:5}],
    gear:[{name:'Агент',category:'Electronics',quantity:1},{name:'Патроны',category:'Ammunition',quantity:0},
      {name:'Куртка',category:'Clothing',quantity:1}]
  })
  assert.equal(warnings.length,1)
  assert.equal(h.custom[0].ammo,4)
  assert.deepEqual(h.custom.slice(1).map(item=>item.slot),['devices','ammo','clothes'])
  const values={}
  pdfGear(h,calculateRed(h),values,[])
  assert.match(values.Боеприпасы,/Патроны ×0/)
  assert.doesNotMatch(combatLoadout(h,calculateRed(h)),/Патроны/)
  click(h,'more:3')
  assert.match(combatLoadout(h,calculateRed(h)),/Патроны/)
  roundtrip(h)
})

test('RED old single-use attacks skip the roll when requested and cannot be reloaded',()=>{
  const h=createRed()
  importCustom(h,{weapons:[{name:'Микро-компрессор',category:'Thrown Grenade',damage:'6d6',
    consumable:true,attackRequiresRoll:false,magCapacity:1,currentAmmo:1}]})
  const [item]=h.custom
  assert.equal(item.skill,'Атлетика')
  assert.equal(item.area,true)
  let html
  click(h,'attack:1',{show:(title,body)=>html=body})
  assert.match(html,/data-value="damage:1"/)
  assert.equal(item.ammo,0)
  click(h,'reload:1')
  assert.equal(h.custom[0].ammo,0)
  assert.doesNotMatch(combatLoadout(h,calculateRed(h)),/data-value="reload:1"/)
  roundtrip(h)
})
