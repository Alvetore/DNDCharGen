import {programs,deckInfo,netProblem,presets,factoryIds} from './red-net-data.js'
import {decks} from './red-net-market.js'
import {streetEffects} from './red-street.js'
import {netLimit,roleRank} from './red-role-tables.js'
import {readTargets} from './red-scripts.js'
import {netSkills} from './red-abilities.js'
import {maxMoney,takeHit} from './red-gear.js'
import {activeAcpa} from './red-acpa.js'

function issued(row){
  if(row?.issued===undefined)return {}
  if(row.issued!==true)invalid()
  return {issued:true}
}
const fresh=(id,row)=>({id,active:false,rez:programs.get(id).rez,used:false,attacked:false,...issued(row)})
const empty=()=>({online:false,slide:false,washUsed:false,trapUsed:false,sixUsed:false,meat:false,
  auto:false,deck:'',factory:'',presets:{},loadout:[],backup:[],port:false,remote:false,targets:[],tried:[],locked:[]})
const invalid=()=>{throw Error('Некорректная кибердека Cyberpunk RED.')}
export function readPresets(raw={}){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid()
  const missing={}
  for(const [key,indices] of Object.entries(raw)){
    if(!Object.hasOwn(presets,key)||!Array.isArray(indices)||indices.length>presets[key].ids.length||
      new Set(indices).size!==indices.length)invalid()
    for(const i of indices){
      if(!Number.isInteger(i)||i<0||i>=presets[key].ids.length||programs.get(presets[key].ids[i]).kind==='hardware')invalid()
    }
    missing[key]=[...indices]
  }
  return missing
}
function readLoad(raw,online){
  const {deck=''}=raw
  // Верхняя граница до проверки реальных слотов в netProblem: дека с
  // улучшениями и до 14 внешних установок «Бодивейта» по 2 слота.
  const maxSlots=12
  if(typeof deck!=='string'||deck&&!Object.hasOwn(decks,deck)||
    !Array.isArray(raw.loadout)||raw.loadout.length>maxSlots+14*2)invalid()
  const defenses=new Set()
  const loadout=raw.loadout.map(row=>{
    if(!row||!programs.has(row.id))invalid()
    const {id,active,used,rez,attacked}=row,item=programs.get(id)
    if([active,used,attacked].some(v=>typeof v!=='boolean')||
      !Number.isInteger(rez)||rez<0||rez>item.rez||!active&&rez!==item.rez||
      active&&(!item.rez||!online)||used&&item.kind==='hardware'||
      attacked&&item.kind!=='ice'||!online&&(used||attacked))invalid()
    if(active&&item.kind==='defense'){
      if(!used||defenses.has(id))invalid()
      defenses.add(id)
    }
    return {id,active,rez,used,attacked,...issued(row)}
  })
  const {backup=[]}=raw
  if(!Array.isArray(backup)||backup.length>maxSlots)invalid()
  return {deck,loadout,backup:backup.map(row=>{
    if(!row||!programs.has(row.id)||['hardware','ice'].includes(programs.get(row.id).kind)||
      typeof row.used!=='boolean'||row.used&&!online)invalid()
    return {id:row.id,used:row.used,...issued(row)}
  })}
}
export function readNet(raw,h){
  if(raw===undefined)return empty()
  if(!raw||typeof raw.online!=='boolean'||typeof raw.slide!=='boolean'||raw.slide&&!raw.online)invalid()
  const net={...empty(),...readLoad(raw,raw.online),online:raw.online,slide:raw.slide,presets:readPresets(raw.presets)}
  for(const key of ['washUsed','trapUsed','sixUsed','meat','auto','port']){
    if(raw[key]===undefined)continue
    if(typeof raw[key]!=='boolean')invalid()
    net[key]=raw[key]
  }
  if(net.meat&&net.sixUsed||net.auto&&(!net.online||!net.deck)||net.washUsed&&(!net.online||!installed(net,'quickWash'))||
      net.trapUsed&&(!net.online||!installed(net,'snakeTrap')))invalid()
  if(raw.factory!==undefined&&raw.factory!==''){
    const key=raw.factory
    if(h.fbc?.model!=='wiseman'||typeof key!=='string'||!Object.hasOwn(presets,key)||!raw.custom||
      net.deck||net.backup.length)invalid()
    net.factory=key
    net.custom=readLoad(raw.custom,false)
    const ids=factoryIds(key,net.presets[key])
    if(ids.length!==net.loadout.length||ids.some((id,i)=>net.loadout[i].id!==id))invalid()
  }else if(raw.custom!==undefined)invalid()
  if(Object.keys(net.presets).length&&h.fbc?.model!=='wiseman')invalid()
  readTargets(net,raw,h)
  if(netProblem(net,h.kit,h.gloves,h.chair))invalid()
  return net
}

function restoreCustom(net){
  if(!net.factory)return
  Object.assign(net,net.custom)
  delete net.custom
  net.factory=''
}
// Перед сменой корпуса сохраняем потери программ отдельно от личной деки.
export function leaveFactory(net){
  restoreCustom(net)
  const missing=net.presets
  net.presets={}
  return missing
}
export function toggleDeckPort(h){
  if(h.net.online||!roleRank(h,'netrunner'))return 'Настройка деки доступна вне сети.'
  const port=!h.net.port
  const error=netProblem({...h.net,port},h.kit,h.gloves,h.chair)
  if(!error)h.net.port=port
  return error
}
export function selectDeck(h,key){
  if(!roleRank(h,'netrunner')||h.net.online)return 'Настройка деки доступна вне сети.'
  const next={...h.net}
  restoreCustom(next)
  if(typeof key!=='string')return 'Нет такой кибердеки.'
  if(Object.hasOwn(presets,key)){
    if(h.fbc?.model!=='wiseman')return 'Нужен корпус «Мудрец».'
    next.custom={deck:next.deck,loadout:next.loadout,backup:next.backup}
    next.factory=key
    next.deck=''
    next.loadout=factoryIds(key,next.presets[key]).map(id=>fresh(id))
    next.backup=[]
  }else{
    if(key&&(!Object.hasOwn(decks,key)||!h.kit[key]))return 'Нет такой кибердеки.'
    next.deck=key
  }
  const error=netProblem(next,h.kit,h.gloves,h.chair)
  if(error)return error
  h.net=next
  return ''
}

export function changeProgram(h,id,index){
  if(!roleRank(h,'netrunner')||h.net.online)return 'Настройка деки доступна вне сети.'
  if(h.net.factory)return 'Для изменения программ выберите личный набор.'
  const next=h.net.loadout.slice(),refund=index!==undefined
  if(refund){
    if(!Number.isInteger(index)||!next[index])return 'Нет такой программы.'
    id=next[index].id
    next.splice(index,1)
  }else{
    if(!programs.has(id))return 'Нет такого товара.'
    if(!deckInfo(h.net,h.kit).base)return 'Купите кибердеку на Ночном рынке.'
    next.push(fresh(id))
  }
  const item=programs.get(id),money=h.money+(refund?h.net.loadout[index].issued?0:item.price:-item.price)
  if(money<0)return 'Не хватает '+(-money)+' eb.'
  if(money>maxMoney)return 'Сумма превышает предел кошелька.'
  const problem=netProblem({...h.net,loadout:next},h.kit,h.gloves,h.chair)
  if(problem)return problem
  h.money=money
  h.net.loadout=next
  return ''
}

export function newNetTurn(h){
  h.netSpent=0
  h.net.tried=[]
  h.net.slide=false
  h.net.sixUsed=false
  h.net.meat=false
  for(const row of h.net.loadout){
    if(!programs.get(row.id).once)row.used=false
    row.attacked=false
  }
  for(const row of h.net.backup)if(!programs.get(row.id).once)row.used=false
}
export const installed=(net,id)=>net.loadout.some(row=>row.id===id)
export function destroyProgram(h,index,randomEffect=false){
  const net=h.net,row=net.loadout[index]
  if(!roleRank(h,'netrunner')||!net.online||!Number.isInteger(index)||!row||programs.get(row.id).kind==='hardware')
    return 'Выберите программу.'
  if(randomEffect&&installed(net,'snakeTrap')&&!net.trapUsed){
    net.trapUsed=true
    return 'Змееловка заблокировала эффект. Программа сохранена.'
  }
  if(net.factory){
    // В резерве храним номера исходных копий, чтобы дубликаты не воскресали при смене деки.
    const lost=net.presets[net.factory]??=[]
    const position=presets[net.factory].ids.map((_,i)=>i).filter(i=>!lost.includes(i))[index]
    lost.push(position)
  }
  net.loadout.splice(index,1)
  if(programs.get(row.id).kind!=='ice'&&net.loadout.some(p=>p.id==='backup')){
    net.backup.push({id:row.id,used:row.used,...issued(row)})
    return 'Копия сохранена на резервном диске.'
  }
  return 'Программа уничтожена.'
}
export function restorePrograms(h){
  if(!roleRank(h,'netrunner')||!h.net.backup.length)return 'Резервный диск пуст.'
  if(h.netSpent||h.net.sixUsed)return 'Восстановление требует мясного действия. Начните новый ход.'
  const restored=h.net.backup.map(p=>({...fresh(p.id,p),used:p.used}))
  h.net.loadout.push(...restored)
  h.net.backup=[]
  h.netSpent=netLimit(h)
  h.net.meat=true
  return 'Программы восстановлены.'
}
export function netBonus(net,skill){
  return net.loadout.filter(row=>row.active&&row.rez&&programs.get(row.id).skill===skill).length*2
}
const noActions='Нет сетевых действий. Начните новый ход.'
export function extraNetAction(h){
  if(!roleRank(h,'netrunner')||!h.net.online||!streetEffects(h).six)return 'Нужна активная Шестистволка и вход в сеть.'
  if(h.net.sixUsed||h.net.meat||!h.netSpent||h.loss>=999)return 'Дополнительное действие сейчас недоступно.'
  h.netSpent--
  h.loss++
  h.net.sixUsed=true
  return ''
}
export function interfaceProblem(h,skill){
  if(!roleRank(h,'netrunner')||!h.net.online||!netSkills.includes(skill))return 'Нет доступа к Интерфейсу.'
  if(skill==='Подкат'&&h.net.slide)return 'Подкат доступен раз за ход.'
  if(skill==='Плащ'&&h.net.washUsed)return 'С Быстрой мойкой Плащ доступен раз за нетран.'
  if(!h.edge.enabled&&skill==='Сканер'&&(h.netSpent||h.net.sixUsed))return 'Сканер требует мясного действия вместо сетевых.'
  if(h.netSpent>=netLimit(h))return noActions
  return ''
}

export function deckProblem(h,action,index){
  const net=h.net
  if(!roleRank(h,'netrunner'))return 'Требуется роль Нетраннер.'
  if(action==='enter'){
    if(activeAcpa(h))return 'Перед входом в сеть покиньте силовую броню.'
    if(net.online)return 'Уже в сети.'
    const deck=deckInfo(net,h.kit,h.gloves,h.chair)
    if(!deck.base)return 'Нужна кибердека.'
    if(!h.kit.link&&!h.kit.neuroport||!deck.integrated&&deck.plugs<1)return 'Нужны нейролинк и свободный интерфейсный разъём.'
    if(index!==undefined&&(!Number.isInteger(index)||index<0||index>deck.starts))return 'Проверьте число программ при входе.'
  }else if(!net.online)return 'Сначала войдите в сеть.'
  if(net.targets.length&&['leave','unsafe'].includes(action))return 'Сначала отключитесь от Нейропортов целей.'
  if(action==='unsafe')return ''
  const row=net.loadout[index],item=row&&programs.get(row.id)
  if(action==='attack'&&item?.kind==='ice'){
    if(!row.active||!row.rez)return 'Чёрный лёд неактивен или нецелостен.'
    return row.attacked?'Чёрный лёд уже атаковал в этом раунде.':''
  }
  if(h.netSpent>=netLimit(h))return noActions
  if(action==='enter'||action==='leave')return ''
  if(!Number.isInteger(index)||!item||item.kind==='hardware')return 'Нет такой программы.'
  if(action==='stop')return row.active?'':'Программа не запущена.'
  if(row.active)return 'Программа уже запущена.'
  if(action!==(item.kind==='attack'?'attack':'activate'))return 'Недоступное действие.'
  if(row.used)return item.once?'Копия уже использована в этом нетране.':'Копия уже использована в этом раунде.'
  if(item.kind==='defense'&&net.loadout.some(p=>p.id===item.id&&p.active))return 'Сначала отключите другую копию этой защиты.'
  return ''
}

// Программы чёрного льда действуют самостоятельно. Игрок тратит действие
// на запуск или остановку, но не на бросок самого льда.
export function deckAction(h,action,index){
  const error=deckProblem(h,action,index)
  if(error)return error
  const net=h.net,row=net.loadout[index]
  if(action==='attack'&&programs.get(row.id).kind==='ice'){
    row.attacked=true
    return ''
  }
  if(action!=='unsafe')h.netSpent++
  if(action==='enter'){
    const {model,key}=deckInfo(net,h.kit,h.gloves,h.chair)
    net.online=true
    if(!net.deck&&!net.factory){
      net.auto=true
      net.deck=key
    }
    if(index)for(const p of net.loadout.filter(p=>p.id===model.start).slice(0,index)){
      p.active=true
      p.used=true
    }
  }
  else if(action==='leave'||action==='unsafe'){
    net.online=false
    net.slide=false
    if(net.auto)net.deck=''
    net.auto=net.trapUsed=net.washUsed=false
    net.loadout=net.loadout.map(p=>fresh(p.id,p))
    for(const row of net.backup)row.used=false
  }else if(action==='stop'){
    row.active=false
    row.rez=programs.get(row.id).rez
  }else{
    row.active=action==='activate'
    row.used=true
  }
  return ''
}

export function netHit(h,target,amount){
  if(!roleRank(h,'netrunner')||!h.net.online||!Number.isInteger(amount)||amount<1||amount>999)return 'Проверьте величину урона.'
  const {loadout}=h.net
  if(Number.isInteger(target)){
    const row=loadout[target]
    if(!row?.active||!row.rez)return 'Программа неактивна или нецелостна.'
    row.rez=Math.max(0,row.rez-amount)
    return programs.get(row.id).name+' · ЦЕЛ '+row.rez
  }
  if(!['program','ice','other'].includes(target))return 'Проверьте источник урона.'
  const running=id=>loadout.find(p=>p.id===id&&p.active&&p.rez)
  const shield=running('shield')
  if(target==='program'&&shield){
    shield.rez=0
    return 'Щит блокирует эффект · ЦЕЛ 0'
  }
  const damage=Math.max(0,amount-(running('armor')?4:0))
  if(damage)takeHit(h,'body',damage,'direct')
  return 'Урон по мозгу · '+damage+' ПЗ'
}
