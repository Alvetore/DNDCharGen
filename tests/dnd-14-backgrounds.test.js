import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,change14,calculate14} from '../dnd-14.js'
import {backgrounds14,races14} from '../dnd-14-origins.js'
import {skills,skillLabel} from '../dnd-skills.js'
import {editor} from '../dnd-14-views.js'
import {importFile,toLss} from '../lss.js'

function hero(id,choices={},race='human'){
  const h={...create14(),race:races14.findIndex(r=>r.id===race),choices}
  const index=backgrounds14.findIndex(b=>b.id===id)
  assert.ok(index>=0,id)
  change14(h,calculate14(h),'bg',String(index))
  return h
}
const choose=(h,key,value)=>change14(h,calculate14(h),'choice.bg.'+key,value)
const load=file=>importFile(JSON.stringify(file)).hero
function roundTrip(h){
  const d=calculate14(h),label=d.origin.variant?.name||d.b.name
  assert.deepEqual(load(h),h,'JSON · '+label)
  const file=toLss(h)
  assert.deepEqual(load(file),h,'LSS · '+label)
  delete file.forge14
  const copy=load(file)
  assert.equal(copy?.bg,h.bg,'LSS without forge14 · '+label)
  const after=calculate14(copy)
  // Public LSS stores active choices, not stale keys or implicit defaults.
  for(const key of ['origin','prof','gold'])assert.deepEqual(after[key],d[key],label+' · '+key)
  return d
}

test('2014 keeps the saved PHB indices and round-trips all 83 backgrounds and six variants',()=>{
  assert.deepEqual(backgrounds14.slice(0,13).map(b=>b.id),[
    'entertainer','urchin','noble','guild-artisan','sailor','sage','folk-hero','hermit',
    'criminal','acolyte','soldier','outlander','charlatan'
  ])
  assert.equal(backgrounds14.length,83)
  assert.equal(backgrounds14.filter(b=>b.variant).length,6)
  for(const b of backgrounds14)for(const variant of b.variant?[null,b.variant]:[null]){
    const h=hero(b.id)
    if(variant)choose(h,'variant',variant.name)
    // Choosing the last available alternative also exercises newly opened groups.
    let current=calculate14(h)
    for(let i=0;i<current.origin.groups.length;i++){
      const g=current.origin.groups[i]
      if(!g.key.startsWith('bg.')||g.key==='bg.variant')continue
      change14(h,current,'choice.'+g.key,g.options.at(-1))
      current=calculate14(h)
    }
    const d=roundTrip(h),o=d.origin
    assert.equal(o.variant,variant,b.id)
    assert.equal(o.backgroundSkills.length,2,b.id)
    assert.ok(o.backgroundSkills.every(s=>skills.includes(s)&&d.prof.trained.includes(s)),b.id)
    assert.ok(o.gear.every(s=>typeof s==='string'&&s&&!['Игровой набор','Ремесленные инструменты','Музыкальный инструмент','Выбранный инструмент'].includes(s)),b.id)
    for(const values of [o.backgroundSkills,o.languages,o.tools,d.prof.trained,o.groups.map(g=>g.key)])
      assert.equal(new Set(values).size,values.length,b.id)
    const html=editor(h,d,{step:2})
    assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/,b.id)
    assert.ok(html.includes(o.backgroundSkills.map(skillLabel).join(', ')),b.id)
    for(const list of [o.backgroundTools,o.backgroundLanguages])if(list.length)
      assert.ok(html.includes(list.join(', ')),b.id)
    for(const g of o.groups.filter(g=>g.key.startsWith('bg.'))){
      assert.ok(g.options.includes(g.value)&&!g.options.includes(undefined),g.key)
      assert.equal(new Set(g.options).size,g.options.length,g.key)
      assert.ok(html.includes('data-key="choice.'+g.key+'"'),g.key)
    }
  }
})

test('the city watch investigator replaces Athletics in the builder and keeps the guard kit',()=>{
  const h=hero('city-watch'),base=calculate14(h).origin
  assert.deepEqual(base.backgroundSkills,['Атлетика','Проницательность'])
  choose(h,'variant','Сыщик')
  const d=roundTrip(h)
  assert.deepEqual(d.origin.backgroundSkills,['Расследование','Проницательность'])
  assert.deepEqual(d.origin.gear,base.gear)
  assert.ok(editor(h,d,{step:2}).includes(d.origin.backgroundSkills.map(skillLabel).join(', ')))
})

test('an Eberron house controls tool choices, including both Lyrandar vehicle types',()=>{
  const h=hero('house-agent',{'bg.house-agent.house':'Фиарлан','bg.tool.1':'Лютня'})
  assert.deepEqual(roundTrip(h).origin.tools,['Набор для грима','Лютня'])
  choose(h,'house-agent.house','Лирандар')
  const {origin}=roundTrip(h)
  assert.deepEqual(origin.tools,['Инструменты навигатора','Водный транспорт','Воздушный транспорт'])
  assert.ok(!origin.groups.some(g=>g.key==='bg.tool.1'))
  assert.equal(origin.gold,20)
})

test('a Dimir cover supplies its gear and coins without its proficiencies',()=>{
  const h=hero('dimir-operative',{'bg.dimir-operative.cover':'Инженер Иззетов','bg.dimir-operative.item':'Инструменты кузнеца'})
  const {origin:o,b}=roundTrip(h)
  const engineer=backgrounds14.find(x=>x.id==='izzet-engineer')
  assert.deepEqual(o.gear,[...b.gear,...engineer.gear.map(s=>s==='Ремесленные инструменты'?'Инструменты кузнеца':s)])
  assert.equal(o.gold,5)
  assert.deepEqual(o.skills,['Обман','Скрытность'])
  assert.deepEqual(o.tools,['Набор для грима'])
  assert.equal(o.languages.length,3)
  const covers=o.groups.find(g=>g.key==='bg.dimir-operative.cover').options
  assert.equal(covers.length,9)
  assert.ok(!covers.includes(b.name))
  choose(h,'dimir-operative.cover','Агент Голгари')
  choose(h,'dimir-operative.gear.5','Ручной паук')
  const other=roundTrip(h).origin
  assert.ok(other.gear.includes('Ручной паук')&&!other.gear.includes('Инструменты кузнеца'))
  assert.equal(other.gold,10)
  assert.deepEqual(other.tools,o.tools)
})

test('a Sigil faction replaces the free skill and switching back restores the original pick',()=>{
  const h=hero('planar-philosopher',{'bg.planar-philosopher.skill.1':'Ловкость рук'})
  choose(h,'planar-philosopher.faction','Братство Порядка')
  const {origin}=roundTrip(h)
  assert.deepEqual(origin.backgroundSkills,['Тайная магия','История'])
  assert.ok(!origin.groups.some(g=>g.key==='bg.planar-philosopher.skill.1'))
  choose(h,'planar-philosopher.faction','Своя философия')
  assert.deepEqual(roundTrip(h).origin.backgroundSkills,['Тайная магия','Ловкость рук'])
})

test('restricted languages exclude duplicates and preserve both Haunted One languages and one silver',()=>{
  const elf=hero('feylost',{'bg.feylost.language':'Эльфийский'},'elf')
  const o=roundTrip(elf).origin
  assert.deepEqual(o.groups.find(g=>g.key==='bg.feylost.language').options,['Гномий','Гоблинский','Сильван'])
  assert.equal(o.languages.filter(s=>s==='Эльфийский').length,1)
  const h=hero('haunted-one',{'bg.haunted-one.language':'Сильван','race.language.0':'Сильван','bg.language.0':'Драконий'})
  const d=roundTrip(h)
  assert.equal(d.gold,0.1)
  assert.equal(new Set(d.origin.languages).size,4)
  assert.ok(['Сильван','Драконий'].every(s=>d.origin.languages.includes(s)))
  const drifter=hero('astral-drifter',{'bg.language.0':'Гитский'})
  assert.ok(roundTrip(drifter).origin.backgroundLanguages.includes('Гитский'))
  const foundling=hero('giant-foundling',{'race.language.0':'Великаний','bg.language.0':'Сильван'})
  const giant=roundTrip(foundling).origin
  assert.deepEqual(giant.backgroundLanguages,['Великаний','Сильван'])
  assert.equal(new Set(giant.languages).size,4)
  const dwarf=hero('clan-crafter',{'bg.language.0':'Сильван'},'dwarf')
  assert.deepEqual(roundTrip(dwarf).origin.backgroundLanguages,['Сильван'])
})

test('urban bounty hunter rejects duplicate skill and proficiency types',()=>{
  const h=hero('urban-bounty-hunter',{
    'bg.urban-bounty-hunter.skill.0':'Скрытность','bg.urban-bounty-hunter.skill.1':'Скрытность',
    'bg.urban-bounty-hunter.type.0':'Музыкальный инструмент','bg.urban-bounty-hunter.type.1':'Музыкальный инструмент',
    'bg.tool.0':'Лютня','bg.tool.1':'Кости'
  })
  const o=roundTrip(h).origin
  assert.deepEqual(o.tools,['Лютня','Кости'])
  assert.equal(new Set(o.backgroundSkills).size,2)
  assert.ok(!o.groups.find(g=>g.key.endsWith('.type.1')).options.includes('Музыкальный инструмент'))
  assert.ok(!o.groups.find(g=>g.key.endsWith('.skill.1')).options.includes('Скрытность'))
})

test('a bard keeps the carnival drum when its duplicate proficiency is exchanged',()=>{
  const h=hero('witchlight-hand',{
    'bg.witchlight-hand.type.0':'Музыкальный инструмент','bg.tool.0':'Барабан',
    'bg.swap.class.0':'Инструменты кузнеца','bg.witchlight-hand.gear.2':'Карнавальная униформа'
  })
  h.path=['bard']
  const d=roundTrip(h)
  assert.deepEqual(d.origin.backgroundTools,['Инструменты кузнеца'])
  assert.equal(d.prof.tools.filter(s=>s==='Барабан').length,1)
  assert.ok(d.origin.gear.includes('Барабан')&&d.origin.gear.includes('Карнавальная униформа'))
  assert.ok(!d.origin.gear.includes('Инструменты кузнеца'))
})

test('external LSS without Forge notes restores variable background skills from skill ranks',()=>{
  const h=hero('urban-bounty-hunter',{
    'bg.urban-bounty-hunter.skill.0':'Скрытность','bg.urban-bounty-hunter.skill.1':'Убеждение'
  })
  const file=toLss(h),data=JSON.parse(file.data)
  delete file.forge14
  delete data.text['notes-1']
  const d=calculate14(load({...file,data:JSON.stringify(data)}))
  assert.deepEqual(new Set(d.origin.backgroundSkills),new Set(['Скрытность','Убеждение']))
  assert.deepEqual(new Set(d.prof.trained),new Set(calculate14(h).prof.trained))
})

test('external LSS resolves English titles and keeps Baldur’s Gate entries distinct from PHB originals',()=>{
  const file=toLss(hero('soldier'))
  delete file.forge14
  const data=JSON.parse(file.data)
  delete data.text['notes-1']
  const cases=[['Мудрец (Врата Балдура)','baldurs-gate-sage'],['Мудрец','sage'],['Сыщик','city-watch'],
    ...backgrounds14.filter(b=>b.en).map(b=>[b.en,b.id])]
  for(const [name,id] of cases){
    data.info.background.value=name
    const copy=load({...file,data:JSON.stringify(data)})
    assert.equal(backgrounds14[copy?.bg]?.id,id,name)
    if(name==='Сыщик')assert.equal(calculate14(copy).origin.variant?.name,name)
  }
})
