import {craftRank} from './pf2-tactics.js'
import {slotSources,casterName,halcyonPath,attendantPath,firstFrost,cascadeFeat} from './pf2-archetype-magic.js'
import {influences} from './pf2-spellcasting.js'
import {classLore} from './pf2-disciplines.js'
import {equipmentRanks} from './pf2-effects.js'
import {benefits,archetypeRules,featRules,heritages,otherCasting,deities} from './pf2-tables.js'
import {fontRequirement,domainLimit,divineFeats} from './pf2-faith.js'
import {canEvolve,lineageFeat,magiphageSkill} from './pf2-lineage.js'
import {attributes,skills,talents} from './pf2-data.js'
import {abilities,byKind,classInfo,classes,peoples,folkFeats,heritageOf,heritageRequirement,isClassSlot,archetypeTags,loreChoice,loreKey,traditionKeys,traditions,traditionSkills,flexible,plantAccess,spells} from './pf2-play.js'

export const rankNames=['—','Обучен','Эксперт','Мастер','Легенда']
export const milestones=[5,10,15,20]
export function modifiers(h,race,level=h.level){
  const values=[0,0,0,0,0,0]
  if(h.traditional){
    if(race.flaw!=null)values[race.flaw]--
    for(const i of race.boosts)values[i]++
  }
  for(const i of [...h.folk,...h.origin,h.key,...h.free])values[i]++
  for(const n of milestones)if(level>=n)for(const i of h.advances[n])values[i]+=values[i]>=4 ? 0.5 : 1
  return values
}

function slots(h){
  const result=[]
  const schedule=classes[h.profession].schedule
  for(const [field,label] of [['classFeat','Класс'],['archetypeFeat','Свободный архетип'],['skillFeat','Навык'],['generalFeat','Общая'],['ancestryFeat','Народ']]){
    if(field==='archetypeFeat'){
      if(h.freeArchetype)for(let level=2;level<=h.level;level+=2)result.push({id:field+level,level,label,free:true})
      continue
    }
    for(const level of schedule[field]){
      if(level>h.level||level<3&&!(level===2&&field==='classFeat'))continue
      result.push({id:field+level,level,label})
    }
  }
  return result.sort((a,b)=>a.level-b.level)
}
export function movableArchetypes(h){
  return Object.entries(h.picks).filter(([id,k])=>id.startsWith('classFeat')&&!featRules[k]?.primary&&
    !h.picks[id.replace('classFeat','archetypeFeat')]&&['Посвящение','Архетип'].includes(abilities[k][2])&&!archetypeRules[k]?.skill)
}
const profNames={fortitude:'Стойкость',reflex:'Рефлекс',will:'Воля',perception:'Внимание',unarmed:'Безоружные атаки',advanced:'Продвинутое оружие',
  unarmored:'Защита без доспехов',light:'Лёгкие доспехи',medium:'Средние доспехи',heavy:'Тяжёлые доспехи',martial:'Воинское оружие',simple:'Простое оружие'}
const lore=k=>k.startsWith('Знание · ')
const recall=k=>lore(k)||talents[5122].skills.includes(k)
const extraPaths={'db/a898miJnjgD93ZsX':'bard-muse','db/9onf3uGvZRnNLPR6':'druid-order'}
const dedicationPaths={
  animist:'Явление',bard:'Муза',barbarian:'Инстинкт',witch:'Покровитель',exemplar:'Икона',druid:'Орден',
  inventor:'Инновация',kineticist:'Стихия',oracle:'Тайна',summoner:'Эйдолон',swashbuckler:'Стиль',
  gunslinger:'Путь',thaumaturge:'Орудие',sorcerer:'Наследие крови',champion:'Призвание',psychic:'Сознание',wizard:'Школа'
}
const pathSkills=new Set(['witch','druid','oracle','summoner','gunslinger','sorcerer'])
const classOptions=new Map(Object.keys(classes).map(job=>[job,byKind.Класс.filter(k=>abilities[k][1]<=10&&abilities[k][3].includes(job))]))
const repeatable=new Set(['assurance','talent5114','talent5181','talent5214','talent5122','feat5393',...Object.keys(extraPaths)])
const signed=n=>n>=0?'+'+n:String(n)
function rankReason(label,rank,min){
  return rank>=min?'':label+' · '+rankNames[min]+(rank?' (сейчас '+rankNames[rank]+')':' (нет обучения)')
}
export function classGrants(h,c,level){
  const at=level!==h.level&&['animist','runesmith'].includes(h.profession)?classInfo({...h,level}):c
  const keys=at.grants.map(x=>x[0])
  if(c.features.some(([n,k])=>n<=level&&k==='block')||c.primary==='Warpriest')keys.push('talent5212')
  return keys
}

// A check and its explanation use the same snapshot at the time of acquisition.
export function requirementsAt(h,c,level,taken,ranks,mods,picks={},paths=new Set(),study={}){
  let prof,loreRanks
  function proficiency(key){
    if(!prof){
      const at={...h,level,picks,study}
      prof=equipmentRanks(at,classInfo(at),taken.has('talent5120'))
      if(taken.has('talent5130')&&h.acumen){
        const stat=Object.keys(profNames).find(k=>profNames[k]===h.acumen)
        if(stat)prof[stat]=Math.max(prof[stat]||0,level>=17?3:2)
      }
    }
    return prof[key]||0
  }
  function traditionIndex(job){
    if(job===h.profession)return traditions.indexOf(c.magic)
    for(const [slot,k] of Object.entries(picks)){
      if(abilities[k]?.[7]!==job)continue
      const branch=classes[job].paths[0][1].find(([id])=>id===study[slot+'_branch'])
      if(branch)return traditionKeys.indexOf(branch[5]||study[slot+'_tradition'])
    }
    return -1
  }
  function missing([type,key,min,label]){
    switch(type){
      case 'font':return fontRequirement(h,key)
      case 'spellSlots':return slotSources(h,c,picks,study).length?'':'Нужна магия из ячеек заклинаний'
      case 'affiliation':{
        const slot=Object.keys(picks).find(s=>otherCasting[picks[s]]?.job==='attendant')
        return slot&&study[slot+'_branch']===key?'':'Ветвь Магаамбии · '+influences['School of Rooted Wisdom'][key]
      }
      case 'feat':return taken.has(key)?'':'Нужна черта «'+abilities[key][0]+'»'
      case 'heritage':return h.heritage===key?'':'Родословная «'+heritages[key][0]+'»'
      case 'class':return h.profession===key?'':'Класс «'+classes[key].name+'»'
      case 'method':return h.profession==='necromancer'&&h.battle.method===key?'':'Метод · '+(key==='reaper'?'Жнец':'Кукловод')
      case 'count':{
        const n=key.filter(k=>taken.has(k)).length
        return n>=min?'':label+' · '+n+' из '+min
      }
      case 'differentSkills':{
        const trained=key.filter(k=>ranks[k])
        return trained.length>=2&&trained.some(k=>ranks[k]>=2)?'':'Два разных навыка · «Обучен» и «Эксперт» · '+key.join(', ')
      }
      case 'tradition':case 'traditionSkill':{
        const i=traditionIndex(key)
        if(i<0)return 'Укажите специализацию и традицию · '+classes[key].name
        if(type==='traditionSkill')return rankReason(traditionSkills[i],ranks[traditionSkills[i]]||0,min)
        return min.includes(traditionKeys[i])?'':'Традиция · '+min.map(t=>traditions[traditionKeys.indexOf(t)]).join(' или ')
      }
      case 'path':return paths.has(key)||c.chosen.some(x=>x[0]===key)?'':'Специализация «'+min+'»'
      case 'feature':return c.features.some(([n,k])=>n<=level&&k===key)?'':'Умение класса «'+min+'»'
      case 'stat':return mods[key]>=min?'':attributes[key]+' '+signed(min)+' (сейчас '+signed(Math.floor(mods[key]))+')'
      case 'prof':return rankReason(profNames[key],proficiency(key),min)
      case 'skill':return rankReason(key,ranks[key]||0,min)
      case 'namedLore':{
        loreRanks??=Object.fromEntries(Object.keys(ranks).filter(lore).map(k=>[k.toLowerCase(),ranks[k]]))
        const rank=Math.max(...key.map(name=>loreRanks[loreKey(name).toLowerCase()]||0))
        return rankReason(loreKey(key[0]),rank,min)
      }
      case 'any':case 'recall':case 'lore':{
        const list=Object.keys(ranks).filter(k=>type==='any'||(type==='lore'?lore(k):recall(k)))
        return rankReason({any:'Любой навык',recall:'Навык для действия «Вспомнить информацию»',lore:'Любое Знание'}[type],Math.max(0,...list.map(k=>ranks[k])),key)
      }
    }
  }
  return k=>{
    const [,minimum,,,requirements]=abilities[k]
    if(minimum>level)return 'Доступно с '+minimum+' ур. · выбор на '+level+' ур.'
    const rule=featRules[k]
    if(rule?.primary&&c.dedication!==k)return 'Основная специализация «'+rule.primary[1]+'»'
    if(level>1&&rule?.first)return 'Только при создании героя на 1-м уровне'
    const reasons=[]
    if(k===divineFeats.alternate&&!deities[h.deity]?.alternate.length)reasons.push('У божества нет альтернативного домена')
    const heritage=heritageRequirement(h,k)
    if(heritage)reasons.push(heritage)
    for(const [key,min] of requirements){
      if(key===undefined)continue
      const reason=missing([min===undefined?'feat':typeof key==='number'?'stat':'skill',key,min])
      if(reason)reasons.push(reason)
    }
    for(const group of rule?.groups||[]){
      const options=group.map(missing)
      if(!options.every(Boolean))continue
      if(group.length>1&&group.every(([type,,rank])=>type==='skill'&&rank===group[0][2])){
        const names=group.map(([,skill])=>skill)
        const last=names.pop()
        reasons.push('Нужен ранг «'+rankNames[group[0][2]]+'» хотя бы в одном навыке · '+names.join(', ')+' или '+last)
      }else reasons.push(options.join(' или '))
    }
    const arch=archetypeRules[k]
    if(arch?.trained&&!ranks[arch.trained])reasons.push(rankReason(arch.trained,0,1))
    if(arch?.legendary&&ranks[arch.legendary]!==4)reasons.push(rankReason(arch.legendary,ranks[arch.legendary],4))
    if(arch?.heavy&&!proficiency('heavy'))reasons.push(rankReason(profNames.heavy,0,1))
    if(arch?.expert&&!arch.expert.some(stat=>proficiency(stat)>=2)){
      const [stat]=arch.expert
      reasons.push(arch.expert.length===1?rankReason(profNames[stat],proficiency(stat),2):'Нужен ранг «Эксперт» · '+arch.expert.map(s=>profNames[s]).join(' или '))
    }
    return [...new Set(reasons)].join('. ')
  }
}
function pathFor(key,dedications){
  if(!archetypeRules[key]?.paths)return abilities[key][3]
  const paths=archetypeTags(key).filter(tag=>dedications.has(tag))
  return paths.find(tag=>dedications.get(tag)<2)||paths[0]
}
// Omit unrelated classes, peoples and inactive archetypes even in the full list.
function relevant(h,slot,k,dedications){
  const [,,kind,tags]=abilities[k]
  if(kind==='Посвящение'||kind==='Архетип'){
    // Artifact archetypes have no dedication. Reveal First Frost from inventory
    // and keep already recorded choices when editing the backpack.
    if(k===firstFrost)return isClassSlot(slot.id)&&!!(h.bag[otherCasting[k].item]||h.picks[slot.id]===k)
    if(!tags||kind==='Архетип'&&!dedications.has(pathFor(k,dedications)))return false
    // Older versions offered some skill feats in class slots.
    if(archetypeRules[k]?.skill)return ['Навык','Общая'].includes(slot.label)||slot.label==='Класс'&&h.picks?.[slot.id]===k
    return isClassSlot(slot.id)
  }
  if(slot.free)return false
  if(slot.level===2||kind!==slot.label&&!(kind==='Навык'&&slot.label==='Общая'))return false
  // Irezoko Tattoo takes the trait of a class granting a focus pool on selection.
  // Access and the chosen source of focus are confirmed with the GM.
  if(kind==='Класс')return tags.includes(h.profession)||k==='db/JgfZOEOgnbKNYth4'
  if(kind==='Народ'){
    if(folkFeats[k]?.owners?.includes('all'))return true
    if(featRules[k]?.plant||abilities[k][4].some(([need])=>featRules[need]?.plant))return plantAccess(h)
    const heritage=heritageOf(h)
    return tags.some(x=>x===h.ancestry||x===heritage.kin||x===h.heritage||x===heritage.en?.toLowerCase())
  }
  return true
}

// Rebuild in acquisition order. Never let a later promotion unlock an earlier feat.
export function advancement(h,c,learned,race,query,explain=false){
  const ranks=Object.fromEntries(learned.trained.map(k=>[k,1]))
  if(learned.expert)ranks[learned.expert]=2
  const increases={},picks={},steps=[],lines=[],pending={},review={}
  const taken=new Set([h.ancestryFeat,h.classFeat,h.bonusClass,h.bonusGeneral,...learned.lines.map(x=>x[2]),...classGrants(h,c,2)])
  if(h.heritage==='versatile')taken.add(h.general)
  const dedications=new Map(),timeline=slots(h)
  const options=[...new Set([...Object.keys(skills),...learned.trained])]
  const study={},training=[],scaling=new Set(),paths=new Set()
  const focused=k=>learned.lines.filter(row=>row[2]===k).map(([name])=>name.split(' · ').slice(1).join(' · '))
  const assured=focused('assurance'),automatic=focused('talent5122')
  const extraLore=new Set(focused('talent5114').map(loreChoice).filter(key=>ranks[key]))
  if(h.ancestryFeat==='feat5386')extraLore.add(loreKey(h.folkLore))
  const promote=(k,rank)=>{
    if(!options.includes(k))options.push(k)
    ranks[k]=Math.max(ranks[k]||0,rank)
  }
  const autoRank=n=>n>=15?4:n>=7?3:2
  const loreRank=n=>n>=3?autoRank(n):1
  const pathOptions=k=>classes[extraPaths[k].split('-')[0]].paths[0][1].filter(([key])=>!paths.has(key)&&!c.chosen.some(t=>t[0]===key))
  const branches=new Map()
  function focusOptions(k){
    if(k==='assurance')return options.filter(s=>ranks[s]&&!assured.includes(s))
    if(k==='talent5122')return assured.filter(s=>recall(s)&&ranks[s]>=2&&!automatic.includes(s))
    if(k==='talent5214')return Object.keys(skills).filter(s=>!ranks[s])
  }
  function unavailable(k,check){
    const [,,kind,tag]=abilities[k],bonus=benefits[k]
    if(k==='feat5393'&&!canEvolve(h,study))return 'Нет свободной эволюции родословной сурки'
    if(taken.has(k)&&!bonus?.mastery&&!repeatable.has(k)&&!archetypeRules[k]?.advanced){
      let limit=featRules[k]?.limit||1
      if(k==='domain'||k===divineFeats.advanced){
        const earlier=[h.classFeat,h.bonusClass,...Object.values(picks)]
        if(taken.has(h.secondFeat)&&!picks.classFeat2)earlier.push(h.secondFeat)
        limit=domainLimit(h,k,earlier)||1
        if(earlier.filter(f=>f===k).length>=limit)return 'Все доступные домены уже выбраны'
      }
      if(bonus?.seaGremlin&&heritageOf(h).en==='Fuath Gremlin')limit=2
      if(bonus?.improveVision&&!peoples[h.ancestry].sight)limit=2
      if(limit===1||Number(h.ancestryFeat===k)+Object.values(picks).filter(v=>v===k).length>=limit)return 'Уже получено'
    }
    const reason=check(k)
    if(reason)return reason
    if(extraPaths[k]&&(!pathOptions(k).length||extraPaths[k]==='bard-muse'&&Object.values(picks).filter(id=>id===k).length>=3))return 'Нет доступной дополнительной специализации'
    if(focusOptions(k)?.length===0)return k==='talent5122'?'Нужны ранг «Эксперт» и «Уверенность» в одном навыке для действия «Вспомнить информацию»':'Нет подходящего навыка для выбора'
    if(kind==='Посвящение'){
      if(abilities[k][7]===h.profession)return 'Это основной класс героя'
      if(dedications.has(tag))return 'Посвящение уже получено'
      const related=otherCasting[k]?.attendant
      for(const [name,count] of dedications)if(count<2&&name!==abilities[related]?.[3])return 'Сначала выберите две черты · '+name+' ('+count+'/2)'
    }
    if(bonus?.resiliency&&classes[h.profession].hp>bonus.resiliency)return 'Класс должен давать не более '+bonus.resiliency+' ПЗ за уровень'
    if(bonus?.mastery){
      if(!Object.values(ranks).includes(1)||!Object.values(ranks).includes(2))return 'Нужны два навыка с рангами «Обучен» и «Эксперт»'
      if(Object.values(picks).filter(v=>v===k).length>=5)return 'Можно выбрать до пяти раз'
    }
    return ''
  }
  function specialize(k,n,slot,nested=false){
    if(['feat5390','feat5393','feat3103','feat3111'].includes(k))
      return lineageFeat(h,k,slot,taken,study,training,lines)
    if(extraPaths[k]){
      const id=slot+'_path',choices=pathOptions(k)
      const path=choices.find(([key])=>key===h.study?.[id])
      training.push({id,slot,list:choices.map(([key,name])=>[key,name]),key:path?.[0]||'',label:extraPaths[k]==='bard-muse'?'Дополнительная муза':'Дополнительный орден',path:true})
      if(!path)return ''
      study[id]=path[0]
      paths.add(path[0])
      for(const [feat,name] of path[4])if(!taken.has(feat)){
        taken.add(feat)
        lines.push([name,'От специализации · '+path[1],feat])
      }
      return path[1]
    }
    const id=slot+(nested?'_extra':'_focus'),value=h.study?.[id]
    if(k==='talent5114'){
      const area=loreChoice(value)
      const duplicate=area&&options.some(s=>s.toLowerCase()===area.toLowerCase())
      const key=duplicate?'':area
      if(key){
        study[id]=key
        extraLore.add(key)
        promote(key,loreRank(n))
      }
      training.push({id,slot,key,label:'Новая область Знания',lore:true})
      return key
    }
    const list=focusOptions(k)
    if(!list)return ''
    const key=list.includes(value)?value:list.length===1?list[0]:''
    if(key){
      study[id]=key
      if(k==='assurance')assured.push(key)
      if(k==='talent5122')automatic.push(key)
      if(k==='talent5214')promote(key,1)
    }
    training.push({id,slot,list,key,label:k==='talent5214'?'Новый навык':abilities[k][0]+' · навык'})
    return key
  }
  function chooseValue(slot,suffix,label,list,fallback){
    const id=slot+'_'+suffix
    const key=list.find(([k])=>k===h.study?.[id])?.[0]??fallback??list[0][0]
    study[id]=key
    if(list.length>1)training.push({id,slot,list,key,attribute:true,label})
    return key
  }
  function castingChoice(id,slot){
    const job=id===cascadeFeat?'halcyon':otherCasting[id].job
    const both=['arcane','primal']
    if(job==='attendant'){
      const list=['Мистицизм','Природа'].filter(s=>!(ranks[s]>=2)).map(s=>[s,s])
      if(list.length){
        const skill=chooseValue(slot,'0','Навык Магаамбии',list)
        promote(skill,ranks[skill]?2:1)
      }
      // Older sheets record branch feats but have no explicit affiliation.
      const previous=Object.values(h.picks).flatMap(k=>featRules[k]?.groups?.flat()||[]).find(([kind])=>kind==='affiliation')
      chooseValue(slot,'branch','Ветвь Магаамбии',influences['School of Rooted Wisdom'].map((name,i)=>[String(i),name]),previous?.[1])
    }
    if(job==='cathartic'){
      const {emotions}=otherCasting[id]
      const emotion=chooseValue(slot,'emotion','Эмоция катарсиса',Object.keys(emotions).map(name=>[name,name]))
      const spell=emotions[emotion][0]
      lines.push(['Катарсис · '+emotion+' · '+spells[spell].name,'Только при эмоциональном подъёме',spell])
    }
    const earlier=slotSources(h,c,picks,study)
    if(job==='gunner'){
      chooseValue(slot,'attribute','Характеристика стрелка',[3,5].map(i=>[String(i),attributes[i]]))
    }
    if(job==='gunner'||job==='cathartic'){
      const list=earlier.filter(([,t])=>job==='cathartic'||both.includes(traditionKeys[traditions.indexOf(t)]))
      if(list.length){
        const source=chooseValue(slot,'source','Дополнительный заговор',list.map(([k,t])=>[k,casterName(k)+(k==='halcyon'?'': ' · '+t)]))
        if(job==='cathartic'){
          // A speaker's per-cast tradition switch must never reroll a later repertoire.
          if(source==='halcyon')chooseValue(slot,'tradition','Традиция · '+casterName(job),both.map(k=>[k,traditions[traditionKeys.indexOf(k)]]))
          else study[slot+'_tradition']=traditionKeys[traditions.indexOf(list.find(([k])=>k===source)[1])]
          return
        }
      }
    }
    const options=['gunner','attendant','halcyon'].includes(job)?both:job==='archer'&&earlier.length?
      [...new Set(earlier.flatMap(([k,t])=>k==='halcyon'?both:[traditionKeys[traditions.indexOf(t)]]))]:traditionKeys
    chooseValue(slot,'tradition','Традиция · '+casterName(job),options.map(k=>[k,traditions[traditionKeys.indexOf(k)]]))
  }
  function branchChoice(job,slot){
    if(!dedicationPaths[job])return
    const id=slot+'_branch',options=classes[job].paths[0][1]
    const branch=options.find(([key])=>key===h.study?.[id])
    training.push({id,slot,list:options.map(([key,name])=>[key,name]),key:branch?.[0]||'',label:dedicationPaths[job],path:true})
    if(branch){
      study[id]=branch[0]
      paths.add(branch[0])
      branches.set(job,branch)
      lines.push([branch[1],'От посвящения · '+classes[job].name,branch[0]])
      const variants=job==='sorcerer'&&influences[branch[2]]
      if(variants)chooseValue(slot,'variant','Вариант наследия',variants.map((v,i)=>[String(i),v]))
      if(flexible.includes(job)&&!branch[5]){
        const field=slot+'_tradition',selected=h.study?.[field]
        const key=traditionKeys.includes(selected)?selected:''
        if(key)study[field]=key
        training.push({id:field,slot,key,label:'Традиция · '+classes[job].name,tradition:true,
          list:traditionKeys.map((t,i)=>[t,traditions[i]+' · '+traditionSkills[i]])})
      }
    }
    return branch
  }
  function multiclassFeat(k,n,slot,rule){
    const job=rule.classFeat,id=slot+'_class'
    const limit=rule.advanced?Math.floor(n/2):2
    const check=requirementsAt(h,c,n,taken,ranks,modifiers(h,race,n),picks,paths,study)
    const element=branches.get('kineticist')?.[2].split(' ')[0].toLowerCase()
    const list=classOptions.get(job).filter(key=>{
      const [,level,,tags]=abilities[key]
      if(level>limit||taken.has(key)||check(key))return false
      if(job==='animist'&&rule.advanced&&tags.includes('wandering'))return false
      if(job==='kineticist'&&tags.includes('impulse')&&!tags.includes(element))return false
      return true
    })
    const key=list.includes(h.study?.[id])?h.study[id]:''
    training.push({id,slot,list,key,label:classes[job].name+' · черта до '+limit+' ур.',feat:true})
    if(!key)return
    study[id]=key
    taken.add(key)
    grant(key,n,slot)
    const focus=specialize(key,n,slot)
    lines.push([[abilities[key][0],focus].filter(Boolean).join(' · '),'От черты · '+abilities[k][0],key])
  }
  // Only training earned before a slot may satisfy its requirements.
  function grant(k,n,slot){
    const bonus=benefits[k]
    const rule=archetypeRules[k]
    if(rule?.classFeat)return multiclassFeat(k,n,slot,rule)
    for(const [skill,rank] of Object.entries(bonus?.skills||{})){
      if(rank==='scale')scaling.add(skill)
      promote(skill,rank==='scale'?autoRank(n):rank)
    }
    for(const skill of bonus?.improve||[])promote(skill,ranks[skill]?2:1)
    const choices=[...(bonus?.choose||[])]
    const job=abilities[k]?.[7],branch=branchChoice(job,slot),caster=otherCasting[k]?.job
    if(['cathartic','archer','gunner','attendant','halcyon'].includes(caster)||k===cascadeFeat&&!Object.values(picks).some(id=>otherCasting[id]?.job==='halcyon'))castingChoice(k,slot)
    if(job==='psychic'||caster==='hedge'){
      const id=slot+'_attribute',stats=modifiers(h,race,n)
      const hedge=caster==='hedge'
      const list=(hedge?[3,4]:[3,5].filter(i=>stats[i]>=2)).map(i=>[String(i),attributes[i]])
      const key=list.find(([i])=>i===h.study?.[id])?.[0]||list.find(([i])=>stats[i]>=2)[0]
      study[id]=key
      if(list.length>1)training.push({id,slot,list,key,attribute:true,label:hedge?'Характеристика мага-самоучки':'Характеристика экстрасенса'})
    }
    if(caster==='hedge'||caster==='captivator'){
      const hedge=caster==='hedge',id=slot+(hedge?'_tradition':'_0')
      const list=hedge?traditionKeys.map((t,i)=>[t,traditionSkills[i]+' · '+traditions[i]]):
        ['Обман','Дипломатия'].filter(s=>!(ranks[s]>=2)).map(s=>[s,s])
      const key=list.find(([v])=>v===h.study?.[id])?.[0]||(list.length===1?list[0][0]:'')
      if(key){
        study[id]=key
        const skill=hedge?traditionSkills[traditionKeys.indexOf(key)]:key
        promote(skill,ranks[skill]?2:1)
      }
      if(list.length)training.push({id,slot,list,key,label:hedge?'Навык и традиция':'Навык пленителя'})
    }
    // The Spellshot's Arcana is already supplied by its specialization.
    const trained=(abilities[k]?.[6]||[]).filter(s=>k!==c.dedication||!c.skills.includes(s))
    if(k==='feat5386'){
      trained.push(magiphageSkill(h))
      const lore=loreKey(peoples.surki.feats[k].lore[0])
      extraLore.add(lore)
      promote(lore,loreRank(n))
    }
    if((job==='cleric'||job==='champion')&&deities[h.deity]){
      const list=deities[h.deity].skills.map(s=>[s,s])
      trained.push(chooseValue(slot,'divine','Навык божества',list))
    }
    if(branch&&pathSkills.has(job))trained.push(...branch[3])
    if(branch&&study[slot+'_tradition'])trained.push(traditionSkills[traditionKeys.indexOf(study[slot+'_tradition'])])
    if(branch&&job==='swashbuckler')choices.push(['Акробатика',...branch[3]])
    for(const skill of trained){
      if(ranks[skill]&&(abilities[k][2]==='Посвящение'||k==='feat5386'))choices.push([])
      promote(skill,1)
    }
    for(const [i,pool] of choices.entries()){
      const available=options.filter(key=>!ranks[key])
      if(!available.length)break
      const specific=pool.filter(key=>!ranks[key])
      const list=specific.length?specific:available
      const id=slot+'_'+i
      const selected=h.study?.[id]
      const key=list.includes(selected)?selected:list.length===1?list[0]:''
      if(key){study[id]=key;promote(key,1)}
      training.push({id,slot,list,key,label:'Обучение · навык '+(i+1)})
    }
    const selected=[]
    if(bonus?.mastery)for(const from of [2,1]){
      const list=options.filter(key=>ranks[key]===from)
      const id=slot+'_'+from
      const key=list.includes(h.study?.[id])?h.study[id]:''
      if(key){study[id]=key;promote(key,from+1);selected.push(key)}
      training.push({id,slot,list,key,label:from===2?'Эксперт → мастер':'Обучен → эксперт'})
    }
    if(bonus?.skillFeat){
      const id=slot+'_feat'
      const check=requirementsAt(h,c,n,taken,ranks,modifiers(h,race,n),picks,paths,study)
      const list=byKind.Навык.filter(key=>!unavailable(key,check)
        &&(!bonus.mastery||abilities[key][4].some(([skill])=>selected.includes(skill))))
      const key=list.includes(h.study?.[id])?h.study[id]:''
      training.push({id,slot,list,key,label:'Черта навыка',feat:true})
      if(key){
        study[id]=key
        taken.add(key)
        const focus=specialize(key,n,slot,true)
        lines.push([[abilities[key][0],focus].filter(Boolean).join(' · '),'От черты · '+abilities[k][0],key])
      }
    }
  }
  for(const key of [h.classFeat,h.bonusClass])if(key)grant(key,1,'first')
  for(let n=2;n<=h.level;n++){
    if(n===9&&h.profession==='animist')for(const key of classGrants(h,c,n))taken.add(key)
    for(const [level,key] of learned.late)if(n===level&&key)promote(key,1)
    for(const key of extraLore)promote(key,loreRank(n))
    if(h.profession==='commander'||h.profession==='necromancer'){
      for(const [key,rank] of classLore(h,n))ranks[key]=Math.max(ranks[key]||0,rank)
    }
    if(h.profession==='inventor')ranks.Ремесло=Math.max(ranks.Ремесло||0,craftRank(n))
    for(const skill of scaling)promote(skill,autoRank(n))
    if(h.heritage==='skilled'&&n===5&&h.skilled)ranks[h.skilled]=Math.max(2,ranks[h.skilled]||0)
    if(n===5&&heritageOf(h).expertAtFive){
      promote(h.heritageSkill,2)
      if(heritageOf(h).loreCount)promote('Знание · '+(h.loreOne.trim()||'Родословная 1'),2)
    }
    if(n>2&&c.schedule.skillIncrease.includes(n)){
      const cap=n<7?2:n<15?3:4
      const choices=options.filter(k=>!(ranks[k]>=cap))
      const selected=h.increases?.[n]
      if(choices.includes(selected)){
        increases[n]=selected
        ranks[selected]=(ranks[selected]||0)+1
      }
      steps.push({level:n,choices,rank:ranks[selected]||0})
    }
    const queue=timeline.filter(slot=>slot.level===n)
    if(n===2&&c.dedication){
      const slot=queue.find(t=>t.id==='classFeat2')
      slot.fixed=c.dedication
    }
    while(queue.length){
      const check=requirementsAt(h,c,n,taken,ranks,modifiers(h,race,n),picks,paths,study)
      const fits=(slot,k)=>typeof k==='string'&&Object.hasOwn(abilities,k)&&relevant(h,slot,k,dedications)
      // Resolve an already legal choice before its same-level dependants, regardless
      // of which slot contains the dedication. Never borrow from a later level.
      const ready=h.freeArchetype&&!queue[0].fixed?queue.findIndex(slot=>{
        if(slot.id===query)return false
        const k=h.picks?.[slot.id]
        if(!k&&slot.id==='classFeat2')return true
        return fits(slot,k)&&!unavailable(k,check)
      }):0
      const [slot]=queue.splice(Math.max(0,ready),1)
      if(slot.fixed){
        if(query===slot.id)return explain?[{k:slot.fixed,reason:''}]:[slot.fixed]
        const old=h.picks?.[slot.id]===slot.fixed?h.pendingFeats?.[slot.id]:h.picks?.[slot.id]
        if(fits(slot,old)&&!featRules[old]?.primary){
          pending[slot.id]=old
          review[slot.id]='Ячейку занимает обязательное посвящение специализации.'
        }
      }
      const matches=k=>fits(slot,k)
      if(query===slot.id){
        const groups=slot.free?['Посвящение','Архетип']:slot.label==='Класс'?['Класс','Посвящение','Архетип']:slot.label==='Общая'?['Общая','Навык','Архетип']:slot.label==='Навык'?['Навык','Архетип']:[slot.label]
        const ids=groups.flatMap(kind=>byKind[kind]).filter(matches)
        return explain?ids.map(k=>({k,reason:unavailable(k,check)})):ids.filter(k=>!unavailable(k,check))
      }
      const saved=h.picks?.[slot.id]
      const key=slot.fixed||(typeof saved==='string'&&featRules[saved]?.primary?h.pendingFeats?.[slot.id]:saved)
      if(!matches(key)||unavailable(key,check)){
        const old=key||h.pendingFeats?.[slot.id]
        if(matches(old)||typeof old==='string'&&abilities[old]?.[2]==='Архетип'&&isClassSlot(slot.id)){
          pending[slot.id]=old
          review[slot.id]=matches(old)?unavailable(old,check)||'Снова доступно. Подтвердите выбор.':'Нужно посвящение · '+archetypeTags(old).join(' или ')
        }
        if(n===2&&slot.label==='Класс'&&h.secondFeat){
          taken.add(h.secondFeat)
          grant(h.secondFeat,n,slot.id)
          specialize(h.secondFeat,n,slot.id)
        }
        continue
      }
      const [name,,kind,tag]=abilities[key]
      if(kind==='Посвящение')dedications.set(tag,0)
      else if(key===firstFrost)dedications.set(tag,2)
      else if(kind==='Архетип'){
        const path=pathFor(key,dedications)
        dedications.set(path,dedications.get(path)+1)
        if(path===halcyonPath)dedications.set(attendantPath,dedications.get(attendantPath)+1)
      }
      grant(key,n,slot.id)
      const focus=specialize(key,n,slot.id)
      picks[slot.id]=key
      taken.add(key)
      lines.push([[name,focus].filter(Boolean).join(' · '),n+' ур. · '+(slot.free?slot.label:kind),key])
    }
  }
  const archetypes=Object.values(picks).filter(k=>abilities[k][2]==='Посвящение').map(k=>({k,count:dedications.get(abilities[k][3])}))
  return query?[]:{ranks,increases,picks,steps,lines,timeline,study,training,assured,pending,review,archetypes}
}
