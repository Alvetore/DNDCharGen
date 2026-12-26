import {spells14} from './dnd-14-spells.js'
import {duration14} from './dnd-14-effects.js'
import {wizardLevel14} from './dnd-14-tradition.js'

const spells=new Map(spells14.filter(s=>s.school==='Иллюзия').map(s=>[s.id,s]))
const school=h=>wizardLevel14(h,'illusion')
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const text=(value,max)=>typeof value==='string'?value.trim().slice(0,max):''
export const minorModes14={both:'Звук и образ',sound:'Только звук',image:'Только образ'}
// Creation uses the shortest duration among the materials chosen (PHB p. 229).
export const materials14={plant:['Растительный материал',14400],stone:['Камень или кристалл',7200],
  metal:['Драгоценные металлы',600],gem:['Самоцветы',100],rare:['Адамантин или мифрил',10]}
export const illusionSpell14=row=>spells.get(row.id)
const permanent=(spell,level)=>spell.duration==='До рассеивания'||spell.id==='major-image'&&level>=6
export const illusionFocus14=row=>spells.get(row.id).concentration&&!permanent(spells.get(row.id),row.level)
const matchesFocus=(h,row)=>h.focus?.id===row.id&&h.focus.level===row.level&&h.focus.left>0
export const activeIllusion14=(h,row)=>row.left!==0&&(!illusionFocus14(row)||matchesFocus(h,row))
const keep=row=>row.left!==0||row.object?.left>0
const state=casts=>casts.length?{casts}:null
function duration(row){
  const spell=spells.get(row.id)
  if(permanent(spell,row.level))return null
  if(row.id==='creation')return materials14[row.material||'plant'][1]
  return duration14(spell,row.level,row.extended)
}

// Malleable Illusions checks the spell's duration, not its remaining time.
export const malleable14=row=>duration(row)===null||duration(row)>=10

export function readIllusion14(h,data){
  const level=school(h)
  if(!level)return null
  // Earlier sheets stored only the spell that was being concentrated on.
  if(!data&&spells.has(h.focus?.id))data={casts:[{key:1,...h.focus}]}
  if(!Array.isArray(data?.casts))return null
  const casts=[],seen=new Set()
  let focused=false
  for(const entry of data.casts){
    const spell=spells.get(entry?.id)
    if(!spell||!valid(entry.key,1,Number.MAX_SAFE_INTEGER-1)||seen.has(entry.key)||
      !valid(entry.level,spell.level,spell.level?9:0))continue
    const row={key:entry.key,id:spell.id,level:entry.level}
    if(entry.extended===true&&duration14(spell,row.level,true)>duration14(spell,row.level))row.extended=true
    if(row.id==='creation'&&typeof entry.material==='string'&&Object.hasOwn(materials14,entry.material))row.material=entry.material
    const max=duration(row)
    if(entry.left===0)row.left=0
    else if(max===null&&entry.left===null)row.left=null
    else if(max&&valid(entry.left,1,Number.MAX_SAFE_INTEGER))row.left=Math.min(entry.left,max)
    else continue
    if(illusionFocus14(row)&&row.left){
      if(focused||!matchesFocus(h,row))row.left=0
      else{
        row.left=Math.min(row.left,h.focus.left)
        focused=true
      }
    }
    if(row.id==='minor-illusion'&&typeof entry.mode==='string'&&Object.hasOwn(minorModes14,entry.mode))row.mode=entry.mode
    if(level>=6&&malleable14(row)&&text(entry.change,240))row.change=text(entry.change,240)
    const name=text(entry.object?.name,120)
    if(level>=14&&row.level&&name&&valid(entry.object.left,0,10))row.object={name,left:entry.object.left}
    if(!keep(row))continue
    seen.add(row.key)
    casts.push(row)
  }
  return state(casts)
}

// Ending concentration prevents new uses of the spell. A real object has its
// own one-minute timer and can outlast the illusion that supplied it.
export function syncIllusion14(h,d){
  if(!h.illusion)return
  const level=school(h)
  if(!d.classic||!level){h.illusion=null;return}
  const casts=[]
  for(const old of h.illusion.casts){
    const row={...old}
    if(level<14)delete row.object
    if(level<6)delete row.change
    if(row.left&&illusionFocus14(row))row.left=matchesFocus(h,row)?Math.min(row.left,h.focus.left):0
    if(keep(row))casts.push(row)
  }
  h.illusion=state(casts)
}

export function illusionCast14(h,d,sourceId,spell,level,options={}){
  const wizard=school(h)
  if(!wizard||!d.classic)return
  const old=h.illusion?.casts||[]
  // Recasting the same concentration spell also replaces the old instance.
  if(spell.concentration&&duration14(spell,level))for(const row of old)if(illusionFocus14(row))row.left=0
  if(spell.id==='minor-illusion'||spell.id==='simulacrum')for(const row of old)if(row.id===spell.id)row.left=0
  const casts=old.filter(keep)
  if(spells.has(spell.id)){
    const key=old.reduce((n,row)=>Math.max(n,row.key),0)+1
    const row={key,id:spell.id,level}
    if(options.meta==='extended'&&duration14(spell,level,true)>duration14(spell,level))row.extended=true
    row.left=duration(row)
    if(activeIllusion14(h,row))casts.push(row)
  }
  h.illusion=state(casts)
}

export function tickIllusion14(h,rounds){
  if(!h.illusion||!Number.isSafeInteger(rounds)||rounds<=0)return
  const casts=h.illusion.casts.map(row=>{
    const next={...row,left:row.left===null?null:Math.max(0,row.left-rounds)}
    if(row.object)next.object={...row.object,left:Math.max(0,row.object.left-rounds)}
    return next
  })
  h.illusion=state(casts.filter(keep))
}

export function illusionTime14(h){
  return (h.illusion?.casts||[]).reduce((max,row)=>Math.max(max,row.left||0,row.object?.left||0),0)
}
