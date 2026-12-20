import {roleRank,roleRanks} from './red-role-tables.js'
import {martialSkills} from './red-skills.js'

// Значение в листе — уровень эффекта. Для Соло один уровень может стоить несколько очков.
export const specialties={
  solo:{
    deflection:['Отражение повреждений',2,'−1 к первому полученному урону за раунд'],
    recovery:['Восстановление после осечки',4,'При атаке единица не отнимает ещё 1к10',1],
    initiative:['Рефлекторная инициатива',1,'+1 к инициативе'],
    precision:['Точная атака',3,'+1 ко всем атакам'],
    weakness:['Выявление слабости',1,'+1 к урону первого попадания за раунд до вычета ОС'],
    threat:['Обнаружение угроз',1,'+1 к Восприятию']
  },
  tech:{
    field:['Полевая работа',1,'+1 к семи техническим навыкам вне других специализаций'],
    upgrade:['Модификация',1,'Улучшить существующий предмет'],
    fabrication:['Изготовление',1,'Собрать предмет по чертежам'],
    invention:['Изобретение',1,'Разработать чертёж предмета или модификации']
  },
  medtech:{
    surgery:['Хирургия',1,'+2 к навыку Хирургия',5],
    pharma:['Фармацевтика',1,'+1 к медицинским технологиям и один препарат',5],
    cryo:['Эксплуатация криосистем',1,'+1 к медицинским технологиям и доступ к оборудованию',5]
  }
}
export const drugs={
  antibiotics:'Антибиотики',detox:'Быстрый детоксикатор',surge:'Всплеск',speedheal:'Спидхил',stim:'Стим',
  sedative:'Седатив',veritas:'Веритас'
}
export const medicineLevel=a=>(a.pharma||0)+(a.cryo||0)
export const vehicleSkills=['Вождение','Пилотирование','Судовождение','Авиатехника','Автомеханика','Судоремонт']
export const techSkills=['Основы техники','Кибертехника','Электроника/безопасность','Оружейная техника',...vehicleSkills.slice(3)]
export const netSkills=['Бэкдор','Вирус','Идентификация','Контроль','Плащ','Подкат','Разряд','Сканер','Следопыт']
const melee=['Драка',...martialSkills,'Холодное оружие']
export const attackSkills=[...melee,'Короткоствольное оружие','Длинноствольное оружие','Луки и арбалеты','Тяжёлое оружие','Автоогонь']

function limit(role,key,rank){
  return Math.min(specialties[role][key][3]??rank,rank)
}
// При смене роли или уменьшении ранга оставляем выборы игрока, но временно
// отключаем эффекты недопустимой раскладки только для этой роли.
function trainingFor(h,role,rank){
  const values=h.training[role]||{},limits={}
  const budget=role==='tech'?rank*2:specialties[role]?rank:0
  let spent=0,over=false
  for(const [key,[,price]] of Object.entries(specialties[role]||{})){
    const value=values[key]||0
    limits[key]=limit(role,key,rank)
    spent+=price*value
    if(value>limits[key])over=true
  }
  over||=spent>budget
  const active=over?{}:values,bonuses={}
  if(active.threat)bonuses['Восприятие']=active.threat
  if(active.field)for(const name of techSkills)bonuses[name]=active.field
  if(role==='nomad')for(const name of vehicleSkills)bonuses[name]=rank
  return {values,active,limits,budget,spent,over,bonuses}
}
export function roleTraining(h,ranks=roleRanks(h)){
  const byRole={},active={},bonuses={}
  for(const [role,rank] of Object.entries(ranks)){
    const t=byRole[role]=trainingFor(h,role,rank)
    Object.assign(active,t.active)
    for(const [name,n] of Object.entries(t.bonuses))bonuses[name]=(bonuses[name]||0)+n
  }
  return {...byRole[h.role],byRole,active,bonuses}
}
export function changeTraining(h,key,delta){
  const role=Object.keys(specialties).find(id=>Object.hasOwn(specialties[id],key))
  if(!role||!roleRank(h,role)||![-1,1].includes(delta))return 'Неизвестная специализация.'
  const spec=specialties[role],t=trainingFor(h,role,roleRank(h,role)),n=(t.values[key]||0)+delta
  if(n<0||delta>0&&(t.over||n>t.limits[key]||t.spent+spec[key][1]>t.budget))return 'Проверьте ранг и свободные очки.'
  if(key==='pharma'&&n<h.recipes.length)return 'Сначала снимите выбор препарата.'
  const next={...t.values}
  if(n)next[key]=n
  else delete next[key]
  if(Object.keys(next).length)h.training[role]=next
  else delete h.training[role]
  return ''
}
export function toggleDrug(h,key){
  if(!roleRank(h,'medtech')||!Object.hasOwn(drugs,key))return 'Неизвестный препарат.'
  if(h.recipes.includes(key))h.recipes=h.recipes.filter(k=>k!==key)
  else if(h.recipes.length<(roleTraining(h).active.pharma||0))h.recipes.push(key)
  else return 'Нужен свободный уровень фармацевтики.'
  return ''
}
export function readTraining(h,file){
  const invalid=()=>{throw Error('Некорректные ролевые способности Cyberpunk RED.')}
  const record=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  if(file.training!==undefined){
    if(!record(file.training))invalid()
    for(const [role,points] of Object.entries(file.training)){
      if(!Object.hasOwn(specialties,role)||!record(points))invalid()
      for(const [key,n] of Object.entries(points)){
        if(!Object.hasOwn(specialties[role],key)||!Number.isInteger(n)||n<1||n>limit(role,key,10))invalid()
        h.training[role]||={}
        h.training[role][key]=n
      }
      if(trainingFor(h,role,10).over)invalid()
    }
  }
  if(file.recipes!==undefined){
    const list=file.recipes
    if(!Array.isArray(list)||list.length>(h.training.medtech?.pharma||0)||new Set(list).size!==list.length||
       list.some(k=>typeof k!=='string'||!Object.hasOwn(drugs,k)))invalid()
    h.recipes=[...list]
  }
  if(file.netSpent!==undefined){
    if(!Number.isInteger(file.netSpent)||file.netSpent<0||file.netSpent>7)invalid()
    h.netSpent=file.netSpent
  }
}

// Специализации Техника заменяют бонус полевой работы, а не складываются с ним.
export function roleCheck(h,d,key,option,toolkit=false){
  const {ranks}=d,a=d.training.active
  if(ranks.rockerboy&&key==='fans'&&[8,10,12].includes(+option))
    return {title:'Харизматическое влияние',base:ranks.rockerboy,dc:+option}
  if(ranks.tech&&Object.hasOwn(specialties.tech,key)&&a[key]&&techSkills.includes(option))
    return {title:specialties.tech[key][0]+' · '+option,base:d.bases[option]-(a.field||0)+a[key]+(toolkit&&h.kit.masterMechanic?4:0)}
  if(ranks.medtech){
    const medicine=medicineLevel(a)
    if(a.surgery&&(key==='surgery'||key==='surgerySedated')){
      const sedated=key==='surgerySedated'
      return {title:sedated?'Хирургия · Седатив':'Хирургия',base:d.effective.ТЕХ+2*a.surgery+(d.gear.count.microWaldo?1:0)+(sedated?2:0)}
    }
    if(key==='medicine'&&medicine)return {title:'Медицинские технологии',base:d.effective.ТЕХ+medicine}
    if(key==='synthesis'&&a.pharma&&h.recipes.includes(option))
      return {title:'Синтез · '+drugs[option],base:d.effective.ТЕХ+medicine,dc:13,success:'Доз изготовлено · '+medicine}
  }
  if(ranks.fixer&&key==='deal')return {title:'Торг · Деловая хватка',base:d.bases['Торговля']+ranks.fixer}
  if(ranks.netrunner&&key==='interface'&&netSkills.includes(option))return {title:'Интерфейс · '+option,base:ranks.netrunner}
  if(ranks.solo&&key==='attack'&&attackSkills.includes(option)&&(!martialSkills.includes(option)||d.levels[option]))
    return {title:'Атака · '+option,base:attackBase(d,option),attack:true}
  if(ranks.media&&key==='rumor'&&['Поиск информации','Общение','Допрос'].includes(option))
    return {title:'Поиск слухов · '+option,base:d.bases[option],rumor:true}
}
export function attackBase(d,name,weapon){
  const injury=melee.includes(name)?d.trauma.melee:d.trauma.ranged
  return d.bases[name]+(weapon?.bonus||0)+(d.training.active.precision||0)-injury
}
export function initiative(d,boost=false){
  return d.effective.РЕФ+(d.training.active.initiative||0)+(d.gear.count.kerenzikov?2:boost&&d.gear.count.sandevistan?3:0)+d.street.initiative
}
