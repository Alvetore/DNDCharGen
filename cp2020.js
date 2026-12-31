import {roles,skills} from './cp2020-data.js'
import {styles} from './cp2020-martial.js'
import {neuralProfile} from './cp2020-neural.js'
import {earnedLevels,maxIP,readTraining,requirement} from './cp2020-training.js'
import {readCare,stable} from './cp2020-care.js'
import {newDrugs,readDrugs,drugModifiers} from './cp2020-drug-effects.js'
import {permanentDamage} from './cp2020-conditions.js'
import {ukLocations} from './cp2020-uk.js'
import {vegasPlaces} from './cp2020-vegas-guide.js'
import {euPlaces,euOrigins,euMissing} from './cp2020-europe.js'
import {lifeTheme} from './cp2020-life-events.js'
import {nwPlaces,coldEffects} from './cp2020-northwest.js'
import {ncZones,ncSites} from './cp2020-nightcity.js'
import {journal} from './cp2020-greenwar.js'
import {readTour} from './cp2020-eurotour.js'
import {readLDL} from './cp2020-ldl.js'
import {readNetLog} from './cp2020-net-effects.js'
import {readSoftware,softwareCards} from './cp2020-software.js'
import {salaryFor,readStartFund} from './cp2020-income.js'
import {readFame} from './cp2020-reputation.js'
import {catalog,zones,armorProfile,readInventory,totalLoss,maxMoney,maxLoss,validMoney,validLoss} from './cp2020-market.js'

// Cyberpunk 2020, вторая редакция 2.01. Номера страниц — по печатной нумерации.
export const stats={
  int:{short:'ИНТ',name:'Интеллект'},ref:{short:'РЕФ',name:'Рефлексы'},tech:{short:'ТЕХ',name:'Технические навыки'},
  cool:{short:'КРУТ',name:'Крутость'},attr:{short:'ПРВЛ',name:'Привлекательность'},luck:{short:'УДЧ',name:'Удача'},
  ma:{short:'ПЕР',name:'Допуск передвижения'},body:{short:'ТЕЛО',name:'Телосложение'},emp:{short:'ЭМП',name:'Эмпатия'}
}
export {zones}
export const budgets=[50,60,70,75,80]
export const limits={budget:[18,90],age:[0,150],loss:[0,maxLoss],money:[0,maxMoney],wounds:[0,40],reputation:[0,10],ip:[0,maxIP],ukRecord:[0,9999],nwCold:[0,7]}
export const textLimits={name:100,style:1000,background:6000,events:6000,gear:6000,chrome:6000,notes:12000}
export const isCP=h=>h?.system==='cp2020'
export function createCP(){
  return {system:'cp2020',version:1,role:'solo',portrait:'',portraitHidden:false,
    ...Object.fromEntries(Object.keys(textLimits).map(k=>[k,''])),
    stats:{int:7,ref:8,tech:6,cool:7,attr:5,luck:6,ma:7,body:8,emp:6},budget:60,
    startFund:null,fame:{note:'',coward:false,rivals:[]},drugs:newDrugs(),
    ranks:{},school:'',extraStyles:{},training:{},care:null,choices:{solo:['brawling'],techie:['weaponsmith','aeroTech','electronicSecurity'],media:['']},
    age:0,loss:0,money:0,wounds:0,reputation:0,ip:0,luckSpent:0,inventory:[],ukPlace:'',ukRecord:0,greenwar:[],vegasPlace:'',
    euOrigin:'',euPlace:'',euLanguage:'',nwPlace:'',nwCold:0,ncZone:'',ncSite:'',eurotour:null,ldl:null,netLog:null,software:[],
    armor:Object.fromEntries(Object.keys(zones).map(k=>[k,null]))}
}
export function choiceOptions(role){
  if(role==='solo')return ['brawling','martialArts']
  return Object.keys(skills).filter(k=>!skills[k].special&&!roles[role].skills.includes(k)&&(role!=='techie'||skills[k].stat==='tech'))
}
export function careerSkills(h){
  const fixed=roles[h.role].skills
  if(h.role==='solo')return fixed.map(k=>k==='brawling'?h.choices.solo[0]:k)
  return fixed.concat(h.choices[h.role]||[]).filter(Boolean)
}
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const validNumber=(key,n)=>key==='money'?validMoney(n):key==='loss'?validLoss(n):within(n,...limits[key])
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
const schoolId=id=>typeof id==='string'&&Object.hasOwn(styles,id)
// Уровень основной школы остаётся в ranks как у старых героев. Остальные изучаются отдельно.
export function trainedStyles(h){
  const rank=h.ranks.martialArts
  return h.school&&rank?{[h.school]:rank,...h.extraStyles}:{...h.extraStyles}
}
export function readCP(file){
  const invalid=()=>{throw Error('Повреждённый или несовместимый персонаж Cyberpunk 2020.')}
  if(!isCP(file)||file.version!==1||typeof file.role!=='string'||!Object.hasOwn(roles,file.role))invalid()
  const h=createCP()
  h.role=file.role
  for(const [key,max] of Object.entries({...textLimits,portrait:400000})){
    if(typeof file[key]!=='string'||file[key].length>max)invalid()
    h[key]=file[key]
  }
  if(typeof file.portraitHidden!=='boolean'||h.portrait&&!/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(h.portrait))invalid()
  h.portraitHidden=file.portraitHidden
  try{
    if(Object.hasOwn(file,'startFund'))h.startFund=readStartFund(file.startFund)
    if(Object.hasOwn(file,'fame'))h.fame=readFame(file.fame)
    if(Object.hasOwn(file,'drugs'))h.drugs=readDrugs(file.drugs)
    if(Object.hasOwn(file,'software'))h.software=readSoftware(file.software)
    if(Object.hasOwn(file,'inventory'))h.inventory=readInventory(file.inventory,softwareCards(h.software))
  }catch{invalid()}
  if(Object.hasOwn(file,'greenwar')){
    try{h.greenwar=journal(file.greenwar).entries}catch{invalid()}
  }
  if(Object.hasOwn(file,'eurotour')){
    try{h.eurotour=readTour(file.eurotour)}catch{invalid()}
  }
  try{
    if(Object.hasOwn(file,'ldl'))h.ldl=readLDL(file.ldl)
    if(Object.hasOwn(file,'netLog'))h.netLog=readNetLog(file.netLog)
  }catch{invalid()}
  if(Object.hasOwn(file,'euLanguage')){
    if(typeof file.euLanguage!=='string'||file.euLanguage.length>70)invalid()
    h.euLanguage=file.euLanguage
  }
  for(const [key,places] of [['ukPlace',ukLocations],['vegasPlace',vegasPlaces],['euPlace',euPlaces],['euOrigin',euOrigins],['nwPlace',nwPlaces],['ncZone',ncZones],['ncSite',ncSites]]){
    if(!Object.hasOwn(file,key))continue
    if(file[key]!==''&&!places.has(file[key]))invalid()
    h[key]=file[key]
  }
  if(h.ncSite&&ncSites.get(h.ncSite).code!==h.ncZone)invalid()
  for(const key of Object.keys(limits)){
    if((key==='ukRecord'||key==='nwCold')&&!Object.hasOwn(file,key))continue
    if(!validNumber(key,file[key]))invalid()
    h[key]=file[key]
  }
  for(const [field,keys,min,max] of [['stats',stats,2,10],['armor',zones,0,999],['ranks',skills,0,10]]){
    const data=file[field]
    if(!record(data)||field!=='ranks'&&Object.keys(data).length!==Object.keys(keys).length)invalid()
    for(const [k,n] of Object.entries(data)){
      if(!Object.hasOwn(keys,k))invalid()
      // До появления каталога ноль обозначал незаполненную зону. Теперь 0 — пробитая броня.
      if(field==='armor'&&(n===null||n===0&&!Object.hasOwn(file,'inventory')))continue
      if(!within(n,min,max))invalid()
      h[field][k]=n
    }
  }
  if(Object.hasOwn(file,'care')){
    try{h.care=readCare(file.care,h.wounds)}catch{invalid()}
  }
  if(h.wounds<permanentDamage(h)||h.care&&h.wounds===permanentDamage(h))invalid()
  if(Object.hasOwn(file,'school')){
    if(file.school!==''&&!schoolId(file.school))invalid()
    h.school=file.school
  }
  if(Object.hasOwn(file,'extraStyles')){
    if(!record(file.extraStyles))invalid()
    for(const [id,n] of Object.entries(file.extraStyles)){
      if(!schoolId(id)||id===h.school||!within(n,1,10))invalid()
      h.extraStyles[id]=n
    }
  }
  if(Object.hasOwn(file,'training')){
    try{h.training=readTraining(h,file.training)}catch{invalid()}
  }
  if(!within(file.luckSpent,0,h.stats.luck)||!record(file.choices))invalid()
  h.luckSpent=file.luckSpent
  for(const role of Object.keys(h.choices)){
    const list=file.choices[role],options=choiceOptions(role)
    if(role==='media')options.push('')
    if(!Array.isArray(list)||list.length!==h.choices[role].length||new Set(list).size!==list.length||list.some(k=>!options.includes(k)))invalid()
    h.choices[role]=[...list]
  }
  return h
}
export function changeCP(h,key,value){
  const [field,id]=key.split('.')
  if(field==='role'&&Object.hasOwn(roles,value))h.role=value
  else if(field==='school'&&!earnedLevels(h,'martialArts')&&(value===''||schoolId(value)&&!h.extraStyles[value]))h.school=value
  else if(field==='extraStyles'&&schoolId(id)&&id!==h.school&&within(value,earnedLevels(h,id),10)){
    if(value)h.extraStyles[id]=value
    else delete h.extraStyles[id]
  }
  else if(field==='ukPlace'&&(value===''||ukLocations.has(value)))h.ukPlace=value
  else if(field==='vegasPlace'&&(value===''||vegasPlaces.has(value)))h.vegasPlace=value
  else if(field==='euPlace'&&(value===''||euPlaces.has(value)))h.euPlace=value
  else if(field==='euOrigin'&&euOrigins.has(value))h.euOrigin=value
  else if(field==='nwPlace'&&(value===''||nwPlaces.has(value)))h.nwPlace=value
  else if(field==='ncZone'&&(value===''||ncZones.has(value))){
    if(h.ncZone!==value)h.ncSite=''
    h.ncZone=value
  }else if(field==='ncSite'&&(value===''||ncSites.get(value)?.code===h.ncZone))h.ncSite=value
  else if(field==='choice'&&h.choices[h.role]&&within(+id,0,h.choices[h.role].length-1)){
    const list=h.choices[h.role]
    if(!list.includes(value)&&(choiceOptions(h.role).includes(value)||value===''&&h.role==='media'))list[+id]=value
  }else if(field==='stats'&&Object.hasOwn(stats,id)&&within(value,2,10)){
    h.stats[id]=value
    h.luckSpent=Math.min(h.luckSpent,h.stats.luck)
  }else if(field==='armor'&&Object.hasOwn(zones,id)&&(value===null||within(value,0,999)))h.armor[id]=value
  else if(field==='ranks'&&Object.hasOwn(skills,id)&&within(value,earnedLevels(h,id),10)){
    if(value)h.ranks[id]=value
    else delete h.ranks[id]
  }else if(Object.hasOwn(limits,field)&&validNumber(field,value)){
    if(field==='wounds'){
      if(value<permanentDamage(h))return
      if(h.wounds!==value)h.care=null
    }
    h[field]=value
  }
}
export function calculateCP(h){
  const role=roles[h.role],career=careerSkills(h),special=career[0],rank=h.ranks[special]||0
  const pickup=Object.keys(skills).filter(k=>!skills[k].special&&!career.includes(k))
  const points=(ids,ranks=h.ranks)=>ids.reduce((sum,k)=>sum+(ranks[k]||0)-earnedLevels(h,k),0)
  const enhanced={...h.stats}
  for(const row of h.inventory){
    const item=catalog.get(row.id)
    if(item?.stat)enhanced[item.stat]+=row.qty*(item.statChange??1)
  }
  const {ma,emp,luck,int,ref}=enhanced
  const extraPoints=points(Object.keys(h.extraStyles),h.extraStyles)
  const budgets={stats:[Object.values(h.stats).reduce((a,b)=>a+b),h.budget],career:[points(career),40],pickup:[points(pickup)+extraPoints,int+h.stats.ref]}
  const salary=salaryFor(h.role,rank)
  const sense=h.role==='solo'?rank:0
  const installed=new Map(h.inventory.filter(row=>row.loss!=null).map(row=>[row.id,row.level||1]))
  const cold=coldEffects(h.nwCold)
  const body=enhanced.body+(installed.get('c-grafted-muscle')||0)-cold.body
  const run=ma*3,btm=body<=2?0:body<=4?1:body<=7?2:body<=9?3:body<=10?4:5
  const loss=h.loss+totalLoss(h.inventory)
  const frame=h.inventory.map(row=>catalog.get(row.id)?.frame).find(Boolean)
  const armor=armorProfile(h.inventory)
  const protection=Object.fromEntries(Object.keys(zones).map(k=>[k,h.armor[k]??armor.sp[k]]))
  const bonuses={resist:installed.has('c-biomonitor')?2:0,persuasion:installed.has('cb-forked-tongue')?1:0}
  bonuses.seduction=bonuses.persuasion+(installed.has('c-mr-stud')?1:0)
  const tier=Math.max(0,Math.floor((h.wounds-1)/4))
  const deathTarget=tier>=3?Math.max(1,body-(tier-3)):null
  const wound=!h.wounds?'Без ранений':['Лёгкое','Серьёзное','Критическое'][tier]||'Смертельное '+(tier-3)
  const effects=drugModifiers(h.drugs)
  bonuses.awareness=effects.awareness
  bonuses.endurance=effects.endurance
  const empathy=Math.max(0,emp+effects.emp)
  const current={...enhanced,body,ref:Math.max(1,ref+effects.ref-cold.ref-armor.ev-(frame?1:0)),
    int:Math.max(1,int+effects.int),cool:enhanced.cool+effects.cool,emp:Math.max(0,empathy-Math.floor(loss/10))}
  const stun=effects.stun===null?null:Math.max(1,body-tier+effects.stun)
  if(installed.has('c-optic-mount'))current.attr=Math.max(1,current.attr-1)
  if(tier===1)current.ref=Math.max(1,current.ref-2)
  if(tier>=2)for(const k of ['ref','int','cool'])current[k]=Math.ceil(current[k]/(tier===2?2:3))
  const neural=neuralProfile(h.inventory,current.int,catalog)
  const boost=neural.accelerated?3:installed.get('c-kerenzikov')||0
  // Только для игры. Карьера, бюджет и ОУ по-прежнему читают собственные уровни h.
  const ranks={...h.ranks},schools=trainedStyles(h)
  for(const [key,chip] of Object.entries(neural.applied)){
    if(chip.item.chip.skill==='martialArts'){
      schools[key]=chip.rank
      if(key===h.school)ranks.martialArts=chip.rank
    }else ranks[key]=chip.rank
  }
  const issues=[]
  if(h.ranks.martialArts&&!h.school)issues.push('Выберите основную школу боевых искусств для бонусов к приёмам.')
  for(const id of euMissing(h))issues.push('Европа · «'+skills[id].name+'» нужно поднять до +2.')
  if(h.age&&h.age<16)issues.push('Жизненный путь начинается с 16 лет. Проверьте возраст.')
  if(career.length<10)issues.push('Согласуйте с мастером десятый профессиональный навык.')
  if(!rank)issues.push('Выделите очки на особую способность «'+skills[special].name+'».')
  for(const id of ['physics','pharmaceuticals']){
    const warning=requirement(h,id)
    if(h.ranks[id]&&warning)issues.push(warning)
  }
  if(!current.emp)issues.push('Эмпатия исчерпана. Обсудите с мастером киберпсихоз.')
  return {role,career,pickup,special,rank,budgets,salary,sense,current,issues,loss,armor,protection,boost,bonuses,neural,ranks,schools,
    luck:luck-h.luckSpent,humanity:empathy*10-loss,run,jump:Math.floor(run/4),carry:(frame||body)*10,lift:frame?frame*50:body*40,btm,
    wound,stun,deathTarget,death:stable(h)?null:deathTarget,initiative:current.ref+sense+boost}
}
export function skillBase(h,d,id){
  const stat=skills[id].stat
  let bonus=id==='awareness'?d.sense:0
  if((id==='charismaticLeadership'&&d.ranks.oratory>=6)||(id==='survival'&&d.ranks.zoology>=8))bonus=1
  return (stat?d.current[stat]:0)+(d.ranks[id]||0)+bonus+(d.bonuses[id]||0)
}
// На с. 25 быстрый способ даёт девять отдельных значений. Единицы и двойки перебрасывают.
export function quickStats(h,faces){
  if(faces.length!==9||!faces.every(n=>within(n,3,10)))return false
  h.budget=faces.reduce((sum,n)=>sum+n)
  Object.keys(stats).forEach((id,i)=>changeCP(h,'stats.'+id,faces[i]))
  return true
}
export function lifeThemes(faces){
  return faces.map((face,i)=>(17+i)+' · '+lifeTheme(face)).join('\n')
}
// Задачи, с. 41–43. Второй кубик при сбое определяет последствия, не уменьшает сумму.
export function checkCP(base,difficulty,face,extra){
  if(!within(face,1,10)||[1,10].includes(face)&&!within(extra,1,10))throw Error('Нужен результат 1к10.')
  const total=base+face+(face===10?extra:0)
  return {total,success:face!==1&&total>=difficulty,fumble:face===1?extra:null}
}
