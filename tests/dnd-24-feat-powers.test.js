import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells,feats,backgrounds} from '../catalog.js'
import {book,spellSearch} from '../book.js'
import {article,rewardSpellOptions,classMenu} from '../views.js'
import {createHero,readHero,calculate,changeHitPoints,spendHitDie,setCondition,d20Test,initiativeRecovery,
  campaignReward,prepareFeatPower,castingOptions,castSpell,rest,spend} from '../rules.js'
import {spellRolls} from '../dnd-spells.js'
import {wowFeats} from '../dnd-career.js'
import {dragonmark} from '../dnd-feats.js'
import {toLss,fromLss} from '../lss.js'

const feat=n=>[...feats,...wowFeats].find(f=>parseInt(f.id)===n)
const make=(ids=[],opts={})=>readHero({...createHero(),race:3,bg:11,level:19,job:classes.findIndex(c=>c.id==='wizard'),
  wow:true,wowJob:false,wowRace:false,armor:'none',shield:'no',
  rewards:ids.map(n=>campaignReward({id:'c'+n,feat:feat(n).name})),...opts})
const pool=(h,key)=>calculate(h).resources.find(r=>r.key===key)
const src=(h,key)=>calculate(h).magic.sources.find(s=>s.key===key)
const token=(key,en)=>key+'||'+spells.find(s=>s.en===en).id


test('2024 feat resources and spell grants for every feat and background are stable across save and load',()=>{
  const all=[...feats,...wowFeats]
  assert.equal(all.length,206)
  const checked=new Set()
  for(const entry of [...all,...backgrounds]){
    const bg=backgrounds.indexOf(entry)
    const h=bg>=0?make([],{bg}):make([parseInt(entry.id)])
    const d=calculate(h)
    assert.equal(new Set(d.resources.map(r=>r.key)).size,d.resources.length,entry.id)
    for(const s of d.magic.sources){
      assert.ok(Number.isFinite(s.attack),entry.id)
      for(const row of s.fixed)assert.ok(row.spell?.id,entry.id)
      for(const g of s.groups)assert.ok(g.pool.every(s=>s.id),entry.id)
    }
    const pools=d.resources.filter(r=>r.featId)
    for(const r of pools){
      assert.ok(book.has(r.article)&&r.max>0,entry.id)
      assert.match(classMenu(h,d),/Черты/)
      checked.add(r.key)
      spend(h,r)
    }
    if(!pools.length)continue
    const copy=fromLss(toLss(h)).hero
    for(const r of pools)assert.equal(pool(copy,r.key).left,r.max-1,r.key)
    rest(copy,calculate(copy),false)
    for(const r of pools)assert.equal(pool(copy,r.key).left,r.max-Number(r.reset!=='short'),r.key)
    rest(copy,calculate(copy),true)
    for(const r of pools)assert.equal(pool(copy,r.key).left,r.max,r.key)
  }
  assert.ok(checked.size>=44)
})

test('all marked backgrounds supply their spells, bonus dice and one exclusive mark',()=>{
  const marked=[]
  for(const [bg] of backgrounds.entries()){
    const h=make([],{bg}),d=calculate(h),m=dragonmark(d.traits)
    if(!m)continue
    marked.push(m.id)
    const hero=make([],{bg,choices:{feat4:m.greater,feat8:feat(465).name}})
    const spells=src(hero,'dragonmark')
    const t=m.id===439?'dragonmark|markSpell|'+spells.groups.find(g=>g.key==='markSpell').selected[0].id:
      token('dragonmark',spells.fixed.find(g=>g.spell.level).spell.en)
    assert.ok(castSpell(hero,t,'dragonmarkSlot'),m.name)
    const f=toLss(hero)
    for(const input of [f,{...f,forge24:undefined}]){
      const copy=fromLss(input).hero
      assert.equal(pool(copy,'dragonmarkSlot')?.left,0,m.name)
      assert.ok(calculate(copy).traits.includes(m.greater),m.name)
    }
    const base=src(h,'dragonmark')
    const greater=make([m.id+13,465],{bg})
    const full=src(greater,'dragonmark')
    assert.ok(full)
    if(m.id===439){
      assert.equal(base.stat,2)
      assert.deepEqual(base.groups.map(g=>g.selected[0].level),[0,1])
      assert.equal(pool(h,'markSpell').reset,'short')
      assert.equal(pool(greater,'feat439').dice.sides,6)
      continue
    }
    assert.equal(m.list.length,9)
    assert.deepEqual(m.list.map(s=>s.level),[1,1,2,2,3,3,4,4,5])
    assert.deepEqual(base.fixed.map(g=>g.spell),[...m.first,...m.third])
    assert.deepEqual(src(make([],{bg,level:1}),'dragonmark').fixed.map(g=>g.spell),m.first)
    for(const s of m.list)assert.ok(full.fixed.some(g=>g.spell===s&&!g.free),s.name)
    const ordinary=calculate(make([439],{bg}))
    assert.equal(ordinary.traits.includes(feat(439).name),false)
    for(const skill of m.skills)for(const [hero,die] of [[h,4],[greater,6]]){
      const rolls=[]
      const result=d20Test(calculate(hero),'skill',skill,n=>{rolls.push(n);return 2})
      assert.ok(Number.isFinite(result.total)&&rolls.includes(die),m.name+' '+skill)
    }
  }
  assert.equal(marked.length,14)
  assert.equal(new Set(marked).size,13)
})

test('potent mark binds its attribute, expanded class list and exclusive short-rest slot to the correct source',()=>{
  for(const level of [4,5,11,17]){
    const h=make([],{level,bg:25,choices:{dragonmark:5,feat4:feat(465).name}})
    const d=calculate(h)
    assert.equal(d.advances[0].changes[0].value,5)
    assert.equal(src(h,'dragonmark').stat,5)
    const special=pool(h,'dragonmarkSlot')
    assert.equal(special.level,Math.min(5,Math.ceil(level/2)))
    const t=token('dragonmark','Shatter')
    assert.ok(castingOptions(h,d,t).options.some(o=>o.method===special.key))
    const g=d.magic.groups.find(g=>g.key==='prepared')
    assert.ok(d.magic.groups.find(g=>g.key==='book').pool.some(s=>s.en==='Shatter'))
    const cleric=make([],{level,bg:25,job:classes.findIndex(c=>c.id==='cleric')})
    assert.ok(calculate(cleric).magic.groups.find(g=>g.key==='prepared').pool.some(s=>s.en==='Shatter'))
    const plain=g.selected.find(s=>s.level===1)
    assert.ok(plain)
    assert.ok(!castingOptions(h,d,'job|prepared|'+plain.id).options.some(o=>o.method===special.key))
    assert.ok(castSpell(h,t,special.key))
    assert.ok(!castSpell(h,t,special.key))
    assert.equal(pool(h,special.key).left,0)
    rest(h,calculate(h),false)
    assert.equal(pool(h,special.key).left,1)
  }
  const h=make([465],{bg:25,job:classes.findIndex(c=>c.id==='fighter')})
  assert.equal(src(h,'dragonmark').fixed.length,2)
})

test('greater mark improves free casts only and the wind bonus survives a normal LSS effect',()=>{
  for(const [bg,n,en] of [[23,458,'Magic Weapon'],[30,462,'Invisibility'],[22,456,'Cure Wounds']]){
    const h=make([n],{bg,level:7})
    const cast=castingOptions(h,calculate(h),token('dragonmark',en))
    const free=cast.options.find(o=>o.freeUse)
    if(bg===22)assert.equal(free.pool.max,3)
    else assert.equal(free.level,3)
  }
  const h=make([],{level:5,bg:25,choices:{feat4:feat(463).name}})
  const t=token('dragonmark','Gust of Wind')
  const free=castingOptions(h,calculate(h),t).options.find(o=>o.freeUse)
  assert.ok(castSpell(h,t,free.method))
  assert.equal(calculate(h).flight,60)
  assert.equal(readHero(h).focus.markWind,true)
  const f=toLss(h)
  assert.equal(calculate(fromLss(f).hero).flight,60)
  delete f.forge24
  assert.equal(fromLss(f).hero.focus.markWind,true)
  assert.ok(castSpell(h,t,'slot1'))
  assert.ok(!h.focus.markWind&&!calculate(h).flight)
})

test('spell gifts resolve all titles and choose one shared genie use, inscription tier or short-rest gift',()=>{
  for(const [n,en] of [[395,'Beast Sense'],[412,'Otto’s Irresistible Dance'],[426,'Fog Cloud'],[428,'Light'],[432,'Charm Person'],[433,'Spider Climb'],[437,'Hex'],[438,'Faerie Fire'],[485,'Augury'],[486,'Mage Hand'],[488,'Alter Self'],[490,'Chill Touch'],[491,'Speak with Animals']]){
    const h=make([n])
    assert.ok(src(h,'grant'+n).fixed.some(g=>g.spell.en===en),en)
  }
  for(const [level,tier] of [[4,1],[11,2],[17,3]]){
    const h=make([397,548,466],{level})
    const g=src(h,'genieMagic').groups[0]
    const t='genieMagic|genieWish|'+g.selected[0].id
    assert.deepEqual(castingOptions(h,calculate(h),t).options.map(o=>o.level),[tier])
    assert.ok(castSpell(h,t,'genieWish'))
    h.picks.genieWish=[g.pool.find(s=>s!==g.selected[0]).id]
    assert.equal(pool(h,'genieWish').left,0)
    assert.equal(pool(h,'siberysSpell').reset,'short')
    assert.equal(src(h,'inscriptionAdept').fixed.length,level===4?1:level===11?2:3)
  }
})

test('spell recovery validates k4, saves ordinary slots on an exact match and never spends on a cancelled roll',()=>{
  const h=make([382,521],{bg:26})
  const t=token('dragonmark','Detect Magic')
  for(const o of castingOptions(h,calculate(h),t).options)
    assert.equal(!!o.recoverDie,!!o.pool?.level&&o.pool.level<=4)
  assert.ok(prepareFeatPower(h,'feat521').apply())
  assert.ok(!castSpell(h,t,'slot1',{recoverDie:0}))
  assert.equal(pool(h,'feat521').left,0)
  assert.match(castSpell(h,t,'slot1',{recoverDie:2}),/сохранена/)
  assert.equal(pool(h,'slot1').left,pool(h,'slot1').max)
  assert.equal(pool(h,'feat521').left,1)
  assert.ok(castSpell(h,t,'slot1',{recoverDie:1}))
  assert.equal(pool(h,'slot1').left,pool(h,'slot1').max-1)
})

test('focus exceptions distinguish a free cast, damage, incapacitation and unconsciousness',()=>{
  for(const [n,en,method] of [[395,'Beast Sense','slot1'],[488,'Alter Self','slot1'],[438,'Faerie Fire','slot0'],[412,'Otto’s Irresistible Dance','slot5']]){
    const h=make([n])
    const t=token('grant'+n,en)
    const free=castingOptions(h,calculate(h),t).options.find(o=>o.freeUse)
    assert.ok(castSpell(h,t,free.method))
    changeHitPoints(h,calculate(h),-2)
    if([395,488].includes(n))assert.equal(h.focus,null)
    else assert.deepEqual(h.focus.checks,[])
    assert.ok(castSpell(h,t,method))
    changeHitPoints(h,calculate(h),-2)
    assert.deepEqual(h.focus.checks,n===412?[]:[10])
  }
  const h=make([536],{bg:25})
  assert.ok(castSpell(h,token('dragonmark','Gust of Wind'),'slot1'))
  setCondition(h,'stunned',true)
  changeHitPoints(h,calculate(h),-2)
  assert.deepEqual(h.focus.checks,[])
  setCondition(h,'unconscious',true)
  calculate(h)
  assert.equal(h.focus,null)
})

test('two distinct energy choices, bloodied state, intimidation expertise and fear immunity',()=>{
  const h=make([375,409,411,408,402],{conditions:['frightened'],choices:{variantgiftc375:'Огонь',variantBgiftc375:'Кислота'}})
  const d=calculate(h)
  for(const type of ['Огонь','Кислота','Холод','Некротический','Звук','Электричество'])assert.ok(d.wards.resist.includes(type),type)
  assert.ok(!d.conditions.has('frightened'))
  assert.equal(d.skillBonus.Запугивание,d.mods[5]+2*d.pb)
  assert.equal(d20Test(d,'strike',{stat:1,attack:3},()=>10).rolls.length,1)
  h.choices.variantBgiftc375='Огонь'
  h.damage=Math.ceil(d.hp/2)
  const next=calculate(h)
  assert.ok(!next.wards.resist.includes('Кислота'))
  assert.ok(next.wards.immune.includes('Звук')&&next.wards.immune.includes('Электричество'))
  assert.equal(d20Test(next,'strike',{stat:1,attack:3},()=>10).rolls.length,2)
})

test('healing pools validate choices, spend only once and do not resurrect a dead hero',()=>{
  const h=make([379,409,428,424],{damage:60})
  for(const i of [-1,1.5,10])assert.ok(!prepareFeatPower(h,'feat379b',i))
  const plan=prepareFeatPower(h,'feat379b',2)
  assert.equal(plan.dice[0].count,3)
  assert.ok(!plan.apply(()=>11))
  assert.equal(h.damage,60)
  assert.ok(plan.apply(()=>3))
  assert.ok(!plan.apply(()=>3))
  assert.equal(h.damage,51)
  assert.equal(pool(h,'feat379b').left,7)
  const a=prepareFeatPower(h,'feat428b')
  assert.ok(a.apply(()=>4))
  assert.equal(h.damage,47)
  assert.equal(pool(h,'hitDice').left,18)
  assert.equal(pool(h,'feat428').left,1)
  assert.ok(prepareFeatPower(h,'feat409').apply())
  assert.equal(h.damage,0)
  h.damage=calculate(h).hp
  h.deathFails=3
  assert.ok(!prepareFeatPower(h,'feat379'))
  h.deathFails=0
  assert.ok(prepareFeatPower(h,'feat379').apply())
  assert.equal(h.damage,Math.ceil(calculate(h).hp/2)-1)
})

test('hit dice, spell healing, inspiration and initiative respect feat-specific rules',()=>{
  const h=make([424,312,376,535,515],{damage:30})
  const d=calculate(h)
  assert.ok(spellRolls(d,{stat:4},spells.find(s=>s.en==='Cure Wounds')).rolls[0].healer)
  assert.equal(spendHitDie(h,'hitDice',false,()=>1).healed,3+d.mods[2])
  const max=make([419],{damage:30})
  assert.equal(spendHitDie(max,'hitDice',false,()=>assert.fail()).healed,6+calculate(max).mods[2])
  for(const key of ['feat376','feat535','feat515'])assert.ok(prepareFeatPower(h,key).apply(()=>2))
  assert.equal(h.inspiration,true)
  initiativeRecovery(h,calculate(h))
  assert.equal(pool(h,'feat376').left,1)
  assert.equal(pool(h,'feat535').left,1)
  assert.equal(pool(h,'feat515').left,0)
})

test('aberrant magic consumes mixed Hit Dice only after all faces validate and never heals HP',()=>{
  const h=make([452],{level:6,bg:16,path:['fighter','fighter'],damage:7})
  const [cantrip,spell]=src(h,'dragonmark').groups.map(g=>'dragonmark|'+g.key+'|'+g.selected[0].id)
  const key='hitDice+hitDice10'
  const choice=castingOptions(h,calculate(h),cantrip).aberrant.choices.find(c=>c.key===key)
  assert.deepEqual(choice.groups.map(g=>g.sides),[6,10])
  for(const faces of [[1],[7,1],[3,11],[1,1,1],undefined]){
    assert.ok(!castSpell(h,cantrip,'cantrip',{markDice:key,markFaces:faces}))
    assert.ok(!castSpell(h,spell,'slot0',{markDice:key,markFaces:faces}))
    assert.deepEqual(h.spent,{})
  }
  assert.match(castSpell(h,cantrip,'cantrip',{markDice:key,markFaces:[2,8]}),/Силовой урон.*10/)
  assert.equal(h.temp,10+calculate(h).mods[2])
  assert.equal(h.damage,7)
  for(const k of ['feat452','hitDice','hitDice10'])assert.equal(h.spent[k],1)
  assert.ok(!castSpell(h,cantrip,'cantrip',{markDice:'hitDice10+hitDice10',markFaces:[1,1]}))
  const temp=h.temp
  assert.ok(castSpell(h,spell,'markSpell',{markDice:'hitDice',markFaces:[2]}))
  assert.equal(h.temp,temp)
  assert.match(castSpell(h,spell,'slot0',{markDice:'hitDice',markFaces:[3]}),/нанесите этот урон себе/)
  assert.equal(h.damage,7)
  assert.equal(h.spent.hitDice,3)
})

test('index titles find the same article, including spell picker and inventory attunement',()=>{
  const entries=[...book.values()].filter(e=>e.indexName)
  assert.equal(entries.length,4)
  for(const e of entries){
    assert.ok(e.searchNames.includes(e.indexName))
    assert.ok(article(e.key).includes(e.indexName))
    if(e.spell){
      assert.ok(spellSearch(e.indexName)(e.spell))
      assert.ok(rewardSpellOptions(e.indexName).includes(e.indexName))
    }
    if(e.magicItem)assert.equal(make([],{attunements:[{name:e.indexName,checked:true}]}).attunements[0].name,e.name)
  }
})
