import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,changeMagicItem,createHero,d20Test,readHero,endArmorCurse} from '../rules.js'
import {attackDamage,damageAfter,shotWithAmmo} from '../dnd-effects.js'
import {extraDamage} from '../dnd-session.js'
import {weaponHit} from '../dnd-weapon-properties.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'
import {sheet,effectEditor} from '../views.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const key=n=>items.get(n).key
function hero(n,base,opts={}){
  const entry=items.get(n)
  return readHero({...createHero(),level:5,race:2,bg:11,job:classes.findIndex(c=>c.id==='fighter'),
    wow:!!entry.wow,gear:-1,noBgPack:true,armor:'none',shield:'no',
    magicItems:[{key:entry.key,equipped:true,weaponTarget:base?'0:'+base:undefined}],
    attunements:entry.attune?[{name:entry.name,checked:true}]:[],...opts})
}
const weapon=h=>calculate(h).attacks.find(a=>a.weaponKey)
const set=(h,action,value)=>assert.ok(changeMagicItem(h,h.magicItems[0].key,action,value),action+' '+value)
const mode=(h,id)=>set(h,'weaponMode',id)
const die=h=>weapon(h)?.weaponDice?.slice(1)

test('Flame Tongue uses any melee weapon, affects one attack and extinguishes on removal',()=>{
  const h=hero('Flame Tongue','Кинжал',{extra:'Длинный меч'})
  const id=h.magicItems[0].key
  assert.equal(weapon(h).weaponBonus,0)
  assert.equal(weapon(h).weaponDice,undefined)
  assert.ok(!changeMagicItem(h,id,'weaponTarget','0:Длинный лук'))
  assert.ok(!changeMagicItem(h,id,'weaponMode','sworn'))
  assert.ok(prepareItemEffect(h,id).apply())
  const d=calculate(h),a=weapon(h)
  assert.deepEqual(d.attacks.filter(a=>a.weaponDice).map(a=>a.name),['Кинжал'])
  const extras=extraDamage(d,a)
  assert.deepEqual(extras,[['Язык пламени · Огонь',6,1,2]])
  extras[0][3]*=2
  assert.equal(extraDamage(d,a)[0][3],2)
  assert.doesNotMatch(sheet(h,d),/\+0 к атаке и урону/)
  const saved=fromLss(toLss(h)).hero
  assert.deepEqual(die(saved),[6,1,2])
  set(saved,'equip')
  assert.equal(weapon(saved),undefined)
  set(saved,'equip')
  assert.equal(die(saved),undefined)
})

test('zero-bonus weapon keeps its explicit link after editing an LSS attack, never rewrites a complex formula',()=>{
  const h=hero('Sword of Wounding','Длинный меч')
  const file=toLss(h),data=JSON.parse(file.data)
  data.weaponsList[0].notes.value='Новая запись'
  file.data=JSON.stringify(data)
  const saved=fromLss(file).hero
  assert.equal(weapon(saved).notes,'Новая запись')
  assert.deepEqual(die(saved),[6,1,2])
  assert.equal(weapon(saved).damage,weapon(h).damage)
  data.weaponsList[0].dmg.value='1к8+2к6'
  file.data=JSON.stringify(data)
  const edited=fromLss(file).hero
  assert.equal(weapon(edited),undefined)
  assert.equal(edited.attacks[0].damage,'1к8+2к6')
})

test('creature, object and creature type never grant their bonuses simultaneously',()=>{
  for(const [name,target,before,after,base] of [
    ['Vicious Weapon','object',[6,1,2],undefined,'Кинжал'],
    ['Thunderous Greatclub','object',[8,1,1],[8,1,3]],
    ['Sword of Wounding','object',[6,1,2],undefined,'Длинный меч'],
    ['Mace of Disruption','fiend',undefined,[6,1,2]],
    ['Dragon Slayer','dragon',undefined,[6,1,3],'Длинный меч'],
    ['Giant Slayer','giant',undefined,[6,1,2],'Кинжал'],
    ['Sun Blade','undead',undefined,[8,1,1]],
    ['Sword of Kas','undead',undefined,[10,1,2]],
    ['Whelm','enemy',undefined,[8,1,4]],
    ['Dwarven Thrower','giant',undefined,[8,1,2]],
    ['Executioner’s Axe','human',undefined,[8,1,2],'Секира'],
    ['Ashbringer','undead',[10,1,1],[10,1,3]],
    ['Grave Reaper','object',[8,1,2],undefined]
  ]){
    const h=hero(name,base,name==='Ashbringer'?{wowJob:false,job:classes.findIndex(c=>c.id==='paladin')}:{})
    assert.ok(weapon(h),name)
    assert.deepEqual(die(h),before,name)
    mode(h,target)
    assert.deepEqual(die(readHero(h)),after,name)
    mode(h,'')
    assert.deepEqual(die(h),before,name)
  }
  assert.deepEqual(die(hero('Life-Sapping Blade','Кинжал')),[4,1,2])
  assert.deepEqual(die(hero('Frost Brand','Рапира')),[6,1,1])
  assert.equal(weapon(hero('Sword of Wounding','Серп')),undefined)
})

test('the greatclub raises Strength on attunement, even stowed, without lowering a higher score',()=>{
  const h=hero('Thunderous Greatclub')
  assert.equal(calculate(h).scores[0],20)
  mode(h,'carried')
  assert.equal(die(h),undefined)
  set(h,'equip')
  assert.equal(calculate(h).scores[0],20)
  set(h,'attune')
  assert.ok(calculate(h).scores[0]<20)
  set(h,'attune')
  h.adjustments.scores=[7,0,0,0,0,0]
  assert.ok(calculate(h).scores[0]>20)
})

test('the lute substitutes Charisma on the singing Bard’s attack only, including after LSS edits',()=>{
  const h=hero('Lute of Thunderous Thumping',null,{job:classes.findIndex(c=>c.id==='bard')})
  const normal=weapon(h),d=calculate(h)
  assert.notEqual(d.mods[0],d.mods[5])
  mode(h,'sing')
  const singing=weapon(h)
  assert.equal(singing.attack,normal.attack+d.mods[5]-d.mods[0])
  assert.equal(singing.damage,normal.damage)
  assert.deepEqual(die(h),[8,1,2])
  const file=toLss(h),data=JSON.parse(file.data)
  data.weaponsList[0].notes.value='Припев'
  file.data=JSON.stringify(data)
  const saved=fromLss(file).hero
  assert.equal(weapon(saved).attack,singing.attack)
  mode(saved,'')
  assert.equal(weapon(saved).attack,normal.attack)
})

test('natural 20 properties stay distinct from Champion crits and automatic object crits',()=>{
  for(const [name,base,amount] of [['Sword of Sharpness','Длинный меч',14],['Sword of Life Stealing','Рапира',15],
    ['Wave',null,21],['Axe of the Dwarvish Lords',null,20],['Mace of Smiting',null,7]]){
    const h=hero(name,base),a=weapon(h)
    assert.equal(weaponHit(a,true,false).fixed,undefined)
    assert.equal(weaponHit(a,true,true).fixed.amount,amount)
  }
  const sword=hero('Sword of Sharpness','Глефа')
  mode(sword,'object')
  assert.equal(weaponHit(weapon(sword),false,false).maximum,true)
  assert.equal(weaponHit(weapon(sword),true,true).fixed,undefined)
  const life=hero('Sword of Life Stealing','Глефа')
  mode(life,'other')
  assert.equal(weaponHit(weapon(life),true,true).fixed,undefined)
  const mace=hero('Mace of Smiting'),base=weapon(mace)
  mode(mace,'construct')
  assert.equal(weapon(mace).attack,base.attack+2)
  assert.equal(weaponHit(weapon(mace),true,true).fixed.amount,14)
  const adamant=hero('Adamantine Weapon','Боевой посох')
  mode(adamant,'object')
  assert.equal(weaponHit(weapon(adamant),false,false).critical,true)
  const silver=hero('Silvered Weapon','Двуручный меч')
  mode(silver,'shape')
  assert.equal(weaponHit(weapon(silver),false,false).silver,false)
  assert.equal(weaponHit(weapon(silver),true,false).silver,true)
})

test('an Oathbow affects only attacks with weapons, with or without the sworn target in sight',()=>{
  const h=hero('Oathbow','Короткий лук',{extra:'Кинжал'})
  const roll=()=>{const d=calculate(h);return d.attacks.map((a,i)=>d20Test(d,'attack',i,()=>12).notes)}
  assert.deepEqual(roll(),[[],[]])
  mode(h,'sworn')
  assert.deepEqual(roll(),[['Помеха'],['Преимущество']])
  assert.deepEqual(die(h),[6,1,3])
  mode(h,'other')
  assert.deepEqual(roll(),[['Помеха'],[]])
  assert.equal(die(h),undefined)
  set(h,'equip')
  assert.deepEqual(roll(),[['Помеха']])
  set(h,'attune')
  assert.deepEqual(roll(),[[]])
})

test('magic ammunition stacks with a bow once per shot, never affects melee, never consumes on roll',()=>{
  const h=hero('Weapon, +2','Длинный лук',{extra:'Кинжал'})
  const id=key('Ammunition, +1, +2, or +3')
  for(const [op,arg] of [['take'],['itemBonus',3],['addCopy']])assert.ok(changeMagicItem(h,id,op,arg))
  const d=calculate(h),[knife,bow]=d.attacks,ammo=d.magicGear.items[1]
  const shot=shotWithAmmo(bow,ammo)
  assert.equal(shotWithAmmo(knife,ammo),undefined)
  assert.equal(shotWithAmmo({...bow,damage:'1к8+1к4'},ammo),undefined)
  assert.equal(shot.attack,bow.attack+3)
  assert.equal(shot.damage,'1к8+'+(d.mods[1]+5))
  assert.equal(shot.ammo.quantity,2)
  assert.equal(h.magicItems[1].quantity,2)
  assert.deepEqual(bow,weapon(h))
  assert.ok(changeMagicItem(h,id,'consume'))
  assert.equal(calculate(h).magicGear.items[1].quantity,1)
  assert.ok(changeMagicItem(h,id,'consume'))
  assert.doesNotMatch(sheet(h,calculate(h)),/data-ammo/)
})

test('all eight kinds of ammunition keep their stacks and selected bonus in native and standalone LSS',()=>{
  const ammo=[...items.values()].filter(e=>e.en.includes('Ammunition'))
  assert.equal(ammo.length,8)
  const h=hero('Weapon, +2','Длинный лук')
  for(const e of ammo){
    assert.ok(changeMagicItem(h,e.key,'take',3))
    assert.ok(changeMagicItem(h,e.key,'addCopy'))
  }
  const file=toLss(h)
  for(const native of [true,false]){
    if(!native)delete file.forge24
    const back=fromLss(file).hero,d=calculate(back)
    const stock=d.magicGear.items.filter(m=>m.ammunition)
    assert.equal(stock.length,8)
    assert.deepEqual(stock.map(m=>m.enhancement?.bonus),[3,undefined,undefined,1,2,3,undefined,undefined])
    assert.ok(stock.every(m=>m.quantity===2))
    assert.ok(shotWithAmmo(weapon(h),stock[1]).ammo.slaying)
    assert.match(shotWithAmmo(weapon(h),stock[2]).ammo.note,/Сил Сл 10/)
  }
})

test('a blowgun can roll damage riders, and external ammunition cannot modify a conjured energy arrow',()=>{
  const h=hero('Vicious Weapon','Духовая трубка')
  assert.ok(changeMagicItem(h,key('Ammunition of Slaying'),'take'))
  const d=calculate(h),ammo=d.magicGear.items[1]
  const shot=shotWithAmmo(weapon(h),ammo)
  assert.deepEqual(attackDamage(shot),{count:0,sides:0,bonus:1+d.mods[1]})
  assert.equal(extraDamage(d,shot)[0][3],2)
  assert.ok(shot.ammo.slaying)
  assert.equal(shotWithAmmo(weapon(hero('Energy Bow','Длинный лук')),ammo),undefined)
  assert.equal(shotWithAmmo(weapon(hero('Adamantine Weapon','Длинный лук')),ammo),undefined)
  assert.ok(shotWithAmmo(weapon(hero('Repeating Shot','Лёгкий арбалет')),ammo))
})

test('only an explicit and unambiguous LSS ammunition count of zero removes a stack',()=>{
  const h=hero('Ammunition, +1')
  h.magicItems[0].quantity=4
  const file=toLss(h),data=JSON.parse(file.data)
  const lines=getText(data,'items').split('\n'),row=lines.find(s=>s.includes('Боеприпас +1 × 4'))
  const read=items=>{
    data.text.items=makeText('items',items)
    return fromLss({...file,data:JSON.stringify(data)}).hero.magicItems
  }
  const empty=row.replace('× 4','× 0')
  assert.deepEqual(read([empty]),[])
  assert.equal(read([empty,row])[0].quantity,4)
  assert.equal(read([])[0].quantity,4)
})

test('an LSS nickname preserves bow properties and editable formulas without adding an implicit bonus',()=>{
  const h=hero('Ammunition, +2',null,{attacks:[{name:'Длинный лук +1 (подарок)',stat:1,trained:true,bonus:1,damage:'1d8+4'}]})
  const d=calculate(h),a=d.attacks[0]
  assert.equal(a.attack,d.pb+d.mods[1]+1)
  assert.equal(shotWithAmmo(a,d.magicGear.items[0]).damage,'1d8+6')
  assert.equal(a.damage,'1d8+4')
})

test('an LSS notes edit never makes a converted damage type permanent',()=>{
  for(const [name,target,type] of [['Energy Bow','Длинный лук','Колющий'],['Sun Blade','Длинный меч','Рубящий'],['Javelin of Lightning','Метательное копьё','Колющий']]){
    const h=hero(name,target)
    if(name==='Javelin of Lightning')mode(h,'lightning')
    const file=toLss(h),data=JSON.parse(file.data)
    data.weaponsList[0].notes.value='Моя заметка'
    const back=fromLss({...file,data:JSON.stringify(data)}).hero
    assert.equal(weapon(back).type,weapon(h).type)
    set(back,'equip')
    assert.equal(calculate(back).attacks[0].type,type)
  }
})

test('the dwarvish axe maximizes a throw at an object, and Moradin’s blessings follow its bond',()=>{
  const h=hero('Axe of the Dwarvish Lords')
  const base=calculate(h)
  mode(h,'giant')
  assert.deepEqual(die(h),[8,1,2])
  assert.match(weapon(h).properties,/20\/60/)
  mode(h,'throwObject')
  const a=weapon(h)
  assert.equal(weaponHit(a,false,false).maximum,true)
  assert.equal(weaponHit(a,false,false).fixed.amount,8)
  assert.equal(weaponHit(a,true,true).fixed.amount,16)
  set(h,'equip')
  assert.equal(calculate(h).dark,base.dark)
  assert.equal(calculate(h).scores[2],base.scores[2])
  set(h,'attune')
  assert.equal(calculate(h).dark,base.dark-60)
})

test('curse of vulnerability survives removal independently of worn resistance and manual weaknesses',()=>{
  const h=hero('Armor of Vulnerability',null,{armor:'Латный доспех',wards:{weak:['Колющий','Огонь']}})
  assert.equal(changeMagicItem(h,h.magicItems[0].key,'itemResistance','Холод'),false)
  set(h,'itemResistance','Дробящий')
  const d=calculate(h)
  assert.deepEqual(d.wards.weak,['Колющий','Огонь','Рубящий'])
  assert.equal(damageAfter(d,15,'Дробящий'),7)
  assert.equal(damageAfter(d,15,'Рубящий'),30)
  assert.match(effectEditor(h,d),/endArmorCurse/)
  const bound=readHero(h)
  assert.ok(endArmorCurse(bound))
  assert.equal(calculate(bound).magicGear.items[0].bonded,false)
  set(h,'equip')
  assert.equal(damageAfter(calculate(h),15,'Дробящий'),15)
  set(h,'attune')
  set(h,'remove')
  const saved=fromLss(toLss(h)).hero
  assert.equal(damageAfter(calculate(saved),15,'Рубящий'),30)
  assert.ok(endArmorCurse(saved))
  assert.equal(endArmorCurse(saved),false)
  assert.deepEqual(calculate(saved).wards.weak,['Колющий','Огонь'])
})
