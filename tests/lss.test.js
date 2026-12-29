import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells,backgrounds} from '../catalog.js'
import {createHero,calculate,readHero,rest,d20Test,skills} from '../rules.js'
import {editor,sheet,select} from '../views.js'
import {cards} from '../lss-cards.js'
import {toLss,fromLss,importFile} from '../lss.js'

const makeHero=(id,changes={})=>({...createHero(),job:classes.findIndex(c=>c.id===id),race:3,bg:11,...changes})
const field=value=>({value})
const paragraph=text=>field({data:{type:'doc',content:[{type:'paragraph',content:[{type:'text',text}]}]}})
function external(){
  // Deliberately independent of the exporter and the optional settings snapshot.
  return {
    version:'2',jsonType:'character',sheetEdition:'2024',edition:'2024',
    data:{
      name:field('Ива'),info:{charClass:field('Бард'),level:field(1),race:field('Эльфийка (л)'),background:field('Гильдейская рем.')},
      stats:Object.fromEntries(['str','dex','con','int','wis','cha'].map((name,i)=>[name,{name,score:[8,14,12,11,13,16][i]}])),
      skills:{arcana:{isProf:2},'animal handling':{isProf:1},'sleight of hand':{isProf:1}},saves:{wis:{isProf:true}},
      coins:{pp:field(1),gp:field(2),ep:field(1),sp:field(3),cp:field(4),total:field(0)},
      vitality:{'hp-current':field(6),'hp-max':field(13),'hp-temp':field(3),speed:field('35 футов'),initiative:field('+6'),ac:field(18)},
      text:{equipment:paragraph('Лютня'),background:field('<p>В детстве<br>Река &amp; лес</p>'),
        prof:field('<p>Языки: Общий, Эльфийский</p><p>Инструменты: Лютня</p>'),
        'spells-level-0':field('<p>Фокусы [Prestidigitation]</p>'),'spells-level-1':field('Sleep'),
        'notes-1':paragraph('Фишка. Ищу легенды'),'notes-2':paragraph('Слабость. Боюсь темноты')},
      resources:{song:{name:'Песня',resolvedMax:3,current:1,isShortRest:true}},
      unknownField:'ignore'
    }
  }
}

test('exports LSS v2 wrapper, abilities, gameplay, equipment and ProseMirror resources',()=>{
  const h={...createHero(),level:2,damage:2,temp:5,extraGold:1.26,spent:{hitDice:1,slot0:1},notes:'Первая\nВторая'}
  const d=calculate(h),file=toLss(h),data=JSON.parse(file.data)
  assert.deepEqual([file.version,file.edition,file.sheetEdition,file.jsonType,file.spells.mode],['2','2024','2024','character','cards'])
  assert.match(file.disabledBlocks._id,/^[a-f0-9]{24}$/)
  assert.equal(file.linkAccess,'none')
  assert.equal(data.info.charClass.value,'Следопыт')
  assert.deepEqual(Object.values(data.stats).map(v=>v.score),d.scores)
  assert.equal(data.saves.dex.isProf,true)
  assert.equal(data.skills.survival.isProf,2)
  assert.equal(data.vitality['hp-current'].value,d.hp-2)
  assert.equal(data.vitality['hp-temp'].value,5)
  assert.equal(data.vitality['hp-dice-current'].value,1)
  assert.deepEqual(data.spells,{'slots-1':{value:2,filled:1}})
  assert.deepEqual(data.spellsPact,{})
  const bow=data.weaponsList.find(w=>w.name.value==='Длинный лук')
  assert.equal(bow.mod,undefined)
  assert.equal(d.mods[1]+(bow.isProf?d.pb:0)+(bow.modBonus?.value||0),7)
  assert.deepEqual([data.coins.gp.value,data.coins.sp.value,data.coins.cp.value],[11,2,6])
  assert.doesNotMatch(JSON.stringify(data.text.equipment),/\d+ ЗМ/)
  assert.equal(data.text.features.value.data.type,'doc')
  assert.equal(data.text.features.value.data.content.length,2)
  const nodes=data.text.traits.value.data.content.filter(n=>n.type==='resource')
  assert.ok(nodes.length)
  for(const n of nodes)assert.equal(data.resources[n.attrs.id].id,n.attrs.id)
  assert.ok(file.spells.prepared.includes('698197caa5dc6923c7028dab'))
})

test('card IDs, wizard spellbook, text fallback, pact magic and noncasters',()=>{
  const ids=Object.values(cards)
  assert.equal(new Set(ids).size,ids.length)
  for(const [key,id] of Object.entries(cards)){
    assert.match(id,/^[a-f0-9]{24}$/)
    assert.ok(spells.some(s=>s.id===key))
  }
  const wizard=toLss(makeHero('wizard',{level:5,picks:{prepared:['10704-witch-bolt','10680-thunderwave']}}))
  const inner=JSON.parse(wizard.data)
  assert.equal(inner.spellsInfo.base.code,'int')
  assert.match(JSON.stringify(inner.text['spells-level-1']),/Ведьмин снаряд/)
  assert.match(JSON.stringify(inner.text.spellbook),/Ведьмин снаряд/)
  assert.ok(wizard.spells.book.includes(cards['10680-thunderwave']))
  delete wizard.forge24
  wizard.spells.prepared.push('unknown-card')
  const {hero,warnings}=fromLss(wizard)
  assert.deepEqual(hero.picks.prepared.sort(),['10680-thunderwave','10704-witch-bolt'])
  assert.match(hero.notes,/unknown-card/)
  assert.match(warnings.join(' '),/заклинаний/)
  const warlock=toLss(makeHero('warlock',{level:9,spent:{slot4:1}}))
  const pact=JSON.parse(warlock.data)
  assert.deepEqual(pact.spells,{})
  assert.deepEqual(pact.spellsPact,{'slots-5':{value:2,filled:1}})
  assert.equal(fromLss(pact).hero.spent.slot4,1)
  pact.spellsPact={'slots-1':{value:2,filled:2}}
  assert.equal(fromLss(pact).hero.spent.slot4,2)
  const fighter=JSON.parse(toLss(makeHero('fighter')).data)
  assert.deepEqual(fighter.spells,{})
  assert.deepEqual(fighter.spellsPact,{})
  assert.equal(fighter.spellsInfo.base.value,'')
  assert.equal(fighter.info.size.value,'small')
  const saved=readHero(makeHero('fighter'))
  assert.deepEqual(fromLss(toLss(saved)).hero,saved)
})

test('imports standalone, object and string sheets, old HTML, proficiencies, balances and counters',()=>{
  const file=external()
  for(const source of [file.data,file,{...file,data:JSON.stringify(file.data)}]){
    const {hero:h,missing}=importFile('\uFEFF'+JSON.stringify(source))
    assert.deepEqual(missing,[])
    const d=calculate(h)
    assert.deepEqual([d.c.name,d.r.name,d.b.name,h.line],['Бард','Эльф','Ремесленник',1])
    assert.deepEqual(d.scores,[8,14,12,11,13,16])
    assert.deepEqual([d.hp,d.hp-h.damage,h.temp,d.ac,d.speed,d.initiative,d.gold],[13,6,3,18,35,6,12.84])
    assert.equal(d.pack,'Лютня')
    assert.equal(d.bgPack,'')
    assert.equal(h.past,'В детстве\nРека & лес')
    assert.equal(h.hook,'Ищу легенды')
    assert.equal(h.weakness,'Боюсь темноты')
    assert.deepEqual(d.prof.known,['Общий','Эльфийский'])
    assert.deepEqual(d.prof.toolList,['Лютня'])
    assert.deepEqual(d.prof.expert,['Тайная магия'])
    assert.equal(d.skillBonus['Тайная магия'],4)
    assert.equal(d.skillBonus['Ловкость рук'],4)
    assert.equal(d.skillBonus['Обращение с животными'],3)
    assert.deepEqual(d.saves,[-1,2,1,0,3,3])
    assert.deepEqual(h.picks.cantrip,['10610-prestidigitation'])
    assert.deepEqual(h.picks.prepared,['10644-sleep'])
    assert.equal(d.resources.find(r=>r.name==='Песня').left,1)
    assert.match(sheet(h,d),/Поправки LongStoryShort/)
    assert.equal(calculate({...h,adjustments:{}}).initiative,2)
  }
})

const doc=(...content)=>field({data:{type:'doc',content}})
const line=text=>({type:'paragraph',content:[{type:'text',text}]})
const spoiler=(title,...content)=>({type:'spoiler',content:[
  {type:'spoilerSummary',content:[{type:'text',text:title}]},{type:'spoilerContent',content}
]})
function pactSheet(){
  const file=external()
  file.data={
    name:field('Ива'),info:{charClass:field('warlock'),level:field(2),race:field('human'),background:field('Послушник')},
    stats:file.data.stats,exhaustion:1,
    vitality:{'hp-current':field(8),'hp-max':field(13),ac:field(14)},
    bonuses:[
      {target:'speed.walk',mode:'set',value:30},{target:'hp.max',expr:'[CON]*[LVL]'},
      ...['religion','insight','investigation','perception','deception'].map(s=>({target:'prof.skill.'+s,mode:'upgrade',value:1}))
    ],
    text:{
      feats:doc(spoiler('Бдительный')),
      prof:doc(spoiler('Языки',line('Общий, Инфернальный, Гномий')),spoiler('Инструменты',line('Каллиграфические принадлежности'))),
      traits:doc({...spoiler('Доспех теней'),attrs:{removed:true}},spoiler('Воззвания',
        spoiler('Договор Цепи',line('Описание')),spoiler('Маска тысячи лиц'),spoiler('Мучительный Взрыв'))),
      equipment:doc(line('Проклёпанная кожа (12 + Лов)'),{type:'resource',attrs:{id:'supplies'}},spoiler('Рюкзак',line('Мел')))
    },
    resources:{
      supplies:{location:'equipment',name:'Припасы',maxExpr:'7',current:3},
      charge:{name:'Исцеляющее слово [Healing Word]',max:1,current:0,isLongRest:true},
      'resource:class:magical-cunning':{name:'Магическая хитрость',max:1,current:0,isLongRest:true}
    },
    spellsInfo:{charges:{[cards['10539-healing-word']]:'charge'}},
    spellsPact:{'slots-1':{},'level-1-slot-0':{isChecked:true}},
    weaponsList:[{name:field('Мистический снаряд'),ability:'cha',isProf:true,dmg:field('1к10+[cha]')}]
  }
  file.wizard={choices:{'srd-2024:human':{skills:['perception']},'srd-2024:warlock':{skills:['deception','investigation']}}}
  file.spells={prepared:[cards['10494-eldritch-blast'],cards['10508-find-familiar']],
    granted:[{id:'698197eda5dc6923c7029220'},{id:cards['10539-healing-word']}]}
  return file
}

test('nested LSS sections preserve languages, actual skill choices and active invocations',()=>{
  const file=pactSheet()
  file.data=JSON.stringify(file.data)
  const {hero:h}=importFile(JSON.stringify(file))
  const d=calculate(h)
  assert.deepEqual(d.prof.known,['Общий','Инфернальный','Гномий'])
  assert.deepEqual(d.prof.toolList,['Инструменты каллиграфа'])
  assert.deepEqual([h.choices.race0,h.choices.class0,h.choices.class1],['Восприятие','Обман','Расследование'])
  assert.deepEqual(d.special.choices.map(g=>g.value),['Договор цепи','Маска многих лиц','Мучительный взрыв'])
  assert.deepEqual(d.magic.sources[0].fixed.map(g=>g.spell.en),['Find Familiar','Disguise Self'])
  assert.ok(h.picks.miCantrip0.includes('10676-thaumaturgy'))
  assert.equal(d.worn.name,'Проклёпанный кожаный доспех')
  assert.match(d.pack,/Припасы\nРюкзак\nМел/)
  assert.deepEqual([d.ac,d.speed,d.hp,d.hp-h.damage],[14,25,15,8])
  // Infernal is rare and this warlock has no extra language. Keep the explicit list.
  assert.deepEqual(h.adjustments,{known:['Общий','Инфернальный','Гномий']})
  assert.equal(d.attacks[0].linkedSpell.en,'Eldritch Blast')
  assert.equal(d.attacks[0].damage,'1к10+3')
  assert.equal(d20Test(d,'attack',0,()=>10).total,13)
  assert.equal(d.cantrips.length,0)
  assert.doesNotMatch(sheet(h,d),/Доспех теней|undefined|NaN/)
})

test('imported proficiency lists replace automatic slots even on older saves',()=>{
  const file=external()
  file.data.info={charClass:field('Плут'),level:field(2),race:field('Человек'),background:field('Преступник')}
  file.data.text.prof=field('Языки: Общий, Сильван, Орочий\nИнструменты: Воровские инструменты')
  const {hero}=fromLss(file)
  assert.equal(hero.choices.lang2,'Сильван') // Rare language fits the rogue's flexible choice.
  assert.equal(hero.choices.swap0,undefined)
  Object.assign(hero.choices,{lang0:'Эльфийский',lang1:'Дварфийский',lang2:'Великаний',swap0:'Бандура'})
  const h=readHero(hero),d=calculate(h)
  assert.deepEqual(d.prof.known,['Общий','Сильван','Орочий'])
  assert.deepEqual(d.prof.toolList,['Воровские инструменты'])
  assert.ok(!d.prof.groups.some(g=>/^(lang|swap)/.test(g.key)))
  const form=editor(h,d,{step:4})
  for(const name of [...d.prof.known,...d.prof.toolList])assert.ok(form.includes('value="'+name+'" selected'))
  assert.doesNotMatch(form,/Замена инструмента|value="(Бандура|Великаний|Эльфийский|Дварфийский)" selected/)
  assert.deepEqual(fromLss(toLss(h)).hero,h)
  h.adjustments={}
  const normal=calculate(h).prof
  assert.equal(normal.groups.filter(g=>g.key.startsWith('lang')).length,3)
  assert.ok(!normal.groups.some(g=>g.key==='swap0'))
  h.swapTools=true
  assert.ok(calculate(h).prof.groups.some(g=>g.key==='swap0'))
})

test('edited lists survive reload and standalone LSS export without losing other notes',()=>{
  const file=external()
  file.data.text.prof=field('Языки\nОбщий, Диалект долины\nИнструменты: Лютня\nЗаметка: гильдия')
  const {hero}=fromLss(file)
  assert.deepEqual(hero.adjustments.known,['Общий','Диалект долины'])
  hero.adjustments.known.push('Гномий')
  hero.adjustments.toolList=[]
  const h=readHero(hero),d=calculate(h)
  assert.doesNotMatch(editor(h,d,{step:4}),/Инструмент барда/)
  assert.doesNotMatch(sheet(h,d),/Инструменты: Лютня/)
  const saved=toLss(h)
  assert.deepEqual(fromLss(saved).hero,h)
  delete saved.forge24
  const copy=fromLss(saved).hero
  assert.deepEqual(calculate(copy).prof.known,['Общий','Диалект долины','Гномий'])
  assert.deepEqual(calculate(copy).prof.toolList,[])
  assert.match(copy.blocks.find(b=>b.key==='prof').text,/Заметка: гильдия/)
})

test('charged spells and class counters merge while consumables stay spent on rest',()=>{
  const h=fromLss(pactSheet()).hero
  const d=calculate(h)
  assert.equal(d.resources.length,5)
  assert.deepEqual(d.resources.map(r=>r.left),[2,0,1,0,3])
  assert.equal(d.resources.at(-1).reset,'manual')
  assert.deepEqual(fromLss(toLss(h)).hero,h)
  rest(h,d,false)
  assert.deepEqual(calculate(h).resources.map(r=>r.left),[2,0,2,0,3])
  rest(h,calculate(h),true)
  assert.equal(calculate(h).speed,30)
  assert.deepEqual(calculate(readHero(h)).resources.map(r=>r.left),[2,1,2,1,3])
})

test('unknown card IDs survive export, remote portraits stay offline and are disclosed',()=>{
  const file=pactSheet(),id='abcdef0123456789abcdef01'
  file.data.avatar={webp:'https://example.invalid/avatar.webp'}
  file.spells.prepared.push(id)
  const {hero,warnings}=fromLss(file)
  assert.equal(hero.portrait,'')
  assert.match(warnings.join(' '),/портрет/)
  assert.ok(hero.notes.includes(id))
  assert.ok(toLss(readHero(hero)).spells.prepared.includes(id))
  assert.deepEqual(fromLss(toLss(hero)).hero,hero)
  assert.deepEqual(readHero({...hero,unmappedCards:[{list:'prepared',id:'<img>'},{list:'invalid',id}]}).unmappedCards,[])
})

test('manual matching, escaping, validation and native JSON compatibility',()=>{
  const file=external(),raw='<img onerror=alert()>'
  file.data.info.race.value=raw
  file.data.name.value=raw
  file.data.text.features=paragraph('</textarea><script>alert()</script>')
  file.data.text.prof=paragraph('Языки: '+raw)
  const {missing}=fromLss(file)
  assert.equal(missing.length,1)
  assert.equal(missing[0].key,'race')
  assert.doesNotMatch(select('race',missing[0].raw,'',[]),/<img/)
  assert.ok(fromLss(file,{race:500}).missing.length)
  const {hero}=fromLss(file,{race:1})
  assert.match(hero.notes,/Вид в LSS/)
  assert.doesNotMatch(sheet(hero,calculate(hero)),/<script>|<img onerror/)
  assert.throws(()=>importFile('x'))
  for(const bad of [null,[],{}, {data:'{'},{...file,jsonType:'monster'},{...file.data,stats:{}},{...file.data,info:{level:field(21)}},{...file.data,info:{level:field('abc')}}])assert.throws(()=>fromLss(bad))
  const old=createHero()
  delete old.noBgPack
  delete old.adjustments
  const native=importFile(JSON.stringify(old))
  assert.ok(native.native)
  assert.deepEqual(native.hero,readHero(createHero()))
})

test('edits in LSS take precedence over the optional local snapshot',()=>{
  const h=makeHero('wizard',{level:5,portrait:'data:image/png;base64,AAAA',spent:{slot0:2,hitDice:1},notes:'Архив'})
  const f=toLss(h),data=JSON.parse(f.data)
  data.name.value='Нова'
  data.vitality['hp-current'].value=0
  data.vitality['hp-dice-current'].value=5
  data.spells['slots-1'].filled=0
  for(let i=0;i<4;i++)data.spells['level-1-slot-'+i]={isChecked:false}
  data.text.equipment=paragraph('Новый рюкзак')
  data.text['notes-1']=paragraph('Договор')
  data.coins={cp:field(37)}
  data.skills.history.isProf=2
  data.stats.cha.score=16
  const {hero}=fromLss({...f,data})
  const d=calculate(hero)
  assert.deepEqual([hero.name,hero.portrait,hero.notes,hero.hook],['Нова',h.portrait,'Архив','Договор'])
  assert.deepEqual([d.hp-hero.damage,hero.spent.hitDice,hero.spent.slot0,d.scores[5],d.gold],[0,0,0,16,0.37])
  assert.ok(d.prof.expert.includes('История'))
  assert.equal(d.pack,'Новый рюкзак')
  assert.equal(d.bgPack,'')
})

test('LSS skill labels preserve old saved choices, expertise, adjustments and roll keys',()=>{
  const keys=['Расследование','Тайная магия','Обращение с животными']
  const labels=['Анализ','Магия','Уход за животными']
  const h=readHero(makeHero('bard',{
    bg:backgrounds.findIndex(b=>b.name==='Писарь'),level:2,
    choices:{class0:keys[1],class1:keys[2],expert0:keys[0]},
    adjustments:{trained:keys,expert:[keys[0]],skills:skills.map(s=>keys.includes(s)?1:0),passive:[0,0,2]}
  }))
  const d=calculate(h),form=editor(h,d,{step:4})
  assert.match(editor(h,d,{step:2}),/Восприятие, Анализ/)
  assert.match(form,/<span>Анализ<\/span>/)
  assert.match(form,/Анализ \+1, Магия \+1, Уход за животными \+1/)
  assert.match(form,/Анализ \+2/)
  const data=JSON.parse(toLss(h).data)
  for(const [i,code] of ['investigation','arcana','animal handling'].entries()){
    const key=keys[i],label=labels[i]
    assert.ok(form.includes('value="'+key+'" selected >'+label+'</option>'))
    assert.equal(data.skills[code].isProf,i===0?2:1)
    assert.equal(data.bonuses.find(b=>b.target==='skill.'+code).label,'Умения класса · '+label)
    assert.equal(d20Test(d,'skill',key,()=>12).total,12+d.skillBonus[key])
  }
  for(const html of [sheet(h,d),sheet(h,d,true)]){
    assert.ok(html.includes('<span>Анализ</span><b>'+d.passive[2]+'</b>'))
    for(const label of labels)assert.ok(html.includes('</span>'+label+'<small>'))
    assert.doesNotMatch(html.replace(/<[^>]+>/g,''),/Расследование|Тайная магия|Обращение с животными/)
  }
  assert.deepEqual(calculate(fromLss(data).hero).skillBonus,d.skillBonus)
})

test('all classes and levels round-trip with and without local settings',()=>{
  for(const [job,c] of classes.entries())for(let level=1;level<=20;level++){
    const h=readHero({...createHero(),job,level,damage:1,temp:3,extraGold:1.04,resources:[{name:'Пример',max:2,short:true}]})
    const d=calculate(h)
    for(const r of d.resources)h.spent[r.key]=Math.min(1,r.max)
    const file=toLss(h),label=c.name+' '+level
    assert.deepEqual(fromLss(file).hero,h,label)
    delete file.forge24
    const {hero}=fromLss(file)
    const actual=calculate(hero),expected=calculate(h)
    for(const k of ['hp','speed','dark','ac','gold','saves','scores','initiative','skillBonus','resources'])
      assert.deepEqual(actual[k],expected[k],label+' '+k)
    const selections=d=>d.magic.groups.map(g=>[g.key,g.selected.map(s=>s.id).sort()])
    assert.deepEqual(selections(actual),selections(expected),label)
  }
})
