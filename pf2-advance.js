import {craftRank} from './pf2-tactics.js'
import {fullInvestment} from './pf2-wear.js'
import {membershipStatus,orderIssue,studyOrder,eventStatus} from './pf2-membership.js'
import {profileStatus} from './pf2-origins.js'
import {slotSources,castingSources,casterName,halcyonPath,attendantPath,firstFrost,cascadeFeat} from './pf2-archetype-magic.js'
import {influences} from './pf2-spellcasting.js'
import {classLore,runeCapacity,runeSelection} from './pf2-disciplines.js'
import {runeByName} from './pf2-runes.js'
import {equipmentRanks,weaponTraining,physicalTraits,baseMovement,finishMovement} from './pf2-effects.js'
import {weaponRanks,weaponLabels} from './pf2-combat.js'
import {benefits,archetypeRules,featRules,featureOptions,heritages,otherCasting,deities,archetypeExtras,classFocusGrants,spellTraits,weaponFamiliarity} from './pf2-tables.js'
import {extraPath,hasHands,studyFocus,focusChoices,timeMage} from './pf2-focus.js'
import {magicAccess} from './pf2-magic.js'
import {magicRequirement,hallowed,flexibleCaster,elementalist,expandedElements,elementNames,philosophies,philosophyOptions,philosophyOf,elementsAt,wizardElement} from './pf2-magic-conditions.js'
import {inflexibleFeats} from './pf2-tables.js'
import {qualification,loreQualification,splinterItem} from './pf2-qualifications.js'
import {thresholds,gatesAt,gateRequirement,gateChoices,junctionOptions,junctionSkills,junctionNote,isKineticImpulse,elementsFor,addElement,overlap} from './pf2-gates.js'
import {castingVariants,focusGrants} from './pf2-tables.js'
import {innateGifts,giftRule,giftName} from './pf2-innate.js'
import {fontRequirement,domainLimit,divineFeats,sanctity,sanctityRequirement,deityRequirement,favoredWeapon,simpleFavored,legacyFaithStatus} from './pf2-faith.js'
import {partnerRequirement,packSize,additionalCompanion,captainConflict,beastmaster,undeadMaster,maturePack,packMaster,companionCry} from './pf2-companions.js'
import {familiarMaster,familiarSage,enhancedFamiliar} from './pf2-bonds.js'
import {canEvolve,feyForm,lineageFeat,magiphageSkill,bodyChoice,bodyRequirement,beastSenses,thlipit,vowLore} from './pf2-lineage.js'
import {acolyte,disciple,dragonSkill,studyDraconic} from './pf2-dragons.js'
import {attributes,skills,talents} from './pf2-data.js'
import {abilities,byKind,classInfo,classes,peoples,folkFeats,heritageOf,heritageRequirement,isClassSlot,archetypeTags,loreChoice,loreKey,traditionKeys,traditions,traditionSkills,flexible,plantAccess,spells,kit} from './pf2-play.js'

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
  return Object.entries(h.picks).filter(([id,k])=>id.startsWith('classFeat')&&!featRules[k]?.primary&&!castingVariants[k]&&
    !h.picks[id.replace('classFeat','archetypeFeat')]&&(['Посвящение','Архетип'].includes(abilities[k][2])||extraPath(h,id,k))&&!archetypeRules[k]?.skill)
}
const profNames={fortitude:'Стойкость',reflex:'Рефлекс',will:'Воля',perception:'Внимание',unarmed:'Безоружные атаки',advanced:'Продвинутое оружие',
  hellPlate:'Латы Адского рыцаря',hellBreast:'Нагрудник Адского рыцаря',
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
const armaments='db/XHaxSBOaFMnBbBKt',secondBlessing='db/VZczZNj3ozCj1Lzk',devoutBlessing='db/lix0Utu4g8mQ0ZtI'
const witchAttacks=[['hair','Живые волосы'],['nails','Мистические ногти'],['teeth','Железные зубы']]
const implementsList=classes.thaumaturge.paths[0][1].map(([key,name])=>[key,name])
const reactionImplements=classes.thaumaturge.paths[0][1].filter(([, ,name])=>['Amulet','Bell','Weapon','Shield'].includes(name))
const studyHas=(study,kind,key)=>Object.entries(study).some(([field,value])=>field.endsWith('_'+kind)&&value===key)
export const hasShieldImplement=(h,c,study)=>h.profession==='thaumaturge'&&(c.primary==='Shield'||studyHas(study,'implement','db/84GDSAXaMKMTg2IT'))
export const swiftBlessing=study=>studyHas(study,'blessing','db/Z6E1O8X7CFcyczB1')
const trickster='db/CbqaiI0TKsyDywDr'
const tricks=byKind.Архетип.filter(k=>abilities[k][1]===4&&abilities[k][3]===abilities[trickster][3])
// Flexible Spellcaster has a single feat and no two-feat restriction.
const flexiblePath=abilities[flexibleCaster][3]
const elementalMagic='db/pUkUC8HHom2DmYzz'
const traitNames={...elementNames,darkness:'тьма',polymorph:'полиморф',vitality:'жизненность',cold:'холод',plant:'растение'}
export const philosophyElements=id=>philosophies[id].map(t=>traitNames[t]).join(', ')
const familiarPaths=[familiarMaster,familiarSage].map(k=>abilities[k][3])
const student='db/eHjqNXgylSuvA887',seeker='db/Ze9vb0wlRmWWqnXC',sentry='db/bWYnjNa2RknMoibg',vigilant='db/1YFrl8I6ZGo7BIM9'
const signiferArmor='db/wDo5dsSmyJqfmPgj'
const domora='db/R56DLSqoBG8dX4Zv'
const earlyEntry={[seeker]:student,[vigilant]:sentry,[domora]:familiarMaster}
const kineticFeats=byKind.Класс.filter(k=>abilities[k][3].includes('kineticist'))
const classOptions=new Map(Object.keys(classes).map(job=>[job,byKind.Класс.filter(k=>abilities[k][1]<=10&&abilities[k][3].includes(job))]))
const repeatable=new Set(['assurance','talent5114','talent5181','talent5214','talent5122',weaponTraining,'feat5393',...Object.keys(extraPaths)])
const werecreature='db/AfreuohzCrdqJdRt',vessel='db/0ogbBzSD7fmiWp9d'
// Animal form only. Hybrid attacks and the character's normal speeds do not count.
const shapes=[
  ['werebat','Летучая мышь','Клыки · ходьба 10 фт. · полёт 15 фт.',['jaws','size','fly']],
  ['werebear','Медведь','Челюсти и когти · ходьба 25 фт.',['jaws','claw','size','land']],
  ['wereboar','Кабан','Бивни · ходьба 30 фт.',['horn','size','land']],
  ['werecrocodile','Крокодил','Челюсти · ходьба 25 фт. · плавание 15 фт.',['jaws','size','swim']],
  ['weremoose','Лось','Рога · ходьба 25 фт.',['horn','size','land']],
  ['wererat','Крыса','Маленький размер · челюсти и когти · ходьба 25 фт.',['jaws','claw','land']],
  ['wereshark','Акула','Челюсти · плавание 35 фт.',['jaws','size','swim']],
  ['weretiger','Тигр','Челюсти и когти · ходьба 25 фт.',['jaws','claw','size','land']],
  ['werewolf','Волк','Челюсти · ходьба 30 фт.',['jaws','size','land']]
]
const entities=[['demon','Демон','',['demon']],['aberration','Аберрация','',['outer']],['outer','Внешняя сущность','',['outer']],
  ['fey','Фея','',['fey']],['other','Другая сущность','',[]]]
const forms={
  shape:{feat:werecreature,label:'Звериный облик',options:shapes,needs:{horn:'рога или бивни',jaws:'клыки или челюсти',claw:'когти',
    size:'размер больше маленького',fly:'скорость полёта',land:'только наземная скорость',swim:'скорость плавания'}},
  entity:{feat:vessel,label:'Сущность живого сосуда',options:entities,needs:{demon:'демон',outer:'аберрация или внешняя сущность',fey:'фея'}}
}
function studyForm(h,k,slot,study,training,lines){
  const type=k===werecreature?'shape':'entity'
  const {label,options}=forms[type],id=slot+'_'+type
  const choice=options.find(([key])=>key===h.study?.[id])
  const list=[['','Уточните при посвящении'],...options.map(([key,name])=>[key,name])]
  training.push({id,slot,list,key:choice?.[0]||'',label,attribute:true,hint:choice?.[2]})
  if(choice){
    study[id]=choice[0]
    lines.push([label+' · '+choice[1],choice[2]||abilities[k][0],k])
  }
}
const weaponList=Object.values(kit).filter(w=>w.category!=='unarmed').sort((a,b)=>a.name.localeCompare(b.name,'ru'))
function studyWeapon(h,k,slot,n,picks,study,training,lines){
  const id=slot+'_weapon',at={...h,level:n,picks,study}
  const martial=equipmentRanks(at,classInfo(at),false).martial
  if(k===weaponTraining&&!martial){
    study[id]='martial'
    lines.push(['Воинское оружие',abilities[k][0]+' · эксперт с 11-го уровня',k])
    return
  }
  const previous=new Set(Object.entries(study).filter(([key])=>/^(generalFeat\d+|bonusGeneral1)_weapon$/.test(key)).map(([,v])=>v))
  const pool=weaponList.filter(w=>k==='feat5679'?w.group==='sword':k==='feat4480'?w.uncommon&&(w.category!=='advanced'||martial):
    w.category==='advanced'&&!previous.has(w.ref))
  const label=k==='feat5679'?'Практика с мечом':k==='feat4480'?'Нетрадиционное оружие':'Продвинутое оружие'
  const choice=pool.find(w=>w.ref===h.study?.[id])
  const list=[['',k==='feat5679'?'Без практики':'Выберите оружие'],...pool.map(w=>[w.ref,w.name])]
  const hint=k==='feat4480'?'Принадлежность оружия к народу или другой культуре согласуйте с ведущим.':
    k==='feat5679'?'Выберите имеющийся у героя меч во время ежедневной подготовки.':'С 11-го уровня ранг повышается до эксперта.'
  training.push({id,slot,list,key:choice?.ref||'',label,attribute:true,hint,optional:k==='feat5679'})
  if(choice){
    study[id]=choice.ref
    lines.push([label+' · '+choice.name,abilities[k][0],choice.ref])
  }
}
export function initialStudy(h,training=[],lines=[]){
  const study={}
  if(h.classArchetype===elementalist){
    study.classFeat2_philosophy=philosophyOf(h)
    if(wizardElement(h))study.classFeature1_element=wizardElement(h)
  }
  bodyChoice(h,h.heritage,'heritage',{},study,training,lines)
  bodyChoice(h,h.ancestryFeat,'ancestryFeat1',{},study,training,lines,physicalVision(h,h.ancestryFeat,{},study))
  if(h.heritage==='versatile'&&h.general===weaponTraining)studyWeapon(h,weaponTraining,'generalFeat1',1,{},study,training,lines)
  if(h.bonusGeneral===weaponTraining)studyWeapon(h,weaponTraining,'bonusGeneral1',1,{},study,training,lines)
  if(['feat4480','feat5679'].includes(h.ancestryFeat))studyWeapon(h,h.ancestryFeat,'ancestryFeat1',1,{},study,training,lines)
  return study
}
function physicalVision(h,k,picks,study){
  if(k!==beastSenses)return 0
  const keys=[h.ancestryFeat,...Object.values(picks)].filter(id=>id!==k)
  return physicalTraits({...h,picks,study},keys,{}).vision
}
const signed=n=>n>=0?'+'+n:String(n)
function rankReason(label,rank,min){
  return rank>=min?'':label+' · '+rankNames[min]+(rank?' (сейчас '+rankNames[rank]+')':' (нет обучения)')
}
export function classGrants(h,c,level){
  const at=level!==h.level&&(c.seneschal||['animist','runesmith'].includes(h.profession))?classInfo({...h,level}):c
  const keys=at.grants.map(x=>x[0])
  if(c.features.some(([n,k])=>n<=level&&k==='block')||c.primary==='Warpriest'||hasShieldImplement(h,c,{}))keys.push('talent5212')
  return keys
}

const traditionLabel=keys=>keys.map(giftName).join(' или ')
export function castingRequirement(h,c,picks,study,keys){
  if(castingSources(h,c,picks,study).some(([,name])=>!keys||keys.some(k=>giftName(k)===name)))return ''
  return 'Нужно заклинательство класса или базовое заклинательство архетипа'+(keys?' · '+traditionLabel(keys):'')
}
// A check and its explanation use the same snapshot at the time of acquisition.
export function requirementsAt(h,c,level,taken,ranks,mods,picks={},paths=new Set(),study={},classSource=h.profession){
  let history
  let prof,loreRanks,trait,access,innate,available,weapons,at,job,physical
  const traits=()=>physical??=physicalTraits({...h,level,picks,study},taken,ranks)
  const magic=()=>access??=magicAccess(h,level,taken,picks,study)
  const gifts=()=>innate??=innateGifts({...h,level,picks,study},taken,ranks)
  const known=()=>available??=magic().spells(gifts())
  function proficiency(key){
    if(!prof){
      at={...h,level,picks,study}
      job=classInfo(at)
      prof=equipmentRanks(at,job,taken.has('talent5120'))
      if(taken.has('talent5130')&&h.acumen){
        const stat=Object.keys(profNames).find(k=>profNames[k]===h.acumen)
        if(stat)prof[stat]=Math.max(prof[stat]||0,level>=17?3:2)
      }
    }
    return prof[key]||(key==='hellPlate'?prof.heavy:key==='hellBreast'?prof.medium:0)||0
  }
  function weaponTrainingAtLevel(){
    proficiency('simple')
    return weapons??=weaponRanks(at,{...job,ranks:prof},[...taken])
  }
  function traditionIndex(job){
    if(job===h.profession)return traditions.indexOf(c.magic)
    for(const [slot,k] of Object.entries(picks)){
      if(otherCasting[k]?.job===job)return traditionKeys.indexOf(study[slot+'_tradition'])
      if(abilities[k]?.[7]!==job)continue
      const branch=classes[job].paths[0][1].find(([id])=>id===study[slot+'_branch'])
      if(branch)return traditionKeys.indexOf(branch[5]||study[slot+'_tradition'])
    }
    return -1
  }
  function missing([type,key,min,label]){
    switch(type){
      case 'ancestryFeature':return peoples[h.ancestry].innate?.includes(key)?'':'Нужна особенность народа «'+min+'»'
      case 'multiAncestry':{
        const kin=heritageOf(h).kin
        return kin&&kin!==h.ancestry||taken.has('talent5115')||taken.has('feat3532')?'':'Нужен доступ к чертам двух народов, например через «Приёмный народ»'
      }
      case 'living':return peoples[h.ancestry].traits?.includes('undead')||key.some(id=>taken.has(id))?'Нужен живой герой. У персонажа уже есть признак нежити.':''
      case 'noRage':return h.profession==='barbarian'||taken.has('db/WVU0c8rgcpGSRqSi')?'У героя уже есть действие «Ярость»':''
      case 'bomberDiscovery':return h.profession==='alchemist'&&c.primary==='Bomber'&&level>=5?'':'Нужно открытие бомбометателя с 5-го уровня'
      case 'cause':{
        const defend=key==='resistance'
        const names=defend?['Grandeur','Justice','Liberation','Redemption']:['Desecration','Iniquity','Obedience']
        const choices=classes.champion.paths[0][1].filter(([, ,name])=>names.includes(name))
        if(h.profession==='champion'?names.includes(c.primary):taken.has('db/7wk6yVM3OJdc4LEU')&&choices.some(([id])=>paths.has(id)))return ''
        return 'Нужна реакция чемпиона · '+choices.map(([,name])=>name).join(', ')
      }
      case 'epithet':case 'blessing':return studyHas(study,type,key)?'':(type==='epithet'?'Эпитет':'Благословение')+' · «'+min+'»'
      case 'witchAttack':return studyHas(study,'witchAttack',key)?'':'Выберите «Живые волосы» в черте «'+abilities[armaments][0]+'»'
      case 'implementReaction':
        return h.profession==='thaumaturge'&&reactionImplements.some(([id])=>c.chosen[0][0]===id||studyHas(study,'implement',id))?'':'Нужно орудие с реакцией · амулет, колокол, оружие или щит'
      case 'diacritic':{
        if(h.profession==='runesmith'){
          const known=runeSelection(h.battle,level,runeCapacity({level},[...taken])).runes
          if(known.some(name=>runeByName.get(name)?.diacritic))return ''
        }
        return 'Добавьте диакритическую руну подходящего уровня в репертуар рунотворца'
      }
      case 'font':return fontRequirement(h,key)
      case 'notAberration':return peoples[h.ancestry].traits?.includes('aberration')?'Недоступно существу с признаком «Аберрация»':''
      case 'deity':return deityRequirement(h,key,min)
      case 'favored':{
        const w=favoredWeapon(h)
        if(!w)return h.deity?'Выберите любимое оружие божества в разделе «Личность»':deityRequirement(h,'any')
        if(key==='simple')return simpleFavored(w)?'':'Любимым оружием должно быть простое оружие или безоружная атака'
        return rankReason('Любимое оружие · '+w.name,weaponTrainingAtLevel().rank(w),min)
      }
      case 'sanctified':return sanctityRequirement(trait??=sanctity(h,picks,study).trait,key)
      case 'divineSkill':{
        const skills=[...new Set(['Религия',...deities[h.deity]?.skills||[]])]
        return skills.some(s=>ranks[s]>=key)?'':rankNames[key]+' · '+skills.join(' или ')
      }
      case 'partner':return partnerRequirement(h,c,level,taken,key,picks,study)
      case 'body':case 'iruxi':case 'form':return bodyRequirement(h,taken,picks,study,type,key)
      case 'sense':{
        const {vision,senses}=traits()
        if(key==='scent')return senses.scent?'':'Нужно обоняние'
        if(key==='lowLight')return vision>=1?'':'Нужно сумеречное зрение'
        return vision>=2?'':'Нужно ночное зрение'
      }
      case 'speed':{
        const move=baseMovement(h)
        const speed=move.speed+Math.max(traits().ancestrySpeed,taken.has('nimble')||taken.has('feat4552')?5:0)+(taken.has('fleet')?5:0)+(swiftBlessing(study)?5:0)
        finishMovement(traits(),move,speed)
        if(key==='swim')return min?(move.swim?'':'Нужна скорость плавания'):(move.swim?'Уже есть скорость плавания':'')
        return move.fly>=min?'':'Нужна постоянная скорость полёта от '+min+' фт. · сейчас '+(move.fly||0)
      }
      case 'shape':case 'entity':{
        const {feat,label,options,needs}=forms[type]
        const slot=Object.keys(picks).find(s=>picks[s]===feat)
        const choice=slot&&options.find(([k])=>k===study[slot+'_'+type])
        const exact=type==='shape'&&options.find(([id])=>id===key)
        if(exact?choice===exact:choice?.[3].includes(key))return ''
        return label+' · '+(exact?'требуется «'+exact[1]+'»':'условие «'+needs[key]+'»')+(choice?' (сейчас '+choice[1]+')':' · укажите при посвящении')
      }
      case 'ancestryWeapons':return [...taken].some(k=>weaponFamiliarity[k]?.access)?'':'Нужна черта с доступом ко всему оружию с признаком народа'
      case 'weapon':{
        return rankReason(weaponLabels[key],weaponTrainingAtLevel().requiredRank(key),min)
      }
      case 'pack':{
        const master=key==='mature'?packMaster(picks,study):beastmaster
        if(packSize(h,level,taken,picks,study,master)>=2)return ''
        return master===undeadMaster?'Нужны два спутника-нежити':'Нужны два верных зверя и доступ к действию «Позвать зверя-компаньона»'
      }
      case 'spellSlots':
        if(key)return magic().highest>=key?'':'Нужна ячейка заклинаний от '+key+'-го ранга · сейчас '+magic().highest
        return slotSources(h,c,picks,study).length?'':'Нужна магия из ячеек заклинаний'
      case 'castingFeature':return castingRequirement(h,c,picks,study,key)
      case 'spell':{
        if(known()[min||'any'].has(key))return ''
        const where=min==='slot'?' из ячейки':min==='repertoire'?' в репертуаре':''
        return 'Нужно заклинание «'+spells[key].name+'»'+where
      }
      case 'spellTrait':
        for(const k of known().any)if(spellTraits[k]?.some(t=>key.includes(t)))return ''
        return 'Нужно заклинание с признаком '+key.map(t=>'«'+traitNames[t]+'»').join(' или ')
      case 'element':{
        return Object.values(picks).includes(elementalist)&&elementsAt(picks,study).includes(key)?'':'В философию должна входить стихия «'+traitNames[key]+'»'
      }
      case 'spellRank':return rankReason('Атаки и СЛ заклинаний',magic().proficiency,key)
      case 'focusPool':return magic().pool?'':'Нужен запас очков фокуса'
      case 'focusSpell':
        if(key)return magic().keys.has(key)?'':'Нужно заклинание фокусировки «'+spells[key].name+'»'
        return magic().keys.size?'':'Нужно хотя бы одно заклинание фокусировки'
      case 'domainSpell':return magic().domain?'':'Нужно заклинание домена · проверьте божество и домены'
      case 'focusClass':return key==='monk'?(magic().qi?'':'Нужно заклинание ки'):(magic().warden?'':'Нужно заклинание смотрителя')
      case 'curriculum':return magic().curriculum?'':'Нужна школа с заклинаниями учебной программы'
      case 'repertoire':return magic().repertoire?'':'Нужен репертуар или возможность подготавливать заклинания'
      case 'spellbook':return magic().book?'':'Нужна книга заклинаний'
      case 'casts':{
        const {casting}=magic()
        if(!key)return casting.size||gifts().length?'':'Нужна возможность творить заклинания'
        return key.some(k=>casting.has(giftName(k))||gifts().some(g=>g.tradition===k))?'':'Нужна магия традиции · '+traditionLabel(key)
      }
      case 'innate':{
        const matches=gifts().some(g=>{
          const {ref}=giftRule(g)
          if(key&&!abilities[ref]?.[3]?.includes(key)&&(key==='elf'||heritages[ref]?.[2]!==key))return false
          return min==='focus'?magic().focus.has(giftName(g.tradition)):!min||min.includes(g.tradition)
        })
        if(matches)return ''
        const source=key==='elf'?' от черты эльфа':key?' от родословной или черты народа «'+peoples[key].name+'»':''
        const tradition=min==='focus'?' · традиция должна совпадать с заклинанием фокусировки':min?' · '+traditionLabel(min):''
        return 'Нужно врождённое заклинание'+source+tradition
      }
      case 'layOnHands':return hasHands(h,taken,picks,study)?'':'Нужно заклинание преданности «Наложение рук»'
      case 'dragonFocus':return taken.has(key)||c.primary==='Bloodline: Draconic'&&taken.has(min)?'':'Нужно заклинание фокусировки «'+spells[label].name+'»'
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
        if(i<0)return 'Укажите специализацию и традицию · '+casterName(key)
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
  function check(k,freeTrick=false){
    const [,minimum,,,requirements]=abilities[k]
    if(h.classArchetype===flexibleCaster&&inflexibleFeats.includes(k))return 'Несовместимо с гибкой подготовкой заклинаний'
    if(minimum>level&&!(freeTrick&&tricks.includes(k)))return 'Доступно с '+minimum+' ур. · выбор на '+level+' ур.'
    const rule=featRules[k]
    if(rule?.primary&&c.dedication!==k)return 'Основная специализация «'+rule.primary[1]+'» · выберите в разделе «Класс»'
    if(level>1&&(rule?.first||abilities[k][3]?.includes('dragonblood')&&abilities[k][3].includes('lineage')))return 'Только при создании героя на 1-м уровне'
    const reasons=[]
    if(rule?.qualification){
      const {reason}=check.qualification(k)
      if(reason)reasons.push(reason)
    }
    if(rule?.elements||isKineticImpulse(k)){
      const {reason}=check.gate(k)
      if(reason)reasons.push(reason)
    }
    if(rule?.magicCheck){
      const {reason}=check.magic(k)
      if(reason)reasons.push(reason)
    }
    if(rule?.profile){
      const {reason}=profileStatus(h,rule.profile,level,taken)
      if(reason)reasons.push(reason)
    }
    if(rule?.legacyFaith){
      const {reason}=legacyFaithStatus(h,c,rule.legacyFaith)
      if(reason)reasons.push(reason)
    }
    if(rule?.membership){
      const {reason}=membershipStatus(h,rule.membership,level)
      if(reason)reasons.push(reason)
    }
    if(rule?.events&&!(rule.alternative&&taken.has(rule.alternative)))for(const key of rule.events){
      const {reason}=eventStatus(h,key,level,rule.withoutEvent)
      if(reason)reasons.push(rule.alternative?'Нужно «'+abilities[rule.alternative][0]+'» или '+reason:reason)
    }
    if(rule?.exclusive&&taken.has(rule.exclusive))reasons.push('Несовместимо с чертой «'+abilities[rule.exclusive][0]+'»')
    const order=orderIssue(k,taken,study)
    if(order)reasons.push(order)
    if(captainConflict(taken,k))reasons.push('Капитан с последователем не может получить такого спутника')
    if(k===acolyte&&h.heritage==='h334'&&h.dragon&&!ranks[dragonSkill(h.dragon)])
      reasons.push('Нужно обучение по традиции покровителя · '+dragonSkill(h.dragon))
    if(k===divineFeats.alternate&&!deities[h.deity]?.alternate.length)reasons.push('У божества нет альтернативного домена')
    const heritage=heritageRequirement(h,k)
    if(heritage)reasons.push(heritage)
    for(const [key,min] of requirements){
      if(key===undefined)continue
      if(key===beastmaster&&archetypeRules[k]?.paths?.includes(undeadMaster)&&taken.has(undeadMaster))continue
      if(key==='db/eR0sifECG27CC4do'&&taken.has('db/1fVKWWYjlVtOECku'))continue
      const reason=missing([min===undefined?'feat':typeof key==='number'?'stat':'skill',key,min])
      if(reason)reasons.push(reason)
    }
    for(const group of rule?.groups||[]){
      if(k===companionCry&&level>=6&&taken.has(undeadMaster)&&group.some(([type,key])=>type==='partner'&&key==='animal'))continue
      if(archetypeExtras[k]&&group.some(([type,key])=>type==='class'&&key===classSource))continue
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
  check.magic=k=>magicRequirement(h,c,k,level,taken,paths,magic)
  check.qualification=(k,topic)=>qualification(h,featRules[k].qualification,level,taken,picks,study,ranks,w=>weaponTrainingAtLevel().rank(w),topic,known)
  check.gate=k=>gateRequirement(k,level,history??=gatesAt(h,c,level,picks,study))
  return check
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
    if(featRules[k]?.qualification==='splinter')return isClassSlot(slot.id)&&
      !!(h.bag[splinterItem]||h.qualifications?.splinter||h.picks[slot.id]===k||h.pendingFeats?.[slot.id]===k)
    // The old Signifer dedication has no selectable equivalent in Remaster.
    if(k===signiferArmor)return isClassSlot(slot.id)
    if(!tags||kind==='Архетип'&&!dedications.has(pathFor(k,dedications)))return false
    // Older versions offered some skill feats in class slots.
    if(archetypeRules[k]?.skill)return ['Навык','Общая'].includes(slot.label)||slot.label==='Класс'&&h.picks?.[slot.id]===k
    return isClassSlot(slot.id)
  }
  const path=extraPath(h,slot.id,k,dedications)
  if(path)return isClassSlot(slot.id)&&dedications.has(path)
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
  const increases={},nextIncrease=new Map(),picks={},steps=[],lines=[],pending={},review={},auraSkills=[]
  const taken=new Set([h.ancestryFeat,h.classFeat,h.bonusClass,h.bonusGeneral,...learned.lines.map(x=>x[2]),...classGrants(h,c,2)])
  if(h.heritage==='versatile')taken.add(h.general)
  const dedications=new Map(),timeline=slots(h)
  const progress=tag=>{
    const scion=abilities[domora][3],master=abilities[familiarMaster][3]
    if(dedications.has(scion)&&(tag===scion||tag===master))return dedications.get(scion)+(dedications.get(master)||0)
    if(familiarPaths.includes(tag))return familiarPaths.reduce((sum,path)=>sum+(dedications.get(path)||0),0)
    if((tag===abilities[student][3]||tag===abilities[seeker][3])&&dedications.has(abilities[seeker][3]))
      return (dedications.get(abilities[student][3])||0)+dedications.get(abilities[seeker][3])
    return dedications.get(tag)
  }
  const options=[...new Set([...Object.keys(skills),...learned.trained])]
  const training=[],study=initialStudy(h,training,lines),scaling=new Set(),paths=new Set()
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
  function focusOptions(k){
    if(k==='assurance')return options.filter(s=>ranks[s]&&!assured.includes(s))
    if(k==='talent5122')return assured.filter(s=>recall(s)&&ranks[s]>=2&&!automatic.includes(s))
    if(k==='talent5214')return Object.keys(skills).filter(s=>!ranks[s])
  }
  function masterOptions(k,n){
    return [beastmaster,undeadMaster].filter(master=>taken.has(master)&&
      (k!==additionalCompanion||packSize(h,n,taken,picks,study,master)<4))
  }
  function unavailable(k,check,slot){
    const [,,kind,tag]=abilities[k],bonus=benefits[k]
    if(k===firstFrost&&h.qualifications?.splinter)return 'Герой уже связан с Осколком неизбежности'
    if(k===firstFrost&&h.picks[slot.id]!==k&&fullInvestment(h))return 'Дневной предел инвестиций исчерпан'
    if(castingVariants[k]&&slot.id!=='classFeat2')return 'Только ячейка черты класса 2-го уровня · выберите архетип в разделе «Класс»'
    const extra=slot&&extraPath(h,slot.id,k,dedications)
    if(extra&&slot.level<archetypeExtras[k][1])return extra+' · с '+archetypeExtras[k][1]+' ур.'
    if(k===additionalCompanion&&!masterOptions(k,slot.level).length)return 'У повелителя уже четыре спутника'
    if(k==='feat5393'&&!canEvolve(h,study))return 'Нет свободной эволюции родословной сурки'
    const remaining=slot&&focusChoices(h,k,slot.id,study)
    if(remaining?.length===0)return classFocusGrants[k]?.mode?'Выберите подходящую специализацию с новым заклинанием':'Все доступные заклинания уже получены'
    const repeatFocus=classFocusGrants[k]?.spells?.length>1||classFocusGrants[k]?.mode==='extra'||
      focusGrants[k]?.dedication===hallowed&&remaining?.length
    if(taken.has(k)&&k!==overlap&&!repeatFocus&&!bonus?.mastery&&!repeatable.has(k)&&!archetypeRules[k]?.advanced){
      let limit=featRules[k]?.limit||1
      if(featRules[k]?.qualification==='benediction'){
        const n=Object.values(picks).filter(v=>v===k).length
        if(n>=3)return 'Уже получены три благословения'
        const min=n===1?14:18
        if(slot.level<min)return 'Следующее благословение доступно с '+min+' ур.'
        limit=3
      }
      if(k==='domain'||k===divineFeats.advanced){
        const earlier=[h.classFeat,h.bonusClass,...Object.values(picks)]
        if(taken.has(h.secondFeat)&&!picks.classFeat2)earlier.push(h.secondFeat)
        limit=domainLimit(h,k,earlier)||1
        if(earlier.filter(f=>f===k).length>=limit)return 'Все доступные домены уже выбраны'
      }
      if(bonus?.seaGremlin&&heritageOf(h).en==='Fuath Gremlin')limit=2
      if(bonus?.improveVision&&!peoples[h.ancestry].sight)limit=2
      if(limit===1)return 'Уже получено'
      const initial=k===armaments?[h.classFeat,h.bonusClass,!picks.classFeat2&&h.secondFeat]:[h.ancestryFeat]
      if([...initial,...Object.values(picks)].filter(v=>v===k).length>=limit)return 'Уже получено'
    }
    const reason=check(k)
    if(reason)return reason
    if(extraPaths[k]&&(!pathOptions(k).length||extraPaths[k]==='bard-muse'&&Object.values(picks).filter(id=>id===k).length>=3))return 'Нет доступной дополнительной специализации'
    if(focusOptions(k)?.length===0)return k==='talent5122'?'Нужны ранг «Эксперт» и «Уверенность» в одном навыке для действия «Вспомнить информацию»':'Нет подходящего навыка для выбора'
    if(kind==='Посвящение'){
      if(abilities[k][7]===h.profession)return 'Это основной класс героя'
      if(dedications.has(tag))return 'Посвящение уже получено'
      const related=otherCasting[k]?.attendant
      for(const name of dedications.keys()){
        if(name===abilities[related]?.[3]||name===flexiblePath)continue
        if(name===abilities[earlyEntry[k]]?.[3])continue
        if(familiarPaths.includes(name)&&familiarPaths.includes(tag))continue
        const total=progress(name)
        if(total<2)return 'Сначала выберите две черты · '+name+' ('+total+'/2)'
      }
    }
    if(bonus?.resiliency&&classes[h.profession].hp>bonus.resiliency)return 'Класс должен давать не более '+bonus.resiliency+' ПЗ за уровень'
    if(bonus?.mastery){
      if(!Object.values(ranks).includes(1)||!Object.values(ranks).includes(2))return 'Нужны два навыка с рангами «Обучен» и «Эксперт»'
      if(Object.values(picks).filter(v=>v===k).length>=5)return 'Можно выбрать до пяти раз'
    }
    return ''
  }
  function specialize(k,n,slot,nested=false){
    if(['feat1239','feat4048','feat5390','feat5393','feat3103','feat3111'].includes(k))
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
  function featureChoice(slot,kind,label,list=featureOptions[kind]){
    const options=list.filter(([id])=>!studyHas(study,kind,id)&&(kind!=='implement'||id!==c.chosen[0][0]))
    const id=slot+'_'+kind
    const choice=options.find(([k])=>k===h.study?.[id])
    training.push({slot,id,key:choice?.[0]||'',label,list:[['','Выберите вариант'],...options],attribute:true,article:kind!=='witchAttack'})
    if(!choice)return
    const [key,name]=choice
    study[id]=key
    lines.push([name,label,kind==='witchAttack'?armaments:key])
    if(kind==='epithet'&&key!=='db/1I85hvg8k1aVrj5c'&&!taken.has('db/9rHQn9Hn8JhY2e4V')){
      const spark='db/9rHQn9Hn8JhY2e4V'
      taken.add(spark)
      lines.push([abilities[spark][0],'От эпитета · '+name,spark])
    }
    if(kind==='implement'&&key==='db/84GDSAXaMKMTg2IT')taken.add('talent5212')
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
    const saved=h.deferredMagic?.[job]
    if(job==='gunner'){
      chooseValue(slot,'attribute','Характеристика стрелка',[3,5].map(i=>[String(i),attributes[i]]),saved?.attribute===5?'5':'3')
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
    const previous=traditionKeys[traditions.indexOf(saved?.tradition)]
    chooseValue(slot,'tradition','Традиция · '+casterName(job),options.map(k=>[k,traditions[traditionKeys.indexOf(k)]]),options.includes(previous)?previous:undefined)
  }
  function branchChoice(job,slot){
    if(!dedicationPaths[job])return
    const id=slot+'_branch',options=classes[job].paths[0][1]
    const branch=options.find(([key])=>key===h.study?.[id])
    training.push({id,slot,list:options.map(([key,name])=>[key,name]),key:branch?.[0]||'',label:dedicationPaths[job],path:true})
    if(branch){
      study[id]=branch[0]
      paths.add(branch[0])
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
    const check=requirementsAt(h,c,n,taken,ranks,modifiers(h,race,n),picks,paths,study,job)
    const list=classOptions.get(job).filter(key=>{
      const [,level,,tags]=abilities[key]
      if(level>limit||taken.has(key)&&key!==overlap||check(key)||focusChoices(h,key,id,study)?.length===0)return false
      if(job==='animist'&&rule.advanced&&tags.includes('wandering'))return false
      return true
    })
    const old=h.pendingFeats?.[id]
    const hasCondition=key=>typeof key==='string'&&classOptions.get(job).includes(key)&&!!featRules[key]?.qualification
    const saved=h.study?.[id]||(typeof old==='string'&&(job==='kineticist'||job==='sorcerer'&&featRules[old]?.magicCheck==='bloodTrait'||hasCondition(old))?old:'')
    const key=list.includes(saved)&&!(job==='kineticist'&&!h.study?.[id])?saved:''
    const blood=job==='sorcerer'&&typeof saved==='string'&&featRules[saved]?.magicCheck==='bloodTrait'
    const magic=blood?check.magic(saved):undefined
    const kinetic=job==='kineticist'&&typeof saved==='string'&&classOptions.get(job).includes(saved)
    const condition=hasCondition(saved)?check.qualification(saved):undefined
    if((blood||kinetic||condition)&&!key){
      pending[id]=saved
      review[id]=list.includes(saved)?'Подтвердите выбор':check(saved)||(abilities[saved][1]>limit?'Черта выше '+limit+' ур.':'Черта уже получена')
    }
    training.push({id,slot,list,key,label:classes[job].name+' · черта до '+limit+' ур.',feat:true,magic,gate:kinetic?check.gate(saved):undefined,
      qualification:condition,previous:pending[id],reason:review[id]})
    if(!key)return
    study[id]=key
    taken.add(key)
    grant(key,n,slot,true)
    const focus=specialize(key,n,slot)
    const detail=condition?.unknown?'Уточните условие в разделе «Черты»':condition?.summary
    lines.push([[abilities[key][0],focus].filter(Boolean).join(' · '),['От черты',abilities[k][0],detail,featRules[key]?.onUse].filter(Boolean).join(' · '),key])
  }
  // Bonus impulses are learned here, at their source level. They do not
  // consume another class slot or count as feats of a dedication.
  function bonusImpulse(slot,n,mode,known,limit=n,sources=picks){
    const id=slot+(mode==='overlap'?'_overlap':'_impulse')
    const check=requirementsAt(h,c,n,taken,ranks,modifiers(h,race,n),sources,paths,study)
    const eligible=k=>abilities[k][1]<=limit&&!taken.has(k)
    let list=kineticFeats.filter(k=>{
      if(!eligible(k)||!isKineticImpulse(k))return false
      const tags=elementsFor(k)
      if(mode==='overlap')return tags.length===2&&tags.some(gate=>known.includes(gate))
      if(mode==='expand')return tags.length&&tags.every(gate=>known.includes(gate))&&!check(k)
      return tags.length===1&&tags[0]===mode&&!check(k)
    })
    const fallback=mode==='expand'&&!list.length
    if(fallback)list=kineticFeats.filter(k=>eligible(k)&&!check(k))
    const label=mode==='overlap'?'Составной импульс':fallback?'Вместо импульса · черта кинетика':'Импульс врат'
    const saved=h.study?.[id]||h.pendingFeats?.[id]
    const key=list.includes(h.study?.[id])?h.study[id]:''
    if(!key&&kineticFeats.includes(saved)){
      pending[id]=saved
      review[id]=list.includes(saved)?'Подтвердите выбор':'Сверьте стихию, уровень и уже полученные черты'
    }
    training.push({id,slot,list,key,label:label+' · до '+limit+' ур.',feat:true,previous:pending[id],reason:review[id]})
    if(!key)return
    study[id]=key
    taken.add(key)
    lines.push([abilities[key][0],n+' ур. · '+label,key])
    if(fallback&&key===overlap)bonusImpulse(slot,n,'overlap',known,n-1)
  }
  function thresholdChoice(n){
    const slot='classFeature'+n,mode=h.thresholds?.[n]
    const {known,missing}=gatesAt(h,c,n)
    if(missing.includes(n))return
    if(mode==='expand'){
      const id=slot+'_junction',list=junctionOptions(known,!h.battle.gate&&c.primary,study)
      const choice=list.find(([k])=>k===h.study?.[id])
      training.push({slot,id,key:choice?.[0]||'',label:'Сопряжение врат',list:[['','Выберите сопряжение'],...list],attribute:true})
      if(choice){
        study[id]=choice[0]
        const [ref,note]=junctionNote(choice[0],h.level)
        const [kind,gate]=choice[0].split(':')
        let label=choice[1],detail=note
        if(kind==='skill'){
          const [skill,feat,terrain]=junctionSkills[gate]
          auraSkills.push(skill)
          label=abilities[feat][0]+(terrain?' · '+terrain:'')
          if(ranks[skill]){
            const available=options.filter(key=>!ranks[key])
            const id=slot+'_skill'
            const value=h.study?.[id]
            const lore=typeof value==='string'&&value.startsWith('Знание · ')?loreChoice(value):''
            if(lore&&!options.some(s=>s.toLowerCase()===lore.toLowerCase()))available.push(lore)
            const key=available.includes(value)?value:''
            training.push({id,slot,list:[...available,['@lore','Своё Знание…']],key,label:'Другой навык вместо «'+skill+'»'})
            if(key){study[id]=key;promote(key,1)}
            detail+=' · '+(key?'обучение — '+key:'выберите другой навык')
          }else promote(skill,1)
          taken.add(feat)
        }
        lines.push([label,n+' ур. · Сопряжение врат · '+detail,ref])
      }
    }else{
      const [id,name]=gateChoices.find(([,,gate])=>gate===mode)
      lines.push([name,n+' ур. · Порог врат',id])
    }
    bonusImpulse(slot,n,mode,known)
  }
  function additionalElement(n,slot){
    const {known}=gatesAt(h,c,n,picks,study)
    const id=slot+'_element'
    const choices=gateChoices.filter(([,,gate])=>!known.includes(gate))
    const choice=choices.find(([key])=>key===h.study?.[id])
    training.push({slot,id,key:choice?.[0]||'',label:'Вторая стихия',path:true,list:choices.map(([key,name])=>[key,name])})
    if(!choice)return
    study[id]=choice[0]
    lines.push([choice[1],n+' ур. · Добавление стихии',choice[0]])
    // The slot granting Add Element is committed after its secondary choices.
    bonusImpulse(slot,n,choice[2],known,Math.floor(n/2),{...picks,[slot]:addElement})
  }
  // Free modifications satisfy feat prerequisites but never advance the
  // two-feat counter for taking another dedication.
  function grantTricks(n,slot){
    taken.add(trickster)
    const check=requirementsAt(h,c,n,taken,ranks,modifiers(h,race,n),picks,paths,study)
    const eligible=tricks.filter(k=>!check(k,true))
    const missing=tricks.filter(k=>!eligible.includes(k))
    const fields=[]
    for(const i of [1,2]){
      const id=slot+'_trick'+i,list=eligible.filter(k=>!taken.has(k))
      const key=list.includes(h.study?.[id])?h.study[id]:''
      const old=h.study?.[id]||h.pendingFeats?.[id]
      if(key){
        study[id]=key
        taken.add(key)
        lines.push([abilities[key][0],'От посвящения · '+abilities[trickster][0],key])
      }else if(tricks.includes(old)&&!taken.has(old)){
        pending[id]=old
        review[id]=check(old,true)||'Снова доступно. Подтвердите выбор.'
      }
      fields.push({id,slot,list,key,label:'Модификация '+i,feat:true,trick:true,previous:pending[id],reason:review[id]})
    }
    if(fields[1].key)fields[0].list=fields[0].list.filter(k=>k!==fields[1].key)
    fields[0].missingTricks=missing
    training.push(...fields)
  }
  // Only training earned before a slot may satisfy its requirements.
  function grant(k,n,slot,nested=false){
    const bonus=benefits[k]
    const rule=archetypeRules[k]
    if(k===addElement)additionalElement(n,slot)
    if(k===overlap)bonusImpulse(slot,n,'overlap',gatesAt(h,c,n,picks,study).known,(nested?Math.floor(n/2):n)-1)
    studyOrder(h,k,slot,study,training,lines,taken)
    if(k===secondBlessing||k===devoutBlessing)featureChoice(slot,'blessing',abilities[k][0])
    if(k===armaments)featureChoice(slot,'witchAttack',abilities[k][0],witchAttacks)
    if(k===werecreature||k===vessel)studyForm(h,k,slot,study,training,lines)
    if(abilities[k]?.[2]==='Народ'||k===thlipit)bodyChoice(h,k,slot,picks,study,training,lines,physicalVision(h,k,picks,study))
    if(k===weaponTraining||k==='feat4480'||k==='feat5679')studyWeapon(h,k,slot,n,picks,study,training,lines)
    if(k==='feat6968'){
      const topic=chooseValue(slot,'topic','Знание обета',vowLore(h).map(s=>[s,s]))
      promote(loreKey(topic),1)
      lines.push([loreKey(topic),abilities[k][0],k])
    }
    const topicKind=featRules[k]?.qualification
    if(topicKind==='terrain'||topicKind==='orc'){
      const id=slot+'_topic'
      const {choices,unknown,hint,key}=loreQualification(h,topicKind,ranks,h.study?.[id])
      const list=[['','Уточните тему'],...choices.map(skill=>[skill,skill])]
      training.push({id,slot,list,key,attribute:true,label:'Знание для черты',hint:unknown?hint:''})
      if(key){
        study[id]=key
        lines.push([key,abilities[k][0],k])
      }
    }
    if(k===trickster)grantTricks(n,slot)
    if(k===elementalist){
      // Old sheets may already contain the air-only feat.
      const air=Object.values(h.picks).some(f=>typeof f==='string'&&featRules[f]?.groups?.flat().some(([type,t])=>type==='element'&&t==='air'))
      const options=philosophyOptions
      const choice=chooseValue(slot,'philosophy','Стихийная философия',options,air?'sea':'cycle')
      lines.push([options.find(([id])=>id===choice)[1],'Стихии · '+philosophyElements(choice),elementalMagic])
    }
    if(k===expandedElements){
      const missing=Object.keys(elementNames).filter(e=>!philosophies[study.classFeat2_philosophy||'cycle'].includes(e))
      const options=missing.map(e=>[e,elementNames[e]])
      if(missing.length>1)options.push(['all','Металл и дерево'])
      const extra=chooseValue(slot,'element','Дополнительные стихии',options)
      lines.push([options.find(([id])=>id===extra)[1],'Расширенная стихийная магия',k])
    }
    if(k===familiarSage||k===familiarMaster&&!partnerRequirement(h,c,n,taken,'familiar')){
      if(!taken.has(enhancedFamiliar))lines.push([abilities[enhancedFamiliar][0],'От посвящения · '+abilities[k][0],enhancedFamiliar])
      taken.add(enhancedFamiliar)
    }
    if(k===timeMage||k===hallowed){
      const list=k===timeMage?castingSources(h,c,picks,study):slotSources(h,c,picks,study)
      const source=chooseValue(slot,'source',k===timeMage?'Магия времени':'Святая некромантия',list.map(([job,t])=>[job,casterName(job)+' · '+t]))
      study[slot+'_tradition']=traditionKeys[traditions.indexOf(list.find(([job])=>job===source)[1])]
    }
    studyFocus(h,k,nested?slot+'_class':slot,study,training)
    if(k===disciple||k===acolyte)studyDraconic(h,k,slot,ranks,study,training)
    if(k===acolyte){
      const dragonLore=loreKey('Драконы')
      if(ranks[dragonLore])specialize('talent5114',n,slot)
      extraLore.add(dragonLore)
      promote(dragonLore,loreRank(n))
    }
    if(rule?.classFeat)return multiclassFeat(k,n,slot,rule)
    for(const [skill,rank] of Object.entries(bonus?.skills||{})){
      if(rank==='scale')scaling.add(skill)
      promote(skill,rank==='scale'?autoRank(n):rank)
    }
    for(const skill of bonus?.improve||[])promote(skill,ranks[skill]?2:1)
    if(k==='feat4048'&&feyForm(study)?.id==='unicorn')promote('Медицина',ranks.Медицина?2:1)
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
    if(caster==='bloodrager'){
      const list=['arcane','divine'].map((t,i)=>[t,traditions[i]+' · '+traditionSkills[i]])
      const prior=Object.values(h.increases||{})
      const score=skill=>Number(!!ranks[skill])+prior.filter(s=>s===skill).length
      const fallback=score(traditionSkills[1])>score(traditionSkills[0])?'divine':'arcane'
      const choice=chooseValue(slot,'tradition','Традиция кровопийцы',list,fallback)
      trained.push(traditionSkills[traditionKeys.indexOf(choice)])
    }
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
  if(h.classFeat)grant(h.classFeat,1,'classFeat1')
  if(h.bonusClass)grant(h.bonusClass,1,'bonusClass1')
  for(let n=2;n<=h.level;n++){
    if(n===3&&h.profession==='champion')featureChoice('classFeature3','blessing','3 ур. · Благословение верного')
    if(n===7&&h.profession==='exemplar')featureChoice('classFeature7','epithet','7 ур. · Эпитет владычества')
    if((n===5||n===15)&&h.profession==='thaumaturge')featureChoice('classFeature'+n,'implement',n+' ур. · '+(n===5?'Второе':'Третье')+' орудие',implementsList)
    if(n===9&&h.profession==='animist')for(const key of classGrants(h,c,n))taken.add(key)
    for(const [level,key] of learned.late)if(n===level&&key)promote(key,1)
    for(const key of extraLore)promote(key,loreRank(n))
    if(h.profession==='commander'||h.profession==='necromancer'){
      for(const [key,rank] of classLore(h,n))ranks[key]=Math.max(ranks[key]||0,rank)
    }
    if(h.profession==='inventor')ranks.Ремесло=Math.max(ranks.Ремесло||0,craftRank(n))
    for(const skill of scaling)promote(skill,autoRank(n))
    if(c.impulses&&thresholds.includes(n))thresholdChoice(n)
    if(h.heritage==='skilled'&&n===5&&h.skilled)ranks[h.skilled]=Math.max(2,ranks[h.skilled]||0)
    if(n===5&&heritageOf(h).expertAtFive){
      promote(h.heritageSkill,2)
      if(heritageOf(h).loreCount)promote('Знание · '+(h.loreOne.trim()||'Родословная 1'),2)
    }
    if(n>2&&c.schedule.skillIncrease.includes(n)){
      const cap=autoRank(n)
      const choices=options.filter(k=>!(ranks[k]>=cap))
      const selected=h.increases?.[n]
      if(choices.includes(selected)){
        increases[n]=selected
        ranks[selected]=(ranks[selected]||0)+1
        // Spending an earlier open level must not displace this increase.
        const earlier=nextIncrease.get(selected)
        if(earlier&&earlier.rank===ranks[selected]-1&&ranks[selected]<cap)earlier.rank++
        else nextIncrease.delete(selected)
      }else if(!query){
        for(const skill of choices){
          const rank=ranks[skill]||0
          if(nextIncrease.get(skill)?.rank!==rank)nextIncrease.set(skill,{level:n,rank})
        }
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
        return fits(slot,k)&&!unavailable(k,check,slot)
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
      function describe(row,k){
        if(n<abilities[k][1])return
        const rule=featRules[k]
        if(rule?.qualification)row.qualification=check.qualification(k,h.picks?.[slot.id]===k?h.study?.[slot.id+'_topic']:'')
        if(rule?.magicCheck&&(!castingVariants[k]||slot.id==='classFeat2'))row.magic=check.magic(k)
        if(rule?.alternative)row.viaFeat=taken.has(rule.alternative)
        if(rule?.events&&!row.viaFeat)row.unconfirmedEvent=rule.events.some(key=>eventStatus(h,key,n,rule.withoutEvent).unknown)
        if(rule?.elements||isKineticImpulse(k))row.gate=check.gate(k)
      }
      if(query===slot.id){
        const groups=slot.free?['Посвящение','Архетип']:slot.label==='Класс'?['Класс','Посвящение','Архетип']:slot.label==='Общая'?['Общая','Навык','Архетип']:slot.label==='Навык'?['Навык','Архетип']:[slot.label]
        const ids=groups.flatMap(kind=>byKind[kind]).filter(k=>!featRules[k]?.orderBenefit&&matches(k))
        if(slot.free)ids.push(...Object.keys(archetypeExtras).filter(matches))
        return explain?ids.map(k=>{
          const row={k,reason:unavailable(k,check,slot)}
          describe(row,k)
          return row
        }):ids.filter(k=>!unavailable(k,check,slot))
      }
      const saved=h.picks?.[slot.id]
      const key=slot.fixed||(typeof saved==='string'&&featRules[saved]?.primary?h.pendingFeats?.[slot.id]||saved:saved)
      const previous=key||h.pendingFeats?.[slot.id]
      if(fits(slot,previous))describe(slot,previous)
      if(!matches(key)||unavailable(key,check,slot)){
        const old=key||h.pendingFeats?.[slot.id]
        const path=typeof old==='string'&&Object.hasOwn(archetypeExtras,old)&&extraPath(h,slot.id,old)
        if(matches(old)||typeof old==='string'&&(abilities[old]?.[2]==='Архетип'||path)&&isClassSlot(slot.id)){
          pending[slot.id]=old
          review[slot.id]=matches(old)?unavailable(old,check,slot)||'Снова доступно. Подтвердите выбор.':'Нужно посвящение · '+(path||archetypeTags(old).join(' или '))
        }
        if(n===2&&slot.label==='Класс'&&h.secondFeat){
          taken.add(h.secondFeat)
          grant(h.secondFeat,n,slot.id)
          specialize(h.secondFeat,n,slot.id)
        }
        continue
      }
      const [name,,original,tag]=abilities[key]
      const borrowed=extraPath(h,slot.id,key,dedications)
      const kind=borrowed?'Архетип':original
      if(kind==='Посвящение'){
        dedications.set(tag,0)
        if(key===vigilant&&dedications.has(abilities[sentry][3]))dedications.set(abilities[sentry][3],dedications.get(abilities[sentry][3])+1)
      }
      else if(key===firstFrost||featRules[key]?.qualification==='splinter')dedications.set(tag,2)
      else if(kind==='Архетип'&&key!==signiferArmor){
        let path=borrowed||pathFor(key,dedications)
        if(archetypeRules[key]?.paths?.includes(undeadMaster)){
          let master=packMaster(picks,study)
          if(key===maturePack||key===additionalCompanion||key===companionCry){
            const options=masterOptions(key,n)
            master=options.length===1&&options[0]===beastmaster?beastmaster:
              chooseValue(slot.id,'master','Спутник архетипа',options.map(k=>[k,abilities[k][0]]))
          }
          path=abilities[master][3]
        }
        dedications.set(path,dedications.get(path)+1)
        if(path===halcyonPath)dedications.set(attendantPath,dedications.get(attendantPath)+1)
        if(path===abilities[vigilant][3]&&dedications.has(abilities[sentry][3]))dedications.set(abilities[sentry][3],dedications.get(abilities[sentry][3])+1)
      }
      grant(key,n,slot.id)
      const focus=specialize(key,n,slot.id)
      picks[slot.id]=key
      taken.add(key)
      const {qualification}=slot
      const detail=qualification?.unknown||slot.unconfirmedEvent?'Уточните условие в разделе «Черты»':qualification?.summary
      lines.push([[name,focus].filter(Boolean).join(' · '),[n+' ур.',slot.free?slot.label:kind,detail,featRules[key]?.onUse].filter(Boolean).join(' · '),key])
    }
  }
  const archetypes=Object.values(picks).filter(k=>abilities[k][2]==='Посвящение').map(k=>({k,count:progress(abilities[k][3])}))
  return query?[]:{ranks,increases,nextIncrease,picks,steps,lines,timeline,study,training,assured,pending,review,archetypes,auraSkills,
    enhancedFamiliar:taken.has(enhancedFamiliar),pack:packSize(h,h.level,taken,picks,study),
    undeadPack:packSize(h,h.level,taken,picks,study,undeadMaster)}
}
