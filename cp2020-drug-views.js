import {button,esc,icon,option} from './views.js'
import {calculateCP,skillBase} from './cp2020.js'
import {catalog,inventoryItem,drugStock} from './cp2020-market.js'
import {customDrug,formulaRows} from './cp2020-formula.js'
import {drugs,timeUnits as units,timeLeft as time} from './cp2020-drugs.js'
import {speedheal,speedPenalty,speedLeft,drugPlan,drugResult,elapseDrugs,drugSaves,drugModifiers,hasDrugTimers} from './cp2020-drug-effects.js'
import {conditionName} from './cp2020-conditions.js'
import {conditionList,conditionDialog} from './cp2020-condition-views.js'

export function effectText(entry){
  const {id,left,affected}=entry
  if(id===customDrug){
    const {name,strength}=entry.formula
    const effects=formulaRows(entry.formula).map(row=>{
      if(row.id==='death')return entry.triggered.includes('death')?'провал спасброска против смерти':'спасбросок против смерти пройден'
      if(row.id==='aggression')return entry.triggered.includes(row.id)?row.name:''
      if(row.id==='degeneration'||conditionName(row.id))return ''
      if(/^[+−]/.test(row.note))return row.note.split('.')[0]
      return row.name
    })
    return [name,time(left),'Сила +'+strength,...effects].filter(Boolean).join(' · ')
  }
  const name=catalog.get(id).name
  if(id===speedheal){
    const base=speedLeft(entry)
    return name+(base?' · действие ещё '+time(base):'')+' · РЕФ −'+speedPenalty(entry.face)+' ещё '+time(left)
  }
  const effect={
    'g-boost':affected?'ИНТ +1':'толерантность · без бонуса',
    'g-blue-glass':affected?'вспышка · ИНТ −1':'без вспышки',
    'g-syncomp':'РЕФ −1 · против яда +3','g-dorph':'спасбросок от оглушения +2',
    'g-black-lace':'КРУТ +2 · иммунитет к оглушению и шоку'
  }[id]
  return [name,effect,time(left)].filter(Boolean).join(' · ')
}

function activeRows({active,refLoss,empLoss},controls){
  const rows=active.map((entry,i)=>[i,effectText(entry)])
  if(refLoss)rows.push(['refLoss','Постоянно · РЕФ −'+refLoss])
  if(empLoss)rows.push(['empLoss','Постоянно · ЭМП −'+empLoss])
  return rows.map(([key,label])=>controls?
    `<div class="cpFortRow"><span>${esc(label)}</span><button type="button" class="small" data-end="${key}">${typeof key==='number'?'Завершить':'Снять штраф'}</button></div>`:
    '<div>'+esc(label)+'</div>').join('')
}
export function drugSummary(drugs){
  const lines=activeRows(drugs,false)+conditionList(drugs.conditions)
  if(!lines)return ''
  const {aphrodisiac}=drugModifiers(drugs)
  return '<div class="cpRxSummary"><b>Эффекты препаратов</b>'+lines+
    (aphrodisiac?'<div>Сопротивление Соблазнению −'+(-aphrodisiac)+' · учитывайте вручную.</div>':'')+'</div>'
}

function saveFields(rows){
  if(!rows.length)return ''
  const signed=n=>n<0?'−'+(-n):'+'+n
  return `<b>Ситуативные спасброски</b>${rows.map(({id,label,base,drug,implant,limit})=>{
    if(limit===null)return '<div>'+label+' · иммунитет к оглушению</div>'
    const parts=[(id==='sleep'?'Оглушение ':'ТЕЛО ')+base,drug&&'препарат '+signed(drug),implant&&'имплант '+signed(implant)]
    return `<div class="cpFields"><button type="button" class="small" data-save-drug="${id}">${icon('dices')} ${label} ≤ ${limit}</button>
      <small>${parts.filter(Boolean).join(' · ')}</small></div>`
  }).join('')}<div role="status" data-rx="saved"></div>`
}

export function stockOptions(h,id,selected){
  return h.inventory.map((row,i)=>{
    if(id&&row.id!==id)return ''
    const item=inventoryItem(row)
    if(!item.drug||!drugStock(row))return ''
    return option(i,item.name+' · в запасе '+drugStock(row)+' · № '+(i+1),selected)
  }).join('')
}

function report(h,id,args,result){
  const {entry,changes,target,failed,checks}=result
  const lines=['Длительность · 1к6 ('+args.duration+') + 1 = '+(args.duration+1)+' '+units[inventoryItem(entry).drug.unit]]
  if(id===speedheal)lines.push('Штраф · 1к6 ('+args.risk+') / 3 · минимум 1. Медтехник учитывает курс при восстановлении.')
  if(id==='g-blue-glass')lines.push('Вспышка на 1–3 · 1к10 ('+args.risk+')')
  if(id==='g-boost'){
    if(args.dependent)lines.push('Буст больше не повышает ИНТ. Через 12 ч без новой дозы лист напомнит о последствиях.')
    else if(h.drugs.conditions?.some(row=>row.kind==='boost'))lines.push('Зависимость от Буста будет снята. Согласуйте это с Рефери.')
  }
  if(id==='g-dorph')lines.push('1к10 ('+args.risk+') · '+(args.risk===1?'постоянная потеря 1 РЕФ':'без потери РЕФ'))
  if(target!==null){
    lines.push('Зависимость · 1к10 ('+args.risk+') против ТЕЛО '+target+' · '+(failed?'провал':'успех'))
    if(failed)lines.push(id==='g-smash'?'Кататония. Обсудите исход с Рефери.':
      'Потеря ЭМП · 1к6 ('+args.empathy+'). Обсудите киберпсихоз с Рефери.')
  }
  const before=calculateCP(h),after=calculateCP({...h,...changes})
  for(const {key,label,face,limit,triggered} of checks){
    const outcome=key==='death'?(triggered?'неудача · обсудите исход с Рефери':'успех'):(triggered?'сработало':'без последствий')
    lines.push(label+' · 1к10 ('+face+') · '+(key==='death'?'нужно ≤ ':'срабатывает ≤ ')+limit+' · '+outcome)
  }
  if(entry.formula?.side.includes('degeneration'))lines.push('Нейродегенерация · постоянная потеря 2 РЕФ.')
  if(result.recorded.includes('cancer')){
    lines.push('Постоянный урон +1 · ранения '+h.wounds+' → '+changes.wounds+(changes.wounds===h.wounds?' · сверх шкалы 1':''))
    if(h.care)lines.push('Новый урон прервёт уход.')
    if(after.death!==null)lines.push('Требуется стабилизация. Спасбросок против смерти ≤ '+after.death+'.')
  }
  if(result.recorded.length)lines.push('После окончания действия останутся на листе · '+result.recorded.map(conditionName).join(', ')+'.')
  for(const [key,name] of Object.entries({int:'ИНТ',ref:'РЕФ',cool:'КРУТ',emp:'ЭМП'})){
    if(before.current[key]!==after.current[key])lines.push(name+' · '+before.current[key]+' → '+after.current[key])
  }
  if(entry.formula){
    for(const [key,label] of [['awareness','Осведомлённость'],['endurance','Выносливость']]){
      const prev=skillBase(h,before,key),next=skillBase(h,after,key)
      if(prev!==next)lines.push(label+' · '+prev+' → '+next)
    }
    if(before.stun!==after.stun)lines.push('Оглушение · ≤ '+before.stun+' → ≤ '+after.stun)
  }
  lines.push(changes.inventory?'Остаток в запасе · '+drugStock(changes.inventory[args.index]):'Без списания из инвентаря.')
  return '<div class="cpTotal"><strong>'+esc(effectText(entry))+'</strong>'+lines.map(s=>'<div>'+esc(s)+'</div>').join('')+'</div>'
}

export function drugsDialog(h,tools,initial=null){
  const {modal,show,askDice,render,toast}=tools
  const stock=stockOptions(h,null,initial)
  if(initial!==null&&(!inventoryItem(h.inventory[initial])?.drug||!drugStock(h.inventory[initial])))
    return toast('Проверьте запас препарата.')
  show('Препараты',`<div class="cpDrugs cpShot cpFields">
    <div class="between wrapRow">${button('cpPharmacy','Фармацевтика','dices','small')}
      ${button('read','Правила','book-open','plain small','cp2020/rule/drugs')}</div>
    <div class="cpFields" data-rx="current"></div>
    <div class="cpFields" data-rx="edit">
      <label class="field"><span>Препарат и источник</span><select data-rx="choice">
        ${stock?'<optgroup label="Из инвентаря">'+stock+'</optgroup>':''}
        <optgroup label="От Рефери · без списания">${drugs.map(item=>option(item.id,item.name+' · от Рефери')).join('')}</optgroup>
      </select></label>
      <small data-rx="note"></small>
      <label class="euCheck" hidden><input type="checkbox" data-rx="dependent">Зависимость от Буста</label>
      <div role="alert" data-rx="error"></div>
      <button type="button" class="primary" data-rx="roll">${icon('dices')} Определить эффект</button>
      ${button('cpMarket','Каталог препаратов','backpack','plain small','Препараты')}
    </div>
    <div role="status" data-rx="result"></div>
    <div class="row wrapRow" data-rx="actions" hidden>
      <button type="button" class="primary" data-rx="apply">Применить</button>
      <button type="button" data-rx="cancel">Отмена</button>
    </div>
    <div class="modalFoot row"><button type="button" data-rx="undo" hidden>Отменить запись</button>
      ${button('close','Закрыть','','plain')}</div>
  </div>`)
  const root=modal.querySelector('.cpDrugs')
  const get=key=>root.querySelector('[data-rx="'+key+'"]')
  const choice=get('choice'),current=get('current'),edit=get('edit'),actions=get('actions'),display=get('result')
  const valid=()=>root.isConnected&&modal.open
  let pending=null
  function select(){
    const index=choice.value.startsWith('g-')?null:Number(choice.value)
    const row=index===null?null:h.inventory[index]
    const item=index===null?catalog.get(choice.value):inventoryItem(row)
    const id=item?.id
    const dependent=id==='g-boost'&&get('dependent').checked
    return {id,index,dependent,item,row}
  }
  function update(){
    const {id,index,item,row}=select()
    get('dependent').parentElement.hidden=id!=='g-boost'
    get('note').textContent=row?.formula?'Сила +'+row.formula.strength+' · '+formulaRows(row.formula).map(r=>r.name+' — '+r.note).join(' '):
      item.note+(id===speedheal&&h.care?.speed?' Курс уже назначен. Для прежней записи укажите вариант без списания.':'')
    get('roll').disabled=true
    try{
      drugPlan(h,id,index)
      get('roll').disabled=false
      get('error').textContent=''
    }catch(error){get('error').textContent=error.message}
  }
  function preview(changes,html,label){
    const before={drugs:h.drugs,care:h.care,inventory:h.inventory,wounds:h.wounds}
    pending={before,changes}
    current.hidden=edit.hidden=true
    actions.hidden=false
    display.innerHTML=html
    get('apply').textContent=label
    get('cancel').focus()
  }
  get('cancel').onclick=()=>{
    pending=null
    actions.hidden=true
    current.hidden=edit.hidden=false
    display.replaceChildren()
    choice.focus()
  }
  get('apply').onclick=()=>{
    if(!pending||!valid())return
    const {before,changes}=pending
    if(Object.keys(before).some(k=>h[k]!==before[k]))return toast('Лист изменился. Откройте расчёт заново.')
    pending=null
    Object.assign(h,changes)
    render()
    actions.hidden=true
    display.insertAdjacentHTML('beforeend','<b>Записано на лист.</b>')
    const undo=get('undo')
    undo.hidden=false
    undo.onclick=()=>{
      if(!valid())return
      if(Object.keys(changes).some(k=>h[k]!==changes[k]))return toast('Данные изменились. Отмена недоступна.')
      for(const key of Object.keys(changes))h[key]=before[key]
      render()
      modal.close()
    }
    undo.focus()
  }
  const {active,refLoss,empLoss,conditions}=h.drugs
  get('dependent').checked=!!conditions?.some(row=>row.kind==='boost')
  const saves=drugSaves(h)
  const timed=hasDrugTimers(h.drugs)
  if(active.length||refLoss||empLoss||saves.length||conditions){
    current.innerHTML=`${active.length||refLoss||empLoss?'<b>На листе</b>':''}${activeRows(h.drugs,true)}${saveFields(saves)}
      ${conditionList(conditions,true)}
      ${timed?`<div class="cpPair"><label class="field"><span>Прошло</span>
        <input data-rx="count" type="number" inputmode="numeric" min="1" value="1"></label>
        <label class="field"><span>Время</span><select data-rx="unit">
          ${option('turn','Ходы')+option('minute','Минуты')+option('hour','Часы')+option('day','Дни')}</select></label></div>
        <small>Дни из окна «Лечение» уже учтены. Просроченные проверки остаются на листе.</small>
        <button type="button" data-rx="advance">Отсчитать время</button>`:''}`
    current.onclick=e=>{
      const follow=e.target.closest('[data-follow]')
      if(follow)return conditionDialog(h,follow.dataset,tools,preview)
      const save=e.target.closest('[data-save-drug]')?.dataset.saveDrug
      if(save){
        const {label,limit}=saves.find(s=>s.id===save)
        return askDice(label+' ≤ '+limit,[{count:1,sides:10}],roll=>{
          if(!valid())return
          const face=roll(10),output=get('saved')
          output.textContent=label+' · 1к10 ('+face+') · нужно ≤ '+limit+' · '+(face<=limit?'успех':'неудача')
          output.scrollIntoView({block:'nearest'})
        })
      }
      const key=e.target.closest('[data-end]')?.dataset.end
      if(key===undefined)return
      const permanent=['refLoss','empLoss'].includes(key)
      const drugs={...h.drugs}
      if(permanent)drugs[key]=0
      else drugs.active=active.filter((_,i)=>i!==Number(key))
      const note=permanent?'По решению Рефери убрать постоянную потерю '+(key==='refLoss'?'РЕФ':'ЭМП')+'?':
        'Завершить эффект · '+effectText(active[Number(key)])+'?'
      preview({drugs},esc(note),'Подтвердить')
    }
    if(timed)get('advance').onclick=()=>{
      const count=get('count').valueAsNumber,unit=get('unit').value
      try{
        const changes=elapseDrugs(h,count,unit)
        preview(changes,'<b>Пройдёт · '+count+' '+units[unit]+'</b><div>Завершится эффектов · '+
          (active.length-changes.drugs.active.length)+'</div>'+drugSummary(changes.drugs),'Отсчитать')
      }catch(error){toast(error.message)}
    }
  }else current.hidden=true
  choice.onchange=update
  get('roll').onclick=()=>{
    const {id,index,dependent,item,row}=select()
    const dice=drugPlan(h,id,index)
    askDice(item.name,dice,(roll,manual)=>{
      const args={index,dependent,duration:roll(6)}
      if(id===customDrug)args.risks=Object.fromEntries(dice.slice(1).map(d=>[d.key,roll(d.sides)]))
      else if(dice.length===2)args.risk=roll(dice[1].sides)
      function finish(empathy){
        if(!valid()||choice.value!==String(index??id))return
        if(row&&h.inventory[index]!==row)return toast('Запас изменился. Откройте расчёт снова.')
        args.empathy=empathy
        try{
          const result=drugResult(h,id,args)
          preview(result.changes,report(h,id,args,result),index===null?'Записать эффект':'Применить и списать 1')
        }catch(error){toast(error.message)}
      }
      if(id!=='g-black-lace'||args.risk<=calculateCP(h).current.body)return finish()
      if(!manual)return finish(roll(6))
      askDice('Потеря Эмпатии',[{count:1,sides:6}],next=>finish(next(6)))
    })
  }
  update()
}
