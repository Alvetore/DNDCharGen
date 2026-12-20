// «Бегущие по Грани», стр. 34–36. Для Руки Гориллы берём цену из описания на стр. 35.
const targets={gorilla:'Рука Гориллы',mantis:'Клинок Богомола',monowire:'Моноструна'}
const upgrades=[
  ['gorilla','gorillaLever','Гидравлический рычаг',1000,'При ударе по укрытию добавьте 3к6 урона.'],
  ['gorilla','gorillaDrive','Пневматический привод',1000,'При критическом ранении цель получает ещё 5 единиц бонусного урона.'],
  ['gorilla','tungsten','Усиление из вольфрама',500,'При каждой атаке выберите 3к6 со СКОР 2 или 4к6 со СКОР 1. Смена режима свободная.'],
  ['mantis','mantisSecond','Второе лезвие',1000,'При критическом ранении бросьте дважды по таблице травм и выберите один результат.'],
  ['mantis','mantisMono','Мономолекулярное лезвие',1000,'Клинок полностью игнорирует броню с ОС ниже 7. При ОС 7 и выше действуют обычные правила.'],
  ['mantis','mantisOpt','Оптимизация',1000,'При активном Ускорении потратьте хотя бы 1 Удачу на атаку этим клинком и получите ещё +1 к броску.'],
  ['monowire','wireBarbs','Шипованная струна',1000,'При критическом ранении сделайте три броска по таблице травм вместо двух и выберите один результат.'],
  ['monowire','wireShock','Электрошокер',500,'Если урон снизит здоровье цели ниже 1, можно оставить её без сознания с 1 ОЗ.'],
  ['monowire','wireHeat','Термо-лезвие',1000,'Каждый раз, когда струна разрушает броню, снимите ещё 1 ОС.']
]
const compatible=new Map(upgrades.map(([target,id])=>[id,target]))
const slotPattern=/^((gorilla|mantis|monowire)\.arm[LR34]):([1-9]\d*)$/

export function edgeCyber(offer,items){
  offer('neural','neuroport','Нейропорт',1000,{base:5,slots:1,loss:7,sources:{edge:35},
    tip:'Госпиталь. Включает нейролинк, голофон с ограниченным доступом в СитиНет, биомонитор, Вирту без брейнданса, HUD (Хирон), два разъёма для щепок и Личный порт. Все пять слотов нейролинка свободны.'})
  offer('neural','deckPort','Порт Нейропорта для Кибердеки',100,{slots:1,loss:3,sources:{edge:36},
    tip:'Госпиталь. Нужен Нейропорт. Один порт для одной отдельно купленной кибердеки. Подключение или отключение занимает действие. Дальность до СЕТевой Архитектуры 20 м, до Нейропорта 50 м. Стены блокируют сигнал. Дека использует оборудование Бодивейта и Мегадисков вместо собственного.'})
  offer('neural','megaDisk','Мегадиск',1000,{slots:1,loss:3,sources:{edge:35},
    tip:'Госпиталь. Нужен Нейропорт. Даёт слот оборудования для любой подключённой к нему кибердеки. Два и более Мегадиска дают одно дополнительное СЕТевое действие за ход при физическом подключении к Точке Доступа через Личный порт.'})
  offer('neural','intraIce','Интра-ЛЁД',500,{slots:1,loss:3,sources:{edge:36},
    tip:'Госпиталь. Добавляет один Заслон в Нейропорт. При одной установке СЛ всех Заслонов равна 6, при двух — 8, при трёх — 10. Максимум три установки.'})
  offer('neural','berserkEdge','Имплант Берсерк',1000,{slots:1,loss:7,sources:{edge:34},
    tip:'Клиника. Активация занимает действие. На 60 секунд (20 раундов) можно игнорировать эффекты Тяжёлого и Смертельного ранения. Спасброски от смерти остаются обязательными. После окончания эффекта требуется час на восстановление.'})
  offer('neural','davidSandy','Экспериментальный Сандевистан Дэвида',250000,{slots:2,loss:14,borg:true,speed:true,sources:{edge:34},
    tip:'Госпиталь. Боргирование. Единственный Ускоритель. Активация свободная, даже в бою. Теряете 2к6 Человечности и становитесь первым в очереди Инициативы. В свой ход также получаете дополнительное Действие или Движение. Если Человечность уже была отрицательной, столько же урона проходит прямо по здоровью без износа брони. При отрицательной Человечности персонаж переходит под контроль Гейммастера.'})

  const arms=['armL','armR','arm3','arm4'].map(code=>({code,label:items.get('arm.'+code).label,parts:[code]}))
  const melee={chromeTarget:true,hands:1,dice:3,rof:2,skill:'Холодное оружие',sources:{edge:35}}
  const hidden={concealable:true,factoryConcealable:true}
  offer('arm','gorilla',targets.gorilla,1000,{...melee,slots:2,loss:14,bonus:1,
    tip:'Госпиталь. Тяжёлое оружие ближнего боя отличного качества. Считайте ТЕЛО равным 11 для оружия в этой руке. С имплантами в обеих руках это распространяется на открывание дверей, перемещение тонких укрытий, удушение и броски противников.'},arms)
  offer('arm','mantis',targets.mantis,500,{...melee,...hidden,slots:2,loss:14,bonus:1,
    tip:'Госпиталь. Клинок отличного качества скрывается без проверки и выдвигается или убирается без действия. Выдвинутый клинок занимает кисть. Если выдвинуть клинки на обеих руках, штраф к Движению при лазании снимается.'},arms)
  offer('arm','monowire',targets.monowire,1000,{...melee,...hidden,slots:1,loss:7,exotic:true,
    tip:'Клиника. Экзотическое тяжёлое оружие ближнего боя. Дальность 6 м (3 клетки). Скрывается без проверки. При критической травме сделайте два броска по таблице травм и выберите один результат.'},arms)
  offer('arm','projectileSystem','Система Запуска Снарядов',1000,{...hidden,slots:2,loss:14,borg:true,sources:{edge:36},
    hands:1,dice:6,rof:1,skill:'Тяжёлое оружие',model:'launcher',caliber:'grenade',mag:1,mountSlots:1,exotic:true,allAmmo:true,round:'Граната или ракета',
    tip:'Клиника. Боргирование. Вмещает одну гранату (6к6) или ракету (8к6). Допускается только Умное Переоснащение. Скрывается без проверки, выдвигается и убирается без действия. Пока оружие выдвинуто, кисть занята.'},arms)
  for(const [upgradeFor,id,name,price,effect] of upgrades){
    const tip='Для импланта «'+targets[upgradeFor]+'». '+effect+' Установка или снятие у техника занимает час без проверки.'
    offer('gear',id,name,price,{upgradeFor,effect,tip,sources:{chrome:upgradeFor==='gorilla'?2:3}})
  }
}

// Ключ указывает на конкретный экземпляр импланта в руке, как у магазинов оружия.
// Само улучшение остаётся покупкой в kit и при снятии становится доступным снова.
export function chromeProblem({kit,chromeMods={}}){
  if((kit.deckPort||kit.megaDisk||kit.intraIce)&&!kit.neuroport)return 'Сначала установите Нейропорт.'
  if(kit.deckPort>1)return 'В Нейропорт можно установить только один порт для кибердеки.'
  if(kit.intraIce>3)return 'В Нейропорт можно установить до трёх Интра-ЛЁД.'
  if(!chromeMods||Object.getPrototypeOf(chromeMods)!==Object.prototype)return 'Некорректные данные об улучшениях имплантов.'
  const used={}
  for(const [slot,id] of Object.entries(chromeMods)){
    const match=slotPattern.exec(slot)
    if(!match||compatible.get(id)!==match[2])return 'Улучшение несовместимо с этим имплантом.'
    if(!(kit[match[1]]>=Number(match[3])))return 'Сначала снимите улучшение с импланта.'
    used[id]=(used[id]||0)+1
    if(!(kit[id]>=used[id]))return 'Нет свободного улучшения. Сначала снимите его с импланта.'
  }
  return ''
}

export function setChromeUpgrade(h,slot,id=''){
  if(typeof slot!=='string'||!slotPattern.test(slot)||typeof id!=='string')return 'Неизвестное улучшение.'
  const chromeMods={...h.chromeMods}
  if(id){
    if(Object.hasOwn(chromeMods,slot))return 'Сначала снимите установленное улучшение.'
    chromeMods[slot]=id
  }else{
    if(!Object.hasOwn(chromeMods,slot))return 'На этом импланте нет улучшения.'
    delete chromeMods[slot]
  }
  const problem=chromeProblem({...h,chromeMods})
  if(!problem)h.chromeMods=chromeMods
  return problem
}

export function chromeWeapon(h,weapon,part){
  if(!weapon?.chromeTarget||weapon.id!=='gorilla')return
  const mod=h.chromeMods?.[weapon.key+':'+part]
  if(mod==='tungsten')return {...weapon,key:weapon.key+':'+part,name:weapon.name+' · вольфрам',dice:4,rof:1}
  if(mod==='gorillaLever')return {...weapon,key:weapon.key+':'+part,name:weapon.name+' · по укрытию',dice:6,noCrit:true}
}
