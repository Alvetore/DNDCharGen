import {ncARef} from './cp2020-nightcity-a-ref.js'
import {ncBRef} from './cp2020-nightcity-b-ref.js'
import {ncCRef} from './cp2020-nightcity-c-ref.js'
import {ncGangs} from './cp2020-nightcity-gangs.js'
import {forces} from './cp2020-nightcity.js'

export const districts=new Map([...ncARef,...ncBRef,...ncCRef].map(d=>[d.code,d]))
export const opponents=[
  ...forces.map(([name,level,threat,detail])=>({name,level,threat,detail})),
  ...ncGangs.filter(g=>g.threat).map(({name,level,threat,brief})=>({name,level,threat,detail:brief}))
]

// С. 171–172. Для каждой таблицы свой бросок. Банда и укрытие могут не понадобиться.
const buildings=['Церковь','Мини-молл','Жильё','Жильё','Бар или клуб','Бар или клуб','Завод','Завод','Магазин','Офисы']
const condition=['пустует','пустует','выгорело','выгорело','внутри сквоттеры','внутри сквоттеры','внутри банда','внутри банда','огороженные руины','после ремонта Муверов']
const crews=['Сердце Воина','Стальные Забойники','Пираньи','Второе Пришествие','Кровь и Слёзы','Золотые Рыцари','Клыки Правосудия','Звёзды Вестерна','Смерть в Полдень','Кровавые Бритвы']
const objects=['Брошенная машина','Барахлящий Дата Терм','Рекламный экран','Камера наблюдения','Машина под сигнализацией','Ящик со скримлистами']
const shelters=['Спортивная арена','Грязный бар','Капсульный отель','У торговца наркотиками','Оружейный магазин','Клуб банды','Танцевальный клуб','Стрип-бар','Свалка','Канализация']
const shops=['Тату-салон','Маленький рынок','Безделушки','Безделушки','Безделушки','Мясник','Ресторан','Подпольное заведение','Прикрытие Линг По','Религиозная атрибутика']

export const streetTables=[
  {name:'Здание',count:2,sides:10,describe:([a,b])=>buildings[a-1]+' · '+condition[b-1]},
  {name:'Банда',count:2,sides:10,describe:([a,b])=>{
    const name=crews[a-1],gang=opponents.find(g=>g.name===name)
    return name+' · Численность '+(b+1)+(gang?' · '+gang.level+' / '+gang.threat:'')
  }},
  {name:'Объект',count:1,sides:6,describe:([n])=>objects[n-1]},
  {name:'Прибежище',count:1,sides:10,describe:([n])=>shelters[n-1]}
]
export function rollStreet(table,roll){
  const faces=Array.from({length:table.count},()=>roll(table.sides))
  return faces.join(', ')+' → '+table.describe(faces)
}
export function storefronts(count,roll){
  return Array.from({length:count},()=>{
    const face=roll(10)
    return face+' → '+shops[face-1]
  })
}
