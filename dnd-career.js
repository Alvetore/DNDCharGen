import {classes,feats} from './catalog.js'

import {azerothJobs,azerothFolk,azerothFeats,hunterFamilies,beasts,petBenefits} from './dnd-azeroth.js'
import {warcraft} from './dnd-atlas.js'
import {facts} from './dnd-facts.js'
import {species} from './species.js'

export const wowJobs=azerothJobs.map(job=>{
  const base=classes.find(c=>c.id===job.id)
  const name=warcraft.find(row=>row[0]===job.path)[1]
  if(job.heroic){
    const subclassFeatures=job.evoker?base.sub.find(s=>s.name==='Драконье чародейство').features.map(f=>
      f[2]==='feature.draconic-sorcery.draconic-spells'?[3,'Заклинания пробудителя','feature.evoker-spells']:f):job.subclassFeatures
    const sub=job.specializations.map((name,i)=>({name,features:subclassFeatures,draconic:!!job.evoker,
      gifts:job.spells.flatMap(([l,common,...choices])=>[[l,common],[l,choices[i]]])}))
    const features=job.demonHunter?base.features.map(f=>f[2]==='feature.feral-senses'?[18,'Улучшенное призрачное зрение','feature.improved-spectral-sight']:f):base.features
    const gear=job.demonHunter?base.gear.map(s=>s.replace('Друидическая фокусировка (веточка омелы)','Магическая фокусировка (кристалл)')):base.gear
    return {...base,...job,sub,features,gear,name,art:classes.indexOf(base),baseName:base.name}
  }
  const sub=job.sub?.map(s=>({...s,gifts:base.sub.find(t=>t.name===s.name)?.gifts||[]}))||base.sub
  const features=job.shaman?base.features.map(f=>f[2]==='feature.primal-knowledge'?[3,'Тотемы','feature.totems']:f):job.features||base.features
  return {...base,...job,sub,features,name,art:classes.indexOf(base),baseName:base.name,deathKnight:job.path.endsWith('death-knight')}
})
export const wowFolk=azerothFolk.map(r=>({...r,lineage:'Наследие Азерота',options:r.variants.length>1?r.variants.map(x=>x.name):undefined}))
export const wowFeats=azerothFeats
export const wowSpells=warcraft.filter(t=>t[2]==='Заклинания').map(([key,name,,detail,fields,text])=>({
  id:key.slice(7),name,en:text.split(' · ')[0],level:parseInt(detail)||0,school:detail.split(' · ')[1],classes:fields.Класс?.split(', ')||[],
  wow:true,info:[fields.Сотворение,fields.Эффект,fields.Спасбросок,facts[key]?.[0].Длительность?.includes('Концентрация')&&'Концентрация'].filter(Boolean).join(' · ')
}))
// Older heroes used one switch for both catalogues. Keep their numeric indices intact.
export const jobCatalog=h=>(h.wowJob??h.wow)?wowJobs:classes
export const raceCatalog=h=>(h.wowRace??h.wow)?wowFolk:species
export function toggleWarcraft(h){
  h.wowJob=jobCatalog(h)===wowJobs
  h.wowRace=raceCatalog(h)===wowFolk
  h.wow=!h.wow
}
export const jobFor=h=>jobCatalog(h)[h.job]
// A class's rules ID owns its level table, resources and choice keys. The
// full path keeps each Azeroth variant distinct in saves and in the editor.
export const jobKey=c=>c.path||c.id
export const careerJobs=[...classes,...wowJobs]
const byKey=new Map(careerJobs.map(c=>[jobKey(c),c]))
export function levelChoices(h,d,level){
  return careerJobs.filter(c=>(!c.path||h.wow||d.jobs.some(j=>j.c===c))&&
    !d.jobs.some(j=>j.id===c.id&&j.c!==c&&
      (j.c===d.c||j.levels>1||h.path[level-2]!==jobKey(j.c))))
}
export function raceFor(h){
  if(raceCatalog(h)===species)return species[h.race]
  const r=wowFolk[h.race],line=r.variants[h.line]||r.variants[0]
  return {...r,...line,name:r.name,story:'Азерот · '+line.name,traits:line.traits}
}

const requirements={barbarian:[0],bard:[5],fighter:[0,1],wizard:[3],druid:[4],cleric:[4],warlock:[5],monk:[1,4],
  paladin:[0,5],rogue:[1],ranger:[1,4],sorcerer:[5],artificer:[3],pugilist:[0]}
const stats=['Сил','Лов','Тел','Инт','Мдр','Хар']
const anyStat=(c,scores)=>c.id==='fighter'?requirements[c.id].some(i=>scores[i]>=13):requirements[c.id]?.every(i=>scores[i]>=13)
export function classRequirement(c,scores){
  if(anyStat(c,scores))return ''
  const list=requirements[c.id]
  return list?list.map(i=>stats[i]).join(c.id==='fighter'?' или ':' и ')+' 13+':'Только основной класс'
}
export function normalizePath(h){
  const primary=jobKey(jobFor(h))
  h.path=Array.isArray(h.path)?h.path.slice(0,h.level-1).map(k=>byKey.has(k)?k:primary):[]
  while(h.path.at(-1)===primary)h.path.pop()
}
function hunterCompanion(h,level){
  const family=hunterFamilies.find(f=>f.name===h.choices.classPet)||hunterFamilies.find(f=>f.name==='Волк')
  const form=family.forms.includes(h.choices.classPetForm)?h.choices.classPetForm:family.forms[0]
  const bond=h.choices.classHunter!=='Выживание'
  const specialized=bond&&level>=6
  const nearby=h.choices.classPetRange!=='far'
  const active=specialized&&nearby
  return {family,form,beast:beasts[form],bond,specialized,nearby,benefit:specialized?petBenefits[family.spec]:null,
    speedBonus:active&&family.spec==='Хитрость'?10:0,hpBonus:active&&family.spec==='Упорство'?level:0}
}
export function progression(h){
  const primary=jobFor(h),jobs=[],steps=[],counts={}
  for(let i=0;i<h.level;i++){
    const c=i&&h.path?.[i-1]?byKey.get(h.path[i-1]):primary
    const id=c.id
    counts[id]=(counts[id]||0)+1
    let job=jobs.find(j=>j.id===id)
    if(job&&job.c!==c)throw Error('«'+job.c.name+'» и «'+c.name+'» используют один базовый класс. Оставьте только один вариант в распределении уровней.')
    if(!job){
      const choice=i?h.choices['sub_'+id]:h.subclass
      job={c,id,subclass:Number.isInteger(choice)&&c.sub[choice]?choice:0,levels:0}
      jobs.push(job)
    }
    const level=++job.levels
    job.sub=level>=(c.deathKnight?1:3)?c.sub[job.subclass]:null
    steps.push({c,level,sub:job.sub})
  }
  for(const job of jobs){
    const {c,levels:l,sub}=job
    job.row=Object.fromEntries(c.labels.filter(k=>!k.startsWith('Ячейки заклинаний на')).map((k,i)=>[k,c.levels[l-1][i]]))
    // Death Knight recommendations repeat the class features for the
    // same levels. Show each choice once, using the specialization entry.
    const base=c.deathKnight&&sub?c.features.filter(([n,name])=>!sub.features.some(f=>f[0]===n&&f[1]===name)):c.features
    job.features=[...base,...(sub?.features||[])].filter(x=>x[0]<=l).sort((a,b)=>a[0]-b[0])
    if(c.hunter&&sub?.name==='Повелитель зверей'){
      job.pet=hunterCompanion(h,l)
      if(job.pet.specialized)job.features=job.features.map(f=>f[2]==='feature.roving'?[6,'Специализация питомца','feature.pet-specialization']:f)
    }
  }
  return {jobs,steps,counts}
}
export const thirdCaster=sub=>['Мистический рыцарь','Мистический ловкач','Мистический воин'].includes(sub?.name)
export function casterType(c,sub){
  if(thirdCaster(sub))return 3
  if(['ranger','paladin','artificer'].includes(c.id))return 2
  if(c.id==='warlock')return 'pact'
  if(c.labels.includes('Подготовленные заклинания'))return 1
  return 0
}
export function combineMagic(jobs,parts){
  const casters=jobs.filter(j=>j.type&&j.type!=='pact')
  const pact=jobs.find(j=>j.type==='pact')
  const main=parts[0]
  for(const part of parts.slice(1)){
    main.groups.push(...part.groups)
    main.sources.push(...part.sources)
  }
  if(jobs.length===1)return main
  if(pact)main.pact=pact.slots
  if(casters.length<=1)main.slots=casters[0]?.slots||[]
  else{
    const level=casters.reduce((n,j)=>n+(j.type===3?Math.floor(j.levels/3):Math.ceil(j.levels/j.type)),0)
    main.slots=classes.find(c=>c.id==='wizard').levels[level-1].slice(2).map(Number).filter(Boolean)
  }
  return main
}
export function extraTraining(training,c,sub,order){
  // Only the proficiencies listed for a later class. Starting equipment and saves stay with the first.
  if(['barbarian','fighter','paladin','ranger'].includes(c.id))training.martial=true
  if(['bard','rogue','pugilist','fighter','paladin','ranger','artificer','cleric','druid'].includes(c.id))training.light_armor=true
  if(['fighter','paladin','ranger','artificer','cleric'].includes(c.id))training.medium_armor=true
  if(['barbarian','fighter','paladin','ranger','artificer','cleric','druid'].includes(c.id))training.shield=true
  if(sub?.name==='Коллегия доблести')training.martial=training.medium_armor=training.shield=true
  if(sub?.name==='Боевой кузнец')training.martial=true
  if(sub?.name==='Бронник')training.heavy_armor=true
  if(!order&&['cleric','druid'].includes(c.id)){
    training.martial=true
    training[c.id==='druid'?'medium_armor':'heavy_armor']=true
  }
}
const armorNeeds={334:'medium_armor',335:'heavy_armor',341:'medium_armor',342:'light_armor',353:'shield'}
const armorName={light_armor:'лёгкие доспехи',medium_armor:'средние доспехи',heavy_armor:'тяжёлые доспехи',shield:'щиты'}
const featNeeds={394:'Посвящённый Культа дракона',395:'Птенец Изумрудного анклава',398:'Агент Арфистов',399:'Агент Альянса лордов',401:'Новичок Латной перчатки',
  402:'Новобранец Пурпурного дракона',403:'Искра чаропламени',404:'Бандит Жентарима',523:'Друг-фамильяр',528:'Посвящённый в магию',529:'Друг-фамильяр',530:'Друг-фамильяр',533:'Друг-фамильяр'}
const marks=feats.filter(f=>f.kind==='dragonmark').map(f=>f.name)
const byNumber=new Map(feats.map(f=>[parseInt(f.id),f.name]))
const abilityNames=['STR','DEX','CON','INT','WIS','CHA']
export function featRequirement(f,scores,traits,training,magic){
  const id=parseInt(f.id)
  const indices=f.need.filter(k=>k.startsWith('requires.ability.')).map(k=>abilityNames.indexOf(k.slice(-3)))
  if(indices.length&&!indices.some(i=>scores[i]>=13))return indices.map(i=>stats[i]).join(' или ')+' 13+'
  if(id===382&&magic==='pact')return 'Сотворение заклинаний'
  if((id===532||f.need.includes('requires.spellcasting'))&&!magic)return 'Сотворение заклинаний или Магия договора'
  if(id>=544&&id<=547&&(scores[1]<13||scores[4]<13))return 'Лов и Мдр 13+'
  if(armorNeeds[id]&&!training[armorNeeds[id]])return 'Тренированность · '+armorName[armorNeeds[id]]
  if(id===402&&training.martial||id===403&&magic)return ''
  if(id===465&&!marks.some(t=>traits.includes(t)))return 'Драконья метка'
  const need=id>=452&&id<=464?byNumber.get(id-13):featNeeds[id]
  if(need&&!traits.some(t=>t===need||t.startsWith(need+' (')))return need+(id===402?' или воинское оружие':id===403?' или магия класса':'')
  return ''
}
