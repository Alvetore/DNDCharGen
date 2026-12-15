import {atlas,aliases,packs,sources} from './pf2-atlas.js'
import {addChapters,classTips} from './pf2-chapters.js'
import {pfGuide,add,key} from './pf2-base.js'
import {classes} from './pf2-data.js'
import {spells} from './pf2-spells.js'

import {translated} from './pf2-aliases.js'
import {linkSkillActions} from './pf2-skill-actions.js'
import {describeMagic} from './pf2-magic-guide.js'
import {abilities,archetypeTags,peoples,classes as playableClasses} from './pf2-play.js'
import {damageTypes,giftForPatron,speeds} from './pf2-bonds.js'
import {animals} from './pf2-companion-data.js'
import {archetypeRules} from './pf2-tables.js'
const {book,sections}=pfGuide
for(const id of translated)if(book.has(key(id)))book.get(key(id)).hasText=true
// Preserve author-written articles and their bookmark IDs when a pack also lists them.
addChapters(add)
const attach=(entry,pack,en,source,jobs)=>{
  entry.pack=packs[pack]
  entry.packName=en
  entry.publication=sources[source][0]
  entry.license=sources[source][1]
  if(jobs){
    entry.job=[...new Set([...(entry.job?.split(' / ')||[]),...jobs])]
    entry.fields['Класс']=entry.job.join(' / ')
    if(entry.type===8)entry.detail=entry.fields['Класс']+' · '+entry.level+' ур.'
  }
}
for(const [id,meta] of Object.entries(aliases))attach(book.get(key(id)),...meta)
for(const [type,id,name,en,pack,source,group,level,detail,brief,fields,links,extra,text] of atlas){
  const existing=book.get(key(id))
  if(existing){
    // Class tables are shared with the builder.
    existing.fields={...fields,...existing.fields}
    existing.full=existing.full.split('\nУр.\t')[0]+'\n'+text
    existing.related=[...new Set([...existing.related,...links.map(key)])]
  }else{
    const tip=type===7&&classTips[en]
    const full=[tip&&'Как играть',tip,text,'Источник',sources[source].join(' · ')].filter(Boolean).join('\n')
    add(type,id,name,en,detail,brief,full,links,fields,
      {group,level,...extra,indexCard:true,original:'https://2e.aonprd.com/Search.aspx?q='+encodeURIComponent(en)})
  }
  attach(book.get(key(id)),pack,en,source)
}
linkSkillActions(book)
const choices=[...book.values()]
const passengerLimits=['1','2','4','6','10','20','50','100']
const degrees=['Небольшая','Умеренная','Серьёзная']
const actionCosts=['◆','◆◆','◆◆◆','Реакция','Свободное','Пассивное']
const costChoices=actionCosts.map(c=>c.startsWith('◆')?[c,c+' · '+c.length+(c.length===1?' действие':' действия')]:c)
const spellCosts={
  '◆–◆◆◆':['◆','◆◆','◆◆◆'],
  '◆◆ – 2 раунда':['◆◆','◆◆◆','2 раунда']
}
function actionCost(time){
  if(Object.hasOwn(spellCosts,time))return spellCosts[time]
  const costs=time.split(' / ')
  return costs.every(c=>actionCosts.includes(c))?costs:['Другое время']
}
const byType=sections.map(()=>[])
const classesByName=new Map(choices.filter(e=>e.type===7).map(e=>[e.name,e]))
const backLinks=(parent,child)=>{
  if(parent&&child&&parent!==child&&!parent.related.includes(child.key))parent.related.push(child.key)
}
for(const folk of Object.values(peoples)){
  const parent=book.get(key(folk.ref))
  if(parent.indexCard){
    const summaries=ids=>ids.map(id=>{
      const card=book.get(key(id))
      return '• '+card.name+' — '+card.brief
    })
    parent.full=[
      ...(folk.innate.length?['Врождённые умения',...summaries(folk.innate)]:[]),
      'Родословные народа',...summaries(Object.keys(folk.heritages)),parent.full
    ].join('\n')
  }
  for(const id of folk.innate){
    const ability=book.get(key(id))
    backLinks(parent,ability)
    backLinks(ability,parent)
    ability.fields['Народ']=folk.name
  }
}
for(const [id,animal] of Object.entries(animals)){
  const entry=book.get(key(id))
  const movement=['Скорость',...Object.values(speeds)].filter(k=>entry.fields[k]).map(k=>k+' '+entry.fields[k])
  entry.detail=[entry.group,entry.fields.Размер,entry.fields.Навык,...movement].filter(Boolean).join(' · ')
  entry.fields['Базовые атаки']=animal[4].map(([name,die,,type])=>name+' 1к'+die+' · '+damageTypes[type]).join(', ')
  const actions=entry.related.map(k=>book.get(k)).filter(card=>card.type===17)
  for(const action of actions){
    backLinks(action,entry)
    action.fields['Спутник']=[action.fields['Спутник'],entry.name].filter(Boolean).join(', ')
  }
  // Keep the effect searchable on the animal itself, including shared maneuvers.
  entry.alias=actions.map(card=>card.en).join(' ')
  entry.full=[...actions.flatMap(card=>[card.name+' · '+card.fields.Применение,card.brief]),entry.full].join('\n')
}
const witchPatrons=playableClasses.witch.paths.find(([tag])=>tag==='witch-patron')[1]
for(const [id,,en] of witchPatrons){
  const patron=book.get(key(id)),gift=book.get(key(giftForPatron(en)))
  if(!gift)continue
  gift.fields['Покровитель']=patron.name
  backLinks(patron,gift)
  backLinks(gift,patron)
}
for(const e of choices){
  byType[e.type].push(e)
  if(e.type===1){
    // The original articles put the action cost in the category slot.
    if(!e.indexCard){
      e.fields.Применение??=e.group==='Магия'?'По заклинанию':e.group
      if(e.group!=='Магия')e.group=e.time&&e.en!=='Escape'?'Навыки':e.en==='Refocus'?'Исследование':'Основные'
    }
    e.actionCost=actionCost(e.fields.Применение)
  }
  if(e.type===9)e.group??='Класс'
  if(e.type===10){
    if(e.itemSpells)e.itemSpells=e.itemSpells.map(([rank,ids])=>[rank,ids.map(key)])
    const ranks=e.itemSpells?.flatMap(([rank])=>rank===null?[]:[String(rank)])
    e.itemRanks=ranks?.length?ranks:'none'
  }
  if(e.type===11||e.type===13)describeMagic(e)
  if(e.type===11)e.actionCost=actionCost(e.fields.Сотворение)
  if([4,5,6,7,8,9,10,11].includes(e.type))e.access=e.indexCard?'Дополнения':'Базовый набор'
  if([1,8,9,11].includes(e.type)){
    const owner=spells[e.key.slice(3)]?.owner
    const jobs=e.job||e.fields['Класс']||(owner?[classes[owner].name]:null)
    e.job=Array.isArray(jobs)?jobs:jobs?jobs.split(' / '):['Без класса']
  }
  e.scope=e.type>=18?'Ведущему':'Игрокам'
  if(e.type===7)e.availability=e.fields['В Кузнице']='Создание 1–20 ур.'
  if([8,9,10,12,16,19,20,21].includes(e.type)&&e.level==null)e.level=e.indexCard?'Особые':e.type===9?1:0
  if(e.type===8)e.audience??=['Без привязки к народу']
  if(e.type===15){
    const links=e.related.map(k=>book.get(k))
    const patrons=links.filter(x=>x.pack==='deities')
    const owner=e.pack==='deities'?e:patrons[0]
    e.domain=owner.domain
    e.font=owner.fields.Источник?.split(', ')||['Без источника']
    e.degree??='Без степени'
    if(e.group==='Пантеон'&&patrons.length){
      e.linkedFields={Участники:patrons.map(x=>x.key)}
      for(const member of patrons)backLinks(member,e)
    }
    if(e.pack==='boons-and-curses')e.linkedFields={Покровитель:[owner.key]}
    if(e.group==='Эффект'){
      const cause=links.find(x=>x.pack==='boons-and-curses')
      e.linkedFields.Причина=[cause.key]
      backLinks(cause,e)
    }
    if(e.group==='Дар'||e.group==='Проклятие'){
      backLinks(owner,e)
      owner.interventions??=[]
      owner.interventions.push(e.key)
    }
  }
  if(e.type===16){
    // The leading number is standard passenger capacity, excluding crew and refits.
    e.passengers=e.fields.Пассажиры==null?null:parseInt(e.fields.Пассажиры,10)
    e.seats=e.passengers===null?['unknown']:e.passengers===0?['0']:passengerLimits.filter(n=>e.passengers>=Number(n))
  }
  if(e.type===11&&e.fields['Спасбросок']?.includes('базовый'))backLinks(e,book.get('pf/basic-save'))
  if(e.type===11&&e.fields['Область'])backLinks(e,book.get('pf/area'))
  if(e.type===11&&e.group==='Фокусировка')backLinks(e,book.get('pf/focus-guide'))
  if(e.type===14)backLinks(e,book.get('pf/familiar-guide'))
  if(e.type===21)backLinks(e,book.get('pf/gm-hazard'))
  if(e.type===19||e.type===20)backLinks(e,book.get('pf/gm-template'))
  if(e.type===7)backLinks(e,book.get('pf/advance'))
  if(e.type===0||e.type===18||e.type===24){
    for(const k of e.related)backLinks(book.get(k),e)
  }
  if(e.type===13)backLinks(e,book.get('pf/ritual-guide'))
  if(e.type===12){
    const id=e.key.slice(3)
    if(abilities[id]){
      const tags=archetypeTags(id)
      if(tags.length>1||tags[0]!==e.archetype){
        e.packArchetype=e.archetype
        e.archetype=tags
        e.fields['Архетип']=tags.join(' / ')
      }
      const rule=archetypeRules[id]
      if(rule?.classFeat)e.fields['Черта класса']=rule.advanced?'До половины уровня героя с округлением вниз. Можно брать повторно.':'На выбор 1-го или 2-го уровня.'
      for(const path of archetypeRules[id]?.paths||[])backLinks(e,book.get('pf/'+path))
    }
    backLinks(e,book.get('pf/archetypes'))
    for(const k of e.related){
      const other=book.get(k)
      if(other?.type===12&&other.group==='Посвящение')backLinks(other,e)
    }
  }
  if(e.type===5||e.type===8&&e.group==='Народ'){
    for(const k of e.related)if(book.get(k)?.type===4)backLinks(book.get(k),e)
  }
  if(e.type===9)for(const job of e.job)backLinks(classesByName.get(job),e)
  if(e.job)for(const job of e.job)backLinks(e,classesByName.get(job))
  e.sourceBook=e.publication||'Кузница героев'
}
for(const e of choices)e.related.sort((a,b)=>book.get(a).type-book.get(b).type)
for(const e of byType[15])if(e.interventions){
  const order=k=>degrees.indexOf(book.get(k).degree)*2+Number(book.get(k).group==='Проклятие')
  e.interventions.sort((a,b)=>order(a)-order(b))
}
// Keep hand-written references first. Within the supplement, start with translated core books.
const nameOrder=new Intl.Collator('ru',{numeric:true})
const priority=e=>!e.indexCard?0:(!/[а-яё]/i.test(e.name)?3:0)+(/^Pathfinder (?:Player|GM|Monster|NPC) Core/.test(e.sourceBook)?1:2)
const orderLevel=e=>e.rank??(typeof e.level==='number'?e.level:0)
for(const entries of byType)entries.sort((a,b)=>{
  const delta=priority(a)-priority(b)
  if(delta||!a.indexCard)return delta
  return orderLevel(a)-orderLevel(b)||nameOrder.compare(a.name,b.name)
})
function options(t,k,label,format){
  const values=[...new Set(byType[t].flatMap(e=>e[k]))].sort((a,b)=>typeof a==='number'?a-b:String(a).localeCompare(String(b),'ru'))
  return [k,label,format?values.map(v=>[v,format(v)]):values]
}
const group=t=>options(t,'group','Все категории')
const job=t=>options(t,'job','Все классы')
const level=t=>options(t,'level','Все уровни',n=>typeof n==='number'?n+' ур.':n)
const access=t=>options(t,'access','Все наборы')
const spellRank=t=>options(t,'rank','Все ранги',n=>n?n+' ранг':'Заговоры')
const filters={
  0:[group(0)],1:[group(1),['actionCost','Любая стоимость',[...costChoices,'Другое время']],
    options(1,'skillNames','Любой навык'),options(1,'training','Любое обучение'),job(1)],2:[group(2)],3:[options(3,'stat','Все характеристики')],
  4:[options(4,'group','Любая редкость'),access(4)],
  5:[options(5,'folk','Все народы'),access(5)],
  6:[options(6,'stats','Характеристика'),options(6,'training','Любой навык'),options(6,'group','Любая редкость'),access(6)],
  7:[group(7),options(7,'availability','Доступность')],
  8:[group(8),level(8),options(8,'audience','Народ или родословная'),job(8)],
  9:[group(9),job(9),level(9)],10:[group(10),level(10),
    ['itemRanks','Ранг в предмете',[...Array.from({length:11},(_,n)=>[String(n),n?n+' ранг':'Заговоры']),['none','Без фиксированного ранга']]]],
  11:[options(11,'tradition','Все традиции'),spellRank(11),group(11),
    ['actionCost','Время сотворения',[...costChoices.filter(c=>c!=='Пассивное'),'2 раунда','Другое время']],
    options(11,'defense','Любая защита'),job(11)],
  12:[options(12,'archetype','Все архетипы'),group(12),level(12)],13:[spellRank(13),options(13,'helpers','Любой состав')],14:[group(14)],
  15:[group(15),options(15,'domain','Все домены'),options(15,'font','Источник силы'),
    ['degree','Степень',[...degrees,'Без степени']]],
  16:[options(16,'travel','Любая среда'),
    ['seats','Пассажиры',[...passengerLimits.map(n=>[n,'От '+n+(n==='1'?' места':' мест')]),['0','Без пассажиров'],['unknown','Не указано']]],
    options(16,'group','Любой размер'),level(16)],
  17:[group(17)],18:[group(18)],
  19:[group(19),level(19)],20:[group(20),level(20)],21:[group(21),level(21)],
  22:[group(22)],23:[group(23)],24:[group(24)]
}
const player=[7,4,5,6,8,9,12,11,13,10,1,3,2,0,14,17,15,16]
const gm=[18,19,20,21,22,23,24]
const sectionOrder=[...player,...gm]
for(const t of sectionOrder){
  const counts=new Map()
  for(const {sourceBook} of byType[t])counts.set(sourceBook,(counts.get(sourceBook)||0)+1)
  if(counts.size<2)continue
  const titles=[...counts].sort(([a],[b])=>nameOrder.compare(a,b))
  filters[t].push(['sourceBook','Все книги',titles.map(([name,n])=>[name,name.replace(/^Pathfinder /,'')+' · '+n])])
}
const sectionCounts=byType.map(a=>a.length)
Object.assign(pfGuide,{sectionOrder,sectionCounts,filters,player,gm,byType,all:sectionOrder.flatMap(t=>byType[t])})
export {pfGuide}
