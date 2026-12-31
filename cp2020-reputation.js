// С. 54–55. Репутация определяет известность. Только в противостоянии
// репутация труса меняет знак, сами очки на листе остаются положительными.
export const reputationLevels=[
  'О вас пока не слышали.',
  'Вас знают свидетели события.',
  'История дошла до близких друзей.',
  'О вас слышали коллеги и знакомые.',
  'В округе рассказывают о ваших поступках.',
  'За пределами района узнают ваше имя.',
  'Вас узнают и за пределами района.',
  'О вас написали одну или две статьи.',
  'Ваше имя регулярно появляется в газетах.',
  'О вас постоянно пишут и говорят по телевидению.',
  'Вас знают по всему миру.'
]
const int=(n,min,max=10)=>Number.isInteger(n)&&n>=min&&n<=max
function ensure(ok,message='Проверьте данные репутации.'){
  if(!ok)throw Error(message)
}
const key=name=>name.normalize().toLocaleLowerCase('ru').replace(/\s+/gu,' ')
export function readFame(raw){
  ensure(raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).length===3&&
    ['note','coward','rivals'].every(k=>Object.hasOwn(raw,k)))
  const {note,coward,rivals}=raw
  ensure(typeof note==='string'&&note.length<=240&&!/[\r\n]/.test(note)&&typeof coward==='boolean')
  ensure(Array.isArray(rivals)&&rivals.length<=50,'Можно записать до 50 соперников.')
  const names=new Set()
  for(const name of rivals){
    ensure(typeof name==='string'&&name.trim()&&name===name.trim()&&name.length<=80&&!/[\r\n]/.test(name),
      'Укажите имя соперника до 80 знаков.')
    ensure(!names.has(key(name)),'Этот соперник уже есть в списке.')
    names.add(key(name))
  }
  return {note,coward,rivals:[...rivals]}
}

export function changeRival(fame,name,remove=false){
  if(remove)ensure(fame.rivals.includes(name),'Этого соперника нет в списке.')
  const rivals=remove?fame.rivals.filter(n=>n!==name):[...fame.rivals,name]
  return readFame({...fame,rivals})
}
export function rivalPenalty(h,rival,attack){
  if(rival==='')return 0
  ensure(attack&&h.system==='cp2020'&&h.fame.rivals.includes(rival),'Выберите соперника для этой атаки.')
  return -3
}

export function recognized(reputation,face){
  ensure(int(reputation,0)&&int(face,1))
  return face<=reputation
}
export function repBase({cool,reputation,coward=false},opponent=false){
  // Препараты повышают текущую КРУТ героя до 13.
  const max=opponent?10:13
  ensure(int(cool,1,max)&&int(reputation,0)&&typeof coward==='boolean','Укажите КРУТ от 1 до '+max+' и Репутацию от 0 до 10.')
  return cool+(coward?-reputation:reputation)
}

// С. 55. На каждого участника одна кость без критических бросков.
// В отдельных сценах «Евротура» уже заданы база или итог второй стороны.
export function facedown(hero,foe,face,opposingFace){
  const fixed=foe.total!==undefined
  const base=repBase(hero)
  const opposition=fixed?foe.total:foe.base??repBase(foe,true)
  ensure(int(opposition,-9,30)&&int(face,1)&&(fixed?opposingFace===undefined:int(opposingFace,1)))
  const total=base+face,opposingTotal=opposition+(fixed?0:opposingFace)
  return {total,opposingTotal,outcome:Math.sign(total-opposingTotal)}
}
