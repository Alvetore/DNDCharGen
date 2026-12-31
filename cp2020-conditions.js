import {calculateCP,checkCP,limits,skillBase} from './cp2020.js'
import {turns} from './cp2020-drugs.js'
import {pharmacySideEffects,validFormulaName} from './cp2020-formula.js'

// С. 123–125. Длительные последствия не заканчиваются вместе с действием дозы.
// elapsed — время после последней учтённой проверки, включая полные периоды.
const boostLimit=12*turns.hour
const periods={psychological:turns.hour,physical:turns.hour,cancer:0,infertility:0,boost:boostLimit}
const traits=pharmacySideEffects.filter(row=>Object.hasOwn(periods,row.id))
export const conditionName=kind=>kind==='boost'?'Зависимость от Буста':traits.find(row=>row.id===kind)?.name
const dependency=kind=>periods[kind]===turns.hour
// С. 125 указывает один постоянный пункт, без периодичности.
export const permanentDamage=h=>h.drugs?.conditions?.some(row=>row.kind==='cancer')?1:0
const identity=({kind,name})=>dependency(kind)?kind+' '+name.normalize().toLocaleLowerCase('ru'):kind
function ensure(ok,message='Проверьте длительные последствия препаратов.'){
  if(!ok)throw Error(message)
}
export function readConditions(list){
  ensure(Array.isArray(list)&&list.length>0&&list.length<=100,'Допускается от 1 до 100 записей о последствиях.')
  const seen=new Set()
  return Array.from(list,row=>{
    ensure(row&&typeof row==='object'&&!Array.isArray(row)&&Object.keys(row).length===3&&
      ['kind','name','elapsed'].every(key=>Object.hasOwn(row,key)))
    const {kind,name,elapsed}=row
    ensure(conditionName(kind)&&validFormulaName(name)&&Number.isSafeInteger(elapsed)&&elapsed>=0&&(periods[kind]||elapsed===0))
    if(kind==='boost')ensure(name==='Буст'&&elapsed<=boostLimit)
    const key=identity(row)
    ensure(!seen.has(key))
    seen.add(key)
    return {kind,name,elapsed}
  })
}

// Зависимость от готового Буста отмечают вручную. У него нет
// ежечасных бросков из таблицы для собственных препаратов.
export function boostConditions(previous=[],dependent){
  const conditions=previous.filter(row=>row.kind!=='boost')
  if(dependent)conditions.push({kind:'boost',name:'Буст',elapsed:0})
  return conditions.length?readConditions(conditions):[]
}

export function doseConditions(previous=[],entry){
  const conditions=previous.slice()
  const {name,side}=entry.formula
  const recorded=[]
  for(const {id:kind} of traits){
    if(!(dependency(kind)?side:entry.triggered).includes(kind))continue
    const row={kind,name,elapsed:0}
    const index=conditions.findIndex(item=>identity(item)===identity(row))
    if(index<0)conditions.push(row)
    else if(dependency(kind)){
      // Новая доза начинает новый час, но не отменяет уже пропущенные проверки.
      row.elapsed=conditions[index].elapsed-conditions[index].elapsed%turns.hour
      conditions[index]=row
    }else continue
    recorded.push(kind)
  }
  return {conditions:conditions.length?readConditions(conditions):[],recorded}
}

export function advanceConditions(list,elapsed){
  ensure(list.every(row=>!periods[row.kind]||Number.isSafeInteger(row.elapsed+elapsed)),
    'Сначала отметьте пропущенные проверки зависимости.')
  return readConditions(list.map(row=>{
    if(row.kind==='boost')return {...row,elapsed:Math.min(boostLimit,row.elapsed+elapsed)}
    return periods[row.kind]?{...row,elapsed:row.elapsed+elapsed}:row
  }))
}
export function conditionTime({kind,elapsed}){
  const period=periods[kind]
  if(!period)return null
  if(kind==='boost')return {due:0,left:period-elapsed}
  return {due:Math.floor(elapsed/period),left:period-elapsed%period}
}

// С. 124–125. Длительность и момент попытки назначает Рефери.
// Выносливость проверяет герой, а Медицинского техника — помощник.
export function recoveryCheck(h,index,{helper,face,extra}){
  const row=h?.drugs?.conditions?.[index]
  ensure(h?.system==='cp2020'&&Number.isInteger(index)&&row)
  const medical=row.kind==='cancer'
  ensure(medical||dependency(row.kind),'У этого эффекта нет проверки выздоровления.')
  if(medical)ensure(Number.isInteger(helper)&&helper>=1&&helper<=99,'Укажите ТЕХ и навык помощника от 1 до 99.')
  else ensure(helper===undefined)
  const base=medical?helper:skillBase(h,calculateCP(h),'endurance')
  const check=checkCP(base,25,face,extra)
  return {base,...check,changes:check.success?conditionAction(h,index,{action:'clear'}).changes:null}
}

// Проверяем только тот период, который игрок подтвердит. При пропуске
// нескольких часов оставшиеся броски можно сделать за столом и отметить вместе.
export function conditionAction(h,index,{action,face,damageDice}){
  const list=h?.drugs?.conditions
  ensure(h?.system==='cp2020'&&Number.isInteger(index)&&list?.[index])
  const row=list[index],{kind}=row
  const conditions=list.slice()
  const due=conditionTime(row)?.due||0
  const drugs={...h.drugs,conditions}
  const changes={drugs}
  let damage=0,threshold=null,failed=false
  if(action==='clear')conditions.splice(index,1)
  else{
    ensure(due,'Срок следующей проверки ещё не наступил.')
    if(action==='check'){
      ensure(dependency(kind)&&Number.isInteger(face)&&face>=1&&face<=10,'Нужен результат 1к10.')
      const current=calculateCP(h).current
      threshold=kind==='physical'?current.body:current.cool
      failed=face>=threshold
      if(failed&&kind==='physical'){
        if(damageDice===undefined)return {needsDamage:true,threshold}
        ensure(Array.isArray(damageDice)&&damageDice.length===2,'Нужен бросок 2к6.')
        for(const n of damageDice){
          ensure(Number.isInteger(n)&&n>=1&&n<=6,'Нужен бросок 2к6.')
          damage+=n
        }
      }
      conditions[index]={...row,elapsed:row.elapsed-turns.hour}
    }else{
      ensure(action==='acknowledge')
      conditions[index]={...row,elapsed:row.elapsed%periods[kind]}
    }
  }
  ensure(action==='check'||face===undefined)
  ensure(damageDice===undefined||action==='check'&&kind==='physical'&&failed)
  if(!conditions.length)delete drugs.conditions
  const total=h.wounds+damage
  if(damage){
    changes.wounds=Math.min(total,limits.wounds[1])
    changes.care=null
  }
  return {changes,threshold,failed,damage,due,overflow:Math.max(0,total-limits.wounds[1])}
}
