// Interface Kr45n1y, «Соло удачи 2045», стр. 188–189.
// Диапазоны из примеров нужны для подсказки. Условия контракта задаёт рефери.
import {items} from './red-market.js'
import {bodies} from './red-fbc-data.js'
import {changePurchase,maxMoney} from './red-gear.js'
import {permanentMount} from './red-mounts.js'
import {acpaModels} from './red-acpa-data.js'
import {issueAcpa,returnAcpa} from './red-acpa.js'

export const tiers={
  easy:['Лёгкая',1000,5000,3000,4000],
  typical:['Типичная',2000,7000,4000,7000],
  danger:['Опасная',10000,30000,6000,9000]
}
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
const amount=v=>Number.isInteger(v)&&v>=0&&v<=maxMoney
const titleOK=s=>typeof s==='string'&&s.trim()&&s.length<=100
const valid=raw=>record(raw)&&titleOK(raw.title)&&typeof raw.tier==='string'&&Object.hasOwn(tiers,raw.tier)&&
  typeof raw.away==='boolean'&&amount(raw.budget)&&amount(raw.pay)
const contract=({title,tier,away,budget,pay})=>({title:title.trim(),tier,away,budget,pay})

// Приложения, питомцы и наркотики имеют своё состояние, которое остаётся
// после задания. Расходы на них можно провести отдельной строкой.
export const canIssue=item=>!!item&&!item.vehicle&&!item.consumable&&!['pet','apps','street'].includes(item.section)&&!item.agentApp&&
  !(item.mount&&permanentMount(item.mountId||item.id))&&
  !item.unrepairable&&!item.disposable&&!item.prefilled&&!item.fbcOnly
export function remaining(h,mission=h.missions.active){
  if(!mission)return 0
  let sum=mission.budget
  for(const cost of mission.expenses)sum-=cost.price
  for(const [key,{count}] of Object.entries(mission.loans))sum-=items.get(key).price*count
  for(const suit of h.acpa.suits)if(suit.issued)sum-=acpaModels[suit.id].price
  return sum
}
export function readMissions(raw={active:null,history:[]},h){
  const invalid=()=>{throw Error('Некорректные данные миссий Cyberpunk RED.')}
  if(!record(raw)||!Array.isArray(raw.history))invalid()
  const history=raw.history.map(row=>{
    if(!valid(row)||!amount(row.spent)||row.spent>row.budget||!amount(row.earned))invalid()
    return {...contract(row),spent:row.spent,earned:row.earned}
  })
  const m=raw.active
  if(m===null){
    if(h?.acpa.suits.some(s=>s.issued))invalid()
    return {active:null,history}
  }
  if(!valid(m)||!Array.isArray(m.expenses)||!record(m.loans))invalid()
  const loans={}
  for(const [key,row] of Object.entries(m.loans)){
    const item=items.get(key)
    if(!canIssue(item)||!record(row)||!amount(row.count)||!row.count||!amount(row.before))invalid()
    const included=h.fbc?bodies[h.fbc.model].kit[key]||0:0
    const owned=(h.kit[key]||0)-(h.creation?.issued[key]||0)-(h.fbc?.refitted[key]||0)-included
    if(row.count>owned||row.before>((h.kit[key]-row.count)*(item.pack||0)))invalid()
    // У выданной копии несъёмные модули допустимы только в заводской комплектации.
    if(item.skill)for(let i=h.kit[key]-row.count+1;i<=h.kit[key];i++){
      if(h.mounts[key+':'+i]?.some(id=>permanentMount(id)&&!item.factory?.includes(id)))invalid()
    }
    loans[key]={count:row.count,before:row.before}
  }
  const expenses=m.expenses.map(row=>{
    if(!record(row)||!titleOK(row.title)||!amount(row.price)||!row.price)invalid()
    return {title:row.title.trim(),price:row.price}
  })
  const active={...contract(m),loans,expenses}
  if(remaining(h,active)<0)invalid()
  return {active,history}
}

export function startMission(h,details){
  if(h.missions.active)return 'Сначала закройте текущую миссию.'
  if(!valid(details))return 'Введите название и целые суммы от 0 до '+maxMoney+' eb.'
  h.missions.active={...contract(details),loans:{},expenses:[]}
  return ''
}
export function missionExpense(h,title,price){
  if(!h.missions.active||!titleOK(title)||!amount(price)||!price)return 'Введите статью расхода и положительную сумму.'
  if(price>remaining(h))return 'Не хватает оперативного бюджета.'
  h.missions.active.expenses.push({title:title.trim(),price})
  return ''
}
export function missionSuit(h,id){
  if(!h.missions.active||typeof id!=='string'||!Object.hasOwn(acpaModels,id))return 'Выберите модель для миссии.'
  if(acpaModels[id].price>remaining(h))return 'Не хватает оперативного бюджета.'
  return issueAcpa(h,id)
}
export function missionPurchase(h,key,delta){
  const m=h.missions.active,item=items.get(key)
  if(!m||!canIssue(item)||![-1,1].includes(delta))return 'Этот расход можно записать вручную в миссии.'
  if(delta>0&&item.price>remaining(h))return 'Не хватает оперативного бюджета.'
  if(delta<0&&!m.loans[key])return 'Нет такого предмета в выдаче.'
  const before=h.ammo.spent[key]||0
  const error=changePurchase(h,key,delta,true)
  if(error)return error
  const loan=m.loans[key]??={count:0,before}
  loan.count+=delta
  if(!loan.count)delete m.loans[key]
  return ''
}

// Возвращаем только временные упаковки. Патроны героя, израсходованные
// до миссии или сверх выданного количества, остаются в расходе.
function clearAmmo(h,key,{before,count}){
  const pack=items.get(key).pack
  if(!pack)return
  const spent=h.ammo.spent[key]||0
  const keep=Math.max(Math.min(before,spent),spent-count*pack)
  if(keep)h.ammo.spent[key]=keep
  else delete h.ammo.spent[key]
  for(const [slot,mag] of Object.entries(h.ammo.mags)){
    if(mag?.key===key||mag?.mixed?.includes(key))delete h.ammo.mags[slot]
  }
}

export function finishMission(h,earned){
  const m=h.missions.active
  if(!m)return 'Нет активной миссии.'
  if(!amount(earned)||!amount(h.money+earned))return 'Проверьте сумму выплаты и остаток кошелька.'
  const spent=m.budget-remaining(h)
  // Один снимок на всё закрытие. Зависимая личная опция, подключённая
  // дека и другие конфликты не должны менять ни кошелёк, ни сам лист.
  const next=structuredClone(h),loans=next.missions.active.loans
  for(let i=next.acpa.suits.length-1;i>=0;i--){
    if(next.acpa.suits[i].issued){
      const error=returnAcpa(next,i)
      if(error)return error
    }
  }
  for(const [key,row] of Object.entries(loans))clearAmmo(next,key,row)
  // Снимаем сначала зависимые опции, затем основы. Порядок ключей
  // в импортированном JSON может не совпадать с порядком покупок.
  while(Object.keys(loans).length){
    let progress=false,blocked=''
    for(const key of Object.keys(loans).reverse()){
      while(loans[key]){
        const error=missionPurchase(next,key,-1)
        if(error){blocked=items.get(key).name+' · '+error;break}
        progress=true
      }
    }
    if(!progress)return blocked
  }
  next.missions.history.push({...contract(m),spent,earned})
  next.missions.active=null
  next.money+=earned
  Object.assign(h,next)
  return ''
}
