import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,equipment} from '../catalog.js'
import {calculate,campaignReward,changeMagicItem,createHero,d20Test,readHero} from '../rules.js'
import {damageAfter,weaponDamage} from '../dnd-effects.js'
import {toLss,fromLss} from '../lss.js'
import {counters,magicReaderTools,sheet} from '../views.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const make=opts=>readHero({...createHero(),race:3,bg:11,level:5,job:classes.findIndex(c=>c.id==='fighter'),
  gear:-1,noBgPack:true,armor:'none',shield:'no',...opts})
const loot=(...names)=>names.map(name=>equipment.findIndex(e=>e.name===name))
const equip=(h,name)=>{
  const item=items.get(name)
  for(const action of ['take','equip',...(item.attune?['attune']:[])])assert.ok(changeMagicItem(h,item.key,action),name+' '+action)
  return item
}
const choose=(h,item,target)=>assert.ok(changeMagicItem(h,item.key,'weaponTarget',target))
const profile=d=>d.attacks.map(a=>[a.name,a.attack,a.damage])

test('Heavy Armor Master reduces hits by PB before resistance and vulnerability, not other sources',()=>{
  const opts={level:9,armor:'Колечный доспех',rewards:[campaignReward({id:'c',feat:'Мастер тяжёлых доспехов'})]}
  const h=make(opts),d=calculate(h)
  assert.equal(d.pb,4)
  assert.match(counters(h,d,false),/armorHit24.*−4/)
  for(const type of ['Колющий','Рубящий','Дробящий']){
    assert.equal(damageAfter(d,11,type,undefined,'attack'),7)
    assert.equal(damageAfter(d,2,type,undefined,'attack'),0)
    assert.equal(damageAfter(d,11,type),11)
    assert.equal(damageAfter(d,11,type,undefined,'spell'),11)
  }
  assert.equal(damageAfter(d,11,'Огонь',undefined,'attack'),11)
  const wards={resist:['Рубящий'],weak:['Рубящий']}
  assert.equal(damageAfter(calculate(make({...opts,wards})),11,'Рубящий',undefined,'attack'),6)
  for(const change of [{rewards:[]},{armor:'Полулаты'}]){
    const hero=make({...opts,...change}),s=calculate(hero)
    assert.doesNotMatch(counters(hero,s,false),/armorHit24/)
    assert.equal(damageAfter(s,11,'Рубящий',undefined,'attack'),11)
  }
})

test('weapon enhancement belongs to the selected attack only, remains reversible, and never stacks',()=>{
  const h=make({loot:loot('Кинжал','Длинный меч')})
  const plain=profile(calculate(h))
  const item=equip(h,'Weapon, +1, +2, or +3')
  assert.ok(changeMagicItem(h,item.key,'itemBonus',2))
  assert.ok(!changeMagicItem(h,item.key,'itemBonus',4))
  choose(h,item,'0:Длинный меч')
  const first=calculate(readHero(h))
  assert.deepEqual(profile(first),[plain[0],['Длинный меч',9,'1к8+6']])
  assert.match(magicReaderTools(item,false,first),/data-magic-choice="weaponTarget"/)
  assert.match(sheet(h,first),/\+2 к атаке и урону/)
  const higher=equip(h,'Weapon, +3')
  choose(h,higher,'0:Длинный меч')
  assert.deepEqual(profile(calculate(h))[1],['Длинный меч',10,'1к8+7'])
  changeMagicItem(h,higher.key,'equip')
  assert.deepEqual(profile(calculate(h)),profile(first))
  choose(h,item,'')
  assert.deepEqual(profile(calculate(h)),plain)
})

test('specific weapons supply the correct base, require attunement where applicable and keep separate crit ranges',()=>{
  const h=make()
  const dagger=equip(h,'Dagger of Venom')
  assert.deepEqual(profile(calculate(h)),[['Кинжал',8,'1к4+5']])
  assert.equal(changeMagicItem(h,dagger.key,'weaponTarget','0:Длинный меч'),false)
  const sword=equip(h,'Sword of Kas')
  const d=calculate(h)
  assert.equal(d20Test(d,'attack',0,()=>19).critical,false)
  assert.equal(d20Test(d,'attack',1,()=>19).critical,true)
  changeMagicItem(h,sword.key,'attune')
  assert.deepEqual(profile(calculate(h)),[['Кинжал',8,'1к4+5']])
  const bow=equip(h,'Energy Bow')
  choose(h,bow,'0:Короткий лук')
  assert.equal(calculate(h).attacks.at(-1).type,'Силовой')
  assert.equal(weaponDamage('1d8−2 (одной рукой)',2),'1d8 (одной рукой)')
  assert.equal(weaponDamage('1+3',2),'6')
  assert.equal(weaponDamage('1к8 + 1к6',2),null)
})

test('an LSS edit retains one bonus, and imported attacks never get an implicit second bonus',()=>{
  const h=make({loot:loot('Длинный меч')})
  const item=equip(h,'Weapon, +2')
  choose(h,item,'0:Длинный меч')
  const file=toLss(h),data=JSON.parse(file.data)
  const row=data.weaponsList[0]
  assert.deepEqual([row.mod,row.modBonus.value,row.dmg.value],[undefined,2,'1к8+6'])
  assert.equal(calculate(fromLss(file).hero).attacks[0].attack,9)
  row.notes.value='Изменено в LSS'
  file.data=JSON.stringify(data)
  const again=fromLss(file).hero
  assert.equal(again.attacks[0].notes,row.notes.value)
  assert.deepEqual(profile(calculate(again)),profile(calculate(h)))
  changeMagicItem(again,item.key,'equip')
  assert.deepEqual(profile(calculate(again)),[['Длинный меч',7,'1к8+4']])
  delete file.forge24
  const external=fromLss(file).hero
  const before=profile(calculate(external))
  const sword=equip(external,'Sword of Kas')
  assert.deepEqual(profile(calculate(external)),before)
  choose(external,sword,'0:Длинный меч')
  assert.equal(calculate(external).attacks[0].attack,before[0][1]+3)
})

test('attuned Berserker Axe, mithral armor, chosen resistances and variable armor bonuses are conditional',()=>{
  const h=make({armor:'Латный доспех',adjustments:{scores:[-6,0,0,0,0,0]}})
  const base=calculate(h)
  assert.ok(base.noisy&&base.slow)
  equip(h,'Mithral Armor')
  const d=calculate(h)
  assert.equal(d.noisy,false)
  assert.equal(d.speed,base.speed+10)
  const axe=equip(h,'Berserker Axe')
  changeMagicItem(h,axe.key,'equip')
  assert.equal(calculate(h).hp,d.hp+h.level)
  changeMagicItem(h,axe.key,'attune')
  assert.equal(calculate(h).hp,d.hp)
  const ring=equip(h,'Ring of Resistance')
  assert.ok(!changeMagicItem(h,ring.key,'itemResistance','Рубящий'))
  assert.ok(changeMagicItem(h,ring.key,'itemResistance','Холод'))
  assert.equal(damageAfter(calculate(readHero(h)),11,'Холод'),5)
  changeMagicItem(h,ring.key,'equip')
  assert.equal(damageAfter(calculate(h),11,'Холод'),11)
  const armor=equip(h,'Armor, +1, +2, or +3')
  assert.ok(changeMagicItem(h,armor.key,'itemBonus',3))
  assert.equal(calculate(readHero(h)).ac,d.ac+3)
})
