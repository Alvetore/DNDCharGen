import {armorHit} from './red-gear.js'
import {roleRank} from './red-role-tables.js'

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

const large=v=>v.type!=='bike'&&v.id!=='gyro'&&v.id!=='jet'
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
    v=>v.perRoom||v.id==='av4'||v.type==='auto'&&(v.id==='supercar'||v.mods.heavy)]
}
export function fits(v,key,rank){
  if(v.id==='metrocar'&&['heavy','seats'].includes(key))return false
  const [,min,,allowed,repeat]=upgrades[key]
  return rank>=min&&(!allowed||allowed(v))&&(!v.mods[key]||!!repeat?.(v))
}

// Место транспорта в истории выдачи служит постоянным адресом его тюнинга.
// Проверяем каждый ранг с учётом только более ранних решений.
export function fleetVehicles(fleet,rank){
  const list=[]
  for(const [i,slot] of fleet.slots.slice(0,rank).entries()){
    const num=i+1
    if(!slot)continue
    if(slot.id){
      const base=vehicles[slot.id]
      if(base.rank>num)return null
      list.push({...base,...slot,num,mods:{},rooms:base.perRoom?base.seats/base.perRoom:0,armor:0})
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
  for(const v of list){
    v.current=Math.max(0,v.hp-v.damage)
    v.sp=Math.max(0,v.armor-v.wear)
    v.active=rank===10||v===active
  }
  return list
}
export function readFleet(raw={slots:[],active:0}){
  const invalid=()=>{throw Error('Некорректный семейный автопарк Cyberpunk RED.')}
  if(!raw||Array.isArray(raw)||!Array.isArray(raw.slots)||raw.slots.length>10||!Number.isInteger(raw.active))invalid()
  const slots=raw.slots.map(slot=>{
    if(slot===null)return null
    if(typeof slot!=='object'||Array.isArray(slot))invalid()
    const {id,damage,wear,target,mod}=slot
    if(id!==undefined){
      if(typeof id!=='string'||!Object.hasOwn(vehicles,id)||!Number.isInteger(damage)||damage<0||
        !Number.isInteger(wear)||wear<0||target!==undefined||mod!==undefined)invalid()
      return {id,damage,wear}
    }
    if(!Number.isInteger(target)||typeof mod!=='string'||!Object.hasOwn(upgrades,mod))invalid()
    return {target,mod}
  })
  const fleet={slots,active:raw.active},list=fleetVehicles(fleet,10)
  if(!list||list.some(v=>v.damage>v.hp||v.wear>v.armor))invalid()
  if(list.length?!list.some(v=>v.num===raw.active):raw.active!==0)invalid()
  return fleet
}

function assign(h,num,value){
  const slots=h.fleet.slots.slice(),old=slots[num-1]
  if(old?.id===value)return ''
  if(old?.damage||old?.wear)return 'Сначала восстановите транспорт и его броню.'
  let next=null
  if(Object.hasOwn(vehicles,value))next={id:value,damage:0,wear:0}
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
  h.fleet={slots,active}
  return ''
}

export function changeFleet(h,el){
  const invalid='Недоступный транспорт или действие.'
  const rank=roleRank(h,'nomad')
  if(!rank)return invalid
  const key=el.dataset.redFleet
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
  const v=list.find(x=>x.num===Number(index)&&x.active)
  if(!v)return invalid
  const slot=h.fleet.slots[v.num-1]
  if(action==='restore'&&!v.current){
    if(h.money<500)return 'Для восстановления семьёй нужно 500 eb.'
    h.money-=500
    slot.damage=slot.wear=0
  }else if(action==='armor'&&v.sp<v.armor)slot.wear--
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
  return ''
}
