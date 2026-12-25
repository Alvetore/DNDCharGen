import {armorHit,consumeGear} from './red-gear.js'
import {roleRank} from './red-role-tables.js'
import {blackVehicles} from './red-black-fleet.js'
import {models,extraModels} from './red-garage-data.js'
import {bicycleMotion,bicycleSpeed} from './red-accessories.js'
import {equippedBody} from './red-market.js'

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
  board:['Атлетика','Автомеханика'],bicycle:['Атлетика','Основы техники']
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
  if(v.type==='board'||v.type==='bicycle'||v.blocked?.includes(key)||key==='seats'&&typeof v.seats!=='number')return false
  if(v.id==='metrocar'&&['heavy','seats'].includes(key))return false
  const [,min,,allowed,repeat]=upgrades[key]
  return rank>=min&&(!allowed||allowed(v))&&(!v.mods[key]||!!repeat?.(v))
}

function instance(slot,num,base=fleetModels[slot.id]){
  return {...base,...slot,num,mods:{...base.stock},rooms:base.perRoom&&typeof base.seats==='number'?base.seats/base.perRoom:0,armor:base.armor??(base.stock?.armor?13:0)}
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
// Личный транспорт либо куплен как предмет, либо хранится отдельной записью гаража.
// Текущие ПСП и ОС выводятся из повреждений, как у семейной машины.
export const garageModels={...fleetModels,...extraModels}
export function garageModel(id){
  const v=garageModels[id]
  if(!v||!Object.hasOwn(garageModels,id))return null
  const [price,tip]=models[id]||[v.price,v.tip]
  return {...v,id,price:v.perRoom&&models[id]?price*v.seats/v.perRoom:price,tip}
}
export const marketVehicle=id=>Object.hasOwn(blackVehicles,id)||id==='metrocar'||id==='bicycle'
export const tuningPrice=(key,rank)=>rank===10||upgrades[key][1]===1?1000:5000
function applyUpgrade(v,key){
  v.mods[key]=(v.mods[key]||0)+1
  if(key==='heavy')v.hp+=20
  if(key==='armor')v.armor=Math.max(13,v.armor)
  if(key==='seats'&&typeof v.seats==='number')v.seats+=2
  if(key==='cabin'&&v.perRoom&&typeof v.seats==='number'){v.rooms++;v.seats+=v.perRoom}
}
export function personalVehicle(slot,num,copy,body){
  const model=garageModel(slot.id)
  if(!model&&slot.id!=='custom'||slot.spec&&model&&model.type!==slot.spec.type)return null
  const base=slot.spec?{...model,...slot.spec}:model
  if(!base||slot.id==='bcRickshaw'&&!(base.seats>2))return null
  const v=instance(slot,num,base)
  v.copy=copy
  v.personal=!!slot.no
  if(slot.label)v.name=slot.label
  for(const key of slot.tuning||[]){
    if(typeof key!=='string')continue
    if(!Object.hasOwn(upgrades,key)||!fits(v,key,10))return null
    applyUpgrade(v,key)
  }
  if(v.id==='bicycle'){
    const motion=bicycleMotion(body)
    if(motion)[v.speed,v.km]=motion
    else v.speedNote=bicycleSpeed(body)
  }
  return applyCondition(v,true)
}
export function privateVehicles(h){
  const list=[]
  const body=h.kit?.bicycle||h.fleet.garage?.some(s=>s.id==='bicycle')?equippedBody(h):0
  for(const [id,count] of Object.entries(h.kit||{})){
    if(!marketVehicle(id))continue
    for(let copy=1;copy<=count;copy++){
      const num=id+'.'+copy
      const slot={id,damage:0,wear:0,...h.fleet.owned?.[num]}
      list.push(personalVehicle(slot,num,copy,body))
    }
  }
  for(const slot of h.fleet.garage||[])list.push(personalVehicle(slot,'g'+slot.no,slot.no,body))
  // Номер на листе общий для покупок и записей гаража. Для действий сохраняем неизменный num.
  list.forEach((v,i)=>{v.ordinal=i+1})
  return list
}
export function vehicleSlot(h,v){
  if(v.personal)return h.fleet.garage.find(s=>s.no===v.copy)
  if(!v.copy)return h.fleet.slots[v.num-1]
  return {damage:0,wear:0,...h.fleet.owned?.[v.num]}
}
export function setVehicleSlot(h,v,slot){
  if(v.personal)h.fleet.garage[h.fleet.garage.findIndex(s=>s.no===v.copy)]=slot
  else{
    h.fleet.owned??={}
    h.fleet.owned[v.num]=slot
  }
}
export function allVehicles(h,rank){
  return [...fleetVehicles(h.fleet,rank),...privateVehicles(h)]
}

// Количество хранится в снаряжении, а состояние — отдельно для каждого экземпляра.
export function syncVehicle(h,key,delta){
  if(delta>0)return ''
  const num=key+'.'+h.kit[key],slot=h.fleet.owned?.[num]
  if(!slot)return ''
  if(slot.tuning?.length)return 'Перед возвратом снимите тюнинг в Гараже.'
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
      applyUpgrade(v,slot.mod)
    }
  }
  const active=list.find(v=>v.num===fleet.active)||list[0]
  for(const v of list)applyCondition(v,rank===10||v===active)
  return list
}
const stateKeys={bcArtemis:['open','overloads','racing'],bcBellhop:['folded'],bcRickshaw:['detached']}
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const short=(s,max)=>typeof s==='string'&&s.length<=max&&!/[\x00-\x1f]/.test(s)
export function validVehicleSpec(s){
  if(!s||typeof s!=='object'||Array.isArray(s))return false
  const allowed=['name','model','type','hp','armor','seats','speed','km','rank','price','speedText','kmText']
  return Object.keys(s).every(k=>allowed.includes(k))&&short(s.name,120)&&!!s.name.trim()&&short(s.model,160)&&
    typeof s.type==='string'&&Object.hasOwn(vehicleChecks,s.type)&&within(s.hp,1,9999)&&within(s.armor,0,999)&&
    (within(s.seats,1,9999)||short(s.seats,80)&&s.seats.trim()&&!Number.isFinite(Number(s.seats)))&&
    within(s.speed,0,9999)&&within(s.km,0,99999)&&within(s.rank,0,10)&&within(s.price,0,999999999)&&
    ['speedText','kmText'].every(k=>s[k]===undefined||short(s[k],400))
}
export const validTuning=item=>typeof item==='string'?Object.hasOwn(upgrades,item):
  item&&typeof item==='object'&&!Array.isArray(item)&&Object.keys(item).length===1&&short(item.text,300)&&!!item.text.trim()
export function readFleet(raw={slots:[],active:0},kit={}){
  const invalid=()=>{throw Error('Некорректный автопарк Cyberpunk RED.')}
  function readState(slot,id,owned,personal=false){
    if(!slot||typeof slot!=='object'||Array.isArray(slot))invalid()
    const {damage,wear}=slot,extra=['nitro',...stateKeys[id]||[]]
    const keys=['damage','wear',...extra]
    if(!owned||personal)keys.push('id')
    if(personal)keys.push('no','spec')
    if(owned){
      keys.push('tuning','label','notes')
      if(slot.label!==undefined&&(!short(slot.label,120)||!slot.label.trim()))invalid()
      if(slot.notes!==undefined&&(typeof slot.notes!=='string'||slot.notes.length>10000))invalid()
      if(slot.tuning!==undefined&&(!Array.isArray(slot.tuning)||slot.tuning.length>100||!Array.from(slot.tuning).every(validTuning)))invalid()
    }
    if(Object.keys(slot).some(key=>!keys.includes(key))||
      !Number.isInteger(damage)||damage<0||!Number.isInteger(wear)||wear<0)invalid()
    for(const key of extra){
      if(slot[key]===undefined)continue
      if(key==='overloads'?![1,2].includes(slot[key]):typeof slot[key]!=='boolean')invalid()
    }
    if(slot.racing&&!slot.overloads)invalid()
    if(owned){
      const v=personalVehicle({...slot,id},'',1,5)
      if(!v||damage>v.hp||wear>v.armor||v.hp>9999||v.nitro&&v.type==='bicycle')invalid()
    }
    return structuredClone(slot)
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
      if(!marketVehicle(id)||!/^\d+$/.test(copy)||num!==id+'.'+Number(copy)||!(copy>0&&copy<=kit[id]))invalid()
      fleet.owned[num]=readState(slot,id,true)
    }
  }
  if(raw.garage!==undefined){
    if(!Array.isArray(raw.garage)||raw.garage.length>1000)invalid()
    const ids=new Set()
    fleet.garage=Array.from(raw.garage,slot=>{
      if(!slot||!within(slot.no,1,999999)||ids.has(slot.no)||typeof slot.id!=='string')invalid()
      if(slot.id!=='custom'&&!Object.hasOwn(garageModels,slot.id))invalid()
      if((slot.id==='custom'||slot.spec!==undefined)&&!validVehicleSpec(slot.spec))invalid()
      ids.add(slot.no)
      return readState(slot,slot.id,true,true)
    })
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
  const slot=vehicleSlot(h,v)
  if(['minus5','minus1','plus1','plus5','full'].includes(action)){
    const delta={minus5:5,minus1:1,plus1:-1,plus5:-5,full:-v.hp}[action]
    slot.damage=Math.min(v.hp,Math.max(0,v.damage+delta))
  }else if(action==='restore'&&!v.current&&!v.copy){
    if(h.money<500)return 'Для восстановления семьёй нужно 500 eb.'
    h.money-=500
    slot.damage=slot.wear=0
  }else if(action==='fuel'&&v.current&&!v.folded&&!v.nitro&&v.type!=='bicycle'){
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
  if(v.copy)setVehicleSlot(h,v,slot)
  return ''
}
