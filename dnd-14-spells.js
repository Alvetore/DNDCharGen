import {spellData14} from './dnd-14-spell-data.js'
import {xgeSpellData14} from './dnd-14-xge-spells.js'
import {tceSpellData14,artificerSpells14,tceExtraSpells14} from './dnd-14-tce-spells.js'
import {settingSpellData14} from './dnd-14-setting-spells.js'

const artificer=new Set(artificerSpells14)
const optional=Object.entries(tceExtraSpells14)
// A reprint remains one spell for learning, preparation and saved characters.
const reprints=new Map([
  ...['control-flames','magic-stone','mold-earth','frostbite','thunderclap','create-bonfire','shape-water','gust',
    'earth-tremor','beast-bond','catapult','ice-knife','absorb-elements','warding-wind','maximilians-earthen-grasp',
    'skywrite','aganazzars-scorcher','pyrotechnics','dust-devil','snillocs-snowball-swarm','earthbind','wall-of-water',
    'erupting-earth','melfs-minute-meteors','wall-of-sand','tidal-wave','flame-arrows','watery-sphere','vitriolic-sphere',
    'elemental-bane','storm-sphere','control-winds','maelstrom','immolation','transmute-rock','bones-of-the-earth',
    'investiture-of-wind','investiture-of-stone','investiture-of-ice','investiture-of-flame','primordial-ward',
    'whirlwind','abi-dalzims-horrid-wilting'].map(id=>[id,'POA']),
  ...['sword-burst','booming-blade','green-flame-blade','lightning-lure'].map(id=>[id,'SCAG'])
])
const cards=(data,source)=>data.map(([id,name,en,level,school,classes,time,range,components,duration,ritual,concentration,checks,brief,path,lssId,details])=>({
  id,name,en,level,school,time,range,components,duration,ritual,concentration,checks,brief,lssId,source,...details,
  ...reprints.has(id)&&{bookCodes:[source,reprints.get(id)]},
  classes:artificer.has(id)?[...classes,'artificer']:classes,
  optionalClasses:optional.filter(([,ids])=>ids.includes(id)).map(([job])=>job),
  attack:checks.includes('атака заклинанием'),
  info:[time,range,components,duration,checks].filter(Boolean).join(' · '),
  url:'https://dnd.su'+path
}))

// Guildmasters' Guide to Ravnica. Encode Thoughts belongs to the Dimir
// background's expanded list and has no ordinary class list.
const ggrSpellData14=[
  ['encode-thoughts','Кодировка мыслей','Encode Thoughts',0,'Очарование',[],'Действие','На себя','С','До 8 ч',false,false,'',
    'Заговор оперативника Димиров с «Использованием заклинаний» или «Магией договора». В свободном месте в пределах 5 футов создайте невесомую ленту с мыслью, воспоминанием или сообщением. При концентрации на чтении или изменении чужих мыслей можно записать и их. Чтобы прочесть ленту, сотворите заговор, держа её в руке, или примените к ней «Обнаружение мыслей». Повторное сотворение заговора прекращает предыдущее.',
    '/spells/741-encode-thoughts/',null]
]
const sccSpellData14=[
  ['silvery-barbs','Искусная острота','Silvery Barbs',1,'Очарование',['bard','sorcerer','wizard'],'Реакция','60 фт.','В','Мгновенно',false,false,'',
    'Когда видимое существо в пределах 60 футов преуспевает в атаке, проверке характеристики или спасброске, оно перебрасывает к20 и берёт меньший результат. Затем можно дать другому видимому существу в пределах дистанции, включая себя, преимущество на ближайший из таких бросков в течение минуты. Одновременно у существа может быть только одно такое усиление.',
    '/spells/3946-silvery-barbs/',null],
  ['borrowed-knowledge','Заимствованные знания','Borrowed Knowledge',2,'Прорицание',['bard','cleric','warlock','wizard'],'Действие','На себя','В, С, М (книга стоимостью от 25 зм)','1 ч',false,false,'',
    'Выберите один навык, которым не владеете. На час вы получаете владение им. Повторное сотворение заклинания прекращает предыдущий эффект.',
    '/spells/3938-borrowed-knowledge/',null],
  ['kinetic-jaunt','Увлекательная прогулка','Kinetic Jaunt',2,'Преобразование',['artificer','bard','sorcerer','wizard'],'Бонусное действие','На себя','С','До 1 мин',false,true,'Концентрация',
    'Скорость ходьбы увеличивается на 10 футов. Вы не провоцируете атак и проходите сквозь других существ без дополнительных затрат перемещения. Если закончите ход в занятом существом пространстве, вас вытолкнет в последнее свободное место, где вы были, и вы получите 1к8 силового урона.',
    '/spells/3939-kinetic-jaunt/',null],
  ['vortex-warp','Вихрь искривления','Vortex Warp',2,'Вызов',['artificer','sorcerer','wizard'],'Действие','90 фт.','В, С','Мгновенно',false,false,'Спасбросок Телосложения',
    'При провале переместите другое существо телепортацией в свободное место. Цель может добровольно провалить спасбросок. И цель, и место должны быть видны вам и находиться в пределах дистанции. Нужна поверхность или жидкость, где цель удержится и поместится без протискивания. За каждый уровень ячейки выше 2-го дистанция растёт на 30 футов.',
    '/spells/3947-vortex-warp/',null],
  ['wither-and-bloom','Увядание и цветение','Wither and Bloom',2,'Некромантия',['druid','sorcerer','wizard'],'Действие','60 фт.','В, С, М (петля из увядшей виноградной лозы)','Мгновенно',false,false,'Спасбросок Телосложения',
    'В сфере радиусом 10 футов выбранные существа получают 2к6 некротического урона, при успехе вдвое меньше. Немагические растения увядают. Одно существо по вашему выбору в сфере может потратить и бросить Кость Хитов, восстановив хиты в размере броска плюс модификатор вашей заклинательной характеристики. Каждый уровень ячейки выше 2-го добавляет 1к6 урона и позволяет потратить ещё одну Кость Хитов.',
    '/spells/3948-wither-and-bloom/',null]
]
export const spells14=[...cards(spellData14,'PHB'),...cards(xgeSpellData14,'XGE'),...cards(tceSpellData14,'TCE'),
  ...cards(ggrSpellData14,'GGR'),...cards(sccSpellData14,'SCC'),
  ...Object.entries(settingSpellData14).flatMap(([source,data])=>cards(data,source))]

// Elemental damage is indexed by roll rather than spell.
// In particular the colour die, physical damage and save checks do not qualify.
const fire='огонь',cold='холод',acid='кислота',lightning='электричество',poison='яд',thunder='звук'
const elements=[fire,acid,lightning,poison,cold]
const elementalDice=new Map()
for(const [type,ids] of [
  [fire,'burning-hands delayed-blast-fireball fire-bolt fire-storm fireball flame-blade flaming-sphere heat-metal hellish-rebuke incendiary-cloud produce-flame scorching-ray searing-smite wall-of-fire web'],
  [cold,'cone-of-cold otilukes-freezing-sphere ray-of-frost wall-of-ice'],
  [acid,'acid-splash melfs-acid-arrow'],
  [lightning,'call-lightning chain-lightning lightning-arrow lightning-bolt shocking-grasp witch-bolt'],
  [poison,'cloudkill poison-spray ray-of-sickness'],
  [thunder,'shatter thunderous-smite thunderwave']
])for(const id of ids.split(' '))elementalDice.set(id,type)

export function elementalTypes14(id,index){
  if(elementalDice.has(id))return [elementalDice.get(id)]
  if(id==='chromatic-orb'&&index===0)return [...elements,thunder]
  if((id==='elemental-weapon'||id==='glyph-of-warding')&&index===0)return [fire,cold,acid,lightning,thunder]
  if(id==='fire-shield'&&index===0)return [fire,cold]
  if(id==='flame-strike'&&index===2)return [fire,'излучение']
  const type={
    'hunger-of-hadar':[cold,acid],'ice-storm':[null,cold],
    'meteor-swarm':[fire],'flame-strike':[fire],'destructive-wave':[thunder],
    'prismatic-spray':[null,...elements],'prismatic-wall':elements,
    'storm-of-vengeance':[thunder,acid,lightning,null,cold]
  }[id]?.[index]
  return type?[type]:[]
}

export function affinityTypes14(id,index){
  return elementalTypes14(id,index).filter(type=>elements.includes(type))
}

// Each row is an independent button. For attacks with multiple targets the
// damage is per hit. Scaling uses the slot actually spent or total hero level.
// Only damage dice dealt by a hit can double. A spell can also have separate
// checks, delayed effects, or damage on a saving throw, all using normal dice.
export function spellRolls14(spell,slotLevel=spell.level,characterLevel=1,mod=0){
  const up=spell.level?Math.max(0,Math.min(9,Math.trunc(slotLevel)||0)-spell.level):0
  const tier=1+[5,11,17].filter(n=>characterLevel>=n).length
  const rows=[]
  const add=(label,count,sides,bonus=0)=>rows.push({label,count,sides,bonus})
  const hit=(label,count,sides,bonus=0)=>rows.push({label,count,sides,bonus,critical:true})
  const ray=(beams,count,sides)=>rows.push({label:'Один луч из '+beams,beams,count,sides,bonus:0,critical:true})
  const chance=()=>add('Проверка шанса',1,100)
  switch(spell.id){
    case 'acid-splash':add('Кислота',tier,6);break
    case 'alter-self':hit('Природное оружие · без Силы',1,6,1);break
    case 'animate-objects':
      hit('Крошечный',1,4,4);hit('Маленький',1,8,2);hit('Средний',2,6,1)
      hit('Большой',2,10,2);hit('Огромный',2,12,4)
      add('Атака · крошечный или огромный',1,20,8)
      add('Атака · маленький или большой',1,20,6)
      add('Атака · средний',1,20,5);break
    case 'arms-of-hadar':add('Некротический',2+up,6);break
    case 'augury':case 'commune':case 'divination':case 'guards-and-wards':case 'gust-of-wind':
    case 'leomunds-secret-chest':case 'sending':chance();break
    case 'aura-of-vitality':add('Лечение за ход',2,6);break
    case 'bane':add('Вычесть из атаки или спасброска',1,4);break
    case 'banishing-smite':hit('Силовое поле',5,10);break
    case 'bestow-curse':add('Дополнительно · некротический',1,8);break
    case 'bigbys-hand':
      hit('Кулак',4+up*2,8);add('Сжатие',2+up*2,6,mod)
      add('Захват или толчок · Сила руки',1,20,8);break
    case 'blade-barrier':add('Рубящий',6,10);break
    case 'bless':add('Бонус к атаке или спасброску',1,4);break
    case 'blight':add('Некротический',8+up,8);break
    case 'blinding-smite':hit('Излучение',3,8);break
    case 'blink':add('Уход на Эфирный план · 11+',1,20);break
    case 'branding-smite':hit('Излучение',2+up,6);break
    case 'burning-hands':add('Огонь',3+up,6);break
    case 'call-lightning':add('Молния',3+up,10);add('Молния при буре',4+up,10);break
    case 'chain-lightning':add('Молния · до '+(4+up)+' целей',10,8);break
    case 'chill-touch':hit('Некротический',tier,8);break
    case 'chromatic-orb':hit('Урон сферы',3+up,8);break
    case 'circle-of-death':add('Некротический',8+2*up,6);break
    case 'cloud-of-daggers':add('Рубящий',4+2*up,4);break
    case 'cloudkill':add('Яд',5+up,8);break
    case 'color-spray':add('Запас хитов',6+up*2,10);break
    case 'cone-of-cold':add('Холод',8+up,8);break
    case 'confusion':add('Поведение',1,10);add('Направление',1,8);break
    case 'conjure-barrage':add('Урон снарядов',3,8);break
    case 'conjure-volley':add('Урон снарядов',8,8);break
    case 'contact-other-plane':add('Психический при провале',6,6);break
    case 'control-water':add('Водоворот',2,8);chance();break
    case 'control-weather':add('Время до перемены · ×10 мин',1,4);break
    case 'cordon-of-arrows':add('Колющее попадание · один снаряд из '+(4+2*up),1,6);break
    case 'counterspell':case 'dispel-magic':
      if(spell.level+up<9)add('Проверка заклинательной характеристики',1,20,mod)
      break
    case 'crusaders-mantle':hit('Излучение',1,4);break
    case 'cure-wounds':add('Лечение',1+up,8,mod);break
    case 'delayed-blast-fireball':add('Огонь до накопления',12+up,6);add('За каждый ход накопления',1,6);break
    case 'destructive-wave':add('Звук',5,6);add('Излучение или некротический',5,6);break
    case 'dimension-door':add('При занятом месте',4,6);break
    case 'disintegrate':add('Силовое поле',10+3*up,6,40);break
    case 'dissonant-whispers':add('Психический',3+up,6);break
    case 'divine-favor':hit('Излучение',1,4);break
    case 'dream':add('Кошмар',3,6);break
    case 'earthquake':add('Число трещин',1,6);add('Глубина · ×10 фт.',1,10);add('Обрушение',5,6);break
    case 'eldritch-blast':ray(tier,1,10);break
    case 'elemental-weapon':hit('Стихия',1+Math.min(2,Math.floor(up/2)),4);break
    case 'enhance-ability':add('Выносливость медведя · временные хиты',2,6);break
    case 'enlarge-reduce':hit('Изменение урона оружия',1,4);break
    case 'ensnaring-strike':add('Колючки',1+up,6);break
    case 'evards-black-tentacles':add('Дробящий',3,6);break
    case 'false-life':add('Временные хиты',1,4,4+5*up);break
    case 'feeblemind':add('Психический',4,6);break
    case 'finger-of-death':add('Некротический',7,8,30);break
    case 'fire-bolt':hit('Огонь',tier,10);break
    case 'fire-shield':add('Огонь или холод',2,8);break
    case 'fire-storm':add('Огонь',7,10);break
    case 'fireball':add('Огонь',8+up,6);break
    case 'flame-blade':hit('Огонь',3+Math.floor(up/2),6);break
    case 'flame-strike':
      add('Огонь',4,6);add('Излучение',4,6)
      if(up)add('Дополнительно к одному виду',up,6)
      break
    case 'flaming-sphere':add('Огонь',2+up,6);break
    case 'forbiddance':add('Излучение или некротический',5,10);break
    case 'geas':add('Психический',5,10);break
    case 'glyph-of-warding':add('Взрыв',5+up,8);break
    case 'guidance':add('Бонус к проверке',1,4);break
    case 'guiding-bolt':hit('Излучение',4+up,6);break
    case 'hail-of-thorns':add('Колючки',Math.min(6,1+up),10);break
    case 'harm':add('Некротический',14,6);break
    case 'healing-word':add('Лечение',1+up,4,mod);break
    case 'heat-metal':add('Огонь',2+up,8);break
    case 'hellish-rebuke':add('Огонь',2+up,10);break
    case 'heroes-feast':add('Прибавка к максимуму хитов',2,10);break
    case 'hex':hit('Некротический',1,6);break
    case 'hunger-of-hadar':add('Холод в начале хода',2,6);add('Кислота в конце хода',2,6);break
    case 'hunters-mark':hit('Дополнительный урон оружия',1,6);break
    case 'ice-storm':add('Дробящий',2+up,8);add('Холод',4,6);break
    case 'incendiary-cloud':add('Огонь',10,8);break
    case 'inflict-wounds':hit('Некротический',3+up,10);break
    case 'insect-plague':add('Колющий',4+up,10);break
    case 'lightning-arrow':hit('Стрела',4+up,8);add('Разряд вокруг',2+up,8);break
    case 'lightning-bolt':add('Молния',8+up,6);break
    case 'magic-missile':add('Один дротик из '+(3+up),1,4,1);break
    case 'mass-cure-wounds':add('Лечение',3+up,8,mod);break
    case 'mass-healing-word':add('Лечение',1+up,4,mod);break
    case 'meld-into-stone':add('Частичное разрушение камня',6,6);break
    case 'melfs-acid-arrow':hit('Попадание',4+up,4);add('В конце хода',2+up,4);break
    case 'meteor-swarm':add('Огонь',20,6);add('Дробящий',20,6);break
    case 'mirror-image':add('Попадание по копии',1,20);break
    case 'moonbeam':add('Излучение',2+up,10);break
    case 'mordenkainens-faithful-hound':
      hit('Укус',4,8)
      add('Атака пса',1,20,mod+2+Math.floor((characterLevel-1)/4));break
    case 'mordenkainens-sword':hit('Силовое поле',3,10);break
    case 'otilukes-freezing-sphere':add('Холод',10+up,6);break
    case 'phantasmal-force':add('Психический',1,6);break
    case 'phantasmal-killer':add('Психический',4+up,10);break
    case 'poison-spray':add('Яд',tier,12);break
    case 'prayer-of-healing':add('Лечение',2+up,8,mod);break
    case 'prismatic-spray':case 'prismatic-wall':{
      const spray=spell.id==='prismatic-spray'
      if(spray)add('Цвет луча',1,8)
      const types=['Огонь','Кислота','Молния','Яд','Холод']
      types.forEach((type,i)=>add((spray?'Урон луча ':'Урон слоя ')+(i+1)+' · '+type,10,6))
      break
    }
    case 'produce-flame':hit('Огонь',tier,8);break
    case 'ray-of-frost':hit('Холод',tier,8);break
    case 'ray-of-sickness':hit('Яд',2+up,8);break
    case 'regenerate':add('Начальное лечение',4,8,15);break
    case 'reincarnate':add('Новая раса',1,100);break
    case 'resistance':add('Бонус к спасброску',1,4);break
    case 'sacred-flame':add('Излучение',tier,8);break
    case 'scorching-ray':ray(3+up,2,6);break
    case 'searing-smite':hit('Попадание',1+up,6);add('Горение',1,6);break
    case 'shatter':add('Звук',3+up,8);break
    case 'shillelagh':hit('Оружие с магической характеристикой',1,8,mod);break
    case 'shocking-grasp':hit('Молния',tier,8);break
    case 'sleep':add('Запас хитов',5+2*up,8);break
    case 'slow':add('Задержка заклинания · 11+',1,20);break
    case 'spike-growth':add('Колючки за 5 футов',2,4);break
    case 'spirit-guardians':add('Излучение или некротический',3+up,8);break
    case 'spiritual-weapon':hit('Силовое поле',1+Math.floor(up/2),8,mod);break
    case 'staggering-smite':hit('Психический',4,6);break
    case 'storm-of-vengeance':
      add('Звук',2,6);add('Кислота',1,6);add('Молния',10,6);add('Град',2,6);add('Холод',1,6);break
    case 'sunbeam':add('Излучение',6,8);break
    case 'sunburst':add('Излучение',12,6);break
    case 'symbol':add('Смерть · некротический',10,10);break
    case 'telekinesis':add('Проверка заклинательной характеристики против Силы',1,20,mod);break
    case 'teleport':
      add('Место прибытия',1,100);add('Отклонение · бросьте дважды и перемножьте',1,10)
      add('Направление',1,8);add('Неудача',3,10);break
    case 'thorn-whip':hit('Колющий',tier,6);break
    case 'thunderous-smite':hit('Звук',2,6);break
    case 'thunderwave':add('Звук',2+up,8);break
    case 'time-stop':add('Число ходов',1,4,1);break
    case 'tsunami':
      add('Первая волна',6,10)
      for(let n=5;n>=1;n--)add('Движение волны · '+(6-n),n,10)
      break
    case 'vampiric-touch':hit('Некротический',3+up,6);break
    case 'vicious-mockery':add('Психический',tier,4);break
    case 'wall-of-fire':add('Огонь',5+up,8);break
    case 'wall-of-ice':add('При появлении',10+2*up,6);add('Холодный воздух',5+up,6);break
    case 'wall-of-thorns':add('Колющий или рубящий',7+up,8);break
    case 'web':add('Горящая паутина',2,4);break
    case 'weird':add('Психический',4,10);break
    case 'wind-wall':add('Дробящий',3,8);break
    case 'wish':add('Некротический за уровень заклинания',1,10);add('Восстановление Силы · дни',2,4);chance();break
    case 'witch-bolt':hit('Попадание',1+up,12);add('Следующий ход',1,12);break
    case 'wrathful-smite':hit('Психический',1,6);break
  }
  return rows
}
