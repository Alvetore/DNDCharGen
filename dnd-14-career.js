import {classes14} from './dnd-14-classes.js'
import {abilities,skills} from './dnd-skills.js'
import {artisanTools14,instruments14,games14,gear14} from './dnd-14-gear.js'
import {arcaneShots14} from './dnd-14-xge-classes.js'
import {scagTotems14} from './dnd-14-setting-classes.js'
import {tceStyles14,tceCastingStyles14,tceStyleNames14,tceManeuvers14,tceMetamagic14,tceInvocations14} from './dnd-14-tce-options.js'
import {tceExtraSpells14} from './dnd-14-tce-spells.js'
import {infusions14,replicas14} from './dnd-14-tce-infusions.js'

const byId=new Map(classes14.map(c=>[c.id,c]))
const requirements={barbarian:[0],bard:[5],fighter:[0,1],wizard:[3],druid:[4],cleric:[4],warlock:[5],monk:[1,4],
  paladin:[0,5],rogue:[1],ranger:[1,4],sorcerer:[5],artificer:[3]}
export function classRequirement14(c,scores){
  const indices=requirements[c.id],either=c.id==='fighter'
  const passed=i=>scores[i]>=13
  if(either?indices.some(passed):indices.every(passed))return ''
  return indices.map(i=>abilities[i]+' 13+').join(either?' или ':' и ')
}

// PHB 2014, chapters 3 and 6. A solitary Spellcasting class uses its own
// table. With several, add levels in each category before rounding down.
// Pact Magic never changes these slots or a class's learnable spell levels.
const slotsByLevel=[
  [],[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],
  [4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],
  [4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],
  [4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]
]
const learned={
  bard:[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22],
  sorcerer:[2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15],
  warlock:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15],
  ranger:[0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11],
  third:[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13]
}
const castingStat={bard:5,cleric:4,druid:4,wizard:3,sorcerer:5,warlock:5,paladin:5,ranger:4,fighter:3,rogue:3,artificer:3}
const cantripBase={bard:2,cleric:3,druid:2,wizard:3,sorcerer:4,warlock:2}
export const fixedSpells={
  alchemist:"Healing Word|Ray of Sickness|Flaming Sphere|Melf's Acid Arrow|Gaseous Form|Mass Healing Word|Blight|Death Ward|Cloudkill|Raise Dead",
  armorer:'Magic Missile|Thunderwave|Mirror Image|Shatter|Hypnotic Pattern|Lightning Bolt|Fire Shield|Greater Invisibility|Passwall|Wall of Force',
  artillerist:'Shield|Thunderwave|Scorching Ray|Shatter|Fireball|Wind Wall|Ice Storm|Wall of Fire|Cone of Cold|Wall of Force',
  'battle-smith':'Heroism|Shield|Branding Smite|Warding Bond|Aura of Vitality|Conjure Barrage|Aura of Purity|Fire Shield|Banishing Smite|Mass Cure Wounds',
  order:'Command|Heroism|Hold Person|Zone of Truth|Mass Healing Word|Slow|Compulsion|Locate Creature|Commune|Dominate Person',
  peace:"Heroism|Sanctuary|Aid|Warding Bond|Beacon of Hope|Sending|Aura of Purity|Otiluke's Resilient Sphere|Greater Restoration|Rary's Telepathic Bond",
  twilight:"Faerie Fire|Sleep|Moonbeam|See Invisibility|Aura of Vitality|Leomund's Tiny Hut|Aura of Life|Greater Invisibility|Circle of Power|Mislead",
  spores:'Blindness/Deafness|Gentle Repose|Animate Dead|Gaseous Form|Blight|Confusion|Cloudkill|Contagion',
  wildfire:'Burning Hands|Cure Wounds|Flaming Sphere|Scorching Ray|Plant Growth|Revivify|Aura of Life|Fire Shield|Flame Strike|Mass Cure Wounds',
  glory:'Guiding Bolt|Heroism|Enhance Ability|Magic Weapon|Haste|Protection from Energy|Compulsion|Freedom of Movement|Commune|Flame Strike',
  watchers:'Alarm|Detect Magic|Moonbeam|See Invisibility|Counterspell|Nondetection|Aura of Purity|Banishment|Hold Monster|Scrying',
  'fey-wanderer':'Charm Person|Misty Step|Dispel Magic|Dimension Door|Mislead',
  swarmkeeper:'Faerie Fire|Web|Gaseous Form|Arcane Eye|Insect Plague',
  'aberrant-mind':"Arms of Hadar|Dissonant Whispers|Calm Emotions|Detect Thoughts|Hunger of Hadar|Sending|Evard's Black Tentacles|Summon Aberration|Rary's Telepathic Bond|Telekinesis",
  'clockwork-soul':'Alarm|Protection from Evil and Good|Aid|Lesser Restoration|Dispel Magic|Protection from Energy|Freedom of Movement|Summon Construct|Greater Restoration|Wall of Force',
  fathomless:"Create or Destroy Water|Thunderwave|Gust of Wind|Silence|Lightning Bolt|Sleet Storm|Control Water|Summon Elemental|Bigby's Hand|Cone of Cold",
  forge:'Identify|Searing Smite|Heat Metal|Magic Weapon|Elemental Weapon|Protection from Energy|Fabricate|Wall of Fire|Animate Objects|Creation',
  grave:'Bane|False Life|Gentle Repose|Ray of Enfeeblement|Revivify|Vampiric Touch|Blight|Death Ward|Antilife Shell|Raise Dead',
  conquest:'Armor of Agathys|Command|Hold Person|Spiritual Weapon|Bestow Curse|Fear|Dominate Beast|Stoneskin|Cloudkill|Dominate Person',
  redemption:"Sanctuary|Sleep|Calm Emotions|Hold Person|Counterspell|Hypnotic Pattern|Otiluke's Resilient Sphere|Stoneskin|Hold Monster|Wall of Force",
  celestial:'Cure Wounds|Guiding Bolt|Flaming Sphere|Lesser Restoration|Daylight|Revivify|Guardian of Faith|Wall of Fire|Flame Strike|Greater Restoration',
  hexblade:'Shield|Wrathful Smite|Blur|Branding Smite|Blink|Elemental Weapon|Phantasmal Killer|Staggering Smite|Banishing Smite|Cone of Cold',
  'gloom-stalker':'Disguise Self|Rope Trick|Fear|Greater Invisibility|Seeming',
  'horizon-walker':'Protection from Evil and Good|Misty Step|Haste|Banishment|Teleportation Circle',
  'monster-slayer':'Protection from Evil and Good|Zone of Truth|Magic Circle|Banishment|Hold Monster',
  life:'Bless|Cure Wounds|Lesser Restoration|Spiritual Weapon|Beacon of Hope|Revivify|Death Ward|Guardian of Faith|Mass Cure Wounds|Raise Dead',
  knowledge:'Command|Identify|Augury|Suggestion|Nondetection|Speak with Dead|Arcane Eye|Confusion|Legend Lore|Scrying',
  light:'Burning Hands|Faerie Fire|Flaming Sphere|Scorching Ray|Daylight|Fireball|Guardian of Faith|Wall of Fire|Flame Strike|Scrying',
  nature:'Animal Friendship|Speak with Animals|Barkskin|Spike Growth|Plant Growth|Wind Wall|Dominate Beast|Grasping Vine|Insect Plague|Tree Stride',
  tempest:'Fog Cloud|Thunderwave|Gust of Wind|Shatter|Call Lightning|Sleet Storm|Control Water|Ice Storm|Destructive Wave|Insect Plague',
  trickery:'Charm Person|Disguise Self|Mirror Image|Pass without Trace|Blink|Dispel Magic|Dimension Door|Polymorph|Dominate Person|Modify Memory',
  war:"Divine Favor|Shield of Faith|Magic Weapon|Spiritual Weapon|Crusader's Mantle|Spirit Guardians|Freedom of Movement|Stoneskin|Flame Strike|Hold Monster",
  devotion:'Protection from Evil and Good|Sanctuary|Lesser Restoration|Zone of Truth|Beacon of Hope|Dispel Magic|Freedom of Movement|Guardian of Faith|Commune|Flame Strike',
  ancients:'Ensnaring Strike|Speak with Animals|Moonbeam|Misty Step|Plant Growth|Protection from Energy|Ice Storm|Stoneskin|Commune with Nature|Tree Stride',
  vengeance:"Bane|Hunter's Mark|Hold Person|Misty Step|Haste|Protection from Energy|Banishment|Dimension Door|Hold Monster|Scrying",
  archfey:'Faerie Fire|Sleep|Calm Emotions|Phantasmal Force|Blink|Plant Growth|Dominate Beast|Greater Invisibility|Dominate Person|Seeming',
  fiend:'Burning Hands|Command|Blindness/Deafness|Scorching Ray|Fireball|Stinking Cloud|Fire Shield|Wall of Fire|Flame Strike|Hallow',
  old:"Dissonant Whispers|Tasha's Hideous Laughter|Detect Thoughts|Phantasmal Force|Clairvoyance|Sending|Dominate Beast|Evard's Black Tentacles|Dominate Person|Telekinesis"
}
export const divineAffinity={'Добро':'Cure Wounds','Зло':'Inflict Wounds','Закон':'Bless','Хаос':'Bane','Нейтральность':'Protection from Evil and Good'}
export const patronSpells={
  'Дао':['Sanctuary','Spike Growth','Meld into Stone','Stone Shape','Wall of Stone'],
  'Джинн':['Thunderwave','Gust of Wind','Wind Wall','Greater Invisibility','Seeming'],
  'Ифрит':['Burning Hands','Scorching Ray','Fireball','Fire Shield','Flame Strike'],
  'Марид':['Fog Cloud','Blur','Sleet Storm','Control Water','Cone of Cold']
}
export const genieSpells=['Detect Evil and Good','Phantasmal Force','Create Food and Water','Phantasmal Killer','Creation']
export const circleSpells={
  'Арктика':'Hold Person|Spike Growth|Sleet Storm|Slow|Freedom of Movement|Ice Storm|Commune with Nature|Cone of Cold',
  'Побережье':'Mirror Image|Misty Step|Water Breathing|Water Walk|Control Water|Freedom of Movement|Conjure Elemental|Scrying',
  'Пустыня':'Blur|Silence|Create Food and Water|Protection from Energy|Blight|Hallucinatory Terrain|Insect Plague|Wall of Stone',
  'Лес':'Barkskin|Spider Climb|Call Lightning|Plant Growth|Divination|Freedom of Movement|Commune with Nature|Tree Stride',
  'Луга':'Invisibility|Pass without Trace|Daylight|Haste|Divination|Freedom of Movement|Dream|Insect Plague',
  'Горы':'Spider Climb|Spike Growth|Lightning Bolt|Meld into Stone|Stone Shape|Stoneskin|Passwall|Wall of Stone',
  'Болото':"Melf's Acid Arrow|Darkness|Water Walk|Stinking Cloud|Freedom of Movement|Locate Creature|Insect Plague|Scrying",
  'Подземье':'Spider Climb|Web|Gaseous Form|Stinking Cloud|Greater Invisibility|Stone Shape|Cloudkill|Insect Plague'
}
function spellcasting(jobs,mods,selected){
  const casters=[]
  let pact=null,full=0,half=0,third=0,classes=0
  for(const {id,sub,levels:l} of jobs){
    const tag=sub?.id
    const pactMagic=id==='warlock',partial=id==='paladin'||id==='ranger',artificer=id==='artificer'
    const arcane=tag==='eldritch'||tag==='trickster'
    if(!Object.hasOwn(castingStat,id)||partial&&l<2||!arcane&&['fighter','rogue'].includes(id))continue
    if(pactMagic)pact={level:Math.min(5,Math.ceil(l/2)),count:l>=17?4:l>=11?3:l>=2?2:1}
    else{
      classes++
      // TCE rounds artificer levels up even in multiclass slot progression.
      if(artificer)full+=Math.ceil(l/2)
      else if(partial)half+=l
      else if(arcane)third+=l
      else full+=l
    }
    const stat=castingStat[id],tier=partial||artificer?Math.ceil(l/2):arcane?Math.ceil(l/3):l
    const maxLevel=pactMagic?pact.level:slotsByLevel[tier].length
    const known=learned[arcane?'third':id]?.[l-1]||0
    const prepared=known?0:Math.max(1,(partial||artificer?Math.floor(l/2):l)+mods[stat])
    const cantrips=artificer?2+countAt(l,10,14):arcane?2+Number(l>=10):partial?0:cantripBase[id]+Number(l>=4)+Number(l>=10)+Number(tag==='land')
    const list=sub?.spells||(tag==='land'?circleSpells[selected.land]:fixedSpells[tag])?.split('|')
    const circles=maxLevel-Number(tag==='land'||tag==='spores')
    const fixed=tag==='genie'?genieSpells.slice(0,maxLevel).flatMap((s,i)=>[s,patronSpells[selected.genie][i]]):
      list?.slice(0,id==='ranger'?circles:2*circles)
    const granted=pactMagic?[]:fixed||[]
    if(tag==='spores')granted.push('Chill Touch')
    if(tag==='spirits')granted.push('Guidance')
    if(tag==='drakewarden')granted.push('Thaumaturgy')
    if(sub?.phases)granted.push('Sacred Flame',...Object.values(sub.phases).flatMap(list=>list.slice(0,maxLevel)))
    if(tag==='stars')granted.push('Guidance','Guiding Bolt')
    if(tag==='swarmkeeper')granted.push('Mage Hand')
    if(tag==='fey-wanderer'&&l>=11)granted.push('Summon Fey')
    if(tag==='aberrant-mind')granted.push('Mind Sliver')
    if(tag==='fathomless'&&l>=10)granted.push("Evard's Black Tentacles")
    if(tag==='grave'||tag==='undying')granted.push('Spare the Dying')
    if(tag==='celestial')granted.push('Light','Sacred Flame')
    if(tag==='divine-soul')granted.push(divineAffinity[selected.affinity])
    if(tag==='shadow-magic'&&l>=3)granted.push('Darkness')
    if(tag==='light')granted.push('Light')
    if(tag==='illusion')granted.push('Minor Illusion')
    if(tag==='trickster')granted.push('Mage Hand')
    const lore=tag==='lore'&&l>=6?2:0
    const tome=pactMagic&&selected.pact==='Договор гримуара'
    const bonusList=tome?'all':tag==='arcana'?'wizard':tag==='nature'||selected.style_ranger==='Воин-друид'&&id==='ranger'?'druid':
      selected.style_paladin==='Благословенный воин'&&id==='paladin'?'cleric':''
    casters.push({id,stat,cantrips,known:known+lore,prepared,book:id==='wizard'?4+2*l:0,maxLevel,granted,
      expandedList:selected['tceSpells.'+id]==='С дополнениями Таши',genie:tag==='genie',
      dunamancy:id==='wizard'&&(sub?.dunamancy||selected['egwSpells.wizard']==='С разрешения мастера'),
      arcanaMastery:tag==='arcana'&&l>=17,
      reaper:tag==='death',
      phases:sub?.phases,
      extraList:tag==='divine-soul'?'cleric':null,
      expanded:pactMagic?fixed:[],ritual:['wizard','druid','cleric','bard','artificer'].includes(id),
      ritualGrants:pactMagic&&selected.pact==='Договор цепи'?['Find Familiar']:[],
      secrets:id==='bard'?lore+2*[10,14,18].filter(n=>l>=n).length:0,
      arcanum:pactMagic?[6,7,8,9].filter(n=>l>=n*2-1):[],
      restricted:tag==='eldritch'?'Ограждение и Воплощение':tag==='trickster'?'Очарование и Иллюзия':'',
      unrestricted:arcane?1+[8,14,20].filter(n=>l>=n).length:0,
      bonusCantrips:tome?3:tag==='nature'?1:bonusList?2:0,bonusList})
  }
  const round=classes>1?Math.floor:Math.ceil
  return {casters,slots:slotsByLevel[full+round(half/2)+round(third/3)].slice(),pact}
}

export const styleNotes={
  'Оборона':'В доспехе получаете +1 к КД.',
  'Дуэлянт':'Добавьте 2 к урону, если держите оружие ближнего боя в одной руке и не используете другое оружие.',
  'Стрельба':'Добавьте 2 к броскам атаки дальнобойным оружием.',
  'Сражение большим оружием':'При атаке двумя руками двуручным или универсальным оружием можно один раз перебросить 1 и 2 на костях урона оружия.',
  'Защита':'Со щитом реакцией дайте помеху атакующему союзника в 5 футах от вас.',
  'Сражение двумя оружиями':'Прибавляйте модификатор характеристики к урону второй атаки при сражении двумя оружиями.',
  ...tceStyles14
}
const omittedStyles={
  paladin:['Стрельба','Сражение двумя оружиями'],
  ranger:['Защита','Сражение большим оружием'],
  swords:['Оборона','Стрельба','Сражение большим оружием','Защита']
}
export function baseStyles14(key){
  return Object.keys(styleNotes).filter(name=>!(name in tceStyles14)&&!omittedStyles[key]?.includes(name))
}
export const languages14=['Общий','Дварфийский','Великаний','Гномий','Гоблинский','Язык полуросликов','Орочий','Эльфийский',
  'Язык Бездны','Небесный','Драконий','Глубинная речь','Инфернальный','Первичный','Сильван','Подземный']
const languages=languages14.slice(1)
const unique=items=>[...new Set(items)]
const countAt=(l,...steps)=>steps.filter(n=>l>=n).length
const inspirationDie=l=>6+2*countAt(l,5,10,15)
const ability=(mods,i)=>Math.max(1,mods[i])
export const xgeInvocations14=[
  ['Аспект луны','Магия не может усыпить вас. Для долгого отдыха достаточно 8 часов лёгкой деятельности без сна.',3,'Договор гримуара'],
  ['Безжалостное проклятие','Нужны «Сглаз» или проклятие колдуна. Бонусным действием телепортируйтесь на расстояние до 30 футов на видимое свободное место в 5 футах от видимой проклятой цели.',7],
  ['Безумное проклятие','Нужны «Сглаз» или проклятие колдуна. Бонусным действием нанесите видимой проклятой цели в 30 футах и выбранным существам в 5 футах от неё психический урон по модификатору Харизмы, минимум 1.',5],
  ['Гробница Левистуса','Раз за короткий или долгий отдых при уроне реакцией получите 10 временных хитов за уровень колдуна, в том числе против этого урона. Сразу после него вы недееспособны, уязвимы к огню и неподвижны. Лёд и остаток временных хитов исчезают в конце следующего хода.',5],
  ['Дар вечноживых','Если фамильяр в 100 футах от вас, считайте каждую кость восстановления ваших хитов выпавшей на максимум.',3,'Договор цепи'],
  ['Дар глубин','Дышите под водой и плавайте со скоростью ходьбы. Раз за долгий отдых применяйте «Подводное дыхание» без ячейки.',5],
  ['Копьё летаргии','Раз в свой ход при попадании «Мистическим зарядом» уменьшите скорость цели на 10 футов до конца вашего следующего хода.',2,null,true],
  ['Мистическая кара','Раз в ход при попадании оружием договора потратьте ячейку колдуна. Добавьте урон силовым полем 1к8 плюс 1к8 за круг ячейки. Можно сбить с ног цель не крупнее Огромной.',5,'Договор клинка'],
  ['Плащ мух','Бонусным действием окружите себя роем на 5 футов. Преимущество на Запугивание и помеха другим проверкам Харизмы. Другие существа в начале хода в ауре получают урон ядом по модификатору Харизмы, минимум 0. Снимите бонусным действием. Повторно после отдыха.',5],
  ['Побег обманщика','Раз за долгий отдых примените «Свободу перемещения» на себя без ячейки.',7],
  ['Призрачный взор','Раз за короткий или долгий отдых действием смотрите сквозь предметы на 30 футов. До конца следующего хода получаете тёмное зрение в этом радиусе и видите препятствия как тени.',7],
  ['Саван теней','По желанию применяйте «Невидимость» на себя без ячейки.',15],
  ['Улучшенное оружие договора','Оружие договора служит фокусировкой и получает +1 к атаке и урону, если магическое оружие ещё не даёт такой бонус. Можно создавать короткий или длинный лук, лёгкий или тяжёлый арбалет.',3,'Договор клинка'],
  ['Хватка Хадара','Раз в свой ход при попадании «Мистическим зарядом» притяните цель на 10 футов по прямой.',2,null,true]
]
export const pactOptions14={
  'Договор клинка':'Действием создайте рукопашное оружие договора. Владеете им, для сопротивлений оно магическое.',
  'Договор цепи':'Получите «Поиск фамильяра» как ритуал. Доступны дополнительные формы, вместо одной своей атаки можно дать фамильяру атаку реакцией.',
  'Договор гримуара':'Пока книга при вас, можно применять три дополнительных заговора любых классов от Харизмы.',
  'Договор талисмана':'Носитель талисмана может добавить к4 к проваленной проверке характеристики. Число применений за долгий отдых равно вашему бонусу мастерства.'
}
export const phbInvocations14=[
  ['Взгляд двух разумов','Действием смотрите и слушайте через согласного гуманоида.'],
  ['Видения далёких миров','«Магический глаз» без ячейки.',15],
  ['Воровство пяти судеб','Раз за долгий отдых можно потратить ячейку на «Порчу».'],
  ['Восходящий шаг','«Левитация» на себя без ячейки.',9],
  ['Глаза хранителя рун','Читайте письмена на любом языке.'],
  ['Глас хозяина цепи','На одном плане общайтесь с фамильяром и говорите через него.',3,'Договор цепи'],
  ['Доспех теней','«Доспехи мага» на себя без ячейки.'],
  ['Дьявольский взгляд','Видите сквозь любую тьму на 120 футов.'],
  ['Дьявольская энергия','«Псевдожизнь» 1-го круга на себя без ячеек.'],
  ['Единство с тенями','В тусклом свете или темноте действием станьте невидимым до движения, действия или реакции.',5],
  ['Жаждущий клинок','При действии Атака можно атаковать оружием договора дважды.',5,'Договор клинка'],
  ['Завораживающее влияние','Владение Обманом и Убеждением.'],
  ['Звериная речь','«Разговор с животными» без ячейки.'],
  ['Знак дурного предзнаменования','«Проклятие» с ячейкой раз за долгий отдых.',5],
  ['Книга древних секретов','В гримуаре два ритуала 1-го круга любых классов. Можно переписывать найденные ритуалы.',3,'Договор гримуара'],
  ['Маска многих лиц','«Маскировка» без ячейки.'],
  ['Мастер бесчисленных обликов','«Смена обличья» без ячейки.',15],
  ['Мистическое зрение','«Обнаружение магии» без ячейки.'],
  ['Мистическое копьё','Дистанция «Мистического заряда» становится 300 футов.',2,null,true],
  ['Мучительный взрыв','Добавьте Харизму к каждому попаданию «Мистического заряда».',2,null,true],
  ['Отталкивающий заряд','Попаданием «Мистического заряда» оттолкните цель на 10 футов.',2,null,true],
  ['Потусторонний прыжок','«Прыжок» на себя без ячейки.',9],
  ['Похититель жизни','Оружие договора дополнительно наносит некротический урон по Харизме, минимум 1.',12,'Договор клинка'],
  ['Приспешники хаоса','«Призыв элементаля» с ячейкой раз за долгий отдых.',9],
  ['Скульптор плоти','«Превращение» с ячейкой раз за долгий отдых.',7],
  ['Туманные видения','«Безмолвный образ» без ячейки.'],
  ['Ужасающее слово','«Смятение» с ячейкой раз за долгий отдых.',7],
  ['Умопомрачение','«Замедление» с ячейкой раз за долгий отдых.',5],
  ['Цепи Карцери','«Удержание чудовища» без ячейки на исчадия, небожителя или элементаля раз на цель между долгими отдыхами.',15,'Договор цепи'],
  ['Шёпот могил','«Разговор с мёртвыми» без ячейки.',9],
  ['Ведьмовское зрение','Видите истинный вид оборотней и магически изменённых существ в 30 футах.',15],
  ['Колдовской шёпот','«Принуждение» с ячейкой раз за долгий отдых.',7],
]
export const invocations=[...phbInvocations14,...xgeInvocations14,...tceInvocations14]
const maneuvers=[
  ['Атака с манёвром','hit','При попадании оружием добавьте кость к урону. Союзник, который вас видит или слышит, реакцией проходит до половины скорости без провоцированной атаки цели.'],
  ['Атака с финтом','feint','Бонусным действием получите преимущество на следующую атаку в этом ходу против цели в 5 футах. При попадании добавьте кость к урону.'],
  ['Выпад','lunge','Увеличьте досягаемость одной рукопашной атаки оружием на своём ходу на 5 футов. При попадании добавьте кость к урону.'],
  ['Манёвр уклонения','evade','При движении добавьте кость к КЗ, пока не остановитесь.'],
  ['Обезоруживающая атака','hit','При попадании оружием добавьте кость к урону. При провале цель роняет к ногам выбранный вами предмет из рук.','Силы'],
  ['Опрокидывающая атака','hit','При попадании оружием добавьте кость к урону. Цель не крупнее Большой падает ничком при провале.','Силы'],
  ['Ответный удар','riposte','Когда враг промахивается по вам рукопашной атакой, реакцией совершите по нему рукопашную атаку оружием. При попадании добавьте кость к урону.'],
  ['Отвлекающий удар','hit','При попадании оружием добавьте кость к урону. Следующая атака другого существа по цели до начала вашего следующего хода совершается с преимуществом.'],
  ['Парирование','parry','Реакцией уменьшите полученный урон рукопашной атаки на кость + модификатор Ловкости.'],
  ['Провоцирующая атака','hit','При попадании оружием добавьте кость к урону. При провале цель атакует всех, кроме вас, с помехой до конца вашего следующего хода.','Мудрости'],
  ['Размашистая атака','sweep','После рукопашного попадания оружием выберите вторую цель в пределах досягаемости и в 5 футах от первой. Если тот же бросок атаки попал бы по ней, она получает урон того же вида в размере одной кости.'],
  ['Сплочение','rally','Бонусным действием дайте союзнику, который вас видит или слышит, временные хиты в размере кость + модификатор Харизмы.'],
  ['Толкающая атака','hit','При попадании оружием добавьте кость к урону. При провале можно оттолкнуть цель не крупнее Большой на расстояние до 15 футов.','Силы'],
  ['Точная атака','precision','Добавьте кость к броску атаки оружием до применения последствий. Натуральная единица остаётся промахом.'],
  ['Угрожающая атака','hit','При попадании оружием добавьте кость к урону. При провале цель испугана вами до конца вашего следующего хода.','Мудрости'],
  ['Удар командующего','command','Во время действия Атака замените одну атаку и потратьте бонусное действие. Союзник, который вас видит или слышит, реакцией атакует оружием и добавляет кость к урону при попадании.']
]
export const maneuverRules14=maneuvers.map(([name,kind,brief,save],id)=>({id,name,kind,brief,save}))
export const maneuvers14=[...maneuverRules14.map(m=>m.name),...Object.keys(tceManeuvers14)]
export const maneuverNotes={...Object.fromEntries(maneuverRules14.map(m=>[m.name,m.brief+(m.save?' Спасбросок '+m.save+'.':'')])),...tceManeuvers14}
export const superioritySides14=level=>level>=18?12:level>=10?10:8
export const phbMetamagic14={
  'Аккуратное заклинание':'1 очко. Выбранные цели в количестве до модификатора Харизмы, минимум одна, автоматически проходят спасбросок.',
  'Далёкое заклинание':'1 очко. Дальность от 5 футов удваивается, касание превращается в 30 футов.',
  'Непреодолимое заклинание':'3 очка. Помеха первой проверке спасброска одной цели.',
  'Неуловимое заклинание':'1 очко. Можно колдовать без слов и жестов.',
  'Продлённое заклинание':'1 очко. Удвойте длительность от минуты, максимум 24 часа.',
  'Удвоенное заклинание':'Очки по кругу, минимум 1. Вторая цель для заклинания, способного выбрать только одно существо и не направленного на себя.',
  'Усиленное заклинание':'1 очко. Перебросьте кости урона по модификатору Харизмы, минимум одну. Сочетается с другой метамагией.',
  'Ускоренное заклинание':'2 очка. Накладывайте заклинание бонусным действием вместо действия.',
}
export const metamagic={...phbMetamagic14,...tceMetamagic14}
export const disciplines=[
  [3,'Водяной кнут','2 ци. Действием нанесите 3к10 дробящего урона в 30 футах и притяните либо сбейте с ног. Спасбросок Ловкости вдвое уменьшает урон без перемещения.'],
  [3,'Кулак четырёх громов','2 ци за «Волну грома».'],
  [3,'Кулак несжатого воздуха','2 ци. Действием оттолкните и опрокиньте цель в 30 футах, нанеся 3к10 дробящего урона. Спасбросок Силы вдвое уменьшает урон без перемещения.'],
  [3,'Клыки огненной змеи','1 ци при действии Атака. До конца хода безоружные удары получают ещё 10 футов досягаемости и наносят урон огнём. Ещё 1 ци при попадании даёт 1к10 огнём.'],
  [3,'Огненная змеиная пасть','2 ци за «Огненные ладони».'],
  [3,'Формирование текущей реки','1 ци. Действием измените форму льда или воды в 30 футах.'],
  [3,'Кулак могучего шторма','2 ци за «Порыв ветра».'],
  [6,'Захват северного ветра','3 ци за «Удержание личности».'],
  [6,'Рокочущий удар','3 ци за «Дребезги».'],
  [11,'Оседлать ветер','4 ци за «Полёт» на себя.'],
  [11,'Пламя феникса','4 ци за «Огненный шар».'],
  [11,'Туманная стойка','4 ци за «Газообразную форму» на себя.'],
  [17,'Защита вечной горы','5 ци за «Каменную кожу» на себя.'],
  [17,'Дыхание зимы','6 ци за «Конус холода».'],
  [17,'Река голодного пламени','5 ци за «Огненную стену».'],
  [17,'Волна катящейся земли','6 ци за «Каменную стену».']
]
const basicTools='Воровские инструменты'
const stormAuras={'Пустыня':'Буря пустыни','Море':'Морская буря','Тундра':'Буря тундры'}
function classOptions(h,jobs,originLanguages){
  const prof={arms:[],armor:[],skills:[],tools:[],languages:[],expert:[]}
  const choices=[],skillPicks=[],styles=[],selected={},warnings=[]
  let requiresBlast=false
  function choose(key,label,options,notes={},fallback=true){
    const value=options.includes(h.choices?.[key])?h.choices[key]:fallback?options[0]:''
    if(!value)warnings.push(label+' · сделайте выбор.')
    choices.push({key,label,options,value,brief:notes[value]||''})
    selected[key]=value
    return value
  }
  function many(key,label,count,options,notes={},fallback=false){
    const taken=[]
    for(let i=0;i<count;i++){
      const value=choose(key+i,label+' · '+(i+1),options.filter(v=>!taken.includes(v)),notes,fallback)
      if(value)taken.push(value)
    }
    return taken
  }
  function style(key,name){
    const notes={...styleNotes,...tceCastingStyles14}
    const extra=tceStyleNames14[key==='champion'?'fighter':key]||[]
    const base=baseStyles14(key)
    const options=Object.keys(notes).filter(v=>!styles.includes(v)&&(base.includes(v)||extra.includes(v)))
    if(options.length)styles.push(choose('style_'+key,'Боевой стиль · '+name,options,notes))
  }
  for(const [i,{id,c,levels:l,sub}] of jobs.entries()){
    const tag=sub?.id
    const pickSkills=(key,label,count,options)=>skillPicks.push({key,label,count,options})
    if(!i){
      prof.arms.push(...c.arms)
      prof.armor.push(...c.armor)
      if(!['bard','monk'].includes(id))prof.tools.push(...c.tools)
      pickSkills('skill.'+id,c.name,c.skillCount,c.skills)
    }else{
      // PHB p. 164, each class grants only the listed extra proficiencies.
      if(['barbarian','fighter','paladin','ranger','monk'].includes(id))prof.arms.push(...c.arms)
      if(id==='barbarian')prof.armor.push('Щиты')
      else prof.armor.push(...c.armor.filter(v=>v!=='Тяжёлые доспехи'))
      if(['bard','rogue','ranger'].includes(id))pickSkills('skill.'+id,c.name,1,c.skills)
      if(id==='rogue')prof.tools.push(basicTools)
    }
    if(id==='bard')prof.tools.push(...many('bardMusic','Музыкальный инструмент',i?1:3,instruments14,{},true))
    if(id==='monk'&&!i)prof.tools.push(choose('monkTool','Инструмент монаха',[...instruments14,...artisanTools14]))
    if(id==='rogue')prof.languages.push('Воровской жаргон')
    if(id==='druid')prof.languages.push('Друидический')
    if(tceExtraSpells14[id]?.length&&(!['ranger','paladin'].includes(id)||l>=2))
      choose('tceSpells.'+id,c.name+' · список заклинаний',['Основной','С дополнениями Таши'])
    if(id==='wizard'&&!sub?.dunamancy)choose('egwSpells.wizard','Волшебник · дюнамантия',['Без дюнамантии','С разрешения мастера'])
    if(id==='artificer'){
      if(i)prof.tools.push(...c.tools)
      else prof.tools.push(choose('artificerTool','Ремесленные инструменты',artisanTools14.filter(t=>!c.tools.includes(t))))
      if(l>=2){
        const available=infusions14.filter(([min])=>l>=min)
        const notes=Object.fromEntries(available.map(([,name,brief])=>[name,brief]))
        for(const [min,name] of replicas14)if(l>=min)notes['Копия · '+name]='Копия магического предмета · '+min+' ур. изобретателя.'
        many('infusion','Известная инфузия',4+2*countAt(l,6,10,14,18),Object.keys(notes),notes)
      }
      if(sub){
        const tool={alchemist:'Инструменты алхимика',armorer:'Инструменты кузнеца',artillerist:'Инструменты резчика по дереву','battle-smith':'Инструменты кузнеца'}[tag]
        prof.tools.push(prof.tools.includes(tool)?choose('specialistTool',sub.name+' · замена инструмента',artisanTools14.filter(x=>!prof.tools.includes(x))):tool)
      }
    }
    if(tag==='armorer'){
      prof.armor.push('Тяжёлые доспехи')
      choose('armorModel','Модель доспеха',['Страж','Лазутчик'])
    }
    if(tag==='battle-smith')prof.arms.push('Воинское оружие')
    if(tag==='order')pickSkills('skill.order',sub.name,1,['Запугивание','Убеждение'])
    if(tag==='peace')pickSkills('skill.peace',sub.name,1,['Проницательность','Выступление','Убеждение'])
    if(tag==='rune-knight'){
      prof.languages.push('Великаний')
      prof.tools.push('Инструменты кузнеца')
      const runes=sub.features.filter(([n,name])=>l>=n&&name.startsWith('Руна ')).map(([,name,brief])=>[name,brief])
      many('rune','Руна',2+countAt(l,7,10,15),runes.map(([name])=>name),Object.fromEntries(runes))
    }
    if(tag==='mercy'){
      prof.skills.push('Проницательность','Медицина')
      prof.tools.push('Набор травника')
    }
    if(tag==='fey-wanderer')pickSkills('skill.fey',sub.name,1,['Обман','Выступление','Убеждение'])
    if(tag==='phantom'){
      const value=choose('whispers','Шёпот мёртвых',[...skills,...artisanTools14,...instruments14,...games14,basicTools,'Набор для грима','Набор для фальсификации','Набор травника','Инструменты навигатора','Инструменты отравителя'])
      if(skills.includes(value))prof.skills.push(value)
      else prof.tools.push(value)
    }
    if(tag==='genie')choose('genie','Вид гения',Object.keys(patronSpells))
    if(tag==='bladesinging'){
      prof.armor.push('Лёгкие доспехи')
      prof.skills.push('Выступление')
      prof.arms.push(choose('bladeTraining','Одноручное оружие',gear14.filter(w=>w.weapon&&!w.ranged&&!w.twoHanded&&w.id!=='lance').map(w=>w.name)))
    }
    if(id==='fighter')style(id,c.name)
    if(id==='paladin'&&l>=2)style(id,c.name)
    if(id==='ranger'&&l>=2)style(id,c.name)
    if(tag==='champion'&&l>=10)style(tag,sub.name)
    if(tag==='storm-herald')choose('stormAura','Аура бури',Object.keys(stormAuras))
    if(tag==='zealot')choose('divineFury','Божественный гнев',['Излучение','Некротический'])
    if(tag==='swords'){
      prof.armor.push('Средние доспехи')
      prof.arms.push('Скимитар')
      style(tag,sub.name)
    }
    if(tag==='forge')prof.tools.push('Инструменты кузнеца')
    if(tag==='arcana')prof.skills.push('Тайная магия')
    if(tag==='shepherd')prof.languages.push('Сильван')
    if(tag==='arcane-archer'){
      pickSkills('skill.archer',sub.name,1,['Тайная магия','Природа'])
      many('arcaneShot','Магический выстрел',2+countAt(l,7,10,15,18),arcaneShots14)
    }
    if(tag==='samurai'||tag==='cavalier'){
      const options=tag==='samurai'?['История','Проницательность','Выступление','Убеждение']:
        ['Обращение с животными','История','Проницательность','Выступление','Убеждение']
      const value=choose(tag+'Training',sub.name+' · владение',[...options,'Язык'])
      if(value==='Язык')prof.languages.push(choose(tag+'Language',sub.name+' · язык',languages))
      else prof.skills.push(value)
    }
    if(tag==='drunken-master'){
      prof.skills.push('Выступление')
      prof.tools.push('Инструменты пивовара')
    }
    if(tag==='kensei'){
      prof.tools.push(choose('brush','Путь кисти',['Инструменты каллиграфа','Инструменты художника']))
      const pool=gear14.filter(w=>w.weapon&&(!w.heavy||w.id==='longbow')&&!['lance','net'].includes(w.id))
      prof.kensei=[]
      for(let i=0;i<2+countAt(l,6,11,17);i++){
        const options=pool.filter(w=>i>=2||w.ranged===(i===1)).map(w=>w.name).filter(name=>!prof.kensei.includes(name))
        prof.kensei.push(choose('kensei'+i,'Оружие кэнсэя · '+(['ближний бой','дальний бой'][i]||i+1),options))
      }
      prof.arms.push(...prof.kensei)
    }
    if(tag==='mastermind'){
      prof.tools.push('Набор для грима','Набор для фальсификации',choose('mastermindGame','Игровой набор',games14))
      prof.languages.push(...many('mastermindLang','Язык комбинатора',2,languages,{},true))
    }
    if(tag==='scout'){
      prof.skills.push('Природа','Выживание')
      prof.expert.push('Природа','Выживание')
    }
    if(tag==='divine-soul')choose('affinity','Божественная магия · родство',Object.keys(divineAffinity))
    if(tag==='storm-sorcery')prof.languages.push('Первичный')
    if(tag==='hexblade'){
      prof.armor.push('Средние доспехи','Щиты')
      prof.arms.push('Воинское оружие')
    }
    if(tag==='assassin')prof.tools.push('Набор для грима','Инструменты отравителя')
    if(tag==='valor'){
      prof.armor.push('Средние доспехи','Щиты')
      prof.arms.push('Воинское оружие')
    }
    if(tag==='lore')pickSkills('skill.lore',sub.name,3,skills)
    if(tag==='battle'){
      prof.tools.push(choose('battleTool','Ученик войны',artisanTools14))
      many('maneuver','Приём',3+2*countAt(l,7,10,15),maneuvers14,maneuverNotes)
    }
    if(tag==='land'&&l>=3)choose('land','Круг земли · местность',Object.keys(circleSpells))
    if(tag==='knowledge'){
      const learned=many('knowledge','Благословение знаний',2,['Тайная магия','История','Природа','Религия'],{},true)
      prof.skills.push(...learned)
      prof.expert.push(...learned)
      prof.languages.push(...many('knowledgeLanguage','Язык домена знаний',2,languages,{},true))
    }
    if(tag==='nature')pickSkills('skill.nature',sub.name,1,['Обращение с животными','Выживание','Природа'])
    if(['life','war','tempest','nature','forge','order','twilight'].includes(tag))prof.armor.push('Тяжёлые доспехи')
    if(['war','tempest','twilight','death'].includes(tag))prof.arms.push('Воинское оружие')
    if(sub?.phases)choose('lunarPhase','Фаза луны',Object.keys(sub.phases))
    if(tag==='draconic'){
      prof.languages.push('Драконий')
      choose('dragon','Драконий предок',['Белый · холод','Бронзовый · электричество','Зелёный · яд','Золотой · огонь','Красный · огонь',
        'Латунный · огонь','Медный · кислота','Серебряный · холод','Синий · электричество','Чёрный · кислота'])
    }
    if(id==='sorcerer'&&l>=3)many('meta','Метамагия',2+countAt(l,10,17),Object.keys(metamagic),metamagic)
    if(id==='warlock'){
      if(l>=3)choose('pact','Предмет договора',Object.keys(pactOptions14),pactOptions14)
      if(l>=2){
        const pool=invocations.filter(([, ,min=2,pact])=>l>=min&&(!pact||pact===selected.pact))
        const names=many('invocation','Воззвание',2+countAt(l,5,7,9,12,15,18),pool.map(r=>r[0]),Object.fromEntries(pool))
        if(names.includes('Завораживающее влияние'))prof.skills.push('Обман','Убеждение')
        requiresBlast=pool.some(([name,,,,blast])=>blast&&names.includes(name))
      }
    }
    if(tag==='elements'){
      const rows=disciplines.filter(([n])=>l>=n)
      const replace=l>=6&&choose('attunement','Родство со стихией',['Сохранить','Заменить техникой'])==='Заменить техникой'
      many('discipline','Стихийная техника',1+countAt(l,6,11,17)+Number(replace),rows.map(r=>r[1]),Object.fromEntries(rows.map(([,name,note])=>[name,note])))
    }
    if(tag==='totem'){
      const base={
        spirit:{Медведь:'В ярости сопротивление всему урону, кроме психического.',Орёл:'В ярости без тяжёлого доспеха бонусным действием совершайте Рывок. Провоцированные атаки по вам с помехой.',Волк:'В ярости союзники получают преимущество на рукопашные атаки против ваших врагов в 5 футах от вас.'},
        aspect:{Медведь:'Удвоенная грузоподъёмность и преимущество на проверки Силы для перемещения и разрушения предметов.',Орёл:'Видите на милю, тусклый свет не мешает Восприятию.',Волк:'Выслеживайте в быстром темпе или двигайтесь скрытно в нормальном.'},
        attune:{Медведь:'В ярости врагам в 5 футах сложнее атаковать других.',Орёл:'В ярости летайте со скоростью ходьбы. В конце хода нужна опора.',Волк:'В ярости бонусным действием сбейте с ног цель не крупнее Большой после рукопашного попадания оружием.'}
      }
      for(const [level,key,label,extra] of scagTotems14)if(l>=level){
        const notes={...base[key],...extra}
        choose(key,label,Object.keys(notes),notes)
      }
      if(selected.aspect==='Тигр')pickSkills('skill.tiger','Аспект тигра',2,['Акробатика','Атлетика','Выживание','Скрытность'])
    }
    if(id==='ranger'){
      const enemies=many('enemy','Избранный враг',1+countAt(l,6,14),['Аберрации','Великаны','Два народа гуманоидов','Драконы','Звери','Исчадия','Конструкты','Монстры','Небожители','Нежить','Растения','Слизи','Феи','Элементали'])
      if(enemies.includes('Два народа гуманоидов'))many('enemyPeople','Враги-гуманоиды',2,['Гноллы','Гномы','Гоблины','Дварфы','Драконорождённые','Кобольды','Люди','Орки','Полурослики','Хобгоблины','Эльфы','Ящеролюды'])
      many('terrain','Избранная местность',1+countAt(l,6,10),Object.keys(circleSpells))
      for(let j=0;j<enemies.length;j++){
        const lang=choose('enemyLang'+j,'Язык врага · '+enemies[j],['Нет языка',...languages])
        if(lang!=='Нет языка')prof.languages.push(lang)
      }
    }
    if(tag==='hunter'){
      choose('prey','Добыча охотника',['Убийца колоссов','Убийца великанов','Сокрушитель орд'],{
        'Убийца колоссов':'Раз за ход добавьте 1к8 к урону оружия по раненой цели.','Убийца великанов':'Реакцией атакуйте крупного врага в 5 футах после его атаки по вам.','Сокрушитель орд':'Раз в свой ход при атаке оружием можно тем же оружием атаковать другую цель в 5 футах от первой.'})
      if(l>=7)choose('defense','Оборонительная тактика',['Побег от орды','Защита от мультиатаки','Стальная воля'],{
        'Побег от орды':'Провоцированные атаки по вам с помехой.','Защита от мультиатаки':'После попадания получите +4 к КД против атак того же существа до конца хода.','Стальная воля':'Преимущество на спасброски от испуга.'})
      if(l>=11)choose('multiattack','Мультиатака',['Залп','Атака вихрем'],{
        Залп:'Действием атакуйте дальнобойным оружием цели в 10 футах от точки. По отдельному броску и снаряду на каждую.','Атака вихрем':'Действием атакуйте в ближнем бою цели в 5 футах, по броску на каждую.'})
      if(l>=15)choose('hunterDefense','Превосходная защита',['Увёртливость','Стоять против течения','Невероятное уклонение'],{
        'Увёртливость':'Если спасбросок Ловкости обычно уменьшает урон вдвое, при успехе урона нет, при провале получите половину.',
        'Стоять против течения':'При промахе рукопашной атакой по вам реакцией заставьте врага повторить её против другого выбранного вами существа в его досягаемости.',
        'Невероятное уклонение':'Реакцией уменьшите вдвое урон попавшей по вам атаки видимого нападающего.'})
    }
  }
  for(const {sub} of jobs){
    const giant=sub?.id==='giant'
    if(!giant&&sub?.id!=='ascending-dragon'&&sub?.id!=='drakewarden')continue
    const pool=languages.filter(lang=>!originLanguages.includes(lang)&&!prof.languages.includes(lang))
    if(giant&&pool.includes('Великаний'))prof.languages.push('Великаний')
    else if(pool.length)prof.languages.push(choose(sub.id+'Language',sub.name+' · язык',
      pool.includes('Драконий')?['Драконий',...pool.filter(lang=>lang!=='Драконий')]:pool))
  }
  for(const key of Object.keys(prof))prof[key]=unique(prof[key])
  return {prof,choices,skillPicks,styles,warnings,selected,requiresBlast}
}

function classResources(jobs,mods,pb){
  const resources=[]
  function add(key,name,max=1,reset='long'){
    if(max>0)resources.push({key,name,max,reset})
  }
  for(const {id,sub,levels:l} of jobs){
    const tag=sub?.id
    switch(id){
      case 'barbarian':
        if(l<20)add('rage','Ярость',2+countAt(l,3,6,12,17))
        break
      case 'bard':
        add('inspire','Бардовское вдохновение · к'+inspirationDie(l),ability(mods,5),l>=5?'short':'long')
        break
      case 'fighter':
        add('wind','Второе дыхание',1,'short')
        if(l>=2)add('surge','Всплеск действий',l>=17?2:1,'short')
        if(l>=9)add('indomitable','Несгибаемый',1+countAt(l,13,17))
        if(tag==='battle')add('superiority','Кости превосходства · к'+superioritySides14(l),4+countAt(l,7,15),'short')
        if(tag==='echo-knight'){
          add('unleash','Раскрыть потенциал',ability(mods,2))
          if(l>=10)add('shadowMartyr','Эхо-мученик',1,'short')
          if(l>=15)add('reclaim','Поглотить потенциал',ability(mods,2))
        }
        break
      case 'wizard':
        add('recovery','Магическое восстановление')
        if(l>=20){
          add('signature1','Фирменное заклинание 1',1,'short')
          add('signature2','Фирменное заклинание 2',1,'short')
        }
        if(tag==='abjuration')add('ward','Магическая защита',Math.max(1,2*l+mods[3]))
        if(tag==='chronurgy'){
          add('chronalShift','Хроно-сдвиг',2)
          if(l>=6)add('stasis','Кратковременный стазис',ability(mods,3))
          if(l>=10)add('abeyance','Сжатие магии',1,'short')
        }
        if(tag==='graviturgy'&&l>=10)add('attraction','Агрессивное притяжение',ability(mods,3))
        if(tag==='graviturgy'&&l>=14)add('eventHorizon','Горизонт событий · без ячейки')
        if(tag==='divination'){
          add('portent','Знамение',l>=14?3:2)
          if(l>=10)add('thirdEye','Третий глаз',1,'short')
        }
        if(tag==='conjuration'&&l>=6)add('transport','Безопасное перемещение')
        if(tag==='illusion'&&l>=10)add('illusorySelf','Собственная иллюзорность',1,'short')
        if(tag==='transmutation'&&l>=10)add('shapechange','Изменение формы',1,'short')
        break
      case 'druid':
        if(l>=2&&l<20)add('wildShape','Дикий облик',2,'short')
        if(tag==='land')add('naturalRecovery','Естественное восстановление')
        break
      case 'cleric':
        if(l>=10)add('intervention','Божественное вмешательство')
        if(tag==='tempest')add('wrath','Гнев бури',ability(mods,4))
        if(tag==='war')add('priest','Боевой священник',ability(mods,4))
        if(tag==='light')add('flare','Защищающая вспышка',ability(mods,4))
        if(tag==='knowledge'&&l>=17)add('visions','Видения прошлого',1,'short')
        break
      case 'warlock':
        if(tag==='undead'){
          add('formOfDread','Ужасающий облик',pb)
          if(l>=14)add('spiritProjection','Духовная проекция')
        }
        if(tag==='fiend'){
          if(l>=6)add('darkLuck','Удача тёмного',1,'short')
          if(l>=14)add('hell','Бросок сквозь ад')
        }
        if(tag==='archfey'){
          add('fey','Фейское присутствие',1,'short')
          if(l>=6)add('mist','Туманное исчезновение',1,'short')
          if(l>=14)add('delirium','Тёмное исступление',1,'short')
        }
        if(tag==='old'&&l>=6)add('entropy','Энтропийная опека',1,'short')
        if(tag==='undying'&&l>=6)add('defyDeath','Отринув смерть')
        if(tag==='undying'&&l>=14)add('indestructibleLife','Нерушимая жизнь',1,'short')
        if(l>=20)add('eldritchMaster','Таинственный мастер')
        break
      case 'monk':
        if(l>=2)add('ki','Ци',l,'short')
        if(tag==='ascending-dragon'){
          add('dragonBreath','Дыхание дракона · без ци',pb)
          if(l>=6)add('wingsUnfurled','Расправленные крылья',pb)
          if(l>=11)add('wyrmAspect','Аспект вирма · без ци')
        }
        if(tag==='open'&&l>=6)add('wholeness','Исцеление тела')
        break
      case 'paladin':
        add('divineSense','Божественное чувство',1+mods[5])
        add('layOnHands','Наложение рук',5*l)
        if(l>=14)add('cleansing','Очищающее касание',ability(mods,5))
        if(l>=15&&tag==='ancients')add('sentinel','Бессмертный страж')
        if(l===20&&tag!=='redemption')add('oathPower',sub.features.find(([n])=>n===20)[1])
        break
      case 'rogue':
        if(tag==='trickster'&&l>=17)add('spellThief','Похититель заклинаний')
        if(l===20)add('luck','Удача',1,'short')
        break
      case 'ranger':
        if(tag==='drakewarden'){
          add('drakeSummon','Дрейк-компаньон · без ячейки')
          if(l>=11)add('drakeBreath','Дыхание дрейка · без ячейки')
          if(l>=15)add('drakeBond','Превосходная связь · сопротивление',pb)
        }
        break
      case 'sorcerer':
        if(l>=2)add('sorcery','Очки чародейства',l)
        if(tag==='wild')add('chaos','Поток хаоса')
        if(sub?.phases&&l>=6)add('lunarBoons','Лунные дары',pb)
        break
    }
  }
  // Multiclassing grants additional ways to use Channel Divinity, not an
  // extra use merely for gaining the same feature again (PHB p. 164).
  const cleric=jobs.find(j=>j.id==='cleric')?.levels||0
  if(cleric>=2||jobs.some(j=>j.id==='paladin'&&j.levels>=3))
    add('channel','Божественный канал',1+countAt(cleric,6,18),'short')
  return resources
}

export function career14(h,scores,originLanguages=[]){
  const jobs=[],counts={},asi=[]
  for(const [index,id] of h.path.entries()){
    if(!counts[id])jobs.push({id,c:byId.get(id)})
    const l=counts[id]=(counts[id]||0)+1
    if(byId.get(id).asi.includes(l))asi.push(index+1)
  }
  for(const job of jobs){
    const {id,c}=job,levels=counts[id]
    const sub=levels>=c.subLevel?(c.sub[h.subclasses?.[id]]||c.sub[0]):null
    const features=[...c.features,...sub?.features||[]].filter(([n])=>n<=levels).sort((a,b)=>a[0]-b[0])
    Object.assign(job,{levels,sub,features})
    if(id==='artificer'&&levels>=2)job.infusedItems=2+countAt(levels,6,10,14,18)
  }
  const opts=classOptions(h,jobs,originLanguages)
  // The reference contains every variant. Only learned options belong on the sheet.
  for(const job of jobs){
    if(job.sub?.id==='rune-knight')
      job.features=job.features.filter(([,name])=>!name.startsWith('Руна ')||opts.choices.some(c=>c.key.startsWith('rune')&&c.value===name))
    if(job.sub?.id==='armorer')
      job.features=job.features.filter(([,name])=>!['Страж','Лазутчик'].includes(name)||name===opts.selected.armorModel)
    if(job.sub?.id==='arcane-archer'){
      const learned=opts.choices.filter(c=>c.key.startsWith('arcaneShot')).map(c=>c.value)
      job.features=job.features.filter(([,name])=>!arcaneShots14.includes(name)||learned.includes(name))
    }
    if(job.sub?.id==='storm-herald')
      job.features=job.features.filter(([,name])=>!Object.values(stormAuras).includes(name)||name===stormAuras[opts.selected.stormAura])
  }
  if(jobs.length>1)for(const {c} of jobs){
    const reason=classRequirement14(c,scores)
    if(reason)opts.warnings.push('Мультикласс · '+c.name+' требует '+reason+'.')
  }
  const mods=scores.map(n=>Math.floor((n-10)/2))
  const rogueExpertise=2*countAt(counts.rogue,1,6)
  const expertise=rogueExpertise+2*countAt(counts.bard,3,10)
  const extra=['barbarian','fighter','paladin','monk','ranger'].some(id=>counts[id]>=5)||
    jobs.some(j=>['valor','swords','bladesinging'].includes(j.sub?.id)&&j.levels>=6||
      ['armorer','battle-smith'].includes(j.sub?.id)&&j.levels>=5)
  const attacks=counts.fighter>=20?4:counts.fighter>=11?3:extra?2:1
  const martialDie=counts.monk?4+2*countAt(counts.monk,5,11,17):0
  const rageDamage=counts.barbarian?2+countAt(counts.barbarian,9,16):0
  const pb=2+Math.floor((h.path.length-1)/4)
  return {jobs,counts,asi,pb,...opts,...spellcasting(jobs,mods,opts.selected),resources:classResources(jobs,mods,pb),
    expertise,rogueExpertise,attacks,martialDie,rageDamage,inspirationDie:counts.bard?inspirationDie(counts.bard):0,sneak:Math.ceil((counts.rogue||0)/2)}
}
