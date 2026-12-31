// В таблице на с. 100 «Выпад», «Пинок» и «Подсечка» соответствуют
// удару рукой, удару ногой и переводу в партер из описания на с. 111.
export const moves={
  punch:'Удар рукой',kick:'Удар ногой',block:'Блок / парирование',dodge:'Уклонение',
  throw:'Бросок',hold:'Удержание',escape:'Выход из захвата',choke:'Удушение',
  sweep:'Перевод в партер (подсечка)',grapple:'Захват'
}

// Сложность и бонусы по сводной таблице с. 100. На с. 51 у Тхэквондо указан множитель 3.
const style=(name,factor,bonuses)=>({name,factor,bonuses})
export const styles={
  karate:style('Каратэ',2,{punch:2,kick:2,block:2}),
  judo:style('Дзюдо',1,{dodge:1,throw:3,hold:2,sweep:2,grapple:2}),
  boxing:style('Бокс',1,{punch:3,block:3,dodge:1}),
  muayThai:style('Тайский бокс',4,{punch:3,kick:3,block:2,grapple:1}),
  choyLiFut:style('Чой Ли Фут',3,{punch:2,kick:2,block:2,dodge:1,throw:1,sweep:2}),
  aikido:style('Айкидо',3,{block:4,dodge:3,throw:3,hold:3,escape:1,choke:1,sweep:3,grapple:2}),
  animalKungFu:style('Звериное Кунг-Фу',3,{punch:2,kick:2,block:2,sweep:1}),
  taekwondo:style('Тхэквондо',4,{punch:3,kick:3,block:2,dodge:1,sweep:2}),
  savate:style('Сават',2,{kick:4,block:1,dodge:1}),
  wrestling:style('Борьба',1,{throw:3,hold:4,escape:2,choke:2,sweep:2,grapple:4}),
  capoeira:style('Капоэйра',3,{punch:1,kick:2,block:2,dodge:2,sweep:3})
}
export function styleBonus(id,move){
  if(typeof id!=='string'||!Object.hasOwn(styles,id)||typeof move!=='string'||!Object.hasOwn(moves,move))return 0
  return styles[id].bonuses[move]??0
}

// С. 29, 99, 112. ТЕЛО с учётом холода и усилений. Это прибавка к урону атакующего.
export function bodyBonus(body){
  if(!Number.isSafeInteger(body)||body<0)throw Error('Проверьте значение ТЕЛО.')
  return body<=2?-2:body<=4?-1:body<=7?0:body<=9?1:body===10?2:body<=12?4:body<=14?6:8
}
