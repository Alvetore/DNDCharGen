import {endInvisibility} from './dnd-session.js'
import {tempGrant} from './dnd-feats.js'
import {addDeferred} from './dnd-azeroth-feats.js'

// Each family card can be carried instead of one of its individual bottles.
// The choice belongs to the current use, never to the entire stack.
const families=new Map([
  [16522,[256,16523,16524,16525]],
  [16827,[16829,16830,16831,16832,16833,16834]],
  [22124,[22234,22235,22236]],
  [22125,[22237,22238,22239]],
  [22229,[22231,22230,22232,22233]]
])
const healing=new Map([[256,[2,2]],[16523,[4,4]],[16524,[8,8]],[16525,[10,20]]])
const healingNames=new Map([[256,'Обычное'],[16523,'Большое'],[16524,'Отличное'],[16525,'Превосходное']])
const mana=[1,3,5]
const giants=[21,23,23,25,27,29]
const giantNames=['Холмовой','Ледяной','Каменный','Огненный','Облачный','Штормовой']
const trollBlood=new Map([[22231,2],[22230,4],[22232,6],[22233,8]])
const resistanceTypes=['Кислота','Холод','Огонь','Силовой','Электричество','Некротический','Яд','Психический','Излучение','Звук']
const breathTypes=['Кислота','Огонь','Холод','Электричество','Яд']
const cures=['deafened','blinded','poisoned','paralyzed']
const timers=new Map([
  [16002,['potionEthereal','Эфирность',600,'Эфирность на 1 час. При возврате в занятое место получите 2 Силового урона за каждый фут вытеснения.']],
  [16004,['potionFreedom','Свобода перемещения',4800,'Свобода перемещения на 8 часов. Скорость плавания равна вашей скорости.']],
  [16013,['potionLove','Любовное зелье · ожидание',100,'Когда за 10 минут впервые увидите существо, отметьте его на листе. Очарование длится час.']],
  [16022,['potionAnimals','Дружба с животными',14400,'Сотворить на 3-м уровне · до 3 Зверей в 30 фт. · Мдр Сл 13. Провал — Очарованный до 24 ч. или до урона от вас или союзника.']],
  [16023,['potionClairvoyance','Подсматривание',100,'До 10 минут без концентрации']],
  [16024,['potionClimb','Лазание',600,'Скорость лазания равна вашей скорости. Преимущество на Атлетику только при лазании.']],
  [16025,['potionLanguages','Понимание языков',600,'Понимание языков на 1 час']],
  [16026,['potionDiminution','Уменьшение',2400,'Уменьшение на 1к4 часа без концентрации']],
  [16027,['potionFire','Огненное дыхание',600,'До трёх выдохов за час. Бонусное действие · одна цель в 30 фт. · 4к6 Огнём, Лов Сл 13 для половины.']],
  [16028,['potionFlight','Полёт и парение',600,'Скорость полёта равна вашей скорости, можно парить']],
  [16029,['potionGas','Газообразная форма',600,'Туман на 1 час без концентрации. Только полёт 10 фт. с парением. Нельзя говорить, использовать вещи, атаковать или творить заклинания. Завершите Бонусным действием.']],
  [16031,['potionGreater','Высшая невидимость',600,'Невидимость на 1 час, в том числе при атаке']],
  [16032,['potionGrowth','Увеличение',100,'Увеличение на 10 минут без концентрации']],
  [16033,['potionHeroism','Героизм',600,'Благословение и 10 временных хитов на 1 час']],
  [16035,['resistance','Неуязвимость · зелье',10,'Сопротивление всему урону на 1 минуту']],
  [16037,['potionThoughts','Обнаружение мыслей',100,'10 минут без концентрации · Сл 13']],
  [16039,['potionPugilism','Кулачный бой',100,'Безоружный удар · +1к6 Силового урона на 10 минут']],
  [16041,['potionHaste','Ускорение',10,'1 минута без концентрации и вялости в конце']],
  [16042,['vitality','Живучесть',14400,'Снимает Истощение и Отравление. Максимум лечения от Костей хитов на 24 часа.']],
  [16043,['potionWater','Дыхание под водой',14400,'Дыхание под водой на 24 часа']],
  [21166,['potionTireless','Неустанность',14400,'24 часа без сна · долгий отдых за 4 часа спокойной сосредоточенности']],
  [22141,['potionTitans','Фляга титанов',600,'Максимум и текущие хиты +30 на 1 час']]
])
export const potionDurations=Object.fromEntries([
  ...[...timers.values()].map(([key,...details])=>[key,details]),
  ['potionGrease',['Намасливание',4800,'Квадрат 10 × 10 фт. на 8 часов. Труднопроходимая местность. Спасбросок Ловкости при появлении области, входе и в конце хода.']],
  ['potionDragon',['Дыхание дракона',10,'1 минута без концентрации. Действие Магия · Конус 15 фт. · 3к6, Лов Сл 13 для половины.']],
  ['potionSkeleton',['Скелет · дыхание не требуется',2400,'Эликсир Гогельмогеля · скелетообразный облик на 1к4 часа']],
  ['potionFeather',['Медленное падение · 60 фт. за раунд',100,'Эликсир Гогельмогеля · на 10 минут без урона от падения']],
  ...giants.map(str=>['potionStr'+str,['Сила '+str,600,'Зелье силы великана']]),
  ...resistanceTypes.map((name,i)=>['potionRes'+i,['Сопротивление · '+name,600,'Зелье сопротивления']]),
  ...[...trollBlood.values()].map(n=>['potionTroll'+n,['Троллья кровь · +'+n+' в начале хода при 1+ хите',10,'Отмечайте лечение вручную']])
])

export function potionBonuses(fx,gear,resist){
  if(fx.potionGas){
    gear.flightHover=true
    resist.push('Дробящий','Колющий','Рубящий')
  }
  if(fx.potionFreedom)gear.freeAction=gear.swimAtSpeed=true
  if(fx.potionSkeleton)gear.noBreath=true
  if(fx.potionFlight)gear.hover=true
  if(fx.potionWater)gear.waterBreathing=true
  if(fx.potionClimb)gear.climb=true
  if(fx.potionGreater)fx.greater=true
  if(fx.potionHaste)fx.haste=true
  if(fx.potionHeroism)fx.bless=true
  if(fx.potionGrowth)fx.large=true
  if(fx.potionDiminution)fx.small=true
  for(const [i,name] of resistanceTypes.entries())if(fx['potionRes'+i])resist.push(name)
}
export function potionStrength(effects,current){
  for(const n of giants)if(effects['potionStr'+n])current=Math.max(current,n)
  return current
}
const sizes=['Крошечный','Маленький','Средний','Большой','Огромный','Громадный']
export function potionSize(result){
  const {potionGrowth,potionDiminution}=result.effects
  if(!potionGrowth&&!potionDiminution)return
  const index=sizes.indexOf(result.size)
  if(index<0)return
  // The chosen size depends on the available space. Do not apply a second
  // increase over a separately active Enlarge/Reduce effect.
  const delta=Number(!!potionGrowth)-Number(!!potionDiminution)
  const size=sizes[index+delta]
  if(size){
    const carry=[0.5,1,1,2,4,8]
    result.size=size
    result.carry=Math.floor(result.carry*carry[index+delta]/carry[index])
  }
}
// Only clear remaining temporary HP originating from this potion. A later source
// of temporary HP replaces the pool, even when the new value is the same.
export function syncHeroism(h){
  if(!h.choices?.heroismTemp)return
  if(h.temp!==h.choices.heroismTemp||!h.effects.potionHeroism||h.choices.armorField){
    if(h.temp===h.choices.heroismTemp&&h.temp<=15&&!h.effects.potionHeroism&&!h.choices.armorField)h.temp=0
    delete h.choices.heroismTemp
  }
}
const formula=([count,bonus])=>count+'к4 + '+bonus+' хитов'
function variants(id,d){
  if(healing.has(id))return [{heal:healing.get(id),label:healingNames.get(id)+' · '+formula(healing.get(id)),ally:true}]
  if(id===15921)return [{cures,label:'Оглохший, Ослеплённый, Отравленный, Парализованный и магические заражения'}]
  if(id===16002||id===16004){
    const [effect,,,note]=timers.get(id)
    const cost=Math.max(1,sizes.indexOf(d.size)-1)
    const options=[{effect,cost,label:'На себя · 10 минут · −'+cost+' фл. · '+note}]
    if(id===16004)options.push({effect:'potionGrease',cost:1,label:'На землю · действие Магия · −1 фл. · '+potionDurations.potionGrease[2]})
    return options
  }
  if(id===16036){
    const uses=d.potionState.longevity
    const risk=Number.isSafeInteger(uses)&&uses>0?Math.min(uses,10)*10:0
    return [{risk,label:'Возраст −(1к6 + 6) лет, минимум 13 лет. Риск состариться вместо омоложения · '+risk+' %.'}]
  }
  if(id===16038)return [{poison:true,label:'4к6 урона Ядом. Затем Тел Сл 13, при провале Отравленный на 1 час.',
    blocked:d.potionState.poisonPending?'Сначала завершите спасбросок от яда':''}]
  if(id===21165)return breathTypes.map(type=>({effect:'potionDragon',type,label:type+' · '+potionDurations.potionDragon[2]}))
  if(id===22168)return [{random:true,label:'1к6 · облик скелета, уменьшение или медленное падение.'}]
  if(id===16034)return [{invisible:true,label:'Невидимость на 1 час · до атаки, нанесения урона или сотворения заклинания'}]
  if(id===16040)return resistanceTypes.map((name,i)=>({effect:'potionRes'+i,label:'Сопротивление · '+name+' · 1 час'}))
  if(id>=16829&&id<=16834){
    const n=giants[id-16829]
    return [{effect:'potionStr'+n,label:giantNames[id-16829]+' великан · Сила '+n+' на 1 час',
      blocked:d.scores[0]>=n?'Сила уже равна '+n+' или выше':''}]
  }
  if(trollBlood.has(id)){
    const n=trollBlood.get(id)
    return [{effect:'potionTroll'+n,fixed:n,label:'+'+n+' хитов сразу и в начале каждого хода в течение минуты при 1+ хите. Повторное лечение отмечайте вручную.'}]
  }
  if(id>=22234&&id<=22239){
    const i=(id-22234)%3,tier=mana[i],count=3*(i+1),heal=id>=22237?[count,count]:null
    const pools=d.magic.slotPools.filter(p=>p.left<p.max&&p.level<=tier)
    const label=(heal?formula(heal)+' · ':'')+'зелье до '+tier+' ур.'
    if(!pools.length)return [{heal,label:label+' · нет потраченных ячеек',blocked:!heal||!d.potionState.missing?'Нет доступной ячейки или потерянных хитов':''}]
    return pools.map(slot=>({heal,slot,label:label+' → '+(slot.pact?'Договор':'ячейка')+' '+slot.level+' ур. ('+slot.left+'/'+slot.max+')'}))
  }
  if(!timers.has(id))return []
  const [effect,,,label]=timers.get(id)
  const option={effect,label}
  if(effect==='potionAnimals'&&(d.potionState.assisted||d.effects.rage||d.untrained))
    option.blocked='Сейчас вы не можете сотворить заклинание'
  if(effect==='potionGas'&&d.potionState.missing>=d.hp)option.blocked='Газообразная форма заканчивается при 0 хитов'
  if(effect==='potionDiminution')option.hours=true
  if((effect==='potionDiminution'&&d.effects.large)||(effect==='potionGrowth'&&d.effects.small))
    option.blocked='На герое уже действует противоположный эффект размера'
  if(effect==='vitality')option.cures=['poisoned']
  if(effect==='potionHeroism'&&d.potionState.temp){
    const keep={effect,label:'Благословение · оставить '+d.potionState.temp+' врем. хитов',keep:true}
    return [keep,{effect,label:'Благословение · заменить '+d.potionState.temp+' врем. хитов на '+tempGrant(d,10)}]
  }
  return [option]
}
export function potionChoices(item,d){
  if(!item||item.copy||item.entry.kind!=='Зелье'||!d.potionState)return []
  const root=parseInt(item.entry.key.slice(6),10)
  return (families.get(root)||[root]).flatMap(id=>variants(id,d).map(o=>({
    ...o,key:id+'-'+(o.slot?.key||o.type||o.effect||(o.risk??'use'))+(o.keep?'-keep':''),
    blocked:item.away?item.away==='drop'?'Предмет на земле':'Снаряжение слито с Диким обликом':
      d.effects.potionGas?'В Газообразной форме нельзя пользоваться предметами':
      o.cost>item.quantity?'Нужно флаконов · '+o.cost:
      o.invisible&&d.potionState.buffLimit?'Сначала освободите место в эффектах':o.blocked
  })))
}
export function potionPlan(d,key,choice,ally){
  const item=d.magicGear.items.find(m=>m.id===key)
  const option=potionChoices(item,d).find(o=>o.key===choice)
  if(!option||option.blocked||d.potionState.dead||ally&&(!option.ally||d.potionState.assisted))return
  if(option.ally&&!ally&&!d.potionState.missing)return
  const maximum=!ally&&!!d.effects.hope
  const dice=[]
  if(option.hours)dice.push({count:1,sides:4,bonus:0,label:'Часы'})
  if(option.heal&&!maximum)dice.push({count:option.heal[0],sides:4,bonus:option.heal[1]})
  if(option.poison)dice.push({count:4,sides:6,label:'Урон Ядом'})
  if(option.random)dice.push({count:1,sides:6,label:'Эффект'},{count:1,sides:4,label:'Часы при 1–4 на к6'})
  if(option.risk!==undefined){
    if(option.risk)dice.push({count:1,sides:100,label:'Старение при '+option.risk+' или меньше'})
    dice.push({count:1,sides:6,bonus:6,label:'Лет'})
  }
  const mixology=!!d.magicGear.mixology&&!ally&&!item.entry.en.startsWith('Oil of ')
  return {label:item.entry.name+(ally?' · другому существу':''),dice,maximum,option,ally,mixology}
}
const validFace=(n,sides)=>Number.isInteger(n)&&n>=1&&n<=sides
export function potionRoll(plan,roll){
  if(plan.option.poison){
    const dice=Array.from({length:4},()=>roll(6))
    if(dice.every(n=>validFace(n,6)))return {poison:dice}
    return
  }
  if(plan.option.random){
    const face=roll(6)
    if(!validFace(face,6))return
    if(face>4)return {face,effect:'potionFeather'}
    const hours=roll(4)
    if(validFace(hours,4))return {face,hours,effect:face>2?'potionDiminution':'potionSkeleton'}
    return
  }
  if(plan.option.risk!==undefined){
    const chance=plan.option.risk?roll(100):undefined
    if(plan.option.risk&&!validFace(chance,100))return
    const years=roll(6)
    if(validFace(years,6))return {chance,years:(years+6)*(chance&&chance<=plan.option.risk?1:-1)}
    return
  }
  if(plan.option.hours){
    const hours=roll(4)
    if(validFace(hours,4))return {hours,total:0}
    return
  }
  const {heal,fixed}=plan.option
  if(!heal)return {total:fixed||0}
  const faces=Array.from({length:heal[0]},()=>plan.maximum?4:roll(4))
  if(!faces.every(n=>validFace(n,4)))return
  return {total:faces.reduce((sum,n)=>sum+n,heal[1]),faces}
}
export function applyPotion(h,d,plan,result,{changeHitPoints,setCondition,spend,damageAfter}){
  const {slot,cures,invisible,keep,label}=plan.option
  const effect=result.effect||plan.option.effect
  const {total,faces}=result,notes=[]
  if(result.poison){
    const raw=result.poison.reduce((n,v)=>n+v,0)
    const damage=damageAfter(d,raw,'Яд',undefined,undefined,()=>addDeferred(h))
    if(damage)changeHitPoints(h,d,-damage)
    notes.push('Яд · '+result.poison.join(' + ')+' = '+raw,'Получено урона · '+damage)
    if(!d.conditionImmunity.has('poisoned')){
      h.choices.potionPoisonSave=plan.mixology?2:1
      notes.push('Спасбросок Телосложения Сл 13 на листе')
    }else notes.push('Иммунитет к Отравлению')
  }
  if(result.years){
    h.choices.longevity=Math.min(10,plan.option.risk/10+1)
    if(result.chance)notes.push('к100 · '+result.chance)
    notes.push('Изменение возраста · '+(result.years>0?'+':'')+result.years)
    // Preserve free-form biographies and update only an unambiguous age in years.
    const age=h.age.trim().match(/^(\d{1,8})(\s+(?:год|года|лет))?$/i)
    if(age){
      const before=Number(age[1]),after=Math.max(Math.min(before,13),before+result.years)
      const unit=after%100>=11&&after%100<=14?'лет':after%10===1?'год':[2,3,4].includes(after%10)?'года':'лет'
      h.age=String(after)+(age[2]?' '+unit:'')
      notes.push('Возраст · '+before+' → '+after)
    }else notes.push('Укажите возраст вручную, минимум 13 лет')
  }
  if(faces)notes.push(plan.maximum?'Максимум · '+total:'Бросок '+faces.join(' + ')+' + '+plan.option.heal[1]+' = '+total)
  if(plan.ally)return notes.concat('Передайте союзнику '+total+' хитов').join(' · ')
  if(total){
    const before=h.damage
    changeHitPoints(h,d,total)
    notes.push('Хиты +'+(before-h.damage))
  }
  if(slot){
    spend(h,slot,-1)
    notes.push(slot.name+' +1')
  }
  if(cures)for(const key of cures){
    setCondition(h,key,false)
    if(key==='poisoned')delete h.choices.potionPoisonSave
  }
  if(effect==='vitality')h.exhaustion=0
  if(effect==='potionHeroism'&&!keep){
    delete h.choices.armorField
    h.temp=h.choices.heroismTemp=tempGrant(d,10)
  }
  if(effect==='potionTitans'&&!h.effects.potionTitans&&h.damage===d.hp)h.deathSuccesses=h.deathFails=0
  if(effect==='potionAnimals')endInvisibility(h)
  if(effect==='potionFire')h.choices.potionFireUses=3
  if(effect==='potionDragon')h.choices.potionDragonType=plan.option.type
  const scale=plan.mixology?2:1
  const duration=effect?scale*(result.hours?result.hours*600:potionDurations[effect][1]):0
  if(effect==='potionLove'&&duration>=(h.effects.potionLove||0)){
    if(plan.mixology)h.choices.loveMix=1
    else delete h.choices.loveMix
  }
  if(effect)h.effects[effect]=Math.max(h.effects[effect]||0,duration)
  if(invisible){
    h.buffs=h.buffs.filter(b=>b.kind!=='invisible'||b.source!==plan.label)
    h.buffs.push({kind:'invisible',left:600*scale,source:plan.label,choice:''})
  }
  if(cures&&!effect)notes.push('Состояния сняты. Магические заражения уберите вручную.')
  if(result.face)notes.push('к6 · '+result.face)
  if(effect||invisible)notes.push(plan.mixology?'Миксология · '+(effect?potionDurations[effect][0]:'Невидимость')+' · '+(duration||1200)+' р.':
    result.hours?potionDurations[effect][0]+' · '+result.hours+' ч.':result.face?potionDurations[effect][2]:label)
  return notes.join(' · ')
}

// These actions belong to the drinker and survive consumption of the last vial.
export function potionActions(h,d){
  if(d.classic)return []
  const actions=[]
  const {potionLove,potionFire,potionDragon}=h.effects
  const {potionDragonType:type,potionFireUses:left}=h.choices
  if([1,2].includes(h.choices.potionPoisonSave))actions.push({key:'poison',label:'Яд · Тел Сл 13',note:'При провале Отравленный на '+(h.choices.potionPoisonSave===2?'2 часа':'1 час')+'.',dice:[]})
  if(potionLove&&h.damage<d.hp&&!d.conditions.has('blinded')&&!d.conditions.has('unconscious'))
    actions.push({key:'love',label:'Вижу первое существо',note:'Любовное зелье · Очарованный на '+(h.choices.loveMix===1?'2 часа':'1 час')+'.',dice:[]})
  if(h.damage>=d.hp||d.conditions.has('incapacitated'))return actions
  if(potionFire&&validFace(left,3))actions.push({key:'fire',label:'Огненное дыхание · '+left+'/3',type:'Огонь',
    note:'Бонусное действие · одна цель в 30 фт. · Лов Сл 13 для половины.',dice:[{count:4,sides:6}]})
  if(potionDragon&&breathTypes.includes(type))actions.push({key:'dragon',label:'Дыхание дракона · '+type,type,
    note:'Действие Магия · Конус 15 фт. · Лов Сл 13 для половины.',dice:[{count:3,sides:6}]})
  return actions
}

function inflictCondition(h,d,key,setCondition,doubled){
  if(d.conditionImmunity.has(key))return false
  // An unrelated indefinite condition or a longer timer must not be shortened.
  if(h.conditions.includes(key)&&!h.conditionRounds[key])return true
  setCondition(h,key,true)
  h.conditionRounds[key]=Math.max(h.conditionRounds[key]||0,doubled?1200:600)
  return true
}

export function resolvePotionAction(h,d,key,roll,setCondition){
  const action=potionActions(h,d).find(a=>a.key===key)
  if(!action)return
  if(key==='poison'){
    if(!Number.isSafeInteger(roll?.total))return
    const doubled=h.choices.potionPoisonSave===2
    delete h.choices.potionPoisonSave
    const outcome=roll.total>=13?'Успех':inflictCondition(h,d,'poisoned',setCondition,doubled)?'Отравленный на '+(doubled?'2 часа':'1 час'):'Иммунитет к Отравлению'
    return 'Телосложение · '+roll.total+' против Сл 13 · '+outcome
  }
  if(key==='love'){
    const doubled=h.choices.loveMix===1
    delete h.effects.potionLove
    delete h.choices.loveMix
    return inflictCondition(h,d,'charmed',setCondition,doubled)?'Очарованный на '+(doubled?'2 часа':'1 час'):'Иммунитет к Очарованию'
  }
  const faces=Array.from({length:action.dice[0].count},()=>roll(6))
  if(!faces.every(n=>validFace(n,6)))return
  const total=faces.reduce((n,v)=>n+v,0)
  if(key==='fire'&&--h.choices.potionFireUses===0){
    delete h.effects.potionFire
    delete h.choices.potionFireUses
  }
  return action.type+' · '+faces.join(' + ')+' = '+total+' · при успехе Лов Сл 13 — '+Math.floor(total/2)
}
