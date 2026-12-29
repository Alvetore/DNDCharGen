import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells} from '../catalog.js'
import {createHero,readHero,calculate,rest,useClassPower,castingOptions,castSpell,changeHitPoints,d20Test,spend} from '../rules.js'
import {interventionSpells,portents,recordPortents,usePortent,tidesRoll,classSurvival} from '../dnd-class-actions.js'
import {classMenu,castMenu} from '../views.js'
import {spellRolls} from '../dnd-spells.js'
import {fromLss,toLss} from '../lss.js'

function hero(name,level=20,props={}){
  const job=classes.findIndex(c=>c.sub.some(s=>s.name===name))
  const subclass=classes[job].sub.findIndex(s=>s.name===name)
  return readHero({...createHero(),race:3,bg:11,level,job,subclass,...props})
}
const resource=(h,key)=>calculate(h).resources.find(r=>r.key===key)
const spell=name=>spells.find(s=>s.en===name)
const missile='job|prepared|'+spell('Magic Missile').id

test('Warrior of the Gods rolls only the chosen d12s, caps healing and tracks Barbarian levels',()=>{
  for(const [level,n] of [[3,4],[5,4],[6,5],[12,6],[17,7]]){
    const h=hero('Путь фанатика',level,{damage:9})
    assert.equal(resource(h,'zealotHeal').max,n)
    assert.match(classMenu(h,calculate(h)),/zealotHeal:2/)
    assert.equal(useClassPower(h,'zealotHeal:'+(n+1)),null)
    assert.equal(useClassPower(h,'zealotHeal:1',()=>13),null)
    assert.ok(useClassPower(h,'zealotHeal:2',s=>{assert.equal(s,12);return 7}))
    assert.equal(h.damage,0)
    assert.equal(useClassPower(h,'zealotHeal:1'),null)
    rest(h,calculate(h),false)
    assert.equal(resource(h,'zealotHeal').left,n-2)
    rest(h,calculate(h),true)
    assert.equal(resource(h,'zealotHeal').left,n)
  }
})

test('Relentless Rage and Strength of the Grave cannot trigger through temporary HP or instant death',()=>{
  const h=hero('Путь фанатика',11,{effects:{rage:5},temp:7}),d=calculate(h)
  assert.equal(classSurvival(h,d,'rage',d.hp),undefined)
  assert.equal(classSurvival(h,d,'rage',2*d.hp+7),undefined)
  assert.equal(changeHitPoints(h,d,-d.hp-7,false,'',null,{survive:'rage',dc:9,total:10}),false)
  assert.equal(h.temp,7)
  assert.equal(changeHitPoints(h,d,-d.hp-7,false,'',null,{survive:'rage',dc:10,total:10}),true)
  assert.equal(d.hp-h.damage,22)
  assert.equal(classSurvival(h,calculate(h),'rage',22).dc,15)
  rest(h,calculate(h),false)
  assert.equal(h.spent.rageSave,undefined)
  for(const pass of [false,true]){
    const s=hero('Теневое чародейство',9),stats=calculate(s)
    s.damage=stats.hp-1
    assert.equal(classSurvival(s,stats,'grave',10).dc,15)
    assert.ok(changeHitPoints(s,stats,-10,false,'',null,{survive:'grave',dc:15,total:pass?15:14}))
    assert.equal(stats.hp-s.damage,pass?9+stats.mods[5]:0)
    assert.equal(resource(s,'grave').left,pass?0:1)
  }
})

test('Portent retains predictions through reload and short rest, skips d20 dice and resets on long rest',()=>{
  const h=hero('Прорицатель',14),d=calculate(h),r=resource(h,'portent')
  assert.equal(resource(hero('Прорицатель',13),'portent').max,2)
  assert.equal(recordPortents(h,r,[0,14,20]),false)
  assert.ok(recordPortents(h,r,[3,14,20]))
  assert.equal(recordPortents(h,r,[1,1,1]),false)
  const value=usePortent(h,d,1)
  assert.equal(value,14)
  assert.equal(usePortent(h,d,0),undefined)
  assert.equal(d20Test(d,'saveRoll',2,Object.assign(()=>assert.fail(),{portent24:value})).face,14)
  const copy=readHero(h)
  rest(copy,calculate(copy),false)
  assert.deepEqual(portents(copy,resource(copy,'portent')),[3,20,14])
  assert.match(useClassPower(copy,'portent:1'),/20/)
  assert.equal(resource(copy,'portent').left,1)
  rest(copy,calculate(copy),true)
  assert.deepEqual(portents(copy,resource(copy,'portent')),[])
  assert.equal(resource(copy,'portent').left,3)
})

test('Divine Intervention offers unprepared Cleric spells and Wish only at 20, preserving the 2d4 rest delay',()=>{
  const h=hero('Домен войны',10),d=calculate(h),list=interventionSpells(h,d)
  const key=name=>'job|intervention|'+spell(name).id
  assert.ok(list.length>50)
  assert.ok(list.every(s=>s.level<=5&&s.classes.includes('Жрец')&&!s.info.startsWith('Реакция')))
  assert.equal(castingOptions(h,d,key('Wish')),null)
  assert.equal(castingOptions(h,d,key('Fireball')),null)
  assert.match(classMenu(h,d),/name="intervention"/)
  const unused=list.find(s=>s.level===5&&!d.magic.groups.some(g=>g.selected.includes(s)))
  const token='job|intervention|'+unused.id
  assert.ok(castSpell(h,token,'intervention'))
  assert.equal(castSpell(h,token,'intervention'),null)
  assert.ok(calculate(h).magic.slotPools.every(s=>s.left===s.max))
  const high=hero('Домен войны')
  assert.equal(castSpell(high,key('Wish'),'intervention',{wish:[0,1]}),null)
  assert.match(castSpell(high,key('Wish'),'intervention',{wish:[3,2]}),/отдыхов 5/)
  assert.equal(fromLss(toLss(high,calculate(high))).hero.spent.intervention,5)
  rest(high,calculate(high),false)
  for(let n=5;n>=1;n--){
    assert.equal(resource(high,'intervention').wait,n)
    assert.equal(resource(high,'intervention').left,0)
    rest(high,calculate(high),true)
  }
  assert.equal(resource(high,'intervention').left,1)
})

test('Tides of Chaos grants advantage on demand and a subsequent slotted Sorcerer spell restores it with a surge',()=>{
  for(const n of [5,14]){
    const h=hero('Чародейство дикой магии',n),d=calculate(h),roll=tidesRoll(h,d,{tides:true})
    assert.equal(d20Test(roll.stats,'saveRoll',0,()=>12).rolls.length,2)
    assert.equal(roll.spend({portent24:3}),false)
    assert.ok(roll.spend({}))
    assert.equal(roll.spend({}),false)
    const cast=castingOptions(h,calculate(h),missile)
    assert.equal(cast.options[0].surge,n===5?1:2)
    assert.equal(castSpell(h,missile,'slot0',{surge:[101]}),null)
    assert.equal(resource(h,'tides').left,0)
    assert.match(castSpell(h,missile,'slot0',{surge:n===5?[50]:[50,100]}),/Всплеск к100 50/)
    assert.equal(resource(h,'tides').left,1)
  }
})

test('Overchannel requires damaging Wizard spells, limits slot level, scales self damage and resets on long rest',()=>{
  const h=hero('Воплотитель',14),d=calculate(h),cast=castingOptions(h,d,missile)
  assert.ok(cast.overchannel)
  assert.match(castMenu(cast,h.focus),/name="overchannel"/)
  assert.ok(spellRolls(d,{...d.magic.sources[0],overchannel:true},cast.spell).rolls[0].maximum)
  assert.equal(castSpell(h,'job|prepared|'+spell('Shield').id,'slot0',{applyOverchannel:true}),null)
  assert.equal(castSpell(h,missile,'slot5',{applyOverchannel:true}),null)
  assert.ok(castSpell(h,missile,'slot0',{applyOverchannel:true}))
  assert.equal(h.damage,0)
  assert.equal(castSpell(h,missile,'slot1',{applyOverchannel:true,backlash:[2,9]}),null)
  assert.ok(castSpell(h,missile,'slot1',{applyOverchannel:true,backlash:[2,9,1,2]}))
  assert.equal(h.damage,14)
  rest(h,calculate(h),false)
  assert.ok(castSpell(h,missile,'slot0',{applyOverchannel:true,backlash:[2,4,3]}))
  assert.equal(h.damage,23)
  assert.equal(fromLss(toLss(h,calculate(h))).hero.spent.overchannel,3)
  rest(h,calculate(h),true)
  assert.equal(resource(h,'overchannel').left,1)
})

test('Orbit refills on a miss, Pact slot or rest and Celestial Resilience preserves higher temporary HP',()=>{
  const h=hero('Космический покровитель',12),max=resource(h,'orbit').max
  assert.equal(max,calculate(h).mods[5])
  assert.equal(useClassPower(h,'orbitPact'),null)
  for(let i=0;i<max;i++)assert.ok(useClassPower(h,'orbit'))
  assert.ok(useClassPower(h,'orbitMiss'))
  rest(h,calculate(h),false)
  assert.equal(resource(h,'orbit').left,2)
  assert.ok(useClassPower(h,'orbitPact'))
  assert.equal(resource(h,'orbit').left,max)
  const pact=calculate(h).magic.slotPools.find(p=>p.pact)
  assert.equal(pact.left,pact.max-1)
  const c=hero('Небожитель',10,{temp:99}),d=calculate(c)
  rest(c,d,false)
  assert.equal(c.temp,99)
  rest(c,calculate(c),true)
  assert.equal(c.temp,10+d.mods[5])
  c.temp=0
  spend(c,d.magic.slotPools.find(p=>p.pact))
  assert.ok(useClassPower(c,d.resources.find(r=>r.action==='cunning').key))
  assert.equal(c.temp,10+d.mods[5])
  const bard=hero('Коллегия духов',6)
  assert.ok(useClassPower(bard,'spiritCover'))
  assert.equal(resource(bard,'spiritCover').left,0)
  rest(bard,calculate(bard),false)
  assert.equal(resource(bard,'spiritCover').left,1)
})
