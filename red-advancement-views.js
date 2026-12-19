import {button,esc,icon} from './views.js'
import {roles,skills} from './red.js'
import {skillLabel} from './red-skills.js'
import {homeLanguage} from './red-lifepath.js'
import {awardIP,improve,maxIP,nextImprovement,undoAdvancement,undoProblem} from './red-advancement.js'

const action=(op,title,symbol,disabled=false)=>button('redAdvance',title,symbol,'small',op,disabled?'disabled':'')
function purchase(h,kind,key){
  const {cost,error,level}=nextImprovement(h,kind,key)
  const name=kind==='role'?roles[key][0]+' · '+roles[key][1]:skillLabel(h,key,homeLanguage(h.life))
  const op=kind==='role'&&key!==h.role?'role:'+key:kind
  if(!cost)return `<strong>${esc(name)}</strong><small>${error}</small>`
  return `<div class="redAdvanceRow">
    <div><strong>${esc(name)}</strong> · ${level-1} → ${level}
      <small>${error||'Останется '+(h.ip-cost)+' О.Р.'}</small></div>
    ${action(op,'Повысить · '+cost,'plus',!!error)}
  </div>`
}
function career(h,d){
  const choices=Object.keys(roles).filter(id=>!d.ranks[id])
  if(!choices.length)return ''
  const {cost,error}=nextImprovement(h,'career',choices[0])
  return `<div class="redCareer">
    <strong>Мультикласс · стр. 143</strong>
    <small>Новая роль станет текущей. Все прежние навыки и ранги сохранятся. Следующую роль можно взять с 4-го ранга текущей.</small>
    ${cost?`<div class="redAdvanceRow">
      <label class="field"><span>Новая роль · ранг 1</span><span class="select"><select data-red-advance="career">
        ${choices.map(id=>`<option value="${id}">${roles[id][0]}</option>`).join('')}
      </select>${icon('chevron-down',16)}</span></label>
      ${action('career','Освоить · '+cost,'plus',!!error)}
    </div>`:''}
    ${error?`<small>${error}</small>`:''}
  </div>`
}
function skillPreview(h,d,key){
  const chip=d.gear.chips[key]
  return purchase(h,'skill',key)+(chip>h.skills[key]?
    `<small>Щепка даёт уровень ${chip}. Цена зависит от изученного уровня ${h.skills[key]}.</small>`:'')
}
function history(h){
  if(!h.advancement.length)return ''
  const error=undoProblem(h)
  const rows=h.advancement.slice(-20).reverse().map(({kind,key,level,before,delta})=>{
    const title=kind==='award'?'Награда':kind==='career'?'Новая роль · '+roles[key][0]:(kind==='role'?roles[key][1]:skillLabel(h,key,homeLanguage(h.life)))+' · '+(level-1)+' → '+level
    return `<li><span>${esc(title)}</span><b>${delta>0?'+':''}${delta}</b><span>${before+delta}</span></li>`
  }).join('')
  return `<div class="redAdvanceLog">
    <strong>${h.advancement.length>20?'Последние 20 операций':'Журнал развития'}</strong>
    <small>Событие · изменение · остаток О.Р.</small>
    <ol>${rows}</ol>
    ${action('undo','Отменить последнее','rotate-ccw',!!error)}
    ${error?`<small>${error}</small>`:''}
  </div>`
}

export function advancementView(h,d,print=false){
  if(print){
    if(!h.advancement.length)return ''
    let earned=0,spent=0
    for(const {delta} of h.advancement){
      if(delta>0)earned+=delta
      else spent-=delta
    }
    return `<small>По журналу развития · получено ${earned} О.Р. · потрачено ${spent} О.Р.</small>`
  }
  const language=homeLanguage(h.life)
  const options=Object.entries(d.groups).map(([title,list])=>
    `<optgroup label="${title}">${list.map(([name,,,cost])=>{
      const label=skillLabel(h,name,language)
      const {cost:price}=nextImprovement(h,'skill',name)
      return `<option value="${esc(name)}">${esc(label)}${cost?' ×2':''} · ${price?price+' О.Р.':'предел'}</option>`
    }).join('')}</optgroup>`).join('')
  const full=h.ip>=maxIP
  return `<details class="redAdvancement">
    <summary>Развитие · ${h.ip} О.Р. ${icon('chevron-down',16)}</summary>
    <small>Очки улучшений в листе и очки развития в книге — один запас. Стр. 412–413.</small>
    <div class="redAdvanceRow">
      <label class="field"><span>Награда за сессию</span>
      <input type="number" inputmode="numeric" name="redAward" min="1" max="${maxIP-h.ip}" placeholder="10–80" ${full?'disabled':''}></label>
      ${action('award','Начислить','plus',full)}
    </div>
    <label class="field"><span>Навык</span><span class="select"><select data-red-advance="skill">
      ${options}</select>${icon('chevron-down',16)}</span></label>
    <div class="redAdvancePreview" aria-live="polite">${skillPreview(h,d,skills[0][0])}</div>
    ${Object.keys(d.ranks).map(id=>purchase(h,'role',id)).join('')}
    <small>Повышайте по одному уровню или рангу. Перед следующим повышением поиграйте на новом уровне.</small>
    ${career(h,d)}
    ${history(h)}
  </details>`
}

export function changeAdvancement(h,d,target,tools){
  const panel=target.closest('.redAdvancement')
  const skill=panel.querySelector('[data-red-advance=skill]').value
  const role=panel.querySelector('[data-red-advance=career]')?.value
  if(target.dataset.redAdvance==='skill'){
    panel.querySelector('.redAdvancePreview').innerHTML=skillPreview(h,d,skill)
    return
  }
  const op=target.dataset.value
  let error
  if(op==='award'){
    const amount=panel.querySelector('[name=redAward]')
    amount.required=true
    if(!amount.reportValidity())return
    error=awardIP(h,amount.valueAsNumber)
  }else if(op==='undo')error=undoAdvancement(h)
  else if(op==='career')error=improve(h,'career',role)
  else if(op?.startsWith('role:'))error=improve(h,'role',op.slice(5))
  else if(op==='role'||op==='skill')error=improve(h,op,op==='role'?h.role:skill)
  else return
  tools.done(error||(op==='undo'?'Операция отменена. ':'')+'Остаток · '+h.ip+' О.Р.')
  const next=document.querySelector('#editor .redAdvancement')
  next.open=true
  const select=next.querySelector('[data-red-advance=skill]')
  select.value=skill
  const careerSelect=next.querySelector('[data-red-advance=career]')
  if(role&&op!=='career'&&careerSelect)careerSelect.value=role
  next.querySelector('.redAdvancePreview').innerHTML=skillPreview(h,d,skill)
  const focus=op==='award'?next.querySelector('[name=redAward]'):next.querySelector('[data-value="'+op+'"]:enabled')
  const control=focus&&!focus.disabled?focus:select
  control.focus({preventScroll:true})
}
