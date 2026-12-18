import {atlas,aliases,packs,sources,alternateNames,searchNames,ancestrySpells} from './pf2-atlas.js'
import {addChapters,classTips} from './pf2-chapters.js'
import {pfGuide,add,key,foldPF} from './pf2-base.js'
import {attributes,classes,short} from './pf2-data.js'
import {spells} from './pf2-spells.js'

import {translated} from './pf2-aliases.js'
import {linkSkillActions} from './pf2-skill-actions.js'
import {describeMagic} from './pf2-magic-guide.js'
import {abilities,archetypeTags,inventory,peoples,classes as playableClasses} from './pf2-play.js'
import {damageTypes,giftForPatron,speeds} from './pf2-bonds.js'
import {animals} from './pf2-companion-data.js'
import {archetypeRules,innateRules,dragons,discipleDragons,featRules,partnerSources} from './pf2-tables.js'
import {specialization,specialties} from './pf2-companions.js'
import {dragonIds,dragonName,dragonTradition} from './pf2-dragons.js'
import {feyForms} from './pf2-lineage.js'
import {runes} from './pf2-runes.js'
const {book,sections}=pfGuide
for(const id of translated)if(book.has(key(id)))book.get(key(id)).hasText=true
// Preserve author-written articles and their bookmark IDs when a pack also lists them.
addChapters(add)
function assignJobs(entry,jobs){
  const current=Array.isArray(entry.job)?entry.job:entry.job?.split(' / ')||[]
  entry.job=[...new Set([...current.filter(name=>name!=='Без класса'),...jobs])]
  entry.fields.Класс=entry.job.join(' / ')
  if(entry.type===8)entry.detail=entry.fields.Класс+' · '+entry.level+' ур.'
}
const attach=(entry,pack,en,source,jobs,missing)=>{
  entry.pack=packs[pack]
  entry.packName=en
  entry.publication=sources[source][0]
  entry.license=sources[source][1]
  entry.edition=sources[source][2]||'Без отметки'
  if(missing)entry.fields={...missing,...entry.fields}
  if(jobs)assignJobs(entry,jobs)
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
    const [title,license]=sources[source]
    const citation=extra.sourcePage?title+' · стр. '+extra.sourcePage:title
    const full=[tip&&'Как играть',tip,text,'Источник',citation+' · '+license].filter(Boolean).join('\n')
    add(type,id,name,en,detail,brief,full,links,fields,
      {group,level,indexCard:true,...(type===7?{}:{original:'https://2e.aonprd.com/Search.aspx?q='+encodeURIComponent(en)}),...extra})
  }
  attach(book.get(key(id)),pack,en,source)
}
book.get(key('km/events/the-trial')).alias='Испытание'
// Keep dictionary names separate from full-text keywords and older labels.
for(const [id,title] of Object.entries(alternateNames))book.get(key(id)).otherName=title
for(const [id,title] of Object.entries(searchNames))book.get(key(id)).lookupName=title
for(const [id,alias] of Object.entries({
  [playableClasses.investigator.ref]:'Следователь',feat4530:'Дева рассола',feat4533:'Дева шлака',
  feat5674:'Прыжок на одной ноге',feat6888:'Защёчный карман',feat9002:'Водная ткань трипки',
  feat5372:'Природная ориентация',feat6943:'Облик катящейся бутылки',feat2327:'Оживить ловушку',
  feat5296:'Атакующий запах',feat5671:'Позвать стаю'
})){
  book.get(key(id)).alias=alias
}
const runeRules=['db/nTI9tKJ2yriFFL3h','db/tWglojKfzQjwm4af','db/WcpJPssJB98lsdI5','db/gP5oTU1Mh6GkuseX']
for(const r of runes){
  const group='Руны рунотворца'
  const fields={Класс:'Рунотворец',Носитель:r.usage,Признаки:r.traits,Активация:r.invoke}
  if(r.upgrade)fields[r.diacritic?'Особенности':'Усиление']=r.upgrade
  const note=r.diacritic?'На основной руне может быть только один знак. Его нельзя применить отдельно. При призвании пара считается одной руной и исчезает вместе.':
    'Для спасбросков используйте СЛ рунотворца. Уровень нанесённой руны равен вашему. Усиление отсчитывается от минимального уровня руны.'
  const links=[...runeRules]
  if(r.id==='runesmith/29')links.push('db/jwK43yKsHTkJQvQ9')
  if(r.id==='runesmith/41')links.push('spell1673')
  add(9,r.id,r.name,r.en,group+' · '+r.level+' ур. · '+r.usage,r.effect,
    note+'\nИсточник\nPathfinder Impossible Magic · ORC',links,fields,
    {group,level:r.level,indexCard:true,playerNote:true,original:r.original,publication:'Pathfinder Impossible Magic',license:'ORC'})
  for(const id of runeRules.slice(0,2))book.get(key(id)).related.push(key(r.id))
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
function connectRules(id,refs){
  const entry=book.get(key(id))
  for(const ref of refs){
    const other=book.get(key(ref))
    backLinks(entry,other)
    backLinks(other,entry)
  }
}
// Some paths (e.g. kineticist gates) have no class trait in the source.
// Use the builder's exact choices before constructing filters and backlinks.
for(const c of Object.values(playableClasses))book.get(key(c.ref)).classArt=c.art
for(const c of Object.values(playableClasses))for(const [,paths] of c.paths)for(const [id] of paths){
  const card=book.get(key(id))
  if(!card.job.includes(c.name))assignJobs(card,[c.name])
}
// Source features that grant a separate action or option have distinct IDs.
connectRules('hunt',['db/JYi4MnsdFu618hPm'])
connectRules('reactive',['db/KAVf7AmRnbCAHrkT'])
connectRules('bond',['db/v82XtjAVN4ffgVVR'])
connectRules('block',['talent5212'])
connectRules('overture',['maestro'])
connectRules('stormBorn',['stormOrder'])
connectRules('db/emh9kvqSJtxTX8He',['db/AiYlhL35OEtkqsHo'])
connectRules('db/iVBCLXJt3bxf2ERM',['db/X1xuYSTJ7ojsoLxY','db/5cpC7dZjEDuSAZef'])
assignJobs(book.get(key('db/iVBCLXJt3bxf2ERM')),[playableClasses.thaumaturge.name])
Object.assign(book.get(key('db/iVBCLXJt3bxf2ERM')).fields,{Применение:'Свободное',Частота:'1 / ход'})
for(const [k,alias] of Object.entries({ambush:'Засадник',racer:'Скакун',wrecker:'Разрушитель'})){
  book.get(key(specialties[k])).alias=alias
}
const mature='ac/K3c8ztEUX27RHeZe',nimble='ac/89eT819I4MYWndcu',savage='ac/h262IUT47dLqZLFZ'
connectRules('companion-guide',[mature,nimble,savage,specialization])
connectRules(mature,[nimble,savage])
connectRules(specialization,[...Object.values(specialties),nimble,savage,...partnerSources.specialized])
connectRules(specialties.dare,['db/PNpmVmD21zViDtGC','skill/Акробатика','hidden','undetected','offguard','flanking'])
connectRules(specialties.ambush,['sneak','skill/Скрытность'])
connectRules(specialties.bully,['skill/Атлетика','skill/Запугивание'])
connectRules(specialties.racer,['save'])
connectRules(specialties.tracker,['db/EA5vuSgJfiHH7plD','skill/Выживание'])
connectRules(specialties.wrecker,['skill/Атлетика'])
connectRules('db/uixN9wbfe0veOHRn',['ac/QLINBKyfVEzatBuu','ac/z6qOuWAnyIIw5z4w'])
connectRules('db/hH2utNrlunNjpkKF',['ac/hdbIyS971qiuMK2V'])
connectRules('ac/7q2MhobheQtrYDDw',['stunned','confused','save'])
connectRules('ac/EFIHKMpb0EobvM5S',['grabbed','restrained','step'])
connectRules('ac/9LixJ9aVSglXqFxO',['persistent','basic-save'])
connectRules('ac/mAyWLbzbiYpbAytc',['fascinated'])
// Keep acquisition and use separate and use the same companion names as the sheet.
for(const [id,rule] of Object.entries(featRules)){
  const card=book.get(key(id))
  if(rule.qualification==='speedrun')card.fields['Вариант правил']='Первоапрельская черта. Согласуйте выбор с ведущим.'
  if(rule.qualification==='stamina')card.fields['Вариант правил']='Игра с очками выносливости и решимости.'
  if(rule.qualification==='infusions'){
    card.fields.Требования='«Вечные настои» алхимика прежней редакции. В обновлённой редакции согласуйте замену с ведущим.'
    backLinks(card,book.get(key('db/ZqwHAoIZrI1dGoqK')))
  }
  if(rule.qualification==='fiendsbane')card.fields.Требования='«Клятва изгоняющего бесов» прежней редакции или согласованная с ведущим замена.'
  if(rule.qualification==='benediction'){
    card.fields.Требования='Посвящение рыцаря неусыпного · мировоззрение, допустимое для дарующего божества в прежней редакции.'
    card.fields['Выбор божества']='Дарующее божество может отличаться от вашего покровителя. В обновлённой редакции согласуйте замену условия с ведущим.'
    card.fields['Повторный выбор']='Первая черта даёт обучение и одно заклинание 4-го ранга. С 14-го уровня ранг заклинаний равен 5, с 16-го — 6. С 14-го можно взять черту второй раз и стать экспертом. Только третье благословение с 18-го поднимает все три заклинания до 7-го ранга. У каждого одно применение в день. Божество общее, выбор постоянный.'
  }
  if(rule.events?.includes('guideBond')){
    card.fields.Требования='Посвящение хозяина фамильяра · дружба с духом-проводником и связь через его «Узы со смертным».'
    card.fields['Особое правило']='Для этого посвящения можно пропустить требование двух черт хозяина фамильяра. Для следующего посвящения нужны две черты из этих двух архетипов в сумме.'
  }
  if(rule.events?.includes('circusTrick'))card.fields.Требования='Собственный коронный цирковой трюк.'
  if(rule.events?.includes('rivethun')){
    card.fields.Требования='Практикующий Риветуна. Согласуйте с ведущим, подходит ли черта «Преданный Риветуна».'
    backLinks(card,book.get(key('db/ESSdufyTeO6h4H5W')))
  }
  if(rule.qualification==='splinter'){
    const artifact=book.get(key('db/MEJfmtMXXnIV4Lzx'))
    card.fields['Доступ']='Инвестируйте «Осколок неизбежности». Одновременно можно быть связанным только с одним артефактом архетипа.'
    backLinks(card,artifact)
    backLinks(artifact,card)
    if(rule.onUse)delete card.fields.Требования
  }
  if(rule.qualification==='specialized')book.get(key(id)).fields.Требования='Посвящение звериного владыки · специализация связанного спутника'
  if(rule.qualification==='reincarnated')book.get(key(id)).fields.Требования='Посвящение героического потомка · фамильяр либо ловкий или свирепый зверь'
  if(rule.qualification==='united')book.get(key(id)).fields.Требования='Взрослый зверь или продвинутый конструкт. С разрешения ведущего подойдёт и взрослый спутник-нежить.'
  if(!rule.onUse)continue
  const entry=book.get(key(id))
  entry.fields['При применении']=rule.onUse
  if(rule.qualification==='undeadCall'){
    entry.fields.Требования='Посвящение повелителя нежити · действие «Позвать спутника» для нежити'
    for(const ref of ['db/8kGpUUUSX1sB2OqQ','db/zBLrZE5aCkpaTK2N'])backLinks(entry,book.get(key(ref)))
  }
}
for(const [id,refs] of Object.entries(ancestrySpells)){
  const feat=book.get(key(id))
  for(const ref of refs)backLinks(feat,book.get(key(ref)))
}
// Use the very same assignments as the builder, including separate rows for
// two patrons granting the same spell and two dice sharing the same table.
for(const [id,rules] of Object.entries(innateRules)){
  const first=rules[0],entry=book.get(key(id))
  let rows
  if(first.dragon==='kobold')rows=dragonIds.map(type=>{
    const groups=rules.map(({rank})=>[rank,dragons[type].spells[rank-1].map(key)])
    return [dragonName(type),rules.flatMap(({rank})=>dragons[type].spells[rank-1]),dragonTradition(type),discipleDragons[type].ref,groups]
  })
  else if(first.fey)rows=feyForms.map(f=>id==='feat1239'?[f.name,[f.spell],f.note]:[f.name,f.extra,f.effect])
  else if(first.towns)rows=first.towns.map((name,i)=>[name,first.spells.slice(2*i,2*i+2)])
  else if(first.planes)rows=first.planes.map((name,i)=>[name,[first.spells[i]]])
  else if(first.die)rows=first.spells.map((k,i)=>['к'+first.die+' · '+(i+1),[k]])
  else if(first.sign)rows=rules.map(r=>[r.sign+' · +'+short[r.attribute],r.spells,
    r.period==='week'?'Раз в неделю':r.period==='day'?'Раз в день':'Заговор'])
  else if(first.patron)rows=rules.map(r=>[book.get(key(r.patron)).name,r.spells,r.legacy?'Прежняя редакция':'',r.patron])
  else continue
  entry.grantLinks=rows.map(([title,ids,note,patron,groups])=>{
    for(const ref of patron?[patron,...ids]:ids)backLinks(entry,book.get(key(ref)))
    return {title,spells:ids.map(key),note,patron:patron&&key(patron),groups}
  })
  entry.alias=[entry.alias,...rows.map(([title])=>title)].filter(Boolean).join(' ')
}
for(const folk of Object.values(peoples)){
  const parent=book.get(key(folk.ref))
  parent.art=folk.art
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
  entry.alias=actions.flatMap(card=>[card.en,card.lookupName]).filter(Boolean).join(' ')
  entry.full=[...actions.flatMap(card=>[[card.name,card.fields.Применение,card.fields.Частота].filter(Boolean).join(' · '),card.brief]),entry.full].join('\n')
}
const witchPatrons=playableClasses.witch.paths.find(([tag])=>tag==='witch-patron')[1]
for(const [id,,en] of witchPatrons){
  const patron=book.get(key(id)),gift=book.get(key(giftForPatron(en)))
  if(!gift)continue
  gift.fields['Покровитель']=patron.name
  backLinks(patron,gift)
  backLinks(gift,patron)
}
const equipmentFamilies=new Map(),fundamentalRunes={}
function equipmentFamily(e){
  if(e.runeFamily)return e.runeFamily
  if(e.group==='Боеприпасы'){
    // Stock entries are separate supplies. Keep elemental upgrades within one element.
    if(e.en.startsWith('Rounds ('))return
    if(e.en.startsWith('Elemental Ammunition ('))return e.en.replace(/\([^,]+, /,'(')
    if(e.en.startsWith('Depth Charge '))return 'Depth Charge'
  }
  if(e.itemEffect||e.group==='Оружие')return e.en.split(' (')[0]
  if(e.group!=='Предметы'||e.itemKind.includes('Камни эонов'))return
  if(e.itemKind.includes('Драгоценные материалы'))return e.en.slice(0,e.en.lastIndexOf(' ')).replace('Djezet Alloy','Djezet')
  if(e.itemKind.includes('Чудесные фигурки'))return 'Wondrous Figurine'
  if(e.itemKind.includes('Глаза карг'))return 'Hag Eye'
  if(e.en.startsWith('Necklace of Fireballs '))return 'Necklace of Fireballs'
  if(e.en.startsWith('Energy Robe of '))return 'Energy Robe'
  if(e.en.startsWith('Highhelm Drill Mark '))return 'Highhelm Drill'
  if(e.en.startsWith('Poisonous Cloak Type '))return 'Poisonous Cloak'
  if(e.en.endsWith(' Fulcrum Lens'))return 'Fulcrum Lens'
  if(e.en==='Cursed Dreamstone')return 'Dreamstone'
  if(e.en.startsWith("Warcaller's Chime of "))return "Warcaller's Chime"
  if(e.en.endsWith(' Scroll Case of Simplicity'))return 'Scroll Case of Simplicity'
  if(e.en.endsWith(' Book of Translation (Tien)'))return 'Book of Translation (Tien)'
  if(e.en.endsWith('Astrolabe')||e.en==='Astrolabe of the Falling Stars')return 'Astrolabe'
  if(['Lucky Copper','Lucky Silver','Lucky Gold'].includes(e.en))return 'Guarded Fortune'
  if(['Catch Pole','Giant Catch Pole','Superior Catch Pole'].includes(e.en))return 'Catch Pole'
  if(e.en==="Cordelia's Greater Construct Key")return "Cordelia's Construct Key"
  if(e.en.startsWith('Eternal Eruption'))return 'Eternal Eruption'
  return e.en.split(' (')[0]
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
    e.mount??='Без отметки'
    const family=equipmentFamily(e)
    if(family){
      const id=e.group+'/'+family
      if(!equipmentFamilies.has(id))equipmentFamilies.set(id,[])
      equipmentFamilies.get(id).push(e)
    }
    if(e.group==='Руны'){
      e.runeKind=e.fields['Вид руны']
      if(e.runeSlot){
        const grades=fundamentalRunes[e.runeSlot]??={}
        grades[e.runeGrade]=e.key
      }
    }
    const weapon=e.group==='Оружие'
    if(e.group==='Предметы'||e.itemEffect||weapon){
      if(e.gearLinks){
        for(const [label,ids] of Object.entries(e.gearLinks))e.gearLinks[label]=ids.map(key)
      }
      if(!e.gearLinks||weapon){
        // Keep rules and creature statistics within reach above long spell lists.
        for(const k of e.related){
          const type=book.get(k).type
          const label=type===1?'Действия':type===19?'Существа':type===17?'Спутники':
            type===8||type===12?'Черты':(e.itemEffect||weapon)&&type===2?'Состояния':
            (e.itemEffect||weapon)&&type===0&&k!=='pf/bulk'?'Правила':null
          if(!label)continue
          e.gearLinks??={}
          e.gearLinks[label]??=[]
          e.gearLinks[label].push(k)
        }
      }
    }
    if(weapon){
      e.weaponCategory=e.fields.Категория
      e.weaponGroup=e.fields.Группа||'Без группы'
      e.weaponTraits=e.fields.Признаки?.split(', ')||[]
      e.weaponRunes=(e.gearLinks?.Руны||[]).map(k=>book.get(k).name)
      if(e.weaponRunes.length)e.alias=[e.alias,...e.weaponRunes].filter(Boolean).join(' ')
    }
    if(e.itemEffect)e.itemConditions=(e.gearLinks?.Состояния||[]).map(k=>book.get(k).name)
    if(e.group==='Предметы'){
      e.placement??=e.fields.Размещение
      if(e.itemKind.includes('Камни эонов'))e.wayfinder=e.related.find(k=>book.get(k).en==='Wayfinder')
      if(e.playerNote)e.itemKind.push('С памяткой')
      if(e.fields.Применение)e.itemKind.push('С активацией')
      if(e.itemSpells)e.itemKind.push('Связаны с заклинанием')
    }
    if(e.group==='Наивысшие предметы')e.apex=e.fields.Повышение
    if(e.heartMount)e.heartEffects=e.brief.slice('Броня — '.length).split(' Оружие — ')
    if(e.fields.Масть){
      const deck=e.related.map(k=>book.get(k)).find(card=>card.en==='The Deck of Destiny')
      e.suit=e.fields.Масть
      deck.linkedFields??={}
      const cards=deck.linkedFields[e.suit]??=[]
      cards.push(e.key)
      deck.fields[e.suit]=cards.map(k=>book.get(k).name).join(', ')
      backLinks(deck,e)
    }
    if(e.group==='Ценности'){
      e.treasureType=e.fields.Категория
      e.treasurePrice=inventory[e.key.slice(3)][0]
    }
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
  if(e.type===8){
    e.audience??=['Без привязки к народу']
    e.progression=e.fields.Развитие||'Стандартные черты'
  }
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
  if(e.type===21){
    backLinks(e,book.get('pf/gm-hazard'))
    e.hazardTraits=e.fields.Признаки?.split(', ')||['Без признаков']
    e.hazardSet=e.pack==='hazards'?'Основной набор':'Приключения и другие книги'
  }
  if(e.type===19||e.type===20){
    backLinks(e,book.get('pf/gm-template'))
    if(e.casting){
      e.castingType=[...new Set(e.casting.flatMap(b=>[b.kind,b.tradition]).filter(Boolean))]
      const ranks=new Set()
      let hasVariants=false
      e.casting=e.casting.map(block=>({...block,rows:block.rows.map(row=>{
        ranks.add(String(row.rank))
        if(row.cantrip)ranks.add('cantrip')
        const spells=row.spells.map(spell=>{
          if(spell.variant)hasVariants=true
          if(!spell.key)return spell
          const id=key(spell.key)
          backLinks(e,book.get(id))
          return {...spell,key:id}
        })
        return {...row,spells}
      })}))
      e.castingRank=[...ranks]
      if(hasVariants)e.castingType.push(pfGuide.variantFilter)
    }else{
      e.castingType=['Без списка магии']
      e.castingRank=['none']
    }
    const rules=new Set()
    for(const field of ['senseLinks','actionLinks']){
      if(!e[field])continue
      e[field]={...e[field]}
      for(const [i,id] of Object.entries(e[field])){
        e[field][i]=key(id)
        const rule=book.get(key(id))
        rules.add(rule)
        backLinks(e,rule)
      }
    }
    e.creatureAbilities=rules.size?[...rules].map(rule=>rule.name):['Без ссылок на умения']
    if(rules.size)e.alias=[e.alias,...[...rules].map(rule=>rule.en)].filter(Boolean).join(' ')
  }
  if(e.type===22){
    e.actionCost=actionCost(e.fields.Применение)
    e.family=e.group==='Общая'?'Общие умения':e.name.replace(/^\(/,'').split(/\) | · /)[0]
  }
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
      if(rule?.paths?.includes('db/M6cWLywN0aWnX5Gl')){
        if(e.fields.Требования===tags[0])e.fields.Требования=tags.join(' или ')
        e.fields['Для повелителя нежити']='Черта применяется к спутникам-нежити.'
      }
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
  e.edition??='Без отметки'
}
for(const family of equipmentFamilies.values()){
  if(family.length<2)continue
  family.sort((a,b)=>(a.runeGrade??a.level)-(b.runeGrade??b.level))
  for(const e of family){
    const others=family.filter(other=>other!==e)
    const label=e.group==='Руны'?'Другие степени':'Другие варианты'
    e.fields[label]=others.map(other=>other.name.replace(' [Legacy]','').replace(' [PFS Guide]','')
      .replace('[Extinction Curse]','[Проклятие вымирания]').replace('[Lost Omens]','[Утраченные пророчества]')
      .replace(/^Глубинный заряд (I|II|III|IV|V|VI|VII)$/,(_,n)=>'Глубинный заряд '+(['I','II','III','IV','V','VI','VII'].indexOf(n)+1))
      .replace(/\((Вид|Версия) (I{1,3})\)/,(_,label,n)=>'('+label+' '+n.length+')')).join(', ')
    e.linkedFields={[label]:others.map(other=>other.key)}
    for(const other of others)backLinks(e,other)
  }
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
  if(a.type===22&&a.group!==b.group)return a.group==='Общая'?-1:1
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
const creatureFilters=t=>[
  group(t),level(t),options(t,'creatureAbilities','Любое умение'),options(t,'castingType','Вид магии'),
  ['castingRank','Ранг магии',[['cantrip','Заговоры'],...Array.from({length:10},(_,i)=>[String(i+1),i+1+' ранг']),['none','Без списка магии']]]
]
const filters={
  0:[group(0)],1:[group(1),['actionCost','Любая стоимость',[...costChoices,'Другое время']],
    options(1,'skillNames','Любой навык'),options(1,'training','Любое обучение'),job(1)],2:[group(2)],3:[options(3,'stat','Все характеристики')],
  4:[options(4,'group','Любая редкость'),access(4)],
  5:[options(5,'folk','Все народы'),access(5)],
  6:[options(6,'stats','Характеристика'),options(6,'training','Любой навык'),options(6,'group','Любая редкость'),access(6)],
  7:[group(7),options(7,'availability','Доступность')],
  8:[group(8),level(8),options(8,'progression','Все пути развития'),options(8,'audience','Народ или родословная'),job(8)],
  9:[group(9),job(9),level(9)],10:[group(10),level(10),options(10,'mount','Куда крепится'),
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
  19:creatureFilters(19),20:creatureFilters(20),
  21:[group(21),level(21),options(21,'hazardTraits','Все признаки'),options(21,'hazardSkills','Противодействие'),
    options(21,'hazardSet','Все наборы')],
  22:[group(22),options(22,'family','Все семейства'),['actionCost','Любая стоимость',costChoices]],23:[group(23)],24:[group(24)]
}
const player=[7,4,5,6,8,9,12,11,13,10,1,3,2,0,14,17,15,16]
const gm=[18,19,20,21,22,23,24]
const sectionOrder=[...player,...gm]
for(const t of sectionOrder){
  const counts=new Map()
  const editions=new Set()
  const titlesByName=new Map()
  for(const e of byType[t]){
    counts.set(e.sourceBook,(counts.get(e.sourceBook)||0)+1)
    editions.add(e.edition)
    const name=foldPF(e.name)
    const peers=titlesByName.get(name)
    if(peers)peers.push(e)
    else titlesByName.set(name,[e])
  }
  // Only add context to ambiguous rows. Names, links and save keys stay intact.
  for(const peers of titlesByName.values())if(peers.length>1){
    for(const e of peers){
      e.nameHint=peers.some(other=>other!==e&&other.en===e.en)?e.sourceBook.replace(/^Pathfinder /,''):e.en
    }
  }
  if(editions.size>1)filters[t].push(['edition','Все редакции',
    ['Remaster','Legacy','Требует сверки','Без отметки'].filter(v=>editions.has(v))])
  if(counts.size<2)continue
  const titles=[...counts].sort(([a],[b])=>nameOrder.compare(a,b))
  filters[t].push(['sourceBook','Все книги',titles.map(([name,n])=>[name,name.replace(/^Pathfinder /,'')+' · '+n])])
}
const sectionCounts=byType.map(a=>a.length)
// Only offer filters that apply to the selected kind of equipment.
const equipmentFilters=kind=>{
  const all=filters[10]
  if(profileFilters.has(kind))return all.flatMap(f=>f[0]==='mount'?profileFilters.get(kind):f[0]==='itemRanks'?[]:[f])
  if(kind==='Руны')return all.flatMap(f=>f[0]==='mount'?runeFilters:[f])
  if(kind==='Артефакты')return all.map(f=>f[0]==='mount'?suitFilter:f)
  if(kind==='Ценности')return [all[0],treasureFilter,priceFilter,...all.filter(f=>f[0]==='edition'||f[0]==='sourceBook')]
  if(kind==='Сердца заклинаний')return all.map(f=>f[0]==='mount'?heartFilter:f)
  if(kind==='Наивысшие предметы')return all.map(f=>f[0]==='mount'?apexFilter:f)
  if(kind==='Предметы')return all.flatMap(f=>f[0]==='mount'?[itemKindFilter,placementFilter]:[f])
  if(kind==='Жезлы'||kind==='Фокусирующие предметы'||kind==='Приращения')
    return all.filter(([k])=>k!=='mount'&&(kind!=='Приращения'||k!=='itemRanks'))
  return all
}
const itemValues=k=>[...new Set(byType[10].flatMap(e=>e[k]).filter(v=>v!=null))]
const itemFilter=(key,title)=>[key,title,itemValues(key).sort(nameOrder.compare)]
function itemRankFilter(items){
  const ranks=new Set(items.flatMap(e=>e.itemRanks))
  const [key,title,options]=filters[10].find(([key])=>key==='itemRanks')
  return [key,title,options.filter(([rank])=>ranks.has(rank))]
}
const profileFilters=new Map([['Оружие',[
  itemFilter('weaponCategory','Владение'),itemFilter('weaponGroup','Основная группа'),
  itemFilter('weaponTraits','Основной признак'),itemFilter('weaponRunes','Руна'),
  itemRankFilter(byType[10].filter(e=>e.weaponCategory))
]]])
for(const kind of ['Яды','Западни','Боеприпасы','Бомбы']){
  const items=byType[10].filter(e=>e.group===kind)
  const values=k=>[...new Set(items.flatMap(e=>e[k]))].sort(nameOrder.compare)
  profileFilters.set(kind,[
    ['itemSave','Спасбросок',values('itemSave')],
    ['itemConditions','Состояние',values('itemConditions')],
    ['itemEffect','Вид эффекта',values('itemEffect')],
    ...(kind==='Бомбы'?[['itemDamage','Тип урона',values('itemDamage')]]:[]),
    ...(kind==='Боеприпасы'?[itemRankFilter(items)]:[])
  ])
}
const runeFilters=[
  ['runeTarget','Куда наносится',itemValues('runeTarget').sort(nameOrder.compare)],
  ['runeKind','Вид руны',itemValues('runeKind').sort(nameOrder.compare)]
]
const placementFilter=['placement','Размещение',itemValues('placement').sort(nameOrder.compare)]
const itemKindFilter=['itemKind','Вид предмета',itemValues('itemKind').sort(nameOrder.compare)]
const heartFilter=['heartMount','Куда крепится',['Металлическая броня','Неметаллическая броня','Оружие']]
const apexFilter=['apex','Характеристика',short.map((k,i)=>[k,attributes[i]])]
const suitFilter=['suit','Все масти харро',itemValues('suit').sort(nameOrder.compare)]
const treasureFilter=['treasureType','Вид ценности',itemValues('treasureType').sort(nameOrder.compare)]
const priceFilter=['treasurePrice','Любая цена',itemValues('treasurePrice').sort((a,b)=>a-b).map(n=>[n,(n/100).toLocaleString('ru')+' зм'])]
Object.assign(pfGuide,{sectionOrder,sectionCounts,filters,equipmentFilters,fundamentalRunes,player,gm,byType,all:sectionOrder.flatMap(t=>byType[t])})
export {pfGuide}
