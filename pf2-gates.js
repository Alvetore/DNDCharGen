import {abilities,featRules,paths} from './pf2-tables.js'
import {gates} from './pf2-tactics.js'

export const thresholds=[5,9,13,17]
export const gateChoices=paths['kineticist-kinetic-gate']
export const kineticDedication='db/CbfszeYw3cf99kdv',addElement='db/s1eEtrNBBHpXJlEz',overlap='db/mIL5Qw3mBgvNggZ0'
export const gateTag=gate=>gate.split(' ')[0].toLowerCase()
const gateNames=Object.keys(gates)
const gateOf=id=>gateChoices.find(([key])=>key===id)?.[2]
const validGate=value=>typeof value==='string'&&Object.hasOwn(gates,value)
export function readThresholds(input){
  const result={}
  if(input&&typeof input==='object'&&!Array.isArray(input))for(const n of thresholds){
    if(input[n]==='expand'||validGate(input[n]))result[n]=input[n]
  }
  return result
}

// Keep choices above a temporarily reduced level out of active training.
// The advancement pass will validate them again when the level returns.
export function restoreGateStudy(h){
  const deferred={}
  for(const n of thresholds)for(const kind of ['impulse','junction','skill','overlap']){
    const id='classFeature'+n+'_'+kind
    const key=h.study?.[id]??h.deferredStudy?.[id]
    if(typeof key!=='string'||!key||key.length>80||!h.thresholds?.[n])continue
    if(n>h.level)deferred[id]=key
    else if(!h.study?.[id])h.study={...h.study,[id]:key}
  }
  return deferred
}

// A missing threshold can mean either expansion or a fork. Keep the known
// elements as a lower bound, including any later, unambiguous forks.
export function gatesAt(h,c,level,picks={},study={}){
  const known=[],missing=[]
  if(c.impulses){
    known.push(c.primary)
    if(h.battle.gate&&h.battle.gate!==c.primary)known.push(h.battle.gate)
    for(const n of thresholds){
      if(n>level)break
      const value=h.thresholds?.[n]
      if(value==='expand')continue
      if(validGate(value)&&!known.includes(value))known.push(value)
      else missing.push(n)
    }
    return {known,missing,count:known.length}
  }
  // Multiclass feats fix the number even when the element is still unnamed.
  let count=0
  for(const [slot,k] of Object.entries(picks)){
    if(k!==kineticDedication&&k!==addElement||Number(slot.match(/\d+$/)?.[0])>level)continue
    count++
    const gate=gateOf(study[slot+(k===kineticDedication?'_branch':'_element')])
    if(gate&&!known.includes(gate))known.push(gate)
  }
  return {known,missing,count}
}
export const gateNamesText=known=>known.map(key=>gates[key][0]).join(', ')
export const elementsFor=k=>gateNames.filter(gate=>abilities[k][3].includes(gateTag(gate)))
export const isKineticImpulse=k=>abilities[k]?.[2]==='Класс'&&abilities[k][3].includes('kineticist')&&abilities[k][3].includes('impulse')
export function gateRequirement(k,level,{known,missing,count}){
  const need=featRules[k]?.elements
  const required=isKineticImpulse(k)?elementsFor(k).filter(gate=>!known.includes(gate)):[]
  const now=level+' ур. · '+(gateNamesText(known)||'стихия не указана')
  if(!count)return {reason:'Нужны кинетические врата или посвящение кинетика'}
  if(need===1&&count>1)return {reason:'Нужна ровно одна стихия · '+now}
  if(need===2&&count===1&&!missing.length)return {reason:'Нужны хотя бы две стихии · '+now}
  if(required.length>missing.length+count-known.length)return {reason:'Откройте до выбора импульса · '+gateNamesText(required)+' · '+now}
  const unknown=!!(required.length||need&&count===1&&missing.length)
  const hint=unknown?missing.length?'Уточните порог врат в разделе «Класс» · '+missing.join(', ')+' ур.':'Уточните стихию посвящения':''
  return {unknown,resolve:unknown?missing[0]:undefined,note:[now,hint].filter(Boolean).join(' · ')}
}

// Rage of Elements, Gate Junction. Only the original skill gets the aura
// bonus, even when the character chooses replacement training.
export const junctionSkills={
  'Air Gate':['Скрытность','smuggler'],
  'Earth Gate':['Атлетика','talent5156'],
  'Fire Gate':['Запугивание','glare'],
  'Metal Gate':['Ремесло','talent5198'],
  'Water Gate':['Атлетика','talent5230'],
  'Wood Gate':['Выживание','talent5223','лес']
}
export const junctionBonus=level=>level>=17?3:level>=10?2:1
export function junctionNote(choice,level){
  const [kind,gate]=choice.split(':')
  const half=Math.max(1,Math.floor(level/2))
  const [ref]=gateChoices.find(([,,name])=>name===gate)
  if(kind==='skill'){
    const [skill,feat,terrain]=junctionSkills[gate]
    return [feat,skill+' · при активной ауре бонус состояния +'+junctionBonus(level)+(terrain?' · местность — '+terrain:'')]
  }
  if(kind==='impulse')return [ref,'С импульсом за 2 и более действия, раз в раунд · '+gates[gate][3]]
  if(kind==='resistance'){
    const types={'Air Gate':'воздух и электричество','Earth Gate':'земля и яд','Fire Gate':'холод и огонь',
      'Metal Gate':'электричество и металл','Water Gate':'огонь и вода','Wood Gate':'яд и дерево'}
    return [ref,'При активной ауре сопротивление '+level+' · '+types[gate]+(level>=17?'. Иммунитет к эффектам с этими признаками. Существа под иммунитет не попадают.':'')]
  }
  if(kind==='critical'){
    const effects={
      'Air Gate':'Оттолкните цель на расстояние до 10 фт.',
      'Earth Gate':'На земле цель падает ничком. В воздухе опустите её на расстояние до 20 фт.',
      'Fire Gate':'1к6 продолжительного урона огнём. Прибавьте к урону бонус предмета, который действует на атаку импульсом.',
      'Metal Gate':'Кровотечение 1к6, для металлической цели — 1к6 продолжительного урона ржавчиной без типа. Прибавьте к урону бонус предмета от атаки импульсом.',
      'Water Gate':'Брызги того же типа · по 2 урона за каждую кость взрыва.',
      'Wood Gate':'Корни обездвиживают цель у поверхности, если она не может свободно высвободиться. Взаимодействие и Атлетика СЛ 10 для освобождения.'
    }
    return [ref,'Критический успех взрыва · '+effects[gate]]
  }
  const effects={
    'Air Gate':'Вы и союзники, начавшие ход в ауре, получаете +10 фт. состояния к Скорости и полёту до конца хода.',
    'Earth Gate':'Врагам труднее удалиться от вас. Клетки ауры при таком движении считаются труднопроходимой местностью.',
    'Fire Gate':'У врагов в ауре слабость '+half+' к огню ваших огненных импульсов.',
    'Metal Gate':'У врагов в ауре −1 состояния к атакам металлическими предметами и −1 к КБ, если на них металлический доспех или они сами металлические.',
    'Water Gate':'Аура гасит немагический огонь и даёт всем в ней сопротивление огню '+half+'.',
    'Wood Gate':'Союзник в начале хода в ауре получает временные ПЗ до начала следующего хода · '+(level>=15?3:level>=10?2:1)+'.'
  }
  return [ref,effects[gate]]
}

export function junctionOptions(known,initial,study){
  const used=new Set(Object.values(study))
  if(initial)used.add('impulse:'+initial)
  const options=[]
  for(const gate of known)for(const [kind,name] of Object.entries({
    impulse:'Импульс',critical:'Критический удар',aura:'Аура',resistance:'Сопротивление',skill:'Навык'
  })){
    const id=kind+':'+gate
    if(!used.has(id))options.push([id,gates[gate][0]+' · '+(kind==='skill'?junctionSkills[gate][0]:name)])
  }
  return options
}
