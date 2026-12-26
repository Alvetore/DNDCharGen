import {wizardLevel14} from './dnd-14-tradition.js'
import {readFocusChecks14} from './dnd-14-effects.js'

// Minor Alchemy shares the concentration slot and its checks with spells,
// but does not count as casting a spell or give a spell card to the hero.
export const materials14=['Дерево','Камень','Железо','Медь','Серебро']
export const alchemyRounds14=volume=>Math.ceil(volume)*100

export function readAlchemy14(h,data){
  if(data?.id!=='minor-alchemy'||!wizardLevel14(h,'transmutation'))return null
  const {id,from,to,volume,left}=data
  const object=typeof data.object==='string'?data.object.normalize().trim().replace(/\s+/gu,' '):''
  if(!object||object.length>60||!materials14.includes(from)||!materials14.includes(to)||from===to||
     !Number.isFinite(volume)||volume<=0||!Number.isSafeInteger(alchemyRounds14(volume))||
     !Number.isInteger(left)||left<1||left>600)return null
  return {id,object,from,to,volume,left,checks:readFocusChecks14(data.checks)}
}

export function syncAlchemy14(h){
  if(h.focus?.id==='minor-alchemy'&&!wizardLevel14(h,'transmutation'))h.focus=null
}
