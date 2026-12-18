import {abilities,castingVariants,featRules,paths,focusGrants,ritualTeachers,elementalFocus} from './pf2-tables.js'

export const flexibleCaster='db/CrS0iDwHmjKqvKti',wellspring='db/Zyb3RMGyhsKfTjEG',elementalist='db/tx9pkrpmtqe4FnvS'
export const expandedElements='db/iGtqth3aSMbAx9OM'
export const elementNames={air:'воздух',earth:'земля',fire:'огонь',metal:'металл',water:'вода',wood:'дерево'}
export const philosophies={cycle:['earth','fire','metal','water','wood'],sea:['air','earth','fire','water']}
export const philosophyOptions=[['cycle','Стихийный цикл'],['sea','Внутреннее море']]
export const philosophyOf=h=>h.study?.classFeat2_philosophy==='sea'?'sea':'cycle'
export function elementsAt(picks,study){
  const base=philosophies[study?.classFeat2_philosophy==='sea'?'sea':'cycle']
  const slot=Object.keys(picks).find(k=>picks[k]===expandedElements)
  if(!slot)return base
  const extra=study[slot+'_element']
  return Object.keys(elementNames).filter(e=>base.includes(e)||extra===e||extra==='all')
}
export function wizardElement(h){
  const e=h.study?.classFeature1_element
  return h.profession==='wizard'&&h.classArchetype===elementalist&&philosophies[philosophyOf(h)].includes(e)?e:''
}
export function elementalReplacement(h,primary,variant){
  if(h.classArchetype!==elementalist)return []
  const e=primary==='Storm Order'?'air':primary==='Bloodline: Elemental'?Object.keys(elementNames)[variant]:null
  if(!e||!elementsAt(h.picks,h.study).includes(e))return []
  return primary==='Storm Order'?elementalFocus.air.slice(0,1):elementalFocus[e]
}

// A dedication uses the main class's first-level casting, never a later multiclass.
export function castingIssue(job,tradition,k){
  switch(featRules[k]?.magicCheck){
    case 'prepared':
      return ['wizard','witch','cleric','druid','animist','necromancer'].includes(job)?'':
        'Нужен основной класс с обычной ежедневной подготовкой заклинаний в ячейках'
    case 'spontaneous':
      return ['sorcerer','bard','oracle','psychic','summoner','animist'].includes(job)?'':
        'Нужен собственный репертуар заклинаний основного класса'
    case 'elemental':
      return ['Арканная','Природная'].includes(tradition)?'':'Нужна арканная или природная традиция основного класса'
  }
}
export const castingNotes={
  prepared:'Подготовьте набор на день хотя бы с одним заклинанием 1-го ранга. Любое из набора можно повторять и усиливать. Школа, источник и 10-й ранг учитываются отдельно.',
  spontaneous:'Репертуар сохранён. Каждый ранг спонтанной магии теряет одну ячейку. При инициативе в значимом бою или стрессе по решению ведущего пройдите чистую проверку СЛ 6.',
  elemental:'Традиция сохраняется. В списке есть универсальные заклинания и заклинания только со стихиями вашей философии.'
}

// Specific creature types need not have an identically named trait. The GM
// determines disputed correspondences. Keep those answers tied to the path.
const bloodlines=paths['sorcerer-bloodline']
const creatures={
  Aberrant:'аберрация',Angelic:'ангел, небожитель',Demonic:'демон, бес',Diabolic:'дьявол, бес',
  Draconic:'дракон',Wyrmblessed:'дракон',Elemental:'элементаль',Fey:'фея',Genie:'гений',
  Hag:'карга',Nymph:'нимфа',Psychopomp:'психопомп',Undead:'нежить'
}
const specific={Phoenix:'феникс',Aesir:'ас'}
const evidenceNames={
  ritual:'Могу проводить ритуал',
  necromancy:'Могу сотворить заклинание школы некромантии',
  initialSpell:'Есть «Могильный зов» или «Зов смерти»'
}
export function validMagicEvidence(key,n){
  if(!Number.isInteger(n)||n<0||n>20)return false
  if(Object.hasOwn(evidenceNames,key))return true
  return n<=1&&bloodlines.some(([id])=>key==='bloodTrait-'+id||key==='bloodType-'+id)
}
export function readMagicEvidence(values){
  if(!values||typeof values!=='object'||Array.isArray(values))return {}
  return Object.fromEntries(Object.entries(values).filter(([k,n])=>validMagicEvidence(k,n)))
}
function evidence(h,key,level,label=evidenceNames[key],binary=false){
  const n=h.magicEvidence?.[key],field={key,label,binary}
  if(n===undefined)return {...field,unknown:'Уточните условие с ведущим'}
  if(n===0)return {...field,reason:'Не подтверждено · '+label}
  if(n>level)return {...field,reason:label+' · с '+n+' ур., выбор на '+level+' ур.'}
  return field
}
export function bloodlineCheck(h,c,kind,chosen){
  const row=h.profession==='sorcerer'?c.chosen[0]:bloodlines.find(([id])=>chosen?.has(id))
  if(!row)return {reason:'Сначала выберите наследие крови чародея'}
  const [id,name,en]=row,source=en.replace('Bloodline: ','')
  const match=creatures[source]||(kind==='bloodType'&&specific[source])
  if(match)return {note:name+' · '+match}
  return evidence(h,kind+'-'+id,1,name+(kind==='bloodType'?' · связано с видом существ':' · соответствует признаку существа'),true)
}
const initiation='db/lyJ3pPvZAr9nRco6'
export const hallowed='db/63L2iSAxkHyq6qEt'
export function magicRequirement(h,c,k,level,taken,chosen,magic){
  const kind=featRules[k]?.magicCheck
  if(!kind)return
  if(Object.hasOwn(castingVariants,k)){
    const reason=castingIssue(h.profession,c.magic,k)
    if(reason)return {reason}
    if(c.dedication===k)return {note:castingVariants[k][1]+' · 1 ур.'}
    if(c.dedication)return {reason:'Уже выбрана другая специализация с обязательным посвящением'}
    // An old sheet may contain the dedication but no first-level record.
    if(h.picks?.classFeat2===k)return {unknown:'Подтвердите архетип класса 1-го уровня',variant:k}
    return {reason:'Выберите «'+castingVariants[k][1]+'» на 1-м уровне',variant:k}
  }
  if(kind==='bloodTrait'||kind==='bloodType')return bloodlineCheck(h,c,kind,chosen)
  if(kind==='ritual'){
    const source=ritualTeachers.find(id=>taken.has(id))
    if(source)return {note:'Ритуал от черты «'+abilities[source][0]+'»'}
  }else if(kind==='necromancy'||kind==='initialSpell'){
    // Remaster removed spell schools. Void damage and the necromancer
    // class are not proof of a legacy school.
    if(h.profession==='wizard'&&h.legacySchool==='yes')return {note:'Прежняя школа некромантии · «Могильный зов»'}
    const [grave,death]=focusGrants[initiation].spells
    if(magic().keys.has(grave))return {note:'Школа некромантии · «Могильный зов»'}
    if(magic().keys.has(death))return {note:'Домен смерти · «Зов смерти»'}
  }
  return evidence(h,kind,level)
}
