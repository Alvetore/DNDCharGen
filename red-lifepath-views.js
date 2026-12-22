import {button,ib,esc,icon} from './views.js'
import {dice} from './rules.js'
import {roles} from './red.js'
import {lifeGroups,setLife,lifeAnswer,customAnswer,lifeTextLimit} from './red-lifepath.js'

function groups(h){
  const life=h.life||{}
  return lifeGroups(h.role,h.previousRoles).map(({title,role,rows})=>({
    title:role?title+' · '+roles[role][0]:title,
    rows:rows.filter(row=>row.visible(life))
  }))
}
function entry({key,label,options},value){
  return `<div class="redLifeRow">
    <label class="field"><span>${esc(label)}</span><span class="select">
      <select aria-label="${esc(label)}" data-red-life="${key}">
        <option value="">Не выбрано</option>
        ${options.map((text,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(text)}</option>`).join('')}
        ${lifeTextLimit(key)?'<option value="custom" '+(customAnswer(value)?'selected':'')+'>Свой вариант</option>':''}
      </select>${icon('chevron-down',15)}</span></label>
    ${ib('redLife','dices','Случайный ответ · '+label,key)}
    ${customAnswer(value)?`<input data-red-life-text="${key}" aria-label="${esc(label)} · свой вариант" placeholder="Свой вариант" maxlength="${lifeTextLimit(key)}" value="${esc(value.text)}">`:''}
  </div>`
}
export function lifeEditor(h){
  const sections=groups(h)
  const answered=sections.some(({rows})=>rows.some(({key})=>h.life?.[key]!==undefined))
  return `<div class="redLife">
    <div class="row wrapRow">
      ${button('redLife','Заполнить пустые','dices','primary','fill')}
      ${answered?button('redLife','Перебросить всё','dices','','reroll'):''}
    </div>
    ${answered?'<p class="redHint">Кубик меняет один ответ. «Перебросить всё» сохранит ваши варианты и заменит ответы из таблиц.</p>':''}
    ${sections.map(({title,rows})=>`<section class="redLifeGroup"><h4>${esc(title)}</h4>
      <div class="redLifeGrid">${rows.map(row=>entry(row,h.life?.[row.key])).join('')}</div>
    </section>`).join('')}
  </div>`
}
export function lifeSheet(h){
  const content=groups(h).map(({title,rows})=>{
    const lines=rows.filter(({key,options})=>lifeAnswer(options,h.life?.[key])).map(({key,label,options})=>
      `<p><b>${esc(label)}</b> · ${esc(lifeAnswer(options,h.life[key]))}</p>`).join('')
    return lines?`<section><h4>${esc(title)}</h4>${lines}</section>`:''
  }).join('')
  return content?`<div class="redLifeSummary">${content}</div>`:''
}
export function changeLife(h,el){
  const {redLife,redLifeText,value}=el.dataset
  if(redLifeText!==undefined)return setLife(h,redLifeText,{text:el.value},dice)
  return redLife===undefined?setLife(h,value,undefined,dice):setLife(h,redLife,el.value,dice)
}
