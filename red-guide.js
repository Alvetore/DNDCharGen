import {addBlackMarkets} from './red-black-markets.js'
import {blackGearLore} from './red-black-gear.js'
import {blackWeaponLore} from './red-black-weapons.js'
import {blackCyberLore} from './red-black-cyber.js'
import {redGuide} from './book.js'
import {addSkills} from './red-guide-skills.js'
import {addRoles,addLifepaths} from './red-guide-roles.js'
import {addRules} from './red-guide-rules.js'
import {addCatalogs} from './red-guide-catalogs.js'
import {equipment} from './red-guide-market.js'
import {agentReference} from './red-agent-views.js'
import {tarotReference} from './red-tarot-views.js'
import {market,marketBooks as books} from './red-market.js'
import {edgeGuide} from './red-edgerunner-guide.js'
import {edgeRules} from './red-edgerunner-rules.js'
import {humanityEvents} from './red-edgerunner.js'
import {scripts} from './red-scripts.js'
import {guideLore,guideExamples,guidePages,agentItems} from './red-lore.js'
import {equipmentLore,equipmentExamples} from './red-lore-equipment.js'
import {interfaceLore,interfaceExamples,interfacePages} from './red-lore-interface.js'
import {edgeLore,edgeExamples} from './red-lore-edge.js'

const blackLore={...blackGearLore,...blackWeaponLore,...blackCyberLore}
const sections=['Роли','Создание','Таро Найт-Сити','Всё об Агентах','Навыки','Проверки и бой',
  'Соло удачи 2045','Штаб и снаряжение','Стили боевых искусств','Оружие','Снаряжение','Киберимпланты','Бегущие по Грани','Нетраннинг','Транспорт']
const sectionOrder=[0,1,4,5,9,10,11,13,14,12,8,2,3,6,7]
const unique=values=>[...new Set(values.filter(Boolean))]

const rulesTitle='Бегущие по Грани · Книга правил',guideTitle='Руководство Бегущего по Грани'
function supplement(add,book){
  const from=source=>(id,name,brief,full,group,page,related=[])=>add(12,name,brief,
    {group,detail:group,full,source,publication:source+' · стр. '+page,related},id)
  const rule=from(rulesTitle),group='RED в 2070-х'
  rule('era','Как играть в 2070-х','Выберите «2070-е» на шаге «Роль» в конструкторе. На листе игровые действия появятся в «Ещё» → «Бегущие по Грани».',
    'Для полноценной кампании используйте лист RED с поправками этой главы. Для коротких миссий смотрите категорию «Набор для миссий». Метод создания «Бегущий по грани» сам по себе эпоху не меняет. В 2045 году обсудите с ГМ возможность изобретения будущего снаряжения Техником.',group,'25–26',['red/12/port','red/12/access','red/12/connect'])
  rule('port','Нейропорт при создании','Стартовая установка бесплатна, без ПЧ и снижения максимума ЧЕЛ.',
    'В 2070-х Нейропорт нужен перед установкой любых немедицинских имплантов. Вы можете начать без него и купить позднее за полную цену с обычной ПЧ. Нейролинк уже входит в Нейропорт вместе с двумя разъёмами щепок, Личным портом, голофоном, биомонитором, Виртуальностью и Хироном.',group,'25, 35–36',['red/11/neuroport','red/11/deckPort','red/11/megaDisk','red/11/intraIce'])
  rule('access','Дефицит и роли','Кто может достать товар поштучно и сколько берёт производитель.',
    'Фиксер получает доступ к категории «Дорого» с ранга 1, «Очень дорого» с 4, «Роскошь» с 7, «Супер роскошь» с 9. С ранга 4 Менеджер, Медиа и Рокербой могут доставать дорогие товары, Законник — только для работы с одобрения ГМ. Кочевнику с Мото 1 доступны транспорт и улучшения. При прямом заказе у производителя цена удваивается. Уникальные, заказные или запрещённые ГМ предметы исключены. Наценка при продаже не возвращается.',group,'25–26')
  rule('connect','Подключение к Нейропорту','Интерфейс + 1к10 без характеристики. Сканер теперь расходует сетевое действие, Бэкдор называется Взломом.',
    'Нужны видимость и дистанция до 6 м, 8 м с увеличением дистанции, 50 м с декой в Нейропорте. Интерфейс 1–2 сначала преодолевает фаервол СЛ 6. Провал незаметен. С ранга 3 фаервол преодолён автоматически. Затем сравните Интерфейс + к10 с ВОЛЕЙ + к10 цели. Если не превысили результат, подключение замечено. Другой Нетраннер всегда замечает подключение. Можно одновременно выбрать несколько целей.',group,'16, 25–27',['red/12/gates','red/12/wire'])
  rule('gates','Заслоны и Скрипты','По действию на каждый Заслон. Одна попытка Скрипта на цель за ход, даже при неудаче.',
    'Один, два или три Интра-ЛЁД дают столько же Заслонов со СЛ 6, 8 или 10 для каждого. Чёрный ЛЁД и Узел Управления голофоном СЛ 10 занимают собственные этажи в порядке, выбранном владельцем. На нижнем этаже можно оставить Вирус. Нетраннер всегда подключён к собственному Нейропорту.',group,'16, 26–27',scripts.map(s=>'red/12/script-'+s.id))
  rule('wire','Прямое подключение и вытеснение','Личный порт до 2 м даёт дополнительное сетевое действие и обход Заслонов. Чёрный ЛЁД остаётся.',
    'Цель согласна, без сознания или обездвижена. Бодрствующий замечает кабель. Чтобы вытеснить вторгшегося, цель тратит действие и превосходит результат его Интерфейса + к10 проверкой ВОЛЯ + Концентрация + к10. Обрыв кабеля, выход за пределы 2 м или вытеснение означают аварийный выход. Примените последствия Чёрного ЛЬДА и подождите час до повторного подключения к цели.',group,'16, 26–27',['red/11/megaDisk'])
  for(const [i,[name,...rows]] of humanityEvents.entries()){
    rule('human'+i,name+' Человечности',i<2?'Примените после события.':'Оцените в начале месяца после оплаты образа жизни.',
      rows.map((text,j)=>(j+1)+'к6 · '+text).join('\n')+'\nБроски доступны по нажатию на ЧЕЛ. Восстановление ограничено пределом терапии.',group,i<2?28:29,['red/10/immunoblocker'])
  }
  for(const [i,s] of scripts.entries())rule('script-'+s.id,s.name,'Интерфейс '+s.rank+' · СЛ '+s.dc,s.effect,'Скрипты',i<5?16:17,['red/12/gates'])
  for(const [type,name,title,source,page] of [
    [9,'Арсенал Бегущих','Оружие, боеприпасы и переоснащение',rulesTitle,'30–34, 39–40'],
    [11,'Киберимпланты 2070-х','Нейропорт, ускорители и оружие в руке',rulesTitle,'34–36'],
    [10,'Улучшения киберимплантов','Рука Гориллы, Клинок Богомола и Моноструна',books.chrome,'1–3']]){
    const entries=[...book.values()].filter(e=>e.type===type&&e.source?.includes(type===10?books.chrome:books.edge))
    from(source)('armory'+type,name,title,entries.map(e=>e.name+' · '+e.fields.Цена).join('\n'),'Арсенал',page,entries.map(e=>e.key))
  }
  edgeRules(rule)
  edgeGuide(from(guideTitle))
  // Keep the mission kit's checks and injury tables together, distinct from full RED.
  for(const ids of [
    ['kitStats','kitSkills','kitWeaponNames','kitSheet'],['kitRoll','kitDV','kitRetry','kitLuck','kitCool'],
    ['kitFace','kitTurn','kitMovement','kitHold'],['kitNetTurn','kitConnect','kitRepel','kitInterface','kitBarriers','kitLocal'],
    ['kitRate','kitRange','kitAuto','kitHead','kitGunCard'],['kitPower','kitSmart','kitTech','kitArmCard'],
    ['kitPellets','kitBlast','kitThrown','kitCover','kitBreach'],['kitFists','kitGrab','kitChoke','kitThrow','kitAmbush'],
    ['kitArmor','kitCrit','kitBodyChart','kitHeadChart','kitWounds'],['kitBodyChart','kitBodyAid','kitTreatment'],
    ['kitHeadChart','kitHeadAid','kitTreatment'],['kitWounds','kitDeath','kitStabilize','kitTreatment'],
    ['kitOrigin','kitStyle','kitValues','kitCrisis','kitContacts','kitRomance'],
    ['guideNet','guideBlackwall','guideSlWall','guideSlICE'],['guidePort','port','guideSlPort','guideSlPlug'],
    ['guideChrome','guideSenses','guideLimbs','guidePsycho','guideBorg'],['guideBD','guideSlBD','guideSlVirtu','guideSlWreath'],
    ['guideAV','guideSlAV','guideTransit'],['guideFirearms','armory9'],['guideArasaka','guideMilitech','guideFourthWar','guideBomb'],
    ['guideDavid','guideLucy','guideSmasher','guideArasaka'],['guideMaine','guideDorio','guidePilar','guideRebecca'],
    ['guideKiwi','guideLucy','guideMaine','guideFalco'],['guideSlEddies','guideSlEnny','guideShopping','access']
  ]){
    const keys=ids.map(id=>'red/12/'+id)
    for(const key of keys){
      const e=book.get(key)
      e.related=unique([...e.related,...keys.filter(k=>k!==key)])
    }
  }
  for(const [role,id] of Object.entries({rockerboy:'Rocker',netrunner:'Net',medtech:'Med',solo:'Solo',nomad:'Nomad',tech:'Tech',fixer:'Fixer'})){
    const entry=book.get('red/12/guideRole'+id)
    entry.related.push('red/0/'+role,'red/12/guideEdge')
    book.get('red/0/'+role).related.push(entry.key)
  }
}

function describe(entry){
  const key=agentItems[entry.key]||entry.key
  entry.lore=entry.lore||guideLore[key]||equipmentLore[key]||interfaceLore[key]||edgeLore[key]||blackLore[key.split('/')[2]]
  entry.loreExample=guideExamples.has(key)||equipmentExamples.has(key)||interfaceExamples.has(key)||edgeExamples.has(key)
  // Show handbook prose once. The old synopsis still supplies search terms.
  entry.loreOnly=entry.source===guideTitle&&!!entry.lore

  // Interface v2.0 has different pagination from the early text edition.
  // Retain other books when the description and rules have different sources.
  const page=guidePages[key]||interfacePages[key]
  if(!page)return
  const sources=entry.publication.split(' / ')
  const book=sources[0].split(' · ')[0]
  if(typeof page==='string'&&page.includes(' · ')){
    entry.publication=unique([...sources,page]).join(' / ')
  }else{
    entry.publication=[book+' · стр. '+page,...sources.filter(s=>!s.startsWith(book+' · '))].join(' / ')
  }
}

// Both the illustrated landing page and the dialog share the same index.
// Build it once, after all market additions have registered their variants.
export function prepareRedGuide(){
  if(redGuide.book.size)return redGuide
  const book=new Map(),sectionCounts=sections.map(()=>0),filters={}
  function add(type,name,brief,props={},id=name){
    const key='red/'+type+'/'+id
    const publication=[2,3,6,7,8].includes(type)?books.interface:books.core
    const entry={key,name,type,red:true,local:true,detail:sections[type],brief,full:'',fields:{},related:[],publication,...props}
    describe(entry)
    book.set(key,entry)
    sectionCounts[type]++
  }
  addRoles(add)
  add(1,'Интерактивный лист','На вкладке «Лист» раскройте ролевую способность или оружие. В «Навыках» доступны проверки, во «Вещах» — Ночной рынок и схема имплантов.',{
    group:'Создание персонажа',publication:'Кузница героев',full:'Нажмите на ПЗ для урона или лечения, на ЧЕЛ для изменения Человечности. УДЧ расходуется перед броском. В «Ещё» собраны досье, дела между играми, команда и дополнительные правила. Заметки открываются в шапке.',
    related:['red/1/Пункты здоровья','red/1/Человечность','red/5/Удача']
  })
  addRules(add)
  addLifepaths(add)
  // The sheet also uses these passages. Keep the page in the footer, separate from the rule.
  for(const [type,render] of [[2,tarotReference],[3,agentReference]]){
    render((name,html,props={})=>{
      const text=html.replace(/<\/(?:p|small)>/g,'\n').replace(/<(?:p|small)>/g,'').trim()
      const [body,pages]=text.split(/\s*Interface · стр\. /)
      const [brief,...lines]=body.trim().split(/\n\s*/)
      const publication=books.interface+(pages?' · стр. '+pages.replace(/\.$/,''):'')
      add(type,name,brief,{full:lines.join('\n'),publication,...props})
      return ''
    })
  }
  addSkills(add)
  for(const row of market){
    if(row.choices[0].vehicle)continue // В каталоге автопарка уже есть карточка с характеристиками.
    const entry=equipment(row)
    add(entry.type,entry.name,entry.brief,entry,row.id)
  }
  addCatalogs(add)
  addBlackMarkets(add,book)
  supplement(add,book)
  for(const type of sectionOrder){
    const entries=[...book.values()].filter(e=>e.type===type)
    const groups=unique(entries.map(e=>e.group))
    const sources=unique(entries.flatMap(e=>e.source))
    const choices=[]
    if(groups.length>1&&type!==8)choices.push(['group',type===4?'Все группы':'Все категории',groups])
    if(type===4)choices.push(['stat','Все ХАР',unique(entries.map(e=>e.stat))])
    if(sources.length>1)choices.push(['source','Все книги',sources])
    if(choices.length)filters[type]=choices
  }
  return Object.assign(redGuide,{book,sections,sectionOrder,sectionCounts,filters})
}
