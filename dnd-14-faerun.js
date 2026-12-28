import {abilities} from './dnd-skills.js'
import {spells14} from './dnd-14-spells.js'

// SCAG pp. 116, 118 and MTF pp. 21–23. The PHB choice stays at index zero.
const second={level:2,hint:'Врождённое применение — заклинание 2-го уровня.'}
const infernal=[[1,'thaumaturgy'],[3,'hellish-rebuke',second],[5,'darkness']]
const drow=[[1,'dancing-lights'],[3,'faerie-fire'],[5,'darkness']]
function magic(label,innate){
  const [cantrip,third,fifth]=innate.map(([,id,extra])=>{
    const title='«'+spells14.find(s=>s.id===id).name+'»'
    return title+(extra?.level?' 2-го уровня':'')+(extra?.noMaterial?' без материального компонента':'')
  })
  const recovery=innate[1][2]?.reset==='short'?
    'Повторно вызвать диск можно после короткого или долгого отдыха, а создать замок — после долгого.':
    'После долгого отдыха каждое из этих двух заклинаний снова доступно.'
  return [label,'Вы знаете заговор '+cantrip+'. С 3-го уровня можно один раз наложить '+third+
    ', с 5-го — один раз '+fifth+'. '+recovery+' Ячейки не тратятся. Заклинательная характеристика — Харизма.']
}

function halfElf(id,name,en,ancestry,trait,options={}){
  return {id,name,en,source:'SCAG',brief:ancestry+' С разрешения мастера эта особенность заменяет владение двумя навыками на выбор.',
    traits:[trait],replace:{skillsCount:0},...options}
}
const wood='Лесное происхождение.'
const high='Лунное или солнечное происхождение.'
const halfElves=[
  halfElf('elf-weapon-training','Владение эльфийским оружием','Elf Weapon Training','Лесное, лунное или солнечное происхождение.',
    ['Эльфийское оружие','Вы владеете четырьмя видами оружия. Это длинный меч, короткий меч, длинный лук и короткий лук.'],
    {weapons:['Длинный меч','Короткий меч','Длинный лук','Короткий лук']}),
  halfElf('fleet-of-foot','Быстрые ноги','Fleet of Foot',wood,
    ['Быстрые ноги','Базовая скорость ходьбы составляет 35 футов.'],{speed:35}),
  halfElf('mask-of-the-wild','Маскировка в дикой местности','Mask of the Wild',wood,
    ['Маскировка в дикой местности','Можно попытаться спрятаться даже при слабой заслонённости, если вас скрывает природное явление, например листва, ливень, туман или снегопад.']),
  halfElf('wizard-cantrip','Заговор волшебника','Cantrip',high,
    ['Заговор волшебника','Выберите один заговор из списка волшебника. Для его атаки и Сл спасброска используйте Интеллект.'],
    {wizardCantrip:true,spellStat:3}),
  halfElf('drow-magic','Магия дроу','Drow Magic','Происхождение от дроу.',
    magic('Магия дроу',drow),{innate:drow,spellStat:5}),
  halfElf('aquatic','Водное происхождение','Aquatic Elf Descent','Происхождение от водных эльфов.',
    ['Плавание','Вы получаете скорость плавания 30 футов. Дышать под водой эта особенность не позволяет.'],{swim:30})
]

const feral=['Звероподобный (дикий)','Интеллект повышается на 1. С разрешения мастера вместо Харизмы на 2 можно повысить Ловкость. Этот выбор совместим с любой из трёх замен наследия. «Дьявольский язык», «Адское пламя» и «Крылатый» между собой не сочетаются.']
const appearance=['Внешний вид','С разрешения мастера бросьте 1к4 + 1 и выберите столько примет. Возможны короткие рога, клыки или острые зубы, раздвоенный язык, кошачьи глаза, шестипалые кисти, козлиные ноги, копыта, раздвоенный хвост, плотная или чешуйчатая кожа, красная или тёмно-синяя окраска, отсутствие тени или отражения, запах серы.']
function variant(id,name,en,brief,innate){
  const feature=innate.length?magic(name,innate):['Крылья','Перепончатые крылья дают скорость полёта 30 футов. В тяжёлом доспехе летать нельзя.']
  return {id,name,en,brief,source:'SCAG',feralChoice:true,innate,traits:[feature,feral,appearance],
    ...(innate.length?{spellStat:5}:{fly:30})}
}
const variants=[
  variant('infernal-legacy','Дьявольское наследие','Infernal Legacy',
    'Сохраните магию обычного тифлинга. Можно выбрать звероподобный вариант характеристик и необычную внешность.',infernal),
  variant('devils-tongue','Дьявольский язык',"Devil's Tongue",
    'Вместо обычного наследия вы учитесь отвлекать слушателей, очаровывать собеседника и ранить насмешкой.',
    [[1,'vicious-mockery'],[3,'charm-person',second],[5,'enthrall']]),
  variant('hellfire','Адское пламя','Hellfire',
    'Вместо «Адского возмездия» вы получаете «Огненные ладони». Заговор и «Тьма» сохраняются.',
    [[1,'thaumaturgy'],[3,'burning-hands',second],[5,'darkness']]),
  variant('winged','Крылатый','Winged',
    'Крылья заменяют всю магию дьявольского наследия, включая заговор.',[])
]

function bloodline(id,name,en,stat,brief,label,innate){
  return {id,name,en,source:'MTF',brief,replace:{stats:[stat,5,5]},spellStat:5,innate,
    traits:[['Увеличение характеристик',abilities[stat]+' +1, Харизма +2.'],magic(label,innate)]}
}
const bloodlines=[
  bloodline('asmodeus','Асмодей','Asmodeus',3,
    'Кровь владыки Нессуса даёт те же способности, что и у тифлинга из «Книги игрока». Вы можете ответить огнём на удар и погрузить поле боя во тьму.',
    'Дьявольское наследие',infernal),
  bloodline('baalzebul','Вельзевул','Baalzebul',3,
    'Магия Маладомини позволяет отравить противника на расстоянии или заставить его напасть на соседа.',
    'Наследие Маладомини',[[1,'thaumaturgy'],[3,'ray-of-sickness',second],[5,'crown-of-madness']]),
  bloodline('glasya','Гласия','Glasya',1,
    'Связь с Малболгом помогает проникнуть в охраняемое место. Отвлеките стражу иллюзией, примите чужой облик или исчезните из виду.',
    'Наследие Малболга',[[1,'minor-illusion'],[3,'disguise-self'],[5,'invisibility']]),
  bloodline('dispater','Диспатер','Dispater',1,
    'Наследие Железного города подходит лазутчику. Оно помогает скрыть своё лицо и узнать, о чём думает собеседник.',
    'Наследие Диса',[[1,'thaumaturgy'],[3,'disguise-self'],[5,'detect-thoughts']]),
  bloodline('zariel','Зариэль','Zariel',0,
    'Магия Авернуса усиливает удары оружием. Первая кара поджигает цель, вторая выдаёт невидимого врага.',
    'Наследие Авернуса',[[1,'thaumaturgy'],[3,'searing-smite',second],[5,'branding-smite']]),
  bloodline('levistus','Левистус','Levistus',2,
    'Холод Стигии замедляет врага и защищает вас ледяным доспехом, который ранит нападающих в ближнем бою.',
    'Наследие Стигии',[[1,'ray-of-frost'],[3,'armor-of-agathys',second],[5,'darkness']]),
  bloodline('mammon','Маммон','Mammon',3,
    'Дары Минауроса позволяют брать предметы на расстоянии, перевозить тяжёлую добычу и запирать хранилища.',
    'Наследие Минауроса',[[1,'mage-hand'],[3,'tensers-floating-disk',{reset:'short'}],
      [5,'arcane-lock',{noMaterial:true,hint:'Для врождённого применения золотая пыль не нужна.'}]]),
  bloodline('mephistopheles','Мефистофель','Mephistopheles',3,
    'Магия Кании позволяет менять форму огня. Обожгите сразу нескольких врагов или призовите пламенный клинок для поединка.',
    'Наследие Кании',[[1,'mage-hand'],[3,'burning-hands',second],[5,'flame-blade']]),
  bloodline('fierna','Фьёрна','Fierna',4,
    'Дар Флегетоса помогает расположить к себе собеседника, а с опытом — внушить ему желаемый образ действий.',
    'Наследие Флегетоса',[[1,'friends'],[3,'charm-person',second],[5,'suggestion']])
]
export const faerun14={'half-elf':halfElves,tiefling:[...variants,...bloodlines]}
