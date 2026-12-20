// Набор для миссий, стр. 15–17. При игре по RED применяем уточнения стр. 25–27.
import {netActions,netLimit,roleRank} from './red-role-tables.js'
import {deckInfo} from './red-net-data.js'
import {deckAction,deckProblem} from './red-net.js'

export const scripts=[
  ['move','Ограничение Движения',1,'На 20 раундов СКО уменьшается на 1. При СКО 0 Действие Движения недоступно.'],
  ['shock','Звуковой Шок',1,'Повреждение Уха действует 20 раундов без дополнительного урона.'],
  ['heat','Перегрев',2,'В конце каждого хода цель теряет 4 ПЗ напрямую. Потушить огонь можно действием в ход цели.'],
  ['short','Короткое Замыкание',2,'ГМ выключает три импланта на 20 раундов. Можно выбрать опции, но не базовые конечности, глаза, кибераудио, Нейропорт или его деку.'],
  ['fail','Сбой Киберимпланта',3,'Выключите на 20 раундов имплант со всеми его опциями, кроме Нейропорта или его деки. Нерабочая конечность считается сломанной.'],
  ['bait','Приманка',3,'Пока вас не заметили, направьте Движение цели в начале её следующего хода без явной опасности. Скрипт вас не выдаёт.'],
  ['slow','Замедление',3,'Вычтите 1к6 из СКО на 20 раундов. При СКО 0 Действие Движения недоступно.',1],
  ['burn','Выгорание Синапсов',3,'Нанесите 3к6 прямо по ПЗ цели, без учёта и износа брони.',3],
  ['puppet','Кукла',4,'Управляйте Действием и Движением цели в её следующий ход. Используйте её характеристики и навыки.'],
  ['eject','Извлечение Щепки',4,'Выберите одну щепку и выбросьте в соседнюю клетку. Закрытый или заклеенный разъём блокирует эффект.'],
  ['reset','Сброс Системы',4,'Цель падает и теряет сознание на 20 раундов или до первого урона.']
].map(([id,name,rank,effect,dice])=>({id,name,rank,dc:4+rank*2,effect,dice}))

const validName=name=>typeof name==='string'&&name.length>0&&name.length<=60&&name.trim()===name
const same=(a,b)=>a.toLowerCase()===b.toLowerCase()
const has=(list,name)=>list.some(n=>same(n,name))
const iceLevel=n=>Number.isInteger(n)&&n>=0&&n<=3

export function readTargets(net,raw,h){
  const invalid=()=>{throw Error('Некорректные данные целей Нейропорта.')}
  const {targets=[],locked=[],tried=[],remote=false}=raw
  for(const list of [tried,locked,targets])if(!Array.isArray(list))invalid()
  for(const list of [tried,locked,targets.map(t=>t?.name)]){
    if(!list.every(validName)||new Set(list.map(n=>n.toLowerCase())).size!==list.length)invalid()
  }
  if(typeof remote!=='boolean'||remote&&!targets.length||targets.length&&(!h.edge.enabled||!net.online))invalid()
  net.remote=remote
  net.tried=[...tried]
  net.locked=[...locked]
  net.targets=targets.map(({name,ice,left,direct,noticed})=>{
    if(has(locked,name)||!iceLevel(ice)||!iceLevel(left)||left>ice||direct&&left||
      typeof direct!=='boolean'||typeof noticed!=='boolean')invalid()
    return {name,ice,left,direct,noticed}
  })
  if(targets.filter(t=>t.direct).length>1)invalid()
}

export const hasCable=net=>!!net.targets?.some(t=>t.direct)
export function connectionProblem(h,{name,ice,direct}){
  const net=h.net
  if(!h.edge.enabled||!roleRank(h,'netrunner'))return 'Требуется Нетраннер в эпохе 2070-х.'
  if(!validName(name)||!iceLevel(ice)||typeof direct!=='boolean')return 'Укажите имя цели и число установок Интра-ЛЁД.'
  if(net.targets.some(t=>same(t.name,name)))return 'Эта цель уже подключена.'
  if(has(net.locked,name))return 'После аварийного выхода должен пройти час.'
  if(!net.online){
    const error=deckProblem(h,'enter')
    if(error)return error
  }
  if(direct){
    const deck=deckInfo(net,h.kit,h.gloves,h.chair)
    if(hasCable(net)||!h.kit.neuroport||deck.plugs<1+Number(!deck.integrated))return 'Нужен свободный Личный порт.'
  }
  return noActions(h)
}
const noActions=h=>h.net.meat||h.netSpent>=netLimit(h)?'Нет сетевых действий. Начните новый ход.':''

// Проверки разрешаются после последнего броска, отмена не списывает действие.
export function connectTarget(h,info,firewall,stealth){
  const error=connectionProblem(h,info)
  if(error)return error
  const {name,ice,direct}=info,net=h.net
  if(roleRank(h,'netrunner')<3&&!(firewall>6)){
    h.netSpent++
    return ''
  }
  if(!net.online){
    const error=deckAction(h,'enter')
    if(error)return error
    net.remote=true
  }else h.netSpent++
  net.targets.push({name,ice,direct,left:direct?0:ice,noticed:!stealth})
  return ''
}

export function targetProblem(h,i,action){
  const net=h.net,t=net.targets[i]
  if(!net.online||!t||!roleRank(h,'netrunner'))return 'Нет подключения к цели.'
  if(action==='unsafe'||action==='evict'||action==='notice')return ''
  const error=noActions(h)
  if(error||action==='leave')return error
  if(action==='gate')return t.left?'':'Заслонов не осталось.'
  const script=scripts.find(s=>s.id===action)
  if(!script||script.rank>roleRank(h,'netrunner'))return 'Недостаточный ранг Интерфейса.'
  if(t.left)return 'Сначала преодолейте все Заслоны.'
  if(has(net.tried,t.name))return 'Попытка Скрипта на эту цель уже потрачена в этом ходу.'
  if(script.id==='bait'&&t.noticed)return 'Цель уже заметила подключение.'
  return ''
}

export function targetAction(h,i,action,total){
  const error=targetProblem(h,i,action)
  if(error)return error
  const net=h.net,t=net.targets[i]
  if(action==='notice'){
    t.noticed=true
    return ''
  }
  if(action==='leave'||action==='unsafe'){
    if(action==='unsafe')net.locked.push(t.name)
    net.targets.splice(i,1)
    if(!net.targets.length&&net.remote){
      net.remote=false
      // После отключения бонус Личного порта исчезает. Завершаем сеанс
      // без повторного списания действия и сбрасываем активные программы.
      deckAction(h,'unsafe')
    }
    if(action==='leave')h.netSpent++
    if(t.direct)h.netSpent=Math.min(h.netSpent,netActions(roleRank(h,'netrunner')))
    return ''
  }
  if(!Number.isInteger(total)||action==='evict')return 'Требуется проверка Интерфейса.'
  h.netSpent++
  if(action==='gate'){
    if(total>4+2*t.ice)t.left--
  }else{
    net.tried.push(t.name)
    if(total>scripts.find(s=>s.id===action).dc&&action!=='bait')t.noticed=true
  }
  return ''
}
