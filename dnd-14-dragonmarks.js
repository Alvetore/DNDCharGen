// Eberron: Rising from the Last War, pp. 37–51. The spells of a mark expand
// class lists. Only innate grants can be used without knowing a class spell.
const noMaterial={noMaterial:true,hint:'При наложении меткой материальные компоненты не нужны.'}
const primal={...noMaterial,reset:'short'}
const replace={stats:[],choices:0,skillsCount:0,skills:[]}
const finding={
  id:'mark-finding',source:'RLW',name:'Метка поиска',en:'Mark of Finding',
  brief:'Дом Тарашк. Мудрость +2, Телосложение +1. Следопыты дома разыскивают беглецов и месторождения драконьих осколков.',
  replace:{...replace,languages:0,language:null,fixedLanguages:['Общий','Гоблинский'],dark:60},
  stats:[4,4,2],spellStat:4,
  traits:[
    ['Тёмное зрение','В пределах 60 футов вы видите в сумраке как при свете, а в темноте как в сумраке, без цветов.'],
    ['Интуиция охотника','Можно добавить 1к4 к проверке Мудрости на Восприятие или Выживание.'],
    ['Магия искателя','От Мудрости доступны «Метка охотника» и с 3-го уровня «Поиск предмета». Каждое заклинание можно наложить один раз за долгий отдых.'],
    ['Языки','Вы знаете Общий и Гоблинский.']
  ],
  innate:[[1,'hunters-mark'],[3,'locate-object']],
  spells:['faerie-fire','longstrider','locate-animals-or-plants','locate-object','clairvoyance','speak-with-plants',
    'divination','locate-creature','commune-with-nature']
}

export const dragonmarks14={
  dwarf:[{
    id:'mark-warding',source:'RLW',name:'Метка опеки',en:'Mark of Warding',
    brief:'Дом Кундарак. Интеллект +1. Мастера дома ставят магические печати на банковские сейфы и находят слабые места в чужих замках.',
    stats:[3],spellStat:3,
    traits:[
      ['Интуиция надзирателя','Можно добавить 1к4 к проверке Интеллекта на Расследование или к проверке с воровскими инструментами.'],
      ['Обереги и печати','От Интеллекта доступны «Сигнал тревоги», «Доспехи мага» и с 3-го уровня «Волшебный замок». Каждое заклинание можно наложить раз за долгий отдых без материальных компонентов.']
    ],
    innate:[[1,'alarm',noMaterial],[1,'mage-armor',noMaterial],[3,'arcane-lock',noMaterial]],
    spells:['alarm','armor-of-agathys','arcane-lock','knock','glyph-of-warding','magic-circle',
      'leomunds-secret-chest','mordenkainens-faithful-hound','antilife-shell']
  }],
  elf:[{
    id:'mark-shadow',source:'RLW',name:'Метка тени',en:'Mark of Shadow',
    brief:'Дома Фиарлан и Туранни. Харизма +1. Артисты этих домов владеют искусством иллюзии как на сцене, так и в разведке.',
    stats:[5],spellStat:5,
    traits:[
      ['Интуиция лукавого','Можно добавить 1к4 к проверке Харизмы на Выступление или Ловкости на Скрытность.'],
      ['Очертания теней','Вы знаете заговор «Малая иллюзия». С 3-го уровня раз за долгий отдых можете наложить «Невидимость». Оба заклинания используют Харизму.']
    ],
    innate:[[1,'minor-illusion'],[3,'invisibility']],
    spells:['disguise-self','silent-image','darkness','pass-without-trace','clairvoyance','major-image',
      'greater-invisibility','hallucinatory-terrain','mislead']
  }],
  halfling:[{
    id:'mark-healing',source:'RLW',name:'Метка исцеления',en:'Mark of Healing',
    brief:'Дом Джораско. Мудрость +1. Целители дома сочетают травничество с магией, которая затягивает раны и избавляет от болезней.',
    stats:[4],spellStat:4,
    traits:[
      ['Врачебная интуиция','Можно добавить 1к4 к проверке Мудрости на Медицину или к проверке с набором травника.'],
      ['Исцеляющее прикосновение','От Мудрости доступны «Лечение ран» и с 3-го уровня «Малое восстановление». Каждое заклинание можно наложить раз за долгий отдых.']
    ],
    innate:[[1,'cure-wounds'],[3,'lesser-restoration']],
    spells:['cure-wounds','healing-word','lesser-restoration','prayer-of-healing','aura-of-vitality','mass-healing-word',
      'aura-of-purity','aura-of-life','greater-restoration']
  },{
    id:'mark-hospitality',source:'RLW',name:'Метка гостеприимства',en:'Mark of Hospitality',
    brief:'Дом Галланда. Харизма +1. Хозяева постоялых дворов дома умеют накормить и укрыть путников даже вдали от городов.',
    stats:[5],spellStat:5,
    traits:[
      ['Всегда гостеприимен','Можно добавить 1к4 к проверке Харизмы на Убеждение или к проверке с инструментами пивовара или повара.'],
      ['Магия трактирщика','Вы знаете заговор «Фокусы». «Очищение пищи и питья» и «Невидимый слуга» доступны по разу за долгий отдых. Для всех трёх используется Харизма.']
    ],
    innate:[[1,'prestidigitation'],[1,'purify-food-and-drink'],[1,'unseen-servant']],
    spells:['goodberry','sleep','aid','calm-emotions','create-food-and-water','leomunds-tiny-hut',
      'aura-of-purity','mordenkainens-private-sanctum','hallow']
  }],
  human:[finding,{
    id:'mark-handling',source:'RLW',name:'Метка ухода',en:'Mark of Handling',
    brief:'Дом Вадалис. Мудрость +2, другая характеристика +1. Дрессировщики дома умеют общаться даже с опасными чудовищами.',
    replace,stats:[4,4],choices:1,spellStat:4,
    traits:[
      ['Дикая интуиция','Можно добавить 1к4 к проверке Мудрости на Обращение с животными или Интеллекта на Природу.'],
      ['Первобытная связь','«Дружбу с животными» и «Разговор с животными» можно наложить по разу без материальных компонентов. Оба заклинания используют Мудрость и восстанавливаются после короткого или долгого отдыха.'],
      ['Чем крупнее противник…','С 3-го уровня целью «Дружбы с животными» и «Разговора с животными» может быть зверь или монстр с Интеллектом не выше 3.']
    ],
    innate:[[1,'animal-friendship',primal],[1,'speak-with-animals',primal]],
    spells:['animal-friendship','speak-with-animals','beast-sense','calm-emotions','beacon-of-hope','conjure-animals',
      'aura-of-life','dominate-beast','awaken']
  },{
    id:'mark-making',source:'RLW',name:'Метка создания',en:'Mark of Making',
    brief:'Дом Каннит. Интеллект +2, другая характеристика +1. Мастера дома создают магические изделия и восстанавливают повреждённые механизмы.',
    replace,stats:[3,3],choices:1,artisan:true,spellStat:3,
    traits:[
      ['Интуиция ремесленника','Можно добавить 1к4 к проверке Тайной магии или к проверке с любыми инструментами ремесленника.'],
      ['Дар творца','Вы получаете владение одним видом инструментов ремесленника на выбор.'],
      ['Кузнечная магия','Вы знаете заговор «Починка». Раз за долгий отдых можно наложить «Магическое оружие» на час без концентрации. Оба заклинания используют Интеллект.']
    ],
    innate:[[1,'mending'],[1,'magic-weapon',{noConcentration:true,hint:'Действует 1 час без концентрации.'}]],
    spells:['identify','tensers-floating-disk','continual-flame','magic-weapon','conjure-barrage','elemental-weapon',
      'fabricate','stone-shape','creation']
  },{
    id:'mark-passage',source:'RLW',name:'Метка прохода',en:'Mark of Passage',
    brief:'Дом Ориен. Ловкость +2, другая характеристика +1. Курьеры дома прокладывают быстрые пути по суше и сквозь пространство.',
    replace,stats:[1,1],choices:1,speed:35,spellStat:1,
    traits:[
      ['Скорость курьера','Базовая скорость ходьбы составляет 35 футов.'],
      ['Интуитивное движение','Можно добавить 1к4 к проверке Ловкости на Акробатику или к проверке для управления наземным транспортом либо его обслуживания.'],
      ['Магический проход','Раз за долгий отдых можно наложить «Туманный шаг». Базовая характеристика заклинания — Ловкость.']
    ],
    innate:[[1,'misty-step']],
    spells:['expeditious-retreat','jump','misty-step','pass-without-trace','blink','phantom-steed',
      'dimension-door','freedom-of-movement','teleportation-circle']
  },{
    id:'mark-sentinel',source:'RLW',name:'Метка стража',en:'Mark of Sentinel',
    brief:'Дом Денейт. Телосложение +2, Мудрость +1. Телохранители дома замечают угрозу и успевают закрыть собой союзника.',
    replace,stats:[2,2,4],spellStat:4,
    traits:[
      ['Интуиция стража','Можно добавить 1к4 к проверке Мудрости на Проницательность или Восприятие.'],
      ['Щит стража','Раз за долгий отдых можно наложить «Щит», используя Мудрость.'],
      ['Бдительный страж','Когда атака попадает по видимому существу в пределах 5 футов, вы можете реакцией поменяться с ним местами. Тогда атака попадает по вам. Доступно раз за долгий отдых.']
    ],
    innate:[[1,'shield']],
    spells:['compelled-duel','shield-of-faith','warding-bond','zone-of-truth','counterspell','protection-from-energy',
      'death-ward','guardian-of-faith','bigbys-hand']
  }],
  gnome:[{
    id:'mark-scribing',source:'RLW',name:'Метка письма',en:'Mark of Scribing',
    brief:'Дом Сивис. Харизма +1. Писцы дома переводят древние тексты, заверяют договоры и передают послания.',
    stats:[5],spellStat:3,
    traits:[
      ['Талант писаря','Можно добавить 1к4 к проверке Интеллекта на Историю или к проверке с инструментами каллиграфа.'],
      ['Проницательность писца','Вы знаете заговор «Сообщение». Один раз можно наложить «Понимание языков», которое восстанавливается после короткого или долгого отдыха. С 3-го уровня раз за долгий отдых доступны «Волшебные уста». Все три заклинания используют Интеллект.']
    ],
    innate:[[1,'message'],[1,'comprehend-languages',{reset:'short'}],[3,'magic-mouth']],
    spells:['comprehend-languages','illusory-script','animal-messenger','silence','sending','tongues',
      'arcane-eye','confusion','dream']
  }],
  'half-elf':[{
    id:'mark-detection',source:'RLW',name:'Метка обнаружения',en:'Mark of Detection',
    brief:'Дом Медани. Мудрость +2, другая характеристика +1. Сыщики дома распознают яды и замечают следы тайной магии.',
    replace,stats:[4,4],choices:1,spellStat:4,
    traits:[
      ['Дедуктивная интуиция','Можно добавить 1к4 к проверке Интеллекта на Расследование или Мудрости на Проницательность.'],
      ['Магическое обнаружение','От Мудрости доступны «Обнаружение магии», «Обнаружение болезней и яда» и с 3-го уровня «Видение невидимого». Каждое заклинание можно наложить раз за долгий отдых без материальных компонентов.']
    ],
    innate:[[1,'detect-magic',noMaterial],[1,'detect-poison-and-disease',noMaterial],[3,'see-invisibility',noMaterial]],
    spells:['detect-evil-and-good','detect-poison-and-disease','detect-thoughts','find-traps','clairvoyance','nondetection',
      'arcane-eye','divination','legend-lore']
  },{
    id:'mark-storm',source:'RLW',name:'Метка бури',en:'Mark of Storm',
    brief:'Дом Лирандар. Харизма +2, Ловкость +1. Моряки и воздушные штурманы дома направляют ветер и выдерживают удары молний.',
    replace,stats:[5,5,1],resist:['электричество'],spellStat:5,
    traits:[
      ['Интуиция ветродела','Можно добавить 1к4 к проверке Ловкости на Акробатику или к проверке с инструментами навигатора.'],
      ['Благословение бури','У вас есть сопротивление урону электричеством.'],
      ['Встречные ветра','Вы знаете заговор «Шквал». С 3-го уровня раз за долгий отдых можете наложить «Порыв ветра». Оба заклинания используют Харизму.']
    ],
    innate:[[1,'gust'],[3,'gust-of-wind']],
    spells:['feather-fall','fog-cloud','gust-of-wind','levitate','sleet-storm','wind-wall',
      'conjure-minor-elementals','control-water','conjure-elemental']
  }],
  'half-orc':[finding]
}
