import {level} from './red-hq.js'

// Основная книга, стр. 105, 153, 380–383. Сроки отыгрывает группа.
export const lifestyles={
  kibble:['На киббле',100,'Кино или брейнданс раз в месяц.'],
  prepack:['На обычных полуфабрикатах',300,'Хороший бар или ресторан каждые выходные.'],
  good:['На хороших полуфабрикатах',600,'Бары и рестораны, раз в месяц концерт или спортивное событие.'],
  fresh:['На свежей еде',1500,'Настоящая еда, раз в месяц ресторан мирового класса.']
}
// null означает, что аренды нет в продаже. Нулевая цена означает бесплатное проживание.
export const homes={
  street:['Жизнь на улице',0,0,'Каждую ночь нужна Выносливость СЛ 15.'],
  vehicle:['Жизнь на улице в транспорте',0,0,'Нужны закрытые стёкла. Без кровати нужна Выносливость СЛ 15.'],
  cube:['Куб-отель',500,0,'В одном кубе комфортно спит только один человек.'],
  container:['Грузовой контейнер',1000,15000,'Кровать, холодильник, общий душ. Парковка на улице.'],
  studio:['Квартира-студия',1500,25000,'Своя ванная и кухня, одно охраняемое парковочное место.'],
  apartment:['Двуспальная квартира',2500,35000,'Две спальни и два охраняемых парковочных места.'],
  corporate:['Корпоративный конапт',null,0,'Две спальни, два парковочных места, корпоративное наблюдение.'],
  upscale:['Улучшенный конапт',7500,85000,'Три спальни и три охраняемых парковочных места.'],
  penthouse:['Роскошный пентхаус',15000,150000,'Четыре спальни, четыре парковочных места и вертолётная площадка.'],
  house:['Корпоративный дом в Бивервилле',null,200000,'Четыре спальни и четыре пропуска безопасности.'],
  mansion:['Корпоративный особняк в Бивервилле',null,500000,'Пять спален, шесть пропусков, гараж на четыре машины и вертолётная площадка.']
}
const valid=(table,key)=>typeof key==='string'&&Object.hasOwn(table,key)
const initial={month:1,home:'',lifestyle:'',paidHome:'',paidLife:'',short:0,tired:false}
export function readHousing(raw={...initial,owned:[]}){
  const invalid=()=>{throw Error('Некорректные данные о жилье Cyberpunk RED.')}
  if(!raw||Array.isArray(raw))invalid()
  const {month,home,lifestyle,paidHome,paidLife,short,tired,owned}=raw
  if(!Number.isSafeInteger(month)||month<1||!Number.isInteger(short)||short<0||short>999||
    typeof tired!=='boolean'||month===1&&(paidHome||paidLife))invalid()
  for(const key of [home,paidHome])if(key!==''&&!valid(homes,key))invalid()
  for(const key of [lifestyle,paidLife])if(key!==''&&!valid(lifestyles,key))invalid()
  if(!Array.isArray(owned)||owned.length>Object.keys(homes).length||new Set(owned).size!==owned.length||
    owned.some(key=>!valid(homes,key)||!homes[key][2]))invalid()
  return {month,home,lifestyle,paidHome,paidLife,short,tired,owned:[...owned]}
}
export function hasMaintenance(h){
  if(!h.fbc)return true
  if(h.fbc.missed===2)return false
  const s=h.housing
  return s.month===1?(Object.keys(h.previousRoles||{})[0]||h.role)==='exec':['good','fresh'].includes(s.paidLife)
}
export function sleepPenalty(h){
  return h.housing?2*((h.workshop?.surge===7?0:h.housing.short)+Number(!h.fbc&&h.housing.tired)):0
}
export function corporateHomes(rank){
  return rank===10?['mansion','penthouse']:rank>=7?['house']:rank>=2?['corporate']:[]
}
export function rentFor(h,d,key){
  if(h.housing.owned.includes(key)||corporateHomes(d.ranks.exec).includes(key))return 0
  if(h.missions?.active?.away&&homes[key][1]!==null)return 0
  if(level(h,'rent')&&h.hq.resident&&key===h.hq.tenancy)return baseRent(key,true)
  return homes[key][1]
}

// Для ШК берём предыдущую платную строку, пропуская льготные конапты.
export function baseRent(key,discount){
  const price=homes[key][1]
  if(!discount||!price)return price
  return Object.values(homes).findLast(([,cost])=>cost>0&&cost<price)?.[1]??100
}

export const foodFor=(h,key)=>lifestyles[key][1]-(level(h,'morale')?50:0)
// Пустой выбор следует за льготами роли. Оплаченные позиции сохраняются при переезде.
export function housingBill(h,d){
  const s=h.housing,first=s.month===1
  const manager=(Object.keys(h.previousRoles||{})[0]||h.role)==='exec'
  const starter=manager?'good':'kibble'
  const corporate=corporateHomes(d.ranks.exec)
  const paidHome=first?(manager?'corporate':'container'):s.paidHome
  const paidLife=first?starter:s.paidLife
  const settled=!!paidHome&&!!paidLife
  const home=(!settled&&paidHome)||s.home||corporate[0]||'container'
  const lifestyle=(!settled&&paidLife)||s.lifestyle||starter
  const rent=!settled&&paidHome?0:rentFor(h,d,home)
  const food=!settled&&paidLife?0:foodFor(h,lifestyle)
  return {home,lifestyle,paidHome,paidLife,settled,rent,food,total:rent===null?null:rent+food}
}

export function updateHousing(h,d,op,value){
  const s=h.housing,bill=housingBill(h,d)
  const {home,lifestyle,rent,food,settled}=bill
  const invalid='Недоступное действие с жильём.'
  const funds='Не хватает денег.'
  switch(op){
    case 'home':
      if(!settled&&s.paidHome||value!==''&&!valid(homes,value))return invalid
      s.home=value
      break
    case 'lifestyle':
      if(!settled&&s.paidLife||value!==''&&!valid(lifestyles,value))return invalid
      s.lifestyle=value
      break
    case 'next':
      if(!settled||s.month===Number.MAX_SAFE_INTEGER)return invalid
      if(h.fbc?.missed===2)return 'Биосистема разрушена.'
      if(h.fbc){
        h.fbc.missed=hasMaintenance(h)||h.fbc.fed?0:Math.min(2,h.fbc.missed+1)
        h.fbc.fed=false
      }
      s.month++
      s.paidHome=s.paidLife=''
      break
    case 'buy':{
      const price=homes[home][2]
      if(!price||s.owned.includes(home)||!settled&&s.paidHome)return invalid
      if(price>h.money)return funds
      h.money-=price
      s.owned.push(home)
      s.home=home
      break
    }
    case 'pay':
    case 'rent':
    case 'food':{
      if(settled||op==='rent'&&s.paidHome||op==='food'&&s.paidLife)return invalid
      if(op!=='food'&&rent===null)return 'Это жильё нельзя арендовать. Выберите другое или купите его.'
      const amount=op==='rent'?rent:op==='food'?food:bill.total
      if(amount>h.money)return funds
      h.money-=amount
      if(op!=='food'||rent===0)s.paidHome=home
      if(op!=='rent')s.paidLife=lifestyle
      if(h.fbc&&h.fbc.missed<2&&hasMaintenance(h))h.fbc.missed=0
      break
    }
    case 'short':
      if(h.workshop?.surge===7)return 'Всплеск позволяет сутки обходиться без сна.'
      if(s.short===999)return invalid
      s.short++
      break
    case 'rest':
      s.short=0
      s.tired=false
      break
    case 'tired':
      if(h.fbc||typeof value!=='boolean')return invalid
      s.tired=value
      break
    default:return invalid
  }
  return ''
}
