import {euPlaces} from './cp2020-europe.js'
import {catalog} from './cp2020-market.js'

// Шесть приключений, с. 2. В журнал переносится только выбранное игроком выступление.
export const tourLength=6
export const tourText={venue:100,task:240,notes:2000}
export const tourNumbers={km:9999,audience:1000000}
export const tourTravel=['eu-maglev','eu-plane']

// Пресс-релиз на с. 27–28. Последующие изменения доступны только Рефери.
export const tourShows=[
  ['26 мая','Ливерпуль','Центр досуга «Дисайд»','uk'],
  ['28 мая','Бирмингем','Одеон','uk'],
  ['29 мая','Лондон','Стадион Уэмбли','london'],
  ['1 июня','Брюссель','Европа Филд','brussels'],
  ['3 июня','Париж','Дворец Омниспорт','paris'],
  ['4 июня','Париж','Дворец Омниспорт','paris'],
  ['5 июня','Париж','Дворец Омниспорт','paris'],
  ['7 июня','Бордо','Бискай Омниспорт','france'],
  ['9 июня','Лиссабон','Атлантис','lisbon'],
  ['11 июня','Венеция','Аудиториум В','italy'],
  ['12 июня','Венеция','Аудиториум В','italy'],
  ['13 июня','Рим','Колизей','rome'],
  ['15 июня','Афины','Олимпия','athens'],
  ['16 июня','Будапешт','Купол Пятьдесят шесть','budapest'],
  ['18 июня','Прага','Стадион «Звезда»','prague'],
  ['19 июня','Варшава','Государственный театр','warsaw'],
  ['20 июня','Копенгаген','Оперный театр','denmark']
].map(([date,city,venue,place])=>({date,city,venue,place}))

export function applyShow(episode,index){
  if(episode.place||episode.venue||!Number.isInteger(index)||!tourShows[index])return false
  const {place,date,city,venue}=tourShows[index]
  episode.place=place
  episode.venue=[date,euPlaces.get(place).name===city?'':city,venue].filter(Boolean).join(' · ')
  return true
}
export function createTour(){
  return {current:1,episodes:Array.from({length:tourLength},()=>({
    place:'',venue:'',task:'',notes:'',done:false,travel:'',km:0,audience:0
  }))}
}

export function readTour(data){
  if(data===null)return null
  const invalid=()=>{throw Error('Проверьте журнал Евротура.')}
  if(!data||Array.isArray(data)||!Number.isInteger(data.current)||data.current<1||data.current>tourLength||
    !Array.isArray(data.episodes)||data.episodes.length!==tourLength)invalid()
  const tour=createTour()
  tour.current=data.current
  for(const [i,row] of data.episodes.entries()){
    if(!row||Array.isArray(row)||typeof row.done!=='boolean'||row.place!==''&&!euPlaces.has(row.place)||
       row.travel!==''&&!tourTravel.includes(row.travel))invalid()
    const episode=tour.episodes[i]
    episode.done=row.done
    episode.place=row.place
    episode.travel=row.travel
    for(const [key,max] of Object.entries(tourText)){
      if(typeof row[key]!=='string'||row[key].length>max)invalid()
      episode[key]=row[key]
    }
    for(const [key,max] of Object.entries(tourNumbers)){
      if(!Number.isInteger(row[key])||row[key]<0||row[key]>max)invalid()
      episode[key]=row[key]
    }
  }
  return tour
}

// Смета на одного человека по тарифам из «Путеводителя по Европе», с. 147.
// Суммируем в центах. План поездок не зависит от денег и покупок в инвентаре.
export const fareCents=e=>e.travel?Math.round(catalog.get(e.travel).price*100)*e.km:0
export function tourSummary(tour){
  let done=0,km=0,cents=0
  for(const e of tour.episodes){
    if(e.done)done++
    if(!e.travel)continue
    km+=e.km
    cents+=fareCents(e)
  }
  return {done,km,cost:cents/100}
}

// Основная книга, с. 45–47. Бонус к проверке от Ораторского искусства не повышает ранг.
export function audienceLimit(h){
  const rank=h.system==='cp2020'&&h.role==='rockerboy'?h.ranks?.charismaticLeadership||0:0
  return 200*rank*rank
}
