import {deities,domains,causeTraits,sanctifiers,weapons,divineWeapons,philosophies} from './pf2-tables.js'

// Old clerics already had Sarenrae, the healing font and the Sun domain.
const sarenrae='db/BNycwu3I21dTh4D9'
export const divineFeats={
  simplicity:'db/DfLkIIg2reyYW3a8',
  champion:'db/FXKIALDXAzEBfj5A',championAdvanced:'db/JHJBmiyILzWdFRJO',
  alternate:'db/vQ4DNfpktmaqdgdM',advanced:'db/uR44wELN9OlU68cL',
  versatile:'db/yZ7EcM9CLddZz8Hl',harm:'db/1W0a6YCyoYv8dm4e'
}
const mortality='db/4I1aVKED08cwcC4H'
const godless=[mortality,'db/JDbrj8aKkLzdn8BU']
export const simpleFavored=w=>w?.category==='simple'||w?.category==='unarmed'
export const soulPatron=d=>d?.en==='Pharasma'||d?.usher
export function favoredOptions(d){
  return (d?.weapons||(d?.weapon?[d.weapon]:[])).map(ref=>weapons[ref]||divineWeapons[ref])
}
export function favoredWeapon(h){
  const d=deities[h.deity]
  const ref=d?.weapon||(d?.weapons?.includes(h.favoredWeapon)?h.favoredWeapon:'')
  return weapons[ref]||divineWeapons[ref]
}
const alignment={good:'Доброе',neutral:'Нейтральное',evil:'Злое'}
const yesNo={yes:'Да',no:'Нет'}
export const faithLabels={
  philosophy:'Философия',favoredWeapon:'Любимое оружие божества',
  legacyAlignment:'Мировоззрение героя',deityAlignment:'Мировоззрение божества',
  legacyPatron:'Добрый покровитель класса',legacySchool:'Школа некромантии'
}
export function faithChoices(h,field){
  switch(field){
    case 'philosophy':return h.deity?Object.fromEntries(Object.entries(philosophies).filter(([id])=>!godless.includes(id))):philosophies
    case 'favoredWeapon':return deities[h.deity]?.weapons?Object.fromEntries(favoredOptions(deities[h.deity]).map(w=>[w.ref,w.name])):{}
    case 'legacyAlignment':return alignment
    case 'deityAlignment':return h.deity?alignment:{}
    case 'legacyPatron':return ['witch','sorcerer'].includes(h.profession)?yesNo:{}
    case 'legacySchool':return h.profession==='wizard'?yesNo:{}
  }
}
export function legacyFaithStatus(h,c,key){
  const check=(value,ok,label)=>!value?{unknown:label}:ok?{}:{reason:label}
  switch(key){
    case 'good':return check(h.legacyAlignment,h.legacyAlignment==='good','Нужно доброе мировоззрение героя')
    case 'evil':return check(h.legacyAlignment,h.legacyAlignment==='evil','Нужно злое мировоззрение героя')
    case 'nonEvil':return check(h.legacyAlignment,h.legacyAlignment!=='evil','Нужно незлое мировоззрение героя')
    case 'goodDeity':return h.deity?check(h.deityAlignment,h.deityAlignment==='good','Нужно доброе божество'):{reason:'Выберите доброе божество в разделе «Личность»'}
    case 'goodPatron':{
      if(h.deityAlignment==='good'||h.legacyPatron==='yes')return {}
      const known=(!h.deity||h.deityAlignment)&&(!faithChoices(h,'legacyPatron').yes||h.legacyPatron)
      return check(known,false,'Нужно доброе божество или добрый покровитель класса')
    }
    case 'necromancy':
      if(h.profession==='wizard')return check(h.legacySchool,h.legacySchool==='yes','Нужна прежняя школа некромантии')
      if(h.profession==='cleric'&&h.font==='harm'||h.profession==='oracle'&&c.primary==='Bones')return {}
      return {reason:'Нужен жрец с ранящим источником, оракул с тайной костей или волшебник прежней школы некромантии'}
  }
  return {}
}
export function normalizeFaith(h){
  if(typeof h.deity!=='string'||!Object.hasOwn(deities,h.deity)){
    h.deity=h.profession==='cleric'?sarenrae:''
    h.deityAlignment=h.favoredWeapon=''
  }
  for(const field of Object.keys(faithLabels)){
    if(typeof h[field]!=='string'||!h[field]||!Object.hasOwn(faithChoices(h,field),h[field]))h[field]=''
  }
  const fonts=deities[h.deity]?.fonts||[]
  if(!deities[h.deity]?.sanctify?.what.includes(h.sanctification))h.sanctification=''
  h.font=h.profession==='cleric'&&h.paths['cleric-doctrine']!=='db/49CkgA3kj7Im6gZ5'?
    (fonts.includes(h.font)?h.font:fonts[0]):''
}
export function faithLocked(h){
  const m=h.magic
  if(h.profession!=='cleric'&&h.profession!=='champion'&&!sanctifiers[h.ancestryFeat]&&!Object.values(h.picks).some(k=>sanctifiers[k]))return false
  return !!(h.log.length||m?.fontUsed||m?.focusUsed||m?.auraSpent?.some(Boolean)||m?.archetypes?.mantis?.spent.some(Boolean)||
    deities[h.deity]?.grants.some(([k])=>m?.spent?.includes(k)))
}
export const sanctityNames={holy:'Святое',unholy:'Нечестивое'}
// Worship alone grants no trait. A class, dedication or specific grant is required.
// Only the choices already validated at this level may contribute.
export function sanctity(h,picks=h.picks,study=h.study){
  let eligible=h.profession==='cleric'||h.profession==='champion'
  let cause=h.paths['champion-cause'],fixed=sanctifiers[h.ancestryFeat]||''
  for(const [slot,k] of Object.entries(picks)){
    const source=sanctifiers[k]
    if(source==='deity')eligible=true
    else if(source)fixed=source
    if(k==='db/0YjetnLVIUz9zQt5')cause=study[slot+'_branch']
  }
  const rule=eligible&&deities[h.deity]?.sanctify
  const options=rule?.what||[]
  const required=causeTraits[cause]
  const automatic=fixed||(rule?.modal==='must'?options[0]:options.includes(required)?required:'')
  const trait=automatic||(options.includes(h.sanctification)?h.sanctification:'')
  const conflict=required&&trait!==required?'Для призвания нужно '+sanctityNames[required].toLowerCase()+
    ' освящение. '+(h.deity?'Проверьте божество и призвание.':'Выберите божество.'):''
  return {trait,options,automatic,conflict,eligible}
}
export function sanctityRequirement(trait,key){
  if(key==='any')return trait?'':'Нужно святое или нечестивое освящение'
  if(key==='none')return trait?'Нужно отсутствие освящения':''
  if(key==='notHoly')return trait==='holy'?'Недоступно при святом освящении':''
  if(key==='notUnholy')return trait==='unholy'?'Недоступно при нечестивом освящении':''
  return trait===key?'':'Нужно '+sanctityNames[key].toLowerCase()+' освящение'
}
export function deityRequirement(h,key,ids){
  const patron=deities[h.deity]
  if(key==='none')return patron?'Нельзя иметь божество-покровителя':''
  if(key==='except')return h.deity===ids?'Нельзя поклоняться божеству «'+patron.name+'»':''
  if(key==='named')return ids.includes(h.deity)?'':'Божество · '+ids.map(k=>deities[k].name).join(' или ')
  if(key==='belief')return patron||h.philosophy?'':'Выберите божество или философию в разделе «Личность»'
  if(key==='mortality')return h.philosophy===mortality&&!patron?'':'Нужна философия «Законы смертности» без божества-покровителя'
  if(!patron)return 'Выберите божество в разделе «Личность»'
  if(key==='any'||key==='religion')return ''
  if(key==='fiend')return patron.fiend?'':'Нужен покровитель-бес из списка божеств'
  if(key==='usher')return soulPatron(patron)?'':'Нужна Фаразма или проводник психопомпов'
  if(key==='sanctify')return patron.sanctify?'':'Нужно божество, допускающее святое или нечестивое освящение'
  if(key==='heal'||key==='harm')return patron.fonts.includes(key)?'':'Божество должно давать '+(key==='heal'?'исцеляющий':'ранящий')+' источник'
  return 'Проверьте требование к божеству'
}
export function fontRequirement(h,key){
  if(!h.font)return 'Нужен божественный источник исцеления или нанесения ран'
  if(key==='both')return deities[h.deity].fonts.length===2?'':'Божество должно разрешать оба источника'
  if(key==='any'||key===h.font)return ''
  return key==='heal'?'Нужен исцеляющий источник':'Нужен ранящий источник'
}
function distinct(saved,options,count){
  const valid=Array.isArray(saved)?saved.slice(0,8).filter(k=>options.includes(k)):[]
  return [...new Set([...valid,...options])].slice(0,count)
}
export function normalizeDomains(h,feats){
  const deity=deities[h.deity],cleric=h.profession==='cleric'
  const active=deity&&(cleric||h.profession==='champion')
  const count=id=>active?feats.filter(k=>k===id).length:0
  const primary=deity?.primary||[]
  const defaults=h.deity===sarenrae?['sun',...primary]:primary
  h.domains=distinct(h.domains,defaults,count(cleric?'domain':divineFeats.champion))
  h.alternateDomain=count(divineFeats.alternate)?distinct([h.alternateDomain],deity.alternate,1)[0]||'':''
  h.advancedDomains=distinct(h.advancedDomains,learnedDomains(h),count(cleric?divineFeats.advanced:divineFeats.championAdvanced))
}
export const learnedDomains=h=>h.alternateDomain?[...h.domains,h.alternateDomain]:h.domains
export function domainSpells(h){
  return [...learnedDomains(h).map(k=>domains[k][1]),...h.advancedDomains.map(k=>domains[k][2])]
}
export function domainLimit(h,k,earlier){
  const deity=deities[h.deity]
  if(!deity||h.profession!=='cleric')return
  if(k==='domain')return deity.primary.length
  if(k===divineFeats.advanced)return earlier.filter(f=>f==='domain'||f===divineFeats.alternate).length
}
