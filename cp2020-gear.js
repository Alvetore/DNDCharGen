import {decks} from './cp2020-decks.js'
import {programs} from './cp2020-programs.js'
import {drugs} from './cp2020-drugs.js'

// Cyberpunk 2020, изд. 2.01. Цена за одну единицу из таблицы на с. 68.
// Текст вместо числа означает, что цену для конкретной покупки нужно уточнить.
export function priceFields(value){
  if(typeof value==='number')return {price:value}
  if(!Array.isArray(value))return {price:null,priceText:value}
  const [minPrice,maxPrice]=value
  const range=maxPrice==null?'От '+minPrice:minPrice+'–'+maxPrice
  return {price:null,minPrice,maxPrice,priceText:range+' eb'}
}
const section=(group,variants,page=68)=>(id,name,price,note='')=>({
  id:'g-'+id,kind:'gear',group,name,page,note,...(variants&&{variants}),
  ...priceFields(price)
})
const special=section('Особая экипировка',null,67)
export const fashionVariants=[
  ['Универсальный шик',1],['Досуговая одежда',2],['Деловая одежда',3],['Высокая мода',4],['Городское сияние',2]
]
const fashion=section('Мода',fashionVariants)
const tools=section('Инструменты')
const electronics=section('Личная электроника')
const data=section('Системы данных')
const comms=section('Связь')
const optics=section('Наблюдение')
const leisure=section('Развлечения')
const dining=section('Развлечения',[['Сносная',1],['Хорошая',2],['Отличная',3]])
const security=section('Безопасность')
const medical=section('Медицина')
// С. 120. Для выращенной части удваивается цена прекрасного экземпляра.
const grown=3
const bank=section('Банк Тел',[['Обычное',1],['Плохое',0.5],['Прекрасное',2],['Из пробирки',4]],120)
const limbNote='Для донорской конечности проверьте наличие на 1к10. Выращенная часть подходит любому герою.'
export const bankParts=[
  ['arm','Рука',1000,500],['leg','Нога',1200,600],
  ['heart','Сердце или лёгкое',1400,700],['liver','Печень или почка',400,200],
  ['eyes','Глаза или уши',1000,800],['other','Другие органы',[400,600],[200,300]]
].map(([id,name,price,reward])=>{
  const limb=id==='arm'||id==='leg'
  return {...bank('bank-'+id,name,price,limb?limbNote:'Согласуйте совместимость с Рефери. Выращенная часть подходит любому герою.'),
    reward,limb,maxQty:1}
})
export function bankReward(item,variant=0){
  if(variant===grown)return ''
  const factor=item.variants[variant][1]
  return [item.reward].flat().map(n=>n*factor).join('–')+' eb'
}

export function bodyRollKind(item,variant){
  if(item.limb&&variant!==grown)return 'limb'
  if(item.id==='g-sculpt-skin')return 'skin'
}

// В инвентаре достаточно результата кости и выбранного до броска числа.
export function bodyRollResult(item,variant,roll){
  const kind=bodyRollKind(item,variant)
  const die=n=>Number.isInteger(n)&&n>=1&&n<=10
  const keys=kind==='skin'?['face','risk']:['face']
  if(!kind||!roll||typeof roll!=='object'||Array.isArray(roll)||Object.keys(roll).length!==keys.length||
    !keys.every(key=>Object.hasOwn(roll,key)&&die(roll[key])))throw Error('Проверьте бросок для выбранной процедуры.')
  const {face,risk}=roll
  const prefix='1к10 ('+face+') · '
  if(kind==='skin')return {available:true,text:prefix+'выбрано '+risk+' · '+(face===risk?'рак кожи · обсудите с Рефери':'без осложнений')}
  return {available:face>3,text:prefix+(face<=3?'сегодня нет в наличии':face<=5?'есть небольшой дефект или отличается цвет':'подходит без замечаний')}
}
const sculpt=section('Бодискульптинг',null,121)
export const appearances=[1200,2400,3600,5000].map((price,i)=>{
  const detect=15+i*5
  return {...sculpt('sculpt-look-'+detect,'Изменение внешности · СЛ '+detect,price,
    'Чтобы заметить изменения, наблюдатель проверяет Осведомлённость против СЛ '+detect+'.'),maxQty:1,detect}
})
const furniture=section('Мебель')
const vehicle=section('Транспорт',[['Обычное управление',1],['Кибер-управление',2]])
const living=section('Образ жизни')
const groceries=section('Бакалея')
const rent=section('Жильё',[['Боевая зона',1],['Умеренная зона',2],['Корпоративная зона',4],['Зона для должностных лиц',6]])
const housing=section('Жильё')
const frameNote='При внешнем подключении без нейронного интерфейса действует штраф −2 к Рефлексам.'
const lockNote='За уровень. Сложность для четырёх уровней защиты — 15, 20, 25 и 30 (с. 70).'

export const gear=[
  special('smartglasses','Умные очки',200,'До четырёх опций кибероптики. Каждая стоит на 10% дешевле соответствующей киберопции.'),
  special('sigma','Линейная рама Σ (Sigma)',5000,'Сила 12. '+frameNote),
  special('beta','Линейная рама β (Beta)',7000,'Сила 14. '+frameNote),
  special('omega','Линейная рама Ω (Omega)',9000,'Сила 16. '+frameNote),

  fashion('pants','Брюки',20),
  fashion('top','Верх',15),
  fashion('jacket','Куртка',35),
  fashion('shoes','Обувь',25),
  fashion('jewelry','Ювелирные изделия','10–100 eb'),
  fashion('mirrorshades','Зеркальные очки','5–50 eb'),
  fashion('contacts','Контактные линзы',100),
  fashion('glasses','Очки',50),

  tools('tech-scanner','Технический сканер',600,'Для диагностики неисправностей и просмотра схем.'),
  tools('torch','Газовый резак',40),
  tools('tech-tools','Технический инструментарий',100,'Для механического ремонта.'),
  tools('be-tools','Инструменты от B&E',120),
  tools('electronic-tools','Инструментарий для электроники',100),
  tools('goggles','Защитные очки',20),
  tools('flashlight','Фонарик',2,'Дальность луча 2,5–3 м (с. 69).'),
  tools('lightstick','Химический источник света',1,'Светящаяся палочка. Работает до 6 часов (с. 69).'),
  tools('glow-paint','Светящаяся краска',10,'За штуку. Светится до 4 часов (с. 69).'),
  tools('glow-tape','Светящаяся лента',32,'За метр. Светится 6 часов (с. 69).'),
  tools('rope','Верёвка',7,'За метр. Максимальная нагрузка до 450 кг (с. 69).'),
  tools('mask','Дыхательная маска',30,'В комплекте 10 сменных фильтров (с. 69).'),

  electronics('hologram','Голографический генератор',500),
  electronics('screen','Видеоэкран',100,'За 30 см².'),
  electronics('data-chip','Чип данных',10),
  electronics('compass','Лог-компас',50),
  electronics('recorder','Цифровой диктофон',300),
  electronics('camera','Цифровая фотокамера',150),
  electronics('video-camera','Видеокамера',800),
  electronics('av-player','Видео/аудиопроигрыватель',40),
  electronics('video-tape','Видеоплёнка',4),
  electronics('pocket-tv','Карманный телевизор',80),
  electronics('chip-player','Проигрыватель цифровых чипов',150),
  electronics('music-chip','Цифровой музыкальный чип',20),
  electronics('guitar','Электрогитара','100–500 eb'),
  electronics('keyboard-instrument','Электронные клавишные','200–900 eb'),
  electronics('drums','Синтезатор ударных','200–800 eb'),
  electronics('amplifier','Усилитель','500–1 000 eb'),

  data('laptop','Портативный компьютер',900,'Не подходит для нетраннинга (с. 69).'),
  data('pocket-pc','Карманный компьютер',100),
  data('cybermodem','Кибер-модем','Зависит от конструкции'),
  data('cell-modem','Сотовый кибермодем','Зависит от конструкции'),
  data('interface-cable','Интерфейсный кабель','20–30 eb'),
  data('low-impedance','Кабели низкого сопротивления',60,'+1 к связанным с подключением задачам (с. 70).'),
  data('electrodes','Комплект электродов',20,'При подключении к Сети −2 к Интерфейсу (с. 70).'),
  data('keyboard','Клавиатура',100),
  data('terminal','Терминал',400,'При работе в Сети −5 к Интерфейсу (с. 70).'),

  comms('mastoid','Мастоид-коммуникатор',100,'Дальность связи 10 миль (с. 70).'),
  comms('pocket-radio','Карманный коммуникатор',50,'Дальность связи 10 миль (с. 70).'),
  comms('phone','Сотовый телефон',400),
  comms('mini-phone','Мини-сотовый телефон',800),

  optics('binocular-glasses','Очки-бинокли',200),
  optics('binoculars','Бинокль',20),
  optics('light-amplifier','Усиливающие свет очки',200),
  optics('ir-glasses','ИК-очки',250),
  optics('ir-lamp','ИК-лампа',250),

  leisure('movie','Кинофильм',10),
  leisure('tape-rental','Аренда кассеты / чипа',4),
  leisure('braindance','Брейнданс',20),
  leisure('live-show','Живой концерт / спортивное мероприятие',50),
  leisure('fast-food','Еда быстрого приготовления',5),
  dining('drink','Хорошая выпивка',3,'Цена зависит от уровня бара.'),
  dining('restaurant','Еда из ресторана',20,'Цена зависит от уровня ресторана.'),

  security('key-lock','Блокировка ключом',20,lockNote),
  security('card-lock','Блокировка магнитной картой',100,lockNote),
  security('voice-lock','Блокировка голосом',200,lockNote),
  security('line-tap','Перехватчик линии',200),
  security('decoder','Дешифратор кода',500),
  security('voice-decoder','Дешифратор голоса',1000),
  security('security-scanner','Сканер безопасности',1500),
  security('poison-detector','Распознаватель ядов',1500),
  security('jammer','Генератор помех',500),
  security('scan-plate','Сканирующая панель',500),
  security('motion-sensor','Датчик движения',40),
  security('id-card','Идентификационная карта',10),
  security('tracker','Устройство отслеживания',1000,'Дальность 1,6 км (с. 70).'),
  security('bug','Жучок слежения',50),
  security('remote-sensor','Датчик дистанционной активации',700),
  security('plastic-cuffs','ПластНаручники',100),
  security('ties','Стяжки',5,'Упаковка из 12 штук (с. 70).'),

  medical('stapler','Степлер для кожи',1000),
  medical('spray-skin','Спрей Кожа',50,'За банку.'),
  medical('patch','Пластырь','Зависит от препарата'),
  medical('cryo','Крио-камера',100000),
  medical('medkit','Аптечка',50,'Набор медикаментов и инструментов для медицинского персонала.'),
  medical('surgery','Хирургический комплект',400),
  medical('first-aid','Комплект первой помощи',10,'Домашний набор с перевязочными материалами, антисептиком и обезболивающим.'),
  medical('medical-scanner','Медицинский сканер',300,'+2 к навыку «Диагностика болезней» (с. 71).'),
  medical('analyzer','Анализатор наркотиков',75),
  medical('injector','Пневматический инъектор',100),
  medical('clinic','Визит в клинику',200),
  medical('hospital','День в госпитале',300),
  medical('intensive-care','День в интенсивной терапии',1000),
  medical('cloned-limb','Замена конечности на клонированную',1500,'Отдельная услуга из прейскуранта на с. 68. Цены для выращенных на заказ частей см. в разделе «Банк Тел» на с. 120.'),
  ...bankParts,
  ...appearances,
  {...sculpt('sculpt-attr','Увеличение Привлекательности',600,'Каждый пункт даёт +1 ПРВЛ. При создании героя очки характеристик не расходуются.'),stat:'attr',unit:'пункт'},
  {...sculpt('sculpt-face','Скульптинг лица',5000,'Экзотические черты лица, например кошачьи глаза или звериные уши.'),maxQty:1},
  {...sculpt('sculpt-tail','Хвост',3000,'Хвост может поднять около 230 г.'),maxQty:1},
  {...sculpt('sculpt-limbs','Копыта, когти и лапы',8000,'За замену обычных конечностей герой получает −2 РЕФ.'),stat:'ref',statChange:-2,limit:1},
  {...sculpt('sculpt-skin','Преобразование кожи',10000,'Мех, чешуя или необычная окраска. Выберите одно число до броска 1к10. При совпадении у героя развивается рак кожи. Последствия определяет Рефери.'),maxQty:1},
  ...drugs,

  furniture('bag','Нейлоновая дорожная сумка',5),
  furniture('sleeping-bag','Спальный мешок',25),
  furniture('mattress','Надувной матрас',25),
  furniture('futon','Футон',90),
  furniture('wood-furniture','Мебель из натурального дерева',200,'За штуку.'),
  furniture('synthetic-furniture','Синтетическая мебель',100,'За штуку.'),
  furniture('cube','Квартира-Куб',5000,'Жилой модуль 3 × 3 × 2,4 м со встроенной мебелью и техникой (с. 71).'),
  furniture('lamp','Лампа',20),
  furniture('cleaner','Робот-уборщик',1000),
  furniture('voice-switch','Голосовая система выключателей',100),

  vehicle('scooter','Скутер',500,'Электропривод. До 80 км/ч, около 6 часов хода (с. 71).'),
  vehicle('motorcycle','Мотоцикл',1500,'Электрический — до 105 км/ч, на CHOOH2 — до 225 км/ч (с. 71).'),
  vehicle('city-car','Городской автомобиль',2000,'Обычно одно место, до 64 км/ч (с. 71).'),
  vehicle('subcompact','Маленький субкомпакт',6000,'Четыре места, до 145 км/ч, бак 38 л (с. 71).'),
  vehicle('sedan','Средний седан',10000,'Четыре места, до 145 км/ч, бак 57 л (с. 71).'),
  vehicle('sports-car','Спортивный автомобиль',20000,'Два места, до 340 км/ч, бак 38 л (с. 71).'),
  vehicle('luxury-car','Роскошный седан',40000,'Шесть мест, до 145 км/ч, бак 75 л (с. 71).'),

  living('cell-service','Услуги сотовой связи','От 100 eb','За месяц.'),
  living('phone-service','Обычное обслуживание связи','От 30 eb','За месяц.'),
  living('call','Оплата телефонной связи',0.50,'За минуту.'),
  living('dataterm','Использование Дата Терма',1,'За минуту.'),
  living('account','Учётная запись кредитного чипа',20,'За месяц.'),
  living('insurance','Медицинское страхование',1000,'За месяц.'),
  living('trauma-team','Обслуживание Trauma Team',500,'За месяц.'),
  living('air','Воздух',5,'За минуту.'),
  living('maglev','Маглев · Проездной',0.25,'За станцию.'),
  living('taxi','Такси',5.50,'За километр.'),
  living('av-taxi','AV-Такси',15,'За километр.'),
  living('cable-tv','Кабельное ТВ',40,'За месяц.'),

  groceries('kibble','Киббл',50,'За неделю.'),
  groceries('generic-pack','Универсальная упаковка',150,'За неделю.'),
  groceries('good-pack','Хорошая упаковка',200,'За неделю.'),
  groceries('natural-food','Натуральная еда',300,'За неделю.'),

  rent('coffin','Гроб',20,'За ночь. Спальная капсула с ограничением времени (с. 71).'),
  rent('hotel','Номер отеля',100,'За ночь.'),
  rent('apartment','Апартаменты / квартира',200,'За одну комнату в месяц.'),
  rent('house','Дом',150,'За одну комнату в месяц.'),
  housing('utilities','Коммунальные услуги',100,'За месяц.'),
  ...decks,...programs
]
