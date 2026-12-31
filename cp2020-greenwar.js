// «Зелёная война». Публичный журнал содержит только согласованные за столом операции.
// Балансы в центах пересчитываются и при импорте, и после отмены последней записи.
import {validMoney,maxMoney} from './cp2020-market.js'

// С. 46–52. 1 300 000 акций Акари составляют 13% выпуска.
export const issued=10000000
export const majority=issued/2+1
export const finale=issued*51/100
const block=issued/20
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
function requireValue(ok,message='Проверьте журнал «Зелёной войны».'){
  if(!ok)throw Error(message)
}
const positive=n=>validMoney(n)&&n>0
export const gwTypes={buy:'Покупка',sell:'Продажа',quote:'Котировка',expense:'Расход',support:'Поддержка',fee:'Гонорар'}
export const gwFunds={capital:'Основной счёт',reserve:'Конфиденциальный счёт'}
export const gwTeams=[['Головорезы',25000],['Признанный талант',50000],['Элита',70000]]

function apply(state,input){
  requireValue(input&&typeof input==='object'&&!Array.isArray(input))
  const {kind,day,qty,price,privateDeal,fund,note}=input
  requireValue(typeof kind==='string'&&Object.hasOwn(gwTypes,kind))
  requireValue(integer(day,state.day,9999),'День должен быть от '+state.day+' до 9999.')
  requireValue(typeof note==='string'&&note.length<=180,'Длина заметки до 180 символов.')
  const row={kind,day,note}
  if(day!==state.day){
    state.day=day
    state.buy=state.sell=0
  }
  if(kind==='buy'||kind==='sell'){
    requireValue(integer(qty,1,issued),'Введите число акций от 1 до 10 000 000.')
    requireValue(positive(price),'Укажите цену за одну акцию с точностью до цента.')
    requireValue(typeof privateDeal==='boolean')
    const change=kind==='buy'?qty:-qty
    const total=change*Math.round(price*100)
    requireValue(Number.isSafeInteger(total),'Сумма сделки слишком велика.')
    requireValue(state.shares+change>=0,'У команды нет такого количества акций.')
    requireValue(state.capital>=total,'Недостаточно денег на основном счёте.')
    state.shares+=change
    state.capital-=total
    if(!privateDeal){
      state[kind]+=qty
      state.quote=price
    }
    Object.assign(row,{qty,price,privateDeal})
  }else if(kind==='quote'){
    requireValue(positive(price),'Введите положительную котировку с точностью до цента.')
    state.quote=row.price=price
  }else if(kind==='expense'){
    requireValue(typeof fund==='string'&&Object.hasOwn(gwFunds,fund))
    requireValue(positive(price),'Укажите положительную сумму расхода с точностью до цента.')
    const cost=Math.round(price*100)
    requireValue(state[fund]>=cost,'Недостаточно денег на выбранном счёте.')
    state[fund]-=cost
    Object.assign(row,{fund,price})
  }else if(kind==='support'){
    requireValue(integer(qty,0,issued),'Укажите общее число голосов союзников от 0 до 10 000 000.')
    state.support=row.qty=qty
  }else if(kind==='fee'){
    requireValue(integer(qty,1,1000),'Укажите гонорар от 1 до 1000 акций на человека.')
    state.fee=row.qty=qty
  }
  requireValue(state.shares+state.support<=issued,'Пакет и поддержка вместе превышают весь выпуск. Проверьте голоса союзников.')
  requireValue(state.capital<=maxMoney*100,'Превышен лимит счёта.')
  return row
}

export function journal(rows){
  requireValue(Array.isArray(rows)&&rows.length<=500,'В журнале может быть до 500 записей.')
  const state={day:1,shares:0,support:0,fee:500,capital:50000000*100,reserve:100000*100,quote:null,buy:0,sell:0}
  const entries=[]
  for(const row of rows)entries.push(apply(state,row))
  return {state,entries}
}
export function previewEntry({state,entries},input){
  requireValue(entries.length<500,'В журнале уже 500 записей.')
  const next={...state}
  const row=apply(next,input)
  return {state:next,row}
}
export const impactRolls=(state,kind)=>Math.floor(state[kind]/block)

// С. 60–63. За день делается один основной бросок, крайние результаты требуют ещё одного.
export function nextTable(total){
  return total<=1?10:total>=10?11:9
}
export function marketRoll({price,modifier,table,face,extra,pr=false}){
  requireValue(positive(price),'Укажите текущую цену за одну акцию.')
  requireValue(integer(modifier,-9999,9999),'Нужна целая поправка к следующему броску.')
  requireValue(integer(table,9,11)&&integer(face,1,10)&&typeof pr==='boolean')
  const total=table===9?face+modifier+(pr?2:0):face
  const actual=table===9?nextTable(total):table
  const roll=actual===table?face:extra
  requireValue(integer(roll,1,10),'Для резкого изменения нужен второй бросок 1к10.')
  let value=Math.round(price*100),next=modifier
  if(table===9){
    next=total<=1?-1:total===2?-2:total<=4?1:total<=6?0:total<=8?-1:total===9?2:-3
    if(actual===9)value+=total<5?-100:100
  }
  if(actual!==9){
    const direction=actual===10?-1:1
    if(roll<=5)value=Math.round(value*(4+direction*(roll===1?2:1))/4)
    else value+=direction*(roll===10?-100:100)
    // Все последствия относятся к ближайшему броску по таблице 9.
    if(roll>=2&&roll<=9)next+=direction*(roll<=3?-1:2)
  }
  requireValue(positive(value/100),'Курс вышел за пределы расчёта. Назначьте цену вручную.')
  return {price:value/100,modifier:next,table:actual,total}
}

// С. 59. Сначала ущерб, затем утрата контракта. Полцента сохраняется до расчёта пакета.
export function reward(fee,incidents,lost){
  requireValue(integer(fee,1,1000)&&integer(incidents,0,999)&&typeof lost==='boolean','Проверьте число инцидентов и размер гонорара.')
  const now=16-2*incidents-(lost?3:0)
  const dividend=(25-5*incidents)/(lost?2:1)
  const later=(30-incidents)/(lost?2:1)
  return {now:now*fee,dividend:dividend*fee/100,later:later*fee}
}
