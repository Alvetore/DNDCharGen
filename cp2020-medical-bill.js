import {catalog,validMoney} from './cp2020-market.js'

// С. 68, 117, 119–120. В счёт входят только непокрытые минуты, без месячного взноса.
export const traumaMinutePrice=100
export const speedhealPrice=catalog.get('g-speedheal').price
export const nanoPrice=1500
export const medicalPrices={
  clinic:catalog.get('g-clinic').price,
  hospital:catalog.get('g-hospital').price,
  intensive:catalog.get('g-intensive-care').price,
  minutes:traumaMinutePrice,
  speed:speedhealPrice,
  nano:nanoPrice
}

// Счёт касается только указанных услуг. Назначение курса и наличие карты
// в инвентаре не говорят о том, какие расходы уже оплачены.
export function medicalBill(h,items){
  if(h?.system!=='cp2020'||!validMoney(h.money))throw Error('Проверьте сумму наличных на листе.')
  if(!items||typeof items!=='object'||Array.isArray(items)||
    Object.keys(items).some(key=>!Object.hasOwn(medicalPrices,key)))throw Error('Проверьте состав счёта.')
  let amount=0
  for(const [key,value] of Object.entries(items)){
    if(key==='speed'||key==='nano'){
      if(typeof value!=='boolean')throw Error('Проверьте выбранные курсы лечения.')
    }else if(!Number.isSafeInteger(value)||value<0)throw Error('Укажите целое число от 0 для каждого вида помощи.')
    amount+=Number(value)*medicalPrices[key]
  }
  if(!validMoney(amount))throw Error('Сумма счёта превышает лимит кошелька.')
  const before=h.money,after=(Math.round(before*100)-amount*100)/100
  return {items:{...items},amount,before,after,available:amount>0&&after>=0}
}

export function medicalPayment(h,items,preview){
  const bill=medicalBill(h,items)
  if(!preview?.items||bill.before!==preview.before||bill.amount!==preview.amount||bill.after!==preview.after||
    Object.keys(medicalPrices).some(key=>bill.items[key]!==preview.items[key]))
    throw Error('Счёт или сумма наличных изменились. Проверьте расчёт заново.')
  if(!bill.amount)throw Error('Выберите услуги для оплаты.')
  if(!bill.available)throw Error('Недостаточно наличных.')
  return {money:bill.after}
}
