import {euEast} from './cp2020-europe-east.js'
import {euWest} from './cp2020-europe-west.js'

// Происхождение для создания героя (с. 178) и место действия выбираются независимо.
export const euPlaces=new Map([...euWest,...euEast].filter(e=>e.place).map(e=>[e.id,e]))
export const euOrigins=new Map([['','Без правил Европы'],['europe','Европа за пределами ядра'],['core','Ядро Европы']])
export function euRequired(origin){
  if(!origin)return []
  return origin==='core'?['education','language','programming']:['education','language']
}
export function euMissing(h){
  return euRequired(h.euOrigin).filter(k=>!(h.ranks[k]>=2))
}
const die=(n,sides)=>Number.isInteger(n)&&n>=1&&n<=sides
export function euFamily(origin,rating,extra,base='По основной книге, без изменений'){
  if(!origin||!euOrigins.has(origin)||!die(rating,10)||rating<=3&&!die(extra,6))throw Error('Проверьте броски рейтинга семьи.')
  if(rating===9||rating===8&&origin==='core')return 'Городской безработный'
  if(rating<=3&&extra>=5)return 'Комиссионер вместо Корпората'
  return base
}
export function euSiblings(face){
  if(!die(face,6))throw Error('Нужен результат 1к6.')
  return [1,1,2,3,0,0][face-1]
}
export function euWindfall(faces){
  if(faces.length!==3||!faces.every(n=>die(n,10)))throw Error('Нужны три результата 1к10.')
  return faces.reduce((a,b)=>a+b)*100
}

// С. 150. Столбец ЕЭС имеет приоритет, если дело расследует Интерпол.
export const euCourts=['ЕЭС · Интерпол','Ядро','Окраины','Скандинавия']
export const euOffences=[
  ['Массовое убийство','ABAB'],['Убийство','ABAC'],['Непредумышленное убийство','DDCD'],
  ['Вооружённое нападение','CDBC'],['Нападение','CDCC'],['Подвергание опасности','DECS'],
  ['Изнасилование','BBAA'],['Сексуальное насилие','CCBC'],['Похищение','CBAB'],
  ['Насильственное ограбление','BCBC'],['Ограбление','DEDD'],['Кража','DFDE'],
  ['Взлом и проникновение','DDCD'],['Шпионаж','BBAC'],['Отказ от правильной переработки отходов','DEFD'],
  ['Подстрекательство к беспорядкам','DECE'],['Хулиганство','FFDS']
]
export const euPenalties={
  A:'Смертная казнь или заключение от 15 лет',B:'Заключение на 10–20 лет',C:'Заключение на 5–15 лет',
  D:'Заключение на 1–10 лет',E:'Заключение на 1–5 лет',F:'Штраф или заключение на 1–6 месяцев',S:'Социальные работы'
}
