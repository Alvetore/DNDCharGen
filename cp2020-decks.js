// Основная книга, с. 70 и 133–134. Обычный и сотовый кибермодемы уже есть
// в каталоге со с. 68. Здесь только дополнительные модели с собственной ценой.
const systems='Системы данных'
const deck=(id,page,name,price,note,fields)=>({id:'deck-'+id,kind:'gear',group:systems,page,name,price,note,fields})

export const decks=[
  deck('kirama',129,'Kirama LPD-12 Cyberdeck',8025,
    'Кибердека с возможностью сотовой связи.',{'Связь':'Сотовая'}),
  deck('elysia',133,'SGI Technologies «Elysia»',4260,
    'Портативная кибердека с клавиатурой, экраном и считывателем чипов.',
    {'ЦПУ':'1','Видеоэкран':'3 × 4','Порт':'На 8 электродов'}),
  deck('parraline-5750',133,'Zetatech Parraline 5750',3600,
    'Кибердека с клавиатурой, экраном и считывателем чипов. Цена приблизительная.',
    {'ЦПУ':'1','Видеоэкран':'2 × 3'}),
  deck('portable',133,'Портативная кибердека',2000,
    'Работает от встроенных аккумуляторов. Чтобы восстановить час работы, заряжайте деку один час.',
    {'Автономность':'4 часа'}),
  deck('assault',134,'Боевая штурмовая кибердека',3000,
    'Переносная дека в прочном корпусе. Для подключения к телефонным линиям есть набор кабелей. Цена приблизительная.',
    {'Защита корпуса':'20 SP'})
]

// MU деки — ёмкость, а поле item.mu в каталоге относится к объёму программы.
// SP корпуса или одежды также не заменяет Стену данных.
const base={mu:10,speed:0,wall:2}
const standard='Для этой модели отдельные показатели не указаны. Взяты параметры стандартной деки без улучшений (с. 134).'
const data={kind:'gear',group:systems}
const limb={kind:'cyber',group:'Встраиваемые элементы',hint:standard}
const suit={kind:'armor',group:'Бронированная одежда',mu:33,speed:1,wall:3}
const profiles=new Map([
  ['g-cybermodem',{...data,hint:'Стандартная дека без улучшений (с. 133–134). Подержанная стоит 500 eb, новая — 1000 eb.'}],
  ['g-cell-modem',{...data,hint:'Сотовая дека стоит 4000 eb. В движущемся транспорте шанс обрыва связи 25%. '+standard}],
  ['deck-elysia',{...data,mu:20,speed:3,wall:5}],
  ['deck-kirama',{...data,mu:20,speed:3,hint:'Стена данных не указана. Взято стандартное значение 2 (с. 134).'}],
  ['deck-parraline-5750',{...data,mu:10,speed:2,wall:4}],
  ['deck-portable',{...data,hint:standard}],
  ['deck-assault',{...data,hint:standard}],
  ['c-limb-modem',limb],
  ['c-limb-cell-modem',limb],
  ['cb-bell-modem',{kind:'gear',group:'Транспорт',hint:standard}],
  ['cb-datatel-case',{kind:'gear',group:'Связь и офис',mu:20,speed:2,
    hint:'Стена данных в карточке не указана. Взято стандартное значение 2 (с. 134 основной книги).'}],
  ['cb-headgear',{kind:'armor',group:'Оборудование Нетраннера',mu:10,speed:2,wall:2}],
  ['cb-net-runner',{...suit,hint:'Для расчёта взяты 33 MU из характеристик.'}],
  ['cb-net-runner-ir',{...suit,hint:'Взяты 33 MU из характеристик. В описании рюкзака Net-Runner указаны 20 MU.'}]
])

export function deckProfile(item){
  const profile=profiles.get(item?.id)
  if(!profile||profile.kind!==item.kind||profile.group!==item.group)return null
  const {mu=base.mu,speed=base.speed,wall=base.wall}=profile
  const note=[item.note,profile.hint].filter(Boolean).join(' ')
  return {mu,speed,wall,note}
}
