import {button,ib,esc,school14} from './views.js'
import {incapacitated} from './dnd-14.js'
import {wizardLevel14} from './dnd-14-tradition.js'
import {advance14,timeLeft14} from './dnd-14-effects.js'
import {materials14,alchemyRounds14,readAlchemy14} from './dnd-14-alchemy.js'

const title='Малая алхимия'
const available=(h,d)=>d.classic&&wizardLevel14(h,'transmutation')&&d.jobs.some(j=>j.sub?.id==='transmutation')
const ready=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)&&!h.rage

export function alchemyControls14(h,d,paper){
  if(paper||!available(h,d))return ''
  return '<div class="row wrapRow">'+button('alchemy14',title,'','small','open',ready(h,d)?'':'disabled')+'</div>'
}

export function alchemyTimer14(row,paper){
  const {object,from,to,volume,left,checks}=row
  return `<div class="list14 magicRow14">${school14('Преобразование')}<div>
    <strong>${title} · ${esc(object)}</strong>
    <small>${esc(from)} → ${esc(to)} · ${volume.toLocaleString('ru-RU',{maximumSignificantDigits:15})} фт³</small>
    <small>Концентрация · ${timeLeft14(left)}. Затем вернётся исходный материал.</small>
    ${!paper&&checks.length?button('focusCheck','Спасбросок · Сл '+checks[0],'dices','small'):''}</div>
    ${paper?'':ib('endFocus','x','Вернуть исходный материал',row.id)}</div>`
}

function material(name,label,initial){
  return `<label class="field">${label}<select name="${name}">
    ${materials14.map(m=>'<option'+(m===initial?' selected':'')+'>'+m+'</option>').join('')}</select></label>`
}

function menu(h){
  return `<form class="stack featMenu14">
    <label class="field">Предмет<input name="itemName" maxlength="60" placeholder="Например, дверной засов"></label>
    ${material('from','Исходный материал','Железо')}
    ${material('to','Новый материал','Дерево')}
    <label class="field">Объём в кубических футах<input name="volume" type="number" min="0" step="any" value="1" inputmode="decimal"></label>
    <small>Каждый начатый кубический фут требует 10 минут работы. Время пройдёт и для других эффектов. Затем предмет сохранит новый материал до часа, пока вы концентрируетесь.</small>
    <label class="attune row"><input type="checkbox" name="single">Один немагический предмет целиком из выбранного материала. Драгоценные камни исключены.</label>
    ${h.focus?'<label class="attune row"><input type="checkbox" name="replace">Завершить прежнюю концентрацию</label>':''}
    <div role="alert"></div>${button('alchemy14','Преобразовать предмет','','primary','apply')}</form>`
}

const completed=new WeakSet()
export function alchemyAction14(h,d,key,target,{show,done}){
  if(!available(h,d)||!ready(h,d)||target?.disabled||target?.isConnected===false)return
  if(key==='open')return show(title,menu(h))
  const form=target?.form,f=form?.elements
  if(key!=='apply'||!f||completed.has(form))return
  const warn=message=>{form.querySelector('[role=alert]').textContent=message}
  if(!f.single?.checked)return warn('Подтвердите свойства предмета.')
  if(h.focus&&!f.replace?.checked)return warn('Подтвердите завершение прежней концентрации.')
  const focus=readAlchemy14(h,{id:'minor-alchemy',object:f.itemName?.value,from:f.from?.value,to:f.to?.value,
    volume:f.volume?.valueAsNumber,left:600})
  if(!focus)return warn('Введите название, выберите два разных материала и укажите объём больше нуля.')
  completed.add(form)
  const rounds=alchemyRounds14(focus.volume)
  advance14(h,rounds)
  h.focus=focus
  return done('Время работы · '+timeLeft14(rounds)+' · '+focus.from+' → '+focus.to)
}
