import {martialForms,martialSkills} from './red-skills.js'
import {animals,dlcMoves} from './red-martial-dlc.js'
import {attackBase} from './red-abilities.js'
import {armorHit} from './red-gear.js'

// Основная книга, стр. 170, 176–180, 187. Встречные проверки требуют превзойти
// результат цели. Только удары считаются атаками для штрафов и Боевого чутья.
export const targets={body:'Тело',head:'Голова',item:'Предмет в руках',leg:'Нога'}
const strike={id:'strike',title:'Удар',attack:true,aim:Object.keys(targets),condition:'СКОР 2 · до 2 м. Прицельный удар занимает всё действие.'}
export const recoveryMove={id:'recover',title:'Восстановление',dc:13,condition:'При попытке встать.',effect:'Встаньте без траты действия.'}
const throwing='Цель падает, захват прекращается.'
export const martialMoves={
  ...dlcMoves,
  Драка:[
    {id:'grab',title:'Захват',condition:'Потратьте действие. Для начала захвата нужна свободная рука.',
      effect:'Схватите цель, вырвите предмет или разорвите захват. В борьбе у обоих −2 ко всем действиям. Нельзя использовать двуручное оружие.'},
    {id:'choke',title:'Удушение',direct:true,condition:'Потратьте действие, удерживая цель.',
      effect:'Если у цели было больше 1 ПЗ, а стало меньше 0, она остаётся с 1 ПЗ без сознания. Три раунда удушения подряд всегда лишают сознания.'},
    {id:'throw',title:'Бросок',direct:true,condition:'Потратьте действие, удерживая цель.',effect:throwing}
  ],
  Айкидо:[
    {id:'disarm',title:'Обезоруживающая комбинация',dc:15,condition:'За ход попадите по одной цели Дракой и Боевыми искусствами.',
      effect:'Заберите предмет из рук цели в свободную руку или выбейте его на землю.'},
    {id:'grip',title:'Железная хватка',dc:15,hold:true,condition:'Потратьте действие. Удерживайте цель, на которую ещё не действует хватка.',
      effect:'До конца захвата цель получает ещё −2 к попыткам вырваться и не может совершать дальнобойные атаки.'}
  ],
  Каратэ:[
    {id:'breakArmor',title:'Комбинация пролома брони',dc:15,condition:'За ход попадите по одной цели Холодным оружием и Боевыми искусствами.',
      effect:'Вся надетая броня цели дополнительно теряет 2 ОС.'},
    {id:'bone',title:'Удар, ломающий кости',attack:true,stat:'ВОЛЯ',aim:['body','head'],injuries:['body.5','head.9'],
      condition:'Вместо двух атак нанесите один удар.'}
  ],
  Дзюдо:[
    {id:'counter',title:'Контрбросок',dc:15,direct:true,condition:'С прошлого хода уклонитесь от всех рукопашных атак по вам. Потратьте действие.',
      effect:'Бросьте одного из этих противников без захвата и новой проверки. '+throwing},
    {id:'escape',title:'Вырваться из захвата',dc:15,hold:true,condition:'В этот ход дважды попадите в рукопашном бою по тому, кто вас удерживает.',
      effect:'Захват разорван. Выберите руку для перелома.',injuries:['body.6']}
  ],
  Тхэквондо:[
    {id:'pressure',title:'Удар по болевым точкам',attack:true,stat:'ВОЛЯ',aim:['body','head'],injuries:['body.10','head.3'],
      condition:'Вместо двух атак нанесите один удар.'},
    {id:'fly',title:'Летящий удар ногой',attack:true,stat:'СКО',
      condition:'Сначала пройдите не менее 4 м за ход. Потратьте обе атаки и остаток перемещения на рывок по прямой до 4 м.',
      effect:'Цель падает. Она слетает с мотоцикла или другого транспорта без полностью закрытой кабины.'}
  ]
}
export function unarmedDice(d,body=d.effective.ТЕЛО){
  return body>=11?4:body>=7?3:body>=5||d.gear.count.arm?2:1
}
export function fightingStyles(d){
  const styles=[{name:'Драка',skill:'Драка',moves:[strike,...martialMoves.Драка]}]
  martialForms.forEach((name,i)=>{
    const skill=martialSkills[i]
    if(d.levels[skill]>0)styles.push({name,skill,moves:[strike,recoveryMove,...martialMoves[name]]})
  })
  return styles
}

function requirements(d,move){
  const {stat,min=8,skill,rank,solo}=move
  const failed=[]
  if(stat&&d.effective[stat]<min)failed.push(stat+' '+min+'+ · сейчас '+d.effective[stat])
  if(skill&&d.levels[skill]<rank&&!(solo&&d.ranks.solo))
    failed.push(skill+' '+rank+'+'+(solo?' или Соло 1+':'')+' · сейчас '+d.levels[skill])
  return failed.join(', ')
}
export function martialPlan(d,name,id,options={}){
  const style=fightingStyles(d).find(s=>s.name===name)
  const move=style?.moves.find(m=>m.id===id)
  if(!move)return
  const {zone=move.head?'head':'body',grapple=false,opposed,sp,first=false,repeat=false,disabled=1,
    animal='Журавль',nextAnimal='Дракон',targetBody,fbc=false}=options
  if(!(move.aim||[move.head?'head':'body']).includes(zone))return
  if(opposed!==undefined&&!Number.isSafeInteger(opposed))return
  if(sp!==undefined&&(!Number.isSafeInteger(sp)||sp<0))return
  if(targetBody!==undefined&&(!Number.isSafeInteger(targetBody)||targetBody<1||targetBody>999))return
  const {attack=false,hold,injuries}=move
  const check=!move.direct||!!move.dc
  const wrestling=check&&!!(hold||grapple)
  const aim=move.penalty??(zone==='body'?0:8)
  const base=(attack?attackBase(d,style.skill):d.bases[style.skill])-aim-(wrestling?2:0)
  const body=d.effective.ТЕЛО,negative=d.humanity<0
  let blocked=requirements(d,move),effect=move.effect,dc=move.dc??opposed
  let dice=attack?unarmedDice(d):0,direct=move.direct?body:0
  if(id==='armed'&&repeat)dc=17
  if(id==='chrome'){
    if(!Number.isInteger(disabled)||disabled<1||disabled>999)return
    dc=11+disabled*2
    if(!negative&&!fbc&&!d.gear.model)blocked='ПКТ или Человечность ниже 0'
    if(negative)effect+=' При успехе с итогом выше 15 защита, включая защиту от уничтожения, длится до конца боя.'
  }
  if(id==='five'){
    if(!Object.hasOwn(animals,animal)||!Object.hasOwn(animals,nextAnimal))return
    if(animal===nextAnimal)blocked='две разные формы'
    effect+=' '+animal+' · '+animals[animal]+'. '+nextAnimal+' · '+animals[nextAnimal]+'.'
  }
  if(id==='borg'){
    dice=negative?6:5
    if(targetBody>=body)blocked='ТЕЛО цели ниже '+body
  }
  if(id==='woo'){
    const level=Math.min(d.levels[style.skill],d.levels[move.skill])
    effect+=' Для Ган-фу используйте уровень '+level+'.'
  }
  if(id==='aiki'&&targetBody)effect+=' При ТЕЛО '+targetBody+' урон составит '+unarmedDice(d,targetBody)+'к6.'
  if(id==='throwTechnique'&&targetBody)direct=targetBody
  return {move,name,attack,base,blocked,zone,check,wrestling,dc,effect,direct,
    injury:injuries?.[zone==='head'&&!move.head?1:0],extraWear:id==='five'&&animal==='Тигр',
    dice,kind:name==='Драка'?'normal':'melee',sp,
    bonus:attack&&first?d.training.active.weakness||0:0}
}
export function martialDamage(plan,values){
  if(!plan?.dice||plan.blocked||values.length!==plan.dice||values.some(v=>!Number.isInteger(v)||v<1||v>6))return
  const total=values.reduce((sum,n)=>sum+n,plan.bonus)
  const {sp,kind,zone}=plan
  const hit=sp===undefined?undefined:armorHit(sp,total,kind,zone==='head')
  if(hit&&plan.extraWear)hit.wear=Math.min(sp,hit.wear+1)
  const critical=values.filter(n=>n===6).length>=2
  return {total,hit,critical}
}
