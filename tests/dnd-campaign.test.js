import test from 'node:test'
import assert from 'node:assert/strict'
import {backgrounds,classes,spells} from '../catalog.js'
import {createHero,readHero,calculate,customBackground,campaignReward,castingOptions,castSpell,rest,skills} from '../rules.js'
import {fromLss,toLss} from '../lss.js'
import {editor,sheet,summary,slotDetails,rewardForm} from '../views.js'

const hero=(job,changes={})=>({...createHero(),race:3,bg:11,job:classes.findIndex(c=>c.id===job),...changes})
const id=en=>spells.find(s=>s.en===en).id
const methods=(h,token)=>castingOptions(h,calculate(h),token)?.options.map(o=>o.method)
const token=(en,g='prepared',src='job')=>[src,g,id(en)].join('|')
const reward=data=>campaignReward({id:'aa',name:'Дар звёзд',...data})
const gift=(en,mode)=>({id:id(en),mode})
const roundTrip=h=>[readHero(JSON.parse(JSON.stringify(h))),fromLss(toLss(h)).hero]

test('all backgrounds and source filters keep the selection, personal background drives the build and exports',()=>{
  const h=hero('wizard')
  const list=world=>editor(h,calculate(h),{step:2,world})
  assert.match(list(''),/Все предыстории/)
  assert.equal(list('').match(/data-action="bg"/g).length,backgrounds.length)
  assert.equal(list('EFA').match(/data-action="bg"/g).length,backgrounds.filter(b=>b.source==='EFA').length)
  assert.equal(h.bg,11)
  const data={name:'Маяк <img>',stats:[0,1,3],skills:['Атлетика','Обман'],tool:'Инструменты картографа',
    gear:'Фонарь, 20 ЗМ',feat:'Крепкий',description:'<script>test</script>'}
  assert.equal(customBackground({...data,stats:[3,3,3]}),null)
  assert.equal(customBackground({...data,skills:['Обман','Обман']}),null)
  assert.throws(()=>readHero({...h,bg:-1}),/предысторию/)
  h.customBg=customBackground(data)
  h.bg=-1
  h.plus1=h.plus2=-1
  const d=calculate(h)
  assert.deepEqual(d.b,data)
  assert.equal(d.bgPack,data.gear)
  assert.equal(d.bonus[3],2)
  assert.ok(d.prof.toolList.includes(data.tool))
  assert.ok(data.skills.every(s=>d.prof.trained.includes(s)))
  assert.ok(d.traits.includes('Крепкий'))
  assert.doesNotMatch(list('')+sheet(h,d,true),/<script>|<img>/)
  for(const copy of roundTrip(h)){
    assert.deepEqual(copy.customBg,h.customBg)
    assert.equal(copy.bg,-1)
    assert.equal(calculate(copy).gold,d.gold)
  }
  h.bg=3
  assert.equal(calculate(readHero(h)).b,backgrounds[3])
  assert.deepEqual(readHero(h).customBg,data)
})

test('catalog awards share feat logic without consuming level choices, custom grants stack reversibly',()=>{
  const h=hero('wizard',{level:4,choices:{feat4:'Одарённый'},adjustments:{ac:1}})
  const base=calculate(h)
  h.rewards=[reward({feat:'Крепкий'}),reward({id:'bb',feat:'Посвящённый в магию'}),
    reward({id:'cc',name:'Клятва',ability:3,increase:2,trained:skills,saves:[0,1,2,3,4,5],target:'ac',value:2})]
  const d=calculate(h)
  assert.equal(d.hp,base.hp+8)
  assert.equal(d.advances[0].feat.name,'Одарённый')
  assert.ok(d.magic.groups.some(g=>g.key==='miSpellgiftbb'))
  assert.equal(d.ac,base.ac+2)
  assert.equal(d.scores[3],base.scores[3]+2)
  assert.equal(d.prof.trained.length,skills.length)
  assert.equal(d.saveProfs.length,6)
  assert.ok(d.saves.every((n,i)=>n===d.mods[i]+d.pb))
  assert.equal(d.magic.sources[0].attack,base.magic.sources[0].attack+1)
  for(const copy of roundTrip(h)){
    assert.deepEqual(copy.rewards,h.rewards)
    assert.deepEqual(calculate(copy).saves,d.saves)
    copy.rewards=[]
    const restored=calculate(copy)
    for(const k of ['ac','scores','hp','saveProfs','skillBonus'])assert.deepEqual(restored[k],base[k],k)
  }
  assert.deepEqual(h.adjustments,{ac:1})
})

test('granted skills can be chosen for expertise without replacing existing skill choices',()=>{
  const h=hero('rogue')
  const base=calculate(h)
  const skill=skills.find(s=>!base.prof.trained.includes(s))
  h.rewards=[reward({trained:[skill,base.prof.trained[0]]})]
  h.choices.expert0=skill
  const d=calculate(h)
  assert.deepEqual(d.prof.trained,[...base.prof.trained,skill])
  assert.ok(d.prof.expert.includes(skill))
  assert.equal(d.skillBonus[skill],base.skillBonus[skill]+2*d.pb)
  h.rewards=[]
  assert.deepEqual(calculate(h).skillBonus,base.skillBonus)
})

test('custom spells use their own ability and counters even when another gift grants the same spell',()=>{
  const h=hero('fighter')
  h.rewards=[reward({name:'<script>',stat:4,spells:[gift('Fire Bolt'),gift('Misty Step','short'),gift('Shield','will')]}),
    reward({id:'bb',stat:5,spells:[gift('Misty Step','once')]})]
  const d=calculate(h)
  const a=token('Misty Step','','giftaa'),b=token('Misty Step','','giftbb')
  assert.equal(d.magic.sources.find(s=>s.key==='giftaa').attack,d.pb+d.mods[4])
  assert.equal(d.magic.sources.find(s=>s.key==='giftbb').dc,8+d.pb+d.mods[5])
  assert.ok(castSpell(h,token('Fire Bolt','','giftaa'),'cantrip'))
  assert.ok(castSpell(h,token('Shield','','giftaa'),'will'))
  assert.deepEqual(h.spent,{})
  assert.ok(castSpell(h,a,methods(h,a)[0]))
  assert.deepEqual(methods(h,a),[])
  assert.equal(methods(h,b).length,1)
  assert.ok(castSpell(h,b,methods(h,b)[0]))
  for(const copy of roundTrip(h)){
    assert.deepEqual(methods(copy,a),[])
    assert.deepEqual(methods(copy,b),[])
    rest(copy,calculate(copy),false)
    assert.equal(methods(copy,a).length,1)
    assert.deepEqual(methods(copy,b),[])
    rest(copy,calculate(copy),true)
    assert.equal(methods(copy,b).length,1)
  }
  assert.doesNotMatch(sheet(h,d)+rewardForm(h.rewards[0]),/<script>/)
  assert.doesNotMatch(summary(h,d),/Ячейки/)
  h.rewards.shift()
  assert.equal(castSpell(h,a,'giftaa_10251'),null)
  assert.deepEqual(methods(h,b),[])
})

test('identically named rewards retain separate spent uses when only the second was cast',()=>{
  const h=hero('fighter')
  h.rewards=['aa','bb'].map(id=>reward({id,spells:[gift('Misty Step','once')]}))
  const a=token('Misty Step','','giftaa'),b=token('Misty Step','','giftbb')
  assert.ok(castSpell(h,b,methods(h,b)[0]))
  for(const copy of roundTrip(h)){
    assert.equal(methods(copy,a).length,1)
    assert.deepEqual(methods(copy,b),[])
  }
})

test('invalid reward data cannot introduce unknown permissions, spells or adjustment keys',()=>{
  assert.equal(reward({target:'__proto__',value:1}),null)
  assert.equal(reward({target:'skills.99',value:1}),null)
  const r=reward({stat:22,trained:['Обман','Обман','invalid'],saves:[1,1,77],spells:[
    {id:'unknown'},gift('Fire Bolt','short'),gift('Fire Bolt','slots'),gift('Shield','invalid')]})
  assert.deepEqual(r.trained,['Обман'])
  assert.deepEqual(r.saves,[1])
  assert.deepEqual(r.spells,[gift('Fire Bolt','will'),gift('Shield','slots')])
  assert.equal(readHero({...hero('wizard'),rewards:[r,r]}).rewards.length,1)
})

test('upcasting, rituals and ordinary slot expenditure only affect the chosen pool and never overdraw',()=>{
  const h=hero('wizard',{level:3,picks:{prepared:[id('Magic Missile'),id('Detect Magic')],book:[id('Find Familiar'),id('Shield')]}})
  const missile=token('Magic Missile'),ritual=token('Find Familiar','book')
  assert.deepEqual(methods(h,missile),['slot0','slot1'])
  assert.deepEqual(methods(h,ritual),['ritual'])
  assert.deepEqual(methods(h,token('Shield','book')),[])
  assert.deepEqual(methods(h,token('Detect Magic')),['ritual','slot0','slot1'])
  assert.ok(castSpell(h,ritual,'ritual'))
  assert.equal(castSpell(h,ritual,'slot0'),null)
  assert.equal(castSpell(h,token('Shield'),'slot0'),null)
  assert.deepEqual(h.spent,{})
  assert.ok(castSpell(h,missile,'slot1'))
  assert.ok(castSpell(h,missile,'slot1'))
  assert.equal(castSpell(h,missile,'slot1'),null)
  assert.deepEqual(h.spent,{slot1:2})
  const d=calculate(h)
  assert.match(sheet(h,d),/Ячейки по уровням · 4\/6/)
  assert.match(slotDetails(d),/2 ур\..*0 \/ 2/)
  assert.doesNotMatch(sheet(h,d,true),/data-action="(?:cast|slotDetails|reward)"/)
  for(const copy of roundTrip(h)){
    rest(copy,calculate(copy),false)
    assert.deepEqual(methods(copy,missile),['slot0'])
    rest(copy,calculate(copy),true)
    assert.equal(methods(copy,missile).length,2)
  }
  h.effects.rage=1
  assert.equal(castSpell(h,missile,'slot0'),null)
  h.effects={}
  h.conditions=['stunned']
  assert.deepEqual(methods(h,missile),[])
})

test('pact slots, warlock invocations, arcanum and mixed spellcasting recover independently',()=>{
  const h=hero('wizard',{level:8,path:['warlock','warlock','warlock'],picks:{prepared:[id('Magic Missile')]}})
  const missile=token('Magic Missile')
  assert.deepEqual(methods(h,missile),['slot0','slot1','slot2','pact1'])
  for(const key of ['slot1','pact1'])assert.ok(castSpell(h,missile,key))
  rest(h,calculate(h),false)
  assert.equal(h.spent.slot1,1)
  assert.equal(h.spent.pact1,0)
  const w=hero('warlock',{level:11,choices:{warlock0:'Договор цепи'},picks:{prepared:[id('Hex')]}})
  const arcanum=calculate(w).magic.groups.find(g=>g.key==='arcanum6').selected[0]
  const secret=token(arcanum.en,'arcanum6')
  assert.deepEqual(methods(w,token('Hex')),['slot4'])
  assert.ok(castSpell(w,token('Find Familiar',''),'invocation'))
  assert.ok(castSpell(w,token('Hex'),'slot4'))
  assert.ok(castSpell(w,secret,'arcanum6'))
  rest(w,calculate(w),false)
  assert.equal(w.spent.slot4,0)
  assert.deepEqual(methods(w,secret),[])
  rest(w,calculate(w),true)
  assert.deepEqual(methods(w,secret),['arcanum6'])
})

test('a spell granted by an invocation can also be prepared separately for slot casting',()=>{
  const h=hero('warlock',{level:7,choices:{warlock0:'Один среди теней'}})
  const granted=token('Invisibility',''),prepared=token('Invisibility')
  assert.deepEqual(methods(h,granted),['invocation'])
  assert.equal(methods(h,prepared),undefined)
  h.picks.prepared=[id('Invisibility')]
  for(const copy of roundTrip(h)){
    assert.ok(castSpell(copy,granted,'invocation'))
    assert.equal(copy.spent.slot3,undefined)
    assert.ok(castSpell(copy,prepared,'slot3'))
    assert.equal(copy.spent.slot3,1)
  }
})

test('free uses, quick ritual, mastery and signature spells obey their actual reset rules',()=>{
  const r=hero('ranger'),mark=token("Hunter's Mark",'')
  const use=methods(r,mark)[0]
  assert.ok(castSpell(r,mark,use))
  assert.ok(castSpell(r,mark,use))
  assert.deepEqual(methods(r,mark),['slot0'])
  assert.equal(r.spent.slot0,undefined)
  const w=hero('wizard',{level:20,choices:{feat4:'Ритуальный заклинатель'},picks:{prepared:[id('Detect Magic')]}})
  assert.ok(castSpell(w,token('Detect Magic'),'quickRitual'))
  assert.ok(!methods(w,token('Detect Magic')).includes('quickRitual'))
  const group=k=>calculate(w).magic.groups.find(g=>g.key===k).selected
  const basic=token(group('mastery1')[0].en,'mastery1')
  assert.ok(castSpell(w,basic,'mastery'))
  assert.ok(!methods(w,basic).includes('slot0'))
  assert.ok(methods(w,basic).includes('slot1'))
  const [a,b]=group('signature').map(s=>token(s.en,'signature'))
  const key=methods(w,a)[0]
  assert.ok(castSpell(w,a,key))
  assert.ok(!methods(w,a).includes(key))
  assert.match(methods(w,b)[0],/^signature/)
  rest(w,calculate(w),false)
  assert.ok(methods(w,a).includes(key))
  assert.equal(w.spent.quickRitual,1)
})
