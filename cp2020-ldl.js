// Игровые узлы LDL, с. 147. Регион и значения берём из таблицы,
// в том числе для Денвера (в примере на с. 152 вместо 1 стоит 2).
const atl='Атлантида',rust='Ржавый пояс',euro='Евро-Блок',africa='Африкани'
const olympia='Олимпия',pacific='Пацифика',theatre='Евро-Театр',orbit='Орбитсвилл'
const federation='Центрально-Американская Федерация',watch='Сетевой Дозор / '
const us=watch+'Прав. США / ',market=us+'EuroMarket Consortium'
const corps=watch+'ЕЭС / Еврокорпы',asia='Сфера Процветания Дальней Азии'

// Клетки 21 × 13, начало в левом верхнем углу. Значки у западной границы
// Олимпии тесно посажены. Найт-Сити отнесён к соседней клетке Пацифики
// по примеру с. 144 (3 клетки до Нью-Йорка, затем 5 до Лондона).
export const ldlNodes=new Map([
  ['ascension','Асенсьон','АС',atl,federation,2,3,9,9],
  ['atlanta','Атланта','АТ',rust,market,2,3,5,6],
  ['berlin','Берлин','БЕ',euro,watch+'ЕЭС / ЕвроСпейс',3,3,10,5],
  ['bogota','Богота','БО',atl,federation,1,4,5,8],
  ['buenos-aires','Буэнос-Айрес','БА',atl,federation,2,3,6,11],
  ['cairo','Каир','КА',africa,'Орбитал Аир',4,4,11,7],
  ['chicago','Чикаго','ЧИ',rust,us+asia,2,2,5,6],
  ['crystal-palace','Хрустальный дворец','ХД',orbit,'ЕКА',2,3,10,3],
  ['dakar','Дакар','ДА',africa,'',2,2,8,7],
  ['denver','Денвер','ДВ',olympia,us+'Orbital Air',2,1,4,6],
  ['delhi','Дели','ДЛ',africa,'',1,2,13,7],
  ['havana','Гавана','ГА',atl,federation,2,3,5,7],
  ['honolulu','Гонолулу','ГН',pacific,us+'EBM',2,2,0,7],
  ['hong-kong','Гонконг','ГК',pacific,watch+asia,2,3,16,7],
  ['moon','Луна','ЛУ',orbit,'ЕКА',2,4,8,1],
  ['london','Лондон','ЛН',theatre,corps,3,2,9,5],
  ['los-angeles','Лос-Анджелес','ЛА',pacific,us+'Petrochem',2,2,3,7],
  ['madrid','Мадрид','МА',euro,corps,3,2,9,6],
  ['melbourne','Мельбурн','МБ',pacific,corps,2,2,17,12],
  ['mexico','Мехико','МХ',atl,federation,1,2,3,7],
  ['montreal','Монреаль','МН',rust,corps,2,2,5,5],
  ['moscow','Москва','МС','Сов-Пространство','СССР / ЕЭС',3,2,12,5],
  ['new-orleans','Новый Орлеан','НО',rust,market,2,3,4,7],
  ['new-york','Нью-Йорк / Босваш','НЙ',rust,market,3,1,5,6],
  ['nairobi','Найроби','НА',africa,'Орбитал Аир',2,2,11,9],
  ['night-city','Найт-Сити','НС',pacific,us+'Arasaka',2,2,2,6],
  ['panama','Панама-Сити','ПС',atl,federation,1,3,5,8],
  ['paris','Париж','ПА',euro,corps,3,2,9,5],
  ['beijing','Пекин','ПЕ',pacific,asia,3,2,16,6],
  ['rio','Рио-де-Жанейро','РИ',atl,federation,2,2,7,10],
  ['rome','Рим','РМ',theatre,corps,2,2,10,6],
  ['salt-lake','Солт-Лейк','СЛ',olympia,us+'Militech',2,1,3,6],
  ['san-francisco','Сан-Франциско','СФ',pacific,us+'EBM',2,2,3,6],
  ['seattle','Сиэтл','СИ',pacific,us+'Arasaka',2,2,2,5],
  ['stockholm','Стокгольм','СТ',euro,corps,3,2,10,4],
  ['tokyo','Токио','ТО','Токио-Тиба','Arasaka / Zaibatsus / '+asia,3,2,17,7]
].map(([id,name,code,region,owner,security,trace,x,y])=>[id,{id,name,code,region,owner,security,trace,x,y,orbit:region===orbit}]))

export const ldlLimit=100
export function ldlDistance(a,b){
  return a.orbit===b.orbit?Math.abs(a.x-b.x)+Math.abs(a.y-b.y):null
}

export function readLDL(raw){
  if(raw===null)return null
  const {route,rounds}=raw??{}
  if(!Array.isArray(route)||Array.isArray(raw)||!route.length||route.length>ldlLimit)
    throw Error('В маршруте должно быть от 1 до '+ldlLimit+' узлов LDL.')
  let prev
  for(const id of route){
    const node=ldlNodes.get(id)
    if(!node)throw Error('Неизвестный узел LDL.')
    if(prev){
      const distance=ldlDistance(prev,node)
      if(node===prev)throw Error('Выберите другой узел для следующего прыжка.')
      if(distance===null)throw Error('Для другой карты начните отдельный маршрут.')
      if(distance>5)throw Error(prev.name+' → '+node.name+' · '+distance+' клеток. Выберите промежуточный узел в пределах 5 клеток.')
    }
    prev=node
  }
  const min=Math.max(1,route.length-1)
  if(!Number.isInteger(rounds)||rounds<min||rounds>9999)throw Error('Укажите число раундов от '+min+' до 9999.')
  return {route:[...route],rounds}
}

export function routeValues(ldl){
  return ldl?.route.map(id=>ldlNodes.get(id).trace).join(' + ')??''
}

export function ldlPlan(ldl){
  const saved=readLDL(ldl)
  const nodes=saved?.route.map(id=>ldlNodes.get(id))??[]
  const steps=nodes.map((node,i)=>i?ldlDistance(nodes[i-1],node):0)
  const distance=steps.reduce((sum,n)=>sum+n,0)
  const trace=nodes.reduce((sum,node)=>sum+node.trace,0)
  const rounds=saved?.rounds??0
  return {nodes,steps,distance,trace,rounds,fee:distance*rounds/5}
}
