import {dragons,discipleDragons,dragonArcanaSpells,focusGrants} from './pf2-tables.js'
import {traditionKeys,traditions,traditionSkills} from './pf2-play.js'
import {physical} from './pf2-bonds.js'

export const acolyte='db/uhfn5IuLPekAYCDf',disciple='db/oo34CloLefFRi72w'
export const scales='db/fT37dtsByEIc3glC',mightyShape='db/DFY3X7Mgl9rESQuu'
export const withDragonArcana=(h,list)=>Object.values(h.picks).includes('db/gMPnLWLlHoNU9Lqv')?[...new Set([...list,...dragonArcanaSpells])]:list
export const dragonFocus=h=>Object.values(h.picks).flatMap(k=>focusGrants[k]?.dedication===disciple?focusGrants[k].spells:[])
export const dragonName=id=>discipleDragons[id].name
export const dragonTradition=id=>traditions[traditionKeys.indexOf(dragons[id].tradition)]
export const dragonSkill=id=>traditionSkills[traditionKeys.indexOf(dragons[id].tradition)]
const alphabetical=(a,b)=>dragonName(a).localeCompare(dragonName(b),'ru')
export const dragonIds=Object.keys(dragons).sort(alphabetical)
const legacyIds=Object.keys(discipleDragons).sort(alphabetical)
const speeds={feat8076:'swim',feat8077:'climb',feat8078:'burrow'}
const bloodlines={feat5726:'arcane',feat5727:'divine',feat5728:'occult',feat5729:'primal'}

export function heritageDragons(h){
  if(h.heritage==='h334')return dragonIds
  if(h.heritage!=='dragonblood')return []
  const speed=speeds[h.ancestryFeat],tradition=bloodlines[h.ancestryFeat]
  return dragonIds.filter(id=>(!speed||dragons[id].speed===speed)&&(!tradition||dragons[id].tradition===tradition))
}

const alternativeResistance=['acid','cold','fire','electricity','sonic']
export function dragonResistanceOptions(h){
  const type=dragons[h.dragon]?.damageType
  if(h.heritage!=='dragonblood'||!type||h.ancestryFeat!=='feat5732'&&!Object.values(h.picks).includes('feat5732'))return []
  return physical.includes(type)?[type,...alternativeResistance]:[type]
}

function studyDragon(h,feat,suffix){
  const slot=Object.keys(h.picks).find(k=>h.picks[k]===feat)
  return slot&&h.study[slot+'_'+suffix]
}
export const discipleType=h=>studyDragon(h,disciple,'disciple')
export const benefactor=h=>h.heritage==='h334'?h.dragon:studyDragon(h,acolyte,'benefactor')

// The dedication checks training when acquired. A dragonscaled kobold already
// has a benefactor. Dragonblood ancestry instead supplies a separate exemplar.
export function studyDraconic(h,feat,slot,ranks,study,training){
  const pupil=feat===disciple
  if(!pupil&&h.heritage==='h334')return
  const id=slot+(pupil?'_disciple':'_benefactor')
  const ids=pupil?legacyIds:dragonIds.filter(k=>ranks[dragonSkill(k)])
  const list=ids.map(k=>[k,dragonName(k)+(pupil?'':' · '+dragonSkill(k))])
  const key=ids.includes(h.study?.[id])?h.study[id]:''
  if(key)study[id]=key
  training.push({slot,id,list,key,lineage:true,label:pupil?'Дракон ученика':'Дракон-покровитель'})
}
