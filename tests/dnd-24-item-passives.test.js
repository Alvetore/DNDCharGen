import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,equipment} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {takeForm} from '../dnd-forms.js'
import {calculate,campaignReward,changeMagicItem,createHero,d20Test,deathSave,readHero,rest,spendHitDie} from '../rules.js'
import {toLss,fromLss} from '../lss.js'
import {counters,magicReaderTools,saveContext,sheet} from '../views.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const job=id=>classes.findIndex(c=>c.id===id)
const make=opts=>readHero({...createHero(),race:3,bg:11,level:5,job:job('fighter'),
  gear:-1,noBgPack:true,armor:'none',shield:'no',...opts})
function equip(h,name){
  const entry=items.get(name)
  for(const action of ['take','equip',...(entry.attune?['attune']:[])])
    assert.ok(changeMagicItem(h,entry.key,action),name+' '+action)
  return entry.key
}
const speeds=d=>[d.speed,d.climb,d.swim,d.flight]
const rolls=(d,skill)=>d20Test(d,'skill',skill,()=>10).rolls.length

test('climbing and swimming follow Speed once, including Haste, exhaustion and being grappled',()=>{
  const h=make({exhaustion:2,effects:{haste:1,longstrider:1}})
  const before=calculate(h)
  const gloves=equip(h,'Gloves of Swimming and Climbing')
  const air=equip(h,'Ring of Elemental Command (air)')
  const d=calculate(readHero(h))
  assert.deepEqual(speeds(d),[60,60,60,60])
  assert.equal(d.skillBonus.Атлетика,before.skillBonus.Атлетика)
  assert.ok(d.prof.known.includes('Ауран'))
  assert.match(sheet(h,d),/60 фт. · парение/)
  h.conditions.push('grappled')
  assert.deepEqual(speeds(calculate(h)),[0,0,0,0])
  h.conditions=[]
  changeMagicItem(h,gloves,'attune')
  changeMagicItem(h,air,'equip')
  assert.deepEqual(speeds(calculate(h)),speeds(before))
  assert.deepEqual(calculate(h).prof.known,before.prof.known)
})

test('fixed swimming speeds compete with walking-based swimming regardless of inventory order',()=>{
  const choices=['Cloak of the Manta Ray','Ring of Swimming','Gloves of Swimming and Climbing']
  for(const order of [choices,[...choices].reverse()]){
    const h=make({effects:{slow:1},exhaustion:1})
    for(const name of order)equip(h,name)
    const d=calculate(h)
    assert.deepEqual(speeds(d),[12,12,27,undefined])
    assert.match(sheet(h,d),/Под водой/)
    h.adjustments.speed=40
    assert.equal(calculate(h).swim,32)
    equip(h,'Necklace of Adaptation')
    assert.match(sheet(h,calculate(h)),/В любой среде/)
  }
})

test('only wearing armor enables Mariner’s Armor and the language of Efreeti Chain',()=>{
  const h=make()
  const mariner=equip(h,'Mariner’s Armor')
  assert.equal(calculate(h).swim,undefined)
  h.armor='Колечный доспех'
  assert.equal(calculate(h).swim,calculate(h).speed)
  changeMagicItem(h,mariner,'equip')
  assert.equal(calculate(h).swim,undefined)
  equip(h,'Efreeti Chain')
  assert.ok(!calculate(h).prof.known.includes('Первичный'))
  h.armor=equipment.find(e=>e.id==='52-chain-mail').name
  assert.ok(calculate(h).prof.known.includes('Первичный'))
})

test('spider climbing is passive, while bat flight, boots, potions and magic vision need conditions or activation',()=>{
  for(const name of ['Cloak of Arachnida','Slippers of Spider Climbing']){
    const h=make()
    equip(h,name)
    const d=calculate(h)
    assert.equal(d.climb,d.speed)
    assert.equal(d.wards.resist.includes('Яд'),name==='Cloak of Arachnida')
  }
  const bat=make()
  equip(bat,'Cloak of the Bat')
  assert.equal(rolls(calculate(bat),'Скрытность'),2)
  for(const name of ['Cloak of the Bat','Winged Boots','Potion of Climbing','Potion of Flying','Gem of Seeing']){
    const h=make()
    equip(h,name)
    const d=calculate(h)
    assert.deepEqual([d.climb,d.flight,d.truesight],[undefined,undefined,0],name)
  }
})

test('Ring of Free Action protects speeds against Slow without suppressing its other penalties',()=>{
  const h=make({effects:{slow:1},exhaustion:1})
  equip(h,'Ring of Swimming')
  const slowed=calculate(h)
  equip(h,'Ring of Free Action')
  const d=calculate(h)
  assert.deepEqual([slowed.speed,slowed.swim,d.speed,d.swim],[12,17,25,35])
  assert.deepEqual([d.ac,d.saves],[slowed.ac,slowed.saves])
  h.conditions=['restrained']
  assert.equal(calculate(h).speed,0)
})

test('sight-dependent checks are conditional and Darkvision extensions add to the longest fixed range',()=>{
  for(const order of [['Robe of Eyes','Belt of Dwarvenkind'],['Belt of Dwarvenkind','Robe of Eyes']]){
    const h=make()
    const before=calculate(h)
    for(const name of order)equip(h,name)
    equip(h,'Goggles of Night')
    const d=calculate(h)
    assert.deepEqual([d.dark,d.truesight],[180,120])
    assert.match(sheet(h,d,true),/Истинное зрение.*120 фт./)
    assert.deepEqual(d.passive,before.passive)
    assert.equal(rolls(d,'Восприятие'),1)
    changeMagicItem(h,items.get('Robe of Eyes').key,'equip')
    assert.deepEqual([calculate(h).dark,calculate(h).truesight],[120,0])
  }
  const h=make()
  equip(h,'Eyes of Minute Seeing')
  assert.equal(calculate(h).dark,1)
  assert.equal(rolls(calculate(h),'Расследование'),1)
})

test('truesight takes the highest available range and stays independent from blindsight',()=>{
  const h=make({job:job('warlock'),level:17,choices:{warlock0:'Ведьмачий взор'}})
  assert.equal(calculate(h).truesight,30)
  const boons=make({rewards:[campaignReward({id:'c',feat:'Дар истинного зрения'}),campaignReward({id:'d',feat:'Проныра'})]})
  assert.deepEqual([calculate(boons).truesight,calculate(boons).blindsight],[60,10])
  equip(boons,'Robe of Eyes')
  assert.deepEqual([calculate(boons).truesight,calculate(boons).blindsight],[120,10])
  const dh=make({wow:true,wowJob:true,wowRace:false,job:wowJobs.findIndex(j=>j.demonHunter),level:18})
  assert.deepEqual([calculate(dh).truesight,calculate(dh).blindsight],[30,10])
  equip(dh,'Helm of Domination')
  assert.deepEqual([calculate(dh).truesight,calculate(dh).blindsight],[120,10])
})

test('merged gear grants no climbing speed, senses or languages in Wild Shape',()=>{
  for(const wear of [false,true]){
    const h=make({job:job('druid')})
    for(const name of ['Robe of Eyes','Slippers of Spider Climbing','Ring of Elemental Command (water)'])equip(h,name)
    const base=calculate(h)
    assert.ok(takeForm(h,base,base.wildShape.known.find(f=>f.entry.en==='Wolf').key,wear))
    const d=calculate(h)
    assert.equal(d.truesight,wear?120:0)
    assert.equal(d.climb,wear?d.speed:undefined)
    assert.equal(d.prof.known.includes('Акван'),wear)
  }
})

test('temporary item languages and tool proficiencies do not rewrite imported lists or double after LSS',()=>{
  const prior={known:['Общий'],toolList:['Инструменты кузнеца']}
  const h=make({adjustments:prior})
  const keys=['Axe of the Dwarvish Lords','Belt of Dwarvenkind','Ring of Elemental Command (fire)'].map(n=>equip(h,n))
  const d=calculate(h)
  assert.deepEqual(d.prof.known,['Общий','Дварфийский','Игнан'])
  assert.deepEqual(d.prof.toolList,['Инструменты кузнеца','Инструменты пивовара','Инструменты каменщика'])
  assert.deepEqual(h.adjustments,prior)
  const restored=fromLss(toLss(h)).hero
  assert.deepEqual(calculate(restored).prof.toolList,d.prof.toolList)
  for(const key of keys)changeMagicItem(restored,key,'equip')
  // Blessings of Moradin last through stowing the axe, until the bond ends.
  assert.deepEqual(calculate(restored).prof.toolList,d.prof.toolList)
  assert.ok(changeMagicItem(restored,keys[0],'attune'))
  assert.deepEqual(calculate(restored).prof.toolList,prior.toolList)
  assert.deepEqual(calculate(restored).prof.known,prior.known)
})

test('bracers train shortbows and longbows and add damage once, leaving crossbows and manual attacks unchanged',()=>{
  const loot=['Короткий лук','Длинный лук','Лёгкий арбалет'].map(name=>equipment.findIndex(e=>e.name===name))
  const h=make({job:job('wizard'),loot,adjustments:{training:[]}})
  const before=calculate(h)
  const key=equip(h,'Bracers of Archery')
  const d=calculate(h)
  assert.ok(!d.training.martial&&!d.training.simple)
  assert.match(d.arms,/Короткий лук; Длинный лук/)
  for(const row of d.attacks){
    const old=before.attacks.find(a=>a.name===row.name)
    if(row.name==='Лёгкий арбалет')assert.deepEqual(row,old)
    else{
      assert.equal(row.attack,old.attack+d.pb)
      assert.equal(row.damage.slice(3),'+'+(d.mods[1]+2))
    }
  }
  const restored=fromLss(toLss(h)).hero
  changeMagicItem(restored,key,'equip')
  assert.deepEqual(calculate(restored).attacks,before.attacks)
  const manual=make({attacks:[{name:'Длинный лук',stat:1,trained:false,bonus:3,damage:'1к8+7',type:'Колющий',notes:''}]})
  const rows=calculate(manual).attacks
  assert.equal(rows[0].damage,'1к8+7')
  equip(manual,'Bracers of Archery')
  assert.deepEqual(calculate(manual).attacks,rows)
})

test('a standalone LSS sheet preserves final bow attack and damage without reapplying them when bracers return',()=>{
  const h=make({job:job('wizard'),loot:[equipment.findIndex(e=>e.id==='33-longbow')]})
  equip(h,'Bracers of Archery')
  const item=equip(h,'Weapon, +1')
  assert.ok(changeMagicItem(h,item,'weaponTarget','0:Длинный лук'))
  const profile=h=>calculate(h).attacks.map(a=>[a.name,a.attack,a.damage,a.trained])
  const d=calculate(h)
  const expected=[['Длинный лук',d.mods[1]+d.pb+1,'1к8+'+(d.mods[1]+3),true]]
  assert.deepEqual(profile(h),expected)
  const file=toLss(h)
  delete file.forge24
  const restored=fromLss(file).hero
  assert.deepEqual(profile(restored),expected)
  // The standalone sheet already includes an attunement slot for the bracers.
  for(const action of ['take','equip'])assert.ok(changeMagicItem(restored,items.get('Bracers of Archery').key,action))
  assert.ok(calculate(restored).magicGear.bows)
  assert.deepEqual(profile(restored),expected)
})

const wraps='Wraps of Unarmed Power'
const strike=h=>calculate(h).attacks.find(a=>a.name==='Безоружный удар')
const hit=h=>{
  const a=strike(h)
  return [a.attack,a.damage,a.type]
}
test('all Wraps of Unarmed Power variants add only the best bonus, with a choice of force damage',()=>{
  const h=make()
  const {mods,pb}=calculate(h)
  const key=equip(h,wraps)
  assert.ok(!changeMagicItem(h,key,'itemBonus',4))
  assert.ok(changeMagicItem(h,key,'itemBonus',2))
  const html=magicReaderTools(book.get(key),false,calculate(h))
  assert.match(html,/data-action="itemBonus"/)
  assert.doesNotMatch(html,/data-magic-choice="weaponTarget"/)
  assert.deepEqual(hit(readHero(h)),[pb+mods[0]+2,String(1+mods[0]+2),'Дробящий'])
  const fixed=[1,2,3].map(n=>equip(h,wraps+', +'+n))
  assert.ok(!changeMagicItem(h,fixed[2],'itemBonus',1))
  assert.equal(calculate(h).attacks.length,1)
  h.choices.unarmedType='force'
  assert.deepEqual(hit(h),[pb+mods[0]+3,String(1+mods[0]+3),'Силовой'])
  assert.equal(d20Test(calculate(h),'attack',0,()=>12).total,12+pb+mods[0]+3)
  changeMagicItem(h,key,'equip')
  for(const n of [3,2,1]){
    assert.equal(strike(h).bonus,n)
    changeMagicItem(h,fixed[n-1],'equip')
  }
  assert.equal(strike(h),undefined)
})

test('wraps use the appropriate die and ability for monks, pugilists, dancers and Unarmed Fighting',()=>{
  const dancer=classes[job('bard')].sub.findIndex(s=>s.name==='Коллегия танца')
  for(const [opts,stat,die] of [
    [{job:job('monk')},1,'1к8'],[{job:job('pugilist')},0,'1к10'],
    [{job:job('bard'),subclass:dancer},1,'1к8'],[{style:'Сражение без оружия'},0,'1к8'],
    [{style:'Сражение без оружия',shield:'yes'},0,'1к6'],
    [{style:'Сражение без оружия',choices:{unarmedHand:'held'}},0,'1к6'],
    [{rewards:[campaignReward({id:'c',feat:'Дебошир'})]},0,'1к4']
  ]){
    const h=make(opts)
    equip(h,wraps+', +2')
    const {pb,mods}=calculate(h)
    assert.deepEqual(hit(h),[pb+mods[stat]+2,die+'+'+(mods[stat]+2),'Дробящий'])
  }
  const monk=make({job:job('monk'),armor:'Кожаный доспех'})
  equip(monk,wraps)
  assert.equal(strike(monk).stat,0)
  assert.equal(strike(monk).damage,String(2+calculate(monk).mods[0]))
  const boxer=make({job:job('pugilist'),subclass:classes[job('pugilist')].sub.findIndex(s=>s.name==='Знаток науки тумаков')})
  equip(boxer,wraps)
  assert.equal(d20Test(calculate(boxer),'attack',0,()=>19).critical,true)
})

test('unarmed attacks stay reversible through LSS edits and do not get two bonuses on a standalone import',()=>{
  const h=make({job:job('monk'),choices:{unarmedType:'force'}})
  const key=equip(h,wraps+', +3')
  const file=toLss(h)
  const data=JSON.parse(file.data)
  assert.deepEqual(hit(fromLss(file).hero),hit(h))
  data.weaponsList[0].notes.value='Изменено в LSS'
  file.data=JSON.stringify(data)
  const edited=fromLss(file).hero
  assert.equal(strike(edited).notes,'Изменено в LSS')
  assert.deepEqual(hit(edited),hit(h))
  changeMagicItem(edited,key,'equip')
  assert.deepEqual(hit(edited),[strike(h).attack-3,'1к8+'+calculate(h).mods[1],'Дробящий'])
  delete file.forge24
  const external=fromLss(file).hero
  equip(external,wraps+', +3')
  assert.deepEqual(hit(external),hit(h))
  assert.match(sheet(external,calculate(external)),/choices.unarmedApply/)
  external.choices.unarmedApply='apply'
  assert.equal(strike(external).attack,strike(h).attack+3)
  const manual=make({attacks:[{name:'Безоружный удар',stat:0,trained:true,bonus:1,damage:'1к6 + 1к4',type:'Дробящий'}]})
  const original=hit(manual)
  equip(manual,wraps)
  manual.choices.unarmedApply='apply'
  assert.deepEqual(hit(manual),original)
  assert.match(sheet(manual,calculate(manual)),/Сложная формула/)
})

test('Demon Armor gives claws, Abyssal and AC only while actually wearing armor',()=>{
  const h=make({armor:'Кожаный доспех'})
  const before=calculate(h)
  equip(h,'Demon Armor')
  const d=calculate(h)
  assert.equal(d.ac,before.ac+1)
  assert.ok(d.prof.known.includes('Язык Бездны'))
  assert.deepEqual(hit(h),[d.pb+d.mods[0]+1,'1к8+'+(d.mods[0]+1),'Рубящий'])
  h.armor='none'
  assert.equal(strike(h),undefined)
  assert.ok(!calculate(h).prof.known.includes('Язык Бездны'))
})

test('mantle, Spellguard Shield and Holy Avenger use the right saving throw contexts',()=>{
  const h=make()
  const mantle=equip(h,'Mantle of Spell Resistance')
  const saves=(h,kind)=>d20Test(calculate(h),kind,2,()=>13).rolls.length
  assert.match(saveContext(calculate(h),2),/spellSave/)
  assert.equal(saves(h,'spellSave'),2)
  assert.equal(saves(h,'magicSave'),1)
  assert.equal(saves(h,'saveRoll'),1)
  changeMagicItem(h,mantle,'attune')
  assert.equal(saves(h,'spellSave'),1)
  equip(h,'Spellguard Shield')
  assert.equal(saves(h,'magicSave'),1)
  h.shield='yes'
  assert.match(saveContext(calculate(h),2),/magicSave/)
  assert.match(sheet(h,calculate(h)),/Атаки заклинаниями по вам/)
  assert.equal(saves(h,'spellSave'),2)
  assert.equal(saves(h,'magicSave'),2)
  assert.equal(saves(h,'concentration'),1)
  assert.equal(saves(h,'saveRoll'),1)
  const paladin=make({job:job('paladin')})
  equip(paladin,'Holy Avenger')
  assert.equal(saves(paladin,'magicSave'),2)
  assert.ok(!changeMagicItem(h,items.get('Holy Avenger').key,'attune'))
})

test('protection against ranged attacks and poison is contextual, not a general AC or save bonus',()=>{
  const h=make({shield:'yes'})
  const before=calculate(h)
  equip(h,'Arrow-Catching Shield')
  equip(h,'Necklace of Adaptation')
  const d=calculate(h)
  assert.equal(d.ac,before.ac)
  assert.equal(d.magicGear.rangedAC,2)
  assert.match(sheet(h,d),/КЗ против дальнобойных атак/)
  assert.equal(d20Test(d,'saveRoll',2,()=>11).rolls.length,1)
  assert.equal(d20Test(d,'poisonSave',2,()=>11).rolls.length,2)
  assert.match(saveContext(d,2),/poisonSave/)
  h.shield='no'
  assert.ok(!calculate(h).magicGear.rangedAC)
})

test('passive weapon properties do not give their wielders the sentient weapon’s own senses',()=>{
  const h=make({conditions:['charmed','frightened']})
  const blade=equip(h,'Blackrazor')
  const d=calculate(h)
  assert.deepEqual([d.blindsight,d.dark],[30,0])
  assert.ok(!d.conditions.has('charmed')&&!d.conditions.has('frightened'))
  changeMagicItem(h,blade,'equip')
  const plain=calculate(h)
  assert.ok(plain.conditions.has('charmed')&&plain.conditions.has('frightened'))
  equip(h,'Wave')
  const wave=calculate(h)
  assert.ok(wave.magicGear.waterBreathing)
  assert.equal(wave.dark,0)
  assert.equal(d20Test(wave,'initiative',undefined,()=>9).rolls.length,2)
  const wizard=make({job:job('wizard')})
  equip(wizard,'Diamond Staff')
  assert.equal(rolls(calculate(wizard),'Тайная магия'),2)
  assert.equal(rolls(calculate(wizard),'История'),1)
})

test('an attuned Hammer of Thunderbolts raises only a matching worn strength item and never above 30',()=>{
  for(const [name,base,boost] of [['Gauntlets of Ogre Power',19,23],['Belt of Storm Giant Strength',29,30]]){
    const h=make()
    const ordinary=calculate(h).scores[0]
    const hammer=equip(h,'Hammer of Thunderbolts')
    const belt=equip(h,name)
    assert.equal(calculate(h).scores[0],boost)
    changeMagicItem(h,hammer,'equip')
    assert.equal(calculate(h).scores[0],boost)
    changeMagicItem(h,hammer,'attune')
    assert.equal(calculate(h).scores[0],base)
    changeMagicItem(h,belt,'equip')
    assert.equal(calculate(h).scores[0],ordinary)
  }
})

test('short-rest hit dice heal individually, do not reset other resources and reject stale or invalid spending',()=>{
  const h=make({damage:18,spent:{hitDice:4}})
  const d=calculate(h)
  assert.match(counters(h,d,false),/data-action="hitDie24"/)
  assert.doesNotMatch(counters(h,d,true),/data-action="hitDie24"/)
  assert.ok(!spendHitDie(h,'hitDice',true,()=>6))
  assert.ok(!spendHitDie(h,'hitDice',false,()=>11))
  assert.ok(!spendHitDie(h,'not-a-resource',false,()=>5))
  assert.deepEqual([h.spent.hitDice,h.damage],[4,18])
  const wind=d.resources.find(r=>r.action==='wind')
  h.spent[wind.key]=1
  const result=spendHitDie(h,'hitDice',false,()=>5)
  assert.equal(result.healed,5+d.mods[2])
  assert.deepEqual([h.spent.hitDice,h.spent[wind.key],h.damage],[5,1,18-5-d.mods[2]])
  assert.ok(!spendHitDie(h,'hitDice',false,()=>6))
  rest(h,calculate(h),false)
  assert.equal(h.spent.hitDice,5)
  rest(h,calculate(h),true)
  assert.equal(calculate(h).resources.find(r=>r.key==='hitDice').left,5)
  assert.ok(!spendHitDie(h,'hitDice',false,()=>6))
  h.damage=d.hp
  assert.ok(!spendHitDie(h,'hitDice',false,()=>6))
})

test('Periapt of Wound Closure, Durable and Potion of Vitality apply to healing rolls with the correct modifiers',()=>{
  const h=make({damage:40,rewards:[campaignReward({id:'d',feat:'Стойкий'})]})
  equip(h,'Periapt of Wound Closure')
  const d=calculate(h)
  assert.match(counters(h,d,false),/data-action="durable24"/)
  assert.equal(spendHitDie(h,'hitDice',true,()=>4).healed,8)
  assert.equal(spendHitDie(h,'hitDice',false,()=>3).healed,2*(3+d.mods[2]))
  h.effects.vitality=14400
  h.damage=40
  const noRoll=()=>assert.fail('automatic maximum must not roll')
  assert.equal(spendHitDie(h,'hitDice',false,noRoll).healed,2*(10+d.mods[2]))
  h.damage=3
  assert.equal(spendHitDie(h,'hitDice',true,noRoll).healed,3)
  assert.equal(h.damage,0)
})

test('the periapt can replace a failed death save including a natural 1, with opt-out and no effect on a critical success',()=>{
  const h=make({race:0})
  equip(h,'Periapt of Wound Closure')
  const d=calculate(h)
  h.damage=d.hp
  assert.match(counters(h,d,false),/choices.woundClosure/)
  const {test}=deathSave(h,d,'roll',()=>1)
  assert.deepEqual([test.rolls,test.total,h.deathSuccesses,h.deathFails],[[1],10,1,0])
  h.choices.woundClosure='off'
  deathSave(h,d,'roll',()=>1)
  assert.equal(h.deathFails,2)
  deathSave(h,d,'roll',()=>20)
  assert.equal(h.damage,d.hp-1)
})
