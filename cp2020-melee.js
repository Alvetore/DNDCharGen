import {calculateCP,checkCP,skillBase,trainedStyles,zones} from './cp2020.js'
import {skills} from './cp2020-data.js'
import {moves,styles,styleBonus,bodyBonus} from './cp2020-martial.js'
import {catalog} from './cp2020-market.js'
import {meleeWeapons} from './cp2020-melee-weapons.js'
import {hitZone} from './cp2020-hit.js'
import {rivalPenalty} from './cp2020-reputation.js'

export const actions={...moves,disarm:'Разоружение',strike:'Удар оружием'}
export const defendingMove=move=>move==='block'||move==='dodge'
export const attackMove=move=>!defendingMove(move)&&move!=='escape'
export const aimedMove=move=>['punch','kick','strike'].includes(move)
const die={count:1,sides:6,bonus:0}
const damageMoves=['punch','kick','throw','choke']
const numbers=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max

// Для удара и парирования используем только оружие и импланты из инвентаря.
// Ключ варианта локален для текущего диалога, в героя не записывается.
export function meleeMethods(h,move){
  if(typeof move!=='string'||!Object.hasOwn(actions,move))throw Error('Выберите приём.')
  const list=new Map()
  if(move!=='strike'){
    const available=move==='dodge'?['dodge','athletics']:move==='block'?['brawling','fencing','melee','athletics']:['brawling']
    for(const id of available)list.set(id,{name:skills[id].name,skill:id})
    for(const [id,rank] of Object.entries(trainedStyles(h)))list.set(id,{name:styles[id].name,style:id,rank})
  }
  if(['strike','block','disarm'].includes(move))h.inventory.forEach((row,index)=>{
    const item=catalog.get(row.id)
    meleeWeapons(item).forEach((weapon,variant)=>{
      if(move!=='strike'&&(variant||item.kind==='cyber'&&!['blade','mono'].includes(weapon.kind)))return
      list.set(index+'/'+variant,{...weapon,item,row,variant})
    })
  })
  return list
}

export function needsHold(move,method){
  return ['throw','hold','choke'].includes(move)||method?.variant===1&&['w-battleglove','c-cyberarm','cb-whip'].includes(method.item?.id)
}
export function limbBoosts(h,move,source){
  const boosts={1:'Без усилителя'}
  if(move==='strike'&&['c-cyberarm','c-cyberleg'].includes(source?.item?.id)){
    if(h.inventory.some(r=>r.id==='c-myomar'))boosts[2]='Миомар · ×2'
    if(h.inventory.some(r=>r.id==='c-hydraulics'))boosts[3]='Гидравлика · ×3'
  }
  return boosts
}

export function meleePlan(h,{move,method,opponent,mod=0,luck=0,zone='',held=false,dodging=false,boost=1,rival=''}){
  const source=meleeMethods(h,move).get(method)
  if(!source)throw Error('Выберите навык или доступное оружие.')
  if(!numbers(opponent,-99,999))throw Error('Укажите итог соперника с учётом его броска.')
  if(!numbers(mod,-99,99))throw Error('Укажите целую поправку от −99 до +99.')
  const defending=defendingMove(move)
  if(typeof dodging!=='boolean'||dodging&&defending)throw Error('Проверьте уклонение соперника.')
  if(needsHold(move,source)&&held!==true)throw Error('Сначала подтвердите захват.')
  if(zone!==''&&(!aimedMove(move)||typeof zone!=='string'||!Object.hasOwn(zones,zone)))throw Error('Проверьте место попадания.')
  const d=calculateCP(h)
  if(!numbers(luck,0,d.luck))throw Error('Доступная Удача · '+d.luck+'.')
  const {style,skill,rank=0,accuracy=0,kind='normal'}=source
  const key=styleBonus(style,move)
  const skillTotal=style?d.current.ref+rank:skillBase(h,d,skill)
  const base=skillTotal+key+accuracy+mod+luck-(zone?4:0)-(dodging?2:0)+rivalPenalty(h,rival,attackMove(move))
  // С. 42. Ничья остаётся за защитником. На с. 112 уклонение уменьшает именно атаку.
  const target=opponent-(move==='dodge'?2:0)
  const difficulty=target+(defending?0:1)
  const frame=h.inventory.map(r=>catalog.get(r.id)?.frame).find(Boolean)
  const body=frame||d.current.body
  const strength=bodyBonus(Math.max(0,body))
  const damage=move==='strike'?source.damage:damageMoves.includes(move)?die:null
  const divisor=move==='punch'?2:source.divisor??1
  if(!Number.isInteger(boost)||!Object.hasOwn(limbBoosts(h,move,source),boost))throw Error('Усилитель недоступен.')
  const dice=damage?{...damage,count:damage.count*boost,bonus:damage.bonus+strength+rank}:null
  const blade=kind==='blade'||kind==='mono'||skill==='fencing'
  const parry=move==='block'&&source.item&&blade?(kind==='mono'?4:9):null
  return {move,method,source,opponent,rival,mod,luck,zone,dodging,defending,key,skillTotal,base,target,difficulty,
    body,strength,dice,divisor,kind,parry}
}

export function resolveMelee(h,options,face,extra){
  const plan=meleePlan(h,options)
  const check=checkCP(plan.base,plan.difficulty,face,extra)
  const mono=plan.kind==='mono'&&!plan.defending
  return {...plan,...check,face,extra,double:mono&&face===10&&check.success,broken:mono&&face===1,
    changes:{luckSpent:h.luckSpent+plan.luck}}
}

// Бросок урона не меняет ни Удачу, ни состояние противника.
export function meleeDice(result){
  if(!result.success||!result.dice)return []
  const groups=[]
  if(!result.zone&&aimedMove(result.move))groups.push({label:'Место попадания',sides:10,count:1})
  groups.push({label:'Урон',count:result.dice.count,sides:result.dice.sides})
  return groups
}
export function meleeDamage(result,roll){
  const {success,move,zone,dice,divisor,double}=result
  if(!success||!dice)throw Error('Нет урона для броска.')
  const location=zone||(aimedMove(move)?hitZone(roll(10)):'')
  const faces=Array.from({length:dice.count},()=>roll(dice.sides))
  if(faces.some(n=>!numbers(n,1,dice.sides)))throw Error('Проверьте кости урона.')
  const sum=faces.reduce((s,n)=>s+n,0)
  const rolled=Math.max(1,Math.floor(sum/divisor))
  const total=Math.max(1,rolled+dice.bonus)*(double?2:1)
  return {location,faces,rolled,total}
}
