import {button,esc,info} from './views.js'
import {sign,d20Test} from './rules.js'
import {is14,incapacitated} from './dnd-14.js'
import {breakInvisibility14} from './dnd-14-effects.js'
import {companion14,readShape14} from './dnd-14-shape.js'
import {damageRoll} from './dnd-dice.js'
import {grips14,sizes,side,canSwallow} from './dnd-14-prey.js'

const label=p=>p.name+' · '+sizes[p.size]
export function captureFields14(){
  return '<label class="field">Имя цели<input name="preyName" maxlength="60" required></label>'+
    '<label class="field">Размер цели<select name="preySize">'+sizes.map((size,i)=>
      '<option value="'+i+'"'+(i===2?' selected':'')+'>'+size+'</option>').join('')+'</select></label>'
}

const action=(pet,key,text,disabled=false)=>button(pet?'divine14':'shape14',text,'','small',
  (pet?'pet:':'')+'prey:'+key,disabled?'disabled':'')

export function preyControls14(h,d,paper,pet=false){
  const state=h.prey?.[side(pet)]
  if(!state)return ''
  const {id,held,swallowed,due}=state,e=grips14[id]
  const row=held.map((p,i)=>info((e.claws?'Клешня '+(i+1):'Захват')+(e.restrained?' · опутана':''),label(p))+
    (paper?'':action(pet,'release:'+id+':'+i,'Отпустить · '+p.name))).join('')
  const escape=held.length?'<small>Освобождение действием · Атлетика или Акробатика · Сл '+e.escape+'</small>'+
    (paper?'':button(pet?'divine14':'shape14','Проверить освобождение','','small',(pet?'pet:':'')+'beast:open:'+id+':'+e.index+':0')):''
  const swallow=e.acid&&held.length&&!swallowed?(canSwallow(e,state)?
    (paper?'':action(pet,'swallow:'+id,'Проглотить · '+held[0].name)):'<small>Цель слишком велика для проглатывания.</small>'):''
  const acid=swallowed?info('Проглочена',label(swallowed))+
    '<small>Цель ослеплена и опутана, в полном укрытии от внешних эффектов. В начале каждого хода зверя получает '+e.acid+' урона кислотой.</small> '+
    (pet?'<small>Если зверь погибнет, цель больше не опутана и может выбраться, потратив 5 фт. движения. Она окажется на земле ничком.</small>':'')+
    (paper?'':'<div class="row wrapRow">'+(pet?button('time14','Раунд для всех эффектов','','small',1):'')+
      action(pet,'acid:'+id,due?'Кислота · '+e.acid+' · ходов '+due:'Кислота со следующего раунда',!due)+
      action(pet,'clear:'+id,'Снять отметку')+'</div>'):''
  return row+escape+swallow+acid
}

function swallowMenu(ctx){
  const {id,a,state,pet,h,d}=ctx
  const command=pet&&d.canAct&&h.damage<d.hp&&!incapacitated(h)
  return '<form class="stack featMenu14">'+info('Проглатывание · действие',label(state.held[0]))+
    '<small>Укус '+sign(a.attack)+' с преимуществом по опутанной цели. Попадание завершает захват и проглатывает цель.</small>'+
    (command?'<label class="attune row"><input type="checkbox" name="allowed">Следопыт отсутствует или мастер разрешил отдельное действие вне обычных приказов.</label>':'')+
    '<label class="field">КЗ цели<input name="ac" type="number" step="1" min="0" max="99" required></label>'+
    '<label class="attune row"><input type="checkbox" name="dis">Помеха</label><div role="alert"></div>'+
    action(pet,'bite:'+id,'Бросить укус')+'</form>'
}

function bite(ctx,fields,error){
  const {id,h,d,pet,state,a,tools,ready}=ctx
  if(pet&&d.canAct&&h.damage<d.hp&&!incapacitated(h)&&!fields.allowed?.checked)return error('Подтвердите возможность отдельного действия зверя.')
  const ac=fields.ac?.valueAsNumber
  if(!Number.isInteger(ac)||ac<0||ac>99)return error('Укажите целый КЗ цели от 0 до 99.')
  const title='Проглатывание · '+state.held[0].name
  let used=false
  const finish=check=>{
    if(used||!ready()||!canSwallow(grips14[id],state)||!Number.isInteger(check.total)||
      check.rolls.some(n=>!Number.isInteger(n)||n<1||n>20))return
    used=true
    const hit=check.critical||!check.miss&&check.total>=ac
    if(hit){
      state.swallowed=state.held.shift()
      state.due=0
    }
    if(!pet)breakInvisibility14(h)
    tools.render?.()
    const damage=pet?button('divine14','Урон укуса','','small','pet:'+(check.critical?'critical':'damage')+':0'):
      button('damageRoll','Урон укуса','','small',0,check.critical?'data-critical':'')
    return tools.show(title,'<div class="stack">'+info('Укус против КЗ '+ac,check.total)+
      '<small>к20 · '+check.rolls.join(' / ')+' '+sign(a.attack)+(check.notes.length?' · '+esc(check.notes.join(' · ')):'')+'</small>'+
      (hit?'<b>'+(check.critical?'Критическое попадание':'Попадание')+' · цель проглочена</b>'+damage+
        (id==='giant-toad'?'<small>После урона укуса бросьте также урон ядом.</small>':''):'<b>Промах · захват сохраняется</b>')+'</div>')
  }
  const dis=!!fields.dis?.checked
  if(!pet){
    const modifier=(name,mode)=>({kind:'custom',name,mode,scope:'attack'})
    const base={...d,bonuses:[...d.bonuses,modifier('Цель опутана','adv'),...(dis?[modifier('Помеха','dis')]:[])]}
    return tools.askTest(title,{kind:'attack',key:0},(next,stats)=>finish(d20Test(stats,'attack',0,next)),base)
  }
  const bless=d.companion.shared.some(e=>e.id==='bless')
  const groups=[{count:dis?1:2,sides:20,bonus:a.attack,label:dis?'Укус':'Укус · преимущество'}]
  if(bless)groups.push({count:1,sides:4,label:'Благословение'})
  return tools.askDice(title,groups,next=>{
    if(used||!ready())return
    const rolls=Array.from({length:groups[0].count},()=>next(20)),face=Math.max(...rolls),bonus=bless?next(4):0
    if(bless&&(!Number.isInteger(bonus)||bonus<1||bonus>4))return
    return finish({rolls,total:face+a.attack+bonus,critical:face===20,miss:face===1,notes:bless?['Благословение +'+bonus]:[]})
  })
}

export function preyAction14(h,d,key,target,tools,pet=false){
  const match=/^prey:(release|clear|swallow|bite|acid):([a-z-]+)(?::([01]))?$/.exec(key)
  if(!match||!is14(h)||!d.classic)return
  const [,verb,id,index]=match,state=h.prey?.[side(pet)],e=grips14[id]
  if(state?.id!==id||!e||(verb==='release')!==(index!=null))return
  const shape=h.shape,before=JSON.stringify(state)
  const ready=()=>!target?.disabled&&target?.isConnected!==false&&h.prey?.[side(pet)]===state&&before===JSON.stringify(state)&&
    (pet?d.companion?.id===id&&h.choices.beastCompanion===id&&companion14(h,d)?.hp:
      shape===h.shape&&d.shape?.id===id&&readShape14(h,shape)?.id===id&&h.damage<d.hp&&
        (verb==='acid'||verb==='clear'||d.canAct&&!incapacitated(h)))
  if(!ready())return
  if(verb==='release'&&state.held[index]){
    const [p]=state.held.splice(Number(index),1)
    return tools.done('Захват снят · '+p.name)
  }
  if(verb==='clear'&&state.swallowed){
    delete state.swallowed
    delete state.due
    return tools.done('Отметка проглатывания снята')
  }
  if(verb==='acid'&&state.swallowed&&state.due>0){
    const roll=damageRoll(e.acid),title='Кислота · '+state.swallowed.name
    let used=false
    return tools.askDice(title,[roll],next=>{
      if(used||!ready())return
      used=true
      const faces=Array.from({length:roll.count},()=>next(roll.sides))
      if(faces.some(n=>!Number.isInteger(n)||n<1||n>roll.sides))return
      state.due--
      tools.render?.()
      return tools.show(title,info('Урон кислотой · '+faces.join(' + '),faces.reduce((s,n)=>s+n,0))+
        (state.due?action(pet,key.slice(5),'Ещё ход · осталось '+state.due):''))
    })
  }
  if(!canSwallow(e,state))return
  const a=(pet?d.companion:d).attacks[0]
  if(!a?.natural||a.blocked)return
  const ctx={id,h,d,a,state,pet,tools,ready}
  if(verb==='swallow')return tools.show('Проглатывание',swallowMenu(ctx))
  if(verb==='bite'&&target?.form?.elements)return bite(ctx,target.form.elements,text=>{target.form.querySelector('[role=alert]').textContent=text})
}
