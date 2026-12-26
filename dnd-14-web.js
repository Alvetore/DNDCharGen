import {button,info} from './views.js'
import {is14,incapacitated} from './dnd-14.js'
import {readShape14} from './dnd-14-shape.js'

// SRD 5.1, Giant Spider, Web (Recharge 5–6). The attack spends the charge
// even on a miss. Escaping an existing web does not depend on recharging.
const spider='giant-spider'
const active=(h,d)=>is14(h)&&d.classic&&d.canAct&&h.damage<d.hp&&!incapacitated(h)&&
  d.shape?.id===spider&&readShape14(h,h.shape)?.id===spider

export function webAttack14(h,d,test){
  if(test.kind!=='attack'||!d.attacks[test.key]?.web14)return test
  const shape=h.shape,left=shape?.left
  const ready=()=>active(h,d)&&h.shape===shape&&shape.left===left&&!shape.web&&!d.attacks[test.key].blocked
  if(!ready())return
  let spent=false
  const note14=[test.note14,'Паутина израсходована. В начале следующего хода проверьте перезарядку.'].filter(Boolean).join(' ')
  return {...test,web14:true,note14,commit14(){
    if(spent||!ready()||test.commit14&&!test.commit14())return false
    spent=true
    shape.web='spent'
    return true
  }}
}

export function webControls14(h,d,paper){
  if(d.shape?.id!==spider||h.shape?.id!==spider)return ''
  if(!h.shape.web)return info('Паутина','Готова')
  const pending=h.shape.web==='roll'
  const status=info('Паутина',pending?'Бросьте 1к6 · перезарядка на 5–6':'Израсходована до следующего хода')
  if(paper)return status
  if(!pending)return status+'<small>В начале следующего хода нажмите «Раунд», затем бросьте 1к6.</small>'
  return status+button('shape14','Перезарядка Паутины · 1к6','dices','small','web',active(h,d)?'':'disabled')
}

export function webAction14(h,d,target,{askDice,done}){
  const shape=h.shape,left=shape?.left
  const ready=()=>active(h,d)&&shape===h.shape&&left===shape.left&&shape.web==='roll'&&
    !target?.disabled&&target?.isConnected!==false
  if(!ready())return
  let resolved=false
  return askDice('Перезарядка Паутины · 5–6',[{count:1,sides:6}],next=>{
    if(resolved||!ready())return
    const face=next(6)
    if(!Number.isInteger(face)||face<1||face>6)return
    resolved=true
    if(face>=5)delete shape.web
    else shape.web='spent'
    return done('1к6 · '+face+(face>=5?' · Паутина готова':' · Новая попытка в следующий ход'))
  })
}
