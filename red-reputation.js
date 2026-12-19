import {roleRank} from './red-role-tables.js'
import {maxMoney} from './red-gear.js'
import {moraleRank} from './red-hq.js'

// Стр. 384–388. В трёх столбцах каждой таблицы повторяются четыре набора выплат.
// Индекс набора в строке задания равен сумме младшего ранга в сотнях eb.
const wages=[[0,100,300],[100,200,500],[200,300,600],[300,500,800]]
const jobs={
  rockerboy:[
    [2,'Выступление в местном клубе'],[0,'Неделя без заказов и концертов'],
    [3,'Частный концерт для знаменитости'],[3,'Роялти за запись в ДатаПуле'],
    [3,'Разогрев у известной группы'],[2,'Гонорар за личное появление']
  ],
  solo:[
    [1,'Охрана обычного клиента'],[2,'Охрана важной персоны'],
    [2,'Сложный заказ на устранение или эвакуацию'],[1,'Силовая поддержка наёмников'],
    [0,'Пришлось залечь на дно'],[1,'Работа вышибалой или киллером у местной корпорации']
  ],
  netrunner:[
    [1,'Продажа данных из небольшой системы'],[2,'Продажа корпоративных данных'],
    [0,'Неделя ушла на посторонние дела'],[2,'Продан архив из заброшенной системы'],
    [2,'Выкуп за восстановление системы'],[2,'Саботаж для анонимного заказчика']
  ],
  tech:[
    [0,'Неделя без работы'],[1,'Восстановление техники со свалки Боевой зоны'],
    [2,'Заказ по безопасности объекта'],[1,'Ремонт или модификация кибертехники'],
    [1,'Ремонт или модификация оружия'],[1,'Саботаж по заказу клиента']
  ],
  medtech:[
    [1,'Помощь раненому после перестрелки'],[2,'Продажа имплантов после неудачной операции'],
    [1,'Подмена в Trauma Team'],[0,'Бесплатный приём для соседей'],
    [2,'Серьёзная операция для богатого клиента'],[1,'Поставка препаратов заказчику']
  ],
  media:[
    [3,'Выгодная продажа громкого разоблачения'],[2,'Популярная хвалебная статья'],
    [2,'Рекламные тексты'],[2,'Расследование принесло деньги и новых врагов'],
    [0,'Неделя без зацепок'],[3,'Сенсационное разоблачение']
  ],
  lawman:[
    [1,'Несколько мелких задержаний'],[2,'Награда от благодарного горожанина'],
    [0,'Ущерб при задержании вычли из зарплаты'],[1,'Тихая неделя на окладе'],
    [2,'Премия за раскрытие крупной точки сбыта'],[2,'Разгром банды и доля конфиската']
  ],
  exec:[
    [3,'Премия за удачный проект'],[0,'Урезанная премия'],[2,'Обычная зарплата'],
    [3,'Премия за компромат на конкурента'],[3,'Успешный проект для головного офиса'],
    [2,'Перераспределение бюджета после устранения угрозы контракту']
  ],
  fixer:[
    [2,'Продажа информации Медиа'],[2,'Комиссия за концерт Рокербоя'],
    [2,'Доля за поиск редкой вещи'],[0,'Сорванная сделка, пришлось затаиться'],
    [2,'Процент за заказ для Соло или Нетраннера'],[3,'Поставка труднодоступной вещи']
  ],
  nomad:[
    [1,'Легальная перевозка'],[1,'Сопровождение и охрана груза'],
    [1,'Небольшая партия контрабанды'],[2,'Крупная партия контрабанды'],
    [1,'Безопасная перевозка клиента'],[0,'Неделя без рейсов']
  ]
}

const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const validText=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max
export function weeklyJob(role,rank,die){
  if(typeof role!=='string'||!Object.hasOwn(jobs,role)||!within(rank,1,10)||!within(die,1,6))return
  const [tier,title]=jobs[role][die-1]
  return {title,pay:wages[tier][rank<=4?0:rank<=7?1:2]}
}
export function weekResult({role,rank,die,second}){
  const first=weeklyJob(role,rank,die)
  if(second===undefined)return first
  const other=weeklyJob(role,rank,second)
  if(first&&other)return {title:first.title+' + '+other.title,pay:first.pay+other.pay}
}
export function earnWeek(h,role,die,second){
  const rank=roleRank(h,role),row={role,rank,die,month:h.housing.month}
  if(second!==undefined){
    if(moraleRank(h)<8)return {error:'Для двух выплат нужна восьмая модернизация Морального буста.'}
    row.second=second
  }
  const job=weekResult(row)
  if(!job)return {error:'Нужны освоенная роль и результат к6.'}
  if(h.money+job.pay>maxMoney)return {error:'Превышен предел кошелька. Подработка не записана.'}
  h.reputationLog.weeks.push(row)
  h.money+=job.pay
  return job
}
export function undoWeek(h){
  const weeks=h.reputationLog.weeks,row=weeks.at(-1)
  if(!row)return 'Нет подработок для отмены.'
  const {pay}=weekResult(row)
  if(h.money<pay)return 'Для отмены нужно вернуть '+pay+' eb.'
  weeks.pop()
  h.money-=pay
  return ''
}

// Стр. 193–194. Встреча и разборка используют разные правила. Репутация в
// листе всегда неотрицательная, знак применяется только при разборке.
export const audiences=[
  'Нет известности','Очевидцы','Ближайшие друзья','Коллеги и знакомые','Весь район',
  'За пределами района узнают имя','За пределами района узнают в лицо',
  'Отдельные новости','Регулярные заголовки и скримлисты','Скримлисты и ТВ','Весь мир'
]
export const recognized=(level,die)=>within(die,1,10)&&die<level
export function keyEvent(h){
  const events=h.reputationLog.events
  // Равный уровень может пояснить ручную запись, но не вытесняет прежнее событие.
  return events.findLast(e=>e.level===h.reputation&&e.level>e.before)||
    events.find(e=>e.level===h.reputation&&e.level===e.before)
}
export function recordEvent(h,text,level,coward){
  if(!validText(text,240)||!within(level,1,10)||typeof coward!=='boolean')return 'Укажите событие и уровень от 1 до 10.'
  h.reputationLog.events.push({text:text.trim(),level,coward,before:h.reputation})
  if(level>h.reputation)h.reputation=level
  return ''
}
export function undoEvent(h){
  const event=h.reputationLog.events.at(-1)
  if(!event)return 'Нет событий для отмены.'
  if(event.level>event.before&&h.reputation===event.level)h.reputation=event.before
  h.reputationLog.events.pop()
  return ''
}
export function faceBase(h,d){
  const reputation=keyEvent(h)?.coward?-h.reputation:h.reputation
  return {reputation,base:d.effective.КРУТ+reputation-d.penalty}
}
export function faceOff(h,d,die,opponent){
  if(!within(die,1,10)||opponent!==undefined&&!Number.isSafeInteger(opponent))return
  const {base,reputation}=faceBase(h,d),total=base+die
  const result=opponent===undefined?'':total===opponent?'tie':total>opponent?'win':'loss'
  return {reputation,total,result}
}

export function readReputation(raw,month=Number.MAX_SAFE_INTEGER){
  if(raw===undefined)return {events:[],weeks:[]}
  const invalid=()=>{throw Error('Некорректный журнал репутации или подработок Cyberpunk RED.')}
  if(!raw||Array.isArray(raw)||!Array.isArray(raw.events)||!Array.isArray(raw.weeks))invalid()
  const events=Array.from(raw.events,row=>{
    if(!row||Array.isArray(row))invalid()
    const {text,level,coward,before}=row
    if(!validText(text,240)||!within(level,1,10)||!within(before,0,10)||typeof coward!=='boolean')invalid()
    return {text,level,coward,before}
  })
  // Сохраняем ранг на момент подработки. Повышение роли не меняет старый гонорар.
  const weeks=Array.from(raw.weeks,row=>{
    if(!row||Array.isArray(row))invalid()
    const {role,rank,die,month:when,second}=row
    if(!weekResult(row)||!within(when,1,month))invalid()
    return {role,rank,die,month:when,...(second===undefined?{}:{second})}
  })
  return {events,weeks}
}
