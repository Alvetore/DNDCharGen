import {dlcMoves} from './red-martial-dlc.js'

export const baseMartialForms=['Айкидо','Каратэ','Дзюдо','Тхэквондо']
export const martialForms=[...baseMartialForms,...Object.keys(dlcMoves)]
export const legacyMartial='Боевые искусства'
export const martialSkills=martialForms.map(form=>legacyMartial+' ('+form+')')
export const dlcGroup='Киберкулаки ярости'
export const dlcStyles=new Map(Object.keys(dlcMoves).map(form=>[legacyMartial+' ('+form+')',form]))

// [навык, ХАР, обязательный уровень, стоимость уровня]
export const groups={
  'Восприятие':[
    ['Восприятие','ИНТ',2],['Выслеживание','ИНТ'],['Концентрация','ВОЛЯ',2],
    ['Скрытие/обнаружение объекта','ИНТ'],['Чтение по губам','ИНТ']],
  'Физические навыки':[
    ['Акробатика','ЛВК'],['Атлетика','ЛВК',2],['Выносливость','ВОЛЯ'],
    ['Сопротивление пыткам/наркотикам','ВОЛЯ'],['Скрытность','ЛВК',2],['Танец','ЛВК']],
  'Управление':[
    ['Верховая езда','РЕФ'],['Вождение','РЕФ'],['Пилотирование','РЕФ',0,2],['Судовождение','РЕФ']],
  'Образование':[
    ['Азартные игры','ИНТ'],['Бизнес','ИНТ'],['Бухгалтерия','ИНТ'],['Бюрократия','ИНТ'],
    ['Выживание в дикой местности','ИНТ'],['Дедукция','ИНТ'],['Знание района (твой дом)','ИНТ',2],
    ['Композиция','ИНТ'],['Криминология','ИНТ'],['Криптография','ИНТ'],['Наука','ИНТ'],
    ['Образование','ИНТ',2],['Обращение с животными','ИНТ'],['Поиск информации','ИНТ'],
    ['Тактика','ИНТ'],['Язык (уличный сленг)','ИНТ',2],['Язык (культурные корни)','ИНТ',4]],
  'Рукопашный бой':[
    ...martialSkills.slice(0,baseMartialForms.length).map(name=>[name,'ЛВК',0,2]),['Драка','ЛВК',2],['Уклонение','ЛВК',2],['Холодное оружие','ЛВК']],
  [dlcGroup]:[...dlcStyles.keys()].map(name=>[name,'ЛВК',0,2]),
  'Творческие навыки':[['Актёрское мастерство','КРУТ'],['Игра на инструменте','ТЕХ']],
  'Бой на дистанции':[
    ['Автоогонь','РЕФ',0,2],['Длинноствольное оружие','РЕФ'],['Короткоствольное оружие','РЕФ'],
    ['Луки и арбалеты','РЕФ'],['Тяжёлое оружие','РЕФ',0,2]],
  'Социальные навыки':[
    ['Взяточничество','КРУТ'],['Гардероб и стиль','КРУТ'],['Допрос','КРУТ'],['Общение','ЭМП',2],
    ['Опыт на улицах','КРУТ'],['Проницательность','ЭМП',2],['Торговля','КРУТ'],
    ['Убеждение','КРУТ',2],['Уход за собой','КРУТ']],
  'Технические навыки':[
    ['Авиатехника','ТЕХ'],['Автомеханика','ТЕХ'],['Взлом замков','ТЕХ'],['Взрывотехника','ТЕХ',0,2],
    ['Живопись/рисование/скульптура','ТЕХ'],['Карманная кража','ТЕХ'],['Кибертехника','ТЕХ'],
    ['Оружейная техника','ТЕХ'],['Основы техники','ТЕХ'],['Парамедицина','ТЕХ',0,2],
    ['Первая помощь','ТЕХ',2],['Судоремонт','ТЕХ'],['Фальсификация','ТЕХ'],
    ['Фотография/видео','ТЕХ'],['Электроника/безопасность','ТЕХ',0,2]]
}
// Прежний общий навык остаётся в данных до явного выбора формы игроком.
export const skills=[...Object.values(groups).flat(),[legacyMartial,'ЛВК',0,2]]

// Стр. 83, 90. Первый выбор уточняет уже существующий навык. Для следующих
// используем стабильные ключи, чтобы переименование не меняло журнал и уровни.
export const skillTypes={
  science:{title:'Наука',stat:'ИНТ',first:'Наука'},
  music:{title:'Игра на инструменте',stat:'ТЕХ',first:'Игра на инструменте'},
  area:{title:'Знание района',stat:'ИНТ',first:'Знание района (твой дом)'},
  language:{title:'Язык',stat:'ИНТ'}
}
const firstKeys=new Map(Object.entries(skillTypes).filter(([,v])=>v.first).map(([id,v])=>[v.first,id]))
export function skillType(key){
  if(typeof key!=='string')return
  const [type,n]=key.split('.')
  if(Object.hasOwn(skillTypes,type)&&key===type+'.'+n&&/^[1-9]\d{0,3}$/.test(n))return type
  return firstKeys.get(key)
}
export const extraSkill=key=>!!skillType(key)&&!firstKeys.has(key)
const normalize=s=>s.trim().replace(/\s+/g,' ').toLowerCase().replaceAll('ё','е')
export function knownLanguage(names,language){
  return !!language&&Object.entries(names||{}).some(([key,value])=>skillType(key)==='language'&&normalize(value)===normalize(language))
}
export function skillLabel(h,key,language){
  if(key==='Язык (культурные корни)'&&language)return 'Язык ('+language+')'
  const name=h.skillNames[key]
  if(!name)return dlcStyles.get(key)||key
  return skillTypes[skillType(key)].title+' ('+name+(key===skillTypes.area.first?', дом':'')+')'
}
export function skillGroups(h){
  const added=Object.keys(h.skillNames).filter(extraSkill)
  if(!added.length)return groups
  const extra=added.map(key=>[key,skillTypes[skillType(key)].stat])
  return {...groups,'Специализации':extra}
}
export function readSkillNames(raw={},language){
  const invalid=()=>{throw Error('Некорректная специализация навыка Cyberpunk RED.')}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid()
  const names={},seen=new Set(['language:уличный сленг','language:культурные корни','area:твой дом'])
  if(language)seen.add('language:'+normalize(language))
  for(const [key,name] of Object.entries(raw)){
    const type=skillType(key)
    if(!type||typeof name!=='string'||!name.trim()||name.length>60||/[\u0000-\u001f]/.test(name))invalid()
    const id=type+':'+normalize(name)
    if(seen.has(id))invalid()
    seen.add(id)
    names[key]=name.trim()
  }
  return names
}
export function nextSkillKey(h,type){
  const first=skillTypes[type].first
  if(first&&!h.skillNames[first])return first
  let n=1
  while(Object.hasOwn(h.skills,type+'.'+n))n++
  return type+'.'+n
}
export function nameSkill(h,id,name,language){
  if(typeof id!=='string'||!Object.hasOwn(skillTypes,id)&&!Object.hasOwn(h.skillNames,id))return 'Выберите навык.'
  const key=Object.hasOwn(skillTypes,id)?nextSkillKey(h,id):id
  try{
    h.skillNames=readSkillNames({...h.skillNames,[key]:name},language)
  }catch{return 'Введите уникальное название до 60 символов. Родной язык и уличный сленг уже учтены.'}
  h.skills[key]??=0
  return ''
}
export function removeSkillName(h,key){
  if(typeof key!=='string'||!Object.hasOwn(h.skillNames,key))return 'Выберите специализацию.'
  if(extraSkill(key)){
    if(h.skills[key]||h.advancement.some(row=>row.kind==='skill'&&row.key===key))
      return 'Сначала отмените покупки в развитии и уберите стартовые уровни.'
    delete h.skills[key]
  }
  delete h.skillNames[key]
  return ''
}
