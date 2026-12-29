import {spells} from './catalog.js'
import {wowSpells} from './dnd-career.js'
import {isLooseItem} from './dnd-charges.js'

const byId=new Map([...spells,...wowSpells].map(s=>[s.id,s]))
export const storageSpell=id=>byId.get(id)
export const storageCatalogue=()=>byId.values()
// Each stored spell keeps the original caster's numbers, even after the
// wearer changes level, removes gear or hands the item to another creature.
export const storageLimit=entry=>entry?.en==='Ring of Spell Storing'?5:entry?.en==='Ioun Stone (reserve)'?4:0
const inRange=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
export function readStoredSpells(entry,rows){
  let free=storageLimit(entry)
  const result=[]
  if(!free||!Array.isArray(rows))return result
  for(const row of rows.slice(0,free)){
    const s=byId.get(row?.spell)
    if(!s?.level)continue
    const {level,stat,mod,attack,dc}=row
    if(!inRange(level,s.level,free)||!inRange(stat,0,5)||!inRange(mod,-5,10)||
      !inRange(attack,-30,99)||!inRange(dc,1,99))continue
    result.push({spell:s.id,level,stat,mod,attack,dc})
    free-=level
  }
  return result
}

const schools={
  Armor:['Иллюзия','Ограждение'],
  Weapon:['Воплощение','Некромантия','Преобразование','Призыв','Прорицание']
}
export const itemDC=level=>[13,13,13,15,15,17,17,18,18,19][level]
export function inscriptionRule(en){
  const m=/^(?:Enspelled (Armor|Staff|Weapon)|Spell Scroll)(?: \((cantrip|level ([1-9]))\))?$/.exec(en)
  if(m)return {kind:m[1]||'Scroll',level:m[2]?Number(m[3]||0):null}
}
function accepts(rule,s){
  return rule&&(rule.level==null?s.level<=(rule.kind==='Scroll'?9:8):rule.level===s.level)&&
    (!schools[rule.kind]||schools[rule.kind].includes(s.school))
}
export function inscribedSpell(rule,id){
  const s=byId.get(id)
  if(s&&accepts(rule,s))return s
}
export function inscriptionList(rule,wow){
  return [...byId.values()].filter(s=>(wow||!s.wow)&&accepts(rule,s))
}
export const spellTitle=s=>s.name+(s.wow?' (WoW)':'')
export const stockLimit=99
// DMG 2024, Scroll of Protection. Store one stable type per copy, using
// the same stacking and removal rules as spell scrolls.
export const protectionTypes=['','Аберрации','Звери','Небожители','Конструкты','Драконы','Элементали','Гуманоиды',
  'Феи','Исчадия','Великаны','Чудовища','Слизи','Растения','Нежить']
export function protectionType(face){
  if(inRange(face,1,100))return protectionTypes[[0,10,15,20,25,35,45,50,60,70,75,80,85,90,100].findIndex(max=>face<=max)]
}
export const protectionEffects=Object.fromEntries(protectionTypes.slice(1).map((type,i)=>['scrollWard'+(i+1),
  ['Свиток защиты · '+type,50,'Эманация 5 фт. · существа этого типа не могут войти и воздействовать на цели внутри. Если при вашем перемещении такое существо окажется внутри, завершите эффект. В пределах 5 фт. от Эманации действием Магия существо может пройти спасбросок Харизмы Сл 15 и снять запрет для себя.']]))
export const isAmmunition=entry=>entry.kind==='Оружие'&&entry.en.includes('Ammunition')

// One row per catalogue entry. Scrolls of the same circle may bear different
// spells. An empty identifier is an unlabelled scroll, including legacy saves.
export function readStock(entry,item,row){
  if(entry.en==='Scroll of Protection'){
    const raw=Array.isArray(row.wardScrolls)&&row.wardScrolls.length?row.wardScrolls:['']
    item.wardScrolls=raw.slice(0,stockLimit).map(type=>protectionTypes.includes(type)?type:'')
    return
  }
  if(storageLimit(entry)){
    const records=readStoredSpells(entry,row.storedSpells)
    if(records.length)item.storedSpells=records
    return
  }
  const rule=inscriptionRule(entry.en)
  if(rule?.kind==='Scroll'){
    const raw=Array.isArray(row.scrolls)&&row.scrolls.length?row.scrolls:['']
    item.scrolls=raw.slice(0,stockLimit).map(id=>inscribedSpell(rule,id)?.id||'')
  }else if(entry.kind==='Зелье'||isAmmunition(entry)||isLooseItem(entry)){
    if(Number.isInteger(row.quantity)&&row.quantity>1)item.quantity=Math.min(stockLimit,row.quantity)
  }else if(rule&&inscribedSpell(rule,row.inscribed))item.inscribed=row.inscribed
}

export function stockState(entry,item){
  if(entry.en==='Scroll of Protection'&&!item.copy){
    const wardScrolls=item.wardScrolls||['']
    return {wardScrolls,quantity:wardScrolls.length}
  }
  const limit=storageLimit(entry)
  if(limit){
    const storedSpells=readStoredSpells(entry,item.storedSpells)
    return {storageLimit:limit,storedSpells,storedLevels:storedSpells.reduce((sum,o)=>sum+o.level,0)}
  }
  const rule=inscriptionRule(entry.en)
  if(rule?.kind==='Scroll'){
    const counts=new Map(),scrolls=item.scrolls||['']
    for(const id of scrolls)counts.set(id,(counts.get(id)||0)+1)
    return {rule,quantity:scrolls.length,scrolls:[...counts].map(([id,count])=>({id,count,spell:inscribedSpell(rule,id)}))}
  }
  if(entry.kind==='Зелье')return {quantity:item.quantity||1}
  if(!item.copy&&isLooseItem(entry))return {quantity:item.quantity||1,loose:true}
  if(isAmmunition(entry))return {quantity:item.quantity||1,ammunition:true}
  if(rule)return {rule,inscribed:inscribedSpell(rule,item.inscribed)}
}

export function changeStock(h,item,entry,action,value){
  const {quantity,rule,wardScrolls}=stockState(entry,item)||{}
  if(wardScrolls&&action==='wardType'){
    const index=wardScrolls.indexOf(value?.from)
    if(index<0||!protectionTypes.includes(value.type))return false
    wardScrolls[index]=value.type
    return true
  }
  if(action==='inscribe'){
    const id=value?.spell,spell=inscribedSpell(rule,id)
    if(!rule||!spell&&id!==''||spell?.wow&&!h.wow&&id!==(item.scrolls?value.from:item.inscribed))return false
    if(rule.kind==='Scroll'){
      const index=item.scrolls.indexOf(value.from)
      if(index<0)return false
      item.scrolls[index]=id
    }else if(id)item.inscribed=id
    else delete item.inscribed
    return true
  }
  if(!quantity)return false
  const scroll=wardScrolls||(rule?.kind==='Scroll'&&item.scrolls)
  if(action==='addCopy'){
    if(quantity>=stockLimit)return false
    if(scroll){
      if(value&&!scroll.includes(value))return false
      scroll.push(value||'')
    }else item.quantity=quantity+1
  }else if(action==='consume'){
    const index=scroll?scroll.indexOf(value??''):0
    if(index<0)return false
    if(quantity===1)h.magicItems.splice(h.magicItems.indexOf(item),1)
    else if(scroll)scroll.splice(index,1)
    else if(quantity===2)delete item.quantity
    else item.quantity=quantity-1
  }else return false
  return true
}
