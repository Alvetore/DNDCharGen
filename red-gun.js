import {items} from './red-market.js'
import {changePurchase} from './red-gear.js'
import {readMounts,capacity} from './red-mounts.js'
import {prices} from './red-workshop.js'

// «Путь к оружию», Interface Kr45n1y 174–179. В строках указан верхний предел броска.
const low='Чаще низкое качество',high='Чаще отличное качество'
export const makers=[
  [10,'Местный Техник'],[12,'Оружейник кочевников'],[20,'Arasaka'],[23,'BudgetArms',low],
  [25,'Centurion Essentials'],[27,'Chadran Arms'],[29,'Constitutional Arms'],[31,'Dai Lung',low],
  [32,'Eagletech','Обычно лук или арбалет'],[33,'Everest VentureWare','Обычно лук, арбалет или винтовка'],
  [34,'Faisal’s Customs'],[37,'Federated Arms'],[38,'Georgia Arms',low],[54,'GunMart',low],
  [55,'IMI'],[56,'Kendachi'],[58,'KTech'],[60,'Magnum Opus'],[61,'Malorian Arms',high],
  [62,'MetaCorp'],[65,'Midnight Arms'],[76,'Militech'],[78,'Mustang Arms'],[80,'Nova Arms'],
  [82,'Pursuit Security Inc.'],[85,'Rostović'],[86,'Sanroo Firearms of Tokyo','Сделайте его милым'],
  [87,'Segotari','Возможна связь с Elflines Online'],[89,'Sternmeyer','Редко низкое качество'],
  [91,'Stolbovoy'],[95,'Techtronika'],[97,'Towa Manufacturing'],[98,'Tsunami Arms',high],[100,'UrbanTech','Редко отличное качество']
]
export const types=['pistol','heavyPistol','veryHeavyPistol','smg','heavySmg','shotgun','assault','sniper','bow','crossbow','launcher','rocket']
export const model=type=>type==='crossbow'?'bow':type
export const typeName=type=>type==='bow'?'Лук':type==='crossbow'?'Арбалет':items.get(type+'.normal').name
export const gunTitle=gun=>makers[gun.maker][1]+' '+gun.name
const basic=['drumMag','extended','nightSight','silencer','smartLink','scope']
const long=['bayonet','drumMag','extended','grappleMount','subLauncher','nightSight','subShotgun','silencer','smartLink','scope']
const archery=['grappleMount','nightSight','nightSight','smartLink','scope','scope']
export function modTable(type){
  if(model(type)==='bow')return archery
  return ['shotgun','assault','sniper'].includes(type)?long:basic
}
export function fits(type,mod){
  return (modTable(type).includes(mod)||mod==='hypoBayonet'&&modTable(type)===long)&&
    !(mod==='grappleMount'&&type==='bow'||mod==='silencer'&&['launcher','rocket'].includes(type))
}
export const modsFor=type=>[...new Set([...modTable(type),'hypoBayonet'])].filter(mod=>fits(type,mod))
export function rollType(roll){
  const n=roll(10)
  if(n===9)return roll(6)%2?'crossbow':'bow'
  if(n===10)return roll(6)<=4?'launcher':'rocket'
  return types[n-1]
}
export function rollMod(type,roll){
  const table=modTable(type)
  const mod=table[roll(table.length)-1]
  if(!fits(type,mod))return null
  return mod==='bayonet'&&roll(6)===6?'hypoBayonet':mod
}
export const grades=['low','normal','high']
export const gradeFor=n=>n<=3?'low':n<=5?'normal':'high'
// Таблица на стр. 179 озаглавлена к10, но её диапазоны идут до 100.
// Слова для примеров придуманы для Кузницы. Название можно заменить перед покупкой.
export const patterns=[
  [9,'Буквы-номер'],[15,'Описание Номер'],[21,'Модель Номер'],[24,'Зверь'],
  [27,'Описание Зверь'],[30,'Зверь Описание'],[33,'Предмет Зверь'],[36,'Зверь Предмет'],
  [39,'Миф'],[42,'Описание Миф'],[45,'Миф Описание'],[48,'Предмет Миф'],[51,'Миф Предмет'],
  [54,'Описание Личность'],[57,'Личность Описание'],[60,'Личность Личность'],[63,'Предмет Предмет'],
  [66,'Слитно'],[69,'CamelCase'],[72,'Описание Признак'],[75,'Признак Описание'],[78,'Место'],
  [81,'Место Описание'],[84,'Описание Место'],[87,'Место Предмет'],[90,'Предмет Место'],
  [93,'Технология Номер'],[96,'Технология Описание'],[99,'Технология Предмет'],[100,'Гиковское']
]
const words={
  Описание:['Street','Chrome','Night','Wild','Turbo','Silent','Tactical','Neon'],
  Модель:['Model','Mark','Ver.','Type'],Зверь:['Viper','Jaguar','Cobra','Puma','Wolf','Mantis','Orca','Shark'],
  Предмет:['Blade','Fang','Wheel','Thunder','Shadow','Storm','Hammer','Strike','Wing','Bolt','Dawn','Rain'],
  Личность:['Bouncer','Rockstar','Biker','Hunter','Courier','Samurai','Ronin','Ranger'],
  Миф:['Griffin','Hydra','Sphinx','Cerberus','Icarus','Nemesis','Fenrir','Banshee'],
  Признак:['Steel','Red','Black','Silver','Gold','Blue'],Место:['Watson','Heywood','Tokyo','Pacifica','Havana','Glen'],
  Технология:['Pulse','NanoDrive','Overclock','Hypercore','Flashpoint','Autofire'],
  Гиковское:['Critical Hit +1','404 Armor Not Found','Boss Fight','Respawn Required','New Game Plus']
}
export const tableIndex=(rows,n)=>rows.findIndex(([end])=>n<=end)
export function gunName(pattern,roll){
  const choose=key=>words[key][roll(words[key].length)-1]
  const number=()=>String(roll(9999))
  const scheme=patterns[pattern][1]
  if(scheme==='Буквы-номер')return String.fromCharCode(64+roll(26),64+roll(26))+'-'+number()
  if(scheme==='Слитно'||scheme==='CamelCase'){
    const a=choose('Предмет'),b=choose('Предмет')
    return scheme==='Слитно'?(a+b).toUpperCase():a+b
  }
  return scheme.split(' ').map(key=>key==='Номер'?number():choose(key)).join(' ')
}
export function randomGun(roll){
  const maker=tableIndex(makers,roll(100)),type=rollType(roll),grade=gradeFor(roll(6))
  let mod=rollMod(type,roll)
  while(!mod)mod=rollMod(type,roll)
  const pattern=tableIndex(patterns,roll(100))
  return {maker,type,grade,mod,pattern,name:gunName(pattern,roll)}
}
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
const validName=name=>typeof name==='string'&&name.length<=90&&!!name.trim()&&!/[\u0000-\u001f]/.test(name)
const valid=g=>record(g)&&Number.isInteger(g.maker)&&!!makers[g.maker]&&types.includes(g.type)&&grades.includes(g.grade)&&
  fits(g.type,g.mod)&&Number.isInteger(g.pattern)&&!!patterns[g.pattern]&&validName(g.name)
export function gunInfo(g){
  const id=model(g.type),weapon=items.get(id+'.'+g.grade),part=items.get(g.mod+'.'+id)
  const price=weapon.price+part.price
  const category=prices.findLast(([n])=>n<=price)[1]
  return {weapon,part,price,category,mag:capacity(weapon,{main:[g.mod]},'main'),name:gunTitle(g)}
}
export function readGuns(raw,kit={}){
  if(raw===undefined)return {draft:null,names:{}}
  const bad=()=>{throw Error('Некорректное оружие Тоггла Cyberpunk RED.')}
  if(!record(raw)||!record(raw.names)||raw.draft!==null&&!valid(raw.draft))bad()
  const names={}
  for(const [slot,value] of Object.entries(raw.names)){
    const [key,num]=slot.split(':'),weapon=items.get(key)
    if(!weapon?.caliber||weapon.section!=='weapon'||!Number.isInteger(+num)||+num<1||!(+num<=kit[key])||
      slot!==key+':'+Number(num)||!record(value)||!validName(value.name)||!Number.isInteger(value.maker)||
      !makers[value.maker]||!types.includes(value.type)||model(value.type)!==weapon.id)bad()
    names[slot]={maker:value.maker,type:value.type,name:value.name}
  }
  const g=raw.draft
  return {draft:g&&{maker:g.maker,type:g.type,grade:g.grade,mod:g.mod,pattern:g.pattern,name:g.name},names}
}
export function buyGun(h,g){
  if(!valid(g))return 'Проверьте название, оружие и модуль.'
  const {weapon,part}=gunInfo(g)
  // Оружие и модуль проходят штатные проверки одной неделимой покупкой.
  const next=structuredClone(h)
  const error=changePurchase(next,weapon.key,1)||changePurchase(next,part.key,1)
  if(error)return error
  const slot=weapon.key+':'+next.kit[weapon.key]
  next.mounts[slot]=[g.mod]
  readMounts(next.mounts,next.kit)
  next.guns.names[slot]={maker:g.maker,type:g.type,name:g.name.trim()}
  next.ammo.active[weapon.key]=next.kit[weapon.key]
  next.guns.draft=null
  Object.assign(h,next)
  return ''
}
