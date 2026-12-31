import {roles,skills} from './cp2020-data.js'
import {styles} from './cp2020-martial.js'
import {skillFactor,trainingCost} from './cp2020-costs.js'

export const maxIP=99999
// С. 54. ОУ за сессию по одному навыку. Выше 6 — исключительные случаи.
export const sessionAwards=[
  'Часто применял навык, даже без особого успеха',
  'Применил навык с пользой',
  'Часто и успешно применял навык',
  'Нашёл необычный способ применить навык',
  'Проявил смекалку или добился отличного результата',
  'Проявил исключительное мастерство',
  'От навыка зависела судьба героя',
  'От навыка зависела судьба всей команды',
  'Совершил нечто невероятное'
]
// Ранги в листе всегда итоговые. При создании тратим только стартовую часть.
export const earnedLevels=(h,id)=>h.training?.[id==='martialArts'?h.school:id]?.levels||0
export function requirement(h,id){
  if(id==='physics'&&!(h.ranks.math>=4))return 'Для физики нужна математика +4.'
  if(id==='pharmaceuticals'&&!(h.ranks.chemistry>=4))return 'Для фармацевтики нужна химия +4.'
  return ''
}

function rankField(h,id){
  if(id===h.school&&id)return ['ranks','martialArts']
  return [Object.hasOwn(styles,id)?'extraStyles':'ranks',id]
}

export function readTraining(h,raw){
  const invalid=()=>{throw Error('Проверьте накопленные ОУ и уровни навыков.')}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid()
  const training={}
  for(const [id,entry] of Object.entries(raw)){
    skillFactor(id)
    const [field,key]=rankField(h,id)
    if(!entry||typeof entry!=='object'||Array.isArray(entry)||Object.keys(entry).length!==2)invalid()
    const {levels,points}=entry
    if(!Number.isInteger(levels)||levels<0||levels>(h[field][key]||0)||
      !Number.isInteger(points)||points<0||points>maxIP)invalid()
    if(levels||points)training[id]={levels,points}
  }
  return training
}

export function studyInfo(h,id,factor){
  const standard=skillFactor(id)
  if(factor===undefined)factor=standard
  if(h.system!=='cp2020'||skills[id]?.special&&roles[h.role].skills[0]!==id)
    throw Error('Выберите навык текущей роли.')
  const [field,key]=rankField(h,id)
  const rank=h[field][key]||0
  const cost=rank===10?null:trainingCost(id,rank,factor)
  return {rank,cost,factor,points:h.training[id]?.points||0,levels:earnedLevels(h,id),requirement:requirement(h,id)}
}

// С. 54. Считаем все ступени до предела, даже если герой ещё не нажал «Повысить уровень».
export function studyLimit(id,{rank,points,factor},action,teacher){
  let limit=2
  if(action==='teacher'){
    const {rank:skill,teaching}=teacher||{}
    if(!Number.isInteger(skill)||skill<1||skill>10||!Number.isInteger(teaching)||teaching<0||teaching>10)
      throw Error('Укажите навык учителя от +1 до +10 и Преподавание от +0 до +10.')
    if(skill<=rank)throw Error('Навык учителя должен быть выше вашего.')
    if(id==='teaching'&&skill!==teaching)throw Error('Для урока Преподавания учитывается один и тот же навык.')
    // На каждой оплачиваемой ступени учитель должен превосходить ученика.
    limit=Math.min(skill,Math.floor((skill+teaching)/2))
  }else if(action!=='self')throw Error('Выберите способ обучения.')
  let total=0
  for(let n=rank;n<limit;n++)total+=trainingCost(id,n,factor)
  return {limit,remaining:Math.max(0,total-points)}
}

// ОУ за конкретный навык и общий запас раздельны. Списываем только после всех проверок.
export function trainingChange(h,id,action,amount,factor,teacher){
  const info=studyInfo(h,id,factor)
  const {rank,cost}=info
  if(cost===null)throw Error('Навык уже достиг +10.')
  const changes={}
  let {points,levels}=info
  if(action==='raise'){
    if(info.requirement)throw Error(info.requirement)
    if(points<cost)throw Error('Не хватает ОУ в этом навыке.')
    const [field,key]=rankField(h,id)
    changes[field]={...h[field],[key]:rank+1}
    points-=cost
    levels++
  }else if(['award','transfer','self','teacher','session'].includes(action)){
    if(!Number.isInteger(amount)||amount<1||amount>maxIP-points)throw Error('Проверьте количество ОУ. В навыке можно хранить до '+maxIP+'.')
    if(action==='session'&&amount>sessionAwards.length)throw Error('Выберите награду за сессию от 1 до 9 ОУ.')
    if(action==='self'||action==='teacher'){
      const {limit,remaining}=studyLimit(id,info,action,teacher)
      if(action==='teacher'&&amount>5)throw Error('За один урок укажите от 1 до 5 ОУ.')
      if(amount>remaining)throw Error('Предел обучения +'+limit+'. Можно начислить ещё '+remaining+' ОУ.')
    }
    if(action==='transfer'){
      if(amount>h.ip)throw Error('В общем запасе недостаточно ОУ.')
      changes.ip=h.ip-amount
    }
    points+=amount
  }else throw Error('Неизвестное действие с очками улучшения.')
  changes.training={...h.training,[id]:{points,levels}}
  return changes
}
