import {skills,legacyMartial,martialSkills,extraSkill} from './red-skills.js'
import {rolePages,roleRank} from './red-role-tables.js'

// Стр. 412–413. Цена за следующий собственный уровень, без бонусов щепок.
export const maxIP=999999
const rates=new Map(skills.map(([name,,min=0,cost=1])=>[name,{min,rate:20*cost}]))
function price(kind,key,level,names){
  if(typeof key!=='string'||!Number.isInteger(level)||level>10)return
  if(kind==='role'&&Object.hasOwn(rolePages,key)&&level>1)return 60*level
  if(kind==='career'&&Object.hasOwn(rolePages,key)&&level===1)return 60
  if(kind==='skill'&&rates.has(key)&&level>rates.get(key).min)return rates.get(key).rate*level
  if(kind==='skill'&&extraSkill(key)&&Object.hasOwn(names,key)&&level>0)return 20*level
}
const balance=n=>Number.isInteger(n)&&n>=0&&n<=maxIP

export function readAdvancement(raw=[],names={}){
  const invalid=()=>{throw Error('Некорректная история развития Cyberpunk RED.')}
  if(!Array.isArray(raw))invalid()
  return raw.map(row=>{
    if(!row||typeof row!=='object'||Array.isArray(row))invalid()
    const {kind,key,level,before,delta}=row
    if(!balance(before)||!Number.isInteger(delta)||!balance(before+delta))invalid()
    if(kind==='award'){
      if(delta<1||key!==undefined||level!==undefined)invalid()
      return {kind,before,delta}
    }
    if(price(kind,key,level,names)!==-delta)invalid()
    if(kind==='career'){
      const {previous,previousRank}=row
      if(typeof previous!=='string'||!Object.hasOwn(rolePages,previous)||previous===key||
        !Number.isInteger(previousRank)||previousRank<4||previousRank>10)invalid()
      return {kind,key,level,before,delta,previous,previousRank}
    }
    return {kind,key,level,before,delta}
  })
}

// Ручные правки не стирают журнал. Если уровень понизили, а потом купили
// повторно, исключаем этот уровень из стартового бюджета только один раз.
export function startingLevels(h){
  const levels={...h.skills},paid=new Set()
  for(const {kind,key,level} of h.advancement){
    if(kind!=='skill'||level>h.skills[key])continue
    const id=key+':'+level
    if(paid.has(id))continue
    paid.add(id)
    levels[key]--
  }
  return levels
}

export function awardIP(h,amount){
  if(!Number.isInteger(amount)||amount<1)return 'Введите положительное целое число очков.'
  if(!balance(h.ip+amount))return 'Остаток превысит '+maxIP+' очков.'
  h.advancement.push({kind:'award',before:h.ip,delta:amount})
  h.ip+=amount
  return ''
}

export function nextImprovement(h,kind,key){
  let level
  if(kind==='skill'&&typeof key==='string'&&Object.hasOwn(h.skills,key))level=h.skills[key]+1
  else if(typeof key==='string'&&Object.hasOwn(rolePages,key)&&kind==='career'){
    if(roleRank(h,key))return {error:'Эта роль уже освоена.'}
    if(h.rank<4)return {error:'Повысьте текущую роль до ранга 4.'}
    level=1
  }else if(kind==='role'&&roleRank(h,key))level=roleRank(h,key)+1
  else return {error:'Выберите навык или освоенную роль.'}
  const cost=price(kind,key,level,h.skillNames)
  if(!cost)return {error:'Достигнут предел 10.'}
  return {level,cost,error:cost>h.ip?'Не хватает '+(cost-h.ip)+' очков.':''}
}

function setLevel(h,kind,key,level){
  if(kind==='skill')h.skills[key]=level
  else if(key===h.role)h.rank=level
  else h.previousRoles[key]=level
}

export function improve(h,kind,key){
  const {level,cost,error}=nextImprovement(h,kind,key)
  if(error)return error
  const row={kind,key,level,before:h.ip,delta:-cost}
  if(kind==='career'){
    row.previous=h.role
    row.previousRank=h.rank
    h.previousRoles[h.role]=h.rank
    h.role=key
  }
  h.advancement.push(row)
  h.ip-=cost
  setLevel(h,kind,key,level)
  return ''
}

export function undoProblem(h){
  const row=h.advancement.at(-1)
  if(!row)return 'Журнал пуст.'
  const {before,delta,kind,key,level}=row
  if(h.ip!==before+delta)return 'Остаток очков изменён вручную. Отмена недоступна.'
  if(kind==='skill'&&h.skills[key]!==level)return 'Уровень навыка изменён вручную. Отмена недоступна.'
  if(kind==='role'&&(roleRank(h,key)!==level||key!==h.role&&level<=4))return 'Роль или ранг изменены вручную. Отмена недоступна.'
  if(kind==='career'){
    if(h.role!==key||h.rank!==1||Object.keys(h.previousRoles).at(-1)!==row.previous||
      h.previousRoles[row.previous]!==row.previousRank)return 'Роли или ранги изменены. Отмена недоступна.'
    if(key==='netrunner'&&h.net.online)return 'Сначала отключитесь от сети.'
  }
  return ''
}

export function undoAdvancement(h){
  const error=undoProblem(h)
  if(error)return error
  const {before,kind,key,level,previous,previousRank}=h.advancement.pop()
  h.ip=before
  if(kind==='career'){
    h.role=previous
    h.rank=previousRank
    delete h.previousRoles[previous]
  }else if(kind!=='award')setLevel(h,kind,key,level-1)
  return ''
}

// Старый лист не указывает форму. Переносим вместе с навыком щепку и все
// покупки, чтобы стартовый бюджет и отмена последней операции не изменились.
export function chooseMartialForm(h,name){
  if(!martialSkills.includes(name))return 'Выберите форму боевых искусств.'
  const oldChip='skillChip.'+legacyMartial,chip='skillChip.'+name
  if(!h.skills[legacyMartial]&&!h.kit[oldChip])return 'Форма уже выбрана.'
  if(h.skills[name]||h.kit[chip]||h.advancement.some(row=>row.kind==='skill'&&row.key===name))
    return 'Выберите форму без собственных уровней, покупок и щепки.'
  h.skills[name]=h.skills[legacyMartial]
  h.skills[legacyMartial]=0
  if(h.kit[oldChip]){
    h.kit[chip]=h.kit[oldChip]
    delete h.kit[oldChip]
  }
  for(const row of h.advancement)if(row.kind==='skill'&&row.key===legacyMartial)row.key=name
  return ''
}
