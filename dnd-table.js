export const budget=[[50,75,100],[100,150,200],[150,225,400],[250,375,500],[500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],[1300,2000,2600],[1600,2300,3100],[1900,2900,4100],[2200,3700,4700],[2600,4200,5400],[2900,4900,6200],[3300,5400,7800],[3800,6100,9800],[4500,7200,11700],[5000,8700,14200],[5500,10700,17200],[6400,13200,22000]]
export const facilities=[
  ['Библиотека',5,'Исследование',1],['Кабинет магических исследований',5,'Изготовление',1,'Магическая фокусировка или инструменты как фокусировка'],
  ['Казарма',5,'Найм',1],['Кузница',5,'Изготовление',2],['Мастерская',5,'Изготовление',3],['Оружейная',5,'Торговля',1],
  ['Сад',5,'Сбор',1],['Склад',5,'Торговля',1],['Храм',5,'Изготовление',1,'Священный символ или друидическая фокусировка'],
  ['Игровой зал',9,'Торговля',4],['Оранжерея',9,'Сбор',1],['Лаборатория',9,'Изготовление',1],
  ['Ризница',9,'Изготовление',1,'Священный символ или друидическая фокусировка'],['Скрипторий',9,'Изготовление',1],
  ['Конюшня',9,'Торговля',1],['Круг телепортации',9,'Найм',1],['Театр',9,'Усиление',4],['Тренировочная площадка',9,'Усиление',4],
  ['Зал трофеев',9,'Исследование',1],['Архив',13,'Исследование',1],['Комната медитации',13,'Усиление',1],
  ['Зверинец',13,'Найм',2],['Обсерватория',13,'Усиление',1,'Владение фокусировкой'],['Таверна',13,'Исследование',1],
  ['Реликварий',13,'Сбор',1,'Священный символ или друидическая фокусировка'],
  ['Полуплан',17,'Усиление',1,'Магическая фокусировка или инструменты как фокусировка'],
  ['Штаб гильдии',17,'Найм',1,'Экспертность в навыке'],['Святилище',17,'Усиление',4,'Священный символ или друидическая фокусировка'],
  ['Военный зал',17,'Найм','2 + командиры','Боевой стиль или Защита без доспехов']
]
const events=[[8,'Беженцы'],[58,'Всё спокойно'],[62,'Гость'],[71,'Дружественные посетители'],[75,'Магическое открытие'],
  [78,'Наймит-преступник'],[83,'Нападение'],[88,'Необычайная возможность'],[91,'Пропавшие наймиты'],[98,'Просьба о помощи'],[100,'Сокровище']]
export const capacity=l=>l>=17?6:l>=13?5:l>=9?4:l>=5?2:0
const int=(n,max,min=0)=>Number.isInteger(n)?Math.min(max,Math.max(min,n)):min
const clean=(v,n)=>typeof v==='string'?v.slice(0,n):''
export function readBastion(raw){
  const rooms=Array.isArray(raw?.rooms)?raw.rooms.slice(0,6).map(i=>Number.isInteger(i)&&facilities[i]?i:-1):[]
  const orders=rooms.map((id,i)=>!!raw?.orders?.[i]&&id>=0)
  return {rooms,orders,day:int(raw?.day,999999),name:clean(raw?.name,90),notes:clean(raw?.notes,5000),
    log:Array.isArray(raw?.log)?raw.log.slice(0,30).map(s=>clean(s,900)):[]}
}
export function bastionOrders(h){
  const b=h.bastion
  return b.rooms.slice(0,capacity(h.level)).map((id,i)=>{
    const f=facilities[id]
    return f&&b.orders[i]&&f[1]<=h.level?f[0]+' · '+f[2]:''
  }).filter(Boolean)
}
export function advanceBastion(h,roll){
  const b=h.bastion
  if(!capacity(h.level))return
  const actions=bastionOrders(h)
  if(!actions.length&&(!Number.isInteger(roll)||roll<1||roll>100))return
  b.day+=7
  const entry=actions.length?actions.join(', '):'Содержание · к100 → '+roll+' · '+events.find(([n])=>roll<=n)[1]
  b.log=['День '+b.day+' · '+entry,...b.log].slice(0,30)
  b.orders=b.rooms.map(()=>false)
}
export const pfEnemy=e=>!!e?.pf&&[19,20].includes(e.type)&&Number.isInteger(e.level)&&Number(e.fields.ПЗ)>0
export function encounterPF(scene,book){
  const costs=[10,15,20,30,40,60,80,120,160]
  let xp=0,unknown=0
  for(const row of scene.rows){
    if(!row.key)continue
    const cost=costs[book.get(row.key)?.level-scene.level+4]
    if(cost)xp+=cost
    else unknown++
  }
  const limits=[10,15,20,30,40].map(n=>n*scene.players)
  const label=unknown?'Оценка неполная':['Незначительная','Низкая','Умеренная','Высокая','Экстремальная','Выше экстремальной'][limits.filter(n=>xp>n).length]
  return {xp,unknown,limits,label}
}
export function readEncounter(raw,book){
  const rows=[]
  if(Array.isArray(raw?.rows))for(const r of raw.rows.slice(0,60)){
    const e=book.get(r?.key)
    if(!pfEnemy(e)&&!e?.cr&&!(r?.key===''&&clean(r.name,60)))continue
    const max=pfEnemy(e)?Number(e.fields.ПЗ):e?.hp||int(r.max,9999,1)
    rows.push({key:e?.key||'',name:clean(r.name,60)||e.name,max,hp:int(r.hp,max),init:int(r.init,100,-50)})
  }
  return {players:int(raw?.players??4,12,1),level:int(raw?.level,20,1),round:int(raw?.round,9999),turn:int(raw?.turn,Math.max(rows.length-1,0)),rows}
}
export function xpTotal(scene,book){
  return scene.rows.reduce((total,row)=>total+(Number(book.get(row.key)?.fields.Опыт)||0),0)
}
export function nextCombatant(scene){
  if(!scene.rows.length)return
  if(!scene.round){
    scene.rows.sort((a,b)=>b.init-a.init)
    scene.turn=0
    scene.round=1
  }else if(++scene.turn===scene.rows.length){
    scene.turn=0
    scene.round++
  }
}
