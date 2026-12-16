import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells,backgrounds} from '../catalog.js'
import {book} from '../book.js'
import {createHero,readHero,calculate,changeSpell,spellLimit,outsideBard,convertSorcery,sorceryOptions,
  useClassPower,castSpell,castingOptions,d20Test,changeHitPoints,resolveFocus,rest} from '../rules.js'
import {applyCast,readBuff,stopFocus,extraDamage,timedSpell} from '../dnd-session.js'
import {changeSummonHP,saveSummon,summonPreset,summonForms,summonStats} from '../dnd-summons.js'
import {tickEffects} from '../dnd-effects.js'
import {toLss,fromLss} from '../lss.js'
import {editor,sheet,spellRows,rewardSpellOptions,classMenu,castMenu,summonMenu,buffMenu} from '../views.js'

function hero(id,level,sub,extra={}){
  const job=classes.findIndex(c=>c.id===id)
  const subclass=sub?classes[job].sub.findIndex(s=>s.name===sub):0
  assert.ok(job>=0&&subclass>=0)
  return {...createHero(),race:3,bg:11,job,level,subclass,...extra}
}
const spell=en=>spells.find(s=>s.en===en)
const ids=(...names)=>names.map(n=>spell(n).id)
const token=(en,g='prepared')=>'job|'+g+'|'+spell(en).id
const group=(h,key='prepared')=>calculate(h).magic.groups.find(g=>g.key===key)
const power=(h,action)=>calculate(h).resources.find(r=>r.action===action)
const roll=n=>n===20?12:2
const cast=(h,en,level,opts)=>applyCast(h,spell(en),level??spell(en).level,opts)
const load=h=>readHero(JSON.parse(JSON.stringify(h)))
const roundTrips=h=>[load(h),fromLss(toLss(h)).hero]
function creature(en,source,options={}){
  const key=[...book.values()].find(e=>e.cr&&e.en===en).key
  return {...summonPreset(key),key,spell:spell(source).id,...options}
}

test('builder filters combine background attributes, skill and feat, class, school and spell level including zero',()=>{
  const h=hero('bard',10,'Коллегия знаний'),d=calculate(h)
  const ui={step:2,world:'PH24',bgStat:'0',bgSkill:'Акробатика',bgFeat:'Музыкант'}
  const bg=editor(h,d,ui)
  assert.equal((bg.match(/data-action="bg"/g)||[]).length,1)
  assert.ok(bg.includes('data-value="'+backgrounds.findIndex(b=>b.name==='Артист')+'"'))
  assert.match(editor(h,d,{...ui,bgSkill:'Атлетика'}),/Совпадений нет/)
  assert.equal(h.bg,11)
  const g=group(h,'discoveries')
  const rows=spellRows(g,{spellLevel:'0',spellClass:'Волшебник',queryFilter:spell('Fire Bolt').school})
  assert.ok(rows.includes(spell('Fire Bolt').id))
  for(const name of ['Guidance','Fireball','Bless'])assert.ok(!rows.includes(spell(name).id))
  const gift=rewardSpellOptions('',[],'Жрец','1')
  assert.ok(gift.includes(spell('Bless').id)&&!gift.includes(spell('Guidance').id))
})
test('Lore gets two independent discoveries, not unrestricted prepared spells or cantrips',()=>{
  const h=hero('bard',6,'Коллегия знаний')
  assert.equal(group(h).pool.some(outsideBard),false)
  assert.equal(group(h,'cantrip').pool.some(outsideBard),false)
  const discoveries=group(h,'discoveries')
  assert.equal(discoveries.selected.length,2)
  assert.ok(discoveries.pool.includes(spell('Fireball')))
  assert.ok(!discoveries.pool.includes(spell('Hex')))
  h.picks.discoveries=ids('Fire Bolt','Bless')
  h.level=10
  assert.deepEqual(group(h,'discoveries').selected.map(s=>s.id),h.picks.discoveries)
  assert.match(spellLimit(group(h),spell('Bless')),/Уже выбрано/)
  assert.ok(!group(h,'cantrip').pool.includes(spell('Fire Bolt')))
  h.picks.cantrip=ids('Ray of Frost')
  assert.deepEqual(group(h,'cantrip').rejected,[spell('Ray of Frost').name])
  assert.deepEqual(h.picks.cantrip,ids('Ray of Frost'))
  assert.ok(!group(hero('bard',10),'discoveries'))
  assert.ok(!group(hero('bard',5,'Коллегия знаний'),'discoveries'))
  h.level=7
  h.picks.discoveries=ids('Banishment','Polymorph')
  assert.equal(group(h,'discoveries').selected.length,1)
  h.level=8
  assert.equal(group(h,'discoveries').selected.length,2)
})
test('Magical Secrets counts preparations plus replacements, tier unlocks and bard levels only',()=>{
  for(const [level,count] of [[10,2],[11,4],[12,5],[20,19]]){
    const h=hero('bard',level)
    assert.equal(group(h).bard.limits[0].max,count)
    assert.ok(group(h).selected.filter(outsideBard).length<=count)
  }
  const h=hero('bard',10)
  h.picks.prepared=ids('Cure Wounds','Bless','Shield','Fireball')
  const g=group(h)
  assert.equal(g.selected.length,3)
  assert.equal(g.rejected.length,1)
  assert.equal(h.picks.prepared.length,4)
  assert.equal(changeSpell(h,calculate(h).magic,g,spell('Fireball').id),false)
  assert.match(editor(h,calculate(h),{step:5,group:'prepared'}),/Тайны магии · 2\/2/)
  h.level=11
  h.picks.prepared=group(h).pool.filter(s=>s.level===6&&outsideBard(s)).slice(0,3).map(s=>s.id)
  assert.equal(group(h).selected.length,2)
  assert.equal(group(hero('fighter',11,null,{path:Array(10).fill('bard')}),'bard_prepared').bard.limits[0].max,2)
  assert.equal(group(hero('bard',11,null,{path:['wizard','wizard']})).bard,undefined)
})
test('sorcery exchanges respect point cap, slot cost, minimum class level and both rests',()=>{
  const h=hero('sorcerer',7)
  const points=()=>sorceryOptions(calculate(h)).points.left
  assert.equal(convertSorcery(h,'slot0'),false)
  assert.equal(convertSorcery(h,'create5'),false)
  assert.ok(convertSorcery(h,'create4'))
  assert.equal(points(),1)
  assert.equal(calculate(h).magic.slots[3],2)
  assert.ok(convertSorcery(h,'slot3'))
  assert.equal(points(),5)
  assert.equal(calculate(h).magic.slotPools[3].left,1)
  assert.ok(convertSorcery(h,'slot2'))
  assert.equal(points(),7)
  assert.ok(convertSorcery(h,'create3'))
  for(const b of roundTrips(h)){
    assert.deepEqual(calculate(b).magic.slots,[4,3,4,2])
    assert.equal(power(b,'points').left,2)
  }
  rest(h,calculate(h),false,true)
  assert.equal(points(),5)
  assert.equal(calculate(h).magic.slots[3],2)
  rest(h,calculate(h),true)
  assert.equal(points(),7)
  assert.deepEqual(calculate(h).magic.slots,[4,3,3,1])
  const pact=hero('sorcerer',6,null,{path:['warlock','warlock','warlock']})
  assert.ok(convertSorcery(pact,'create1'))
  assert.ok(convertSorcery(pact,'pact1'))
  assert.equal(power(pact,'points').left,3)
  assert.equal(convertSorcery(pact,'create3'),false)
})
test('class powers spend the correct pool, heal, restore inspiration and boost sorcerer spells only',()=>{
  const f=hero('fighter',4)
  const wind=power(f,'wind')
  assert.equal(useClassPower(f,wind.key),null)
  f.damage=11
  assert.match(useClassPower(f,wind.key,()=>5),/хитов 9/)
  assert.equal(f.damage,2)
  assert.equal(power(f,'wind').left,wind.max-1)
  const b=hero('bard',5)
  assert.match(useClassPower(b,power(b,'inspire').key),/1к8/)
  assert.ok(useClassPower(b,'bard:slot0'))
  assert.equal(useClassPower(b,'bard:slot0'),null)
  assert.equal(b.spent.slot0,1)
  const h=hero('sorcerer',8,null,{path:['wizard']})
  const src=calculate(h).magic.sources
  const key=power(h,'innate').key
  assert.ok(useClassPower(h,key))
  assert.equal(useClassPower(h,key),null)
  const d=calculate(h)
  src.forEach((s,i)=>{
    const innate=s.jobId==='sorcerer'
    assert.equal(d.magic.sources[i].dc,s.dc+Number(innate))
    assert.equal(d20Test(d,'spellAttack',i,roll).rolls.length,innate?2:1)
  })
  tickEffects(h,10)
  assert.ok(useClassPower(h,key))
  tickEffects(h,10)
  assert.ok(useClassPower(h,key))
  assert.equal(power(h,'points').left,5)
  assert.match(classMenu(h,calculate(h)),/Врождённое чародейство/)
})
test('casting sets concentration, damage queues saves even against temporary HP, failure drops only this caster',()=>{
  const h=hero('cleric',15)
  h.picks.prepared=ids('Bless')
  const t=token('Bless')
  assert.match(castMenu(castingOptions(h,calculate(h),t)),/спасбросок Телосложения/)
  assert.ok(castSpell(h,t,'slot0'))
  assert.equal(h.focus.left,10)
  assert.equal(h.spent.slot0,1)
  h.buffs.push(readBuff({kind:'bless',left:5,source:'Ира'}))
  h.temp=200
  for(const n of [3,25,100])changeHitPoints(h,calculate(h),-n)
  assert.deepEqual(h.focus.checks,[10,12,30])
  const d=calculate(h)
  const result=resolveFocus(h,'roll',roll)
  assert.equal(result.test.total,12+d.saves[2]+2)
  assert.ok(result.success)
  assert.equal(resolveFocus(h,'keep').dc,12)
  for(const b of roundTrips(h)){
    assert.deepEqual(b.focus,h.focus)
    assert.deepEqual(b.buffs,h.buffs)
  }
  assert.equal(resolveFocus(h,'fail').success,false)
  assert.equal(h.focus,null)
  assert.equal(calculate(h).effects.bless,true)
  assert.ok(castSpell(h,token('Shield of Faith',''),'slot0',{self:false}))
  assert.equal(calculate(h).effects.faith,undefined)
  h.focus.self=true
  assert.equal(calculate(h).effects.faith,true)
  h.conditions.push('stunned')
  calculate(h)
  assert.equal(h.focus,null)
})
test('concentration durations cover the catalogue, replacements and exceptions protect the correct spells',()=>{
  const h=hero('ranger',13)
  for(const s of spells.filter(timedSpell)){
    applyCast(h,s,s.level)
    assert.equal(h.focus.id,s.id)
    assert.ok(h.focus.left>=1&&h.focus.left<=14400)
  }
  cast(h,"Hunter's Mark",5)
  assert.equal(h.focus.left,14400)
  changeHitPoints(h,calculate(h),-2)
  assert.equal(h.focus.checks.length,0)
  assert.equal(extraDamage(calculate(h),{}).length,1)
  h.focus.self=false
  assert.deepEqual(extraDamage(calculate(h),{}),[])
  cast(h,'Hex',2)
  assert.equal(h.focus.left,2400)
  assert.equal(extraDamage(calculate(h),{save:'Лов'}).length,0)
  changeHitPoints(h,calculate(h),-2)
  assert.equal(h.focus.checks.length,1)
  cast(h,'Bestow Curse',5)
  assert.equal(h.focus.kind,'hex')
  cast(h,'Invisibility')
  assert.equal(d20Test(calculate(h),'attack',0,roll).rolls.length,2)
  cast(h,'Fire Bolt')
  assert.equal(h.focus,null)
  cast(h,'Haste')
  changeHitPoints(h,calculate(h),-999)
  assert.equal(h.focus,null)
})
test('conditional spell benefits apply to the selected weapon, target or save, and end with focus',()=>{
  const h=hero('wizard',14)
  const before=calculate(h)
  const weapon=before.attacks[0].name
  cast(h,'Elemental Weapon',7,{choice:'Огонь',weapon})
  const d=calculate(load(h))
  assert.equal(d.attacks[0].attack,before.attacks[0].attack+3)
  assert.equal(d.attacks[1].attack,before.attacks[1].attack)
  assert.equal(extraDamage(d,d.attacks[0])[0][3],3)
  cast(h,'Conjure Minor Elementals',5)
  const a=calculate(h)
  assert.equal(a.attacks[0].attack,before.attacks[0].attack)
  assert.equal(extraDamage(a,a.attacks[0])[0][3],3)
  cast(h,'Circle of Power')
  assert.equal(d20Test(calculate(h),'magicSave',2,roll).rolls.length,2)
  assert.equal(d20Test(calculate(h),'saveRoll',2,roll).rolls.length,1)
  cast(h,'Haste')
  assert.equal(calculate(h).ac,before.ac+2)
  assert.equal(calculate(h).speed,before.speed*2)
  rest(h,calculate(h),true)
  assert.equal(calculate(h).ac,before.ac)
})
test('familiar forms, single companion rule and chain master reaction use character abilities',()=>{
  const h=hero('wizard',4)
  const owl=creature('Owl','Find Familiar')
  const imp=creature('Imp','Find Familiar')
  assert.equal(saveSummon(h,calculate(h),imp),false)
  assert.ok(saveSummon(h,calculate(h),owl))
  assert.equal(saveSummon(h,calculate(h),owl),false)
  assert.equal(summonStats(calculate(h),h.summons[0]).canAttack,false)
  const w=hero('warlock',6,null,{choices:{warlock0:'Договор цепи',warlock1:'Облачение хозяина цепи'}})
  const d=calculate(w)
  assert.ok(summonForms(d,imp.spell).some(e=>e.en==='Imp'))
  assert.ok(saveSummon(w,d,{...imp,move:'swim'}))
  const s=summonStats(d,w.summons[0])
  assert.equal(s.dc,d.magic.sources[0].dc)
  assert.match(s.speed,/Плавание 40/)
  assert.equal(s.canAttack,true)
  changeSummonHP(w,d,0,-5,'Огонь',true)
  assert.equal(w.summons[0].lost,2)
})
test('necromancer applies different features to animated undead and a skeletal familiar, including slot healing',()=>{
  const h=hero('wizard',6,'Некромант')
  const d=calculate(h)
  const familiar=creature('Skeleton','Find Familiar')
  const skeleton=creature('Skeleton','Animate Dead')
  assert.ok(saveSummon(h,d,familiar))
  assert.ok(saveSummon(h,d,skeleton))
  const stats=i=>summonStats(calculate(h),h.summons[i])
  assert.equal(stats(0).hp,familiar.hp)
  assert.equal(stats(0).canAttack,true)
  assert.equal(stats(1).hp,skeleton.hp+d.mods[3]+3)
  assert.equal(stats(1).extra,d.mods[3])
  h.summons[1].near=false
  assert.equal(stats(1).extra,0)
  h.summons[1].near=true
  changeSummonHP(h,d,1,-11)
  const t=token('Animate Dead','')
  const cast=castingOptions(h,calculate(h),t)
  assert.equal(cast.undead[0].index,1)
  assert.ok(castSpell(h,t,cast.options.find(o=>!o.pool?.level).method,{heal:1}))
  assert.equal(h.summons[1].lost,11)
  assert.ok(castSpell(h,t,'slot2',{heal:1}))
  assert.equal(h.summons[1].lost,2)
  for(const b of roundTrips(h))assert.deepEqual(b.summons,h.summons)
})
test('a split conjuration has independent temporary hp, damage resistance and shared focus lifetime',()=>{
  const h=hero('wizard',14,'Призыватель')
  cast(h,'Summon Fey',5)
  const d=calculate(h)
  const row={spell:h.focus.id,slotted:true,level:5,name:'Дух',hp:41,ac:15,bound:true,split:true}
  assert.ok(saveSummon(h,d,row))
  assert.equal(h.summons.length,2)
  assert.equal(summonStats(d,h.summons[0]).hp,20)
  assert.equal(power(h,'split').left,0)
  assert.equal(saveSummon(h,d,row),false)
  assert.ok(useClassPower(h,'split:slot4'))
  changeSummonHP(h,d,0,-11,'Огонь')
  assert.deepEqual(h.summons.map(s=>s.temp),[23,28])
  changeSummonHP(h,d,1,-30,'Психический')
  assert.equal(h.summons[1].lost,2)
  changeSummonHP(h,d,1,-4,'Огонь')
  assert.equal(h.summons[1].lost,6)
  changeHitPoints(h,d,-6)
  assert.deepEqual(h.focus.checks,[])
  assert.ok(saveSummon(h,d,creature('Owl','Find Familiar')))
  const b=load(h)
  assert.deepEqual(b.summons,h.summons)
  stopFocus(b)
  assert.deepEqual(b.summons.map(s=>s.name),['Сова'])
})
test('import validates session state and all user-supplied menu strings are escaped',()=>{
  const h=hero('bard',6)
  h.buffs=[{kind:'__proto__',left:0},{kind:'custom',name:'<script>',scope:'ac',mode:'die',value:4,left:0},
    {kind:'custom',name:'<script>',scope:'all',mode:'flat',value:3,left:0}]
  h.summons=[{name:'<script>',hp:12,ac:10,bound:true},{name:'Лишний',hp:-2,ac:12}]
  h.focus={id:'bad',level:2,left:50}
  const b=load(h),d=calculate(b)
  assert.equal(b.buffs.length,1)
  assert.equal(b.summons.length,1)
  assert.equal(b.summons[0].bound,false)
  assert.equal(b.focus,null)
  assert.doesNotMatch(sheet(b,d)+summonMenu(b,d)+buffMenu(b),/<script>/)
  assert.ok(!sheet(b,d,true).includes('data-action="powers"'))
})
test('a custom modifier on a spell follows only its own concentration, including on reload',()=>{
  const h=hero('wizard',5)
  cast(h,'Web')
  h.focus.bonus=readBuff({kind:'custom',name:spell('Web').name,scope:'attack',mode:'flat',value:3,left:0})
  const restored=load(h)
  const d=calculate(restored)
  assert.equal(d20Test(d,'attack',0,roll).total,12+d.attacks[0].attack+3)
  assert.equal(d20Test(d,'saveRoll',1,roll).total,12+d.saves[1])
  cast(restored,'Haste')
  assert.equal(d20Test(calculate(restored),'attack',0,roll).total,12+d.attacks[0].attack)
})
test('timers, conditions, guidance, custom dice and advantage affect only matching checks',()=>{
  const h=hero('druid',5)
  h.conditions=['poisoned']
  h.conditionRounds.poisoned=1
  h.buffs=[readBuff({kind:'custom',name:'Точность',scope:'skill',skill:'Атлетика',mode:'die',value:6,left:2}),
    readBuff({kind:'enhance',choice:'0',left:0})]
  cast(h,'Guidance',0,{choice:'Атлетика'})
  const d=calculate(h)
  const test=d20Test(d,'skill','Атлетика',roll)
  assert.equal(test.rolls.length,1)
  assert.equal(test.total,12+d.skillBonus['Атлетика']+4)
  assert.equal(d20Test(d,'skill','Скрытность',roll).total,12+d.skillBonus['Скрытность'])
  const b=load(h)
  tickEffects(b)
  assert.deepEqual(b.conditions,[])
  assert.equal(d20Test(calculate(b),'skill','Атлетика',roll).rolls.length,2)
  tickEffects(b,9)
  assert.equal(b.focus,null)
  assert.equal(b.buffs.length,1)
  assert.equal(b.buffs[0].left,0)
})
