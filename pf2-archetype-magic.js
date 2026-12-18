// Each source owns its daily slots. Halcyon spells can also be learned by
// eligible classes, whose own copies consume only the chosen class's slots.
import {classes,abilities,flexible,traditionKeys,traditions,spells} from './pf2-play.js'
import {archetypeRules,pathMagic,otherCasting,captivatorSpells,coldSpells} from './pf2-tables.js'
import {apparitions} from './pf2-discipline-data.js'
import {withDragonArcana} from './pf2-dragons.js'
import {futureList} from './pf2-focus.js'
import {traditionLists,fill,spellRank,correspondingSlot} from './pf2-spellcasting.js'

export const hasClassMagic=h=>!!classes[h.profession].magic||h.profession==='champion'
const names=new Map(Object.values(otherCasting).map(rule=>[rule.job,rule.name]))
export const casterName=job=>classes[job]?.name||names.get(job)
const speaker=Object.keys(otherCasting).find(id=>otherCasting[id].job==='halcyon')
export const firstFrost=Object.keys(otherCasting).find(id=>otherCasting[id].job==='gelid')
const attendant=otherCasting[speaker].attendant
export const cascadeFeat=otherCasting[attendant].cascade
export const halcyonPath=abilities[speaker][3],attendantPath=abilities[attendant][3]
const traditionOf=(job,rule,branch,selected)=>classes[job]&&!flexible.includes(job)?classes[job].magic:
  traditions[traditionKeys.indexOf(rule.tradition||branch?.[5]||selected)]

// Use only validated earlier choices. Innate magic, focus spells and cantrips
// alone never qualify as a source of slots.
export function slotSources(h,c,picks,study){
  const result=c.magic?[[h.profession,c.magic]]:[]
  const feats=new Set(Object.values(picks))
  for(const [slot,id] of Object.entries(picks)){
    const job=abilities[id]?.[7]||otherCasting[id]?.job
    const rule=classes[job]?.archetypeCasting||otherCasting[id]
    if(!rule||job==='captivator')continue
    if(job!=='halcyon'&&![rule.basic,rule.expert,rule.master].some(k=>k&&feats.has(k)))continue
    const branch=classes[job]?.paths[0]?.[1].find(([k])=>k===study[slot+'_branch'])
    const tradition=traditionOf(job,rule,branch,study[slot+'_tradition'])
    if(tradition)result.push([job,tradition])
  }
  return result
}
// A dedication that grants only cantrips or a focus pool does not confer
// the spellcasting class feature. Use the actual basic spellcasting feat.
export function castingSources(h,c,picks,study){
  const feats=new Set(Object.values(picks))
  const jobs=new Set([h.profession])
  for(const id of feats){
    const job=abilities[id]?.[7]||otherCasting[id]?.job
    const rule=classes[job]?.archetypeCasting||otherCasting[id]
    if(rule?.basic&&feats.has(rule.basic))jobs.add(job)
  }
  return slotSources(h,c,picks,study).filter(([job])=>jobs.has(job))
}
export function bonusCantrips(h,job){
  return Object.entries(h.picks).filter(([slot,id])=>['gunner','cathartic'].includes(otherCasting[id]?.job)&&h.study[slot+'_source']===job).length
}
export function spellPool(m,job){
  if(job===undefined)return m
  if(typeof job==='string'&&Object.hasOwn(m?.archetypes||{},job))return m.archetypes[job]
}
export function expandedCantrips(h,job){
  if(job===h.profession)return [h.classFeat,h.bonusClass,h.level>=2&&!h.picks.classFeat2&&h.secondFeat,...Object.values(h.picks)].includes('expanded')
  return Object.entries(h.picks).some(([slot,key])=>archetypeRules[key]?.classFeat===job&&h.study[slot+'_class']==='expanded')
}

function profile(h,slot,id,job,alreadyCasts){
  const c=classes[job],rule=c?.archetypeCasting||otherCasting[id===cascadeFeat?speaker:id]
  const feats=Object.values(h.picks)
  // Beast gunner can qualify for individual higher tiers through wizard feats.
  const basic=feats.includes(rule.basic),expert=feats.includes(rule.expert),master=feats.includes(rule.master)
  const prophet=job==='prophet',innate=job==='captivator',hedge=job==='hedge'
  const connected=alreadyCasts&&(prophet||job==='archer'||job==='cathartic')
  const emotion=rule.emotions?.[h.study[slot+'_emotion']]
  const focus=emotion&&feats.includes(rule.focus)?emotion[1]:null
  if(!basic&&!focus&&(job==='summoner'||job==='mantis'||connected))return
  const branch=c?.paths[0]?.[1].find(([k])=>k===h.study[slot+'_branch'])
  const tradition=traditionOf(job,rule,branch,h.study[slot+'_tradition'])
  if(!tradition||job==='psychic'&&!branch)return
  const attribute=job==='attendant'||job==='halcyon'?(tradition===traditions[0]?3:4):
    job==='psychic'||hedge||job==='gunner'?Number(h.study[slot+'_attribute']):job==='magus'?3:rule.attribute??c.keys[0]
  const path=pathMagic[branch?.[0]]
  const spirit=job==='animist'&&branch?apparitions[branch[0]][1]:[]
  const variant=branch?.[2]==='Bloodline: Draconic'?traditions.indexOf(tradition):Number(h.study[slot+'_variant'])
  const additional=job==='animist'?spirit:['psychic','oracle','sorcerer'].includes(job)?
    [...path?.granted||[],...path?.variants?.[variant]||[]]:rule.additional||[]
  const book=['wizard','magus','necromancer','witch','pactbreaker','hedge'].includes(job)
  const spontaneous=!book&&!innate&&!['cleric','druid','animist','mantis'].includes(job)
  const psi=job==='psychic'?path.psi.slice(0,3):[]
  const amp=!!rule.psi&&feats.includes(rule.psi)
  const single=['witch','archer','gunner','attendant','cathartic'].includes(job)
  const bonus=bonusCantrips(h,job)
  const cantrips=(job==='psychic'||connected?0:single?1:2)+bonus+(expandedCantrips(h,job)?2:0)
    +(hedge&&feats.includes(rule.supremacy)?10:0)
  const halcyon=job==='halcyon',cascade=halcyon&&feats.includes(cascadeFeat)
  const ceiling=master?(innate?9:8):expert?6:basic?3:0
  const levels=innate?[4,6,8,10,12,14,16,18,20]:[4,6,8,12,14,16,18,20]
  const top=halcyon?(id===cascadeFeat?0:master?7:expert?5:basic?3:1):Math.min(ceiling,levels.filter(n=>h.level>=n).length)
  const breadth=rule.breadth&&feats.includes(rule.breadth)&&(job!=='animist'||spirit.length)
  const ranks=[],bookRanks=cascade?[1]:[]
  for(let rank=1;rank<=top;rank++){
    if((job==='gunner'||job==='gelid')&&(rank<=3?!basic:rank<=6&&!expert))continue
    const copies=breadth&&rank<=top-(halcyon?1:2)?2:1
    // Exultant Blood Magic doubles slots, not the spells learned per rank.
    ranks.push(...Array(job==='bloodrager'&&master?2:copies).fill(rank))
    // The hedge mage gains three choices per new slot rank, from a lower rank band.
    if(hedge)bookRanks.push(...Array(3).fill(Math.ceil(rank/3)))
    else if(book||spontaneous||innate)bookRanks.push(...Array(book?2:innate?1:copies+Number(halcyon)).fill(rank))
  }
  const future=futureList(h,job)
  const m={job,id,tradition,attribute,proficiency:master?3:expert?2:1,bookCaster:book,spirit,
    ...(future.length&&{future}),
    additional:innate||halcyon||job==='gelid'?additional:withDragonArcana(h,[...additional,...future]),
    spontaneous,psiOptions:psi,amp,cantripCount:cantrips,ranks,bookRanks,
    signatureCount:spontaneous&&!halcyon?Number(basic&&h.level>=6)+Number(expert)+Number(master):0,
    ...(innate&&{innate:true}),...(hedge&&feats.includes(rule.detect)&&{detect:true})}
  if(bonus)m.bonus=bonus
  if(prophet&&!connected)m.prophetGift=true
  if(focus)m.focusSpell=focus
  if(job==='archer'&&!connected||job==='gunner'||job==='bloodrager')m.attackCantrip=true
  if(halcyon){
    m.halcyon=true
    m.cascade=cascade
    m.cantripCount=id===cascadeFeat?1:cantrips+Number(cascade)
  }
  return m
}

const captivator=new Set(captivatorSpells)
const innateRanks=traditionLists('Оккультная').map(list=>list.filter(k=>captivator.has(k)))
const frostRanks=traditionLists('Арканная').map(list=>list.filter(k=>coldSpells.includes(k)))
const halcyonRanks=[]
function halcyonList(cascade){
  const lists=cascade?traditions:['Арканная','Природная']
  return halcyonRanks[Number(cascade)]??=traditionLists(lists[0]).map((_,rank)=>
    [...new Set(lists.flatMap(t=>traditionLists(t)[rank]))].filter(k=>!spells[k].rare).sort((a,b)=>spells[a].name.localeCompare(spells[b].name,'ru')))
}
export function archetypeLists(m){
  if(m.innate)return innateRanks
  if(m.job==='gelid')return frostRanks
  if(m.halcyon)return halcyonList(m.cascade)
  return traditionLists(m.tradition,m.additional)
}
function bookChoices(m,rank){
  const options=archetypeLists(m)
  if(m.innate||m.halcyon)return options[rank]
  if(m.bookCaster&&!['magus','necromancer','hedge'].includes(m.job))return options[rank].filter(k=>!spells[k].rare)
  const candidates=options.slice(1,rank+1).flat()
  return m.bookCaster?candidates.filter(k=>!spells[k].rare):candidates
}
export const apparitionOnly=(m,i)=>!!m.spirit.length&&m.ranks[i]===m.ranks[i-1]
// Halcyon spells are extra known spells, never signature choices. A prepared
// caster can heighten them up to the highest rank learned through this path.
export function sharedSpells(sources,tradition){
  if(tradition!==traditions[0]&&tradition!==traditions[3])return []
  const m=sources?.halcyon
  if(!m)return []
  return m.book.map((key,i)=>({key,rank:m.bookRanks[i]}))
}
export function sharedAt(shared,rank){
  if(!shared?.length||rank>shared.at(-1).rank)return []
  return shared.filter(x=>x.rank<=rank).map(x=>x.key)
}
function preparation(m,i){
  const rank=m.ranks[i]
  if(apparitionOnly(m,i))return m.spirit.slice(1,rank+1)
  const pool=m.bookCaster?[...new Set([...m.book,...m.future||[]])].filter(k=>spells[k].rank<=rank):archetypeLists(m).slice(1,rank+1).flat()
  return m.shared?[...new Set([...pool,...sharedAt(m.shared,rank)])]:pool
}
const availableCantrips=m=>(m.job==='gelid'?traditionLists(m.tradition):archetypeLists(m))[0].filter(k=>!m.psi.includes(k)&&(!m.bookCaster||!spells[k].rare))
export const signatureKey=(m,i)=>m.bookRanks[i]+':'+m.book[i]
function restore(m,old,avoid=[]){
  const ranks=Array.isArray(old.ranks)?old.ranks.slice(0,20):[]
  const known=m.job==='hedge'?m.cantripCount+2:m.bookCaster?Math.max(m.cantripCount,(m.job==='witch'?2:4)+(m.bonus||0)):m.cantripCount
  m.psi=[]
  if(m.psiOptions.length){
    m.psi.push(fill([old.psi?.[0]],m.psiOptions.slice(0,2),1)[0])
    if(m.amp)m.psi.push(fill([old.psi?.[1]],m.psiOptions.filter(k=>!m.psi.includes(k)),1)[0])
  }
  const fixed=m.prophetGift?fill([old.known?.[2]],otherCasting[m.id].bonus,1):m.detect?['detect']:[]
  const available=availableCantrips(m).filter(k=>!fixed.includes(k)&&(m.job!=='prophet'||!spells[k].rare))
  const first=m.attackCantrip?fill([old.known?.[0]],available.filter(k=>spells[k].attack),1):otherCasting[m.id]?.fixed||[]
  const previousKnown=Array.isArray(old.known)?old.known.slice(0,30):[]
  const defaults=avoid.length?available.filter(k=>!avoid.includes(k)):available
  m.known=fill([...first,...previousKnown,...defaults.slice(0,known)],available,known)
  m.known.splice(m.prophetGift?2:known,0,...fixed)
  m.cantrips=m.bookCaster?fill(old.cantrips,m.known,m.cantripCount):m.known
  m.book=[]
  const previous=Array.isArray(old.book)?old.book.slice(0,24):[]
  for(const rank of new Set(m.bookRanks)){
    const list=previous.filter((k,i)=>old.bookRanks?.[i]===rank)
    const options=bookChoices(m,rank).filter(k=>!m.bookCaster||!m.book.includes(k))
    const ordered=options.filter(k=>spells[k].rank===rank).concat(options.filter(k=>spells[k].rank<rank))
    m.book.push(...fill(list,ordered,m.bookRanks.filter(r=>r===rank).length))
  }
  m.prepared=[]
  m.spent=m.ranks.map((rank,i)=>{
    const from=correspondingSlot(m.ranks,ranks,i)
    const prior=from>=0?old.prepared?.[from]:null,used=from>=0?old.spent?.[from]:null
    if(m.innate)return used===m.book[rank-1]?used:''
    if(!m.spontaneous){
      const pool=preparation(m,i)
      m.prepared.push(pool.includes(prior)?prior:pool.find(k=>spells[k].rank===rank)||pool[0])
    }
    const valid=typeof used==='string'&&Object.hasOwn(spells,used)&&spells[used].rank>0&&spells[used].rank<=rank
    return valid&&(archetypeLists(m)[spells[used].rank].includes(used)||sharedAt(m.shared,rank).includes(used))&&(!apparitionOnly(m,i)||m.spirit.includes(used))?used:''
  })
  m.signature=[]
  m.heighten=[]
  const tokens=m.book.map((_,i)=>signatureKey(m,i))
  for(let i=0;i<m.signatureCount;i++){
    const choice=old.signature?.[i],index=tokens.indexOf(choice)
    const valid=index>=0&&!m.signature.includes(choice)
    const value=old.heighten?.[i]
    m.signature.push(valid?choice:'')
    m.heighten.push(valid&&m.ranks.includes(value)&&value>=spells[m.book[index]].rank?value:0)
  }
  return m
}

export function archetypeProfiles(h){
  const sources={}
  const prior={}
  for(const [slot,id] of Object.entries(h.picks)){
    // Picks are normalized in acquisition order. Later slots cannot undo a grant.
    const cascadeOnly=id===cascadeFeat&&!Object.values(h.picks).includes(speaker)
    const job=cascadeOnly?'halcyon':abilities[id]?.[7]||otherCasting[id]?.job
    const alreadyCasts=['archer','prophet','cathartic'].includes(job)&&slotSources(h,classes[h.profession],prior,h.study).length>0
    prior[slot]=id
    if(!job||!classes[job]?.archetypeCasting&&!otherCasting[id]&&!cascadeOnly)continue
    const m=profile(h,slot,id,job,alreadyCasts)
    if(m)sources[job]=m
  }
  return sources
}
// A weapon requirement or a membership correction can suspend a spell list.
// Keep only bounded player choices, never an old source's grants or permissions.
const resumableCasters=Object.entries(otherCasting).filter(([,r])=>['gunner','archer','mantis','attendant','halcyon'].includes(r.job))
function deferredChoices(h){
  if(!h.deferredMagic&&!Object.keys(h.pendingFeats||{}).length)return {}
  const pending=Object.values(h.pendingFeats||{}),active=Object.values(h.picks),saved={},recover={}
  for(const [id,rule] of resumableCasters){
    const job=rule.job
    const blocked=pending.includes(id)||active.includes(id)&&[rule.basic,rule.expert,rule.master,rule.breadth].some(k=>k&&pending.includes(k))
    if(!blocked&&(!h.deferredMagic?.[job]||!active.includes(id)))continue
    const old=h.deferredMagic?.[job]||h.magic?.archetypes?.[job]
    if(!old)continue
    const data={}
    for(const key of ['known','book','ranks','bookRanks','prepared','spent','signature','heighten']){
      if(!Array.isArray(old[key]))continue
      data[key]=old[key].slice(0,24).map(v=>Number.isInteger(v)&&v>=0&&v<=10?v:
        typeof v==='string'&&v.length<=80&&(Object.hasOwn(spells,v)||key==='signature'&&/^\d:/.test(v))?v:'')
    }
    if(traditions.includes(old.tradition))data.tradition=old.tradition
    if([3,5].includes(old.attribute))data.attribute=old.attribute
    recover[job]=data
    if(blocked)saved[job]=data
  }
  if(Object.keys(saved).length)h.deferredMagic=saved
  else delete h.deferredMagic
  return recover
}
function previousChoices(old,saved){
  if(!saved)return old||{}
  if(!old)return saved
  // Preserve edits to restored ranks while the player reconfirms other tiers.
  const result={...saved}
  for(const key of ['known','book','ranks','bookRanks','prepared','spent','signature','heighten']){
    if(!Array.isArray(old[key]))continue
    result[key]=[...old[key].slice(0,24),...(saved[key]||[]).slice(old[key].length)]
  }
  return result
}
export function archetypeMagic(h){
  const sources=archetypeProfiles(h)
  const deferred=deferredChoices(h)
  // Resolve the shared book before the recipient classes, independent of order.
  const prior=job=>previousChoices(h.magic?.archetypes?.[job],deferred[job])
  if(sources.attendant)restore(sources.attendant,prior('attendant'))
  if(sources.halcyon)restore(sources.halcyon,prior('halcyon'),sources.attendant.known)
  for(const m of Object.values(sources)){
    if(m.halcyon||m.job==='attendant')continue
    const shared=classes[m.job]&&sharedSpells(sources,m.tradition)
    if(shared?.length)m.shared=shared
    restore(m,prior(m.job))
  }
  return sources
}

export function lockedSpell(magic,m,field,i){
  if(field!=='book')return false
  if(m.innate)return m.spent.includes(m.book[i])
  if(!m.halcyon)return false
  return [magic,...Object.values(magic.archetypes)].some(source=>
    (source===m||source.shared)&&source.spent.includes(m.book[i]))
}
export function fixedCantrip(m,field,i){
  return field==='known'&&(m.detect&&i===m.known.length-1||i<otherCasting[m.id]?.fixed?.length)
}
export function archetypeChoices(m,field,i,magic){
  if(!m||!Number.isInteger(i)||i<0)return []
  if(field==='prepared')return m.prepared[i]&&!m.spent[i]?preparation(m,i):[]
  if(!['known','cantrips','book','psi'].includes(field)||!m[field]?.[i])return []
  if(fixedCantrip(m,field,i)||lockedSpell(magic,m,field,i))return []
  if(field==='known'&&m.prophetGift&&i<=2){
    const list=i===2?otherCasting[m.id].bonus:availableCantrips(m).filter(k=>!spells[k].rare)
    return list.filter(k=>k===m.known[i]||!m.known.includes(k))
  }
  const options=field==='psi'?m.psiOptions.slice(0,i?3:2):field==='known'?availableCantrips(m):
    field==='cantrips'?m.known:bookChoices(m,m.bookRanks[i])
  return options.filter(k=>(field!=='known'||i!==0||!m.attackCantrip||spells[k].attack)&&
    !m[field].some((v,j)=>i!==j&&v===k&&(field!=='book'||m.bookCaster||m.bookRanks[i]===m.bookRanks[j])))
}

export function addArchetypeRows(h,rows,dc,mods,attacks,anthem,focusMax){
  const sources={}
  for(const [job,m] of Object.entries(h.magic.archetypes||{})){
    const attack=dc+mods[m.attribute]-10+Number(!!anthem)
    sources[job]={attack,dc:dc+mods[m.attribute],currentAttack:attack-5*Math.min(2,attacks)}
    function add(key,source,rank=spellRank(h),slot=-1){
      const row={key,source,rank,slot,archetype:job,exhausted:source==='prepared'?!!m.spent[slot]:source==='slot'&&slot<0}
      rows.push(row)
      return row
    }
    for(const k of m.psi)add(k,'psi')
    if(m.focusSpell)add(m.focusSpell,'focus').exhausted=h.magic.focusUsed>=focusMax
    for(const k of m.cantrips)add(k,'cantrip')
    m.prepared.forEach((key,i)=>add(m.spent[i]||key,'prepared',m.ranks[i],i))
    if(m.ranks.length&&(m.spontaneous||m.innate))m.book.forEach((key,i)=>{
      const field=m.signature.indexOf(signatureKey(m,i))
      const rank=m.heighten[field]||m.bookRanks[i]
      const row=add(key,'slot',rank,m.ranks.findIndex((r,j)=>r===rank&&!m.spent[j]))
      if(field>=0)Object.assign(row,{levels:[...new Set(m.ranks.filter(n=>n>=spells[key].rank))],field})
    })
    if(m.spontaneous&&m.shared)for(const {key,rank} of m.shared){
      if(!m.ranks.includes(rank)||m.book.some((k,i)=>k===key&&m.bookRanks[i]===rank))continue
      add(key,'slot',rank,m.ranks.findIndex((r,i)=>r===rank&&!m.spent[i])).halcyon=true
    }
  }
  return sources
}
