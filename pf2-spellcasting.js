// Class-specific spells that do not come from the standard tradition list.
import {classInfo,spells,traditions} from './pf2-play.js'
import {pathMagic,healing,deities,spellTraits,universalElements,elementalFocus} from './pf2-tables.js'
import {elementalist,elementNames,elementsAt,wizardElement,elementalReplacement} from './pf2-magic-conditions.js'
import {curricula} from './pf2-magic-data.js'

export const hands='db/zNN9212H2FGfM7VS',voidTouch='db/jFmWSIpJGGebim6y',spiritShield='db/ZL97DcoJ8us6EwAF'
export const healCompanion='db/KIV2LqzS5KtqOItV',healAnimal='db/Zmh4ynfnCtwKeAYl',shadowBlast='db/IqJ9URobmJ9L9UBG'
export const animalHealing=k=>k===healAnimal||k===healCompanion
// Damage for one, two and three actions respectively. A number is fixed
// damage without a save. A null variant deals no damage.
export const actionDamage={
  'db/oo7YcRC2gcez81PV':rank=>[(rank-1)+'d6',(2*rank-3)+'d6',(2*rank-2)+'d6'], // Qi Blast
  'db/1bw6XJMOERcbC5Iq':rank=>[rank+'d6',2*rank+'d6',rank+'d6'], // Rip the Spirit
  'db/3zw2UJPEdRSLzigN':rank=>[rank+'d6',2*rank+'d6',5*rank], // Force Rain
  'db/iALgymtr6vhsHFCr':rank=>[(rank-1)+'d10',rank+'d10',rank+'d10'], // Disorienting Flash
  'db/P7AToTm0ulueRk63':rank=>[null,null,(rank-1)+'d8'], // Ibex's Harvest
  spell1979:rank=>[rank+'d4',2*rank+'d4',2*rank+'d4'] // Concordant Choir
}
const choices={champion:[hands,voidTouch,spiritShield],witch:['db/aq1yonHeYpbaj3XI','db/rMOI8JFJ0nT2mrCF']}
const branches=['Cascade Bearers','Emerald Boughs','Rain-Scribes','Tempest-Sun Mages','Uzunjati']
export const influences={
  Runelord:['Зависть','Чревоугодие','Алчность','Похоть','Гордыня','Лень','Гнев'],
  'School of Rooted Wisdom':['Несущие каскад','Изумрудные ветви','Писцы дождя','Маги бури-солнца','Узунджати'],
  'Bloodline: Elemental':['Воздух','Земля','Огонь','Металл','Вода','Дерево'],
  'Bloodline: Genie':['Джанни','Джаатум','Ифрит','Файдаан','Джабали']
}
export const isHealing=k=>!!healing[k]
export const isTouch=k=>k===hands||k===voidTouch
export const isHex=(h,k)=>h.profession==='witch'&&(choices.witch.includes(k)||classInfo(h).chosen[0][7].includes(k))
export const spellRank=h=>Math.ceil(h.level/2)
export function devotionOptions(h){
  const patron=deities[h.deity]
  return patron?choices.champion.filter(k=>k===spiritShield||patron.fonts.includes(k===hands?'heal':'harm')):choices.champion
}
export function classSpells(h,c=classInfo(h)){
  const {primary,chosen}=c,job=h.profession
  const path=c.seneschal?{lessons:traditionLists(c.magic)[1].filter(k=>!spells[k].rare)}:pathMagic[chosen[0]?.[0]]||{}
  const patron=deities[h.deity]
  const options=job==='champion'?devotionOptions(h):choices[job]||[]
  const special=options.includes(h.magic?.special)?h.magic.special:options[0]||''
  const labels=influences[primary]||path.lessons?.map(k=>spells[k].name)||[]
  const variant=primary==='Bloodline: Draconic'?traditions.indexOf(c.magic):
    Number.isInteger(h.magic?.variant)&&labels[h.magic.variant]?h.magic.variant:0
  const lesson=path.lessons?.[variant]
  const psi=path.psi?.slice(0,3+Number(h.level>=6)+Number(h.level>=10))||[]
  const list=[...path.granted||[],...path.variants?.[variant]||[]]
  const granted=list.map((key,i)=>{
    // Some lists grant a heightened spell (Sending, Cleanse Affliction).
    const rank=job==='psychic'?i+1:job==='sorcerer'&&!path.variants?i:spells[key].rank
    return {key,rank}
  }).filter(x=>x.rank<=spellRank(h))
  const sin=path.sins?.[variant]
  const school=wizardElement(h)
  const elements=h.classArchetype===elementalist?elementsAt(h.picks,h.study):null
  const elementalList=elements?elementalSpells(elements):null
  const curriculum=school?elementalList.flat().filter(k=>spellTraits[k]?.includes(school)):
    sin?[...new Set([...path.curriculum,...sin.curriculum])]:
    job==='wizard'?[...curricula[primary]||[],...primary==='School of Rooted Wisdom'?curricula[branches[variant]]:[]]:[]
  const schoolSpells=school?elementalFocus[school]:job==='wizard'?[sin?.spell||chosen[0][7][0],path.advancedSchool]:[]
  const replacements=elementalReplacement(h,primary,variant)
  const substituted=replacements.filter(k=>Array.isArray(h.magic?.substituted)&&h.magic.substituted.includes(k))
  const studious=path.studious?.filter((_,i)=>h.level>=[7,11,13][i]).flat()||[]
  const divine=job==='cleric'&&patron?patron.grants.map(([key,rank])=>({key,rank:Math.max(rank,spells[key].rank)})):[]
  return {options,special,variant,labels,lesson,psi,granted,curriculum,schoolSpells,studious,divine,elements,elementalList,replacements,substituted,
    focus:path.focus||[],battleFont:primary==='Battle Creed'}
}
export const curseLimit=h=>2+Number(h.level>=11)+Number(h.level>=17)
export function spellBonus(h,row){
  if(row.innate)return 0
  if(h.profession==='sorcerer'&&!row.archetype&&row.source==='slot')return row.rank
  if(h.battle.psyche&&!isHealing(row.key))return 2*row.rank
  return 0
}
export function psiCost(key){
  if(key==='guidance')return 0 // The amp is a reaction to a failed check.
  if(key==='db/sX2g6WFSQPNW9jzx')return 1
  return spellCostOfCantrip(key)
}
function spellCostOfCantrip(key){
  const time=spells[key].time
  return time==='Реакция'?0:time
}
export const psiReaction=key=>key==='guidance'||spells[key].time==='Реакция'
export function psiDice(key,rank,amp,melee){
  if(key==='db/yyz029C9eqfY38PT')return [Math.ceil(rank/2)*(amp?2:1)+'d6']
  if(!amp)return null
  switch(key){
    case 'spell1718':case 'db/sUr5KCpeE6AXfvPp':return [2*rank+'d6']
    case 'frost':return [2*rank+1+'d4']
    case 'spell1565':return [rank+(melee?'d12':'d10')]
    case 'spell1482':return [1+2*Math.floor((rank-1)/2)+'d10']
    case 'db/5gophZ4AOKW4VW27':return [2*rank+1+'d4']
    case 'db/BqJAOPimCq5uCcEJ':return [rank+'d10']
    case 'db/ViqzVEprQVzCXZ9f':return [3+Math.floor((rank-5)/2)+'d10']
    default:return null
  }
}

const spellLists=new Map()
function elementalSpells(elements){
  const key='elements:'+elements.join(',')
  if(!spellLists.has(key)){
    const keys=Object.keys(spellTraits).filter(k=>{
      const tags=spellTraits[k].filter(t=>Object.hasOwn(elementNames,t))
      return tags.length&&tags.every(t=>elements.includes(t))
    })
    spellLists.set(key,traditionLists(null,[...universalElements,...keys]))
  }
  return spellLists.get(key)
}
export function traditionLists(tradition,additional=[]){
  const key=tradition+':'+additional.join(',')
  if(!spellLists.has(key)){
    const ranks=Array.from({length:11},()=>[])
    for(const [id,s] of Object.entries(spells)){
      if(s.owner||!s.tradition.includes(tradition)&&!additional.includes(id))continue
      ranks[s.rank].push(id)
    }
    for(const r of ranks)r.sort((a,b)=>Number(!!spells[a].rare)-Number(!!spells[b].rare)||spells[a].name.localeCompare(spells[b].name,'ru'))
    spellLists.set(key,ranks)
  }
  return spellLists.get(key)
}
export function fill(values,available,n){
  const valid=Array.isArray(values)?values.slice(0,60).filter(k=>available.includes(k)):[]
  return [...new Set([...valid,...available])].slice(0,n)
}
// Reconcile both directions (saved expenditure and its undo log) by rank and copy.
export function correspondingSlot(from,to,index){
  if(!Number.isInteger(index)||index<0||index>=50)return -1
  if(!Array.isArray(from)||!Array.isArray(to))return index
  const rank=from[index],start=to.indexOf(rank)
  if(start<0||!Number.isInteger(rank))return -1
  const slot=start+index-from.indexOf(rank)
  return to[slot]===rank?slot:-1
}
