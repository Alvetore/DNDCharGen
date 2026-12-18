import {abilities,dragons,hellOrders,orderWeapons,weapons,featRules,campaignFeats,deities} from './pf2-tables.js'
import {loreChoice,peoples,spells,classInfo} from './pf2-play.js'
import {partnerRequirement,packSize,undeadMaster,memberIds,memberName,family,hasHeadStrike,mythOptions,reborn} from './pf2-companions.js'
import {spokenAt} from './pf2-origins.js'
import {languageNames} from './pf2-tables.js'
import {bodyRequirement} from './pf2-lineage.js'
import {primaryOrder} from './pf2-membership.js'
import {dragonName} from './pf2-dragons.js'
import {firstFrost} from './pf2-archetype-magic.js'
import {fullInvestment,splinterItem} from './pf2-wear.js'

// Only facts external to the build are recorded. Recompute the rest with
// the training, order and physical features that existed before this slot.
const dated={
  wings:'Постоянные крылья',
  claws:'Постоянная атака когтями или птичьими когтями',
  appendage:'Хватательный язык, хвост или согласованная конечность',
  poison:'Иммунитет к ядам',disease:'Иммунитет к болезням',
  grafter:'Союзник с обоими рангами эксперта готов провести операцию',
  undead:'Могу создавать нежить или управлять ею',
  permanentUndead:'Могу постоянно создавать нежить или управлять ею',
  undeadCall:'Есть «Позвать спутника» для нежити из другого источника',
  constructSpecial:'У связанного конструкта есть согласованная специализация',
  infusions:'Есть «Вечные настои» прежней редакции',
  fiendsbane:'Есть «Клятва изгоняющего бесов» прежней редакции',
  benediction:'Божество допускает мировоззрение героя',
  splinter:'Инвестирован «Осколок неизбежности»'
}
const variants={stamina:'Играем с очками выносливости',speedrun:'Ведущий разрешил «Страты для спидрана»'}
const firstLevel={infusions:7,splinter:2}
export {splinterItem}
export const spectralDagger='db/ZbK0WZRDjm1sfOKD'
export function splinterStatus(h,level){
  if(Object.values(h.picks).includes(firstFrost))return {reason:'Герой уже связан с Застывшим осколком',
    note:'Одновременно можно инвестировать только один артефакт архетипа.'}
  const state=datedCheck(h,'splinter',level,'Укажите уровень связи с артефактом. При его уничтожении переобучите черты.')
  if(!h.qualifications?.splinter&&fullInvestment(h))return {reason:'Дневной предел инвестиций исчерпан',note:'Дневной предел инвестиций исчерпан. Укажите связь после ежедневной подготовки.'}
  if(state.unknown)state.reason='Подтвердите инвестирование «Осколка неизбежности»'
  return state
}
const grantors=Object.entries(deities).filter(([,d])=>['Gendowyn','Iomedae','Irori','Kazutal','Milani','Ragathiel','Sarenrae'].includes(d.en))
  .map(([k,d])=>[k,d.name])
grantors.push(['other','Другое божество по согласованию с ведущим'])
export function variantStatus(h,kind){
  if(!Object.hasOwn(variants,kind))return
  const label=variants[kind],value=h.qualifications?.[kind]
  return {fields:[{key:kind,label,binary:true}],unknown:value===undefined,reason:value===0?label+' · отмечено «Нет»':'',
    summary:value===1?label:'',note:kind==='speedrun'?'Шуточная черта из первоапрельской публикации Paizo.':
      'Общее правило для «Ободряющих слов» и «Укрепить решимость». Очки выносливости и решимости ведите за столом.'}
}
const unionKinds={united:['animal','construct','undead'],reincarnated:['animal','familiar']}
const companionNames={animal:'Верный зверь',construct:'Конструкт',undead:'Спутник-нежить',familiar:'Фамильяр'}
const companionAwards=new Set(['united','reincarnated','specialized'])
const topicName=skill=>skill.slice('Знание · '.length).trim().replace(/\s+/gu,' ').replace(/\p{Cs}/gu,'�').toLowerCase()
export const topicKey=(kind,skill)=>kind+'-'+encodeURIComponent(topicName(skill)).replaceAll('.','%2E')
export function validQualification(key,value){
  if(typeof key!=='string')return false
  if(Object.hasOwn(dated,key))return Number.isInteger(value)&&(value===0||value>=(firstLevel[key]||1)&&value<=20)
  if(key==='grantor')return grantors.some(([id])=>id===value)
  if(Object.hasOwn(unionKinds,key))return typeof value==='string'&&unionKinds[key].includes(family(value)||value)
  if(key==='unionLanguage')return typeof value==='string'&&Object.hasOwn(languageNames,value)
  if(key==='mythGift')return typeof value==='string'&&Object.hasOwn(mythOptions,value)
  if(key.startsWith('award-')){
    const id=key.slice(6)
    return companionAwards.has(featRules[id]?.qualification)&&Number.isInteger(value)&&value>=campaignFeats[id].level&&value<=20
  }
  if(key.startsWith('weapon-')){
    const order=key.slice(7)
    return Object.hasOwn(hellOrders,order)&&!orderWeapons[order]&&typeof value==='string'&&Object.hasOwn(weapons,value)&&weapons[value].category!=='unarmed'
  }
  if(value!==0&&value!==1)return false
  if(key==='undeadUnion'||Object.hasOwn(variants,key))return true
  if(key.startsWith('plane-'))return Object.hasOwn(dragons,key.slice(6))
  const topic=key.match(/^(terrain|orc)-(.{1,630})$/)
  if(!topic)return false
  try{
    const skill=loreChoice(decodeURIComponent(topic[2]))
    return !!skill&&topicKey(topic[1],skill)===key
  }catch{return false}
}
export function readQualifications(input){
  if(!input||typeof input!=='object'||Array.isArray(input))return {}
  const values=Object.fromEntries(Object.entries(input).filter(([k,v])=>validQualification(k,v)))
  if(!values.grantor)delete values.benediction
  return values
}
function datedCheck(h,key,level,note){
  const n=h.qualifications?.[key],label=dated[key]
  const reason=n===0?label+' · отмечено «Нет»':n>level?label+' · с '+n+' ур., выбор на '+level+' ур.':''
  return {fields:[{key,label,from:firstLevel[key]}],unknown:n===undefined,reason,note,summary:n&&n<=level?label+' · с '+n+' ур.':''}
}
function blessingCheck(h,level){
  const selected=h.qualifications?.grantor,name=grantors.find(([id])=>id===selected)?.[1]
  const field={key:'grantor',label:'Божество, дарующее благословение',choices:grantors,selected,placeholder:'Выберите божество'}
  const note='Божество может отличаться от вашего покровителя. В Remaster согласуйте с ведущим замену условия о мировоззрении.'
  if(!name)return {fields:[field],unknown:true,note}
  const status=datedCheck(h,'benediction',level,note)
  status.fields.unshift(field)
  if(status.summary)status.summary=name+' · '+status.summary
  return status
}
const wingFeats=['feat2536','feat5621','feat5738','feat9639','feat4566','db/8ZWMJYNgyH5zh1yH','db/3xik5W8vs6bPA9rA']
function physicalSource(h,kind,taken,picks,study){
  const attack=key=>!bodyRequirement(h,taken,picks,study,'body',key)
  switch(kind){
    case 'wings':{
      if(['strix','dragonet'].includes(h.ancestry))return peoples[h.ancestry].name
      if(attack('wing'))return 'Атака крылом'
      const feat=wingFeats.find(k=>taken.has(k))
      return abilities[feat]?.[0]
    }
    case 'claws':
      if(attack('claw'))return 'Безоружная атака когтями'
      if(attack('talon')||['h359','db/MUujYQYWg6PNVaaN'].includes(h.heritage))return 'Атака птичьими когтями'
      break
    case 'appendage':
      if(h.heritage==='h363'||taken.has('feat5701'))return 'Длинный хватательный язык'
      if(h.ancestry==='vanara'||taken.has('feat4557'))return 'Цепкий хвост'
      if(['h37','h97','h339','h425'].includes(h.heritage)||attack('tail')||taken.has('feat5352'))return 'Хвост'
  }
}
function toxinCheck(h,level,taken){
  if(taken.has('db/AE1td51wdCoBuBDm'))return {reason:'Небесное перерождение даёт иммунитет к ядам и болезням'}
  const fields=['poison','disease'].map(key=>({key,label:dated[key]}))
  const active=fields.find(({key})=>h.qualifications?.[key]&&h.qualifications[key]<=level)
  return {fields,unknown:fields.some(({key})=>h.qualifications?.[key]===undefined),
    reason:active?active.label+' · с '+h.qualifications[active.key]+' ур.':'',
    note:'Укажите только иммунитет. Сопротивление и бонус к спасброску не мешают выбору.'}
}
const planes={diabolic:'Ад',empyreal:'Небеса'}
function planeCheck(h){
  if(h.heritage!=='dragonblood'||!h.dragon)return {unknown:true,dragon:true,note:'Выберите дракона-предка, чтобы определить план назначения.'}
  const name=dragonName(h.dragon),plane=planes[h.dragon]
  if(plane)return {note:name+' · '+plane,summary:'План предка · '+plane}
  const key='plane-'+h.dragon,value=h.qualifications?.[key]
  return {fields:[{key,label:name+' · есть связь с конкретным планом',binary:true}],
    unknown:value===undefined,reason:value===0?name+' · нет связи с конкретным планом':'',
    note:'Уточните план с ведущим. Одна лишь традиция дракона не определяет план.'}
}
const topics={
  terrain:new Set(['арктика','болото','болота','болот','горы','гор','джунгли','джунглей','лес','леса','лесов','океан','подземелья',
    'подземелий','пустыня','пустыни','пустынь','равнина','равнины','равнин','степь','степи','тундра','тундры','побережье','побережья']),
  orc:new Set(['орк','орки','орках','орков','белкзен','белкзена','белкзене','белькзен','белькзена','белькзене','пантеон орков','пантеона орков','пантеоне орков','орочий пантеон','орочьего пантеона','орочьем пантеоне'])
}
export function loreQualification(h,kind,ranks,previous){
  const trained=Object.keys(ranks).filter(k=>k.startsWith('Знание · ')&&ranks[k]>=1)
  const hint=kind==='terrain'?'Подтвердите связь Знания с конкретной местностью.':'Подходит Белькзен, орки, их пантеон или близкая тема с согласия ведущего.'
  const verified=[],fields=[],choices=[]
  for(const skill of trained){
    const subject=topicName(skill).replace(/^знани[ея] (?:об? )?/u,'')
    if(topics[kind].has(subject)){verified.push(skill);choices.push(skill);continue}
    const key=topicKey(kind,skill),value=h.qualifications?.[key]
    if(value===1)verified.push(skill)
    if(value!==0)choices.push(skill)
    fields.push({key,label:skill+' · '+(kind==='terrain'?'конкретная местность':'согласовано с ведущим'),binary:true,skill})
  }
  // Keep the theme selected in older sheets, even if a different theme matches automatically.
  const key=choices.includes(previous)?previous:verified.length===1?verified[0]:''
  const unknown=key?!verified.includes(key):!verified.length&&!!choices.length
  for(const field of fields)field.other=!!verified.length&&field.skill!==key
  return {key,choices,fields,unknown,reason:choices.length?'':'Нужно подходящее Знание · '+hint,
    hint,note:unknown||!verified.length?hint:'Подходит · '+verified.join(', ')}
}
export const hellArmaments='db/J5s7NeFHYuFSdhrX'
export function favoredOrderWeapons(h,order){
  return orderWeapons[order]||[h.qualifications?.['weapon-'+order]].filter(Boolean)
}
function orderCheck(h,study,rank){
  const order=primaryOrder(study)
  if(!order)return {unknown:true,note:'Выберите основной орден в посвящении Адского Рыцаря.'}
  const name=hellOrders[order][0],key='weapon-'+order
  const refs=favoredOrderWeapons(h,order)
  const fields=orderWeapons[order]?[]:[{key,label:name+' · оружие по согласованию с ведущим',weapon:true}]
  if(!refs.length)return {fields,unknown:true,note:'Уточните излюбленное оружие ордена. Общие умения орденов не определяют оружие.'}
  const options=refs.map(ref=>weapons[ref])
  const expert=options.find(w=>rank(w)>=2)
  const note=name+' · '+(expert?expert.name:options.map(w=>w.name).join(' или '))
  return {fields,note,reason:expert?'':'Нужен ранг «Эксперт» · '+note,summary:expert?note:''}
}
// A learned Create Undead ritual still needs an expert primary check.
// Temporary command or a summon never proves permanent control.
const rituals=['feat3542','db/RDVkxam8T6khP1XX','db/reoylyGMDPl7H6L5','db/z3tH63RsLkVze82H']
const controlFeats=['db/xYakFeP6olBsxpZN','db/1HvSkbUjqrIMXLiY','db/Tt6WVxyR4YjmvZLO','db/lBo4ddvo98PEUiIJ']
function undeadCheck(h,kind,level,taken,ranks,known){
  const permanent=kind==='permanentUndead',source=rituals.find(id=>taken.has(id))
  const learned=source&&level>=3&&['Мистицизм','Оккультизм','Религия'].some(k=>ranks[k]>=2)
  const since=h.qualifications?.permanentUndead
  if(learned)return {note:'«Создание нежити» · '+abilities[source][0],summary:'Ритуал «Создание нежити»'}
  if(!permanent){
    if(since&&since<=level)return {note:'Постоянный контроль или создание нежити · с '+since+' ур.'}
    const feat=controlFeats.find(id=>taken.has(id))
    if(feat)return {note:'Учтено · '+abilities[feat][0]}
    const access=known().any
    const spell=['spell1706','db/GUeRTriJkMlMlVrk','db/1JaRoJvlf8EPvnnD'].find(k=>access.has(k))
    if(spell)return {note:'Учтено · '+spells[spell].name}
  }
  const hint=source?'Для ритуала нужен эксперт в Мистицизме, Оккультизме или Религии. Другой источник укажите отдельно.':
    permanent?'Временный призыв и краткий контроль не подходят. Укажите уровень получения постоянного источника.':
    'Если умение получено вне листа, укажите уровень. Для этой черты подходит и временный контроль.'
  return datedCheck(h,kind,level,hint)
}

// Campaign awards are separate from class slots. Use only confirmed grants
// and nested class feats that existed when this particular award was gained.
export function companionAward(h,id){
  const kind=featRules[id]?.qualification
  if(!companionAwards.has(kind))return
  const min=campaignFeats[id].level,date='award-'+id,level=h.qualifications[date]||min
  const picks=Object.fromEntries(Object.entries(h.picks).filter(([slot])=>Number(slot.match(/\d+$/)?.[0])<=level))
  const c=classInfo({...h,level,picks})
  const taken=new Set([h.ancestryFeat,h.classFeat,h.bonusClass,!picks.classFeat2&&h.secondFeat,...c.grants.map(([k])=>k)])
  for(const [slot,k] of Object.entries(picks)){
    taken.add(k)
    if(h.study[slot+'_class'])taken.add(h.study[slot+'_class'])
  }
  const meets=key=>!partnerRequirement(h,c,level,taken,key,picks,h.study)
  const fields=[{key:date,label:'Уровень получения',min}]
  const base={level,fields}
  if(level>h.level)return {...base,reason:'Черта записана на '+level+' ур.'}
  const labelFor=k=>family(k)?companionNames[family(k)]+' '+(k===family(k)?1:k.at(-1))+(h.partners[k]?' · '+memberName(h,k):''):companionNames[k]
  if(kind==='specialized'){
    const united=h.qualifications.united
    if(!united)return {...base,reason:'Укажите связанного спутника в посвящении звериного владыки'}
    const gift=h.qualifications.mythGift
    const summary=labelFor(united)+(gift?' · '+mythOptions[gift]:' · уточните дар')
    fields.push({key:'mythGift',label:'Дар мифического существа',placeholder:'Выберите один дар',selected:gift,
      choices:Object.entries(mythOptions).filter(([k])=>k!=='heads'||hasHeadStrike(h.partners[united]))})
    if(gift==='heads'&&!hasHeadStrike(h.partners[united]))return {...base,summary,reason:'Нужны голова и атака головой или пастью'}
    if(united==='construct'){
      const state=datedCheck(h,'constructSpecial',level,'Ступень «Образцовый» сама по себе не даёт специализацию.')
      fields.push(...state.fields)
      return {...base,summary,note:state.note,reason:state.reason||(state.unknown?'Уточните специализацию конструкта с ведущим':'')}
    }
    const previous=h.qualifications.reincarnated===united&&h.campaignFeats.includes(reborn)&&
      h.campaignFeats.includes(campaignFeats[reborn].requires)&&companionAward(h,reborn)
    const specialized=previous&&!previous.reason&&previous.level<=level||meets(family(united)==='undead'?'specializedUndead':'specialized')
    return {...base,summary,note:'Связанный спутник · '+summary,reason:specialized?'':'Нужна специализация · '+summary}
  }
  const united=kind==='united'
  const needs=united?{animal:'mature',construct:'advanced',undead:'matureUndead'}:{animal:'incredible',familiar:'familiar'}
  const types=unionKinds[kind].filter(k=>meets(needs[k]))
  const options=types.flatMap(k=>family(k)?memberIds(k,packSize(h,level,taken,picks,h.study,k==='undead'?undeadMaster:undefined)||1):[k])
  const saved=h.qualifications[kind]
  // Only preselect before recording. Never silently change an existing bond.
  const selected=saved||(!h.campaignFeats.includes(id)&&types.length===1?options[0]:'')
  const label=united?'Связанный спутник':'Переродившийся спутник'
  if(options.length||saved)fields.push({key:kind,label,choices:options.map(k=>[k,labelFor(k)]),selected})
  const undead=family(selected)==='undead'
  if(undead)fields.push({key:'undeadUnion',label:'Ведущий разрешил связь с нежитью',binary:true})
  if(united&&selected)fields.push({key:'unionLanguage',label:'Язык связи',selected:h.qualifications.unionLanguage,placeholder:'Выберите известный язык',
    choices:[...spokenAt(h,level,taken)].map(k=>[k,languageNames[k]])})
  const need=united?'Нужен взрослый зверь, продвинутый конструкт или взрослый спутник-нежить с разрешения ведущего':
    'Нужен фамильяр либо ловкий или свирепый зверь'
  const reason=!options.length?need:!selected?'Выберите спутника':!options.includes(selected)?'Прежний спутник недоступен. Уточните выбор':
    undead&&h.qualifications.undeadUnion!==1?'Подтвердите разрешение ведущего на связь с нежитью':''
  return {...base,kind,selected,reason,summary:selected?label+' · '+labelFor(selected):'',note:!options.length?'Укажите источник и ступень спутника в его карточке.':''}
}
export function qualification(h,kind,level,taken,picks,study,ranks,rank,topic,known){
  switch(kind){
    case 'stamina':case 'speedrun':return variantStatus(h,kind)
    case 'infusions':return datedCheck(h,kind,level,'С 7-го уровня по прежним правилам алхимика. В Remaster согласуйте замену с ведущим.')
    case 'fiendsbane':return datedCheck(h,kind,level,'Одна отметка для ауры и удара. В Remaster согласуйте замену клятвы с ведущим.')
    case 'benediction':return blessingCheck(h,level)
    case 'splinter':return splinterStatus(h,level)
    case 'undead':case 'permanentUndead':return undeadCheck(h,kind,level,taken,ranks,known)
    case 'undeadCall':{
      if(packSize(h,level,taken,picks,study,undeadMaster)>=2)return {note:'Действие получено за второго спутника-нежить.'}
      const state=datedCheck(h,kind,level,'Добавьте второго спутника-нежить чертой «Дополнительный компаньон» или укажите другой источник действия.')
      if(state.unknown&&!h.reviewCall)state.reason='Нужен второй спутник-нежить или другой источник действия «Позвать спутника»'
      return state
    }
    case 'united':case 'specialized':case 'reincarnated':return {reason:'Выберите мифическую судьбу в «Особых и мифических чертах»'}
    case 'toxin':return toxinCheck(h,level,taken)
    case 'plane':return planeCheck(h)
    case 'terrain':case 'orc':return loreQualification(h,kind,ranks,topic)
    case 'orderWeapon':return orderCheck(h,study,rank)
    case 'grafter':
      if(ranks.Мистицизм>=2&&ranks.Ремесло>=2)return {note:'Герой — эксперт в Мистицизме и Ремесле.'}
      return datedCheck(h,kind,level,'Оба навыка на уровне эксперта нужны одному участнику операции.')
    default:{
      const source=physicalSource(h,kind,taken,picks,study)
      if(source)return {note:'Учтено · '+source}
      return datedCheck(h,kind,level,kind==='wings'?'Укажите постоянные крылья, в том числе от трансплантата. Временный полёт не подходит.':
        kind==='claws'?'Укажите постоянную атаку, в том числе от трансплантата.':'Другую гибкую конечность согласуйте с ведущим.')
    }
  }
}
