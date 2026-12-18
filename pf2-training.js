import {abilities,backgrounds,byKind,classInfo,loreKey,selectedGrants} from './pf2-play.js'
import {requirementsAt} from './pf2-advance.js'
import {featRules} from './pf2-tables.js'
import {variantStatus} from './pf2-qualifications.js'
import {skills,talents,terrain} from './pf2-data.js'
export {loreChoice} from './pf2-play.js'

const byName=new Map(Object.values(talents).map(t=>[t.name,t]))
const skillFeats=[...byName.values()].filter(t=>!t.general&&t.level<=2).sort((a,b)=>a.name.localeCompare(b.name,'ru'))
const needsCheck=new Set(skillFeats.filter(t=>featRules[t.key]?.groups?.some(group=>group.some(([kind])=>kind==='namedLore'||kind==='deity'))).map(t=>t.key))
// Preserve the two original defaults. Adopted Ancestry needs a second ancestry selection.
const firstLevel=[talents[5150],talents[5227],...Object.values(talents).filter(t=>t.general&&t.level===1&&![5115,5150,5227].includes(t.id))]
// Early slots store skill feat names. Append compendium options after the
// original choices so a new book never changes an existing default.
const extraSkills=[]
for(const key of [...byKind.Навык,...byKind.Общая]){
  const [name,level,kind,,,uncommon]=abilities[key]
  if(!key.startsWith('db/')||level>(kind==='Общая'?1:2))continue
  const feat={key,name,level,uncommon,text:''}
  if(kind==='Общая')firstLevel.push(feat)
  else{
    byName.set(name,feat)
    extraSkills.push(feat)
  }
}
const choose=(value,options)=>options.includes(value)?value:options[0]||''
const craft=['Искусство','Кузнечное дело','Изготовление книг','Стеклодувное дело','Кожевенное дело','Керамика','Кораблестроение','Каменное дело','Портняжное дело','Плетение','Работа по дереву','Алхимия']
const assurance=skill=>talents[5121].name+' · '+skill
const meetsStat=(t,mods)=>!t.stat||mods[t.stat[0]]>=t.stat[1]
export const talentOf=name=>byName.get(name.split(' · ')[0])
export function talentLine(name,focus=''){
  const t=talentOf(name)
  return [name+(focus?' · '+focus:''),t.text,t.key]
}

export const originLoreFields=['originLore','originLore2','originLore3','originLore4']
function originLores(h,b){
  const names=originLoreFields.slice(0,b.loreCount||1).map((field,i)=>
    h[field].trim()||(b.custom&&b.loreCount?b.custom+' '+(i+1):b.custom))
  return [...names,...(b.extraLore||[])].filter(Boolean)
}
function terrainOptions(b,feats){
  if(b.terrains&&feats.includes(5223))return b.terrains
  if(b.chooseTerrain&&feats.includes(5223))return terrain
  if(b.ref&&feats.includes(5224))return b.cover||focusOptions(talents[5224])
  return []
}
export function normalizeOrigin(h,b,heritage){
  h.originSkill=choose(h.originSkill,b.choice||[])
  h.originFeat=choose(h.originFeat,b.featOptions?.map(([key])=>key)||[])
  h.waterOnly=!!b.aquaticChoice&&h.waterOnly===true
  // Older saves also use the granted Lore's display name as a skill key.
  if(b.legacyLore&&h.originLore===b.legacyLore){
    const old=loreKey(b.legacyLore),current=loreKey(b.lore[0])
    const rename=value=>value===old?current:value
    h.expert=rename(h.expert)
    h.trained=h.trained.map(rename)
    for(const slot of ['skillFeat','secondSkill']){
      if(h[slot]===assurance(old))h[slot]=assurance(current)
    }
    for(const field of ['increases','study']){
      h[field]=Object.fromEntries(Object.entries(h[field]).map(([slot,value])=>[slot,rename(value)]))
    }
  }
  const available=[...(b.lore||[])]
  for(const [i,field] of originLoreFields.entries()){
    if(i>=(b.loreCount||1))h[field]=''
    else if(b.custom)h[field]=typeof h[field]==='string'?h[field].slice(0,70):''
    else if(b.skillLore)h[field]=b.skillLore[h.originSkill]
    else{
      h[field]=choose(h[field],available)
      if(h[field])available.splice(available.indexOf(h[field]),1)
    }
  }
  const {feats}=selectedGrants(h,b)
  h.originTerrain=choose(h.originTerrain,terrainOptions(b,feats))
  h.craft=choose(h.craft,feats.includes(5216)||heritage.feat===talents[5216].name?b.crafts||craft:[])
}
export function originInfo(h){
  const b=backgrounds[h.background]
  const lores=originLores(h,b),lore=lores[0]||''
  const trained=[...b.trained,...(h.originSkill?[h.originSkill]:[])]
  const {feats,extra=[]}=selectedGrants(h,b)
  const ids=b.id===432?[feats[b.choice.indexOf(h.originSkill)]]:feats
  const lines=ids.map(id=>{
    if(id===5121)return talentLine(assurance(b.id===451||b.assuranceLore||!trained.length?loreKey(lore||'На выбор'):trained[0]))
    const focus=id===5216?h.craft:id===5223?b.terrainByLore?.[lore]||b.terrain||h.originTerrain||'Подземелья':
      id===5224?h.originTerrain:id===5235?b.performance:id===5114?lore:''
    return talentLine(talents[id].name,focus)
  })
  return {...b,trained,lore,lores,feats:ids,extra,lines:[...lines,...extra],craft:b.crafts||craft,terrains:terrainOptions(b,ids)}
}

export function generalOptions(h,mods,heritage){
  const available={}
  for(const t of firstLevel){
    if(!meetsStat(t,mods))continue
    if(variantStatus(h,featRules[t.key]?.qualification)?.reason)continue
    if(t.id===5140&&(heritage.diehard||h.ancestryFeat==='feat4543'||h.background==='returned'||h.profession==='fighter'&&h.classArchetype))continue
    if(t.id===5227&&heritage.tough||backgrounds[h.background].feats.includes(t.id))continue
    if([5120,5212].includes(t.id)&&h.profession==='fighter'&&!h.classArchetype)continue
    available[t.key]=[t.name,t.text,t.key]
  }
  return available
}

export function grantedLore(h,heritage){
  const lores=[...originLores(h,backgrounds[h.background]),h.folkLore,...(heritage.lore||[])]
  if(h.ancestryFeat==='obsession')lores.push(h.lore.trim()||'Увлечение')
  if(heritage.loreCount)lores.push(h.loreOne.trim()||'Родословная 1')
  if(heritage.loreCount===2)lores.push(h.loreTwo.trim()||'Родословная 2')
  return [...new Set(lores.filter(Boolean).map(loreKey))]
}
function focusOptions(t,known){
  switch(t.id){
    case 5214:return Object.keys(skills).filter(s=>!known.includes(s))
    case 5216:return craft
    case 5223:return terrain
    case 5224:return ['Обломки','Снег','Подлесок']
    case 5235:return ['Актёрская игра','Комедия','Танец','Клавишные','Ораторское искусство','Ударные','Пение','Струнные','Духовые']
    default:return []
  }
}
function choices(known,taken,mods,level,expert,check){
  const trained=new Set(known)
  const ranks=new Set(expert?[expert]:[])
  for(const set of [trained,ranks])if([...set].some(k=>k.startsWith('Знание · ')))set.add('Знание')
  const result=[]
  for(const t of skillFeats){
    if(t.level>level||!meetsStat(t,mods))continue
    if(t.id===5121)continue
    if(taken.has(t.name)&&![5114,5181,5214,5223,5224].includes(t.id))continue
    if(needsCheck.has(t.key)){
      if(check(t.key))continue
    }else if(t.skills&&!t.skills.some(k=>(t.rank===2?ranks:trained).has(k)))continue
    if(t.id===5122){
      if(!taken.has(assurance(expert)))continue
    }else if(t.requires&&!t.requires.some(i=>taken.has(talents[i].name)))continue
    if(t.id===5214&&!focusOptions(t,known).length)continue
    result.push(t.name)
  }
  for(const k of known)if(!taken.has(assurance(k)))result.push(assurance(k))
  return result
}

// Resolve in acquisition order. A later slot cannot qualify an earlier one.
export function skillProgress(h,locked,b,heritage,mods,normalize=false,initialSkills=h.trained){
  const trained=[...locked,...initialSkills,...grantedLore(h,heritage)]
  const taken=new Set(b.lines.map(([name])=>name))
  const lines=[...b.lines]
  if(heritage.feat&&!taken.has(heritage.feat)){
    taken.add(heritage.feat)
    lines.push(talentLine(heritage.feat,heritage.feat===talents[5216].name?h.craft:''))
  }
  const slots={}
  const c=classInfo(h)
  function slot(key,focusKey,level,expert,active){
    const ranks=Object.fromEntries(trained.map(skill=>[skill,skill===expert?2:1]))
    const acquired=new Set(lines.map(row=>row[2]))
    const check=requirementsAt(h,c,level,acquired,ranks,mods)
    const options=choices(trained,taken,mods,level,expert,check)
    for(const feat of extraSkills){
      if(!acquired.has(feat.key)&&!check(feat.key))options.push(feat.name)
    }
    const old=h.pendingFeats?.[key]
    const prior=byName.get(old)||byName.get(h[key])
    const pending=active&&prior&&prior.level<=level&&!options.includes(prior.name)&&
      (featRules[prior.key]?.qualification||featRules[prior.key]?.groups?.some(g=>g.some(([type])=>type==='deity')))?prior.name:''
    const name=choose(options.includes(old)?old:h[key],options),t=talentOf(name)
    const focuses=focusOptions(t,trained).filter(s=>!lines.some(([label])=>label===name+' · '+s))
    const extraLore=t.id===5114
    const focus=extraLore&&h[key]===name?h[focusKey].slice(0,70):choose(h[focusKey],focuses)
    if(normalize){
      h[key]=name
      h[focusKey]=focus
    }
    slots[key]={options,focusKey,focuses,extraLore,t,pending,reason:pending?check(prior.key):''}
    if(!active)return
    let label=focus
    if(extraLore){
      label=focus.trim()||'Область '+level
      if(trained.includes(loreKey(label))){
        slots[key].duplicate=true
        let n=1
        do{label='Новая область '+n++}while(trained.includes(loreKey(label)))
      }
      trained.push(loreKey(label))
    }
    if(t.id===5214)trained.push(focus)
    if(t.id===5122)label=expert
    taken.add(name)
    lines.push(talentLine(name,label))
  }
  const rogue=h.profession==='rogue'
  slot('skillFeat','skillFocus',1,'',rogue)
  const first={trained:[...trained],feats:lines.map(row=>row[2])}
  const experts=[...trained]
  const selected=choose(h.expert,experts)
  if(normalize)h.expert=selected
  const expert=(rogue||h.profession==='investigator')&&h.level>=2?selected:''
  slot('secondSkill','secondFocus',2,expert,h.level>=2)
  const has=id=>taken.has(talents[id].name)
  const budget=15+2*Number(b.feats.includes(5123)||rogue&&h.skillFeat===talents[5123].name)
  return {trained,experts,expert,slots,lines,first,has,budget}
}
