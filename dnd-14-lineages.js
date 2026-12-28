import {dragonbornLines14} from './dnd-14-dragonborn.js'
import {faerun14} from './dnd-14-faerun.js'
import {dragonmarks14} from './dnd-14-dragonmarks.js'

// Subraces follow the saved PHB indices. Races without a PHB selector used line 0.
const standard={id:'standard',name:'Основной вариант · PHB'}
const duergarMagic={selfOnly:true,noMaterial:true,hint:'Только на себя, без материальных компонентов. Нельзя начать под прямыми лучами солнца.'}
const noMaterial={noMaterial:true,hint:'Материальный компонент не требуется.'}
const seasons=[
  ['Весна','Коснитесь согласного существа в пределах 5 футов. Вместо вас оно переносится в видимое вам свободное место в пределах 30 футов от вас.'],
  ['Лето','Сразу после переноса выбранные вами видимые существа в пределах 5 футов получают урон огнём, равный вашему модификатору Харизмы, минимум 1.'],
  ['Осень','После переноса выберите до двух видимых существ в пределах 10 футов. При провале спасброска Мудрости цель очарована вами на минуту или до получения урона от вас или ваших спутников.'],
  ['Зима','Выберите существо, которое видите в пределах 5 футов перед переносом. При провале спасброска Мудрости оно испугано вами до конца вашего следующего хода.']
]
const lines={
  dwarf:[
    {id:'duergar',name:'Дуэргар',en:'Duergar',source:'MTF',stats:[0],dark:120,spellStat:3,
      fixedLanguages:['Общий','Дварфийский','Подземный'],
      brief:'Сила +1. Серые дварфы видят в темноте на 120 футов и знают Подземный язык.',
      innate:[[3,'enlarge-reduce',{...duergarMagic,fixedChoice:'Увеличение',hint:'Только увеличение. '+duergarMagic.hint}],[5,'invisibility',duergarMagic]],
      traits:[
        ['Стойкость дуэргаров','Помимо защиты дварфа от яда вы получаете преимущество на спасброски против иллюзий, очарования и паралича.'],
        ['Магия дуэргаров','С 3-го уровня можно увеличить себя, с 5-го — стать невидимым. Каждое заклинание доступно раз за долгий отдых, только на себя и без материальных компонентов. Характеристика — Интеллект. Прямой солнечный свет мешает наложению, но не прерывает действие.'],
        ['Чувствительность к солнцу','Если вы, цель атаки или рассматриваемый объект находитесь под прямыми лучами солнца, атаки и проверки Восприятия, основанные на зрении, выполняйте с помехой.']
      ]}
  ],
  elf:[
    {id:'sea-elf',name:'Морской эльф',en:'Sea Elf',source:'MTF',stats:[2],swim:30,
      fixedLanguages:['Общий','Эльфийский','Акван'],weapons:['Копьё','Трезубец','Лёгкий арбалет','Сеть'],
      brief:'Телосложение +1. Морские эльфы дышат под водой и на суше, знают Акван и плавают со скоростью 30 футов.',
      traits:[
        ['Морская подготовка','Вы владеете копьём, трезубцем, лёгким арбалетом и сетью.'],
        ['Друг моря','Вы можете передавать простые мысли звуками и жестами любому зверю с природной скоростью плавания.']
      ]},
    {id:'shadar-kai',name:'Шадар-кай',en:'Shadar-kai',source:'MTF',stats:[2],resist:['некротический'],
      brief:'Телосложение +1. Связь с Царством Теней даёт сопротивление некротическому урону.',
      traits:[
        ['Благословение Королевы Воронов','Бонусным действием перенеситесь в свободное место, которое видите в пределах 30 футов. Повторно доступно после долгого отдыха. С 3-го уровня при переносе вы становитесь призрачным и получаете сопротивление всему урону до начала своего следующего хода.']
      ]},
    {id:'eladrin',name:'Эладрин',en:'Eladrin',source:'MTF',stats:[5],
      brief:'Харизма +1. Эладрин связан с одним из четырёх времён года. После долгого отдыха сезон можно сменить.',
      variants:{label:'Время года',level:1,options:seasons.map(([name])=>name)},
      traits:[
        ['Фейский шаг','Бонусным действием телепортируйтесь на свободное место, которое видите в пределах 30 футов. Восстанавливается после короткого или долгого отдыха. С 3-го уровня применяйте эффект своего сезона. Сл равна 8 + бонус мастерства + модификатор Харизмы.'],
        ...seasons
      ]},
    {id:'pallid',name:'Бледный эльф',en:'Pallid Elf',source:'EGW',stats:[4],spellStat:4,
      brief:'Мудрость +1. Бледные эльфы Дикогорья замечают тайные мотивы и умеют скрываться в лунном свете.',
      innate:[[1,'light',noMaterial],[3,'sleep',noMaterial],[5,'invisibility',{...noMaterial,selfOnly:true,hint:'Только на себя. '+noMaterial.hint}]],
      traits:[
        ['Острые чувства','Проверки Интеллекта (Расследование) и Мудрости (Проницательность) совершайте с преимуществом.'],
        ['Благословение Лунной Ткачихи','Вы знаете заговор «Свет». С 3-го уровня доступно «Усыпление», с 5-го — «Невидимость» только на себя, каждое заклинание по разу за долгий отдых. Характеристика — Мудрость. Материальные компоненты не нужны.']
      ]}
  ],
  halfling:[
    {id:'ghostwise',name:'Призрачный полурослик',en:'Ghostwise Halfling',source:'SCAG',stats:[4],
      brief:'Мудрость +1. Эти скрытные полурослики могут общаться без слов.',
      traits:[['Безмолвная речь','Телепатически обратитесь к одному существу в пределах 30 футов. Оно поймёт вас только при наличии общего языка. Одновременно можно говорить только с одним существом.']]},
    {id:'lotusden',name:'Лотосденский полурослик',en:'Lotusden Halfling',source:'EGW',stats:[4],spellStat:4,
      brief:'Мудрость +1. Жители Лотосдена уверенно идут через заросли и управляют растениями.',
      innate:[[1,'druidcraft',noMaterial],[3,'entangle',noMaterial],[5,'spike-growth',noMaterial]],
      traits:[
        ['Дитя леса','Вы знаете заговор «Искусство друидов». С 3-го уровня можно наложить «Опутывание», с 5-го — «Шипы», каждое по разу за долгий отдых. Характеристика — Мудрость. Материальные компоненты не нужны.'],
        ['Лесная поступь','Проверки характеристик, чтобы выследить вас, совершаются с помехой. Немагические растения и подлесок не замедляют вас на труднопроходимой местности.']
      ]}
  ],
  gnome:[
    {id:'deep-gnome',name:'Глубинный гном (свирфнеблин)',en:'Deep Gnome (Svirfneblin)',source:'POA',stats:[1],dark:120,
      fixedLanguages:['Общий','Гномий','Подземный'],
      brief:'Ловкость +1. Свирфнеблины видят в темноте на 120 футов и знают Подземный язык.',
      traits:[['Каменный камуфляж','Проверки Ловкости (Скрытность), чтобы спрятаться среди камней, совершайте с преимуществом.']]}
  ],
  'half-elf':[standard,...faerun14['half-elf']],
  'half-orc':[standard],
  tiefling:[standard,...faerun14.tiefling],
  dragonborn:dragonbornLines14
}

export function lineages14(id,base){
  return [...base,...lines[id]||[],...dragonmarks14[id]||[]]
}

// A replacement overrides only the traits named by its source. Other subraces
// add their proficiencies and ability increases to the parent race.
export const raceBase14=(race,sub)=>sub.replace?{...race,...sub.replace}:race
export const lineageKey14=(race,sub)=>'14/race/'+race.id+'/'+sub.id

// Keep only the parent traits that the alternate rules actually retain.
export function raceIntro14(r,sub){
  if(!sub?.source)return r.brief
  if(sub.id==='mark-finding'||r.id==='dragonborn')return ''
  if(r.id==='human')return 'Вы знаете Общий и ещё один язык на выбор.'
  if(r.id==='half-elf')return (sub.source==='SCAG'?'Харизма +2 и две другие характеристики +1. ':'')+
    'Дополнительный язык, тёмное зрение 60 футов, преимущество против очарования и иммунитет к магическому сну.'
  if(r.id==='tiefling')return 'Тёмное зрение 60 футов и сопротивление огню.'
  if(sub.dark)return r.brief.replace('Тёмное зрение 60 футов.', 'Тёмное зрение '+sub.dark+' футов.')
  return r.brief
}

// Fragments follow the Russian table of contents, not the English IDs.
const anchors={
  duergar:'duergar-MTF','deep-gnome':'deep','sea-elf':'morskoj_jelf_mtf','shadar-kai':'shadar_kaj_mtf',
  eladrin:'jeladrin_mtf',pallid:'blednyj_jelf_egw',ghostwise:'_prizrachnyj_poluroslik_scag',lotusden:'lotosdenskij_poluroslik_egw',
  draconblood:'drakonokrovnyj_egtw',ravenite:'ravenit_egtw',metallic:'metallicheskie_drakonorozhdjonnye_ftd',
  gem:'samotsvetnye_drakonorozhdjonnye_ftd',chromatic:'tsvetnye_drakonorozhdjonnye_ftd',
  'mark-warding':'warding','mark-shadow':'metka_teni_rlw','mark-scribing':'scribing',
  'mark-finding':'metka_poiska_rlw','mark-healing':'metka_istseleniya_rlw','mark-hospitality':'metka_gostepriimstva_rlw',
  'mark-handling':'metka_uhoda_rlw','mark-making':'metka_sozdaniya_rlw','mark-sentinel':'metka_strazha_rlw',
  'mark-passage':'metka_prohoda_rlw','mark-detection':'metka_obnaruzheniya_rlw','mark-storm':'metka_buri_rlw',
  asmodeus:'asmodej_mtf',baalzebul:'velzevul_mtf',glasya:'glasiya_mtf',dispater:'dispater_mtf',
  zariel:'zarijel_mtf',levistus:'levistus_mtf',mammon:'mammon_mtf',mephistopheles:'mefistofel_mtf',fierna:'fjorna_mtf'
}
export function lineageUrl14(r,sub){
  const anchor=sub.source==='SCAG'&&r.id==='tiefling'?'tifling_fajeruna_scag':
    sub.source==='SCAG'&&r.id==='half-elf'?'polujelf_fajeruna_scag':anchors[sub.id]
  return r.url+'#'+anchor
}
