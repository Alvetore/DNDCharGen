import {fashionVariants} from './cp2020-gear.js'
import {vehicles} from './cp2020-vehicles.js'
import {services} from './cp2020-services.js'
import {housing} from './cp2020-housing.js'
import {chipware,programs} from './cp2020-chipware.js'

// Chromebook № 1. Страницы и цены по карточкам русского перевода.
// В указателе на с. 93–96 иногда отличаются цена, модель или номер страницы.
const item=(id,kind,group,page,name,price,note,props)=>({id:'cb-'+id,kind,group,page,name,price,note,...props})
const cyber=(id,group,page,name,price,loss,note)=>item(id,'cyber',group,page,name,price,note,{loss})
const gear=(id,group,page,name,price,note,props)=>item(id,'gear',group,page,name,price,note,props)
const limb='Киберконечности',combat='Боевые опции киберконечностей',optics='Кибероптика',implant='Импланты'
const finger=(id,name,price,loss,note)=>cyber('digits-'+id,'Киберпальцы',32,'DIGITS · '+name,price,loss,note)
const office='Связь и офис',secure='Безопасность',net='Оборудование Нетраннера',camp='Походное снаряжение',home='Бытовые товары',media='Звук и видео',kit='Аксессуары для оружия'
const salamander=(id,name,price,props)=>gear('salamander-'+id,'Огнеупорная одежда',11,'Саламандра · '+name,price,
  'SP 20 только против огня. Указана цена до применения множителя стиля.',{variants:fashionVariants,...props})
const medieval=(id,name,price)=>item('medieval-'+id,'armor','Стальные доспехи',16,'Средневековая броня · '+name,price,
  'Полный стальной костюм. Зоны приняты для комплекта со шлемом.',{sp:14,ev:6,hard:true,zones:['head','torso','rightArm','leftArm','rightLeg','leftLeg']})
const legs=['rightLeg','leftLeg'],jacket=['torso','rightArm','leftArm']
const clothing=(id,page,name,price,sp,zones,note)=>item(id,'armor','Бронированная одежда',page,name,price,note,{sp,zones,ev:null})
const fashion='Мода и аксессуары'
const collection=(prefix,brand,page,note,products)=>products.map(([id,name,price])=>gear(prefix+'-'+id,fashion,page,brand+' · '+name,price,note))
const hide={P:'Карман',J:'Куртка',L:'Длинный плащ',N:'Не скрыть'}
const access={E:'Отличная',C:'Доступная',P:'Малая',R:'Редкая'}
const rel={VR:'Очень надёжное',ST:'Обычное',UR:'Ненадёжное',CT:'CT (обозначение перевода)'}
const weapon=(group,skill)=>(id,page,name,price,profile,note)=>{
  const {conceal,availability,reliability,...rest}=profile
  return item(id,'weapon',group,page,name,price,note,{
    ...(skill&&{skill}),...(conceal&&{conceal:hide[conceal]}),...(availability&&{availability:access[availability]}),
    ...(reliability&&{reliability:rel[reliability]}),...rest
  })
}
const pistol=weapon('Пистолеты','handgun'),smg=weapon('Пистолеты-пулемёты','smg')
const shotgun=weapon('Дробовики','rifle'),rifle=weapon('Штурмовые винтовки','rifle')
const heavy=weapon('Тяжёлое вооружение','heavyWeapons'),grenade=weapon('Гранаты','athletics')
const blade=weapon('Оружие ближнего боя','fencing'),special=weapon('Специальное оружие')
const pms={accuracy:1,conceal:'L',availability:'P',damage:'1D6+2',ammo:'7 мм',mag:40,rof:20,reliability:'CT'}
const m24={accuracy:2,conceal:'L',availability:'P',damage:'2D6+1',ammo:'9 мм',mag:50,rof:25,reliability:'VR'}
const assault15={accuracy:0,conceal:'N',availability:'C',damage:'5D6',ammo:'7 мм',mag:30,rof:'3 (25)',reliability:'VR'}
const dcr={range:'150 м',mag:1,rof:1,ammo:'Граната DCR'}
const dcrNote='В русской строке характеристик повторены данные ЭМИ-гранаты. Урон и точность уточните у Рефери.'
const restrictor={accuracy:0,conceal:'P',availability:'P',damage:'Ограничение движения',mag:1,rof:1,reliability:'UR'}

export const chromebook=[
  gear('datatel-case',office,4,'DataTel · Расширенный коммуникационный чемодан',1000,'Компьютер, телефон, мини-факс и кибермодем на 20 MU со скоростью +2. В прайс-листе на с. 93 указано 8000 eb.'),
  gear('datatel-radio',office,4,'DataTel · Коротковолновая связь',800,'Дополнение к коммуникационному чемодану.'),
  gear('tritech-detector',secure,4,'Tritech · Определитель прослушки',60,'Только для проводных телефонных линий, кроме оптоволокна.'),
  gear('tritech-cleaner',secure,4,'Tritech · Линеочиститель',350,'Устройство защиты телефонной линии. Использование может привести к юридическим последствиям.'),
  gear('suita',office,5,'Офисный комцентр Suita',1000,'Телефон, факс, автоответчик и журнал вызовов.'),
  gear('suita-video',office,5,'Suita · Офисная видеосистема',1100,'Дополнительный видеофон для офисного комцентра.'),
  gear('cab-hailer',office,5,'Cab Hailer',150,'Такси прибывает за 1к6 минут. Обслуживание 10 eb в месяц, проезд оплачивается отдельно.'),
  item('headgear','armor',net,6,'Headgear · Шлем для кибермодема',4100,'Переносная дека на 10 MU, скорость +2, стена данных +2. Есть экран и радио.',{sp:16,ev:null,hard:true,zones:['head']}),
  gear('life-support',net,6,'Bodyweight · Жизнеобеспечение',500,'Биомонитор и поддержка тела примерно на 72 часа непрерывной работы в Сети.'),
  clothing('net-runner',7,'Net-Runner · Служебный костюм-кибермодем',6300,12,[...jacket,...legs],'Кевларовый костюм без шлема. Скорость +1, стена данных +3. В характеристиках 33 MU, в описании рюкзака 20 MU.'),
  clothing('net-runner-ir',7,'Net-Runner · Костюм-кибермодем с ИК-маскировкой',7800,12,[...jacket,...legs],'Кевларовый костюм без шлема со сниженной заметностью в ИК-диапазоне. 33 MU, скорость +1, стена данных +3.'),
  gear('smartlock',secure,8,'Smartlock · Система безопасности дверей',250,'Цена за один уровень замка для двери, сейфа или терминала.'),
  gear('smartlock-guard',secure,8,'Smartlock · Контроль охраны',220,'Опция проверки выхода охранников на связь. При пропуске проверки подаёт сигнал тревоги.'),
  gear('mini-printer',office,8,'Мини-принтер',125,'Для портативной деки или карманного компьютера. Рулон бумаги стоит 1 eb.'),
  gear('shredder',office,8,'Arasaka · Уничтожитель бумаг',500,'Измельчитель бумажных документов и компьютерных дисков.'),
  gear('auto-punchout',net,8,'MinFac · Автоотключение',330,'Разрывает соединение при резком скачке напряжения. Инициатива Нетраннера −5.'),
  gear('carfaxx',office,8,'EBM Carfaxx 2002',500,'Переносной автомобильный факс. Подключается к DataTerm.'),
  gear('ranger',secure,8,'Telectronics Ranger · Сонар-сканер',50,'Показывает расстояние и размер препятствия. Радиус обнаружения движения 120 м. Вес 2 кг.'),
  gear('mapmaker',camp,9,'DataTel Mapmaker',500,'Инерциальный навигатор записывает пройденный путь и помогает вернуться. Вес 1 кг.'),
  gear('navstar',camp,9,'Mapmaker · Спутниковая связь Navstar',400,'Опция определения местоположения с точностью до 10 м.'),
  gear('flip-switch',net,9,'Переключатель Нетраннера Flip Switch',135,'Показывает реальное окружение без выхода из Сети. Уязвимость для ICE сохраняется.'),
  gear('deck-fingerprint',net,9,'Система безопасности деки · Отпечаток пальца',400,'Сканер с проверкой кровотока.'),
  gear('deck-retina',net,9,'Система безопасности деки · Сетчатка',1000,'Сканер сетчатки или серийного номера кибероптики.'),
  gear('wallet',office,10,'DataTel · Интерактивный бумажник',100,'Показывает электронные документы по отпечатку владельца. Вес 0,1 кг.'),
  gear('newsdeck',media,10,'WorldSat · Новостная лента Newsdeck',100,'Портативная лента с оповещениями. Аренда 2 eb в час.'),
  gear('smartsticks',media,11,'DPI · Смарт-палочки Smartsticks',800,'Пара барабанных палочек с синтезатором. Игра на барабанах +1.'),
  gear('sleep',home,11,'Tritech · Индуктор сна',85,'Устройство с таймером для короткого сна. Вес до 0,5 кг.'),
  salamander('coat','Пальто',null,{priceText:'110 или 250 eb (две цены в переводе)'}),
  salamander('jacket','Куртка',100),
  salamander('shirt','Рубашка',65),
  salamander('hat','Шляпа',65),
  salamander('skirt','Юбка',65),
  salamander('pants','Штаны',65),
  gear('t-2020',media,12,'Telectronics T-2020 · Цифровая студия звукозаписи',12000,'Микшер на 16 каналов и одновременная запись на пять чипов.'),
  gear('digital-uplink',kit,12,'Techtronica · Цифровая связь с оружием',500,'Диагностика смартгана через TimesSquare. Бонус +2 к ТЕХ при устранении заклинивания.'),
  gear('dud',kit,12,'Контроллер умного оружия DUD',500,'Голосовое управление смартганом и вывод статуса через кибераудио. В прайс-листе на с. 93 стоит 750 eb.'),
  gear('ex-1',media,13,'Киберкамера EX-1',1200,'Гарнитура для репортёра с синхронизацией кибероптики и монтажом на месте. В прайс-листе на с. 93 стоит 1500 eb.'),
  gear('danshi-id',office,13,'Danshi ID · Создатель пропусков',500,'Выпуск пластиковых удостоверений с фотографией.'),
  gear('danshi-reader',kit,13,'Danshi ID · Распознавание пропусков',200,'Дополнение для распознавания карт Danshi ID смартганом.'),
  gear('detcord','Спецснаряжение',13,'Detcord · Упаковка',900,'Средство для спасательных операций. Игровой эффект до SP 40 за ход.'),
  gear('speed-draw',kit,13,'Cybermatrix Speed Draw · Быстрая кобура',100,'Дополнительный +1 к инициативе при объявлении быстрого выстрела.'),
  gear('furniture',home,13,'Пластиковая мебель',null,'Цена за один предмет, изготовленный на заказ.',{priceText:'80–140 eb'}),
  gear('alarm-kit',secure,14,'Расширенный комплект для отключения тревоги',290,'Бонус +1 к проверкам ТЕХ против электронных замков, сканеров и датчиков. Вес 3 кг.'),
  gear('body-alarm',secure,14,'Militech · Персональная сигнализация тела',400,'Вызов охраны для эвакуации. Оплата 300 eb в месяц, медицинские услуги и боеприпасы отдельно.'),
  gear('poseidon',camp,15,'Посейдон · Гидрокостюм',6000,'Глубоководный костюм вмещает до четырёх резервуаров. У 20% пользователей непереносимость.'),
  gear('poseidon-air',camp,15,'Посейдон · Резервуар воздуха',100,'Один резервуар для гидрокостюма.'),
  gear('ir-cloak',camp,15,'Gibson Battlegear · ИК боевой плащ',450,'Штраф −5 к обнаружению носителя в ИК-диапазоне. Вес 2 кг, EV 2. SP не указан.'),
  gear('zero-g-bath',home,16,'Мешок для мусора',65,'Герметичная ванна для невесомости. Вес 2 кг.'),
  gear('powergrid',home,16,'PowerGrid · Солнечная электрическая панель',100,'Питание одного бытового прибора. Переносной шнур стоит 25 eb.'),
  medieval('standard','Стандартная',3500),
  medieval('maximilian','Максимиллианская',10600),
  gear('camp',camp,16,'Походный лагерь',150,'Спальник, аптечка, фонарик и принадлежности для ночлега. Вес 5 кг. Ещё 10 комплектов пижам стоят 10 eb.'),
  gear('travel-bar',home,16,'Бар-в-портфеле',100,'Напитки и принадлежности для коктейлей на компанию до десяти человек.'),
  gear('shower',home,16,'Душ-в-банке',3,'Дорожное средство гигиены.'),
  gear('cigarettes-pack',home,16,'Biotechnica · Ароматизированные сигареты, пачка',2,'Одна упаковка.'),
  gear('cigarettes-box',home,16,'Biotechnica · Ароматизированные сигареты, коробка',15,'Цена за коробку.'),

  cyber('psiberstuff-hand',limb,31,'Автономная киберкисть Psiberstuff',750,'1d6','Сжатие 1к10. Выберите четыре киберпальца или одну опцию кисти. Выходит из строя при 7 повреждениях, разрушается при 10.'),
  gear('hand-realskinn','Покрытия киберкисти',31,'Покрытие кисти RealSkinn',100,'Для автономной киберкисти Psiberstuff.'),
  gear('hand-superchrome','Покрытия киберкисти',31,'Покрытие кисти Superchrome',100,'Для автономной киберкисти Psiberstuff.'),
  gear('hand-armor','Покрытия киберкисти',31,'Бронепокрытие кисти',100,'Для автономной киберкисти Psiberstuff. Значение защиты в карточке не указано.'),
  cyber('optishields',optics,31,'Kiroshi OptiShields',300,'1d6+2','Встроенные очки с защитой от ослепления и газов. При попадании в голову линзы с SP 8 принимают удар на 1–3 из 1к10.'),
  finger('dart','Дартган',100,'2','Дротик с дальностью 3 м.'),
  finger('lockpick','Отмычка',50,'0.5','Скрытый инструмент для замков.'),
  finger('lightpen','Светоперо',45,'0.5','Подписи и рисунки на экранах и планшетах.'),
  finger('light','Мини-фонарь',25,'0.5','Луч на 25 м. Сменный аккумулятор за 1 eb работает 12 часов.'),
  finger('rocket','Палец-ракета',150,'2','Урон 2к6+3 в радиусе 3 м. В ряде штатов запрещён.'),
  finger('shears','Ножницы / лезвия',50,'1','Пара пальцев. Урон 1к6/3. Потеря Человечности указана за оба.'),
  finger('gas','Распылитель газа',150,'2','Два заряда. При попадании −4 к РЕФ и Наблюдательности на 1к6 раундов.'),
  cyber('watch-man',limb,33,'Watch-Man',180,'2','Телевизионный экран на киберруке, 7,5 × 5 см.'),
  cyber('skate-feet',limb,33,'Ноги-скейт',440,'2','Складные колёса для киберног. При движении на них ПЕР +20. Нужна Атлетика или навык катания.'),
  cyber('whip',combat,34,'Кнут',475,'2d6','Цена за одну киберруку. Длина 2,2 м. Подсечка наносит 1к6/2, удушение — 1к6 за раунд.'),
  cyber('limblink',limb,34,'LimbLink',100,'1','Подключение оружия к киберруке без отдельного нейропроцессора. Бонус смартгана +1.'),
  cyber('magnetic-limbs',limb,34,'Магнитные подошвы / руки',60,'1','Цена за пару. В переводе продублировано описание LimbLink. Эффект согласуйте с Рефери.'),
  cyber('gas-jet',combat,34,'Газовая струя',275,'1d6+3','Шесть зарядов в киберконечности. Дальность 2 м. Эффект определяется наполнителем.'),
  cyber('flashbulb',combat,35,'Вспышка',250,'1d6/2','Ладонная вспышка на 6 м. Уклонение от 20, при внезапной атаке от 25. Защита Anti-dazzle блокирует эффект.'),
  cyber('wat-drive',implant,35,'Wat Drive',320,'1d6','Файловое хранилище на 1 MU с доступом через интерфейсные разъёмы.'),
  gear('wat-drive-memory','Память',35,'Wat Drive · дополнительная память',175,'Расширение хранилища ещё на 1 MU.'),
  cyber('voice-sample',implant,35,'AudioVox · Образец голоса',350,'2','Воспроизводит ранее записанный голос. Требуется источник звука.'),
  cyber('forked-tongue',implant,35,'A-Vox · Гладкий язык',350,'2','Бонус +1 к Убеждению и забалтыванию и к Соблазнению.'),
  cyber('flail',combat,36,'Рука-кистень',300,'1d6/2','Урон 2к6+1, обычный удар кулаком 1к10−2. Удлинение на 1 м. При блоке проходит половина урона. Действия этой рукой получают −2 к РЕФ.'),
  cyber('leer',limb,36,'Leer',200,'1d6/2','Огнетушитель на киберруке с дальностью 2 м. При провале проверки РЕФ против 20 цель ослеплена на 1к6/2 раундов.'),
  cyber('cutter',limb,36,'Резак',100,'1d6/2+1','Работает около 2,5 минуты, справляется с материалом до SP 20. В бою наносит 1к6+2 урона.'),
  cyber('derringer',limb,36,'Дерринджер',220,'2','Пистолет в киберруке. Два патрона 5 мм, урон 1к6, точность +1, скорострельность 2, дальность 50 м.'),
  cyber('rebreathers',implant,36,'Raven Microcyb Rebreathers',700,'1d6+1','Можно задержать дыхание на 15 минут. После настройки фильтрация токсичных газов срабатывает в 55% случаев.'),
  cyber('decentralized-heart',implant,37,'Децентрализованное сердце',1300,'1d6+4','Бонус +2 к спасброскам против смерти при ранении торса.'),
  cyber('pacesetter',implant,37,'Pacesetter · Спортивное сердце',900,'1d6','При ускорении ПЕР и ТЕЛО +1. МТЕЛ и спасброски против смерти не улучшаются. Штрафы и риск перегрузки после четырёх минут см. на с. 37.'),
  cyber('t-maxx',implant,37,'T-MAXX «Киберпечень»',450,'1d6','Бонус +4 против зависимости и проглоченных ядов. Нейтрализует алкоголь с вероятностью 90%.'),
  cyber('t-maxx-11',implant,37,'T-MAXX-11 «Киберпечень»',850,'1d6','Улучшенная версия T-MAXX с системой отвода жидкости.'),
  cyber('pacesetter-2000',implant,37,'Pacesetter 2000 · Сердце повышенной передачи',985,'1d6','При ускорении ПЕР и ТЕЛО +2. Действуют ограничения Спортивного сердца. Безопасное время — две минуты.'),
  cyber('optical-spray',optics,38,'Кибероптический распылитель',200,'2','Две опции. Один заряд на 1 м. При попадании ослепляет на 1к6 ходов, в том числе при наличии кибероптики.'),
  cyber('times-square-plus',optics,38,'TimesSquare Plus',500,'2','Распознавание и поиск по базам данных. Занимает три опции. Для обновления старой модели выберите вариант с ПЧ 1.'),
  cyber('times-square-upgrade',optics,38,'TimesSquare Plus · обновление',500,'1','Только для установленной TimesSquare. В книге указана половинная потеря Человечности, отдельной скидки на цену нет.'),
  cyber('wearman-ii',implant,38,'Wearman Mark II',200,'0','Стереопроигрыватель микродисков со встроенными динамиками.'),
  cyber('tazer-grip',combat,38,'Tazer Grip',180,'2d6-2','Контактный разряд киберруки. Используйте эффект ручного тазера.'),
  cyber('e-monitor',implant,38,'E-Monitor',185,'1','Подкожный индикатор давления и состава воздуха. Защищён от ЭМИ.'),
  cyber('mag-duck','Нейроинтерфейсы',38,'Mag-Duck Spots',185,'1d6/2','Подкожный разъём. Несовместим с кибермодемом, для остальных устройств штраф −1. В прайс-листе на с. 93 обозначен Mag-Duct и стоит 220 eb.'),
  cyber('gyroscope',implant,38,'Гироскоп-стабилизатор',1000,'1d6','Атлетика на равновесие +1, перемещение в невесомости +1, сопротивление космической болезни +2.'),
  cyber('dodgeball',optics,39,'Kiroshi Dodgeball',440,'1','Одна опция. После трёх раундов наблюдения за противником даёт +1 в рукопашной схватке с ним.'),
  cyber('camera-transmitter',optics,39,'Kiroshi · Видеокамера / передатчик',330,'1','Четыре опции. Видеотрансляция с кибероптики на монитор на расстоянии до мили.'),
  cyber('video-imager',optics,39,'Video Imager',350,'2','Две опции. Воспроизводит изображение с линии связи или интерфейсного разъёма.'),
  cyber('lifesaver','Биомодификации',39,'Skinweere Lifesever',4500,'1d6/2+1','Замедляет ухудшение ран и ускоряет лечение на 1 пункт в день. После ранения тяжелее критического требуется обслуживание за 10 000 eb.'),
  cyber('antiplague','Биомодификации',39,'Античумная нанотехнология',1750,'0.5','Бонус +3 к проверкам ТЕЛО против заражения и биологического оружия.'),
  cyber('frequency-switch','Кибераудио',39,'Переключатель частот',1750,'0.5','Переключение между шестью каналами кибераудио. В прайс-листе на с. 93 указана другая цена — 100 eb.'),
  cyber('gang-jazzler','Встроенное оружие',40,'Gang Jazzler',600,'2d6+3','Контактное оружие на три разряда. Спасбросок и последствия зависят от места попадания. Запрещено в большинстве стран.'),

  shotgun('crusher',42,'Militech Crusher SSG',450,
    {accuracy:-1,conceal:'J',availability:'C',damage:'3D6+2',ammo:'20-й калибр',mag:6,rof:2,reliability:'ST',range:'25 м'},
    'До 12 м взяты значения из примечания. Далее до 25 м точность −3, урон 1D6+2. В строке характеристик ближний урон 3D6 и магазин 6, в описании барабан на 10.'),
  pistol('laser-niner',42,'BudgetArms Laser-Niner',675,
    {accuracy:1,conceal:'J',availability:'P',damage:'2D6+1',ammo:'9 мм',mag:15,rof:'1 / 3 / 20',reliability:'ST'},
    'Лазерный прицел уже учтён. Смартлинк не даёт ещё +1. С магазином на 35 патронов скрывается только под длинным плащом.'),
  pistol('sliver',42,'Malorian Arms Sliver Gun',375,
    {accuracy:0,conceal:'J',availability:'P',ammo:'Поликерамика',mag:7,rof:2,reliability:'UR'},
    'Осколочный пистолет. Цена выстрела 7 eb. Правило отдельных осколков приведено в примечании к версии для киберруки.'),
  cyber('sliver-arm',combat,42,'Malorian Arms Sliver Gun · Для киберруки',550,'1d6+2','При попадании 2к6 бронебойных осколков по 1к6/2 урона каждый.'),
  pistol('colt-ao-45',43,'Кольт Альфа-Омега · .45',500,
    {accuracy:2,conceal:'J',availability:'C',damage:'2D6+2',ammo:'.45',mag:10,rof:2,reliability:'VR'},'Штатный интерфейс стрелка. Прицел Nikon COT приобретается отдельно.'),
  pistol('colt-ao-10',43,'Кольт Альфа-Омега · 10 мм',500,
    {accuracy:2,conceal:'J',availability:'C',damage:'2D6+3',ammo:'10 мм',mag:10,rof:2,reliability:'VR'},'Штатный интерфейс стрелка. Прицел Nikon COT приобретается отдельно.'),
  gear('nikon-cot',kit,43,'Прицел Nikon COT',3900,'Дополнительная опция пистолета Кольт Альфа-Омега.'),
  pistol('glock-thirty',43,'Glock Thirty Machine Pistol',705,
    {ammo:'10 мм',mag:30,rof:'Очередь по 3'},
    'В строке характеристик повторены данные Sliver Gun. Калибр, ёмкость и очередь указаны по описанию. Остальное согласуйте с Рефери.'),
  smg('setsuko-pms',44,'Сецуко-Арасака «PMS»',1150,pms,'Версия со смартлинком. Встроенный глушитель.'),
  smg('setsuko-pms-basic',44,'Сецуко-Арасака «PMS» · Без смартлинка',950,pms,'Скидка 200 eb за отсутствие смартлинка.'),
  pistol('goncs-taurus',44,'Goncs-Taurus · Полуавтоматический',null,
    {priceText:'200–275 eb',ammo:'9 мм',mag:15},'Также выпускается с магазином на 30. В переводе строка характеристик повторяет «PMS». Неясные значения согласуйте с Рефери.'),
  pistol('goncs-taurus-select',44,'Goncs-Taurus · С переключаемым огнём',null,
    {priceText:'300–400 eb',ammo:'9 мм',accuracy:-1,mag:15,rof:'2 (10)',reliability:'CT'},'Альтернативный магазин на 30. В карточке не указана формула урона.'),
  pistol('malorian-flechette',45,'Malorian Arms · Тяжёлый пистолет-игольник',595,
    {accuracy:1,conceal:'J',availability:'C',damage:'1D6+1',ammo:'4 мм AP',mag:25,rof:2,reliability:'ST'},
    'Защита цели SP/4. Нужен персональный браслет или чип. Одноразовый магазин 14 eb, сменный баллон 30 eb.'),
  rifle('m-31a1',45,'Militech M-31A1',1695,
    {accuracy:2,conceal:'N',availability:'R',damage:'4D6',ammo:'4 мм',mag:150,rof:30,reliability:'ST'},
    'В тексте указан также калибр 4,5 мм, в строке надёжности есть вариант VR. Подствольный мини-гранатомёт описан на с. 46.'),
  heavy('militech-mgl',46,'Militech MGL · Подствольный мини-гранатомёт',255,
    {accuracy:-1,conceal:'L',availability:'C',ammo:'Мини-гранаты, 10-й калибр',mag:4,rof:2,damage:'Зависит от гранаты'},
    'Урон и особые эффекты зарядов см. на с. 46. При смене типа между выстрелами скорострельность снижается на 1.'),
  heavy('militech-mgu',46,'Militech MGU · Барабанный мини-гранатомёт',475,
    {accuracy:0,conceal:'N',availability:'P',ammo:'Мини-гранаты, 10-й калибр',mag:16,rof:2,damage:'Зависит от гранаты'},
    'Можно выбирать тип заряда из барабана. Смена типа между выстрелами снижает скорострельность на 1.'),
  smg('beretta-m24',46,'Беретта M-24',1250,m24,'Модель со смартлинком.'),
  smg('beretta-m24-basic',46,'Беретта M-24 · Без смартгана',950,m24,'Вариант с указанной в примечании скидкой 300 eb.'),
  grenade('emp',47,'ЭМИ-граната',null,
    {priceText:'200–400 eb',accuracy:0,conceal:'P',availability:'R',damage:'Электромагнитный импульс',mag:1,rof:1},
    'Диаметр зоны около 10 м. Срок нарушения работы зависит от устройства. Незащищённые чипы MRAM стираются.'),
  special('dcr-frag',47,'DCR · Осколочная граната',50,dcr,dcrNote),
  special('dcr-at',47,'DCR · Противотанковая граната',100,dcr,dcrNote),
  gear('dcr-adapter',kit,47,'Адаптер DCR',200,'Винтовочный аксессуар для гранат DCR.'),
  grenade('fen-dz-22',47,'FEN DZ 22 · Дисковая граната',65,
    {accuracy:1,conceal:'P',availability:'P',damage:'2D6+3',mag:1,rof:1,reliability:'ST'},'В описании дано +2 к Атлетике, строка оружия указывает точность +1. Диаметр зоны 15 м.'),
  grenade('fen-dz-25',47,'FEN DZ 25 «Det Card»',120,
    {accuracy:1,conceal:'P',availability:'P',damage:'Фугасный эффект',mag:1,rof:1,reliability:'ST'},'Карточный формат. В книге не указан отдельный бросок урона.'),
  smg('malorian-smg',48,'Malorian Arms · ПП-игольник',795,
    {accuracy:2,conceal:'J',availability:'C',ammo:'10 мм, игольчатые',mag:10,rof:'3 (35)',reliability:'VR'},'Также есть магазин на 30. В карточке нет числового урона.'),
  heavy('dragon',48,'Kendashi Dragon',660,
    {accuracy:0,conceal:'J',availability:'P',damage:'2D6',mag:4,rof:1,reliability:'ST',range:'4 м'},
    'На подготовку уходит раунд. В первый раунд урон по двум случайным зонам, в следующий — 1D6 по одной. В указателе название Kendachi Dragon.'),
  grenade('gpz-78',48,'GPz-78 · Мини-граната',40,
    {accuracy:0,conceal:'P',availability:'P',damage:'1D6+2',mag:1,rof:1,reliability:'VR'},'Область эффекта ограничена тремя метрами. В указателе модель обозначена GPz-7B.'),
  shotgun('military-10',48,'Militech Military · Полицейский дробовик, 10-й калибр',300,
    {accuracy:0,conceal:'N',availability:'C',damage:'4D6+3',ammo:'10-й калибр',mag:8,rof:2,reliability:'ST'},'Параметры варианта взяты из примечания к карточке.'),
  shotgun('military-12',48,'Militech Military · Полицейский дробовик, 12-й калибр',300,
    {accuracy:-1,conceal:'L',availability:'C',damage:'4D6',ammo:'12-й калибр',mag:8,rof:2,reliability:'ST'},'Для 12-го калибра использованы значения в скобках.'),
  grenade('biotach',48,'Biotach-Askary · Ограничитель движения, бомба',60,restrictor,'Радиус 1 м. Уклонение от 25, освобождение силой от 30.'),
  special('biotach-spray',48,'Biotach-Askary · Ограничитель движения, распылитель',25,restrictor,'Полимер сдерживает резкие движения. Цена в указателе — 30 eb.'),
  pistol('stundart',49,'Stundart Pistol',109,
    {accuracy:-1,conceal:'J',availability:'C',damage:'Оглушение',ammo:'Дротик .45',mag:2,rof:2,reliability:'VR'},'Спасбросок с −1. Эффект сохраняется до часа.'),
  heavy('wrist-racate',49,'Rostovic Wrist Racate',380,
    {accuracy:0,conceal:'N',availability:'P',damage:'5D6',ammo:'30 мм',mag:6,rof:3,reliability:'ST'},'Нужна киберрука или боевая перчатка. Диаметр зоны 3 м.'),
  gear('racate-pack','Боеприпасы',49,'Wrist Racate · Боекомплект',200,'Упаковка на шесть зарядов.',{ammoSize:6}),
  special('black-zap',49,'Techtronica Black-Zap Glove',90,
    {accuracy:0,conceal:'P',availability:'C',damage:'Оглушение',rof:1,reliability:'ST'},'Электроперчатка с эффектом тазера. Можно использовать вместе с ручным оружием.'),
  rifle('darra-m9',50,'Darra-Polytechnic M-9',300,
    {accuracy:0,conceal:'N',availability:'P',damage:'4D6+2',ammo:'5,5 мм',mag:40,rof:25,reliability:'ST'},
    'Специальные пули удваивают SP, прошедший урон ×1,5. Обычный боеприпас наносит 4D6. В прайс-листе модель названа M-3.'),
  smg('mini-gat',50,'Militech Mini-Gat Machine',695,
    {accuracy:0,conceal:'L',availability:'P',damage:'1D6',ammo:'.22 / 5 мм',mag:120,rof:40,reliability:'ST'},'Компактная модель под безгильзовый патрон.'),
  heavy('hk-g6',51,'Heckler & Koch G-6 Advanced Squad Automatic',2050,
    {ammo:'6 мм',mag:100,range:'900 м'},'Лёгкий пулемёт. В описании SP/2. Строка характеристик и примечание повторяют M-9 со с. 50. Неясные параметры согласуйте с Рефери.'),
  smg('militech-10',51,'Militech-10 · 10 мм',455,
    {accuracy:1,conceal:'J',availability:'E',damage:'2D6+3',ammo:'10 мм',mag:30,rof:20,reliability:'ST'},'Допускает установку мини-гранатомёта.'),
  smg('militech-45',51,'Militech-10 · .45 ACP',455,
    {accuracy:1,conceal:'J',availability:'E',damage:'2D6+2',ammo:'.45 ACP',mag:30,rof:20,reliability:'ST'},'Вариант под патрон .45 ACP.'),
  pistol('super-chief',52,'Federated Arms 454 DA «Super Chief»',375,
    {accuracy:0,conceal:'J',availability:'P',damage:'4D6+3',ammo:'.454',mag:5,rof:1,reliability:'VR'},'Револьвер двойного действия. Только по специальному заказу.'),
  pistol('malorian-3516',52,'Malorian Arms 3516',4525,
    {accuracy:-1,conceal:'J',availability:'R',damage:'6D6',ammo:'14 мм',mag:6,rof:1,reliability:'VR'},'Заказная модель для киберруки. Требуются интерфейсные разъёмы и подключение смартгана.'),
  special('apex',53,'APEX · Защитная система мобильных точек',10000,
    {conceal:'N',availability:'P',damage:'2D6+4',ammo:'9 мм CL',mag:400,rof:40,reliability:'CT',range:'150 м'},
    'Автономная система, SDP 20 и SP 5. Вместо проверки навыка используйте таблицу вероятностей на с. 53. Количество попаданий 1к10.'),
  rifle('fa-15',54,'Federated Arms Light Assault 15',400,assault15,'Точность +1 для короткой очереди из трёх патронов.'),
  rifle('fa-15-smart',54,'Federated Arms Light Assault 15 · Смартган',700,assault15,'Версия со смартганом. Точность короткой очереди +1 до модификаторов.'),
  rifle('stein-f',54,'Stein & Wasserman Model F «Cyborg Assault»',1650,
    {accuracy:0,conceal:'L',availability:'P',damage:'Зависит от боеприпаса',ammo:'13 мм',mag:8,rof:1,reliability:'VR',range:'100 м'},
    'Смешанный магазин. Урон HEP 4D6+2, API 4D6+3, кислотная капсула действует четыре раунда. Особые эффекты см. на с. 54.'),
  blade('mono-two',55,'Kendachi Mono-Two · 2D6',650,
    {accuracy:1,conceal:'J',availability:'P',damage:'2D6',reliability:'VR'},'При парировании возможна поломка оружия противника. Декоративная подсветка стоит ещё 50 eb.'),
  blade('mono-two-large',55,'Kendachi Mono-Two · 4D6',700,
    {accuracy:1,conceal:'N',availability:'R',damage:'4D6',reliability:'VR'},'Вариант по характеристикам в скобках. Подсветка не даёт бонуса в бою.'),
  blade('m33',55,'Kendachi M-33 Powersword',860,
    {accuracy:0,conceal:'L',availability:'R',damage:'4D6',reliability:'ST'},'Выход на полную мощность занимает ход. Мягкая броня даёт четверть SP, жёсткая половину. Возможна поломка при неудачном парировании.'),

  gear('cryochilled',fashion,57,'Cryochilled Psiberstuff',1650,'Цена в заголовке коллекции декоративной кибернетики. Состав и потери Человечности не приведены.'),
  gear('orbital-crystal',fashion,57,'Psiberstuff · Orbital Crystal Cyberarm',7000,'Дизайнерская киберрука, SDP 60. Возможна голографическая опция Nu-Tek Wearman. Потери Человечности не указаны.'),
  ...collection('nu-tek','Nu-Tek Wearman',58,'Встроенный видеодисплей и считыватель чипов.',[
    ['jacket','Видеокуртка',300],['skirt','Видеоюбка',200]
  ]),
  ...collection('uniware','Uniware',59,'Корпоративная униформа с логотипом компании.',[
    ['vest','Жилет',25],['pants','Брюки',35],['boots','Ботинки',30],['skirt','Юбка',35],
    ['blouse','Блузка',20],['shirt','Футболка',20],['dress','Платье',50],['belt','Ремень',15],['suit','Комбинезон',75]
  ]),
  clothing('uniware-body',59,'Uniware · Броня для тела',60,10,['torso'],'Корпоративная защита корпуса. Накладки на ноги продаются отдельно.'),
  clothing('uniware-legs',59,'Uniware · Накладки на ноги',60,10,legs,'Защитные накладки корпоративной серии.'),
  clothing('uniware-armor',59,'Uniware · Бронежилет',200,14,['torso'],'Бронежилет для сотрудников охраны.'),
  clothing('uniware-trench',59,'Uniware · Бронетренч',300,18,jacket,'Указаны зоны верхней одежды. Дополнительную защиту ног согласуйте с Рефери.'),
  ...collection('bodyline','Image Fashionware Bodyline',60,'Декоративная татуировка. Потери Человечности в карточке не указаны.',[
    ['logo','Товарные знаки и логотипы',100],['stars','Звёзды и формы',50],['thermal','Теплочувствительная смена цвета',120]
  ]),
  ...collection('icon','ICON America',61,'Кожаная одежда и аксессуары классической коллекции.',[
    ['bomber','Бомбер',300],['tunic','Туника',220],['pants','Брюки',250],['mini','Мини-юбка',100],['skirt','Длинная юбка',200],
    ['harness','Портупея',60],['hat','Шляпа ганфайтера',100],['duster','Пыльник',500],['boots','Ботинки',150],['shoes','Полуботинки',100]
  ]),
  clothing('gibson-jeans',62,'Gibson Battlegear · Бронированные джинсы',30,16,legs,'Коллекция Street Lethal 2020.'),
  clothing('gibson-shirt',62,'Gibson Battlegear · Хлопковая футболка',10,10,['torso'],'Коллекция Street Lethal 2020.'),
  clothing('gibson-jacket',62,'Gibson Battlegear · Усиленная джинсовая куртка',150,14,jacket,'Коллекция Street Lethal 2020. Жёсткие вставки продаются отдельно.'),
  gear('gibson-plates',fashion,62,'Gibson Battlegear · Вставки в стиле Metalgear',null,'Твёрдая броня SP 25. Расположение, помеху и стоимость определите с Рефери.',{priceText:'По договорённости'}),
  ...collection('takanaka','Takanaka Exec Line',63,'Деловая коллекция для руководителей.',[
    ['jacket','Куртка',800],['vest','Жилет',500],['pants','Брюки',700],['coat','Пальто',1000],['case','Портфель',600],
    ['shirt','Рубашка с монограммой',200],['tank','Майка',100],['tie','Галстук',100],['scarf','Шарф',75],
    ['cologne','Одеколон',150],['sheath','Ножны',300],['cloak','Плащ',900]
  ]),
  clothing('takanaka-armor',63,'Takanaka Exec Line · Бронированное пальто',2000,16,jacket,'Указаны зоны верхней одежды. Дополнительную защиту ног согласуйте с Рефери.'),
  gear('takanaka-cape',fashion,63,'Takanaka Exec Line · Оперная накидка',1200,'SP 16. Зоны покрытия и EV не указаны.'),
  ...collection('eji','Eji из Японии',64,'Летняя коллекция в стиле хай-тек.',[
    ['jeans','Дизайнерские джинсы',50],['sweater','Шерстяной свитер',60]
  ]),
  clothing('eji-cloak',64,'Eji из Японии · Бронированный плащ',500,14,jacket,'Плащ с подсветкой. Указаны зоны верхней одежды. Дополнительную защиту ног согласуйте с Рефери.'),
  ...vehicles,...services,...chipware,...housing,...programs
]
