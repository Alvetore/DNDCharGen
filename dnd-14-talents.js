import {is14,incapacitated} from './dnd-14.js'
import {advance14} from './dnd-14-effects.js'
import {relentless14} from './dnd-14-maneuvers.js'
import {changeHitPoints} from './rules.js'
import {button,info} from './views.js'

const sub=(d,id)=>d.jobs.some(j=>j.sub?.id===id)
const pool=(d,key)=>d.resources.find(r=>r.key===key)
const active=(h,d)=>is14(h)&&d.canAct&&h.damage<d.hp&&!incapacitated(h)
const ready=(h,r,cost=1)=>r&&r.left>=cost&&r.max-r.left===(h.spent[r.key]||0)
const control=(key,label,disabled=false)=>button('talent14',label,'','small',key,disabled?'disabled':'')
const eyes={dark:'Тёмное зрение · 60 футов',ethereal:'Зрение на Эфирном плане · 60 футов',
  read:'Чтение любых языков',invisible:'Видеть невидимое · 10 футов в пределах прямой видимости'}

export function initiative14(h,d,total){
  const notes=[]
  if(relentless14(h,d))notes.push('Безжалостный · восстановлена одна кость превосходства')
  for(const [id,key,amount,label] of [['bard','inspire',1,'Превосходное вдохновение · +1 вдохновение'],['monk','ki',4,'Совершенство · +4 ци']]){
    if(d.counts[id]!==20)continue
    const r=pool(d,key)
    if(r&&!r.left&&h.spent[key]>=r.max){
      h.spent[key]=r.max-amount
      notes.push(label)
    }
  }
  if(d.counts.rogue>=17&&sub(d,'thief'))notes.push('Воровские рефлексы · если нет внезапности, второй ход в первом раунде на '+(total-10))
  return notes
}

// Unspent faces occupy the first r.left positions. Moving a selected face to
// the end of that prefix also lets the ordinary + button undo the last use.
export function portents14(h,d){
  const r=pool(d,'portent')
  return r&&h.portent.length>=r.max?h.portent.slice(0,r.left):[]
}
export function usePortent14(h,d,i){
  const r=pool(d,'portent')
  if(!active(h,d)||!ready(h,r)||!Number.isInteger(i)||!portents14(h,d)[i])return
  const [face]=h.portent.splice(i,1)
  h.portent.splice(r.left-1,0,face)
  h.spent.portent=r.max-r.left+1
  return face
}
export function portentButtons14(h,d){
  if(!active(h,d))return ''
  const buttons=portents14(h,d).map((face,i)=>'<button type="button" class="small" data-portent="'+i+'">к20 · '+face+'</button>')
  return buttons.length?'<div><b>Знамение</b><small>Вместо броска к20, раз за ход</small><div class="row wrapRow">'+buttons.join('')+'</div></div>':''
}

export function songDie14(d){
  const l=d.counts.bard
  return l>=17?12:l>=13?10:l>=9?8:l>=2?6:0
}

export function hitDie14(h,d,key,song,{askDice,done}){
  const r=pool(d,key),sides=song?songDie14(d):0
  const valid=()=>r?.die&&ready(h,r)&&d.canRest&&h.damage>0&&h.damage<d.hp&&!h.shape&&
    (!song||sides&&!h.spent.song&&active(h,d)&&!h.conditions.includes('deafened'))
  if(!valid())return
  const groups=[{count:1,sides:r.die,bonus:d.mods[2],label:'Кость хитов'}]
  if(song)groups.push({count:1,sides,label:'Песнь отдыха'})
  const spend=next=>{
    if(!valid())return
    const die=next(r.die),extra=song?next(sides):0
    if(!Number.isInteger(die)||die<1||die>r.die||song&&(!Number.isInteger(extra)||extra<1||extra>sides))return
    const minimum=d.feats.some(f=>f.id==='durable')?Math.max(2,2*d.mods[2]):0
    const healed=Math.min(h.damage,Math.max(minimum,die+d.mods[2])+extra)
    if(healed)changeHitPoints(h,d,healed)
    h.spent[key]=r.max-r.left+1
    if(song)h.spent.song=1
    done('Кость хитов · '+die+(song?' · Песнь отдыха +'+extra:'')+' · восстановлено '+healed)
  }
  return d.effects.hope?spend(n=>n):askDice('Короткий отдых',groups,spend)
}

export function talents14(h,d,paper){
  const buttons=[],details=[]
  const luck=pool(d,'featLucky')
  if(!paper&&luck?.left)details.push(button('lucky14','Везунчик · атака по вам','','small','open'))
  const portent=pool(d,'portent')
  if(portent){
    const faces=portents14(h,d)
    details.push(info('Знамение',!portent.left?'Потрачено':faces.length?faces.join(' · '):'Запишите к20 после долгого отдыха'))
    if(!paper&&portent.left){
      if(faces.length){
        details.push('<small>Для своего броска выберите к20 в окне броска. Для видимого существа используйте кнопку ниже до его броска. Один раз за ход.</small>')
        faces.forEach((v,i)=>buttons.push(control('other:'+i,'Другому · '+v)))
      }else buttons.push(control('record','Записать знамения · '+(portent.max-h.portent.length)+'к20'))
    }
  }
  const eye=pool(d,'thirdEye')
  if(eye){
    if(eye.left)buttons.push(control('eye','Третий глаз'))
    else if(Object.hasOwn(eyes,h.choices.thirdEye))details.push(info('Третий глаз',eyes[h.choices.thirdEye]))
  }
  const inspire=pool(d,'inspire')
  if(sub(d,'lore'))buttons.push(control('cut','Острое словцо',!inspire.left))
  if(sub(d,'valor'))details.push('<small>Боевое вдохновение · получатель может добавить кость к урону оружия или реакцией к КЗ против одной атаки.</small>')
  if(sub(d,'fiend'))buttons.push(control('blessing','Благословение тёмного · '+Math.max(1,d.counts.warlock+d.mods[5])+' врем. хитов'))
  if(sub(d,'wild')&&d.counts.sorcerer>=6)buttons.push(control('bend','Подчинение удачи',pool(d,'sorcery').left<2))
  const master=pool(d,'eldritchMaster')
  if(master)buttons.push(control('master','Таинственный мастер · 1 мин',!master.left||!h.spent.pact))
  if(!paper&&buttons.length&&active(h,d))details.push('<div class="row wrapRow">'+buttons.join('')+'</div>')
  return details.length?'<section class="talents14">'+details.join('')+'</section>':''
}

function bonuses14(h,d,kind){
  const options=[]
  const check=['test','skill','initiative'].includes(kind)
  if(check&&sub(d,'lore')&&d.counts.bard>=14)options.push(['inspire','Непревзойдённое мастерство',d.inspirationDie])
  if(check||['saveRoll','concentration','magicSave','spellSave','conditionSave'].includes(kind))options.push(['darkLuck','Удача тёмного',10])
  return options.filter(([key])=>ready(h,pool(d,key)))
}

export function bonusButtons14(h,d,kind,total){
  if(!active(h,d))return ''
  return bonuses14(h,d,kind).map(([key,label,die])=>control(['bonus',key,kind,total].join(':'),label+' · +1к'+die)).join('')
}

export function talent14(h,d,key,target,{askDice,show,done}){
  if(!active(h,d)||target?.disabled||target?.isConnected===false)return
  const [op,id,kind,base]=key.split(':')
  if(op==='record'){
    const r=pool(d,'portent'),count=r?.max-h.portent.length
    if(!ready(h,r)||count<=0)return
    return askDice('Знамение · после долгого отдыха',[{count,sides:20}],next=>{
      if(!active(h,d)||!ready(h,r)||r.max-h.portent.length!==count)return
      const faces=Array.from({length:count},()=>next(20))
      if(!faces.every(v=>Number.isInteger(v)&&v>=1&&v<=20))return
      h.portent.unshift(...faces)
      done('Знамение · '+portents14(h,d).join(' · '))
    })
  }
  if(op==='other'){
    const value=usePortent14(h,d,+id)
    if(value)done('Знамение для другого существа · к20 '+value)
    return
  }
  if(op==='eye'&&ready(h,pool(d,'thirdEye'))){
    if(!id)return show('Третий глаз','<p>Действие · до отдыха или потери дееспособности.</p><div class="stack">'+
      Object.entries(eyes).map(([k,label])=>control('eye:'+k,label)).join('')+'</div>')
    if(!Object.hasOwn(eyes,id))return
    h.choices.thirdEye=id
    h.spent.thirdEye=1
    return done(eyes[id])
  }
  if(op==='master'&&ready(h,pool(d,'eldritchMaster'))&&h.spent.pact){
    advance14(h,10)
    h.spent.eldritchMaster=1
    delete h.spent.pact
    return done('Восстановлены ячейки договора')
  }
  if(op==='blessing'&&sub(d,'fiend')){
    const n=Math.max(1,d.counts.warlock+d.mods[5])
    if(!id)return show('Благословение тёмного','<p>Вы снизили хиты врага до нуля. Новые временные хиты заменят прежние ('+h.temp+').</p>'+control('blessing:apply','Принять · '+n))
    if(id!=='apply')return
    h.temp=n
    return done('Временные хиты · '+n)
  }
  let option,sign=1,cost=1,total=Number(base)
  if(op==='bonus')option=bonuses14(h,d,kind).find(([key])=>key===id)
  if(op==='cut'&&sub(d,'lore')||op==='bend'&&sub(d,'wild')&&d.counts.sorcerer>=6){
    const cut=op==='cut'
    option=cut?['inspire','Острое словцо',d.inspirationDie]:['sorcery','Подчинение удачи',4]
    cost=cut?1:2
    if(!ready(h,pool(d,option[0]),cost))return
    if(!id)return show(option[1],'<form class="stack"><p>Реакция · видимое существо в 60 футах. '+
      (cut?'Атака, проверка или урон. Цель должна слышать вас и не иметь иммунитета к очарованию.':'Атака, проверка или спасбросок другого существа. Стоимость · 2 очка чародейства.')+
      '</p><label class="field">Результат до изменения<input type="number" name="total" min="-999" max="9999" required></label>'+
      control(op+':minus','Вычесть 1к'+option[2])+(cut?'':control(op+':plus','Прибавить 1к4'))+'</form>')
    if(id!=='minus'&&(cut||id!=='plus'))return
    sign=id==='minus'?-1:1
    const input=target?.form?.elements.total
    if(!input?.reportValidity())return
    total=input.valueAsNumber
  }
  if(!option||!Number.isInteger(total)||total< -999||total>9999)return
  const [resource,label,sides]=option,r=pool(d,resource)
  return askDice(label,[{count:1,sides}],next=>{
    if(!active(h,d)||!ready(h,r,cost)||target?.isConnected===false)return
    const face=next(sides)
    if(!Number.isInteger(face)||face<1||face>sides)return
    h.spent[resource]=r.max-r.left+cost
    done()
    show(label,'<div class="diceResult row" role="status"><b>'+(total+sign*face)+'</b><div>'+total+(sign<0?' − ':' + ')+face+'</div></div>')
  })
}
