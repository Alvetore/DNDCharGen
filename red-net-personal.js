import {programs,programInfo,defenseKey,netProblem,deckInfo} from './red-net-data.js'
import {roleRank} from './red-role-tables.js'

const invalid=()=>{throw Error('Некорректная кибердека Cyberpunk RED.')}
const between=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const text=(s,max)=>typeof s==='string'&&s.length<=max
const validName=s=>text(s,120)&&!!s.trim()
export const reserveLimit=500
export const personalSlots=40
export function readPersonal(p){
  if(p==null)return null
  const {name,owned,slots,used,hardware}=p
  if(!validName(name)||typeof owned!=='boolean'||!between(slots,1,personalSlots)||!between(used,0,slots)||
    !Array.isArray(hardware)||hardware.length>100||hardware.some(s=>!text(s,250)))invalid()
  return {name,owned,slots,used,hardware:[...hardware]}
}

export function readProgram(row){
  if(!row)invalid()
  if(row.id!=='manual'){
    if(!programs.has(row.id)||row.manual!==undefined)invalid()
    return {id:row.id}
  }
  if(row.issued!==undefined||!row.manual)invalid()
  const {name,kind,tip='',atk=0,def=0,rez=0,per=0,speed=0}=row.manual
  if(!validName(name)||!['ice','boost','defense','attack'].includes(kind)||!text(tip,4000)||
    ![atk,def].every(n=>between(n,-99,99))||![per,speed].every(n=>between(n,0,99))||
    !between(rez,0,999))invalid()
  return {id:'manual',manual:{name,kind,tip,atk,def,rez,per,speed}}
}

const locked=net=>net.online?'Настройка деки доступна вне сети.':net.factory?'Выберите личный набор программ.':''
const off=row=>({...row,active:false,attacked:false,used:false})
function apply(h,next){
  if(next.reserve.length>reserveLimit)return 'В запасе нет места для новых программ.'
  const error=netProblem(next,h.kit,h.gloves,h.chair)
  if(!error)h.net=next
  return error
}
export function savePersonalDeck(h,data){
  if(locked(h.net))return locked(h.net)
  let personal
  try{personal=readPersonal(data)}catch{return 'Проверьте название, число слотов и занятые места.'}
  if(!personal)return 'Укажите данные деки.'
  const next={...h.net,personal}
  if(personal.owned)next.deck='personal'
  else if(deckInfo(h.net,h.kit).key==='personal'){
    if(next.backup.length)return 'Сначала восстановите программы с резервного диска.'
    next.deck=''
    next.port=false
    next.reserve=[...next.reserve,...next.loadout.map(off)]
    next.loadout=[]
  }
  return apply(h,next)
}
export function saveProgram(h,data,to='loadout',index){
  if(locked(h.net))return locked(h.net)
  const list=h.net[to]
  if(!['reserve','loadout'].includes(to)||index!==undefined&&(!Number.isInteger(index)||!list[index]?.manual))return 'Нет такой программы.'
  let p
  try{p=readProgram({id:'manual',manual:data})}catch{return 'Проверьте название и характеристики программы.'}
  const row=off({...p,rez:p.manual.rez})
  const next=list.slice()
  if(index===undefined)next.push(row)
  else{
    row.rez=Math.min(p.manual.rez,list[index].rez+Math.max(0,p.manual.rez-list[index].manual.rez))
    next[index]=row
  }
  return apply(h,{...h.net,[to]:next})
}
export function moveProgram(h,from,index){
  if(locked(h.net))return locked(h.net)
  if(!['reserve','loadout'].includes(from)||!Number.isInteger(index)||!h.net[from][index])return 'Нет такой программы.'
  const to=from==='reserve'?'loadout':'reserve'
  if(to==='loadout'&&!deckInfo(h.net,h.kit).base)return 'Сначала выберите кибердеку.'
  const list=h.net[from].slice(),[row]=list.splice(index,1)
  return apply(h,{...h.net,[from]:list,[to]:[...h.net[to],off(row)]})
}

// В ручном режиме можно продолжать сессию из прежнего листа без
// фиктивных имплантов и расхода действий. Вход в СЕТь начинает новый нетран.
export function trackProgram(h,index,op){
  if(locked(h.net))return locked(h.net)
  if(!roleRank(h,'netrunner'))return 'Требуется роль Нетраннер.'
  const row=h.net.loadout[index]
  if(!Number.isInteger(index)||!row?.manual)return 'Выберите свою программу.'
  const item=programInfo(row)
  if(op==='toggle'){
    if(item.kind==='attack'||!row.rez)return 'Проверьте ЦЕЛ программы.'
    if(!row.active&&item.kind==='defense'&&h.net.loadout.some(p=>p.active&&defenseKey(programInfo(p))===defenseKey(item)))return 'Отключите другую копию этой защиты.'
    row.active=!row.active
  }else if(op==='minus'||op==='plus'){
    row.rez=Math.max(0,Math.min(item.rez,row.rez+(op==='minus'?-1:1)))
    if(!row.rez)row.active=false
  }else return 'Неизвестное действие.'
  return ''
}

const oldKinds=new Map([['Booster','boost'],['Defender','defense'],['Attacker','attack'],['Black ICE','ice']])
const limit=(n,min,max,fallback=0)=>Number.isInteger(n)?Math.min(max,Math.max(min,n)):fallback
const clean=(s,max,fallback='')=>typeof s==='string'&&s.trim()?s.trim().slice(0,max):fallback
export function importLegacyNet(h,old){
  const messages=[],p=old.cyberdeck,rows=Array.isArray(old.programs)?old.programs:[]
  if(!p&&!rows.length)return messages
  const slots=limit(p?.slotsMax??(p?.programSlotsMax+p?.hardwareSlotsMax),1,personalSlots,7)
  const personal=p?{name:clean(p.name,120,'Кибердека'),owned:p.isOwned!==false,slots,
    used:limit(p.hardwareSlotsUsed,0,slots),hardware:Array.isArray(p.installedHardware)?
      p.installedHardware.slice(0,100).map(s=>clean(s,250)).filter(Boolean):[]}:null
  const net={...h.net,personal,deck:personal?.owned?'personal':'',loadout:[],reserve:[]}
  const defenses=new Set()
  let moved=0,free=personal?.owned?slots-personal.used:0
  for(const oldRow of rows){
    if(!oldRow||typeof oldRow!=='object'){messages.push('Пропущена пустая запись программы.');continue}
    const kind=oldKinds.get(oldRow.category)||'boost'
    const rez=limit(oldRow.rezMax,0,999)
    const manual={name:clean(oldRow.name,120,'Программа'),kind,tip:clean(oldRow.effect,4000),
      atk:limit(oldRow.atkBonus,-99,99),def:limit(oldRow.defBonus,-99,99),rez,
      per:limit(oldRow.perception,0,99),speed:limit(oldRow.speed,0,99)}
    const row=off({id:'manual',manual,rez:limit(oldRow.rezCurrent,0,rez,rez)})
    const item=programInfo(row)
    if(oldRow.isInstalled&&item.slots<=free){
      free-=item.slots
      if(oldRow.isActive&&row.rez&&kind!=='attack'&&(kind!=='defense'||!defenses.has(defenseKey(item)))){
        row.active=true
        if(kind==='defense')defenses.add(defenseKey(item))
      }
      net.loadout.push(row)
    }else{
      if(net.reserve.length===reserveLimit){messages.push('Запас программ заполнен. Остальные программы не перенесены.');break}
      if(oldRow.isInstalled)moved++
      net.reserve.push(row)
    }
  }
  if(moved)messages.push('Для части программ нет свободных слотов. Перенесено в запас · '+moved+'.')
  h.net=net
  return messages
}
