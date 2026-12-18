import {traditionLists,fill,correspondingSlot,classSpells,spellRank,isHex,psiReaction,psiCost,spiritShield} from './pf2-spellcasting.js'
import {classes,spells,classInfo,isClassSlot,traditions} from './pf2-play.js'
import {flexibleCaster,wellspring,elementalist,philosophyOf} from './pf2-magic-conditions.js'
import {divineFeats,domainSpells,normalizeDomains} from './pf2-faith.js'
import {withDragonArcana} from './pf2-dragons.js'
import {featFocus,focusProficiency,futureList} from './pf2-focus.js'
import {fullRefocus,classFocusGrants} from './pf2-tables.js'
import {addGiftRows,giftChoices,giftFor,giftRank,giftRule,validGiftRank,blessingProficiency} from './pf2-innate.js'
import {familiarHas} from './pf2-bonds.js'
import {grave,payGrave,spiritMagic,normalizeDiscipline} from './pf2-disciplines.js'
import {hasClassMagic,spellPool,expandedCantrips,bonusCantrips,archetypeMagic,archetypeProfiles,archetypeLists,archetypeChoices,addArchetypeRows,signatureKey,sharedSpells,sharedAt} from './pf2-archetype-magic.js'

const defaults={
  cleric:[['guidance','light','shield','stabilize','spell1744','detect','spell1598'],['bless','harm','spell1457']],
  druid:[['arc','frost','guidance','detect','stabilize'],['heal','spell1721','spell2015']],
  wizard:[['arc','shield','light','detect','spell1565','hand','spell1528','spell1718','spell1598','spell1639'],
    ['barrage','fright','spell1611','spell1457','spell1561','spell1463','spell1721','spell1709']],
  bard:[['spell1718','shield','guidance','spell1598','light','detect','spell1528'],['fright','bless','barrage']]
}
export const castingFeats=h=>[h.classFeat,h.bonusClass,h.level>=2&&!h.picks.classFeat2?h.secondFeat:'',
  ...Object.entries(h.picks).filter(([id])=>isClassSlot(id)).flatMap(([id,k])=>[k,h.study?.[id+'_class']].filter(Boolean))]
function lists(h,extra=classSpells(h)){
  if(extra.elementalList)return extra.elementalList
  const tradition=classInfo(h).magic
  return traditionLists(tradition,tradition?withDragonArcana(h,[...extra.curriculum,...futureList(h,h.profession)]):extra.curriculum)
}
const count=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
// Keep the school selections at the end of each rank. On upgrade, move a
// matching choice there before adding defaults or displacing an older pick.
function withSchool(values,available,n,school,required=1){
  if(!school.length)return fill(values,available,n)
  const old=Array.isArray(values)?values.slice(0,60):[]
  const picks=fill(old.filter(k=>school.includes(k)).slice(-required),school,required)
  return [...fill(old,available.filter(k=>!picks.includes(k)),n),...picks]
}
export function schoolSlot(m,field,i){
  if(!m.school)return false
  if(field==='known'||field==='cantrips')return i===m[field].length-1
  const ranks=field==='prepared'?m.ranks:m.bookRanks
  const r=ranks[i]
  return r<10&&i>=ranks.lastIndexOf(r)-Number(field==='book'&&r===1)
}
function specialSpells(h,extra=classSpells(h),grants=featFocus(h)){
  const base=classFocus(h,extra)
  return grants.size?[...new Set([...base,...grants.keys()])]:base
}
function classFocus(h,extra){
  if(!hasClassMagic(h))return []
  const {primary:path,chosen,maestro}=classInfo(h)
  if(h.profession==='cleric')return domainSpells(h)
  if(h.profession==='champion')return [extra.special,...domainSpells(h)]
  if(path==='Storm Order')return [extra.substituted[0]||'spell1860']
  const feats=castingFeats(h)
  if(h.profession==='wizard')return extra.schoolSpells.slice(0,feats.includes('db/5hUj7glY8YnO5sBI')?2:1)
  if(extra.focus.length){
    const unlocks=h.profession==='oracle'?['db/FPVe3o7YctBicSQa','db/HSW3N9pfHhM7upRB']:['db/eZrftEihfuJBldG5','db/DpRMdytpPiCypmkJ']
    const replace=(key,i)=>extra.substituted.includes(extra.replacements[i])?extra.replacements[i]:key
    return [...chosen[0][7].map(replace),...extra.focus.map((k,i)=>replace(k,i+1)).filter((_,i)=>feats.includes(unlocks[i]))]
  }
  if(h.profession==='necromancer')return [grave.create,grave.charge,grave.bomb,...chosen[0][7]]
  if(h.profession==='animist'&&chosen[1]?.[2]==='Medium'&&h.level>=9){
    const second=classes.animist.paths[0][1].find(x=>x[0]===h.battle?.others?.[0])
    return [...chosen[0][7],...second?.[7]||[]]
  }
  if(h.profession==='summoner')return ['db/HStu2Yhw3iQER9tY',...(feats.includes('db/DxcjEcxTbjlOA2C0')?['db/TYbCj4dgXDOZou9k']:[]),
    'db/lV8FkHZtzZu7Cy6j',...(feats.includes('db/YYTZFBT2WZMU14om')?['db/lOZhcvtej10TqlQm']:[])]
  if(h.profession!=='bard')return [...new Set([...chosen.flatMap(x=>x[7]),extra.special].filter(Boolean))]
  return ['spell1763',...(maestro?['spell1769']:[]),'spell1762',...(feats.includes('hymn')?['spell1768']:[]),...(feats.includes('overture')?['spell1779']:[])]
}
function maxFocus(h,extra,sources=h.magic?.archetypes,keys=specialSpells(h,extra)){
  const count=keys.filter(k=>spells[k].rank).length
  const base=h.profession==='psychic'?2+Number(h.level>=5):Number(!!(sources?.psychic?.amp||sources?.cathartic?.focusSpell))
  return Math.min(3,Math.max(base,count))
}
// Derive access from the validated progression, never from imported slots,
// today's preparations, spent points or a later dedication.
export function magicAccess(h,level,taken,picks,study){
  const at={...h,level,picks,study}
  for(const field of ['classFeat','bonusClass','secondFeat'])if(!taken.has(at[field]))at[field]=''
  normalizeDomains(at,castingFeats(at))
  const c=classInfo(at),extra=classSpells(at,c)
  if(at.profession==='animist'){
    at.battle={...at.battle}
    normalizeDiscipline(at,c,[])
  }
  const profiles=archetypeProfiles(at),sources=Object.values(profiles)
  const grants=featFocus(at),base=classFocus(at,extra)
  const keys=new Set([...base.filter(k=>spells[k].rank),...grants.keys()])
  const focus=new Set()
  if(base.some(k=>spells[k].rank))focus.add(c.magic||'Божественная')
  for(const g of grants.values())focus.add(g.tradition)
  if(profiles.cathartic?.focusSpell){
    keys.add(profiles.cathartic.focusSpell)
    focus.add(profiles.cathartic.tradition)
  }
  const spellshot=taken.has('db/BwDIwjHasZwcd61Z')
  const casting=new Set([...focus,...sources.map(m=>m.tradition)])
  if(c.magic)casting.add(c.magic)
  if(spellshot)casting.add(traditions[0])
  const warden=[...grants.values()].some(g=>g.job==='ranger'||classFocusGrants[g.feat]?.job==='ranger')
  return {
    keys,focus,casting,warden,qi:[...grants.values()].some(g=>g.job==='monk'),
    spells:gifts=>accessibleSpells(at,extra,gifts),
    pool:maxFocus(at,extra,profiles,[...keys]),
    domain:domainSpells(at).length>0,
    curriculum:extra.curriculum.length>0,
    book:spellshot||[at.profession,...Object.keys(profiles)].some(job=>job==='wizard'||job==='magus'),
    repertoire:!!c.magic||spellshot||sources.some(m=>!m.innate),
    proficiency:Math.max(c.ranks.spellcasting||0,focusProficiency(at,c,grants),blessingProficiency(at),...sources.map(m=>m.proficiency)),
    highest:Math.max(0,...spellRanks(at,extra).ranks,...(at.profession==='animist'?spiritMagic(at).ranks:[]),...sources.flatMap(m=>m.innate?[]:m.ranks))
  }
}
// Resolve a spell only from a real source at this level. A spellbook and a
// repertoire both permit casting, but only the latter meets repertoire checks.
function accessibleSpells(at,extra,gifts){
  // Magus and summoner keep favourites when their level is lowered. For a
  // historical check the order learned matters, not today's prepared spells.
  const h={...at,magic:{...at.magic,prepared:[]},log:[]}
  normalizeMagic(h,gifts)
  const any=new Set(gifts.map(g=>g.key).filter(Boolean)),slot=new Set(),repertoire=new Set()
  function add(key,fromSlot=false,known=false){
    any.add(key)
    if(fromSlot&&spells[key].rank)slot.add(key)
    if(known)repertoire.add(key)
  }
  function source(m,book,daily,list,additional){
    const top=m.ranks.at(-1)||0,spontaneous=!book&&!daily&&!m.innate
    for(const k of m.known)add(k,false,spontaneous)
    for(const k of m.psi||[])add(k)
    if(m.focusSpell)add(m.focusSpell)
    if(daily){
      // Prepared casters without a book can change their common spells daily.
      for(const rank of list.slice(0,top+1))for(const k of rank)
        if(!spells[k].rare||additional.includes(k))add(k,true)
    }
    for(const [i,k] of m.book.entries()){
      if(m.innate)add(k)
      else if(book?spells[k].rank<=top:m.ranks.includes(m.bookRanks[i])||spontaneous)add(k,book||m.ranks.includes(m.bookRanks[i]),spontaneous)
    }
    for(const k of m.future||[])if(book&&spells[k].rank<=top)add(k,true)
    for(const {key,rank} of m.shared||[])if(m.ranks.includes(rank))add(key,true)
  }
  const m=h.magic
  if(m){
    for(const k of specialSpells(h,extra))add(k)
    if(classes[h.profession].magic){
      const daily=classes[h.profession].daily,book=fromBook(h)
      source(m,book,daily,daily&&lists(h,extra),extra.curriculum)
      for(const k of extra.psi)add(k)
      for(const {key,rank} of extra.granted)add(key,m.ranks.includes(rank),!book&&!daily)
      for(const {key,rank} of extra.divine)if(rank<=m.ranks.at(-1))add(key,true)
      if(book)for(const k of [...extra.studious,...futureList(h,h.profession)])if(spells[k].rank<=m.ranks.at(-1))add(k,true)
      if(h.profession==='animist')for(const k of spiritMagic(h).pool)add(k,m.spiritRanks.some(r=>r>=spells[k].rank),true)
    }
    for(const a of Object.values(m.archetypes||{})){
      const daily=!a.bookCaster&&!a.spontaneous&&!a.innate
      source(a,a.bookCaster,daily,daily&&archetypeLists(a),a.additional)
    }
  }
  return {any,slot,repertoire}
}
const fontMax=h=>4+Number(h.level>=5)+Number(h.level>=15)
const fromBook=h=>['wizard','magus','witch'].includes(h.profession)
const maxRank=(h,extra)=>Math.min(['magus','summoner'].includes(h.profession)||extra.battleFont?9:10,spellRank(h))
const tenthFeats={
  animist:'db/1Yo3FD5HKJpGbQFD',bard:'db/xhuXpOFOxDpJgngm',cleric:'db/QDjpZKOrWIV1G8XJ',
  druid:'db/Chu6s3xVnpOB64GH',necromancer:'db/mSHBwDB1M1zghDDP',oracle:'db/PExiZZTSP4p7TZaW',
  psychic:'db/Ux9cBtDRP92EM6rl',sorcerer:'db/6SEDoht4dXEJE5SW',witch:'db/SelPslNtTfzxp7fs',wizard:'db/tP26mgaFPpr6df1i'
}
const battleAuras=['bless','spell1447']
const preparedFont=(h,extra)=>extra.battleFont?battleAuras:
  h.font&&castingFeats(h).includes(divineFeats.versatile)?[h.font,h.font==='heal'?'harm':'heal']:null

// Only Battle Creed drops the lower ranks. Impossible Magic retains them for both classes.
export function spellRanks(h,extra=classSpells(h)){
  const ranks=[],bookRanks=[],job=h.profession,top=maxRank(h,extra)
  if(!classes[job].magic)return {ranks,bookRanks}
  for(let rank=1;rank<=top;rank++){
    const age=h.level-2*rank+1
    let size=2+Number(age>0)
    if(job==='sorcerer'||job==='oracle'||extra.curriculum.length)size++
    if(['psychic','animist','necromancer','magus','summoner'].includes(job))size--
    if(extra.battleFont)size=rank<top-1?0:h.level<5&&age===0?1:2
    if(rank===10)size=Number(job!=='animist')+Number(h.level===20&&h.picks.classFeat20===tenthFeats[job])
    // The repertoire is learned at the original rate, even at a rank with
    // no remaining daily slots. Apparitions have their own spontaneous pool.
    const slots=h.classArchetype===wellspring&&job!=='animist'?Math.max(0,size-1):
      h.classArchetype===flexibleCaster&&rank<10?Math.min(size,2+Number(!!extra.curriculum.length)):size
    ranks.push(...Array(slots).fill(rank))
    let known=fromBook(h)?(rank===1?6:2)+2*Number(age>0):size
    if(job==='magus'){
      if(rank===1)known--
      if(rank===9)known+=2*Math.max(0,h.level-18)
    }
    if(extra.curriculum.length&&rank<10)known++
    if(rank===10&&!fromBook(h))known=2
    if(job==='sorcerer'&&rank<10)known--
    if(!classes[job].daily)bookRanks.push(...Array(known).fill(rank))
  }
  return {ranks,bookRanks}
}
function poolFor(h,rank,book,extra,shared=sharedSpells(h.magic.archetypes,classInfo(h).magic)){
  const pool=fromBook(h)?[...new Set([...book,...extra.studious,...futureList(h,h.profession)])].filter(k=>spells[k].rank<=rank):lists(h,extra).slice(1,rank+1).flat()
  for(const gift of extra.divine)if(gift.rank<=rank&&!pool.includes(gift.key))pool.push(gift.key)
  return shared.length?[...new Set([...pool,...sharedAt(shared,rank)])]:pool
}
function chooseAtRank(h,rank,list=lists(h)){
  if(rank===10&&!fromBook(h))return list[rank].filter(k=>!spells[k].rare)
  return h.profession==='witch'?list[rank]:list.slice(1,rank+1).flat()
}
export const collectionSlot=(m,i)=>!!m.collection&&m.ranks[i]<10&&!schoolSlot(m,'prepared',i)
function collectionPool(h,m,extra,shared){
  return poolFor(h,Math.min(9,m.ranks.at(-1)),m.book,extra,shared)
}
// A specialist's last copy always belongs to the school. Rank and ordinal
// alone would turn yesterday's school spell into a regular slot on level-up.
function slotIds(ranks,school){
  return ranks.map((r,i)=>r+'-'+(school&&r<10&&i===ranks.lastIndexOf(r)?'school':i-ranks.indexOf(r)))
}
function matchSlot(old,next,index){
  if(!old?.school&&!next.school)return correspondingSlot(old?.ranks,next.ranks,index)
  if(!Array.isArray(old?.ranks)||!Array.isArray(next.ranks)||!Number.isInteger(index)||index<0||index>=50)return -1
  const key=slotIds(old.ranks.slice(0,50),old.school===true)[index]
  return slotIds(next.ranks,next.school).indexOf(key)
}
const spellId=k=>typeof k==='string'&&Object.hasOwn(spells,k)
// Unavailable daily slots cannot be spent or refunded. Hold their balance
// until that exact copy returns, or discard it at the next daily preparation.
function slotBalance(m,ranks,school,spirit=false){
  const prev=spirit?m.spiritRanks:m.ranks,spent=spirit?m.spiritSpent:m.spent
  const legacySchool=school&&m.school===undefined&&Array.isArray(prev)&&prev.length===ranks.length&&prev.every((r,i)=>r===ranks[i])
  const old=Array.isArray(prev)?slotIds(prev.slice(0,50),!spirit&&(m.school===true||legacySchool)):[]
  const balance={},reserve=spirit?m.restingSpirits:m.restingSlots
  function remember(id,k){
    if(/^(?:[1-9]|10)-(?:[0-4]|school)$/.test(id)&&spellId(k)&&!spells[k].owner&&spells[k].rank&&spells[k].rank<=parseInt(id))balance[id]=k
  }
  for(const [id,k] of Object.entries(reserve||{}).slice(0,50))remember(id,k)
  old.forEach((id,i)=>{delete balance[id];remember(id,spent?.[i])})
  const used=slotIds(ranks,school).map((id,i)=>{
    if(!Array.isArray(prev))remember(id,spent?.[i])
    const key=balance[id]||''
    delete balance[id]
    return key
  })
  return {used,balance}
}
// Selections can be different between a normal list, a daily collection and
// the two elemental lists. Only the active list may supply spells or slots.
function savedSelections(m){
  const saved={}
  for(const field of ['known','book','cantrips','prepared','ranks','bookRanks']){
    if(!Array.isArray(m?.[field]))continue
    const ranks=field==='ranks'||field==='bookRanks'
    saved[field]=m[field].slice(0,60).map(k=>ranks?Number.isInteger(k)&&k>0&&k<=10?k:0:spellId(k)?k:'')
  }
  if(m?.school===true)saved.school=true
  return saved
}
function selections(h,m,ranks){
  const modes=['base','collection','cycle','sea']
  const mode=h.classArchetype===flexibleCaster?'collection':h.classArchetype===elementalist?philosophyOf(h):'base'
  const prior=modes.includes(m.listMode)?m.listMode:'base'
  const saved={}
  for(const key of modes)if(m.savedLists?.[key])saved[key]=savedSelections(m.savedLists[key])
  const changed=prior!==mode
  const restored=saved[mode]
  if(changed&&Array.isArray(m.known))saved[prior]=savedSelections(m)
  let choices=changed&&restored?restored:m
  if(changed)delete saved[mode]
  if(!changed&&restored){
    // Keep edits made at a lower level. Fill only missing copies on return.
    const past=savedSelections(m)
    choices={...past}
    for(const k of ['known','cantrips','book','bookRanks'])choices[k]=[...past[k]||[],...restored[k]?.slice(past[k]?.length)||[]]
    if(ranks.length>=(restored.ranks?.length||0))delete saved[mode]
  }
  if(!changed&&Array.isArray(choices.ranks)&&choices.ranks.length>ranks.length&&!saved[mode]&&
     (mode!=='base'||h.classArchetype===wellspring))saved[mode]=savedSelections(choices)
  return {mode,saved,choices,restored}
}
function repertoire(h,m,extra){
  return [...m.book.map((key,i)=>({key,rank:m.bookRanks[i]})),...extra.granted.filter(x=>x.rank)]
}
const signatures=h=>h.level>=3&&['bard','sorcerer','psychic','oracle','summoner'].includes(h.profession)
// The spontaneous 10th-rank slot is for the two spells granted by the class feature.
const signatureRanks=(ranks,key,rank)=>[...new Set(ranks.filter(n=>n>=spells[key].rank&&(n<10||rank===10)))]
function migrateSummoner(m,ranks){
  if(m.rankedSignatures||!Array.isArray(m.bookRanks)||!Array.isArray(m.book)||Object.keys(m.signature||{}).length)return m
  // Up to 2.68 heighten was indexed by repertoire position, including at levels 3–4.
  const signature={},heighten={}
  for(const [i,key] of m.book.slice(0,5).entries()){
    const rank=m.bookRanks[i],value=m.heighten?.[i]
    if(!ranks.includes(rank)||signature[rank]||!ranks.includes(value)||value===rank)continue
    if(typeof key==='string'&&Object.hasOwn(spells,key)&&spells[key].rank<=Math.min(rank,value)){
      signature[rank]=key
      heighten[rank]=value
    }
  }
  return {...m,signature,heighten}
}
export function normalizeMagic(h,gifts=h.magic?.gifts||[]){
  const job=h.profession
  const sources=archetypeMagic(h),hasSources=Object.keys(sources).length>0
  // Learning Breadth adds copies between existing slots. Keep suspended
  // casts attached to their own source and copy, including during live edits.
  if(h.log.some(item=>item.archetype))h.log=h.log.filter(item=>{
    if(item.id!=='cast'||!item.archetype)return true
    const source=sources[item.archetype]
    if(source&&item.slot>=0){
      const slot=correspondingSlot(h.magic?.archetypes?.[item.archetype]?.ranks,source.ranks,item.slot)
      if(source.spent[slot]===item.key){item.slot=slot;return true}
    }else if(source&&(source.cantrips.includes(item.key)||source.focusSpell===item.key||source.psi.includes(item.key)&&(!item.amp||source.amp)))return true
    if(castReaction(item))h.reaction=true
    return false
  })
  if(h.log.some(item=>item.innate))h.log=h.log.filter(item=>{
    if(!item.innate)return true
    const gift=gifts.find(g=>g.id===item.innate)
    if(gift?.key===item.key&&validGiftRank(gift,item.rank??1))return true
    if(castReaction(item))h.reaction=true
    return false
  })
  if(h.log.some(item=>item.id==='cast'&&item.focus&&!item.archetype&&!item.amp)){
    const valid=specialSpells(h)
    h.log=h.log.filter(item=>{
      if(item.id!=='cast'||!item.focus||item.archetype||item.amp||valid.includes(item.key))return true
      if(castReaction(item))h.reaction=true
      return false
    })
  }
  if(!hasClassMagic(h)&&!hasSources&&!gifts.length&&!featFocus(h).size){h.magic=null;return}
  const wizard=fromBook(h),daily=classes[job].daily
  const extra=classSpells(h),{special,variant,lesson,psi,granted}=extra
  const {ranks,bookRanks}=spellRanks(h,extra)
  const previousMagic=h.magic||{}
  const m=job==='summoner'?migrateSummoner(previousMagic,ranks):previousMagic
  const bonus=bonusCantrips(h,job),shared=sharedSpells(sources,classInfo(h).magic)
  const collection=h.classArchetype===flexibleCaster
  const reduction=collection?Number(h.level<2)+Number(h.level<4):Number(h.classArchetype===wellspring&&job!=='animist')
  const cantripCount=classes[job].magic?({psychic:3,sorcerer:4,animist:2}[job]??5)-reduction+(expandedCantrips(h,job)?2:0)+Number(familiarHas(h,classInfo(h),'cantrip'))+bonus:0
  const {mode,saved,choices:prior,restored}=selections(h,m,ranks)
  const byRank=lists(h,extra),preset=defaults[job]||[[],[]]
  const school=extra.curriculum.length>0
  const curriculum=r=>extra.curriculum.filter(k=>spells[k].rank===r)
  const fixed=new Set([...psi,...granted.map(x=>x.key),lesson,...extra.studious])
  const oldKnown=job==='magus'&&Array.isArray(prior.known)?prior.known.slice(0,10+bonus):prior.known
  if(job==='magus'&&Array.isArray(oldKnown)&&oldKnown.length>8+bonus&&Array.isArray(m.cantrips)){
    const ready=m.cantrips.slice(0,10)
    oldKnown.sort((a,b)=>Number(ready.includes(b))-Number(ready.includes(a)))
  }
  const known=withSchool(oldKnown??preset[0],byRank[0].filter(k=>!fixed.has(k)),job==='magus'?8+bonus:wizard?10+bonus:cantripCount,curriculum(0))
  const cantrips=wizard?withSchool(prior.cantrips,known,cantripCount,known.filter(k=>extra.curriculum.includes(k))):known
  const book=[]
  for(const r of new Set(bookRanks)){
    const candidates=chooseAtRank(h,r,byRank).filter(k=>wizard?!book.includes(k)&&!fixed.has(k):!granted.some(x=>x.rank===r&&x.key===k))
    const previous=Array.isArray(prior.book)?prior.book.slice(0,60).filter((k,i)=>typeof k==='string'&&(Array.isArray(prior.bookRanks)?prior.bookRanks[i]===r:spells[k]?.rank===r)):r===1?preset[1]:[]
    if(r===1&&lesson)book.push(lesson)
    const required=school&&r<10?(r===1?2:1):0
    const free=bookRanks.filter(x=>x===r).length-Number(r===1&&!!lesson)-required
    if(previous.length>free&&(job==='magus'||job==='summoner')){
      const priority=k=>m.signature?.[r]===k?2:Number(Array.isArray(m.prepared)&&m.prepared.slice(0,50).includes(k))
      previous.sort((a,b)=>priority(b)-priority(a))
    }
    const ordered=[...candidates.filter(k=>spells[k].rank===r),...candidates.filter(k=>spells[k].rank<r)]
    const program=curriculum(r).filter(k=>!book.includes(k))
    // Some elements have no spell at a particular rank. A lower-rank
    // curriculum spell may still be heightened in that school's slot.
    if(extra.elements&&required&&program.length<required)program.push(...extra.curriculum.filter(k=>spells[k].rank>0&&spells[k].rank<r&&!book.includes(k)))
    book.push(...withSchool(previous,ordered,free+Math.max(0,required-program.length),program,required))
  }
  const prepared=[],layout={ranks,school,book,collection}
  const {used:spent,balance}=slotBalance(m,ranks,school)
  // An old elemental cast remains spent after changing lists. It is never
  // a source of spells known, and cannot grant a new use through the bond.
  const elementalHistory=extra.elements||saved.sea||saved.cycle
  for(const [i,k] of spent.entries()){
    if(k&&!elementalHistory&&!byRank[spells[k].rank].includes(k)&&!fixed.has(k)&&
      !sharedAt(shared,ranks[i]).includes(k)&&!extra.divine.some(g=>g.key===k&&g.rank<=ranks[i]))spent[i]=''
  }
  const ordinary=ranks.map((_,i)=>i).filter(i=>collectionSlot(layout,i))
  const pool=collection?collectionPool(h,layout,extra,shared):[]
  function oldCollection(src){
    if(!Array.isArray(src?.prepared)||!Array.isArray(src.ranks))return []
    const original={ranks:src.ranks.slice(0,50),school:src.school===true,collection:true}
    return src.prepared.slice(0,50).filter((k,i)=>collectionSlot(original,i))
  }
  const selected=collection?fill([...oldCollection(prior),...oldCollection(restored)],pool,ordinary.length):[]
  if(collection&&!selected.some(k=>spells[k].rank===1))selected[0]=pool.find(k=>spells[k].rank===1)
  for(const [i,r] of ranks.entries()){
    const source=matchSlot(layout,prior,i)
    if(wizard||daily){
      if(collectionSlot(layout,i)){prepared.push(selected[ordinary.indexOf(i)]);continue}
      const restricted=school&&r<10&&i===ranks.lastIndexOf(r)
      const pool=poolFor(h,r,book,extra,shared).filter(k=>!restricted||extra.curriculum.includes(k))
      const k=source>=0?prior.prepared?.[source]:restored?.prepared?.[matchSlot(layout,restored,i)],n=i-ranks.indexOf(r)
      const choices=wizard?pool.filter(k=>spells[k].rank===r):byRank[r]
      prepared.push(pool.includes(k)?k:r===1&&daily&&pool.includes(preset[1][n])?preset[1][n]:choices[n%choices.length]||pool[0])
    }
  }
  // Re-index undo records by the exact copy, never by the new array position.
  if(h.log.some(x=>x.id==='cast'&&!x.archetype&&x.slot>=0))h.log=h.log.filter(x=>{
    if(x.id!=='cast'||x.archetype||x.slot<0)return true
    const i=matchSlot(m,layout,x.slot)
    if(spent[i]===x.key){x.slot=i;return true}
    if(castReaction(x))h.reaction=true
    return false
  })
  const signature={},heighten={}
  if(signatures(h)){
    for(const {key,rank} of repertoire(h,{book,bookRanks},extra)){
      if(m.signature?.[rank]===key)signature[rank]=key
      const value=m.heighten?.[rank]
      if(signature[rank]===key&&value!==rank&&signatureRanks(ranks,key,rank).includes(value))heighten[rank]=value
    }
  }
  // Before 2.11, automatic grants instead occupied freely chosen slots.
  // Retain displaced spell IDs so an offline upgrade cannot lose the player's choices.
  const legacy=m.signature===undefined?[m.known,m.book].filter(Array.isArray).flatMap(x=>x.slice(0,60)):[]
  // Before 2.70 a multiclass Cantrip Expansion could inflate the main list.
  const fewerCantrips=Array.isArray(m.known)&&m.known.length>known.length
  const displaced=school||m.school===true||job==='magus'||job==='summoner'||extra.battleFont||!wizard&&bookRanks.includes(10)?
    [m.known,m.book,extra.battleFont&&m.prepared].filter(Array.isArray).flatMap(x=>x.slice(0,60)):fewerCantrips?m.known.slice(0,60):[]
  const archive=[...new Set([...(Array.isArray(m.archive)?m.archive.slice(0,60):legacy),...displaced]
    .filter(k=>typeof k==='string'&&Object.hasOwn(spells,k)&&spells[k].rank<=maxRank(h,extra)&&byRank[spells[k].rank].includes(k)&&!fixed.has(k)&&!known.includes(k)&&!book.includes(k)&&!prepared.includes(k)))].slice(0,60)
  const focusMax=maxFocus(h,extra,sources)
  h.magic={archive,known,book,cantrips,prepared,spent,ranks,bookRanks,signature,heighten,special,variant,focusUsed:count(m.focusUsed,focusMax),
    fontUsed:job==='cleric'?count(m.fontUsed,fontMax(h)):0,
    bondUsed:job==='wizard'&&m.bondUsed===true,anthem:job==='bard'?count(m.anthem,3):0,shieldCooldown:count(m.shieldCooldown,100)}
  if(school)h.magic.school=true
  if(mode!=='base')h.magic.listMode=mode
  if(Object.keys(saved).length)h.magic.savedLists=saved
  if(Object.keys(balance).length)h.magic.restingSlots=balance
  if(collection){
    h.magic.collection=true
    h.magic.flexHeight={}
    for(const k of selected){
      const rank=m.flexHeight?.[k]
      if(rank>spells[k].rank&&rank<10&&ranks.includes(rank))h.magic.flexHeight[k]=rank
    }
  }
  if(extra.elements){
    if(h.level>=2&&extra.elements.includes(m.attuned))h.magic.attuned=m.attuned
    if(extra.substituted.length)h.magic.substituted=extra.substituted
  }
  if(hasSources)h.magic.archetypes=sources
  if(gifts.length)h.magic.gifts=gifts
  if(shared.length)h.magic.shared=shared
  if(job==='summoner')h.magic.rankedSignatures=true
  // Both Battle Creed and Versatile Font prepare each bonus slot separately.
  const allowed=preparedFont(h,extra)
  if(allowed){
    const auras=Array.from({length:fontMax(h)},(_,i)=>allowed.includes(m.auras?.[i])?m.auras[i]:allowed[0])
    const auraSpent=auras.map((k,i)=>{
      if(!Array.isArray(m.auraSpent))return i<h.magic.fontUsed?k:''
      const used=m.auraSpent[i]
      return used===m.auras?.[i]&&[...battleAuras,'heal','harm'].includes(used)?k:''
    })
    Object.assign(h.magic,{auras,auraSpent,fontUsed:0})
    // Keep undo attached to the same use if Versatile Font was just added.
    let next=auraSpent.filter(Boolean).length-h.log.filter(x=>x.font).length
    for(const item of h.log)if(item.font&&item.key===h.font){
      item.aura=next++
      delete item.font
    }
  }else if(job==='cleric'&&Array.isArray(m.auraSpent)){
    h.magic.fontUsed=m.auraSpent.slice(0,fontMax(h)).filter(k=>battleAuras.includes(k)||k==='heal'||k==='harm').length
    h.log=h.log.filter(item=>{
      if(item.aura===undefined||item.id!=='cast')return true
      if(item.key!==h.font)return false
      delete item.aura
      item.font=true
      return true
    })
  }
  if(job==='animist'){
    const {ranks,pool,omitted}=spiritMagic({...h,magic:m})
    if(omitted)h.magic.omitted=omitted
    const {used:spiritSpent,balance}=slotBalance(m,ranks,false,true)
    if(Object.keys(balance).length)h.magic.restingSpirits=balance
    const spiritHeight={}
    for(const k of pool)if(spells[k].rank&&ranks.includes(m.spiritHeight?.[k])&&m.spiritHeight[k]>spells[k].rank)spiritHeight[k]=m.spiritHeight[k]
    Object.assign(h.magic,{spiritRanks:ranks,spiritSpent,spiritHeight})
    if(!m.spiritRanks&&Array.isArray(m.known))for(const k of m.known.slice(0,10)){
      if(byRank[0].includes(k)&&!known.includes(k)&&!archive.includes(k)&&archive.length<60)archive.push(k)
    }
  }
}
export function editMagic(h,field,id,value,job){
  const m=h.magic
  if(!m)return
  if(job!==undefined){
    const source=spellPool(m,job)
    if(!source||!/^\d$/.test(id)||Number(id)>=source.signatureCount)return
    if(field==='signature'){source.signature[id]=value;source.heighten[id]=0}
    if(field==='heighten')source.heighten[id]=value
    return
  }
  if(field==='spiritHeight'&&m.spiritHeight&&spiritMagic(h).pool.includes(id)){m.spiritHeight[id]=value;return}
  if(field==='flexHeight'&&m.collection&&m.prepared.some((k,i)=>k===id&&collectionSlot(m,i))){m.flexHeight[id]=value;return}
  if(field==='attuned'&&h.classArchetype===elementalist&&h.level>=2&&classSpells(h).elements.includes(value)){m.attuned=value;return}
  if(field==='omitted'&&m.omitted&&spiritMagic(h).cantrips.includes(value)){m.omitted=value;return}
  if(field==='substitute'&&!m.focusUsed&&!h.log.length){
    const {replacements,substituted}=classSpells(h)
    if(replacements.includes(id))m.substituted=value===1?[...substituted,id]:substituted.filter(k=>k!==id)
    return
  }
  if(field==='special'||field==='variant'){
    if(h.log.length||m.focusUsed||spentCurriculum(m))return
    if(field==='variant'&&m.variant!==value&&classSpells(h).lesson)m.prepared=m.prepared.map(k=>k===m.book[0]?'':k)
    m[field]=value
  }else if(/^\d{1,2}$/.test(id)){
    if(field==='signature'){m.signature[id]=value;delete m.heighten[id]}
    if(field==='heighten')m.heighten[id]=value
  }
}
// A change of curriculum can remove a non-arcane spell from the wizard's list.
export const spentCurriculum=m=>m.school&&m.spent.some(k=>k&&!spells[k].tradition.includes(traditions[0]))
export function spellChoices(h,field,index){
  const m=h.magic
  if(typeof field!=='string')return []
  if(field==='gifts')return giftChoices(h,index)
  if(field.includes(':')){
    const [job,key]=field.split(':')
    return archetypeChoices(spellPool(m,job),key,index,m)
  }
  if(!m||!['known','book','cantrips','prepared','auras'].includes(field)||!Number.isInteger(index)||!m[field]?.[index])return []
  if(field==='auras')return m.auraSpent[index]?[]:preparedFont(h,classSpells(h))||[]
  const extra=classSpells(h),restricted=schoolSlot(m,field,index)
  if(field==='prepared'&&collectionSlot(m,index)){
    const other=m.prepared.filter((_,i)=>i!==index&&collectionSlot(m,i))
    const first=other.some(k=>spells[k].rank===1)
    return collectionPool(h,m,extra,m.shared||[]).filter(k=>!other.includes(k)&&(first||spells[k].rank===1))
  }
  if(field==='prepared')return m.spent[index]?[]:poolFor(h,m.ranks[index],m.book,extra).filter(k=>!restricted||extra.curriculum.includes(k))
  if(field==='cantrips'&&!fromBook(h))return []
  if(field==='book'&&extra.lesson===m.book[index])return []
  const options=field==='cantrips'?m.known:field==='book'?chooseAtRank(h,m.bookRanks[index]):lists(h)[0]
  const lowerSchool=extra.elements&&restricted&&field==='book'&&spells[m.book[index]].rank<m.bookRanks[index]
  return options.filter(k=>k===m[field][index]||(!restricted||extra.curriculum.includes(k)&&(field!=='book'||lowerSchool||spells[k].rank===m.bookRanks[index]))&&
    !extra.psi.includes(k)&&!extra.studious.includes(k)&&!extra.granted.some(x=>x.key===k&&x.rank===(field==='book'?m.bookRanks[index]:0))&&
    !m[field].some((v,i)=>v===k&&(field!=='book'||fromBook(h)||m.bookRanks[i]===m.bookRanks[index])))
}
export function selectSpell(h,field,index,key){
  if(!spellChoices(h,field,index).includes(key))return false
  if(field==='gifts'){
    const gift=h.magic.gifts[index]
    gift.key=key
    gift.rank=giftRank(h,giftRule(gift),key)
    return true
  }
  const job=field.includes(':')?field.split(':')[0]:undefined
  if(job)field=field.split(':')[1]
  const m=spellPool(h.magic,job),old=m[field][index]
  const signature=job&&field==='book'?m.signature.indexOf(signatureKey(m,index)):-1
  m[field][index]=key
  if(field==='known')m.cantrips=m.cantrips.map(k=>k===old?key:k)
  if(signature>=0)m.signature[signature]=signatureKey(m,index)
  if(!job&&field==='book'&&m.signature[m.bookRanks[index]]===old)m.signature[m.bookRanks[index]]=key
  if(field==='book')m.prepared=m.prepared.map(k=>k===old?key:k)
  normalizeMagic(h)
  return true
}
export function magicDay(h){
  if(h.deferredGifts){
    h.deferredGifts=h.deferredGifts.filter(gift=>{
      if(giftRule(gift).period==='week')return true
      gift.used=0
      return !gift.spentOnly
    })
    if(!h.deferredGifts.length)delete h.deferredGifts
  }
  for(const saved of Object.values(h.deferredMagic||{}))saved.spent?.fill('')
  if(!h.magic)return
  delete h.magic.restingSlots
  delete h.magic.restingSpirits
  delete h.magic.attuned
  for(const gift of h.magic.gifts||[]){
    const rule=giftRule(gift)
    if(rule.period!=='week')gift.used=0
    if(rule.die)gift.key=''
  }
  for(const source of Object.values(h.magic.archetypes||{}))source.spent.fill('')
  h.magic.spiritSpent?.fill('')
  h.magic.auraSpent?.fill('')
  Object.assign(h.magic,{focusUsed:0,fontUsed:0,bondUsed:false,anthem:0,shieldCooldown:0,spent:h.magic.spent.map(()=>'')})
  h.log=[]
  h.reaction=true
  h.quickBlockSpent=false
  h.turn=1
}
export function canRefocus(h){
  return !!h.magic&&!h.log.length&&!h.dead&&!h.dying&&!!(h.magic.focusUsed||h.magic.shieldCooldown||h.battle.curse||
    h.magic.gifts?.some(g=>g.used&&giftRule(g).period==='tenMinutes'))
}
export function refocusAmount(h,consume=false){
  if(castingFeats(h).some(k=>fullRefocus.includes(k)))return 3
  return h.profession==='psychic'||consume?2:1
}
export function refocus(h,consume=false){
  if(!canRefocus(h))return false
  if(consume&&(h.profession!=='necromancer'||!h.battle.thralls||!h.magic.focusUsed))return false
  if(h.battle.curse)h.battle.curse--
  if(h.magic.focusUsed&&familiarHas(h,classInfo(h),'refocus')){
    const pet=h.partners.familiar
    const hp=h.level*(familiarHas(h,classInfo(h),'tough')?7:5)
    if(pet.damage<hp)pet.damage=Math.max(0,pet.damage-h.level)
  }
  if(consume)h.battle.thralls--
  if(!consume)for(const g of h.magic.gifts||[])if(giftRule(g).period==='tenMinutes')g.used=0
  h.magic.focusUsed=Math.max(0,h.magic.focusUsed-refocusAmount(h,consume))
  if(h.profession==='psychic')Object.assign(h.battle,{psyche:0,strain:0,ready:false})
  h.magic.shieldCooldown=0
  h.magic.anthem=0
  return true
}
export const castingTime=s=>typeof s.time==='number'?'◆'.repeat(s.time):s.time==='1–3'?'◆–◆◆◆':s.time
export const variableActions=s=>({'1–3':[1,2,3],'◆ / ◆◆':[1,2],'◆ / ◆◆◆':[1,3],'◆◆ / ◆◆◆':[2,3]})[s.time]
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
export function magicInfo(h,dc,attacks,baseDC,mods,innateDC,classDC){
  const m=h.magic
  if(!m)return null
  const wizard=fromBook(h),extra=classSpells(h)
  const focusMax=maxFocus(h,extra),focus=focusMax-m.focusUsed
  const left=m.spent.filter(k=>!k).length
  const rows=[]
  function add(key,source,slot=-1,rank=spellRank(h)){
    if(source==='slot')slot=m.ranks.findIndex((r,i)=>r===rank&&!m.spent[i]&&(!m.collection||collectionSlot(m,i)))
    const exhausted=source==='prepared'?!!m.spent[slot]:source==='slot'?slot<0:source==='focus'?!focus:false
    const row={key,source,slot,rank,exhausted}
    rows.push(row)
    return row
  }
  for(const key of m.cantrips)add(key,'cantrip')
  for(const {key,rank} of extra.granted)if(!rank)add(key,'cantrip')
  for(const key of extra.psi)add(key,'psi')
  const font=h.font&&!m.auras?fontMax(h)-m.fontUsed:null
  const choices={}
  if(wizard||classes[h.profession].daily){
    const collection=m.prepared.filter((_,i)=>collectionSlot(m,i))
    for(const key of collection){
      const row=add(key,'slot',-1,m.flexHeight[key]||spells[key].rank)
      Object.assign(row,{collection:true,field:key,levels:signatureRanks(m.ranks,key,spells[key].rank)})
    }
    m.prepared.forEach((key,i)=>{if(!collectionSlot(m,i))add(m.spent[i]||key,'prepared',i,m.ranks[i])})
    if(h.profession==='wizard'&&!m.bondUsed)m.spent.forEach((k,i)=>{
      if(k&&m.ranks[i]<10&&(!m.collection||collection.includes(k))&&poolFor(h,m.ranks[i],m.book,extra).includes(k))add(k,'bond',-1,m.ranks[i])
    })
    m.auras?.forEach((key,aura)=>rows.push({key,source:'aura',slot:-1,aura,rank:maxRank(h,extra),exhausted:!!m.auraSpent[aura]}))
    if(font!==null)rows.push({key:h.font,source:'font',slot:-1,rank:spellRank(h),exhausted:font===0})
  }else{
    for(const {key,rank} of repertoire(h,m,extra)){
      if(signatures(h))(choices[rank]??=[]).push(key)
      const signature=m.signature[rank]===key
      const row=add(key,'slot',-1,signature?m.heighten[rank]||rank:rank)
      if(signature)Object.assign(row,{levels:signatureRanks(m.ranks,key,rank),field:rank})
    }
    for(const {key,rank} of m.shared||[]){
      if(m.ranks.includes(rank)&&!rows.some(r=>r.source==='slot'&&r.key===key&&r.rank===rank))add(key,'slot',-1,rank).halcyon=true
    }
  }
  if(m.spiritRanks){
    for(const key of spiritMagic(h).pool.sort((a,b)=>spells[a].rank-spells[b].rank)){
      const base=spells[key].rank
      if(!base){add(key,'apparition');continue}
      const rank=m.spiritHeight[key]||base
      const row=add(key,'apparition',-1,rank)
      row.spirit=m.spiritRanks.findIndex((r,i)=>r===rank&&!m.spiritSpent[i])
      row.exhausted=row.spirit<0
      row.levels=[...new Set(m.spiritRanks.filter(r=>r>=base))]
      row.field=key
    }
  }
  const group={witch:'hex',summoner:'link',necromancer:'grave'}[h.profession]||'composition'
  const grants=featFocus(h)
  const anthem=activeAnthem(h)
  for(const key of specialSpells(h,extra,grants))if(key!=='spell1769'){
    const row=add(key,spells[key].rank?'focus':group)
    const grant=grants.get(key)
    if(grant){
      const attribute=grant.attribute??(grant.source===h.profession?classInfo(h).spellAttribute:m.archetypes?.[grant.source]?.attribute??5)
      row.grant={...grant,attribute,dc:baseDC+mods[attribute]}
      row.attack=row.grant.dc-10+Number(!!anthem)
      row.currentAttack=row.attack-5*Math.min(2,attacks)
    }
  }
  const attack=dc-10+Number(!!anthem)
  const giftDC=addGiftRows(h,rows,innateDC,mods,attacks,anthem,classDC)
  const sources=addArchetypeRows(h,rows,baseDC,mods,attacks,anthem,focusMax)
  const bestDC=Math.max(giftDC,hasClassMagic(h)?dc:0,...rows.map(r=>r.grant?.dc||0),...Object.values(sources).map(m=>m.dc))
  return {wizard,extra,choices,sources,fontMax:fontMax(h),rows,focusMax,focus,font,left,dc,bestDC,attack,currentAttack:attack-5*Math.min(2,attacks),anthem}
}
export const castReaction=m=>m.id==='cast'&&(m.amp?psiReaction(m.key):spells[m.key].time==='Реакция')
export function canCast(h,d,row,cost,linger=false,amp=false){
  if(!row||row.exhausted||h.dead||h.damage>=d.hp||!d.magic)return false
  const s=spells[row.key]
  if(h.profession==='necromancer'&&[grave.charge,grave.bomb].includes(row.key)&&!h.battle.thralls)return false
  if(h.profession==='animist'&&row.source==='focus'&&!row.grant&&h.log.some(x=>x.key===row.key))return false
  if(amp&&(row.source!=='psi'||!d.magic.focus||linger||row.archetype&&!spellPool(h.magic,row.archetype).amp))return false
  if(row.key===spiritShield&&(!h.shield||h.shieldHP<=10))return false
  if(isHex(h,row.key)&&h.log.some(x=>x.id==='cast'&&isHex(h,x.key)))return false
  if(s.time==='Свободное'&&h.log.some(a=>a.key===row.key))return false
  if(isLong(s))return !h.log.length&&!linger&&row.source!=='bond'
  if(row.key==='shield'&&h.magic.shieldCooldown)return false
  const actions=amp?psiCost(row.key):spellCost(s,cost)
  if(actions===null||actions>d.left)return false
  if(linger&&(!d.c.maestro||!d.magic.focus||!['spell1763','spell1779'].includes(row.key)))return false
  if((amp?psiReaction(row.key):s.time==='Реакция')&&(!h.reaction||h.log.some(castReaction)))return false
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
  const gift=item.innate&&giftFor(h,item.innate)
  if(gift?.uses)gift.used++
  if(item.aura>=0)m.auraSpent[item.aura]=item.key
  if(item.spirit>=0)m.spiritSpent[item.spirit]=item.key
  if(h.profession==='necromancer')payGrave(h,item)
  if(item.slot>=0)spellPool(m,item.archetype).spent[item.slot]=item.key
  if(item.focus)m.focusUsed++
  if(item.font)m.fontUsed++
  if(item.bond)m.bondUsed=true
  if(castReaction(item))h.reaction=false
}
export function refundSpell(h,item){
  const m=h.magic
  if(!m)return
  const gift=item.innate&&giftFor(h,item.innate)
  if(gift?.used)gift.used--
  if(item.aura>=0)m.auraSpent[item.aura]=''
  if(item.spirit>=0)m.spiritSpent[item.spirit]=''
  if(item.thralls)h.battle.thralls=Math.max(0,Math.min(99,h.battle.thralls-item.thralls))
  const source=spellPool(m,item.archetype)
  if(item.slot>=0&&source?.spent[item.slot]===item.key)source.spent[item.slot]=''
  if(item.focus)m.focusUsed=Math.max(0,m.focusUsed-1)
  if(item.font)m.fontUsed=Math.max(0,m.fontUsed-1)
  if(item.bond)m.bondUsed=false
  if(castReaction(item))h.reaction=true
}
// The saved counter is the balance at the end of the log. Only a recovery
// in this turn can account for a cast that has already been refunded.
export function validateFocusLog(h){
  if(!h.magic)return
  const max=maxFocus(h)
  let used=h.magic.focusUsed
  for(let i=h.log.length-1;i>=0;i--){
    const m=h.log[i]
    if(m.id==='cast'&&m.focus){
      if(used>0)used--
      else h.log.splice(i,1)
    }else if(m.id==='consumeThrall'||m.id==='partner'&&m.mode==='focus'){
      if(used<max&&(m.id!=='consumeThrall'||used===max-1))used++
      else h.log.splice(i,1)
    }
  }
}
export function readCast(h,a,previousMagic){
  const m=h.magic
  if(!m||typeof a.key!=='string'||!Object.hasOwn(spells,a.key))return
  const key=a.key,s=spells[key]
  const source=spellPool(m,a.archetype),arch=a.archetype!==undefined
  const gift=giftFor(h,a.innate)
  if(a.innate!==undefined){
    if(!gift||gift.key!==key||!validGiftRank(gift,a.rank??1)||arch||a.slot!==-1||a.focus||a.amp||a.bond||a.font||a.aura!==undefined||a.spirit!==undefined)return
    if(gift.uses&&h.log.filter(x=>x.innate===gift.id).length>=gift.used)return
  }
  if(!source||arch&&(s.owner&&source.focusSpell!==key||a.bond||a.font||a.aura!==undefined||a.spirit!==undefined))return
  if(arch&&!s.rank&&!source.cantrips.includes(key)&&!source.psi.includes(key))return
  const previousRanks=spellPool(previousMagic,a.archetype)?.ranks
  const combined=a.spellstrike===true&&h.profession==='magus'&&canChannel(s,a.castCost??a.cost)
  const extra=classSpells(h),psi=!gift&&(arch?source.amp&&source.psi.includes(key):extra.psi.includes(key))
  if(arch&&a.amp&&!psi)return
  const amp=psi&&a.amp===true
  const cost=combined?2:amp?psiCost(key):spellCost(s,a.cost)
  const reaction=amp?psiReaction(key):s.time==='Реакция'
  const spirit=!gift&&!arch&&h.profession==='animist'&&spiritMagic(h).pool.includes(key)&&(s.rank===0||Number.isInteger(a.spirit)&&a.spirit>=0&&m.spiritSpent[a.spirit]===key)
  if(!gift&&s.rank>spellRank(h)||cost===null||s.time==='Свободное'&&h.log.some(x=>x.key===key)||!arch&&s.owner&&!specialSpells(h,extra).includes(key))return
  if(!gift&&!arch&&!s.owner&&!psi&&!spirit&&!lists(h)[s.rank]?.includes(key)&&!m.shared?.some(x=>x.key===key)&&!extra.divine.some(x=>x.key===key)&&!extra.studious.includes(key)&&!extra.granted.some(x=>x.key===key)&&key!==extra.lesson&&!specialSpells(h,extra).includes(key))return
  const casts=h.log.filter(x=>x.id==='cast')
  if(reaction&&casts.some(castReaction))return
  if(h.profession==='animist'&&s.owner&&s.rank&&casts.some(x=>x.key===key)&&!featFocus(h).has(key))return
  if(isHex(h,key)&&casts.some(x=>isHex(h,x.key)))return
  if(s.composition&&casts.some(x=>spells[x.key].composition))return
  const bond=a.bond===true,bondRank=a.rank??1
  if(bond&&(h.profession!=='wizard'||!m.bondUsed||bondRank>=10||!m.spent.some((k,i)=>k===key&&m.ranks[i]===bondRank)||
    m.collection&&!m.prepared.some((k,i)=>k===key&&collectionSlot(m,i))||casts.some(x=>x.bond)))return
  const font=a.font===true&&key===h.font&&!m.auras&&casts.filter(x=>x.font).length<m.fontUsed
  if(a.font&&!font)return
  const aura=a.aura!==undefined
  if(aura&&(!Number.isInteger(a.aura)||m.auraSpent?.[a.aura]!==key||casts.some(x=>x.aura===a.aura)))return
  const requiresSlot=!gift&&!s.owner&&s.rank&&!bond&&!font&&!spirit&&!aura
  const slot=!requiresSlot?-1:arch?correspondingSlot(previousRanks,source.ranks,a.slot):matchSlot(previousMagic,source,a.slot)
  if(!Number.isInteger(slot)||requiresSlot&&slot<0)return
  if(slot>=0&&(source.spent[slot]!==key||casts.some(x=>x.archetype===a.archetype&&x.slot===slot)))return
  const focus=!!(amp||s.owner&&s.rank||s.composition&&a.focus===true)
  const item={id:'cast',key,cost,bond,slot,focus,rounds:1}
  if(arch)item.archetype=a.archetype
  if(gift)item.innate=gift.id
  if(aura)item.aura=a.aura
  if(spirit&&s.rank){
    if(casts.some(x=>x.spirit===a.spirit))return
    item.spirit=a.spirit
  }
  if(h.profession==='necromancer'){
    if(key===grave.create){
      if(a.immediate===true)item.immediate=true
      const bonus=Number(h.battle.method==='puppeteer'&&!casts.some(x=>x.key===grave.create))
      if(a.thralls)item.thralls=count(a.thralls,(item.immediate?1:2)+bonus)
    }
    if(key===grave.bomb||key===grave.charge&&a.thralls===-1)item.thralls=-1
  }
  if(amp)item.amp=true
  if(h.profession==='psychic'&&a.flat){
    item.flat=Math.max(1,count(a.flat,20))
    if(item.flat<6)item.disrupted=true
  }
  if(!gift&&a.spellBonus&&['sorcerer','psychic'].includes(h.profession))item.spellBonus=count(a.spellBonus,20)
  if(combined){
    item.spellstrike=true
    item.damage=count(a.damage,999)
    if(a.castCost===1)item.castCost=1
    if(a.disrupted===true)item.disrupted=true
  }else if(h.profession==='magus'&&focus&&!arch&&cost>0&&a.recharged===true&&
    (classFocus(h,extra).includes(key)||featFocus(h).get(key)?.job==='magus'))item.recharged=true
  const rank=gift?a.rank??1:item.spirit>=0?m.spiritRanks[item.spirit]:slot>=0?source.ranks[slot]:bond?bondRank:aura?maxRank(h,extra):spellRank(h)
  if(rank>1)item.rank=rank
  if(font)item.font=true
  if(s.composition&&item.focus&&s.rank===0)item.rounds=[3,4].includes(a.rounds)?a.rounds:1
  if(a.die&&Number.isInteger(a.bonus))Object.assign(item,{die:count(a.die,20),bonus:Math.max(-99,Math.min(99,a.bonus)),target:count(a.target,99)})
  if(a.amount!=null)item.amount=count(a.amount,999)
  if(key==='spell1565'&&a.melee===true)item.melee=true
  return item
}
