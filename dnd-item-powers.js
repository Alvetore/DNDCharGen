import {book} from './book.js'
import {readRod,tickRetreat} from './dnd-rods.js'
import {readRelic} from './dnd-relic-spells.js'
import {configureItem} from './dnd-item-details.js'
import {itemSpells} from './dnd-item-spells.js'
import {readContainer,tickContainer} from './dnd-item-containers.js'
import {summonRule,readSummonWait} from './dnd-item-summons.js'

const recovery=new Map([
  ['Pearl of Power',{label:'Восстановить ячейку',reset:'dawn'}],
  ['Spell-Refueling Ring',{label:'Восстановить ячейку',reset:'dawn'}],
  ['Spell-Fueling Armor',{label:'Восстановить ячейки',reset:'dawn'}],
  ['Orb of Sorcery',{label:'Вернуть очки чародейства',reset:'dawn'}],
  ['Arcane Battery',{label:'Зарядить предмет'}]
])
export const recoveryRule=entry=>recovery.get(entry.en)
export const resetTime={dawn:'На рассвете',dusk:'В сумерках',long:'После долгого отдыха',short:'После короткого или долгого отдыха'}
export const powerKey=o=>o.spell.id
export const itemRecord=(h,item)=>item.copy?h.replicas.items.find(m=>m.copy===item.copy):h.magicItems.find(m=>m.key===item.id)

const ringFamily='Ring of Elemental Command'
const instruments=['Anstruth harp','Canaith mandolin','Cli lyre','Doss lute','Fochlucan bandore','Mac-Fuirmidh cittern','Ollamh harp']
const families=new Map([
  ['Instrument of the Bards',en=>instruments.includes(en)],
  ['Manual of Golems',en=>en.startsWith('Manual of Golems (')],
  ['Mechanical Wonder',en=>/^Mechanical \w+ Wonder$/.test(en)],
  ['Belt of Giant Strength',en=>/^Belt of \w+ Giant Strength$/.test(en)],
  ['Ioun Stone',en=>en.startsWith('Ioun Stone (')]
])
export function gearVariants(entry){
  const member=families.get(entry.en)
  if(member)return [...book.values()].filter(e=>e.magicItem&&member(e.en))
}
const ringNames=['air','water','earth','fire'].map(element=>ringFamily+' ('+element+')')
let ringOptions
export function elementalRings(entry){
  if(entry?.en!==ringFamily)return []
  ringOptions??=[...book.values()].filter(e=>e.magicItem&&ringNames.includes(e.en))
  return ringOptions.slice()
}

// Resolve an existing, unidentified item in place. Attunement is stored by
// name, so preserve its slot and never adopt another item's active bond.
const ringName=name=>name.trim().replace(/\s+/g,' ').toLowerCase()
export function specifyRing(h,item,key,variant=false){
  if(!item||item.copy||!h?.magicItems?.includes(item))return false
  const entry=book.get(item.key)
  const target=(variant?gearVariants(entry):elementalRings(entry))?.find(e=>e.key===key)
  if(!target||h.magicItems.some(m=>m.key===key))return false
  const slots=h.attunements||[]
  if(slots.some(a=>a.checked&&ringName(a.name)===ringName(target.name)))return false
  const previous=slots.filter(a=>ringName(a.name)===ringName(entry.name))
  const slot=previous.find(a=>a.checked)||previous[0]
  item.key=target.key
  if(slot)slot.name=target.name
  return true
}

// Choose once at the end of a long rest. The choice belongs to the individual
// rune and does not change when the wearer puts it away or restores charges.
export const runeTypes=['Звук','Кислота','Огонь','Холод','Электричество','Яд']
export function chooseRune(entry,item,value){
  if(entry?.en!=='Prismatic Rune'||!item||item.key!==entry.key||item.runeType!=null||!runeTypes.includes(value))return false
  item.runeType=value
  return true
}

// Each instrument spell has its own use. A use until dawn is independent
// of charges, including when a Thief succeeds in conserving the charge.
export function itemPowers(entry){
  const powers=itemSpells(entry).filter(o=>o.reset).map(o=>({key:powerKey(o),label:o.spell.name,reset:o.reset}))
  if(entry.en==='Iron Bands of Bilarro')powers.push({key:'bands',label:'Метнуть ленты',reset:'dawn'})
  if(entry.en==='Workshop Wrecker')powers.push({key:'wrecker',label:'Разрушитель',reset:'dawn'})
  if(entry.en==="Secret Keeper's Circlet")powers.push({key:'forget',label:'Условие забвения',reset:'dawn'})
  if(entry.en==='Dream Weaver')powers.push({key:'dream',label:'Мудрость снов',reset:'long'})
  if(entry.en==='Goblin Jumper Cables')powers.push({key:'shock',label:'Попытка оживления',reset:'dawn'})
  const rule=recoveryRule(entry)
  if(rule?.reset)powers.push({key:'recovery',...rule})
  if(summonRule(entry)?.dawn)powers.push({key:'summon',label:'Призыв',reset:'dawn'})
  if(entry.en==="Scholar's Anchoring Bangle")powers.push({key:'focus',label:'Сохранить концентрацию',reset:'dawn'})
  if(entry.en==="Boon Companions' Bands")powers.push({key:'protect',label:'Защитить товарища',reset:'dawn'})
  if(entry.en==='Plate Armor of Etherealness')powers.push({key:'ethereal',label:'Эфирность',reset:'dawn'})
  if(entry.en==='Driftglobe')powers.push({key:'daylight',label:'Дневной свет',reset:'dawn'})
  if(entry.en==='Hat of Many Spells')powers.push({key:'unknown',label:'Неизвестное заклинание',reset:'short'})
  if(entry.en==='Tome of the Stilled Tongue')powers.push({key:'tongue',label:'Сотворение из гримуара',reset:'dawn'})
  if(entry.en==='Wind Fan')powers.push({key:'fan',label:'Безопасное применение',reset:'dawn'})
  if(entry.en==='Cauldron of Rebirth')powers.push({key:'brew',label:'Варка зелья',reset:'long'})
  if(entry.en==='Necklace of Prayer Beads')for(let i=1;i<=6;i++)powers.push({key:'bead'+i,label:'Бусина '+i,reset:'dawn'})
  if(entry.en==='Hat of Wizardry'||entry.en==='Dark Shard Amulet')
    powers.push({key:'cantrip',label:'Неизвестный заговор',reset:'long',job:entry.en==='Hat of Wizardry'?'wizard':'warlock'})
  return powers
}

// The load includes the passengers. It cannot be inferred from inventory.
const carpets=[
  {size:'3×5',capacity:200,flight:80},
  {size:'4×6',capacity:400,flight:60},
  {size:'5×7',capacity:600,flight:40},
  {size:'6×9',capacity:800,flight:30}
]
export function rideStats(rule,choice){
  const {size,weight}=choice||{}
  const vehicle=rule.carpets?rule.carpets.find(c=>c.size===size):rule.vehicle
  if(!vehicle||!Number.isFinite(weight)||weight<0||weight>(vehicle.max??vehicle.capacity*2))return
  const flight=weight<=vehicle.capacity?vehicle.flight:vehicle.loadedFlight??vehicle.flight/2
  return {weight,size:vehicle.size,flight}
}

// Unlike spells, these are properties of the worn instance. Removing the
// item ends the effect without ending a spell with a similar name.
const activations=new Map([
  ["Aviana's Feather",{label:'Раскрыть крылья',end:'Убрать крылья',bond:true,flight:80,status:'полёт 80 фт. · снижение при падении 60 фт. за раунд',note:'Действие Магия · крылья до отмены действием Магия или потери настройки. При вылете из досягаемости провоцированные атаки по вам с Помехой. Если крылья исчезнут в воздухе, вы упадёте.'}],
  ['Staff of the Adder',{label:'Оживить навершие',end:'Вернуть форму',adder:true,rounds:10,note:'Бонусное действие · оживить на 1 минуту или вернуть форму и все хиты. Укус заменяет одну атаку действия Атака. Навершие невосприимчиво к Яду и Психическому урону. При 0 хитов посох уничтожен.'}],
  ['Tentacle Rod',{label:'Три попадания по одной цели · спасбросок провален',end:'Освободить цель',tentacle:true,status:'Цель опутана',note:'Магия · 3 атаки по видимым целям в 15 фт. Три попадания по одной цели · Ловкость Сл 15, при провале цель Опутана. В начале её хода 3к6 Психического урона, в конце повтор спасброска. Освобождение при успехе, за пределами 15 фт., при вашей Недееспособности или вашим Бонусным действием.'}],
  ['Daern’s Instant Fortress',{label:'Развернуть крепость',end:'Сложить пустую башню',status:'башня 20 × 20 × 30 фт.',note:'Магия · поставьте на землю. Существ и свободные предметы оттеснит за край. Дверь открывается по вашей команде Бонусным действием. Стены, дверь и крыша отдельно · КЗ 20, по 100 хитов. Иммунитет к Дробящему, Колющему и Рубящему кроме осадного, Сопротивление остальному. Ведите урон в заметках. Полный ремонт только Желанием.'}],
  ['Dimensional Shackles',{label:'Наложить оковы',end:'Снять оковы',status:'скован · телепортация запрещена',note:'Использование · Недееспособная цель от Маленького до Большого размера. Блокируют телепортацию и уход на другой план, но позволяют пройти через портал. Снимаете вы и назначенные вами существа. Раз в 30 дней пленник может разрушить оковы проверкой Силы (Атлетика) Сл 30.'}],
  ['Folding Boat',{boat:true,label:'Гребная лодка',end:'Сложить в ящик',note:'Магия · складывайте только без существ на борту. Груз, не поместившийся в ящик, остаётся снаружи. Ящик весит 4 фунта и не тонет. При 0 хитов судна предмет уничтожен.'}],
  ['Iron Flask',{label:'Освободить пленника',end:'Завершить отсчёт',rounds:600,status:'освобождённое существо подчиняется',note:'Магия · освободите пленника. Он понимает приказы один час. Без них и при угрозе смерти или заточения только защищается. Затем действует по своему усмотрению.'}],
  ['Workshop Wrecker',{label:'Запустить шар',end:'Остановить в 30 фт.',rounds:10,daily:'wrecker',status:'урон при запуске и в начале хода',note:'Магия · после запуска выберите размер области и бросьте урон. Повторяйте в начале своего хода. В помещении больше куба 100 фт. урон незначителен. На открытом месте улетает в случайном направлении на 300 фт. в раунд. Остановка командой без действия.'}],
  ['Candle of Invocation',{label:'Зажечь и войти в свет',end:'Погасить свечу',rounds:2400,candle:true,status:'тусклый свет 30 фт. · преимущество на Тесты к20',note:'Действие Магия · в тусклом свете 30 фт. Преимущество на Тесты к20. Жрец и Друид могут творить подготовленные заклинания 1-го уровня без ячеек.'}],
  ['Immovable Rod',{label:'Зафиксировать',end:'Освободить',status:'зафиксирован',note:'Действие Использование · кнопка фиксирует жезл или освобождает его. Свыше 8 000 фунтов жезл падает. Атлетика Сл 30 позволяет сдвинуть его на 10 фт.'}],
  ['Cloak of Billowing',{label:'Взметнуть плащ',end:'Остановить',status:'плащ развевается',rounds:10,note:'Бонусное действие · плащ драматически развевается 1 минуту.'}],
  ['Veteran’s Cane',{label:'Превратить в меч',end:'Вернуть трость',status:'длинный меч',note:'Бонусное действие · трость в руке становится обычным длинным мечом. Его атака появится на листе.'}],
  ['Well of Many Worlds',{label:'Открыть портал',end:'Сложить ткань',status:'портал открыт',cooldownDie:8,fromStart:true,note:'Магия · двусторонний портал диаметром 6 фт. на твёрдой поверхности. Место назначения выбирает Мастер. Закрыть действием Магия в пределах 5 фт. Перерыв 1к8 ч. с открытия.'}],
  ["Conjurer's Canopy",{label:'Поставить навес',end:'Убрать навес',rounds:600,status:'навес · куб 20 фт.',cooldownDie:12,note:'Магия · воткните посох в землю. На час внутри сухо и комфортно. Навес не мешает проходу и заклинаниям. После окончания перерыв 1к12 ч.'}],
  ["Secret Keeper's Circlet",{label:'Установить условие',end:'Условие выполнено',rounds:14400,status:'ожидание события',daily:'forget',note:'Магия · условие на сутки. При срабатывании герой забывает время с активации. Только Желание вернёт эти воспоминания.'}],
  ['Saddle of the Cavalier',{label:'Сесть в седло',end:'Спешиться',status:'атаки по скакуну с Помехой',note:'Пока вы в седле, атаки по скакуну совершаются с Помехой. Пока вы дееспособны, вас нельзя спешить против воли.'}],
  ['Horseshoes of Speed',{label:'Закрепить комплект',end:'Снять подковы',status:'скорость скакуна +30 фт.',note:'Магия · по действию на каждое копыто. Все четыре подковы на одном животном дают ему +30 фт. к Скорости.'}],
  ['Horseshoes of a Zephyr',{label:'Закрепить комплект',end:'Снять подковы',status:'скакун парит, без следов · до 12 ч. пути',note:'Магия · по действию на каждое копыто. Все четыре подковы позволяют скакуну парить над водой и лавой в 4 дюймах от поверхности, игнорировать труднопроходимую местность и идти до 12 ч. без Истощения от длительности пути.'}],
  ['Boots of False Tracks',{label:'Изменить следы',end:'Вернуть свои следы',status:'чужие следы',note:'Выберите за столом следы любого Гуманоида вашего размера.'}],
  ['Portable Hole',{label:'Развернуть дыру',end:'Сложить ткань',status:'открыта · диаметр 6 фт., глубина 10 фт.',note:'Магия · на твёрдой поверхности. Из закрытой дыры можно выбраться действием, Атлетика Сл 10. Час воздуха делится между дышащими. Вложение в другое межпространство уничтожает оба предмета и открывает врата на Астральный план.'}],
  ['Sweeping Broom',{label:'Начать уборку',end:'Остановить метлу',status:'метёт квадрат 20 фт.',note:'Магия · выберите видимую точку на полу в 60 фт. Метла убирает пыль и мелкий мусор до отмены действием Магия.'}],
  ['Dictation Quill',{label:'Начать запись',end:'Остановить запись',rounds:600,status:'запись · 25 слов в минуту',note:'Магия · положите рядом чернила и бумагу или пергамент. Перо записывает речь и жесты до 1 часа. Если материалы закончились, остановите запись.'}],
  ["Spell-Slinger's Puppet",{label:'Поднять куклу',end:'Опустить куклу',rounds:10,status:'голос через куклу в 30 фт.',note:'Бонусное действие · направьте куклу в видимую свободную точку в 30 фт. В этой дистанции можно говорить через неё и выполнять Вербальные компоненты. После перемещения отсчитайте минуту заново.'}],
  ['Candle of the Deep',{label:'Зажечь свечу',end:'Погасить свечу',rounds:600,fuel:true,status:'свет 5 + 5 фт.',note:'Горит под водой. Как у обычной свечи, яркий свет на 5 фт. и тусклый ещё на 5 фт. в течение часа.'}],
  ['Lantern of Revealing',{label:'Зажечь · 1 фляга масла',end:'Погасить фонарь',rounds:3600,fuel:true,lantern:true,note:'Яркий свет на 30 фт. обнаруживает невидимых существ и предметы. Тусклый ещё на 30 фт. Колпак опускается действием Использование. Отметьте расход масла вручную · 1 фляга на 6 ч.'}],
  ['Driftglobe',{label:'Свет · 20 + 20 фт.',end:'Погасить сферу',rounds:600,globe:true,note:'Команда в пределах 60 фт. · свет на 1 ч. Действием Магия поднимите светящуюся сферу до 5 фт. Она следует за вами в 60 фт. Если путь преграждён, сфера опускается и гаснет.'}],
  ['Eversmoking Bottle',{label:'Открыть бутылку',end:'Закрыть бутылку',smoke:true,note:'Действие Магия · сильно заслонённая область вокруг бутылки. Радиус растёт на 10 фт. в минуту до 120 фт. После закрытия облако остаётся на месте 10 мин., при сильном ветре рассеивается за 1 мин.'}],
  ['Ring of X-ray Vision',{label:'Включить проникающее зрение',rounds:10,xray:true,note:'Магия · 30 фт. на минуту. До 1 фута камня, 1 дюйма обычного металла или 3 футов земли или дерева. Свинец блокирует зрение. При повторе до долгого отдыха Телосложение Сл 15, провал даёт 1 уровень Истощения.'}],
  ['Ring of Mind Shielding',{label:'Скрыть кольцо',end:'Показать кольцо',status:'кольцо скрыто',note:'Магия · скройте само кольцо до отмены, снятия или смерти. Защита мыслей действует и у видимого кольца.'}],
  ['Adventurer’s Ring',{label:'Открыть крышку',end:'Закрыть крышку',status:'свет 20 + 20 фт.',note:'Бонусное действие · яркий свет на 20 фт., затем тусклый ещё на 20 фт. Пламя не греет.'}],
  ['Animated Shield',{label:'Оживить щит',end:'Завершить парение',rounds:10,animatedShield:true,note:'Бонусное действие · щит парит до 1 минуты, освобождая обе руки. Защита сохраняется. Завершите парение Бонусным действием. При Недееспособности или смерти парение заканчивается.'}],
  ['Plate Armor of Etherealness',{label:'Перейти на Эфирный план',rounds:4800,daily:'ethereal',plate:true,status:'Эфирность',note:'Командное слово действием Магия · Эфирность до 8 часов. Повторите слово или снимите латы для возвращения. Раз до рассвета.'}],
  ['Pole of Angling',{label:'Превратить в удочку',end:'Вернуть шест',status:'удочка',note:'Действие Магия · удочка с крючком, леской и катушкой. Повторите действие для обратного превращения.'}],
  ['Pole of Collapsing',{label:'Сложить шест',end:'Разложить шест',status:'сложен до 1 фт.',note:'Действие Магия · стержень длиной 1 фут с прежним весом. Для раскладывания нужно свободное место.'}],
  ['Instrument of Illusions',{label:'Начать представление',end:'Остановить игру',note:'Действие Магия во время игры · беззвучные зрительные иллюзии до конца исполнения.'}],
  ['Winged Boots',{label:'Взлететь',rounds:600,cost:1,flight:30,note:'Полёт 30 фт. · 1 час. В конце снижайтесь на 30 фт. за раунд.'}],
  ['Mythallar Cloak',{label:'Взлететь',rounds:10,cost:1,flight:30,hover:true,note:'Бонусное действие · полёт 30 фт. с парением на минуту. Раз в свой ход при попадании можно добавить 1к4 Излучением. Если эффект закончится в воздухе, вы упадёте.'}],
  ['Wings of Flying',{label:'Расправить крылья',rounds:600,flight:60,cooldownDie:12,note:'Действие Магия · полёт 60 фт. на 1 час. Сложите крылья действием Магия. Если они исчезнут в воздухе, вы упадёте. Затем перерыв 1к12 ч.'}],
  ['Experimental Goblin Jetpack',{label:'Запустить двигатели',rounds:600,flight:60,cooldownDie:12,note:'Действие Магия · полёт 60 фт. на 1 час. Выключите двигатели действием Магия. При остановке в воздухе вы упадёте. Затем перерыв 1к12 ч.'}],
  ['Cloak of the Bat',{label:'Взяться за края плаща',flight:40,note:'Полёт 40 фт. Завершите полёт, когда отпустите края плаща или выйдете из темноты или тусклого света.'}],
  ['Broom of Flying',{label:'Оседлать помело',vehicle:{capacity:200,flight:50,loadedFlight:30},note:'Действие Магия · до 200 фунтов полёт 50 фт., свыше 200 и до 400 фунтов — 30 фт. Завершите полёт, когда приземлитесь или слезете.'}],
  ['Carpet of Flying',{label:'Поднять ковёр',carpets,note:'Действие Магия · укажите размер по решению Мастера. При перегрузе до двойной нормы скорость падает вдвое. Управляйте ковром в пределах 30 фт.'}],
  ['Mechanical Gyrocopter Wonder',{label:'Гирокоптер заведён',rounds:4800,vehicle:{capacity:2000,flight:20,max:2000},note:'Заведите за 1 минуту действий Использование. Нужен возница. КЗ 14 · 50 хитов · скорость 5 фт. · полёт 20 фт. до 8 ч. При нагрузке свыше 2 000 фунтов отключается.'}],
  ['Mechanical Mobility Wonder',{label:'Диво заведено',rounds:14400,speedMin:30,note:'Заведите за 1 минуту действий Использование. На 24 часа повышает скорость до 30 фт., если она ниже.'}],
  ['Cap of Water Breathing',{label:'Создать пузырь воздуха',waterBreathing:true,note:'Действие Магия под водой · дышите до всплытия или снятия шапки.'}],
  ['Ear Horn of Hearing',{label:'Приложить к уху',hearing:true,note:'Состояние Оглохший не действует, пока держите рог у уха.'}],
  ['Flame Tongue',{label:'Зажечь пламя',flame:true,note:'Бонусное действие · +2к6 огнём при попадании. Яркий свет на 40 фт., затем тусклый ещё на 40 фт. Погасите Бонусным действием или отметьте угасание, если убрали, накрыли или бросили оружие.'}],
  ['Gem of Seeing',{label:'Смотреть через камень',rounds:100,cost:1,sight:120,note:'Истинное зрение 120 фт. на 10 минут, пока смотрите через камень.'}],
  ['Cloak of Invisibility',{label:'Поднять капюшон',rounds:600,cost:1,invisible:true,note:'Невидимость на 1 час или до снятия капюшона.'}],
  ['Ring of Invisibility',{label:'Стать невидимым',invisible:true,note:'Невидимость до снятия кольца или отмены Бонусным действием.'}],
  ['Boots of Speed',{label:'Щёлкнуть каблуками',rounds:100,split:true,note:'Бонусное действие · скорость ×2. Провоцированные атаки по вам с Помехой. Всего 10 минут между долгими отдыхами.'}],
  ['Windskiff',{label:'Развернуть челнок',rounds:600,cost:1,note:'Действие Магия · на 1 час или до командного слова без действия. Челнок · Средний объект, КЗ 12, 30 хитов, скорость 40 фт. Парит над поверхностью и планирует на 5 фт. вперёд за 1 фт. снижения. Челнок и пассажиры не получают урон от падения.'}],
  ['Wand of Conducting',{label:'Начать дирижировать',cost:1,note:'Действие Магия · оркестр слышен в пределах 120 фт. Завершите эффект, как только перестанете двигать палочкой.'}],
  ['Gem of Brightness',{label:'Зажечь свет',cost:0,note:'Действие Магия · яркий свет на 30 фт., затем тусклый ещё на 30 фт. Гаснет при повторе командного слова Бонусным действием или при использовании другой функции камня.'}],
  ['Wand of Enemy Detection',{label:'Найти врагов',rounds:10,cost:1,note:'1 минута · направление к каждому врагу в 60 фт., пока палочка в руке.'}],
  ['Mask of Changed Appearance',{label:'Изменить лицо',rounds:600,cost:1,note:'Черты лица изменены на 1 час. Невидимой становится сама маска.'}]
])
const smokeRadius=(age=0)=>60+10*Math.floor(age/10)
// Putting a weapon away isn't the Bonus Action that restores its head
// or releases its target. It still cannot attack while stowed.
export function keepsItemEffect(entry){
  const rule=activations.get(entry.en)
  return rule?.bond||rule?.adder||rule?.tentacle
}
export function itemActivation(entry,item){
  const rule=activations.get(entry.en)
  if(!rule)return
  const remaining=item.cooldown||rule.daily&&item.usedPowers?.includes(rule.daily)?0:rule.split?rule.rounds-(item.speedSpent||0):rule.rounds
  const power={...rule,remaining,left:item.effectRounds,cooldown:item.cooldown,ride:item.effectRounds&&item.ride,
    repeatSave:rule.xray&&item.xrayUsed}
  if(rule.adder&&power.left)power.status='КЗ 15 · хиты навершия '+(20-(item.adderDamage||0))+'/20'
  if(rule.boat){
    power.status=item.keel?'килевая лодка':'гребная лодка'
    if(!power.left)power.switches=[['keel','Килевая лодка']]
  }
  if(rule.fuel&&item.fuelLeft){
    power.label='Зажечь снова'
    power.remaining=item.fuelLeft
  }
  if(rule.candle){
    power.remaining=item.candleLeft??rule.rounds
    power.outside=item.outsideCandle
    if(power.outside)power.status='вне света · без преимуществ'
    if(power.left)power.switches=[power.outside?['enterLight','Войти в свет']:['leaveLight','Выйти из света']]
  }
  if(entry.en==="Spell-Slinger's Puppet"&&power.left)power.switches=[['movePuppet','Переместить · 30 фт.']]
  if(rule.animatedShield&&power.left){
    power.status='парит · затем '+(item.shieldDrop?'на землю':'в свободную руку')
    power.switches=[item.shieldDrop?['shieldCatch','Рука освободилась']:['shieldDrop','Обе руки заняты']]
  }
  if(rule.lantern&&power.left){
    power.status=item.hooded?'колпак опущен · тусклый свет 5 фт. · без обнаружения':'свет 30 + 30 фт. · обнаружение 30 фт.'
    power.switches=[item.hooded?['unhood','Поднять колпак']:['hood','Опустить колпак']]
  }
  if(rule.globe){
    power.status=(item.daylight?'солнечный свет 60 + 60 фт.':'свет 20 + 20 фт.')+(item.floating?' · парит':'')
    power.switches=[]
    if(item.daylight)power.switches.push(['light',rule.label])
    else if(!item.usedPowers?.includes('daylight'))power.switches.push(['daylight','Дневной свет · 60 + 60 фт.'])
    if(power.left)power.switches.push(item.floating?['catch','Поймать сферу']:['float','Поднять сферу'])
  }
  if(rule.smoke){
    if(power.left)power.status='дым · радиус '+smokeRadius(item.smokeAge)+' фт.'
    power.clouds=item.clouds
    if(power.left||item.clouds?.some(c=>c.left>10))
      power.switches=[['wind',power.left?'Закрыть при сильном ветре':'Сильный ветер · до 1 мин.']]
  }
  return power
}

// Switching a hood or catching the globe must not refill its timer. Giving
// the globe a new light command, however, starts a new hour.
export function switchItemEffect({entry,activation},item,mode){
  if(!activation?.switches?.some(([key])=>key===mode))return false
  if(mode==='keel')item.keel=item.effectRounds=true
  else if(mode==='shieldDrop')item.shieldDrop=true
  else if(mode==='shieldCatch')delete item.shieldDrop
  else if(mode==='movePuppet')item.effectRounds=activation.rounds
  else if(mode==='leaveLight')item.outsideCandle=true
  else if(mode==='enterLight')delete item.outsideCandle
  else if(mode==='daylight'||mode==='light'){
    if(mode==='daylight'){
      if(!changeItemPower(entry,item,'usePower','daylight'))return false
      item.daylight=true
    }else delete item.daylight
    item.effectRounds=activation.rounds
  }else if(mode==='hood')item.hooded=true
  else if(mode==='unhood')delete item.hooded
  else if(mode==='float')item.floating=true
  else if(mode==='catch')delete item.floating
  else if(mode==='wind'){
    if(item.effectRounds)endItemEffect(item)
    for(const c of item.clouds)c.left=Math.min(c.left,10)
    // Clouds with the same radius and expiry need just one reminder.
    item.clouds=item.clouds.filter((c,i,all)=>all.findIndex(v=>v.radius===c.radius&&v.left===c.left)===i)
  }else return false
  return true
}

export function endItemEffect(item,h){
  if(item.shieldDrop&&book.get(item.key)?.en==='Animated Shield'){
    if(h)h.shield='no'
    item.equipped=false
    delete item.shieldDrop
  }
  if(item.effectRounds!=null&&activations.get(book.get(item.key)?.en)?.candle)
    item.candleLeft=Math.floor(Math.min((item.candleLeft??2400)-1,item.effectRounds)/10)*10
  if(item.effectRounds&&activations.get(book.get(item.key)?.en)?.fuel)item.fuelLeft=item.effectRounds
  if(item.smokeAge!=null){
    // Reopening the bottle leaves the previous cloud in place.
    const cloud={radius:smokeRadius(item.smokeAge),left:100}
    item.clouds??=[]
    if(!item.clouds.some(c=>c.left===cloud.left&&c.radius===cloud.radius))item.clouds.push(cloud)
    delete item.smokeAge
  }
  delete item.effectRounds
  delete item.adderDamage
  delete item.keel
  delete item.outsideCandle
  delete item.ride
  delete item.hooded
  delete item.daylight
  delete item.floating
}

const studyBooks=new Map([
  ['Manual of Gainful Exercise',0],['Manual of Quickness of Action',1],['Manual of Bodily Health',2],
  ['Tome of Clear Thought',3],['Tome of Understanding',4],['Tome of Leadership and Influence',5]
])
export const studyAbility=entry=>studyBooks.get(entry.en)
export const returnPoint=value=>typeof value==='string'&&value.length<=100&&!/[\r\n]/.test(value)?value.trim():''
export function readItemPowers(entry,item,row){
  readRod(entry,item,row)
  const contents=readContainer(entry,row.container)
  if(contents)item.container=contents
  readRelic(entry,item,row)
  if(row.settings)configureItem(entry,item,row.settings)
  if(entry.en==='Dream Weaver'&&Number.isInteger(row.dream)&&row.dream>=1&&row.dream<=20)item.dream=row.dream
  if(['Lucky Foot','Perfume of Bewitching'].includes(entry.en)&&row.consumed===true)item.consumed=true
  if(entry.en==='Hearthstone'&&returnPoint(row.returnPoint))item.returnPoint=returnPoint(row.returnPoint)
  if(studyAbility(entry)!=null&&Number.isInteger(row.studyHours)&&row.studyHours>0&&row.studyHours<=48)item.studyHours=row.studyHours
  if(entry.en==="Thief's Thimble"&&Number.isInteger(row.trapDamage)&&row.trapDamage>0)item.trapDamage=Math.min(30,row.trapDamage)
  readSummonWait(entry,item,row)
  const rule=activations.get(entry.en)
  if(entry.en==='Cube of Summoning'&&Number.isInteger(row.cubeFace)&&row.cubeFace>=1&&row.cubeFace<=6&&
    !(Array.isArray(row.usedPowers)&&row.usedPowers.slice(0,32).includes('summon')))item.cubeFace=row.cubeFace
  if(entry.en==='Prismatic Rune')chooseRune(entry,item,row.runeType)
  if(entry.en==='Spell Component Ring'&&typeof row.component==='string'&&row.component.length<=100&&row.component)item.component=row.component
  if(rule?.xray&&row.xrayUsed===true)item.xrayUsed=true
  if(absorptionLimit(entry)&&Number.isInteger(row.absorbed)&&row.absorbed>0)item.absorbed=Math.min(20,row.absorbed)
  if(rule?.split&&Number.isInteger(row.speedSpent)&&row.speedSpent>=0)
    item.speedSpent=Math.min(row.speedSpent,rule.rounds)
  if(rule?.cooldownDie&&Number.isInteger(row.cooldown)&&row.cooldown>0)
    item.cooldown=Math.min(row.cooldown,rule.cooldownDie*600)
  if(rule&&(item.equipped||keepsItemEffect(entry))&&!(entry.en==='Gem of Brightness'&&item.charges===0)){
    const n=row.effectRounds
    if(!rule.rounds&&n===true)item.effectRounds=true
    else if(rule.rounds&&Number.isInteger(n)&&n>0){
      const left=Math.min(n,rule.rounds-(item.speedSpent||0))
      if(left)item.effectRounds=left
      if(rule.split)item.speedSpent=rule.rounds-left
    }
    if(rule.cooldownDie&&!rule.fromStart&&!item.cooldown)delete item.effectRounds
    if(item.effectRounds&&(rule.vehicle||rule.carpets)){
      const ride=rideStats(rule,row.ride)
      if(ride)item.ride=ride
      else delete item.effectRounds
    }
  }
  if(rule?.xray&&item.effectRounds)item.xrayUsed=true
  if(rule?.adder){
    const lost=item.effectRounds&&Number.isInteger(row.adderDamage)?row.adderDamage:0
    if(row.broken===true||lost>=20){
      item.broken=true
      endItemEffect(item)
    }else if(lost>0)item.adderDamage=lost
  }
  if(rule?.boat&&item.effectRounds&&row.keel===true)item.keel=true
  if(rule?.animatedShield&&item.effectRounds&&row.shieldDrop===true)item.shieldDrop=true
  if(rule?.fuel&&!item.effectRounds&&Number.isInteger(row.fuelLeft)&&row.fuelLeft>0)
    item.fuelLeft=Math.min(rule.rounds,row.fuelLeft)
  if(rule?.lantern&&item.effectRounds&&row.hooded===true)item.hooded=true
  if(rule?.globe&&item.effectRounds){
    if(row.daylight===true)item.daylight=true
    if(row.floating===true)item.floating=true
  }
  if(rule?.smoke){
    if(item.effectRounds)item.smokeAge=Number.isInteger(row.smokeAge)?Math.min(60,Math.max(0,row.smokeAge)):0
    if(Array.isArray(row.clouds)){
      const clouds=row.clouds.slice(-100).filter(c=>Number.isInteger(c?.left)&&c.left>0&&c.left<=100&&
        Number.isInteger(c.radius)&&c.radius>=60&&c.radius<=120&&c.radius%10===0).map(({left,radius})=>({left,radius}))
      if(clouds.length)item.clouds=clouds
    }
  }
  if(rule?.candle&&item.effectRounds){
    if(item.candleLeft===0)delete item.effectRounds
    else item.effectRounds=Math.min(item.effectRounds,item.candleLeft??2400)
    if(item.effectRounds&&row.outsideCandle===true)item.outsideCandle=true
  }
  if(!Array.isArray(row.usedPowers)&&!item.fanUses&&!item.dream)return
  const used=new Set(Array.isArray(row.usedPowers)?row.usedPowers.slice(0,32):[])
  if(item.dream)used.add('dream')
  if(item.fanUses&&item.fanUses<6)used.add('fan')
  if(item.fanUses===6)used.delete('fan')
  const valid=itemPowers(entry).filter(p=>used.has(p.key)).map(p=>p.key)
  if(valid.length)item.usedPowers=valid
}

export function tickItemPowers(h,count,long=false){
  for(const item of [...(h.magicItems||[]),...(h.replicas?.items||[])]){
    if(item.container)tickContainer(item.container,count)
    if(item.retreat)tickRetreat(item,count,!long&&h.damage)
    if(item.brewLeft&&(item.brewLeft-=count)<=0)delete item.brewLeft
    if(item.rebirthLeft&&(item.rebirthLeft-=count)<=0)delete item.rebirthLeft
    if(item.smokeAge!=null)item.smokeAge=Math.min(60,item.smokeAge+count)
    if(item.clouds){
      item.clouds=item.clouds.filter(c=>(c.left-=count)>0)
      if(!item.clouds.length)delete item.clouds
    }
    // The delay starts when flight ends. A rest may span both timers.
    let passed=0
    if(Number.isInteger(item.effectRounds)){
      passed=Math.min(item.effectRounds,count)
      if(item.speedSpent!=null)item.speedSpent+=passed
      item.effectRounds-=passed
      if(!item.effectRounds)endItemEffect(item,h)
    }
    if(item.cooldown&&(item.cooldown-=count-passed)<=0)delete item.cooldown
    if(long){
      delete item.dream
      if(item.usedPowers)changeItemPower(book.get(item.key),item,'resetPowers','long')
      delete item.speedSpent
      delete item.runeType
      delete item.xrayUsed
    }
  }
}

export const absorptionLimit=entry=>entry.en==='Ioun Stone (absorption)'?4:entry.en==='Ioun Stone (greater absorption)'?8:0

// Spell Component Ring holds one reusable, unpriced material. The spell
// must be prepared at insertion, not necessarily every day thereafter.
export function ringMaterial(spell){
  if(!spell)return
  const text=spell.custom?spell.components:book.get('spells/'+spell.id)?.fields.Компоненты
  if(!text||/(?:расход|потребля|стоим|стоящ|\d\s*(?:[зсмпэ]м|монет))/i.test(text))return
  return /(?:^|,\s*)[МM]\s*\((.+)\)/.exec(text)?.[1]
}
export function preparedSpells(sources,excluded=[]){
  return sources.flatMap(s=>[
    ...s.fixed.filter(g=>!g.wildCompanion&&!g.featureOnly&&(!g.invocation||g.prepared)).map(g=>g.spell),
    ...s.groups.filter(g=>!g.book&&!excluded.includes(g)).flatMap(g=>g.selected)
  ])
}

export function changeItemPower(entry,item,action,value){
  const powers=itemPowers(entry)
  const used=item.usedPowers||[]
  if(action==='usePower'){
    if(used.includes(value)||!powers.some(p=>p.key===value))return false
    item.usedPowers=[...used,value]
  }else if(action==='resetPowers'){
    const keep=used.filter(key=>!powers.some(p=>p.key===key&&p.reset===value))
    if(keep.length===used.length)return false
    if(value==='dawn'&&item.fanUses<6)delete item.fanUses
    if(keep.length)item.usedPowers=keep
    else delete item.usedPowers
  }else return false
  return true
}
