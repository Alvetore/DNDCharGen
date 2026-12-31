import {ncA} from './cp2020-nightcity-a.js'
import {ncB} from './cp2020-nightcity-b.js'
import {ncC} from './cp2020-nightcity-c.js'

const combatZone={
  code:'D',name:'Боевая зона',pages:'171–175',sites:[],
  brief:'К югу от центра за похожими друг на друга жилыми кварталами тянутся сгоревшие магазины и заводы. По ночам здесь оживлённее, чем днём.',
  full:'Границы Зоны каждый год меняются. Последний обжитой дом на прошлогоднем плане вполне может оказаться пустым. Полиция редко появляется здесь по собственной инициативе. Уточните у Рефери, что уцелело на вашем маршруте и кто сейчас держит улицу.'
}
export const ncZones=new Map()
export const ncSites=new Map()
for(const z of [...ncA,...ncB,combatZone,...ncC].sort((a,b)=>a.code.localeCompare(b.code))){
  const zone={...z,id:'zone-'+z.code.toLowerCase(),sites:[]}
  ncZones.set(z.code,zone)
  for(const [number,name,security,page,brief] of z.sites){
    const address=z.code+'#'+number
    const site={id:'site-'+address.toLowerCase().replace('#','-'),code:z.code,number,address,name,security,page,brief}
    zone.sites.push(site)
    ncSites.set(address,site)
  }
}
export const securityText=level=>level==null?'не указана':String(level)

// Печатные с. 40–41. Общий уровень угрозы, код бойца и безопасность здания независимы.
export const securityLevels=[
  ['Самоличная охрана',10,15,'Сигнализация. Нет камер и патруля.'],
  ['Частная охрана',20,20,'Записывающие камеры и сигнализация. Пеший патруль из 1–2 охранников уровня C.'],
  ['Корпоративный стандарт',25,25,'Камеры проверяют раз в пять минут. Уровень B, 2–6 охранников с собаками и патрульными машинами.'],
  ['Высокий уровень',30,25,'Непрерывное наблюдение, обезвреживающие ловушки и чёрные программы. Уровень A, 5–10 охранников, транспорт класса AV-4.'],
  ['Максимальная защита',35,30,'Датчики и камеры под постоянным контролем, смертельные ловушки, чёрные программы и нетраннеры. Уровень AA, 7–15 охранников, роботы и транспорт класса AV-6.']
]
export const forces=[
  ['ПДНС','C, спецотряд A','B2B','1 800 вместе с администрацией'],
  ['Арасака Секьюрити','C–AA','A1A','1 000, ещё 3 000 за два часа'],
  ['Максы · полиция кампуса','A','B2B','110, полномочия в пределах университета'],
  ['Хасиенда Секьюрити','AA','A1B','100'],
  ['Портовая полиция','A','B1A','50, включая грузовой порт'],
  ['Милитех','A','A1B','850, ещё 1 500 за два часа']
]
export const training={E:2,D:4,C:6,B:8,A:10}
export const armament=['Штурмовое и экзотическое','Автоматическое','Тяжёлые пистолеты и винтовки с затвором','Ближний бой и малые пистолеты','Без оружия или подручные предметы']
export const protection={E:'0–3',D:'4–10',C:'10–20',B:'25',A:'30'}
export function decodeThreat(input){
  if(typeof input!=='string')return null
  const code=input.trim().toUpperCase().replace(/[АВСЕ]/g,k=>({А:'A',В:'B',С:'C',Е:'E'})[k])
  if(!/^[A-E][1-5][A-E]$/.test(code))return null
  const rank=training[code[0]]
  return {code,rank,base:8+rank,weapon:armament[code[1]-1],sp:protection[code[2]]}
}
