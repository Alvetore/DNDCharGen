// Терапия и киберпсихоз, стр. 229–232. Временная ПЧ от Чёрного кружева и Прайм Тайм
// разрешается отдельно при проверке побочного эффекта.
export const therapies={
  standard:{name:'Стандартная',dice:2,price:500,materials:100,dc:15},
  extreme:{name:'Экстремальная',dice:4,price:1000,materials:500,dc:17},
  addiction:{name:'Зависимость',dice:0,price:1000,materials:500,dc:15}
}

const implantLimit=gear=>Math.max(0,gear.loss-gear.limitLoss)
export function readTherapy(raw,gear){
  if(raw===undefined)return {restored:0}
  if(!raw||Array.isArray(raw)||!Number.isInteger(raw.restored)||raw.restored<0||raw.restored>implantLimit(gear))
    throw Error('Некорректное восстановление человечности Cyberpunk RED.')
  return {restored:raw.restored}
}
export function syncTherapy(h,gear){
  h.therapy.restored=Math.min(h.therapy.restored,implantLimit(gear))
}
export function recoverable(h,gear){
  return h.loss+h.street.loss+implantLimit(gear)-h.therapy.restored
}

// Сначала погашаем записанные потери. Остаток компенсирует только ту часть
// ПЧ от установленных имплантов, которую можно вернуть терапией.
export function restoreHumanity(h,gear,roll,cost=0){
  if(!Number.isInteger(roll)||roll<2||roll>24||!Number.isInteger(cost)||cost<0||h.money<cost)return 0
  const amount=recoverHumanity(h,gear,roll)
  if(amount){
    h.agent.therapyRoll=0
    h.money-=cost
  }
  return amount
}
// Ограничение 4к6 относится к броску за курс терапии, а не к ручной записи.
export function recoverHumanity(h,gear,points){
  if(!Number.isSafeInteger(points)||points<1)return 0
  const amount=Math.min(points,recoverable(h,gear))
  if(amount<=0)return 0
  const other=Math.min(amount,h.loss)
  const street=Math.min(amount-other,h.street.loss)
  h.loss-=other
  h.street.loss-=street
  h.therapy.restored+=amount-other-street
  return amount
}

export function psychosis(d){
  if(d.humanity<0)return 'Крайняя форма киберпсихоза. Персонажем управляет рефери, пока ЧЕЛ не станет положительной.'
  switch(d.effective.ЭМП){
    case 0:return 'Киберпсихоз. Отыгрывайте не менее пяти признаков из списка Харе.'+
      (d.humanity===0?' Если персонаж уже у рефери, для возврата нужна ЧЕЛ выше нуля.':'')
    case 1:return 'Пограничный киберпсихоз. Отыгрывайте не менее трёх признаков из списка Харе.'
    case 2:return 'Пограничное диссоциативное расстройство.'
    default:return ''
  }
}
