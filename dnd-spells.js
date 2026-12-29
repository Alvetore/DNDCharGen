import {book} from './book.js'
import {spells} from './catalog.js'
import {spells14} from './dnd-14-spells.js'
import {damageRoll} from './dnd-dice.js'
import {clearcasting,azerothSpellNotes} from './dnd-azeroth-feats.js'

export const schools=[...new Set(spells.map(s=>s.school))].sort()
export const spellModes={slots:'За ячейки',daily:'Раз за долгий отдых и за ячейки',short:'Раз за короткий отдых и за ячейки',once:'Только раз за долгий отдых',will:'Без ячеек, без ограничений'}
export const spellChecks={none:'Без атаки и спасброска',attack:'Атака заклинанием',str:'Спасбросок Силы',dex:'Спасбросок Ловкости',
  con:'Спасбросок Телосложения',int:'Спасбросок Интеллекта',wis:'Спасбросок Мудрости',cha:'Спасбросок Харизмы'}
export const spellResults={damage:'Урон',heal:'Лечение',temp:'Временные хиты',other:'Эффект'}
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):''
const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
export function customSpell(data){
  if(!data||typeof data.id!=='string'||!/^own-[a-z0-9]{12}$/.test(data.id)||!text(data.name,80)||!schools.includes(data.school))return
  const {id,level,stat,check,result,school,count,sides,bonus,scale}=data
  if(!integer(level,9)||!integer(stat,5)||typeof check!=='string'||!Object.hasOwn(spellChecks,check)||typeof result!=='string'||!Object.hasOwn(spellResults,result)||
    !integer(count,50)||![4,6,8,10,12,20,100].includes(sides)||!Number.isInteger(bonus)||Math.abs(bonus)>999||
    !integer(scale,10)||count+scale*(level?9-level:3)>100)return
  const inBook=level>0&&data.inBook===true
  const mode=level&&!inBook&&typeof data.mode==='string'&&Object.hasOwn(spellModes,data.mode)?data.mode:'slots'
  const ritual=level>0&&data.ritual===true&&mode!=='once'
  const concentration=data.concentration===true
  const time=text(data.time,80)||'Действие'
  return {id,custom:true,name:text(data.name,80),en:'',school,level,stat:inBook?3:stat,inBook,mode,ritual,concentration,
    description:text(data.description,5000),time,range:text(data.range,100),duration:text(data.duration,100),components:text(data.components,180),
    check,result,count,sides,scale,bonus,addMod:data.addMod===true,damageType:text(data.damageType,50),
    classes:inBook?['Волшебник']:[],info:[time,check!=='none'&&spellChecks[check],ritual&&'Ритуал',concentration&&'Концентрация'].filter(Boolean).join(' · ')}
}
export const heroSpell=(h,id)=>h.system==='dnd5e14'?spells14.find(s=>s.id===id):book.get('spells/'+id)?.spell||h.customSpells.find(s=>s.id===id)
export const isRitual=s=>s.custom?s.ritual:s.info.includes('Ритуал')
export const spellFields=s=>s.custom?{Сотворение:s.time,Дистанция:s.range,Длительность:s.duration,Компоненты:s.components}:book.get('spells/'+s.id)?.fields||{}
export const hasSpellRolls=plan=>!!(plan.attack||plan.test||plan.rolls.length||plan.saves.length||plan.notes?.length)
const subclassFeature=(d,name,level)=>!d.classic&&d.jobs?.some(j=>j.sub?.name===name&&j.levels>=level)
export const spellBreaker=d=>subclassFeature(d,'Оградитель',10)

// The offline catalogue stores the dice inside the rule text. Read ordinary
// dice and the per-slot increase separately. Multi-part spells are resolved below.
function diceIn(text){
  return [...text.matchAll(/(\d+)к(\d+)(?:\s*\+\s*(\d+|ваш модификатор))?/gi)].map(m=>({
    count:Number(m[1]),sides:Number(m[2]),bonus:Number(m[3])||0,addMod:m[3]==='ваш модификатор'
  }))
}
const healing=new Set(['Cure Wounds','Healing Word','Mass Healing Word','Mass Cure Wounds','Aura of Vitality','Regenerate','Prayer of Healing','Alustriel’s Mooncloak'])
// These include spells with both damage and healing, which must keep their
// separate roll labels. Only the effect level changes, never the slot cost.
const alsoRestoresHP=new Set(['Heal','Mass Heal','Bonestorm','Leeching Strike','Guided Prayer','Holy Nova','Prayer of Mending',
  'Regrowth','Tranquility','Dream Breath','Dream Flight','Conjure Celestial','Vampiric Touch','Enervation','Wither and Bloom',
  'Goodberry','Arcane Vigor','Aura of Life','Spirit Lantern','Simbul’s Synostodweomer','Emerald Blossom','Living Flame'])
export const restoresHP=s=>s.custom?s.result==='heal':healing.has(s.en)||alsoRestoresHP.has(s.en)
const effects=new Set(['Guidance','Blade Ward','Bless','Bane','Resistance','Ray of Enfeeblement','Blink','Control Weather','Time Stop','Reincarnate','Confusion','Wish','Enlarge/Reduce'])
// For formulas read from article text, use catalogue tags and reviewed exceptions.
// The generic roll label alone doesn't distinguish damage from other dice.
const damageTags=new Set(['Урон по спасброску','Урон при попадании атакой','Безусловный урон','Дальнобойная атака заклинанием','Рукопашная атака заклинанием'])
const untaggedDamage=new Set(['Death Armor','Spiritual Weapon','Web','Spike Growth','Meld into Stone','Mordenkainen’s Faithful Hound',
  'Control Water','Fire Shield','Dimension Door','Evard’s Black Tentacles','Geas','Dream','Forbiddance','Symbol','Incendiary Cloud','Prismatic Wall','Azure Sweep'])
const furtherDamage=new Set(['Festering Blast','Enervation','Delayed Blast Fireball','Lightning Ring','Storm of Vengeance','Weird'])
function damageFormula(s,index){
  if(s.en==='Earthquake')return index===2 // Fissure count, depth, then collapsing structures.
  if(s.en==='Tsunami')return index<2 // The final d10 is a reduction.
  if(index)return furtherDamage.has(s.en)
  return !effects.has(s.en)&&!healing.has(s.en)&&(untaggedDamage.has(s.en)||s.info.split(/ · |, /).some(t=>damageTags.has(t)))
}
// The preview and the sheet timer share these slot overrides. Zero drops
// concentration. Other spells use the duration printed in the article.
export function slotFocusRounds(s,level,itemVariant){
  switch(s.en){
    case "Hunter's Mark":case 'Hex':return level>=5?14400:level>=3?4800:s.en==='Hex'&&level===2?2400:600
    case 'Dominate Person':case 'Dominate Beast':return [10,100,600,4800][Math.min(3,Math.max(0,level-s.level))]
    case 'Dominate Monster':return level>=9||itemVariant==='sleepwalker'?4800:600
    case 'Major Image':return level>=4?0:100
    case 'Bestow Curse':return level>=5?0:level===4?100:10
  }
}
// Fixed effects, target counts and durations don't appear in the dice formula.
// The same level picker previews these numbers without spending a slot.
const oneMoreTarget=new Set(['Animal Friendship','Tasha’s Hideous Laughter','Charm Person','Command','Jump','Longstrider',
  'Blindness/Deafness','Invisibility','Spider Climb','Hold Person','Enhance Ability','Gaseous Form','Fly','Banishment','Charm Monster','Freedom of Movement','Hold Monster'])
function slotEffect(s,level,up,mod,itemVariant){
  const en=s.en,focus=slotFocusRounds(s,level,itemVariant)
  if(focus)return 'Концентрация · до '+(focus>=600?focus/600+' ч.':focus/10+' мин.')
  if(oneMoreTarget.has(en))return 'Максимум целей · '+(1+up)
  switch(en){
    case 'Bless':case 'Bane':case 'Catnap':return 'Максимум целей · '+(3+up)
    case 'Dueling Ground':return 'Максимум участников · '+(2+up)
    case 'Heroism':return 'Максимум целей · '+(1+up)+'. Временные хиты в начале хода · '+Math.max(0,mod)
    case 'Aid':return 'До трёх целей. Текущие и максимальные хиты каждой увеличены на '+(5+5*up)+'.'
    case 'Armor of Agathys':return 'Временные хиты · '+(5*level)+'. Ответный урон Холодом · '+(5*level)
    case 'Heal':return 'Лечение · '+(70+10*up)+' хитов'
    case 'Syluné’s Viper':return 'Временные хиты · '+(15+5*up)
    case 'Magic Weapon':return 'Бонус к атаке и урону · +'+(level>=6?3:level>=3?2:1)
    case 'Elemental Weapon':return 'Бонус к атаке · +'+(level>=7?3:level>=5?2:1)
    case 'Cordon of Arrows':return 'Максимум боеприпасов · '+(4+2*up)
    case 'Elminster’s Effulgent Spheres':return 'Сфер · '+(6+up)
    case 'Chain Lightning':return 'Первая цель и ещё до '+(3+up)+' целей.'
    case 'Grasping Vine':return 'Одновременно схваченных существ · до '+(1+up)
    case 'Etherealness':return up?'Существ вместе с вами · до '+(3*up):'Цель · только вы'
    case 'Animate Dead':return 'Оживить · до '+(1+2*up)+'. Продлить контроль · до '+(4+2*up)
    case 'Create Undead':return ['До 3 упырей','До 4 упырей','До 5 упырей, 2 вурдалаков или 2 умертвий','До 6 упырей, 3 вурдалаков, 3 умертвий или 2 мумий'][up]
    case 'Globe of Invulnerability':return 'Барьер блокирует заклинания до '+(level-1)+'-го уровня включительно.'
    case "Mordenkainen's Lucubration":return 'Восстановите до двух ячеек не выше '+(level>=8?4:level>=6?3:2)+'-го уровня.'
    case 'Fog Cloud':return 'Радиус · '+(20*level)+' фт.'
    case 'Confusion':return 'Радиус · '+(10+5*up)+' фт.'
    case 'Create or Destroy Water':return 'Объём · до '+(10*level)+' галлонов. Ребро куба · '+(30+5*up)+' фт.'
    case 'Mordenkainen’s Private Sanctum':return 'Ребро куба · до '+(100+100*up)+' фт.'
    case 'Creation':return 'Ребро куба · до '+(5+5*up)+' фт.'
    case 'Magic Circle':return 'Длительность · '+(1+up)+' ч.'
    case 'Animal Messenger':return 'Длительность · '+(24+48*up)+' ч.'
    case 'Major Image':return 'До рассеивания, без концентрации.'
    case 'Bestow Curse':return 'Без концентрации · '+(level===9?'до рассеивания':level>=7?'24 ч.':'8 ч.')
    case 'Geas':return level===9?'До рассеивания.':'Длительность · '+(level>=7?365:30)+' дн.'
    case 'Modify Memory':return 'Давность события · '+['до 24 ч.','до 7 дней','до 30 дней','до года','без ограничения'][up]
    case 'Planar Binding':return 'Длительность · '+[1,10,30,180,366][up]+' дн.'
    case 'Mass Suggestion':return 'Длительность · '+[1,10,30,366][up]+' дн.'
  }
}
export function spellRolls(d,src,s,level=s.level,weaponIndex=0){
  const en=s.en,mod=src.mod??d.mods[src.stat]??0,up=Math.max(0,level-s.level)
  const tier=[5,11,17].filter(n=>d.level>=n).length
  const attack=s.custom?s.check==='attack':en!=='Wish'&&(/атака заклинанием/i.test(s.info)||en==='Spiritual Weapon'||en==='True Strike')
  const full=book.get('spells/'+s.id)?.full||''
  const saves=s.custom?(s.check==='none'||attack?[]:[spellChecks[s.check]]):en==='Wish'?[]:s.info.split(' · ').filter(k=>k.startsWith('Спасбросок '))
  if(!saves.length&&en!=='Aura of Evasion'&&en!=='Wish'){
    for(const [,stat] of full.matchAll(/спасброс(?:ок|ке) (Силы|Ловкости|Мудрости|Телосложения|Интеллекта|Харизмы)/gi)){
      const label='Спасбросок '+stat
      if(!saves.includes(label))saves.push(label)
    }
  }
  const rolls=[],notes=azerothSpellNotes(d,s)
  const result={attack,saves,rolls,notes,level,dc:src.dc}
  const fuel=!d.classic&&d.magicGear?.spellFuel
  const push=(isDamage,label,count,sides,bonus=0,hit=false)=>{
    if(!count&&!bonus)return
    const row={label,count,sides,bonus,hit}
    if(!isDamage&&count&&!d.classic&&d.traits?.includes('Лекарь')&&/лечени[ея]/i.test(label))row.healer=true
    if(src.overchannel&&isDamage&&count>0&&!/^(Позже|В начале следующего)/i.test(label))row.maximum=true
    if(isDamage&&count>0&&(fuel||clearcasting(d,s,label)))row.spellFuel=true
    rolls.push(row)
  }
  const add=(...args)=>push(false,...args)
  const damage=(...args)=>push(true,...args)
  if(s.custom){
    push(s.result==='damage',[spellResults[s.result],s.damageType].filter(Boolean).join(' · '),s.count+s.scale*(s.level?up:tier),s.sides,s.bonus+(s.addMod?mod:0),attack&&s.result==='damage')
    return result
  }
  const cantrip=!s.level&&d.cantrips.find(a=>a.spell===s&&a.source===src.label)
  const boost=src.cantripEffects?.get(s)?.blast?Math.max(0,d.mods[5]):0
  if(cantrip?.notes)notes.push(cantrip.notes)
  if(en==='Alter Self'&&src.itemVariant==='appearance'){
    notes.push('Только изменение внешности · 1 час без концентрации.')
    return result
  }
  const effect=slotEffect(s,level,up,mod,src.itemVariant)
  if(effect)notes.push(effect)
  switch(en){
    // Azeroth cards put slot increases in their numeric fields, outside the rules text.
    case 'Bonestorm':add('Лечение',4,6);damage('Некротический урон',4,6);return result
    case 'Chains of Ice':damage('Холод',1+up,10);return result
    case 'Death and Decay':damage('Сразу',2,6);damage('При попадании по проклятой цели',1,6);return result
    case 'Frostscythe':damage('Холод',3+up,8);return result
    case 'Leeching Strike':damage('Некротический урон',3+up,8);add('Лечение',3+up,4);return result
    case 'Remorseless Winter':damage('Холод',6+up,6);return result
    case 'Rune Strike':damage('Некротический урон',2+up,8);damage('Небожитель',3+up,8);return result
    case 'Scourge Strike':damage('Некротический урон',2+up,6);return result
    case 'Vampiric Blood':
      notes.push('Максимум хитов увеличен на 10.')
      add('Дополнительное лечение',1+up,6);return result
    case 'Combustion':damage('Огонь',3,8);return result
    case 'Flurry':
      notes.push('Осколков · '+(3+up)+'. Для каждого бросьте атаку и урон отдельно.')
      damage('Холод · один осколок',3,6,0,true);return result
    case 'Frost Nova':damage('Холод',2+up,6);return result
    case 'Explosive Trap':damage('Огонь',8,6);return result
    case 'Serpent Sting':damage('Яд · сразу',4,6);damage('Яд · в конце хода',2,6);return result
    case 'Consecration':damage('Излучение',1,8);return result
    case 'Guided Prayer':add('Лечение',8,4,mod);return result
    case 'Holy Nova':damage('Излучение',5+up,6);add('Лечение',3+up,6);return result
    case 'Prayer of Mending':
      notes.push('Максимум срабатываний · '+(5+up))
      add('Лечение',1,8,mod);return result
    case 'Psychic Horror':damage('Психический урон',2+up,10);return result
    case 'Shadow Word: Pain':damage('Сразу',1+up,10,mod);damage('В начале хода',1,10);return result
    case 'Void Eruption':damage('В области',5,6);damage('При попадании',2,6,mod,true);return result
    case 'Curse of Agony':
      notes.push('После каждого провала следующая кость увеличивается на один шаг, до к12.')
      for(const size of [4,6,8,10,12])damage('Психический урон',1,size)
      return result
    case 'Hand of Gul’dan':
      damage('Сразу · Огонь',2,8);damage('Сразу · некротический урон',2,8)
      damage('Позже · Огонь',1,8);damage('Позже · некротический урон',1,8)
      return result
    case 'Rain of Fire':damage('Огонь',3+up,8);damage('При попадании · некротический урон',1,6);return result
    case 'Moonfire':damage('Излучение · сразу',2+up,8);damage('В конце следующего хода',1+up,8);return result
    case 'Regrowth':add('Лечение · сразу',3,8);add('Лечение · в начале хода',1,8);return result
    case 'Starfall':damage('Излучение',7,8);return result
    case 'Tranquility':add('Лечение',2+up,8,mod);return result
    case 'Tree of Life':add('Дополнительное лечение',1,8);return result
    case 'Wrath':damage('Электричество',1+tier,8,boost,true);return result
    case 'Arcane Pulse':damage('Силовой урон',1,8,boost);return result
    case 'Entropic Embrace':add('Дополнительный урон или лечение',1+up,4);return result
    case 'Consume Soul':damage('Силовой урон',4+up,4);return result
    case 'Eye Beam':damage('Силовой урон',3+up,6);return result
    case 'Fel Rush':case 'Infernal Strike':damage('Огонь',2+up,6);return result
    case 'Sigil of Flame':damage('Огонь · сразу',2+up,8);damage('Огонь · эманация',1+up,8);return result
    case 'Soul Reap':
      damage('Силовой урон',6+up,6,0,true)
      if(mod>0){
        damage('За выпавшую 6',1,6)
        notes.push('За одно сотворение можно добавить не более '+mod+'к6.')
      }
      return result
    case 'Throw Glaive':
      damage('Рубящий урон',1,8,0,true)
      damage('Огонь',1+up,8,0,true)
      notes.push('Максимум отскоков · '+level+'. Для каждой новой цели бросьте атаку и урон отдельно.')
      return result
    case 'Metamorphosis':damage('Истребление · дополнительно Огнём',1,6);return result
    case 'Azure Strike':
      damage('Силовой урон',2+up,6,0,true)
      notes.push('До двух целей. Для каждой бросьте атаку отдельно.')
      return result
    case 'Blistering Scales':
      damage('Огонь · одна чешуйка',1,8)
      notes.push('Чешуек · '+(5+up))
      return result
    case 'Dream Breath':add('Лечение',2+2*up,6);return result
    case 'Dream Flight':add('Лечение',5,4);return result
    case 'Emerald Blossom':
      notes.push('Запас лечения · '+(20+5*up)+' хитов. Каждая цель восстанавливает 5 хитов.')
      return result
    case 'Emberstorm':damage('Огонь',6+up,8);damage('Горение',1,8);return result
    case 'Eruption':damage('Огонь',3+up,8);return result
    case 'Living Flame':
      add('Согреть · лечение',2,6)
      damage('Обжечь · Огонь',2,8,0,true)
      notes.push('Число целей · '+(1+Math.floor(up/2))+'. Бросок атаки нужен только для «Обжечь».')
      return result
    case 'Shattering Star':damage('Силовой урон',10+up,8,0,true);return result
    case 'Time Dilation':
      add('Снижение урона',4,8)
      add('Общая потеря хитов',4,8)
      add('Потеря хитов в конце хода',1,8)
      return result
    case 'Upheaval':damage('Дробящий урон',1+up,12);damage('Огонь',3,8);return result
    case 'Hex':
      if(subclassFeature(d,'Великий древний',10))notes.push('Мистический сглаз · пока действует проклятие, цель совершает с Помехой также и спасброски выбранной характеристики.')
      break
    case 'Counterspell':
      if(subclassFeature(d,'Чародейство чаропламени',6))add('При провале цели · восстановление очков чародейства',1,4)
      break
    case 'Dispel Magic':{
      const improved=spellBreaker(d)
      result.test={kind:improved?'spellBreaker':'test',key:src.stat,label:'Проверка заклинательной характеристики'+(improved?' + БВ':'')}
      if(src.mod!=null)result.test.storedMod=src.mod
      if(improved)notes.push('Оградитель · можно сотворить Бонусным действием. Бонус владения уже учтён в проверке.')
      notes.push('Эффекты до '+level+'-го уровня снимаются автоматически. Для каждого более высокого уровня Сл равна 10 + уровень эффекта.')
      return result
    }
    case 'Contact Other Plane':
      result.saves=[]
      result.test={kind:'magicSave',key:3,label:'Ваш спасбросок Интеллекта · Сл 15'}
      damage('Урон при провале',6,6)
      return result
    case 'Magic Jar':
      result.test={kind:'magicSave',key:5,label:'При гибели тела · ваш спасбросок Харизмы, Сл '+src.dc}
      return result
    case 'True Strike':{
      const weapons=d.attacks.filter(a=>a.item&&a.trained&&damageRoll(a.damage))
      const weapon=weapons[weaponIndex]
      notes.push('Атака оружием с заклинательной характеристикой. Урон обычного типа или Излучением.')
      if(!weapon){
        result.strike={stat:src.stat,attack:src.attack-src.gearAttack}
        notes.push('На листе нет подходящего оружия с простой формулой. Урон оружия определите отдельно.')
        damage('Дополнительно · Излучение',tier,6,boost)
        return result
      }
      result.weapons=weapons.map(w=>w.name)
      result.weaponIndex=weaponIndex
      const delta=mod-(d.mods[weapon.stat]??0),die=damageRoll(weapon.damage)
      result.strike={...weapon,stat:src.stat,attack:weapon.attack-(weapon.singingBonus||0)+delta}
      add('Урон · '+weapon.name,die.count,die.sides,die.bonus+delta+boost,true)
      if(tier)result.strikeDice=['Излучение',6,1,tier]
      return result
    }
    case 'Spare the Dying':notes.push('Дистанция · '+(15*2**tier)+' фт.');return result
    case "Hunter's Mark":damage('Дополнительный урон',1,d.counts?.ranger===20?10:6);return result
    case 'Shillelagh':add('Кость оружия',tier===3?2:1,[8,10,12,6][tier],mod);return result
    case 'Toll the Dead':damage('Полные хиты',tier+1,8,boost);damage('Цель ранена',tier+1,12,boost);return result
    case 'Sorcerous Burst':
      notes.push('За каждую восьмёрку можно добавить к8, всего до '+Math.max(0,mod)+' дополнительных костей.')
      damage('Урон',tier+1,8,boost,true)
      if(mod>0)damage('Дополнительная кость',1,8)
      return result
    case 'Mind Sliver':damage('Урон',tier+1,6,boost);add('Штраф к спасброску',1,4);return result
    case 'Eldritch Blast':notes.push('Лучей · '+(tier+1)+'. Бросайте атаку и урон для каждого.');damage('Урон луча',1,10,boost,true);return result
    case 'Chromatic Orb':
      result.orb=true
      notes.push('Звук, кислота, огонь, холод, электричество или яд. При одинаковых значениях на к8 возможен переход на новую цель в 30 фт. Максимум переходов · '+level+'.')
      damage('Урон шара',3+up,8,0,true);return result
    case 'Magic Missile':
      notes.push('Дротиков · '+(3+up)+'. Попадание автоматическое.')
      damage('Один дротик',1,4,1);damage('Все дротики',3+up,4,3+up);return result
    case 'Mirror Image':
      notes.push('После попадания выберите число оставшихся отражений. Если на любой кости выпало 3 или больше, уничтожается отражение.')
      for(const n of [3,2,1])add('Осталось отражений · '+n,n,6)
      return result
    case 'Teleport':
      add('Место назначения',1,100);damage('Неудача · урон',3,10);add('Расстояние в милях',2,12);add('Направление',1,8);return result
    case 'Scorching Ray':notes.push('Лучей · '+(3+up)+'. У каждого своя атака и урон.');break
    case 'Spellfire Flare':notes.push('Потоков · '+(1+up)+'. Бросайте отдельно.');break
    case 'Steel Wind Strike':notes.push('Отдельная атака по каждой цели, до пяти целей.');break
    case 'Blade of Disaster':notes.push('Две атаки. Критическое попадание при 18–20 на к20.');break
    case 'Ice Knife':damage('Попадание',1,10,0,true);damage('Взрыв · Холод',2+up,6);return result
    case 'Searing Smite':damage('Попадание',1+up,6);damage('В начале хода',1+up,6);return result
    case 'Call Lightning':damage('Обычная буря',3+up,10);damage('Под открытым небом в грозу',4+up,10);return result
    case 'Wall of Thorns':damage('При появлении · Колющий',7+up,8);damage('При входе или в конце хода · Рубящий',7+up,8);return result
    case 'Grave Ground':damage('Некротический урон',6+up,6);add('Штраф к урону',1,6);return result
    case 'Doomtide':damage('Психический урон',5,6);add('Штраф к спасброскам',1,6);return result
    case 'Synaptic Static':damage('Психический урон',8,6);add('Штраф к броску',1,6);return result
    case 'Spirit Lantern':damage('Некротический урон',4,8,mod);return result
    case 'Witch Bolt':damage('Попадание',2+up,12,0,true);damage('Следующий ход',1,12);return result
    case 'Melf’s Acid Arrow':damage('Попадание',4+up,4,0,true);damage('В конце хода',2+up,4);return result
    case 'Bigby’s Hand':damage('Кулак',5+2*up,8,0,true);damage('Сжатие',4+2*up,6,mod);return result
    case 'Divine Smite':damage('Урон',2+up,8);damage('Исчадие или нежить',3+up,8);return result
    case 'False Life':add('Временные хиты',2,4,4+5*up);return result
    case 'Elemental Weapon':damage('Дополнительный урон',level>=7?3:level>=5?2:1,4);return result
    case 'Ice Storm':damage('Дробящий',2+up,10);damage('Холод',4,6);return result
    case 'Vitriolic Sphere':damage('Урон',10+2*up,4);damage('Позже',5,4);return result
    case 'Lightning Arrow':damage('Стрела',4+up,8);damage('Взрыв',2+up,8);return result
    case 'Wall of Ice':damage('Стена',10+up*2,6);damage('Холодный воздух',5+up,6);return result
    case 'Conjure Constructs':damage('Урон',3+up,6);add('Временные хиты',1+up,6,mod);return result
    case 'Conjure Celestial':add('Лечение',4+up,12,mod);damage('Урон',6+up,12);return result
    case 'Conjure Elemental':damage('Первичный урон',8+up,8);damage('Повторный урон',4+up,8);return result
    case 'Hunger of Hadar':damage('Обычный урон',2,6);if(up)damage('Усиленный урон одного типа',2+up,6);return result
    case 'Backlash':add('Снижение урона',4+up,6,mod);damage('Урон',4+up,6);return result
    case 'Negative Energy Flood':damage('Урон',3+up,10,25);add('Временные хиты нежити',3,10);return result
    case 'Meteor Swarm':damage('Огонь',20,6);damage('Дробящий',20,6);return result
    case 'Destructive Wave':damage('Звук',5,6);damage('Излучение или некротический',5,6);return result
    case 'Flame Strike':damage('Огонь',5+up,6);damage('Излучение',5+up,6);return result
    case 'Jallarzi’s Storm of Radiance':damage('Излучение',2+up,10);damage('Звук',2+up,10);return result
    case 'Prismatic Spray':add('Цвет луча',1,8);damage('Урон',12,6);return result
    case 'Simbul’s Synostodweomer':case 'Wither and Bloom':case 'Arcane Vigor':{
      const self=en==='Arcane Vigor'
      const limit=self?2+2*up:en==='Wither and Bloom'?1+up:'уровня потраченной ячейки'
      if(en==='Wither and Bloom')damage('Урон',3+up,6)
      notes.push('Бросьте до '+limit+' костей хитов. К сумме прибавьте модификатор ('+mod+') один раз. Отметьте потраченные кости на листе.')
      for(const size of self?new Set(d.jobs.map(j=>j.c.die)):[6,8,10,12])add('Кость хитов',1,size)
      return result
    }
  }
  const [base,higher='']=full.split('Используя ячейку заклинания большего уровня.')
  const [increase]=diceIn(higher)
  const label=healing.has(en)?'Лечение':effects.has(en)?'Эффект':en==='Heroes’ Feast'?'Максимум хитов':'Урон'
  const seen=new Set()
  for(const part of diceIn(base)){
    const {count,sides,bonus,addMod}=part
    if(!s.level&&seen.size)break
    const key=[count,sides,bonus,addMod].join('/')
    if(seen.has(key))continue
    const step=increase?.sides===sides&&!seen.size?increase.count:0
    const amount=!s.level&&!effects.has(en)?count*(tier+1):count+up*step
    push(fuel&&damageFormula(s,seen.size),seen.size?'Другой бросок':label,amount,sides,bonus+(addMod?mod:0)+boost,attack&&!seen.size)
    seen.add(key)
  }
  const chance=base.match(/\d+%/)?.[0]
  if(chance)add('Проверка шанса · '+chance,1,100)
  return result
}
