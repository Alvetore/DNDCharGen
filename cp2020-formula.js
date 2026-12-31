// С. 124–125. Две отдельные строки про оглушение в таблице стоят по 10.
const effect=(id,name,points,note)=>({id,name,points,note})
export const pharmacyEffects=[
  effect('ref','Усиление Рефлексов',15,'+Сила к РЕФ.'),
  effect('int','Усиление Интеллекта',15,'+Сила к ИНТ.'),
  effect('cool','Усиление Крутости',15,'+Сила к КРУТ.'),
  effect('awareness','Усиление восприятия',15,'+Сила к проверке Осведомлённости.'),
  effect('healing','Ускоренное лечение',15,'+Сила к темпу лечения.'),
  effect('antidote','Противоядие',15,'+Сила к спасброску против яда.'),
  effect('endurance','Усиление Выносливости',10,'+Сила к проверке Выносливости.'),
  effect('pain','Подавление боли',10,'+Сила к спасброску от оглушения.'),
  effect('depressant','Депрессант',5,'−Сила к проверке Осведомлённости.'),
  effect('euphoria','Эйфория',5,'Герой испытывает радость.'),
  effect('hallucinogen','Галлюциноген',10,'У героя возникают галлюцинации.'),
  effect('stun','Ослабление оглушения',10,'+Сила к спасброску от оглушения.'),
  effect('sleep','Снотворное',5,'−Сила к спасброску против сна.'),
  effect('aphrodisiac','Афродизиак',10,'−Сила к проверке сопротивления Соблазнению.'),
  effect('contraceptive','Контрацептив',10,'Мужской или женский вариант.'),
  effect('antibiotic','Антибиотик',10,'+Сила к спасброску против заражения.')
]

export const pharmacySideEffects=[
  effect('psychological','Психологическая зависимость',-8,'Каждый час бросок ниже КРУТ. Для преодоления зависимости нужна Выносливость, СЛ 25.'),
  effect('physical','Физиологическая зависимость',-10,'Каждый час бросок ниже ТЕЛО. При провале 2к6 урона. Для преодоления зависимости нужна Выносливость, СЛ 25.'),
  effect('death','Смерть',-15,'−Сила к спасброску против смерти.'),
  effect('refLoss','Снижение Рефлексов',-5,'−1 РЕФ до конца действия. Штрафы складываются.'),
  effect('intLoss','Снижение Интеллекта',-5,'−1 ИНТ до конца действия. Штрафы складываются.'),
  effect('tremor','Тремор',-2,'−2 РЕФ.'),
  effect('hallucinations','Галлюцинации',-5,'Восприятие искажается. Подробности задаёт Рефери.'),
  effect('paranoia','Паранойя',-3,'Герой сосредоточен на защите от мнимых преследователей.'),
  effect('delusions','Бред',-5,'Герой действует в соответствии с навязчивой идеей.'),
  effect('infertility','Бесплодие',-8,'Вероятность 3 из 10.'),
  effect('cancer','Канцерогенный эффект',-10,'Риск 3 из 10. При развитии болезни 1 пункт постоянного урона. Медицинский техник, СЛ 25.'),
  effect('psychosis','Психическое расстройство',-10,'Герой в ярости нападает на всех поблизости.'),
  effect('aggression','Агрессивное поведение',-12,'В 5 случаях из 10 герой затевает драку с ближайшим персонажем.'),
  effect('fear','Неконтролируемый страх',-12,'Герой бежит или замирает до конца действия.'),
  effect('degeneration','Нейродегенерация',-15,'Постоянный штраф −2 РЕФ.')
]

export const pharmacyDurations=[
  {id:'turn',name:'Ходы',multiplier:1},
  {id:'minute',name:'Минуты',multiplier:2},
  {id:'hour',name:'Часы',multiplier:3}
]

function points(table,ids){
  if(!Array.isArray(ids)||ids.length>table.length||new Set(ids).size!==ids.length)
    throw Error('Каждый эффект можно выбрать только один раз.')
  let sum=0
  for(const id of ids){
    const row=table.find(entry=>entry.id===id)
    if(!row)throw Error('Неизвестный эффект.')
    sum+=row.points
  }
  return sum
}

export function pharmacyPlan({effects,side=[],strength,unit}){
  if(!Number.isInteger(strength)||strength<1||strength>3)throw Error('Укажите Силу от 1 до 3.')
  const duration=pharmacyDurations.find(row=>row.id===unit)
  if(!duration)throw Error('Выберите единицу времени.')
  const main=points(pharmacyEffects,effects),penalty=points(pharmacySideEffects,side)
  if(!main)throw Error('Выберите хотя бы один основной эффект.')
  const base=Math.max(2,main+strength+penalty)
  const difficulty=base*duration.multiplier
  return {main,penalty,base,duration,difficulty,price:difficulty*25}
}

// Карточка принадлежит одной партии. В файл попадают только выборы игрока,
// а цена, СЛ и текст вычисляются заново, в том числе при импорте.
export const customDrug='rx-custom'
const fields=['name','effects','side','strength','unit']
export const validFormulaName=name=>typeof name==='string'&&name.length>0&&name.length<=80&&name.trim()===name&&!/[\r\n]/.test(name)
export function formulaRows({effects,side,strength}){
  const rows=[...pharmacyEffects.filter(row=>effects.includes(row.id)),...pharmacySideEffects.filter(row=>side.includes(row.id))]
  return rows.map(row=>({...row,note:row.note.replace('Сила',String(strength))}))
}
export function formulaItem(formula){
  if(!formula||typeof formula!=='object'||Array.isArray(formula)||Object.keys(formula).length!==fields.length||
    !fields.every(k=>Object.hasOwn(formula,k))||!Array.isArray(formula.side))throw Error('Проверьте свойства препарата.')
  const {name,strength,unit}=formula
  if(!validFormulaName(name))throw Error('Укажите название препарата до 80 знаков.')
  const {difficulty,price,duration}=pharmacyPlan(formula)
  const note=['Сила +'+strength,'СЛ '+difficulty,duration.name+' · 1к6 + 1',...formulaRows(formula).map(row=>row.name)].join(' · ')
  return {id:customDrug,kind:'gear',group:'Препараты',name,price,note,
    drug:{type:'Свой препарат',strength,dc:difficulty,unit,pack:1}}
}
