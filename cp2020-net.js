import {calculateCP,isCP} from './cp2020.js'
import {catalog} from './cp2020-market.js'
import {demonPrograms,deckSpeed} from './cp2020-demons.js'
import {routeValues} from './cp2020-ldl.js'
import {softwareCards} from './cp2020-software.js'
import {directLinks} from './cp2020-neural.js'

// С. 151–153. Только броски настольной игры, без изменения героя или программ.
export const netModes={
  initiative:'Инициатива',detect:'Обнаружение',stealth:'Скрытность и уклонение',wall:'Стена данных или код',
  attack:'Атака на Нетраннера',defense:'Защита Нетраннера',utility:'Контроллер или утилита',trace:'Трассировка'
}
// Для электродов в переводе два разных штрафа. Игрок выбирает один из них.
export const connections={
  cable:'Интерфейсный кабель',electrodes:'Электроды · РЕФ −2',keyboard:'Клавиатура · РЕФ −4',
  terminal:'Терминал · Интерфейс −5',electrodes70:'Электроды · Интерфейс −2 (с. 70)'
}
const runner=h=>isCP(h)&&h.role==='netrunner'
export function netConnections(h,neural=calculateCP(h).neural){
  return directLinks(h.inventory,neural,'net').has('low')?{...connections,low:'Кабель низкого сопротивления · +1'}:connections
}
export const activeDeck=h=>runner(h)?h.inventory.find(row=>row.deck?.active):undefined
const has=(list,key)=>typeof key==='string'&&Object.hasOwn(list,key)
function number(value,label,min=0,max=99){
  if(!Number.isInteger(value)||value<min||value>max)throw Error(label+' · целое от '+min+' до '+max+'.')
  return value
}

export function netPrograms(h){
  if(!runner(h))return []
  const programs=new Map()
  const deck=activeDeck(h)?.deck
  const nested=demonPrograms(deck)
  const custom=softwareCards(h.software)
  for(const {id} of [...h.inventory,...custom.values()]){
    const item=custom.get(id)??catalog.get(id)
    const parent=catalog.get(nested.get(id))
    if(item?.group!=='Программы'||programs.has(id)||deck&&!parent&&!deck.programs.includes(id))continue
    // У Termite в книге указана только «Длина». Для Psychodrome предусмотрена особая цель.
    const strength=(parent??item).fields?.Сила
    const powers=parent?undefined:id==='cb-psychodrome'?[4,5]:item.powers
    const power=powers?.[0]??(/^\d+$/.test(strength)?Number(strength):null)
    programs.set(id,{id,name:item.name,power,powers,kind:item.fields.Класс,note:item.note,demon:parent?.name,params:item.design?.params})
  }
  return [...programs.values()]
}
function programPower(h,program,power,mode){
  if(program!==''){
    const owned=netPrograms(h).find(p=>p.id===program)
    if(!owned)throw Error('Выберите программу из инвентаря.')
    if(owned.powers&&power!==undefined){
      if(!owned.powers.includes(power))throw Error('Выберите Силу по карточке программы.')
      return power
    }
    if(owned.power!==null)return owned.power+(mode==='stealth'&&owned.params?.includes('invisible')?2:0)
  }
  return number(power,'Сила программы')
}
function routeTotal(route){
  const steps=typeof route==='string'&&route.length<=500?route.trim().split(/\s*[,+]\s*|\s+/):[]
  if(!steps.length||!steps.every(n=>/^\d{1,2}$/.test(n)))
    throw Error('Укажите значения маршрута LDL через пробел, запятую или плюс.')
  return steps.reduce((sum,n)=>sum+Number(n),0)
}

export function netPlan(h,{mode,speed,boost='',program='',power,foe,foeInt,foeInterface,connection='cable',route}){
  if(!runner(h))throw Error('Эти проверки доступны только Нетраннеру.')
  const {current:{int,ref},rank,neural}=calculateCP(h)
  if(!has(netModes,mode)||!has(netConnections(h,neural),connection))throw Error('Проверьте режим и способ подключения.')
  let base=0,opposition,penalty=0,dice=2,comparison='>'
  if(mode==='initiative'){
    const effective=deckSpeed(activeDeck(h)?.deck,softwareCards(h.software))
    if(speed===undefined)speed=effective
    if(boost!==''&&!netPrograms(h).some(p=>p.id===boost&&p.params?.includes('speed')))throw Error('Выберите запущенную программу со Скоростью.')
    penalty=Math.max(1-ref,connection==='electrodes'?-2:connection==='keyboard'?-4:0)
    base=ref+penalty+number(speed,'Скорость деки',Math.min(-99,effective))+(boost?2:0)
    opposition=number(foe,'ИНТ компьютера')
    power=null
  }else{
    power=programPower(h,program,power,mode)
    if(mode==='utility'){
      dice=1
      opposition=power
      comparison='≤'
    }else if(mode==='trace'){
      dice=1
      base=power
      opposition=routeTotal(route??routeValues(h.ldl))
      comparison='≥'
    }else{
      base=power
      opposition=number(foe,'Сила противника')
      if(mode==='attack'||mode==='defense'){
        const loss=connection==='terminal'?5:connection==='electrodes70'?2:0
        penalty=Math.max(0,rank-loss)-rank
        base+=int+rank+penalty
        opposition+=number(foeInt,'ИНТ противника')+number(foeInterface,'Интерфейс противника')
      }
      // Против программ скрытности ничья за защитником (с. 42), в поединке за атакующим (с. 153).
      if(mode==='stealth'||mode==='attack')comparison='≥'
    }
  }
  const low=connection==='low'&&['initiative','attack','defense'].includes(mode)
  if(low)base++
  return {mode,base,opposition,power,ref,int,rank,penalty,dice,comparison,...(low&&{low})}
}

export function resolveNet(h,options,face,opposingFace){
  const plan=netPlan(h,options)
  const total=plan.base+number(face,'Результат 1к10',1,10)
  const opposingTotal=plan.opposition+(plan.dice===2?number(opposingFace,'Результат 1к10 соперника',1,10):0)
  const success=plan.mode==='initiative'&&total===opposingTotal?null:
    plan.comparison==='≤'?total<=opposingTotal:plan.comparison==='≥'?total>=opposingTotal:total>opposingTotal
  return {...plan,total,opposingTotal,success}
}
