import {craftRank} from './pf2-tactics.js'
import {classLore} from './pf2-disciplines.js'
import {equipmentRanks} from './pf2-effects.js'
import {benefits,archetypeRules} from './pf2-tables.js'
import {skills} from './pf2-data.js'
import {abilities,byKind,classInfo,classes,peoples,versatileHeritages} from './pf2-play.js'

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
function pathFor(key,dedications){
  const shared=archetypeRules[key]?.paths
  if(!shared)return abilities[key][3]
  const paths=shared.map(id=>abilities[id][3]).filter(tag=>dedications.has(tag))
  return paths.find(tag=>dedications.get(tag)<2)||paths[0]
}
function eligible(h,slot,k,taken,dedications,ranks,mods,picks){
  const a=abilities[k],bonus=benefits[k],rule=archetypeRules[k]
  if(!a||taken.has(k)&&!bonus?.mastery)return false
  const [,level,kind,tags]=a
  if(level>slot.level)return false
  if(kind==='Посвящение'||kind==='Архетип'){
    // Preserve legacy class slots that previously offered skill feats.
    const legacy=slot.label==='Класс'&&h.picks?.[slot.id]===k
    if(!tags||(rule?.skill?!legacy&&!['Навык','Общая'].includes(slot.label):slot.label!=='Класс'))return false
    if(bonus?.resiliency&&classes[h.profession].hp>bonus.resiliency)return false
    if(bonus?.mastery&&(!Object.values(ranks).includes(1)||!Object.values(ranks).includes(2)||Object.values(picks).filter(v=>v===k).length>=5))return false
    if(rule?.trained&&!ranks[rule.trained]||rule?.legendary&&ranks[rule.legendary]!==4)return false
    if(rule?.expert||rule?.heavy){
      const at={...h,level:slot.level,picks}
      const prof=equipmentRanks(at,classInfo(at),taken.has('talent5120'))
      if(taken.has('talent5130')){
        const key={'Стойкость':'fortitude','Рефлекс':'reflex','Воля':'will','Внимание':'perception'}[h.acumen]
        if(key)prof[key]=Math.max(prof[key],2)
      }
      if(rule.heavy&&!prof.heavy||rule.expert&&!rule.expert.some(stat=>prof[stat]>=2))return false
    }
    if(kind==='Посвящение'){
      if(a[7]===h.profession||dedications.has(tags)||[...dedications.values()].some(n=>n<2))return false
    }else if(!dedications.has(pathFor(k,dedications)))return false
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
  const study={},training=[],scaling=new Set()
  const promote=(k,rank)=>{ranks[k]=Math.max(ranks[k]||0,rank)}
  const autoRank=n=>n>=15?4:n>=7?3:2
  // Only training earned before a slot may satisfy its requirements.
  function grant(k,n,slot){
    const bonus=benefits[k]
    for(const [skill,rank] of Object.entries(bonus?.skills||{})){
      if(rank==='scale')scaling.add(skill)
      promote(skill,rank==='scale'?autoRank(n):rank)
    }
    for(const skill of bonus?.improve||[])promote(skill,ranks[skill]?2:1)
    const choices=[...(bonus?.choose||[])]
    for(const skill of abilities[k]?.[6]||[]){
      if(ranks[skill]&&abilities[k][2]==='Посвящение')choices.push([])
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
      const mods=modifiers(h,race,n)
      const list=byKind.Навык.filter(key=>!taken.has(key)&&abilities[key][1]<=n&&meetsRequirements(key,taken,ranks,mods)
        &&(!bonus.mastery||abilities[key][4].some(([skill])=>selected.includes(skill))))
      const key=list.includes(h.study?.[id])?h.study[id]:''
      if(key){study[id]=key;taken.add(key);lines.push([abilities[key][0],'От черты · '+abilities[k][0],key])}
      training.push({id,slot,list,key,label:'Черта навыка',feat:true})
    }
  }
  for(const key of [h.classFeat,h.bonusClass])if(key)grant(key,1,'first')
  if(c.features.some(([n,key])=>n===1&&key==='block')||c.primary==='Warpriest')taken.add('talent5212')
  for(let n=2;n<=h.level;n++){
    if(h.profession==='commander'||h.profession==='necromancer'){
      for(const [key,rank] of classLore(h,n))ranks[key]=Math.max(ranks[key]||0,rank)
    }
    if(h.profession==='inventor')ranks.Ремесло=Math.max(ranks.Ремесло||0,craftRank(n))
    for(const skill of scaling)promote(skill,autoRank(n))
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
      const valid=k=>Object.hasOwn(abilities,k)&&eligible(h,slot,k,taken,dedications,ranks,mods,picks)
      if(query===slot.id){
        const groups=slot.label==='Класс'?['Класс','Посвящение','Архетип']:slot.label==='Общая'?['Общая','Навык','Архетип']:slot.label==='Навык'?['Навык','Архетип']:[slot.label]
        return groups.flatMap(kind=>byKind[kind]).filter(valid)
      }
      const key=h.picks?.[slot.id]
      if(typeof key!=='string'||!valid(key)){
        if(n===2&&slot.label==='Класс'&&h.secondFeat){taken.add(h.secondFeat);grant(h.secondFeat,n,slot.id)}
        continue
      }
      const [name,,kind,tag]=abilities[key]
      if(kind==='Посвящение')dedications.set(tag,0)
      if(kind==='Архетип'){
        const path=pathFor(key,dedications)
        dedications.set(path,dedications.get(path)+1)
      }
      grant(key,n,slot.id)
      picks[slot.id]=key
      taken.add(key)
      lines.push([name,n+' ур. · '+kind,key])
    }
  }
  return query?[]:{ranks,increases,picks,steps,lines,timeline,study,training}
}
