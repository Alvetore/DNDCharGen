import {incapacitated} from './dnd-14.js'
import {wizardLevel14} from './dnd-14-tradition.js'
import {timeLeft14 as time} from './dnd-14-effects.js'
import {activeIllusion14,illusionFocus14,illusionSpell14,malleable14,materials14,minorModes14,syncIllusion14} from './dnd-14-illusion.js'
import {button,esc,icon,info} from './views.js'

const go=(value,label)=>button('illusion14',label,'','small',value)
const level=(h,d)=>d.classic&&wizardLevel14(h,'illusion')
const ready=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)
const blind=(h,d)=>h.conditions.includes('blinded')||d.conditions.has('blinded')
const reaction=d=>d.resources.find(r=>r.key==='illusorySelf')
const self='Собственная иллюзорность'
const labels={self,minor:'Улучшенная малая иллюзия',change:'Пластичные иллюзии',real:'Иллюзорная реальность',
  material:'Материал предмета',end:'Окончание иллюзии'}
const harm='Предмет не может наносить урон или непосредственно причинять вред.'
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
const select=(name,label,values)=>'<label class="field">'+label+'<span class="select"><select name="'+name+'">'+
  Object.entries(values).map(([v,s])=>'<option value="'+v+'">'+s+'</option>').join('')+'</select>'+icon('chevron-down',15)+'</span></label>'
const input=(label,max)=>'<label class="field">'+label+'<input name="detail" maxlength="'+max+'" autocomplete="off"></label>'

function allowed(h,d,op,row){
  const wizard=level(h,d)
  if(!wizard)return false
  if(op==='self'){
    const r=reaction(d)
    return wizard>=10&&ready(h,d)&&r?.left>0&&r.left===r.max-(h.spent.illusorySelf||0)
  }
  if(!row||!activeIllusion14(h,row))return false
  if(op==='end')return true
  if(op==='minor')return row.id==='minor-illusion'&&!row.mode&&!row.change
  if(op==='material')return row.id==='creation'&&!row.material
  if(!ready(h,d))return false
  if(op==='change')return wizard>=6&&malleable14(row)&&!blind(h,d)&&row.mode!=='sound'
  if(op==='real')return wizard>=14&&row.level>0&&!row.object
  return false
}

function display(h,d,row,paper){
  const spell=illusionSpell14(row)
  const active=activeIllusion14(h,row)
  const label=spell.name+' №'+row.key+(row.level?' · '+row.level+' круг':'')
  const notes=[active?time(row.left):'заклинание завершено',active&&illusionFocus14(row)&&'концентрация',
    row.mode&&minorModes14[row.mode],row.material&&materials14[row.material][0]]
  const buttons=paper?'':['minor','material','change','real','end'].filter(op=>allowed(h,d,op,row))
    .map(op=>go(op+':'+row.key,op==='end'?(illusionFocus14(row)?'Прервать концентрацию':'Отметить окончание'):labels[op])).join('')
  return '<div class="stack">'+info(label,notes.filter(Boolean).join(' · '))+
    (active&&row.id==='creation'&&!row.material?'<small>Укажите материал. Пока показан максимальный срок.</small>':'')+
    (active&&row.change?info('Изменение',row.change):'')+
    (row.object?info('Реальный предмет',row.object.name+' · '+(row.object.left?time(row.object.left):'время истекло')):'')+
    (row.object?.left?'<small>'+harm+'</small>':'')+
    (buttons?'<div class="row wrapRow">'+buttons+'</div>':'')+'</div>'
}

export function illusionMenu14(h,d,src,s,used){
  const row=h.illusion?.casts.at(-1)
  if(!level(h,d)||row?.id!==s.id||row.level!==used||!activeIllusion14(h,row))return ''
  return (s.id==='minor-illusion'?'<small>Вы можете создать звук и образ одновременно одним заклинанием.</small>':'')+
    display(h,d,row,false)
}

export function illusionControls14(h,d,paper){
  const wizard=level(h,d)
  if(!wizard)return ''
  const rows=(h.illusion?.casts||[]).map(row=>display(h,d,row,paper)).join('')
  const r=reaction(d)
  const power=wizard>=10&&r?info(self,r.left+' / '+r.max+' · до короткого или долгого отдыха')+
    (!paper&&allowed(h,d,'self')?go('self','Подставить двойника · реакция'):''):''
  if(!rows&&!power&&paper)return ''
  return '<section class="stack"><h3>Школа Иллюзии</h3>'+power+rows+
    (!rows&&!paper?'<small>«Малая иллюзия» может создать звук и образ вместе. Действующие иллюзии появятся здесь после применения.</small>':'')+'</section>'
}

function menu(key,op,row){
  let html=row?info(illusionSpell14(row).name+' №'+row.key,time(row.left))+'<small>'+esc(illusionSpell14(row).brief)+'</small>':''
  if(op==='self')html+='<p>Двойник принимает атаку и исчезает. Атака автоматически промахивается по вам.</p>'+
    check('trigger','Существо совершает по мне бросок атаки, и мне доступна реакция.')
  if(op==='minor')html+='<small>Улучшенная малая иллюзия позволяет совместить оба эффекта.</small>'+select('mode','Эффект заговора',minorModes14)
  if(op==='material')html+='<small>Если материалов несколько, выберите тот, который исчезает быстрее.</small>'+
    select('material','Материал',Object.fromEntries(Object.entries(materials14).map(([k,[name,n]])=>[k,name+' · '+time(n)])))
  if(op==='change')html+=input('Что меняется в иллюзии',240)+
    check('visible','Я вижу эту иллюзию.')+check('legal','Изменение не выходит за пределы исходного заклинания.')
  if(op==='real')html+='<p>Один предмет из этой иллюзии станет реальным на минуту. '+harm+'</p>'+
    input('Предмет',120)+check('object','Предмет является частью иллюзии, он неодушевлённый и немагический.')+
    check('turn','Сейчас мой ход, и мне доступно бонусное действие.')
  if(op==='end')html+='<small>'+(illusionFocus14(row)?'Прекратить концентрацию на этом заклинании?':
    'Отметьте окончание, если иллюзия рассеяна или прекратилась по правилам заклинания.')+'</small>'
  const submit={self:'Использовать реакцию',minor:'Записать эффект',material:'Уточнить срок',
    change:'Изменить действием',real:'Сделать реальным бонусным действием',end:'Подтвердить окончание'}
  return '<form class="stack" data-illusion14="'+key+'">'+html+'<div role="alert"></div>'+
    go(key+':apply',submit[op])+button('close','Отмена','','small')+'</form>'
}

const resolved=new WeakSet()
export function illusionAction14(h,d,key,target,{show,done}){
  if(!target||target.disabled||target.isConnected===false||typeof key!=='string')return
  const match=/^(self|(?:minor|material|change|real|end):[1-9]\d*)(:apply)?$/.exec(key)
  if(!match)return
  const [,action,confirm]=match,[op,id]=action.split(':')
  const row=h.illusion?.casts.find(r=>r.key===+id)
  if(!allowed(h,d,op,row))return
  if(!confirm)return show(labels[op],menu(action,op,row))
  const form=target.form,f=form?.elements
  if(!f||form.dataset?.illusion14!==action||resolved.has(form)||form.closest?.('dialog')?.open===false)return
  const error=text=>{form.querySelector('[role=alert]').textContent=text}
  const detail=f.detail?.value?.trim()
  let message
  if(op==='self'){
    if(!f.trigger?.checked)return error('Подтвердите бросок атаки по вам и доступность реакции.')
    h.spent.illusorySelf=(h.spent.illusorySelf||0)+1
    message='Автоматический промах · двойник уничтожен'
  }else if(op==='minor'){
    if(!Object.hasOwn(minorModes14,f.mode?.value))return error('Выберите эффект заговора.')
    row.mode=f.mode.value
    message=minorModes14[row.mode]
  }else if(op==='material'){
    if(!Object.hasOwn(materials14,f.material?.value))return error('Выберите материал.')
    row.material=f.material.value
    row.left=Math.max(0,materials14[row.material][1]-(14400-row.left))
    message=row.left?'Осталось · '+time(row.left):'Время действия истекло'
  }else if(op==='change'){
    if(!f.visible?.checked||!f.legal?.checked)return error('Подтвердите видимость иллюзии и допустимость изменения.')
    if(!detail||detail.length>240)return error('Опишите изменение в пределах 240 знаков.')
    row.change=detail
    message='Иллюзия изменена'
  }else if(op==='real'){
    if(!f.object?.checked||!f.turn?.checked)return error('Подтвердите условия выбора предмета и бонусного действия.')
    if(!detail||detail.length>120)return error('Назовите предмет в пределах 120 знаков.')
    row.object={name:detail,left:10}
    message='Предмет стал реальным на минуту'
  }else{
    if(illusionFocus14(row))h.focus=null
    row.left=0
    message='Иллюзия завершена'
  }
  resolved.add(form)
  syncIllusion14(h,d)
  return done(message)
}
