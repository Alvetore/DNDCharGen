import {rangeGroups,soloRanges} from './red-solo-weapons.js'

// Стр. 349–350. Под покупку выбирается тип оружия, под установку — конкретный экземпляр.
// В таблице приведены только удлинённые и барабанные магазины. Штатный — у самого оружия.
const magazines={
  pistol:[18,36],heavyPistol:[14,28],veryHeavyPistol:[14,28],smg:[40,50],heavySmg:[50,60],
  shotgun:[8,16],assault:[35,45],sniper:[8,12],launcher:[4,6],rocket:[2,3]
}
const fed=Object.keys(magazines),ranged=[...fed,'bow'],long=['shotgun','assault','sniper']
const parts=new Map()
const models=new Map()
let catalog
for(const [id,name,price,slots,types,tip,page] of [
  ['drumMag','Барабанный магазин',500,1,fed,'Оружие нельзя скрыть под одеждой.'],
  ['nightSight','ИК прицел ночного видения',500,1,ranged,'Убирает штрафы к стрельбе из-за темноты, дыма или тумана.'],
  ['smartLink','Интерфейс умного оружия',500,2,ranged,'+1 к атаке при подключении через разъёмы или подкожный захват. Установка и снятие по часу.'],
  ['subLauncher','Подствольный гранатомёт',500,2,long,'На одну гранату. Нужны обе руки. Оружие нельзя скрыть под одеждой.'],
  ['subShotgun','Подствольный дробовик',500,2,long,'На два выстрела. Нужны обе руки. Оружие нельзя скрыть под одеждой.'],
  ['scope','Снайперский прицел',100,1,ranged,'+1 к одиночному или прицельному выстрелу с 51 м. Бонус не складывается с телеоптикой.'],
  ['extended','Расширенный магазин',100,1,fed,'Оружие нельзя скрыть под одеждой.'],
  ['bayonet','Штык-нож',100,1,long,'Лёгкое холодное оружие. Оружие нельзя скрыть под одеждой.'],
  ['shockBayonet','Электроштык',100,1,long,'В рукопашном бою действует как электрошоковая дубинка.',105],
  ['hypoBayonet','Штык-нож Аэрогиппо',100,1,long,'Атака Дракой. При попадании вместо урона вводит одну дозу вещества. При промахе доза остаётся. Перезарядка за действие.',174],
  ['grappleMount','Подствольный гарпун',100,1,[...long,'bow'],'Как Пистолет-крюк. Пока используется для перемещения, атаковать этим оружием нельзя.',174],
  ['silencer','Глушитель',100,1,fed.filter(type=>type!=='launcher'&&type!=='rocket'),'Чтобы услышать выстрел, нужна проверка Внимания против СЛ рефери. Звук попадания не заглушает.',174]
])parts.set(id,{id,name,price,slots,types,tip,page})

// «Бегущие по Грани», стр. 30–31. У экзотики переоснащение занимает один
// штатный слот, рельса совместимости его не предоставляет.
for(const [rebuild,name,page,types,description] of [
  ['power','Силовое',30,ranged,'Критическая травма наносит ещё 5 урона. Рикошет по известной цели за укрытием со штрафом −4, при прицельном выстреле только −8. Дистанция до цели по прямой. Для дроби выберите поверхность до 6 м, разлёт от неё до 6 м.'],
  ['smart','Умное',31,ranged,'Требует подключения через личный порт, сетевой разъём или смартлинк. Даёт +1 к атаке и разрешает улучшенные умные боеприпасы. Несовместимо с коннектором смартлинка.'],
  ['tech','Электромагнитное',31,ranged.filter(type=>!['launcher','rocket'].includes(type)),'Прицел видит контуры сквозь тонкое укрытие. Зарядите оружие действием движения на 20 раундов или до выстрела. Следующая невзрывная атака со СКА 1 проходит сквозь тонкое укрытие без урона ему и учитывает половину ОС цели с округлением вверх.']
]){
  const id=rebuild+'Rebuild'
  parts.set(id,{id,name:name+' переоснащение',price:1000,slots:2,types,rebuild,sources:{edge:page},
    tip:'Одно переоснащение на оружие. Установка и снятие по часу. '+description})
}

// Interface, стр. 192–196. Этим модулям не нужен слот, в том числе
// на экзотике. Рельса даёт только один слот оптики.
const pistols=['pistol','heavyPistol','veryHeavyPistol']
const soloParts=[
  ['ammoModule','Модуль совместимости боеприпасов',100,192,[...pistols,'smg','heavySmg',...long],
    'Разрешает небазовые боеприпасы прежнего калибра. Не для огнемётов.',{check:true,permanent:true}],
  ['bowString','Усиленная тетива',250,192,['bow'],
    'Вне стойки Кюдо урон +1к6 до 5к6. Нужны две руки, кроме имплантированного оружия.',{check:true,permanent:true}],
  ['sniperCaliber','Перекалибровка снайперской винтовки',300,192,['sniper'],
    'Урон +1к6 до 6к6.',{check:true,permanent:true}],
  ['opticRail','Рельса совместимости',50,192,ranged,
    'Только для экзотического оружия. Даёт один слот для прицела.',{check:true}],
  ['pistolAuto','Автоспуск пистолета',100,196,pistols,
    'Автоогонь автоматического пистолета ×3 и подавление. При отличном качестве или исходном автоогне ×4.'],
  ['slugAuto','Узел автоматического управления огнём',100,196,['shotgun'],
    'Автоогонь за 4 жакана, ×3 или ×4. За 4 дроби проверка Автоогня, Уклонение цели −3.',{check:true}]
]
for(const [id,name,price,page,types,tip,extra] of soloParts)
  parts.set(id,{id,name,price,page,types,tip,slots:0,...extra})
for(const [types,...rows] of rangeGroups)for(const [range,name] of rows){
  const id='range-'+range
  parts.set(id,{id,types,name:'Дальность · '+name,slots:0,range,price:100,page:193,
    tip:'Заменяет СЛ одиночного выстрела.'})
}
for(const [cycle,name] of [['smg','ПП ×4'],['autoPistol','Автоматический пистолет ×4']]){
  const id='cycle-'+cycle
  parts.set(id,{id,name:'Циклический механизм · '+name,cycle,check:true,types:['smg','heavySmg'],
    slots:0,price:100,page:196,tip:'Заменяет исходный автоогонь ПП ×3.'})
}
const mountKey=(id,type)=>id.startsWith('range-')?'rangeMod.'+type+'-'+id.slice(6):
  id.startsWith('cycle-')?'smgCycle.'+type+'-'+id.slice(6):id+'.'+type
const mountDescription=part=>'Без слота. '+(part.check?'СЛ17. ':'')+(part.permanent?'Нельзя снять. ':'')+part.tip
export function soloMountOffers(offer,items){
  function group(id,name,options){
    const {page,price}=options[0]
    offer('soloWeapon',id,name,price,{mount:true,sources:{interface:page}},options.flatMap(part=>
      part.types.map(type=>({code:mountKey(part.id,type).split('.')[1],mountType:type,mountId:part.id,
        label:items.get(type+'.normal').name+(part.id===id?'':' · '+part.name),tip:mountDescription(part),
        ranges:soloRanges[part.range]}))))
  }
  for(const [id,name] of soloParts)group(id,name,[parts.get(id)])
  group('rangeMod','Модификация таблицы дальности',[...parts.values()].filter(p=>p.range))
  group('smgCycle','Внутренний циклический механизм ПП',[...parts.values()].filter(p=>p.cycle))
}

// Установка привязана к экземпляру, сам каталог не изменяется.
export function mountedWeapon(weapon,mounts,slot){
  const list=mounts[slot]||[]
  if(!list.some(id=>parts.get(id)?.slots===0||parts.get(id)?.rebuild))return weapon
  const next={...weapon}
  for(const id of list){
    const {range,cycle,rebuild}=parts.get(id)
    if(rebuild)next.rebuild=rebuild
    if(range)next.ranges=soloRanges[range]
    if(cycle)Object.assign(next,{autoType:cycle,autoMax:4})
    if(id==='sniperCaliber')next.dice=Math.min(6,weapon.dice+1)
    if(id==='bowString')Object.assign(next,{dice:Math.min(5,weapon.dice+1),bowString:true})
    if(id==='ammoModule')next.allAmmo=true
    if(id==='pistolAuto'||id==='slugAuto')Object.assign(next,{
      autoType:'autoPistol',autoMax:weapon.bonus||weapon.autoType?4:3,
      autoCost:id==='slugAuto'?4:10,suppress:id==='pistolAuto',slugAuto:id==='slugAuto'
    })
  }
  return next
}

function size(id,type){
  if(id==='extended')return magazines[type]?.[0]
  if(id==='drumMag')return magazines[type]?.[1]
}
const slotsText=n=>!n?'без слота':n===1?'1 слот':'2 слота'
export function mountOffers(items){
  catalog=items
  for(const item of items.values())if(item.mountSlots)models.set(item.key,item)
  return [...parts.values()].filter(p=>p.slots).map(({id,name,price,slots,types,tip,page,rebuild,sources})=>({
    id,name,price,tip:(rebuild?'2 слота, на экзотике 1':slotsText(slots))+' · '+tip,sources:sources||(page?{interface:page}:undefined),
    variants:types.map(code=>{
      const limit=size(id,code)
      const restriction=id==='grappleMount'&&code==='bow'?' · только арбалет':''
      const label=items.get(code+'.normal').name+(limit?' · '+limit+' патр.':restriction)
      return {code,label}
    })
  }))
}
export const hasMount=(mounts,slot,id)=>!!mounts?.[slot]?.includes(id)
export function capacity(weapon,mounts,slot){
  for(const id of mounts?.[slot]||[]){
    const limit=size(id,weapon.model||weapon.id)
    if(limit)return limit
  }
  return weapon.mag
}

function slotWeapon(slot,kit){
  const [key,num]=slot.split(':'),[type,quality]=key.split('.')
  if(slot!==key+':'+Number(num)||!Number.isInteger(+num)||+num<1||!(+num<=kit[key]))return
  const item=catalog.get(key)
  if(item?.mountSlots)return item
  if(item?.exotic&&item.caliber&&!item.thrown&&ranged.includes(item.model))return {...item,mountSlots:0}
  if(ranged.includes(type)&&['low','normal','high'].includes(quality)&&key===type+'.'+quality)
    return {...item,model:type,mountSlots:3}
}
const slotCost=(weapon,part)=>weapon.exotic&&part.rebuild?1:part.slots
const used=(weapon,list)=>list.reduce((sum,id)=>sum+slotCost(weapon,parts.get(id)),0)
const canConceal=(weapon,list)=>weapon.concealable&&!list.some(id=>
  ['extended','drumMag','bayonet','subLauncher','subShotgun'].includes(id))
export function factoryInfo(weapon){
  const {model,mag,mountSlots,factory=[]}=weapon
  return {
    factoryMag:factory.map(id=>size(id,model)).find(Boolean)??mag,
    freeSlots:mountSlots-used(weapon,factory),
    factoryConcealable:canConceal(weapon,factory),
    factoryNames:factory.map(id=>parts.get(id).name).join(', ')
  }
}
const sight=id=>id==='nightSight'||id==='scope'
const limit=(weapon,list)=>weapon.mountSlots+Number(list.includes('opticRail'))
function problem(weapon,list,id){
  const {model:type,fixedMagazine,crossbow,caliber,exotic}=weapon
  const part=parts.get(id)
  if(!part?.types.includes(type)||weapon.allowedMounts&&!weapon.allowedMounts.includes(id))
    return 'Приспособление не подходит к оружию.'
  if(weapon.id==='projectileSystem'&&id!=='smartRebuild')return 'Система запуска снарядов допускает только умное переоснащение.'
  if(part.rebuild&&list.some(key=>parts.get(key).rebuild))return 'Сначала снимите установленное переоснащение.'
  if(part.rebuild==='smart'&&(weapon.smartLink||list.includes('smartLink'))||id==='smartLink'&&list.includes('smartRebuild'))
    return 'Умное переоснащение несовместимо с коннектором смартлинка.'
  if(exotic&&part.rebuild&&!weapon.mountSlots)return 'У экзотического оружия нет свободного слота для переоснащения.'
  if(exotic&&!weapon.allowedMounts&&part.slots&&!part.rebuild&&(!list.includes('opticRail')||!sight(id)))return 'Для экзотики нужны рельса и прицел.'
  if(id==='opticRail'&&!exotic)return 'Только для экзотического оружия.'
  if(id==='ammoModule'&&(!['medium','heavy','veryHeavy','rifle','slug','shot','magnetic','city','needle'].includes(caliber)||
     ['dragon','flamer'].includes(weapon.id)))return 'Нужны пули или дробь, кроме огнемётов.'
  if(id==='pistolAuto'&&['shot','slug','arrow'].includes(caliber))return 'Не для жаканов, дроби и стрел.'
  if(id==='slugAuto'&&!['shot','slug','magnetic'].includes(caliber))return 'Нужен дробовик с жаканами или дробью.'
  if(part.range&&list.some(key=>parts.get(key).range))return 'Уже изменена таблица дальности.'
  if(part.cycle&&((weapon.autoMax??3)!==3||list.some(key=>parts.get(key).cycle)))return 'Требуется исходный автоогонь ПП ×3.'
  if(id==='grappleMount'&&type==='bow'&&crossbow===false)return 'Нужен арбалет.'
  if(fixedMagazine&&size(id,type))return 'У этой модели несменный магазин.'
  if(list.includes(id))return 'Уже установлено.'
  if(size(id,type)&&list.some(other=>size(other,type)))return 'Сначала снимите установленный магазин.'
  if(used(weapon,list)+slotCost(weapon,part)>limit(weapon,list))return 'Не хватает слотов.'
  return ''
}
// Комплектные детали уже оплачены вместе с оружием. Снятые остаются
// доступны для установки на тот же тип, но не продаются отдельно.
function stock(kit){
  const amounts={}
  for(const [key,n] of Object.entries(kit)){
    const weapon=models.get(key)
    if(!weapon?.factory)continue
    for(const id of weapon.factory){
      const part=mountKey(id,weapon.model)
      amounts[part]=(amounts[part]||0)+n
    }
  }
  return amounts
}
export function readMounts(raw,kit){
  const mounts={},allocated={},included=stock(kit)
  if(raw===undefined)raw={}
  const invalid=()=>{throw Error('Некорректные приспособления для оружия Cyberpunk RED.')}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid()
  for(const [slot,list] of Object.entries(raw)){
    const weapon=slotWeapon(slot,kit)
    if(!weapon||!Array.isArray(list)||!list.length||list.length>parts.size)invalid()
    const attached=[]
    for(const id of list){
      if(problem(weapon,attached,id))invalid()
      const key=mountKey(id,weapon.model)
      allocated[key]=(allocated[key]||0)+1
      if(allocated[key]>(kit[key]||0)+(included[key]||0))invalid()
      attached.push(id)
    }
    if(weapon.factory?.some(id=>locked(weapon,id)&&!attached.includes(id)))invalid()
    mounts[slot]=attached
  }
  for(const [key,n] of Object.entries(kit)){
    const weapon=models.get(key)
    if(weapon?.factory?.some(id=>locked(weapon,id)))for(let i=1;i<=n;i++)if(!mounts[key+':'+i])invalid()
  }
  return mounts
}
function installed(mounts,type,id){
  let count=0
  for(const [slot,list] of Object.entries(mounts)){
    if(!list.includes(id))continue
    const model=catalog.get(slot.split(':')[0])?.model||slot.split('.')[0]
    if(model===type)count++
  }
  return count
}
export function returnMount(h,item,n){
  if(item.mount&&installed(h.mounts,item.mountType||item.key.split('.')[1],item.mountId||item.id)>n+(stock(h.kit)[item.key]||0))
    return 'Сначала снимите приспособление с оружия на листе.'
  if(!item.skill)return ''
  const slot=item.key+':'+(n+1),attached=h.mounts[slot]||[]
  if(attached.some(id=>!item.factory?.includes(id)))
    return 'Сначала снимите приспособления с экземпляра №'+(n+1)+' на листе.'
  if(item.factory){
    const included=stock(h.kit)
    for(const id of item.factory)if(!attached.includes(id)&&!available(h,item.model,id,included))
      return 'Сначала освободите комплектное приспособление «'+parts.get(id).name+'» на другом оружии.'
    if(h.ammo.mags[slot+':sub']?.qty)return 'Сначала разрядите подствольное оружие.'
  }
  return ''
}
function available(h,type,id,included=stock(h.kit)){
  const key=mountKey(id,type)
  return (h.kit[key]||0)+(included[key]||0)>installed(h.mounts,type,id)
}

export const permanentMount=id=>!!parts.get(id)?.permanent
const locked=(weapon,id)=>permanentMount(id)||weapon.id==='deathwind'&&id==='smartLink'
export const mountCheck=id=>parts.get(id)?.check
function installProblem(h,slot,weapon,id){
  const error=problem(weapon,h.mounts[slot]||[],id)
  if(error)return error
  if(id==='grappleMount'&&h.guns?.names[slot]?.type==='bow')return 'Нужен арбалет.'
  const limit=size(id,weapon.model)
  if(limit&&h.ammo.mags[slot]?.qty>limit)return 'Сначала разрядите оружие.'
  if(!permanentMount(id))return ''
  const [key,num]=slot.split(':')
  return +num>h.kit[key]-(h.missions?.active?.loans[key]?.count||0)?'Нельзя установить несъёмный модуль на выданное оружие.':''
}
// Для покупки достаточно одного подходящего экземпляра. Наличие свободной
// детали в инвентаре проверяем только при установке.
export function compatibleMounts(h){
  const keys=new Set()
  for(const [key,n] of Object.entries(h.kit)){
    const weapon=slotWeapon(key+':1',h.kit)
    if(!weapon)continue
    for(const {id,types} of parts.values()){
      if(!types.includes(weapon.model))continue
      const variant=mountKey(id,weapon.model)
      if(keys.has(variant)||!catalog.get(variant)?.mount)continue
      for(let i=1;i<=n;i++){
        if(installProblem(h,key+':'+i,weapon,id))continue
        keys.add(variant)
        break
      }
    }
  }
  return keys
}
export function changeMount(h,target,kitItem){
  const [key,num,remove]=target.dataset.value.split(':'),slot=key+':'+num
  const weapon=slotWeapon(slot,h.kit)
  if(!weapon)return 'Выберите оружие со слотами.'
  const type=weapon.model
  const list=h.mounts[slot]||[]
  if(remove){
    if(!list.includes(remove))return 'Приспособление не установлено.'
    if(locked(weapon,remove))return 'Это приспособление нельзя снять.'
    if(remove==='opticRail'&&list.some(sight))return 'Сначала снимите прицел.'
    const mags=h.ammo.mags
    if(remove==='smartRebuild'&&mags[slot]){
      const mag=mags[slot]
      if((mag.mixed||[mag.key]).some(key=>catalog.get(key)?.id==='enhancedSmart')){
        if(mag.qty)return 'Сначала разрядите улучшенные умные боеприпасы.'
        mag.key=''
      }
    }
    if(size(remove,type)&&mags[slot]?.qty>kitItem(key).mag)return 'Сначала разрядите оружие.'
    if(remove==='subLauncher'||remove==='subShotgun'){
      if(mags[slot+':sub']?.qty)return 'Сначала разрядите подствольное оружие.'
      delete mags[slot+':sub']
    }
    if(list.length===1)delete h.mounts[slot]
    else h.mounts[slot]=list.filter(id=>id!==remove)
    return ''
  }
  const id=target.closest('.redLoad').querySelector('[data-red-mount]').value
  const error=installProblem(h,slot,weapon,id)
  if(error)return error
  if(!available(h,type,id))return 'Нет свободного приспособления нужного типа.'
  h.mounts[slot]=[...list,id]
  return ''
}

export function mountOptions(h,weapon,slot,print){
  const profile=slotWeapon(slot,h.kit)
  if(!profile||!slot.startsWith(weapon.key+':'))return
  const type=profile.model,list=h.mounts[slot]||[],choices=[]
  const included=!print&&stock(h.kit)
  if(!print)for(const part of parts.values()){
    const {id,name}=part
    const key=mountKey(id,type)
    if(list.includes(id)||!h.kit[key]&&!included[key])continue
    const blocked=installProblem(h,slot,profile,id)||(!available(h,type,id,included)?'Уже на другом оружии.':'')
    choices.push({id,label:name+' · '+slotsText(slotCost(profile,part))+(part.check?' · СЛ17':'')+(part.permanent?' · навсегда':''),blocked})
  }
  if(weapon.exotic&&!list.length&&!choices.length)return
  return {attached:list.map(id=>({...parts.get(id),locked:locked(profile,id)})),used:used(profile,list),choices,limit:limit(profile,list),
    concealable:canConceal(weapon,list)}
}
