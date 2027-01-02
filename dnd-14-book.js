import {classes14} from './dnd-14-classes.js'
import {scagTotems14} from './dnd-14-setting-classes.js'
import {phbInvocations14,xgeInvocations14,pactOptions14,phbMetamagic14,baseStyles14,styleNotes,
  maneuverRules14,maneuverNotes,disciplines,fixedSpells,circleSpells,divineAffinity,genieSpells,patronSpells} from './dnd-14-career.js'
import {infusions14,replicas14} from './dnd-14-tce-infusions.js'
import {tceStyles14,tceCastingStyles14,tceStyleNames14,tceInvocations14,tceManeuvers14,tceMetamagic14,tceFeatures14,sidekicks14} from './dnd-14-tce-options.js'
import {races14,backgrounds14,feats14} from './dnd-14-origins.js'
import {extraRaceBooks14} from './dnd-14-setting-races.js'
import {raceBase14,lineageUrl14,lineageKey14,raceIntro14} from './dnd-14-lineages.js'
import {adaptations14,backgroundBooks14,houseTools14,sigilSkills14} from './dnd-14-backgrounds.js'
import {gear14} from './dnd-14-gear.js'
import {itemKinds14,rarities14} from './dnd-14-dmg.js'
import {allMagicItems14,extraItemBooks14} from './dnd-14-setting-items.js'
import {monsters14,monsterKinds14} from './dnd-14-mm.js'
import {settingMonsters14,monsterFamilies14} from './dnd-14-setting-monsters.js'
import {adventureMonsters14,adventureFamilies14,adventureGear14} from './dnd-14-adventure-monsters.js'
import {spells14} from './dnd-14-spells.js'
import {abilities,skillLabel} from './dnd-skills.js'

const sections=['Заклинания','Черты','Снаряжение','Классы','Расы','Предыстории','Подклассы','Умения','Магические предметы','Бестиарий']
const sectionOrder=[0,3,4,2,8,9,1,7,6,5]
const catalog=new Map()
const jobName=id=>classes14.find(c=>c.id===id)?.name
const jobFilter=['job','Все классы',classes14.map(c=>c.name)]
const books=[['PHB','Книга игрока 2014'],['DMG','Руководство мастера 2014'],['MM','Энциклопедия чудовищ 2014'],['XGE','Руководство Занатара обо всём'],['TCE','Котёл Таши со всякой всячиной'],['MPMM','Монстры Мультивселенной'],...backgroundBooks14,['FTD','Сокровищница драконов Физбана'],
  ['IDRF','Долина Ледяного Ветра. Иней Морозной девы'],['AL00-06','Затерянная лаборатория Квалиша'],...Object.entries(extraRaceBooks14),...Object.entries(extraItemBooks14),
  ['VD','Досье Векны'],['MC1','Сборник чудовищ. Том 1. Существа Spelljammer'],
  ['MC4','Сборник чудовищ. Том 4. Существа Элдрейна'],['GSF','Великаны Звёздной кузни'],
  ['EKDIP','Базовый набор. Дракон Ледяного Пика'],['EKSLW','Базовый набор. Гнев Повелителя Бурь'],
  ['MFF1','Бестиарий Морденкайнена. Том 1'],['AAM','Атлас приключений. Мортуарий'],['MiM','Затерянные чудовища. Том 1']]
const bookNames=new Map(books)
export const backgroundGroups14=books.map(([code,label])=>({
  code,label,items:backgrounds14.flatMap((b,i)=>b.source===code?[[i,b.name]]:[])
})).filter(group=>group.items.length)
function bookFilter(type){
  const sources=new Set()
  for(const entry of catalog.values())if(entry.type===type)
    for(const code of entry.bookCodes||[entry.bookCode])sources.add(code)
  const options=books.filter(([code])=>sources.has(code))
  return ['bookCode','Все книги',type===9
    ? options.map(book=>book[0]==='POA'?['POA','Принцы Апокалипсиса']:book)
    : options]
}
const fieldsFor=entries=>Object.fromEntries(entries.filter(([,v])=>v))
function add(type,path,{name,brief,url,source:bookCode='PHB',bookCodes},detail,fields={},full=''){
  const key='14/'+path
  if(bookCode!=='PHB')detail+=' · '+(bookCodes?bookCodes.join(' / '):bookCode)
  const e={key,type,name,brief:brief||detail,source:url,bookCode,detail,fields,related:[],full,local:true,shortText:true,classic:true}
  if(bookCodes)e.bookCodes=bookCodes
  catalog.set(key,e)
  return e
}
for(const s of spells14){
  const classes=s.classes.map(jobName).filter(Boolean)
  const e=add(0,'spells/'+s.id,s,[s.en,s.level?s.level+' ур.':'Заговор',s.school].join(' · '),{
    'Сотворение':s.time||s.info,'Дистанция':s.range||'','Компоненты':s.components||'','Длительность':s.duration||'',
    ...classes.length&&{'Классы':classes.join(', ')},...s.checks&&{'Проверка':s.checks},...s.ritual&&{'Ритуал':'Да'},...s.concentration&&{'Концентрация':'Да'}
  })
  e.spell={...s,classes}
  if(s.alias)e.searchNames=[s.alias]
  if(s.optionalClasses.length)e.fields['Дополнительно по Таше']=s.optionalClasses.map(jobName).join(', ')
  if(s.source==='EGW'){
    e.fields['Доступ']='Дюнамантия доступна волшебникам традиций хронургии и гравитургии. Другие волшебники могут изучить это заклинание с разрешения мастера.'
    if(s.direction)e.fields['Направление']=s.direction
  }
  Object.assign(e.fields,s.fields,{'Источник':(s.bookCodes||[s.source]).map(code=>bookNames.get(code)).join(' / ')})
}
function linkField(e,label,keys){
  e.fields[label]=keys.map(k=>catalog.get(k).name).join(', ')
  e.linkedFields??={}
  e.linkedFields[label]=keys
}
for(const s of spells14)if(s.links)linkField(catalog.get('14/spells/'+s.id),'Связанные заклинания',s.links.map(id=>'14/spells/'+id))
const featEntry=id=>catalog.get('14/feats/'+id)
for(const f of feats14){
  const e=add(1,'feats/'+f.id,f,f.en+(f.source==='PHB'?' · PHB 2014':''),{...f.fields,'Источник':bookNames.get(f.source)})
  e.en=f.en
  if(f.alias)e.searchNames=[f.alias]
  e.increases=f.stats.map(i=>abilities[i])
  e.prerequisite=f.requirement?'С требованиями':'Без требований'
  for(const [label,spells] of Object.entries(f.magic||{}))linkField(e,label,spells.map(id=>'14/spells/'+id))
}
relateVariants(featEntry,feats14.filter(f=>f.requiresFeat).map(f=>[f.requiresFeat,f.id]))
for(const x of gear14){
  const group=x.weapon?'Оружие':x.group.endsWith('_armor')||x.group==='shield'?'Доспехи и щиты':'Снаряжение'
  const fields=fieldsFor([['Цена',x.price!=null?x.price+' ЗМ':''],['Вес',x.weight?x.weight+' фнт.':'—'],
    ['Урон',x.damage&&x.damage+' · '+x.type],['Дистанция',x.range&&x.range+' фт.'],
    ['КЗ',x.base&&(x.group==='shield'?'+2':String(x.base))],['Источник',bookNames.get(x.source||'PHB')]])
  const e=add(2,'gear/'+x.id,x,[group,fields.Цена].filter(Boolean).join(' · '),fields)
  if(x.en)e.en=x.en
  e.group=group
}
const itemKeys=new Map()
for(const x of allMagicItems14){
  const {name,en,kind,attune,rarity,requirement,variants,bookCodes}=x
  const e=add(8,'gear/'+x.id,x,en,{
    'Тип':kind,'Редкость':rarity,'Настройка':requirement||(attune?'Требуется':'Не требуется'),
    'Источник':bookCodes.map((code,i)=>bookNames.get(code)+(i===0&&x.page?' · стр. '+x.page:'')).join(' / '),...variants
  })
  Object.assign(e,{item14:x,en,kind,attune,rarity,rarities:[rarity,...Object.keys(variants||{})]})
  e.related=x.spells.map(id=>'14/spells/'+id)
  if(!itemKeys.has(name))itemKeys.set(name,e.key)
}
function relateVariants(entry,groups){
  for(const [parent,...children] of groups)for(const id of children){
    entry(parent).related.push(entry(id).key)
    entry(id).related.push(entry(parent).key)
  }
}
const itemEntry=id=>catalog.get('14/gear/dmg-'+id)
relateVariants(itemEntry,[[76,9041,9042,9043,9044,9046,9047,9048],[67,7133],[149,199,203],[2223,2226]])
relateVariants(id=>catalog.get('14/gear/'+id),[
  ['dmg-2','item-2112','item-2113'],['dmg-222','item-2969','item-6459'],
  ['dmg-261','item-2377'],['dmg-2225','item-5235'],
  ['item-5259','item-5264','item-5265','item-5266','item-5267','item-5268'],
  ['item-5502','item-5503'],['item-266','item-6736'],['item-267','item-6735'],['item-10778','item-10841']
])
itemEntry(208).searchNames=['Флейта крысолова']
const hillBelt='Пояс силы холмового великана'
itemEntry(199).searchNames=[hillBelt,'Belt of Hill Giant Strength']
itemEntry(199).replicaName=hillBelt
itemKeys.set(hillBelt,itemEntry(199).key)
const bestiary14=[...monsters14,...settingMonsters14,...adventureMonsters14]
const challengeLabel=value=>/^\d/.test(value)?'ПО '+value:value
for(const m of bestiary14){
  const {en,kind,size,challenge,terrain}=m
  const speed=Object.entries(m.speed).map(([label,n])=>label+' '+String(n).replace(/^\d+/,'$& фт.')).join(' · ')
  const e=add(9,'bestiary/'+m.id,m,[en,kind,size,challengeLabel(challenge)].join(' · '),{
    'КЗ':m.ac,'Хиты':m.dice?m.hp+' ('+m.dice+')':String(m.hp),
    ...kind!=='Объект'&&{'Скорость':speed||'0 фт.'},...m.facts,
    ...terrain.length&&{'Местность':terrain.join(', ')}
  },m.attacks.join('\n'))
  Object.assign(e,{monster14:m,en,kind,size,challenge,challengeLabel:challengeLabel(challenge),terrain,movement:Object.keys(m.speed),searchNames:m.aliases})
  for(const [label,ids] of Object.entries(m.magic))linkField(e,label,ids.map(id=>'14/spells/'+id))
  const gear=adventureGear14[m.id]
  if(gear)linkField(e,'Магические предметы',gear.map(id=>'14/gear/'+id))
}
relateVariants(id=>catalog.get('14/bestiary/'+id),[
  ...monsterFamilies14,
  ...adventureFamilies14,
  ['faerie-dragon',...['red','orange','yellow','green','blue','indigo','violet'].map(color=>'faerie-dragon-'+color)],
  ['yuan-ti-malison',...[1,2,3].map(n=>'yuan-ti-malison-type-'+n)],
  ['dracolich','adult-blue-dracolich'],['shadow-dragon-template','young-red-shadow-dragon'],
  ['giant-rat','diseased-giant-rat'],['gray-ooze','psychic-gray-ooze'],['swarm-of-insects','swarm-of-spiders'],
  ['cult-fanatic','redjaw'],['air-elemental','dust-devil'],['giant-boar','giant-hellish-boar']
])
function linkProfiles(entry,ids,backLabel,label='В бестиарии'){
  const keys=ids.map(id=>'14/bestiary/'+id)
  linkField(entry,label,keys)
  for(const key of keys)linkField(catalog.get(key),backLabel,[entry.key])
}
for(const [spell,profile] of [
  ['summon-aberration','3105-aberrant-spirit'],['summon-beast','3140-bestial-spirit'],
  ['summon-celestial','3141-celestial-spirit'],['summon-construct','3142-construct-spirit'],
  ['summon-elemental','3143-elemental-spirit'],['summon-fey','3144-fey-spirit'],
  ['summon-fiend','3145-fiendish-spirit'],['summon-shadowspawn','3146-shadow-spirit'],
  ['summon-undead','3147-undead-spirit'],['tiny-servant','501-tiny-servant'],
  ['summon-draconic-spirit','5037-draconic-spirit'],['spirit-of-death','8401-reaper-spirit']
])linkProfiles(catalog.get('14/spells/'+spell),[profile],'Призывающее заклинание')
linkField(itemEntry(89),'Вариант карты «Рыцарь»',['14/bestiary/13238-deck-defender'])
linkField(itemEntry(89),'Карта «Череп»',['14/bestiary/867-avatar-of-death'])
linkField(itemEntry(222),'Муха из эбенового дерева',['14/bestiary/1102-giant-fly'])
linkField(itemEntry(245),'Носитель штормовой руны',['14/bestiary/12266-storm-giant-tempest-caller'])
linkField(catalog.get('14/bestiary/12122-fire-hellion'),'Возвращение души',['14/spells/wish','14/spells/true-resurrection'])
linkField(catalog.get('14/gear/item-4387'),'Угрозы для руля',[
  '14/bestiary/8844-jammer-leech','14/bestiary/7685-asteroid-spider','14/bestiary/7686-clockwork-horror'
])
for(const [id,label] of [
  ['item-2281','Профиль конструкта'],['item-3606','Формы Аликсиана'],
  ['item-3617','Оружие соперников'],['item-3615','Доспех соперницы'],['item-2529','Профиль конструкта'],
  ['item-301','Носитель маски'],['item-10838','Владелец клинка'],['item-10837','Владелец клинка'],
  ['item-10833','Владелец клинка'],['item-10840','Владелица колоды'],
  ['item-430','Программа модрона'],['item-431','Программа модрона'],
  ['item-3794','Владелец меча'],['item-6328','Исцеление дракона'],['item-6329','Источник жемчуга']
]){
  const keys=Object.entries(adventureGear14).filter(([,items])=>items.includes(id)).map(([slug])=>'14/bestiary/'+slug)
  linkField(catalog.get('14/gear/'+id),label,keys)
}
for(const [id,label,spell] of [
  ['8716-braxat','Защита псионическим щитом','magic-missile'],
  ['8880-starlight-apparition','Изгнание из тела','dispel-evil-and-good'],
  ['9252-flapjack','Нейтрализация кислоты','lesser-restoration'],
  ['9263-agony','Отмена старения','greater-restoration'],
  ['9263-agony','Изгнание из тела','dispel-evil-and-good'],
  ['9268-dagaz','Серебряная нить проекции','astral-projection'],
  ['7685-asteroid-spider','Снятие силков','dispel-magic'],
  ['7686-clockwork-horror','Отключение механизма','dispel-magic'],
  ['7687-eldritch-lich','Изменение облика при возвращении','magic-circle'],
  ['7688-fractine','Магическая фокусировка','scrying'],
  ['7688-fractine','Побег из демиплана','plane-shift'],
  ['7452-bolbara','Эффект зоны бедствия','confusion'],
  ['7447-animated-knife','Подавление магии','antimagic-field'],
  ['7447-animated-knife','Отключение ножа','dispel-magic'],
  ['20456-swarm-of-sreeping-soins','Подавление магии','antimagic-field'],
  ['20456-swarm-of-sreeping-soins','Отключение роя','dispel-magic'],
  ['20482-reflection-guardian','Подавление магии','antimagic-field'],
  ['20482-reflection-guardian','Отключение стража','dispel-magic'],
  ['7897-marisa','Изгнание из тела','dispel-evil-and-good'],
  ['7898-meri','Изгнание из тела','dispel-evil-and-good'],
  ['7890-celeste','Изгнание из тела','dispel-evil-and-good'],
  ['7827-death-embrace','Снятие окаменения','greater-restoration'],
  ['3987-homunculus-servant','Восстановление хитов','mending'],
  ['3988-steel-defender','Восстановление хитов','mending'],
  ['8029-lhammaruntosz','Погода в окрестностях логова','control-weather'],
  ['8031-ebondeath','Снятие старения в течение суток','greater-restoration'],
  ['8031-ebondeath','Изгнание из тела','dispel-evil-and-good'],
  ['17373-east-wind','Эффект клинка','polymorph'],
  ['17374-west-wind','Эффект клинка','flesh-to-stone'],
  ['16067-gloine-nathair-nathair','Снятие окаменения','greater-restoration'],
  ['17380-brain-in-a-jar-noncore','Защита от обнаружения сознания','mind-blank'],
  ['13729-ygorl-lord-of-entropy','Возвращение к жизни после удара косы','wish'],
  ['8520-the-demogorgon','Эффект взора безумия','confusion'],
  ['8521-lynx-creatlach','Маскировка нежити и снаряжения','nystuls-magic-aura'],
  ['13216-necrichor','Противодействие возрождению','hallow'],
  ['13214-factol-skall','Воскрешение жертвы','true-resurrection'],
  ['13214-factol-skall','Другой способ вернуть жертву к жизни','wish'],
  ['10437-xenk-yendar','Эффект очищающего касания','lesser-restoration']
])linkField(catalog.get('14/bestiary/'+id),label,['14/spells/'+spell])
const spellKeys=new Map(spells14.map(s=>[s.en,'14/spells/'+s.id]))
function subclassSpells(entry,job,id){
  const list=fixedSpells[id]?.split('|')
  if(list){
    const levels=['artificer','paladin','ranger'].includes(job)?[3,5,9,13,17]:id==='spores'?[3,5,7,9]:[1,3,5,7,9]
    const count=job==='ranger'?1:2
    const label=job==='warlock'?'Для изучения':job==='sorcerer'||job==='ranger'?'Известны':'Подготовлены'
    levels.forEach((level,i)=>linkField(entry,label+' · '+level+' ур.',list.slice(i*count,(i+1)*count).map(en=>spellKeys.get(en))))
  }
  if(id==='land')for(const [area,spells] of Object.entries(circleSpells))
    linkField(entry,area+' · по два на 3, 5, 7 и 9 ур.',spells.split('|').map(en=>spellKeys.get(en)))
  if(id==='genie'){
    linkField(entry,'Для изучения · все покровители · 1–5-й круги',genieSpells.map(en=>spellKeys.get(en)))
    for(const [patron,spells] of Object.entries(patronSpells))linkField(entry,patron+' · 1–5-й круги',spells.map(en=>spellKeys.get(en)))
    linkField(entry,'Таинственный арканум · 17 ур.',['14/spells/wish'])
  }
  if(id==='divine-soul')for(const [affinity,en] of Object.entries(divineAffinity))linkField(entry,affinity,[spellKeys.get(en)])
}
const dunamancyKeys=spells14.filter(s=>s.source==='EGW').map(s=>'14/spells/'+s.id)
for(const c of classes14){
  const root=add(3,'class/'+c.id,c,'Класс · к'+c.die,{'Спасброски':c.saves.map(i=>abilities[i]).join(', '),'Навыки':c.skillCount+' из списка · '+c.skills.map(skillLabel).join(', '),'Подкласс':c.subLevel+' ур.'})
  root.job=c.name
  root.en=c.id[0].toUpperCase()+c.id.slice(1)
  root.classType='Класс героя'
  root.fields['Название на английском']=root.en
  root.fields['Источник']=bookNames.get(root.bookCode)
  const choices=new Map()
  function addChoice(kind,key,row,level,fields){
    const e=add(7,key,row,kind+' · '+level+' ур.',{...fields,'Источник':bookNames.get(row.source)})
    e.job=c.name
    if(!choices.has(kind))choices.set(kind,[])
    choices.get(kind).push(e.key)
    if(row.source!=='PHB')root.related.push(e.key)
    return e
  }
  if(c.id==='warlock'){
    // XGE and TCE share the original numeric bookmark keys.
    for(const [source,rows] of [['PHB',phbInvocations14],['XGE',xgeInvocations14],['TCE',tceInvocations14]]){
      rows.forEach(([name,brief,level=2,pact,blast],i)=>{
        const key='invocation/'+(source==='PHB'?'phb/'+i:source==='TCE'?xgeInvocations14.length+i:i)
        const e=addChoice('Воззвание колдуна',key,{name,brief,url:c.url,source},level,fieldsFor([['Требование',pact]]))
        if(blast)linkField(e,'Требование · заговор',['14/spells/eldritch-blast'])
      })
    }
  }
  const options=(path,kind,rows,source='TCE',url=c.url)=>rows.forEach(([level,name,brief,fields],i)=>{
    const key=path+'/'+c.id+'/'+(source==='PHB'?'phb/':'')+i
    const e=addChoice(kind,key,{name,brief,url,source},level,fields)
    if(path==='infusion'&&name==='Слуга-гомункул')linkProfiles(e,['3987-homunculus-servant'],'Инфузия')
  })
  const fixedLevel=(level,entries)=>Object.entries(entries).map(([name,brief])=>[level,name,brief])
  if(c.id==='artificer'){
    options('infusion','Инфузия',infusions14)
    const copy=catalog.get('14/infusion/artificer/'+infusions14.findIndex(([,name])=>name==='Копия магического предмета'))
    copy.linkedFields={}
    for(const min of [2,6,10,14]){
      const field='С '+min+' ур.',names=replicas14.filter(([n])=>n===min).map(([,name])=>name)
      copy.fields[field]=names.join(', ')
      copy.linkedFields[field]=names.map(name=>itemKeys.get(name))
    }
  }
  if(tceStyleNames14[c.id]){
    const level=c.id==='fighter'?1:2
    options('style','Боевой стиль',baseStyles14(c.id).map(name=>[level,name,styleNotes[name]]),'PHB')
    options('style','Боевой стиль',tceStyleNames14[c.id].map(name=>[level,name,tceCastingStyles14[name]||tceStyles14[name]]))
  }
  if(c.id==='fighter'){
    options('maneuver','Приём',maneuverRules14.map(({name})=>[3,name,maneuverNotes[name]]),'PHB',c.sub.find(s=>s.id==='battle').url)
    options('maneuver','Приём',fixedLevel(3,tceManeuvers14))
  }
  if(c.id==='monk')options('discipline','Стихийная техника',disciplines,'PHB',c.sub.find(s=>s.id==='elements').url)
  if(c.id==='sorcerer'){
    options('metamagic','Метамагия',fixedLevel(3,phbMetamagic14),'PHB')
    options('metamagic','Метамагия',fixedLevel(3,tceMetamagic14))
  }
  if(c.id==='warlock'){
    const pacts=fixedLevel(3,pactOptions14)
    options('pact','Предмет договора',pacts.filter(([,name])=>name!=='Договор талисмана'),'PHB')
    options('pact','Предмет договора',pacts.filter(([,name])=>name==='Договор талисмана'))
  }
  if(tceFeatures14[c.id])options('optional','По выбору · '+c.name,tceFeatures14[c.id])
  for(const [index,branch] of [c,...c.sub].entries()){
    const id=c.id+'/'+index
    const url=branch.url||c.url
    const parent=index?add(6,'sub/'+id,{...branch,url},c.name+' · '+c.subLevel+' ур.'):root
    if(index){
      parent.job=c.name
      root.related.push(parent.key)
      subclassSpells(parent,c.id,branch.id)
    }
    if(branch.en){
      parent.en=branch.en
      parent.fields['Название на английском']=branch.en
      parent.fields['Источник']=bookNames.get(branch.source)
    }
    if(branch.dunamancy){
      parent.searchNames=[branch.id==='chronurgy'?'Хронургия':'Гравитургия']
      linkField(parent,'Дюнамантия · для изучения',dunamancyKeys)
    }
    if(branch.id==='battlerager'){
      const armor=catalog.get('14/gear/spiked-armor')
      linkField(parent,'Снаряжение',[armor.key])
      armor.related.push(parent.key)
    }
    branch.features.forEach(([level,name,brief],i)=>{
      const feature=add(7,'feature/'+id+'/'+i,{name,brief,url,source:branch.source},branch.name+' · '+level+' ур.')
      feature.job=c.name
      const kind=branch.id==='battle'&&i===0?'Приём':branch.id==='elements'&&i===0?'Стихийная техника':
        name==='Таинственные воззвания'?'Воззвание колдуна':name
      if(choices.has(kind))linkField(feature,'Варианты',choices.get(kind))
      if(i===0&&branch.spells){
        const levels=c.id==='paladin'?[3,5,9,13,17]:[1,3,5,7,9]
        levels.forEach((n,j)=>linkField(feature,c.name+' · '+n+' ур.',branch.spells.slice(2*j,2*j+2).map(en=>spellKeys.get(en))))
      }
      if(i===0&&branch.phases)for(const [phase,list] of Object.entries(branch.phases))
        linkField(feature,phase+' · уровни чародея 1, 3, 5, 7, 9',list.map(en=>spellKeys.get(en)))
      if(branch.tales&&name==='Истории с того света')
        branch.tales.forEach((tale,j)=>{feature.fields['Бросок '+(j+1)]=tale})
      if(branch.id==='spirits'&&i===0)linkField(feature,'Заговор',['14/spells/guidance'])
      if(branch.id==='lunar-sorcery'&&i===1)linkField(feature,'Заговор',['14/spells/sacred-flame'])
      if(branch.id==='giant'&&i===0)linkField(feature,'Заговор на выбор',['14/spells/druidcraft','14/spells/thaumaturgy'])
      if(branch.id==='drakewarden'&&i===0)linkField(feature,'Заговор',['14/spells/thaumaturgy'])
      if(branch.id==='drakewarden'&&name==='Параметры дрейка')
        linkField(feature,'В бестиарии',['4842','14130','14131'].map(n=>'14/bestiary/'+n+'-drake-companion'))
      if(branch.id==='beast'&&name==='Спутник следопыта')
        linkProfiles(feature,['4311-beast-of-the-land','4312-beast-of-the-sea','4313-beast-of-the-sky'],'Заменяет умение','Вариант Таши · первобытный спутник')
      if(branch.id==='creation'&&name==='Танцующий предмет')linkProfiles(feature,['3989-dancing-item'],'Умение барда')
      if(branch.id==='wildfire'&&name==='Дух дикого огня')linkProfiles(feature,['4235-wildfire-spirit'],'Умение друида')
      if(branch.id==='battle-smith'&&name==='Стальной защитник')linkProfiles(feature,['3988-steel-defender'],'Умение изобретателя')
      if(branch.id==='shadow-magic'&&name==='Гончая дурного знамения')linkProfiles(feature,['2017-hound-of-ill-omen'],'Умение чародея')
      if(branch.id==='death'&&name==='Жнец')linkField(feature,'Заговор на выбор',
        spells14.filter(s=>!s.level&&s.school==='Некромантия'&&s.classes.length).map(s=>'14/spells/'+s.id))
      if(branch.id==='arcana'&&level===2)linkField(feature,'Связанное заклинание',['14/spells/banishment'])
      if(branch.id==='undying'&&i>0&&level<=6)linkField(feature,'Заговор',['14/spells/spare-the-dying'])
      parent.related.push(feature.key)
    })
    if(branch.id==='totem')for(const [level,key,label,options] of scagTotems14){
      const keys=Object.entries(options).map(([animal,brief])=>{
        const e=add(7,'totem/'+key+'/'+(animal==='Лось'?'elk':'tiger'),{name:label+' · '+animal,brief,source:'SCAG',url:c.url+'#primal.totem-warrior'},
          branch.name+' · '+level+' ур.')
        e.job=c.name
        return e.key
      })
      const base=parent.related.map(k=>catalog.get(k)).find(e=>e.name===label)
      linkField(base,'Варианты из SCAG',keys)
      linkField(parent,'SCAG · '+level+' ур.',keys)
    }
  }
}
const starterProfiles={
  warrior:['8017-warrior','8023-warrior'],
  spellcaster:['8022-spellcaster-mage','8014-spellcaster-healer','8027-spellcaster-mage','8025-spellcaster-healer'],
  expert:['8016-expert','8024-expert']
}
for(const role of sidekicks14){
  const e=add(3,'sidekick/'+role.id,role,'Напарник · '+role.en+' · 1–20 ур.',{
    ...role.fields,'Источник':bookNames.get(role.source)
  },role.full)
  e.en=role.en
  e.classType='Напарник'
  linkProfiles(e,starterProfiles[role.id],'Правила напарника из Таши','Готовые напарники из базового набора')
}
const traitLines=entry=>(entry.traits||[]).map(([name,brief])=>name+'. '+brief)
function raceBonuses(r){
  if(r.flexible||r.source==='MPMM')return '+2 и +1 или три раза по +1 к разным характеристикам'
  if(r.increase)return '+'+r.increase+' к одной характеристике на выбор'
  const bonuses=[]
  for(const i of new Set(r.stats))bonuses.push(abilities[i]+' +'+r.stats.filter(n=>n===i).length)
  if(r.choices===2&&!bonuses.length)return '+1 к двум разным характеристикам на выбор'
  if(r.choices)bonuses.push(r.choices===2?'+1 к двум другим характеристикам на выбор':'+1 к другой характеристике на выбор')
  return bonuses.join(', ')
}
function raceSpeed(r,parentSpeed){
  const modes=r.speed?[(parentSpeed?'скорость ':'')+r.speed+' фт.']:[]
  for(const [key,label] of [['fly','полёт'],['swim','плавание'],['climb','лазание']])
    if(r[key])modes.push(label+' '+(r[key]===true?r.speed||parentSpeed:r[key])+' фт.')
  return modes.join(' · ')
}
function raceLanguages(r){
  const fixed=(r.fixedLanguages||['Общий',...r.language?[r.language]:[]]).join(', ')
  if(r.languageOptions)return fixed+' и один из двух на выбор — '+r.languageOptions.join(' или ')
  return fixed+(r.languages===2?' и ещё два по выбору':r.languages?' и ещё один по выбору':'')
}
for(const r of races14){
  const baseOptions=r.sub.filter(s=>!s.source&&s.brief)
  const fields=fieldsFor([
    ['Тип существа',r.type||(r.fey?'Фея':'Гуманоид')],
    ['Размер',r.flexibleSize||r.id==='custom-lineage'?'Средний или Маленький':r.id==='verdan'?'Маленький, с 5-го уровня Средний':r.size],
    ['Скорость',raceSpeed(r)],['Тёмное зрение',r.dark&&r.dark+' фт.'],
    ['Выборочная особенность',r.id==='custom-lineage'&&'Тёмное зрение 60 фт. или владение одним навыком на выбор'],
    ['Характеристики',raceBonuses(r)||(r.id==='human'?'Зависят от варианта':'Зависят от подрасы')],['Языки',raceLanguages(r)],
    ...baseOptions.map(s=>[s.name,[raceBonuses(s),raceSpeed(s,r.speed),
      s.dark&&'тёмное зрение '+s.dark+' фт.',s.languages&&'ещё один язык на выбор'].filter(Boolean).join(' · ')]),
    ['Источник',bookNames.get(r.source)]
  ])
  const full=[...traitLines(r),...baseOptions.flatMap(o=>[o.name+' — '+o.brief,...traitLines(o)])].join('\n')
  const e=add(4,'race/'+r.id,r,r.en+(r.source==='PHB'?' · PHB 2014':''),fields,full)
  e.en=r.en
  e.searchNames=baseOptions.flatMap(s=>[s.name,s.en])
  e.raceName=r.name
  e.raceId=r.id
  e.raceType='Раса или происхождение'
}
for(const [race,label,spells] of [
  ['elf','Магия дроу',['dancing-lights','faerie-fire','darkness']],
  ['gnome','Заговор лесного гнома',['minor-illusion']],
  ['tiefling','Адское наследие',['thaumaturgy','hellish-rebuke','darkness']]
])linkField(catalog.get('14/race/'+race),label,spells.map(id=>'14/spells/'+id))
for(const r of races14){
  const parent=catalog.get('14/race/'+r.id),keys=[]
  for(const [line,sub] of r.sub.entries()){
    if(!sub.source)continue
    const base=raceBase14(r,sub)
    const data={...base,...sub,stats:[...base.stats||[],...sub.stats||[]]}
    const key=lineageKey14(r,sub)
    const name=r.id==='tiefling'||r.id==='half-elf'||sub.spells?r.name+' · '+sub.name:sub.name
    const details=fieldsFor([
      ['Характеристики',sub.feralChoice?'Интеллект +1, Харизма или Ловкость +2':raceBonuses(data)],
      ['Размер',data.size],['Скорость',raceSpeed(data)],['Тёмное зрение',data.dark&&data.dark+' фт.'],
      ['Языки',raceLanguages(data)],['Источник',bookNames.get(sub.source)]
    ])
    const full=[raceIntro14(r,sub),...traitLines(sub),sub.spells&&
      'Заклинания метки. Если у вас есть умение «Использование заклинаний» или «Магия договора», добавьте эти заклинания к списку каждого своего класса заклинателя. Выучите или подготовьте их по правилам класса.'].filter(Boolean).join('\n')
    const e=add(4,'race/'+r.id+'/'+sub.id,{...sub,name,url:lineageUrl14(r,sub)},sub.en,details,full)
    Object.assign(e,{raceId:r.id,raceName:r.name,raceType:'Разновидность',line,en:sub.en,searchNames:[sub.name,r.name+' '+sub.name]})
    linkField(e,'Основная раса',[parent.key])
    if(sub.innate?.length)linkField(e,'Врождённая магия',sub.innate.map(([,id])=>'14/spells/'+id))
    if(sub.spells)linkField(e,'Заклинания метки',sub.spells.map(id=>'14/spells/'+id))
    const other=catalog.get('14/race/'+sub.id)
    if(other?.bookCode==='MPMM'){
      linkField(e,'Версия MPMM',[other.key])
      linkField(other,'Версия '+sub.source,[key])
    }
    keys.push(key)
  }
  if(keys.length)linkField(parent,'Разновидности из других книг',keys)
}
for(const r of races14){
  const versions=r.id==='gith'?r.sub.map(s=>s.id):r.legacyOf?[r.legacyOf]:[]
  if(!versions.length)continue
  const key='14/race/'+r.id,mpmm=versions.map(id=>'14/race/'+id)
  linkField(catalog.get(key),'Версия MPMM',mpmm)
  for(const id of mpmm)linkField(catalog.get(id),'Версия '+r.source,[key])
}
const bgEntry=id=>catalog.get('14/bg/'+id)
const alternatives=items=>items.map(v=>Array.isArray(v)?v.join(' или '):v).join(', ')
for(const b of backgrounds14){
  const skills=b.skills.map(skillLabel)
  if(b.skillOptions)skills.push((2-b.skills.length)+' на выбор из списка · '+b.skillOptions.map(skillLabel).join(', '))
  const language=b.language||b.languageOptions?.join(' или ')
  const languages=language?language+(b.languages>1?' и ещё один на выбор':''):b.languages?b.languages+' на выбор':''
  const cover=b.id==='dimir-operative'
  const e=add(5,'bg/'+b.id,b,b.en||'Предыстория',fieldsFor([
    ['Умение',b.feature],['Навыки',skills.join(', ')],['Инструменты',alternatives(b.tools)],['Языки',languages],
    ['Снаряжение',alternatives(b.gear)+(cover?' и комплект гильдии прикрытия':'')],
    ['Деньги',cover?'По гильдии прикрытия':b.gold+' ЗМ'],['Источник',bookNames.get(b.source)],
    ['Условия',b.base&&'Городское умение действует во Вратах Балдура. За их пределами решение принимает мастер.'],
    ['Вариант',b.variant&&b.variant.name+' · '+b.variant.brief]
  ]))
  e.bgType='Предыстория'
  e.en=b.en
  if(b.bonusFeats){
    const entries=b.bonusFeats.map(featEntry)
    linkField(e,entries.length>1?'Одна черта на выбор':'Бонусная черта',entries.map(f=>f.key))
    for(const f of entries)f.related.push(e.key)
  }
  if(b.base)relateVariants(bgEntry,[[b.base,b.id]])
  if(b.variant?.url){
    const pirate=add(5,'bg/pirate',b.variant,'Pirate · вариант моряка',{...e.fields,'Основная предыстория':b.name})
    delete pirate.fields.Вариант
    pirate.en='Pirate'
    pirate.bgType='Вариант'
    relateVariants(bgEntry,[[b.id,'pirate']])
  }else if(b.variant)e.searchNames=[b.variant.name]
  if(b.id==='house-agent')for(const [house,tools] of Object.entries(houseTools14))e.fields[house]=tools.join(', ')
  if(b.id==='planar-philosopher')for(const [faction,skill] of Object.entries(sigilSkills14))e.fields[faction]=skillLabel(skill)
  if(b.spells){
    e.fields['Расширенный список']='При наличии «Использования заклинаний» или «Магии договора» эти заклинания добавляются в списки ваших классов. Изучение и подготовка идут по обычным правилам.'
    const byLevel={}
    for(const id of b.spells){
      const spell=catalog.get('14/spells/'+id)
      const label=spell.spell.level?spell.spell.level+' ур.':'Заговоры'
      byLevel[label]??=[]
      byLevel[label].push(spell.key)
      if(!spell.spell.classes.length)spell.related.push(e.key)
    }
    for(const [label,keys] of Object.entries(byLevel))linkField(e,label,keys)
  }
}
for(const a of adaptations14){
  const e=add(5,'bg/'+a.id,a,'Адаптация · '+a.en,{'Источник':bookNames.get(a.source),...a.fields})
  e.bgType='Адаптация'
  e.en=a.en
  e.searchNames=['Адаптация предысторий '+a.source]
  relateVariants(bgEntry,[[a.id,...a.backgrounds]])
}
function linkBestiary(entry,label,ids){
  for(const id of ids){
    const creature=catalog.get('14/bestiary/'+id)
    entry.related.push(creature.key)
    linkField(creature,label,[entry.key])
  }
}
for(const [background,leader] of [
  ['azorius-functionary','17321-isperia'],['boros-legionnaire','17292-aurelia'],
  ['dimir-operative','17322-lazav'],['golgari-agent','17323-jarad-vod-savo'],
  ['gruul-anarch','17296-borborygmos'],['izzet-engineer','8150-niv-mizzet'],
  ['orzhov-representative','17324-obzedat-ghost'],['rakdos-cultist','17294-rakdos'],
  ['selesnya-initiate','17293-trostani'],['simic-scientist','942-zegana']
])linkBestiary(bgEntry(background),'Предыстория гильдии',[leader])
linkBestiary(bgEntry('planar-philosopher'),'Предыстория Сигила',
  adventureMonsters14.filter(m=>m.source==='PAM'&&m.facts['Фракция Сигила']).map(m=>m.id))
for(const [feat,giant,scion] of [
  ['vigor-of-the-hill-giant','12173-hill-giant-avalancher','12283-scion-of-grolantor'],
  ['keenness-of-the-stone-giant','12263-stone-giant-rockspeaker','12287-scion-of-skoraeus'],
  ['fury-of-the-frost-giant','12130-frost-giant-ice-shaper','12297-scion-of-thrym'],
  ['embar-of-the-fire-giant','11832-fire-giant-forgecaller','12294-scion-of-surtur'],
  ['guile-of-the-cloud-giant','12066-cloud-giant-destiny-gambler','12285-scion-of-memnor'],
  ['soul-of-the-storm-giant','12266-storm-giant-tempest-caller','12290-scion-of-stronmaus']
])linkBestiary(featEntry(feat),'Связанная черта',[giant,scion])
for(const [race,...profiles] of [
  ['firbolg','12115-firbolg-primeval-warden','11831-firbolg-wanderer'],
  ['goliath','12171-goliath-giant-kin'],
  ['simic-hybrid','17278-hybrid-brute','17277-hybrid-flier','17279-hybrid-poisoner','17281-hybrid-spy','17280-hybrid-shocker'],
  ['astral-elf','8702-astral-elf-aristocrat','8703-astral-elf-commander','8704-astral-elf-honor-guard',
    '8705-astral-elf-star-priest','8706-astral-elf-warrior','9269-andavier','9267-prince-xeleth','9264-princess-xedalli'],
  ['autognome','8707-autognome'],
  ['giff','8835-giff-shipmate','8836-giff-shock-trooper','8837-giff-warlord','9255-commodore-krux','9265-warwyck-blastimoff'],
  ['hadozee','8841-hadozee-explorer','8842-hadozee-shipmate','8843-hadozee-warrior','9257-flinch'],
  ['plasmoid','8854-plasmoid-boss','8855-plasmoid-explorer','8856-plasmoid-warrior'],
  ['thri-kreen','8881-thri-kreen-gladiator','8882-thri-kreen-hunter','8883-thri-kreen-mystic']
])linkBestiary(catalog.get('14/race/'+race),'Игровая раса',profiles)
for(const [college,founder,mascot] of [
  ['lorehold','8347-velomachus-lorehold','5414-spirit-statue-mascot'],
  ['prismari','8062-galazeth-prismari','5409-art-elemental-mascot'],
  ['quandrix','8329-tanazir-quandrix','5410-fractal-mascot'],
  ['silverquill','8341-shadrix-silverquill','5411-inkling-mascot'],
  ['witherbloom','8056-beledros-witherbloom','5412-pest-mascot']
]){
  linkBestiary(bgEntry(college+'-student'),'Предыстория факультета',[founder,mascot])
  linkBestiary(featEntry('strixhaven-mascot'),'Черта призыва',[mascot])
}
const challengeValue=value=>value.startsWith('1/')?1/Number(value.slice(2)):Number(value)
const challenges=[...new Set(bestiary14.map(m=>m.challenge))].filter(c=>/^\d/.test(c))
challenges.sort((a,b)=>challengeValue(a)-challengeValue(b))
challenges.push('По уровню','Без ПО')
const filters={
  0:[['level','Все уровни',Array.from({length:10},(_,i)=>[i,i?i+' ур.':'Заговоры'])],
    ['job','Все классы',classes14.filter(c=>spells14.some(s=>s.classes.includes(c.id))).map(c=>c.name)],
    ['school','Все школы',[...new Set(spells14.map(s=>s.school))].sort()],['ritual','Любое сотворение',[[true,'Ритуал']]],bookFilter(0)],
  1:[bookFilter(1),['increases','Характеристика +1',abilities],['prerequisite','Любые требования',['С требованиями','Без требований']]],
  2:[['group','Все категории',['Оружие','Доспехи и щиты','Снаряжение']],bookFilter(2)],
  3:[bookFilter(3),['classType','Все статьи',['Класс героя','Напарник']]],4:[bookFilter(4),['raceType','Все статьи',['Раса или происхождение','Разновидность']]],
  5:[bookFilter(5),['bgType','Все статьи',['Предыстория','Вариант','Адаптация']]],
  6:[jobFilter,bookFilter(6)],7:[jobFilter,bookFilter(7)],
  8:[['kind','Все типы',itemKinds14],['rarities','Любая редкость',rarities14],
    ['attune','Любая настройка',[[true,'С настройкой'],[false,'Без настройки']]],bookFilter(8)],
  9:[['kind','Все типы',monsterKinds14],['challenge','Любой ПО',challenges.map(c=>[c,challengeLabel(c)])],
    ['size','Все размеры',['Крошечный','Маленький','Средний','Большой','Огромный','Громадный',
      'Маленький или средний','Средний рой крошечных','Большой рой крошечных','Большой рой маленьких','Большой рой средних']],
    ['terrain','Местность',[...new Set(bestiary14.flatMap(m=>m.terrain))].sort()],
    ['movement','Передвижение',['Ходьба','Полёт','Плавание','Лазание','Копание']],bookFilter(9)]
}
const sectionCounts=sections.map((_,i)=>[...catalog.values()].filter(e=>e.type===i).length)
export const guide14={book:catalog,sections,sectionOrder,sectionCounts,filters}
