import {spells} from './catalog.js'
import {spirits,spiritStats} from './dnd-spirits.js'
import {summonRecord} from './dnd-summons.js'
import {itemRecord} from './dnd-item-powers.js'
import {calculate,changeMagicItem,dice,isDead} from './rules.js'

// DMG 2024 p. 247. The table order differs from the links in the item card.
const table=['Summon Aberration','Summon Beast','Summon Construct','Summon Dragon','Summon Elemental','Summon Fey']
  .map(en=>spells.find(s=>s.en===en))
const cube='Cube of Summoning'
const validFace=n=>Number.isInteger(n)&&n>=1&&n<=6
const level=5,duration=600
const formKey=(face,form)=>face+':'+form.label

export function cubeOptions(face){
  if(!validFace(face))return []
  const card=spirits.get(table[face-1].id)
  return card.forms.map(form=>({key:formKey(face,form),label:card.forms.length===1?card.name:card.name+' · '+form.label}))
}

// The cube supplies the spell level, attack and DC even to non-casters.
// Rebuild the creature from its form instead of trusting edited save fields.
export function readCubeSummon(row,data){
  if(data.cube!==true)return row
  if(!Number.isInteger(data.left)||data.left<=0||!table.some(s=>s.id===row.spell))return
  const card=spirits.get(row.spell)
  if(card.key!==row.key)return
  const stats=spiritStats(card,row.spiritForm,level)
  if(!stats||row.lost>=stats.preset.hp)return
  delete row.minuteBeast
  delete row.minuteDragon
  delete row.shadowBeast
  return Object.assign(row,stats.preset,{cube:true,level,attack:9,dc:17,left:Math.min(data.left,duration),
    bound:false,slotted:false,split:false,phantom:false,sourceKey:''})
}

function ready(h,id){
  if(h?.version!==1||h.system&&h.system!=='dnd5e24'||!Array.isArray(h.summons)||h.summons.length>=20)return
  const d=calculate(h)
  if(h.damage>=d.hp||isDead(h,d)||d.conditions.has('incapacitated')||d.effects.potionGas)return
  const item=d.magicGear.items.find(m=>m.id===id)
  if(item?.entry.en!==cube||item.away||item.usedPowers.includes('summon'))return
  const record=itemRecord(h,item)
  if(record)return {record,label:item.label||item.entry.name}
}

export function prepareCube(h,id,choice=''){
  const state=ready(h,id)
  if(!state)return
  const {record,label}=state,face=record.cubeFace
  const spell=validFace(face)&&table[face-1].id
  const card=spell&&spirits.get(spell)
  const form=card&&card.forms.find(f=>formKey(face,f)===choice)
  if(!form&&(face!==undefined||choice!==''))return
  let used=false
  return {label:form?label+' · '+form.label:label+' · к6',dice:form?[]:[{count:1,sides:6}],apply(roll=dice){
    if(used)return
    used=true
    if(ready(h,id)?.record!==record||record.cubeFace!==face)return
    if(!form){
      const n=typeof roll==='function'&&roll(6)
      if(!validFace(n))return
      record.cubeFace=n
      return {message:label+' · к6 → '+n+' · '+table[n-1].name+'. Подтвердите облик.'}
    }
    const spiritForm=form.label
    const {preset}=spiritStats(card,spiritForm,level)
    const row=summonRecord({...preset,spell,spiritForm,level,cube:true,left:duration})
    if(!row?.cube||!changeMagicItem(h,id,'usePower','summon'))return
    delete record.cubeFace
    h.summons.push(row)
    return {message:label+' · '+row.name+' в ближайшем свободном месте. 1 час без концентрации.',summoned:true}
  }}
}
