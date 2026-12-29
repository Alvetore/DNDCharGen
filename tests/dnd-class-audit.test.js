import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells,feats,backgrounds} from '../catalog.js'
import {book} from '../book.js'
import {species} from '../species.js'
import {createHero,readHero,calculate,changeLevel,changeSpell,spellLimit,spellResource,castingOptions,castSpell,
  rest,restOptions,recoverSlots,useClassPower,d20Test,attunementLimit,changeMagicItem} from '../rules.js'
import {applyCast} from '../dnd-session.js'
import {changeSummonHP,saveSummon,summonPreset,summonStats} from '../dnd-summons.js'
import {fromLss,toLss} from '../lss.js'
import {editor,summonEditor,magicReaderTools} from '../views.js'

function hero(id,level,sub,extra={}){
  const job=classes.findIndex(c=>c.id===id)
  const subclass=sub?classes[job].sub.findIndex(s=>s.name===sub):0
  assert.ok(job>=0&&subclass>=0)
  return {...createHero(),race:3,bg:11,armor:'none',shield:'no',job,level,subclass,...extra}
}
const spell=en=>spells.find(s=>s.en===en)
const ids=(...names)=>names.map(n=>spell(n).id)
const token=(en,source='job',group='')=>source+'|'+group+'|'+spell(en).id
const methods=(h,t)=>castingOptions(h,calculate(h),t).options.map(o=>o.method)
const group=(h,key)=>calculate(h).magic.groups.find(g=>g.key===key)
const power=(h,action)=>calculate(h).resources.find(r=>r.action===action)
const roundTrips=h=>[readHero(JSON.parse(JSON.stringify(h))),fromLss(toLss(h)).hero]
const owl=[...book.values()].find(e=>e.cr&&e.en==='Owl').key
const familiar={...summonPreset(owl),key:owl,spell:spell('Find Familiar').id}

test('secondary class proficiencies, expertise and all six monk saves use class levels',()=>{
  const bard=hero('fighter',6,null,{path:Array(3).fill('bard'),choices:{sub_bard:1}})
  assert.equal(calculate(bard).prof.groups.filter(g=>g.key.startsWith('lore')).length,3)
  const cleric=hero('fighter',6,null,{path:Array(3).fill('cleric'),choices:{sub_cleric:4}})
  const {prof}=calculate(cleric)
  assert.equal(prof.expert.length,2)
  assert.ok(prof.expert.every(s=>prof.trained.includes(s)))
  const monk=hero('wizard',15,null,{path:Array(14).fill('monk')})
  assert.deepEqual(calculate(monk).saveProfs.toSorted(),[0,1,2,3,4,5])
  monk.level=14
  assert.equal(calculate(monk).saveProfs.length,2)
})
test('subclass-specific spell lists and resistance choices survive reload on either class',()=>{
  const h=hero('wizard',7,'Некромант',{path:Array(3).fill('warlock'),choices:{sub_warlock:5,warlock_domain:'Домен жизни'}})
  for(const copy of roundTrips(h)){
    const d=calculate(copy)
    assert.ok(d.wards.resist.includes('Некротический'))
    assert.ok(d.magic.sources.find(s=>s.jobId==='warlock').fixed.some(g=>g.spell===spell('Bless')))
    assert.match(editor(copy,d,{step:1}),/warlock_domain/)
  }
  const rogue=hero('rogue',3,'Наследник троицы',{choices:{trinity:'Миркул'}})
  const d=calculate(rogue)
  assert.ok(d.wards.resist.includes('Некротический'))
  assert.ok(d.magic.sources.some(s=>s.fixed.some(g=>g.spell===spell('Chill Touch'))))
  const sorc=hero('sorcerer',6,'Драконье чародейство',{choices:{draconicWard:'Огонь'}})
  assert.ok(calculate(sorc).wards.resist.includes('Огонь'))
  sorc.level=5
  assert.ok(!calculate(sorc).wards.resist.includes('Огонь'))
  const fiend=hero('warlock',10,'Исчадие',{choices:{fiendWard:'Холод'}})
  assert.ok(calculate(fiend).wards.resist.includes('Холод'))
  assert.ok(!calculate(fiend).special.choices.find(g=>g.key==='fiendWard').options.includes('Силовой'))
})
test('Arcana grants two wizard cantrips and one extra prepared spell per tier 6–9, without duplicates',()=>{
  const h=hero('cleric',17,'Домен магии',{picks:{arcana:ids('Light','Fire Bolt')}})
  assert.deepEqual(group(h,'arcana').selected,[spell('Light'),spell('Fire Bolt')])
  assert.ok(spellLimit(group(h,'cantrip'),spell('Light')))
  for(let tier=6;tier<=9;tier++){
    const g=group(h,'arcana'+tier)
    assert.equal(g.selected.length,1)
    assert.ok(g.pool.every(s=>s.level===tier&&s.classes.includes('Волшебник')))
  }
  h.level=16
  assert.equal(group(h,'arcana6'),undefined)
  h.picks.cantrip=ids('Light')
  assert.deepEqual(group(h,'arcana').rejected,[spell('Light').name])
  assert.equal(changeSpell(h,calculate(h).magic,group(h,'arcana'),spell('Light').id),false)
})
test('Book of Shadows rejects spells prepared by another class but accepts unprepared spellbook rituals',()=>{
  const h=hero('wizard',5,null,{path:['warlock','warlock'],choices:{warlock_warlock0:'Договор гримуара'},
    picks:{cantrip:ids('Fire Bolt'),prepared:ids('Detect Magic'),book:ids('Identify'),
      warlock_tome:ids('Fire Bolt'),warlock_ritual:ids('Detect Magic','Identify')}})
  assert.equal(group(h,'warlock_tome').selected.length,0)
  assert.deepEqual(group(h,'warlock_ritual').selected,[spell('Identify')])
  assert.ok(spellLimit(group(h,'warlock_ritual'),spell('Detect Magic')))
  assert.ok(calculate(h).warnings.some(w=>w.includes(spell('Fire Bolt').name)))
})
test('Knowledge divination spends its own Channel Divinity, not a paladin charge',()=>{
  const h=hero('paladin',7,null,{path:Array(4).fill('cleric'),choices:{sub_cleric:4}})
  const detect=token('Detect Magic','cleric_job'),identify=token('Identify','cleric_job')
  const uses=calculate(h).resources.find(r=>r.job==='cleric'&&r.action==='channel')
  assert.ok(!methods(h,token('Command','cleric_job')).includes(uses.key))
  assert.ok(methods(h,detect).includes('ritual'))
  assert.ok(castSpell(h,detect,uses.key))
  assert.ok(castSpell(h,identify,uses.key))
  assert.ok(!methods(h,detect).includes(uses.key))
  assert.equal(power(h,'channel').left,power(h,'channel').max)
  rest(h,calculate(h),false)
  assert.ok(methods(h,detect).includes(uses.key))
})
test('Circle spells share a daily use, Wild Companion spends shape or a slot and expires on long rest',()=>{
  const h=hero('druid',6,'Круг земли')
  assert.ok(castSpell(h,token('Fireball'),'landSpell'))
  assert.ok(!methods(h,token('Blur')).includes('landSpell'))
  const companion=token('Find Familiar','wildCompanion')
  assert.deepEqual(methods(h,companion),['r1','slot0','slot1','slot2'])
  assert.ok(castSpell(h,companion,'r1'))
  assert.equal(power(h,'shape').left,2)
  const row={...familiar,wildCompanion:true}
  assert.ok(saveSummon(h,calculate(h),row))
  assert.equal(summonStats(calculate(h),h.summons[0]).type,'Фея')
  assert.equal(saveSummon(h,calculate(h),row),false)
  changeSummonHP(h,calculate(h),0,-1)
  assert.ok(saveSummon(h,calculate(h),{...row,recast:true},0))
  assert.equal(h.summons[0].lost,0)
  for(const copy of roundTrips(h)){
    rest(copy,calculate(copy),false)
    assert.equal(copy.summons.length,1)
    rest(copy,calculate(copy),true)
    assert.equal(copy.summons.length,0)
    assert.ok(methods(copy,token('Blur')).includes('landSpell'))
  }
})
test('Illusionist phantoms have independent uses and half HP only for the free cast',()=>{
  const h=hero('wizard',6,'Иллюзионист',{choices:{feat4:'Адепт Призыва',stat40:3}})
  const t=token('Summon Beast'),[free,slot]=castingOptions(h,calculate(h),t).options
  assert.equal(free.phantom,true)
  assert.ok(!slot.phantom)
  assert.ok(castSpell(h,t,free.method))
  assert.ok(castingOptions(h,calculate(h),token('Summon Fey')).options.some(o=>o.phantom))
  const spirit={spell:spell('Summon Beast').id,phantom:true,hp:31,ac:13,name:'Дух',bound:true}
  assert.ok(saveSummon(h,calculate(h),spirit))
  for(const copy of roundTrips(h)){
    const d=calculate(copy)
    assert.equal(summonStats(d,copy.summons[0]).hp,15)
    assert.equal(copy.focus.phantom,true)
    assert.equal(d.magic.conjurationSave,undefined)
  }
  assert.ok(saveSummon(h,calculate(h),{...spirit,slotted:true}))
  assert.equal(summonStats(calculate(h),h.summons[1]).hp,31)
  const w=hero('warlock',9,'Космический покровитель')
  const guardians=token('Spirit Guardians')
  const choice=castingOptions(w,calculate(w),guardians).options[0]
  assert.equal(choice.level,5)
  assert.ok(castSpell(w,guardians,choice.method))
  assert.equal(w.focus.level,5)
})
test('pact uses follow the warlock tier, including switching to a multiclass with ordinary slots',()=>{
  const h=hero('warlock',2,null,{spent:{slot0:1}})
  assert.ok(changeLevel(h,calculate(h),3))
  assert.deepEqual(h.spent,{slot1:1})
  assert.ok(changeLevel(h,calculate(h),4,'wizard'))
  assert.deepEqual(h.spent,{pact1:1})
  h.spent.slot0=2
  assert.ok(changeLevel(h,calculate(h),6))
  assert.deepEqual(h.spent,{slot0:2,pact2:1})
  assert.ok(changeLevel(h,calculate(h),4,'warlock'))
  assert.deepEqual(h.spent,{slot2:1})
})
test('Magical Cunning restores only pact slots, capped at half rounded up, all at level 20',()=>{
  const h=hero('wizard',14,null,{path:Array(11).fill('warlock'),spent:{slot0:1,pact4:3}})
  const key=power(h,'cunning').key
  assert.ok(useClassPower(h,key))
  assert.deepEqual(h.spent,{slot0:1,pact4:1,[key]:1})
  assert.equal(useClassPower(h,key),null)
  const pure=hero('warlock',20)
  assert.equal(useClassPower(pure,'r1'),null)
  pure.spent.slot4=4
  assert.ok(useClassPower(pure,'r1'))
  assert.equal(pure.spent.slot4,0)
})
test('short-rest recovery validates both budgets and shared missing slots before spending anything',()=>{
  const h=hero('wizard',12,'Некромант',{path:Array(6).fill('druid'),choices:{sub_druid:1},exhaustion:2,spent:{slot0:2,slot2:1,slot5:1}})
  const options=restOptions(calculate(h)).options
  assert.deepEqual(options.map(x=>x.limit),[3,3])
  const pick=(source,pool,count=1)=>({source,pool,count})
  const [a,b]=options.map(x=>x.r.key)
  for(const bad of [[pick(a,'slot5')],[pick(a,'slot2'),pick(a,'slot0')],[pick(a,'slot0',2),pick(b,'slot0')],[pick(a,'slot0',-1)]]){
    assert.equal(recoverSlots(h,bad,{grimoire:true}),false)
    assert.equal(h.exhaustion,2)
    assert.deepEqual(h.spent,{slot0:2,slot2:1,slot5:1})
  }
  assert.ok(recoverSlots(h,[pick(a,'slot2'),pick(b,'slot0')],{grimoire:true}))
  assert.equal(h.exhaustion,1)
  assert.equal(h.spent.slot0,1)
  assert.equal(h.spent.slot2,0)
  assert.equal(h.spent.slot5,1)
  assert.equal(restOptions(calculate(h)).options.length,0)
  assert.equal(recoverSlots(h,[pick(a,'slot0')]),false)
})
test('LSS edits distinguish all unchecked, edited filled totals and the pact slot maximum',()=>{
  const h=hero('warlock',8,null,{path:Array(3).fill('wizard'),spent:{slot0:2,pact2:1}})
  const f=toLss(h)
  const edit=fn=>{
    const data=JSON.parse(f.data)
    fn(data.spells,data.spellsPact)
    return fromLss({...f,data:JSON.stringify(data)}).hero
  }
  const clear=edit((slots,pact)=>{
    // Older files also carried individual checkboxes, sometimes with a stale total.
    for(let i=0;i<4;i++)slots['level-1-slot-'+i]={isChecked:false}
    for(let i=0;i<2;i++)pact['level-3-slot-'+i]={isChecked:false}
  })
  assert.deepEqual(calculate(clear).magic.slots,[4,2])
  assert.deepEqual(calculate(clear).magic.pact,[0,0,2])
  assert.equal(clear.adjustments.slots,undefined)
  assert.deepEqual(clear.spent,{slot0:0,pact2:0})
  const count=edit((slots,pact)=>{slots['slots-1'].filled=3;pact['slots-3'].filled=2})
  assert.deepEqual(count.spent,{slot0:3,pact2:2})
})
test('Lessons, level feats and campaign rewards grant spells with their own ability and limits',()=>{
  const h=hero('warlock',4,null,{choices:{
    warlock0:'Уроки древних',warlock0Origin:'Мистический артист',origin509:4,
    warlock1:'Уроки древних',warlock1Origin:'Колдовской могильщик',feat4:'Магическая перегрузка'
  }})
  for(const copy of roundTrips(h)){
    const d=calculate(copy)
    const source=d.magic.sources.find(s=>s.label==='Мистический артист')
    assert.equal(source.stat,4)
    assert.equal(source.fixed[0].spell,spell('Minor Illusion'))
    assert.ok(group(copy,'undertakerTrick').pool.every(s=>!s.level&&s.school==='Некромантия'))
    assert.ok(d.magic.sources.find(s=>s.label==='Магическая перегрузка').fixed.some(g=>g.spell===spell('Fire Bolt')))
  }
  for(const name of ['Магический заслон','Колдовское красноречие','Мистические предвестия','Мистический лазутчик','Птенец Изумрудного анклава','Искра чаропламени']){
    const h=hero('fighter',1,null,{rewards:[{id:'one',name,feat:name}]})
    const src=calculate(readHero(h)).magic.sources.find(s=>s.label===name)
    assert.ok(src?.options&&src.fixed.length===1,name)
    assert.deepEqual(methods(h,token(src.fixed[0].spell.en,src.key)),[name==='Птенец Изумрудного анклава'?'ritual':'cantrip'])
  }
})
test('Magic Connoisseur uses the chosen Initiate list and its ability, with separate daily uses',()=>{
  const h=hero('wizard',8,null,{bg:backgrounds.findIndex(b=>b.feat==='Посвящённый в магию (Волшебник)'),
    choices:{init0:4,feat4:'Сведущий в магии',feat8:'Посвящённый в магию',list2:'Друид',init2:5}})
  const source=()=>calculate(h).magic.sources.find(s=>s.key==='featMagic4')
  assert.equal(source().stat,4)
  assert.ok(source().groups.every(g=>g.pool.every(s=>s.classes.includes('Волшебник'))))
  h.choices.featMagic4List='Друид'
  assert.equal(source().stat,5)
  for(const [index,g] of source().groups.entries()){
    const s=g.selected[0]
    assert.equal(s.level,index+1)
    assert.ok(s.classes.includes('Друид'))
    const t=token(s.en,'featMagic4',g.key)
    assert.ok(castSpell(h,t,g.key))
    assert.ok(!methods(h,t).includes(g.key))
    assert.ok(methods(h,t).includes('slot'+index))
  }
})
test('each Adept list follows the offline rule table and the highest slot tier across classes',()=>{
  const schools=feats.filter(f=>f.id.endsWith('-adept')&&f.name.startsWith('Адепт ')&&parseInt(f.id)>=519)
  assert.equal(schools.length,8)
  for(const feat of schools){
    const h=hero('wizard',9,null,{path:Array(5).fill('cleric'),choices:{feat9:feat.name,stat90:5}})
    const a=hero('warlock',5,null,{choices:{feat4:feat.name}})
    const src=h=>calculate(h).magic.sources.find(s=>s.label===feat.name)
    const names=book.get('feats/'+feat.id).full.split('\n').filter(l=>/^\d\t/.test(l)).map(l=>l.slice(2).replace('лазание','лазанье'))
    assert.equal(src(h).stat,5)
    assert.deepEqual(src(h).fixed.map(g=>g.spell.name),names)
    assert.deepEqual(src(a).fixed.map(g=>g.spell.name),names.slice(0,3))
  }
})
test('Conjuration Adept adds its ability only on checks to maintain Conjuration spells',()=>{
  const h=hero('wizard',4,null,{choices:{feat4:'Адепт Призыва',stat40:3}})
  for(const [name,match] of [['Entangle',true],['Invisibility',false]]){
    applyCast(h,spell(name),2)
    const d=calculate(h)
    const save=kind=>d20Test(d,kind,2,()=>10).total
    assert.equal(save('concentration')-save('saveRoll'),match?d.mods[3]:0)
  }
})
test('Familiar Friend applies hit points once per cast, selected resistance and independent daily spells',()=>{
  const h=hero('warlock',12,null,{choices:{warlock0:'Уроки древних',warlock0Origin:'Друг-фамильяр',
    origin516:4,feat4:'Стихийный фамильяр',feat8:'Потусторонний фамильяр',feat12:'Воинственный фамильяр'}})
  const d=calculate(h)
  const friend=d.magic.sources.find(s=>s.label==='Друг-фамильяр')
  const battle=d.magic.sources.find(s=>s.key==='battleFamiliar')
  assert.equal(friend.stat,4)
  assert.equal(battle.stat,friend.stat)
  const use=spellResource(d,friend,friend.fixed[0],spell('Find Familiar'))
  const find=token('Find Familiar',friend.key)
  assert.ok(castSpell(h,find,use.key))
  assert.deepEqual(methods(h,find),['ritual','slot4'])
  assert.match(summonEditor(h,d,-1,{spell:familiar.spell}),/name="energy".*name="power"/s)
  const row={...familiar,energy:'Огонь',power:'Яд'}
  assert.ok(saveSummon(h,d,row))
  changeSummonHP(h,d,0,-7,'Огонь')
  changeSummonHP(h,d,0,-5,'Яд')
  for(const copy of roundTrips(h)){
    copy.level=13
    const stats=summonStats(calculate(copy),copy.summons[0])
    assert.equal(stats.hp,row.hp+24)
    assert.equal(stats.lost,5)
    assert.ok(saveSummon(copy,calculate(copy),{...row,recast:true},0))
    assert.equal(summonStats(calculate(copy),copy.summons[0]).current,row.hp+26)
    rest(copy,calculate(copy),true)
    assert.ok(methods(copy,find).includes(use.key))
  }
})
test('old fighter counters remain attached to Action Surge and Indomitable when changing subclass',()=>{
  for(const [sub,spent] of [['Мастер боя',{r3:1,r4:2}],['Чемпион',{r2:1,r3:2}]]){
    const h=readHero(hero('fighter',17,sub,{spent}))
    for(const index of [0,3]){
      h.subclass=index
      const d=calculate(h)
      assert.equal(d.resources.find(r=>r.name==='Всплеск действий').left,1)
      assert.equal(d.resources.find(r=>r.name==='Неукротимый').left,1)
    }
  }
})

test('Thief gains an attunement slot at rogue level 13, including as a secondary class',()=>{
  assert.equal(attunementLimit(hero('rogue',12,'Вор')),3)
  assert.equal(attunementLimit(hero('rogue',13,'Вор')),4)
  assert.equal(attunementLimit(hero('rogue',13,'Убийца')),3)
  const h=hero('fighter',16,'Мастер боя',{path:Array(13).fill('rogue')})
  assert.equal(calculate(h).magicGear.limit,4)
  h.path.pop()
  assert.equal(calculate(h).magicGear.limit,3)
})
test('spellcaster attunement checks the character’s own spells, including species, feats and rewards',()=>{
  const restricted=[...book.values()].filter(e=>e.magicItem&&e.fields['Кем настраивается']==='заклинателем')
  const wand=restricted.find(e=>e.en==='Wand of the War Mage, +2')
  for(const entry of restricted){
    const h=hero('fighter',5,'Мастер боя',{refs:[entry.key]})
    assert.match(magicReaderTools(entry,true,calculate(h)),/хотя бы одно заклинание/)
    assert.equal(changeMagicItem(h,entry.key,'attune'),false)
    assert.equal(h.magicItems.length,0)
    assert.equal(h.attunements.length,0)
  }
  for(const extra of [
    {race:species.findIndex(r=>r.id==='aasimar')},
    {bg:backgrounds.findIndex(b=>b.feat==='Посвящённый в магию (Друид)')},
    {choices:{feat4:'Мистический артист'}},
    {rewards:[{id:'one',name:'Награда',stat:4,spells:[{id:spell('Light').id,mode:'will'}]}]},
    {path:['wizard']}
  ]){
    const h=hero('fighter',5,'Мастер боя',extra)
    for(const action of ['take','equip','attune'])assert.ok(changeMagicItem(h,wand.key,action))
    assert.equal(calculate(h).magicGear.spell,2)
    const lost=hero('fighter',5,'Мастер боя',{magicItems:h.magicItems,attunements:h.attunements})
    assert.equal(calculate(lost).magicGear.spell,0)
    assert.ok(changeMagicItem(lost,wand.key,'attune'))
    assert.equal(lost.attunements[0].checked,false)
  }
})
