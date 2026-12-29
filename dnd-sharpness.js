import {calculate,changeMagicItem} from './rules.js'
import {stockLimit} from './dnd-inscriptions.js'

const oil='items/16003-oil-of-sharpness'
const weapon='items/16819-weapon-3'
const ammunition='items/16823-ammunition-3'

export function sharpnessOptions(d){
  const state=d.potionState
  if(!state||state.dead||state.assisted||d.effects.potionGas)return []
  const {items,full}=d.magicGear
  const bottle=items.find(m=>m.id===oil)
  if(!bottle||bottle.away)return []
  // Using the last vial frees its row, even in a full inventory.
  const space=!full||bottle.quantity===1
  const options=[]
  if(space&&!items.some(m=>m.entry.key===weapon)){
    for(const a of d.attacks){
      if(!a.item?.group.startsWith('melee')||!['Колющий','Рубящий'].includes(a.type)||
         a.manual||a.weaponKey||a.elemental||a.linkedSpell||a.spell||a.armorer||a.unarmed)continue
      const key='0:'+a.name
      if(!items.some(m=>m.weaponTarget===key))options.push({key,label:a.name+' → +3',max:1})
    }
  }
  // Normal ammunition is sold in packs or written in free text. The player
  // confirms the number of eligible pieces without deleting a whole pack.
  const stack=items.find(m=>m.id===ammunition)
  const max=Math.min(20,stockLimit-(stack?.quantity||0))
  if(!stack?.away&&(space||stack)&&max>0)options.push({key:'ammo',label:'Немагические боеприпасы · колющие или рубящие → +3',max})
  return options
}

export function applySharpness(h,oilId,key,count=1){
  if(oilId!==oil||!Number.isInteger(count)||count<1)return
  const option=sharpnessOptions(calculate(h)).find(o=>o.key===key)
  if(!option||count>option.max)return
  // Stage both changes. A failed grant must not cost a vial or alter a stack.
  const draft={...h,magicItems:h.magicItems.map(m=>m.key===oil||m.key===ammunition?{...m}:m)}
  if(!changeMagicItem(draft,oil,'consume'))return
  if(key==='ammo'){
    const stack=draft.magicItems.find(m=>m.key===ammunition)
    if(!stack&&!changeMagicItem(draft,ammunition,'take'))return
    for(let n=stack?0:1;n<count;n++)if(!changeMagicItem(draft,ammunition,'addCopy'))return
  }else if(!changeMagicItem(draft,weapon,'take')||!changeMagicItem(draft,weapon,'weaponTarget',key)||
           !changeMagicItem(draft,weapon,'equip'))return
  h.magicItems=draft.magicItems
  return (key==='ammo'?'Боеприпас +3 × '+count:option.label)+' · израсходован 1 флакон'
}
