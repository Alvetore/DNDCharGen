import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero,d20Test,changeHitPoints,damageRoll,rest,useClassPower} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {armorModels} from '../dnd-armorer.js'
import {fromLss,toLss} from '../lss.js'
import {getText} from '../lss-common.js'
import {editor,effectEditor,sheet} from '../views.js'

const job=classes.findIndex(j=>j.id==='artificer')
const subclass=classes[job].sub.findIndex(s=>s.name==='Бронник')
function make(level,armorModel,options={},choices={}){
  return readHero({...createHero(),race:3,bg:11,level,job,subclass,armor:'Латный доспех',shield:'no',
    gear:-1,noBgPack:true,...options,choices:{arcaneArmor:'yes',armorModel,...choices}})
}
const weapon=d=>d.attacks.find(a=>a.armorer)
const pool=(d,key)=>d.resources.find(r=>r.key===key)
const rolls=(d,kind,key)=>d20Test(d,kind,key,()=>7).rolls.length

test('only the enchanted suit grants the model, with the old on/off switch still supported',()=>{
  assert.equal(calculate(make(2,'Дредноут')).armorer,undefined)
  const h=make(3,undefined)
  let d=calculate(h)
  assert.equal(d.slow,false)
  assert.equal(d.armorer.model,'Дредноут')
  assert.equal(h.choices.arcaneSuit,h.armor)
  assert.match(editor(h,d,{step:6,query:'',queryFilter:''}),/choices.armorModel/)
  assert.match(sheet(h,d),/choices.armorStat/)
  assert.doesNotMatch(sheet(h,d,true),/choices.armor|data-action="armorPower"/)
  assert.doesNotMatch(effectEditor(h,d),/armorGiant|armorFlight/)
  h.armor='none'
  assert.equal(weapon(calculate(h)),undefined)
  h.armor='Латный доспех'
  assert.ok(weapon(calculate(h)))
  h.armor='Пластинчатый доспех'
  d=calculate(h)
  assert.equal(d.armorer.active,false)
  assert.equal(d.slow,true)
  h.choices.arcaneArmor='yes'
  assert.ok(weapon(calculate(h)))
  h.damage=d.hp
  h.deathFails=3
  assert.equal(calculate(h).armorer.active,false)
  assert.equal(h.choices.arcaneArmor,'no')
})

test('all three weapons scale by artificer level and allow the ordinary ability instead of Int',()=>{
  const entries=[
    ['Силовой разрушитель','Силовой','1к10','2к6',0],
    ['Метатель молний','Электричество','1к6','2к6',1],
    ['Звуковой удар','Звук','1к8','1к10',0]
  ]
  for(const [i,model] of armorModels.entries())for(const level of [3,8,9,14,15,20])for(const armorStat of ['int','base']){
    const [name,type,base,perfect,ordinary]=entries[i]
    const d=calculate(make(level,model,{}, {armorStat})),a=weapon(d)
    const stat=armorStat==='int'?3:ordinary,bonus=d.mods[stat]+Number(level>=9)
    assert.deepEqual([a.name,a.type,a.stat,a.attack],[name,type,stat,bonus+d.pb])
    assert.equal(a.damage,(level>=15?perfect:base)+(bonus>0?'+':'')+(bonus||''))
    assert.equal(damageRoll(a.damage).bonus,bonus)
    assert.equal(d20Test(d,'attack',0,()=>7).modifier,a.attack)
  }
})

test('Dreadnaught grants reach for ten rounds, with a space exception and perfected Strength rolls',()=>{
  for(const level of [3,15]){
    const h=make(level,'Дредноут',{}, {armorSize:'Огромный'})
    const base=calculate(h)
    assert.ok(useClassPower(h,'armorGiant'))
    const d=calculate(readHero(h))
    assert.equal(d.size,level>=15?'Огромный':'Большой')
    assert.equal(d.carry,base.carry*(level>=15?4:2))
    assert.match(weapon(d).properties,level>=15?/20 фт/:/15 фт/)
    for(const kind of ['check','saveRoll'])assert.equal(rolls(d,kind,0),level>=15?2:1)
    assert.equal(rolls(d,'attack',0),1)
    assert.equal(rolls(d,'skill','Атлетика'),level>=15?2:1)
    h.choices.armorSize='Нет места'
    assert.equal(calculate(h).size,base.size)
    assert.equal(calculate(h).armorer.reach,d.armorer.reach)
    tickEffects(h,10)
    assert.equal(calculate(h).armorer.reach,0)
    rest(h,calculate(h),false)
    assert.equal(h.spent.armorGiant,1)
    rest(h,calculate(h),true)
    assert.equal(pool(calculate(h),'armorGiant').left,Math.max(1,base.mods[3]))
  }
})

test('Infiltrator cancels noisy armor, adds five feet, Archery affects only hits and flight expires',()=>{
  const h=make(15,'Лазутчик')
  const d=calculate(h)
  assert.equal(d.speed,calculate(make(15,'Страж')).speed+5)
  assert.equal(rolls(d,'skill','Скрытность'),1)
  h.armor='Кожаный доспех'
  calculate(h)
  h.choices.arcaneArmor='yes'
  assert.deepEqual(d20Test(calculate(h),'skill','Скрытность',()=>7).notes,['Преимущество'])
  assert.ok(useClassPower(h,'armorFlight'))
  assert.equal(calculate(h).flight,2*d.speed)
  tickEffects(h)
  assert.equal(calculate(h).flight,undefined)
  assert.equal(useClassPower(make(14,'Лазутчик'),'armorFlight'),null)
  const fighter=classes.findIndex(c=>c.id==='fighter')
  const arch=calculate(make(18,'Лазутчик',{job:fighter,path:Array(15).fill('artificer'),subclass:0,style:'Стрельба'},
    {sub_artificer:subclass}))
  assert.ok(arch.activeStyles.includes('Стрельба'))
  assert.equal(weapon(arch).attack,arch.mods[3]+arch.pb+3)
  assert.equal(damageRoll(weapon(arch).damage).bonus,arch.mods[3]+1)
})

test('Guardian temp HP require bloodied, replace weaker HP, track damage, and end only with their source',()=>{
  const h=make(15,'Страж')
  const d=calculate(h)
  h.damage=Math.ceil(d.hp/2)-1
  assert.equal(useClassPower(h,'armorField'),null)
  h.damage++
  h.temp=20
  assert.equal(useClassPower(h,'armorField'),null)
  assert.equal(h.temp,20)
  h.temp=1
  assert.ok(useClassPower(h,'armorField'))
  assert.equal(h.temp,15)
  changeHitPoints(h,calculate(h),-4)
  assert.equal(h.choices.armorField,11)
  const next=readHero(h)
  h.armor='none'
  calculate(h)
  assert.equal(h.temp,0)
  next.temp=23
  next.armor='none'
  calculate(next)
  assert.equal(next.temp,23)
  assert.equal(d.armorer.dc,d.magic.sources.find(s=>s.jobId==='artificer').dc)
  assert.equal(useClassPower(make(14,'Страж'),'armorPull'),null)
  const q=make(15,'Страж')
  const n=pool(calculate(q),'armorPull').max
  for(let i=0;i<n;i++)assert.ok(useClassPower(q,'armorPull'))
  assert.equal(useClassPower(q,'armorPull'),null)
})

test('multiclass proficiency follows total level, armor bonuses and field follow only artificer levels',()=>{
  const h=make(18,'Страж',{job:classes.findIndex(c=>c.id==='wizard'),subclass:0,
    path:Array(8).fill('artificer')},{sub_artificer:subclass})
  const d=calculate(h)
  assert.equal(d.pb,6)
  assert.equal(d.armorer.levels,8)
  assert.equal(d.slow,false)
  assert.equal(d.untrained,false)
  assert.equal(weapon(d).bonus,0)
  assert.equal(weapon(d).attack,d.pb+d.mods[3])
  assert.equal(pool(d,'armorPull'),undefined)
  h.damage=Math.ceil(d.hp/2)
  assert.ok(useClassPower(h,'armorField'))
  assert.equal(h.temp,8)
})

test('LSS with and without forge24 restores a single live armor weapon, its power, and notes',()=>{
  for(const model of armorModels)for(const secondary of [false,true]){
    const other=secondary?{job:classes.findIndex(c=>c.id==='fighter'),subclass:0,path:Array(15).fill('artificer')}:{}
    const h=make(secondary?18:15,model,{...other,blocks:[{key:'traits',title:'Умения',text:'Заметка игрока'}]},
      {sub_artificer:subclass,armorSize:'Огромный',armorStat:'base'})
    const d=calculate(h)
    if(model==='Страж'){
      h.damage=Math.ceil(d.hp/2)
      assert.ok(useClassPower(h,'armorField'))
    }
    const key=d.armorer.power.key
    assert.ok(useClassPower(h,key))
    const expected=calculate(h),file=toLss(h)
    for(const native of [true,false]){
      if(!native)delete file.forge24
      const {hero:q,missing}=fromLss(file),actual=calculate(q)
      assert.deepEqual(missing,[])
      assert.deepEqual(weapon(actual),weapon(expected))
      assert.equal(actual.attacks.filter(a=>a.name===weapon(expected).name).length,1)
      assert.equal(actual.armorer.model,model)
      assert.equal(actual.armorer.baseSize,d.size)
      assert.deepEqual([actual.speed,actual.flight,actual.size],[expected.speed,expected.flight,expected.size])
      assert.equal(q.choices.armorField,h.choices.armorField)
      assert.deepEqual(pool(actual,key),pool(expected,key))
      const traits=getText(JSON.parse(toLss(q).data),'traits')
      assert.equal(traits.match(/Арканный доспех · /g)?.length,1)
      assert.match(traits,/Заметка игрока/)
      q.armor='none'
      assert.ok(!calculate(q).attacks.some(a=>a.name===weapon(expected).name))
    }
  }
})
