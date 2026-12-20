import {pellets,rangesFor} from './red-ammo.js'
import {items} from './red-market.js'
import {roleRank} from './red-role-tables.js'
import {fleetVehicles,upgrades} from './red-fleet.js'
import {deckInfo,programs} from './red-net-data.js'
import {edgeSheet} from './red-pdf-gear.js'

const join=(...parts)=>parts.filter(Boolean).join(' · ')
// Имя для каждого экземпляра поля на повторных страницах. Первую оставляем
// с исходными именами, чтобы её можно было редактировать и без Кузницы.
export const copyField=(key,copy)=>copy?key+' (лист '+(copy+1)+')':key

function weaponFields(d,{weapon,name,damage,ammo,round,note,concealable},row,onboard=false){
  const suffix='_оружия_'+(onboard?'транспорта_':'')+row
  const skill=weapon.autoOnly?'Автоогонь':weapon.skill
  const ranges=pellets(weapon,round)?[13]:rangesFor(weapon,weapon.autoOnly?'auto':'single',round)
  const model=weapon.model||weapon.id
  const basic=items.get(model+'.normal')
  const hands=weapon.hands??(basic?(['pistol','heavyPistol','veryHeavyPistol','smg','heavySmg','lightBlade','blade','heavyBlade'].includes(model)?1:2):null)
  const hidden=concealable??weapon.concealable??(basic?['pistol','heavyPistol','smg','lightBlade','blade'].includes(model):null)
  const fields={
    ['Названия'+suffix]:join(name,note),
    ['Тип'+suffix]:(basic?.name||weapon.name)+(ranges?.[4]?'\n51–100 м · СЛ '+ranges[4]:''),
    ['Навык'+suffix]:skill,['Основа_навыка'+suffix]:d.bases[skill],['Урон'+suffix]:damage,
    ['Боепр'+suffix]:ammo,['СКОР'+suffix]:weapon.rof,
    ['Руки'+suffix]:onboard?'—':hands,['Скрываемо'+suffix]:onboard?'—':hidden==null?'':hidden?'Да':'Нет'
  }
  // На обеих таблицах после 26–50 идёт сразу 101–200. Пропущенный
  // диапазон выводим в колонке типа, без сдвига последующих значений.
  if(ranges)[0,1,2,3,5,6,7].forEach((band,i)=>{
    fields[(i+1)+'_дистанция'+suffix]=ranges[band]??'—'
  })
  return fields
}

const types={auto:'Автомобиль',bike:'Мотоцикл',air:'Воздушный транспорт',sea:'Водный транспорт'}
const tuning={armor:'Бронированное_шоссе',glass:'Пуленеробиваемое_стекло',avEngine:'Улучшение двигателя AV-4'}
const mounted={
  gun:{...items.get('assault.normal'),autoOnly:true,mag:30},
  flame:items.get('flamer'),rocket:{...items.get('rocket.normal'),mag:3},blade:items.get('greatBlade.normal')
}
function vehicleFields(d,v){
  const [drive,repair]=v.type==='air'?['Пилотирование','Авиатехника']:
    v.type==='sea'?['Судовождение','Судоремонт']:['Вождение','Автомеханика']
  const fields={
    'Название_транспорта':join('№'+v.num,v.name,v.active&&'в распоряжении'),
    'Тяжёлое_ранение 2':v.seats,'Тип_транспорта':types[v.type],
    'Навык_управления':join(drive,d.bases[drive]),'Навык_ремонта':join(repair,d.bases[repair]),
    'ПСП_1':v.current,'ПСП':v.hp,'ОС_транспорта_1':v.sp,'ОС_транспорта':v.armor,
    'Скорость_боевая':v.speed,'Скорость_повествовательная':v.km+' км/ч'
  }
  let row=0
  for(const [key,n] of Object.entries(v.mods)){
    const label=upgrades[key][0]
    fields[tuning[key]||label.replaceAll(' ','_')]=n
    const weapon=mounted[key]
    if(!weapon)continue
    const name=label+(n>1?' ×'+n:'')
    if(++row>2){
      fields['Тип_транспорта']+=' · '+name
      continue
    }
    const damage=weapon.autoOnly?'2к6×1–4':weapon.dice+'к6'
    Object.assign(fields,weaponFields(d,{weapon,name,damage,ammo:weapon.mag},row,true))
  }
  return fields
}

const deckNames={speed:'Быстрый_гонзалес',krash:'Декkrash',shield:'Программа_Щит',
  barrier:'Krash_барьер',lock:'ДНК_замок',quickWash:'Быстрая_уборка',whistle:'1_железо_1'}
function deckFields(h,deck){
  const {model,suit,fbcSlots,fromSuit,slots,used,range,targetRange,disks}=deck
  const diskSlots=h.kit.megaDisk||0
  const fields={
    'Название_транспорта 2':model.name,
    'Тип_транспорта 2':join(h.net.port?'Кибердека в Нейропорте':deck.arm?'Встроенная кибердека':'Кибердека',
      'СЕТь '+range+' м',h.net.port&&'Нейропорт '+targetRange+' м',diskSlots&&'Мегадиски '+disks+'/'+diskSlots)
  }
  let software=0
  for(const {id} of h.net.loadout){
    const program=programs.get(id)
    const field=deckNames[id]||program.name.replaceAll(' ','_')
    fields[field]=(fields[field]||0)+1
    if(id==='whistle')fields['1_железо']=program.name
    if(program.kind!=='hardware')software+=program.slots
  }
  // В Нейропорте железо занимает слоты Бодивейта и Мегадисков.
  const reserved=model.start||h.net.port?deck.base:0
  const softwareUsed=Math.min(reserved,software)
  Object.assign(fields,{
    'Универсальные_слоты_1':used-softwareUsed,'Универсальные_слоты':slots-reserved,
    'Программы_1':softwareUsed,'Программы':reserved,
    'Железо_1':fromSuit+disks,'Железо':(fbcSlots||Number(suit))+diskSlots
  })
  return fields
}

// Отсутствие настройки означает автоподбор, true разрешает и пустой лист.
export function pdfPages(h,d,guns,values,options){
  const fleet=fleetVehicles(h.fleet,roleRank(h,'nomad'))||[]
  const deck=deckInfo(h.net,h.kit,h.gloves,h.chair)
  const weapons=options.weapons??(guns.length>3||guns.some(gun=>gun.modified)||Object.keys(h.chromeMods||{}).length>0)
  const pages={
    edge:edgeSheet(h),
    weapons:weapons?Math.max(1,Math.ceil(guns.length/4)):0,
    transport:(options.transport??fleet.length)?Math.max(1,fleet.length):0,
    deck:Number(options.deck??!!deck.model),reference:Number(!!options.reference)
  }
  function put(fields,copy){
    for(const [key,value] of Object.entries(fields))values[copyField(key,copy)]=value
  }
  if(pages.weapons)guns.forEach((gun,i)=>put(weaponFields(d,gun,i%4+1),Math.floor(i/4)))
  if(pages.transport)fleet.forEach((vehicle,i)=>put(vehicleFields(d,vehicle),i))
  if(pages.deck&&deck.model)put(deckFields(h,deck),0)
  return pages
}
