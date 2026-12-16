// Resolve validated choices only. Runtime data contains no executable rule expressions.
import {benefits,archetypeRules,campaignFeats} from './pf2-tables.js'
import {abilities,classes,heritageOf} from './pf2-play.js'
import {damageTypes,physical,speeds} from './pf2-bonds.js'
import {resist} from './pf2-tactics.js'

export const talents={
  reactiveShield:'db/w8Ycgeq2zfyshtoS',quickBlock:'db/pRqcm5P2ZFihSpVI',reflexShield:'db/dHUoQVzDa9Cf4QCG',
  shieldStride:'db/tHqlcgcxHXzqLHPZ',nimble:'db/dNH8OHEvx3vI9NBQ',sneak:'db/bCAvo59b5RyW12iI',
  reactiveStrike:'db/OqU6QXkMrZqToEEi',monk:'db/renUpSO6MJXPSXow'
}
export const damageNames={...damageTypes,force:'силовой урон',mental:'ментальный',bleed:'кровотечение',precision:'точный урон','cold-iron':'холодное железо',
  'persistent-damage':'продолжительный урон','all-damage':'любой урон'}
export const scarTypes=['acid','cold','electricity','fire','force','sonic','vitality','void']
export const scarLore=key=>key==='force'?'Силовая энергия':key?damageNames[key][0].toUpperCase()+damageNames[key].slice(1):''
const lingeringChill='db/douVMHDuQQv8U8aq'
const senses={scent:'Обоняние',lifesense:'Чувство жизни',tremorsense:'Виброчувствительность',wavesense:'Чувство волн',motion:'Чувство движения'}
export const visionNames=['Обычное','Сумеречное зрение','Ночное зрение','Высшее ночное зрение']
const strongest=(map,key,v)=>{if(v>0)map[key]=Math.max(map[key]||0,v)}
const each=(o,fn)=>{for(const [k,v] of Object.entries(o||{}))fn(k,v)}
export function hpBonus(h){
  const feats=Object.values(h.picks)
  let hp=0
  for(const key of feats){
    const bonus=benefits[key]
    if(bonus?.resiliency&&classes[h.profession].hp<=bonus.resiliency){
      const path=abilities[key][3]
      const count=feats.filter(k=>abilities[k]?.[3]===path&&!archetypeRules[k]?.skill).length
      hp+=3*(h.freeArchetype?Math.min(count,Math.floor(h.level/2)):count)
    }
    if(bonus?.hp)hp+=bonus.hp==='level'?h.level:bonus.hp
  }
  return hp
}
export function equipmentRanks(h,c,armorTraining){
  const ranks={...c.ranks}
  if(heritageOf(h).martial){
    strongest(ranks,'simple',1)
    strongest(ranks,'martial',1)
  }
  function trainArmor(){
    const category=['light','medium','heavy'].find(k=>!ranks[k])
    if(category)ranks[category]=h.level>=13?2:1
  }
  if(armorTraining&&!Object.values(h.picks).includes('talent5120'))trainArmor()
  for(const [id,key] of Object.entries(h.picks)){
    if(key==='talent5120')trainArmor()
    const bonus=benefits[archetypeRules[key]?.classFeat?h.study?.[id+'_class']:key]
    each(bonus?.ranks,(stat,value)=>strongest(ranks,stat,value))
    if(bonus?.scaleArmor){
      const rank=bonus.heavyRage?c.ranks.medium:Math.max(c.ranks.light,c.ranks.medium,c.ranks.heavy)
      for(const type of Object.keys(bonus.ranks))strongest(ranks,type,rank)
    }
    if(bonus?.weaponExpertise&&c.features.some(x=>x[1]==='db/9XLUh9iMepZesdmc')){
      strongest(ranks,'advanced',2)
      strongest(ranks,'martial',2)
    }
    if(bonus?.armor){
      const rank=Math.max(1,c.ranks.light,c.ranks.medium,c.ranks.heavy,h.level>=13&&c.ranks.unarmored>=2?2:1)
      const grants=ranks.light&&ranks.medium?['heavy']:['light','medium']
      for(const type of grants)strongest(ranks,type,rank)
    }
  }
  return ranks
}
const distance=(value,speed)=>value==='speed'?speed:value==='min30'?Math.max(30,speed):value==='half'?Math.floor(speed/2):value
const magnitude=(v,n,con)=>v==='level'?n:v==='half'?Math.floor(n/2):v==='halfMin'?Math.max(1,Math.floor(n/2)):v==='con3'?3+con:v
export function passives(h,feats,armor,con){
  const ancestry=[h.ancestryFeat,...Object.values(h.picks).filter(k=>abilities[k]?.[2]==='Народ')]
  const keys=[...feats,...new Set(ancestry),...h.worn],n=h.level
  const summary={resistances:{},weak:{},senses:{},movement:[],vision:0,perception:0,saves:0,poisonSave:0,
    speed:0,ancestrySpeed:0,initiative:0,improvise:0,languages:0,language:[],reactiveShield:feats.includes(talents.reactiveShield)}
  strongest(summary.resistances,'physical',resist(h,armor))
  if(h.energyScar)strongest(summary.resistances,h.energyScar,magnitude('halfMin',n,con))
  if(n>=campaignFeats[lingeringChill].level&&h.campaignFeats.includes(lingeringChill))
    strongest(summary.resistances,'cold',magnitude('half',n,con))
  const heritage=heritageOf(h)
  each(heritage.resist,(key,v)=>strongest(summary.resistances,key,magnitude(v,n,con)))
  each(heritage.senses,(key,v)=>strongest(summary.senses,key,v))
  if(heritage.resistOptions?.includes(h.heritageResist))strongest(summary.resistances,h.heritageResist,magnitude('halfMin',n,con))
  for(const k of keys){
    const b=benefits[k]
    if(!b)continue
    for(const key of ['vision','perception','saves','poisonSave','speed','initiative','ancestrySpeed'])strongest(summary,key,b[key])
    const repeated=ancestry.indexOf(k)!==ancestry.lastIndexOf(k)
    if(b.improveVision)summary.improveVision=repeated?2:1
    if(b.unarmoredSpeed&&armor.category==='unarmored')strongest(summary,'speed',b.unarmoredSpeed)
    if(b.reactiveShield)summary.reactiveShield=true
    if(b.heavyRage)summary.heavyRage=true
    if(b.improvise)summary.improvise=n
    if(b.languages)summary.languages+=b.languages
    if(b.language)summary.language.push(b.language)
    if(b.seaGremlin&&(heritage.en==='Haniver Gremlin'||repeated))summary.movement.push({swim:25})
    else if(b.repeatFlight&&repeated)summary.movement.push({fly:35})
    else if(b.move)summary.movement.push(b.move)
    each(b.senses,(key,v)=>strongest(summary.senses,key,v))
    each(b.resist,(key,v)=>strongest(summary.resistances,key,magnitude(v,n,con)))
    each(b.weak,(key,v)=>strongest(summary.weak,key,magnitude(v,n,con)))
    if(b.choice?.[0]==='energy'&&b.choice[2].includes(h.itemChoices[k]))strongest(summary.resistances,h.itemChoices[k],b.choice[1])
  }
  return summary
}
export function finishMovement(summary,move,speed){
  for(const entry of summary.movement)each(entry,(key,v)=>strongest(move,key,distance(v,speed)))
}
export function damageAdjustment(d,type,intercept=false){
  const {resistances:r,weak}=d.passive
  const body=physical.includes(type)||type==='physical'
  const key=intercept&&!body?'physical':type
  const reduction=Math.max(r['all-damage']||0,body?r.physical||0:0,Object.hasOwn(r,key)?r[key]:0)
  return (Object.hasOwn(weak,key)?weak[key]:0)-reduction
}
export function defenseNotes({resistances,weak}){
  const parts=[]
  each(resistances,(k,v)=>parts.push(damageNames[k]+' −'+v))
  each(weak,(k,v)=>parts.push(damageNames[k]+' +'+v))
  return parts.join(' · ')
}
export const senseLabels=values=>Object.entries(values||{}).map(([k,v])=>senses[k]+' '+v+' фт.')
export function itemNotes(k,chosen){
  const b=benefits[k],parts=[]
  if(!b)return ''
  if(b.choice){
    const [mode,v]=b.choice
    const name=mode==='energy'?damageNames[chosen]||'энергия':chosen||'навык'
    parts.push(name+(mode==='energy'?' −':' +')+v)
  }
  if(b.resist)parts.push(defenseNotes({resistances:b.resist}))
  if(b.vision)parts.push(visionNames[b.vision])
  parts.push(...senseLabels(b.senses))
  each(b.move,(key,v)=>parts.push(speeds[key]+' · '+({speed:'как наземная',min30:'как наземная, от 30 фт.',half:'½ наземной'}[v]||v+' фт.')))
  if(b.language)parts.push('Язык · '+b.language)
  if(b.languages)parts.push('Языки +'+b.languages)
  if(b.recovery)parts.push('СЛ восстановления −'+b.recovery)
  return parts.join(' · ')
}
