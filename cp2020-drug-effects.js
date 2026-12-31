import {catalog,inventoryItem,drugStock,useDrug} from './cp2020-market.js'
import {customDrug,pharmacySideEffects} from './cp2020-formula.js'
import {turns} from './cp2020-drugs.js'
import {advanceConditions,boostConditions,conditionTime,doseConditions,readConditions} from './cp2020-conditions.js'
import {calculateCP,limits} from './cp2020.js'

export {turns}
export const speedheal='g-speedheal'
const week=7*turns.day
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
function ensure(ok,message='Проверьте данные препаратов.'){
  if(!ok)throw Error(message)
}
export const newDrugs=()=>({active:[],refLoss:0,empLoss:0})
const maximum=50
// Отдельный бросок на каждое свойство. У смерти проверяют спасбросок,
// у остальных срабатывание приходится на нижние 3 или 5 значений 1к10.
const chances={death:null,infertility:3,cancer:3,aggression:5}
const risksOf=formula=>pharmacySideEffects.filter(row=>Object.hasOwn(chances,row.id)&&formula.side.includes(row.id))
export function readDrugs(raw){
  const keys=['active','refLoss','empLoss']
  if(raw&&Object.hasOwn(raw,'conditions'))keys.push('conditions')
  ensure(exact(raw,keys))
  const {active,refLoss,empLoss}=raw
  ensure(Array.isArray(active)&&active.length<=maximum&&within(refLoss,0,10)&&within(empLoss,0,10))
  let hasSpeed=false
  const rows=[]
  for(const entry of active){
    const drug=inventoryItem(entry)?.drug
    ensure(drug)
    const {id,left}=entry
    const keys=['id','left']
    let limit=7*turns[drug.unit]
    if(id===customDrug){
      keys.push('formula','triggered')
      const risks=risksOf(entry.formula)
      const ids=entry.triggered
      ensure(Array.isArray(ids)&&ids.length<=risks.length&&new Set(ids).size===ids.length)
      for(const key of ids)ensure(risks.some(r=>r.id===key))
    }else if(id===speedheal){
      ensure(!hasSpeed&&within(entry.face,1,6)&&within(entry.hours,2,7))
      hasSpeed=true
      limit=week
      keys.push('face','hours')
    }else if(id==='g-boost'||id==='g-blue-glass'){
      ensure(typeof entry.affected==='boolean')
      keys.push('affected')
    }
    ensure(exact(entry,keys)&&within(left,1,limit))
    rows.push(structuredClone(entry))
  }
  const state={active:rows,refLoss,empLoss}
  if(Object.hasOwn(raw,'conditions'))state.conditions=readConditions(raw.conditions)
  return state
}

export const speedPenalty=face=>Math.max(1,Math.floor(face/3))
export const speedLeft=entry=>Math.max(0,entry.hours*turns.hour-(week-entry.left))
export function drugModifiers({active,refLoss,empLoss}){
  let ref=-refLoss,int=0,immune=false,tremor=false
  const best={ref:0,int:0,cool:0,awareness:0,depressant:0,endurance:0,pain:0,stun:0,healing:0,
    antidote:0,antibiotic:0,sleep:0,aphrodisiac:0}
  for(const entry of active){
    switch(entry.id){
      case speedheal:ref-=speedPenalty(entry.face);break
      case 'g-syncomp':
        ref--
        best.antidote=Math.max(best.antidote,catalog.get(entry.id).drug.strength)
        break
      case 'g-boost':if(entry.affected)best.int=Math.max(best.int,1);break
      case 'g-blue-glass':if(entry.affected)int--;break
      case 'g-black-lace':immune=true;best.cool=Math.max(best.cool,2);break
      case 'g-dorph':best.stun=Math.max(best.stun,2);break
      case customDrug:{
        const {effects,side,strength}=entry.formula
        for(const key of effects)if(Object.hasOwn(best,key))best[key]=Math.max(best[key],strength)
        if(side.includes('refLoss'))ref--
        if(side.includes('intLoss'))int--
        if(side.includes('tremor'))tremor=true
        break
      }
    }
  }
  return {ref:ref+best.ref-(tremor?2:0),int:int+best.int,cool:best.cool,emp:-empLoss,
    stun:immune?null:Math.max(best.pain,best.stun),awareness:best.awareness-best.depressant,
    endurance:best.endurance,healing:best.healing,antidote:best.antidote,antibiotic:best.antibiotic,
    sleep:-best.sleep,aphrodisiac:-best.aphrodisiac}
}

// С. 29, 77, 85, 124. Проверки яда, инфекции и сна нужны лишь в своей
// ситуации. Не меняют обычные спасброски или базовое Телосложение.
const toxinBonus=h=>h.inventory.some(row=>row.id==='c-toxin-binders')?4:0
export function drugSaves(h){
  ensure(h.system==='cp2020')
  const {antidote,antibiotic,sleep}=drugModifiers(h.drugs)
  const {current,stun}=calculateCP(h)
  const checks=[]
  function add(id,label,base,drug,implant){
    if(!drug&&!implant)return
    checks.push({id,label,base,drug,implant,limit:base===null?null:Math.max(1,base+drug+implant)})
  }
  add('poison','Против яда',current.body,antidote,toxinBonus(h))
  add('infection','Против заражения',current.body,antibiotic,h.inventory.some(r=>r.id==='cb-antiplague')?3:0)
  if(sleep)add('sleep','Против сна',stun,sleep,toxinBonus(h))
  return checks
}

export const hasDrugTimers=drugs=>!!(drugs.active.length||drugs.conditions?.some(row=>conditionTime(row)?.left))
export function elapseDrugs(h,count,unit){
  ensure(h.system==='cp2020'&&typeof unit==='string'&&Object.hasOwn(turns,unit)&&within(count,1,week),
    'Укажите целое число от 1 до '+week+' и единицу времени.')
  if(!hasDrugTimers(h.drugs))return {}
  const elapsed=count*turns[unit]
  const active=h.drugs.active.filter(x=>x.left>elapsed).map(x=>({...x,left:x.left-elapsed}))
  const drugs={...h.drugs,active}
  if(drugs.conditions)drugs.conditions=advanceConditions(drugs.conditions,elapsed)
  return {drugs}
}

const tests={'g-blue-glass':'Вспышка','g-smash':'Зависимость','g-dorph':'Нервная система','g-black-lace':'Зависимость'}
export function drugPlan(h,id,index=null){
  ensure(h.system==='cp2020'&&(id===customDrug?index!==null:catalog.get(id)?.drug),'Выберите препарат Cyberpunk 2020.')
  if(index!==null)ensure(within(index,0,h.inventory.length-1)&&h.inventory[index].id===id&&drugStock(h.inventory[index]),
    'Проверьте запас выбранного препарата.')
  ensure(h.drugs.active.length<maximum,'Завершите истёкшие эффекты. Одновременно можно записать до 50.')
  if(id===speedheal){
    ensure(h.care?.kind==='medicalTech','Спидхил применяется при лечении у медтехника. Сначала откройте «Лечение».')
    ensure(!h.drugs.active.some(x=>x.id===speedheal),'Недельный эффект Спидхила уже учтён.')
    ensure(!h.care.speed||index===null,'Курс уже назначен. Для прежней записи добавьте только эффект без списания.')
  }
  const dice=[{count:1,sides:6,label:'Длительность',bonus:1}]
  if(id===customDrug)for(const {id:key,name} of risksOf(h.inventory[index].formula))
    dice.push({count:1,sides:10,label:key==='death'?'Спасбросок против смерти':name,key})
  if(id===speedheal)dice.push({count:1,sides:6,label:'Штраф к РЕФ'})
  if(tests[id])dice.push({count:1,sides:10,label:tests[id]})
  return dice
}

// Карточки с. 122–123 задают собственные эффекты. Величина Силы сама
// по себе не даёт бонус к характеристике. Все изменения — до подтверждения.
export function drugResult(h,id,{index=null,duration,risk,empathy,dependent=false,risks}){
  const dice=drugPlan(h,id,index)
  const custom=id===customDrug
  ensure(within(duration,1,6)&&(custom||dice.length===1?risk===undefined:within(risk,1,dice[1].sides)))
  ensure(custom?exact(risks??{},dice.slice(1).map(d=>d.key)):risks===undefined)
  ensure(typeof dependent==='boolean'&&(!dependent||id==='g-boost'))
  const {unit}=custom?h.inventory[index].formula:catalog.get(id).drug
  const entry={id,left:(duration+1)*turns[unit]}
  const drugs={...h.drugs,active:[...h.drugs.active,entry]}
  const changes={drugs}
  if(index!==null)changes.inventory=useDrug(h.inventory,index)
  const target=id==='g-black-lace'||id==='g-smash'?calculateCP(h).current.body:null
  const failed=target!==null&&risk>target
  ensure(id==='g-black-lace'&&failed?within(empathy,1,6):empathy===undefined)
  const checks=[]
  let recorded=[]
  switch(id){
    case customDrug:{
      // Срок и свойства дозы не должны зависеть от дальнейшей судьбы упаковки.
      const formula=structuredClone(h.inventory[index].formula)
      entry.formula=formula
      entry.triggered=[]
      for(const {key,label} of dice.slice(1)){
        const face=risks[key]
        ensure(within(face,1,10),'Укажите результат каждой проверки от 1 до 10.')
        const death=key==='death'
        const d=death?calculateCP(h):null
        const limit=death?Math.max(1,(d.deathTarget??d.current.body)+toxinBonus(h)-formula.strength):chances[key]
        const triggered=death?face>limit:face<=limit
        if(triggered)entry.triggered.push(key)
        checks.push({key,label,face,limit,triggered})
      }
      if(formula.side.includes('degeneration'))drugs.refLoss=Math.min(10,drugs.refLoss+2)
      const next=doseConditions(drugs.conditions,entry)
      if(next.conditions.length)drugs.conditions=next.conditions
      recorded=next.recorded
      if(recorded.includes('cancer')){
        changes.wounds=Math.min(h.wounds+1,limits.wounds[1])
        changes.care=null
      }
      break
    }
    case speedheal:
      Object.assign(entry,{left:week,face:risk,hours:duration+1})
      if(!h.care.speed)changes.care={...h.care,speed:true}
      break
    case 'g-blue-glass':entry.affected=risk<=3;break
    case 'g-boost':{
      entry.affected=!dependent
      const conditions=boostConditions(drugs.conditions,dependent)
      if(conditions.length)drugs.conditions=conditions
      else delete drugs.conditions
      // Полная толерантность отменяет и прежнее усиление от Буста.
      if(dependent)drugs.active=drugs.active.map(x=>x.id===id&&x.affected?{...x,affected:false}:x)
      break
    }
    case 'g-dorph':if(risk===1)drugs.refLoss=Math.min(10,drugs.refLoss+1);break
    case 'g-black-lace':if(failed)drugs.empLoss=Math.min(10,drugs.empLoss+empathy);break
  }
  return {entry,target,failed,changes,checks,recorded}
}
