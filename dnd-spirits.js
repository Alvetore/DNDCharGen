import {spells} from './catalog.js'
import {formula} from './dnd-dice.js'

// Base hit points refer to the lowest slot. AC and damage bonuses exclude
// the spell level. A form overrides just the statistics that change.
const pack='Тактика стаи · преимущество на атаку, если рядом с целью в 5 фт. есть дееспособный союзник.'
const fluid='Проходит в щели от 1 дюйма.'
const siege='Двойной урон предметам и постройкам.'
const telepathy='Телепатия в пределах 1 мили только с призывателем'
const steedHeal=['Лечение касанием',2,8,true]
const cards=[
  {id:'23144-undead-spirit',spell:'Summon Undead',name:'Дух нежити',en:'Undead Spirit',type:'Нежить',size:'Средний',
    scores:[12,16,15,4,10,9],hp:30,immune:['Некротический','Яд'],conditions:'Испуг, истощение, паралич, отравление',
    forms:[
      {label:'Гнилостный',hit:[1,6,3,'Коготь · рубящий'],note:'В начале хода в 5 фт. все, кроме призывателя, проходят спасбросок Тел от отравления до начала своего следующего хода. Коготь парализует отравленную цель до конца её следующего хода.'},
      {label:'Скелетный',hp:20,hit:[2,4,3,'Снаряд 150 фт. · некротический']},
      {label:'Призрачный',move:'полёт 40 фт. (парит)',hit:[1,8,3,'Касание · некротический'],note:'Испуг до конца следующего хода цели. Проходит сквозь существ и предметы как по труднопроходимой местности. Из предмета в конце хода вытесняется с силовым уроном за каждые 5 фт.',rolls:[['Вытеснение',1,10]]}
    ]},
  {id:'23384-construct-spirit',spell:'Summon Construct',name:'Дух конструкта',en:'Construct Spirit',type:'Конструкт',size:'Средний',
    scores:[18,10,18,14,11,5],ac:13,hp:40,growth:15,resist:['Яд'],conditions:'Очарование, истощение, испуг, паралич, отравление',
    hit:[1,8,4,'Удар · дробящий'],forms:[
      {label:'Глина',note:'Реакцией на урон ударяет обидчика или движется к нему на половину скорости без провоцированных атак.'},
      {label:'Камень',note:'В начале хода видимого существа в 10 фт. можно потребовать спасбросок Мдр. При провале до начала его следующего хода скорость вдвое меньше, провоцированные атаки недоступны.'},
      {label:'Металл',note:'Огненный урон при попадании по духу в ближнем бою или в начале хода в захвате с ним.',rolls:[['Раскалённое тело',1,10]]}
    ]},
  {id:'20934-bestial-spirit',spell:'Summon Beast',name:'Дух зверя',en:'Bestial Spirit',type:'Зверь',size:'Малый',
    scores:[18,11,16,4,14,5],hp:30,growth:5,hit:[1,8,4,'Раздирание · колющий'],forms:[
      {label:'Земля',move:'лазание 30 фт.',note:pack},
      {label:'Вода',move:'плавание 30 фт.',note:pack+' Дышит только под водой.'},
      {label:'Воздух',hp:20,move:'полёт 60 фт.',note:'Вылетает из досягаемости без провоцированных атак.'}
    ]},
  {id:'20936-fey-spirit',spell:'Summon Fey',language:'Сильван',name:'Дух феи',en:'Fey Spirit',type:'Фея',size:'Малый',
    scores:[13,16,14,14,11,16],ac:12,hp:30,move:'полёт 30 фт.',conditions:'Очарование',hit:[2,6,3,'Клинок · силовой'],
    note:'Бонусное действие · телепортация на 30 фт. с эффектом настроения.',forms:[
      {label:'Сердитое',note:'Преимущество на следующую атаку в этот ход.'},
      {label:'Довольное',note:'Видимая цель в 10 фт. делает спасбросок Мдр от очарования духом и вами на минуту или до получения урона.'},
      {label:'Игривое',note:'Куб магической тьмы со стороной 10 фт. в пределах 5 фт. до конца следующего хода духа.'}
    ]},
  {id:'23385-aberration-spirit',spell:'Summon Aberration',language:'Глубинная речь',name:'Дух аберрации',en:'Aberrant Spirit',type:'Аберрация',size:'Средний',
    scores:[16,10,15,16,10,6],hp:40,immune:['Психический'],forms:[
      {label:'Свежеватель разума',hit:[1,8,3,'Удар · психический'],note:'В начале хода дееспособного духа все в 5 фт., кроме вас, совершают спасбросок Мдр от психического урона.',rolls:[['Аура шёпота',2,6]]},
      {label:'Созерцатель',move:'полёт 30 фт. (парит)',hit:[1,8,3,'Луч 150 фт. · психический']},
      {label:'Слаад',hit:[1,10,3,'Коготь · рубящий'],note:'Цель не лечится до начала следующего хода духа. В начале своего хода дух с 1 хитом или больше восстанавливает 5 хитов.'}
    ]},
  {id:'20935-elemental-spirit',spell:'Summon Elemental',language:'Первичный',name:'Дух стихии',en:'Elemental Spirit',type:'Элементаль',size:'Средний',
    scores:[18,15,17,4,10,16],hp:50,walk:40,immune:['Яд'],conditions:'Истощение, паралич, окаменение, отравление',forms:[
      {label:'Земля',move:'копание 40 фт.',resist:['Колющий','Рубящий'],hit:[1,10,4,'Удар · дробящий']},
      {label:'Вода',move:'плавание 40 фт.',resist:['Кислота'],hit:[1,10,4,'Удар · холод'],note:fluid},
      {label:'Огонь',immune:['Огонь'],hit:[1,10,4,'Удар · огонь'],note:fluid},
      {label:'Воздух',move:'полёт 40 фт. (парит)',resist:['Звук','Электричество'],hit:[1,10,4,'Удар · электричество'],note:fluid}
    ]},
  {id:'22744-giant-insect',spell:'Giant Insect',name:'Гигантское насекомое',en:'Giant Insect',type:'Зверь',size:'Большой',
    scores:[17,13,15,4,14,3],hp:30,walk:40,move:'лазание 40 фт.',note:'Лазает по потолку без проверки. К уколу добавляется урон ядом.',
    hit:[1,6,3,'Укол 10 фт. · колющий'],rolls:[['Яд',1,4]],forms:[
      {label:'Оса',move:'полёт 40 фт.'},
      {label:'Многоножка',note:'Бонусное действие · плевок в видимую цель в 10 фт., спасбросок Тел от отравления до начала следующего хода насекомого.'},
      {label:'Паук',note:'Альтернативная атака паутиной в 60 фт. снижает скорость до 0 до начала следующего хода насекомого.',rolls:[['Паутина · дробящий',1,10,true,3]]}
    ]},
  {id:'23576-draconic-spirit',spell:'Summon Dragon',language:'Драконий',name:'Дух дракона',en:'Draconic Spirit',type:'Дракон',size:'Большой',
    scores:[19,14,17,10,14,14],ac:14,hp:50,move:'полёт 60 фт., плавание 30 фт.',senses:'Слепое зрение 30 фт., тёмное зрение 60 фт.',
    resist:['Кислота','Огонь','Холод','Электричество','Яд'],conditions:'Очарование, испуг, отравление',hit:[1,6,4,'Раздирание 10 фт. · колющий'],
    note:'Выберите одно сопротивление для себя и тип урона выдоха из списка сопротивлений. В составе мультиатаки добавьте выдох конусом 30 фт. При успехе спасброска Лов урон вдвое меньше.',
    rolls:[['Выдох',2,6]],forms:[{label:'Дракон'}]},
  {id:'23584-celestial-spirit',spell:'Summon Celestial',language:'Небесный',name:'Дух небожителя',en:'Celestial Spirit',type:'Небожитель',size:'Большой',
    scores:[16,14,16,10,14,16],hp:40,move:'полёт 40 фт.',resist:['Излучение'],conditions:'Очарование, испуг',
    note:'Раз в день лечит другое существо касанием.',rolls:[steedHeal],forms:[
      {label:'Мститель',hit:[2,6,2,'Лук 600 фт. · излучение']},
      {label:'Защитник',armor:2,hit:[1,10,3,'Булава · излучение'],note:'При попадании может дать временные хиты себе или видимому существу в 10 фт. от цели.',rolls:[['Временные хиты',1,10]]}
    ]},
  {id:'23586-fiendish-spirit',spell:'Summon Fiend',languages:'Бездны, Инфернальный, телепатия 60 фт.',name:'Дух исчадия',en:'Fiendish Spirit',type:'Исчадие',size:'Большой',
    scores:[13,16,15,10,10,16],ac:12,hp:50,growth:15,walk:40,resist:['Огонь'],immune:['Яд'],conditions:'Отравление',
    note:'Преимущество на спасброски против магии.',forms:[
      {label:'Демон',move:'лазание 40 фт.',hit:[1,12,3,'Укус · некротический'],note:'Взрывается при 0 хитов или по окончании заклинания. В 10 фт. спасбросок Лов от огня.',rolls:[['Взрыв',2,10,true]]},
      {label:'Дьявол',hp:40,move:'полёт 60 фт.',hit:[2,6,3,'Удар 5 или 150 фт. · огонь'],note:'Видит в магической тьме.'},
      {label:'Юголот',hp:60,hit:[1,8,3,'Когти · рубящий'],note:'После атаки может телепортироваться на 30 фт. даже при промахе.'}
    ]},
  {id:'23864-animated-object',spell:'Animate Objects',name:'Оживлённый объект',en:'Animated Object',type:'Конструкт',size:'По объекту',
    scores:[16,10,10,3,3,1],fixedAC:15,growth:0,single:true,senses:'Слепое зрение 30 фт.',
    note:'Объекты занимают соответственно 1, 2 или 3 места из лимита, равного модификатору заклинательной характеристики.',forms:[
      {label:'Средний или меньше',hp:10,hit:[1,4,3,'Удар · силовой']},
      {label:'Большой',hp:20,hit:[2,6,3,'Удар · силовой'],addMod:true},
      {label:'Огромный',hp:40,hit:[2,12,3,'Удар · силовой'],addMod:true}
    ]},
  {id:'20906-otherwordly-steed',spell:'Find Steed',languages:telepathy,name:'Потусторонний скакун',en:'Otherworldly Steed',type:'Небожитель, Фея или Исчадие',size:'Большой',
    scores:[18,12,14,6,12,8],ac:10,hp:25,walk:60,single:true,senses:'Обычное зрение',
    note:'С 4-го уровня летает на 60 фт. В 5 фт. от вас получает столько же лечения от заклинаний 1-го уровня и выше, сколько и вы. Бонусное действие формы доступно раз за долгий отдых.',forms:[
      {label:'Небожитель',hit:[1,8,0,'Удар · излучение'],note:'Лечение в 5 фт.',rolls:[steedHeal]},
      {label:'Фея',hit:[1,8,0,'Удар · психический'],note:'Телепортация с наездником на 60 фт.'},
      {label:'Исчадие',hit:[1,8,0,'Удар · некротический'],note:'Видимая цель в 60 фт. делает спасбросок Мдр от испуга до конца вашего следующего хода.'}
    ]},
  {id:'27366-homunculus-servant',spell:'Homunculus Servant',languages:telepathy,name:'Слуга-гомункул',en:'Homunculus Servant',type:'Конструкт',size:'Крошечный',
    scores:[4,15,12,10,10,7],fixedAC:13,hp:15,growth:5,walk:20,move:'полёт 30 фт.',single:true,immune:['Яд'],conditions:'Истощение, отравление',
    note:'Добавляет уровень заклинания к проверкам и спасброскам. Увёртливость при спасброске Лов на половину урона. В 120 фт. реакцией передаёт ваше заклинание касанием.',
    forms:[{label:'Гомункул',hit:[1,6,0,'Удар 5 или 30 фт. · силовой']}]},
  {id:'35669-plant-spirit',spell:'Summon Plant',name:'Дух растения',en:'Plant Spirit',type:'Растение',size:'Большой',
    scores:[17,13,14,10,13,10],hp:50,walk:40,senses:'Обычное зрение',note:'Скрытность +4. Бонусным действием совершает Рывок или Отход.',
    hit:[1,10,3,'Удар · дробящий'],forms:[
      {label:'Дерево',armor:2,weak:['Огонь'],note:siege},
      {label:'Лоза',move:'лазание 40 фт.',weak:['Рубящий']},
      {label:'Гриб',weak:['Рубящий'],hit:[1,4,0,'Брызги 5 или 30 фт. · яд'],note:'Отравляет до конца следующего хода цели. Уже отравленная цель вместо этого получает дополнительный урон.',rolls:[['Дополнительный яд',3,4]]}
    ]},
  {id:'35665-dinosaur-spirit',spell:'Summon Dinosaur',name:'Дух динозавра',en:'Dinosaur Spirit',type:'Зверь',size:'Огромный',
    scores:[21,11,15,4,12,9],hp:60,walk:40,senses:'Обычное зрение',note:'К спасброскам Сил и Тел добавляет половину уровня заклинания с округлением вниз.',forms:[
      {label:'Анкилозавр',armor:2,hit:[1,10,5,'Удар 10 фт. · дробящий'],note:siege},
      {label:'Трицератопс',hit:[1,10,5,'Бодание · колющий'],note:'После разбега по прямой от 20 фт. дополнительные урон и опрокидывание цели Огромного размера или меньше.',rolls:[['Разбег',1,10]]},
      {label:'Тираннозавр',hit:[2,10,5,'Укус 10 фт. · колющий'],note:'Цель Большого размера или меньше схвачена и опутана. Сл освобождения равна Сл заклинаний.'}
    ]},
  {id:'35656-battle-familiar',spell:'Battle Familiar',name:'Боевой фамильяр',en:'Battle Familiar',type:'Фея',size:'Средний',
    scores:[16,16,12,8,13,10],hp:20,growth:5,walk:40,move:'плавание 30 фт.',conditions:'Испуг, очарование',senses:'Обычное зрение',
    note:'Исчадие, Небожитель или Фея. К проверкам и спасброскам добавляет половину уровня заклинания с округлением вниз.',
    hit:[1,8,3,'Раздирание · силовой'],forms:[
      {label:'Могучий',armor:2,hp:30},
      {label:'Скрытный',note:'Вместо одной атаки перемещается на половину скорости без провоцированных атак и может затаиться.'},
      {label:'Летучий',move:'полёт 30 фт. (парит)',note:'Вылетает из досягаемости без провоцированных атак.'}
    ]}
]

export const spirits=new Map(cards.map(c=>{
  const spell=spells.find(s=>s.en===c.spell)
  return [spell.id,{...c,key:'bestiary/'+c.id,base:spell.level,growth:c.growth??10}]
}))

// The Azeroth spell has its own stat block and adds a fourth mount type.
const steed=[...spirits.values()].find(c=>c.spell==='Find Steed')
spirits.set('15529-find-steed',{...steed,wow:true,id:'36770-otherworldly-steed',key:'bestiary/36770-otherworldly-steed',
  type:'Исчадие, Небожитель, Нежить или Фея',forms:[...steed.forms,
    {label:'Нежить',hit:[1,8,0,'Наскок · некротический'],rolls:[['Призрачная поступь · Силовой урон',1,10]],
      note:'Призрачная поступь · скакун и всадник проходят сквозь существ и предметы как через труднопроходимую местность. Если ход заканчивается в объекте, оба получают 1к10 Силового урона.'}]})

export function spiritStats(c,form,level,mod=0){
  const f=c.forms.find(v=>v.label===form)
  if(!f||!Number.isInteger(level)||level<c.base||level>9)return
  const up=level-c.base,animated=c.spell==='Animate Objects',steed=c.spell==='Find Steed'
  const [count,sides,bonus,action]=f.hit||c.hit
  const damage=formula({count:count+(animated?up:0),sides,bonus:bonus+(animated?f.addMod?mod:0:level)})
  const speed=[(c.walk||30)+' фт.',c.move,f.move,steed&&level>=4&&'полёт 60 фт.'].filter(Boolean).join(', ')
  const rolls=[...c.rolls||[],...f.rolls||[]].map(([label,count,sides,scales,base=0])=>({label,count,sides,bonus:base+(scales?level:0)}))
  const resist=[...c.resist||[],...f.resist||[]],immune=[...c.immune||[],...f.immune||[]],weak=f.weak||[]
  const traits=[c.note,f.note,c.conditions&&'Иммунитет к состояниям · '+c.conditions,
    resist.length&&'Сопротивление · '+resist.join(', '),immune.length&&'Иммунитет · '+immune.join(', '),weak.length&&'Уязвимость · '+weak.join(', ')].filter(Boolean)
  const preset={key:c.key,name:c.name+(c.forms.length>1?' · '+f.label:''),type:steed?f.label:c.type,
    hp:(f.hp??c.hp)+up*c.growth,ac:(c.fixedAC??(c.ac||11)+level)+(f.armor||0),speed,damage}
  return {preset,action,traits,rolls,resist,immune,weak,attacks:c.single?1:Math.floor(level/2)}
}

export function spiritArticle(c){
  const stats=c.scores.map(n=>n+' ('+(n>=10?'+':'')+Math.floor((n-10)/2)+')').join('\t')
  const rows=c.forms.map(f=>{
    const {preset:p,action,traits,rolls}=spiritStats(c,f.label,c.base)
    const extras=rolls.map(r=>r.label+' '+formula(r)).join(' · ')
    return [f.label+' · КЗ '+p.ac+' · '+p.hp+' хитов · '+p.speed,action+' '+p.damage+(f.addMod?' + модификатор заклинателя':''),
      extras,...traits.filter(t=>t!==c.note)].filter(Boolean).join('\n')
  })
  const growth=c.spell==='Animate Objects'?'Каждый уровень выше 5-го добавляет одну кость урона размера объекта.':
    'За каждый уровень выше '+c.base+'-го добавьте '+(c.fixedAC?'':'1 к КЗ, ')+c.growth+' к хитам и 1 к урону атаки.'+
    (['Find Steed','Summon Celestial'].includes(c.spell)?' Лечение также растёт на 1 за уровень.':
      c.spell==='Summon Fiend'?' Урон взрыва демона также растёт на 1 за уровень.':'')
  return ['Сил\tЛов\tТел\tИнт\tМдр\tХар',stats,'Для атаки и Сл используйте атаку и Сл заклинаний призывателя. Бонус владения равен вашему.',
    c.single?'Одна атака.':'Мультиатака · половина уровня заклинания с округлением вниз.',growth,c.note,...rows].filter(Boolean).join('\n')
}
