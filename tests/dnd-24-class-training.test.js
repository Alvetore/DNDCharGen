import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,equipment} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {tickEffects} from '../dnd-effects.js'
import {calculate,changeMagicItem,createHero,hasWeaponTraining,readHero,setCondition,useClassPower} from '../rules.js'
import {classMenu,editor,effectEditor,sheet} from '../views.js'
import {fromLss,toLss} from '../lss.js'

function hero(name,level,extra={},wow=false){
  const jobs=wow?wowJobs:classes
  const job=jobs.findIndex(c=>c.sub.some(s=>s.name===name))
  assert.ok(job>=0,name)
  const subclass=jobs[job].sub.findIndex(s=>s.name===name)
  return readHero({...createHero(),wow,wowJob:wow,wowRace:false,job,subclass,level,race:3,bg:11,
    armor:'none',shield:'no',mode:'manual',scores:[8,16,13,14,14,16],...extra})
}
const side=(id,name)=>classes.find(c=>c.id===id).sub.findIndex(s=>s.name===name)
const gear=(...names)=>names.map(name=>equipment.findIndex(e=>e.name===name))
const trained=(d,name)=>hasWeaponTraining(d.training,equipment.find(e=>e.name===name))
const attack=(d,name)=>d.attacks.find(a=>a.name===name)
const standalone=h=>{
  const file=toLss(h)
  delete file.forge24
  return calculate(fromLss(file).hero)
}

test('Bladesinger and Artillerist grant different subsets of martial weapons, also as later classes',()=>{
  const loot=gear('Длинный меч','Цеп','Кавалерийское копьё','Секира','Длинный лук','Мушкет')
  const blade='Певец клинка',gun='Артиллерист'
  assert.equal(trained(calculate(hero(blade,2)),'Длинный меч'),false)
  for(const wow of [false,true]){
    const h=hero(blade,3,{loot},wow),d=calculate(h)
    assert.equal(d.training.martial,false)
    assert.match(d.arms,/Двуручное/)
    for(const name of ['Длинный меч','Цеп']){
      const a=attack(d,name)
      assert.equal(a.trained,true)
      assert.equal(a.attack,d.mods[0]+d.pb)
    }
    for(const name of ['Кавалерийское копьё','Секира','Длинный лук','Мушкет'])assert.equal(trained(d,name),false,name)
    assert.equal(trained(standalone(h),'Длинный меч'),true)
  }
  const gunner=calculate(hero(gun,3,{loot}))
  assert.equal(gunner.training.martial,false)
  assert.match(gunner.arms,/Дальнобойное воинское/)
  assert.equal(attack(gunner,'Мушкет').trained,true)
  assert.equal(attack(gunner,'Длинный меч').trained,false)
  const mixed=calculate(hero('Вор',7,{path:['wizard','wizard','wizard','artificer','artificer','artificer'],
    choices:{sub_wizard:side('wizard',blade),sub_artificer:side('artificer',gun)}}))
  assert.equal(trained(mixed,'Мушкет'),true)
  assert.equal(trained(mixed,'Длинный меч'),true)
  assert.equal(trained(mixed,'Секира'),false)
})

test('Serpent Style uses martial arts, reach mastery and the alternate Heavy requirement only on its polearms',()=>{
  const h=hero('Воин змеи',3,{loot:gear('Алебарда','Глефа','Пика','Трезубец','Секира')})
  const d=calculate(h)
  for(const name of ['Алебарда','Глефа','Пика','Трезубец']){
    const a=attack(d,name)
    assert.deepEqual([a.trained,a.stat,a.attack,a.heavy],[true,1,d.mods[1]+d.pb,false])
    assert.equal(a.mastered,name!=='Трезубец')
  }
  const axe=attack(d,'Секира')
  assert.deepEqual([axe.trained,axe.stat,axe.heavy,axe.mastered],[false,0,true,false])
  assert.match(sheet(h,d),/choices.serpentGrip/)
  h.choices.serpentGrip='two'
  const grip=attack(calculate(h),'Трезубец')
  assert.match(grip.damage,/^1к10/)
  assert.match(grip.properties,/Досягаемость/)
  assert.equal(grip.mastered,true)
  h.shield='yes'
  assert.equal(attack(calculate(h),'Трезубец').mastered,false)
  h.level=2
  assert.equal(attack(calculate(h),'Алебарда').trained,false)
})

test('Battle Ready is optional per magic weapon and works on an Artificer multiclass and a replica',()=>{
  const key='items/16817-weapon-1',item={key,equipped:true,weaponTarget:'0:Длинный меч'}
  const smith='Боевой кузнец',sub_artificer=side('artificer',smith)
  const opts={gear:-1,noBgPack:true,loot:gear('Длинный меч','Длинный лук'),scores:[8,14,13,16,14,16]}
  for(const copy of [false,true]){
    const id=copy?'replica-1':key
    const inventory=copy?{replicas:{plans:[key],items:[{...item,copy:1}]}}:{magicItems:[item]}
    const h=hero('Вор',4,{...opts,...inventory,path:Array(3).fill('artificer'),choices:{sub_artificer}})
    const d=calculate(h)
    assert.equal(d.training.martial,true)
    assert.equal(attack(d,'Длинный меч').stat,0)
    assert.equal(attack(d,'Длинный лук').stat,1)
    assert.match(sheet(h,d),new RegExp('data-magic-choice="battleReady" data-item-key="'+id+'"'))
    assert.ok(changeMagicItem(h,id,'battleReady','int'))
    const renewed=readHero(h),ready=calculate(renewed),a=attack(ready,'Длинный меч')
    assert.deepEqual([a.stat,a.attack,a.damage],[3,ready.mods[3]+ready.pb+1,'1к8+4'])
    assert.equal(attack(ready,'Длинный лук').stat,1)
    const file=toLss(renewed)
    assert.equal(JSON.parse(file.data).weaponsList.find(w=>w.name.value===a.name).ability,'int')
    const again=fromLss(file).hero
    assert.equal(again.attacks.length,0)
    assert.equal(attack(calculate(again),a.name).stat,3)
    assert.ok(changeMagicItem(again,id,'weaponTarget','0:Длинный лук'))
    assert.equal(attack(calculate(again),'Длинный лук').stat,3)
    assert.equal(attack(calculate(again),'Длинный меч').stat,0)
    assert.ok(changeMagicItem(again,id,'battleReady','base'))
    assert.equal(attack(calculate(again),'Длинный лук').stat,1)
    assert.ok(changeMagicItem(h,id,'equip'))
    assert.equal(attack(calculate(h),'Длинный меч').stat,0)
    assert.equal(changeMagicItem(h,id,'battleReady','int'),false)
    h.level=3
    assert.equal(calculate(h).training.martial,false)
  }
  const other=hero('Артиллерист',3,{...opts,magicItems:[{...item,battleReady:true}]})
  assert.equal(changeMagicItem(other,key,'battleReady','int'),false)
  assert.equal(attack(calculate(other),'Длинный меч').stat,0)
})

test('Battle Ready does not replace a manual LSS attack formula or opt it in to a new bonus',()=>{
  const key='items/16817-weapon-1'
  const h=hero('Боевой кузнец',3,{gear:-1,noBgPack:true,attacks:[{
    name:'Длинный меч',stat:1,trained:true,bonus:2,damage:'1к8+5',type:'Рубящий',notes:'Формула из листа'
  }]})
  const imported=fromLss(toLss(h)).hero
  for(const action of ['take','equip'])assert.ok(changeMagicItem(imported,key,action))
  const before=structuredClone(imported.attacks)
  assert.equal(attack(calculate(imported),'Длинный меч').damage,'1к8+5')
  assert.ok(changeMagicItem(imported,key,'weaponTarget','0:Длинный меч'))
  assert.equal(changeMagicItem(imported,key,'battleReady','int'),false)
  imported.magicItems[0].battleReady=true
  const d=calculate(imported),a=attack(d,'Длинный меч')
  assert.deepEqual([a.stat,a.damage,a.attack],[1,'1к8+6',d.mods[1]+d.pb+3])
  assert.deepEqual(imported.attacks,before)
  assert.doesNotMatch(sheet(imported,d),/data-magic-choice="battleReady"/)
})

test('Arcane Archer Lore replaces overlaps only with Fighter skills, keeping earlier class choices',()=>{
  const fighter=classes.find(c=>c.id==='fighter')
  const archer='Чародейный стрелок'
  for(const wow of [false,true]){
    const d=calculate(hero(archer,3,{bg:4,choices:{replace30:'Скрытность'}},wow))
    const replacement=d.prof.groups.find(g=>g.key==='replace30')
    assert.ok(replacement.options.every(s=>fighter.skills.includes(s)))
    assert.ok(!replacement.options.includes('История'))
    assert.ok(d.prof.trained.includes('Природа')&&d.prof.trained.includes('Тайная магия'))
  }
  const d=calculate(hero('Певец клинка',4,{path:Array(3).fill('fighter'),
    choices:{sub_fighter:side('fighter',archer),class0:'Природа',class1:'Тайная магия'}}))
  const groups=d.prof.groups.filter(g=>g.key.startsWith('replace'))
  assert.equal(groups.length,2)
  assert.ok(groups.every(g=>fighter.skills.includes(g.value)))
  assert.notEqual(groups[0].value,groups[1].value)
})

test('Unfettered Mind and Iron Mind award a missing save and respect class level and prior training',()=>{
  const domain='Домен знаний'
  assert.deepEqual(calculate(hero(domain,5)).saveProfs,[4,5])
  for(const wow of [false,true]){
    const d=calculate(hero(domain,6,{},wow))
    assert.deepEqual(d.saveProfs,[4,5,3])
    assert.equal(d.mindLink,d.mods[4])
  }
  const h=hero('Певец клинка',7,{path:Array(6).fill('cleric'),
    choices:{sub_cleric:side('cleric',domain),unfetteredMind:2}})
  const d=calculate(h)
  assert.deepEqual(d.saveChoices[0].options,[0,1,2,5])
  assert.deepEqual(d.saveProfs,[3,4,2])
  assert.equal(d.saves[2],d.mods[2]+d.pb)
  assert.match(editor(h,d,{step:1}),/choices.unfetteredMind/)
  const ranger=calculate(hero('Певец клинка',8,{path:Array(7).fill('ranger'),
    choices:{sub_ranger:side('ranger','Сумрачный охотник'),ironMind:3}}))
  assert.deepEqual(ranger.saveChoices[0].options,[5])
  assert.deepEqual(ranger.saveProfs,[3,4,5])
})

test('Hunter and Wild Heart options are available on the sheet and survive LSS without forge24',()=>{
  for(const wow of [false,true]){
    const h=hero('Охотник',7,{},wow)
    assert.match(classMenu(h,calculate(h)),/Сокрушитель орд/)
    assert.ok(useClassPower(h,'classOption:hunterPrey:Сокрушитель орд'))
    assert.ok(useClassPower(h,'classOption:defensiveTactics:Защита от мультиатак'))
    assert.deepEqual(standalone(h).special.choices.map(g=>g.value),['Сокрушитель орд','Защита от мультиатак'])
    h.level=6
    assert.equal(useClassPower(h,'classOption:defensiveTactics:Побег от орды'),null)
  }
  const h=hero('Путь дикого сердца',14,{choices:{wildAspect:'Сова',wildRage:'Медведь',wildPower:'Сокол'}})
  const d=calculate(h)
  assert.equal(d.dark,60)
  assert.equal(standalone(h).special.wildAspect,'Сова')
  assert.ok(!d.wards.resist.includes('Огонь'))
  assert.ok(useClassPower(h,d.resources.find(r=>r.action==='rage').key))
  assert.equal(useClassPower(h,'classOption:wildRage:Орёл'),null)
  const raging=calculate(h)
  assert.ok(raging.wards.resist.includes('Огонь')&&!raging.wards.resist.includes('Излучение'))
  assert.equal(raging.flight,raging.speed)
  h.armor='Кожаный доспех'
  assert.equal(calculate(h).flight,undefined)
  tickEffects(h,100)
  assert.ok(useClassPower(h,'classOption:wildAspect:Пантера'))
  assert.equal(calculate(h).climb,d.speed)
  assert.ok(useClassPower(h,'classOption:wildAspect:Лосось'))
  assert.equal(calculate(h).swim,d.speed)
})

test('Wrath of the Sea spends Wild Shape and grants Stormborn only to the bearer while active',()=>{
  const h=hero('Круг моря',10)
  const pool=()=>calculate(h).resources.find(r=>r.action==='shape').left
  const start=pool(),d=calculate(h)
  assert.equal(d.swim,d.speed)
  assert.equal(d.flight,undefined)
  assert.ok(!d.wards.resist.includes('Холод'))
  assert.match(classMenu(h,d),/seaWrath:self/)
  assert.doesNotMatch(effectEditor(h,d),/Гнев морей/)
  assert.equal(useClassPower(h,'seaWrath:ally'),null)
  assert.ok(useClassPower(h,'seaWrath:self'))
  assert.equal(pool(),start-1)
  assert.equal(calculate(h).flight,d.speed)
  assert.deepEqual(calculate(h).wards.resist.sort(),['Звук','Холод','Электричество'].sort())
  tickEffects(h,100)
  assert.equal(calculate(h).flight,undefined)
  h.level=14
  h.spent={}
  const full=pool()
  assert.ok(useClassPower(h,'seaWrath:both'))
  assert.equal(pool(),full-2)
  assert.ok(useClassPower(h,'seaWrath:ally'))
  assert.equal(pool(),full-3)
  assert.equal(calculate(h).flight,undefined)
  assert.equal(useClassPower(h,'seaWrath:both'),null)
  assert.ok(h.effects.oceanGift)
  setCondition(h,'stunned',true)
  assert.equal(calculate(h).effects.oceanGift,undefined)
})

test('Roving, Thief climbing, stacked darkvision and blindsight are reflected in the sheet',()=>{
  const h=hero('Охотник',18)
  const d=calculate(h)
  assert.deepEqual([d.climb,d.swim,d.blindsight],[d.speed,d.speed,30])
  assert.match(sheet(h,d),/Слепое зрение/)
  setCondition(h,'grappled',true)
  assert.deepEqual([calculate(h).climb,calculate(h).swim],[0,0])
  const thief=calculate(hero('Вор',3))
  assert.equal(thief.climb,thief.speed)
  const shadow=calculate(hero('Воин тени',6,{path:Array(3).fill('ranger'),
    choices:{sub_ranger:side('ranger','Сумрачный охотник')}}))
  assert.equal(shadow.dark,120)
  assert.equal(calculate(hero('Теневое чародейство',3)).blindsight,10)
})
