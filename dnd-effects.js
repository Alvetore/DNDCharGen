import {activeMagic,stopFocus,tickSession} from './dnd-session.js'
export const damageTypes=['Дробящий','Колющий','Рубящий','Кислота','Огонь','Холод','Электричество','Звук','Яд','Психический','Некротический','Излучение','Силовой']
export const durations={
  bless:['Благословение',10,'+1к4 к атакам и спасброскам'],
  bane:['Порча',10,'−1к4 к атакам и спасброскам'],
  shield:['Щит',1,'+5 КЗ'],
  faith:['Щит веры',100,'+2 КЗ'],
  haste:['Ускорение',10,'Удвоенная скорость, +2 КЗ, Преимущество на спасброски Ловкости'],
  slow:['Замедление',10,'Половина скорости, −2 КЗ и спасброски Ловкости'],
  dodge:['Уклонение',1,'Преимущество на спасброски Ловкости при возможности двигаться'],
  innate:['Врождённое чародейство',10,'+1 Сл и Преимущество на атаки заклинаниями Чародея'],
  dragonWings:['Крылья дракона',600,'Скорость полёта 60 фт.'],
  rage:['Ярость',100,'Сопротивление физическому урону, Преимущество на проверки и спасброски Силы'],
  resistance:['Неуязвимость · зелье',10,'Сопротивление всем типам урона'],
  armor:['Магические доспехи',4800,'Базовый КЗ 13 + Лов без доспехов'],
  longstrider:['Скороход',600,'Скорость +10 футов']
}
export const wardLabels={resist:'Сопротивление',immune:'Иммунитет',weak:'Уязвимость'}
export function readBattle(h,input){
  for(const [k,[,max]] of Object.entries(durations)){
    const n=input.effects?.[k]
    if(Number.isInteger(n)&&n>0)h.effects[k]=Math.min(n,max)
  }
  for(const k of Object.keys(wardLabels))if(Array.isArray(input.wards?.[k]))h.wards[k]=damageTypes.filter(t=>input.wards[k].includes(t))
}
export function tickEffects(h,count=1){
  if(h.beastForm&&(h.beastForm.left-=count)<=0)h.beastForm=null
  tickSession(h,count)
  for(const k of Object.keys(h.effects))if((h.effects[k]-=count)<=0)delete h.effects[k]
}
export function damageAfter(d,n,type,roll,source){
  const kind=source?.kind??source
  const spellResistance=kind==='spell'&&d.classic&&(d.effects.spellGuard||d.effects.ancients)
  const trapResistance=source?.trap===true&&d.classic&&d.feats?.some(f=>f.id==='dungeon-delver')
  if(!damageTypes.includes(type))return spellResistance||trapResistance?Math.floor(n/2):n
  if(d.classic&&kind==='overchannel'&&type==='Некротический')return d.wards.weak.includes(type)?2*n:n
  if(d.wards.immune.includes(type))return 0
  if(type==='Холод'&&d.magicGear.warmth)n=Math.max(0,n-roll(8)-roll(8))
  const mundane=kind==='mundane'&&damageTypes.indexOf(type)<3
  if(mundane&&d.classic&&d.effects.heavyMaster)n=Math.max(0,n-3)
  // In 2024 magic attacks qualify too. Reduce a hit before resistance and vulnerability.
  if(!d.classic&&d.effects?.armorReduction&&(kind==='attack'||mundane)&&damageTypes.indexOf(type)<3)
    n=Math.max(0,n-d.pb)
  const naturalResistance=mundane&&(d.shape?.conditionalResist||d.effects.avatarBattle)
  const spellWard=d.classic&&damageTypes.indexOf(type)<3&&(
    d.effects.bladeWard&&(mundane||kind==='magicWeapon')||
    d.effects.stoneskin&&(mundane||kind==='nonmagical'))
  if(spellResistance||trapResistance||naturalResistance||spellWard||d.wards.resist.includes(type))n=Math.floor(n/2)
  if(d.wards.weak.includes(type))n*=2
  return n
}
const fixedScores={
  'Gauntlets of Ogre Power':[0,19],'Headband of Intellect':[3,19],'Amulet of Health':[2,19],
  ...Object.fromEntries(Object.entries({Hill:21,Frost:23,Stone:23,Fire:25,Cloud:27,Storm:29}).map(([g,n])=>['Belt of '+g+' Giant Strength',[0,n]]))
}
const ioun=['strength','agility','fortitude','intellect','insight','leadership']
const attuners={Бардом:'bard',Волшебником:'wizard',Жрецом:'cleric',Друидом:'druid',Колдуном:'warlock',Чародеем:'sorcerer',Паладином:'paladin',Следопытом:'ranger'}
export function attunementReason(entry,jobs,spellcaster){
  const requirement=entry.fields['Кем настраивается']
  if(!requirement)return ''
  if(requirement==='заклинателем'&&!spellcaster)return 'Для настройки нужно уметь творить хотя бы одно заклинание'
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
const swords=[14,15,16,20,24,10,26]
const weaponBases={
  'Axe of the Dwarvish Lords':[13],'Berserker Axe':[11,13,25],Blackrazor:[15],
  'Dagger of Venom':[4],'Dwarven Thrower':[12],'Energy Bow':[33,30],'Executioner’s Axe':[11,13,9,25],
  'Hammer of Thunderbolts':[12,21],'Luck Blade':swords,'Mace of Smiting':[2],Moonblade:[15,16,20,24,26],
  'Quarterstaff of the Acrobat':[1],'Rod of Lordly Might':[2],'Scimitar of Speed':[26],
  'Sun Blade':[16],'Sword of Answering':[16],'Sword of Kas':[16],'Sword of Vengeance':swords,
  'Vorpal Sword':[14,15,16,26],'Wand of Orcus':[2],Wave:[27],Whelm:[12],Ebonbane:[16],
  'Grave Reaper':[10],'Mage Breaker':[4],"Namer's Needle":[4],'Thayan Sword':[15,16,26],
  Ashbringer:[15],Frostmourne:[15],Shadowfang:[16],Shalamayne:[15],'Sulfuras, Hand of Ragnaros':[21],
  'Twin Blades of Azzinoth':[26]
}
export function itemBonus({en,kind,fields},selected){
  const generic=en.match(/^(Weapon|Armor|Shield), \+([123])(, .*)?$/)
  if(generic){
    const variable=!!generic[3]
    return {kind:generic[1],variable,bonus:variable&&[1,2,3].includes(selected)?selected:Number(generic[2])}
  }
  const bonus=Number(fields['Бонус к атакам и урону'])
  const bases=kind==='Посох'?[1]:weaponBases[en]
  if((kind==='Оружие'||bases)&&[1,2,3].includes(bonus))return {kind:'Weapon',bonus,bases}
}
export function eligibleWeapon({entry,enhancement},w){
  if(enhancement.bases)return enhancement.bases.includes(parseInt(w.item.id))
  switch(entry.en){
    case 'Defender':return w.item.group.startsWith('melee')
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
export function itemResistances({en}){
  if(en==='Armor of Resistance'||en==='Ring of Resistance')return damageTypes.slice(3)
  if(en==='Dragon Scale Mail')return ['Кислота','Огонь','Холод','Электричество','Яд']
}
export function gearBonuses(items,scores){
  const boosts=[0,0,0,0,0,0],minimum=[...boosts]
  const mod={pb:0,ac:0,checks:0,saves:0,spell:0,dc:0,dark:0,initiative:false,perception:false,resist:[],immune:[]}
  const strongest={}
  for(const m of items){
    if(m.entry.en==='Berserker Axe'&&m.bonded){
      mod.berserker=m.entry.key
      if(!m.active)m.effect+=' · +1 хит за уровень'
    }
    if(!m.active)continue
    const {en,fields}=m.entry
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
    const effects=[]
    const add=(k,n,label)=>{mod[k]+=n;effects.push('+'+n+' '+label)}
    for(const [key,field] of [['spell','Атаки заклинаниями'],['dc','Сл заклинаний']]){
      const bonus=Number(fields[field])
      if(Number.isInteger(bonus)&&bonus>0)add(key,bonus,key==='spell'?'к атакам заклинаниями':'к Сл заклинаний')
    }
    if(fixedScores[en]){
      const [i,n]=fixedScores[en]
      minimum[i]=Math.max(n,minimum[i])
      effects.push(attributes[i]+' не ниже '+n)
    }
    const index=en==='Belt of Dwarvenkind'||en==='Axe of the Dwarvish Lords'?2:ioun.findIndex(k=>en==='Ioun Stone ('+k+')')
    if(index>=0){boosts[index]+=2;effects.push('+2 '+attributes[index]+' до 20')}
    if(resistant.includes(en)&&fields.Сопротивление){
      const types=fields.Сопротивление.replace('Силовое поле','Силовой').split(', ')
      mod.resist.push(...types)
      effects.push('Сопротивление · '+types.join(', '))
    }
    switch(en){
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
      case 'Scarab of Protection':add('ac',1,'КЗ');mod.spellGuard=true;effects.push('Преимущество на спасброски против заклинаний');break
      case 'Ring of Spell Turning':case 'Staff of the Magi':mod.spellGuard=true;effects.push('Преимущество на спасброски против заклинаний');break
      case 'Axe of the Dwarvish Lords':mod.immune.push('Яд');effects.push('Иммунитет к урону Ядом');add('dark',60,'фт. Тёмного зрения');break
      case 'Goggles of Night':add('dark',60,'фт. Тёмного зрения');break
      case 'Belt of Dwarvenkind':mod.darkMin=60;break
      case 'Sentinel Shield':mod.sentinel=m;break
      case 'Weapon of Warning':case 'Helm of Awareness':mod.initiative=true;effects.push('Преимущество на Инициативу');break
      case 'Gloves of Thievery':mod.hands=5;effects.push('+5 Ловкость рук');break
      case 'Ring of Warmth':mod.warmth=true;effects.push('Урон холодом −2к8');break
      case 'Cloak of Elvenkind':case 'Boots of Elvenkind':mod.stealth=true;effects.push('Преимущество на Скрытность');break
      case 'Ring of Candor':mod.insight=5;effects.push('+5 Проницательность');break
      case 'Eyes of Deceit':mod.deceit=5;effects.push('+5 Обман');break
      case 'Periapt of Proof against Poison':mod.immune.push('Яд');mod.poisonProof=true;effects.push('Иммунитет к Яду и Отравлению');break
      case 'Crown of Horns':mod.immune.push('Некротический');effects.push('Иммунитет к Некротическому урону');break
      case 'Ring of Elemental Command (fire)':mod.immune.push('Огонь');effects.push('Иммунитет к Огню');break
      case 'Staff of the Spirit Aegis':mod.resist.push('Некротический');effects.push('Сопротивление · Некротический');break
      case 'Boots of Striding and Springing':mod.stride=true;effects.push('Скорость от 30 фт., раз в ход прыжок до 30 фт. за 10 фт. движения');break
      case 'Ring of Elemental Command (water)':mod.swim=60;effects.push('Плавание 60 фт. · дыхание под водой');break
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
  'Домен войны':[17,'Дробящий','Колющий','Рубящий'],'Круг моря':[10,'Звук','Холод','Электричество'],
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
      const needsArmor=en==='Armor of Resistance'&&!inv.worn
      const valid=!needsArmor&&(en!=='Dragon Scale Mail'||inv.worn?.id==='48-scale-mail')
      if(valid&&item.resistance)resist.push(item.resistance)
      if(en!=='Dragon Scale Mail')item.effect=needsArmor?'Выберите доспех в снаряжении':
        item.resistance?'Сопротивление · '+item.resistance:'Укажите тип сопротивления'
    }
    if(en==='Mithral Armor'){
      const valid=inv.heavy||inv.worn?.group==='medium_armor'&&inv.worn.name!=='Шкурный доспех'
      if(valid)inv.slow=inv.noisy=false
      item.effect=valid?'Без требования Силы и помехи к Скрытности':'Выберите средний (кроме шкурного) или тяжёлый доспех'
    }
    if(armorBonuses[en]||item.enhancement?.kind==='Armor'){
      const [bonus,...types]=armorBonuses[en]||[item.enhancement.bonus]
      if(!inv.worn||types.length&&!types.includes(inv.worn.id)&&!types.includes(inv.worn.group)){
        item.effect='Выберите подходящий доспех в снаряжении'
        continue
      }
      if(bonus)choose('armor',item,bonus)
      if(en==='Dragon Scale Mail')item.effect+=item.resistance?' · сопротивление · '+item.resistance:' · укажите стихию'
      if(en==='Efreeti Chain'){
        immune.push('Огонь')
        item.effect+=' · иммунитет к Огню'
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
export function battle(h,r,inv,gear,mods,traits,jobs,hp,advances=[]){
  const conditions=new Set(h.conditions)
  if(conditions.has('unconscious'))conditions.add('prone')
  if(['paralyzed','stunned','petrified','unconscious'].some(k=>conditions.has(k)))conditions.add('incapacitated')
  const locked=['grappled','restrained','paralyzed','petrified','unconscious'].some(k=>conditions.has(k))
  if(h.focus&&(conditions.has('incapacitated')||h.effects.rage||h.exhaustion>=6))stopFocus(h)
  const {effects:fx,bonuses}=activeMagic(h)
  if(inv.heavy&&traits.includes('Мастер тяжёлых доспехов'))fx.armorReduction=true
  if(gear.spellGuard||gear.robe||gear.magicGuard)fx.spellGuard=true
  if(gear.robe||gear.magicGuard)fx.circle=true
  if(fx.invisible||fx.greater)conditions.add('invisible')
  const resist=[...h.wards.resist,...gear.resist],immune=[...h.wards.immune,...gear.immune]
  for(const {sub,levels,special} of jobs){
    const name=sub?.name,rule=classResistances[name]
    if(rule&&levels>=rule[0])resist.push(...rule.slice(1))
    if(special.resistance)resist.push(special.resistance)
    if(name==='Путь стихий'&&levels>=10&&fx.rage)resist.push('Огонь','Холод','Электричество')
    if(name==='Алхимик'&&levels>=15)conditions.delete('poisoned')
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
  if(r.id==='wow/draenei')resist.push(['Некротический','Яд','Излучение','Огонь'][h.line])
  if(r.id==='wow/gnome'&&h.line===1)resist.push('Яд')
  const taunka=r.id==='wow/tauren'&&h.line===2
  if(taunka)resist.push('Холод')
  if(r.name==='Дженази')resist.push(['Огонь','Кислота',null,'Электричество'][h.line])
  if(r.id==='tiefling')resist.push(['Огонь','Яд','Некротический'][h.line])
  if(r.id==='dragonborn')resist.push(damageTypes.find(t=>r.options[h.line].endsWith(t.toLowerCase())))
  if(r.id==='reborn')resist.push(['Некротический','Холод','Яд'].includes(h.choices.rebornWard)?h.choices.rebornWard:'Некротический')
  if(traits.includes('Дар опаляющего рассвета'))immune.push('Излучение')
  if(traits.includes('Дар владения ядами'))immune.push('Яд')
  if(gear.poisonProof||traits.includes('Дар владения ядами'))conditions.delete('poisoned')
  if(traits.includes('Дар отчаянного упорства')&&h.damage*2>=hp)resist.push(...damageTypes.filter(t=>t!=='Силовой'))
  for(const a of advances)if(a.feat.name==='Сопротивление заклинаниям'&&a.variant?.value&&!a.blocked.has(a.feat.name))resist.push(a.variant.value)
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
  return {conditions,locked,effects:fx,bonuses,wards:{resist:damageTypes.filter(t=>resist.includes(t)),immune:damageTypes.filter(t=>immune.includes(t)),weak:[...h.wards.weak]}}
}
export function rollEffects(d,{attack,save,initiative,stat,key}){
  const {conditions:s,effects:fx,magicGear:g}=d
  const autoFail=save&&stat<=1&&(s.has('paralyzed')||s.has('stunned')||s.has('unconscious'))
  const check=!save&&!attack
  const death=!d.classic&&save&&stat===undefined
  const advantage=d.classic&&fx.foresight||death&&d.r.id==='reborn'||!d.classic&&save&&stat>=3&&d.r.id==='wow/gnome'&&d.r.traits.includes('Гномья хитрость')||
    !d.classic&&initiative&&s.has('invisible')||check&&key==='Скрытность'&&g.stealth||attack&&s.has('invisible')||initiative&&g.initiative||check&&key==='Восприятие'&&g.perception||
    attack&&(attack.innate||fx.faerie||fx.mark&&d.counts.ranger>=17)||save&&(fx.aura||stat===4&&fx.hope)||
    check&&fx.mark&&['Восприятие','Выживание'].includes(key)||!attack&&stat===0&&fx.large||
    !attack&&stat===0&&fx.rage||save&&stat===1&&(fx.haste||(fx.evasion||fx.dodge&&d.speed)&&!s.has('incapacitated'))
  const disadvantage=!d.classic&&g.berserker&&attack?.item&&attack.weaponKey!==g.berserker||
    death&&d.traits.includes('Касание смерти')||attack&&(s.has('blinded')||s.has('prone')||s.has('restrained'))||!attack&&stat===0&&fx.small||
    !save&&s.has('poisoned')||!d.classic&&initiative&&(s.has('incapacitated')||s.has('surprised'))||save&&stat===1&&s.has('restrained')
  return {autoFail,advantage,disadvantage}
}
