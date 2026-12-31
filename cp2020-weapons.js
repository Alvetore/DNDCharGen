// Cyberpunk 2020, изд. 2.01. При расхождениях с описаниями приоритет у таблиц на с. 61–62.
// Столбцы после названия повторяют порядок из книги. Обозначения раскрыты по с. 60.
const conceal={Кар:'Карман',Кур:'Куртка',Д:'Длинный плащ',Н:'Не скрыть'}
const availability={О:'Отличная',Д:'Доступная',М:'Малая',Р:'Редкая'}
const reliability={ОН:'Очень надёжное',ОБ:'Обычное',НН:'Ненадёжное'}
export const weaponCodes=(hide,access,rel)=>({
  ...(hide&&{conceal:conceal[hide]}),...(access&&{availability:availability[access]}),
  ...(rel&&{reliability:reliability[rel]})
})
const weapon=(group,skill,page=61)=>(id,name,accuracy,hide,access,damage,ammo,mag,rof,rel,range,price,extra)=>({
  id:'w-'+id,kind:'weapon',name,group,skill,page,price,accuracy,damage,
  ...weaponCodes(hide,access,rel),
  ...(ammo&&{ammo}),...(mag!=null&&{mag}),...(rof!=null&&{rof}),
  ...(range&&{range:typeof range==='number'?range+' м':range}),...extra
})
const light=weapon('Лёгкие пистолеты','handgun')
const medium=weapon('Средние пистолеты','handgun')
const heavy=weapon('Тяжёлые пистолеты','handgun')
const veryHeavy=weapon('Очень тяжёлые пистолеты','handgun')
const lightSMG=weapon('Лёгкие пистолеты-пулемёты','smg')
const mediumSMG=weapon('Средние пистолеты-пулемёты','smg')
const heavySMG=weapon('Тяжёлые пистолеты-пулемёты','smg')
const rifle=weapon('Штурмовые винтовки','rifle')
const shotgun=weapon('Дробовики','rifle')
const heavyWeapon=weapon('Тяжёлое вооружение','heavyWeapons')
const exotic=weapon('Экзотическое оружие','handgun',62)
const mono=weapon('Оружие ближнего боя','fencing',62)
const melee=weapon('Оружие ближнего боя','melee',64)
const close=(id,name,accuracy,hide,access,damage,price,extra)=>
  melee(id,name,accuracy,hide,access,damage,null,null,1,null,1,price,extra)
const vintage=weapon('Оружие XX века','handgun',66)
const old=(id,name,skill,accuracy,hide,access,damage,ammo,mag,rof,rel)=>
  vintage(id,name,accuracy,hide,access,damage,ammo,mag,rof,rel,null,null,
    {skill,priceText:'По решению Рефери',note:'Ориентир для покупки — половина цены современного аналога. Гильзовые патроны стоят вдвое дороже.'})
const spread={note:'Дробь на близкой, средней и дальней дистанции наносит 4D6, 3D6 и 2D6 соответственно. Ширина зоны — 1, 2 или 3 м (с. 109).'}
const monoBlade={note:'Учитывайте треть SP мягкой и две трети SP жёсткой брони. На 10 урон удваивается, на 1 клинок ломается (с. 112).'}

const gear=(id,name,price,note,group='Боеприпасы')=>({id:'w-'+id,kind:'gear',name,group,price,page:64,note})
// Цена за всю упаковку. Множители для отдельных вариантов перечислены в сноске на с. 64.
const box=(id,name,count,price)=>[
  gear('ammo-'+id,name,price,count),
  gear('ammo-ap-'+id,name+' · бронебойные',price*3,count+' Броня даёт половину SP. Оставшийся урон делится пополам (с. 102).'),
  gear('ammo-cased-'+id,name+' · гильзовые',price*2,count+' Для оружия старого образца.')
]
const armor=(id,name,zones,sp,ev,price,extra)=>({id:'a-'+id,kind:'armor',name,group:'Броня для тела',page:67,zones,sp,ev,price,...extra})
const jacket=['torso','rightArm','leftArm']
const legs=['rightLeg','leftLeg']
const suit=[...jacket,...legs]
const soft={bladeHalf:true,note:'Против клинков действует половина SP (с. 102).'}
const helmet={hard:true,note:'Если у шлема есть лицевой щиток, его SP вдвое меньше, чем у шлема.'}

export const weapons=[
  light('budgetarms-c13','BudgetArms C-13',-1,'Кар','О','1D6','5 мм',8,2,'ОБ',50,75),
  light('cybermag-15','Dai Lung Cybermag 15',-1,'Кар','Д','1D6+1','6 мм',10,2,'НН',50,50),
  light('federated-x22','Federated Arms X-22',0,'Кар','О','1D6+1','6 мм',10,2,'ОБ',50,150),
  medium('militech-avenger','Militech Arms Avenger',0,'Кур','О','2D6+1','9 мм',10,2,'ОН',50,250),
  medium('streetmaster','Dai Lung Streetmaster',0,'Кур','О','2D6+3','10 мм',12,2,'НН',50,250),
  medium('federated-x9','Federated Arms X-9mm',0,'Кур','О','2D6+1','9 мм',12,2,'ОБ',50,300),
  heavy('budgetarms-auto-3','BudgetArms Auto 3',-1,'Кур','О','3D6','11 мм',8,2,'НН',50,350),
  heavy('sternmeyer-35','Sternmeyer Type 35',0,'Кур','Д','3D6','11 мм',8,2,'ОН',50,400),
  veryHeavy('armalite-44','Armalite 44',0,'Кур','О','4D6+1','12 мм',8,1,'ОБ',50,450),
  veryHeavy('colt-amt-2000','Colt AMT Model 2000',0,'Кур','Д','4D6+1','12 мм',8,1,'ОН',50,500),

  lightSMG('uzi-miniauto-9','Uzi Miniauto 9',1,'Кур','О','2D6+1','9 мм',30,35,'ОН',150,475),
  lightSMG('hk-mp-2013','H&K MP-2013',1,'Кур','Д','2D6+3','10 мм',35,32,'ОБ',150,450),
  lightSMG('tech-assault-ii','Fed. Arms Tech Assault II',1,'Кур','Д','1D6+1','6 мм',50,25,'ОБ',150,400),
  mediumSMG('arasaka-minami-10','Arasaka Minami 10',0,'Кур','О','2D6+3','10 мм',40,20,'ОН',200,500),
  mediumSMG('hk-mpk-9','H&K MPK-9',1,'Кур','Д','2D6+1','9 мм',35,25,'ОБ',200,520),
  heavySMG('sternmeyer-smg-21','Sternmeyer SMG 21',-1,'Д','О','3D6','11 мм',30,15,'ОН',200,500),
  heavySMG('hk-mpk-11','H&K MPK-11',0,'Д','Д','4D6+1','12 мм',30,20,'ОБ',200,700),
  heavySMG('ingram-mac-14','Ingram MAC 14',-2,'Д','О','4D6+1','12 мм',20,10,'ОБ',200,650),

  rifle('militech-ronin','Militech Ronin Light Assault',1,'Н','Д','5D6','5.56',35,30,'ОН',400,450),
  rifle('akr-20','AKR-20 Medium Assault',0,'Н','Д','5D6','5.56',30,30,'ОБ',400,500),
  rifle('fn-fal','FN-FAL Heavy Assault Rifle',-1,'Н','Д','6D6+2','7.62',30,30,'ОН',400,600),
  rifle('kalashnikov-a80','Kalashnikov A-80 Heavy Rifle',-1,'Н','О','6D6+2','7.62',35,25,'ОБ',400,550),
  shotgun('arasaka-rapid-12','Arasaka Rapid Assault 12',-1,'Н','Д','4D6','00',20,10,'ОБ',50,900,spread),
  shotgun('sternmeyer-stakeout-10','Sternmeyer Stakeout 10',-2,'Н','Р','4D6','00',10,2,'ОБ',50,450,spread),

  heavyWeapon('barrett-arasaka','Barrett-Arasaka Light 20mm',0,'Н','Р','4D10','20/9 мм ББ',10,1,'ОН',450,2000,
    {note:'Бронебойное попадание снимает 2 пункта брони (с. 63).'}),
  heavyWeapon('scorpion-16','Scorpion 16 Missile Launcher',-1,'Н','Р','7D10',null,1,1,'ОН',1000,3000),
  heavyWeapon('militech-rpg-a','Militech Arms RPG-A',-2,'Н','Р','6D10',null,1,1,'ОН',750,1500),
  heavyWeapon('grenade','Граната',0,'Кар','М','Зависит от типа',null,1,1,'ОН','Бросок',30,
    {skill:'athletics',note:'Осколочная наносит 7D6, зажигательная — 4D6 в течение трёх ходов. Оглушающая даёт −5 к спасброску. Другие эффекты см. на с. 63 и 110.'}),
  heavyWeapon('c6','C-6 «Flatfire», пластиковая взрывчатка (1 кг)',0,'Кар','М','8D10',null,1,1,'ОН','Нет',100,{skill:'demolitions'}),
  heavyWeapon('mine','Мина (все типы)',0,'Кур','М','4D10',null,1,1,'ОН','Нет',350,{skill:'demolitions'}),
  heavyWeapon('ka-f253','Огнемёт K-A F-253',-2,'Н','Р','2D10+1',null,0,1,'ОБ',50,1500,
    {note:'В таблице указано 0 зарядов. В описании на с. 63 их 10, а на с. 110 урон по раундам составляет 2D10, 1D10 и 1D6.'}),
  heavyWeapon('grenade-launcher','Гранатомёт',0,'Н','Р','Зависит от гранаты',null,1,1,'ОБ',225,null,
    {page:63,conceal:'Длинный плащ или не скрыть',priceText:'Цена не указана',note:'Ручной или подствольный вариант. Дистанция по с. 110.'}),

  exotic('microwaver','Techtronica 15 Microwaver',0,'Кур','М','1D6',null,10,2,'ОН',20,400,
    {note:'Помимо ожога возможен сбой кибероснащения. См. таблицу побочных эффектов на с. 108.'}),
  exotic('militech-laser','Militech Elect. LaserCannon',0,'Н','Р','1–5D6',null,10,2,'НН',200,8000,
    {skill:'rifle',note:'Полного заряда хватает на 10D6 суммарного урона. Каждый час зарядки восстанавливает 1D6 (с. 108).'}),
  exotic('avante-p1135','Avante P-1135 Needlegun',0,'Кар','Р','1D6/2 + эффект препарата',null,15,2,'ОБ',40,200,
    {note:'Игломёт. Базовый урон иглы и дополнительный эффект заряда описаны на с. 108.'}),
  exotic('enertex-akm','Enertex AKM Power Squirt',-2,'Кур','Д','Эффект заряда',null,50,1,'ОН',10,15,
    {note:'Один выстрел из водяного пистолета соответствует двум капсулам (с. 108).'}),
  exotic('nelspot-wombat','Nelspot “Wombat” Airpistol',-1,'Кур','Д','Эффект заряда',null,20,2,'ОН',40,200,
    {note:'Пневматический пистолет. Эффекты зависят от наполнения капсул (с. 107).'}),
  exotic('militech-taser','Militech Electronics Taser',-1,'Кур','Д','Оглушение',null,10,1,'ОБ',10,60,
    {note:'После первого попадания каждое следующее в течение трёх раундов даёт −2 к спасброску от оглушения (с. 107).'}),
  exotic('tomcat','EagleTech “Tomcat” C-Bow',0,'Н','Д','4D6','Стрелы',12,1,'ОН',150,150,{skill:'archery',note:'Составной лук.'}),
  exotic('stryker','EagleTech “Stryker” X-Bow',-1,'Н','Д','3D6+3','Болты',12,1,'ОН',50,220,{skill:'archery',note:'Арбалет.'}),
  mono('monoknife','Kendachi Monoknife',1,'Кар','М','2D6',null,null,1,'ОН',1,200,monoBlade),
  mono('monokatana','Kendachi Monokatana',1,'Н','Р','4D6',null,null,1,'ОН',1,600,monoBlade),
  mono('battleglove','SPM-1 Battleglove · Боевая перчатка',-2,'Н','М','3D6 / 2D6',null,null,1,'ОН',1,900,
    {skill:'melee',note:'Сжатие наносит 3D6, удар — 2D6. Три разъёма для опций киберруки. Гидравлические поршни не подходят (с. 67).'}),

  close('club','Дубинка',0,'Д','Д','1D6',0),
  close('knife','Нож',0,'Кар','Д','1D6',null,{priceText:'1–20 eb'}),
  close('sword','Меч',0,'Н','Д','2D6+2',null,{priceText:'20–200 eb',skill:'fencing'}),
  close('axe','Топор',-1,'Н','Д','2D6+3',20),
  close('tonfa','Нунчаки / Тонфа',0,'Д','Д','3D6',15),
  close('naginata','Нагината',0,'Н','М','3D6',100),
  close('shuriken','Сюрикэн',0,'Кар','Д','1D6/3',null,{priceText:'2–3 eb',skill:'athletics',range:'Бросок',note:'Дальность в метрах равна ТЕЛО × 3 (с. 108).'}),
  close('folding-knife','Складной нож',0,'Кар','Д','1D6/2',15),
  close('brass-knuckles','Латунный кастет',0,'Кар','Д','1D6+2',10),
  close('sledgehammer','Кувалда',-1,'Н','Д','4D6',20),
  close('chainsaw','Бензопила',-3,'Н','Д','4D6',80,{range:'2 м'}),

  // Отдельные профили в подписях к иллюстрациям на с. 64–65. Дистанция не указана.
  rifle('sternmeyer-cg13','Sternmeyer CG-13',1,'Н','М','5D6','5.56',90,48,'ОН',null,700,{page:64}),
  rifle('fabrica-m2012','Fabrica De Armes m-2012',2,'Н','М','6D6+2','7.62',30,4,'ОН',null,1400,{page:65}),

  old('combat-magnum','S&W Combat Magnum','handgun',1,'Кур','Д','2D6+3','.357',6,2,'ОН'),
  old('llama','Llama Commanche','handgun',0,'Кур','Д','4D6','.44',6,1,'ОБ'),
  old('colt-peacemaker','Colt .45 “Peacemaker”','handgun',0,'Кур','Р','2D6+2','.45',6,1,'ОН'),
  old('colt-detective','Colt .38 Detective','handgun',1,'Кур','Д','1D6+2','.38',6,1,'ОН'),
  old('derringer','C.O.P. .357 Derringer','handgun',0,'Кар','Д','2D6+3','.357',4,2,'ОН'),
  old('uzi','UZI','smg',2,'Кур','Д','2D6+1','9 мм',30,20,'ОН'),
  old('skorpion','Vz61 Skorpion','smg',2,'Кур','М','1D6','.25',20,25,'ОН'),
  old('ingram-mac-10','Ingram MAC 10','smg',-1,'Кур','Д','2D6+2','.45',30,5,'НН'),
  old('hk-mp5','H&K MP5 & MP5K','smg',1,'Д','Д','2D6+1','9 мм',30,20,'ОБ'),
  old('thompson-m1','Thompson M1','smg',2,'Н','Д','2D6+2','.45',30,20,'ОН'),
  old('bushmaster','Bushmaster','smg',0,'Д','Р','4D6','5.56',30,20,'ОБ'),
  old('old-fn-fal','FN-FAL','rifle',0,'Н','О','6D6+2','7.62',20,21,'ОН'),
  old('ak47','АК 47, АКМ, АКМС','rifle',0,'Н','О','5D6','7.62',30,20,'ОН'),
  old('m16','M-16A и M-16A2','rifle',2,'Н','Д','4D6','5.56',30,25,'НН'),
  old('styer-aug','Styer Aug','rifle',2,'Н','Д','4D6','5.56',30,20,'ОН'),
  old('winchester-m70','Winchester M70','rifle',3,'Н','Д','5D6+1','30-06',5,1,'ОН'),
  old('caws','CAWS','rifle',0,'Н','Р','4D6','00',10,10,'ОБ'),

  ...box('light','Патроны для лёгкого пистолета или лёгкого ПП','100 шт.',15),
  ...box('medium','Патроны для среднего пистолета или ПП','50 шт.',15),
  ...box('heavy','Патроны для тяжёлого пистолета или тяжёлого ПП','50 шт.',18),
  ...box('very-heavy','Патроны для очень тяжёлого пистолета','50 шт.',20),
  ...box('rifle','Патроны для штурмовой винтовки','100 шт.',40),
  gear('ammo-shotgun','Патроны для дробовика',15,'12 шт.'),
  gear('ammo-ap-shotgun','Пули для дробовика · бронебойные',45,'12 шт. Урон для 10, 12 и 20 калибра — 5D6+3, 4D6+2 и 3D6+1. После пробития жёсткой брони урон сохраняется, мягкой — делится пополам (с. 109).'),
  gear('ammo-cased-shotgun','Патроны для дробовика · гильзовые',30,'12 шт. Для оружия старого образца.'),
  gear('ammo-cannon','Патрон 20-мм пушки',25,'1 шт.'),
  gear('arrows','Стрелы',24,'12 шт.'),
  gear('bolts','Арбалетные болты',30,'12 шт.'),
  gear('pellets','Гранулы для пневматического пистолета',6,'100 шт.'),
  gear('pellets-drug','Гранулы для пневматического пистолета с препаратом или ядом',30,'100 шт.'),
  gear('needles','Патроны игломёта',25,'50 шт.'),
  gear('fuel','Боекомплект для огнемёта',50,'Один комплект.'),
  gear('micro-grenades','Боеприпасы для микрогранатомёта',100,'4 шт.'),
  gear('silencer','Глушитель',100,'','Оружейные опции'),
  gear('holster','Кобура',20,'Все виды.','Оружейные опции'),
  gear('sling','Оружейный ремень',5,'','Оружейные опции'),

  // Жёсткость указана на с. 101. Только отмеченные на с. 67 позиции теряют половину SP против клинков.
  armor('clothes','Одежда, кожа',suit,0,0,null,{priceText:'Разная',bladeHalf:true}),
  armor('heavy-leather','Тяжёлая кожа',suit,4,0,50,{note:'Куртка и брюки (с. 66). Для защиты ног нужен комплект с брюками.'}),
  armor('kevlar','Кевларовая футболка, жилет',['torso'],10,0,90,soft),
  armor('steel-helmet','Стальной шлем',['head'],14,0,20,helmet),
  armor('light-jacket','Лёгкая броне-куртка',jacket,14,0,150,soft),
  armor('medium-jacket','Средняя броне-куртка',jacket,18,1,200,soft),
  armor('vest','Бронированный жилет',['torso'],20,1,200,{hard:true}),
  armor('pants','Бронированные брюки',legs,20,1,200,{hard:true}),
  armor('nylon-helmet','Нейлоновый шлем',['head'],20,0,100,helmet),
  armor('heavy-jacket','Тяжёлая броне-куртка',jacket,20,2,250,soft),
  armor('door-gunner','Бронежилет борт-стрелка',['torso'],25,3,250,{hard:true}),
  armor('metalgear','МеталГир (MetalGear)',['head',...suit],25,2,600,{hard:true})
]
