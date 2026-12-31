import {button,esc,icon,option} from './views.js'
import {askCPCheck} from './cp2020-check-views.js'
import {fumbleHint} from './cp2020-fumbles.js'
import {drugStock} from './cp2020-market.js'
import {formulaRows,pharmacyEffects,pharmacySideEffects,pharmacyDurations,pharmacyPlan} from './cp2020-formula.js'
import {pharmacySkill,pharmacyCheck,pharmacyOrder} from './cp2020-pharmacy.js'

const choices=(key,label,rows,attr,formula)=>`<details data-pharmacy="${key}" ${!formula&&key==='effects'?'open':''}>
  <summary><span>${label} · <b data-pharmacy="${key}Count">0</b></span>${icon('chevron-down')}</summary>
  ${rows.map(({id,name,points})=>`<label class="euCheck"><input type="checkbox" data-${attr}="${id}" ${formula?.[key].includes(id)?'checked':''}>
    <span>${name}</span><b>${points>0?'+'+points:'−'+Math.abs(points)}</b></label>`).join('')}</details>`

function totals({main,penalty,base,duration,difficulty,price},strength){
  const formula=main+' + '+strength+(penalty?' − '+Math.abs(penalty):'')
  const floor=main+strength+penalty<2?' · минимум 2':''
  return `<div class="cpTotal"><strong>СЛ ${difficulty} · ${price.toLocaleString('ru-RU')} eb</strong>
    <div>Основа · ${formula} = ${main+strength+penalty}${floor}</div>
    <div>Сложность · ${base} × ${duration.multiplier} = ${difficulty}</div>
    <div>Цена · ${difficulty} × 25 eb</div></div>`
}

const sources={craft:'Изготовить',buy:'Купить',referee:'От Рефери'}
function receipt(h,changes,{modal,show,render,toast}){
  const before={inventory:h.inventory,money:h.money}
  const row=changes.inventory.at(-1),index=changes.inventory.length-1
  Object.assign(h,changes)
  render()
  show('Партия в инвентаре',`<div class="cpPharmacy cpShot cpFields">
    <div class="cpTotal"><strong>${esc(row.formula.name)} · доз ${row.qty}</strong>
      <div>${row.paid?'Оплачено '+row.paid+' eb · остаток '+h.money+' eb':'Без оплаты'}</div></div>
    <small>Нажмите на название в инвентаре, чтобы открыть формулу и добавить новую партию.</small>
    <div class="modalFoot row wrapRow">${button('cpDrugs','Применить','','primary',index)}
      <button type="button" data-pharmacy="undo">Отменить запись</button>${button('close','Готово','','plain')}</div>
  </div>`)
  const undo=modal.querySelector('[data-pharmacy="undo"]')
  undo.onclick=()=>{
    if(!undo.isConnected||!modal.open)return
    if(h.inventory!==changes.inventory||h.money!==changes.money||h.inventory.at(-1)!==row||row.spent)
      return toast('Данные изменились. Отмена недоступна.')
    Object.assign(h,before)
    render()
    modal.close()
  }
}

export function pharmacyDialog(h,tools,initial=null){
  const {modal,show,askDice,toast}=tools
  const skill=pharmacySkill(h)
  const stock=initial===null?null:h.inventory[initial],original=stock?.formula
  if(initial!==null&&!original)return toast('Выберите свой препарат в инвентаре.')
  show('Фармацевтика',`<div class="cpPharmacy cpShot cpFields">
    <div class="between wrapRow"><b>${original?'Копия формулы':'Свой препарат'}</b>
      ${button('read','Правила','book-open','plain small','cp2020/rule/pharmacy')}</div>
    ${original?`<small>Осталось доз · ${drugStock(stock)} из ${stock.qty}. Изменения попадут только в новую партию.</small>`:''}
    <label class="field"><span>Название для инвентаря</span>
      <input type="text" data-pharmacy="name" maxlength="80" placeholder="Для расчёта не требуется" value="${esc(original?.name)}"></label>
    <div class="cpPair">
      <label class="field"><span>Сила</span><select data-pharmacy="strength">
        ${[1,2,3].map(n=>option(n,'+'+n,original?.strength??1)).join('')}</select></label>
      <label class="field"><span>Время</span><select data-pharmacy="unit">
        ${pharmacyDurations.map(d=>option(d.id,d.name+' ×'+d.multiplier,original?.unit??'turn')).join('')}</select></label>
    </div>
    ${choices('effects','Основные эффекты',pharmacyEffects,'effect',original)}
    ${choices('side','Побочные эффекты',pharmacySideEffects,'side',original)}
    <div data-pharmacy="total" role="status"></div>
    <div class="cpPair">
      <label class="field"><span>Получение</span><select data-pharmacy="source">
        ${Object.entries(sources).map(([k,v])=>option(k,v,skill.reason?'buy':'craft',k==='craft'&&!!skill.reason)).join('')}</select></label>
      <label class="field"><span>Доз в партии</span><input type="number" inputmode="numeric" data-pharmacy="qty" value="1" min="1" max="9999"></label>
    </div>
    <small>ТЕХ ${skill.tech} + Фармацевтика ${skill.rank} = ${skill.base}${skill.reason?'. '+skill.reason:''}</small>
    <button type="button" data-pharmacy="check" disabled>${icon('dices')} Проверка Фармацевтики</button>
    <div data-pharmacy="result" role="status"></div>
    <div data-pharmacy="order" role="status"></div>
    <button type="button" class="primary" data-pharmacy="save" disabled>Добавить в инвентарь</button>
    <button type="button" class="plain" data-pharmacy="duration" disabled>${icon('dices')} Время действия · 1к6 + 1</button>
    <div data-pharmacy="time" role="status"></div>
    <small>Расчёт и броски не меняют лист. При применении каждой дозы длительность определяется заново.</small>
    ${button('close','Закрыть','','plain')}
  </div>`)
  const root=modal.querySelector('.cpPharmacy')
  const get=key=>root.querySelector('[data-pharmacy="'+key+'"]')
  const selected=key=>[...root.querySelectorAll('[data-'+key+']:checked')].map(input=>input.dataset[key])
  const check=get('check'),duration=get('duration'),total=get('total'),result=get('result'),time=get('time')
  const source=get('source'),qty=get('qty'),name=get('name'),order=get('order'),save=get('save')
  const valid=()=>root.isConnected&&modal.open
  let plan,design,rolled
  function prepare(){
    return pharmacyOrder(h,{...design,name:name.value.trim()},
      {source:source.value,qty:qty.valueAsNumber,roll:rolled})
  }
  function preview(){
    const craft=source.value==='craft'
    qty.disabled=craft
    if(craft)qty.value='1'
    save.disabled=true
    save.textContent=source.value==='buy'?'Купить':craft?'Записать изготовленную дозу':'Получить без оплаты'
    order.textContent=''
    if(!plan)return
    try{
      const {inventory,money}=prepare(),row=inventory.at(-1)
      order.textContent='Доз · '+row.qty+(row.paid?' · к оплате '+row.paid+' eb · останется '+money+' eb':' · без оплаты')
      save.disabled=false
    }catch(error){order.textContent=error.message}
  }
  function update(){
    const effects=selected('effect'),side=selected('side'),strength=Number(get('strength').value)
    get('effectsCount').textContent=effects.length
    get('sideCount').textContent=side.length
    result.replaceChildren()
    time.replaceChildren()
    check.disabled=duration.disabled=true
    plan=rolled=null
    design={effects,side,strength,unit:get('unit').value}
    try{
      plan=pharmacyPlan(design)
      const rows=formulaRows(design)
      total.innerHTML=totals(plan,strength)+rows.map(row=>`<div><b>${row.name}</b> · ${row.note}</div>`).join('')
      check.disabled=!!skill.reason
      duration.disabled=false
    }catch(error){total.textContent=error.message}
    preview()
  }
  root.oninput=e=>[name,source,qty].includes(e?.target)?preview():update()
  save.onclick=()=>{
    if(!valid()||save.disabled||!plan)return
    let changes
    try{changes=prepare()}catch(error){return preview()}
    save.disabled=true
    receipt(h,changes,tools)
  }
  check.onclick=()=>{
    if(!plan||skill.reason)return
    const current=plan
    rolled=null
    result.replaceChildren()
    preview()
    askCPCheck(askDice,'Фармацевтика · СЛ '+current.difficulty,(face,extra)=>{
      if(!valid()||plan!==current)return
      const {total,success,fumble}=pharmacyCheck(h,design,face,extra)
      if(success)rolled={face,extra}
      preview()
      const extraText=face===10?' + 1к10 ('+extra+')':''
      result.innerHTML=`<div class="cpTotal"><strong>${success?'Успех':'Неудача'} · ${total} против ${current.difficulty}</strong>
        <div>${skill.base} + 1к10 (${face})${extraText} = ${total}</div>
        ${fumble?'<div class="cpAlert">Сбой · 1к10 ('+fumble+') · '+fumbleHint('pharmaceuticals',fumble)+'</div>':''}</div>`
      result.scrollIntoView({block:'nearest'})
    })
  }
  duration.onclick=()=>{
    if(!plan)return
    const current=plan
    askDice('Время действия · '+current.duration.name,[{count:1,sides:6,bonus:1}],roll=>{
      if(!valid()||plan!==current)return
      const face=roll(6)
      time.textContent=current.duration.name+' · 1к6 ('+face+') + 1 = '+(face+1)
      time.scrollIntoView({block:'nearest'})
    })
  }
  update()
}
