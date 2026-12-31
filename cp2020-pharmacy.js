import {calculateCP,checkCP,isCP,skillBase} from './cp2020.js'
import {requirement} from './cp2020-training.js'
import {quote,validMoney} from './cp2020-market.js'
import {customDrug,pharmacyPlan} from './cp2020-formula.js'

export {pharmacyEffects,pharmacySideEffects,pharmacyDurations,pharmacyPlan} from './cp2020-formula.js'

export function pharmacySkill(h){
  if(!isCP(h))throw Error('Нужен персонаж Cyberpunk 2020.')
  const d=calculateCP(h),rank=d.ranks.pharmaceuticals||0
  const reason=requirement(h,'pharmaceuticals')||(!rank?'Для броска нужен навык «Фармацевтика».':'')
  return {tech:d.current.tech,rank,reason,base:skillBase(h,d,'pharmaceuticals')}
}

export function pharmacyCheck(h,formula,face,extra){
  const {reason,base}=pharmacySkill(h)
  if(reason)throw Error(reason)
  return checkCP(base,pharmacyPlan(formula).difficulty,face,extra)
}

// С. 123, 125. Уличная цена применяется только к покупке.
// Один успешный бросок позволяет записать одну изготовленную дозу.
export function pharmacyOrder(h,formula,{source,qty,roll}){
  if(!isCP(h)||!['buy','craft','referee'].includes(source))throw Error('Выберите источник препарата Cyberpunk 2020.')
  if(!validMoney(h.money))throw Error('Проверьте сумму наличных на листе.')
  if(source==='craft'){
    if(qty!==1)throw Error('За одну проверку можно записать одну дозу.')
    if(!roll||!pharmacyCheck(h,formula,roll.face,roll.extra).success)throw Error('Сначала пройдите проверку Фармацевтики.')
  }
  const {row,balance}=quote(h,customDrug,{formula,qty,free:source!=='buy'})
  if(balance<0)throw Error('Не хватает '+(-balance)+' eb. Стоимость партии · '+row.paid+' eb.')
  return {inventory:[...h.inventory,row],money:balance}
}
