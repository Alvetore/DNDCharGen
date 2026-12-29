import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {wowFeats} from '../dnd-career.js'
import {spells,equipment} from '../catalog.js'
import {createHero,readHero,calculate,setCondition,d20Test,changeGear,rest} from '../rules.js'
import {damageAfter,tickEffects} from '../dnd-effects.js'
import {azerothAction,addDeferred,useAzeroth} from '../dnd-azeroth-feats.js'
import {healerKit,useHealerKit} from '../dnd-healer.js'
import {fromLss,toLss} from '../lss.js'
import {spellRolls} from '../dnd-spells.js'
import {saveContext,sheet,healerMenu,effectEditor} from '../views.js'

const hero=(wowOrigin='',feats=[],options={})=>readHero({...createHero(),wow:true,wowJob:false,wowRace:true,
  race:14,job:0,level:5,bg:11,choices:{wowOrigin},noBgPack:true,gear:-1,damage:16,
  rewards:feats.map((feat,i)=>({id:String(i),feat})),...options})
const use=(h,key,n)=>useAzeroth(h,calculate(h),key,()=>n)
test('bare LSS restores the exact level feat before score inversion and preserves mark flight',()=>{
  const h=readHero({...createHero(),bg:25,level:5,choices:{feat4:'Старшая метка бури'},
    focus:{id:'10286-gust-of-wind',level:2,left:9,self:false,markWind:true,checks:[]},
    rewards:[{id:'a',feat:'Лекарь'}]})
  const d=calculate(h),file=toLss(h)
  assert.equal(d.flight,60)
  for(const src of [JSON.parse(file.data),{...file,forge24:undefined}]){
    const back=fromLss(src).hero,stats=calculate(back)
    assert.equal(back.choices.feat4,'Старшая метка бури')
    assert.ok(back.focus.markWind)
    assert.equal(stats.flight,60)
    assert.deepEqual(stats.scores,d.scores)
    assert.equal(back.rewards.length,0)
    assert.ok(!stats.traits.includes('Лекарь'))
  }
  const edited=JSON.parse(file.data)
  edited.text.feats.value.data.content[3].content[0].text='Моя заметка'
  assert.equal(fromLss(edited).hero.choices.feat4,undefined)
})
test('all eleven Azeroth feat cards explain the effects and requirements offline',()=>{
  assert.equal(wowFeats.length,11)
  for(const feat of wowFeats){
    const e=book.get('feats/'+feat.id)
    assert.ok(e.brief.length>30,feat.name)
    assert.match(e.full,feat.kind==='origin'?/человек в кампании/:/4-й уровень/)
    assert.ok(e.full.length>140,feat.name)
  }
})
test('Arathi grants advantage only for Charm and records the recovery roll in long rests',()=>{
  const h=hero('Наследие арати'),d=calculate(h)
  assert.match(saveContext(d,4),/charmSave/)
  assert.equal(d20Test(d,'saveRoll',4,()=>8).rolls.length,1)
  assert.equal(d20Test(d,'charmSave',4,()=>8).rolls.length,2)
  assert.equal(use(h,'arathi',5),undefined)
  assert.equal(use(h,'arathi',2).total,2)
  assert.equal(use(h,'arathi',1),undefined)
  rest(h,d,false)
  assert.equal(h.choices.arathi,2)
  rest(h,calculate(h),true)
  assert.equal(h.choices.arathi,1)
  rest(h,calculate(h),true)
  assert.ok(use(h,'arathi',1))
})
test('Child of the Sea follows actual speed. Will suppresses only Incapacitated for one turn',()=>{
  const sea=hero('Дитя моря')
  sea.effects.haste=5
  const d=calculate(sea)
  assert.equal(d.swim,d.speed)
  assert.match(sheet(sea,d),/Задержка дыхания/)
  const h=hero('Воля к жизни')
  setCondition(h,'incapacitated',true)
  setCondition(h,'unconscious',true)
  assert.equal(use(h,'will'),undefined)
  setCondition(h,'unconscious',false)
  assert.ok(use(h,'will'))
  assert.equal(h.exhaustion,1)
  assert.ok(!calculate(h).conditions.has('incapacitated'))
  assert.doesNotMatch(effectEditor(h,calculate(h)),/data-value="willToSurvive"/)
  const back=fromLss(toLss(h)).hero
  assert.ok(!calculate(back).conditions.has('incapacitated'))
  tickEffects(back)
  assert.ok(calculate(back).conditions.has('incapacitated'))
})
test('Clearcasting is limited to force damage and critical spell attacks. Elemental riders are conditional',()=>{
  const h=hero('', ['Ясность мысли','Ледяные пальцы','Путь огня']),d=calculate(h)
  const src={stat:3,attack:5,dc:13},plan=en=>spellRolls(d,src,spells.find(s=>s.en===en))
  assert.ok(plan('Magic Missile').rolls.every(r=>r.spellFuel))
  assert.ok(!plan('Fireball').rolls.some(r=>r.spellFuel))
  assert.deepEqual(plan('Bigby’s Hand').rolls.map(r=>!!r.spellFuel),[true,false])
  assert.match(plan('Fire Bolt').notes.join(),/Путь огня/)
  assert.match(plan('Ray of Frost').notes.join(),/Ледяные пальцы/)
  assert.doesNotMatch(d20Test(d,'spellAttack',src,()=>19).notes.join(),/Ясность мысли/)
  assert.match(d20Test(d,'spellAttack',src,()=>20).notes.join(),/Ясность мысли/)
  assert.equal(use(h,'cold',2).total,d.pb*2)
  assert.equal(use(h,'fire',3).total,3)
})
test('Stagger reduces before resistance, ignores immunity and cannot loop on deferred force damage',()=>{
  const h=hero('', ['Пошатывание'])
  h.wards={resist:['Огонь'],immune:['Яд'],weak:[]}
  const d=calculate(h),hit=(n,type,source)=>damageAfter(d,n,type,undefined,source,()=>addDeferred(h))
  assert.equal(hit(10,'Яд'),0)
  assert.equal(h.choices.stagger,undefined)
  assert.equal(hit(10,'Огонь'),Math.floor((10-d.mods[1])/2))
  assert.equal(hit(1,''),0)
  assert.equal(h.choices.stagger,2)
  assert.ok(use(h,'cleanse'))
  assert.equal(use(h,'deferred',4).total,4)
  assert.equal(hit(4,'Силовой','deferred'),4)
  assert.equal(h.choices.stagger,1)
})
test('Elusive Brawler and a cocoon consume only chosen reactions. Temporary HP never stack',()=>{
  const h=hero('', ['Вёрткий задира','Окутывающий туман'])
  assert.ok(use(h,'dodge'))
  assert.equal(d20Test(calculate(h),'saveRoll',1,()=>5).rolls.length,2)
  tickEffects(h)
  assert.ok(use(h,'cocoon6',5))
  h.temp=6
  assert.equal(use(h,'self'),undefined)
  h.effects.slow=1
  assert.equal(azerothAction(h,calculate(h),'absorb'),undefined)
  tickEffects(h)
  assert.ok(use(h,'absorb'))
  assert.ok(use(h,'cocoon8',7))
  assert.ok(use(h,'self'))
  assert.equal(h.temp,7)
  assert.equal(h.choices.cocoon,undefined)
})
test('Healer uses target Hit Die plus PB, tracks kits separately from rests and never spends an ally die on self',()=>{
  const h=hero('', ['Лекарь'])
  const index=equipment.findIndex(e=>e.id==='232-healers-kit')
  assert.equal(healerKit(h,calculate(h)).left,0)
  changeGear(h,calculate(h),index,'takeGear')
  const d=calculate(h),left=()=>healerKit(h,calculate(h)).left
  assert.equal(left(),10)
  assert.match(healerMenu(h,d),/Союзнику в 5 фт/)
  assert.equal(useHealerKit(h,'ally6',()=>7),undefined)
  assert.equal(left(),10)
  assert.equal(useHealerKit(h,'ally8',()=>6).healed,6+d.pb)
  assert.equal(h.damage,16)
  assert.equal(h.spent.hitDice,undefined)
  assert.equal(useHealerKit(h,'hitDice',()=>4).healed,4+d.pb)
  assert.equal(h.damage,16-4-d.pb)
  assert.equal(h.spent.hitDice,1)
  rest(h,calculate(h),true)
  assert.equal(left(),8)
  for(let i=0;i<8;i++)assert.ok(useHealerKit(h,'stabilize').stabilized)
  assert.equal(useHealerKit(h,'stabilize'),undefined)
  changeGear(h,calculate(h),index,'dropGear')
  changeGear(h,calculate(h),index,'takeGear')
  assert.equal(left(),10)
  const other=hero('',[],{custom:'Комплект целителя × 2'})
  assert.equal(healerKit(other,calculate(other)).left,20)
  assert.equal(useHealerKit(other,'ally6',()=>1),undefined)
  assert.ok(useHealerKit(other,'stabilize'))
})
