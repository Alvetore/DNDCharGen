import {craftRank} from './pf2-tactics.js'
import {classLore} from './pf2-disciplines.js'
import {skills} from './pf2-data.js'
import {abilities,byKind,classes,peoples,versatileHeritages} from './pf2-play.js'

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
  for(const [field,label] of [['classFeat','Класс'],['skillFeat','Навык'],['generalFeat','Общая'],['ancestryFeat','Народ']]){
    for(const level of schedule[field]){
      if(level>h.level||level<3&&!(level===2&&field==='classFeat'))continue
      result.push({id:field+level,level,label})
    }
  }
  return result.sort((a,b)=>a.level-b.level)
}
export function meetsRequirements(k,taken,ranks,mods){
  return abilities[k][4].every(([key,min])=>key===undefined||(
    min===undefined?taken.has(key):typeof key==='number'?mods[key]>=min:(ranks[key]||0)>=min))
}
function eligible(h,slot,k,taken,dedications,ranks,mods){
  const a=abilities[k]
  if(!a||taken.has(k))return false
  const [,level,kind,tags]=a
  if(level>slot.level)return false
  if(kind==='Посвящение'||kind==='Архетип'){
    if(slot.label!=='Класс'||!tags)return false
    if(kind==='Посвящение'){
      if(a[7]===h.profession||dedications.has(tags)||[...dedications.values()].some(n=>n<2))return false
    }else if(!dedications.has(tags))return false
  }else{
    if(slot.level===2||kind!==slot.label&&!(kind==='Навык'&&slot.label==='Общая'))return false
    if(kind==='Класс'&&!tags.includes(h.profession))return false
    if(kind==='Народ'){
      const heritage=peoples[h.ancestry].heritages[h.heritage]||versatileHeritages[h.heritage]
      if(!tags.some(x=>x===h.ancestry||x===heritage.kin||x===h.heritage||x===heritage.en?.toLowerCase()))return false
    }
  }
  return meetsRequirements(k,taken,ranks,mods)
}

// Rebuild in acquisition order. Never let a later promotion unlock an earlier feat.
export function advancement(h,c,learned,race,query){
  const ranks=Object.fromEntries(learned.trained.map(k=>[k,1]))
  if(learned.expert)ranks[learned.expert]=2
  const increases={},picks={},steps=[],lines=[]
  const taken=new Set([h.ancestryFeat,h.classFeat,h.bonusClass,h.bonusGeneral,...learned.lines.map(x=>x[2]),...c.grants.map(x=>x[0])])
  if(h.heritage==='versatile')taken.add(h.general)
  const dedications=new Map(),timeline=slots(h)
  const options=[...new Set([...Object.keys(skills),...learned.trained])]
  const acrobat='db/aFygWxgSv82WyCsl'
  const acrobatRank=n=>n>=15?4:n>=7?3:2
  for(let n=2;n<=h.level;n++){
    if(h.profession==='commander'||h.profession==='necromancer'){
      for(const [key,rank] of classLore(h,n))ranks[key]=Math.max(ranks[key]||0,rank)
    }
    if(h.profession==='inventor')ranks.Ремесло=Math.max(ranks.Ремесло||0,craftRank(n))
    if(taken.has(acrobat))ranks.Акробатика=Math.max(ranks.Акробатика||0,acrobatRank(n))
    if(h.heritage==='skilled'&&n===5&&h.skilled)ranks[h.skilled]=Math.max(2,ranks[h.skilled]||0)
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
    for(const slot of timeline){
      if(slot.level!==n)continue
      const mods=modifiers(h,race,n)
      const valid=k=>Object.hasOwn(abilities,k)&&eligible(h,slot,k,taken,dedications,ranks,mods)
      if(query===slot.id){
        const groups=slot.label==='Класс'?['Класс','Посвящение','Архетип']:slot.label==='Общая'?['Общая','Навык']:[slot.label]
        return groups.flatMap(kind=>byKind[kind]).filter(valid)
      }
      const key=h.picks?.[slot.id]
      if(typeof key!=='string'||!valid(key)){
        if(n===2)taken.add(h.secondFeat)
        continue
      }
      const [name,,kind,tag,,,trained]=abilities[key]
      if(kind==='Посвящение')dedications.set(tag,0)
      if(kind==='Архетип')dedications.set(tag,dedications.get(tag)+1)
      for(const skill of trained)ranks[skill]=Math.max(1,ranks[skill]||0)
      if(key===acrobat)ranks.Акробатика=Math.max(ranks.Акробатика||0,acrobatRank(n))
      picks[slot.id]=key
      taken.add(key)
      lines.push([name,n+' ур. · '+kind,key])
    }
  }
  return query?[]:{ranks,increases,picks,steps,lines,timeline}
}
