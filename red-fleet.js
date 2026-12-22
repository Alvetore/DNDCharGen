import {armorHit,consumeGear} from './red-gear.js'
import {roleRank} from './red-role-tables.js'
import {blackVehicles} from './red-black-fleet.js'

// Стр. 161–165, 189–192. У транспорта с каютами берём минимум комнат.
// Цифры после типа: ранг Мото, ПСП, места, СКО, км/ч, места за комнату.
function vehicle(name,type,rank,hp,seats,speed,km,perRoom=0){
  return {name,type,rank,hp,seats,speed,km,perRoom}
}
export const vehicles={
  car:vehicle('Автомобиль','auto',1,50,4,20,161),
  metrocar:vehicle('Zonda Metrocar','auto',1,25,2,10,48),
  gyro:vehicle('Гирокоптер','air',1,35,2,20,161),
  jet:vehicle('Гидроцикл','sea',1,35,2,20,97),
  bike:vehicle('Дорожный мотоцикл','bike',1,35,2,20,161),
  heli:vehicle('Вертолёт','air',5,60,4,40,322),
  sport:vehicle('Спорткар','auto',5,50,4,40,322),
  boat:vehicle('Скоростной катер','sea',5,50,4,20,97),
  av4:vehicle('Аэродайн AV-4','air',7,100,6,40,322),
  cruiser:vehicle('Круизный катер','sea',7,60,4,10,24,2),
  superbike:vehicle('Спортивный мотоцикл','bike',7,35,2,60,483),
  blimp:vehicle('Дирижабль (аэрозеп)','air',9,100,4,20,161,2),
  av9:vehicle('Супер-аэродайн AV-9','air',9,60,2,60,483),
  supercar:vehicle('Суперкар','auto',9,50,2,60,483),
  yacht:vehicle('Яхта','sea',9,100,16,10,24,4)
}

export const fleetModels={...vehicles}
for(const [id,v] of Object.entries(blackVehicles))fleetModels[id]={...vehicles[v.chassis],...v}
// Управление и ремонт должны совпадать на листе, в погоне, в справочнике и при печати.
export const vehicleChecks={
  auto:['Вождение','Автомеханика'],bike:['Вождение','Автомеханика'],
  air:['Пилотирование','Авиатехника'],sea:['Судовождение','Судоремонт'],
  board:['Атлетика','Автомеханика']
}
const large=v=>v.type!=='bike'&&!['gyro','jet'].includes(v.chassis||v.id)
const ground=v=>v.type==='auto'||v.type==='bike'
const heavy=v=>large(v)&&v.mods.heavy
const rooms=v=>v.perRoom||v.type==='auto'&&v.mods.cabin
// [название, ранг, эффект, условие установки, условие повторной установки]
export const upgrades={
  armor:['Бронированное шасси',5,'ОС 13 на корпусе'],
  glass:['Пуленепробиваемое стекло',1,'15 ПЗ за уровень на каждое окно',null,v=>v.mods.glass<2],
  comm:['Коммуникационный центр',1,'Агент, радиосвязь, шифраторы и маячки'],
  nos:['NOS',1,'Дополнительное перемещение раз в день за баллон',null,()=>true],
  flame:['Встроенный огнемёт',1,'Водитель стреляет действием, перезарядка на стоянке',null,()=>true],
  gun:['Встроенный пулемёт',1,'30 патронов, только автоогонь',null,()=>true],
  seats:['Модуль сидений',1,'Два дополнительных места',null,large],
  security:['Модуль безопасности',5,'ДНК-замки и камуфляж, СЛ17'],
  cargo:['Модуль контрабанды',1,'Две кобуры и тайник, обнаружение СЛ17',null,large],
  heavy:['Тяжёлое шасси',1,'+20 ПСП, буксировка до 10 т',large],
  rocket:['Встроенная ракетница',5,'Три ракеты, требуется тяжёлое шасси',heavy,()=>true],
  turret:['Крепление для тяжёлого оружия',5,'Турель для пассажира, требуется тяжёлое шасси',heavy,rooms],
  blade:['Встроенное холодное оружие',1,'Очень тяжёлое оружие снаружи',v=>v.type!=='air',()=>true],
  hover:['Воздушная подушка',5,'На воде СКО 10 и 24 км/ч',ground],
  avEngine:['Улучшение двигателя AV-4',7,'В воздухе СКО 40 и 322 км/ч',ground],
  ram:['Боевой таран',1,'Защита при лобовом таране, с NOS урон +2к6',v=>v.type!=='air'&&large(v)],
  plugs:['Улучшенная интеграция с интерфейсным разъёмом',5,'С разъёмом и РЕФ 8 можно уклоняться от пуль',v=>v.type==='bike'],
  spikes:['Выдвижная шипованная лента',1,'Вождение СЛ17 или 4к6 по слабому месту',v=>v.type==='auto',()=>true],
  cabin:['Жилой отсек',1,'Спальное место или ещё одна комната',
    v=>v.perRoom||(v.chassis||v.id)==='av4'||v.type==='auto'&&(v.id==='supercar'||v.mods.heavy)]
}
export function fits(v,key,rank){
  if(v.type==='board'||v.blocked?.includes(key))return false
  if(v.id==='metrocar'&&['heavy','seats'].includes(key))return false
  const [,min,,allowed,repeat]=upgrades[key]
  return rank>=min&&(!allowed||allowed(v))&&(!v.mods[key]||!!repeat?.(v))
}

function instance(slot,num){
  const base=fleetModels[slot.id]
  return {...base,...slot,num,mods:{...base.stock},rooms:base.perRoom?base.seats/base.perRoom:0,armor:base.stock?.armor?13:0}
}
function applyCondition(v,active){
  v.current=Math.max(0,v.hp-v.damage)
  v.sp=Math.max(0,v.armor-v.wear)
  v.active=active
  if(v.racing){v.speed=vehicles.superbike.speed;v.km=vehicles.superbike.km}
  if(v.nitro)v.speed+=5
  if(v.detached)v.seats-=2
  return v
}
export function privateVehicles(h){
  const list=[]
  for(const [id,count] of Object.entries(h.kit||{})){
    if(!Object.hasOwn(blackVehicles,id))continue
    for(let copy=1;copy<=count;copy++){
      const num=id+'.'+copy
      const slot={id,copy,damage:0,wear:0,...h.fleet.owned?.[num]}
      list.push(applyCondition(instance(slot,num),true))
    }
  }
  return list
}
export function allVehicles(h,rank){
  return [...fleetVehicles(h.fleet,rank),...privateVehicles(h)]
}

// Количество хранится в снаряжении, а состояние — отдельно для каждого экземпляра.
export function syncVehicle(h,key,delta){
  if(delta>0)return ''
  const num=key+'.'+h.kit[key],slot=h.fleet.owned?.[num]
  if(!slot)return ''
  if(slot.damage||slot.wear)return 'Перед возвратом восстановите транспорт и его броню.'
  if(slot.overloads)return 'Сначала завершите перегрузку и дождитесь следующего дня.'
  delete h.fleet.owned[num]
  if(!Object.keys(h.fleet.owned).length)delete h.fleet.owned
  return ''
}

// Место транспорта в истории выдачи служит постоянным адресом его тюнинга.
// Проверяем каждый ранг с учётом только более ранних решений.
export function fleetVehicles(fleet,rank){
  const list=[]
  for(const [i,slot] of fleet.slots.slice(0,rank).entries()){
    const num=i+1
    if(!slot)continue
    if(slot.id){
      const required=fleetModels[slot.id].rank
      if(required===null||required>num)return null
      list.push(instance(slot,num))
    }else{
      const v=list.find(x=>x.num===slot.target)
      if(!v||!fits(v,slot.mod,num))return null
      v.mods[slot.mod]=(v.mods[slot.mod]||0)+1
      if(slot.mod==='heavy')v.hp+=20
      if(slot.mod==='armor')v.armor=13
      if(slot.mod==='seats')v.seats+=2
      if(slot.mod==='cabin'&&v.perRoom){v.rooms++;v.seats+=v.perRoom}
    }
  }
  const active=list.find(v=>v.num===fleet.active)||list[0]
  for(const v of list)applyCondition(v,rank===10||v===active)
  return list
}
const stateKeys={bcArtemis:['open','overloads','racing'],bcBellhop:['folded'],bcRickshaw:['detached']}
export function readFleet(raw={slots:[],active:0},kit={}){
  const invalid=()=>{throw Error('Некорректный семейный автопарк Cyberpunk RED.')}
  function readState(slot,id,owned){
    if(!slot||typeof slot!=='object'||Array.isArray(slot))invalid()
    const {damage,wear}=slot,extra=['nitro',...stateKeys[id]||[]]
    const keys=['damage','wear',...extra]
    if(!owned)keys.push('id')
    if(Object.keys(slot).some(key=>!keys.includes(key))||
      !Number.isInteger(damage)||damage<0||!Number.isInteger(wear)||wear<0)invalid()
    for(const key of extra){
      if(slot[key]===undefined)continue
      if(key==='overloads'?![1,2].includes(slot[key]):typeof slot[key]!=='boolean')invalid()
    }
    if(slot.racing&&!slot.overloads)invalid()
    return {...slot}
  }
  if(!raw||Array.isArray(raw)||!Array.isArray(raw.slots)||raw.slots.length>10||!Number.isInteger(raw.active))invalid()
  const slots=raw.slots.map(slot=>{
    if(slot===null)return null
    if(typeof slot!=='object'||Array.isArray(slot))invalid()
    const {id,target,mod}=slot
    if(id!==undefined){
      if(typeof id!=='string'||!Object.hasOwn(fleetModels,id))invalid()
      return readState(slot,id,false)
    }
    if(!Number.isInteger(target)||typeof mod!=='string'||!Object.hasOwn(upgrades,mod))invalid()
    return {target,mod}
  })
  const fleet={slots,active:raw.active},list=fleetVehicles(fleet,10)
  if(!list||list.some(v=>v.damage>v.hp||v.wear>v.armor))invalid()
  if(list.length?!list.some(v=>v.num===raw.active):raw.active!==0)invalid()
  if(raw.owned!==undefined){
    if(!raw.owned||typeof raw.owned!=='object'||Array.isArray(raw.owned))invalid()
    fleet.owned={}
    for(const [num,slot] of Object.entries(raw.owned)){
      const [id,copy]=num.split('.')
      if(!Object.hasOwn(blackVehicles,id)||!/^\d+$/.test(copy)||num!==id+'.'+Number(copy)||!(copy>0&&copy<=kit[id]))invalid()
      const state=readState(slot,id,true),base=blackVehicles[id]
      if(state.damage>base.hp||state.wear>(base.stock.armor?13:0))invalid()
      fleet.owned[num]=state
    }
  }
  return fleet
}

function assign(h,num,value){
  const slots=h.fleet.slots.slice(),old=slots[num-1]
  if(old?.id===value)return ''
  if(old?.damage||old?.wear)return 'Сначала восстановите транспорт и его броню.'
  if(old?.overloads)return 'Сначала завершите перегрузку и дождитесь следующего дня.'
  let next=null
  if(Object.hasOwn(fleetModels,value))next={id:value,damage:0,wear:0}
  else if(value){
    const [target,mod]=value.split(':')
    if(!Object.hasOwn(upgrades,mod))return 'Неизвестный тюнинг.'
    next={target:Number(target),mod}
  }
  while(slots.length<num)slots.push(null)
  slots[num-1]=next
  while(slots.length&&!slots.at(-1))slots.pop()
  const list=fleetVehicles({slots},10)
  if(!list)return 'Проверьте ранг Мото и совместимость тюнинга, в том числе на следующих рангах.'
  if(list.some(v=>v.damage>v.hp||v.wear>v.armor))return 'Сначала устраните повреждения.'
  const active=list.some(v=>v.num===h.fleet.active)?h.fleet.active:list[0]?.num||0
  h.fleet={...h.fleet,slots,active}
  return ''
}

export function changeFleet(h,el){
  const invalid='Недоступный транспорт или действие.'
  const rank=roleRank(h,'nomad')
  const key=el.dataset.redFleet
  if(key!==undefined&&!rank)return invalid
  const list=fleetVehicles(h.fleet,rank)
  if(key==='active'){
    if(rank===10||!list.some(v=>v.num===Number(el.value)))return invalid
    h.fleet.active=Number(el.value)
    return ''
  }
  if(key!==undefined){
    const num=Number(key)
    if(!Number.isInteger(num)||num<1||num>rank)return invalid
    return assign(h,num,el.value)
  }
  const [action,index]=el.dataset.value.split(':')
  const v=list.find(x=>String(x.num)===index&&x.active)||privateVehicles(h).find(x=>x.num===index)
  if(!v)return invalid
  const slot=v.copy?{damage:0,wear:0,...h.fleet.owned?.[index]}:h.fleet.slots[v.num-1]
  if(action==='restore'&&!v.current&&!v.copy){
    if(h.money<500)return 'Для восстановления семьёй нужно 500 eb.'
    h.money-=500
    slot.damage=slot.wear=0
  }else if(action==='fuel'&&v.current&&!v.folded&&!v.nitro){
    const error=consumeGear(h,'bcNitro')
    if(error)return error
    slot.nitro=true
  }else if(action==='empty'&&v.nitro)delete slot.nitro
  else if(action==='fold'&&v.id==='bcBellhop'&&v.current)slot.folded=!slot.folded
  else if(action==='cart'&&v.id==='bcRickshaw'&&v.current)slot.detached=!slot.detached
  else if(action==='visor'&&v.id==='bcArtemis'&&v.current)slot.open=!slot.open
  else if(action==='race'&&v.id==='bcArtemis'&&v.current&&!v.racing&&v.overloads!==2){
    slot.racing=true
    slot.overloads=(v.overloads||0)+1
  }else if(action==='finish'&&v.racing){
    delete slot.racing
    if(v.overloads===2)slot.damage=v.hp
  }else if(action==='day'&&v.overloads&&!v.racing)delete slot.overloads
  else if(action==='armor'&&v.sp<v.armor)slot.wear--
  else if(action==='hit'||action==='repair'){
    const panel=el.closest('.redFleetVehicle')
    const amount=Number(panel.querySelector('[name=fleetAmount]').value)
    if(!Number.isInteger(amount)||amount<1||amount>999)return 'Введите от 1 до 999 пунктов.'
    if(action==='repair')slot.damage=Math.max(0,v.damage-amount)
    else{
      const kind=panel.querySelector('[name=fleetKind]').value
      if(!v.current||!['normal','piercing','weak','melee','direct'].includes(kind))return invalid
      const result=armorHit(v.sp,amount,kind==='weak'?'normal':kind,kind==='weak')
      slot.damage+=Math.min(result.damage,v.current)
      slot.wear+=result.wear
    }
  }else return invalid
  if(v.copy){
    h.fleet.owned??={}
    h.fleet.owned[index]=slot
  }
  return ''
}
