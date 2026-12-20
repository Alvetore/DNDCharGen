import {soloWeapons} from './red-solo-weapons.js'
import {factoryInfo,soloMountOffers} from './red-mounts.js'

// Номера печатных страниц. Цены, доступные слоты и ограничения берём
// из описаний оружия, боевые параметры дополняем по таблицам 87, 110 и 118.
export function dlcWeapons(offer,items){
  soloWeapons(offer,items,factoryInfo)
  soloMountOffers(offer,items)
  function add(id,name,price,model,sources,tip,extra={}){
    const {skill,dice,rof,mag,round,caliber}=items.get(model+'.normal')
    offer('dlcWeapon',id,name,price,{exotic:!extra.mountSlots,model,skill,dice,rof,mag,round,caliber,sources,tip,...extra})
  }
  const both=(page,danger=144)=>({interface:page,danger})
  const danger={danger:145},smart='Встроенный коннектор смартлинка.'
  const link={smartLink:true},high={bonus:1},allAmmo={allAmmo:true}
  const fire='При пробитии брони цель горит и теряет 4 ПЗ в конце хода до тушения. Без прицельного огня и критических травм.'
  const single={pack:1}
  add('arasakaWaa','Штурмовая винтовка буллпап Arasaka WAA',1000,'assault',both(83),
    smart+' Допускает нестандартные боеприпасы.',{...link,...allAmmo,mag:30})
  add('multiAmmo','Мультизарядный пистолет Constitutional Arms',500,'veryHeavyPistol',both(83),
    'В барабан можно вложить до пяти разных патронов и выбирать любой перед выстрелом.',{mag:5,mix:true,...allAmmo})
  add('chainknife','Цепной нож IMI',500,'blade',both(83),
    'Завести или заглушить нож можно действием. Если его убрать или выронить, мотор заглохнет.',{rof:1})
  add('dragon','Огнемёт Kendachi Dragon',1000,'shotgun',both(83),'Одноручный. '+fire,
    {skill:'Тяжёлое оружие',mag:2,dice:3,noCrit:true,caliber:'shot',round:'Зажигательная дробь',only:['fire']})
  add('hellbringer','Magnum Opus Hellbringer',1000,'veryHeavyPistol',both(84),
    'При ТЕЛО ниже 10 после каждого выстрела клинит. Устранение клина занимает действие.',{mag:3,dice:5})
  add('needler','Игольник Malorian Arms',5000,'heavySmg',{interface:84},smart+' Автоогонь ×4. Только фирменные патроны.',
    {...link,...high,mag:25,caliber:'needle',round:'Игольник',autoMax:4,only:['needle']})
  offer('ammo','needle','Бронебойные патроны Игольника Malorian Arms',100,
    {sources:{interface:84},caliber:'needle',pack:10,tip:'При попадании броня теряет 4 ОС.'})
  // Это действительно два разных типа боеприпасов в русских изданиях.
  add('crusherSlug','Militech Crusher · жаканы',500,'veryHeavyPistol',{interface:84},
    'Версия Interface. Очень тяжёлый пистолет под базовые жаканы. Каждый выстрел поражает одну цель.',{mag:6,caliber:'slug',round:'Жакан'})
  add('crusherShot','Militech Crusher · дробь',500,'veryHeavyPistol',{danger:144},
    'Версия Danger Gal. Очень тяжёлый пистолет под дробь. Поражает все видимые цели впереди в пределах 6 м. Прицельный выстрел невозможен.',{mag:6,dice:3,caliber:'shot',round:'Дробь'})
  add('mustangArs','Пистолет-пулемёт Mustang Arms ARS-5',1000,'heavySmg',{interface:85},
    smart+' Встроены ИК и снайперский прицелы.',{...link,scope:true})
  add('nomadBolt','Пневмогвоздомёт Кочевников',500,'sniper',both(85,145),
    'Гвоздомёт стреляет обычными и нестандартными стрелами.',{...allAmmo,mag:8,dice:4,caliber:'arrow',round:'Стрела'})
  add('cityhunter','Nova Model 757 Cityhunter',1000,'heavyPistol',both(85,145),
    smart+' Только собственные базовые или умные патроны по 18 штук.',{...link,mag:18,caliber:'city',round:'Cityhunter',only:['basic','smart']})
  offer('ammo','cityAmmo','Патроны Nova Model 757 Cityhunter',10,{sources:both(85,145),pack:18,caliber:'city'},[
    {code:'basic',label:'Базовые',ammoType:'basic'},{code:'smart',label:'Умные',price:500,ammoType:'smart'}
  ])
  add('stolbovoy','Штурмовая винтовка Stolbovoy ST-5',100,'assault',{interface:86},
    'Низкое качество. Следующая попытка выстрела снимает клин. Бросьте монетку, при неудаче действие потрачено впустую.',
    {...allAmmo,mag:20,low:true})
  add('teenDreem','Подростковая мечта (Teen Dreem)',20,'smg',both(86,145),
    'Низкое качество. Автоогонь или подавление от 2 патронов расходуют весь магазин и уничтожают оружие.',
    {mag:10,low:true,disposable:true})

  add('thermalBlade','Термальный клинок Centurion Essentials',1000,'blade',{interface:104},
    'Скрываемый. При касании цель сильно горит и теряет 4 ПЗ в конце хода до тушения.',high)
  add('nat','Длинноствольный пистолет Нэт',500,'veryHeavyPistol',{interface:105},
    'Уникальная таблица дальности до 400 м. Самый точный выстрел с 7–12 м (СЛ 13). В упор и с 13–25 м СЛ равна 14.',{...high,mountSlots:3,ranges:[14,13,14,20,25,28,30]})
  add('rapidResponder','Pursuit Security E-TACK Rapid Responder',500,'pistol',{interface:105},
    'Низкое качество. Несъёмный электроштык. В очереди из 3 патронов базовые пули становятся бронебойными.',
    {mag:18,mountSlots:1,fixedMagazine:true,low:true,burst:3})
  add('cuddlefish','Captain Cuddlefish Ultra Snag-em',200,'lightBlade',{interface:113},
    'Дальность до 10 м. Чтобы выхватить предмет, прицельная атака со штрафом −6. Урон при этом не нужен.')
  offer('gear','cuddleCostume','Костюм Captain Cuddlefish',20,{sources:{interface:113}},[
    {code:'normal',label:'Обычный'},{code:'rare',label:'Редкий',price:50}
  ])
  const thrown={...single,skill:'Атлетика',thrown:true,mag:0,ranges:[16,15,15],round:undefined}
  add('raveGrenade','Хроматическая рейв-граната Hello Cutie',50,'launcher',{interface:113},
    'Только бросок. Два раунда в зоне 10 × 10 м нужна Концентрация СЛ 13, иначе −2 к проверкам до конца хода. На 3-м раунде дым и уничтожение щепки.',
    {...thrown,dice:0,caliber:'rave'})
  add('fisherKitty','Hello Cutie Fisher Kitty',500,'heavyPistol',{interface:113},
    'Пистолет до 50 м, навык «Луки и арбалеты». Гарпун цепляет даже без пробития. Без критических травм. Действием разряд по цели с двумя гарпунами (2к6 по ПЗ) или тремя и более (3к6).',
    {skill:'Луки и арбалеты',mag:4,dice:2,noCrit:true,caliber:'harpoon',round:'Мини-гарпун',battery:true,ranges:[13,15,20,25]})
  add('gunGun','Hello Cutie Gun-Gun Friend-Friend',1000,'assault',{interface:114},
    'В корпусе можно спрятать одноручное дальнобойное оружие. Используйте его отдельную карточку для выстрелов, обвесов и перезарядки.',{...high,mountSlots:2})
  add('hypurrHammer','Hello Cutie Hypurr-Молот',1000,'greatBlade',{interface:114},
    'Броня учитывается полностью. При ТЕЛО 9+ урон 5к6, для критической травмы бросьте дважды и выберите результат.')
  add('janusHex','Hello Cutie Janus Hex',500,'veryHeavyPistol',{interface:114},
    'Живые глаза, Сопротивление пыткам/наркотикам СЛ 15. Штраф к атакам и зрению −1 при успехе или −3 при провале. Час или 10 минут промывания.',
    {...high,mag:2,dice:1,mountSlots:2,fixedMagazine:true,caliber:'janus',round:'Ароматизированный шар'})
  offer('ammo','janusBall','Ароматизированные шары Janus Hex',20,
    {sources:{interface:115},pack:4,caliber:'janus',tip:'Для изготовления или модификации нужен ранг Создателя 6 или выше.'})
  add('modBall','Hello Cutie ModBall Gun',500,'pistol',{interface:115},
    'В барабане можно смешивать пять типов шаров и выбирать любой перед выстрелом.',
    {mag:5,dice:0,mountSlots:2,fixedMagazine:true,mix:true,caliber:'modBall',round:'ModBall'})
  offer('ammo','modRound','Шар ModBall',10,{sources:{interface:115},...single,caliber:'modBall'},[
    {code:'dazzle',label:'Dazzle Dazzle',tip:'Светошумовой эффект по одной цели. При наличии краски Splashie цель загорается. Создание 9 eb, СЛ 13.',ammoType:'flash'},
    {code:'mega',label:'Mega Ouchie',price:20,ammoType:'toxin',tip:'Биотоксин. Создание 19 eb, СЛ 15.'},
    {code:'ouchie',label:'Ouchie',ammoType:'poison',tip:'Яд. Создание 9 eb, СЛ 13.'},
    {code:'slippy',label:'Slippy',price:5,tip:'Час смазки. На цели +1 к Акробатике и Драке против захвата. На полу 2 × 2 м, Атлетика СЛ 13 или падение. Создание 4 eb, СЛ 9.'},
    {code:'splashie',label:'Splashie',price:5,tip:'Краска вспыхивает от огня и до тушения наносит 2 урона по ПЗ в конце хода. Смывается за 5 минут. Создание 4 eb, СЛ 9.'}
  ])
  offer('gear','modBallKit','Набор ModBall Kit',100,{sources:{interface:115},tip:'Позволяет создавать шарики за час как Техник с Созданием 2.'})
  add('ocelot','Hello Cutie My Fruend The Ocelot',1500,'shotgun',{interface:116},
    'Только жаканы. Автоогонь ×4 по таблице ПП за 4 патрона. Для перезарядки нужен биометрический ключ, погладьте оружие действием.',
    {...high,mag:12,mountSlots:1,fixedMagazine:true,slugOnly:true,autoType:'smg',autoCost:4,autoMax:4})
  add('tundercat','Hello Cutie Tundercat Bat',750,'blade',{interface:116},
    'Шоковая дубинка. При попадании цель и владелец биты без защиты слуха проверяют Сопротивление пыткам/наркотикам СЛ 15. При провале повреждение слуха без добавочного урона.',
    {...high,noCrit:true})

  add('sdf45','Midnight Arms SDF-45',1000,'rocket',{danger:144},
    'Две бронебойные ракеты без проверки. Рефери выбирает две точки в пределах 50 м от цели, минимум в 10 м друг от друга. Уклонение СЛ 15 от каждого взрыва.',
    {mag:4,only:['piercing'],referee:true,ranges:[17,16,15,15,20,20,25]})
  add('umbrella','Тактический зонт Militech',1000,'heavyPistol',{danger:144,interface:11},
    'Пистолет низкого качества принимает любые патроны. В ближнем бою это тяжёлое холодное оружие отличного качества. Под зонтом кислотный дождь не портит броню. Против кровавого дождя +2 к Сопротивлению пыткам/наркотикам.',
    {...allAmmo,mag:2,low:true})
  add('molotov','Коктейль Молотова',20,'launcher',danger,
    'После пробития брони цель горит и теряет 2 ПЗ в конце хода до тушения. При пробитии вашей брони шанс 50% потерять все коктейли и смертельно загореться (6 ПЗ в конце хода).',
    {...thrown,dice:5,caliber:'molotov'})
  add('nomadAir','Воздушка Кочевников',1000,'shotgun',danger,
    'Распыление жидкости вместо дроби. Воду или краску учитывайте вручную. Для яда или биотоксина нужны три ампулы на выстрел.',
    {...allAmmo,dice:0,mag:1,caliber:'liquid',round:'Жидкость',spray:true})
  offer('ammo','sprayLoad','Заряд для Воздушки Кочевников',10,{sources:danger,...single,caliber:'liquid'},[
    {code:'acid',label:'Кислота',tip:'Вся броня поражённой цели теряет 1 ОС.'},
    {code:'poison',label:'Яд · 3 ампулы',price:300,ammoType:'poison'},
    {code:'toxin',label:'Биотоксин · 3 ампулы',price:1500,ammoType:'toxin'}
  ])
  add('tearjerker','Pursuit Security Incorporated TearJerker',500,'launcher',danger,
    'Стреляет только дымовыми и слезоточивыми гранатами.',{...high,mag:3,dice:0,only:['smoke','tear']})
  add('microCutie','Sanroo Hello Cutie MicroCutie',1000,'pistol',danger,
    'Переключение Hypurrburst занимает действие. При СКОР 1 выстрел тратит весь магазин, минимум 4 патрона. Нельзя целиться.',
    {...high,mag:10,burst:4})
  offer('ammo','junk','Мусорные патроны',10,
    {sources:{danger:147},pack:50,tip:'Одиночный выстрел против ОС 1+ теряет 1к6 (минимум 1к6). Предел автоогня ниже на 1, минимум ×3.'},
    ['medium','heavy','veryHeavy','rifle','slug','arrow'].map(code=>({code,caliber:code,
      label:{medium:'Средний пистолет',heavy:'Тяжёлый пистолет',veryHeavy:'Очень тяжёлый пистолет',rifle:'Винтовка',slug:'Жакан',arrow:'Стрела'}[code]})))
}
