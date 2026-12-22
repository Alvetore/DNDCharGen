import {blackApps} from './red-black-gear.js'

// Interface Kr45n1y v2.0, стр. 68–69, 131–139, 270. Одна конфигурация на модель,
// включая варианты, установленные в перчатку, кресло или умные уши.
export const qualities=['Плохое','Стандартное','Отличное']
export const devices={
  agent:{name:'Агент',quality:1},
  internalAgent:{name:'Внутренний агент',quality:1,internal:true},
  watchMan:{name:'Psiberstuff Watch-Man',quality:1,internal:true,screen:true},
  doubleAgent:{name:'Segotari Double Agent',price:50,quality:0,tip:'Два экрана, камера и микрофон.'},
  merlyn:{name:'Wyzard Technologies Merlyn',price:1000,quality:2,tip:'Часы с голограммой, камерой, микрофоном и фонариком. Гардероб и стиль +1, пока надеты.'},
  gradeA:{name:'Zetatech Grade A',price:100,quality:1,tip:'Сенсорный экран, камера, микрофон и фонарик.'},
  gradePlus:{name:'Zetatech Grade A-Plus',price:500,quality:2,tip:'Голограмма, камера, микрофон и фонарик. Качество по сводке на стр. 138.'},
  pir2:{name:'EBM PiR2',price:500,quality:2,internal:true},
  brainGen:{name:'MediaWare BrainGen',price:50,quality:0,internal:true},
  drake:{name:'Raven Microcybernetics Drake',price:100,quality:1,internal:true},
  neuron:{name:'Rocklin Augmentics Neuron',price:1000,quality:2,internal:true,screen:true,tip:'Проекция в поле зрения без Хирона.'}
}
export const apps={
  ...blackApps,
  askSasha:{name:'Сразу Спроси Сашу',page:135,tip:'Устанавливается при первом подключении к CitiNet. Через этот поисковик САИИ Агента собирает сведения для отчётов и отвечает на запросы.'},
  babel:{name:'Вавилон Чат',page:135,tip:'Мессенджер для сообщений и видеозвонков. Предустановлен на Агентах. Темы, эмоции и эффекты камеры приобретаются отдельно.'},
  garden:{name:'Garden',page:136,tip:'Читайте публикации и оставляйте комментарии в Дата Пуле. Собственная страница Garden Patch позволяет публиковать материалы от своего имени.'},
  zMail:{name:'Z-Почта',page:137,tip:'Почтовое приложение Агента для отправки и получения писем с вложениями через городскую сеть.'},
  sendMe:{name:'КиньМне!',price:10,page:135,tip:'Оплата в магазинах и переводы между Агентами с этим приложением.'},
  moreAI:{name:'Больше САИИ',price:100,page:135,tip:'Поиск информации +3 вместо +2. Ziggurat получает отчёты об использовании.'},
  inspirer:{name:'Вдохновитель',price:50,page:136,tip:'Подписка на месяц. После часа занятий за неделю до терапии бросьте 1к10. Чётный результат сокращает курс на день, нечётный продлевает его на день.'},
  elfTracker:{name:'Эльф-Трекер Elflines Online',price:50,page:136,tip:'Подключите игровой аккаунт, чтобы следить за состоянием эльфа, торговать, читать чат, собирать рейды и искать убийц персонажей.'},
  husTool:{name:'HusTool',price:20,page:136,tip:'Поручение занимает 30 минут плюс дорога. Бросьте 1к10. На 1 заказ срывается без оплаты. На 2–10 вы получите 10 eb. На 10 дополнительно определите случайную встречу по основной книге, стр. 417.'},
  roach:{name:'Шевелись, Плотва!',price:20,page:136,tip:'Пиксельная аркада от CDP S.A. на Агенте. Управляя цифровой лошадью, игрок уворачивается от монстров, прыгает через препятствия и собирает морковь. Облики приобретаются отдельно.'},
  alarmBox:{name:'Охранный Бокс',price:50,page:136,tip:'Только внешний Агент. Оставьте его в центре комнаты до 20 × 20 м на 5 минут. Шум, вспышка света или движение постороннего вызовут тревогу. Скрытность СЛ13 позволяет пройти незамеченным.'},
  palmScanner:{name:'Сканер отпечатков ладони',price:20,page:68,tip:'Вблизи нужны 3 действия с проверкой Драки СЛ13, можно с перерывами. Если цель обездвижена, успех автоматический. Для следов на поверхности нужен полный отпечаток или 5 разных фрагментов, Криминология СЛ13 на каждый.'},
  retinaScanner:{name:'Ретинальный сканер',price:50,page:69,tip:'Для открытого глаза вблизи нужны 5 действий с проверкой Драки СЛ13, можно с перерывами. Если цель обездвижена, успех автоматический. Внутреннему Агенту нужно Микровидео в киберглазе или смарт-очках.'},
  shiningFinger:{name:'Сияющий палец',price:50,page:270,tip:'Подписка на развлекательный сервис для взрослых. Просмотр на экране или в очках виртуальности. Первый месяц оплачен при покупке, за каждый следующий спишите 50 eb вручную.'}
}
export function agentOffers(offer,implants){
  for(const [id,m] of Object.entries(devices)){
    if(!m.price)continue
    const details={sources:{interface:137},tip:(m.internal?'ТЦ. Внутренний Агент. ':'')+
      qualities[m.quality]+' качество. Поиск информации +2. '+(m.tip||'Для видео нужен Хирон или внешний экран.')}
    if(m.internal)implants('audio',[[id,m.name,m.price,3,details]])
    else offer('devices',id,m.name,m.price,details)
  }
  offer('devices','agentTool','Взломщик',500,{sources:{interface:135},tip:'Специальный инструмент для проверки Электроники/безопасности. Функции обычного Агента недоступны.'})
  for(const [id,a] of Object.entries(apps))if(a.price)
    offer('apps',id,a.name,a.price,{agentApp:true,sources:a.sources||{interface:a.page},tip:a.tip,alias:a.alias,category:a.category})
}

export const profileFields={name:60,voice:100,traits:320}
const model=id=>typeof id==='string'&&Object.hasOwn(devices,id)
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
export function readAgent(raw,h){
  const invalid=()=>{throw Error('Некорректный Агент Cyberpunk RED.')}
  const s={selected:'',profiles:{},apps:{},outfit:false,watch:false,armed:false,paidMonth:0,usedInspirer:false,therapyRoll:0}
  if(raw===undefined){
    if(h&&Object.keys(apps).some(id=>h.kit[id]))invalid()
    return s
  }
  if(!record(raw)||raw.selected!==''&&!model(raw.selected)||!record(raw.profiles)||!record(raw.apps))invalid()
  s.selected=raw.selected
  for(const [id,profile] of Object.entries(raw.profiles)){
    if(!model(id)||!record(profile))invalid()
    s.profiles[id]={}
    for(const [key,value] of Object.entries(profile)){
      if(!Object.hasOwn(profileFields,key)||typeof value!=='string'||value.length>profileFields[key])invalid()
      s.profiles[id][key]=value
    }
  }
  for(const [id,key] of Object.entries(raw.apps)){
    if(!Object.hasOwn(apps,id)||!apps[id].price||!model(key)||h.kit[id]!==1||id==='alarmBox'&&devices[key].internal)invalid()
    s.apps[id]=key
  }
  for(const id of Object.keys(apps))if(h.kit[id]&&!s.apps[id])invalid()
  for(const key of ['outfit','watch','armed','usedInspirer']){
    if(typeof raw[key]!=='boolean')invalid()
    s[key]=raw[key]
  }
  if(s.armed&&(!s.apps.alarmBox||!h.kit[s.apps.alarmBox])||s.watch&&!h.kit.merlyn||s.usedInspirer&&!s.apps.inspirer)invalid()
  if(!Number.isSafeInteger(raw.paidMonth)||raw.paidMonth<0||raw.paidMonth>h.housing.month||
     !!raw.paidMonth!==!!s.apps.inspirer||!Number.isInteger(raw.therapyRoll)||raw.therapyRoll<0||raw.therapyRoll>10)invalid()
  s.paidMonth=raw.paidMonth
  s.therapyRoll=raw.therapyRoll
  return s
}

export function agentInfo(h,count){
  const available=Object.keys(devices).filter(id=>count[id])
  const s=h.agent
  const key=available.includes(s.selected)?s.selected:available[0]
  const active=Object.keys(s.apps).filter(id=>s.apps[id]===key&&(id!=='inspirer'||s.paidMonth===h.housing.month))
  const device=devices[key]
  return {available,key,device,active,search:key?active.includes('moreAI')?3:2:0,
    style:(key&&s.outfit?2:0)+(s.watch&&count.merlyn?1:0),
    video:!!device&&(!device.internal||!!device.screen||!!count.chyron)}
}
export function assignApp(h,agent,id,op){
  if(!Object.hasOwn(apps,id)||!apps[id].price)return 'Неизвестное приложение.'
  const s=h.agent
  if(op==='remove'){
    delete s.apps[id]
    if(id==='inspirer'){
      s.paidMonth=0
      s.usedInspirer=false
    }
    if(id==='alarmBox')s.armed=false
    return ''
  }
  if(op==='buy'&&s.apps[id])return 'Приложение уже куплено. Перенести его можно на листе Агента.'
  if(op==='move'&&!s.apps[id]||!['buy','move'].includes(op))return 'Нет такого приложения.'
  if(!agent.key)return 'Сначала купите или подключите Агент.'
  if(id==='alarmBox'&&agent.device.internal)return 'Охранный Бокс работает только на внешнем Агенте.'
  if(id==='alarmBox')s.armed=false
  if(id==='inspirer'&&op==='buy')s.paidMonth=h.housing.month
  s.apps[id]=agent.key
  return ''
}
export function renewInspirer(h,agent){
  const price=apps.inspirer.price
  if(!agent.key||h.agent.apps.inspirer!==agent.key)return 'Выберите Агент с Вдохновителем.'
  if(h.agent.paidMonth===h.housing.month)return 'Подписка уже оплачена.'
  if(h.money<price)return 'Недостаточно денег для продления.'
  h.money-=price
  h.agent.paidMonth=h.housing.month
  h.agent.usedInspirer=false
  return ''
}
export const courseDays=h=>!h.agent.therapyRoll?7:h.agent.therapyRoll%2?8:6

// Игровые проверки по таблицам на стр. 134–135.
export const accessDC={remote:[17,21,24],direct:[15,17,21]}
export const commandTime=['1 мин 3 с','2 мин','6 мин']
export function agentCheck(d,{mode,quality,intel,tool,visible,whistle,task,dc}){
  const base=d.bases['Электроника/безопасность']
  if(mode==='detect')return Number.isSafeInteger(dc)&&dc>0?{base,dc}:{error:'Укажите результат исходной проверки.'}
  if(typeof mode!=='string'||!Object.hasOwn(accessDC,mode)||!Number.isInteger(quality)||!qualities[quality]||!Number.isInteger(task)||!commandTime[task])
    return {error:'Проверьте параметры сцены.'}
  if(mode==='remote'&&!visible)return {error:'Нужен внешний Агент в пределах 20 м и в поле зрения.'}
  const usingTool=mode==='remote'||tool
  if(usingTool&&!d.gear.count.agentTool)return {error:'Нужен Взломщик.'}
  const bonus=usingTool&&whistle?d.ranks.netrunner||0:0
  return {base:base+(intel?2:0)+bonus,bonus,dc:accessDC[mode][quality],time:commandTime[task]}
}
