import {drugs,roleCheck,specialties,techSkills,medicineLevel,vehicleSkills} from './red-abilities.js'
import {syncTrauma} from './red-trauma.js'

// Основная книга, стр. 140, 147–150. Цена категории, СЛ, срок и половина срока.
const categories=new Map([
  [10,['Дёшево',9,'1 ч','30 мин']],
  [20,['Повседневно',9,'1 ч','30 мин']],
  [50,['Недёшево',13,'6 ч','3 ч']],
  [100,['Премиум',17,'1 день','½ дня']],
  [500,['Дорого',21,'1 неделя','½ недели']],
  [1000,['Очень дорого',24,'2 недели','1 неделя']],
  [5000,['Роскошь',29,'1 месяц','½ месяца']],
  [10000,['Супер роскошь',29]]
])
export const prices=Array.from(categories,([price,[name]])=>[price,name])
export const vehicleDamage={
  minor:['Незначительные повреждения',9,'3 ч','1 ч 30 мин'],
  serious:['Серьёзные повреждения',13,'1 день','½ дня'],
  destroyed:['Транспорт разрушен',17,'1 неделя','½ недели']
}
export const projectKinds={
  fabrication:specialties.tech.fabrication[0],repair:'Полный ремонт',field:'Аварийный ремонт',
  upgrade:specialties.tech.upgrade[0],invention:specialties.tech.invention[0]
}
export const upgrades={
  humanity:'ПЧ импланта от 2к6 −1к6, кроме боргирования',
  slot:'Ещё один слот существующего типа',
  simple:'Полный ремонт вдвое быстрее',
  concealed:'Скрываемое одноручное оружие',
  quality:'Оружие стандартного качества → отличное',
  exotic:'Слот приспособления для экзотики',
  ammo:'Один вид особых боеприпасов для экзотики',
  armor:'ОС +1 при наличии брони',
  vehicle:'Тюнинг Кочевника первого ранга',
  blueprint:'Изобретённая модификация'
}
const has=(obj,id)=>typeof id==='string'&&Object.hasOwn(obj,id)
const validPrice=price=>categories.has(price)||Number.isSafeInteger(price)&&price>=10000&&price<=999999999
const itemKey=name=>name.trim().toLowerCase().replace(/\s+/gu,' ')
const text=(value,n)=>typeof value==='string'&&value.length<=n
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
export const transport=skill=>vehicleSkills.includes(skill)&&techSkills.includes(skill)

export function quoteProject({kind,skill,price,mod='',extra=0,damage=''}){
  if(!has(projectKinds,kind)||!techSkills.includes(skill))return {error:'Выберите работу и навык Техника.'}
  const repair=kind==='repair'||kind==='field'
  if(repair&&transport(skill)){
    if(!has(vehicleDamage,damage)||mod!==''||extra!==0||price!==0)return {error:'Укажите повреждения транспорта.'}
    const [,dc,time,half]=vehicleDamage[damage]
    return {dc,time,half,materials:0}
  }
  if(damage!==''||!validPrice(price))return {error:'Проверьте цену предмета.'}
  if(kind==='invention'&&price<500)return {error:'Рефери назначает изобретению категорию «Дорого» или выше.'}
  if(kind==='upgrade'?!has(upgrades,mod):mod!=='')return {error:'Выберите модификацию.'}
  if(mod==='vehicle'&&(!transport(skill)||price!==1000))return {error:'Для тюнинга выберите навык транспорта. Цена для расчёта 1 000 eb.'}
  if(mod==='blueprint'?!validPrice(extra)||extra<500:extra!==0)return {error:'Укажите цену изобретённой модификации от 500 eb.'}
  const [,dc,time,half]=categories.get(Math.min(price,10000))
  const months=Math.ceil(price/10000)
  const materials=kind==='upgrade'?price+extra:
    kind==='fabrication'?price>=10000?Math.ceil(price/2):prices.findLast(([n])=>n<price)?.[0]??5:0
  return {dc,time:time||months+' мес.',half:half||months/2+' мес.',materials}
}

function projectData(raw){
  if(!record(raw)||!text(raw.name,80)||!raw.name.trim()||!text(raw.notes,360))return
  const {kind,skill,price,mod='',extra=0,damage='',name,notes}=raw
  return {kind,skill,price,mod,extra,damage,name:name.trim(),notes}
}
export const completed=p=>p.total>quoteProject(p).dc
const sameItem=(a,b)=>itemKey(a.name)===itemKey(b.name)
function projectConflict(entries,p){
  if(entries.some(old=>sameItem(old,p)&&old.kind===p.kind&&!completed(old)))return 'Незавершённый проект уже есть. Повторите попытку в журнале.'
  if(p.kind==='upgrade'&&entries.some(old=>sameItem(old,p)&&old.kind==='upgrade'&&completed(old)))
    return 'У предмета уже есть модификация. Для другого экземпляра уточните название.'
  if(p.kind==='field'){
    const last=entries.findLast(old=>sameItem(old,p)&&['field','repair'].includes(old.kind)&&completed(old))
    if(last?.kind==='field')return 'Перед следующим аварийным ремонтом нужен полный ремонт.'
  }
  return ''
}

// Объекты мастерской учитываются отдельно от покупок, поэтому удаление записи
// или повторная попытка не возвращает деньги в кошелёк.
export function planProject(h,d,raw,toolkit=false){
  const entries=h.workshop.projects
  const retry=Number.isInteger(raw)
  if(retry&&(!entries[raw]||completed(entries[raw])||entries[raw].attempts>=Number.MAX_SAFE_INTEGER))return {error:'Нет такой незавершённой работы.'}
  if(!retry&&entries.length>=200)return {error:'Освободите место в журнале проектов.'}
  const project=projectData(retry?entries[raw]:raw)
  if(!project)return {error:'Дайте проекту название до 80 символов. Описание до 360 символов.'}
  const quote=quoteProject(project)
  if(quote.error)return quote
  const {kind,skill}=project
  const conflict=!retry&&projectConflict(entries,project)
  if(conflict)return {error:conflict}
  if(!d.ranks.tech)return {error:'Нужен Техник.'}
  const check=kind==='repair'?{base:d.bases[skill]}:roleCheck(h,d,kind,skill,toolkit)
  if(!check)return {error:'Нужен ранг специализации «'+projectKinds[kind]+'».'}
  const spend=retry?0:quote.materials
  if(spend>h.money)return {error:'Не хватает '+(spend-h.money)+' eb на материалы.'}
  return {project,quote,spend,base:check.base,dc:quote.dc,title:projectKinds[kind]+' · '+project.name,
    previous:retry?entries[raw]:null,index:retry?raw:entries.length}
}
export function recordProject(h,plan,total){
  const {project,quote,spend,previous,index}=plan
  if(plan.error||!Number.isSafeInteger(total)||spend>h.money||(h.workshop.projects[index]??null)!==previous)
    return {error:'Нельзя записать результат. Проверьте проект и средства.'}
  const entry={...project,total,attempts:(previous?.attempts||0)+1}
  h.money-=spend
  // Повтор фиксируется по дате последней попытки. Полный ремонт может
  // завершиться уже после аварийного, даже если его начали раньше.
  if(previous)h.workshop.projects.splice(index,1)
  h.workshop.projects.push(entry)
  return {entry,success:total>quote.dc}
}

export function forgetProject(h,index){
  const rows=h.workshop.projects
  if(!Number.isInteger(index)||!rows[index])return 'Проект не найден.'
  const entry=rows[index]
  if(entry.kind==='repair'&&completed(entry)){
    const rest=rows.filter((p,i)=>i!==index&&sameItem(entry,p))
    for(let i=0;i<rest.length;i++)if(projectConflict(rest.slice(0,i),rest[i]))
      return 'Сначала уберите связанный аварийный ремонт.'
  }
  rows.splice(index,1)
  return ''
}

export const synthesisCost=200
export const maxDoses=999
export function planSynthesis(h,d,id){
  const check=has(drugs,id)&&roleCheck(h,d,'synthesis',id)
  if(!check)return {error:'Выберите изученный препарат.'}
  if(h.money<synthesisCost)return {error:'Для синтеза нужно 200 eb.'}
  const doses=medicineLevel(d.training.active)
  if((h.workshop.stock[id]||0)+doses>maxDoses)return {error:'Освободите место в запасе препарата.'}
  return {...check,doses}
}
export function synthesize(h,d,id,total){
  const plan=planSynthesis(h,d,id)
  if(plan.error||!Number.isSafeInteger(total))return {error:plan.error||'Проверьте результат синтеза.'}
  const made=total>plan.dc?plan.doses:0
  if(made)h.workshop.stock[id]=(h.workshop.stock[id]||0)+made
  h.money-=synthesisCost
  return {made}
}
export function changeStock(h,d,id,delta){
  if(!d.ranks.medtech||!has(drugs,id)||![1,-1].includes(delta))return 'Недоступный препарат.'
  const stock=h.workshop.stock,n=(stock[id]||0)+delta
  if(n<0)return 'Нет доз в запасе.'
  if(n>maxDoses)return 'В запасе уже 999 доз.'
  if(n)stock[id]=n
  else delete stock[id]
  return ''
}
export function useMedicine(h,d,id,port=false){
  const w=h.workshop
  if(!d.ranks.medtech||!has(drugs,id)||!w.stock[id])return 'Нет доз в запасе Медтеха.'
  if(!d.current||h.trauma.failed)return 'Сначала нужна стабилизация.'
  if(h.fbc&&['speedheal','antibiotics'].includes(id))return 'Лечение живых тканей не восстанавливает корпус ПКТ.'
  if(h.fbc&&port!==true)return 'Для ПКТ нужен порт биосистемы.'
  switch(id){
    case 'speedheal':
      if(w.speedhealUsed)return 'Спидхил уже использован сегодня.'
      if(!h.damage)return 'Все ПЗ уже восстановлены.'
      h.damage=Math.max(0,h.damage-d.gear.body-d.effective.ВОЛЯ)
      syncTrauma(h,d.hp)
      w.speedhealUsed=true
      break
    case 'stim':
      if(w.stimUsed)return 'Стим уже использован сегодня.'
      w.stim=w.stimUsed=true
      break
    case 'antibiotics':
      if(!h.trauma.stable||!h.damage)return 'Сначала нужно начать естественное лечение.'
      if(w.antibiotics)return 'Антибиотики уже действуют.'
      w.antibiotics=7
      break
    case 'surge':
      if(w.surge)return 'Всплеск доступен раз в неделю.'
      w.surge=7
      break
    default:return 'Эффекты учитывайте на листе цели.'
  }
  return changeStock(h,d,id,-1)
}

export function readWorkshop(raw){
  const invalid=()=>{throw Error('Некорректные данные мастерской или фармацевтики Cyberpunk RED.')}
  const w={projects:[],stock:{},stim:false,stimUsed:false,speedhealUsed:false,antibiotics:0,surge:0}
  if(raw===undefined)return w
  if(!record(raw)||!Array.isArray(raw.projects)||raw.projects.length>200||!record(raw.stock))invalid()
  for(const entry of raw.projects){
    const p=projectData(entry)
    if(!p||quoteProject(p).error||!Number.isSafeInteger(entry.total)||!Number.isSafeInteger(entry.attempts)||
      entry.attempts<1||projectConflict(w.projects,p))invalid()
    w.projects.push({...p,total:entry.total,attempts:entry.attempts})
  }
  for(const [id,n] of Object.entries(raw.stock)){
    if(!has(drugs,id)||!Number.isInteger(n)||n<1||n>maxDoses)invalid()
    w.stock[id]=n
  }
  for(const key of ['stim','stimUsed','speedhealUsed']){
    if(typeof raw[key]!=='boolean')invalid()
    w[key]=raw[key]
  }
  if(w.stim&&!w.stimUsed)invalid()
  for(const key of ['antibiotics','surge']){
    if(!Number.isInteger(raw[key])||raw[key]<0||raw[key]>7)invalid()
    w[key]=raw[key]
  }
  return w
}
