// Дата Терм, с. 182. Шансы в процентных пунктах. Уровни известности и возраста взаимоисключающие.
export const topics=[['Корпорации',-30],['Преступный мир',-50],['Военные',-40],['Государство',-30],['Иностранные сведения',-20]]
export const fame=[['Нет связи с персоной',0],['Прохожий',-60],['Малоизвестный деятель',-10],['Известная фигура',-5],['Мировая знаменитость',10]]
export const ages=[['Свежая новость',0],['Неделя',-10],['Месяц',-20],['Полгода',-30],['Год',-40],['Пять лет',-50],['Десять лет',-60],['Старше десяти лет',-70]]
export const origins=[['Неизвестно',0],['Город',10],['Штат',5],['Страна',-10],['За границей',-20],['Малоизвестная страна',-40]]
export function information({publications=0,open=false,secret=false,subjects=[],person=0,age=0,place=0}){
  if(!Number.isSafeInteger(publications)||publications<0||!Number.isSafeInteger(95+publications*5+30))return null
  const mods=[95,5*publications,open?10:0,secret?-70:0,...subjects.map(i=>topics[i]?.[1]),fame[person]?.[1],ages[age]?.[1],origins[place]?.[1]]
  if(!mods.every(Number.isFinite))return null
  const total=mods.reduce((a,b)=>a+b)
  return {mods:mods.filter(Boolean),total,chance:Math.min(100,Math.max(0,total))}
}

export const lines=[['Госучреждение или фирма',95],['Частный офис',80],['Руководитель корпорации',20],['Личный номер',95],['Важная персона',20],['Очень важная персона',10]]
export const prefixes=[
  [551,'Нортсайд и Маленькая Италия'],[552,'Центр и Верхний Истсайд'],[553,'Корпоративный центр'],
  [554,'Чартер-Хилл и Нью-Харбор'],[555,'Аппер Марина и Ист Марина'],[556,'Восток парка и Джапантаун'],
  [557,'Маленький Китай и Медцентр'],[558,'Студио-Сити и Старый Даунтаун'],[559,'Лейк-Парк и Университет'],
  [666,'Боевая зона'],[662,'Хейвуд'],[667,'Южный Найт-Сити'],[665,'Пасифика'],[664,'Аркология Пасифики']
]
export const areas=[[213,'Лос-Анджелес'],[415,'Сан-Франциско'],[515,'Окленд'],[666,'Найт-Сити']]
// В таблице столбцы обозначают исходящий код, строки — входящий. Два направления стоят по-разному.
const tariffs=[[null,3.30,3,2.50],[3,null,1,1.75],[3,1,null,1.75],[2.50,1.75,1.75,null]]
export function callRate(from,to,local){
  const codes=local?prefixes:areas
  const a=codes.findIndex(([id])=>id===from),b=codes.findIndex(([id])=>id===to)
  if(a<0||b<0)return null
  return local?Math.abs(from-to)/100:tariffs[b][a]
}
export const phoneNumber=(prefix,roll)=>'(666) '+prefix+'-'+Array.from({length:4},()=>roll(6)).join('')
export const parkingRisk=(spot,night)=>spot.group==='Посадочные площадки'?(night?20:70):(night?15:40)
