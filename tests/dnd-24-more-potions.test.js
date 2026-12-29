import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {species} from '../species.js'
import {wowFolk} from '../dnd-career.js'
import {calculate,castingRestriction,changeHitPoints,createHero,d20Test,preparePotion,readHero,rest,setCondition} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {applyCast} from '../dnd-session.js'
import {potionActions,potionChoices,resolvePotionAction} from '../dnd-potions.js'
import {toLss,fromLss} from '../lss.js'

const bottles=new Map([...book.values()].filter(e=>e.magicItem&&e.kind==='Зелье').map(e=>[parseInt(e.key.slice(6)),e.key]))
const key=id=>bottles.get(id)
const hero=(ids,extra={})=>readHero({...createHero(),race:0,bg:11,level:15,job:classes.findIndex(c=>c.id==='wizard'),
  armor:'none',shield:'no',wowRace:false,wowJob:false,wow:ids.includes(22168),
  magicItems:ids.map(id=>({key:key(id),quantity:2})),...extra})
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const options=(h,id,d=calculate(h))=>potionChoices(d.magicGear.items.find(m=>m.id===key(id)),d)
const use=(h,id,index=0)=>preparePotion(h,key(id),options(h,id)[index]?.key)
const count=(h,id)=>calculate(h).magicGear.items.find(m=>m.id===key(id))?.quantity||0
const action=(h,key)=>potionActions(h,calculate(h)).find(a=>a.key===key)
const resolve=(h,key,roll)=>resolvePotionAction(h,calculate(h),key,roll,setCondition)
const noDice=()=>assert.fail('unexpected roll')

test('ethereal and slippery oils respect size at confirmation, with a single-vial area alternative',()=>{
  const h=hero([16002,16004])
  const before=use(h,16002)
  h.effects.potionGrowth=100
  assert.equal(calculate(h).size,'Большой')
  assert.equal(before.apply(noDice),undefined)
  assert.equal(count(h,16002),2)
  assert.equal(options(h,16002)[0].cost,2)
  assert.ok(use(h,16002).apply(noDice))
  assert.equal(count(h,16002),0)
  assert.equal(h.effects.potionEthereal,600)
  assert.deepEqual(options(h,16004).map(o=>o.cost),[2,1])
  assert.ok(use(h,16004,1).apply(noDice))
  assert.equal(h.effects.potionGrease,4800)
  assert.equal(h.effects.potionFreedom,undefined)
  assert.equal(use(h,16004),undefined)
  assert.equal(count(h,16004),1)
  tickEffects(h,100)
  assert.ok(use(h,16004).apply(noDice))
  h.effects.slow=1
  const d=calculate(reload(h))
  assert.ok(d.magicGear.freeAction)
  assert.equal(d.swim,d.speed)
  assert.equal(d.speed,30)
  tickEffects(h,4700)
  assert.equal(h.effects.potionEthereal,undefined)
  assert.equal(h.effects.potionGrease,undefined)
  assert.equal(h.effects.potionFreedom,100)
  tickEffects(h,100)
  assert.equal(calculate(h).swim,undefined)
})

test('Fire Breath makes only three four-die attacks, with no free uses after a reload or expiry',()=>{
  const h=hero([16027])
  assert.ok(use(h,16027).apply(noDice))
  assert.equal(action(h,'fire').dice[0].count,4)
  assert.equal(resolve(h,'fire',()=>7),undefined)
  assert.equal(h.choices.potionFireUses,3)
  const faces=[1,2,3,5]
  assert.match(resolve(h,'fire',()=>faces.shift()),/11.*5$/)
  const back=fromLss(toLss(h)).hero
  assert.equal(back.choices.potionFireUses,2)
  assert.ok(resolve(back,'fire',()=>4))
  assert.ok(resolve(back,'fire',()=>5))
  assert.equal(resolve(back,'fire',noDice),undefined)
  assert.equal(back.effects.potionFire,undefined)
  assert.ok(use(back,16027).apply(noDice))
  assert.equal(count(back,16027),0)
  assert.ok(action(back,'fire'))
  tickEffects(back,600)
  assert.equal(action(back,'fire'),undefined)
  assert.equal(back.choices.potionFireUses,undefined)
})

test('dragon breath remembers its chosen element and neither consumes nor replaces concentration',()=>{
  const h=hero([21165])
  const spell=spells.find(s=>s.en==='Web')
  applyCast(h,spell,2)
  const types=options(h,21165).map(o=>o.type)
  assert.deepEqual(types,['Кислота','Огонь','Холод','Электричество','Яд'])
  for(const [index,type] of types.entries()){
    const copy=reload(h)
    assert.ok(use(copy,21165,index).apply(noDice))
    const back=reload(copy)
    assert.equal(back.focus.id,spell.id)
    assert.equal(action(back,'dragon').type,type)
    assert.deepEqual(action(back,'dragon').dice,[{count:3,sides:6}])
    assert.match(resolve(back,'dragon',()=>3),/9.*4$/)
    setCondition(back,'incapacitated',true)
    assert.equal(resolve(back,'dragon',noDice),undefined)
    setCondition(back,'incapacitated',false)
    tickEffects(back,9)
    assert.ok(resolve(back,'dragon',()=>3))
    tickEffects(back)
    assert.equal(resolve(back,'dragon',noDice),undefined)
  }
})

test('the first sight triggers love only during the window, without shortening an existing condition',()=>{
  const h=hero([16013])
  assert.ok(use(h,16013).apply(noDice))
  assert.ok(!h.conditions.includes('charmed'))
  setCondition(h,'blinded',true)
  assert.equal(resolve(h,'love',noDice),undefined)
  tickEffects(h,100)
  setCondition(h,'blinded',false)
  assert.equal(action(h,'love'),undefined)
  assert.ok(use(h,16013).apply(noDice))
  tickEffects(h,99)
  const back=reload(h)
  assert.ok(resolve(back,'love',noDice))
  assert.equal(action(back,'love'),undefined)
  assert.equal(back.conditionRounds.charmed,600)
  tickEffects(back,600)
  assert.ok(!back.conditions.includes('charmed'))
  setCondition(h,'charmed',true)
  assert.ok(resolve(h,'love',noDice))
  assert.ok(h.conditions.includes('charmed'))
  assert.equal(h.conditionRounds.charmed,undefined)
})

test('poison applies damage once with normal resistance and temporary HP, then awaits a separate save',()=>{
  const h=hero([16038,15921],{temp:2,wards:{resist:['Яд']}})
  applyCast(h,spells.find(s=>s.en==='Web'),2)
  const bad=use(h,16038)
  assert.equal(bad.apply(()=>0),undefined)
  assert.equal(count(h,16038),2)
  const plan=use(h,16038)
  assert.deepEqual(plan.dice.map(x=>[x.count,x.sides]),[[4,6]])
  assert.match(plan.apply(()=>4),/16.*8/)
  assert.equal(plan.apply(noDice),undefined)
  assert.equal(h.damage,6)
  assert.equal(h.temp,0)
  assert.deepEqual(h.focus.checks,[10])
  assert.equal(use(h,16038),undefined)
  assert.ok(!h.conditions.includes('poisoned'))
  const back=reload(h)
  assert.equal(resolve(back,'poison',{total:NaN}),undefined)
  assert.ok(action(back,'poison'))
  assert.match(resolve(back,'poison',{total:12}),/Отравленный/)
  assert.equal(back.conditionRounds.poisoned,600)
  assert.equal(resolve(back,'poison',{total:13}),undefined)
  assert.ok(use(back,15921).apply(noDice))
  assert.ok(!back.conditions.includes('poisoned'))
  assert.ok(use(back,16038).apply(()=>2))
  assert.match(resolve(back,'poison',{total:13}),/Успех/)
  assert.ok(!back.conditions.includes('poisoned'))
})

test('immunity to poison damage and immunity to the condition are independent',()=>{
  const h=hero([16038],{wards:{immune:['Яд']}})
  assert.ok(use(h,16038).apply(()=>4))
  assert.equal(h.damage,0)
  assert.ok(action(h,'poison'))
  const amulet=[...book.values()].find(e=>e.en==='Periapt of Proof against Poison'&&e.magicItem)
  const back=hero([16038])
  back.magicItems.push({key:amulet.key,equipped:true})
  if(amulet.attune)back.attunements.push({name:amulet.name,checked:true})
  assert.ok(use(back,16038).apply(()=>4))
  assert.equal(back.damage,0)
  assert.equal(action(back,'poison'),undefined)
})

test('poison uses a Constitution save with ancestry advantage, Bless and standard modifiers',()=>{
  for(const [id,line,advantage] of [['dwarf',0,true],['warforged',0,true],['wow/dwarf',0,true],
    ['wow/earthen',0,true],['wow/gnome',1,true],['wow/gnome',0,false],['human',0,false]]){
    const wow=id.startsWith('wow/')
    const race=(wow?wowFolk:species).findIndex(r=>r.id===id)
    const h=hero([16038],{wow,wowRace:wow,race,line,effects:{bless:1},exhaustion:1})
    assert.ok(use(h,16038).apply(()=>3))
    const d=calculate(h)
    const dice=[2,18]
    const check=d20Test(d,'poisonSave',2,n=>n===20?dice.shift():3)
    assert.deepEqual(check.rolls,advantage?[2,18]:[2],id)
    assert.equal(check.total,(advantage?18:2)+d.saves[2]-2+3,id)
    assert.ok(resolve(h,'poison',check))
    assert.equal(h.conditions.includes('poisoned'),check.total<13,id)
  }
})

test('longevity reduces physical age down to 13, cumulates its risk and preserves descriptive text',()=>{
  const h=hero([16036],{age:'18 лет'})
  assert.deepEqual(use(h,16036).dice.map(x=>x.sides),[6])
  assert.ok(use(h,16036).apply(()=>6))
  assert.equal(h.age,'13 лет')
  const back=reload(h)
  assert.deepEqual(use(back,16036).dice.map(x=>x.sides),[100,6])
  assert.equal(use(back,16036).apply(()=>0),undefined)
  assert.equal(back.choices.longevity,1)
  assert.ok(use(back,16036).apply(n=>n===100?10:2))
  assert.equal(back.age,'21 год')
  assert.equal(back.choices.longevity,2)
  assert.ok(use(h,16036).apply(n=>n===100?11:3))
  assert.equal(h.age,'13 лет')
  const text=hero([16036],{age:'Выглядит на 36 лет'})
  assert.match(use(text,16036).apply(()=>4),/вручную/)
  assert.equal(text.age,'Выглядит на 36 лет')
})

test('Noggenfogger outcomes grant breathing relief, reduce size or slow falls for the rolled duration',()=>{
  for(const [face,effect] of [[1,'potionSkeleton'],[2,'potionSkeleton'],[3,'potionDiminution'],[4,'potionDiminution'],[5,'potionFeather'],[6,'potionFeather']]){
    const h=hero([22168])
    assert.ok(use(h,22168).apply(n=>n===6?face:3))
    const back=reload(h),d=calculate(back)
    assert.equal(!!d.magicGear.noBreath,face<=2)
    assert.equal(d.size,effect==='potionDiminution'?'Маленький':'Средний')
    assert.equal(back.effects[effect],face>4?100:1800)
    tickEffects(back,back.effects[effect])
    assert.equal(back.effects[effect],undefined)
  }
})

test('gaseous form permits hovering flight only, suppresses prone, and ends at zero HP',()=>{
  const h=hero([16029,16027],{conditions:['prone']})
  assert.ok(use(h,16029).apply(noDice))
  const d=calculate(h)
  assert.equal(d.speed,0)
  assert.equal(d.flight,10)
  assert.ok(d.magicGear.hover)
  assert.equal(d.swim,undefined)
  assert.equal(d.climb,undefined)
  assert.ok(!d.conditions.has('prone'))
  for(const t of ['Дробящий','Колющий','Рубящий'])assert.ok(d.wards.resist.includes(t))
  for(const i of [0,1,2,3,4,5])assert.equal(d20Test(d,'saveRoll',i,()=>10).rolls.length,i<3?2:1)
  assert.ok(castingRestriction(h,d,spells.find(s=>s.en==='Web')))
  assert.equal(use(h,16027),undefined)
  assert.ok(changeHitPoints(h,d,-d.hp))
  assert.equal(calculate(h).effects.potionGas,undefined)
  assert.equal(use(h,16029),undefined)
})

test('exporting in gaseous form cannot erase a custom weapon or leave Speed at zero',()=>{
  const h=hero([16029],{attacks:[{name:'Длинный лук +1',stat:1,trained:true,bonus:1,damage:'1к8+2',type:'Колющий',notes:'Подарок'}]})
  const speed=calculate(h).speed
  assert.ok(use(h,16029).apply(noDice))
  const file=toLss(h)
  for(const src of [{...file,forge24:undefined},JSON.parse(file.data)]){
    const bare=fromLss(src).hero
    assert.deepEqual(bare.attacks.find(a=>a.name===h.attacks[0].name),h.attacks[0])
    assert.equal(bare.effects.potionGas,600)
    assert.equal(calculate(bare).speed,0)
    tickEffects(bare,600)
    assert.equal(calculate(bare).speed,speed)
  }
  const back=fromLss(file).hero
  assert.deepEqual(back.attacks,h.attacks)
  assert.equal(back.effects.potionGas,600)
  tickEffects(back,600)
  assert.equal(calculate(back).speed,speed)
})

test('animal friendship is cast at level three without spending slots and expires after 24 hours',()=>{
  const h=hero([16022])
  setCondition(h,'incapacitated',true)
  assert.equal(use(h,16022),undefined)
  setCondition(h,'incapacitated',false)
  h.buffs.push({kind:'invisible',left:20,source:'Союзник',choice:''})
  const before=calculate(h).magic.slotPools.map(p=>p.left)
  assert.match(use(h,16022).apply(noDice),/3-м уровне.*3 Зверей.*13/)
  assert.ok(!calculate(h).conditions.has('invisible'))
  assert.deepEqual(calculate(h).magic.slotPools.map(p=>p.left),before)
  assert.equal(h.effects.potionAnimals,14400)
  rest(h,calculate(h),true)
  assert.equal(h.effects.potionAnimals,9600)
  tickEffects(h,9600)
  assert.equal(h.effects.potionAnimals,undefined)
})
