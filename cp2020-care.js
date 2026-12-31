import {calculateCP,checkCP,limits,skillBase} from './cp2020.js'
import {permanentDamage} from './cp2020-conditions.js'
import {elapseDrugs,speedheal,drugPlan,drugResult,drugModifiers} from './cp2020-drug-effects.js'

// С. 115–117. В файле храним вид помощи и накопленные пол-очка, но не производный темп.
const mortal=13
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const flags=(...values)=>values.every(v=>typeof v==='boolean')
export function readCare(raw,wounds){
  if(raw===null)return null
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)&&within(wounds,1,limits.wounds[1])){
    const {kind,half,speed,nano}=raw
    const count=Object.keys(raw).length
    if(kind==='stabilize'&&count===1&&wounds>=mortal)return {kind}
    if(kind==='firstAid'&&count===2&&flags(half))return {kind,half}
    if(kind==='medicalTech'&&count===4&&flags(half,speed,nano))return {kind,half,speed,nano}
  }
  throw Error('Проверьте запись о лечении.')
}
export function stable(h){
  return h.wounds>=mortal&&!!h.care
}
// С. 85 и 117. Клинический курс и импланты дают один бонус нанотехнологии.
export function careProfile(care,inventory=[]){
  const base=care?.kind==='medicalTech'?1:care?.kind==='firstAid'?0.5:0
  const implant=id=>inventory.some(row=>row.id===id)
  let nano='',bonus=0
  if(base){
    if(care.nano){nano='Нанотехнология';bonus=1}
    else if(implant('c-antibodies')){nano='Усиленные антитела';bonus=1}
    else if(implant('c-nanosurgeons')){nano='Нанохирурги';bonus=base}
  }
  return {base,nano,bonus,rate:base+bonus+(base&&care.speed?1:0)}
}
export const careRate=(care,inventory)=>careProfile(care,inventory).rate

// С. 124. Длительность одной дозы меньше суток. Учитываем её в первый
// день только по решению Рефери и не складываем со Спидхилом.
export function healingBonus(h){
  if(!careRate(h.care))return 0
  return Math.max(0,drugModifiers(h.drugs).healing-(h.care.speed?1:0))
}
export function careKinds(h){
  if(!within(h.wounds,1+permanentDamage(h),limits.wounds[1])||h.care?.kind==='medicalTech')return []
  if(h.wounds>=mortal&&!h.care)return ['stabilize']
  return h.care?.kind==='firstAid'?['medicalTech']:['firstAid','medicalTech']
}

export function carePlan(h,{kind,self=false,base,luck=0,hospital=false,ambulance=false,cryo=false,speed=false,nano=false,stock=null}){
  const available=careKinds(h)
  const stabilizing=kind==='stabilize'
  if(!available.includes(kind)){
    if(!h.wounds)throw Error('Для лечения нужны ранения.')
    if(stabilizing)throw Error('Стабилизация не требуется.')
    if(available.includes('stabilize'))throw Error('Сначала стабилизируйте пациента.')
    throw Error('Этот способ лечения недоступен.')
  }
  if(!flags(self,hospital,ambulance,cryo,speed,nano))throw Error('Проверьте способ оказания помощи.')
  if(!stabilizing&&(hospital||ambulance||cryo))throw Error('Эти бонусы действуют только при стабилизации.')
  if((speed||nano)&&kind!=='medicalTech')throw Error('Ускоренное лечение проводит медтехник.')
  if(stock!==null&&!speed)throw Error('Выберите Спидхил для списания из запаса.')
  if(self){
    if(kind!=='firstAid')throw Error('Себе можно оказать только первую помощь.')
    const d=calculateCP(h)
    if(!within(luck,0,d.luck))throw Error('Доступная Удача · '+d.luck+'.')
    base=skillBase(h,d,'firstAid')
  }else{
    if(!within(base,1,99))throw Error('Укажите сумму ТЕХ и навыка помощника от 1 до 99.')
    if(luck!==0)throw Error('Удача пациента не влияет на бросок помощника.')
  }
  const bonus=(hospital?5:0)+(ambulance?3:0)+(cryo?3:0)
  const difficulty=h.wounds+(stabilizing?0:1)
  const treatment={kind}
  if(!stabilizing)treatment.half=h.care?.half??false
  if(kind==='medicalTech')Object.assign(treatment,{speed,nano})
  const speedDice=speed?drugPlan({...h,care:{...treatment,speed:false}},speedheal,stock):null
  return {kind,self,base,bonus,luck,difficulty,rate:careRate(treatment,h.inventory),treatment,speedDice}
}

// При неудаче прежний уход остаётся в силе. Удача расходуется только за завершённую проверку.
export function resolveCare(h,options,face,extra){
  const plan=carePlan(h,options)
  const {base,bonus,luck,difficulty}=plan
  const result=checkCP(base+bonus+luck,difficulty,face,extra)
  const changes={}
  if(luck)changes.luckSpent=h.luckSpent+luck
  if(result.success)changes.care=plan.treatment
  return {...plan,...result,changes}
}

// Доза входит в результат проверки медтехника. До последней кости
// сохраняется прежний уход, а выбранная упаковка остаётся целой.
export function speedCourse(h,result,index,duration,risk){
  const {care}=result.changes
  if(!result.success||care?.kind!=='medicalTech'||!care.speed)throw Error('Сначала назначьте Спидхил у медтехника.')
  const dose=drugResult({...h,care:{...care,speed:false}},speedheal,{index,duration,risk})
  return {entry:dose.entry,changes:{...result.changes,...dose.changes}}
}

export function recover(h,days,accelerate=false){
  const care=readCare(h.care,h.wounds)
  const rate=careRate(care,h.inventory)
  if(!rate)throw Error('Сначала окажите первую помощь или начните лечение у медтехника.')
  if(!within(days,1,80))throw Error('Укажите от 1 до 80 полных дней лечения.')
  const bonus=accelerate?healingBonus(h):0
  if(typeof accelerate!=='boolean'||accelerate&&!bonus)throw Error('Проверьте срок действия ускоренного лечения.')
  const progress=days*rate+bonus+(care.half?0.5:0)
  const floor=permanentDamage(h)
  if(h.wounds<=floor)throw Error('Для обычного лечения не осталось ранений.')
  const healed=Math.min(h.wounds-floor,Math.floor(progress))
  const wounds=h.wounds-healed
  return {days,rate,healed,bonus,changes:{wounds,care:wounds>floor?{...care,half:progress%1!==0}:null,...elapseDrugs(h,days,'day')}}
}

// С. 116. После стабилизации спасбросок за день без лечения отличается от
// ежераундового. Только новый урон снимает стабилизацию, в том числе на 40.
export function untreatedDay(h,face){
  if(h?.system!=='cp2020'||!within(h.wounds,1+permanentDamage(h),limits.wounds[1])||careRate(readCare(h.care,h.wounds)))
    throw Error('Нужны ранения без начатого лечения.')
  const {deathTarget:target,death}=calculateCP(h)
  if(death!==null)throw Error('Сначала стабилизируйте пациента.')
  if(target===null?face!==undefined:!within(face,1,10))throw Error('Проверьте ежедневный спасбросок.')
  const damage=target!==null&&face<=target?0:2
  const total=h.wounds+damage,wounds=Math.min(total,limits.wounds[1])
  const changes=elapseDrugs(h,1,'day')
  if(damage)Object.assign(changes,{wounds,care:null})
  return {target,damage,overflow:total-wounds,changes}
}

// Момент вызова не обязательно совпадает с началом клинической смерти.
export function traumaArrival(face){
  if(!within(face,1,6))throw Error('Нужен результат 1к6.')
  return {minutes:face+1,rounds:(face+1)*6}
}

export function deathStage(rounds){
  if(!Number.isSafeInteger(rounds)||rounds<0)throw Error('Укажите целое число раундов от 0.')
  const minutes=Math.floor(rounds/6)
  const level=Math.min(10,minutes*2)
  return {minutes,level,possible:level<10}
}

export function resuscitate(h,rounds,face){
  const {level,possible}=deathStage(rounds)
  if(!possible)throw Error('При степени смерти 10 реанимация невозможна.')
  if(!within(face,1,10))throw Error('Нужен результат 1к10.')
  if(h?.system!=='cp2020'||!within(h.wounds,0,limits.wounds[1]))throw Error('Проверьте лист Cyberpunk 2020.')
  const success=face>level
  const changes=success&&careKinds(h).includes('stabilize')?{care:{kind:'stabilize'}}:{}
  return {level,success,changes}
}
