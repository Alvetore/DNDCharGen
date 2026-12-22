import {equipment,zones,maxMoney} from './red-gear.js'

// Свои вещи хранятся на листе. Цена справочная, ключей и возвратов Ночного рынка у них нет.
export const customSlots={gear:'Снаряжение',ammo:'Боеприпасы',devices:'Техника',medical:'Медицина',mount:'Модули',clothes:'Одежда'}
export const storage={carried:'При себе',bag:'В рюкзаке',home:'Дома',vehicle:'В транспорте'}
export const qualities={standard:'Обычное',poor:'Низкое',excellent:'Отличное (+1)'}
export const damageTypes={normal:'Обычный',melee:'Половина ОС',piercing:'Бронебойный',direct:'Прямой по ПЗ',rubber:'Нелетальный',special:'Особый'}
const weaponSkills={handgun:'Короткоствольное оружие',shoulder_arms:'Длинноствольное оружие',
  heavy_weapons:'Тяжёлое оружие',archery:'Луки и арбалеты',melee_weapon:'Холодное оружие',brawling:'Драка',
  athletics:'Атлетика',autofire:'Автоогонь',pilot_air:'Пилотирование'}
export const attackSkills=Object.values(weaponSkills)
const invalid=()=>{throw Error('Некорректный предмет в ручном снаряжении Cyberpunk RED.')}
const text=(s,max,required=false)=>{
  if(typeof s!=='string'||s.length>max||required&&!s.trim())invalid()
  return s.trim()
}
const number=(n,min,max)=>{
  if(!Number.isSafeInteger(n)||n<min||n>max)invalid()
  return n
}
const flag=b=>typeof b==='boolean'?b:invalid()
const choice=(s,options)=>typeof s==='string'&&Object.hasOwn(options,s)?s:invalid()
function readItem(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid()
  const {kind}=raw
  const item={id:number(raw.id,1,Number.MAX_SAFE_INTEGER),kind,name:text(raw.name,180,true),note:text(raw.note,6000),cost:number(raw.cost,0,maxMoney)}
  if(kind==='gear')return {...item,slot:choice(raw.slot,customSlots),qty:number(raw.qty,0,999999),storage:choice(raw.storage,storage)}
  const ready=flag(raw.ready)
  // Износ надетой защиты находится только в h.wear, как у брони из каталога.
  if(kind==='armor'){
    const zone=choice(raw.zone,zones),sp=number(raw.sp,1,999)
    return {...item,ready,zone,sp,penalty:number(raw.penalty,0,zone==='shield'?0:99),wear:number(raw.wear,0,ready?0:sp)}
  }
  if(kind!=='weapon'||!attackSkills.includes(raw.skill))invalid()
  const mag=number(raw.mag,0,99999)
  const single=flag(raw.single??false)
  if(single&&mag!==1)invalid()
  return {...item,ready,skill:raw.skill,damage:text(raw.damage,80,true),type:choice(raw.type,damageTypes),
    rof:number(raw.rof,1,99),mag,ammo:number(raw.ammo,0,mag),round:text(raw.round,160),
    quality:choice(raw.quality,qualities),concealable:flag(raw.concealable),noCrit:flag(raw.noCrit),
    single,noRoll:flag(raw.noRoll??false),area:flag(raw.area??false)}
}
export function readCustom(raw=[]){
  if(!Array.isArray(raw)||raw.length>1000)invalid()
  const list=raw.map(readItem)
  if(new Set(list.map(item=>item.id)).size!==list.length)invalid()
  const active=list.filter(item=>item.kind==='armor'&&item.ready)
  if(new Set(active.map(item=>item.zone)).size!==active.length)invalid()
  return list
}
export const currentWear=(h,item)=>item.ready?h.wear[item.zone]:item.wear
export function customSlot(item){
  if(item.kind==='gear')return item.storage==='carried'&&item.qty?item.slot:''
  return item.ready?item.zone||'weapon':''
}
export function weaponDetails(item){
  return [item.skill,damageTypes[item.type],item.round,qualities[item.quality],item.concealable?'Можно скрыть':'Нельзя скрыть',
    item.noCrit&&'Без критических травм',item.noRoll&&'Без проверки атаки',item.single&&'Одноразовое',item.area&&'По площади'].filter(Boolean).join(' · ')
}
export function customDamage(damage){
  const match=damage.replace(/\s/g,'').match(/^(\d{1,2})[кkdд]6(?:([+−-])([0-9]{1,3}))?$/i)
  if(!match||!+match[1]||+match[1]>30)return null
  return {count:+match[1],bonus:match[3]?(match[2]==='+'?1:-1)*Number(match[3]):0}
}

// input.wear всегда описывает текущий износ редактируемой вещи, независимо от места хранения.
export function saveCustom(h,input,id=0){
  const old=h.custom.find(row=>row.id===id)
  if(id&&(!old||input&&input.kind!==old.kind))return 'Предмет не найден.'
  if(!id&&h.custom.length>=1000)return 'На листе уже 1 000 ручных предметов.'
  if(!id){
    const ids=new Set(h.custom.map(row=>row.id))
    id=1
    while(ids.has(id))id++
  }
  const wear={...h.wear}
  if(old?.kind==='armor'&&old.ready)wear[old.zone]=0
  let item
  try{
    if(input){
      item=readItem({...input,id,...(input.kind==='armor'&&input.ready?{wear:0}:{})})
      if(item.kind==='armor'&&item.ready)wear[item.zone]=number(input.wear,0,item.sp)
    }
  }catch{return 'Проверьте название, числовые параметры, запас и вместимость.'}
  const custom=!item?h.custom.filter(row=>row!==old):old?h.custom.map(row=>row===old?item:row):[...h.custom,item]
  if(item?.kind==='armor'&&item.ready){
    const occupied=equipment(h).worn[item.zone]
    if(occupied&&(!occupied.custom||occupied.id!==old?.id))
      return 'Уже надето «'+occupied.name+'». Сначала снимите его или уберите новую защиту в рюкзак.'
    const problem=equipment({...h,custom,wear}).problem
    if(problem)return problem
  }
  h.custom=custom
  h.wear=wear
  return ''
}

function legacySkill(w){
  if(Object.hasOwn(weaponSkills,w.skillId))return weaponSkills[w.skillId]
  const name=w.category||''
  if(/Melee/.test(name))return weaponSkills.melee_weapon
  if(/Rifle|Shotgun/.test(name))return weaponSkills.shoulder_arms
  if(/Launcher/.test(name))return weaponSkills.heavy_weapons
  if(/Bow|Crossbow/.test(name))return weaponSkills.archery
  if(name==='Thrown Grenade')return weaponSkills.athletics
  return weaponSkills.handgun
}
function legacyWeapon(w,warnings){
  const profiles=w.damageProfiles??[],index=w.selectedProfile??0
  if(!Array.isArray(profiles)||profiles.length>100||!Number.isInteger(index)||index<0||index>=Math.max(1,profiles.length)||
    profiles.some(p=>!p||typeof p!=='object'||Array.isArray(p)))invalid()
  const profile=profiles[index]
  const selected={...w,...profile}
  const {magCapacity=0,ammoType='',quality}=selected
  const key=JSON.stringify([ammoType,magCapacity])
  let ammo=(key===JSON.stringify([w.ammoType??'',w.magCapacity??0])?w.currentAmmo:w.profileAmmo?.[key])??0
  if(ammo>magCapacity){
    warnings.push(w.name+' · в старом магазине '+ammo+' патронов, вместимость '+magCapacity+'. Загружено '+magCapacity+'.')
    ammo=magCapacity
  }
  const skill=legacySkill(selected)
  const type=selected.armorPenetration==='ignore'?'direct':selected.armorPenetration==='half'||
    !selected.armorPenetration&&skill===weaponSkills.melee_weapon?'melee':'normal'
  const details=[profile&&'Выбран режим «'+profile.name+'».',
    ...profiles.map(p=>[p.name,p.damage,p.standardRof&&'СКОР '+p.standardRof,p.ammoType,p.magCapacity&&'магазин '+p.magCapacity].filter(Boolean).join(' · ')),
    w.sourceCyberwareId&&'Оружие киберимпланта',selected.bodyRequirement&&'ТЕЛО '+selected.bodyRequirement,
    selected.autofireLimit&&'Автоогонь ×'+selected.autofireLimit]
  return {kind:'weapon',ready:w.isEquipped!==false,damage:selected.damage||'—',skill,type,
    rof:selected.standardRof||1,mag:magCapacity,ammo,round:ammoType==='None'?'':ammoType,
    quality:quality==='Excellent'?'excellent':quality==='Poor'?'poor':'standard',concealable:!!w.concealable,noCrit:selected.canCrit===false,
    noRoll:selected.attackRequiresRoll===false,single:!!selected.consumable&&magCapacity===1,area:selected.category==='Thrown Grenade',
    details:details.filter(Boolean).join('\n')}
}
function legacyGear(g){
  const category=String(g.category||'')
  const slot=/боеприпас|аммуниц|патрон|ammo|ammunition|гранат|grenade/i.test(category)?'ammo':
    /одежд|стиль|fashion|cloth/i.test(category)?'clothes':/medic|медиц/i.test(category)?'medical':
    /электрон|техник|device|electronic|агент|agent|cyberdeck/i.test(category)?'devices':
    /приспособлен|модул|attachment/i.test(category)?'mount':'gear'
  const details=[category,g.priceLabel,g.billingPeriod==='monthly'&&'Ежемесячная оплата',g.isActive===false&&'Отключено',g.wornOn].filter(Boolean).join(' · ')
  return {kind:'gear',qty:g.quantity??1,storage:g.storage||'carried',slot,details}
}
// Импорт старого чарника не является покупкой. Сохраняем остаток денег и снаряжение вне каталога.
export function importCustom(h,legacy){
  const warnings=[],draft={...h,wear:{...h.wear},custom:[...h.custom]}
  function add(raw,{details,...fields}){
    const note=[raw.notes,details].filter(Boolean).join('\n')
    const error=saveCustom(draft,{name:raw.name||'Без названия',note,cost:raw.costEb??0,...fields})
    if(error)throw Error('Не удалось перенести предмет «'+raw.name+'». '+error)
  }
  for(const w of legacy.weapons||[]){
    add(w,legacyWeapon(w,warnings))
    if(w.damageProfiles?.length)warnings.push(w.name+' · перенесён выбранный режим оружия, остальные перечислены в описании.')
  }
  for(const g of legacy.gear||[])add(g,legacyGear(g))
  function armor(a,zone,ready){
    if(!a||!a.spMax)return
    const {spMax:sp,spCurrent=sp}=a
    if(ready&&equipment(draft).worn[zone]){
      ready=false
      warnings.push(a.name+' · зона занята, броня перенесена в рюкзак.')
    }
    add(a,{kind:'armor',ready,zone,sp,wear:sp-spCurrent,penalty:zone==='shield'?0:Math.abs(a.penalty||0)})
  }
  for(const zone of Object.keys(zones))armor(legacy.armor?.[zone],zone,true)
  for(const a of legacy.spareArmor||[])armor(a,a.location,false)
  h.custom=draft.custom
  h.wear=draft.wear
  return warnings
}
