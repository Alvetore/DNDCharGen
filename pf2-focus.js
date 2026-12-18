import {archetypeExtras,archetypeRules,classFocusGrants,focusGrants,futureSpells} from './pf2-tables.js'
import {abilities,classes,spells,traditions,traditionKeys} from './pf2-play.js'
import {hands,devotionOptions} from './pf2-spellcasting.js'

export const timeMage='db/bTQVvkEuPj9QAiAi'
const devout='db/jlLWz8e7PpLFt0Ed'
export const shadowSneak='db/N16lctDPZpvk9Khq'
const future='db/yg1ZTjHuSiQJFO0i',blessed='db/eBdajOzs8kiJDic2'
const shadowExpert=['db/C4m59yjuDmZLnTqu','db/F7Ao9p17ocf3JVvy']
const dedicationSlot=(picks,feat)=>Object.keys(picks).find(slot=>picks[slot]===feat)

export function hasHands(h,taken,picks,study){
  if(taken.has(blessed))return true
  if(h.profession==='champion'){
    const options=devotionOptions(h)
    return (options.includes(h.magic?.special)?h.magic.special:options[0])===hands
  }
  const slot=dedicationSlot(picks,devout)
  return !!slot&&study[slot+'_focusSpell']===hands
}

// Each dedication uses its own earlier spell source, even on a multiclass hero.
function sourceTraining(h,dedication){
  const slot=dedicationSlot(h.picks,dedication)
  return slot?{source:h.study[slot+'_source'],tradition:h.study[slot+'_tradition']}:null
}
export const timeTraining=h=>sourceTraining(h,timeMage)
export function futureList(h,job){
  return Object.values(h.picks).includes(future)&&timeTraining(h)?.source===job?futureSpells:[]
}
export function focusLocked(h,id){
  if(id.endsWith('_focusSpell')||id==='qiTradition')return !!h.magic?.focusUsed
  if(!id.endsWith('_source'))return false
  const rule=focusGrants[h.picks[id.slice(0,-7)]]
  if(!rule||rule.tradition)return false
  const source=h.study[id]
  const pool=source===h.profession?h.magic:h.magic?.archetypes?.[source]
  return !!(h.magic?.focusUsed||rule.dedication===timeMage&&futureList(h,source).length&&pool?.spent.some(k=>futureSpells.includes(k)))
}
const vindicator=h=>h.profession==='ranger'&&h.paths['ranger-hunters-edge']==='db/QOOwC3S41CKGkxlN'
const schoolOptions=job=>classes[job].paths[0][1]
const qiTraditions=['divine','occult']
const traditionName=key=>traditions[traditionKeys.indexOf(key)]

// Beastmaster borrows two ranger feats with a smaller list of choices.
function focusRule(h,feat,slot,study){
  if(archetypeExtras[feat]&&!slot.endsWith('_class')&&extraPath(h,slot,feat))return focusGrants[feat]
  const rule=classFocusGrants[feat]
  if(!rule)return focusGrants[feat]
  const {job,mode}=rule
  if(!mode)return rule
  const fields=Object.keys(study).filter(id=>id.endsWith(mode==='extra'?'_path':'_branch'))
  const paths=schoolOptions(job).filter(([key])=>mode==='any'||fields.some(id=>study[id]===key))
  const options=paths.flatMap(row=>row[7].slice(0,1))
  return {job,spells:[...new Set(options)]}
}
export function focusChoices(h,feat,slot,study){
  const rule=focusRule(h,feat,slot,study)
  if(!rule)return
  const options=feat===devout?devotionOptions(h):rule.spells
  const prior=new Set(Object.entries(study).filter(([field])=>field.endsWith('_focusSpell')).map(([,value])=>value))
  return options.filter(key=>!prior.has(key))
}
export function studyFocus(h,feat,slot,study,training){
  const rule=focusRule(h,feat,slot,study)
  if(!rule||!rule.job&&!archetypeExtras[feat]&&rule.spells.length===1)return
  if(rule.job==='monk'&&!study.qiTradition){
    const key=qiTraditions.includes(h.study?.qiTradition)?h.study.qiTradition:qiTraditions[0]
    study.qiTradition=key
    training.push({slot:slot.replace(/_class$/,''),id:'qiTradition',key,label:'Традиция ки',attribute:true,list:qiTraditions.map(t=>[t,traditionName(t)])})
  }
  const id=slot+'_focusSpell'
  const list=focusChoices(h,feat,slot,study)
  if(!list.length)return
  const key=list.includes(h.study?.[id])?h.study[id]:list[0]
  study[id]=key
  training.push({slot:slot.replace(/_class$/,''),id,key,label:(rule.name||abilities[feat][0])+' · фокусировка',spell:true,list:list.map(k=>[k,spells[k].name])})
}

// Resolve from validated feats only. Repeated grants share one spell and one pool.
export function featFocus(h){
  const grants=new Map()
  if(vindicator(h)){
    const [feat,name,,,,,,[spell]]=schoolOptions('ranger').find(row=>row[2]==='Vindicator')
    grants.set(spell,{feat,name,job:'ranger',attribute:4,tradition:traditionName('divine')})
  }
  const entries=[['classFeat1',h.classFeat],['bonusClass1',h.bonusClass]]
  if(h.level>=2&&!h.picks.classFeat2)entries.push(['classFeat2',h.secondFeat])
  for(const [slot,key] of Object.entries(h.picks)){
    entries.push([slot,key])
    if(h.study[slot+'_class'])entries.push([slot+'_class',h.study[slot+'_class']])
  }
  for(const [slot,feat] of entries){
    if(!feat)continue
    const rule=focusRule(h,feat,slot,h.study)
    if(!rule)continue
    const chosen=rule.job||archetypeExtras[feat]||rule.spells.length>1
    const key=chosen?h.study[slot+'_focusSpell']:rule.spells[0]
    if(!rule.spells.includes(key)||grants.has(key))continue
    if(rule.job){
      const {job}=rule
      let tradition=classes[job].magic
      if(job==='monk')tradition=traditionName(h.study.qiTradition)
      if(job==='ranger')tradition=traditionName(vindicator(h)?'divine':'primal')
      if(job==='sorcerer'){
        const source=Object.keys(h.picks).find(id=>abilities[h.picks[id]]?.[7]===job)
        const branch=schoolOptions(job).find(row=>row[0]===h.study[source+'_branch'])
        tradition=traditionName(branch?.[5]||h.study[source+'_tradition'])
      }
      const attribute=job==='monk'||job==='ranger'?4:job==='magus'?3:classes[job].keys[0]
      if(tradition)grants.set(key,{name:classes[job].name,job,attribute,feat,tradition})
      continue
    }
    const training=rule.tradition?null:sourceTraining(h,rule.dedication)
    const tradition=traditionName(rule.tradition||training?.tradition)
    if(tradition)grants.set(key,{name:rule.name,feat,tradition,source:training?.source})
  }
  return grants
}
export function focusProficiency(h,c,grants=featFocus(h)){
  const expert=Object.values(h.picks).some(k=>shadowExpert.includes(k))
  const classRank=['monk','ranger'].includes(h.profession)&&[...grants.values()].some(g=>g.job===h.profession)?c.ranks[h.profession]:0
  return Math.max(classRank,expert?2:Number(!!grants.size))
}

// Class feats borrowed through an archetype keep their original keys and articles.
export function extraPath(h,slot,k,dedications){
  const extra=archetypeExtras[k]
  if(!extra)return
  const paths=archetypeRules[k]?.paths
  if(paths){
    const available=paths.filter(id=>dedications?dedications.has(abilities[id][3]):Object.values(h.picks).includes(id))
    if(available.length&&(!abilities[k][3].includes(h.profession)||slot.startsWith('archetypeFeat')||
      Number(slot.match(/\d+$/)?.[0])>=extra[1]&&available.includes(paths[1])))
      return abilities[available.includes(h.study[slot+'_master'])?h.study[slot+'_master']:available[0]][3]
  }
  if(!slot.startsWith('archetypeFeat')&&abilities[k][3].includes(h.profession))return
  return abilities[extra[0]][3]
}
