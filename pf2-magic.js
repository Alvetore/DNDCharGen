import {classes,spells,classInfo} from './pf2-play.js'

const soothe='spell1678'
const defaults={
  cleric:[['guidance','light','shield','stabilize','spell1744','detect','spell1598'],['bless','harm','spell1457']],
  druid:[['arc','frost','guidance','detect','stabilize'],['heal','spell1721','spell2015']],
  wizard:[['arc','shield','light','detect','spell1565','hand','spell1528','spell1718','spell1598','spell1639'],
    ['barrage','fright','spell1611','spell1457','spell1561','spell1463','spell1721','spell1709']],
  bard:[['spell1718','shield','guidance','spell1598','light','detect','spell1528'],['fright','bless','barrage']]
}
export const castingFeats=h=>[h.classFeat,h.bonusClass,h.level>=2&&!h.picks.classFeat2?h.secondFeat:'',...Object.entries(h.picks).filter(([id])=>id.startsWith('classFeat')).map(([,k])=>k)]
const spellLists=new Map()
function lists(h){
  const c=classInfo(h),key=h.profession+c.magic
  if(!spellLists.has(key)){
    const ranks=Array.from({length:11},()=>[])
    for(const [id,s] of Object.entries(spells)){
      if(s.owner||!s.tradition.includes(c.magic)&&!(h.profession==='cleric'&&id==='spell1457')||id===soothe&&h.profession==='bard')continue
      ranks[s.rank].push(id)
    }
    for(const r of ranks)r.sort((a,b)=>Number(!!spells[a].rare)-Number(!!spells[b].rare)||spells[a].name.localeCompare(spells[b].name,'ru'))
    spellLists.set(key,ranks)
  }
  return spellLists.get(key)
}
const count=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
function fill(values,available,n){
  const valid=Array.isArray(values)?values.slice(0,60).filter(k=>available.includes(k)):[]
  return [...new Set([...valid,...available])].slice(0,n)
}
function specialSpells(h){
  const {primary:path,chosen}=classInfo(h)
  if(path==='Cloistered Cleric')return ['spell1836']
  if(path==='Storm Order')return ['spell1860']
  if(path==='School of Unified Magical Theory')return ['spell1906']
  if(h.profession!=='bard')return [...new Set(chosen.flatMap(x=>x[7]))]
  const feats=castingFeats(h)
  return ['spell1763',...(path==='Maestro'?['spell1769']:[]),'spell1762',...(feats.includes('hymn')?['spell1768']:[]),...(feats.includes('overture')?['spell1779']:[])]
}
const maxFocus=h=>Math.min(3,specialSpells(h).filter(k=>spells[k].rank).length)
const fontMax=h=>4+Number(h.level>=5)+Number(h.level>=15)
const fromBook=h=>['wizard','magus','witch'].includes(h.profession)
const maxRank=h=>Math.min(['magus','summoner'].includes(h.profession)?9:10,Math.ceil(h.level/2))

// Values stay in rank order, including spent copies. Bounded casters lose their lowest slots.
export function spellRanks(h){
  const ranks=[],bookRanks=[],job=h.profession,top=maxRank(h)
  const bounded=job==='magus'||job==='summoner'
  for(let rank=1;rank<=top;rank++){
    const age=h.level-2*rank+1
    let size=2+Number(age>0)
    if(job==='sorcerer'||job==='oracle'||job==='wizard'&&classInfo(h).primary!=='School of Unified Magical Theory')size++
    if(job==='psychic'||job==='animist'||job==='necromancer')size--
    if(rank===10)size=classInfo(h).primary==='Battle Creed'?0:1
    if(bounded)size=rank<top-1?0:rank===top&&age===0?1:2
    ranks.push(...Array(size).fill(rank))
    const known=fromBook(h)?(rank===1?6:2)+2*Number(age>0):size
    if(!classes[job].daily)bookRanks.push(...Array(known).fill(rank))
  }
  return {ranks,bookRanks}
}
function poolFor(h,rank,book){
  return fromBook(h)?book.filter(k=>spells[k].rank<=rank):lists(h).slice(1,rank+1).flat()
}
export function normalizeMagic(h){
  const job=h.profession
  if(!classes[job].magic){h.magic=null;return}
  const wizard=fromBook(h),daily=classes[job].daily,m=h.magic||{}
  const cantripCount=castingFeats(h).includes('expanded')?7:5
  const byRank=lists(h),preset=defaults[job]||[[],[]]
  const known=fill(m.known??preset[0],byRank[0],wizard?10:cantripCount)
  const cantrips=wizard?fill(m.cantrips,known,cantripCount):known
  const {ranks,bookRanks}=spellRanks(h)
  const book=[]
  for(const r of new Set(bookRanks)){
    const n=bookRanks.filter(x=>x===r).length
    book.push(...fill(m.book??preset[1],byRank[r],n))
  }
  const prepared=[],spent=[]
  for(const [i,r] of ranks.entries()){
    const oldIndex=Array.isArray(m.ranks)?m.ranks.slice(0,50).indexOf(r)+i-ranks.indexOf(r):i
    const source=Array.isArray(m.ranks)&&m.ranks[oldIndex]!==r?-1:oldIndex
    const pool=poolFor(h,r,book)
    if(wizard||daily){
      const k=m.prepared?.[source],n=i-ranks.indexOf(r)
      const choices=wizard?book.filter(k=>spells[k].rank===r):byRank[r]
      prepared.push(pool.includes(k)?k:r===1&&daily&&preset[1][n]?preset[1][n]:choices[n%choices.length]||pool[0])
    }
    const used=m.spent?.[source]
    spent.push((lists(h).slice(1,r+1).some(list=>list.includes(used))||job==='bard'&&used===soothe)?used:'')
  }
  h.magic={known,book,cantrips,prepared,spent,ranks,bookRanks,focusUsed:count(m.focusUsed,maxFocus(h)),
    fontUsed:job==='cleric'?count(m.fontUsed,fontMax(h)):0,
    bondUsed:job==='wizard'&&m.bondUsed===true,anthem:job==='bard'?count(m.anthem,3):0,shieldCooldown:count(m.shieldCooldown,100)}
}
export function spellChoices(h,field,index){
  const m=h.magic
  if(!m||!['known','book','cantrips','prepared'].includes(field)||!Number.isInteger(index)||!m[field][index])return []
  if(field==='prepared')return m.spent[index]?[]:poolFor(h,m.ranks[index],m.book)
  if(field==='cantrips'&&!fromBook(h))return []
  const options=field==='cantrips'?m.known:lists(h)[field==='book'?m.bookRanks[index]:0]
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
export const variableActions=s=>({'1–3':[1,2,3],'◆ / ◆◆':[1,2],'◆◆ / ◆◆◆':[2,3]})[s.time]
export const isLong=s=>typeof s.time==='string'&&!variableActions(s)&&!['Реакция','Свободное'].includes(s.time)
export function spellCost(s,cost){
  if(isLong(s)||s.time==='Реакция'||s.time==='Свободное')return 0
  if(variableActions(s))return variableActions(s).includes(cost)?cost:null
  return s.time
}
export function activeAnthem(h){
  const song=h.log.find(a=>a.id==='cast'&&spells[a.key].composition)
  return song?(song.key==='spell1763'?song.rounds:0):h.magic?.anthem||0
}
export function magicInfo(h,dc,attacks){
  const m=h.magic
  if(!m)return null
  const wizard=fromBook(h)
  const focusMax=maxFocus(h),focus=focusMax-m.focusUsed
  const left=m.spent.filter(k=>!k).length
  const rows=[]
  function add(key,source,slot=-1,rank=maxRank(h)){
    if(source==='slot')slot=m.ranks.findIndex((r,i)=>r===rank&&!m.spent[i])
    const exhausted=source==='prepared'?!!m.spent[slot]:source==='slot'?slot<0:source==='focus'?!focus:false
    rows.push({key,source,slot,rank,exhausted})
  }
  for(const key of m.cantrips)add(key,'cantrip')
  const font=h.profession==='cleric'?fontMax(h)-m.fontUsed:null
  if(wizard||classes[h.profession].daily){
    m.prepared.forEach((key,i)=>add(m.spent[i]||key,'prepared',i,m.ranks[i]))
    if(h.profession==='wizard'&&!m.bondUsed)m.spent.forEach((k,i)=>{if(k)add(k,'bond',-1,m.ranks[i])})
    if(font!==null)rows.push({key:'heal',source:'font',slot:-1,rank:maxRank(h),exhausted:font===0})
  }else{
    for(const key of m.book)add(key,'slot',-1,spells[key].rank)
    if(h.profession==='bard'&&classInfo(h).primary==='Maestro')add(soothe,'slot',-1,1)
  }
  for(const key of specialSpells(h))if(key!=='spell1769')add(key,spells[key].rank?'focus':'composition')
  const anthem=activeAnthem(h)
  const attack=dc-10+Number(!!anthem)
  return {wizard,fontMax:fontMax(h),rows,focusMax,focus,font,left,dc,attack,currentAttack:attack-5*Math.min(2,attacks),anthem}
}
export function canCast(h,d,row,cost,linger=false){
  if(!row||row.exhausted||h.dead||h.damage>=d.hp||!d.magic)return false
  const s=spells[row.key]
  if(s.time==='Свободное'&&h.log.some(a=>a.key===row.key))return false
  if(isLong(s))return !h.log.length&&!linger&&row.source!=='bond'
  if(row.key==='shield'&&h.magic.shieldCooldown)return false
  const actions=spellCost(s,cost)
  if(actions===null||actions>d.left)return false
  if(linger&&(d.c.primary!=='Maestro'||!d.magic.focus||!['spell1763','spell1779'].includes(row.key)))return false
  if(s.time==='Реакция'&&(!h.reaction||h.log.some(a=>a.id==='cast'&&spells[a.key].time==='Реакция')))return false
  if(s.composition&&h.log.some(a=>a.id==='cast'&&spells[a.key].composition))return false
  if(row.key==='spell1906'&&h.kit!=='dagger')return false
  return true
}
function canChannel(s,cost){
  return !!(s.attack||s.save)&&[1,2].includes(spellCost(s,cost))
}
export function canSpellstrike(h,d,row,cost=1){
  return h.profession==='magus'&&!h.battle.discharged&&d.left>=2&&(!d.w.range||d.c.primary==='Starlit Span')
    &&canCast(h,d,row,cost)&&canChannel(spells[row.key],cost)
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
  const key=a.key,s=spells[key]
  const combined=a.spellstrike===true&&h.profession==='magus'&&canChannel(s,a.castCost??a.cost)
  const cost=combined?2:spellCost(s,a.cost)
  const reaction=s.time==='Реакция'
  if(s.rank>maxRank(h)||cost===null||s.time==='Свободное'&&h.log.some(x=>x.key===key)||s.owner&&!specialSpells(h).includes(key))return
  if(!s.owner&&!lists(h)[s.rank]?.includes(key)&&!(key===soothe&&h.profession==='bard'))return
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
  if(combined){
    item.spellstrike=true
    item.damage=count(a.damage,999)
    if(a.castCost===1)item.castCost=1
    if(a.disrupted===true)item.disrupted=true
  }else if(h.profession==='magus'&&focus&&cost>0&&a.recharged===true)item.recharged=true
  if(a.rank>1&&Number.isInteger(a.rank)&&a.rank<=maxRank(h))item.rank=a.rank
  if(font)item.font=true
  if(s.composition&&item.focus&&s.rank===0)item.rounds=[3,4].includes(a.rounds)?a.rounds:1
  if(a.die&&Number.isInteger(a.bonus))Object.assign(item,{die:count(a.die,20),bonus:Math.max(-99,Math.min(99,a.bonus)),target:count(a.target,99)})
  if(a.amount!=null)item.amount=count(a.amount,999)
  if(key==='spell1565'&&a.melee===true)item.melee=true
  return item
}
