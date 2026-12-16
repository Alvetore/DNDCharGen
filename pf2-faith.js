import {deities,domains} from './pf2-tables.js'

// Old clerics already had Sarenrae, the healing font and the Sun domain.
const sarenrae='db/BNycwu3I21dTh4D9'
export const divineFeats={
  champion:'db/FXKIALDXAzEBfj5A',championAdvanced:'db/JHJBmiyILzWdFRJO',
  alternate:'db/vQ4DNfpktmaqdgdM',advanced:'db/uR44wELN9OlU68cL',
  versatile:'db/yZ7EcM9CLddZz8Hl',harm:'db/1W0a6YCyoYv8dm4e'
}
export function normalizeFaith(h){
  if(typeof h.deity!=='string'||!Object.hasOwn(deities,h.deity))h.deity=h.profession==='cleric'?sarenrae:''
  const fonts=deities[h.deity]?.fonts||[]
  h.font=h.profession==='cleric'&&h.paths['cleric-doctrine']!=='db/49CkgA3kj7Im6gZ5'?
    (fonts.includes(h.font)?h.font:fonts[0]):''
}
export function faithLocked(h){
  const m=h.magic
  if(h.profession!=='cleric'&&h.profession!=='champion')return false
  return !!(h.log.length||m?.fontUsed||m?.focusUsed||m?.auraSpent?.some(Boolean)||
    deities[h.deity]?.grants.some(([k])=>m?.spent?.includes(k)))
}
export function fontRequirement(h,key){
  if(!h.font)return 'Нужен божественный источник исцеления или нанесения ран'
  if(key==='both')return deities[h.deity].fonts.length===2?'':'Божество должно разрешать оба источника'
  if(key==='any'||key===h.font)return ''
  return key==='heal'?'Нужен исцеляющий источник':'Нужен ранящий источник'
}
function distinct(saved,options,count){
  const valid=Array.isArray(saved)?saved.slice(0,8).filter(k=>options.includes(k)):[]
  return [...new Set([...valid,...options])].slice(0,count)
}
export function normalizeDomains(h,feats){
  const deity=deities[h.deity],cleric=h.profession==='cleric'
  const active=deity&&(cleric||h.profession==='champion')
  const count=id=>active?feats.filter(k=>k===id).length:0
  const primary=deity?.primary||[]
  const defaults=h.deity===sarenrae?['sun',...primary]:primary
  h.domains=distinct(h.domains,defaults,count(cleric?'domain':divineFeats.champion))
  h.alternateDomain=count(divineFeats.alternate)?distinct([h.alternateDomain],deity.alternate,1)[0]||'':''
  h.advancedDomains=distinct(h.advancedDomains,learnedDomains(h),count(cleric?divineFeats.advanced:divineFeats.championAdvanced))
}
export const learnedDomains=h=>h.alternateDomain?[...h.domains,h.alternateDomain]:h.domains
export function domainSpells(h){
  return [...learnedDomains(h).map(k=>domains[k][1]),...h.advancedDomains.map(k=>domains[k][2])]
}
export function domainLimit(h,k,earlier){
  const deity=deities[h.deity]
  if(!deity||h.profession!=='cleric')return
  if(k==='domain')return deity.primary.length
  if(k===divineFeats.advanced)return earlier.filter(f=>f==='domain'||f===divineFeats.alternate).length
}
