import {abilities,backgrounds,spells,traditionKeys,traditions} from './pf2-play.js'
import {innateRules,dragons,featRules,benedictionSpells} from './pf2-tables.js'
import {benefactor,mightyShape,dragonFocus} from './pf2-dragons.js'
import {timeTraining} from './pf2-focus.js'
import {spellRank,traditionLists} from './pf2-spellcasting.js'
import {feyForm,lineageChoices} from './pf2-lineage.js'

// A grant belongs to its source, even if another source grants the same spell.
// The array order on the sheet can change when a feat is added or removed.
const rules=new Map()
for(const [ref,list] of Object.entries(innateRules))list.forEach((rule,i)=>{
  const id=ref+'#'+i
  rules.set(id,{...rule,id,ref})
})
// A repeatable blessing belongs to its feat slot. Losing the middle feat
// must not move either of the two remaining spells or their expenditure.
export const benediction='db/lIpfj1JeFFS7Zn6D'
for(const level of [12,14,16,18,20])for(const field of ['classFeat','archetypeFeat']){
  const slot=field+level,id=benediction+'#'+slot
  rules.set(id,{...rules.get(benediction+'#0'),id,slot,level})
}
const blessings=h=>Object.keys(h.picks).filter(slot=>h.picks[slot]===benediction&&
  h.qualifications?.grantor&&h.qualifications.benediction>0&&h.qualifications.benediction<=rules.get(benediction+'#'+slot)?.level)
export const blessingProficiency=h=>Math.min(2,blessings(h).length)
export const grantorLocked=h=>previousGifts(h).some(g=>{
  const slot=rules.get(g?.id)?.slot
  return slot&&g.key&&[h.picks[slot],h.pendingFeats[slot],h.laterCasting?.[slot]].includes(benediction)
})
export const giftRule=gift=>rules.get(gift.id)
export const giftName=key=>traditions[traditionKeys.indexOf(key)]
export const giftLocked=(h,gift)=>gift.used>0||!!(gift.key&&giftRule(gift).benediction)||h.log.some(x=>x.innate===gift.id)
export const giftFor=(h,id)=>h.magic?.gifts?.find(g=>g.id===id)
export const fixedGift=rule=>rule.spells?.length===1||rule.split===1||!!rule.planes
export function giftOption(rule,key){
  const i=rule.spells?.indexOf(key)??-1
  if(i<0)return ''
  if(rule.die)return 'к'+rule.die+' · '+(i+1)
  return rule.towns?.[Math.floor(i/2)]||rule.planes?.[i]||''
}
export function giftNote(gift){
  const rule=giftRule(gift)
  if(rule.benediction)return gift.key?'При нарушении анафемы дар недоступен до искупления.':'Выбор заклинания и дарующего божества постоянный.'
  if(rule.towns||rule.planes||rule.die)return giftOption(rule,gift.key)
  if(rule.sign)return rule.sign+(gift.uses?' · В период знака ещё одно применение без расхода.':'')
  if(rule.base)return (rule.lower?'До '+rule.rank+'-го ранга':'1-й ранг')+' · Сотворение на базовом ранге.'
  return gift.enhanced&&rule.enhancedNote||rule.note
}
export const validGiftRank=(gift,rank)=>gift.ranks?gift.ranks.includes(rank):gift.rank===rank
export function lineageLocked(h,field){
  if(field.endsWith('_disciple')&&h.study[field]&&h.magic?.focusUsed){
    const focus=dragonFocus(h)
    if(h.log.some(item=>item.focus&&focus.includes(item.key)))return true
  }
  return !!h.magic?.gifts?.some(g=>{
    if(!giftLocked(h,g))return false
    const rule=giftRule(g)
    if(field==='originLore')return !!rule.planes
    if(field==='otherBlessing')return rule.ref==='origin/blessed'
    if(field==='familyPatron')return !!rule.patron
    if(field==='starSign')return !!rule.sign
    if(field==='magiphage')return abilities[rule.ref]?.[3]?.includes('surki')
    if(field.endsWith('_fey'))return !!rule.fey
    if(field==='dragon')return rule.dragon==='exemplar'||rule.dragon==='kobold'||h.heritage==='h334'&&rule.dragon==='acolyte'
    if(field.endsWith('_benefactor'))return rule.dragon==='acolyte'
    if(field.endsWith('_disciple'))return rule.rank==='disciple'
    if(field.endsWith('_augment'))return rule.ref===h.study[field]||h.study[field]==='feat3103'&&h.study[field.replace(/_augment$/,'_extra_augment')]===rule.ref
    if(field.endsWith('_evolve'))return rule.evolution&&rule.evolution===h.study[field]
    return field.endsWith('_adapt')&&h.study[field]==='h310'&&rule.evolution==='wings'
  })
}
// A change of lineage tradition must not replace a spent spell from a linked feat.
export function traditionLocked(h,gift){
  if(giftLocked(h,gift))return true
  const ref=giftRule(gift).ref
  return h.magic.gifts.some(g=>{
    const rule=giftRule(g)
    if(ref==='h249'&&abilities[rule.ref]?.[3]?.includes('gnome')||
      (ref==='h292'||ref==='feat5330')&&rule.split||
      ref==='feat5632'&&['feat5646','feat5649'].includes(rule.ref))return giftLocked(h,g)
    return false
  })
}

export function giftTraditions(h,rule,gifts=h.magic.gifts){
  if(rule.sourceTradition){
    const tradition=timeTraining(h)?.tradition
    return rule.traditions.includes(tradition)?[tradition]:[]
  }
  if(rule.dragon){
    const type=rule.dragon==='acolyte'?benefactor(h):h.dragon
    const tradition=dragons[type]?.tradition
    return tradition?[tradition]:[]
  }
  const tags=abilities[rule.ref]?.[3]
  if(tags?.includes('surki'))return h.magiphage?[h.magiphage]:[]
  const tradition=ref=>gifts.find(g=>giftRule(g).ref===ref)?.tradition
  if(rule.split){
    const speaker=tradition('h292')||(rule.ref!=='feat5330'&&tradition('feat5330'))
    return speaker?[speaker]:rule.ref==='feat5330'?rule.traditions:[]
  }
  if(rule.ref==='feat4417'){
    const previous=gifts.filter(g=>{
      const {ref}=giftRule(g)
      return ref!==rule.ref&&abilities[ref]?.[3]?.includes('elf')
    })
    return [...new Set(previous.map(g=>g.tradition))]
  }
  if(rule.ref==='feat4432')return rule.traditions.filter(t=>t===tradition('h249'))
  if(tags?.includes('gnome')&&h.heritage==='h249'&&rule.traditions[0]==='primal')
    return [tradition('h249')]
  if(tags?.includes('sprite')&&h.heritage==='h380')return ['divine']
  if(tags?.includes('lizardfolk')&&h.heritage==='h378')return ['divine']
  if(['feat5646','feat5649'].includes(rule.ref))return rule.traditions.filter(t=>t===tradition('feat5632'))
  if(tags?.includes('yaoguai')&&['h413','h414'].includes(h.heritage))return [h.heritage==='h413'?'divine':'primal']
  if(tags?.includes('tengu')&&h.heritage==='h356')return ['primal','divine']
  return rule.traditions
}

function choices(h,rule,tradition,gifts){
  if(rule.dragon==='kobold')return dragons[h.dragon].spells[rule.rank-1]
  if(rule.planes)return rule.spells.filter(k=>giftOption(rule,k)===h.originLore)
  if(rule.split)return tradition==='divine'?rule.spells.slice(0,rule.split):rule.spells.slice(rule.split)
  let keys=rule.spells
  if(rule.benediction)keys=[...keys,...benedictionSpells[h.qualifications.grantor]||[]]
  if(!keys){
    // A heritage can change the casting tradition without changing the list learned from.
    const list=rule.traditions.includes(tradition)?tradition:rule.traditions[0]
    const ranks=traditionLists(giftName(list))
    keys=rule.lower?ranks.slice(1,rule.rank+1).flat():ranks[rule.rank]
    keys=keys.filter(k=>(!rule.common||!spells[k].rare)&&(!rule.harmless||!spells[k].dice&&!spells[k].save&&!spells[k].attack))
  }
  if(!rule.distinct)return keys
  const taken=gifts.filter(g=>g.id!==rule.id&&giftRule(g).ref===rule.ref).map(g=>g.key)
  return keys.filter(k=>!taken.includes(k))
}

export function giftChoices(h,i){
  const gift=Number.isInteger(i)&&h.magic?.gifts?.[i]
  if(!gift||giftLocked(h,gift))return []
  const rule=giftRule(gift)
  return fixedGift(rule)?[]:choices(h,rule,gift.tradition,h.magic.gifts)
}

// Only an empty pair can be rolled. The same result twice is two separate uses.
export function dailyDice(h){
  const pair=h.magic?.gifts?.filter(g=>giftRule(g).die)
  return pair?.length===2&&pair.every(g=>!g.key&&!giftLocked(h,g))?pair:null
}
export function rollDailyGifts(h,roll){
  const pair=dailyDice(h)
  if(!pair)return false
  const rolls=pair.map(g=>roll(giftRule(g).die))
  if(rolls.some((n,i)=>!Number.isInteger(n)||n<1||n>giftRule(pair[i]).die))return false
  pair.forEach((g,i)=>{g.key=giftRule(g).spells[rolls[i]-1]})
  return true
}

export function giftRank(h,rule,key,arcana){
  if(rule.benediction&&blessings(h).length===3)return 7
  if(rule.base&&key)return spells[key].rank
  if(rule.finalUpgrade&&h.level>=rule.finalUpgrade[0])return rule.finalUpgrade[1]
  if(rule.upgrade&&h.level>=rule.upgrade[0])return rule.upgrade[1]
  switch(rule.rank){
    case 'disciple':return h.level>=18?9:h.level>=16?8:7
    case 'shadow':return spellRank(h)-1
    case 'arcana':return arcana>=3?arcana:1
    case 'auto':return spellRank(h)
    case 'everyTwo':return Math.max(1,spellRank(h)-2)
    case 'everyThree':return Math.max(1,2+Math.floor((h.level-7)/3))
    default:return rule.rank||spells[key]?.rank||spellRank(h)
  }
}

export function normalizeGifts(h,learned,advanced,awards){
  const active=innateGifts(h,[...learned.lines.map(x=>x[2]),...Object.values(h.picks),...advanced.lines.map(x=>x[2]),...awards],advanced.ranks)
  // Keep the spell and its spent uses while a lineage or origin is disputed.
  const pending=Object.values(h.pendingFeats)
  if(pending.length||h.laterCasting||h.deferredGifts||previousGifts(h).some(g=>g?.used||rules.get(g?.id)?.benediction)){
    const saved=[]
    for(const gift of previousGifts(h)){
      const rule=rules.get(gift?.id)
      if(!rule||active.some(a=>a.id===gift.id)||saved.some(a=>a.id===gift.id))continue
      if(rule.benediction&&rule.slot){
        const {id,key,grantor}=gift
        if(!key||grantor!==h.qualifications.grantor||!grantor||!choices(h,rule,'divine',active).includes(key))continue
        if(![h.picks[rule.slot],h.pendingFeats[rule.slot],h.laterCasting?.[rule.slot]].includes(benediction)&&gift.used!==1)continue
        saved.push({id,key,grantor,used:Number(gift.used===1)})
        continue
      }
      if(rule.benediction||typeof gift.key!=='string'||!Object.hasOwn(spells,gift.key)||rule.spells&&!rule.spells.includes(gift.key))continue
      const used=Number.isInteger(gift.used)?Math.max(0,Math.min(Math.max(rule.uses,rule.enhancedUses||0,rule.doubleHeritage?2:0),gift.used)):0
      if(pending.includes(rule.ref)&&(featRules[rule.ref]?.profile||['feat4558','feat4561','feat4562','feat4563'].includes(rule.ref))){
        saved.push({id:gift.id,key:gift.key,used})
      }else if(used){
        // Removing and re-adding a feat is not a daily preparation. Preserve
        // its balance without making it count as an active grant.
        const record={id:gift.id,key:gift.key,used,spentOnly:true}
        if(traditionKeys.includes(gift.tradition))record.tradition=gift.tradition
        if(rule.intelligence&&gift.attribute===3)record.attribute=3
        if(gift.rank&&Number.isInteger(gift.rank)&&gift.rank>0&&gift.rank<=10)record.rank=gift.rank
        saved.push(record)
      }
    }
    if(saved.length){h.deferredGifts=saved.slice(0,128);return active}
  }
  delete h.deferredGifts
  return active
}
function previousGifts(h){
  const old=Array.isArray(h.magic?.gifts)?h.magic.gifts.slice(0,128):[]
  return Array.isArray(h.deferredGifts)?old.concat(h.deferredGifts.slice(0,128)):old
}
export function innateGifts(h,feats,ranksAtLevel){
  const origin=backgrounds[h.background].ref||'origin/'+h.background
  const refs=new Set([h.heritage,h.elfHeritage,origin,h.ancestryFeat,h.bonusGeneral,...feats])
  if(h.heritage==='versatile')refs.add(h.general)
  if(h.otherBlessing)refs.delete('origin/blessed')
  // Fey Cantrips upgrades Kirakor's sound-only Figment. Fadrim lineages replace Light.
  if(refs.has('feat9640'))refs.delete('h478')
  for(const ref of refs){
    const rule=innateRules[ref]?.[0]
    if(rule?.replaces)refs.delete(rule.replaces)
  }
  const old=previousGifts(h)
  const enhanced=lineageChoices(h.study,'augment')
  const evolutions=lineageChoices(h.study,'evolve')
  const form=feyForm(h.study)
  const gifts=[]
  for(const ref of refs){
    if(!Object.hasOwn(innateRules,ref))continue
    const copies=ref===benediction?blessings(h):innateRules[ref].keys()
    for(const i of copies){
      const id=ref+'#'+i,rule=rules.get(id)
      if(rule.level>h.level||rule.requires&&rule.requires!==h.heritage)continue
      if(rule.fey&&rule.fey!==form?.id)continue
      if(rule.sign&&rule.spells[0]!==h.starSign||rule.patron&&rule.patron!==h.familyPatron)continue
      const improved=enhanced.includes(ref)
      if(rule.onlyEnhanced&&!improved||rule.evolution&&!evolutions.includes(rule.evolution))continue
      const previous=old.find(g=>g?.id===id&&(!rule.benediction||g.grantor===h.qualifications.grantor))
      const allowed=giftTraditions(h,rule,gifts)
      if(!allowed.length)continue
      const tradition=allowed.includes(previous?.tradition)?previous.tradition:allowed[0]
      const keys=choices(h,rule,tradition,gifts)
      const key=keys.includes(previous?.key)?previous.key:keys.length===1?keys[0]:''
      const attribute=rule.intelligence&&previous?.attribute===3?3:5
      const ranks=improved&&rule.enhancedRanks||(!rule.ranksAt||h.level>=rule.ranksAt)&&rule.ranks
      const rank=ranks?(ranks.includes(previous?.rank)?previous.rank:ranks[0]):giftRank(h,rule,key,ranksAtLevel['Мистицизм'])
      const paragon=ref==='feat8073'&&refs.has('feat8074')
      const uses=paragon||rule.doubleHeritage===h.heritage?2:improved&&rule.enhancedUses||rule.uses
      const used=key&&Number.isInteger(previous?.used)?Math.max(0,Math.min(previous.used,uses)):0
      const gift={id,key,tradition,attribute,rank,uses,used}
      if(rule.benediction)gift.grantor=h.qualifications.grantor
      if(rule.rank==='disciple'&&refs.has(mightyShape))gift.period='hour'
      if(improved)gift.enhanced=true
      if(ranks?.length>1)gift.ranks=[...ranks]
      gifts.push(gift)
    }
  }
  return gifts
}

export function addGiftRows(h,rows,baseDC,mods,attacks,anthem,classDC){
  let bestDC=0
  for(const gift of h.magic.gifts||[]){
    const spellDC=baseDC(gift.tradition)+mods[gift.attribute],attack=spellDC-10+Number(!!anthem)
    bestDC=Math.max(bestDC,spellDC)
    if(!gift.key)continue
    const dc=giftRule(gift).higherDC?Math.max(classDC,spellDC):spellDC
    rows.push({key:gift.key,source:'innate',innate:gift.id,slot:-1,rank:gift.rank,
      exhausted:gift.uses>0&&gift.used>=gift.uses,dc,attack,currentAttack:attack-5*Math.min(2,attacks)})
  }
  return bestDC
}
