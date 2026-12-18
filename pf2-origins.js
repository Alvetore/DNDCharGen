import {languageNames,heritages} from './pf2-tables.js'
import {peoples,heritageOf} from './pf2-play.js'

// These are the distinctions used by the prerequisites, not a closed list of
// cultures. An unspecified answer never stands for an explicit rejection.
export const profileChoices={
  ethnicity:{tianDan:'Тянь-дань',nidalese:'Нидалец',bonuwat:'Бонуват',garundi:'Гарунди',mauxi:'Маукси',
    tianUae:'Тянь-уэ',tianYae:'Тянь-яэ',jadwiga:'Ядвига',ilverani:'Илверани',other:'Другая'},
  homeland:{tianXia:'Тянь Ся',kyonin:'Кионин',other:'Другая'},
  century:{'0':'Ещё нет',...Object.fromEntries(Array.from({length:20},(_,i)=>[i+1,'С '+(i+1)+' ур.']))},
  brightAccess:{yes:'Разрешён',no:'Не разрешён'},
  speechComplete:{yes:'Все указаны'}
}
export const profileLabels={ethnicity:'Народность',homeland:'Родина',century:'Исполнилось 100 лет',
  brightAccess:'Доступ к посвящению Светлого Льва от ведущего',speechComplete:'Список языков'}
export function validProfileField(key,value){
  return Object.hasOwn(profileChoices,key)&&typeof value==='string'&&(value===''||Object.hasOwn(profileChoices[key],value))
}
export function normalizeProfile(h){
  for(const key of Object.keys(profileChoices))if(!validProfileField(key,h[key]))h[key]=''
}
export const validLanguage=(id,n)=>Object.hasOwn(languageNames,id)&&Number.isInteger(n)&&n>=0&&n<=20
export function readSpoken(input){
  if(!input||typeof input!=='object'||Array.isArray(input))return {}
  const known={}
  for(const [id,n] of Object.entries(input)){
    if(!validLanguage(id,n))continue
    const key=canonicalLanguage(id)
    if(!known[key]||n&&n<known[key])known[key]=n
  }
  return known
}

// Common is Taldane in the default setting. Muan (wood) and Mwangi are
// different languages even though their Russian names differ by one letter.
export const canonicalLanguage=id=>id==='taldane'?'common':id
// Earlier character sheets used the ancestry cards' translations.
const aliases=new Map(Object.entries({
  'дварфский':'dwarven','полуросликов':'halfling','талассийский':'thalassic','ваянг':'wayang','йотунский':'jotun',
  'сакврот':'sakvroth','амуррун':'amurrun','исоки':'ysoki','нагаджи':'nagaji','самсаран':'samsaran','сурки':'surki',
  'тануки':'tanuki','трипки':'tripkee','тэнгу':'tengu','холо':'kholo','якша':'yaksha','небесный':'empyrean'
}))
for(const [id,name] of Object.entries(languageNames)){
  aliases.set(id,canonicalLanguage(id))
  aliases.set(name.toLowerCase(),canonicalLanguage(id))
}
// Old notes can suggest a language, but can't establish when it was learned.
export function languageNotes(h){
  const known=spokenAt(h,h.level,new Set(Object.values(h.picks)))
  const suggested=new Set()
  const text=h.languages.split(/([,;\n]\s*)/).reduce((out,part,i,parts)=>{
    if(i%2||!part.trim())return out
    const id=aliases.get(part.trim().toLowerCase())
    if(known.has(id))return out
    if(id&&!Object.hasOwn(h.spoken,id))suggested.add(id)
    return out?out+parts[i-1]+part:part
  },'')
  return {suggested:[...suggested],text}
}
export function nativeLanguages(h,taken){
  const ids=new Set(peoples[h.ancestry].tongues.map(canonicalLanguage))
  if(h.heritage==='h373')ids.add('draconic')
  if(h.heritage==='h422')ids.add('fey')
  if(h.profession==='druid')ids.add('wildsong')
  if(h.ancestryFeat==='feat4542'||taken?.has('feat4542'))ids.add('empyrean')
  return ids
}
export function spokenAt(h,level,taken){
  const ids=nativeLanguages(h,taken)
  for(const [id,n] of Object.entries(h.spoken||{}))if(n&&n<=level)ids.add(id)
  return ids
}
export function selectedLanguages(h){
  const fixed=nativeLanguages(h,new Set(Object.values(h.picks)))
  return Object.entries(h.spoken).filter(([id,n])=>n&&n<=h.level&&!fixed.has(id)).map(([id])=>languageNames[id])
}
function languageStatus(h,level,kind,keys,taken){
  const known=spokenAt(h,level,taken),complete=h.speechComplete==='yes'
  if(kind==='languageCount'){
    if(known.size>=keys[0])return {}
    const message='Нужно '+keys[0]+' разных языка. На '+level+' ур. указано '+known.size
    return complete?{reason:message}:{unknown:message}
  }
  const either=kind==='eitherLanguage'
  const missing=keys.filter(k=>!known.has(k))
  if(!missing.length||either&&missing.length<keys.length)return {}
  const denied=missing.filter(k=>complete||Object.hasOwn(h.spoken||{},k))
  const blocked=either?denied.length===missing.length:denied.length>0
  const list=(blocked?denied:missing).map(k=>languageNames[k]+(h.spoken?.[k]>level?' (с '+h.spoken[k]+' ур.)':''))
  const message='Языки на '+level+' ур. · '+list.join(either?' или ':' и ')
  return blocked?{reason:message}:{unknown:message}
}
export function profileStatus(h,profile,level,taken){
  const [kind,...keys]=profile
  const [key,heritage]=keys
  switch(kind){
    case 'century':
      if(!h.century)return {unknown:'Уточните, исполнилось ли герою 100 лет'}
      if(h.century==='0')return {reason:'Нужен возраст от 100 лет'}
      return Number(h.century)>level?{reason:'100 лет исполнилось на '+h.century+' ур., выбор на '+level+' ур.'}:{}
    case 'homeland':
      if(heritage&&h.heritage===heritage||h.homeland===key)return {}
      return h.homeland?{reason:'Нужна родина «'+profileChoices.homeland[key]+'»'+(heritage?' или родословная «'+heritages[heritage][0]+'»':'')}:
        {unknown:'Уточните родину героя'}
    case 'ethnicity':
    case 'elf':
      if(kind==='elf'&&h.ancestry!=='elf'&&heritageOf(h).kin!=='elf')return {reason:'Нужен эльф илверани'}
      if(!h.ethnicity)return {unknown:'Уточните народность героя'}
      return keys.includes(h.ethnicity)?{}:{reason:'Народность · '+keys.map(k=>profileChoices.ethnicity[k]).join(' или ')}
    case 'access':
      if(h.background===key||h.brightAccess==='yes')return {}
      return h.brightAccess==='no'?{reason:'Нужна предыстория «Светлый лев» или разрешение ведущего'}:
        {unknown:'Без предыстории «Светлый лев» уточните доступ у ведущего'}
    case 'languageCount':
    case 'languages':
    case 'eitherLanguage':return languageStatus(h,level,kind,keys,taken)
  }
}
