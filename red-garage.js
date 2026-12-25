import {roleRank} from './red-role-tables.js'
import {changePurchase} from './red-gear.js'
import {legacyModels,legacyUpgrades} from './red-garage-data.js'
import {garageModel,marketVehicle,personalVehicle,privateVehicles,vehicleSlot,setVehicleSlot,validTuning,validVehicleSpec,
  tuningPrice,upgrades,fits} from './red-fleet.js'

export const categories={ground:'Наземный',sea:'Водный',air:'Воздушный',bicycle:'Велосипеды'}
export const garageGroup=type=>['auto','bike','board'].includes(type)?'ground':type
export const garageTypes={auto:'Автомобиль',bike:'Мотоцикл',board:'Ховерборд',sea:'Водный транспорт',air:'Воздушный транспорт',bicycle:'Велосипед'}
const funds='Недостаточно наличных для покупки.'
const missing='Транспорт не найден.'
const badSpec='Проверьте название, места, ПСП, скорости, цену и ОС транспорта.'
const goodNotes=notes=>typeof notes==='string'&&notes.length<=10000
const clean=s=>String(s??'').replace(/[\x00-\x1f]+/g,' ').trim()
const nextNo=list=>list.reduce((max,v)=>Math.max(max,v.no),0)+1
function store(h,slot,cost){
  const records=h.fleet.garage||[]
  if(records.length>=1000||nextNo(records)>999999)return 'В гараже нет места для новой записи.'
  if(cost>h.money)return funds
  slot.no=nextNo(records)
  records.push(slot)
  h.fleet.garage=records
  h.money-=cost
  return ''
}
export function addVehicle(h,id,pay=false,spec,notes=''){
  if(id==='custom'){
    if(!validVehicleSpec(spec)||!goodNotes(notes))return badSpec
    return store(h,{id,damage:0,wear:0,spec:{...spec},notes},pay?spec.price:0)
  }
  const model=garageModel(id)
  if(!model)return missing
  // Машины с Ночного рынка используют тот же кошелёк, комплект и возврат, что и в магазине.
  if(pay&&marketVehicle(id))return changePurchase(h,id,1)
  return store(h,{id,damage:0,wear:0},pay?model.price:0)
}
export function removeVehicle(h,num){
  const list=h.fleet.garage,index=list?.findIndex(slot=>'g'+slot.no===num)??-1
  if(index<0)return missing
  list.splice(index,1)
  if(!list.length)delete h.fleet.garage
  return ''
}
export function editVehicle(h,num,{label,notes,spec}){
  const v=privateVehicles(h).find(v=>v.num===num)
  if(!v)return missing
  if(!goodNotes(notes)||typeof label!=='string'||!label.trim()||clean(label)!==label||label.length>120)return badSpec
  const slot={...vehicleSlot(h,v),label,notes}
  if(v.spec){
    if(!validVehicleSpec(spec))return badSpec
    slot.spec={...spec,name:label}
    const next=personalVehicle(slot,num,v.copy,5)
    if(!next||next.hp>9999||next.type==='bicycle'&&slot.nitro)return 'Сначала снимите несовместимый тюнинг или Nitro.'
    if(next.hp<slot.damage||next.armor<slot.wear)return 'Сначала устраните повреждения транспорта или брони.'
  }
  setVehicleSlot(h,v,slot)
  return ''
}
export function tuneVehicle(h,num,item,pay=false){
  const v=privateVehicles(h).find(v=>v.num===num)
  if(!v)return missing
  if(!validTuning(item)||v.type==='bicycle'||v.type==='board')return 'Этот тюнинг недоступен.'
  const slot=vehicleSlot(h,v),tuning=slot.tuning||[]
  if(tuning.length>=100)return 'Для одной машины доступно до 100 улучшений.'
  let cost=0
  if(typeof item==='string'){
    const rank=roleRank(h,'nomad')
    if(!fits(v,item,rank||10))return 'Проверьте ранг Мото, совместимость и уже установленный тюнинг.'
    if(item==='heavy'&&v.hp>9979)return 'Слишком много ПСП для тяжёлого шасси.'
    if(pay)cost=tuningPrice(item,rank)
  }else if(pay)return 'Свой тюнинг добавляется без покупки.'
  if(cost>h.money)return funds
  setVehicleSlot(h,v,{...slot,tuning:[...tuning,item]})
  h.money-=cost
  return ''
}
export function removeTuning(h,num,index){
  const v=privateVehicles(h).find(v=>v.num===num)
  if(!v||!Number.isInteger(index)||!v.tuning?.[index])return 'Улучшение не найдено.'
  const slot={...vehicleSlot(h,v),tuning:v.tuning.filter((_,i)=>i!==index)}
  const next=personalVehicle({...slot,id:v.id},num,v.copy,5)
  if(!next)return 'Сначала снимите зависимый тюнинг.'
  if(next.hp<v.damage||next.armor<v.wear)return 'Сначала устраните повреждения транспорта или брони.'
  if(!slot.tuning.length)delete slot.tuning
  setVehicleSlot(h,v,slot)
  return ''
}

const titles=new Map(Object.entries(legacyUpgrades).map(([name,key])=>[name.toLowerCase(),key]))
for(const [key,[name]] of Object.entries(upgrades))titles.set(name.toLowerCase(),key)
const oldType={Air:'air',Sea:'sea',Bicycle:'bicycle',Ground:'auto'}
function oldSpeed(s,unit){
  const value=clean(s)
  if(/^\d+$/.test(value))return {n:Number(value)}
  const n=Number(value.match(unit)?.[1]||0)
  return {n,label:value||'—'}
}
// В старом формате характеристики принадлежат конкретной машине. Даже знакомая
// модель могла быть изменена вручную, поэтому храним её снимок, а не переоцениваем.
export function importVehicle(h,row){
  const id=Object.hasOwn(legacyModels,row.catalogId)?legacyModels[row.catalogId]:''
  const model=garageModel(id)
  const speed=oldSpeed(row.speedCombat,/(\d+)\s*(?:СКО|MOVE)/i)
  const km=oldSpeed(row.speedNarrative,/(\d+)\s*(?:км|km)/i)
  const type=model?.type||(/мотоцикл|motorcycle|motorbike|трицикл/i.test([row.bodyType,row.name,row.model].join(' '))?'bike':
    Object.hasOwn(oldType,row.category)?oldType[row.category]:'auto')
  const seats=clean(row.seats??model?.seats??1)
  // Армированные заводские модели имели ОС только в описании старого каталога.
  const armor=Number(row.armorSp??0)
  const spec={name:clean(row.name||row.model),model:clean(row.model),type,hp:Number(row.sdpMax),armor:armor===0&&model?.stock?.armor?13:armor,
    seats:Number.isFinite(Number(seats))?Number(seats):seats,speed:speed.n,km:km.n,rank:Number(row.nomadRankReq??0),price:Number(row.costEb??0)}
  if(id==='bicycle'){
    spec.speed=spec.km=0
  }else{
    if(speed.label&&!/^\d+\s*(СКО|MOVE)$/i.test(speed.label))spec.speedText=speed.label
    if(km.label&&!/^\d+\s*(км|km)\/ч$/i.test(km.label))spec.kmText=km.label
  }
  const current=Number(row.sdpCurrent??spec.hp),notes=String(row.notes??''),list=row.upgrades??[]
  if(!validVehicleSpec(spec)||!goodNotes(notes)||!Number.isInteger(current)||current<0||current>spec.hp||!Array.isArray(list)||list.length>100)return badSpec
  const slot={id:id||'custom',spec,damage:spec.hp-current,wear:0,notes,tuning:[]}
  if(!personalVehicle(slot,'',1,5))return badSpec
  for(const name of list){
    const text=clean(name)
    if(!text)continue
    if(!validTuning({text}))return badSpec
    const key=titles.get(text.toLowerCase())
    // Старый лист записывал тюнинг без автоматического изменения параметров.
    // Если игрок уже внёс точную прибавку вручную, второй раз её не начисляем.
    const v=personalVehicle(slot,'',1,5)
    if(!key||!fits(v,key,10)){slot.tuning.push({text});continue}
    if(key==='heavy'){
      if(model&&spec.hp===model.hp+20)spec.hp=model.hp
      else if(!model||spec.hp!==model.hp){slot.tuning.push({text});continue}
    }
    if(key==='seats'){
      if(model&&spec.seats===model.seats+2)spec.seats=model.seats
      else if(!model||spec.seats!==model.seats){slot.tuning.push({text});continue}
    }
    if(key==='armor'&&spec.armor===13&&model&&!model.stock?.armor)spec.armor=0
    slot.tuning.push(key)
  }
  return store(h,slot,0)
}
