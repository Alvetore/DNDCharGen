import {button,icon} from './views.js'
import {ranges} from './red.js'
import {askRedCheck,checkFormula} from './red-check.js'
import {courseDays} from './red-agents.js'
import {roleCheck} from './red-abilities.js'
import {therapies,recoverable,restoreHumanity,psychosis} from './red-therapy.js'

const action=(value,title,symbol='dices',disabled=false)=>button('redTherapy',title,symbol,'small',value,disabled?'disabled':'')
const controls=(...buttons)=>`<div class="redTherapyActions">${buttons.join('')}</div>`
const summary=title=>`<summary>${title}${icon('chevron-down',15)}</summary>`
const courses=Object.entries(therapies).filter(([,t])=>t.dice)
function clinic(h,nights,drug){
  if(drug){
    const cost=therapies.addiction.price+nights*100
    return button('redStreet','Клиника · '+cost+' eb','hand-coins','small','clinic:'+drug,h.money<cost?'disabled':'')
  }
  return courses.map(([key,t])=>{
    const cost=t.price+nights*100
    return action('clinic:'+key,t.name+' · '+t.dice+'к6 · '+cost+' eb','hand-coins',h.money<cost)
  }).join('')
}
export function clinicMenu(h,drug=''){
  return `<div data-red-clinic-menu="${drug}">
    <small>Длительность курса · ${courseDays(h)} дн.${h.agent.therapyRoll?' Вдохновитель · к10 ('+h.agent.therapyRoll+')':''}</small>
    <label class="redTherapyNights">Ночей в клинике · по 100 eb
      <span class="select"><select data-red-therapy="${drug?'stay':'nights'}" aria-label="Ночей в клинике">
        ${Array.from({length:courseDays(h)+1},(_,n)=>'<option>'+n+'</option>').join('')}
      </select>${icon('chevron-down',15)}</span>
    </label>
    <div class="redTherapyActions" data-red-clinic>${clinic(h,0,drug)}</div>
  </div>`
}
export function clinicNights(el,h){
  const n=Number(el.closest('[data-red-clinic-menu]').querySelector('[data-red-therapy]').value??0)
  return Number.isInteger(n)&&n>=0&&n<=courseDays(h)?n:NaN
}
function patient(h){
  return `<details>${summary('Терапия в клинике')}
    <p>Освободите время на весь курс. После успешной терапии оплатите клинику и бросьте кости.</p>
    ${clinicMenu(h)}
  </details>
  <details>${summary('Терапия уже оплачена')}
    <p>После успешной терапии у другого медтеха бросьте кости или введите сумму его броска.</p>
    ${controls(...courses.map(([key,t])=>action('paid:'+key,t.name+' · '+t.dice+'к6')))}
    ${controls('<input type="number" inputmode="numeric" min="2" max="24" placeholder="2–24" aria-label="Сумма броска терапии">',action('record','Применить сумму','check'))}
  </details>`
}
function doctor(h,d){
  if(!d.ranks.medtech)return ''
  const check=roleCheck(h,d,'medicine')
  if(!check)return '<small>Для лечения других нужен навык «Медицинские технологии». Выберите фармацевтику или эксплуатацию криосистем.</small>'
  return `<details>${summary('Медтех · лечить другого')}
    <p>Врач и пациент заняты всю неделю. В конце недели пройдите проверку «Медицинские технологии» (основа ${check.base}). Материалы расходуются и при провале.</p>
    ${controls(...Object.entries(therapies).map(([key,t])=>
      action('doctor:'+key,t.name+' · СЛ'+t.dc+' · '+t.materials+' eb','dices',h.money<t.materials)))}
    <small>Передайте результат пациенту. Самолечение невозможно.</small>
  </details>`
}
export function therapyView(h,d,print=false){
  const available=recoverable(h,d.gear),warning=psychosis(d)
  const {temp,primeTemp,loss}=h.street
  const details=[h.loss&&'Прочая ПЧ '+h.loss,loss&&'Побочные эффекты · ПЧ '+loss,
    h.therapy.restored&&'Возвращено после установки имплантов · '+h.therapy.restored+' ЧЕЛ'].filter(Boolean)
  if(print&&!warning&&!available&&!temp&&!details.length)return ''
  return `<div class="redTherapy" data-red-therapy-panel>
    <h4>Терапия и человечность</h4>
    <p>ЭМП ${d.effective.ЭМП} · ЧЕЛ ${d.humanity} · <strong>можно вернуть ${available}</strong></p>
    ${details.length?'<small>'+details.join(' · ')+'</small>':''}
    ${temp?`<small>Временная ПЧ ${temp} до конца действия Чёрного кружева. Терапия её не затрагивает.</small>`:''}
    ${primeTemp?`<small>Временная ПЧ ${primeTemp} до конца действия Прайм Тайм. Терапия её не затрагивает.</small>`:''}
    ${warning?'<p class="redAlert">'+warning+'</p>':''}
    ${print?'':`${available?patient(h):''}
      ${doctor(h,d)}
      <details>${summary('Потеря ЧЕЛ от травмы или стресса')}
        <p>По решению рефери добавьте результат к прочей потере ЧЕЛ.</p>
        ${controls(action('stress:1','Травма · 1к6'),action('stress:2','Длительный стресс · 2к6'))}
      </details>`}
  </div>`
}

function rollSix(tools,title,count,finish){
  tools.askDice(title,[{count,sides:6}],roll=>{
    const faces=Array.from({length:count},()=>roll(6))
    finish(faces.reduce((sum,n)=>sum+n,0),faces.join(' + '))
  })
}
function conduct(h,d,t,tools){
  const check=roleCheck(h,d,'medicine')
  if(!d.ranks.medtech||!check)return
  if(h.money<t.materials)return tools.done('Недостаточно денег на материалы.')
  const {base}=check,{penalty}=d
  askRedCheck(tools.askDice,{title:check.title+' · СЛ'+t.dc,base,penalty},checkResult=>{
    const {total}=checkResult
    const result=text=>{
      h.money-=t.materials
      tools.done()
      tools.show('Терапия · '+t.name,`<div class="diceResult row" role="status"><b>${total}</b>
        <div>${checkFormula(base,penalty,checkResult)}</div></div>
        <p>СЛ${t.dc} · ${text}</p><p>Прошла неделя. Материалы −${t.materials} eb.</p>`)
    }
    if(total<=t.dc)return result('Провал. Терапия не помогла.')
    if(!t.dice)return result('Успех. Снимите одну зависимость в листе пациента. В течение года проверка побочного эффекта этого вещества автоматически проваливается.')
    rollSix(tools,'Успех · восстановление ЧЕЛ пациента',t.dice,(sum,faces)=>
      result('Успех. Пациент восстанавливает до '+sum+' ЧЕЛ ('+faces+'). Учтите предел имплантов.'))
  })
}
export function changeTherapy(h,d,el,tools){
  if(el.dataset.redTherapy){
    const menu=el.closest('[data-red-clinic-menu]')
    menu.querySelector('[data-red-clinic]').innerHTML=clinic(h,clinicNights(el,h),menu.dataset.redClinicMenu)
    return
  }
  const [op,key]=el.dataset.value.split(':')
  if(op==='stress'&&['1','2'].includes(key)){
    return rollSix(tools,'Потеря человечности',+key,sum=>{
      if(h.loss+sum>ranges.loss[1])return tools.done('Превышен предел прочей потери ЧЕЛ.')
      h.loss+=sum
      tools.done('Потеря человечности · −'+sum+' ЧЕЛ')
    })
  }
  const t=Object.hasOwn(therapies,key)&&therapies[key]
  if(op==='doctor'&&t)return conduct(h,d,t,tools)
  if(!recoverable(h,d.gear))return tools.done('Сейчас нечего восстанавливать.')
  const apply=(sum,cost)=>{
    const gained=restoreHumanity(h,d.gear,sum,cost)
    tools.done(gained?'Бросок '+sum+' · ЧЕЛ +'+gained+(cost?' · −'+cost+' eb':''):'Проверьте сумму броска от 2 до 24.')
  }
  if(op==='record')return apply(el.closest('[data-red-therapy-panel]').querySelector('input').valueAsNumber,0)
  if(!t||!t.dice||!['clinic','paid'].includes(op))return
  const stay=op==='clinic'?clinicNights(el,h):0
  if(!Number.isFinite(stay))return
  const cost=op==='clinic'?t.price+100*stay:0
  if(h.money<cost)return tools.done('Недостаточно денег на терапию.')
  rollSix(tools,t.name+' терапия'+(cost?' · '+cost+' eb':''),t.dice,sum=>apply(sum,cost))
}
