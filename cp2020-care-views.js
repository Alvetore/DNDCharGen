import {button,esc,icon,option} from './views.js'
import {calculateCP} from './cp2020.js'
import {careKinds,carePlan,careProfile,careRate,healingBonus,recover,resolveCare,speedCourse,stable,untreatedDay,deathStage,resuscitate,traumaArrival} from './cp2020-care.js'
import {medicalPrices} from './cp2020-medical-bill.js'
import {speedheal} from './cp2020-drug-effects.js'
import {stockOptions,effectText} from './cp2020-drug-views.js'
import {conditionList} from './cp2020-condition-views.js'
import {permanentDamage} from './cp2020-conditions.js'

const labels={stabilize:'Стабилизация',firstAid:'Первая помощь',medicalTech:'Медицинский техник'}
const die=[{sides:10,count:1}]
const rateText=rate=>String(rate).replace('.',',')+' в день'
const checkbox=(key,label)=>`<label class="euCheck"><input data-care-${key} type="checkbox"><span>${label}</span></label>`

export function careSummary(h){
  if(!h.wounds)return ''
  if(h.wounds===permanentDamage(h))return 'Остался постоянный урон · нужен Медицинский техник, СЛ 25'
  const care=h.care
  if(!care)return careKinds(h)[0]==='stabilize'?'Нужна стабилизация':'Лечение ещё не начато'
  if(care.kind==='stabilize')return 'Состояние стабилизировано · требуется лечение'
  const {rate,nano}=careProfile(care,h.inventory)
  return [stable(h)&&'Состояние стабилизировано',labels[care.kind],care.speed&&'Спидхил',nano,
    rateText(rate),care.half&&'Накоплено 0,5'].filter(Boolean).join(' · ')
}

function checkFields(h,kinds,luck){
  if(!kinds.length)return ''
  const stock=stockOptions(h,speedheal)
  const implant=careProfile({kind:'medicalTech'},h.inventory).nano
  return `<label class="field"><span>Вид помощи</span>
      <select data-care-kind ${kinds.length===1?'disabled':''}>${kinds.map(k=>option(k,labels[k],kinds[0])).join('')}</select>
    </label>
    ${checkbox('self','Помочь себе с разрешения Рефери')}
    <label class="field"><span>ТЕХ + навык помощника</span>
      <input data-care-base type="number" inputmode="numeric" min="1" max="99" placeholder="Без кости и бонусов">
    </label>
    <label class="field"><span>Потратить Удачу</span>
      <select data-care-luck>${Array.from({length:luck+1},(_,n)=>option(n,n+' из '+luck,0)).join('')}</select>
    </label>
    <div data-care-support>
      <small>Стабилизировать может другой персонаж даже без медицинского навыка.</small>
      ${checkbox('hospital','Больница с хирургией +5')}
      ${checkbox('ambulance','Транспорт Trauma Team +3')}
      ${checkbox('cryo','Криокамера +3')}
    </div>
    <div data-care-boost>
      <small>Медтехник заменит первую помощь. Для оплаты откройте «Медицинский счёт».</small>
      ${checkbox('speed','Спидхил · '+medicalPrices.speed.toLocaleString('ru-RU')+' eb')}
      <div data-care-course hidden>
        <small>При успехе понадобятся ещё две кости. Штраф к РЕФ останется на неделю.</small>
        ${stock?`<label class="field"><span>Источник Спидхила</span><select data-care-stock>
          ${option('','От медтехника · без списания','')}${stock}</select></label>`:''}
      </div>
      ${checkbox('nano','Нанотехнология · '+medicalPrices.nano.toLocaleString('ru-RU')+' eb')}
      ${implant?'<small>'+implant+' уже дают +1 в день. Курс не удвоит этот бонус.</small>':''}
    </div>
    <div role="status" data-care-preview></div>
    <button type="button" class="primary" data-care-check disabled>${icon('dices')} Бросить 1к10</button>`
}

function recoveryFields(h){
  if(!careRate(h.care))return ''
  const bonus=healingBonus(h)
  return `<label class="field"><span>Полных дней восстановления</span>
      <input data-care-days type="number" min="1" max="80" inputmode="numeric" value="1">
    </label>
    ${bonus?checkbox('accelerate','Учесть свой препарат в первый день · ещё +'+bonus)+
      '<small>Согласуйте неполные сутки с Рефери. При лечении Спидхилом учитывается разница бонусов.</small>':''}
    <div role="status" data-care-progress></div>
    <button type="button" class="primary" data-care-rest>Применить</button>`
}

function drugProgress(changes){
  if(!changes.drugs)return ''
  const effects=changes.drugs.active.map(e=>esc(effectText(e)))
  return '<div>Временные эффекты после отдыха · '+(effects.join(', ')||'нет')+'</div>'+conditionList(changes.drugs.conditions)
}

function progress(h,{days,rate,healed,bonus,changes}){
  return `<div class="cpTotal"><strong>Урон · ${h.wounds} → ${changes.wounds}</strong>
    <div>Дней · ${days} · ${rateText(rate)}${bonus?' · в первый день ещё +'+bonus:''} · снято ${healed}</div>
    ${changes.care?.half?'<div>К следующему дню накоплено 0,5.</div>':''}${drugProgress(changes)}</div>`
}

function rollReport(result,face,extra){
  const {kind,base,bonus,luck,difficulty,total,success,fumble}=result
  const formula=[base,bonus&&'условия '+bonus,luck&&'Удача '+luck,'1к10 ('+face+')',face===10&&'1к10 ('+extra+')'].filter(Boolean).join(' + ')
  const retry=kind==='stabilize'?'Продолжайте спасброски против смерти каждый ход.':'Повторить попытку лечения можно на следующий день.'
  return `<div class="cpTotal"><strong>${labels[kind]} · ${success?'успех':'неудача'}</strong>
    <div>${formula} = ${total} · СЛ ${difficulty}</div>
    ${fumble?'<div class="cpAlert">Сбой · 1к10 ('+fumble+'). Последствия для пациента уточните у Рефери.</div>'+
      button('read','Таблица сбоев','book-open','plain small','cp2020/rule/fumble'):''}</div>
    ${success?'':'<div>'+retry+'</div>'}`
}

function receipt(h,changes,report,tools,title='Лечение'){
  const {modal,show,render}=tools
  const before=Object.fromEntries(Object.keys(changes).map(key=>[key,h[key]]))
  Object.assign(h,changes)
  render()
  show(title,`<div class="cpCare cpHit cpFields">
    ${report}
    <b>${esc(careSummary(h)||'Все ранения вылечены')}</b>
    <div class="modalFoot row wrapRow">${button('close','Готово','','primary')}
      ${h.wounds>permanentDamage(h)?'<button type="button" data-care-again>К лечению</button>':''}
      <button type="button" data-care-undo>Отменить</button>
    </div></div>`)
  const root=modal.querySelector('.cpCare')
  modal.addEventListener('close',()=>root.remove(),{once:true})
  if(h.wounds>permanentDamage(h))root.querySelector('[data-care-again]').onclick=()=>careDialog(h,tools)
  root.querySelector('[data-care-undo]').onclick=()=>{
    if(!modal.open||!root.isConnected)return
    if(Object.keys(changes).some(key=>h[key]!==changes[key]))return tools.toast('Состояние изменилось. Отмена недоступна.')
    Object.assign(h,before)
    render()
    modal.close()
  }
}

function dayWithoutCare(h,tools){
  const {show,modal,askDice}=tools
  const {deathTarget}=calculateCP(h)
  function preview(face){
    const {target,damage,changes,overflow}=untreatedDay(h,face)
    const next=calculateCP({...h,...changes})
    const check=target===null?'':'<div>Спасбросок · 1к10 ('+face+') '+(damage?'&gt; ':'≤ ')+target+' · '+(damage?'неудача':'успех')+'</div>'
    const changed=damage||changes.drugs
    const report=`<div class="cpTotal"><strong>Урон · ${h.wounds} → ${changes.wounds??h.wounds} / 40</strong>
      ${check}<div>${next.wound} · ${damage?'ещё 2 урона без брони и МТЕЛ':'без ухудшения'}</div></div>
      ${drugProgress(changes)}
      ${overflow?'<div class="cpAlert">За пределами шкалы ещё '+overflow+' урона. Согласуйте исход с Рефери.</div>':''}
      ${next.death===null?'':'<div class="cpAlert">Нужна стабилизация. Спасбросок против смерти каждый раунд ≤ '+next.death+'.</div>'}`
    show('День без лечения',`<div class="cpCare cpHit cpFields">${report}
      <div class="modalFoot row wrapRow">
        ${changed?'<button type="button" class="primary" data-care-apply>'+(damage?'Применить урон':'Учесть день')+'</button>':''}
        <button type="button" data-care-again>К лечению</button>
        ${button('close','Закрыть','','plain')}
      </div></div>`)
    const root=modal.querySelector('.cpCare')
    root.querySelector('[data-care-again]').onclick=()=>careDialog(h,tools)
    if(!changed)return
    const {wounds,care,drugs}=h
    root.querySelector('[data-care-apply]').onclick=()=>{
      if(!root.isConnected||!modal.open)return
      if(wounds!==h.wounds||care!==h.care||drugs!==h.drugs)return tools.toast('Состояние изменилось. Проверьте расчёт заново.')
      receipt(h,changes,report,tools,'День без лечения')
    }
  }
  if(deathTarget===null)return preview()
  askDice('День без лечения · спасбросок ≤ '+deathTarget,die,roll=>preview(roll(10)))
}

export function careDialog(h,tools){
  const {modal,show,askDice,toast}=tools
  if(!h.wounds)return toast('У героя нет ранений.')
  if(h.wounds===permanentDamage(h))return toast(careSummary(h))
  const kinds=careKinds(h),d=calculateCP(h)
  show('Лечение',`<div class="cpCare cpHit cpFields">
    <div class="between wrapRow"><b>${d.wound} · урон ${h.wounds}</b>
      ${button('read','Правила','book-open','plain small','cp2020/rule/care')}</div>
    <div>${esc(careSummary(h))}</div>
    ${recoveryFields(h)}
    ${checkFields(h,kinds,d.luck)}
    ${!careRate(h.care)&&d.death===null?`<button type="button" data-care-untreated>День без лечения</button>
      <small>${d.deathTarget===null?'Урон увеличится на 2.':'Ежедневный спасбросок ≤ '+d.deathTarget+'. При провале ещё 2 урона и новая стабилизация.'} Перед записью проверьте итог.</small>`:''}
    <div class="modalFoot row wrapRow">${button('close','Закрыть','','plain')}</div>
  </div>`)
  const root=modal.querySelector('.cpCare')
  modal.addEventListener('close',()=>root.remove(),{once:true})
  const get=key=>root.querySelector('[data-care-'+key+']')
  if(get('untreated'))get('untreated').onclick=()=>dayWithoutCare(h,tools)
  const days=get('days')
  if(days){
    const rest=get('rest'),preview=get('progress'),accelerate=get('accelerate')
    const plan=()=>recover(h,days.valueAsNumber,accelerate?.checked)
    const update=()=>{
      rest.disabled=true
      try{
        preview.innerHTML=progress(h,plan())
        rest.disabled=false
      }catch(error){preview.textContent=error.message}
    }
    days.oninput=update
    if(accelerate)accelerate.onchange=update
    rest.onclick=()=>{
      const next=plan()
      receipt(h,next.changes,progress(h,next),tools)
    }
    update()
  }
  if(!kinds.length)return
  const kind=get('kind'),check=get('check'),preview=get('preview')
  const self=get('self'),base=get('base'),luck=get('luck')
  function options(){
    if(kind.value==='firstAid'&&self.checked)return {kind:kind.value,self:true,luck:Number(luck.value)}
    const result={kind:kind.value,base:base.valueAsNumber}
    if(kind.value==='stabilize')for(const key of ['hospital','ambulance','cryo'])result[key]=get(key).checked
    if(kind.value==='medicalTech')for(const key of ['speed','nano'])result[key]=get(key).checked
    if(result.speed)result.stock=get('stock')?.value?Number(get('stock').value):null
    return result
  }
  function update(){
    const own=kind.value==='firstAid'&&self.checked
    self.parentElement.hidden=kind.value!=='firstAid'
    base.parentElement.hidden=own
    luck.parentElement.hidden=!own
    get('support').hidden=kind.value!=='stabilize'
    get('boost').hidden=kind.value!=='medicalTech'
    get('course').hidden=kind.value!=='medicalTech'||!get('speed').checked
    check.disabled=true
    try{
      const plan=carePlan(h,options())
      const {nano}=careProfile(plan.treatment,h.inventory)
      const text=plan.rate?'При успехе · '+rateText(plan.rate)+(nano?' · '+nano:''):'Для начала лечения потребуется ещё одна проверка.'
      preview.innerHTML=`<div class="cpTotal"><strong>1к10 + ${plan.base+plan.luck+plan.bonus} · СЛ ${plan.difficulty}</strong>
        <div>${text}</div></div>`
      check.disabled=false
    }catch(error){preview.textContent=error.message}
  }
  root.oninput=event=>{if(event.target!==days)update()}
  check.onclick=()=>{
    const choices=options()
    const plan=carePlan(h,choices)
    askDice(labels[plan.kind]+' · СЛ '+plan.difficulty,die,(roll,manual)=>{
      const face=roll(10)
      const finish=extra=>{
        if(!root.isConnected||!modal.open)return
        const result=resolveCare(h,choices,face,extra)
        const report=rollReport(result,face,extra)
        if(!result.changes.care?.speed)return receipt(h,result.changes,report,tools)
        const index=choices.stock
        const apply=next=>{
          if(!root.isConnected||!modal.open)return
          try{
            const duration=next(6),risk=next(6)
            const dose=speedCourse(h,result,index,duration,risk)
            const text='<div>'+esc(effectText(dose.entry))+'</div><small>1к6 ('+duration+') + 1 ч · штраф 1к6 ('+risk+') / 3'+
              (index===null?'':' · списано из запаса, не включайте в счёт')+'</small>'
            receipt(h,dose.changes,report+text,tools)
          }catch(error){toast(error.message)}
        }
        if(!manual)return apply(roll)
        askDice('Спидхил · длительность и штраф к РЕФ',result.speedDice,apply)
      }
      if(face!==1&&face!==10)return finish()
      if(!manual)return finish(roll(10))
      askDice(face===1?'Сбой · последствия':'Критический успех',die,next=>finish(next(10)))
    })
  }
  update()
}

export function traumaDialog(h,tools){
  const {show,modal,askDice,toast}=tools
  const canStabilize=()=>careKinds(h).includes('stabilize')
  show('Trauma Team',`<div class="cpTrauma cpShot cpFields">
    <div class="between wrapRow"><b>Прибытие AV-4</b>
      ${button('read','Правила','book-open','plain small','cp2020/rule/trauma')}</div>
    <button type="button" data-trauma="call">${icon('dices')} Вызов · 1к6 + 1 мин</button>
    <div role="status" data-trauma="arrival"></div>
    <button type="button" data-trauma="same" hidden>Подставить время от вызова</button>
    <b>Реанимация</b>
    <small>Отсчёт начинается с клинической смерти. Вызов мог поступить раньше или позже.</small>
    <label class="field"><span>Прошло раундов с клинической смерти</span>
      <input type="number" inputmode="numeric" min="0" step="1" placeholder="Например, 18" data-trauma="rounds"></label>
    <div role="status" data-trauma="stage"></div>
    <button type="button" class="primary" data-trauma="roll" disabled>${icon('dices')} Реанимация · 1к10</button>
    <div role="status" data-trauma="result"></div>
    <button type="button" class="primary" data-trauma="apply" hidden>Записать стабилизацию</button>
    <small>В «Медицинском счёте» укажите всё время от вызова до доставки в больницу. Тариф · ${medicalPrices.minutes} eb/мин.</small>
    <div class="modalFoot row">${button('cpMedicalBill','Медицинский счёт','hand-coins')+button('close','Закрыть','','plain')}</div>
  </div>`)
  const root=modal.querySelector('.cpTrauma')
  const get=key=>root.querySelector('[data-trauma="'+key+'"]')
  const rounds=get('rounds'),stage=get('stage'),result=get('result'),apply=get('apply')
  let pending=null
  function update(){
    pending=null
    apply.hidden=get('roll').disabled=true
    result.replaceChildren()
    stage.replaceChildren()
    if(!rounds.value&&!rounds.validity.badInput)return
    try{
      const {minutes,level,possible}=deathStage(rounds.valueAsNumber)
      stage.innerHTML=`<div class="cpTotal"><strong>Степень смерти · ${level}</strong>
        <div>Полных минут · ${minutes} · 6 раундов за минуту</div>
        <div>${possible?'Для успеха нужно больше '+level+'.':'Реанимация невозможна. Лист не изменён.'}</div></div>`
      get('roll').disabled=!possible
    }catch(error){stage.textContent=error.message}
  }
  rounds.oninput=update
  get('call').onclick=()=>askDice('Прибытие AV-4',[{count:1,sides:6,bonus:1}],roll=>{
    const face=roll(6),arrival=traumaArrival(face)
    get('arrival').textContent='1к6 ('+face+') + 1 = '+arrival.minutes+' мин · '+arrival.rounds+' раундов'
    update()
    get('same').hidden=false
    get('same').onclick=()=>{
      rounds.value=arrival.rounds
      update()
      rounds.focus()
    }
  })
  get('roll').onclick=()=>{
    const value=rounds.valueAsNumber
    askDice('Реанимация · выше '+deathStage(value).level,die,roll=>{
      if(!root.isConnected||!modal.open||rounds.valueAsNumber!==value)return
      const face=roll(10)
      const {level,success,changes}=resuscitate(h,value,face)
      pending=changes.care?{value,changes,wounds:h.wounds}:null
      const effect=pending?'Можно стабилизировать героя. Урон сохранится.':'Лист не изменён.'
      result.innerHTML=`<div class="cpTotal"><strong>${success?'Реанимация успешна':'Реанимация не удалась'}</strong>
        <div>1к10 (${face}) · степень смерти ${level}</div><div>${effect}</div></div>`
      apply.hidden=!pending
      get('roll').disabled=true
      const focus=pending?apply:result
      focus.scrollIntoView({block:'nearest'})
    })
  }
  apply.onclick=()=>{
    if(!pending||!root.isConnected||!modal.open)return
    if(rounds.valueAsNumber!==pending.value||h.wounds!==pending.wounds||!canStabilize())
      return toast('Состояние изменилось. Проверьте расчёт заново.')
    receipt(h,pending.changes,'Реанимация успешна · урон '+h.wounds,tools,'Trauma Team')
  }
}
