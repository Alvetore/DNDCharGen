import {spells} from './catalog.js'

// Only choices that the wielder actually casts. Related links can also point
// to counters, curses, random outcomes or the effects of another creature.
const byName=new Map(spells.map(s=>[s.en,s]))
const tables=new Map()

// Row = spell, charges, optional casting level, optional note, fixed choices.
// A cast may cost a charge and also have a separate daily limit (Luck Blade).
// Without a group each spell on the item gets its own use.
function grant(en,dc,rows,{attack=null,pool='charges',note='',reset}={}){
  const choices=tables.get(en)||[]
  for(const [name,cost,level,condition,choicesForSpell] of rows){
    const spell=byName.get(name)
    if(spell)choices.push({spell,level:level??spell.level,cost,dc,attack,note:[note,condition].filter(Boolean).join(' '),
      pool,...(reset?{reset}:{}),...choicesForSpell})
  }
  tables.set(en,choices)
}
const scaled=(name,base,count)=>Array.from({length:count},(_,i)=>[name,i+1,base+i])
const dawn={reset:'dawn'}
const selfOnly={selfOnly:true}

// Dungeon Master's Guide (2024)
grant('Chime of Opening',null,[['Knock',1]],{note:'Действием Магия ударьте по колокольчику. Вместо стука слышен звон в пределах 300 футов. После десятого применения колокольчик треснет.'})
grant('Cube of Force',17,[
  ['Mage Armor',1],['Shield',1],['Leomund’s Tiny Hut',3],['Mordenkainen’s Private Sanctum',4],
  ['Otiluke’s Resilient Sphere',4],['Wall of Force',5]
],{note:'Нажмите соответствующую грань куба.'})
grant('Cubic Gate',null,[
  ['Gate',1,9,'Нажмите грань нужного плана один раз.'],
  ['Plane Shift',1,7,'Дважды нажмите грань нужного плана.']
],{note:'Действие Магия.'})
grant('Demonomicon of Iggwilv',20,[
  ['Tasha’s Hideous Laughter',0],['Magic Circle',1,3,'Если круг только против Исчадий, используйте 9-й круг.'],
  ['Magic Circle',1,9,'Только против Исчадий. Их спасброски с Помехой.'],
  ['Planar Binding',2,5,'Для Исчадия используйте 9-й круг.'],
  ['Planar Binding',2,9,'Только для Исчадия. Его спасбросок с Помехой.'],
  ['Magic Jar',3],['Planar Ally',3],['Plane Shift',3,7,'Только в Бездну.'],['Summon Fiend',3]
],{note:'Действие Магия. Держите книгу в руках.'})
grant('Eye and Hand of Vecna',18,[
  ['Crown of Madness',1],['Clairvoyance',2],['Disintegrate',4],['Eyebite',4],['Dominate Monster',5]
],{note:'Нужна настройка на Глаз. После каждого заклинания есть риск 5 %, что Векна поглотит вашу душу и заберёт тело.'})
grant('Eye and Hand of Vecna',18,[
  ['Sleep',1],['Slow',2],['Teleport',3],['Finger of Death',5]
],{pool:'handCharges',note:'Нужна настройка на Руку. После каждого заклинания Рука применяет к вам «Внушение» со Сл 18, требуя злого поступка.'})
grant('Eyes of Charming',13,scaled('Charm Person',1,3))
grant('Hag Eye',null,[['Darkvision',1,2,'Только на себя.',selfOnly],['See Invisibility',1]])
grant('Helm of Teleportation',null,[['Teleport',1]])
grant('Luck Blade',null,[['Wish',1]],{...dawn,note:'Держите клинок в руке. Одно применение до следующего рассвета.'})
grant('Medallion of Thoughts',13,[['Detect Thoughts',1]])
const control={note:'Требуется контроль над Оком.'}
grant('Orb of Dragonkind',null,[['Detect Magic',0],['Daylight',1],['Death Ward',2],['Cure Wounds',4,9]],control)
grant('Orb of Dragonkind',18,[['Scrying',3]],control)
grant('Ring of Animal Influence',13,[
  ['Animal Friendship',1],['Speak with Animals',1],['Fear',1,3,'Действует только на Зверей.']
])
// The generic entry has no chosen plane and must not unlock all four lists.
grant('Ring of Elemental Command (air)',18,[
  ['Feather Fall',0],['Wind Wall',1],['Gust of Wind',2],['Chain Lightning',3]
])
grant('Ring of Elemental Command (earth)',18,[
  ['Stone Shape',2],['Stoneskin',3],['Wall of Stone',3],['Earthquake',5]
])
grant('Ring of Elemental Command (fire)',18,[
  ['Burning Hands',1],['Fireball',2],['Wall of Fire',3],['Fire Storm',4]
])
grant('Ring of Elemental Command (water)',18,[
  ['Create or Destroy Water',1],['Ice Storm',2],['Water Walk',2],['Wall of Ice',3],['Tsunami',5]
])
grant('Ring of Shooting Stars',null,[['Dancing Lights',0],['Light',0],['Faerie Fire',1]])
grant('Ring of Three Wishes',null,[['Wish',1]],{note:'После последнего желания кольцо теряет магию.'})
grant('Robe of Stars',null,[['Magic Missile',1,5,'Действием Магия снимите одну звезду с мантии.']])
grant('Rod of Resurrection',null,[['Heal',1],['Resurrection',5]])
grant('Spirit Board',null,[['Augury',1],['Commune',3]],{note:'Касайтесь планшетки на стороне с буквами в течение 1 минуты.'})
grant('Staff of Charming',null,[['Charm Person',1],['Command',1],['Comprehend Languages',1]])
grant('Staff of Fire',null,[['Burning Hands',1],['Fireball',3],['Wall of Fire',4]])
grant('Staff of Frost',null,[['Fog Cloud',1],['Ice Storm',4],['Wall of Ice',4],['Cone of Cold',5]])
grant('Staff of Healing',null,[
  ...scaled('Cure Wounds',1,4),['Lesser Restoration',2],['Mass Cure Wounds',5]
])
grant('Staff of Power',null,[
  ['Magic Missile',1],['Ray of Enfeeblement',1],['Levitate',2],['Cone of Cold',5],
  ['Fireball',5,5],['Hold Monster',5],['Lightning Bolt',5,5],['Wall of Force',5],['Globe of Invulnerability',6]
])
grant('Staff of Swarming Insects',null,[['Giant Insect',4],['Insect Plague',5]])
grant('Staff of the Magi',null,[
  ['Arcane Lock',0],['Detect Magic',0],['Enlarge/Reduce',0],['Light',0],['Mage Hand',0],
  ['Protection from Evil and Good',0],['Flaming Sphere',2],['Invisibility',2],['Knock',2],['Web',2],
  ['Dispel Magic',3],['Ice Storm',4],['Wall of Fire',4],['Passwall',5],['Telekinesis',5],
  ['Conjure Elemental',7],['Fireball',7,7],['Lightning Bolt',7,7],['Plane Shift',7]
])
grant('Staff of the Woodlands',null,[
  ['Animal Friendship',1],['Speak with Animals',1],['Barkskin',2],['Locate Animals or Plants',2],
  ['Pass without Trace',2],['Speak with Plants',3],['Awaken',5],['Wall of Thorns',6]
])
for(const [en,dc] of [['Trident of Fish Command',15],['Wave',20]]){
  grant(en,dc,[['Dominate Beast',1]],{note:'Целью должен быть Зверь со скоростью плавания.'})
}
grant('Wand of Binding',17,[['Hold Person',2],['Hold Monster',5]])
grant('Wand of Fear',15,[['Command',1,1,'Только «Беги» или «Падай».'],['Fear',3,3,'Конус длиной 60 футов.']])
grant('Wand of Fireballs',15,scaled('Fireball',3,3))
grant('Wand of Lightning Bolts',15,scaled('Lightning Bolt',3,3))
grant('Wand of Magic Detection',null,[['Detect Magic',1]])
grant('Wand of Magic Missiles',null,scaled('Magic Missile',1,3))
grant('Wand of Orcus',18,[
  ['Animate Dead',1],['Speak with Dead',1],['Blight',2],['Circle of Death',3],['Finger of Death',3],['Power Word Kill',4]
],{note:'Указана обычная цена. Оркус и благословлённые им последователи тратят на 2 заряда меньше, минимум 0. Скидку учтите вручную.'})
grant('Wand of Polymorph',15,[['Polymorph',1]])
grant('Wand of Web',13,[['Web',1]])

// Spells that don't use an item's charge pool. A limit on a different property
// (e.g. the aura of a Rod of Alertness) does not limit its spells.
grant('Book of Vile Darkness',18,[
  ['Animate Dead',0],['Circle of Death',0],['Dominate Monster',0],['Finger of Death',0]
],{...dawn,note:'Сначала потратьте 80 часов на чтение и изучение книги.'})
grant('Boots of Levitation',null,[['Levitate',0,2,'Только на себя.',selfOnly]])
grant('Cape of the Mountebank',null,[['Dimension Door',0]],{...dawn,
  note:'Действие Магия. Дым слабо заслоняет место отправления до конца вашего следующего хода.'})
grant('Circlet of Blasting',null,[['Scorching Ray',0]],{...dawn,attack:5})
grant('Cloak of Arachnida',13,[['Web',0,2,'Площадь паутины вдвое больше обычной.']],dawn)
grant('Cloak of the Bat',null,[['Polymorph',0,4,
  'Только на себя в тусклом свете или темноте. Примите облик летучей мыши, сохраняя Интеллект, Мудрость и Харизму.',selfOnly]],dawn)
// Casting through a sensor has special concentration rules. Leave the secondary
// effects to the player rather than interrupting the Scrying that enables them.
for(const [en,extra] of [
  ['Crystal Ball',''],
  ['Crystal Ball of Mind Reading','Чтение мыслей через сенсор отыграйте отдельно.'],
  ['Crystal Ball of Telepathy','Телепатию и «Внушение» через сенсор отыграйте отдельно.'],
  ['Crystal Ball of True Seeing','Истинное зрение в радиусе 120 футов от сенсора.'],
  ['Crystal Ball of Ominous Portent','']
])grant(en,17,[['Scrying',0,5,extra]],{note:'Касайтесь шара.'})
grant('Crystal Ball of Ominous Portent',17,[['Hex',0]],{note:'Касайтесь шара.'})
grant('Figurine of Wondrous Power (silver raven)',null,[['Animal Messenger',0]],{
  note:'Только на ожившего ворона. Он сохраняет облик до 12 часов, затем статуэтке нужны 2 дня на восстановление.'})
grant('Hat of Disguise',null,[['Disguise Self',0,1,'Если снять шапку, заклинание окончится.']])
grant('Helm of Comprehending Languages',null,[['Comprehend Languages',0]])
grant('Helm of Telepathy',13,[['Detect Thoughts',0],['Suggestion',0]],dawn)
grant('Ring of Jumping',null,[['Jump',0,1,'Только на себя.',selfOnly]])
grant('Ring of Telekinesis',null,[['Telekinesis',0]])
grant('Ring of Water Walking',null,[['Water Walk',0,3,'Только на себя.',selfOnly]])
grant('Rod of Alertness',null,[
  ['Detect Evil and Good',0],['Detect Magic',0],['Detect Poison and Disease',0],['See Invisibility',0]
],{note:'Держите жезл в руке.'})
grant('Sending Stones',null,[['Sending',0]],{...dawn,
  note:'Коснитесь одного камня. Целью должен быть носитель второго. Одна отправка на пару камней.'})
grant('Sword of Kas',18,[['Call Lightning',0],['Divine Word',0],['Finger of Death',0]],dawn)
grant('Sylvan Talon',null,[['Message',0,0,'Действие Магия.']],dawn)
grant('Wave',null,[['Globe of Invulnerability',0,9,'Держите Волну в руке.']],dawn)
grant('Whelm',null,[['Detect Evil and Good',0],['Locate Object',0]],{...dawn,
  note:'Настроиться может дварф или существо, настроенное на Пояс дварфов.'})

// Every instrument has four common spells plus its own repertoire. The
// umbrella article is not an eighth instrument with all seven repertoires.
for(const [en,extra] of [
  ['Anstruth harp',[['Cure Wounds',0,5],['Ice Storm',0],['Wall of Thorns',0]]],
  ['Canaith mandolin',[['Cure Wounds',0,3],['Dispel Magic',0],
    ['Protection from Energy',0,3,'Только от Электричества.',{overrideChoice:'Электричество'}]]],
  ['Cli lyre',[['Stone Shape',0],['Wall of Fire',0],['Wind Wall',0]]],
  ['Doss lute',[['Animal Friendship',0],['Protection from Energy',0,3,'Только от Огня.',{overrideChoice:'Огонь'}],
    ['Protection from Poison',0]]],
  ['Fochlucan bandore',[['Entangle',0],['Faerie Fire',0],['Shillelagh',0],['Speak with Animals',0]]],
  ['Mac-Fuirmidh cittern',[['Barkskin',0],['Cure Wounds',0],['Fog Cloud',0]]],
  ['Ollamh harp',[['Confusion',0],['Control Weather',0],['Fire Storm',0]]]
])grant(en,null,[
  ['Fly',0],['Invisibility',0],['Levitate',0],['Protection from Evil and Good',0],...extra
],{...dawn,note:'Сыграйте на инструменте.'})

// Forgotten Realms, Arcana Unleashed and Deadfall
grant('Arcane Chatelaine',null,[['Arcane Lock',1]],{note:'Действием Магия коснитесь закрытого входа или контейнера одним из ключей. Ключ исчезнет, а с последним ключом исчезнет и шатлен.'})
grant('Calimemnon Crystal',18,[
  ['Create or Destroy Water',0],['Enlarge/Reduce',0],['Invisibility',0,2,'Только на себя.',selfOnly],['Major Image',0]
])
grant('Crown of Horns',18,[['Power Word Kill',0]],{...dawn,
  note:'Убитый Гуманоид станет послушным вам Призраком в начале вашего следующего хода.'})
grant('Golden Harper Pin',null,[['Nondetection',0,3,
  'Только на себя. Действует до отмены, снятия броши или прекращения настройки.',selfOnly]])
grant("Arcanist's Bestiary",15,[['Charm Monster',0]],{...dawn,
  note:'Держите книгу в руках. Все существа, кроме Гуманоидов, совершают спасбросок с Помехой.'})
grant('Dissuader',15,[['Calm Emotions',0]],dawn)
grant('Grave Reaper',17,[['Spirit Lantern',0,5,'Фонарь вмещает до пяти частиц души.']],dawn)
grant('Necklace of the Beastly Familiar',null,[['Find Familiar',0]],dawn)
grant("Masquerader's Brooch",null,[['Alter Self',0,2,
  'Действие Магия · только «Изменение внешности» на 1 час без концентрации.',{selfOnly:true,itemVariant:'appearance'}]])
grant("Spell Duelist's Trophy",null,[['Mage Hand',0]])
grant("Spell Duelist's Trophy",null,[['Dispel Magic',0]],{...dawn,
  note:'Только по существу, по которому вы попали рукопашной атакой заклинанием, в рамках той же атаки.'})
grant("Traveler's Pearl",null,[['Teleport',0]],{...dawn,note:'Держите жемчужину и произнесите командное слово.'})
grant('Ring of Candor',13,[['Zone of Truth',0]],dawn)
grant('Orb of Damara',18,[
  ['Disguise Self',0],['Hold Person',1],['See Invisibility',1],['Fire Shield',2],['Summon Dragon',4,9]
],{attack:10})
grant('Bellows of Strangulation',17,[['Cloudkill',5]],{note:'Действием Магия произнесите третье командное слово.'})
grant('Diamond Staff',null,[
  ['Detect Magic',0],['Light',0],['Tongues',0,3,'Только на себя.',selfOnly],['Identify',1],
  ['Knock',2],['True Seeing',3],['Legend Lore',5],['Maze',8]
])
grant("Martialist's Quarterstaff",13,[['Searing Smite',2]])
grant("Queen Ehlissa's Marvelous Nightingale",18,[
  ['Detect Evil and Good',0],['Speak with Animals',0],['Calm Emotions',1],['Slow',2],
  ['Compulsion',3],['Greater Restoration',4],['Delayed Blast Fireball',6],['Prismatic Spray',6]
],{note:'Бонусное действие, пока соловей поёт в пределах 60 футов от вас.'})
const lost={note:'После траты заряда бросьте к20. На 1 в пределах 30 футов появятся 1к4 враждебных Минотавров Бафомета.'}
grant('Staff of the Lost',18,[['Maze',1]],lost)
grant('Staff of the Lost',null,[['Teleport',1]],lost)
grant('Wand of Freshness',null,[['Purify Food and Drink',1]])
grant('Wand of Slumber',15,[['Sleep',1]])
grant('Wand of Slumber',null,[['Catnap',3]])
grant('Spirit-Binding Censer',18,[['Bless',1],['Dispel Magic',3],['Remove Curse',3],['Banishment',4],['Circle of Power',5]])
grant('Thayan Sword',15,[['Wrathful Smite',1],['Thunderous Smite',1],['Searing Smite',1]])
grant('Wand of Enthralling',15,[['Enthrall',1]])

// World of Warcraft
grant('Defias Leather',null,[['Meld into Stone',0]],dawn)
grant('Doomhammer',null,[['Wind Walk',0]],dawn)
grant('Sulfuras, Hand of Ragnaros',18,[['Incendiary Cloud',0]],{...dawn,
  note:'Действие Магия. Держите оружие в руке и выберите эффект «Дым и пепел».'})
grant('Helm of Domination',18,[
  ['Animate Dead',1],['Speak with Dead',1],['Clairvoyance',2],['Dream',4],['Telepathy',5],['Word of Recall',5]
])
grant('Life-Staff of the Web Lair',18,[['Web',1]])
grant('Rod of the Sleepwalker',17,[['Dominate Monster',0,8,
  'Концентрация до 8 часов. Существа, которым не нужен сон или у которых есть иммунитет к Истощению, автоматически преуспевают в спасброске. После окончания эффекта цель не помнит произошедшего.',
  {itemVariant:'sleepwalker'}]],dawn)

export function itemSpells(entry){
  return entry?.magicItem&&tables.get(entry.en)||[]
}
