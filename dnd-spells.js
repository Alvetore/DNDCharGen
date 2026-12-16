import {book} from './book.js'
import {spells} from './catalog.js'
import {damageRoll} from './dnd-dice.js'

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
export const heroSpell=(h,id)=>book.get('spells/'+id)?.spell||h.customSpells.find(s=>s.id===id)
export const isRitual=s=>s.custom?s.ritual:s.info.includes('Ритуал')
export const spellFields=s=>s.custom?{Сотворение:s.time,Дистанция:s.range,Длительность:s.duration,Компоненты:s.components}:book.get('spells/'+s.id)?.fields||{}
export const hasSpellRolls=plan=>!!(plan.attack||plan.test||plan.rolls.length||plan.saves.length)

// The offline catalogue stores the dice inside the rule text. Read ordinary
// dice and the per-slot increase separately. Multi-part spells are resolved below.
function diceIn(text){
  return [...text.matchAll(/(\d+)к(\d+)(?:\s*\+\s*(\d+|ваш модификатор))?/gi)].map(m=>({
    count:Number(m[1]),sides:Number(m[2]),bonus:Number(m[3])||0,addMod:m[3]==='ваш модификатор'
  }))
}
const healing=new Set(['Cure Wounds','Healing Word','Mass Healing Word','Mass Cure Wounds','Aura of Vitality','Regenerate','Prayer of Healing','Alustriel’s Mooncloak'])
const effects=new Set(['Guidance','Blade Ward','Bless','Bane','Resistance','Ray of Enfeeblement','Blink','Control Weather','Time Stop','Reincarnate','Confusion','Wish','Enlarge/Reduce'])
export function spellRolls(d,src,s,level=s.level,weaponIndex=0){
  const en=s.en,mod=d.mods[src.stat],up=Math.max(0,level-s.level)
  const tier=[5,11,17].filter(n=>d.level>=n).length
  const attack=s.custom?s.check==='attack':en!=='Wish'&&(/атака заклинанием/i.test(s.info)||en==='Spiritual Weapon'||en==='True Strike')
  const full=book.get('spells/'+s.id)?.full||''
  const saves=s.custom?(s.check==='none'||attack?[]:[spellChecks[s.check]]):en==='Wish'?[]:s.info.split(' · ').filter(k=>k.startsWith('Спасбросок '))
  if(!saves.length&&en!=='Aura of Evasion'&&en!=='Wish'){
    for(const [,stat] of full.matchAll(/спасбросок (Силы|Ловкости|Мудрости|Телосложения|Интеллекта|Харизмы)/gi)){
      const label='Спасбросок '+stat
      if(!saves.includes(label))saves.push(label)
    }
  }
  const rolls=[],notes=[]
  const result={attack,saves,rolls,notes,level,dc:src.dc}
  const add=(label,count,sides,bonus=0,hit=false)=>{
    if(count||bonus)rolls.push({label,count,sides,bonus,hit})
  }
  if(s.custom){
    add([spellResults[s.result],s.damageType].filter(Boolean).join(' · '),s.count+s.scale*(s.level?up:tier),s.sides,s.bonus+(s.addMod?mod:0),attack&&s.result==='damage')
    return result
  }
  const cantrip=!s.level&&d.cantrips.find(a=>a.spell===s&&a.source===src.label)
  const boost=src.cantripEffects?.get(s)?.blast?Math.max(0,d.mods[5]):0
  if(cantrip?.notes)notes.push(cantrip.notes)
  switch(en){
    case 'Dispel Magic':
      result.test={kind:'test',key:src.stat,label:'Проверка заклинательной характеристики'}
      notes.push('Эффекты до '+level+'-го уровня снимаются автоматически. Для каждого более высокого уровня Сл равна 10 + уровень эффекта.')
      return result
    case 'Contact Other Plane':
      result.saves=[]
      result.test={kind:'magicSave',key:3,label:'Ваш спасбросок Интеллекта · Сл 15'}
      add('Урон при провале',6,6)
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
        add('Дополнительно · Излучение',tier,6,boost)
        return result
      }
      result.weapons=weapons.map(w=>w.name)
      result.weaponIndex=weaponIndex
      const delta=mod-(d.mods[weapon.stat]??0),die=damageRoll(weapon.damage)
      result.strike={...weapon,stat:src.stat,attack:weapon.attack+delta}
      add('Урон · '+weapon.name,die.count,die.sides,die.bonus+delta+boost,true)
      if(tier)result.strikeDice=['Излучение',6,1,tier]
      return result
    }
    case 'Shillelagh':add('Кость оружия',tier===3?2:1,[8,10,12,6][tier],mod);return result
    case 'Toll the Dead':add('Полные хиты',tier+1,8,boost);add('Цель ранена',tier+1,12,boost);return result
    case 'Sorcerous Burst':
      notes.push('За каждую восьмёрку можно добавить к8, всего до '+Math.max(0,mod)+' дополнительных костей.')
      add('Урон',tier+1,8,boost,true)
      if(mod>0)add('Дополнительная кость',1,8)
      return result
    case 'Mind Sliver':add('Урон',tier+1,6,boost);add('Штраф к спасброску',1,4);return result
    case 'Eldritch Blast':notes.push('Лучей · '+(tier+1)+'. Бросайте атаку и урон для каждого.');add('Урон луча',1,10,boost,true);return result
    case 'Chromatic Orb':
      result.orb=true
      notes.push('Звук, кислота, огонь, холод, электричество или яд. При одинаковых значениях на к8 возможен переход на новую цель в 30 фт. Максимум переходов · '+level+'.')
      add('Урон шара',3+up,8,0,true);return result
    case 'Magic Missile':
      notes.push('Дротиков · '+(3+up)+'. Попадание автоматическое.')
      add('Один дротик',1,4,1);add('Все дротики',3+up,4,3+up);return result
    case 'Mirror Image':
      notes.push('После попадания выберите число оставшихся отражений. Если на любой кости выпало 3 или больше, уничтожается отражение.')
      for(const n of [3,2,1])add('Осталось отражений · '+n,n,6)
      return result
    case 'Teleport':
      add('Место назначения',1,100);add('Неудача · урон',3,10);add('Расстояние в милях',2,12);add('Направление',1,8);return result
    case 'Scorching Ray':notes.push('Лучей · '+(3+up)+'. У каждого своя атака и урон.');break
    case 'Spellfire Flare':notes.push('Потоков · '+(1+up)+'. Бросайте отдельно.');break
    case 'Steel Wind Strike':notes.push('Отдельная атака по каждой цели, до пяти целей.');break
    case 'Blade of Disaster':notes.push('Две атаки. Критическое попадание при 18–20 на к20.');break
    case 'Ice Knife':add('Попадание',1,10,0,true);add('Взрыв · Холод',2+up,6);return result
    case 'Witch Bolt':add('Попадание',2+up,12,0,true);add('Следующий ход',1,12);return result
    case 'Melf’s Acid Arrow':add('Попадание',4+up,4,0,true);add('В конце хода',2+up,4);return result
    case 'Bigby’s Hand':add('Кулак',5+2*up,8,0,true);add('Сжатие',4+2*up,6,mod);return result
    case 'Divine Smite':add('Урон',2+up,8);add('Исчадие или нежить',3+up,8);return result
    case 'False Life':add('Временные хиты',2,4,4+5*up);return result
    case 'Elemental Weapon':add('Дополнительный урон',level>=7?3:level>=5?2:1,4);return result
    case 'Ice Storm':add('Дробящий',2+up,10);add('Холод',4,6);return result
    case 'Vitriolic Sphere':add('Урон',10+2*up,4);add('Позже',5,4);return result
    case 'Lightning Arrow':add('Стрела',4+up,8);add('Взрыв',2+up,8);return result
    case 'Wall of Ice':add('Стена',10+up*2,6);add('Холодный воздух',5+up,6);return result
    case 'Conjure Constructs':add('Урон',3+up,6);add('Временные хиты',1+up,6,mod);return result
    case 'Conjure Celestial':add('Лечение',4+up,12,mod);add('Урон',6+up,12);return result
    case 'Conjure Elemental':add('Первичный урон',8+up,8);add('Повторный урон',4+up,8);return result
    case 'Hunger of Hadar':add('Обычный урон',2,6);if(up)add('Усиленный урон одного типа',2+up,6);return result
    case 'Backlash':add('Снижение урона',4+up,6,mod);add('Урон',4+up,6);return result
    case 'Negative Energy Flood':add('Урон',3+up,10,25);add('Временные хиты нежити',3,10);return result
    case 'Meteor Swarm':add('Огонь',20,6);add('Дробящий',20,6);return result
    case 'Destructive Wave':add('Звук',5,6);add('Излучение или некротический',5,6);return result
    case 'Flame Strike':add('Огонь',5+up,6);add('Излучение',5+up,6);return result
    case 'Jallarzi’s Storm of Radiance':add('Излучение',2+up,10);add('Звук',2+up,10);return result
    case 'Prismatic Spray':add('Цвет луча',1,8);add('Урон',12,6);return result
    case 'Simbul’s Synostodweomer':case 'Wither and Bloom':case 'Arcane Vigor':{
      const self=en==='Arcane Vigor'
      const limit=self?2+2*up:en==='Wither and Bloom'?1+up:'уровня потраченной ячейки'
      if(en==='Wither and Bloom')add('Урон',3+up,6)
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
    add(seen.size?'Другой бросок':label,amount,sides,bonus+(addMod?mod:0)+boost,attack&&!seen.size)
    seen.add(key)
  }
  const chance=base.match(/\d+%/)?.[0]
  if(chance)add('Проверка шанса · '+chance,1,100)
  return result
}
