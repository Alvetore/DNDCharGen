import {readThresholds,thresholds,gatesAt,restoreGateStudy,junctionBonus} from './pf2-gates.js'
import {conditions as conditionRows} from './pf2-reference.js'
import {tactics,editTactic,craftRank,driveBonus,boostAllowed,exposed,guardReaction,expireWood,resetTactics,tickTactics,performTactic,undoTactic,readTactic} from './pf2-tactics.js'
import {normalizePartners,partnerAction,readPartnerAction,undoPartner,additionalCompanion,beastmaster,family,reborn,lord,migrateUndead} from './pf2-companions.js'
import {firstEvolutions,familiarHas,physical} from './pf2-bonds.js'
import {disciplines,normalizeDiscipline,selectDiscipline,disciplineMoves,useDiscipline,readDiscipline,undoDiscipline,tickDiscipline,restDiscipline,activeIkon,classLore} from './pf2-disciplines.js'
import {battleState,classMoves,classCombat,classRank,classActionAllowed,classSpeed,classResources,activePath,preyDice,strikeWeapon,sneakWeapon,animalAttacks,
  startClassAction,finishClassAction,undoClassAction,readClassFields,endRage,endPsyche,tickBattle} from './pf2-combat.js'
import {benefits,campaignFeats,deities,domains,featRules,philosophies,castingVariants} from './pf2-tables.js'
import {membershipStatus,readMemberships,membershipConflict,suspendDatedChoices,readEvents,eventConflict} from './pf2-membership.js'
import {profileChoices,validProfileField,normalizeProfile,readSpoken,validLanguage,profileStatus,selectedLanguages,canonicalLanguage,nativeLanguages} from './pf2-origins.js'
import {readMagicEvidence,validMagicEvidence,expandedElements} from './pf2-magic-conditions.js'
import {readQualifications,validQualification,companionAward} from './pf2-qualifications.js'
import {firstFrost} from './pf2-archetype-magic.js'
import {normalizeGifts,giftLocked,giftRule,giftTraditions,traditionLocked,lineageLocked,benediction,blessingProficiency,grantorLocked} from './pf2-innate.js'
import {senseChoices,vowLore,normalizeLineage,signFor,signsFor,patrons,secondarySurki,lineageConflict,magiphageSkill,feyForm} from './pf2-lineage.js'
import {heritageDragons,dragonResistanceOptions,scales,disciple} from './pf2-dragons.js'
import {featFocus,focusProficiency,focusLocked,shadowSneak,focusChoices,studyFocus} from './pf2-focus.js'
import {normalizeFaith,normalizeDomains,divineFeats,faithLocked,learnedDomains,sanctity,sanctityNames,sanctityRequirement,deityRequirement,favoredWeapon,faithLabels,faithChoices} from './pf2-faith.js'
import {talents as combatFeats,equipmentRanks,armorRankFor,weaponTraining,hpBonus,passives,baseMovement,visionNames,finishMovement,damageAdjustment,scarTypes,scarLore} from './pf2-effects.js'
import {normalizeWorn,wornBonuses,investedCount,fullInvestment,splinterItem} from './pf2-wear.js'
import {spells,folkFeats,peoples,heritageOf,heritageRequirement,versatileHeritages,backgrounds,classes,kit,armor,classInfo,saves as saveKeys,traditions,traditionKeys,inventory,abilities,optionalArchetype} from './pf2-play.js'
import {modifiers as rawModifiers,milestones,advancement,initialStudy,swiftBlessing,hasShieldImplement,requirementsAt,castingRequirement,classGrants,movableArchetypes} from './pf2-advance.js'
import {spellBonus,curseLimit,psiCost,psiDice,isTouch,spiritShield,actionDamage,animalHealing,shadowBlast} from './pf2-spellcasting.js'
import {normalizeMagic,editMagic,selectSpell,castReaction,magicDay,magicInfo,activeAnthem,canSpellstrike,canCast,spellCost,paySpell,refundSpell,readCast,validateFocusLog,castingFeats} from './pf2-magic.js'
import {skills,talents} from './pf2-data.js'

import {normalizeOrigin,originInfo,originLoreFields,generalOptions,grantedLore,loreChoice,skillProgress,talentLine} from './pf2-training.js'

export const isPF=h=>h?.system==='pf2e'
// Campaign awards are recorded independently of ordinary advancement. A repeated
// awakening is identified by its granting feat, target feat and chosen benefit.
function campaignRule(value){
  if(typeof value!=='string'||value.length>60)return
  const [id,target,choice,...rest]=value.split(':')
  if(!Object.hasOwn(campaignFeats,id))return
  const rule=campaignFeats[id]
  if(!rule.awakening)return target===undefined?rule:undefined
  const base=campaignFeats[target]
  if(!rest.length&&base?.deviant&&base.level<=rule.level&&['1','2'].includes(choice))return rule
}
const campaignKey=value=>value.replace(/:[12]$/,'')
export const hasCampaignPick=(h,value)=>h.campaignFeats.some(p=>campaignKey(p)===campaignKey(value))
export function campaignIssue(h,value){
  const rule=campaignRule(value)
  if(!rule)return 'Выберите черту и вариант'
  if(rule.level>h.level)return 'Нужен уровень '+rule.level
  const needs=rule.requires||value.split(':')[1]
  if(needs&&(!h.campaignFeats.includes(needs)||campaignIssue(h,needs)))return 'Сначала добавьте требуемую черту'
  const companion=companionAward(h,value)
  if(companion?.reason)return companion.reason
  if(companion&&needs&&h.qualifications['award-'+needs]>companion.level)return 'Посвящение получено позже этой черты'
  const member=featRules[value]?.membership
  if(member){
    const status=membershipStatus(h,member,h.level)
    if(status.reason||status.unknown)return status.reason||'Согласуйте и отметьте достижение бога-героя'
  }
  return ''
}
export function recordCampaignFeat(h,value,remove=false){
  if(!isPF(h))return false
  const picks=h.campaignFeats
  if(remove){
    const index=picks.indexOf(value)
    if(index<0)return false
    picks.splice(index,1)
    const kind=featRules[value]?.qualification
    if(kind==='united'||kind==='reincarnated')delete h.qualifications[kind]
    if(kind==='united'){
      delete h.qualifications.undeadUnion
      delete h.qualifications.constructSpecial
      delete h.qualifications.unionLanguage
    }
    if(kind==='specialized')delete h.qualifications.mythGift
    delete h.qualifications['award-'+value]
  }else{
    if(campaignIssue(h,value)||hasCampaignPick(h,value))return false
    const companion=companionAward(h,value)
    if(companion?.selected)h.qualifications[companion.kind]=companion.selected
    picks.push(value)
  }
  normalizePF(h)
  return true
}
const int=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isSafeInteger(n)?n:lo))
export const bagLimit=key=>inventory[key]?.[3]==='coin'?999999:999
const choose=(value,options)=>options.includes(value)?value:options[0]
const pick=(data,key)=>choose(key,Object.keys(data))
const stats=[0,1,2,3,4,5]
const allSkills=[...Object.keys(skills),'Знание · Архитектура','Знание · Мореплавание','Знание · Генеалогия']
const sides=(n=20)=>1+Math.floor(Math.random()*n)
const unique=(list,n,available)=>[...new Set([...list.filter(x=>available.includes(x)),...available])].slice(0,n)

export function createPF(random=false){
  const sample=map=>Object.keys(map)[Math.floor(Math.random()*Object.keys(map).length)]
  const h={
    system:'pf2e',version:1,level:1,name:'Руна Вейл',portrait:'',portraitStyle:'female',portraitHidden:false,
    player:'',notes:'',refs:[],campaignFeats:[],memberships:{},events:{},thresholds:{},equipment:'',languages:'',lore:'',appearance:'',past:'',
    ethnicity:'',homeland:'',century:'',brightAccess:'',speechComplete:'',spoken:{},
    ancestry:'human',heritage:'skilled',ancestryFeat:'aid',general:'fleet',bonusGeneral:'',bonusClass:'',elfHeritage:'',featChoice:'',background:'warrior',profession:'fighter',
    size:'Средний',adaptation:'',mighty:false,heritageResist:'',heritageSkill:'',folkSkill:'',folkLore:'',loreOne:'',loreTwo:'',
    originSkill:'',originFeat:'',originTerrain:'',waterOnly:false,originLore:'',originLore2:'',originLore3:'',originLore4:'',craft:'',skillFocus:'',secondFocus:'',
    traditional:false,folk:[0,2],origin:[0,4],key:0,free:[0,1,2,4],baseSkill:'Атлетика',
    trained:['Медицина','Скрытность','Выживание','Акробатика'],expert:'',classFeat:'sudden',secondFeat:'vicious',skillFeat:'',secondSkill:'',
    bag:{},worn:[],itemChoices:{},study:{},quickBlockSpent:false,invested:0,battle:{},partners:{},advances:{},increases:{},picks:{},paths:{},skilled:'',tradition:'',perfection:'',secondPath:'',lastPath:'',
    freeArchetype:false,weaponGroup:'sword',evolution:'',potency:0,striking:0,defense:0,resilient:0,
    deity:'',philosophy:'',favoredWeapon:'',legacyAlignment:'',deityAlignment:'',legacyPatron:'',legacySchool:'',
    sanctification:'',font:'',domains:[],alternateDomain:'',advancedDomains:[],classArchetype:'',legendWeakness:'',magicEvidence:{},qualifications:{},
    familyPatron:'',magiphage:'',starSign:'',dragon:'',dragonResist:'',energyScar:'',otherBlessing:false,blessingNote:'',
    kit:'sword',armor:'breastplate',shield:true,shieldHP:20,
    damage:0,temp:0,wounded:0,dying:0,dead:false,heroPoints:1,fear:0,xp:0,trackedConditions:{},
    magic:null,acumen:'',turn:1,log:[],reaction:true,target:18,manual:0,dc:15,sneak:false
  }
  if(random){
    h.ancestry=sample(peoples)
    h.background=sample(Object.fromEntries(Object.entries(backgrounds).filter(([,b])=>!b.rare)))
    h.portraitStyle=Math.random()<.5?'male':'female'
    h.heritage=sample(heritageOptions(h.ancestry))
    h.ancestryFeat=sample(featOptions(normalizePF(h)).feats)
    const job=sample(classes)
    if(job!==h.profession)setProfession(h,job)
    h.classFeat=sample(Object.fromEntries(Object.entries(classes[h.profession].feats).filter(([,f])=>!f[2])))
  }
  return normalizePF(h)
}
function setProfession(h,key){
  endRage(h)
  expireWood(h)
  h.thresholds={}
  h.battle=battleState(key)
  h.paths={}
  h.picks={}
  h.pendingFeats={}
  delete h.deferredMagic
  delete h.deferredGifts
  delete h.laterCasting
  h.study=initialStudy(h)
  h.quickBlockSpent=false
  h.profession=key
  h.classArchetype=''
  h.deity=h.sanctification=h.font=h.alternateDomain=''
  h.deityAlignment=h.favoredWeapon=h.legacyPatron=h.legacySchool=''
  h.domains=[]
  h.advancedDomains=[]
  // Keep the original Athletics default so new champions retain their
  // previous starting skill-feat choices until a deity skill is chosen.
  h.baseSkill=key==='champion'?'Атлетика':''
  delete h.deferredSkills
  const c=classes[key]
  // The alphabetically first methodology is a rare class archetype that
  // commits the level-two slot. Only use it when the player chose it.
  if(key==='investigator')h.paths['investigator-methodology']='db/g3mNzNphtVxyR9Xr'
  h.key=classInfo(h).keys[0]
  h.folk=[h.key,2]
  h.origin=[backgrounds[h.background].options[0],h.key]
  h.free=c.daily?[1,2,3,4]:c.magic?[1,2,3,5]:key==='rogue'?[1,2,3,4]:unique([h.key,0,1,2,4],4,stats)
  h.kit=key==='monk'?'fist':key==='fighter'?'sword':c.base.martial?'short':'dagger'
  h.armor=['wizard','cleric'].includes(key)?'none':['fighter','druid','guardian'].includes(key)?'breastplate':'leather'
  h.shield=['fighter','druid','champion','guardian'].includes(key)
  h.tradition=c.magic||''
  h.magic=h.magic?.gifts?{gifts:h.magic.gifts}:null
  h.log=[]
  h.reaction=true
  h.sneak=false
  h.classFeat=h.secondFeat=''
}
export function heritageOptions(ancestry){
  const options={...peoples[ancestry].heritages,...versatileHeritages}
  if(ancestry==='skeleton')delete options.duskwalker
  return options
}

// Only the first ancestry slot exists at character levels 1 and 2. Test
// prerequisites before applying benefits from that slot.
function featOptions(h){
  const heritage=heritageOf(h),r=peoples[h.ancestry]
  const options={...r.feats,...peoples[heritage.kin]?.feats,...heritage.feats}
  const {swim}=baseMovement(h,true)
  const {locked}=training(h,0,null)
  const feats={},blocked={}
  let c
  for(const [key,f] of Object.entries(options)){
    let reason=heritageRequirement(h,key)
    if(featRules[key]?.profile)reason||=profileStatus(h,featRules[key].profile,1).reason
    for(const group of featRules[key]?.groups||[]){
      if(group.length===1&&group[0][0]==='deity')reason||=deityRequirement(h,group[0][1],group[0][2])
      if(group.length===1&&group[0][0]==='sanctified')reason||=sanctityRequirement(sanctity({...h,ancestryFeat:''},{}).trait,group[0][1])
      if(group.length===1&&group[0][0]==='castingFeature')reason||=castingRequirement(h,c??=classInfo(h),{},{},group[0][1])
      if(group[0][0]==='weapon')reason||=requirementsAt(h,c??=classInfo(h),1,new Set(),{},[])(key)
    }
    if(h.heritage==='h257'&&key==='luck')reason='Эту удачу заменяет сглаз проклятого полурослика.'
    else if(f.heritages&&!f.heritages.includes(h.heritage))reason=f.req
    else if(f.skill&&!locked.includes(f.skill)&&!h.trained.includes(f.skill))reason=f.req
    else if(f.lowLight&&!r.sight&&!heritage.vision&&!backgrounds[h.background].vision)reason=f.req
    else if(f.requires)reason=f.req+' · нужен дополнительный выбор черты народа.'
    else if((f.id===5303&&swim)||(f.id===5635&&!swim))reason=f.req
    if(reason)blocked[key]={feat:f,reason}
    else feats[key]=f
  }
  return {feats,blocked}
}
const featOf=h=>folkFeats[h.ancestryFeat]
const elfOf=h=>h.ancestryFeat==='feat4568'?peoples.elf.heritages[h.elfHeritage]:null
export {senseChoices}
function folkStats(h){
  const r=peoples[h.ancestry],heritage=heritageOf(h)
  if(heritage.boosts&&(h.heritage!=='h374'||h.mighty))return heritage
  return r
}
function folkHP(h){
  if(h.ancestry==='awakened-animal')return h.size==='Большой'?10:h.size==='Средний'?8:6
  return heritageOf(h).hp||peoples[h.ancestry].hp
}
const hasGeneral=(h,k)=>h.heritage==='versatile'&&h.general===k||h.bonusGeneral===k||Object.values(h.picks).includes(k)
const tough=h=>heritageOf(h).tough||backgrounds[h.background].feats.includes(5227)||hasGeneral(h,'tough')
function normalizeFolk(h){
  const r=peoples[h.ancestry]
  const heritage=heritageOf(h)
  h.size=heritage.size||choose(h.size,r.sizes)
  h.adaptation=h.heritage==='h372'?choose(h.adaptation,['climb','swim']):
    h.ancestry==='awakened-animal'&&(h.heritage==='h291'||heritage.feats)?choose(h.adaptation,['land','aquatic']):''
  h.mighty=h.heritage==='h374'&&h.mighty
  h.heritageSkill=choose(h.heritageSkill,heritage.anySkill?Object.keys(skills):heritage.training||[''])
  h.heritageResist=choose(h.heritageResist,heritage.resistOptions||[''])
  const {feats,blocked}=featOptions(h)
  const old=h.pendingFeats?.ancestryFeat1
  const previous=typeof old==='string'&&(Object.hasOwn(feats,old)||Object.hasOwn(blocked,old))?old:h.ancestryFeat
  const pending=typeof previous==='string'&&(previous.startsWith('db/')||featRules[previous]?.profile||['feat4474','feat947','feat6968'].includes(previous))&&Object.hasOwn(blocked,previous)?previous:''
  // Avoid replacing a saved skill with automatic training from the temporary feat.
  const fallback=pending&&featRules[pending]?.profile&&!Object.hasOwn(feats,h.ancestryFeat)
    ?Object.keys(feats).find(k=>!feats[k].trained&&!feats[k].training&&!feats[k].extraSkills):h.ancestryFeat
  h.ancestryFeat=pick(feats,Object.hasOwn(feats,previous)?previous:fallback)
  const feat=feats[h.ancestryFeat]
  h.elfHeritage=feat.id===4568?pick(peoples.elf.heritages,h.elfHeritage):''
  h.featChoice=choose(h.featChoice,feat.id===5302?senseChoices:feat.id===7202?['Плавание','Лазание']:[''])
  if(feat.id===8049)h.size='Небольшой'
  h.folkSkill=feat.id===5386?magiphageSkill(h):choose(h.folkSkill,feat.training||[''])
  h.folkLore=choose(h.folkLore,feat.id===6968?vowLore(h):feat.lore||[''])
  return pending
}
const modifiers=(h,n=h.level)=>rawModifiers(h,folkStats(h),n).map(Math.floor)
function training(h,intelligence,feat=featOf(h)){
  const bg=backgrounds[h.background],c=classInfo(h)
  const sources=[...bg.trained,...(h.originSkill?[h.originSkill]:[]),...c.skills]
  sources.push(...(heritageOf(h).trained||[]),...(feat?.trained||[]))
  if(h.heritageSkill)sources.push(h.heritageSkill)
  if(feat&&h.folkSkill)sources.push(h.folkSkill)
  const locked=[...new Set(sources)]
  const lores=feat?grantedLore(h,heritageOf(h)):[]
  const available=allSkills.filter(k=>!locked.includes(k)&&!lores.includes(k))
  // Custom Lore occupies an ordinary training slot. Only retain canonical
  // names and never grant a second slot for the same field of knowledge.
  const taken=new Set([...allSkills,...locked,...lores,...classLore(h).map(([skill])=>skill)].map(k=>k.toLowerCase()))
  for(const name of h.deferredSkills?[...h.trained,...h.deferredSkills]:h.trained){
    if(typeof name!=='string'||!name.startsWith('Знание · ')||loreChoice(name)!==name||taken.has(name.toLowerCase()))continue
    available.push(name)
    taken.add(name.toLowerCase())
  }
  const count=Math.min(available.length,Math.max(1,c.trained+intelligence)+(h.heritage==='skilled'?1:0)+(feat?.extraSkills||0)+sources.length-locked.length)
  return {locked,available,count,additional:c.trained}
}
function progress(h,{locked,additional},b,normalize=false){
  const first=modifiers(h,1)
  const late=[]
  let base=Math.max(1,additional+first[3])
  for(const n of milestones){
    if(n>h.level)break
    const count=Math.max(1,additional+modifiers(h,n)[3])
    if(count>base)late.push(n)
    base=count
  }
  const start=Math.max(0,h.trained.length-late.length)
  const learned=skillProgress(h,locked,b,heritageOf(h),first,normalize,h.trained.slice(0,start))
  learned.late=late.map((n,i)=>[n,h.trained[start+i]])
  return learned
}
export function skillOptions(h,level=h.level){
  const mods=modifiers(h)
  const {slots}=progress(h,training(h,mods[3]),originInfo(h))
  return slots[level===1?'skillFeat':'secondSkill'].options
}
export function limit(h){
  return activeIkon(h)==='db/9mYcuun58wYNL1Ci'||h.profession==='guardian'&&h.level>=3||h.classArchetype===optionalArchetype.fighter||heritageOf(h).diehard||h.ancestryFeat==='feat4543'||h.background==='returned'||hasGeneral(h,talents[5140].key)?5:4
}
// Only the existing health and fear counters change mechanics. Other marks are player reminders.
const counted=new Set(['sickened','doomed','drained','enfeebled','clumsy','stupefied','stunned','slowed'])
export const pfConditions=conditionRows.map(([key,name,,group])=>({
  key,name,group,tracked:!['fear','wounded','dying'].includes(key),
  max:key==='fear'||key==='wounded'?9:counted.has(key)?99:1
}))
function setDying(h,value){
  if(!value&&h.dying)h.wounded++
  h.dying=int(value,0,limit(h))
  toughToKill(h)
  normalizePF(h)
}
export function setPFCondition(h,key,value){
  const row=pfConditions.find(c=>c.key===key)
  if(!row||!Number.isSafeInteger(value)||value<0)return
  if(key==='dying'){
    if(h.dead||h.damage!==maxHP(h))return
    setDying(h,value)
  }else if(!row.tracked)h[key]=int(value,0,row.max)
  else if(value)h.trackedConditions[key]=int(value,0,row.max)
  else delete h.trackedConditions[key]
}
export const weaponGroups=[...new Set(Object.values(kit).map(w=>w.group).filter(Boolean))]
const armorRanks=(h,c)=>equipmentRanks(h,c,hasGeneral(h,talents[5120].key))
const saveNames=['Стойкость','Рефлекс','Воля']
function acumenOptions(c){
  return [...saveNames,'Внимание'].filter((_,i)=>(i===3?c.perception:c.saves[i])<2)
}
export function maxHP(h,con=modifiers(h)[2]){
  return folkHP(h)+hpBonus(h)+(classes[h.profession].hp+con+Number(!!tough(h)))*h.level
}
function initialFeats(h,c,learned){
  const mods=modifiers(h,1)
  const taken=new Set([h.ancestryFeat,h.bonusGeneral,...learned.first.feats,...classGrants(h,c,1)])
  if(h.heritage==='versatile')taken.add(h.general)
  const ranks=Object.fromEntries(learned.first.trained.map(k=>[k,1]))
  const first=[],second=[],blocked=[],firstBlocked=[]
  // Keep the paid choice pending when a change of doctrine grants it for free.
  if(taken.has(divineFeats.simplicity)){
    const granted=[divineFeats.simplicity,'Уже получено от специализации жреца']
    firstBlocked.push(granted)
    blocked.push(granted)
  }
  const allowed=k=>!c.impulses||!abilities[k]?.[3].includes('impulse')||c.impulses.elements.some(t=>abilities[k][3].includes(t))
  const study=initialStudy(h)
  const checkFirst=requirementsAt(h,c,1,taken,ranks,mods,{},new Set(),study)
  for(const [k,f] of Object.entries(c.feats)){
    if(f[2]||!allowed(k)||taken.has(k)&&k!==c.fixedFeat)continue
    const reason=abilities[k]&&checkFirst(k)
    if(reason)firstBlocked.push([k,reason])
    else first.push(k)
  }
  const levelOne=c.schedule.classFeat.includes(1)||h.profession==='wizard'&&c.primary==='School of Unified Magical Theory'
  const preferred=key=>first.includes(h.pendingFeats?.[key])?h.pendingFeats[key]:h[key]
  const main=c.fixedFeat||(levelOne?choose(preferred('classFeat'),first):'')
  if(main)taken.add(main)
  const bonus=h.ancestryFeat==='feat4478'?choose(preferred('bonusClass'),first.filter(k=>k!==main)):''
  if(bonus)taken.add(bonus)
  for(const key of [...learned.lines.map(x=>x[2]),...classGrants(h,c,2)])taken.add(key)
  for(const key of learned.trained)ranks[key]=1
  if(learned.expert)ranks[learned.expert]=2
  if(main)studyFocus(h,main,'classFeat1',study,[])
  if(bonus)studyFocus(h,bonus,'bonusClass1',study,[])
  const checkSecond=requirementsAt({...h,classFeat:main,bonusClass:bonus,secondFeat:''},c,2,taken,ranks,mods,{},new Set(),study)
  for(const k of Object.keys(c.feats)){
    if(!allowed(k)||abilities[k]?.[1]>2)continue
    const remaining=focusChoices(h,k,'classFeat2',study)
    if(taken.has(k)&&k!=='domain'&&k!=='db/XHaxSBOaFMnBbBKt'&&!remaining?.length)continue
    const reason=remaining?.length===0?'Все доступные заклинания уже получены':abilities[k]&&checkSecond(k)
    if(reason)blocked.push([k,reason])
    else second.push(k)
  }
  // Keep the earlier default choice on upgrade. Repeated spells come last.
  second.sort((a,b)=>Number(taken.has(a))-Number(taken.has(b)))
  return {first,second,blocked,levelOne,firstBlocked,main,bonus}
}
// Restore only actual picks. The normal progression must still approve them.
function restoreCastingFeats(h){
  if(!h.laterCasting&&!Object.keys(h.picks).length)return
  const later={}
  for(const [slot,k] of Object.entries({...h.laterCasting,...h.picks})){
    const n=Number(slot.match(/^(?:class|archetype)Feat(2|4|6|8|10|12|14|16|18|20)$/)?.[1])
    if(!n||![benediction,'db/1YFrl8I6ZGo7BIM9',expandedElements].includes(k)||n<abilities[k][1])continue
    const field=slot+'_element',extra=h.study[field]||h.laterCasting?.[field]
    if(n>h.level){
      later[slot]=k
      if(k===expandedElements&&['air','metal','wood','all'].includes(extra))later[field]=extra
    }else if(!h.picks[slot]&&!h.pendingFeats?.[slot]){
      h.picks[slot]=k
      if(k===expandedElements&&extra)h.study[field]=extra
    }
  }
  if(Object.keys(later).length)h.laterCasting=later
  else delete h.laterCasting
}
export function normalizePF(h){
  h.heritage=pick(heritageOptions(h.ancestry),h.heritage)
  normalizeLineage(h)
  normalizeProfile(h)
  if(h.background!=='db/xbyQ1RAF6x4ceXLf'||!scarTypes.includes(h.energyScar))h.energyScar=''
  if(h.background!=='blessed'){h.otherBlessing=false;h.blessingNote=''}
  const r=folkStats(h),b=backgrounds[h.background],job=classes[h.profession]
  h.paths=Object.fromEntries(job.paths.map(([tag,options])=>[tag,choose(h.paths?.[tag],options.map(o=>o[0]))]))
  normalizeFaith(h)
  h.tradition=choose(h.tradition,traditions)
  h.perfection=choose(h.perfection,saveKeys)
  h.secondPath=choose(h.secondPath,saveKeys.filter(k=>k!==h.perfection))
  h.lastPath=choose(h.lastPath,[h.perfection,h.secondPath])
  h.weaponGroup=choose(h.weaponGroup,weaponGroups)
  if(h.profession!=='summoner'||!firstEvolutions.includes(h.evolution))h.evolution=''
  const c=classInfo(h)
  if(h.classArchetype!==optionalArchetype[h.profession]&&!c.castOptions.includes(h.classArchetype))h.classArchetype=''
  if(!c.legend||!physical.includes(h.legendWeakness))h.legendWeakness=''
  normalizePartners(h,c,h.partners)
  if(c.impulses)h.battle.impulses=c.impulses.chosen
  h.traditional=!!r.boosts&&h.traditional
  h.folk=h.traditional?unique(h.folk,1,stats.filter(i=>!r.boosts.includes(i))):unique(h.folk,2,stats)
  normalizeOrigin(h,b,heritageOf(h))
  const sign=signFor(h)
  const first=sign?.attribute??choose(h.origin[0],b.options)
  if(sign&&h.origin[1]===first)h.origin[1]=h.origin[0]
  const remaining=(b.restrictedSecond?b.options:stats).filter(i=>i!==first)
  h.origin=[first,...unique(h.origin.slice(1),(b.boosts||2)-1+Number(h.waterOnly),remaining)]
  h.key=choose(h.key,c.keys)
  h.free=unique(h.free,4,stats)
  h.baseSkill=c.baseSkill
  h.advances=Object.fromEntries(milestones.filter(n=>h.level>=n).map(n=>[n,unique(Array.isArray(h.advances?.[n])?h.advances[n].slice(0,6):[h.key,...h.free],4,stats)]))
  const pendingFolk=normalizeFolk(h)
  if(!heritageDragons(h).includes(h.dragon))h.dragon=''
  const mods=modifiers(h),general=generalOptions(h,modifiers(h,1),heritageOf(h))
  const pendingFirst={}
  for(const field of ['general','bonusGeneral']){
    if(field==='general'?h.heritage!=='versatile':h.ancestryFeat!=='feat4476')continue
    const prior=h.pendingFeats?.[field]||h[field]
    if(typeof prior!=='string'||featRules[prior]?.qualification!=='speedrun')continue
    if(general[prior])h[field]=prior
    else pendingFirst[field]=prior
  }
  h.general=pick(general,h.general)
  h.bonusGeneral=h.ancestryFeat==='feat4476'?choose(h.bonusGeneral,Object.keys(general).filter(k=>h.heritage!=='versatile'||k!==h.general||k===weaponTraining)):''
  const trainingInfo=training(h,mods[3])
  const {locked,count,available}=trainingInfo
  // A change of class or Intelligence may reduce the number of free skills.
  const required=featOf(h).skill
  if(required&&h.trained.includes(required)&&!locked.includes(required)&&h.trained.indexOf(required)>=count)h.trained.unshift(required)
  // Avenger reduces training by four. A disputed Old Soul suspends two
  // more skills. Keep excess choices, including named Lore, without bonuses.
  const choices=h.deferredSkills?[...h.trained,...h.deferredSkills]:h.trained
  const deferredFeat=folkFeats[pendingFolk]
  const suspended=(c.primary==='Avenger'?4:0)+(deferredFeat?.extraSkills||0)+(deferredFeat?.trained?.length||0)
  if(suspended){
    const extra=[...new Set(choices.filter(k=>available.includes(k)))].slice(count,count+suspended)
    if(extra.length)h.deferredSkills=extra
    else delete h.deferredSkills
  }else delete h.deferredSkills
  h.trained=unique(choices,count,available)
  const learned=progress(h,trainingInfo,originInfo(h),true)
  h.skilled=h.heritage==='skilled'?choose(h.skilled,h.trained.filter(k=>learned.first.trained.includes(k)))||'':''
  const {second:secondFeats,blocked,firstBlocked,main,bonus}=initialFeats(h,c,learned)
  for(const field of ['classFeat','bonusClass']){
    if(field==='classFeat'?(!main||c.fixedFeat):!bonus)continue
    const prior=h.pendingFeats?.[field]||h[field]
    if(firstBlocked.some(([k])=>k===prior))pendingFirst[field]=prior
  }
  h.classFeat=main||''
  h.bonusClass=bonus||''
  const former=h.pendingFeats?.secondFeat
  const oldSecond=typeof former==='string'&&Object.hasOwn(c.feats,former)?former:h.secondFeat
  const pendingSecond=blocked.some(([k])=>k===oldSecond)?oldSecond:''
  h.secondFeat=choose(secondFeats.includes(oldSecond)?oldSecond:h.secondFeat,secondFeats)||''
  const deferred=c.impulses&&restoreGateStudy(h)
  restoreCastingFeats(h)
  const advanced=advancement(h,c,learned,r)
  if(h.reviewCall&&!advanced.timeline.some(row=>featRules[advanced.picks[row.id]]?.qualification==='undeadCall'&&row.qualification?.unknown))delete h.reviewCall
  h.increases=advanced.increases
  suspendDatedChoices(h,advanced.pending)
  if(deferred&&Object.keys(deferred).length)h.deferredStudy={...h.deferredStudy,...deferred}
  h.picks=advanced.picks
  const resistances=dragonResistanceOptions(h)
  if(!resistances.includes(h.dragonResist))h.dragonResist=resistances[0]||''
  h.pendingFeats={...advanced.pending,...pendingFirst}
  for(const key of ['skillFeat','secondSkill'])if(learned.slots[key].pending)h.pendingFeats[key]=learned.slots[key].pending
  if(pendingSecond)h.pendingFeats.secondFeat=pendingSecond
  if(pendingFolk)h.pendingFeats.ancestryFeat1=pendingFolk
  h.study=advanced.study
  if(!sanctity(h).eligible)h.sanctification=''
  normalizeDomains(h,castingFeats(h))
  if(disciplines.includes(h.profession))normalizeDiscipline(h,c,castingFeats(h))
  if(c.impulses){
    const b=h.battle
    if(!b.gate||b.gate===c.primary){b.gate='';b.second=false}
    if(b.activeGate&&(b.activeGate===c.primary||b.activeGate===b.gate||!gatesAt(h,c,h.level).known.includes(b.activeGate)))delete b.activeGate
  }
  normalizeWorn(h,h.worn,h.invested)
  if(h.profession==='alchemist'){
    const max=classResources(h,mods[3],castingFeats(h))
    h.battle.vials=int(h.battle.vials,0,max.vials)
    h.battle.prepared=int(h.battle.prepared,0,max.prepared)
  }
  h.acumen=hasGeneral(h,talents[5130].key)?choose(h.acumen,acumenOptions(c))||'':''
  if(h.profession==='oracle')h.battle.curse=Math.min(h.battle.curse,curseLimit(h))
  const awards=h.campaignFeats.filter(k=>!campaignIssue(h,k))
  const familiar=h.partners.familiar
  if(familiar?.bonusAbilities){
    const base=familiar.abilities.filter(k=>!familiar.bonusAbilities.includes(k))
    familiar.abilities=awards.includes(reborn)&&h.qualifications.reincarnated==='familiar'?[...base,...familiar.bonusAbilities]:base
  }
  normalizeMagic(h,normalizeGifts(h,learned,advanced,awards))
  if(!Object.hasOwn(kit,h.kit))h.kit='dagger'
  if(!Object.hasOwn(armor,h.armor))h.armor='none'
  const protection=armorRanks(h,c)
  if(!armorRankFor(protection,armor[h.armor]))h.armor=protection.light?'leather':'none'
  // Grade 4 is mythic. Striking stores the number of extra dice.
  for(const key of ['potency','striking','defense','resilient'])h[key]=int(h[key],0,4)
  if(h.sneak&&(!sneakWeapon(h,c,strikeWeapon(h,c,castingFeats(h)))||
      h.profession!=='rogue'&&!Object.values(h.picks).some(k=>k===combatFeats.sneak||k===shadowSneak)))h.sneak=false
  const hp=maxHP(h)
  h.damage=Math.min(h.damage,hp)
  h.wounded=int(h.wounded,0,9)
  h.dying=int(h.dying,0,limit(h))
  if(h.dying>=limit(h))h.dead=true
  if(h.dying||h.dead)h.damage=hp
  if(h.damage>=hp){
    endRage(h)
    endPsyche(h.battle)
    if(h.battle.aura)h.battle.aura=false
    if(h.partners.eidolon)h.partners.eidolon.manifested=false
  }
  return h
}

export function readPF(input){
  if(!isPF(input)||input.version!==1||!Number.isInteger(input.level)||input.level<1||input.level>20||typeof input.name!=='string'||
    ![[peoples,'ancestry'],[classes,'profession'],[backgrounds,'background']].every(([map,key])=>typeof input[key]==='string'&&Object.hasOwn(map,input[key])))
    throw Error('Нужен герой PF2e Remaster из Кузницы, уровня от 1 до 20.')
  const h=createPF()
  h.originLore=''
  for(const key of Object.keys(h)){
    const value=input[key]
    if(typeof h[key]==='string'&&typeof value==='string')h[key]=value.slice(0,key==='portrait'?400000:6000)
    if(typeof h[key]==='boolean'&&typeof value==='boolean')h[key]=value
  }
  if(h.portrait&&!/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(h.portrait))throw Error('Некорректный формат портрета.')
  h.portraitStyle=choose(h.portraitStyle,['female','male'])
  if(!h.portrait)h.portraitHidden=false
  h.level=input.level
  for(const {key,tracked,max} of pfConditions){
    const n=input.trackedConditions?.[key]
    if(tracked&&Number.isSafeInteger(n)&&n>0)h.trackedConditions[key]=Math.min(max,n)
  }
  h.memberships=readMemberships(input.memberships)
  h.events=readEvents(input.events)
  h.thresholds=h.profession==='kineticist'?readThresholds(input.thresholds):{}
  h.spoken=readSpoken(input.spoken)
  h.magicEvidence=readMagicEvidence(input.magicEvidence)
  h.qualifications=readQualifications(input.qualifications)
  for(const [key,max] of Object.entries({damage:9999,temp:9999,dying:5,wounded:9,heroPoints:3,fear:9,xp:99999,turn:99999,target:99,dc:99,manual:20,shieldHP:20,key:5})){
    if(Number.isSafeInteger(input[key]))h[key]=int(input[key],['target','turn','dc'].includes(key)?1:0,max)
  }
  for(const key of ['folk','origin','free','trained'])if(Array.isArray(input[key]))h[key]=input[key].slice(0,20)
  if(Array.isArray(input.deferredSkills))h.deferredSkills=input.deferredSkills.slice(0,6)
  // Keep awards after a level change or a removed prerequisite, with a warning on the sheet.
  if(Array.isArray(input.campaignFeats))for(const value of input.campaignFeats.slice(0,200)){
    if(campaignRule(value)&&!hasCampaignPick(h,value))h.campaignFeats.push(value)
  }
  if(Array.isArray(input.refs))h.refs=[...new Set(input.refs.slice(0,100).filter(k=>typeof k==='string'&&k.length<140&&/^pf\/[\p{L}\d /_-]+$/u.test(k)))]
  for(const key of ['advances','paths','increases','picks','pendingFeats','itemChoices','study'])h[key]=input[key]||{}
  // Old sheets could record Their Master's Call but Additional Companion
  // could only belong to the animal pack. Preserve that unresolved choice.
  const savedFeats=Object.values(h.picks)
  // An old Gelid Shard spellbook must not be erased by a conflicting mark.
  if(savedFeats.includes(firstFrost)&&h.qualifications.splinter)delete h.qualifications.splinter
  if(h.qualifications.undeadCall===undefined&&savedFeats.some(k=>typeof k==='string'&&featRules[k]?.qualification==='undeadCall')){
    const assigned=Object.entries(h.picks).some(([slot,k])=>k===additionalCompanion&&
      (!savedFeats.includes(beastmaster)||h.study[slot+'_master']))
    if(!assigned)h.reviewCall=true
  }
  for(const key of ['potency','striking','defense','resilient'])h[key]=input[key]
  for(const [key,n] of Object.entries(input.bag||{}).slice(0,200)){
    if(Object.hasOwn(inventory,key)&&Number.isSafeInteger(n)&&n>0)h.bag[key]=int(n,1,bagLimit(key))
  }
  h.battle=battleState(h.profession,input.battle)
  h.partners=input.partners
  for(const key of ['activeCompanion','secondCompanion'])if(typeof input[key]==='string'&&family(input[key]))h[key]=input[key]
  h.worn=input.worn
  h.reservedWorn=input.reservedWorn
  h.artifact=input.artifact
  if(input.pausedSplinter===true)h.pausedSplinter=true
  h.invested=input.invested
  h.magic=input.magic
  if(input.deferredMagic)h.deferredMagic=input.deferredMagic
  if(input.deferredStudy)h.deferredStudy=input.deferredStudy
  if(Array.isArray(input.deferredGifts))h.deferredGifts=input.deferredGifts.slice(0,128)
  if(input.laterCasting&&typeof input.laterCasting==='object')h.laterCasting=input.laterCasting
  h.domains=input.domains
  h.advancedDomains=input.advancedDomains
  // Old Red Mantis casters could record their spells without recording the
  // one patron required by the dedication. Preserve those preparations.
  if(!Object.hasOwn(input,'sanctification')&&!h.deity&&input.magic?.archetypes?.mantis&&
     Object.entries(h.picks).some(([slot,k])=>/^(class|archetype)Feat\d+$/.test(slot)&&k==='db/UuPZ7drPBnSmI8Eo'))
    h.deity='db/51kMMWaT6CqpGlGk'
  normalizePF(h)
  const migrated=migrateUndead(h)
  if(migrated)normalizePF(h)
  if(Array.isArray(input.log)){
    for(const a of input.log.slice(0,24)){
      if(a?.id==='partner'){
        const item=readPartnerAction(h,calculatePF(h),migrated&&a.kind==='animal'?{...a,kind:'undead'}:a,readHit)
        if(item)h.log.push(item)
        continue
      }
      if(a?.id==='cast'){
        const item=readCast(h,a,input.magic)
        if(item&&item.cost+actionsUsed(h)<=3)h.log.push(item)
        continue
      }
      if(!a||typeof a.id!=='string'||!Object.hasOwn(moves,a.id))continue
      const {cost,attacks,reaction}=moves[a.id]
      if((reaction||!cost)&&h.log.some(m=>m.id===a.id))continue
      if(classMoves[a.id]&&classMoves[a.id].job!==h.profession)continue
      if((a.id==='teamwork'||moves[a.id].defense)&&!calculatePF(h).combat.actions.includes(a.id))continue
      if(reaction&&reactionInLog(h))continue
      if(cost+actionsUsed(h)>3)break
      if(Object.hasOwn(disciplineMoves,a.id)){
        const action=readDiscipline(h,a)
        if(action)h.log.push(action)
        continue
      }
      if(Object.hasOwn(tactics,a.id)){
        if((a.id==='swiftExploit'||a.id==='exploit')&&(a.id==='swiftExploit')!==(h.level>=19))continue
        if(['overdrive','exploit'].includes(a.id)&&h.log.some(m=>m.id===a.id))continue
        const action=readTactic(a)
        if(action)h.log.push(action)
        continue
      }
      const item=readClassFields({id:a.id},a)
      if(a.id==='nimble')item.ac=int(a.ac,0,100)
      if(a.id==='shieldStride')item.distance=int(a.distance,0,500)
      if((attacks||reaction)&&!moves[a.id].defense&&a.id!=='combat'){
        Object.assign(item,readHit(a))
        if(moves[a.id].double){
          if(!a.second)continue
          item.second=readHit(a.second)
        }
      }
      if(a.id==='bravado')Object.assign(item,{die:int(a.die,1,20),bonus:int(a.bonus,-100,100),target:int(a.target,1,99)})
      if(reaction)h.reaction=false
      h.log.push(item)
    }
  }
  validateFocusLog(h)
  if(h.log.some(castReaction))h.reaction=false
  return h
}

export function packPF(h,key,delta){
  if(!Object.hasOwn(inventory,key)||![1,-1].includes(delta))return false
  if(!h.bag[key]&&(delta<0||Object.keys(h.bag).length>=200))return false
  const n=(h.bag[key]||0)+delta
  if(n>bagLimit(key))return false
  if(n)h.bag[key]=n
  else{
    delete h.bag[key]
    delete h.itemChoices[key]
    h.worn=h.worn.filter(k=>k!==key)
    if(h.reservedWorn){
      h.reservedWorn=h.reservedWorn.filter(k=>k!==key)
      if(!h.reservedWorn.length)delete h.reservedWorn
    }
  }
  return true
}

// Preserve the original build if restoring a class slot invalidates another choice.
export function moveArchetypes(h){
  const moves=movableArchetypes(h)
  if(!moves.length)return false
  const next=structuredClone(h)
  next.freeArchetype=true
  for(const [id,key] of moves){
    const to=id.replace('classFeat','archetypeFeat')
    next.picks[to]=key
    delete next.picks[id]
    for(const field of Object.keys(next.study))if(field.startsWith(id+'_')){
      next.study[to+field.slice(id.length)]=next.study[field]
      delete next.study[field]
    }
  }
  const {picks,study,increases}=next
  normalizePF(next)
  for(const [before,after] of [[picks,next.picks],[study,next.study],[increases,next.increases]]){
    if(Object.entries(before).some(([id,value])=>after[id]!==value))return false
  }
  Object.assign(h,next)
  return true
}

function clearStudy(h,slot){
  for(const id of Object.keys(h.study))if(id.startsWith(slot+'_'))delete h.study[id]
}
export function editPF(h,key,value){
  const [field,slot,index]=key.split('.')
  if(field==='bag'){
    if(Object.hasOwn(h.bag,slot)&&Number.isSafeInteger(value)&&value>0&&value<=bagLimit(slot))h.bag[slot]=value
    return
  }
  if(['folk','origin','free','trained'].includes(field)&&/^\d{1,2}$/.test(slot)&&Number(slot)<h[field].length)h[field][Number(slot)]=value
  else if(Object.hasOwn(profileChoices,field)){
    if(slot!==undefined||!validProfileField(field,value))return
    h[field]=value
  }
  else if(field==='spoken'){
    const id=canonicalLanguage(slot)
    if(index!==undefined||nativeLanguages(h).has(id))return
    if(value==='')delete h.spoken[id]
    else if(validLanguage(id,value))h.spoken[id]=value
    else return
  }
  else if(field==='qualification'){
    if(index!==undefined||typeof slot!=='string'||slot==='plane-'+h.dragon&&lineageLocked(h,'dragon'))return
    if(slot==='benediction'&&!h.qualifications.grantor)return
    if(slot==='grantor'&&grantorLocked(h))return
    if(slot==='splinter'&&value&&(Object.values(h.picks).includes(firstFrost)||!h.qualifications.splinter&&fullInvestment(h)))return
    const previous=h.qualifications[slot]
    if(value==='')delete h.qualifications[slot]
    else if(validQualification(slot,value))h.qualifications[slot]=value
    else return
    if(slot==='united'&&previous!==value){
      if(family(previous)!=='undead'||family(value)!=='undead')delete h.qualifications.undeadUnion
      delete h.qualifications.constructSpecial
    }
    if(slot==='grantor'&&previous!==value)delete h.qualifications.benediction
  }
  else if(field==='magicEvidence'){
    if(index!==undefined)return
    if(value==='')delete h.magicEvidence[slot]
    else if(validMagicEvidence(slot,value))h.magicEvidence[slot]=value
    else return
  }
  else if(field==='membership'||field==='event'){
    const records=field==='event'?h.events:h.memberships
    const conflict=field==='event'?eventConflict:membershipConflict
    if(index!==undefined||conflict(records,slot,value))return
    if(value==='')delete records[slot]
    else records[slot]=value
  }
  else if(['special','variant','heighten','signature','spiritHeight','flexHeight','attuned','omitted','substitute'].includes(field))editMagic(h,field,slot,value,index)
  else if(field==='energyScar'){
    if(h.background!=='db/xbyQ1RAF6x4ceXLf'||value!==''&&!scarTypes.includes(value))return
    // Keep an existing custom Lore. Only rename the automatic suggestion.
    if(!h.originLore.trim()||h.originLore===scarLore(h.energyScar))h.originLore=scarLore(value)
    h.energyScar=value
  }
  else if(field==='otherBlessing'){
    if(h.background!=='blessed'||lineageLocked(h,field))return
    h.otherBlessing=value===1
  }
  else if(field==='giftSpell'){
    const g=h.magic?.gifts?.[Number(slot)]
    if(!g||!giftRule(g).towns||giftLocked(h,g))return
    if(value==='')g.key=''
    else if(!selectSpell(h,'gifts',Number(slot),value))return
  }
  else if(field==='giftRank'){
    const gift=h.magic?.gifts?.[Number(slot)]
    if(!gift?.ranks?.includes(value))return
    gift.rank=value
  }
  else if(field==='dragon'||field==='dragonResist'){
    const choices=field==='dragon'?heritageDragons(h):dragonResistanceOptions(h)
    if(lineageLocked(h,field)||value!==''&&!choices.includes(value))return
    h[field]=value
  }
  else if(['starSign','familyPatron','magiphage'].includes(field)){
    if(lineageLocked(h,field))return
    if(field==='starSign'&&value&&!signsFor(h).some(r=>r.spells[0]===value))return
    if(field==='familyPatron'&&value&&!patrons.some(r=>r.patron===value))return
    if(field==='magiphage'&&(!h.magiphage||!traditionKeys.includes(value)))return
    h[field]=value
  }
  else if(field==='giftTradition'||field==='giftAttribute'){
    const gift=h.magic?.gifts?.[Number(slot)]
    if(!gift||giftLocked(h,gift))return
    const rule=giftRule(gift)
    if(field==='giftTradition'&&!traditionLocked(h,gift)&&giftTraditions(h,rule).includes(value))gift.tradition=value
    if(field==='giftAttribute'&&rule.intelligence&&[3,5].includes(value))gift.attribute=value
  }
  else if(field==='itemChoices'&&h.bag[slot]&&benefits[slot]?.choice)h.itemChoices[slot]=value
  else if(field==='study'&&/^(?:ancestryFeat\d{1,2}_(?:fey|evolve|adapt|augment|extra_augment)|(?:class|archetype)Feat\d{1,2}_(?:disciple|benefactor))$/.test(slot)){
    if(typeof value!=='string'||lineageLocked(h,slot)||lineageConflict(h.study,slot,value))return
    h.study[slot]=value
  }
  else if(field==='study'&&/^(?:qiTradition|classFeature(?:(?:5|9|13|17)_(?:impulse|junction|skill|overlap)|3_blessing|7_epithet|(?:5|15)_implement)|heritage_(?:attack|material|form)|bonusClass1_(?:focusSpell|witchAttack)|bonusGeneral1_weapon|(?:class|archetype|skill|general|ancestry)Feat\d{1,2}_(?:\d|feat|focus|(?:class_)?focusSpell|path|extra|branch|class|tradition|attribute|source|variant|emotion|divine|trick[12]|philosophy|shape|entity|weapon|topic|attack|sense|lash|motion|witchAttack|blessing|master|order|crossOrder|element|impulse|overlap))$/.test(slot)){
    if(focusLocked(h,slot))return
    if(/_(?:trick[12]|class|impulse|overlap)$/.test(slot))delete h.pendingFeats[slot]
    h.study[slot]=value
  }
  else if(field==='elementSchool')h.study.classFeature1_element=value
  else if(field==='classArchetype'){
    if(typeof value!=='string'||value&&value!==optionalArchetype[h.profession]&&!classInfo(h).castOptions.includes(value))return
    if(value!==h.classArchetype&&h.classArchetype&&h.picks.classFeat2===h.classArchetype){
      if(h.pendingFeats.classFeat2)h.picks.classFeat2=h.pendingFeats.classFeat2
      else delete h.picks.classFeat2
    }
    h.classArchetype=value
  }
  else if(field==='legendWeakness')h.legendWeakness=value
  else if(Object.hasOwn(faithLabels,field)){
    if(faithLocked(h)||typeof value!=='string'||value&&!Object.hasOwn(faithChoices(h,field),value))return
    if(field==='legacyAlignment'&&h[field]!==value)delete h.qualifications.benediction
    h[field]=value
  }
  else if(field==='deity'||field==='font'||field==='alternateDomain'||field==='sanctification'){
    if(faithLocked(h)||typeof value!=='string')return
    if(field==='deity'&&value&&!Object.hasOwn(deities,value))return
    if(field==='sanctification'){
      const state=sanctity(h)
      if(state.automatic||value&&!state.options.includes(value))return
    }
    if(field==='deity'&&value!==h.deity)h.sanctification=h.deityAlignment=h.favoredWeapon=''
    h[field]=value
  }
  else if(field==='domains'||field==='advancedDomains'){
    if(faithLocked(h)||!/^\d$/.test(slot)||!h[field][slot]||h[field].includes(value))return
    h[field][slot]=value
  }
  else if(field==='tactic')editTactic(h,slot,value)
  else if(field==='discipline'&&disciplines.includes(h.profession))selectDiscipline(h,classInfo(h),slot,Number(index),value)
  else if(field==='evolution'&&h.profession==='summoner'&&!h.log.length)h.evolution=value
  else if(field==='threshold'&&h.profession==='kineticist'){
    const n=Number(slot)
    if(index!==undefined||!thresholds.includes(n)||String(n)!==slot||n>h.level)return
    if(!value)delete h.thresholds[n]
    else if(readThresholds({[n]:value})[n]&&!gatesAt(h,classInfo(h),n-1).known.includes(value))h.thresholds[n]=value
    else return
  }
  else if(field==='impulse'&&h.profession==='kineticist'&&/^[01]$/.test(slot))h.battle.impulses[slot]=value
  else if(field==='animal'&&h.profession==='barbarian')h.battle.animal=int(value,0,animalAttacks.length-1)
  else if(field==='advances'&&Object.hasOwn(h.advances,slot)&&/^[0-3]$/.test(index))h.advances[slot][index]=value
  else if(['paths','increases','picks'].includes(field)&&/^[a-zA-Z0-9-]+$/.test(slot)){
    if(field==='paths'&&h.paths[slot]!==value){
      h.legacyPatron=h.legacySchool=''
      endRage(h)
      expireWood(h)
      if(h.profession==='kineticist')h.battle=battleState(h.profession)
      h.log=[]
      h.reaction=true
    }
    if(field==='picks'){
      if(value===firstFrost&&h.picks[slot]!==value&&fullInvestment(h))return
      // Only a first-level choice can commit a new casting dedication.
      // A file from an older build is reviewed separately when loaded.
      if(slot==='classFeat2'&&castingVariants[value]&&value!==h.classArchetype&&value!==h.picks[slot])return
      if(h.picks[slot]!==value)clearStudy(h,slot)
      if(value&&value===h.pendingFeats[slot])for(const [id,choice] of Object.entries(h.deferredStudy||{})){
        if(id.startsWith(slot+'_'))h.study[id]=choice
      }
      delete h.pendingFeats[slot]
    }
    h[field][slot]=value
  }
  else if(['skilled','perfection','secondPath','lastPath','weaponGroup','potency','striking','defense','resilient','tradition'].includes(field)){
    if(field==='tradition'&&value!==h.tradition){
      h.magic=h.magic?{archetypes:h.magic.archetypes,gifts:h.magic.gifts}:null
      h.log=[]
    }
    h[field]=value
  }
  else if(field==='profession'&&Object.hasOwn(classes,value)&&value!==h.profession)setProfession(h,value)
  else if(['ancestry','background','profession'].includes(field)){
    if(!Object.hasOwn({ancestry:peoples,background:backgrounds,profession:classes}[field],value))return
    if(field==='ancestry'&&h.ancestry!==value){
      delete h.pendingFeats.ancestryFeat1
      clearStudy(h,'heritage')
    }
    if(field==='background'&&h.background!==value){
      h.starSign=''
      for(const key of originLoreFields)h[key]=''
      h.originSkill=h.originFeat=h.originTerrain=h.craft=''
      h.waterOnly=false
    }
    h[field]=value
  }else if(['traditional','shield','sneak','mighty','freeArchetype','waterOnly'].includes(field))h[field]=value===1
  else if(['acumen','originSkill','originFeat','originTerrain',...originLoreFields,'craft','skillFocus','secondFocus','size','adaptation','heritageSkill','heritageResist','bonusGeneral','bonusClass','elfHeritage','featChoice','folkSkill','folkLore','kit','armor','baseSkill','ancestryFeat','heritage','classFeat','skillFeat','expert','general','secondFeat','secondSkill','key','level'].includes(field)){
    if(field==='originLore'&&lineageLocked(h,field))return
    if(field==='level'&&(!Number.isInteger(value)||value<1||value>20))return
    if(field==='level'&&h.level!==value){expireWood(h);h.log=[];h.reaction=true}
    if(field==='secondFeat'){
      delete h.picks.classFeat2
      delete h.pendingFeats.classFeat2
      delete h.pendingFeats.secondFeat
    }
    if(field==='ancestryFeat'){
      delete h.pendingFeats.ancestryFeat1
      if(h.ancestryFeat!==value)clearStudy(h,'ancestryFeat1')
    }
    if(['classFeat','bonusClass','skillFeat','secondSkill','general','bonusGeneral'].includes(field))delete h.pendingFeats[field]
    if(field==='skillFeat'&&value!==h.skillFeat)h.skillFocus=''
    if(field==='secondSkill'&&value!==h.secondSkill)h.secondFocus=''
    h[field]=value
  }else return
  normalizePF(h)
}

export const moves={
  ...classMoves,
  strike:{name:'Удар',cost:1,attacks:1},
  move:{name:'Перемещение',cost:1},raise:{name:'Поднять щит',cost:1},
  other:{name:'Другое действие',cost:1},combat:{name:'Другая атака',cost:1,attacks:1},
  reactiveShield:{name:'Защитная реакция',cost:0,reaction:true,defense:true},
  nimble:{name:'Ловкое уклонение',cost:0,reaction:true,defense:true},
  shieldStride:{name:'Защитное перемещение',cost:1,defense:true},
  reactive:{name:'Ответный удар',cost:0,reaction:true},
  sudden:{name:'Стремительная атака',cost:2,attacks:1,feat:true},
  vicious:{name:'Мощный удар',cost:2,attacks:2,feat:true},
  intimidating:{name:'Устрашающий удар',cost:2,attacks:1,feat:true},
  lunge:{name:'Выпад',cost:1,attacks:1,feat:true},
  quick:{name:'Быстрое извлечение',cost:1,attacks:1,feat:true}
}
export const degrees=['Критический провал','Провал','Успех','Критический успех']
export function check(die,bonus,dc){
  const total=die+bonus,delta=total-dc
  const base=delta>=10?3:delta>=0?2:delta<=-10?0:1
  const grade=int(base+(die===20?1:die===1?-1:0),0,3)
  return {total,grade,shift:grade-base}
}
const proficiency=(rank,level)=>rank?level+rank*2:0
const actionCost=m=>m.id==='cast'||m.id==='partner'?m.cost:moves[m.id].cost
const actionsUsed=h=>h.log.reduce((n,m)=>n+actionCost(m),0)
export function calculatePF(h){
  const r=peoples[h.ancestry],b=originInfo(h),c=classInfo(h)
  const mods=modifiers(h),[str,dex,con,intel,wis]=mods
  const trainingInfo=training(h,intel)
  const {has,...learned}=progress(h,trainingInfo,b)
  const general=generalOptions(h,modifiers(h,1),heritageOf(h))
  const heritage=heritageOf(h),{feats,blocked}=featOptions(h),feat=feats[h.ancestryFeat],elf=elfOf(h)
  const advanced=advancement(h,c,learned,folkStats(h))
  const faith=sanctity(h)
  const protection=armorRanks(h,c)
  c.ranks=protection
  const move=baseMovement(h)
  const shell=secondarySurki(h.study)==='h311'
  const plate=heritage.natural||(shell&&peoples.surki.heritages.h311.natural)||(benefits[h.ancestryFeat]?.natural&&feat.name)
  const natural=heritage.natural?h.heritage:shell?'h311':(plate||feat.id===3095?h.ancestryFeat:'')
  const a=plate?{...armor.breastplate,name:plate,price:0,bulk:0}:
    feat.id===3095?{...armor.none,name:feat.name,medium:true,bonus:3,cap:1}:
    h.armor==='none'&&Object.values(advanced.picks).includes(scales)?{...armor.none,bonus:2,cap:3}:
    h.armor==='none'&&[8051,5735].includes(feat.id)?{...armor.none,bonus:1,cap:3}:armor[h.armor]
  const equipment=wornBonuses(h)
  const multilingual=[...learned.lines,...advanced.lines].reduce((count,[,,key])=>
    count+(key===talents[5181].key?1:benefits[key]?.multilingual||0),0)
  learned.languages=multilingual*((heritage.polyglot?3:2)+Math.max(0,(advanced.ranks['Общество']||0)-2))
  const classFeats=castingFeats(h).filter(Boolean)
  const awards=h.campaignFeats.filter(k=>(k===reborn||k===lord||campaignFeats[k]?.requires===lord)&&!campaignIssue(h,k))
  const passive=passives(h,classFeats,a,con,advanced.ranks)
  if(h.artifact){
    const type=h.artifact===splinterItem?'spirit':'cold'
    passive.resistances[type]=Math.max(h.level,passive.resistances[type]||0)
  }
  const w=strikeWeapon(h,c,classFeats)
  const attackRank=classRank(h,c,w,classFeats)
  const combat=classCombat(h,c,w,attackRank,classFeats)
  const resources=classResources(h,intel,classFeats)
  const mental=Math.max(h.fear,Number(!!h.battle.strain))
  const fatigue=Number(!!h.battle.fatigued)
  const clumsy=Number(activePath(h,c)==='Giant Instinct')
  const dexPenalty=Math.max(h.fear,clumsy)
  const speedBonus=Math.max([4409,4552].includes(feat.id)?5:0,passive.ancestrySpeed)+(hasGeneral(h,'fleet')?5:0)
  const monk=h.profession==='monk'&&a.category==='unarmored'&&h.level>=3?10+5*Math.floor((h.level-3)/4):0
  const slow=Math.max(0,(a.slow||0)-(str>=a.str?5:0)-(h.ancestryFeat==='iron'?5:0))
  const ikon=activeIkon(h)
  const penaltySpeed=h.profession==='barbarian'&&activePath(h,c)==='Ligneous Instinct'?10:0
  const statusSpeed=Math.max(monk,classSpeed(h),passive.speed,swiftBlessing(advanced.study)?5:0,ikon==='db/6dtTNqL4SdPFKOrh'?10:0)
  const speed=move.speed?Math.max(5,move.speed+speedBonus+statusSpeed+(equipment['land-speed']||0)-slow-penaltySpeed):0
  finishMovement(passive,move,speed)
  const armorRank=armorRankFor(protection,a)
  const basePenalty=a.category==='unarmored'?0:a.penalty??(a.medium?2:1)
  const penalty=str<a.str?basePenalty:0
  const armoredStealth=has(6461)||hasGeneral(h,talents[6461].key)||advanced.lines.some(([,,key])=>key===talents[6461].key)
  // On noisy armor the feat only restores the usual Strength exemption.
  const reduction=armoredStealth&&armorRank?Math.max(0,(advanced.ranks['Скрытность']||0)-1):0
  const stealthPenalty=a.noisy?(armoredStealth?penalty:basePenalty):Math.max(0,penalty-reduction)
  const armorPenalties={}
  const entries=[...Object.entries(skills),...Object.keys(advanced.ranks).filter(k=>!Object.hasOwn(skills,k)).map(k=>[k,3])]
  for(const [key,rank] of classLore(h)){
    if(!entries.some(t=>t[0]===key))entries.push([key,3])
    advanced.ranks[key]=Math.max(rank,advanced.ranks[key]||0)
  }
  const improvise=Math.max(passive.improvise,hasGeneral(h,'talent5233')?h.level-Number(h.level<5)-Number(h.level<7):0)
  const skillList=entries.map(([key,attr])=>{
    const rank=advanced.ranks[key]||0
    const prof=rank?proficiency(rank,h.level):improvise
    const flexible=a.flexible&&(key==='Акробатика'||key==='Атлетика')
    const armorPenalty=attr>1||flexible?0:key==='Скрытность'?stealthPenalty:penalty
    if(armorPenalty)armorPenalties[key]=armorPenalty
    const aura=h.battle.aura&&advanced.auraSkills.includes(key)?junctionBonus(h.level):0
    const bonus=mods[attr]+aura+Number(!rank&&h.ancestry==='samsaran')+prof-(attr===1?dexPenalty:attr>=3?mental:h.fear)-armorPenalty+(equipment[key]||0)
    return {key,rank,attr,bonus,assurance:advanced.assured.includes(key)?10+prof:null}
  })
  const hp=maxHP(h,con)
  const attacks=h.log.reduce((n,m)=>n+(m.id==='partner'?m.attacks:m.id==='cast'?(m.spellstrike?2:Number(!!spells[m.key].attack)):moves[m.id].attacks||0),0)
  const left=3-actionsUsed(h)
  const raised=h.shield&&h.shieldHP>10&&h.damage<hp&&h.log.some(m=>m.id==='raise'||m.id==='reactiveShield'||m.key===spiritShield)
  const ward=!!h.magic&&!h.magic.shieldCooldown&&h.log.some(m=>m.id==='cast'&&m.key==='shield'&&!m.disrupted)
  const outwit=h.battle.prey&&!h.battle.other&&c.primary==='Outwit'?1+Number(h.level>=17&&armorRank>=3):0
  const earth=Number(h.log.some(m=>m.junction&&m.gate==='Earth Gate'))
  const offGuard=Number(h.log.some(m=>(m.id==='exploit'||m.id==='swiftExploit')&&!check(m.die,m.bonus,m.target).grade))*2
  const guarded=h.partners.eidolon?.manifested&&h.log.some(x=>x.kind==='eidolon'&&['guard','pairGuard'].includes(x.mode))
  const acCircumstance=Math.max(earth,outwit,raised||guarded?2:Number(ward))
  const ac=10+proficiency(armorRank,h.level)+Math.min(dex,a.cap)+Math.max(a.bonus+h.defense,equipment.ac||0)+acCircumstance-offGuard-Math.max(dexPenalty,fatigue)+Number(ikon==='db/lJAQPRT2t8IABR4v')
  const anthem=Number(!!activeAnthem(h))
  const stat=combat.strategy?.intelligence?intel-h.fear:w.range?dex-dexPenalty:w.finesse?Math.max(str-h.fear,dex-dexPenalty):str-h.fear
  const baseAttack=proficiency(attackRank,h.level)+stat+Math.max(anthem,Number(ikon==='db/pHUi7KCh1DH5pxMe'))+w.attackBonus
  const map=Math.min(2,attacks)*combat.penalty
  const damageMod=w.range&&!w.traits.some(t=>t.startsWith('thrown'))?(w.traits.includes('propulsive')?Math.min(str,Math.floor(str/2)):0):
    w.finesse&&c.primary==='Thief'?Math.max(str,dex):str
  const empower=h.battle.empower?2*w.dice:0
  const dmg=damageMod+anthem+combat.extra+driveBonus(h,intel)+empower+(attackRank>=2?attackRank*c.specialization:0)
  const sneakDie=h.profession==='rogue'||classFeats.includes(shadowSneak)?6:classFeats.includes(combatFeats.sneak)?(h.level<6?4:6):0
  const sneakDice=h.profession!=='rogue'?1:1+Number(h.level>=5)+Number(h.level>=11)+Number(h.level>=17)
  const attention=Math.max(c.ranks.perception,h.acumen==='Внимание'?(h.level>=17?3:2):0)
  const perception=wis+proficiency(attention,h.level)-mental+(equipment.perception||0)+passive.perception+Number(ikon==='db/hfn5w8ZuI22vfimn')
  const ranks=saveKeys.map((key,i)=>Math.max(c.ranks[key],h.acumen===saveNames[i]?(h.level>=17?3:2):0))
  const saves=[con,dex,wis].map((mod,i)=>mod+proficiency(ranks[i],h.level)-Math.max(i===1?dexPenalty:i===2?mental:h.fear,fatigue)+Math.max(h.resilient,equipment['saving-throw']||0,equipment[saveKeys[i]]||0))
  saves[1]+=heritage.reflex||0
  if(raised&&classFeats.includes(combatFeats.reflexShield))saves[1]+=2
  saves[0]+=passive.saves
  saves[2]+=passive.saves
  if(ikon==='db/9mYcuun58wYNL1Ci')saves[0]++
  if(ikon==='db/N1hWQx0IuKWjZ2dn')saves[2]++
  const checks=[{key:'Внимание',bonus:perception,rank:attention},...saveNames.map((key,i)=>({key,bonus:saves[i],rank:ranks[i]})),...skillList]
  if(h.profession==='thaumaturge'){
    const rank=craftRank(h.level)
    checks.push({key:'Эзотерические знания',rank,attr:5,bonus:mods[5]+proficiency(rank,h.level)-mental,ref:'db/cvQmPkJtybMcHinK'})
  }
  const plan=combat.plan
  const familiar=h.partners.familiar
  if(familiarHas(h,c,'accompany')&&familiar.nearby&&familiar.damage<h.level*(familiarHas(h,c,'tough')?7:5)){
    const performance=checks.find(t=>t.key==='Исполнение')
    performance.bonus+=performance.rank>=3?2:1
  }
  if(plan?.skill&&!plan.other&&!plan.checked){
    for(const t of checks)if(t.key==='Внимание'||t.attr>=3){
      t.strategy=plan.clue?2:1
      t.bonus+=t.strategy
    }
  }
  const initiative=Math.max(passive.initiative,heritage.initiative||0,b.initiative||0,hasGeneral(h,talents[5160].key)?2:Number(feat.id===1424))
  if(initiative)checks.push({key:'Инициатива · Внимание',bonus:perception+initiative,rank:attention})
  if(h.profession==='commander'&&h.level>=3){
    const lore=checks.find(t=>t.key==='Знание · Военное дело')
    checks.push({key:'Инициатива · Военное дело',bonus:lore.bonus+initiative,rank:lore.rank,ref:'db/2IysodKQuf62jmd7'})
  }
  const features=[[heritage.name,heritage.brief,h.heritage],[feat.name,feat.brief,h.ancestryFeat],
    ...(h.familyPatron?[[deities[h.familyPatron].name,'Покровитель семьи',h.familyPatron]]:[]),
    ...(h.starSign?[[signFor(h).sign,'Знак рождения · '+spells[h.starSign].name,h.starSign]]:[]),
    ...(elf?[[elf.name,elf.brief,h.elfHeritage]]:[]),...(h.bonusGeneral?[general[h.bonusGeneral]]:[]),
    ...(h.featChoice?[[feat.name+' · Выбор',h.featChoice,h.ancestryFeat]]:[]),
    ...(heritage.tough&&!b.feats.includes(5227)?[talentLine(talents[5227].name)]:[]),...(h.heritage==='versatile'?[general[h.general]]:[]),
    ...(b.rare||b.ref?[[b.name,b.text,b.ref||'origin/'+h.background]]:[]),
    ...(h.otherBlessing?[['Дар ведущего',h.blessingNote||'Уточните эффект у ведущего.']]:[]),
    ...(h.background==='db/UU4MOe7Lozt9V8tg'?[['Ощущение духов','Постоянный эффект происхождения.','db/3ehSrqTAm7IPqbIZ']]:[]),
    ...(classFeats.includes('prodigy')?[talentLine(talents[5179].name)]:[]),
    ...learned.lines,...c.traits,...c.pathLines,
    ...(h.deity?[[deities[h.deity].name,[deities[h.deity].group,c.divineSkill&&c.baseSkill,h.font&&'Источник · '+spells[h.font].name,
      'Любимое оружие · '+(favoredWeapon(h)?.name||'выберите в «Личности»')].filter(Boolean).join(' · '),h.deity]]:[]),
    ...(h.philosophy?[[philosophies[h.philosophy],'Философия',h.philosophy]]:[]),
    ...['legacyAlignment','deityAlignment','legacyPatron','legacySchool'].filter(k=>h[k]).map(k=>[faithLabels[k],faithChoices(h,k)[h[k]]+' · Прежняя редакция']),
    ...(faith.trait||faith.conflict?[['Освящение',[sanctityNames[faith.trait],faith.conflict].filter(Boolean).join(' · ')]]:[]),
    ...learnedDomains(h).map(k=>['Домен · '+domains[k][0],spells[domains[k][1]].name,domains[k][1]]),
    ...h.advancedDomains.map(k=>['Высший домен · '+domains[k][0],spells[domains[k][2]].name,domains[k][2]]),
    ...c.grants.filter(([k])=>!classFeats.includes(k)).map(([k,name])=>[name,'От специализации',k]),
    ...classFeats.filter(k=>c.feats[k]&&!advanced.lines.some(t=>t[2]===k)).map(k=>[...c.feats[k].slice(0,2),k]),
    ...advanced.lines,...c.featureLines]
  let cost=0,load=0,coins=0,treasure=0
  for(const [key,n] of Object.entries(h.bag)){
    const [price,bulk,,category]=inventory[key]
    cost+=price*n
    load+=bulk*n
    if(category)treasure+=price*n
    if(category==='coin')coins+=n
  }
  const coinBulk=Math.floor(coins/1000)
  load+=10*coinBulk
  const gold=(100*learned.budget-cost-kit[h.kit].price-a.price-(h.shield?200:0))/100
  const bulkLimit=5+str+(equipment.bulk||0)+Number(h.heritage==='h407')+2*Number(feat.id===8046)+2*Number(has(5156)||hasGeneral(h,talents[5156].key)||advanced.lines.some(([,,key])=>key===talents[5156].key))
  const canBlock=['druid','champion'].includes(h.profession)||hasShieldImplement(h,c,advanced.study)||c.primary==='Warpriest'||c.features.some(x=>x[1]==='block')||hasGeneral(h,talents[5212].key)
  const quickBlock=canBlock&&classFeats.includes(combatFeats.quickBlock)&&!h.quickBlockSpent
  if(h.shield&&passive.reactiveShield)combat.actions.push('reactiveShield')
  if(classFeats.includes(combatFeats.nimble))combat.actions.push('nimble')
  if(h.shield&&classFeats.includes(combatFeats.shieldStride))combat.actions.push('shieldStride')
  const bulk=Math.floor((load+kit[h.kit].bulk+a.bulk+(h.shield?10:0))/10)
  const vision=visionNames[passive.vision],languages=[r.languages,...passive.language,heritage.language,feat.id===4542?'Небесный':'',h.profession==='druid'?'Дикопеснь':'',...selectedLanguages(h)].filter(Boolean).join(', ')
  const classDC=10+proficiency(c.ranks[h.profession],h.level)+mods[h.key]-(h.key>=3?mental:h.key===1?dexPenalty:h.fear)
  const sources=Object.values(h.magic?.archetypes||{})
  const grants=featFocus(h)
  const focusRank=Math.max(focusProficiency(h,c,grants),Number(classFeats.includes(disciple)),blessingProficiency(h))
  if(focusRank)c.ranks.spellcasting=Math.max(focusRank,c.ranks.spellcasting||0)
  for(const source of sources)c.ranks.spellcasting=Math.max(c.ranks.spellcasting,source.proficiency)
  if((sources.length||focusRank)&&!c.magic&&h.profession!=='champion'){
    const native=[...grants.values()].find(g=>g.job===h.profession)
    c.spellAttribute=native?.attribute??sources[0]?.attribute??5
  }
  const baseDC=10+proficiency(c.ranks.spellcasting,h.level)-mental
  const primalExpert=Object.values(advanced.picks).includes('feat4048')&&['anteater','gremlin'].includes(feyForm(advanced.study)?.id)
  const innateDC=tradition=>10+proficiency(Math.max(primalExpert&&tradition==='primal'?2:1,c.ranks.spellcasting||0),h.level)-mental
  const spellDC=baseDC+mods[c.spellAttribute]
  const dc=c.magic?spellDC:classDC
  return {awards,r,b,c,mods,learned,general,equipment,passive,sneakDie,quickBlock,acCircumstance,fly:move.fly,burrow:move.burrow,combat,resources,initial:initialFeats(h,c,learned),bulkLimit,canBlock,magic:magicInfo(h,spellDC,attacks,baseDC,mods,innateDC,classDC),acumenOptions:acumenOptions(c),protection,advanced,attackRank,sneakDice,lightTrained:!!protection.light,mediumTrained:!!protection.medium,heritage,feat,feats,blocked,natural,folk:folkStats(h),folkHP:folkHP(h),swim:move.swim,climb:move.climb,languages,trainingInfo,checks,hp,ac,raised,perception,saves,classDC,dc,baseAttack,map,dmg,attacks,left,lastCost:h.log.length?actionCost(h.log.at(-1)):0,features,classFeats,vision,
    w,a,speed,gold,bulk,coins,coinBulk,treasure:treasure/100,ward,penalty,armorPenalties,attack:baseAttack-map,extraLanguages:learned.languages+passive.languages+Math.max(0,intel)+Number(h.ancestry==='human')+(heritage.languages||0)+(feat.languages||0)}
}

function readHit(a){
  const hit={die:int(a.die,1,20),bonus:int(a.bonus,-100,100),target:int(a.target,1,99),damage:int(a.damage,0,999)}
  if(a.weakness)hit.weakness=int(a.weakness,0,99)
  if(a.keen===true)hit.keen=true
  return hit
}
const reactionInLog=h=>h.log.some(m=>moves[m.id]?.reaction||castReaction(m)||m.mode==='retort'||m.mode==='retortSecond')
export function canAct(h,d,id){
  if(!Object.hasOwn(moves,id)||h.dead||h.damage>=d.hp||moves[id].cost>d.left)return false
  if(!classActionAllowed(h,d,id))return false
  const {plan,finished}=d.combat
  if(moves[id].attacks&&finished)return false
  if(plan?.skill&&!plan.other&&(moves[id].reaction||moves[id].attacks&&id!=='combat'))return false
  if((id==='raise'||id==='reactiveShield')&&(!h.shield||h.shieldHP<=10||d.raised))return false
  if(moves[id].defense&&!d.combat.actions.includes(id))return false
  if(id==='shieldStride'&&!d.raised||id==='nimble'&&d.bulk>d.bulkLimit)return false
  if(moves[id].reaction)return h.reaction&&!reactionInLog(h)
  return !moves[id].feat||d.classFeats.includes(id)
}
function rollDice(roll,n,faces){
  let result=0
  for(let i=0;i<n;i++)result+=roll(faces)
  return result
}
function rollHit(h,d,id,roll,second=false,hits=0){
  const {combat}=d
  const die=(!second&&combat.strategy?.die)||h.manual||roll(20),target=h.target
  const bonus=moves[id].reaction?d.baseAttack:d.baseAttack-combat.penalty*Math.min(2,d.attacks+Number(second))
  let {grade}=check(die,bonus,target)
  const hit={die,bonus,target,damage:0}
  if(h.profession==='swashbuckler'&&h.level>=15&&d.attackRank>=3&&die===19&&grade===2){
    hit.keen=true
    grade=3
  }
  if(grade===1&&(id==='finisher'||id==='riposte'&&h.level>=19)&&combat.finisher){
    const sum=rollDice(roll,combat.finisher,6)
    hit.damage=Math.floor(sum/(d.classFeats.includes('db/qeLpqH2cMSmIrILV')?1:2))
  }
  if(grade>=2)Object.assign(hit,strikeDamage(h,d,grade===3,roll,id,hits))
  return hit
}
export function strikeDamage(h,d,crit,roll=sides,id='strike',hits=0){
  const {w,combat}=d,hit={}
  const dice=(n,faces)=>rollDice(roll,n,faces)
  const extra=id==='vicious'?1+Number(h.level>=10)+Number(h.level>=18):0
  const trait=kind=>Number(w.traits.find(t=>t.startsWith(kind+'-d'))?.split('-d')[1])||0
  const fatal=crit?trait('fatal'):0,deadly=crit?trait('deadly'):0
  let amount=d.dmg+dice(w.dice+extra,fatal||w.die)
  if(w.fireDie)amount+=roll(w.die)
  if(h.battle.boost&&boostAllowed(h,d.c,w))amount+=roll(6)
  if(id==='finisher')amount+=dice(combat.finisher,6)-combat.finisher
  if(id==='furious')amount+=h.battle.rage
  if(h.sneak&&d.sneakDie)amount+=dice(d.sneakDice,d.sneakDie)
  if(combat.precision)amount+=dice(hits&&combat.precisionDie===8?preyDice(h.level,hits):combat.precision,combat.precisionDie)
  hit.damage=Math.max(1,amount)*(crit?2:1)
  if(fatal)hit.damage+=roll(fatal)
  if(deadly)hit.damage+=dice(Math.max(1,w.dice-1),deadly)
  if(exposed(h)){
    hit.weakness=exposed(h)
    hit.damage+=hit.weakness
  }
  return hit
}
export function takePartnerAction(h,kind,mode,roll=sides){
  return partnerAction(h,calculatePF(h),kind,mode,roll,check,healthPF)
}
export function takeAction(h,id,roll=sides){
  const d=calculatePF(h),move=moves[id]
  if(!canAct(h,d,id))return false
  if(Object.hasOwn(disciplineMoves,id)){
    h.log.push(useDiscipline(h,id))
    return true
  }
  if(Object.hasOwn(tactics,id)){
    h.log.push(performTactic(h,d,id,roll,check,healthPF))
    return true
  }
  const item={id}
  if(classMoves[id])startClassAction(h,d,item,roll,check)
  if(id==='nimble')item.ac=d.ac+Math.max(0,2-d.acCircumstance)
  if(id==='shieldStride')item.distance=Math.floor(d.speed/2)
  if((move.attacks||move.reaction)&&!move.defense&&id!=='combat'){
    Object.assign(item,rollHit(h,d,id,roll))
    if(d.combat.strategy)item.strategic=true
    const hits=h.log.reduce((sum,m)=>sum+(m.preyHits||0),0)
    if(move.double)item.second=rollHit(h,d,id,roll,true,hits+Number(item.damage>0))
    if(h.battle.prey&&!h.battle.other){
      const count=Number(item.damage>0)+Number(!!item.second?.damage)
      if(count)item.preyHits=count
    }
  }
  finishClassAction(h,item)
  if(move.reaction)h.reaction=false
  h.log.push(item)
  return true
}
export function castPF(h,index,options={},roll=sides){
  const d=calculatePF(h),row=d.magic?.rows[index]
  const {cost=1,linger=false,melee=false,spellstrike=false,amp=false}=options
  if(!Number.isInteger(index)||(spellstrike?amp||!canSpellstrike(h,d,row,cost):!canCast(h,d,row,cost,linger,amp)))return false
  const {key,source}=row,s=spells[key]
  const slot=row.slot
  const item={id:'cast',key,slot,cost:spellCost(s,cost),focus:source==='focus',bond:source==='bond',rounds:1}
  if(row.archetype)item.archetype=row.archetype
  if(row.innate)item.innate=row.innate
  if(row.spirit>=0)item.spirit=row.spirit
  if(row.aura>=0)item.aura=row.aura
  if(row.rank>1)item.rank=row.rank
  if(source==='font')item.font=true
  if(amp){item.amp=true;item.cost=psiCost(key);item.focus=true}
  if(h.battle.strain){
    item.flat=h.manual||roll(20)
    if(item.flat<6){
      item.disrupted=true
      paySpell(h,item)
      h.log.push(item)
      return true
    }
  }
  let grade=2
  if(spellstrike){
    const hit=rollHit(h,d,'strike',roll)
    Object.assign(item,hit,{cost:2,spellstrike:true})
    if(spellCost(s,cost)!==2)item.castCost=spellCost(s,cost)
    h.battle.discharged=true
    const result=check(hit.die,hit.bonus,hit.target).grade
    grade=s.attack?result:result===0?0:2
    if(!result)item.disrupted=true
  }else if(s.attack||linger||key==='spell1762'){
    const pool=row.innate||row.grant?row:row.archetype?d.magic.sources[row.archetype]:d.magic
    const die=h.manual||roll(20),bonus=s.attack?pool.currentAttack:d.checks.find(t=>t.key==='Исполнение').bonus
    const target=s.attack?h.target:linger?h.dc:0
    Object.assign(item,{die,bonus,target})
    grade=check(die,bonus,target).grade
    if(linger){
      item.focus=grade>=2
      item.rounds=grade===3?4:grade===2?3:1
    }
  }
  if(!spellstrike&&h.profession==='magus'&&source==='focus'&&(!row.grant||row.grant.job==='magus')&&!row.archetype&&item.cost>0&&h.battle.discharged){
    h.battle.discharged=false
    item.recharged=true
  }
  if((melee||spellstrike&&!d.w.range)&&key==='spell1565')item.melee=true
  rollSpellEffect(h,d,row,item,grade,roll)
  paySpell(h,item)
  h.log.push(item)
  return true
}
export function spellDice(d,row,item){
  const {key}=row,s=spells[key]
  let dice=s.dice
  if(key==='harm'||key==='heal')dice=[d.classFeats.includes(key==='heal'?'hands':divineFeats.harm)?'1d10':'1d8']
  if(key==='spell1906')dice=['1d'+d.w.die]
  if(item.melee)dice=['2d6']
  if(actionDamage[key]){
    const formula=actionDamage[key](row.rank)[(item.castCost??item.cost)-1]
    return formula==null?null:[formula]
  }
  if(key==='barrage')dice=Array(item.cost*Math.ceil(row.rank/2)).fill('1d4+1')
  else if(key==='heal'||key==='harm')dice=Array(row.rank).fill(dice[0])
  else if(item.melee)dice=[(row.rank+1)+'d6']
  else if(dice&&s.interval&&s.heighten){
    const steps=Math.floor((row.rank-Math.max(1,s.rank))/s.interval)
    dice=[...dice,...Array(Math.max(0,steps)).fill(s.heighten).flat()]
  }
  if(isTouch(key))dice=[row.rank+'d6']
  if(animalHealing(key)&&item.cost===2)dice=[row.rank+s.dice[0].slice(1)+'+'+8*row.rank]
  if(key===shadowBlast)dice=[(row.rank+1)+'d8']
  if(row.source==='psi')dice=psiDice(key,row.rank,item.amp,item.melee)||dice
  return dice
}
export function rollSpellEffect(h,d,row,item,grade,roll=sides){
  const {key}=row,dice=spellDice(d,row,item)
  if(dice){
    let amount=0
    if(grade>=2||grade===1&&key==='spell2008'){
      for(const formula of grade===1?dice.slice(1):dice){
        if(typeof formula==='number'){amount+=formula;continue}
        const [n,faces,add=0]=formula.split(/[d+]/).map(Number)
        amount+=rollDice(roll,n,faces)+add
      }
      if(key==='spell1906')amount=Math.max(1,amount+d.mods[row.grant?.attribute??d.c.spellAttribute])
      const bonus=spellBonus(h,row)
      if(bonus)item.spellBonus=bonus
      amount+=Math.max(bonus,Number(!!d.magic.anthem&&key!=='spell1678'))
      if(grade===3)amount*=2
    }
    item.amount=amount
  }
}
export function undoAction(h){
  const item=h.log.pop()
  if(!item)return
  if(item.id==='partner')return undoPartner(h,item)
  if(Object.hasOwn(disciplineMoves,item.id))return undoDiscipline(h,item)
  if(Object.hasOwn(tactics,item.id))return undoTactic(h,item)
  if(moves[item.id]?.reaction)h.reaction=true
  if(item.id==='cast'){
    if(item.spellstrike)h.battle.discharged=false
    if(item.recharged)h.battle.discharged=true
    refundSpell(h,item)
  }else undoClassAction(h,item)
}
export function endEncounter(h){
  tickDiscipline(h,true)
  endRage(h,true)
  expireWood(h)
  if(h.profession==='guardian')h.battle.spent=false
  if(h.profession==='swashbuckler')h.battle.panache=0
  if(h.profession==='psychic'){h.battle.ready=false;endPsyche(h.battle)}
  if(h.magic)h.magic.anthem=0
  h.log=[]
  h.turn=1
  h.quickBlockSpent=false
  h.reaction=true
}
export function beginDay(h){
  endEncounter(h)
  if(h.partners.familiar)h.partners.familiar.used=[]
  if(disciplines.includes(h.profession))restDiscipline(h,true)
  else if(['kineticist','inventor','thaumaturge','guardian'].includes(h.profession))resetTactics(h,true)
  else h.battle=battleState(h.profession,{animal:h.battle.animal,instinct:h.battle.instinct})
  h.invested=investedCount(h)
  delete h.pausedSplinter
  magicDay(h)
}
export function takeBreak(h){
  if(h.log.length||h.dead||h.dying)return false
  const b=h.battle
  if(h.profession==='barbarian'){
    if(b.rage)return false
    b.lock=0
    b.fatigued=false
  }else if(h.profession==='inventor')resetTactics(h)
  else if(h.profession==='commander'||h.profession==='runesmith')restDiscipline(h)
  else if(h.profession==='alchemist')b.vials=Math.max(0,b.vials-2)
  else return false
  return true
}
export function heroRecovery(h,prevent=false){
  if(!h.dying||h.dead&&(!prevent||h.dying<limit(h))||!h.heroPoints)return false
  h.dead=false
  h.heroPoints=0
  h.dying=0
  return true
}
export function nextTurn(h){
  const decay=tickBattle(h,classInfo(h))
  tickTactics(h)
  tickDiscipline(h)
  if(decay)healthPF(h,-decay)
  if(h.magic)h.magic.anthem=Math.max(0,activeAnthem(h)-1)
  if(h.magic?.shieldCooldown)h.magic.shieldCooldown--
  h.turn=Math.min(99999,h.turn+1)
  h.log=[]
  h.quickBlockSpent=false
  h.reaction=true
  h.fear=Math.max(0,h.fear-(h.ancestryFeat==='feat4387'?2:1))
}
function toughToKill(h){
  if(h.profession==='guardian'&&h.level>=3&&!h.battle.saved&&!h.dead&&h.dying>=3){
    h.battle.saved=true
    h.dying=2
  }
}
export function healthPF(h,delta,critical=false,block=false,physical=false,intercept=false){
  if(h.dead||!Number.isSafeInteger(delta)||!delta)return false
  const d=calculatePF(h)
  if(delta>0){
    if(!h.damage||intercept)return false
    h.damage=Math.max(0,h.damage-delta)
    if(h.dying){h.dying=0;h.wounded++}
  }else{
    let amount=-delta
    const extra=guardReaction(h)
    if(intercept){
      if(block||h.profession!=='guardian'||h.damage===d.hp||!extra&&!h.reaction)return false
      if(extra)h.battle.spent=true
      else h.reaction=false
    }
    const type=physical===true?'physical':physical
    amount=Math.max(0,amount+damageAdjustment(d,type,intercept))
    if(block){
      const magical=block==='magic'
      const quick=!magical&&d.quickBlock
      if(!amount||!h.reaction&&(magical||!extra&&!quick)||h.damage===d.hp||(magical?!d.ward:!d.raised||!d.canBlock))return false
      amount=Math.max(0,amount-(magical?5*Math.ceil(h.level/4):5))
      if(magical)h.magic.shieldCooldown=100
      else h.shieldHP=Math.max(0,h.shieldHP-amount)
      if(quick)h.quickBlockSpent=true
      else if(extra&&!magical)h.battle.spent=true
      else h.reaction=false
    }
    const absorbed=Math.min(h.temp,amount)
    h.temp-=absorbed
    if(!h.temp&&h.battle.wood)h.battle.wood=false
    if(!h.temp&&h.battle.temporary)h.battle.temporary=false
    const old=h.damage
    h.damage=Math.min(d.hp,old+amount-absorbed)
    if(amount>=2*d.hp)h.dead=true
    else if(amount&&h.damage===d.hp){
      h.dying+=1+Number(critical)+(h.dying?0:h.wounded)
      toughToKill(h)
    }
  }
  normalizePF(h)
  return true
}
export function recoveryDC(h){
  const hide=Object.values(h.picks).some(k=>benefits[k]?.gremlinHide)
  const base=hide?(tough(h)?6:9):(tough(h)?9:10)
  return base-Math.max(0,...h.worn.map(k=>benefits[k]?.recovery||0))+(heritageOf(h).nine?0:h.dying)
}
export function recoverPF(h,die){
  if(!h.dying||h.dead)return
  const result=check(die,0,recoveryDC(h))
  applyRecovery(h,result.grade)
  return result
}
export function applyRecovery(h,grade){
  if(!h.dying||h.dead||!Number.isInteger(grade)||grade<0||grade>3)return false
  setDying(h,Math.max(0,h.dying+[2,1,-1,-2][grade]))
  return true
}
