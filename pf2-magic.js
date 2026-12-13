import {classes} from './pf2-data.js'
import {spells} from './pf2-spells.js'

const soothe='spell1678'
const defaults={
  cleric:[['guidance','light','shield','stabilize','spell1744','detect','spell1598'],['bless','harm','spell1457']],
  druid:[['arc','frost','guidance','detect','stabilize'],['heal','spell1721','spell2015']],
  wizard:[['arc','shield','light','detect','spell1565','hand','spell1528','spell1718','spell1598','spell1639'],
    ['barrage','fright','spell1611','spell1457','spell1561','spell1463','spell1721','spell1709']],
  bard:[['spell1718','shield','guidance','spell1598','light','detect','spell1528'],['fright','bless','barrage']]
}
export const castingFeats=h=>[h.classFeat,h.bonusClass,h.level===2?h.secondFeat:'']
const lists={}
for(const job of Object.keys(defaults)){
  lists[job]=[0,1].map(rank=>Object.keys(spells).filter(k=>{
    const s=spells[k]
    return s.rank===rank&&!s.owner&&(s.tradition.includes(classes[job].magic)||job==='cleric'&&k==='spell1457')&&k!==soothe
  }).sort((a,b)=>spells[a].name.localeCompare(spells[b].name,'ru')))
}
const validArray=a=>Array.isArray(a)?a.slice(0,10):[]
const count=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
function fill(values,available,n){
  const valid=validArray(values).filter(k=>available.includes(k))
  return [...new Set([...valid,...available])].slice(0,n)
}
function specialSpells(h){
  if(h.profession==='cleric')return ['spell1836']
  if(h.profession==='druid')return ['spell1860']
  if(h.profession==='wizard')return ['spell1906']
  const feats=castingFeats(h)
  return ['spell1763','spell1769','spell1762',...(feats.includes('hymn')?['spell1768']:[]),...(feats.includes('overture')?['spell1779']:[])]
}
const maxFocus=h=>specialSpells(h).filter(k=>spells[k].rank).length

// Known spells and prepared copies are distinct. A prepared copy is spent by slot index.
export function normalizeMagic(h){
  const job=h.profession
  if(!classes[job].magic){h.magic=null;return}
  const wizard=job==='wizard',daily=classes[job].daily,m=h.magic||{}
  const n=1+h.level,cantripCount=castingFeats(h).includes('expanded')?7:5
  const [zero,first]=lists[job],defaultsForJob=defaults[job]
  const known=fill(m.known??defaultsForJob[0],zero,wizard?10:cantripCount)
  const book=daily?[]:fill(m.book??defaultsForJob[1],first,wizard?4+2*h.level:n)
  const cantrips=wizard?fill(m.cantrips,known,cantripCount):known
  const pool=daily?first:book
  const prepared=wizard||daily?Array.from({length:n},(_,i)=>pool.includes(m.prepared?.[i])?m.prepared[i]:daily?defaultsForJob[1][i]:book[i]):[]
  const spent=Array.from({length:n},(_,i)=>{
    const k=m.spent?.[i]
    return (first.includes(k)||job==='bard'&&k===soothe)?k:''
  })
  h.magic={known,book,cantrips,prepared,spent,focusUsed:count(m.focusUsed,maxFocus(h)),
    fontUsed:job==='cleric'?count(m.fontUsed,4):0,
    bondUsed:wizard&&m.bondUsed===true,anthem:job==='bard'?count(m.anthem,3):0,shieldCooldown:count(m.shieldCooldown,100)}
}
export function spellChoices(h,field,index){
  const m=h.magic
  if(!m||!['known','book','cantrips','prepared'].includes(field)||!Number.isInteger(index)||!m[field][index])return []
  const wizard=h.profession==='wizard'
  if(field==='prepared')return m.spent[index]?[]:classes[h.profession].daily?lists[h.profession][1]:m.book
  if(field==='cantrips'&&!wizard)return []
  const options=field==='cantrips'?m.known:lists[h.profession][Number(field==='book')]
  return options.filter(k=>k===m[field][index]||!m[field].includes(k))
}
export function selectSpell(h,field,index,key){
  if(!spellChoices(h,field,index).includes(key))return false
  const m=h.magic,old=m[field][index]
  m[field][index]=key
  if(field==='known')m.cantrips=m.cantrips.map(k=>k===old?key:k)
  if(field==='book')m.prepared=m.prepared.map(k=>k===old?key:k)
  normalizeMagic(h)
  return true
}
export function magicDay(h){
  if(!h.magic)return
  Object.assign(h.magic,{focusUsed:0,fontUsed:0,bondUsed:false,anthem:0,shieldCooldown:0,spent:h.magic.spent.map(()=>'')})
  h.log=[]
  h.reaction=true
  h.turn=1
}
export function refocus(h){
  if(!(h.magic?.focusUsed||h.magic?.shieldCooldown)||h.log.length)return false
  if(h.magic.focusUsed)h.magic.focusUsed--
  h.magic.shieldCooldown=0
  h.magic.anthem=0
  return true
}
export const castingTime=s=>typeof s.time==='number'?'◆'.repeat(s.time):s.time==='1–3'?'◆–◆◆◆':s.time
export const isLong=s=>typeof s.time==='string'&&s.time.includes('минут')
export function spellCost(s,cost){
  if(isLong(s)||s.time==='Реакция'||s.time==='Свободное')return 0
  if(s.time==='1–3')return [1,2,3].includes(cost)?cost:null
  return s.time
}
export function activeAnthem(h){
  const song=h.log.find(a=>a.id==='cast'&&spells[a.key].composition)
  return song?(song.key==='spell1763'?song.rounds:0):h.magic?.anthem||0
}
export function magicInfo(h,dc,attacks){
  const m=h.magic
  if(!m)return null
  const wizard=h.profession==='wizard'
  const focusMax=maxFocus(h),focus=focusMax-m.focusUsed
  const left=m.spent.filter(k=>!k).length
  const rows=[]
  function add(key,source,slot=-1){
    const exhausted=source==='prepared'?!!m.spent[slot]:source==='slot'?!left:source==='focus'?!focus:false
    rows.push({key,source,slot,exhausted})
  }
  for(const key of m.cantrips)add(key,'cantrip')
  const font=h.profession==='cleric'?4-m.fontUsed:null
  if(wizard||classes[h.profession].daily){
    m.prepared.forEach((key,i)=>add(m.spent[i]||key,'prepared',i))
    if(wizard&&!m.bondUsed)for(const key of new Set(m.spent.filter(Boolean)))add(key,'bond')
    if(font!==null)rows.push({key:'heal',source:'font',slot:-1,exhausted:font===0})
  }else{
    for(const key of [...m.book,soothe])add(key,'slot')
  }
  for(const key of specialSpells(h))if(key!=='spell1769')add(key,spells[key].rank?'focus':'composition')
  const anthem=activeAnthem(h)
  const attack=dc-10+Number(!!anthem)
  return {wizard,rows,focusMax,focus,font,left,dc,attack,currentAttack:attack-5*Math.min(2,attacks),anthem}
}
export function canCast(h,d,row,cost,linger=false){
  if(!row||row.exhausted||h.dead||h.damage>=d.hp||!d.magic)return false
  const s=spells[row.key]
  if(isLong(s))return !h.log.length&&!linger&&row.source!=='bond'
  if(row.key==='shield'&&h.magic.shieldCooldown)return false
  const actions=spellCost(s,cost)
  if(actions===null||actions>d.left)return false
  if(linger&&(!d.magic.focus||!['spell1763','spell1779'].includes(row.key)))return false
  if(s.time==='Реакция'&&(!h.reaction||h.log.some(a=>a.id==='cast'&&spells[a.key].time==='Реакция')))return false
  if(s.composition&&h.log.some(a=>a.id==='cast'&&spells[a.key].composition))return false
  if(row.key==='spell1906'&&h.kit!=='dagger')return false
  return true
}
export function paySpell(h,item){
  const m=h.magic
  if(item.slot>=0)m.spent[item.slot]=item.key
  if(item.focus)m.focusUsed++
  if(item.font)m.fontUsed++
  if(item.bond)m.bondUsed=true
  if(spells[item.key].time==='Реакция')h.reaction=false
}
export function refundSpell(h,item){
  const m=h.magic
  if(!m)return
  if(item.slot>=0&&m.spent[item.slot]===item.key)m.spent[item.slot]=''
  if(item.focus)m.focusUsed=Math.max(0,m.focusUsed-1)
  if(item.font)m.fontUsed=Math.max(0,m.fontUsed-1)
  if(item.bond)m.bondUsed=false
  if(spells[item.key].time==='Реакция')h.reaction=true
}
export function readCast(h,a){
  const m=h.magic
  if(!m||typeof a.key!=='string'||!Object.hasOwn(spells,a.key))return
  const key=a.key,s=spells[key],cost=spellCost(s,a.cost)
  const reaction=s.time==='Реакция'
  if(cost===null||s.time==='Свободное'||s.owner&&!specialSpells(h).includes(key))return
  if(!s.owner&&!lists[h.profession][s.rank]?.includes(key)&&!(key===soothe&&h.profession==='bard'))return
  const casts=h.log.filter(x=>x.id==='cast')
  if(reaction&&casts.some(x=>spells[x.key].time==='Реакция'))return
  if(s.composition&&casts.some(x=>spells[x.key].composition))return
  const bond=a.bond===true&&m.bondUsed&&m.spent.includes(key)&&!casts.some(x=>x.bond)
  const font=a.font===true&&key==='heal'&&h.profession==='cleric'&&casts.filter(x=>x.font).length<m.fontUsed
  const requiresSlot=!s.owner&&s.rank&&!bond&&!font
  const slot=requiresSlot?a.slot:-1
  if(!Number.isInteger(slot)||requiresSlot&&slot<0)return
  if(slot>=0&&(m.spent[slot]!==key||casts.some(x=>x.slot===slot)))return
  const focus=!!(s.owner&&s.rank||s.composition&&a.focus===true)
  if(focus&&casts.filter(x=>x.focus).length>=m.focusUsed)return
  const item={id:'cast',key,cost,bond,slot,focus,rounds:1}
  if(font)item.font=true
  if(s.composition&&item.focus&&s.rank===0)item.rounds=[3,4].includes(a.rounds)?a.rounds:1
  if(a.die&&Number.isInteger(a.bonus))Object.assign(item,{die:count(a.die,20),bonus:Math.max(-99,Math.min(99,a.bonus)),target:count(a.target,99)})
  if(a.amount!=null)item.amount=count(a.amount,999)
  if(key==='spell1565'&&a.melee===true)item.melee=true
  return item
}
