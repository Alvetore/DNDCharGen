// Join the pinned compendium to legacy builder IDs without changing the guide's base set.
import {gateTag} from './pf2-gates.js'
import * as base from './pf2-data.js'
import {firstEvolutions} from './pf2-bonds.js'
import {folkFeats as original} from './pf2-folk.js'
import {spells as classic} from './pf2-spells.js'
import {rankEffects} from './pf2-magic-data.js'
import * as tables from './pf2-tables.js'
import {castingIssue,elementalist,elementNames,wizardElement} from './pf2-magic-conditions.js'
import {divineFeats,favoredWeapon,simpleFavored} from './pf2-faith.js'

export const peoples={},folkFeats={...original},versatileHeritages={...base.versatileHeritages}
const extraPortraits=['azarketi','anadi','android','bugbear','vanara','vishkanya',
  'goloma','ghoran','gremlin','fleshwarp','kashrishi','conrasu','nymph','strix','faun','fetchling','shisk','shoony']
for(const [id,p] of Object.entries(tables.peoples)){
  const old=base.peoples[id]
  peoples[id]={...p,art:old?.art??'folk'+extraPortraits.indexOf(id),...old,heritages:{...old?.heritages},feats:{...old?.feats}}
}
// These choices use the same fixed bonuses as the original heritage cards.
const heritageStats={
  'Mitflit Gremlin':{hp:8,size:'Небольшой'},'Towering Bugbear':{size:'Большой'},
  'Haniver Gremlin':{swim:10},'Murd Bugbear':{swim:10},'Oceanid Nymph':{swim:15},
  Fadrim:{vision:'up'},Oread:{vision:'up'},Suli:{vision:'up'},Sylph:{vision:'up'},Undine:{swim:10},
  'Ancient Scale Azarketi':{vision:2},'Farsight Goloma':{vision:1},'Nightglider Strix':{vision:2},
  'Mistbreath Azarketi':{speed:25,swim:15},'Spindly Anadi':{speed:30},'Wisp Fetchling':{size:'Небольшой'},
  'Polyglot Android':{languages:2,polyglot:true},'Warrior Android':{martial:true},
  'Laborer Android':{feat:base.talents[5156].name},'Artisan Android':{feat:base.talents[5216].name},
  'Benthic Azarketi':{resist:{cold:'half'}},'Inured Azarketi':{resist:{poison:'halfMin'}},
  'Thickcoat Shoony':{resist:{cold:'halfMin'}},'Venom-Resistant Vishkanya':{resist:{poison:'halfMin'}},
  'Shapewrought Fleshwarp':{resist:{mental:'halfMin'}},Naari:{resist:{fire:'halfMin'}},
  'Deep Fetchling':{resistOptions:['cold','void']},
  'Bloodhound Shoony':{senses:{scent:30}},'Tactile Azarketi':{senses:{wavesense:30}},
  'Rite of Reinforcement':{natural:'Усиленный экзоскелет'},
  'Battle-Trained Human (BB)':{diehard:true,initiative:1,feat:base.talents[5140].name},
  'Ancient Ash':{anySkill:true,expertAtFive:true},
  'Lorekeeper Shisk':{training:Object.keys(base.skills).filter(k=>[3,4].includes(base.skills[k])),loreCount:1,expertAtFive:true}
}
for(const [id,[name,en,parent,trained,rarity]] of Object.entries(tables.heritages)){
  const dest=parent?peoples[parent].heritages:versatileHeritages
  dest[id]??={name,en,trained,...heritageStats[en],brief:(rarity==='common'?'':'Согласуйте доступ с ведущим. ')+'Особенности и дополнительные выборы — в статье.'}
}
export const heritageOf=h=>peoples[h.ancestry].heritages[h.heritage]||versatileHeritages[h.heritage]
export function plantAccess(h){
  return h.heritage==='ardande'||h.heritage==='h416'||heritageOf(h).en==='Dryad Nymph'||
    h.heritage!=='h265'&&tables.peoples[h.ancestry].traits.some(t=>t==='wood'||t==='plant')
}
export function heritageRequirement(h,key){
  const rule=tables.featRules[key]
  if(rule?.plant&&!plantAccess(h))return 'Нужен признак растения, дерева или арданде'
  if(rule?.ancestry&&h.ancestry!==rule.ancestry)return 'Народ · '+peoples[rule.ancestry].name
  if(rule?.aquatic&&h.adaptation!=='aquatic')return 'Нужно водное приспособление плавающего животного'
  if(rule?.sizes&&!rule.sizes.includes(h.size))return 'Нужен размер · '+rule.sizes.join(' или ')
  if(rule?.versatile&&!Object.hasOwn(versatileHeritages,h.heritage))return 'Нужна универсальная родословная'
  if(rule?.lowLight&&!peoples[h.ancestry].sight&&!heritageOf(h).vision&&!backgrounds[h.background].vision)
    return 'Нужно сумеречное зрение'
  if(rule?.heritages&&!rule.heritages.includes(h.heritage))
    return 'Нужна родословная · '+rule.heritages.map(k=>tables.heritages[k][0]).join(' или ')
  if(rule?.exceptHeritage&&rule.exceptHeritage===h.heritage)
    return 'Недоступно для родословной «'+tables.heritages[h.heritage][0]+'»'
  return ''
}
export const backgrounds={...base.backgrounds}
const talents=new Map(Object.values(base.talents).map(t=>[t.key,t.id]))
function originGrants(grants){
  const feats=grants.map(([key])=>talents.get(key)).filter(Boolean)
  const extra=grants.filter(([k])=>!talents.has(k)).map(([k,name])=>[name,'От происхождения',k])
  return {feats,extra}
}
export function selectedGrants(h,b){
  const grant=b.skillGrants?.[h.originSkill]||b.featOptions?.find(([key])=>key===h.originFeat)
  return grant?originGrants([...b.grants,grant]):b
}
for(const [id,o] of Object.entries(tables.origins)){
  backgrounds[id]={...o,...originGrants(o.grants),text:[...o.trained,...o.lore,...o.grants.map(g=>g[1])].join(' · ')||'Особые условия смотрите в статье происхождения.'}
}

export const inventory=tables.inventory
export const abilities=tables.abilities
export const loreKey=name=>'Знание · '+name
export function loreChoice(text){
  if(typeof text!=='string')return ''
  const name=text.trim().replace(/\s+/gu,' ').replace(/^Знание\s*·\s*/iu,'').trim()
  return name&&name.length<=70&&!/[<>\p{Cc}]/u.test(name)?loreKey(name):''
}
export const isArchetypeSlot=id=>id.startsWith('archetypeFeat')
export const isClassSlot=id=>id.startsWith('classFeat')||isArchetypeSlot(id)
export const archetypeTags=k=>tables.archetypeRules[k]?.paths?.map(id=>abilities[id][3])||[abilities[k][3]]
export const classes={},traditions=['Арканная','Божественная','Оккультная','Природная']
const casting={wizard:0,magus:0,cleric:1,oracle:1,animist:1,bard:2,necromancer:2,psychic:2,druid:3,witch:0,sorcerer:0,summoner:0}
export const flexible=['witch','sorcerer','summoner']
const classArt={barbarian:0,champion:8,monk:7,sorcerer:11,ranger:10,witch:6,alchemist:12}
const extraClasses=['investigator','oracle','swashbuckler','animist','guardian','inventor','kineticist','magus',
  'commander','necromancer','summoner','runesmith','gunslinger','thaumaturge','exemplar','psychic']
export const saves=['fortitude','reflex','will']
for(const [id,j] of Object.entries(tables.jobs)){
  const old=base.classes[id]
  classes[id]={art:old?.art??classArt[id]??'job'+extraClasses.indexOf(id),traits:[],...old,...j,
    keys:old?.keys||j.keys,feats:{...old?.feats},attack:j.base.simple,perception:j.base.perception,saves:saves.map(k=>j.base[k]),
    magic:traditions[casting[id]],daily:['cleric','druid','animist','necromancer'].includes(id),
    paths:Object.entries(tables.paths).filter(([tag])=>tag.startsWith(id+'-')||id==='animist'&&tag==='animistic-practice')}
}
export const byKind={}
// The packs reference versatile heritages by trait, while saves use their db/ IDs.
const byHeritageTrait=new Map(Object.values(versatileHeritages).map(v=>[v.en.toLowerCase(),v]))
for(const [key,[name,level,kind,tags,req,rare,trained]] of Object.entries(abilities)){
  ;(byKind[kind]??=[]).push(key)
  if(level>2||!Array.isArray(tags))continue
  if(kind==='Класс')for(const tag of tags){
    const c=classes[tag]
    if(c&&!c.feats[key])c.feats[key]=[name,rare?'Согласуйте доступ с ведущим.':'Условия и применение — в статье.',level===1?undefined:level]
  }
  if(kind==='Народ'&&level===1){
    const targets=tags.map(tag=>peoples[tag]||versatileHeritages[tag]||byHeritageTrait.get(tag))
    if(tables.featRules[key]?.plant){
      for(const [id,p] of Object.entries(peoples))if(tables.peoples[id].traits.includes('plant'))targets.push(p)
      targets.push(...Object.values(peoples.nymph.heritages).filter(h=>h.en==='Dryad Nymph'))
    }
    for(const target of targets){
      if(!target)continue
      target.feats??={}
      if(!folkFeats[key]){
        const skill=req.length===1&&req[0][1]===1&&Object.hasOwn(base.skills,req[0][0])?req[0][0]:''
        folkFeats[key]={name,level,trained,skill,brief:rare?'Согласуйте доступ с ведущим.':'Подробности в статье.',
          req:skill?skill+' — обучен':req.length?'Уточните требования в статье.':''}
      }
      target.feats[key]??=folkFeats[key]
    }
  }
}
for(const [id,p] of Object.entries(peoples)){
  if(!Object.keys(p.feats).length){
    const key=p.ref
    p.feats[key]=folkFeats[key]={name:'Особая черта · '+p.name,brief:'Запишите выбор ведущего в заметках.'}
  }
}
const levelOneImpulses=Object.keys(classes.kineticist.feats).filter(k=>abilities[k]?.[1]===1&&abilities[k][3].includes('impulse'))
function gateImpulses(h,primary){
  const second=h.battle?.gate||primary
  const chosen=[],options=[]
  const existing=[h.classFeat,h.bonusClass,h.secondFeat,...Object.values(h.picks||{})]
  for(const gate of [primary,second]){
    const list=levelOneImpulses.filter(k=>abilities[k][3].includes(gateTag(gate))&&!chosen.includes(k))
    const current=h.battle?.impulses?.[chosen.length]
    chosen.push(list.includes(current)?current:list.find(k=>!existing.includes(k))||list[0])
    options.push(list)
  }
  return {chosen,options,elements:[...new Set([primary,second].map(gateTag))]}
}
// In the same order as traditions. Draconic bloodlines and dragon eidolons
// grant the skill of the selected tradition, not a second independent choice.
export const traditionSkills=['Мистицизм','Религия','Оккультизм','Природа']
export const traditionKeys=['arcane','divine','occult','primal']
const deitySkill=['Навык божества',Object.keys(base.skills)]
// These two archetypes modify a base class without replacing its other paths.
export const optionalArchetype={fighter:'db/Mkzi1UwdU4zbV3w1',witch:'db/HIu1miRRGvGvHevN'}
function classSkillChoice(job,primary){
  if(job==='fighter')return ['Навык воина',['Атлетика','Акробатика']]
  if(job==='runesmith')return ['Навык рунотворца',traditionSkills]
  if(job==='animist')return ['Навык анимиста',['Природа','Оккультизм']]
  if(job==='champion'||primary==='Avenger')return deitySkill
  if(primary==='Mastermind')return ['Навык тайного лидера',traditionSkills]
  if(primary==='Palatine Detective')return ['Навык методики',['Оккультизм','Религия']]
  if(primary==='Empiricism Methodology')return ['Навык Интеллекта',['Мистицизм','Ремесло','Оккультизм','Общество']]
  if(primary==='Way of the Pistolero')return ['Навык пути',['Обман','Запугивание']]
}
export function classInfo(h){
  const c=classes[h.profession]
  const variant=optionalArchetype[h.profession]
  const legend=!!variant&&h.classArchetype===variant&&h.profession==='fighter'
  const seneschal=!!variant&&h.classArchetype===variant&&h.profession==='witch'
  const paths=c.paths.map(([tag,options])=>options.find(v=>v[0]===h.paths?.[tag])||options[0])
  // Keep the original school on the hero for retraining. Its grants, including
  // a unified wizard's bonus feat, do not apply to a school of one element.
  if(h.profession==='wizard'&&h.classArchetype===elementalist){
    const e=wizardElement(h)
    paths[0]=e?[tables.elementalFocus[e][0],'Школа стихии · '+elementNames[e],'Elemental School',[],[],null,[],tables.elementalFocus[e]]:c.paths[0][1][0]
  }
  if(seneschal){
    paths[0]=[...paths[0]]
    paths[0][7]=['db/IqBfoUaWDennHYoZ']
  }
  const primary=paths[0]?.[2],defaultPath=!paths.length||paths[0]===c.paths[0][1][0]
  const features=c.gains.filter(([level,id,,,condition])=>level<=h.level&&!(legend&&id==='block')&&(!condition||condition===primary||condition==='standard'&&primary!=='Battle Creed'))
  if(primary==='Avenger'){
    const i=features.findIndex(([,key])=>key==='surprise')
    if(i!==-1)features[i]=[1,'hunt','Выследить добычу',{},'',0]
  }
  const ranks={...c.base}
  if(h.profession==='necromancer'&&h.battle?.method==='reaper'){
    ranks.martial=h.level>=11?2:1
    ranks.medium=h.level>=13?2:1
  }
  let specialization=0
  for(const [,,,changes,,bonus] of features){
    for(const [key,rank] of Object.entries(changes))ranks[key]=Math.max(ranks[key]||0,rank)
    specialization=Math.max(specialization,bonus)
  }
  if((primary==='Warpriest'||primary==='Battle Creed')&&h.level>=13){
    ranks.light=Math.max(2,ranks.light)
    ranks.medium=Math.max(2,ranks.medium)
  }
  if(primary==='Battle Creed'&&h.level>=19)ranks.unarmored=3
  if(primary==='Avenger'||primary==='Ruffian')ranks.medium=ranks.light
  if(legend)ranks.heavy=0
  if(h.profession==='monk'){
    if(h.level>=7)ranks[h.perfection]=3
    if(h.level>=11)ranks[h.secondPath]=3
    if(h.level>=15)ranks[h.lastPath]=4
  }
  let keys=c.keys
  if(h.profession==='rogue'&&!defaultPath)keys=[1,...({Ruffian:[0],Scoundrel:[5],Mastermind:[3],Avenger:[0],'Eldritch Trickster':[3,4,5]}[primary]||[])]
  if(h.profession==='psychic')keys=paths[1][6]
  // A kineticist's skill junction is optional when expanding a gate.
  const grantsFrom=h.profession==='kineticist'?[]:paths
  const skills=[...c.skills,...grantsFrom.flatMap(x=>x[3])]
  const patron=tables.deities[h.deity]
  const divine=patron&&(h.profession==='cleric'||h.profession==='champion'||primary==='Avenger')
  const choice=legend?null:divine?['Навык божества',patron.skills]:classSkillChoice(h.profession,primary)
  if(legend)skills.push('Атлетика','Акробатика')
  let baseSkill=''
  if(choice){
    const options=choice[1]
    const lore=primary==='Empiricism Methodology'&&typeof h.baseSkill==='string'&&h.baseSkill.startsWith('Знание · ')?loreChoice(h.baseSkill):''
    baseSkill=lore||(options.includes(h.baseSkill)?h.baseSkill:options[0])
    skills.push(baseSkill)
  }
  if(h.profession==='ranger'&&primary!=='Vindicator')skills.push('Природа')
  const traditionSkill=primary==='Dragon Eidolon'||primary==='Bloodline: Draconic'?traditionSkills[traditions.indexOf(h.tradition)]||traditionSkills[0]:''
  if(traditionSkill)skills.push(traditionSkill)
  const trained=primary==='Avenger'?3:c.trained
  const grants=grantsFrom.flatMap(x=>x[2]==='Shaman'?x[4].slice(0,1+Number(h.level>=2)+Number(h.level>=9)):x[4])
  // Class archetypes spend the second-level class slot. They aren't free
  // level-one features and must participate in normal archetype progression.
  const required=grants.findIndex(([id])=>tables.featRules[id]?.primary)
  const fixedTradition=traditions[traditionKeys.indexOf(paths[0]?.[5])]
  const magic=fixedTradition||(flexible.includes(h.profession)?h.tradition:c.magic)
  const castOptions=magic&&required<0?Object.keys(tables.castingVariants).filter(k=>!castingIssue(h.profession,magic,k)):[]
  const castingArchetype=castOptions.includes(h.classArchetype)?h.classArchetype:''
  const dedication=legend||seneschal?variant:required<0?castingArchetype:grants.splice(required,1)[0][0]
  if(legend)grants.push(['talent5140',abilities.talent5140[0]])
  if((primary==='Warpriest'||primary==='Battle Creed')&&simpleFavored(favoredWeapon(h)))
    grants.push([divineFeats.simplicity,abilities[divineFeats.simplicity][0]])
  if(seneschal&&h.level>=2)grants.push(['db/52QyoGaysrfBOy5H',abilities['db/52QyoGaysrfBOy5H'][0]])
  if(h.profession==='runesmith'&&h.level>=2)grants.push(['talent5178','Магическое ремесло'])
  if(h.profession==='summoner'&&firstEvolutions.includes(h.evolution))grants.push([h.evolution,abilities[h.evolution][0]])
  const impulses=h.profession==='kineticist'?gateImpulses(h,primary):null
  if(impulses)for(const id of impulses.chosen)grants.push([id,abilities[id][0]])
  const fixedFeat=defaultPath?c.fixedFeat:''
  const path=paths.map(x=>x[1]).join(' · ')||c.path||''
  const traits=legend?c.traits.filter(([name])=>name!==abilities.talent5212[0]):defaultPath?c.traits:[]
  // Some original class profiles already describe a path or a first-level feature.
  const described=(id,name)=>traits.some(([title,,key])=>key?key===id:title===name)
  const featureLines=features.filter(([,id,name])=>!described(id,name)).map(([n,k,name])=>[name,n+' ур.',k])
  const pathLines=paths.filter(([id,name])=>!described(id,name)).map(([k,name])=>[name,'Специализация',k])
  if(legend||seneschal){
    const [key,name]=tables.featRules[variant].primary
    pathLines.push([name,'Архетип класса',key])
  }
  if(castingArchetype){
    const [key,name]=tables.castingVariants[castingArchetype]
    pathLines.push([name,'Архетип класса',key])
  }
  const maestro=h.profession==='bard'&&(primary==='Maestro'||Object.values(h.study||{}).includes('maestro'))
  const spellAttribute=h.profession==='magus'?3:h.profession==='champion'?5:h.key
  return {...c,magic,castOptions,spellAttribute,fixedTradition,primary,maestro,chosen:paths,path,traits,grants,dedication,legend,seneschal,impulses,fixedFeat,keys,
    skills,trained,choice,baseSkill,divineSkill:choice===deitySkill||!!divine,traditionSkill,ranks,features,featureLines,pathLines,specialization}
}

export const kit={},armor={none:{...base.armor.none,category:'unarmored'}}
for(const [ref,w] of Object.entries(tables.weapons)){
  const key=ref.replace(/^gear\//,'')
  kit[key]={...w,...base.kit[key],finesse:w.traits.includes('finesse'),agile:w.traits.includes('agile')}
}
for(const [ref,a] of Object.entries(tables.armor)){
  const key=ref.replace(/^gear\//,'')
  armor[key]={...a,...base.armor[key],medium:a.category==='medium'}
}
kit.fist={name:'Кулак',ref:'attack',die:4,price:0,bulk:0,group:'brawling',category:'unarmed',agile:true,finesse:true,traits:['agile','finesse','nonlethal']}
export const spells={...classic}
for(const [id,[name,rank,trad,time,focus,attack,save,basic,dice,interval,heighten,rare,jobs]] of Object.entries(tables.magic)){
  const tradition=trad.map(k=>traditions[traditionKeys.indexOf(k)])
  // The text of the rule takes precedence when a pack's dice interval differs.
  const step=rankEffects[id]?.find(([n])=>n<0)?.[0]
  spells[id]={name,rank,tradition,time:time==='Reaction'?'Реакция':time,owner:focus?'focus':null,attack,basic,dice,interval:step?-step:interval,heighten,rare,jobs,
    save:({reflex:'Рефлекс',will:'Воля',fortitude:'Стойкость'})[save],brief:'',...classic[id]}
}
