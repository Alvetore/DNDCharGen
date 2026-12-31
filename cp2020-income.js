import {roles} from './cp2020-data.js'
import {validMoney,maxMoney} from './cp2020-market.js'

// Таблица профессий, с. 58. Первая колонка объединяет ранги 1–5.
export const income={
  rockerboy:[1000,1500,2000,5000,8000,12000],solo:[2000,3000,4500,7000,9000,12000],
  cop:[1000,1200,3000,5000,7000,9000],corporate:[1500,3000,5000,7000,9000,12000],
  media:[1000,1200,3000,5000,7000,10000],fixer:[1500,3000,5000,7000,8000,10000],
  techie:[1000,2000,3000,4000,5000,8000],netrunner:[1000,2000,3000,5000,7000,10000],
  medtech:[1600,2000,5000,7000,10000,15000],nomad:[1000,1500,2000,3000,4000,5000]
}
const known=role=>typeof role==='string'&&Object.hasOwn(income,role)
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max

export function salaryFor(role,rank){
  if(!known(role)||!integer(rank,0,10))throw Error('Проверьте роль и уровень особой способности.')
  return rank?income[role][Math.max(rank-5,0)]:0
}

// Сохраняем исходную роль и ранг, даже если герой позднее сменил профессию.
export function readStartFund(raw){
  if(raw===null)return null
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==3||
    !['role','rank','face'].every(key=>Object.hasOwn(raw,key))||
    !known(raw.role)||!integer(raw.rank,1,10)||!integer(raw.face,1,6))
    throw Error('Проверьте запись начального фонда Cyberpunk 2020.')
  return {role:raw.role,rank:raw.rank,face:raw.face}
}

// С. 59. Сначала умножаем оклад на результат кости, округляем только итог до центов.
export function startAmount(fund){
  const {role,rank,face}=readStartFund(fund)
  return Math.round(salaryFor(role,rank)*100*face/3)/100
}

export function incomeInfo(h){
  if(h?.system!=='cp2020'||!known(h.role)||!h.ranks||typeof h.ranks!=='object'||Array.isArray(h.ranks))
    throw Error('Проверьте роль персонажа Cyberpunk 2020.')
  if(!validMoney(h.money))throw Error('Проверьте сумму наличных на листе.')
  const special=roles[h.role].skills[0]
  const rank=Object.hasOwn(h.ranks,special)?h.ranks[special]:0
  const fund=Object.hasOwn(h,'startFund')?readStartFund(h.startFund):null
  return {role:h.role,special,rank,salary:salaryFor(h.role,rank),fund}
}

export function incomePreview(h,kind,face){
  const {role,rank,salary,fund}=incomeInfo(h)
  if(!rank)throw Error('Укажите уровень особой способности в конструкторе.')
  if(kind==='start'&&fund)throw Error('Начальный фонд уже зачислен.')
  if(kind!=='start'&&(kind!=='month'||face!==undefined))throw Error('Выберите вид выплаты.')
  const amount=kind==='start'?startAmount({role,rank,face}):salary
  const after=(Math.round(h.money*100)+Math.round(amount*100))/100
  return {kind,role,rank,face,salary,before:h.money,amount,after,available:validMoney(after)}
}

// Подтверждение относится к показанной сумме и конкретному балансу.
export function incomeChange(h,preview){
  const plan=incomePreview(h,preview.kind,preview.face)
  if(Object.keys(plan).some(key=>plan[key]!==preview[key]))throw Error('Данные изменились. Проверьте сумму заново.')
  if(!plan.available)throw Error('Сумма наличных превысит '+maxMoney+' eb.')
  const {kind,role,rank,face,after:money}=plan
  return kind==='start'?{money,startFund:{role,rank,face}}:{money}
}
