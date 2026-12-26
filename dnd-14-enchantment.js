import {wizardLevel14} from './dnd-14-tradition.js'
import {duration14} from './dnd-14-effects.js'
import {spells14} from './dnd-14-spells.js'

const school=h=>wizardLevel14(h,'enchantment')
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const list=v=>Array.isArray(v)?v:[]
export const enchantmentName14=raw=>{
  const name=typeof raw==='string'?raw.normalize().trim().replace(/\s+/gu,' '):''
  return name.length<=60?name:''
}
const contains=(names,name)=>names.some(s=>s.toLowerCase()===name.toLowerCase())
function names(values){
  const found=new Map()
  for(const raw of list(values)){
    const name=enchantmentName14(raw)
    if(name&&!found.has(name.toLowerCase()))found.set(name.toLowerCase(),name)
  }
  return [...found.values()]
}

const hour=600
const spells=new Map(spells14.map(s=>[s.id,s]))
// Being immune to a spell when immune to charm does not mean the spell
// imposes the charmed condition (for example Suggestion or Sleep).
const charms=new Set(['animal-friendship','charm-person','crown-of-madness','dominate-beast',
  'dominate-person','dominate-monster','geas','modify-memory'])
const single=new Set(['compelled-duel','dissonant-whispers','tashas-hideous-laughter','hex',
  'suggestion','crown-of-madness','animal-messenger','dominate-beast','modify-memory','geas','dominate-person',
  'ottos-irresistible-dance','dominate-monster','feeblemind','power-word-stun','power-word-kill'])
const baseOnly=new Set(['animal-friendship','charm-person','command','heroism','hold-person','hold-monster'])
export function splitEnchantment14(s,level){
  return !!s&&s.school==='Очарование'&&s.level>=1&&valid(level,s.level,9)&&
    (single.has(s.id)||baseOnly.has(s.id)&&level===s.level)
}

export function memoryDuration14(row){
  if(row.id==='geas'&&row.level>=7)return row.level===9?Infinity:365*24*hour
  return duration14(spells.get(row.id),row.level,row.extended)
}
export const memoryLimit14=(d,row)=>Math.min(row.elapsed,hour*Math.max(1,1+d.mods[5]))
export function activeMemory14(h,row){
  return !spells.get(row.id).concentration||h.focus?.id===row.id&&h.focus.level===row.level&&
    h.focus.left===memoryDuration14(row)-row.elapsed
}
const compact=e=>e.gazes.length||e.gazeUsed.length||e.charmUsed.length||e.memories.length?e:null
const empty=()=>({gazes:[],gazeUsed:[],charmUsed:[],memories:[]})
export function readEnchantment14(h,data){
  const level=school(h)
  if(!data||level<2)return null
  const e=empty()
  e.gazeUsed=names(data.gazeUsed)
  if(level>=6)e.charmUsed=names(data.charmUsed)
  const seen=new Set(e.gazeUsed.map(s=>s.toLowerCase()))
  for(const raw of list(data.gazes)){
    const name=enchantmentName14(raw?.name)
    if(!name||seen.has(name.toLowerCase())||!valid(raw.left,1,2))continue
    seen.add(name.toLowerCase())
    e.gazes.push({name,left:raw.left})
  }
  let hasFocus=false
  if(level>=14)for(const raw of list(data.memories)){
    const name=enchantmentName14(raw?.name),s=spells.get(raw?.id)
    if(!name||!s||!charms.has(s.id)||!valid(raw.level,s.level,9)||!valid(raw.elapsed,0,Number.MAX_SAFE_INTEGER))continue
    const row={id:s.id,name,level:raw.level,elapsed:raw.elapsed}
    if(raw.extended===true&&duration14(s,row.level,true)>duration14(s,row.level))row.extended=true
    if(row.elapsed>=memoryDuration14(row)||!activeMemory14(h,row))continue
    if(s.concentration&&hasFocus)continue
    if(s.concentration)hasFocus=true
    e.memories.push(row)
  }
  return compact(e)
}

export function syncEnchantment14(h,d){
  if(h.enchantment)h.enchantment=d.classic?readEnchantment14(h,h.enchantment):null
}
export function enchantmentTime14(h){
  const e=h.enchantment
  if(!e)return 0
  let longest=0
  for(const g of e.gazes)longest=Math.max(longest,g.left)
  for(const m of e.memories)longest=Math.max(longest,Math.min(Number.MAX_SAFE_INTEGER,memoryDuration14(m)-m.elapsed))
  return longest
}
export function tickEnchantment14(h,rounds){
  if(!Number.isSafeInteger(rounds)||rounds<=0)return
  pending.delete(h)
  const e=h.enchantment
  if(!e)return
  for(const g of e.gazes)if((g.left-=rounds)<=0)e.gazeUsed.push(g.name)
  e.gazes=e.gazes.filter(g=>g.left>0)
  for(const m of e.memories)m.elapsed=Math.min(Number.MAX_SAFE_INTEGER,m.elapsed+rounds)
  e.memories=e.memories.filter(m=>m.elapsed<memoryDuration14(m))
  h.enchantment=compact(e)
}
export function restEnchantment14(h){
  pending.delete(h)
  if(h.enchantment)h.enchantment=compact({...empty(),memories:h.enchantment.memories.filter(m=>!spells.get(m.id).concentration)})
}

export function canAffect14(h,kind,name){
  const e=h.enchantment
  if(kind==='gaze')return school(h)>=2&&(!e||!contains(e.gazeUsed,name)&&!contains(e.gazes.map(g=>g.name),name))
  return kind==='charm'&&school(h)>=6&&(!e||!contains(e.charmUsed,name))
}
export function enchantmentSave14(h,kind,name,passed){
  if(!canAffect14(h,kind,name))return false
  const e=h.enchantment||empty()
  if(passed)(kind==='gaze'?e.gazeUsed:e.charmUsed).push(name)
  // End of the wizard's next turn. After one round the action can extend it.
  else if(kind==='gaze')e.gazes.push({name,left:2})
  h.enchantment=compact(e)
  return true
}
export function changeGaze14(h,i,extend){
  const e=h.enchantment,g=e?.gazes[i]
  if(!g||extend&&g.left!==1)return false
  if(extend)g.left=2
  else{
    e.gazes.splice(i,1)
    e.gazeUsed.push(g.name)
  }
  return true
}
export function forgetMemory14(h,i){
  h.enchantment.memories.splice(i,1)
  h.enchantment=compact(h.enchantment)
}

// Only the actual casting can grant a second target or start Alter Memories.
// The declaration belongs to the spell result dialog, not the saved hero.
const pending=new WeakMap()
export function enchantmentCast14(h,d,sourceId,spell,level,options={}){
  pending.delete(h)
  if(!d.classic)return
  // The actual focus matters. An upcast Major Image or Bestow Curse no
  // longer requires concentration. Recasting the same charm does replace it.
  if(spell.concentration&&h.focus?.id===spell.id&&h.focus.level===level&&h.enchantment){
    const e=h.enchantment
    e.memories=e.memories.filter(m=>!spells.get(m.id).concentration)
    h.enchantment=compact(e)
  }
  const n=school(h)
  if(n<10||spell.school!=='Очарование'||!valid(level,spell.level,9))return
  const src=d.magic.sources.find(s=>s.id===sourceId)
  if(!src?.spells.some(row=>row.spell===spell))return
  const split=!options.warCaster&&options.meta!=='twinned'&&splitEnchantment14(spell,level)
  const memory=n>=14&&charms.has(spell.id)
  if(split||memory)pending.set(h,{sourceId,spell,level,split,memory,extended:options.meta==='extended'})
}
export function pendingEnchantment14(h){
  const cast=pending.get(h)
  if(!cast||school(h)<(cast.memory?14:10))return
  if(cast.spell.concentration&&(h.focus?.id!==cast.spell.id||h.focus.level!==cast.level))return
  return cast
}
export function declareEnchantment14(h,first,second,choice){
  const cast=pendingEnchantment14(h)
  if(!cast)return
  if(!first||second&&(!cast.split||contains([first],second)))return {error:'Укажите разные имена целей.'}
  if(!['none','first','second'].includes(choice)||choice==='second'&&!second||
    choice!=='none'&&!cast.memory||choice==='none'&&!second)return {error:'Добавьте вторую цель или выберите очарованное существо.'}
  const name=choice==='first'?first:choice==='second'?second:''
  if(name){
    const row={name,id:cast.spell.id,level:cast.level,elapsed:0}
    if(cast.extended)row.extended=true
    if(!activeMemory14(h,row))return
    const e=h.enchantment??=empty()
    e.memories.push(row)
  }
  pending.delete(h)
  return {cast,name}
}
