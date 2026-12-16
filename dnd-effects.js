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
  tickSession(h,count)
  for(const k of Object.keys(h.effects))if((h.effects[k]-=count)<=0)delete h.effects[k]
}
export function damageAfter(d,n,type,roll){
  if(!damageTypes.includes(type))return n
  if(d.wards.immune.includes(type))return 0
  if(type==='Холод'&&d.magicGear.warmth)n=Math.max(0,n-roll(8)-roll(8))
  if(d.wards.resist.includes(type))n=Math.floor(n/2)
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
const resistant=['Boots of the Winterlands','Brooch of Shielding','Cloak of Arachnida','Frost Brand','Staff of Fire','Staff of Frost','Belt of Dwarvenkind','Sword of Kas','Staff of the Spirit Aegis','Armor of Invulnerability']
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
export function gearBonuses(items,scores){
  const boosts=[0,0,0,0,0,0],minimum=[...boosts]
  const mod={pb:0,ac:0,checks:0,saves:0,spell:0,dc:0,dark:0,initiative:false,perception:false,resist:[],immune:[]}
  const strongest={}
  for(const m of items){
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
    const index=en==='Belt of Dwarvenkind'?2:ioun.findIndex(k=>en==='Ioun Stone ('+k+')')
    if(index>=0){boosts[index]+=2;effects.push('+2 '+attributes[index]+' до 20')}
    if(resistant.includes(en)&&fields.Сопротивление){
      const types=fields.Сопротивление.replace('Силовое поле','Силовой').split(', ')
      mod.resist.push(...types)
      effects.push('Сопротивление · '+types.join(', '))
    }
    switch(en){
      case 'Ring of Protection':case 'Cloak of Protection':mod.ac++;mod.saves++;effects.push('+1 КЗ и спасброски');break
      case 'Bracers of Defense':mod.bracers=m;break
      case 'Stone of Good Luck (Luckstone)':mod.checks++;mod.saves++;effects.push('+1 проверки и спасброски');break
      case 'Ioun Stone (protection)':add('ac',1,'КЗ');break
      case 'Ioun Stone (awareness)':mod.perception=true;mod.initiative=true;effects.push('Преимущество на Инициативу и Восприятие');break
      case 'Ioun Stone (mastery)':add('pb',1,'бонус владения');break
      case 'Repulsion Shield':mod.repulsion=m;break
      case 'Luck Blade':case 'Robe of Stars':add('saves',1,'спасброски');break
      case 'Staff of Power':add('ac',2,'КЗ');add('saves',2,'спасброски');break
      case 'Robe of the Archmagi':mod.robe=true;break
      case 'Goggles of Night':add('dark',60,'фт. Тёмного зрения');break
      case 'Belt of Dwarvenkind':mod.darkMin=60;break
      case 'Sentinel Shield':mod.sentinel=m;break
      case 'Helm of Awareness':mod.initiative=true;effects.push('Преимущество на Инициативу');break
      case 'Gloves of Thievery':mod.hands=5;effects.push('+5 Ловкость рук');break
      case 'Ring of Warmth':mod.warmth=true;effects.push('Урон холодом −2к8');break
      case 'Boots of Elvenkind':mod.stealth=true;effects.push('Преимущество на Скрытность');break
      case 'Ring of Candor':mod.insight=5;effects.push('+5 Проницательность');break
      case 'Eyes of Deceit':mod.deceit=5;effects.push('+5 Обман');break
      case 'Periapt of Proof against Poison':mod.immune.push('Яд');effects.push('Иммунитет · Яд');break
      case 'Efreeti Chain':mod.chain=m;break
      case 'Boots of Striding and Springing':mod.stride=true;effects.push('Скорость от 30 фт., раз в ход прыжок до 30 фт. за 10 фт. движения');break
      case 'Ring of Swimming':mod.swim=40;effects.push('Плавание 40 фт.');break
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
export function battle(h,r,inv,gear,mods,traits,jobs){
  const conditions=new Set(h.conditions)
  if(conditions.has('unconscious'))conditions.add('prone')
  if(['paralyzed','stunned','petrified','unconscious'].some(k=>conditions.has(k)))conditions.add('incapacitated')
  const locked=['grappled','restrained','paralyzed','petrified','unconscious'].some(k=>conditions.has(k))
  if(h.focus&&(conditions.has('incapacitated')||h.effects.rage||h.exhaustion>=6))stopFocus(h)
  const {effects:fx,bonuses}=activeMagic(h)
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
  const innate={aasimar:['Некротический','Излучение'],dwarf:['Яд'],warforged:['Яд'],dhampir:['Некротический'],flamekin:['Огонь'],rimekin:['Холод'],kalashtar:['Психический']}
  if(innate[r.id])resist.push(...innate[r.id])
  if(r.id==='tiefling')resist.push(['Огонь','Яд','Некротический'][h.line])
  if(r.id==='dragonborn')resist.push(damageTypes.find(t=>r.options[h.line].endsWith(t.toLowerCase())))
  if(r.id==='reborn')resist.push(['Некротический','Холод','Яд'].includes(h.choices.rebornWard)?h.choices.rebornWard:'Некротический')
  if(traits.includes('Дар опаляющего рассвета'))immune.push('Излучение')
  if(gear.immune.includes('Яд'))conditions.delete('poisoned')
  if(gear.chain){
    const chain=inv.worn?.base===16&&inv.heavy
    if(chain){gear.ac+=3;immune.push('Огонь')}
    gear.chain.effect=chain?'+3 КЗ и иммунитет к Огню':'Выберите кольчугу в снаряжении'
  }
  if(gear.repulsion){
    if(inv.shield&&inv.training.shield)gear.ac++
    gear.repulsion.effect=inv.shield&&inv.training.shield?'+1 КЗ':'Нужен щит и тренированность'
  }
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
  inv.ac+=(fx.haste?2:0)+(fx.faith?2:0)+(fx.shield?5:0)-(fx.slow?2:0)
  for(const b of bonuses)if(b.scope==='ac')inv.ac+=b.value
  return {conditions,locked,effects:fx,bonuses,wards:{resist:damageTypes.filter(t=>resist.includes(t)),immune:damageTypes.filter(t=>immune.includes(t)),weak:[...h.wards.weak]}}
}
export function rollEffects(d,{attack,save,initiative,stat,key}){
  const {conditions:s,effects:fx,magicGear:g}=d
  const autoFail=save&&stat<=1&&(s.has('paralyzed')||s.has('stunned')||s.has('unconscious'))
  const check=!save&&!attack
  const advantage=initiative&&s.has('invisible')||check&&key==='Скрытность'&&g.stealth||attack&&s.has('invisible')||initiative&&g.initiative||check&&key==='Восприятие'&&g.perception||
    attack&&(attack.innate||fx.faerie||fx.mark&&d.counts.ranger>=17)||save&&(fx.aura||stat===4&&fx.hope)||
    check&&fx.mark&&['Восприятие','Выживание'].includes(key)||!attack&&stat===0&&fx.large||
    !attack&&stat===0&&fx.rage||save&&stat===1&&(fx.haste||(fx.evasion||fx.dodge&&d.speed)&&!s.has('incapacitated'))
  const disadvantage=attack&&(s.has('blinded')||s.has('prone')||s.has('restrained'))||!attack&&stat===0&&fx.small||
    !save&&s.has('poisoned')||initiative&&(s.has('incapacitated')||s.has('surprised'))||save&&stat===1&&s.has('restrained')
  return {autoFail,advantage,disadvantage}
}
