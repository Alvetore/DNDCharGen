import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,equipment} from '../catalog.js'
import {calculate,codes,createHero,d20Test,damageRoll,readHero,rest,changeHitPoints,setHitPoints,isDead,deathSave,needsDeathSave,setCondition} from '../rules.js'
import {fromLss,importFile,toLss} from '../lss.js'
import {importSummary,sheet} from '../views.js'

const field=value=>({value})
const job=id=>classes.findIndex(c=>c.id===id)
const item=name=>equipment.findIndex(e=>e.name===name)
const stats=scores=>Object.fromEntries(codes.map((k,i)=>[k,{name:k,score:scores[i]}]))
const load=hero=>readHero(JSON.parse(JSON.stringify(hero)))

test('a session journal is editable even with biography and LSS blocks and round trips separately',()=>{
  const h={...createHero(),race:0,bg:0,job:job('fighter'),past:'Моя история',notes:'Обучение',
    blocks:[{key:'notes-4',title:'Другое',text:'Исходный блок'}]}
  const d=calculate(h)
  assert.match(sheet(h,d),/data-part="notes"><h3>Заметки<\/h3><textarea data-text="journal"/)
  assert.doesNotMatch(sheet(h,d,true),/data-part="notes"/)
  h.journal='День 1\n\n</textarea><b>Ключ</b>'
  assert.equal(load(h).journal,h.journal)
  assert.match(sheet(h,d,true),/День 1\n\n&lt;\/textarea&gt;&lt;b&gt;Ключ/)
  assert.doesNotMatch(sheet(h,d),/<b>Ключ<\/b>/)
  const file=toLss(h),data=JSON.parse(file.data)
  assert.equal(data.text['notes-5'].customLabel,'Заметки Кузницы')
  assert.equal(fromLss(file).hero.notes,h.notes)
  delete file.forge24
  const copy=fromLss(file).hero
  assert.equal(copy.journal,h.journal)
  assert.equal(copy.blocks.find(b=>b.key==='notes-4').text,'Исходный блок')
  assert.equal(copy.past,h.past)
})

test('quick conditions share timed effects and remove timers when dismissed',()=>{
  const h=createHero()
  setCondition(h,'prone',1)
  setCondition(h,'prone',1)
  setCondition(h,'unknown',1)
  h.conditionRounds.prone=3
  setCondition(h,'exhaustion',7)
  assert.deepEqual(h.conditions,['prone'])
  assert.equal(h.exhaustion,6)
  const html=sheet(h,calculate(h))
  assert.match(html,/Лежащий ничком · 3 р\./)
  assert.match(html,/data-action="stateMore"[^>]+data-value="exhaustion"[^>]+disabled/)
  assert.doesNotMatch(html,/data-action="stateMore"[^>]+data-value="prone"/)
  setCondition(h,'prone',0)
  setCondition(h,'exhaustion',0)
  assert.deepEqual(h.conditions,[])
  assert.deepEqual(h.conditionRounds,{})
  assert.equal(h.exhaustion,0)
})

test('death saves are available only while dying, stabilize on three successes and reopen on damage',()=>{
  const h=createHero(),d=calculate(h)
  const visible=()=>sheet(h,d).includes('data-action="deathSave"')
  assert.equal(visible(),false)
  assert.equal(deathSave(h,d,'failure'),undefined)
  setHitPoints(h,d,0)
  assert.ok(visible())
  deathSave(h,d,'failure')
  for(let n=0;n<3;n++)deathSave(h,d,'success')
  assert.deepEqual([h.deathSuccesses,h.deathFails],[3,0])
  assert.equal(visible(),false)
  assert.equal(deathSave(h,d,'roll',()=>20),undefined)
  changeHitPoints(h,d,-1)
  assert.ok(visible())
  assert.deepEqual([h.deathSuccesses,h.deathFails],[0,1])
  deathSave(h,d,'failure')
  deathSave(h,d,'failure')
  assert.ok(isDead(h,d))
  assert.equal(visible(),false)
  setHitPoints(h,d,d.hp)
  changeHitPoints(h,d,-2*d.hp)
  assert.equal(needsDeathSave(h,d),false)
})

test('rolled death saves use the modified total except on a natural one or twenty',()=>{
  const h={...createHero(),race:0,exhaustion:1,conditions:['unconscious']},d=calculate(h)
  setHitPoints(h,d,0)
  assert.equal(deathSave(h,d,'roll',()=>12).test.total,10)
  assert.equal(h.deathSuccesses,1)
  deathSave(h,d,'roll',()=>1)
  assert.equal(h.deathFails,2)
  assert.ok(deathSave(h,d,'roll',()=>20).test.critical)
  assert.deepEqual([h.damage,h.deathSuccesses,h.deathFails],[d.hp-1,0,0])
  setHitPoints(h,d,0)
  deathSave(h,d,'roll',()=>11)
  assert.equal(h.deathFails,1)
  const hero=load(h)
  assert.ok(needsDeathSave(hero,calculate(hero)))
})

test('criticals use the kept die and respect Champion thresholds for weapons and death saves',()=>{
  const f=job('fighter'),subclass=classes[f].sub.findIndex(s=>s.name==='Чемпион')
  const fighter=level=>({...createHero(),job:f,subclass,level,race:0,bg:0})
  const attack=(d,...faces)=>d20Test(d,'attack',0,()=>faces.shift())
  const d=calculate(fighter(1)),total20=attack(d,20-d.attacks[0].attack)
  assert.equal(total20.total,20)
  assert.ok(!total20.critical)
  assert.ok(attack(d,1).miss)
  assert.ok(attack(d,20).critical)
  assert.ok(!d20Test(d,'saveRoll',1,()=>20).critical)
  assert.ok(!d20Test(d,'skill','Акробатика',()=>20).critical)
  const low=attack(calculate({...fighter(1),conditions:['poisoned']}),20,6)
  assert.deepEqual([low.face,low.critical],[6,false])
  assert.ok(attack(calculate({...fighter(1),conditions:['invisible']}),5,20).critical)
  assert.ok(attack(calculate(fighter(3)),19).critical)
  assert.ok(!attack(calculate(fighter(14)),18).critical)
  const superior=calculate(fighter(15))
  assert.ok(attack(superior,18).critical)
  superior.magic.sources.push({stat:3,attack:9})
  assert.ok(!d20Test(superior,'spellAttack',0,()=>19).critical)
  assert.ok(d20Test(superior,'spellAttack',0,()=>20).critical)
  const h=fighter(18),champion=calculate(h),dice=[1,18]
  setHitPoints(h,champion,0)
  assert.ok(deathSave(h,champion,'roll',()=>dice.shift()).test.critical)
  assert.equal(h.damage,champion.hp-1)
})

test('damage spends temporary HP first, healing never restores them or exceeds maximum',()=>{
  const h={...createHero(),temp:5,damage:2},d=calculate(h)
  for(const delta of [0,NaN,Infinity,-1.5,'7',Number.MAX_SAFE_INTEGER+1]){
    assert.equal(changeHitPoints(h,d,delta),false)
    assert.deepEqual([h.damage,h.temp],[2,5])
  }
  changeHitPoints(h,d,10)
  assert.deepEqual([h.damage,h.temp],[0,5])
  changeHitPoints(h,d,-7)
  assert.deepEqual([h.damage,h.temp],[2,0])
  h.temp=6
  changeHitPoints(h,d,-3)
  assert.deepEqual([h.damage,h.temp],[2,3])
  const file=toLss(h)
  delete file.forge24
  const copy=fromLss(file).hero
  assert.deepEqual([copy.damage,copy.temp],[2,3])
  changeHitPoints(h,d,1)
  assert.deepEqual([h.damage,h.temp],[1,3])
  setHitPoints(h,d,4)
  assert.deepEqual([d.hp-h.damage,h.temp],[4,3])
})

test('only damage taken while already down causes failures, getting up clears saves',()=>{
  const h=createHero(),d=calculate(h)
  changeHitPoints(h,d,-d.hp,true)
  assert.deepEqual([h.damage,h.deathFails],[d.hp,0])
  assert.equal(JSON.parse(toLss(h).data).vitality.isDying,true)
  h.deathSuccesses=1
  h.temp=4
  changeHitPoints(h,d,-1,true)
  assert.deepEqual([h.deathFails,h.deathSuccesses,h.temp],[2,1,3])
  changeHitPoints(h,d,2)
  assert.deepEqual([h.deathFails,h.deathSuccesses,d.hp-h.damage,h.temp],[0,0,2,3])
  setHitPoints(h,d,0)
  h.deathSuccesses=3
  h.deathFails=2
  changeHitPoints(h,d,-1)
  assert.deepEqual([h.deathSuccesses,h.deathFails],[0,1])
  changeHitPoints(h,d,-2,true)
  assert.equal(h.deathFails,3)
  assert.ok(isDead(h,d))
  assert.equal(changeHitPoints(h,d,10),false)
  setHitPoints(h,d,1)
  assert.equal(h.deathFails,0)
})

test('massive damage uses the excess after absorption and survives saving and reloading',()=>{
  const h={...createHero(),temp:5},d=calculate(h)
  setHitPoints(h,d,6)
  const lethal=5+6+d.hp
  const survivor=load(h)
  changeHitPoints(survivor,d,-(lethal-1))
  assert.equal(survivor.damage,d.hp)
  assert.ok(!isDead(survivor,d))
  changeHitPoints(survivor,d,-d.hp)
  assert.ok(isDead(survivor,d))
  changeHitPoints(h,d,-lethal)
  assert.deepEqual([h.damage,h.temp,h.deathFails],[d.hp,0,0])
  const file=toLss(h)
  assert.equal(JSON.parse(file.data).vitality.isDying,false)
  for(const copy of [load(h),fromLss(file).hero]){
    assert.ok(isDead(copy,d))
    rest(copy,d,true)
    assert.equal(changeHitPoints(copy,d,1),false)
    assert.equal(copy.damage,d.hp)
    setHitPoints(copy,d,2)
    assert.ok(!isDead(copy,d))
  }
})

function external(){
  return {
    name:field('Тестовый герой'),
    info:{charClass:field('Cleric'),charSubclass:field('Life Domain'),level:field(3),
      race:field('Human'),background:field('Acolyte'),experience:field(900)},
    stats:stats([13,10,14,10,16,12]),skills:{perception:{isProf:1},insight:{customPassive:17}},
    prof:{'armor-label':field(true),'weapon-simple':field(true)},
    vitality:{'hp-current':field(24),'hp-max':field(24),ac:field('10+[DEX]'),shield:{value:true,mod:'2'},speed:field('30')},
    bonuses:[{target:'hp.max',value:3},{target:'ac',value:1},{target:'ac',value:9,disabled:true}],
    weaponsList:[{id:'one',name:field('Булава'),ability:'str',isProf:true,dmg:field('1к6+[STR]')}],
    text:{equipment:field('<p>Щит</p><p>Булава</p><p>Книга</p>')},
    coins:{pp:field(1),gp:field(5),ep:field(1),sp:field(3),cp:field(1)},
    attunementsList:[{id:'ring',value:'Перстень',checked:true}]
  }
}

test('import from LSS prefers current character fields over a different embedded hero',()=>{
  const file=toLss({...createHero(),level:8,cart:[item('Кинжал')]})
  const data=external()
  file.data=JSON.stringify(data)
  const {hero}=importFile(JSON.stringify(file))
  const h=load(hero), d=calculate(h)
  assert.deepEqual([h.name,h.level,d.c.id,d.sub.name],['Тестовый герой',3,'cleric','Домен жизни'])
  assert.deepEqual(d.scores,[13,10,14,10,16,12])
  assert.deepEqual([d.ac,d.hp,d.hp-h.damage,d.gold],[13,27,24,15.81])
  assert.deepEqual(d.passive,[15,17,10])
  assert.equal(d.pack,'Щит\nБулава\nКнига')
  assert.deepEqual(h.cart,[])
  assert.deepEqual(d.attacks.map(a=>[a.name,a.attack,a.damage]),[['Булава',3,'1к6+1']])
  assert.equal(d.training.shield,true)
  assert.equal(d.training.martial,false)
  assert.deepEqual(fromLss(toLss(h)).hero,h)
})

test('wrapped and standalone sheets keep repeated purchases, mastery and the correct balance',()=>{
  const cart=['Длинный лук','Стрелы','Стрелы','Кинжал'].map(item)
  const h=readHero({...createHero(),level:2,gear:1,goldBg:true,cart,choices:{mastery0:'Длинный лук'}})
  const file=toLss(h),data=JSON.parse(file.data)
  const old=fromLss(file).hero
  assert.deepEqual(old.cart,cart)
  assert.equal(calculate(old).attacks.find(a=>a.name==='Длинный лук').attack,7)
  assert.equal((importSummary(old,calculate(old)).match(/Стрелы/g)||[]).length,2)
  for(const f of [data,{data},{data:JSON.stringify(data)}]){
    const saved=load(fromLss(f).hero),d=calculate(saved)
    assert.equal(d.gold,calculate(h).gold)
    assert.equal((d.pack.match(/Стрелы/g)||[]).length,2)
    assert.equal(d.attacks.find(a=>a.name==='Длинный лук').mastered,true)
    assert.deepEqual(d.scores,calculate(h).scores)
  }
  data.text.equipment=field('<p>Карта</p>')
  const changed=fromLss({...file,data}).hero
  assert.deepEqual(changed.cart,[])
  assert.equal(calculate(changed).pack,'Карта')
  assert.ok(calculate(changed).attacks.some(a=>a.name==='Длинный лук'))
})

test('LSS attack headings fill editable mastery slots and mark only the named attacks',()=>{
  const paragraph=(...parts)=>({type:'paragraph',content:parts.map(text=>({type:'text',text}))})
  const data={
    info:{charClass:field('Rogue'),level:field(2),race:field('Human'),background:field('Criminal')},
    stats:stats([10,16,14,12,12,10]),
    text:{
      equipment:field('Кинжал, Короткий лук, Короткий меч'),
      attacks:field({data:{type:'doc',content:[
        {...paragraph('Мастерство Булава: пример.'),attrs:{removed:true}},
        paragraph('Мастерство ','Кинжал',': Быстрое.'),
        paragraph('Для сравнения упомянуто мастерство Короткий лук: это обычный текст.'),
        paragraph('Мастерство кинжал: Быстрое.'),
        paragraph('Мастерство Короткий меч: Отвлекающее.')
      ]}})
    }
  }
  for(const file of [data,{data:JSON.stringify(data)}]){
    const h=load(fromLss(file).hero),d=calculate(h)
    assert.deepEqual(d.prof.mastery,['Кинжал','Короткий меч'])
    assert.deepEqual([h.choices.mastery0,h.choices.mastery1],d.prof.mastery)
    assert.equal(h.adjustments.mastery,undefined)
    assert.deepEqual(d.attacks.filter(a=>a.mastered).map(a=>a.name),d.prof.mastery)
    assert.equal(d.attacks.find(a=>a.name==='Короткий лук').mastered,false)
    assert.match(importSummary(h,d),/Оружейное мастерство.*Кинжал, Короткий меч/)
    assert.deepEqual(fromLss(toLss(h)).hero,h)
    h.choices.mastery0='Рапира'
    assert.deepEqual(calculate(h).prof.mastery,['Рапира','Короткий меч'])
    assert.deepEqual(calculate(fromLss(JSON.parse(toLss(h).data)).hero).prof.mastery,['Рапира','Короткий меч'])
  }
})

test('an explicit mastery list takes precedence, but new attack headings override a stale snapshot',()=>{
  const file=toLss({...createHero(),job:job('rogue'),level:2})
  const data=JSON.parse(file.data)
  data.text.attacks=field('<p>Мастерство Кинжал: Быстрое.</p><p>Мастерство Короткий меч: Отвлекающее.</p>')
  const {hero}=fromLss({...file,data})
  assert.deepEqual(calculate(hero).prof.mastery,['Кинжал','Короткий меч'])
  data.text.prof=field('Оружейное мастерство: рапира, короткий лук')
  const updated=fromLss({...file,data}).hero
  assert.deepEqual([updated.choices.mastery0,updated.choices.mastery1],['Рапира','Короткий лук'])
  assert.equal(updated.adjustments.mastery,undefined)
})

test('alternate name, class id, embedded level and low scores survive background bonuses',()=>{
  const data=external()
  delete data.name
  data.info.charName=field('Лира')
  data.info.charClass={value:'Волшебница 5',id:'wizard'}
  delete data.info.level
  data.stats=stats([1,1,1,1,1,1])
  const h=load(fromLss(data).hero)
  assert.deepEqual([h.name,h.level,calculate(h).c.id],['Лира',5,'wizard'])
  assert.deepEqual(calculate(h).scores,[1,1,1,1,1,1])
  data.info.charClass={value:'',id:'srd-2024:wizard'}
  data.level=4
  assert.equal(fromLss(data).hero.job,job('wizard'))
})

test('passive skills, bonus layers, slots, spells, legacy attacks and session state survive reload',()=>{
  const data=external()
  Object.assign(data,{conditions:['prone'],exhaustion:2,inspiration:true,subInfo:{height:field('160 см')},
    spellsInfo:{base:{code:'cha'},mod:{customModifier:'[CHA]+[PROF]+2'},save:{customModifier:'14'}},
    spells:{'slots-1':{value:3,filled:2}},effects:[{id:'m',name:'Свет',disabled:true}]})
  data.vitality.deathSuccesses=2
  data.vitality['hp-current']=field(0)
  data.skills.investigation={customModifier:'ceil([LVL]/2)+[PROF]'}
  data.bonuses.push({target:'stat.dex.score',value:2},{target:'passive.perception',value:2},
    {target:'skill.perception',expr:'[prof]'},{target:'ac',value:2,source:{kind:'attunement',refId:'ring'}},
    {target:'ac',value:20,source:{kind:'effect',refId:'m'}},{target:'weapon.one.attack',value:1})
  data.weaponsList.push({name:field('Вспышка'),mod:field('+6'),dmg:field('1к8 + 3 (огонь)'),notes:field('Раз за отдых')})
  const h=load(fromLss(data).hero),d=calculate(h)
  assert.deepEqual([d.ac,d.scores[1],d.speed,d.hp-h.damage],[16,12,20,0])
  assert.deepEqual(d.passive,[19,17,14])
  assert.deepEqual(d.attacks.map(a=>a.attack),[4,6])
  assert.deepEqual([d.magic.sources[0].stat,d.magic.sources[0].attack,d.magic.sources[0].dc],[5,5,14])
  assert.deepEqual([d.magic.slots[0],h.spent.slot0],[3,2])
  assert.equal(d20Test(d,'attack',0,()=>10).total,10)
  assert.equal(d20Test(d,'skill','Восприятие',()=>10).total,13)
  assert.deepEqual([h.inspiration,h.height,h.conditions,h.experience,h.deathSuccesses],[true,'160 см',['prone'],900,2])
  const again=fromLss(toLss(h)).hero
  assert.deepEqual(calculate(again).passive,d.passive)
  assert.deepEqual(calculate(again).speed,d.speed)
  assert.deepEqual(again.attunements,h.attunements)
  rest(h,d,true)
  assert.deepEqual([h.exhaustion,h.damage,h.deathSuccesses],[1,0,0])
})

test('attacks and combat cantrips are linked and rollable, print retains values',()=>{
  const h={...createHero(),job:job('wizard'),level:11,picks:{cantrip:['10511-fire-bolt']}}
  const d=calculate(h),html=sheet(h,d),paper=sheet(h,d,true)
  assert.equal(d.cantrips.find(a=>a.spell.en==='Fire Bolt').damage,'3к10')
  for(const body of [html,paper]){
    assert.match(body,/Пассивное Восприятие/)
    assert.match(body,/Боевые заговоры/)
    assert.match(body,/3к10/)
    assert.match(body,/Кинжал/)
    assert.doesNotMatch(body,/undefined|NaN/)
  }
  assert.match(html,/data-action="spellDamage"/)
  assert.doesNotMatch(paper,/data-action="(?:attack|damageRoll|cantrip|spellDamage)"/)
  assert.deepEqual(damageRoll('1к8 + 3 (огонь)'),{count:1,sides:8,bonus:3})
  assert.deepEqual(damageRoll('2d6−2'),{count:2,sides:6,bonus:-2})
  for(const text of ['50d500','100к6','2к8+1к4','1к8;alert()'])assert.equal(damageRoll(text),undefined)
})

test('untrusted formulas, text blocks, attack names and notes cannot run code',()=>{
  const data=external()
  data.vitality.ac=field('10+globalThis.alert(1)')
  data.text.items=field('&lt;script&gt;')
  data.weaponsList[0].name=field('<img onerror=alert()>')
  data.weaponsList[0].notes=field('</div><script>alert()</script>')
  const {hero,warnings}=fromLss(data),d=calculate(hero)
  assert.match(warnings.join(' '),/Формулу/)
  assert.doesNotMatch(sheet(hero,d)+importSummary(hero,d),/<script>|<img onerror/)
})
