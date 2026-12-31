// Виртуальности, с. 158 и 170–174. Первые шесть индексов записаны в старых
// проектах Рефери и выпадают на 1к6 при быстром создании крепости.
export const realities=[
  ['Конференц-зал',1,10000],['Офис',2,50000],['Зона отдыха',4,100000],['Здание',8,500000],['Город',16,1000000],['Мир',32,10000000]
]
export const realism=['Простой','Контекстный','Фрактальный','Фотореалистичный','Суперреалистичный']
export const virtualNames=[...realities.map(([name])=>name),'Простой объект','Функциональный объект','Толпа','Индивидуум']
export const virtualLimits=[100,1000,10000,100000,1000000,1000000000]
const seconds=[2,15,7200,86400,864000,8640000]
export const maxHelpers=10
export const maxCrowd=28000 // 7 ЦП × 40 MU × 100 участников
const int=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max

export function validVirtual(v,slots=28){
  if(!v||typeof v!=='object'||Array.isArray(v)||!int(v.slot,1,slots)||!int(v.type,0,9)||!int(v.quality,1,5))return false
  const keys=['slot','type','quality']
  if(v.type>=6||Object.hasOwn(v,'title')){
    if(typeof v.title!=='string'||v.title.length>100)return false
    keys.push('title')
  }
  if(v.type===8){
    if(!int(v.count,1,maxCrowd))return false
    keys.push('count')
  }
  return Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
}

export function virtualStats(v){
  if(!validVirtual(v))throw Error('Проверьте размер, название и уровень реалистичности.')
  const {type,quality}=v
  if(type<6){
    const [,mu,price]=realities[type]
    return {mu:mu*quality,price:price*quality,objects:virtualLimits[type],difficulty:10+5*type,seconds:seconds[type]}
  }
  if(type<8)return {mu:(type===6?1:2)*quality/100,price:null,objects:1,difficulty:null,seconds:1}
  // С. 173–174. Реалистичность меняет сложность создания обитателей,
  // а память зависит от числа участников. Неполная сотня занимает целый MU.
  return {mu:type===8?Math.ceil(v.count/100):2,price:null,objects:null,
    difficulty:(type===8?16:21)*quality,seconds:null}
}

export function creationPlan(v,lead,helpers=[]){
  const {difficulty,seconds}=virtualStats(v)
  if(!Array.isArray(helpers)||helpers.length>maxHelpers)throw Error('Выберите до '+maxHelpers+' помощников.')
  const team=[lead,...helpers]
  let base=0
  for(const [index,person] of team.entries()){
    const max=index===0?13:10 // ИНТ ведущего с листа учитывает препараты.
    if(!int(person?.int,1,max)||!int(person.rank,0,10))throw Error('Укажите ИНТ от 1 до '+max+' и Интерфейс от 0 до 10.')
    base+=person.int+person.rank
  }
  return {base,difficulty,seconds:seconds===null?null:Math.ceil(seconds/team.length),people:team.length}
}

// С. 172–173. Команда делает один общий бросок. Равенства недостаточно.
export function checkCreation(plan,face){
  if(plan.difficulty===null)return {success:true,total:null}
  if(!int(face,1,10))throw Error('Нужен результат 1к10.')
  const total=plan.base+face
  return {success:total>plan.difficulty,total}
}
