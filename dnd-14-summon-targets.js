import {grips14,sizes} from './dnd-14-prey.js'
import {conjuredName14} from './dnd-14-summon-data.js'

// The saved row contains only the target and its progress. Derive DCs, dice,
// durations and capacities from the current stat block on every load.
const grips={
  ...grips14,
  couatl:{index:1,escape:15,medium:true,restrained:true,limit:1},
  salamander:{index:3,escape:14,restrained:true,limit:1},
  'tyrannosaurus-rex':{index:0,escape:17,medium:true,restrained:true,limit:1}
}
export const summonGrip14=id=>Object.hasOwn(grips,id)?grips[id]:null

export function targetRule14(id,kind){
  const grip=summonGrip14(id)
  if(kind==='grip'&&grip)return {...grip,label:grip.restrained?'Захват и опутывание':'Захват'}
  if(kind==='swallowed'&&grip?.acid)return {label:'Проглочена',dice:grip.acid,type:'кислота'}
  if(kind==='web'&&id==='giant-spider')return {label:'Паутина',escape:12}
  if(kind==='drain'&&id==='stirge')return {label:'Кровопотеря',dice:'1к4+3'}
  if(kind==='burn'&&(id==='fire-elemental'||id==='magmin'))
    return {label:'Горение',dice:id==='magmin'?'1к6':'1к10',type:'огонь'}
  if(kind==='whelm'&&id==='water-elemental')return {label:'Захлёстывание',escape:14,dice:'2к8+4',type:'дробящий'}
  if(kind==='blind'&&id==='dust-mephit')return {label:'Слепота',stat:'Ловкости',dc:10,rounds:10}
  if(kind==='fear'&&(id==='sea-hag'||id==='quasit'))
    return {label:'Испуг',stat:'Мудрости',dc:id==='sea-hag'?11:10,rounds:10}
  if(kind==='charm'&&id==='dryad')return {label:'Очарование',stat:'Мудрости',dc:14,rounds:14400}
  if(kind==='poison'){
    if(id==='quasit')return {label:'Отравление',stat:'Телосложения',dc:10,rounds:10}
    if(['couatl','pseudodragon','sprite'].includes(id))
      return {label:'Отравление',rounds:id==='couatl'?14400:id==='sprite'?10:600}
  }
}

const targets=t=>t.targets||[]
export const waterSlots14=t=>targets(t).reduce((n,r)=>n+(r.kind==='whelm'?(r.size===3?2:1):0),0)
export const charmLeft14=(t,type)=>(type==='beast'?3:1)-targets(t).filter(r=>r.kind==='charm'&&r.type===type).length
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const physical=kind=>kind==='grip'||kind==='swallowed'
const same=(r,kind,name)=>(r.kind===kind||physical(kind)&&physical(r.kind))&&r.name.toLowerCase()===name.toLowerCase()

// Names identify targets within one creature's effect, never across a pack.
function insert(t,input,loading){
  const kind=input?.kind,name=conjuredName14(input?.name),rule=targetRule14(t.form,kind)
  if(!rule)return 'Эффект недоступен этому существу.'
  if(!name||name.length>60)return 'Укажите имя или номер цели до 60 знаков.'
  const rows=targets(t),row={kind,name},existing=rows.find(r=>same(r,kind,name))
  if(existing&&(loading||!['blind','fear','poison'].includes(kind)))return 'Эта цель уже отмечена.'
  if(!existing&&rows.length>=32)return 'На карточке уже 32 эффекта.'
  if(physical(kind)||kind==='whelm'){
    const {size}=input
    if(!valid(size,0,sizes.length-1))return 'Укажите размер цели.'
    if(kind==='grip'){
      if(rule.medium&&size>2)return 'Цель должна быть не крупнее Среднего размера.'
      if(rows.filter(r=>r.kind===kind).length>=rule.limit)return 'Все захваты заняты.'
    }
    if(kind==='swallowed'&&(size>summonGrip14(t.form).maxSize||rows.some(r=>r.kind===kind)))
      return 'Проглатывание невозможно.'
    if(kind==='whelm'&&(size>3||waterSlots14(t)+(size===3?2:1)>2))return 'Для захвата недостаточно места.'
    row.size=size
  }
  if(kind==='drain'){
    if(rows.length)return 'Кровопийца уже присосался к цели.'
    row.lost=loading&&valid(input.lost,0,9)?input.lost:0
  }
  if(kind==='charm'){
    if(!['beast','humanoid'].includes(input.type))return 'Укажите тип цели.'
    if(!charmLeft14(t,input.type))return 'Достигнут предел очарованных целей этого типа.'
    row.type=input.type
  }
  if(kind==='poison'&&t.form!=='quasit'&&(input.asleep===true||existing?.asleep))row.asleep=true
  if(kind==='web')row.hp=loading&&valid(input.hp,1,5)?input.hp:5
  if(rule.dice)row.due=loading&&valid(input.due,0,9999)?input.due:0
  if(rule.rounds){
    if(loading&&!valid(input.left,1,rule.rounds))return 'Срок эффекта истёк.'
    row.left=loading?input.left:rule.rounds
  }
  if(loading&&input.checked===true&&rule.dc&&kind!=='charm')row.checked=true
  if(existing)rows[rows.indexOf(existing)]=row
  else rows.push(row)
  t.targets=rows
}

export const addTarget14=(t,input)=>insert(t,input,false)
export function readTargets14(t,raw){
  if(!t.form||!Array.isArray(raw))return
  for(const entry of raw.slice(0,32))insert(t,entry,true)
}
export function removeTarget14(t,k){
  if(!t.targets||!valid(k,0,t.targets.length-1))return
  t.targets.splice(k,1)
  if(!t.targets.length)delete t.targets
}
export function tickTargets14(t,rounds){
  if(!t.targets)return
  for(let k=t.targets.length-1;k>=0;k--){
    const r=t.targets[k]
    if(r.left&&(r.left-=rounds)<=0){removeTarget14(t,k);continue}
    if(r.due!=null)r.due=Math.min(9999,r.due+rounds)
    delete r.checked
  }
}
