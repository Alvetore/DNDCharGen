import {abilities} from './dnd-skills.js'
import {advanceMartial14} from './dnd-14-class-effects.js'
import {tickWild14,healSheep14} from './dnd-14-wild.js'
import {tickPrey14} from './dnd-14-prey.js'
import {tickUndead14} from './dnd-14-undead.js'
import {tickServants14} from './dnd-14-servants.js'
import {tickConjuration14} from './dnd-14-conjuration.js'
import {tickIllusion14} from './dnd-14-illusion.js'
import {tickEnchantment14} from './dnd-14-enchantment.js'
import {tickControl14} from './dnd-14-control.js'
import {tickDraconic14} from './dnd-14-draconic.js'
import {healShape14} from './dnd-14-shape.js'

// Only tracked conditions are offered. Diseases, curses and ability loss
// can have different causes, so there is no automatic blanket removal.
export const restorations14=new Map([
  ['lesser-restoration',['blinded','deafened','paralyzed','poisoned']],
  ['greater-restoration',['charmed','petrified','exhaustion']]
])
export const restorationChoices14=(h,id)=>(restorations14.get(id)||[]).filter(key=>
  key==='exhaustion'?h.exhaustion>0:h.conditions.includes(key))

// Only effects applied to this hero change the sheet. Concentration on an
// ally or enemy still has its own duration and pending saving throws.
export const effects14=new Map(Object.entries({
  'blade-ward':{flag:'bladeWard',text:'Сопротивление дробящему, колющему и рубящему урону от атак оружием до конца следующего хода. Укажите источник при вводе урона.'},
  'spider-climb':{flag:'spiderClimb',text:'Скорость лазания равна скорости ходьбы. Можно перемещаться по потолку со свободными руками.'},
  'feign-death':{flag:'feignDeath',text:'Недееспособность, слепота, скорость 0. Сопротивление урону, кроме психического. Отравление и болезни временно не действуют.'},
  'aura-of-purity':{flag:'purity',text:'Сопротивление яду. Выберите спасбросок против состояния для преимущества. В радиусе 30 фт. нельзя заболеть.'},
  'death-ward':{flag:'deathWard',text:'При падении до 0 хитов от урона автоматически останется 1 хит. Защита срабатывает один раз.'},
  stoneskin:{flag:'stoneskin',text:'Сопротивление немагическому дробящему, колющему и рубящему урону. Укажите источник при вводе урона.'},
  glibness:{flag:'glibness',text:'На проверках Харизмы результат к20 ниже 15 заменяется на 15.'},
  'mind-blank':{flag:'mindBlank',text:'Иммунитет к психическому урону и очарованию. Разум закрыт от чтения мыслей, чувствования эмоций и прорицания.'},
  foresight:{flag:'foresight',text:'Преимущество на атаки, проверки и спасброски. Врасплох не застать. Атаки против вас с помехой.'},
  bless:{flag:'bless',text:'+1к4 к атакам и спасброскам'},
  'shield-of-faith':{flag:'faith',text:'+2 к КЗ'},
  'mage-armor':{flag:'armor',text:'Без доспехов базовый КЗ не ниже 13 + Лов'},
  shield:{flag:'shield',text:'+5 к КЗ до начала следующего хода'},
  barkskin:{flag:'bark',text:'КЗ не ниже 16'},
  haste:{flag:'haste',text:'Скорость ×2, +2 к КЗ, преимущество на спасброски Ловкости и дополнительное действие с ограничениями. По окончании пропустите движение и действия до конца следующего хода.'},
  longstrider:{flag:'longstrider',text:'+10 футов к скорости'},
  jump:{flag:'jump',text:'Дальность прыжков утроена. Каждый фут прыжка по-прежнему расходует фут перемещения.'},
  darkvision:{flag:'darkvision',text:'Тёмное зрение на 60 футов'},
  'pass-without-trace':{flag:'pass',text:'+10 к Скрытности'},
  'enhance-ability':{flag:'enhance',text:'Преимущество на проверки характеристики. Дополнительные свойства зверя учитывайте отдельно.',choices:abilities},
  'enlarge-reduce':{flag:'size',text:'Проверки и спасброски Силы, изменение урона оружия на 1к4',choices:['Увеличение','Уменьшение']},
  invisibility:{flag:'invisible',text:'Преимущество на атаки. Невидимость прекращается после атаки или сотворения заклинания.'},
  'greater-invisibility':{flag:'greater',text:'Преимущество на атаки, невидимость сохраняется при атаке'},
  'protection-from-energy':{flag:'energy',text:'Сопротивление урону',choices:['Кислота','Огонь','Холод','Электричество','Звук']},
  'fire-shield':{flag:'fireShield',text:'Сопротивление урону',choices:['Холод','Огонь']},
  'protection-from-poison':{flag:'poisonWard',text:'Сопротивление урону ядом. Преимущество против отравления учитывайте отдельно.'},
  'divine-favor':{flag:'favor',text:'+1к4 излучением к урону атак оружием'},
  'crusaders-mantle':{flag:'mantle',text:'+1к4 излучением к урону атак оружием'},
  'beacon-of-hope':{flag:'hope',text:'Максимум лечения, преимущество на спасброски Мудрости и от смерти'},
  regenerate:{flag:'regenerate',text:'Лечение в начале каждого хода. Для другой цели ведите хиты на её листе.'},
  'holy-aura':{flag:'aura',text:'Преимущество на спасброски'},
  'circle-of-power':{flag:'circle',text:'Преимущество на спасброски от магии'},
  'aura-of-life':{flag:'life',text:'Сопротивление некротическому урону'}
}))

function baseDuration14(spell,level){
  const {id,duration}=spell
  if(id==='major-image'&&level>=6||id==='bestow-curse'&&level>=5)return 0
  if(id==='bestow-curse'&&level===4)return 100
  if(id==='magic-circle')return (level-2)*600
  if(id==='hex'||id==='hunters-mark')return level>=5?14400:level>=3?4800:600
  if(id==='dominate-beast'||id==='dominate-person')return [10,100,600,4800][Math.min(3,level-spell.level)]
  if(id==='dominate-monster'&&level===9)return 4800
  const match=duration.match(/^(?:До )?(\d+) (раунд|мин|ч|сут)/)
  return match?Number(match[1])*({раунд:1,мин:10,ч:600,сут:14400})[match[2]]:0
}

export function duration14(spell,level,extended=false){
  const rounds=baseDuration14(spell,level)
  return extended&&rounds>=10&&rounds<14400?Math.min(14400,rounds*2):rounds
}

export function timeLeft14(n){
  if(n===null)return 'до рассеивания'
  if(n===Infinity)return 'до снятия'
  if(n&&n%14400===0)return n/14400+' сут'
  if(n&&n%600===0)return n/600+' ч'
  if(n&&n%10===0)return n/10+' мин'
  const last=n%10
  const plural=n%100>=11&&n%100<=14||last===0||last>=5
  return n+(plural?' раундов':last===1?' раунд':' раунда')
}

export const readFocusChecks14=checks=>Array.isArray(checks)?checks.filter(n=>Number.isSafeInteger(n)&&n>=10&&n<=9999).slice(0,100):[]

export function readEffect14(spell,data){
  if(!spell||!data)return null
  const effect=effects14.get(spell.id)
  if(!effect&&!spell.concentration)return null
  const state={id:spell.id}
  if(spell.concentration){
    state.checks=readFocusChecks14(data.checks)
    // Existing 3.2.0–3.2.1 saves have neither a target nor a remaining time.
    if(data.left==null&&data.level==null)return state
  }
  const {level,left}=data
  if(!Number.isInteger(level)||level<spell.level||level>(spell.level?9:0)||!Number.isInteger(left)||left<1)return null
  const max=duration14(spell,level,data.extended===true)
  if(!max)return null
  if(data.extended===true&&max>duration14(spell,level))state.extended=true
  state.level=level
  state.left=Math.min(left,max)
  if(effect){
    if(spell.id==='regenerate'){
      if(data.self===false)return null
      if(data.life===true)state.life=true
    }
    state.self=!spell.concentration||spell.range.startsWith('На себя')||data.self===true
    if(state.self&&typeof data.companion==='string'&&data.companion.length<=64)state.companion=data.companion
    if(spell.id==='invisibility'&&state.self&&data.allies===true&&(level>=3||data.twinned===true)){
      state.allies=true
      if(level===2)state.twinned=true
    }
    if(effect.choices)state.choice=effect.choices.includes(data.choice)?data.choice:effect.choices[0]
  }
  return state
}

export function breakInvisibility14(h){
  if(h.wild){
    delete h.wild.effects[69]
    delete h.wild.effects[89]
  }
  const focus=h.focus
  if(focus?.id!=='invisibility'||!focus.self)return
  if(!focus.allies)h.focus=null
  else{
    focus.self=false
    delete focus.allies
    delete focus.twinned
  }
}

export function applySpell14(h,spell,level,options={},life=false){
  breakInvisibility14(h)
  const extended=options.meta==='extended',twinned=options.meta==='twinned'
  const state=readEffect14(spell,{level,left:duration14(spell,level,extended),extended,twinned,life,
    self:options.self!==false,choice:options.choice,allies:twinned||options.allies})
  if(!state)return
  if(spell.id==='foresight'&&options.self===false)h.ongoing=h.ongoing.filter(e=>e.id!==spell.id)
  if(spell.concentration)h.focus=state
  else if(options.self!==false||spell.range.startsWith('На себя')){
    h.ongoing=h.ongoing.filter(e=>e.id!==spell.id)
    h.ongoing.push(state)
  }
}

export const regeneration14=effect=>1+(effect.life?effect.level+2:0)

function regenerate(h,rounds){
  const effect=h.ongoing.find(e=>e.id==='regenerate'),wave=h.wild?.effects[15]||0
  if(!effect&&!wave||h.massiveDamage||h.deathFails>=3||h.exhaustion>=6)return 0
  const healing=n=>(effect?Math.min(n,effect.left)*regeneration14(effect):0)+Math.min(n,wave)*5
  // Only turns after a transformation ends can heal the underlying body.
  const sheep=h.wild?.sheepHp?healing(Math.min(rounds,h.wild.effects[77])):0
  const inForm=Math.max(0,healing(Math.min(rounds,h.shape?.left||0))-sheep)
  const formGain=healSheep14(h,sheep)+(inForm?healShape14(h,inForm):0)
  const gain=Math.min(h.damage||0,healing(rounds)-inForm-sheep)
  if(gain){
    h.damage-=gain
    h.deathSuccesses=h.deathFails=0
  }
  return gain+formGain
}

export function advance14(h,rounds){
  if(!Number.isSafeInteger(rounds)||rounds<=0)return
  const healed=regenerate(h,rounds)
  tickWild14(h,rounds)
  tickUndead14(h,rounds)
  tickServants14(h,rounds)
  tickConjuration14(h,rounds)
  tickIllusion14(h,rounds)
  tickDraconic14(h,rounds)
  tickEnchantment14(h,rounds)
  tickControl14(h,rounds)
  if(h.spent){
    delete h.spent.bombardment
    delete h.spent.harvest
    delete h.spent.greatWeapon
    delete h.spent.savageAttacker
  }
  if(h.focus?.left&&(h.focus.left-=rounds)<=0)h.focus=null
  if(h.theft&&(h.theft.left-=rounds)<=0)h.theft=null
  if(h.shape&&(h.shape.left-=rounds)<=0)h.shape=null
  if(h.shape?.web==='spent')h.shape.web='roll'
  tickPrey14(h,rounds)
  h.ongoing=h.ongoing.filter(e=>(e.left-=rounds)>0)
  h.rage=Math.max(0,h.rage-rounds)
  advanceMartial14(h,rounds)
  return healed
}

export function activeSpells14(h,d){
  if(d.worn)h.ongoing=h.ongoing.filter(e=>e.id!=='mage-armor')
  const active=h.focus?.self?[...h.ongoing,h.focus]:h.ongoing
  const fx=d.effects
  for(const {id,choice} of active){
    const {flag}=effects14.get(id)
    if(flag==='size')fx[choice==='Увеличение'?'large':'small']=true
    else if(flag==='enhance'){
      const stat=abilities.indexOf(choice)
      d.bonuses.push({kind:'enhance',choice:String(stat)})
    }else if(flag==='energy'||flag==='fireShield')d.wards.resist.push(choice)
    else fx[flag]=true
  }
  if(fx.life)d.wards.resist.push('Некротический')
  if(fx.poisonWard||fx.purity)d.wards.resist.push('Яд')
  if(fx.feignDeath){
    d.conditions.add('incapacitated')
    d.conditions.add('blinded')
    d.conditions.delete('poisoned')
  }
  // An ability advantage and Foresight still give a single +5.
  const enhanced=active.find(e=>e.id==='enhance-ability')?.choice
  for(const [i,stat] of [4,4,3].entries())if(fx.foresight||enhanced===abilities[stat])d.passive[i]+=5
  d.wards.resist=[...new Set(d.wards.resist)]
  if(fx.pass)d.skillBonus['Скрытность']+=10
  if(fx.invisible||fx.greater)d.conditions.add('invisible')
  if(fx.darkvision)d.dark=Math.max(d.dark,60)
  if(fx.armor)d.ac=Math.max(d.ac,13+d.mods[1]+(d.shield?2:0)+(d.shape?0:d.racialArmorBonus||0)+h.acBonus)
  d.ac+=(fx.haste?2:0)+(fx.faith?2:0)+(fx.shield?5:0)
  if(fx.bark)d.ac=Math.max(d.ac,16)
}
