import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells,equipment} from '../catalog.js'
import {book} from '../book.js'
import {wowJobs,wowSpells,toggleWarcraft} from '../dnd-career.js'
import {createHero,readHero,calculate,castingOptions,castSpell,d20Test,terrains,rest,craftItem,useClassPower,thirdEyeModes} from '../rules.js'
import {applyCast,stopFocus,tickSession} from '../dnd-session.js'
import {spiritPreset,saveSummon,summonStats} from '../dnd-summons.js'
import {classMenu,castMenu,summonEditor} from '../views.js'
import {spellRolls} from '../dnd-spells.js'
import {toLss,fromLss} from '../lss.js'

const paths=[false,true].flatMap(wow=>(wow?wowJobs:classes).flatMap((c,job)=>c.sub.map((sub,subclass)=>({
  wow,c,sub,make:(level,extra={})=>({...createHero(),race:3,bg:11,wow,wowJob:wow,wowRace:false,level,job,subclass,...extra})
}))))
const make=(name,level,extra={})=>paths.find(p=>p.sub.name===name).make(level,extra)
const spell=en=>[...spells,...wowSpells].find(s=>s.en===en)
const job=d=>d.magic.sources.find(s=>s.key==='job')
const gifts=d=>job(d).fixed.map(g=>g.spell.en)
const methods=(h,en)=>castingOptions(h,calculate(h),'job||'+spell(en).id)?.options.map(o=>o.method)
const roll=(d,en)=>spellRolls(d,job(d),spell(en))

test('all 169 paths keep unique gifts outside ordinary preparation, with every gift table checked at its thresholds',()=>{
  assert.equal(paths.length,169)
  for(const {c,sub,make} of paths){
    const land=sub.name==='Круг земли'
    for(const [i,terrain] of (land?terrains:[null]).entries()){
      const table=land?sub.gifts.slice(i*6,i*6+6):sub.gifts
      const levels=new Set([2,3,20,...table.flatMap(([l])=>[l-1,l])])
      for(const level of levels){
        const label=[c.name,sub.name,terrain,level].join(' · ')
        const d=calculate(make(level,terrain?{choices:{terrain}}:{}))
        for(const src of d.magic.sources){
          const known=new Set(src.fixed.map(g=>g.spell.id))
          assert.equal(known.size,src.fixed.length,label)
          for(const g of src.groups.filter(g=>['cantrip','prepared'].includes(g.key))){
            assert.equal(g.selected.length,g.max,label)
            for(const fixed of src.fixed)if(!fixed.invocation||fixed.prepared)assert.ok(!g.pool.includes(fixed.spell),label)
          }
        }
        for(const [unlock,id] of table)assert.equal(!!job(d)?.fixed.some(g=>g.spell.id===id),level>=unlock,label+' '+id)
      }
    }
  }
})

test('named spells in the offline subclass tables resolve to actual grants at the printed level',()=>{
  const normalize=name=>name.toLowerCase().replaceAll('ё','е').replace(/ \*$/,'')
  const byName=new Map(spells.map(s=>[normalize(s.name),s]))
  let count=0
  for(const {c,sub,make} of paths.filter(p=>!p.wow)){
    const rows=book.get('class/'+c.id+'@'+sub.name).full.split('\n').filter(row=>/^\d+\t/.test(row))
    for(const row of rows){
      const [level,...cols]=row.split('\t')
      const names=cols.flatMap(col=>col.split(', ')).map(normalize)
      if(!names.some(name=>byName.has(name)))continue
      const terrainList=sub.name==='Круг земли'?terrains:[null]
      const grants=terrainList.flatMap(terrain=>job(calculate(make(Number(level),{choices:{terrain}}))).fixed.map(g=>g.spell))
      for(const name of names)assert.ok(grants.includes(byName.get(name)),sub.name+' · '+level+' · '+name)
      count+=names.length
    }
  }
  assert.ok(count>=377)
})

test('subclass-specific always-prepared spells use the class level and still require slots',()=>{
  for(const [name,level,names] of [['Оградитель',10,['Counterspell','Dispel Magic']],['Великий древний',10,['Hex']],['Чародейство чаропламени',6,['Counterspell']]]){
    for(const {make} of paths.filter(p=>p.sub.name===name)){
      const before=calculate(make(level-1)),h=make(level),d=calculate(h)
      const prepared=job(d).groups.find(g=>g.key==='prepared')
      assert.equal(prepared.selected.length,prepared.max)
      for(const en of names){
        assert.ok(!gifts(before).includes(en))
        assert.ok(gifts(d).includes(en))
        assert.ok(!prepared.pool.includes(spell(en)))
        const options=methods(h,en)
        assert.ok(options.length&&options.every(m=>/^(slot|pact)/.test(m)))
        assert.ok(castSpell(h,'job||'+spell(en).id,options[0]))
        assert.ok(h.spent[options[0]])
      }
    }
  }
  const fighter=classes.findIndex(c=>c.id==='fighter')
  const choices={sub_wizard:classes.find(c=>c.id==='wizard').sub.findIndex(s=>s.name==='Оградитель')}
  for(const n of [9,10]){
    const d=calculate({...createHero(),job:fighter,level:n+1,path:Array(n).fill('wizard'),choices})
    assert.equal(d.magic.sources.find(s=>s.key==='wizard_job').fixed.some(g=>g.spell.en==='Counterspell'),n===10)
  }
})

test('an abjurer keeps copied spells and rolls Dispel Magic with proficiency only from wizard 10',()=>{
  const copies=['Dispel Magic','Counterspell'].map(en=>spell(en).id)
  const h=make('Оградитель',9,{picks:{book:copies,prepared:[copies[0]]}})
  assert.equal(roll(calculate(h),'Dispel Magic').test.kind,'test')
  h.level=10
  const d=calculate(h),plan=roll(d,'Dispel Magic')
  assert.match(plan.notes.join(' '),/Бонусным действием/)
  const {kind,key}=plan.test
  assert.equal(d20Test(d,kind,key,()=>11).total,11+d.checks[key]+d.pb)
  assert.equal(d20Test(d,'test',key,()=>11).total,11+d.checks[key])
  const file=toLss(h)
  delete file.forge24
  for(const hero of [readHero(h),fromLss(file).hero]){
    const tome=job(calculate(hero)).groups.find(g=>g.book)
    for(const id of copies)assert.ok(tome.selected.some(s=>s.id===id))
  }
})

test('spellfire point recovery remains conditional and Eldritch Hex does not change the damage die',()=>{
  for(const level of [5,6]){
    const plan=roll(calculate(make('Чародейство чаропламени',level)),'Counterspell')
    assert.deepEqual(plan.rolls.map(r=>[r.count,r.sides]),level===6?[[1,4]]:[])
    assert.deepEqual(plan.saves,['Спасбросок Телосложения'])
  }
  for(const level of [9,10]){
    const plan=roll(calculate(make('Великий древний',level)),'Hex')
    assert.equal(plan.notes.some(s=>s.includes('спасброски')),level===10)
    assert.deepEqual(plan.rolls.map(r=>[r.count,r.sides]),[[1,6]])
  }
})

test('removing the Star Map suspends only its grants and preserves already spent uses',()=>{
  for(const {make} of paths.filter(p=>p.sub.name==='Круг звёзд')){
    const h=make(5,{picks:{cantrip:[spell('Guidance').id]}})
    const token='job||'+spell('Guiding Bolt').id
    const free=methods(h,'Guiding Bolt').find(m=>m.startsWith('free'))
    assert.ok(castSpell(h,token,free))
    h.choices.stash_starMap=1
    const d=calculate(readHero(h))
    assert.ok(!gifts(d).includes('Guidance'))
    assert.equal(castingOptions(h,d,token),null)
    assert.ok(castingOptions(h,d,'job|cantrip|'+spell('Guidance').id))
    delete h.choices.stash_starMap
    assert.ok(gifts(calculate(h)).includes('Guiding Bolt'))
    assert.equal(h.spent[free],1)
  }
})

test('both Azeroth priest domains always prepare the spells in their own tables',()=>{
  for(const [name,rows] of [
    ['Домен послушания',[['Magic Weapon','Arcane Vigor','Guiding Bolt','Shield of Faith'],['Protection from Energy','Prayer of Mending'],['Stoneskin','Guardian of Faith'],['Circle of Power','Destructive Wave']]],
    ['Домен тьмы',[['Dissonant Whispers','Crown of Madness','Mind Spike','Shadow Word: Pain'],['Summon Undead','Vampiric Touch'],['Psychic Horror','Evard’s Black Tentacles'],['Void Eruption','Dominate Person']]]
  ])for(let level=2;level<=10;level++){
    const h=make(name,level),expected=new Set(rows.slice(0,Math.floor((level-1)/2)).flat())
    assert.deepEqual(new Set(gifts(calculate(h))),expected)
    toggleWarcraft(h)
    assert.deepEqual(new Set(gifts(calculate(readHero(h)))),expected)
  }
})

test('Death Knight grants follow the engraved rune, including no rune, and persist in standalone LSS',()=>{
  const rows=[
    ['Руна крови',['Vampiric Blood','Spiritual Weapon','Leeching Strike','Evard’s Black Tentacles','Bonestorm']],
    ['Руна льда',['Chains of Ice','Frostscythe','Remorseless Winter','Ice Storm','Cone of Cold']],
    ['Руна нечестивости',['Scourge Strike','Ray of Enfeeblement','Bestow Curse','Blight','Contagion']],
    ['Без руны',[]]
  ]
  const common=['Death Grip','Death and Decay','Summon Undead','Freedom of Movement','Circle of Power']
  for(const [i,path] of paths.filter(p=>p.c.deathKnight).entries())assert.equal(calculate(path.make(3)).special.rune,rows[i][0])
  for(const [classRune,rune] of rows){
    for(let level=1;level<=17;level++){
      const h=make('Лёд',level,{choices:{classRune}}),d=calculate(h)
      const n=[3,5,9,13,17].filter(l=>level>=l).length
      const expected=[...common.slice(0,n),...rune.slice(0,n)]
      if(level>=2)expected.push('Rune Strike')
      if(level>=5)expected.push('Find Steed')
      assert.deepEqual(new Set(gifts(d)),new Set(expected))
      if(level===17){
        const file=toLss(h)
        delete file.forge24
        for(const hero of [readHero(h),fromLss(file).hero])assert.equal(calculate(hero).special.rune,classRune)
        for(const en of ['Rune Strike','Find Steed']){
          const free=methods(h,en).find(m=>m.startsWith('free'))
          assert.ok(castSpell(h,'job||'+spell(en).id,free))
          assert.ok(!methods(h,en).includes(free))
        }
      }
    }
  }
})

test('the Alchemist article agrees with the fifth-level Raise Dead grant',()=>{
  assert.ok(gifts(calculate(make('Алхимик',17))).includes('Raise Dead'))
  for(const key of ['class/artificer@Алхимик','class/artificer#feature.alchemist.alchemist-spells']){
    assert.ok(book.get(key).full.includes('Облако смерти, '+spell('Raise Dead').name))
  }
})

const token=(key,en)=>key+'||'+spell(en).id
const options=(h,key,en)=>castingOptions(h,calculate(h),token(key,en))
const cast=(h,key,en,method)=>castSpell(h,token(key,en),method)
test('Envoy casts only a ritual. Consult the Spirits shares one use between two spells per short rest',()=>{
  for(const {make} of paths.filter(p=>p.sub.name==='Баннерет')){
    assert.equal(options(make(2),'envoy','Comprehend Languages'),null)
    const h=make(3)
    assert.deepEqual(options(h,'envoy','Comprehend Languages').options.map(o=>o.method),['ritual'])
    assert.ok(cast(h,'envoy','Comprehend Languages','ritual'))
  }
  for(const {make} of paths.filter(p=>p.sub.name==='Путь духовного хранителя')){
    assert.equal(options(make(9),'spiritAdvice','Augury'),null)
    const h=make(10)
    for(const en of ['Augury','Clairvoyance']){
      assert.deepEqual(options(h,'spiritAdvice',en).options.map(o=>o.method),['spiritAdvice'])
      assert.ok(cast(h,'spiritAdvice',en,'spiritAdvice'))
      assert.equal(options(readHero(h),'spiritAdvice','Augury').options.length,0)
      assert.equal(options(readHero(h),'spiritAdvice','Clairvoyance').options.length,0)
      rest(h,calculate(h),false)
    }
  }
})

test('shadow beast costs exactly three sorcery points without spending a slot',()=>{
  assert.equal(options(make('Теневое чародейство',5),'shadowBeast','Summon Beast'),null)
  const h=make('Теневое чародейство',6)
  const [option]=options(h,'shadowBeast','Summon Beast').options
  assert.equal(option.pool.action,'points')
  assert.equal(option.cost,3)
  assert.ok(cast(h,'shadowBeast','Summon Beast',option.method))
  assert.deepEqual(h.spent,{[option.method]:3})
  assert.equal(readHero(h).focus.id,spell('Summon Beast').id)
  h.spent[option.method]=4
  assert.equal(cast(h,'shadowBeast','Summon Beast',option.method),null)
  assert.equal(h.spent[option.method],4)
})

test('Alchemist tool casts need the actual tools, have separate daily limits and leave ordinary preparation available',()=>{
  const tools=equipment.findIndex(e=>e.name==='Инструменты алхимика')
  const lesser='Lesser Restoration',cauldron='Tasha’s Bubbling Cauldron'
  assert.equal(options(make('Алхимик',8),'reagents',lesser),null)
  assert.equal(options(make('Алхимик',14),'reagents',cauldron),null)
  const h=make('Алхимик',15,{picks:{prepared:[spell(lesser).id]}})
  assert.match(options(h,'reagents',lesser).reason,/Инструменты алхимика/)
  h.loot.push(tools)
  const normal=()=>castingOptions(h,calculate(h),'job|prepared|'+spell(lesser).id)
  assert.ok(normal().options.every(o=>o.pool.level>=2))
  for(const en of [lesser,cauldron]){
    const max=en===lesser?Math.max(1,calculate(h).mods[3]):1
    const [option]=options(h,'reagents',en).options
    assert.equal(option.pool.max,max)
    for(let i=0;i<max;i++)assert.ok(cast(h,'reagents',en,option.method))
    assert.equal(options(readHero(h),'reagents',en).options.length,0)
    assert.ok(normal().options.length)
  }
  rest(h,calculate(h),false)
  assert.equal(options(h,'reagents',lesser).options.length,0)
  rest(h,calculate(h),true)
  assert.equal(options(h,'reagents',lesser).options.length,1)
  assert.equal(options(h,'reagents',cauldron).options.length,1)
})

test('Find the Path needs a held atlas map. Transmuter spends only a stone or a level 7+ slot to preserve it',()=>{
  const h=make('Картограф',15)
  assert.match(options(h,'atlasPath','Find the Path').reason,/Атласа/)
  h.crafted.atlas={maps:1,held:true}
  const [opt]=options(h,'atlasPath','Find the Path').options
  assert.ok(cast(h,'atlasPath','Find the Path',opt.method))
  assert.equal(options(readHero(h),'atlasPath','Find the Path').options.length,0)
  assert.equal(h.crafted.atlas.maps,1)
  const wizard=make('Преобразователь',14)
  assert.equal(options(make('Преобразователь',13),'restoreLife','Raise Dead'),null)
  assert.equal(options(wizard,'restoreLife','Raise Dead').options.length,0)
  rest(wizard,calculate(wizard),true)
  assert.ok(craftItem(wizard,'stone',{first:'Скорость'}))
  assert.deepEqual(options(wizard,'restoreLife','Raise Dead').options.map(o=>o.method),['stone','slot6'])
  assert.equal(cast(wizard,'restoreLife','Raise Dead','slot5'),null)
  assert.ok(cast(wizard,'restoreLife','Raise Dead','slot6'))
  assert.deepEqual(wizard.spent,{slot6:1})
  assert.ok(readHero(wizard).crafted.stone.held)
  assert.equal(cast(wizard,'restoreLife','Raise Dead','slot6'),null)
  assert.ok(craftItem(wizard,'transfer'))
  assert.equal(cast(wizard,'restoreLife','Raise Dead','stone'),null)
  assert.ok(craftItem(wizard,'transfer'))
  assert.ok(cast(wizard,'restoreLife','Raise Dead','stone'))
  assert.ok(!readHero(wizard).crafted.stone)
  assert.deepEqual(wizard.spent,{slot6:1})
  assert.equal(cast(wizard,'restoreLife','Raise Dead','stone'),null)
})

test('Third Eye spends one use, chooses one mode, and ends on either rest. Preserve active mode through native and LSS saves',()=>{
  for(const path of paths.filter(p=>p.sub.name==='Прорицатель')){
    assert.equal(useClassPower(path.make(9),'thirdEye:'+thirdEyeModes[0]),null)
    for(const [index,mode] of thirdEyeModes.entries()){
      const h=path.make(10),before=calculate(h)
      assert.match(classMenu(h,before),/Видение невидимого/)
      assert.equal(useClassPower(h,'thirdEye:unknown'),null)
      assert.equal(useClassPower(h,'thirdEye'),null)
      assert.ok(useClassPower(h,'thirdEye:'+mode))
      assert.equal(useClassPower(h,'thirdEye:'+thirdEyeModes[(index+1)%3]),null)
      const file=toLss(h),embedded=fromLss(file).hero
      delete file.forge24
      for(const saved of [readHero(h),embedded,fromLss(file).hero]){
        const d=calculate(saved)
        assert.equal(d.special.eye,mode)
        assert.ok(classMenu(saved,d).includes(mode+' · до начала отдыха'))
        assert.equal(d.dark,index===0?Math.max(120,before.dark):before.dark)
        if(index===2){
          const spellName='See Invisibility'
          assert.deepEqual(options(saved,'thirdEye',spellName).options.map(o=>o.method),['will'])
          for(let i=0;i<2;i++)assert.ok(cast(saved,'thirdEye',spellName,'will'))
          assert.equal(saved.spent.slot1||0,0)
        }else assert.equal(options(saved,'thirdEye','See Invisibility'),null)
        rest(saved,d,index===0)
        assert.equal(calculate(saved).special.eye,null)
        assert.equal(calculate(saved).dark,before.dark)
        assert.equal(options(saved,'thirdEye','See Invisibility'),null)
        assert.ok(useClassPower(saved,'thirdEye:'+mode))
      }
    }
  }
})

test('a shadow beast can persist for ten rounds without concentration and expires on the next successful cast',()=>{
  const h=make('Теневое чародейство',9),id=spell('Summon Beast').id
  const key='shadowBeast||'+id
  applyCast(h,spell('Hex'),1)
  const choice=castingOptions(h,calculate(h),key)
  assert.ok(choice.shadowBeast&&choice.beastDuration)
  assert.match(castMenu(choice,h.focus),/name="beastDuration"/)
  const method=choice.options[0].method
  const save=h=>{
    const d=calculate(h)
    const row={...spiritPreset(d,id,'Земля',2,'shadowBeast'),spell:id,spiritForm:'Земля',level:2,bound:true,minuteBeast:true,shadowBeast:true}
    assert.ok(saveSummon(h,d,row))
    assert.ok(!h.summons[0].bound)
  }
  assert.match(castSpell(h,key,method,{minuteBeast:true}),/без концентрации/)
  assert.equal(h.focus.id,spell('Hex').id)
  save(h)
  tickSession(h,4)
  const copy=readHero(h),d=calculate(copy)
  assert.equal(copy.summons[0].left,6)
  assert.match(summonStats(d,copy.summons[0]).traits.join(' '),/в пределах 5 фт./)
  assert.match(summonEditor(copy,d,0),/name="minuteBeast"/)
  assert.doesNotMatch(summonEditor(copy,d,0),/name="bound"/)
  stopFocus(copy)
  assert.equal(copy.summons.length,1)
  tickSession(copy,6)
  assert.equal(copy.summons.length,0)
  assert.equal(castSpell(h,key,'slot1',{minuteBeast:true}),null)
  assert.equal(h.summons.length,1)
  assert.ok(castSpell(h,key,method,{minuteBeast:true}))
  assert.equal(h.summons.length,0)
  save(h)
  assert.ok(castSpell(h,key,method))
  assert.equal(h.summons.length,0)
  assert.equal(h.focus.id,id)
  assert.equal(h.focus.left,600)
  const ordinary=make('Круг звёзд',5,{picks:{prepared:[id]}})
  assert.equal(castSpell(ordinary,'job|prepared|'+id,'slot1',{minuteBeast:true}),null)
  assert.deepEqual(ordinary.spent,{})
})
