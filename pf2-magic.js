import {traditionLists,fill,correspondingSlot,classSpells,spellRank,isHex,psiReaction,psiCost,spiritShield} from './pf2-spellcasting.js'
import {classes,spells,classInfo,isClassSlot} from './pf2-play.js'
import {divineFeats,domainSpells} from './pf2-faith.js'
import {addGiftRows,giftChoices,giftFor,giftRank,giftRule,validGiftRank} from './pf2-innate.js'
import {familiarHas} from './pf2-bonds.js'
import {grave,payGrave,spiritMagic} from './pf2-disciplines.js'
import {hasClassMagic,spellPool,expandedCantrips,bonusCantrips,archetypeMagic,archetypeChoices,addArchetypeRows,signatureKey,sharedSpells,sharedAt} from './pf2-archetype-magic.js'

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
  return traditionLists(classInfo(h).magic,extra.curriculum)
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
function specialSpells(h,extra=classSpells(h)){
  if(!hasClassMagic(h))return []
  const {primary:path,chosen,maestro}=classInfo(h)
  if(h.profession==='cleric')return domainSpells(h)
  if(h.profession==='champion')return [extra.special,...domainSpells(h)]
  if(path==='Storm Order')return ['spell1860']
  if(path==='School of Unified Magical Theory')return ['spell1906']
  const feats=castingFeats(h)
  if(extra.focus.length){
    const unlocks=h.profession==='oracle'?['db/FPVe3o7YctBicSQa','db/HSW3N9pfHhM7upRB']:['db/eZrftEihfuJBldG5','db/DpRMdytpPiCypmkJ']
    return [...chosen[0][7],...extra.focus.filter((_,i)=>feats.includes(unlocks[i]))]
  }
  if(h.profession==='necromancer')return [grave.create,grave.charge,grave.bomb,...chosen[0][7]]
  if(h.profession==='animist'&&chosen[1]?.[2]==='Medium'&&h.level>=9){
    const second=classes.animist.paths[0][1].find(x=>x[0]===h.battle.others[0])
    return [...chosen[0][7],...second[7]]
  }
  if(h.profession==='summoner')return ['db/HStu2Yhw3iQER9tY',...(feats.includes('db/DxcjEcxTbjlOA2C0')?['db/TYbCj4dgXDOZou9k']:[]),
    'db/lV8FkHZtzZu7Cy6j',...(feats.includes('db/YYTZFBT2WZMU14om')?['db/lOZhcvtej10TqlQm']:[])]
  if(h.profession!=='bard')return [...new Set([...chosen.flatMap(x=>x[7]),extra.special].filter(Boolean))]
  return ['spell1763',...(maestro?['spell1769']:[]),'spell1762',...(feats.includes('hymn')?['spell1768']:[]),...(feats.includes('overture')?['spell1779']:[])]
}
const maxFocus=(h,extra,sources=h.magic?.archetypes)=>h.profession==='psychic'?2+Number(h.level>=5):
  Math.max(Number(!!(sources?.psychic?.amp||sources?.cathartic?.focusSpell)),Math.min(3,specialSpells(h,extra).filter(k=>spells[k].rank).length))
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
    ranks.push(...Array(size).fill(rank))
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
  const pool=fromBook(h)?[...new Set([...book,...extra.studious])].filter(k=>spells[k].rank<=rank):lists(h,extra).slice(1,rank+1).flat()
  for(const gift of extra.divine)if(gift.rank<=rank&&!pool.includes(gift.key))pool.push(gift.key)
  return shared.length?[...new Set([...pool,...sharedAt(shared,rank)])]:pool
}
function chooseAtRank(h,rank){
  if(rank===10&&!fromBook(h))return lists(h)[rank].filter(k=>!spells[k].rare)
  return h.profession==='witch'?lists(h)[rank]:lists(h).slice(1,rank+1).flat()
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
  if(!hasClassMagic(h)&&!hasSources&&!gifts.length){h.magic=null;return}
  const wizard=fromBook(h),daily=classes[job].daily
  const extra=classSpells(h),{special,variant,lesson,psi,granted}=extra
  const {ranks,bookRanks}=spellRanks(h,extra)
  const previousMagic=h.magic||{}
  const m=job==='summoner'?migrateSummoner(previousMagic,ranks):previousMagic
  const bonus=bonusCantrips(h,job),shared=sharedSpells(sources,classInfo(h).magic)
  const cantripCount=classes[job].magic?({psychic:3,sorcerer:4,animist:2}[job]??5)+(expandedCantrips(h,job)?2:0)+Number(familiarHas(h,classInfo(h),'cantrip'))+bonus:0
  const byRank=lists(h,extra),preset=defaults[job]||[[],[]]
  const school=extra.curriculum.length>0
  const curriculum=r=>extra.curriculum.filter(k=>spells[k].rank===r)
  const fixed=new Set([...psi,...granted.map(x=>x.key),lesson,...extra.studious])
  const oldKnown=job==='magus'&&Array.isArray(m.known)?m.known.slice(0,10+bonus):m.known
  if(job==='magus'&&Array.isArray(oldKnown)&&oldKnown.length>8+bonus&&Array.isArray(m.cantrips)){
    const ready=m.cantrips.slice(0,10)
    oldKnown.sort((a,b)=>Number(ready.includes(b))-Number(ready.includes(a)))
  }
  const known=withSchool(oldKnown??preset[0],byRank[0].filter(k=>!fixed.has(k)),job==='magus'?8+bonus:wizard?10+bonus:cantripCount,curriculum(0))
  const cantrips=wizard?withSchool(m.cantrips,known,cantripCount,known.filter(k=>extra.curriculum.includes(k))):known
  const book=[]
  for(const r of new Set(bookRanks)){
    const candidates=chooseAtRank(h,r).filter(k=>wizard?!book.includes(k)&&!fixed.has(k):!granted.some(x=>x.rank===r&&x.key===k))
    const previous=Array.isArray(m.book)?m.book.slice(0,60).filter((k,i)=>typeof k==='string'&&(Array.isArray(m.bookRanks)?m.bookRanks[i]===r:spells[k]?.rank===r)):r===1?preset[1]:[]
    if(r===1&&lesson)book.push(lesson)
    const required=school&&r<10?(r===1?2:1):0
    const free=bookRanks.filter(x=>x===r).length-Number(r===1&&!!lesson)-required
    if(previous.length>free&&(job==='magus'||job==='summoner')){
      const priority=k=>m.signature?.[r]===k?2:Number(Array.isArray(m.prepared)&&m.prepared.slice(0,50).includes(k))
      previous.sort((a,b)=>priority(b)-priority(a))
    }
    const ordered=[...candidates.filter(k=>spells[k].rank===r),...candidates.filter(k=>spells[k].rank<r)]
    book.push(...withSchool(previous,ordered,free,curriculum(r),required))
  }
  const prepared=[],spent=[],oldRanks=Array.isArray(m.ranks)?m.ranks.slice(0,50):null
  for(const [i,r] of ranks.entries()){
    const source=correspondingSlot(ranks,oldRanks,i)
    if(wizard||daily){
      const restricted=school&&r<10&&i===ranks.lastIndexOf(r)
      const pool=poolFor(h,r,book,extra,shared).filter(k=>!restricted||extra.curriculum.includes(k))
      const k=source>=0?m.prepared?.[source]:null,n=i-ranks.indexOf(r)
      const choices=wizard?pool.filter(k=>spells[k].rank===r):byRank[r]
      prepared.push(pool.includes(k)?k:r===1&&daily&&pool.includes(preset[1][n])?preset[1][n]:choices[n%choices.length]||pool[0])
    }
    const used=source>=0?m.spent?.[source]:null
    const valid=typeof used==='string'&&Object.hasOwn(spells,used)&&spells[used].rank>0&&spells[used].rank<=r
    spent.push(valid&&(byRank[spells[used].rank].includes(used)||fixed.has(used)||sharedAt(shared,r).includes(used)||extra.divine.some(g=>g.key===used&&g.rank<=r))?used:'')
  }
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
    const {ranks,pool}=spiritMagic(h)
    const spiritSpent=ranks.map((rank,i)=>{
      const prev=Array.isArray(m.spiritRanks)?m.spiritRanks.indexOf(rank)+i-ranks.indexOf(rank):-1
      const k=m.spiritSpent?.[prev]
      return prev>=0&&m.spiritRanks[prev]===rank&&typeof k==='string'&&Object.hasOwn(spells,k)&&spells[k].rank>0&&spells[k].rank<=rank?k:''
    })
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
  if(field==='special'||field==='variant'){
    if(h.log.length||m.focusUsed)return
    if(field==='variant'&&m.variant!==value&&classSpells(h).lesson)m.prepared=m.prepared.map(k=>k===m.book[0]?'':k)
    m[field]=value
  }else if(/^\d{1,2}$/.test(id)){
    if(field==='signature'){m.signature[id]=value;delete m.heighten[id]}
    if(field==='heighten')m.heighten[id]=value
  }
}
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
  if(field==='prepared')return m.spent[index]?[]:poolFor(h,m.ranks[index],m.book,extra).filter(k=>!restricted||extra.curriculum.includes(k))
  if(field==='cantrips'&&!fromBook(h))return []
  if(field==='book'&&extra.lesson===m.book[index])return []
  const options=field==='cantrips'?m.known:field==='book'?chooseAtRank(h,m.bookRanks[index]):lists(h)[0]
  return options.filter(k=>k===m[field][index]||(!restricted||extra.curriculum.includes(k)&&(field!=='book'||spells[k].rank===m.bookRanks[index]))&&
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
  if(!h.magic)return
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
  h.magic.focusUsed=Math.max(0,h.magic.focusUsed-(h.profession==='psychic'||consume?2:1))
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
    if(source==='slot')slot=m.ranks.findIndex((r,i)=>r===rank&&!m.spent[i])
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
    m.prepared.forEach((key,i)=>add(m.spent[i]||key,'prepared',i,m.ranks[i]))
    if(h.profession==='wizard'&&!m.bondUsed)m.spent.forEach((k,i)=>{if(k&&m.ranks[i]<10)add(k,'bond',-1,m.ranks[i])})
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
  for(const key of specialSpells(h,extra))if(key!=='spell1769')add(key,spells[key].rank?'focus':group)
  const anthem=activeAnthem(h)
  const attack=dc-10+Number(!!anthem)
  addGiftRows(h,rows,innateDC,mods,attacks,anthem,classDC)
  const sources=addArchetypeRows(h,rows,baseDC,mods,attacks,anthem,focusMax)
  return {wizard,extra,choices,sources,fontMax:fontMax(h),rows,focusMax,focus,font,left,dc,attack,currentAttack:attack-5*Math.min(2,attacks),anthem}
}
export const castReaction=m=>m.id==='cast'&&(m.amp?psiReaction(m.key):spells[m.key].time==='Реакция')
export function canCast(h,d,row,cost,linger=false,amp=false){
  if(!row||row.exhausted||h.dead||h.damage>=d.hp||!d.magic)return false
  const s=spells[row.key]
  if(h.profession==='necromancer'&&[grave.charge,grave.bomb].includes(row.key)&&!h.battle.thralls)return false
  if(h.profession==='animist'&&row.source==='focus'&&h.log.some(x=>x.key===row.key))return false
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
  if(h.profession==='animist'&&s.owner&&s.rank&&casts.some(x=>x.key===key))return
  if(isHex(h,key)&&casts.some(x=>isHex(h,x.key)))return
  if(s.composition&&casts.some(x=>spells[x.key].composition))return
  const bond=a.bond===true,bondRank=a.rank??1
  if(bond&&(!m.bondUsed||bondRank>=10||!m.spent.some((k,i)=>k===key&&m.ranks[i]===bondRank)||casts.some(x=>x.bond)))return
  const font=a.font===true&&key===h.font&&!m.auras&&casts.filter(x=>x.font).length<m.fontUsed
  if(a.font&&!font)return
  const aura=a.aura!==undefined
  if(aura&&(!Number.isInteger(a.aura)||m.auraSpent?.[a.aura]!==key||casts.some(x=>x.aura===a.aura)))return
  const requiresSlot=!gift&&!s.owner&&s.rank&&!bond&&!font&&!spirit&&!aura
  const slot=requiresSlot?correspondingSlot(previousRanks,source.ranks,a.slot):-1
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
  }else if(h.profession==='magus'&&focus&&cost>0&&a.recharged===true)item.recharged=true
  const rank=gift?a.rank??1:item.spirit>=0?m.spiritRanks[item.spirit]:slot>=0?source.ranks[slot]:bond?bondRank:aura?maxRank(h,extra):spellRank(h)
  if(rank>1)item.rank=rank
  if(font)item.font=true
  if(s.composition&&item.focus&&s.rank===0)item.rounds=[3,4].includes(a.rounds)?a.rounds:1
  if(a.die&&Number.isInteger(a.bonus))Object.assign(item,{die:count(a.die,20),bonus:Math.max(-99,Math.min(99,a.bonus)),target:count(a.target,99)})
  if(a.amount!=null)item.amount=count(a.amount,999)
  if(key==='spell1565'&&a.melee===true)item.melee=true
  return item
}
