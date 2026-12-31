import {styles} from './cp2020-martial.js'

// Основная книга, с. 81–83. Настройки относятся к экземпляру из инвентаря.
// В сохранение не попадают вычисленные ранги и причины приостановки.
export const chipTopics={expert:'Тема',language:'Язык',playInstrument:'Инструмент',martialArts:'Школа'}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const blankChip={mode:'out',days:0,topic:''}
export function readChip(item,level,data){
  if(!item.chip||!data||typeof data!=='object'||Array.isArray(data)||
     Object.keys(data).some(k=>!['mode','days','topic','pack','hours'].includes(k)))
    throw Error('Проверьте запись чипа.')
  const {mode,days,topic}=data,{skill,type}=item.chip
  if(!['out','off','on'].includes(mode))throw Error('Выберите режим чипа.')
  if(!integer(days,0,type==='reflex'?level*2:0))throw Error('Проверьте число полных дней практики.')
  if(typeof topic!=='string'||topic!==topic.trim()||topic.length>70||/[\r\n\t]/.test(topic)||
     topic&&(!chipTopics[skill]||skill==='martialArts'&&!Object.hasOwn(styles,topic)))
    throw Error('Проверьте специализацию чипа.')
  if(chipTopics[skill]&&!topic&&(mode!=='out'||days||data.pack||data.hours!=null))
    throw Error('Сначала укажите специализацию чипа.')
  const chip={mode,days,topic}
  if(Object.hasOwn(data,'pack')){
    if(!skill||level>=3||!integer(data.pack,1,500))throw Error('Для сжатия нужны навыки суммарно до +3.')
    chip.pack=data.pack
  }
  if(Object.hasOwn(data,'hours')){
    if(type!=='reflex'||!integer(data.hours,0,24))throw Error('Укажите от 0 до 24 часов работы рефлексного чипа.')
    chip.hours=data.hours
  }
  return chip
}

// Нет счётчика — первая команда. Отрицательные значения — ожидание,
// положительные — оставшиеся полные ходы. Ноль — нужен повторный запуск.
export function readSpeed(item,turns){
  if(item.id!=='c-sandevistan'||!integer(turns,-2,5))throw Error('Проверьте счётчик Сандевистана.')
  return turns
}
export function speedChange(row,action,processor){
  const next={...row},t=row.sandevistan
  if(row.id!=='c-sandevistan')throw Error('Выберите Сандевистан.')
  if(action==='reset')delete next.sandevistan
  else if(!processor)throw Error('Нужен нейропроцессор.')
  else if(action==='start'&&!t)next.sandevistan=t===0?-2:-1
  else if(action==='turn'&&t)next.sandevistan=t===-1?5:t<0?t+1:t-1
  else throw Error('Проверьте состояние Сандевистана.')
  return next
}

// Chromebook № 1, с. 74–75. Номер сжатого чипа независим от позиции
// покупки в инвентаре. Режим и ресурс общие, практика своя для каждого навыка.
export function chipSets(rows,catalog){
  const chips=[],sets=new Map(),packs=new Map()
  let compression=0,feedback=0
  rows.forEach((row,index)=>{
    if(row.id==='cb-chip-compression')compression+=row.qty
    if(row.id==='cb-chip-neural-feedback')feedback+=row.qty
    const item=catalog.get(row.id)
    if(!item?.chip)return
    const data=row.chip??blankChip
    const {mode,days,topic,pack,hours}=data,{skill,type}=item.chip
    const key=skill==='martialArts'?topic:skill
    const rank=type==='reflex'?Math.min(row.level,Math.floor(days/(hours==null?2:1))):skill?row.level:0
    const chip={index,item,level:row.level,...data,rank,key}
    chips.push(chip)
    const id=pack?'pack'+pack:index
    if(!sets.has(id)){
      const set={type,mode,hours,level:0,members:[]}
      sets.set(id,set)
      if(pack)packs.set(pack,set)
    }
    const group=sets.get(id)
    if(group.type!==type||group.level+row.level>3||group.members.some(c=>key&&c.key===key))
      throw Error('Для сжатия выберите разные навыки одного типа суммарно до +3.')
    if(group.mode!==mode||group.hours!==hours)throw Error('Проверьте общий режим и ресурс сжатого чипа.')
    group.level+=row.level
    group.members.push(chip)
  })
  if(packs.size>compression)throw Error('Сначала освободите «Сжатие памяти» в чипсете.')
  if([...sets.values()].filter(s=>s.hours!=null).length>feedback)
    throw Error('Сначала освободите «Улучшенную нейронную обратную связь» в чипсете.')
  return {chips,sets,packs,compression,feedback}
}

export function neuralProfile(rows,int,catalog){
  const processor=rows.some(r=>r.id==='c-neural-processor')
  const display=rows.some(r=>r.id==='c-display'),upgrade=rows.some(r=>r.id==='cb-times-square-upgrade')
  const optics=rows.some(r=>r.id==='cb-times-square-plus')||upgrade&&display
  const audio=rows.some(r=>r.id==='c-cyberaudio')
  const speed=rows.findIndex(r=>r.id==='c-sandevistan')
  const turns=rows[speed]?.sandevistan
  const sockets=rows.reduce((n,r)=>n+(r.id==='c-chip-sockets'?10:0),0)
  const plugs=rows.reduce((n,r)=>n+(r.id==='c-interface-plugs'?2:0),0)
  const slots=sockets+plugs,applied={},reserved=new Set()
  const {chips,sets,packs,compression,feedback}=chipSets(rows,catalog)
  let used=0,running=0
  // При снижении ИНТ или снятии разъёмов порядок инвентаря даёт
  // предсказуемый приоритет. Выключенный чип занимает только разъём.
  for(const {mode,hours,type,members} of sets.values()){
    let reason=''
    if(mode==='out')reason='В инвентаре'
    else if(++used>slots)reason='Нет свободного разъёма'
    else if(mode==='off')reason='Выключен'
    else if(!processor)reason='Нужен нейропроцессор'
    else if(type==='visual'&&!optics)reason='Нужна TimesSquare Plus'
    else if(hours===24)reason='Ресурс исчерпан'
    else if(members.some(c=>reserved.has(c.key)))reason='Этот навык уже даёт другой чип'
    else if(running>=int)reason='Достигнут предел ИНТ'
    for(const chip of members)chip.reason=reason
    if(reason)continue
    running++
    for(const chip of members){
      if(!chip.key)continue
      reserved.add(chip.key)
      // Пока нет первого полного уровня, чип проходит адаптацию.
      if(chip.rank)applied[chip.key]=chip
    }
  }
  return {processor,display,upgrade,optics,audio,speed,turns,accelerated:processor&&turns>0,
    sockets,plugs,slots,used,running,int,chips,applied,packs,compression,feedback}
}

// Настройка одного экземпляра не должна молча вытеснять работающий чип.
export function chipChange(rows,neural,index,data,catalog){
  const current=neural.chips.find(c=>c.index===index)
  if(!current||rows[index]?.id!==current.item.id)throw Error('Выберите чип из инвентаря.')
  const chip=readChip(current.item,current.level,data)
  const inventory=rows.map((row,i)=>{
    if(i===index)return {...row,chip}
    if(!chip.pack||row.chip?.pack!==chip.pack||current.pack!==chip.pack)return row
    const other={...row.chip,mode:chip.mode}
    if(chip.hours==null)delete other.hours
    else other.hours=chip.hours
    return {...row,chip:readChip(catalog.get(row.id),row.level,other)}
  })
  const next=neuralProfile(inventory,neural.int,catalog)
  const preview=next.chips.find(c=>c.index===index)
  if(next.used>Math.max(neural.slots,neural.used))throw Error('Нет свободного разъёма. Извлеките один из чипов.')
  if(chip.mode==='on'&&current.mode!=='on'&&preview.reason&&chip.hours!==24)throw Error(preview.reason+'.')
  if(neural.chips.some((c,i)=>inventory[c.index]===rows[c.index]&&!c.reason&&next.chips[i].reason))
    throw Error('Сначала выключите другой чип. Проверьте ИНТ и совпадающие навыки.')
  return {inventory,preview}
}

// С. 70, 82 и Chromebook № 1, с. 34, 38. Игрок подтверждает, что само
// оружие или машина подготовлены. Один способ связи на одну проверку.
export function directLinks(rows,neural,target){
  const ids=new Set(rows.map(r=>r.id))
  const gun=target==='gun',net=target==='net'
  const choices=new Map()
  if(gun&&ids.has('cb-limblink')&&ids.has('c-cyberarm'))
    choices.set('limb',{name:'Кибер-рука с LimbLink',bonus:1})
  const connector=gun?'c-smartgun-link':net?'c-modem-link':'c-vehicle-link'
  if(!neural.processor||!ids.has(connector))return choices
  const scope=gun&&ids.has('c-targeting-scope')
  const bonus=net?0:scope?3:2
  const free=neural.plugs>0&&neural.used<neural.slots
  for(const [id,cable,label,extra] of [
    ['cable','g-interface-cable','Кабель',0],['low','g-low-impedance','Низкое сопротивление',1]
  ]){
    if(!ids.has(cable)||net&&!extra)continue
    const name=label+(scope?' и видоискатель':'')
    if(free)choices.set(id,{name,bonus:bonus+extra})
    if(!net&&ids.has('cb-mag-duck'))choices.set('mag-'+id,{name:'Mag-Duck · '+name,bonus:bonus+extra-1})
  }
  return choices
}
export function directLink(rows,neural,target,id){
  if(id==='')return null
  const link=directLinks(rows,neural,target).get(id)
  if(!link)throw Error('Проверьте коннектор, кабель и свободный интерфейсный разъём.')
  return link
}

// Chromebook № 1, с. 76. Уровень подходящего знания задаёт игрок с Рефери.
export function visualPlan(neural,index,difficulty,knowledge){
  const chip=neural.chips.find(c=>c.index===index)
  if(chip?.item.chip.type!=='visual'||chip.reason)throw Error('Включите чип визуальной идентификации.')
  if(![10,15,20,25].includes(difficulty)||!integer(knowledge,0,10))throw Error('Проверьте сложность и уровень знания.')
  const {item,level}=chip
  if(item.id==='cb-chip-visual-rocker'&&difficulty===20&&!neural.audio)
    throw Error('Для распознавания песни нужно кибераудио.')
  return {base:neural.int+level+knowledge,difficulty,level,knowledge,target:item.chip.targets[(difficulty-10)/5]}
}
