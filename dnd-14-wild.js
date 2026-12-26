// PHB 2014 pp. 103–104. Each row owns an adjacent pair on the percentile die.
// A duration here is a reminder in rounds. Only sheet-owned effects change stats.
const table=[
  ['Новые волны','В начале каждого своего хода бросайте к100. Повторный результат 01–02 пропустите.',10],
  ['Видеть невидимое','Видите невидимых существ в пределах прямой видимости.',10],
  ['Модрон','Мастер выбирает модрона и управляет им. Он появляется в свободном месте в 5 футах.',10],
  ['Огненный шар','3-й круг, центр на вас. Спасбросок Ловкости оставляет половину урона огнём.',0,8,6,'fireball'],
  ['Волшебная стрела','5-й круг. Распределите семь дротиков. Каждый наносит 1к4 + 1 силового урона.',0,1,4,'magic-missile'],
  ['Новый рост','На нечётном к10 вы становитесь ниже, на чётном выше. Результат в дюймах.',0,1,10],
  ['Смятение','Область с центром на вас. Спасбросок Мудрости.',10,0,0,'confusion'],
  ['Восстановление','В начале каждого вашего хода лист возвращает 5 хитов.',10],
  ['Борода из перьев','Появляется перьевая борода. Первый чих разметает перья.'],
  ['Скольжение','Скользкая область с центром на вас.',10,0,0,'grease'],
  ['Ослабление защиты','Помеха на спасброски от вашего следующего заклинания со спасброском. При применении лист отметит помеху и снимет эффект.',10],
  ['Синяя кожа','Вернуть обычный цвет кожи поможет «Снятие проклятья».'],
  ['Третий глаз','Преимущество на зрительные проверки Мудрости (Восприятие).',10],
  ['Быстрые заклинания','Заклинания со временем накладывания в одно действие можно накладывать бонусным действием.',10],
  ['Телепортация','Переместитесь в видимое свободное место не дальше 60 футов.'],
  ['Астральный план','До конца следующего хода вы на Астральном плане. Вернитесь на прежнее или ближайшее свободное место.',1],
  ['Максимальный урон','У следующего наносящего урон заклинания кости урона дают максимум. Если броска на листе нет, завершите эффект вручную.',10],
  ['Изменение возраста','Нечётное число уменьшает возраст, чётное увеличивает. Минимальный возраст 1 год.',0,1,10],
  ['Фламфы','В свободных местах в 60 футах появляются испуганные вами фламфы под управлением мастера.',10,1,6],
  ['Исцеление','Восстановите 2к10 хитов.',0,2,10],
  ['Горшок с цветами','До начала следующего хода вы недееспособны и уязвимы ко всему урону. При 0 хитов превращение заканчивается.',1],
  ['Короткие прыжки','Каждый свой ход можно бонусным действием телепортироваться на расстояние до 20 футов.',10],
  ['Левитация','Цель заклинания — вы.',100,0,0,'levitate'],
  ['Единорог','В 5 футах возникает единорог под управлением мастера.',10],
  ['Пузырьки','Вместо слов появляются розовые пузыри. Говорить нельзя.',10],
  ['Призрачный щит','Лист учитывает +2 к КЗ. «Волшебная стрела» вам не вредит.',10],
  ['Трезвость','Алкоголь не влияет на вас. Бросок определяет число дней.',0,5,6],
  ['Без волос','Волосы выпадают и отрастают заново через сутки.',14400],
  ['Огненное прикосновение','Касание поджигает горючие предметы, кроме надетых и переносимых другим существом.',10],
  ['Возврат ячейки','Верните одну потраченную ячейку самого низкого доступного круга.'],
  ['Громкий голос','Вместо обычной речи вы вынуждены кричать.',10],
  ['Туманное облако','Облако возникает вокруг вас.',600,0,0,'fog-cloud'],
  ['Разряды','Выберите до трёх существ в 30 футах. Каждое получает выпавший урон электричеством.',0,4,10],
  ['Испуг','Ближайшее существо пугает вас до конца вашего следующего хода. Учтите помеху, пока видите его.',1],
  ['Общая невидимость','Существа в 30 футах невидимы. У каждого эффект заканчивается отдельно после атаки или заклинания.',10],
  ['Сопротивление урону','Лист учитывает сопротивление всем типам урона.',10],
  ['Отравление','Случайное существо в пределах 60 футов отравлено. Бросок определяет число часов.',0,1,4],
  ['Сияние','Яркий свет в 30 футах. Существа, закончившие ход в 5 футах, ослеплены до конца своего следующего хода.',10],
  ['Превращение','Совершите спасбросок Мудрости. При провале вы превращаетесь в овцу на срок до часа.',600,0,0,'polymorph'],
  ['Бабочки и лепестки','В радиусе 10 футов кружатся иллюзорные бабочки и лепестки.',10],
  ['Дополнительное действие','Можно сразу совершить ещё одно действие.'],
  ['Поглощение жизни','Все существа в 30 футах получают некротический урон. Восстановите хиты в размере суммы фактически нанесённого урона.',0,1,10],
  ['Отражения','Вокруг вас возникают три иллюзорных двойника.',10,0,0,'mirror-image'],
  ['Полёт','Цель — случайное существо в 60 футах.',100,0,0,'fly'],
  ['Беззвучная невидимость','Вас не видно и не слышно до первой атаки или наложения заклинания.',10],
  ['Возвращение к жизни','Если вы умрёте, мастер сразу применяет эффект «Реинкарнации».',10],
  ['Рост на категорию','Ваш размер увеличивается на одну категорию.',10],
  ['Уязвимость','Вы и существа в пределах 30 футов уязвимы к колющему урону.',10],
  ['Неземная музыка','Вокруг вас звучит тихая музыка.',10],
  ['Силы чародея','Восстановите все потраченные очки чародейства.']
].map(([name,text,rounds=0,count,sides,spell],i)=>({
  id:2*i+1,name,text,rounds,spell,dice:count?{count,sides}:null
}))
export function surge14(face){
  if(Number.isInteger(face)&&face>=1&&face<=100)return table[Math.floor((face-1)/2)]
}
export const wildLevel14=d=>d.jobs.find(j=>j.sub?.id==='wild')?.levels||0
export function readWild14(h,data){
  if(!data||h.subclasses.sorcerer!==1||!h.path.includes('sorcerer'))return null
  const w={effects:{}}
  for(const row of table){
    const left=data.effects?.[row.id]
    if(row.rounds&&Number.isInteger(left)&&left>0)w.effects[row.id]=Math.min(left,row.rounds)
  }
  if(w.effects[77]&&Number.isInteger(data.sheepHp)&&data.sheepHp>0&&data.sheepHp<=3)w.sheepHp=data.sheepHp
  if(w.effects[85])w.images=Number.isInteger(data.images)&&data.images>0&&data.images<=3?data.images:3
  if(Number.isInteger(data.drain)&&data.drain>0&&data.drain<=10)w.drain=data.drain
  const fire=data.fireball
  if(Number.isInteger(fire?.damage)&&fire.damage>=8&&fire.damage<=48&&Number.isInteger(fire.dc)&&fire.dc>=1&&fire.dc<=40){
    w.fireball={damage:fire.damage,dc:fire.dc}
    if(Number.isInteger(fire.loss)&&[0,Math.floor(fire.damage/2),fire.damage].includes(fire.loss))w.fireball.loss=fire.loss
  }
  if(data.checked===true)w.checked=true
  if(typeof data.cast==='string'&&data.cast.length<=100)w.cast=data.cast
  if(w.cast&&data.tides===true&&h.spent.chaos)w.tides=true
  if(Number.isInteger(data.due)&&data.due>0)w.due=Math.min(10,data.due)
  if(data.required===true)w.required=true
  const p=data.pending
  if(p&&['surge','chaos','repeat'].includes(p.reason)&&Array.isArray(p.faces)&&
    (p.faces.length===1||p.faces.length===2&&h.path.filter(id=>id==='sorcerer').length>=14)&&p.faces.every(surge14)){
    w.pending={reason:p.reason,faces:[...p.faces]}
  }
  return w
}

// Spell origin matters for multiclass casters, even when both use the same slot.
export function wildCast14(h,d,source,spell){
  if(!wildLevel14(d))return
  const w=h.wild??={effects:{}}
  delete w.cast
  delete w.tides
  if(source==='sorcerer'&&spell.level>0){
    w.cast=spell.id
    if(h.spent.chaos)w.tides=true
  }
}
export function tickWild14(h,rounds){
  const w=h.wild
  if(!w)return
  delete w.cast
  delete w.tides
  delete w.checked
  delete w.fireball
  delete w.drain
  if(w.effects[1])w.due=Math.min(10,(w.due||0)+Math.min(rounds,w.effects[1]))
  for(const id of Object.keys(w.effects))if((w.effects[id]-=rounds)<=0)endWild14(w,+id)
}
export function endWild14(w,id){
  delete w.effects[id]
  if(id===77)delete w.sheepHp
  if(id===85)delete w.images
}

export function healSheep14(h,amount){
  if(!h.wild?.sheepHp||!Number.isSafeInteger(amount)||amount<=0)return 0
  const gain=Math.min(3-h.wild.sheepHp,amount)
  h.wild.sheepHp+=gain
  return gain
}
export function hurtSheep14(h,amount){
  const w=h.wild
  const loss=Math.min(w.sheepHp,amount)
  w.sheepHp-=loss
  if(!w.sheepHp)endWild14(w,77)
  return amount-loss
}
export function applyWild14(h,d,types){
  const w=h.wild
  if(!w)return
  const e=w.effects
  if(e[41]){
    d.conditions.add('incapacitated')
    d.wards.weak.push(...types)
  }
  if(e[49])d.effects.bubbles=true
  if(e[51])d.ac+=2
  if(e[69]||e[89]){
    d.conditions.add('invisible')
    d.effects.invisible=true
  }
  if(e[71])d.wards.resist.push(...types)
  if(e[95])d.wards.weak.push('Колющий')
}

export function lowestSlots14(h,d){
  const spent=d.magic.slotPools.filter(p=>p.left<p.max&&h.spent[p.key]===p.max-p.left)
  const min=Math.min(...spent.map(p=>p.level))
  return spent.filter(p=>p.level===min)
}

// The checkbox is local to the roll. Portent replaces the entire d20 and
// cancelling the die dialog must not spend Tides of Chaos.
export function chaosRoll14(h,d,test){
  if(!d.classic||d.sheep||h.spent.chaos||!wildLevel14(d)||!d.resources.some(r=>r.key==='chaos'&&r.left))return
  if(!test.chaos14)return {stats:d}
  const bonus={kind:'custom',name:'Поток хаоса',mode:'adv',scope:'all'}
  return {stats:{...d,bonuses:[...d.bonuses,bonus]},spend:next=>{
    if(next.portent14||h.spent.chaos)return false
    h.spent.chaos=1
    const cast=test.cast14
    if(cast?.source.id==='sorcerer'&&cast.spell.id===h.wild?.cast)h.wild.tides=true
    return true
  }}
}
