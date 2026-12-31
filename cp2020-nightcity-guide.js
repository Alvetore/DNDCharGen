import {ncZones,securityText,securityLevels,forces,training,armament,protection} from './cp2020-nightcity.js'
import {ncGear,agencies,tickets,drinks,parking} from './cp2020-nightcity-gear.js'
import {ncHistory} from './cp2020-nightcity-history.js'
import {ncFlash} from './cp2020-nightcity-flash.js'
import {ncGangs} from './cp2020-nightcity-gangs.js'
import {ncNetwork} from './cp2020-nightcity-network.js'

const ids=entries=>entries.map(e=>e.id)
const table=(head,rows)=>[head,...rows].map(row=>row.join('\t')).join('\n')
const rates=items=>table(['Услуга','eb','За что'],items.map(e=>[e.name,e.price??e.priceText.replace(' eb',''),e.unit]))
const publicServices=ncGear.filter(e=>e.page<=12)
const zones=[...ncZones.values()]
const ru=code=>code.replace(/[ABCEHKMOPTX]/gi,key=>({A:'А',B:'В',C:'С',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х'})[key.toUpperCase()])
function addressNames({code,number}){
  const names=new Set()
  for(const z of [code,ru(code)])for(const n of [String(number),ru(String(number))]){
    names.add(z+'#'+n)
    names.add(z+' '+n)
  }
  return [...names]
}
const places=zones.flatMap(z=>{
  const list=z.sites.length?'\n'+table(['№','Место','Охрана','Стр.'],z.sites.map(s=>[s.number,s.name,securityText(s.security),s.page])):''
  return [{
    id:z.id,name:z.code+' · '+z.name,group:'Районы',pages:z.pages,searchNames:[z.name,z.code,ru(z.code)],
    brief:z.brief,full:z.full+list,links:['map',...ids(z.sites),...(z.code==='D'?['gangs']:[])]
  },...z.sites.map(s=>({
    id:s.id,name:s.address+' · '+s.name,group:'Места · '+z.code,pages:String(s.page),
    searchNames:[s.name,...addressNames(s)],
    brief:s.brief,fields:{Район:z.name,'На карте':s.address,'Охрана':securityText(s.security)},
    links:[z.id,'security']
  }))]
})

export const ncGuide=[
  {
    id:'entry',name:'Найт-Сити · первые шаги',group:'Городские службы',pages:'3, 6–7',
    brief:'Найт-Сити стоит у залива Дель-Коронадо на тихоокеанском побережье. В городе больше миллиона жителей, а за его чертой ещё четыре с половиной миллиона.',
    full:'На улицах ищите бронированные киоски Дата Терма. Там узнают погоду, читают скримлисты, голосуют по городским вопросам и ищут нужную службу. Во время смога уличные торговцы продают маски.\nВ «Жизненном пути» можно выбрать район и место. Код вроде A1#5 ведёт к номеру на карте района в книге. У флэш-карт своя нумерация.',
    links:['map','terminal','services','history-city','history-people','security','gangs',...ids(ncFlash)],
    items:['nc-smog'],searchNames:['Найт-Сити','Night City','Путеводитель по Найт-Сити']
  },
  {
    id:'map',name:'Указатель районов Найт-Сити',group:'Районы',pages:'56–181',
    brief:'Начните с кода района. В его статье есть список мест, номера на карте, уровни охраны и страницы с описаниями.',
    full:'В поиске можно писать A1#5 или А1#5. В Нью-Харбор Молле после номера здания идут этаж и буква магазина, например B6#2-1A. Для Боевой зоны постоянной нумерации нет.\n'+
      table(['Код','Район','Метки','Стр.'],zones.map(z=>[z.code,z.name,z.sites.length||'—',z.pages])),
    links:ids(zones)
  },
  {
    id:'services',name:'Тарифы и городские службы',group:'Городские службы',pages:'6–12',
    brief:'Автобус НСТК берёт плату за билет, поезд НСРСТ за каждую станцию. У такси Найт-Сити на счётчике мили.',
    full:'Местные ставки отличаются от основной книги. Перед поездкой договоритесь, какую таблицу использовать. У прокатных машин Renta-Robo пробег оплачивают сверх дневного тарифа.\n'+rates(publicServices),
    links:['entry','parking','tickets','terminal'],items:ids(publicServices)
  },
  {
    id:'clubs',name:'Бары и ночные клубы',group:'Флэш-карты',pages:'23',
    brief:'За столиком в «Посмертии» можно встретить соло, в «Коротком Замыкании» собираются нетраннеры, а «Тотентанц» привлекает бустеров.',
    full:rates(drinks),links:['entry','tickets'],items:ids(drinks)
  },
  {
    id:'tickets',name:'Билетные агентства · искусство и спорт',group:'Флэш-карты',pages:'24',
    brief:'Билет можно купить в кассе или проверить наличие через Дата Терм. У КАРП после удачного поиска есть ещё 15% риска, что одно место продали дважды.',
    full:table(['Когда искать',...agencies.map(a=>a.name)],['За неделю','За 3 дня','За 2 дня','Накануне','В день события']
      .map((time,i)=>[time,...agencies.map(a=>a.odds[i]+'%')]))+
      '\nЦены за базовое место\n'+rates(tickets),
    links:['terminal','clubs'],items:ids(tickets)
  },
  {
    id:'parking',name:'Посадочные площадки и парковки',group:'Флэш-карты',pages:'9, 28',
    brief:'Шанс, что заняты все места на посадочной площадке, днём 70%, ночью 20%. На автомобильной парковке днём 40%, ночью 15%.',
    full:'Номера относятся к флэш-карте на с. 28. Частные площадки со звёздочкой доступны посторонним лишь в экстренной ситуации. В списке ниже только места с указанным тарифом.\n'+rates(parking),
    links:['services','terminal'],items:ids(parking)
  },
  {
    id:'terminal',name:'Дата Терм · поиск и телефон',group:'Дата Терм',pages:'3, 182–184',
    brief:'Чтобы разыграть запрос к городской базе, откройте «Жизненный путь» → «Найт-Сити» → «Дата Терм». Сведения о результате даёт Рефери.',
    full:'Начните с 95%. Каждая публикация даёт +5%, открытый доступ ещё +10%. Учитывайте тему, известность действующего лица, секретность, давность и место появления новости. Бросок 1к100 должен быть не выше шанса.\nВ телефонном справочнике сначала проверяют, есть ли запись. Для местного номера возьмите код зоны 666, префикс района и четыре отдельных результата 1к6. Местные тарифы даны за три минуты, междугородние за минуту.',
    links:['nodes','messages','tickets','parking','services'],items:['g-dataterm','c-dataterm-link'],searchNames:['Дататерм','DataTerm']
  },
  ...ncNetwork,...ncFlash,...ncHistory,
  {
    id:'security',name:'Уровни безопасности зданий',group:'Охрана и угрозы',pages:'40–41',
    brief:'В карточке места ноль означает простые замки и сигнализацию без патруля. Если оценка отсутствует, уточните её у Рефери.',
    full:'В столбце СЛ первое число относится к замку, второе — к сигнализации или ловушке.\n'+table(['Охрана','СЛ','Патруль и наблюдение'],
      securityLevels.map(([name,lock,trap,detail],i)=>[i+' · '+name,lock+'/'+trap,detail])),
    links:['threat','forces','map']
  },
  {
    id:'threat',name:'Уровень и код угрозы',group:'Охрана и угрозы',pages:'40',
    brief:'Уровень от E до AA даёт общую оценку противника. Три знака кода описывают его мастерство, оружие и броню. Например, у E4D база 10 и защита SP 4–10.',
    full:'Ориентиры по уровню угрозы\nE — уличный хулиган, D — бустер, C — полицейский, B — опытный соло, A — спецназ, AA — элитный отряд или киберпсих.\nДля кода приняты РЕФ 8 и ТЕЛО 7. Первую и последнюю буквы смотрите независимо.\n'+
      table(['Буква','Навык','База','Броня · SP'],Object.entries(training).map(([k,n])=>[k,n,n+8,protection[k]]))+
      '\nВторая позиция кода\n'+table(['Цифра','Оружие'],armament.map((v,i)=>[i+1,v])),
    links:['security','forces','gangs']
  },
  {
    id:'forces',name:'Полиция и службы охраны',group:'Охрана и угрозы',pages:'41',
    brief:'У ПДНС мало людей для всего города. В порту действует своя полиция, а в университете за порядком следят Максы.',
    full:table(['Служба','Уровень','Код','Численность'],forces),links:['threat','security','services']
  },
  {
    id:'gangs',name:'Уличные банды Найт-Сити',group:'Банды',pages:'42–55',
    brief:'У одних банд есть собственные кварталы, других объединяют общая внешность, увлечение или вера. Карта на с. 43 показывает, где их можно встретить.',
    full:'В подробных карточках указаны средние характеристики. У малых группировок вместо них даны уровень и код угрозы. Знак на карте сам по себе не даёт боевых параметров.',
    links:['threat','zone-d',...ids(ncGangs)]
  },
  ...ncGangs,...places
]
