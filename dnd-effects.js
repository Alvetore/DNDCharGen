import {activeMagic,stopFocus,tickSession} from './dnd-session.js'
import {potionDurations,potionBonuses,syncHeroism} from './dnd-potions.js'
import {tickItemPowers} from './dnd-item-powers.js'
import {damageRoll} from './dnd-dice.js'
import {protectionEffects} from './dnd-inscriptions.js'
import {staggerReduction} from './dnd-azeroth-feats.js'
export const damageTypes=['Дробящий','Колющий','Рубящий','Кислота','Огонь','Холод','Электричество','Звук','Яд','Психический','Некротический','Излучение','Силовой']
export const durations={
  ...protectionEffects,
  bless:['Благословение',10,'+1к4 к атакам и спасброскам'],
  bane:['Порча',10,'−1к4 к атакам и спасброскам'],
  shield:['Щит',1,'+5 КЗ'],
  faith:['Щит веры',100,'+2 КЗ'],
  haste:['Ускорение',10,'Удвоенная скорость, +2 КЗ, Преимущество на спасброски Ловкости'],
  slow:['Замедление',10,'Половина скорости, −2 КЗ и спасброски Ловкости'],
  dodge:['Уклонение',1,'Преимущество на спасброски Ловкости при возможности двигаться'],
  willToSurvive:['Воля к жизни',1,'Игнорируете Недееспособность в свой ход'],
  cloakHit:['Плащ ускользания подавлен',1,'До начала следующего хода'],
  perfume:['Парфюм очарования',600,'Обман и Убеждение для влияния на цель в 5 фт.'],
  innate:['Врождённое чародейство',10,'+1 Сл и Преимущество на атаки заклинаниями Чародея'],
  dragonWings:['Крылья дракона',600,'Скорость полёта 60 фт.'],
  seaWrath:['Гнев морей',100,'Эманация вокруг вас'],
  oceanGift:['Дар океана',100,'Эманация вокруг союзника'],
  horsemen:['Всадник Апокалипсиса',100,'Свободный выбор эффекта рун'],
  armorGiant:['Гигантский стан',10,'Увеличенная досягаемость'],
  armorFlight:['Полёт лазутчика',1,'До конца хода, удвоенная скорость'],
  rage:['Ярость',100,'Сопротивление физическому урону, Преимущество на проверки и спасброски Силы'],
  ...potionDurations,
  armor:['Магические доспехи',4800,'Базовый КЗ 13 + Лов без доспехов'],
  longstrider:['Скороход',600,'Скорость +10 футов']
}
export const wardLabels={resist:'Сопротивление',immune:'Иммунитет',weak:'Уязвимость'}
export function readBattle(h,input){
  if(damageTypes.slice(0,3).includes(input.vulnerabilityCurse))h.vulnerabilityCurse=input.vulnerabilityCurse
  for(const [k,[,max]] of Object.entries(durations)){
    const n=input.effects?.[k]
    // The stone need not still be equipped when a doubled potion is loaded.
    const extended=Object.hasOwn(potionDurations,k)&&!['potionEthereal','potionFreedom','potionGrease'].includes(k)
    if(Number.isInteger(n)&&n>0)h.effects[k]=Math.min(n,extended?2*max:max)
  }
  for(const k of Object.keys(wardLabels))if(Array.isArray(input.wards?.[k]))h.wards[k]=damageTypes.filter(t=>input.wards[k].includes(t))
}
export function tickEffects(h,count=1,long=false){
  if(h.beastForm&&(h.beastForm.left-=count)<=0)h.beastForm=null
  tickSession(h,count)
  if(h.system!=='dnd5e14')tickItemPowers(h,count,long)
  for(const k of Object.keys(h.effects))if((h.effects[k]-=count)<=0)delete h.effects[k]
  if(!h.effects.potionFire&&h.choices)delete h.choices.potionFireUses
  if(!h.effects.potionLove&&h.choices)delete h.choices.loveMix
  if(!h.effects.potionDragon&&h.choices)delete h.choices.potionDragonType
  syncHeroism(h)
}
export function damageAfter(d,n,type,roll,source,onDeferred){
  const kind=source?.kind??source
  const spellResistance=kind==='spell'&&d.classic&&(d.effects.spellGuard||d.effects.ancients)
  const trapResistance=source?.trap===true&&d.classic&&d.feats?.some(f=>f.id==='dungeon-delver')
  const missileResistance=kind==='rangedWeapon'&&!d.classic&&d.magicGear.missileShield
  const typed=damageTypes.includes(type)
  if(d.classic&&kind==='overchannel'&&type==='Некротический')return d.wards.weak.includes(type)?2*n:n
  if(typed&&d.wards.immune.includes(type))return 0
  if(!typed&&!staggerReduction(d,source))return spellResistance||trapResistance||missileResistance?Math.floor(n/2):n
  if(type==='Холод'&&d.magicGear.warmth)n=Math.max(0,n-roll(8)-roll(8))
  const mundane=kind==='mundane'&&damageTypes.indexOf(type)<3
  if(mundane&&d.classic&&d.effects.heavyMaster)n=Math.max(0,n-3)
  // In 2024 magic attacks qualify too. Reduce a hit before resistance and vulnerability.
  if(typed&&!d.classic&&d.effects?.armorReduction&&(kind==='attack'||kind==='rangedWeapon'||mundane)&&damageTypes.indexOf(type)<3)
    n=Math.max(0,n-d.pb)
  const reduction=staggerReduction(d,source)
  if(n>0&&reduction){
    onDeferred?.(Math.min(n,reduction))
    n=Math.max(0,n-reduction)
  }
  if(!typed)return missileResistance?Math.floor(n/2):n
  const naturalResistance=mundane&&(d.shape?.conditionalResist||d.effects.avatarBattle)
  const spellWard=d.classic&&damageTypes.indexOf(type)<3&&(
    d.effects.bladeWard&&(mundane||kind==='magicWeapon')||
    d.effects.stoneskin&&(mundane||kind==='nonmagical'))
  if(spellResistance||trapResistance||missileResistance||naturalResistance||spellWard||d.wards.resist.includes(type))n=Math.floor(n/2)
  if(d.wards.weak.includes(type))n*=2
  return n
}
const fixedScores={
  'Gauntlets of Ogre Power':[0,19],'Headband of Intellect':[3,19],'Amulet of Health':[2,19],
  ...Object.fromEntries(Object.entries({Hill:21,Frost:23,Stone:23,Fire:25,Cloud:27,Storm:29}).map(([g,n])=>['Belt of '+g+' Giant Strength',[0,n]]))
}
const ioun=['strength','agility','fortitude','intellect','insight','leadership']
const attuners={Бардом:'bard',Волшебником:'wizard',Жрецом:'cleric',Друидом:'druid',Колдуном:'warlock',Чародеем:'sorcerer',Паладином:'paladin',Следопытом:'ranger',
  Жрец:'cleric',Варвар:'barbarian',Паладин:'paladin'}
export function attunementReason(entry,jobs,gear){
  const requirement=entry.fields['Кем настраивается']||entry.attune&&entry.fields.Классы
  if(!requirement)return ''
  if(requirement==='заклинателем'&&!gear.spellcaster)return 'Для настройки нужно уметь творить хотя бы одно заклинание'
  if(requirement.startsWith('Дварфом')&&!gear.dwarf)return 'Нужно быть Дварфом или настроиться на Пояс дварфов'
  const ids=requirement.split(/, | или /).map(n=>attuners[n])
  if(ids.every(Boolean)&&!jobs.some(j=>ids.includes(j.id)))return 'Нужна настройка · '+requirement
  return ''
}
// Only unconditional resistances belong here. Some cards also list temporary auras.
const resistant=['Boots of the Winterlands','Brooch of Shielding','Cloak of Arachnida','Frost Brand','Staff of Fire','Staff of Frost','Belt of Dwarvenkind','Sword of Kas','Axe of the Dwarvish Lords','Ring of Elemental Command (air)','Ring of Elemental Command (earth)']
const armorBonuses={
  'Demon Armor':[1],
  'Dragon Scale Mail':[1,'48-scale-mail'],
  'Dwarven Plate':[2,'54-plate-armor','50-half-plate-armor'],
  'Efreeti Chain':[3,'52-chain-mail'],
  'Elven Chain':[1,'47-chain-shirt','52-chain-mail'],
  'Glamoured Studded Leather':[1,'45-studded-leather-armor'],
  'Tramontane Armor':[1,'light_armor','medium_armor'],
  'Armor of Invulnerability':[0,'54-plate-armor']
}
const shieldBonuses={'Repulsion Shield':1,'Shield of the Cavalier':2}
for(const n of [1,2,3]){
  armorBonuses['Armor, +'+n]=[n]
  shieldBonuses['Shield, +'+n]=n
}
const attributes=['Сил','Лов','Тел','Инт','Мдр','Хар']
// The general card and the three fixed rarities represent the same item.
const focusTypes=new Map()
for(const [kind,name] of [['wand','Wand of the War Mage'],['rod','Rod of the Pact Keeper']]){
  focusTypes.set(kind==='wand'?name+', +1, +2, or +3':name,{kind,variable:true})
  for(const bonus of [1,2,3])focusTypes.set(name+', +'+bonus,{kind,bonus})
}
export function spellFocus(entry,bonus){
  const type=focusTypes.get(entry.en)
  return type?.variable?{...type,bonus:[1,2,3].includes(bonus)?bonus:1}:type
}
// Equipment IDs are stable across translations. A named weapon may have several bases.
const swords=[14,15,16,20,24,26]
const weaponBases={
  'Axe of the Dwarvish Lords':[13],'Berserker Axe':[11,13,25],Blackrazor:[15],
  'Dagger of Venom':[4],'Dwarven Thrower':[12],'Energy Bow':[33,30],'Executioner’s Axe':[11,13,9,25],
  'Hammer of Thunderbolts':[12,21],'Luck Blade':[...swords,10],'Mace of Smiting':[2],Moonblade:[15,16,20,24,26],
  'Sword of Wounding':swords,'Sword of Life Stealing':swords,'Frost Brand':swords,'Sword of Sharpness':[14,15,16,26],
  'Moon-Touched Sword':swords,'Dancing Sword':[15,16,20,24,26],Oathbow:[30,33],'Lute of Thunderous Thumping':[3],
  'Thunderous Greatclub':[8],'Mace of Disruption':[2],'Javelin of Lightning':[7],'Mace of Terror':[2],
  'Trident of Fish Command':[27],'Sylvan Talon':[4,5,20,24,10,26],"Martialist's Quarterstaff":[1],
  "Sniper's Bracelet":[30,33,31,35,36,38],
  'Quarterstaff of the Acrobat':[1],'Staff of the Adder':[1],'Staff of Adornment':[1],'Rod of Lordly Might':[2],'Scimitar of Speed':[26],
  'Sun Blade':[16],'Sword of Answering':[16],'Sword of Kas':[16],'Sword of Vengeance':swords,
  'Vorpal Sword':[14,15,16,26],'Wand of Orcus':[2],Wave:[27],Whelm:[12],Ebonbane:[16],
  'Grave Reaper':[10],'Mage Breaker':[4],"Namer's Needle":[4],'Thayan Sword':[15,16,26],
  Ashbringer:[15],Frostmourne:[15],Shadowfang:[16],Shalamayne:[15],'Sulfuras, Hand of Ragnaros':[21],
  'Twin Blades of Azzinoth':[26]
}
export function itemBonus({en,kind,fields},selected){
  const wraps=en.match(/^Wraps of Unarmed Power(?:, \+([123]))?$/)
  if(wraps)return {kind:'Unarmed',variable:!wraps[1],bonus:wraps[1]?Number(wraps[1]):[1,2,3].includes(selected)?selected:1}
  const generic=en.match(/^(Weapon|Armor|Shield|Ammunition), \+([123])(, .*)?$/)
  if(generic){
    const variable=!!generic[3]
    return {kind:generic[1],variable,bonus:variable&&[1,2,3].includes(selected)?selected:Number(generic[2])}
  }
  const bonus=Number(fields['Бонус к атакам и урону'])
  const bases=kind==='Посох'?[1]:weaponBases[en]
  if((kind==='Оружие'||bases)&&[1,2,3].includes(bonus))return {kind:'Weapon',bonus,bases}
  if(weaponBases[en]||['Flame Tongue','Adamantine Weapon','Vicious Weapon','Silvered Weapon','Weapon of Warning','Trick Weapon'].includes(en)||en.startsWith('Enspelled Weapon'))
    return {kind:'Weapon',bonus:0,bases}
}
export function eligibleWeapon({entry,enhancement},w){
  if(enhancement.bases)return enhancement.bases.includes(parseInt(w.item.id))
  switch(entry.en){
    case 'Adamantine Weapon':return w.item.group.startsWith('melee')||w.properties.includes('Боеприпас')
    case 'Trick Weapon':case 'Flame Tongue':case 'Defender':return w.item.group.startsWith('melee')
    case 'Life-Sapping Blade':return w.item.group.startsWith('melee')&&w.properties.includes('Фехтовальное')
    case 'Repeating Shot':return w.properties.includes('Боеприпас')
    case 'Returning Weapon':return w.properties.includes('Метательное')
    default:return true
  }
}
// Preserve LSS dice notation and parenthetical notes. Do not silently rewrite
// a multi-part formula that also includes damage of another type.
export function weaponDamage(text,amount){
  const match=text.match(/^(\s*(?:\d{1,2}[кd]\d{1,3}|-?\d{1,4}))(?:\s*([+−-])\s*(\d{1,3}))?(\s*(?:\([^()]*\))?\s*)$/i)
  if(!match)return null
  const n=Number(match[3]||0)*(match[2]&&match[2]!=='+'?-1:1)+amount
  if(Number.isFinite(Number(match[1])))return String(Number(match[1])+n)+match[4]
  return match[1]+(n>0?'+'+n:n||'')+match[4]
}
export function attackDamage(a,classic=false){
  const dice=damageRoll(a.damage)
  if(dice||classic||!(a.weaponKey||a.unarmed||a.properties?.includes('Боеприпас')))return dice
  // A blowgun deals 1 + Dexterity. Roll any riders without inventing a base die.
  const fixed=weaponDamage(a.damage,0)
  if(fixed!==null&&/^-?\d{1,5}$/.test(fixed.trim()))return {count:0,sides:0,bonus:Number(fixed)}
}
const ammoNotes={
  'Walloping Ammunition':'Попадание по существу · Сил Сл 10, при провале падает ничком.',
  'Dispelling Ammunition':'После урона заканчиваются заклинания до 3-го уровня на цели. Боеприпас теряет магию.',
  'Goading Ammunition':'При попадании боеприпас теряет магию. Если нанесён урон, Хар Сл 13, при провале нет реакций до начала следующего хода цели.',
  'Ammunition of Slaying':'Если цель выбранного типа получила урон, Тел Сл 17 · ещё 6к10 силового, при успехе половина. После дополнительного урона боеприпас теряет магию.'
}
// Ammunition is chosen for a single shot. Never change the exported weapon
// or assume an attack hit just because the player rolled its damage.
export function shotWithAmmo(attack,item){
  if(!item?.ammunition||item.away||attack?.ownAmmo||!attack?.properties?.includes('Боеприпас')||!attackDamage(attack))return
  const bonus=item.enhancement?.bonus||0
  const damage=bonus?weaponDamage(attack.damage,bonus):attack.damage
  if(damage===null)return
  const {en,name}=item.entry
  const label=item.enhancement?.variable?'Боеприпас +'+bonus:name
  const ammo={id:item.id,label,note:ammoNotes[en]||'При попадании боеприпас теряет магию.',
    slaying:en==='Ammunition of Slaying',copy:item.copy,quantity:item.quantity}
  return {...attack,attack:attack.attack+bonus,damage,ammo}
}
export function itemResistances({en}){
  if(en==='Armor of Vulnerability')return damageTypes.slice(0,3)
  if(en==='Armor of Resistance'||en==='Ring of Resistance')return damageTypes.slice(3)
  if(en==='Dragon Scale Mail')return ['Кислота','Огонь','Холод','Электричество','Яд']
}
export function gearBonuses(items,scores){
  const boosts=[0,0,0,0,0,0],minimum=[...boosts]
  const mod={pb:0,ac:0,checks:0,saves:0,spell:0,dc:0,dark:0,darkMin:0,initiative:false,perception:false,resist:[],immune:[],languages:[],tools:[]}
  const strongest={}
  const hammer=items.find(m=>m.entry.en==='Hammer of Thunderbolts'&&m.bonded)
  for(const m of items){
    if(m.entry.en==='Staff of Light and Shadow'&&m.bonded){
      const dark=m.staffMode==='Анафема'
      if(m.staffMode){
        const type=dark?'Некротический':'Излучение'
        mod.resist.push(type)
        if(m.active)mod.staffMode=m.staffMode
        m.effect=m.staffMode+' · Сопротивление · '+type+' · '+(!m.active?'возьмите посох в руку для усиления заклинаний':
          dark?'Некромантия 1–5 ур. · к6 выше уровня сохраняет ячейку':'Лечащие заклинания · эффект на уровень выше')
      }else m.effect='Выберите текущее состояние посоха. Меняйте его на рассвете.'
    }
    if(m.active&&m.entry.en==="Philosopher's Stone"){
      mod.mixology=true
      m.effect='Фокусировка создателя · длительность выпитых зелий ×2. Для каждой кости эффекта можно выбрать один из двух бросков. Преобразование сырья равной стоимости за 1 ч., в том числе во время короткого отдыха.'
    }
    if(m.entry.en==='Oathbow'&&m.bonded&&m.weaponMode)mod.oathbow=m.id
    if(m.entry.en==='Thunderous Greatclub'&&m.bonded){
      minimum[0]=Math.max(20,minimum[0])
      m.effect=(m.active?'':m.effect+' · ')+'Сила не ниже 20 при настройке'
    }
    if(m.entry.en==='Berserker Axe'&&m.bonded){
      mod.berserker=m.entry.key
      if(!m.active)m.effect+=' · +1 хит за уровень'
    }
    if(!m.active&&!(m.bonded&&m.entry.en==='Axe of the Dwarvish Lords'))continue
    const {en,fields}=m.entry
    const power=m.activation
    if(power?.left){
      if(power.xray)mod.xray=30
      if(power.sight)mod.truesight=Math.max(mod.truesight||0,power.sight)
      if(power.invisible)mod.invisible=true
      if(power.flight)mod.flight=Math.max(mod.flight||0,power.flight)
      if(power.speedMin)mod.speedMin=power.speedMin
      if(power.waterBreathing)mod.waterBreathing=true
      if(power.hearing)mod.hearing=true
      if(power.hover)mod.flightHover=true
      if(power.split)mod.speedBoots=true
    }
    if(m.enhancement?.kind==='Unarmed'){
      const old=mod.wraps
      const duplicate='Бонусы обмоток не складываются'
      if(old&&old.enhancement.bonus>=m.enhancement.bonus){m.effect=duplicate;continue}
      if(old)old.effect=duplicate
      mod.wraps=m
      m.effect='Безоружный удар · +'+m.enhancement.bonus+' к атаке и урону · можно выбрать Силовой урон'
      continue
    }
    if(m.focus){
      const {kind,bonus}=m.focus
      const other=strongest[kind]
      const duplicate=kind==='rod'?'Бонусы жезлов не складываются':'Бонусы палочек не складываются'
      if(other&&other.focus.bonus>=bonus){m.effect=duplicate;continue}
      if(other)other.effect=duplicate
      strongest[kind]=m
      m.effect='+'+bonus+(kind==='rod'?' к атакам и Сл заклинаний колдуна':' к атакам заклинаниями · игнорируете укрытие наполовину')
      continue
    }
    const effects=m.active?[]:[m.effect]
    const add=(k,n,label)=>{mod[k]+=n;effects.push('+'+n+' '+label)}
    for(const [key,field] of [['spell','Атаки заклинаниями'],['dc','Сл заклинаний']]){
      const bonus=Number(fields[field])
      if(Number.isInteger(bonus)&&bonus>0)add(key,bonus,key==='spell'?'к атакам заклинаниями':'к Сл заклинаний')
    }
    if(fixedScores[en]){
      const [i,value]=fixedScores[en]
      const n=hammer&&i===0?Math.min(30,value+4):value
      minimum[i]=Math.max(n,minimum[i])
      effects.push(attributes[i]+' не ниже '+n+(n!==value?' с Молотом грома':''))
    }
    const index=en==='Belt of Dwarvenkind'||en==='Axe of the Dwarvish Lords'?2:ioun.findIndex(k=>en==='Ioun Stone ('+k+')')
    if(index>=0){boosts[index]+=2;effects.push('+2 '+attributes[index]+' до 20')}
    if(resistant.includes(en)&&fields.Сопротивление){
      const types=fields.Сопротивление.replace('Силовое поле','Силовой').split(', ')
      mod.resist.push(...types)
      effects.push('Сопротивление · '+types.join(', '))
    }
    switch(en){
      case 'Veteran’s Cane':if(power.left)mod.cane=true;break
      case 'Lucky Foot':
        mod.foot=m
        effects.push('При 1 на к20 проверки или спасброска можно однократно перебросить эту кость. Лапка уничтожается.')
        break
      case 'Dream Weaver':
        mod.weaver=m
        effects.push('Гобелен на стене в 30 фт. · в Бессознательном состоянии Преимущество на спасброски Инт, Мдр, Хар. Сохраняет имя и облик того, кто наложил на вас Грёзы.')
        if(m.dream)effects.push('Вместо к20 · '+m.dream)
        break
      case 'Perfume of Bewitching':effects.push('Магия · на час Преимущество на Обман и Убеждение для влияния на цель в 5 фт. Одно применение.');break
      case 'Talisman of the Sphere':mod.talisman=true;effects.push('Преимущество на управление Сферой аннигиляции. В начале хода под контролем можно переместить её действием Магия.');break
      case 'Sphere of Annihilation':effects.push('Магия в 60 фт. · контроль до начала следующего хода. При входе сферы в пространство цели Ловкость Сл 19. При 0 хитов цель уничтожена, вещи остаются.');break
      case 'Boots of the Winding Path':mod.winding=true;effects.push('Бонусное действие · телепортация в видимое свободное место в 15 фт., где вы уже были в этот ход');break
      case 'Lock of Trickery':mod.lock=true;effects.push('Один ключ · при взломе Помеха на проверку Ловкости');break
      case 'Orb of Divination Detection':mod.detectDivination=true;effects.push('Фокусировка · ярко-зелёное свечение, если вы цель заклинания Прорицания');break
      case 'Orb of Direction':mod.direction=true;effects.push('Магическая фокусировка · действием Магия определите магнитный север, если он есть');break
      case 'Orb of Time':mod.timeOrb=true;effects.push('Магическая фокусировка · действием Магия определите часть суток на Материальном плане');break
      case 'Enduring Spellbook':mod.enduring=true;effects.push('Огонь, вода и время не повреждают книгу и её записи');break
      case 'Clothes of Mending':mod.mending=true;effects.push('Одежда сама устраняет износ, кроме уничтоженных частей');break
      case 'Ersatz Eye':mod.eye=true;effects.push('Установка и извлечение действием Магия. Заменяет утраченный глаз. При жизни нельзя снять против воли.');break
      case 'Tankard of Sobriety':mod.sobriety=true;effects.push('Обычный алкоголь из кружки не пьянит. Яды и магические жидкости действуют как обычно.');break
      case 'Cloak of Displacement':
        mod.displacement=true
        effects.push('Атаки по вам с Помехой, пока Скорость не равна 0. После урона эффект пропадает до начала вашего следующего хода.')
        break
      case 'Gloves of Missile Snaring':
        mod.snaring=true
        effects.push('Реакция со свободной рукой · дальнобойное или метательное оружие, уменьшение урона на 1к10 + Ловкость')
        break
      case "Thief's Thimble":
        mod.thimble=m
        effects.push('Урон вызванной вами ловушки сначала получает напёрсток · '+m.trapHp+'/30 хитов')
        break
      case "Thespian's Playbill":
        mod.playbill=true
        effects.push('Изучение · добавьте к проверке Интеллекта модификатор Харизмы, минимум +1')
        break
      case 'Nature’s Mantle':
        mod.natureMantle=true
        effects.push('Фокусировка Друида и Следопыта. В Слабо заслонённой области можно спрятаться Бонусным действием даже на виду.')
        break
      case 'Ring of Regeneration':
        m.regenerate='ring'
        effects.push('1к6 хитов за каждые 10 минут при наличии хотя бы 1 хита. Восстановление части тела за 1к6 + 1 дней при непрерывном соблюдении условия.')
        break
      case 'Ioun Stone (regeneration)':
        m.regenerate='stone'
        effects.push('15 хитов за полный час на орбите при наличии хотя бы 1 хита')
        break
      case 'Ioun Stone (absorption)':case 'Ioun Stone (greater absorption)':
        effects.push('Реакция · отмена заклинания до '+m.absorbLimit+' ур. · поглощено '+m.absorbed+'/20 уровней')
        break
      case 'Ring of Feather Falling':mod.featherFall=true;effects.push('Спуск 60 фт. за раунд без урона от падения');break
      case 'Ring of Mind Shielding':mod.mindShield=true;effects.push(power.note);break
      case 'Ring of Dedicated Focus':effects.push('При провале спасброска концентрации можно добавить 1 или 2 Кости хитов');break
      case "Scholar's Anchoring Bangle":
        mod.study=true
        effects.push('Изучение · проверка Интеллекта с владением навыком, можно заменить 1–9 на 10. Реакция при провале концентрации до рассвета.')
        break
      case "Boon Companions' Bands":effects.push('Защитите владельца второго кольца от своего эффекта по области. Применение общее для пары.');break
      case 'Spell Component Ring':
        mod.componentRing=m
        effects.push(m.component?'Без свободной руки для материального компонента · '+m.component.name:'Вставьте компонент подготовленного заклинания действием Магия')
        break
      case 'Ioun Stone (sustenance)':mod.sustenance=true;effects.push('Пока камень на орбите, можно обходиться без еды и питья');break
      case 'Amulet of Proof against Detection and Location':mod.nondetection=true;effects.push('Защита от прорицания и магических сенсоров');break
      case 'Dread Helm':mod.dreadHelm=true;effects.push('Глаза светятся красным, остальное лицо скрыто в тени');break
      case 'Manifold Tool':
        if(m.tool)mod.tools.push(m.tool)
        effects.push(m.tool?'Владение при использовании · '+m.tool:'Действие Магия · выберите форму инструмента')
        break
      case 'Berserker Axe':effects.push('+1 хит за уровень');break
      case 'Ebonbane':mod.magicGuard=true;effects.push('Преимущество на спасброски против магии');break
      case 'Ring of Protection':case 'Cloak of Protection':mod.ac++;mod.saves++;effects.push('+1 КЗ и спасброски');break
      case 'Bracers of Defense':mod.bracers=m;break
      case 'Stone of Good Luck (Luckstone)':mod.checks++;mod.saves++;effects.push('+1 проверки и спасброски');break
      case 'Ioun Stone (protection)':add('ac',1,'КЗ');break
      case 'Rod of Alertness':case 'Ioun Stone (awareness)':mod.perception=true;mod.initiative=true;effects.push('Преимущество на Инициативу и Восприятие');break
      case 'Ioun Stone (mastery)':add('pb',1,'бонус владения');break
      case 'Wand of Orcus':add('ac',3,'КЗ');break
      case 'Luck Blade':case 'Robe of Stars':add('saves',1,'спасброски');break
      case 'Staff of Power':add('ac',2,'КЗ');add('saves',2,'спасброски');break
      case 'Robe of the Archmagi':mod.robe=true;effects.push('Преимущество на спасброски против магии');break
      case 'Robe of Thayan Arcana':mod.spellFuel=true;effects.push('На костях урона заклинания можно считать 1 за 2');break
      case 'Scarab of Protection':add('ac',1,'КЗ');mod.spellGuard=true;effects.push('Преимущество на спасброски против заклинаний');break
      case 'Mantle of Spell Resistance':case 'Ring of Spell Turning':case 'Staff of the Magi':
        mod.spellGuard=true
        effects.push('Преимущество на спасброски против заклинаний')
        break
      case 'Spellguard Shield':mod.spellguardShield=m;break
      case 'Arrow-Catching Shield':mod.arrowShield=m;break
      case 'Holy Avenger':mod.magicGuard=true;effects.push('В руке · Преимущество на спасброски против магии');break
      case 'Blackrazor':mod.blackrazor=true;effects.push('Слепое зрение 30 фт. · иммунитет к испугу и очарованию');break
      case 'Wave':mod.initiative=mod.waterBreathing=true;effects.push('Преимущество на Инициативу · дыхание под водой');break
      case 'Diamond Staff':mod.arcana=true;effects.push('Преимущество на проверки Тайной магии');break
      case 'Periapt of Wound Closure':mod.woundClosure=true;effects.push('Кости хитов лечат вдвое больше · провал спасброска от смерти можно заменить на успех');break
      case 'Periapt of Health':mod.poisonGuard=true;effects.push('Преимущество на спасброски от Отравления');break
      case 'Axe of the Dwarvish Lords':
        mod.tools.push('Инструменты пивовара','Инструменты каменщика','Инструменты кузнеца')
        mod.immune.push('Яд')
        effects.push('Инструменты пивовара, каменщика и кузнеца','Иммунитет к урону Ядом')
        add('dark',60,'фт. Тёмного зрения')
        break
      case 'Goggles of Night':add('dark',60,'фт. Тёмного зрения');break
      case 'Belt of Dwarvenkind':
        mod.languages.push('Дварфийский')
        mod.darkMin=Math.max(mod.darkMin,60)
        mod.poisonGuard=true
        effects.push('Дварфийский язык','Тёмное зрение от 60 фт.')
        break
      case 'Robe of Eyes':
        mod.truesight=120
        mod.darkMin=Math.max(mod.darkMin,120)
        effects.push('Тёмное и истинное зрение 120 фт.','Преимущество на Восприятие зрением')
        break
      case 'Helm of Domination':mod.truesight=120;effects.push('Истинное зрение 120 фт.');break
      case 'Eyes of Minute Seeing':
        mod.darkMin=Math.max(mod.darkMin,1)
        effects.push('В пределах 1 фт. · Тёмное зрение и Преимущество на Анализ при осмотре')
        break
      case 'Eyes of the Eagle':effects.push('Преимущество на Восприятие зрением');break
      case 'Bracers of Archery':mod.bows=true;effects.push('Короткий и длинный луки · владение и +2 к урону');break
      case 'Sentinel Shield':mod.sentinel=m;break
      case 'Weapon of Warning':case 'Helm of Awareness':mod.initiative=true;effects.push('Преимущество на Инициативу');break
      case 'Gloves of Thievery':mod.hands=5;effects.push('+5 Ловкость рук');break
      case 'Ring of Warmth':mod.warmth=true;effects.push('Урон холодом −2к8');break
      case 'Cloak of Elvenkind':case 'Boots of Elvenkind':mod.stealth=true;effects.push('Преимущество на Скрытность');break
      case 'Cloak of the Bat':mod.stealth=true;effects.push('Преимущество на Скрытность','Полёт 40 фт. в темноте или тусклом свете, пока держите края плаща');break
      case 'Ring of Candor':mod.insight=5;effects.push('+5 Проницательность');break
      case 'Eyes of Deceit':mod.deceit=5;effects.push('+5 Обман');break
      case 'Periapt of Proof against Poison':mod.immune.push('Яд');mod.poisonProof=true;effects.push('Иммунитет к Яду и Отравлению');break
      case 'Crown of Horns':mod.immune.push('Некротический');effects.push('Иммунитет к Некротическому урону');break
      case 'Ring of Elemental Command (fire)':mod.immune.push('Огонь');mod.languages.push('Игнан');effects.push('Иммунитет к Огню','Игнан');break
      case 'Ring of Elemental Command (earth)':mod.languages.push('Терран');effects.push('Терран','Сквозь землю и камень как по труднопроходимой местности');break
      case 'Staff of the Spirit Aegis':mod.resist.push('Некротический');effects.push('Сопротивление · Некротический');break
      case 'Boots of Striding and Springing':mod.stride=true;effects.push('Скорость от 30 фт., раз в ход прыжок до 30 фт. за 10 фт. движения');break
      case 'Ring of Elemental Command (air)':mod.hover=true;mod.languages.push('Ауран');effects.push('Ауран','Полёт со скоростью ходьбы и парение');break
      case 'Ring of Elemental Command (water)':case 'Cloak of the Manta Ray':
        if(en==='Ring of Elemental Command (water)'){mod.languages.push('Акван');effects.push('Акван')}
        mod.swim=60
        mod.waterBreathing=true
        effects.push('Плавание 60 фт. · дыхание под водой')
        break
      case 'Necklace of Adaptation':mod.adaptation=mod.poisonGuard=true;effects.push('Дыхание в любой среде','Преимущество на спасброски от Отравления');break
      case 'Cloak of Arachnida':mod.climb=true;effects.push('Лазание со скоростью ходьбы · стены и потолок, руки свободны');break
      case 'Slippers of Spider Climbing':mod.climb=true;effects.push('Лазание со скоростью ходьбы · нескользкие стены и потолок, руки свободны');break
      case 'Gloves of Swimming and Climbing':
        mod.climb=mod.swimAtSpeed=true
        effects.push('Лазание и плавание со скоростью ходьбы · +5 к Атлетике только для них')
        break
      case 'Ring of Free Action':mod.freeAction=true;effects.push('Без штрафа за труднопроходимую местность · магия не замедляет, не опутывает и не парализует');break
      case 'Ring of Swimming':mod.swim=Math.max(40,mod.swim||0);effects.push('Плавание 40 фт.');break
    }
    if(effects.length)m.effect=effects.join(' · ')
  }
  mod.spell+=strongest.wand?.focus.bonus||0
  mod.rod=strongest.rod
  scores.forEach((v,i)=>scores[i]=Math.max(v,Math.min(20,v+boosts[i]),minimum[i]))
  return mod
}
const classResistances={
  'Некромант':[3,'Некротический'],'Пси-воин':[10,'Психический'],'Великий древний':[10,'Психический'],
  'Небожитель':[6,'Излучение'],'Нежить':[10,'Некротический'],'Зимний ходок':[3,'Холод'],
  'Домен войны':[17,'Дробящий','Колющий','Рубящий'],
  'Аберрантное чародейство':[6,'Психический'],'Алхимик':[15,'Кислота','Яд']
}
// One worn suit and one shield. A generic +N entry and a named item may
// describe the very same piece of equipment in an imported inventory.
function equippedArmor(gear,inv,resist,immune){
  const slots={}
  function choose(slot,item,bonus){
    const previous=slots[slot]
    const message='Бонусы к КЗ одного предмета не складываются'
    if(previous&&previous.bonus>=bonus){item.effect=message;return}
    if(previous)previous.item.effect=previous.item.effect.replace('+'+previous.bonus+' КЗ',message)
    slots[slot]={item,bonus}
    item.effect='+'+bonus+' КЗ'
  }
  for(const item of gear.items){
    if(!item.active)continue
    const en=item.entry.en
    if(item.resistances){
      const needsArmor=(en==='Armor of Resistance'||en==='Armor of Vulnerability')&&!inv.worn
      const valid=!needsArmor&&(en!=='Dragon Scale Mail'||inv.worn?.id==='48-scale-mail')
      if(valid&&item.resistance)resist.push(item.resistance)
      if(en!=='Dragon Scale Mail')item.effect=needsArmor?'Выберите доспех в снаряжении':
        item.resistance?'Сопротивление · '+item.resistance:'Укажите тип сопротивления'
    }
    if(en==='Mithral Armor'||en==='Adamantine Armor'){
      const valid=inv.heavy||inv.worn?.group==='medium_armor'&&inv.worn.name!=='Шкурный доспех'
      if(!valid)item.effect='Выберите средний (кроме шкурного) или тяжёлый доспех'
      else if(en==='Adamantine Armor'){
        gear.adamantine=true
        item.effect='Критические попадания по вам считаются обычными'
      }else{
        inv.slow=inv.noisy=false
        item.effect='Без требования Силы и помехи к Скрытности'
      }
    }
    if(en==='Shield of Missile Attraction'){
      if(inv.shield)gear.missileShield=true
      item.effect=inv.shield?'Сопротивление урону от атак дальнобойным оружием · перенаправление атак по проклятию отмечайте вручную':'Выберите щит в снаряжении'
    }
    if(en==='Mariner’s Armor'){
      if(inv.worn)gear.swimAtSpeed=true
      item.effect=inv.worn?'Плавание со скоростью ходьбы':'Выберите доспех в снаряжении'
    }
    if(en==='Cast-Off Armor'||en==='Armor of Gleaming'||en==='Smoldering Armor'){
      item.effect=!inv.worn?'Выберите доспех в снаряжении':inv.worn.name+' · '+(
        en==='Cast-Off Armor'?'Действие Магия · мгновенно снимите доспех':
        en==='Armor of Gleaming'?'Никогда не пачкается':'Безвредные струйки дыма без запаха')
    }
    if(!inv.shield&&(en==='Shield of Expression'||en==='Animated Shield')){
      item.effect='Сначала возьмите щит в руку'
      delete item.details
    }
    if(en==='Spell-Fueling Armor'){
      if(inv.worn)gear.spellFuel=true
      item.effect=inv.worn?'На костях урона заклинания можно считать 1 за 2 · восстановление ячеек раз до рассвета':'Выберите доспех в снаряжении'
    }
    if(armorBonuses[en]||item.enhancement?.kind==='Armor'){
      const [bonus,...types]=armorBonuses[en]||[item.enhancement.bonus]
      if(!inv.worn||types.length&&!types.includes(inv.worn.id)&&!types.includes(inv.worn.group)){
        item.effect='Выберите подходящий доспех в снаряжении'
        continue
      }
      if(bonus)choose('armor',item,bonus)
      if(en==='Demon Armor'){
        gear.demonClaws=true
        gear.languages.push('Язык Бездны')
        item.effect+=' · Язык Бездны · +1 к атаке и урону Безоружным ударом, когти 1к8 рубящего'
      }
      if(en==='Dragon Scale Mail')item.effect+=item.resistance?' · сопротивление · '+item.resistance:' · укажите стихию'
      if(en==='Efreeti Chain'){
        immune.push('Огонь')
        gear.languages.push('Первичный')
        item.effect+=' · иммунитет к Огню · Первичный язык'
      }
      if(en==='Elven Chain'){
        inv.untrained=false
        item.effect+=' · тренированность с этим доспехом'
      }
      if(en==='Armor of Invulnerability'){
        resist.push(...damageTypes.slice(0,3))
        item.effect='Сопротивление · Дробящий, Колющий, Рубящий'
      }
    }
    if(shieldBonuses[en]||item.enhancement?.kind==='Shield'){
      const valid=inv.shield&&inv.training.shield
      if(valid)choose('shield',item,shieldBonuses[en]||item.enhancement.bonus)
      else item.effect='Нужен щит и тренированность'
    }
  }
  gear.ac+=(slots.armor?.bonus||0)+(slots.shield?.bonus||0)
}
export function battle(h,r,inv,gear,mods,traits,jobs,hp,advances=[],exhaustion=h.exhaustion){
  if(h.damage>=hp)delete h.effects.potionGas
  const conditions=new Set(h.conditions)
  if(gear.hearing)conditions.delete('deafened')
  if(conditions.has('unconscious'))conditions.add('prone')
  if(['paralyzed','stunned','petrified','unconscious'].some(k=>conditions.has(k)))conditions.add('incapacitated')
  if(h.effects.willToSurvive){
    if(traits.includes('Воля к жизни')&&h.damage<hp&&!conditions.has('unconscious')&&exhaustion<6)conditions.delete('incapacitated')
    else delete h.effects.willToSurvive
  }
  const locked=['grappled','restrained','paralyzed','petrified','unconscious'].some(k=>conditions.has(k))
  const breaksFocus=traits.includes('Дар железного разума')?
    conditions.has('unconscious')||conditions.has('petrified'):conditions.has('incapacitated')
  if(h.focus&&(breaksFocus||h.effects.rage||exhaustion>=6))stopFocus(h)
  if(h.effects.seaWrath||h.effects.oceanGift){
    const sea=jobs.find(j=>j.sub?.name==='Круг моря')
    if(!sea||conditions.has('incapacitated')||h.damage>=hp||exhaustion>=6){
      delete h.effects.seaWrath
      delete h.effects.oceanGift
    }else if(sea.levels<14)delete h.effects.oceanGift
  }
  const {effects:fx,bonuses}=activeMagic(h)
  if(inv.heavy&&traits.includes('Мастер тяжёлых доспехов'))fx.armorReduction=true
  if(gear.spellguardShield){
    if(inv.shield)gear.magicGuard=true
    gear.spellguardShield.effect=inv.shield?'Преимущество на спасброски против магии · атаки заклинаниями по вам с Помехой':'Выберите щит в снаряжении'
  }
  if(gear.arrowShield){
    if(inv.shield)gear.rangedAC=2
    gear.arrowShield.effect=inv.shield?'+2 КЗ только против дальнобойных атак':'Выберите щит в снаряжении'
  }
  if(gear.spellGuard||gear.robe||gear.magicGuard)fx.spellGuard=true
  if(gear.robe||gear.magicGuard)fx.circle=true
  const resist=[...h.wards.resist,...gear.resist],immune=[...h.wards.immune,...gear.immune]
  potionBonuses(fx,gear,resist)
  if(gear.invisible)fx.greater=true
  if(fx.invisible||fx.greater)conditions.add('invisible')
  const aura=jobs.some(j=>j.id==='paladin'&&j.levels>=6)?Math.max(1,mods[5]):0
  const auraBonus=h.choices.aura==='off'||conditions.has('incapacitated')||h.damage>=hp||exhaustion>=6?0:aura
  const conditionImmunity=new Set()
  if(fx.potionGas)conditionImmunity.add('prone')
  if(gear.blackrazor||gear.exalted){
    conditionImmunity.add('charmed')
    conditionImmunity.add('frightened')
  }
  if(auraBonus&&jobs.some(j=>j.c.deathKnight&&j.levels>=7))resist.push('Холод','Некротический','Психический')
  for(const {id,sub,levels,special} of jobs){
    const name=sub?.name,rule=classResistances[name]
    if(rule&&levels>=rule[0])resist.push(...rule.slice(1))
    if(special.resistance)resist.push(special.resistance)
    if(auraBonus&&name==='Клятва древних'&&levels>=7)resist.push('Некротический','Психический','Излучение')
    if(auraBonus&&special.auraWard)resist.push(special.auraWard)
    if(name==='Круг моря'&&levels>=10&&fx.seaWrath)resist.push('Звук','Холод','Электричество')
    if(special.wildRage==='Медведь'&&fx.rage)resist.push('Кислота','Огонь','Холод','Электричество','Звук','Яд')
    if(name==='Путь стихий'&&levels>=10&&fx.rage)resist.push('Огонь','Холод','Электричество')
    if(name==='Алхимик'&&levels>=15||name==='Круг земли'&&levels>=10)conditionImmunity.add('poisoned')
    if(name==='Баннерет'&&levels>=18||name==='Путь берсерка'&&levels>=6&&fx.rage){
      conditionImmunity.add('charmed')
      conditionImmunity.add('frightened')
    }
    if(name==='Архифея'&&levels>=10||auraBonus&&name==='Клятва преданности'&&levels>=7)conditionImmunity.add('charmed')
    if(auraBonus&&id==='paladin'&&levels>=10)conditionImmunity.add('frightened')
  }
  for(const b of bonuses)if(b.kind==='energy')resist.push(b.choice)
  if(fx.stoneskin)resist.push('Дробящий','Колющий','Рубящий')
  if(fx.purity)resist.push('Яд')
  if(fx.moonlight)resist.push('Излучение')
  if(fx.invulnerable)immune.push(...damageTypes)
  if(conditions.has('petrified')||fx.resistance)resist.push(...damageTypes)
  if(fx.rage)resist.push(...damageTypes.slice(0,3))
  const innate={aasimar:['Некротический','Излучение'],dwarf:['Яд'],warforged:['Яд'],dhampir:['Некротический'],flamekin:['Огонь'],rimekin:['Холод'],kalashtar:['Психический'],
    'wow/dwarf':['Яд'],'wow/earthen':['Яд'],'wow/worgen':['Некротический'],'wow/forsaken':['Некротический'],'wow/vulpera':['Огонь']}
  if(innate[r.id])resist.push(...innate[r.id])
  if(['dwarf','warforged','wow/dwarf','wow/earthen'].includes(r.id)||r.id==='wow/gnome'&&h.line===1)
    gear.poisonGuard=true
  if(r.id==='wow/draenei')resist.push(['Некротический','Яд','Излучение','Огонь'][h.line])
  if(r.id==='wow/gnome'&&h.line===1)resist.push('Яд')
  const taunka=r.id==='wow/tauren'&&h.line===2
  if(taunka)resist.push('Холод')
  if(r.name==='Дженази')resist.push(['Огонь','Кислота',null,'Электричество'][h.line])
  if(r.id==='tiefling')resist.push(['Огонь','Яд','Некротический'][h.line])
  if(r.id==='dragonborn')resist.push(damageTypes.find(t=>r.options[h.line].endsWith(t.toLowerCase())))
  if(r.id==='reborn')resist.push(['Некротический','Холод','Яд'].includes(h.choices.rebornWard)?h.choices.rebornWard:'Некротический')
  if(traits.includes('Дар опаляющего рассвета'))immune.push('Излучение')
  if(traits.includes('Дар устрашения'))conditionImmunity.add('frightened')
  if(traits.includes('Дар пьющего души'))resist.push('Холод','Некротический')
  if(traits.includes('Метка бури'))resist.push('Электричество')
  if(traits.includes('Дар неистовой бури'))(h.damage*2>=hp?immune:resist).push('Звук','Электричество')
  if(traits.includes('Дар владения ядами'))immune.push('Яд')
  if(gear.poisonProof||traits.includes('Дар владения ядами'))conditionImmunity.add('poisoned')
  for(const key of conditionImmunity)conditions.delete(key)
  if(traits.includes('Дар отчаянного упорства')&&h.damage*2>=hp)resist.push(...damageTypes.filter(t=>t!=='Силовой'))
  for(const a of advances)if(['Сопротивление заклинаниям','Дар сопротивления энергии'].includes(a.feat.name)&&!a.blocked.has(a.feat.name))
    for(const choice of [a.variant,a.secondary])if(choice?.value)resist.push(choice.value)
  const judgment=gear.items.find(m=>m.active&&m.entry.en==='Judgment Armor')
  if(judgment){
    if(inv.worn?.id==='54-plate-armor'){
      gear.judgment=true
      judgment.effect='Обнаружение добра и зла и Защита от добра и зла · без концентрации'+
        (auraBonus?' · защита также действует на выбранных существ в вашей Ауре защиты':'')
    }else judgment.effect='Выберите Латный доспех в снаряжении'
  }
  equippedArmor(gear,inv,resist,immune)
  if(gear.sentinel){
    if(inv.shield)gear.perception=gear.initiative=true
    gear.sentinel.effect=inv.shield?'Преимущество на Инициативу и Восприятие':'Выберите щит в снаряжении'
  }
  if(gear.bracers){
    if(inv.free)gear.ac+=2
    gear.bracers.effect=inv.free?'+2 КЗ':'Снимите доспех и щит для бонуса'
    delete gear.bracers
  }
  if(!inv.worn&&(gear.robe||fx.armor)){
    const base=(gear.robe?15:13)+mods[1]+(inv.shield&&inv.training.shield?2:0)+Number(r.id==='warforged')
    inv.ac=Math.max(inv.ac,base)
  }
  inv.ac+=Number(taunka)+(fx.haste?2:0)+(fx.faith?2:0)+(fx.shield?5:0)-(fx.slow?2:0)
  for(const b of bonuses)if(b.scope==='ac')inv.ac+=b.value
  const weak=[...h.wards.weak]
  if(h.vulnerabilityCurse)for(const t of damageTypes.slice(0,3))if(t!==h.vulnerabilityCurse&&!weak.includes(t))weak.push(t)
  return {conditions,conditionImmunity,locked,effects:fx,bonuses,aura,auraBonus,wards:{resist:damageTypes.filter(t=>resist.includes(t)),immune:damageTypes.filter(t=>immune.includes(t)),weak}}
}
export function rollEffects(d,{attack,save,initiative,stat,key}){
  const {conditions:s,effects:fx,magicGear:g}=d
  const autoFail=save&&stat<=1&&(s.has('paralyzed')||s.has('stunned')||s.has('unconscious'))
  const check=!save&&!attack
  const death=!d.classic&&save&&stat===undefined
  const advantage=d.classic&&fx.foresight||death&&(d.r.id==='reborn'||d.traits.includes('Стойкий'))||!d.classic&&save&&stat>=3&&d.r.id==='wow/gnome'&&d.r.traits.includes('Гномья хитрость')||
    check&&key==='Тайная магия'&&(g.arcana||d.sphereControl&&g.talisman)||save&&stat<=2&&fx.potionGas||
    save&&stat>=3&&g.weaver&&s.has('unconscious')||check&&d.influence&&fx.perfume&&['Обман','Убеждение'].includes(key)||
    !d.classic&&initiative&&s.has('invisible')||check&&key==='Скрытность'&&(g.stealth||d.armorer?.stealth)||attack&&s.has('invisible')||initiative&&g.initiative||check&&key==='Восприятие'&&g.perception||
    !attack&&stat===0&&d.armorer?.enlarged&&d.armorer.perfect||
    attack&&(attack.innate||attack.sworn||fx.faerie||fx.mark&&d.counts.ranger>=17)||save&&(fx.aura||stat===4&&fx.hope)||
    check&&fx.mark&&['Восприятие','Выживание'].includes(key)||!attack&&stat===0&&fx.large||
    !attack&&stat===0&&fx.rage||save&&stat===1&&(fx.haste||(fx.evasion||fx.dodge&&d.speed)&&!s.has('incapacitated'))
  const disadvantage=!d.classic&&g.berserker&&attack?.item&&attack.weaponKey!==g.berserker||
    !d.classic&&g.oathbow&&(attack?.item||attack?.weaponId||attack?.armorer)&&attack.weaponId!==g.oathbow||
    check&&stat===1&&g.lock&&d.pickingLock||
    death&&d.traits.includes('Касание смерти')||attack&&(s.has('blinded')||s.has('prone')||s.has('restrained'))||!attack&&stat===0&&fx.small||
    !save&&s.has('poisoned')||!d.classic&&initiative&&(s.has('incapacitated')||s.has('surprised'))||save&&stat===1&&s.has('restrained')
  return {autoFail,advantage,disadvantage}
}
