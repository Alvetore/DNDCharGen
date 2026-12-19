import {housingBill,lifestyles} from './red-housing.js'
import {prices,quoteProject} from './red-workshop.js'
import {takeHit} from './red-gear.js'

// Interface Kr45n1y v2.0, «Круши свои вещи», стр. 17–26.
// Дополнительное состояние ведётся для выбранных экземпляров. Оно независимо
// от износа ОС, ПЗ и ПСП и не меняет цены отмены покупок на Ночном рынке.
export const conditions={ok:'Исправно',damaged:'Повреждено',broken:'Разрушено',lost:'Не подлежит ремонту'}
export const purposes={
  own:'Своё снаряжение',other:'Чужое снаряжение',netrunner:'Костюм или очки виртуальности',
  media:'Для работы Медиа',rockerboy:'Для выступлений Рокербоя',exec:'Закреплено за командой Менеджера',
  medtech:'Выдано по роли Медтеха',nomad:'Транспорт или тюнинг по Мото'
}
const basic='Основы техники',electronic='Электроника/безопасность',cyber='Кибертехника',gun='Оружейная техника'
// Название, навык обслуживания, таблица неисправностей, навык управления.
export const upkeepTypes={
  gear:['Снаряжение',basic,'gear'],
  electronics:['Электроника',electronic,'gear'],
  armor:['Броня',basic,'armor'],
  weapon:['Огнестрельное оружие',gun,'weapon'],
  blade:['Холодное оружие и луки',gun,'weapon'],
  explosive:['Метательная взрывчатка',gun,'weapon'],
  deck:['Кибердека',electronic,'deck'],
  limb:['Киберконечности и связанное боргирование',cyber,'limb'],
  sense:['Кибераудио, кибероптика и связанное боргирование',cyber,'sense'],
  implant:['Внутренние, внешние и стилевые импланты',cyber,'implant'],
  neural:['Нейролинк',cyber,'neural'],
  skeleton:['Эндоскелет',cyber,'frame'],
  frame:['Экзоскелет',basic,'frame'],
  chair:['Киберкресло',basic,'frame'],
  drone:['Дрон',electronic,'drone'],
  air:['Воздушный транспорт','Авиатехника','vehicle','Пилотирование'],
  ground:['Наземный транспорт','Автомеханика','vehicle','Вождение'],
  sea:['Водный транспорт','Судоремонт','vehicle','Судовождение']
}

// Нулевой срок означает отдельное событие, например следующую атаку.
const minute=20,hour=60*minute,day=24*hour
export const timeSteps=[[1,'Раунд'],[minute,'Минута'],[hour,'Час'],[day,'Сутки']]
const concentration=['Концентрация',13,'Задуманная проверка также провалена.']
const shock=[0,'Получите 5 урона напрямую по ПЗ.','damage']
export const malfunctions={
  armor:[
    [day,'При каждом повреждении брони теряется ещё 1 ОС.'],
    [day,'При критической травме защищённой зоны броня спадает.'],
    [day,'Каждое попадание снимает 1 ПЗ напрямую и 1 ОС даже без пробития.'],
    [day,'Штраф брони увеличен на 1, даже если его не было.'],
    [minute,'Против выстрелов и взрывов учитывайте половину ОС.'],
    [day,'При первом повреждении дополнительно теряются 2 ОС.']
  ],
  deck:[
    [0,'У выбранной программы следующий бонус к Интерфейсу становится штрафом.'],
    [0,'При следующем отключении уничтожьте случайную программу.'],
    [0,'Случайный чёрный лёд атакует вас в следующем раунде. Если льда нет, случайная программа отключается на минуту.'],
    [0,'При следующем уроне в сети, даже если его удалось снизить, проверьте разъём.',[electronic,15,'Небезопасное отключение.']],
    [0,'При следующем входе дека пищит минуту или до уничтожения.'],
    [0,'Минуту после входа доступно на одно сетевое действие меньше, минимум одно. Повторный вход не помогает.']
  ],
  limb:[
    [minute,'Одна опция конечности недоступна, даже если уже была включена.'],
    [minute,'Нервный тик выдаёт намерения. Социальные навыки −2.'],
    [0,'Проверьте, удаётся ли контролировать конечность.',['Концентрация',15,'Киберрука роняет предмет, кибернога приводит к падению.']],
    [hour,'Если на проверке с этой конечностью выпадет 10 на к10, получите «Разрыв мышц».'],
    [0,'Невольный удар по ближайшей цели. Бросьте атаку Дракой.'],
    [minute,'Киберрука не может бросать и поднимать вещи. Кибернога даёт СКО −1 до минимума 1.']
  ],
  sense:[
    [minute,'Зрение или слух −1 до очистки за действие или истечения срока.'],
    [minute,'Оптика даёт −1 к оценке пространства, аудио даёт −1 к равновесию.'],
    [hour,'Вместо цвета видны оттенки одного тона или слышен постоянный звон.'],
    [hour,'Нет беспроводной связи с внешними устройствами, включая Агента.'],
    [1,'Отключённый модуль включается сам. Отключить его нельзя. Зрение или слух −2.'],
    [hour,'Нельзя узнавать людей по лицу для оптики или по голосу для аудио.']
  ],
  implant:[
    [day,'Тошнота. Сопротивление пыткам/наркотикам −2.'],shock,
    [hour,'Пропадают бонусы к Гардеробу и стилю и Уходу за собой. Социальные навыки −2.'],
    [1,'Перед каждой проверкой требуется Концентрация.',concentration],
    [day,'Мышцы и каркас дают +1 к броскам от смерти, подкожная броня не восстанавливается. Остальные импланты этого типа отключаются.'],
    [day,'При критической травме в месте установки получите ещё 5 урона по ПЗ.']
  ],
  neural:[
    [day,'Концентрация −4.'],
    [0,'Случайная опция меняет состояние на противоположное. Вернуть обратно можно за действие.'],
    [1,'Перед каждой проверкой требуется Концентрация.',concentration],
    [minute,'Опьянение. Все проверки −2.'],
    [hour,'Проверки на основе ИНТ −1.'],
    [minute,'Говорить связно невозможно.']
  ],
  drone:[
    [0,'Следующая атака направлена на союзника.'],
    [hour,'Все цели распознаются либо как друзья, либо как враги. Решает рефери.'],
    [hour,'За пределами 2 м от передатчика дрон отключается.'],
    [day,'Для противодействия дрону с помощью Электроники/безопасности требуется одно действие вместо пяти минут.'],
    [minute,'Одна опция перестаёт работать.'],
    [hour,'Половина СКО дрона с округлением вверх.']
  ],
  gear:[
    [day,'Проверки с предметом −1.'],shock,
    [0,'После следующего использования предмет будет разрушен.','break'],
    [minute,'Проверки с предметом −2.'],
    [hour,'Не работает одна функция на выбор рефери.'],
    [0,'Скрытый дефект. Образ жизни и проверка навыка не позволяют обслужить предмет. Снятие согласуйте с рефери.','blocked']
  ],
  frame:[
    [minute,'После перемещения рефери сдвигает вас на клетку влево или вправо.'],shock,
    [hour,'Каркас не усиливает ТЕЛО, но ПЗ, порог и спасбросок сохраняются. У кресла СКО −1.'],
    [minute,'Проверки на основе РЕФ и ЛВК −1.'],
    [hour,'Скрытность −2, если вы не сохраняете полную неподвижность.'],
    [day,'Эндоскелет даёт −2 к Сопротивлению пыткам/наркотикам. Внешний каркас и кресло оставляют пахучий след.']
  ],
  vehicle:[
    [day,'При каждом запуске двигателя требуется проверка управления.',['drive',15,'Двигатель не запустился. Действие потрачено.']],
    [minute,'Вспомогательные системы включаются сами.'],
    [hour,'Боевая и дорожная скорости уменьшаются вдвое с округлением вверх.'],
    [day,'По запросу рефери проверьте управление.',['drive',15,'Транспорт заглох. Повторный запуск требует действия.']],
    [hour,'Проверки управления транспортом −2.'],
    [hour,'Любое попадание считается ударом в слабое место. Урон после ОС удваивается.']
  ],
  weapon:[
    [minute,'Урон оружия −1к6.'],
    [0,'Следующая атака перенаправлена на союзника в пределах 6 м от цели. Холодное оружие выпадает. Взрывчатка падает под ноги, бросьте атаку для СЛ Уклонения.'],
    [0,'Следующая атака этим оружием −2.'],
    [minute,'Оружие не наносит критических травм.'],
    [0,'После следующей атаки оружие заклинит. Метательный заряд не сработает, его можно подобрать.'],
    [0,'Боеприпасы в оружии уничтожены.']
  ]
}
const has=(t,k)=>typeof k==='string'&&Object.hasOwn(t,k)
const between=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
const text=(s,n)=>typeof s==='string'&&!!s.trim()&&s.length<=n&&!/[\u0000-\u001f]/.test(s)
export function faultDetails(item,face){
  const [,,table,drive]=upkeepTypes[item.type]
  if(face===6&&item.type==='blade')return [minute,'Качество падает до низкого. Уже некачественное оружие временно не работает.']
  if(face===6&&item.type==='explosive')return [0,'Заряд взорвался и не подлежит ремонту.','lost']
  if(face===6&&table==='frame'&&item.type!=='skeleton')return [0,'Утечка оставляет пахучий след за каркасом или креслом.']
  const [time,label,effect]=malfunctions[table][face-1]
  if(effect?.[0]==='drive')return [time,label,[drive,...effect.slice(1)]]
  return [time,label,effect]
}
function itemData(source){
  if(!record(source))return
  const {name,type,price,purpose,state}=source
  if(!text(name,120)||!has(upkeepTypes,type)||!between(price,0,999999999)||!has(conditions,state)||!has(purposes,purpose))return
  return {name:name.trim(),type,price,purpose,state}
}
export function readUpkeep(raw=[],month=Number.MAX_SAFE_INTEGER){
  const invalid=()=>{throw Error('Некорректный журнал обслуживания Cyberpunk RED.')}
  if(!Array.isArray(raw))invalid()
  return Array.from(raw,source=>{
    const item=itemData(source)
    if(!item||!between(source.serviced,0,month)||!between(source.field,0,2000)||!Array.isArray(source.faults)||
      source.faults.length&&item.state!=='damaged'||source.field&&!source.faults.length)invalid()
    const faults=Array.from(source.faults,f=>{
      if(!record(f)||!between(f.face,0,6))invalid()
      if(!f.face){
        if(!text(f.note,240)||f.left!==0)invalid()
        return {face:0,left:0,note:f.note}
      }
      const [limit,,effect]=faultDetails(item,f.face)
      if(effect==='lost'||!between(f.left,limit?1:0,limit))invalid()
      return {face:f.face,left:f.left}
    })
    return {...item,serviced:source.serviced,field:source.field,faults}
  })
}

export function trackUpkeep(h,source){
  const item=itemData(source)
  if(!item)return 'Укажите название до 120 символов, тип, владельца и целую цену от 0 до 999 999 999 eb.'
  h.upkeep.push({...item,serviced:0,field:0,faults:[]})
  return ''
}
export function setCondition(item,state){
  if(!has(conditions,state))return 'Выберите состояние.'
  item.state=state
  if(state!=='damaged'){
    item.faults=[]
    item.field=0
  }
  return ''
}
export function addFault(item,face,note=''){
  if(item.state!=='damaged'||item.field)return 'Для неисправности нужен повреждённый предмет без временной починки.'
  if(!between(face,0,6)||!face&&!text(note,240))return 'Выберите результат к6 или введите неисправность до 240 символов.'
  if(!face)item.faults.push({face,left:0,note:note.trim()})
  else{
    const [left,,action]=faultDetails(item,face)
    if(action==='lost')return setCondition(item,'lost')
    item.faults.push({face,left})
  }
  return ''
}
export function resolveFault(h,item,index,apply=false){
  const f=item.faults[index]
  if(!f||!Number.isInteger(index))return 'Неисправность не найдена.'
  if(apply){
    if(item.field||!f.face)return 'Эффект недоступен.'
    const effect=faultDetails(item,f.face)[2]
    if(effect==='break')return setCondition(item,'broken')
    if(effect!=='damage')return 'Эффект отмечается вручную.'
    takeHit(h,'body',5,'direct')
  }
  item.faults.splice(index,1)
  if(!item.faults.length)item.field=0
  return ''
}
export function advanceUpkeep(h,rounds){
  if(!timeSteps.some(([n])=>n===rounds))return 'Укажите срок.'
  for(const item of h.upkeep){
    // Пока действует полевая починка, отложенные неисправности вернутся позже.
    const elapsed=Math.max(0,rounds-item.field)
    item.field=Math.max(0,item.field-rounds)
    item.faults=item.faults.filter(f=>!f.left||(f.left-=elapsed)>0)
  }
  return ''
}
export function upkeepValue(item){
  if(item.state==='ok')return item.price
  if(item.state==='lost')return 0
  const i=prices.findLastIndex(([amount])=>amount<=item.price)
  return prices[i-(item.state==='broken'?2:1)]?.[0]||0
}
const rates=[
  [0,0,13,'30 мин','15 мин'],[500,20000,15,'1 ч','30 мин'],
  [1000,50000,17,'3 ч','1 ч 30 мин'],[5000,100000,21,'1 день','½ дня']
]
const tiers=Object.keys(lifestyles)
export function upkeepRule(h,d,item){
  const {price,purpose,type}=item
  const [,skill,group]=upkeepTypes[type],ranks=d.ranks
  const vehicle=group==='vehicle'||group==='drone'
  const tier=rates.findLastIndex(rule=>price>=rule[vehicle?1:0])
  const [,,dc,time,half]=rates[tier]
  const life=tiers.indexOf(housingBill(h,d).paidLife)
  const personal=purpose!=='other'
  const exempt=['exec','medtech','nomad'].includes(purpose)&&!!ranks[purpose]
  const boost=personal&&!!(ranks.tech||(['armor','weapon'].includes(group)&&(ranks.lawman||ranks.solo))||
    ranks.netrunner&&type==='deck'||['netrunner','media','rockerboy'].includes(purpose)&&ranks[purpose])
  const blocked=item.faults.some(f=>f.face&&faultDetails(item,f.face)[2]==='blocked')
  const covered=personal&&!blocked&&(exempt||life>=0&&life+Number(boost)>=tier)
  return {skill,dc,time,half,covered,exempt,blocked,boost,required:lifestyles[tiers[tier]][0]}
}
function repair(item,skill){
  const vehicle=upkeepTypes[item.type][2]==='vehicle'
  const price=vehicle?0:item.price>=10000?item.price:prices.findLast(([n])=>n<=item.price)?.[0]||10
  return quoteProject({kind:'repair',price,skill,damage:vehicle?'destroyed':''})
}
export function upkeepCheck(h,d,item,op,value){
  const rule=upkeepRule(h,d,item),{skill,dc,time,half}=rule
  const base=d.bases[skill]
  if(op==='inspect'){
    if(value!==undefined&&!between(value,-999,999))return {error:'Введите целый итог Фальсификации.'}
    return {op,skill,base,dc:value??13,time:'1 мин · 20 раундов',auto:value===undefined&&d.ranks.fixer>=4}
  }
  if(op==='fault'){
    const f=item.faults[value]
    const check=f?.face&&faultDetails(item,f.face)[2]
    if(item.field||!Array.isArray(check))return {error:'Для этой неисправности проверка недоступна.'}
    return {op,skill:check[0],base:d.bases[check[0]],dc:check[1],penaltyText:check[2]}
  }
  if(item.state==='lost')return {error:'Предмет не подлежит ремонту.'}
  if(op==='repair'&&item.state==='broken')return {op,skill,base,...repair(item,skill)}
  if(op==='service'&&item.state!=='broken'){
    if(rule.blocked)return {error:'Скрытый дефект мешает обслуживанию. Согласуйте его устранение с рефери.'}
    return {op,skill,base,dc,time,half,auto:rule.covered}
  }
  if(op==='field'&&item.faults.length&&!item.field&&d.ranks.tech&&d.training.active.field)
    return {op,skill,base,dc,time:'1 действие',field:d.training.active.field*10*minute}
  return {error:'Недоступная работа.'}
}
export function finishUpkeep(h,item,plan,total){
  if(!h.upkeep.includes(item)||!plan||plan.error||!plan.auto&&!Number.isSafeInteger(total))return
  const success=!!plan.auto||total>plan.dc
  if(success){
    if(plan.op==='service'){
      item.serviced=h.housing.month
      setCondition(item,'ok')
    }
    if(plan.op==='repair')setCondition(item,'ok')
    if(plan.op==='field')item.field=plan.field
  }
  return {success,time:plan.auto?'':!success&&plan.half?plan.half:plan.time||''}
}
