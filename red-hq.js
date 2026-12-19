import {martialSkills} from './red-skills.js'
import {roleRank} from './red-role-tables.js'
import {recoverable,recoverHumanity} from './red-therapy.js'

// Interface Kr45n1y, стр. 34–40. Уровень 1 — само улучшение, со 2 начинаются модернизации.
export const rooms={
  wall:['Стена с уликами','Законник и Медиа получают +2 к проверкам расследования у стены.','Законник получает +3 вместо +2. Для истории с этой стены у Медиа доверие при публикации на 1 выше.'],
  garage:['Гараж','Командный компактный автомобиль. Доступен для погони. Нельзя продать или применить Мото.','Кочевник за неделю может заменить транспорт и тюнинг Мото, если все машины исправны и у них полный ПСП.'],
  cell:['Камера','Одно место. Чтобы выломать преграду, нужно ТЕЛО 13 или выше.','Три отдельных места. Законник получает +2 к Допросу после суток в камере.'],
  lounge:['Зона отдыха','Фиксер получает +2 на личных встречах в этой комнате.','Фиксер и Медиа получают +2 при организации встречи с подходящим контактом или источником.'],
  medical:['Медицинский блок','При естественном лечении ТЕЛО на 2 выше. Медтех получает +2 к Первой помощи, Парамедицине и Хирургии в блоке.','Медтех может работать с уличными наркотиками как Техник. Навык — Наука (Химия), ранг — Медицинские технологии.'],
  morale:['Моральный буст','Образ жизни дешевле на 50 eb в месяц для каждого участника команды.'],
  rent:['Снижение аренды','Жильё в штабе обходится на одну категорию дешевле. Куб стоит 100 eb.','Одна дополнительная кровать за каждую модернизацию. Максимум вдвое больше исходного числа мест.'],
  server:['Серверная','20 000 eb на «Домашнюю Защиту 2045» для штаба. Остаток сгорает, оборудование нельзя снять или продать.','Нетраннер работает с деками, железом и программами как Техник. Навык — Электроника/безопасность, ранг — Интерфейс.'],
  studio:['Студия','Рокербой получает +2 к творческим проверкам в студии.','При работе над одним проектом каждая неделя даёт ещё +2 после неудачи. Единица уничтожает проект.'],
  training:['Тренировочная зона','За неделю отработайте один навык. Бонус +1 до следующей тренировки или групповой награды.','Соло может отработать два разных навыка за неделю.'],
  shop:['Мастерская','Техник может одновременно вести два проекта модернизации, изготовления или изобретения.','Техник может вести три таких проекта за то же время.'],
  desk:['Рабочее место','Один сотрудник Менеджера получает ОУ вместе с ним и равную долю оплаты за задания по решению рефери.','Без проверок лояльности до предательства. При утрате места восстановите его до других покупок, иначе сотрудник уйдёт.']
}
export const morale=[
  'В начале месяца восстановите половину 1к6 ЧЕЛ с округлением вверх.',
  'Естественное лечение ещё на 1 ПЗ за сутки, складывается с медблоком.',
  'УДЧ +1, в том числе у улучшенных сотрудников.',
  'В начале месяца восстановите 1к6 ЧЕЛ вместо половины.',
  'Фиксер получает +2 к Торговле за повышение гонорара. Остальные могут торговаться за +20% без бонуса.',
  'Два броска подработки, выберите один результат.',
  'УДЧ ещё +1, в том числе у улучшенных сотрудников.',
  'Подработка приносит доход с обоих бросков.',
  'Для восстановления ЧЕЛ в начале месяца возьмите лучший из двух к6.',
  'Запишите в заметки особый бонус, согласованный с рефери.'
]
export const drills=['Атлетика','Луки и арбалеты','Автоогонь','Драка','Уклонение','Короткоствольное оружие',
  'Тяжёлое оружие','Холодное оружие','Длинноствольное оружие',...martialSkills]
export const tenancies={cube:['Куб-отель',1],container:['Грузовой контейнер',1],studio:['Квартира-студия',1],
  apartment:['Двуспальная квартира',2],upscale:['Улучшенный конапт',3],penthouse:['Роскошный пентхаус',4]}
const within=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max
const known=(table,k)=>typeof k==='string'&&Object.hasOwn(table,k)
export const roomLimit=(s,id)=>id==='morale'?11:id==='rent'?(s.tenancy?1+tenancies[s.tenancy][1]:0):2
export function readHQ(raw,month=Number.MAX_SAFE_INTEGER){
  if(raw===undefined)return {name:'',location:'',notes:'',tenancy:'',resident:false,access:true,points:0,rooms:{},trained:[],recovered:0,weeks:0}
  const bad=()=>{throw Error('Некорректная штаб-квартира Cyberpunk RED.')}
  if(!raw||Array.isArray(raw))bad()
  const {name,location,notes,tenancy,resident,access,points,rooms:built,trained,recovered,weeks}=raw
  if(typeof name!=='string'||name.length>100||typeof location!=='string'||location.length>160||
    typeof notes!=='string'||notes.length>3000||tenancy!==''&&!known(tenancies,tenancy)||
    typeof access!=='boolean'||typeof resident!=='boolean'||resident&&!tenancy||
    !within(points,999999)||!within(recovered,month)||!within(weeks,999)||!built||typeof built!=='object'||Array.isArray(built))bad()
  for(const [id,n] of Object.entries(built))if(!known(rooms,id)||!within(n,roomLimit(raw,id),1))bad()
  if(!Array.isArray(trained)||trained.length>(built.training||0)||trained.some(key=>!drills.includes(key))||
    new Set(trained).size!==trained.length||weeks&&built.studio!==2)bad()
  return {name,location,notes,tenancy,resident,access,points,rooms:{...built},trained:[...trained],recovered,weeks}
}
export const level=(h,id)=>h.hq?.access&&h.hq.rooms[id]||0
export const moraleRank=h=>Math.max(0,level(h,'morale')-1)
export function luckMax(h){
  const rank=moraleRank(h)
  return h.stats.УДЧ+Number(rank>=3)+Number(rank>=7)
}
export const recoveryBoost=h=>(level(h,'medical')?2:0)+Number(moraleRank(h)>=2)
export function practiced(h){
  return level(h,'training')?h.hq.trained.slice(0,roleRank(h,'solo')?2:1):[]
}
export function hqAward(h,points){
  if(!within(points,999999-h.hq.points,1))return 'Введите целую награду. Максимальный запас 999 999 ОУ ШК.'
  h.hq.points+=points
  h.hq.trained=[]
  return ''
}
export function buildRoom(h,id){
  const s=h.hq
  if(!s.access||!known(rooms,id))return 'Нет доступа к штабу.'
  const current=s.rooms[id]||0
  if(id==='rent'&&!s.tenancy)return 'Сначала укажите арендуемое помещение.'
  if(current>=roomLimit(s,id))return 'Предел модернизаций.'
  if(s.points<40)return 'Не хватает '+(40-s.points)+' ОУ ШК.'
  s.points-=40
  s.rooms[id]=current+1
  return ''
}
export function changeHQAccess(h,op){
  const s=h.hq
  if(op==='garage'&&level(h,'garage'))delete s.rooms.garage
  else if(op==='lost')s.access=false
  else if(op==='back')s.access=true
  else if(op==='destroy')h.hq={...readHQ(),points:s.points,recovered:s.recovered}
  else return 'Недоступное действие со штабом.'
  if(op==='destroy')h.spentLuck=Math.min(h.spentLuck,luckMax(h))
  return ''
}
// Потраченная до потери доступа удача остаётся потраченной и после возвращения.
export const spentLimit=h=>h.hq.access?luckMax(h):luckMax({...h,hq:{...h.hq,access:true}})
export function train(h,keys){
  const max=roleRank(h,'solo')?level(h,'training'):Math.min(1,level(h,'training'))
  if(!Array.isArray(keys)||!within(keys.length,max,1)||keys.some(k=>!drills.includes(k))||new Set(keys).size!==keys.length)
    return 'Выберите разные доступные навыки.'
  h.hq.trained=[...keys]
  return ''
}
export function hqHumanity(h,d,dice){
  const rank=moraleRank(h)
  if(!rank||h.hq.recovered===h.housing.month||!recoverable(h,d.gear)||
    !Array.isArray(dice)||dice.length!==(rank>=9?2:1)||!dice.every(n=>within(n,6,1)))return 0
  const amount=rank>=4?Math.max(...dice):Math.ceil(dice[0]/2)
  h.hq.recovered=h.housing.month
  return recoverHumanity(h,d.gear,amount)
}
