import {button,esc,ib,icon} from './views.js'
import {tiers,remaining,missionExpense,missionPurchase,missionSuit,startMission,finishMission} from './red-missions.js'
import {returnAcpa,acpaModels} from './red-acpa.js'
import {items} from './red-market.js'
import {nameOf} from './red-gear-views.js'
import {stock} from './red-ammo.js'
import {checkFormula} from './red-check.js'

const cash=n=>n.toLocaleString('ru-RU')+' eb'
const action=(op,title,symbol='plus')=>button('redMission',title,symbol,'small',op)
const number=(key,label,value='')=>`<label class="field"><span>${label}</span>
  <input data-mission-field="${key}" type="number" inputmode="numeric" min="0" max="999999999" value="${value}" required></label>`
const text=(key,label)=>`<label class="field"><span>${label}</span><input data-mission-field="${key}" maxlength="100" required></label>`
const selector=(key,label,rows)=>`<label class="field"><span>${label}</span><span class="select"><select data-mission-field="${key}">
  ${Object.entries(rows).map(([id,title])=>`<option value="${id}">${esc(title)}</option>`).join('')}</select>${icon('chevron-down',16)}</span></label>`
const titles=rows=>Object.fromEntries(Object.entries(rows).map(([id,[label]])=>[id,label]))
function range(tier){
  const [,low,high,min,max]=tiers[tier]
  return `На человека · бюджет ${cash(low)}–${cash(high)}, оплата ${cash(min)}–${cash(max)}. Суммы можно изменить по договорённости с рефери.`
}
function start(){
  return `${text('title','Название миссии')}
    ${selector('tier','Сложность',titles(tiers))}<small data-mission-range>${range('easy')}</small>
    <div class="redMissionRow">${number('budget','Оперативный бюджет, eb',tiers.easy[1])}${number('pay','Гонорар, eb',tiers.easy[3])}</div>
    <label class="redRepTick"><input type="checkbox" data-mission-field="away">Выездная миссия · без аренды на время задания</label>
    ${action('start','Начать миссию','check')}`
}
const entry=(label,price,op,print)=>`<div class="redMissionEntry"><span>${esc(label)}</span><b>${cash(price)}</b>
  ${print?'':ib('redMission','minus','Отменить выдачу · '+label,op)}</div>`
function active(h,m,print){
  const left=remaining(h)
  const rows=Object.entries(m.loans).map(([key,{count}])=>{
    const item=items.get(key)
    return entry(nameOf(item)+(count>1?' ×'+count:''),item.price*count,'return:'+key,print)
  })
  h.acpa.suits.forEach(({id,issued},i)=>{
    if(issued)rows.push(entry(acpaModels[id].name,acpaModels[id].price,'suit:'+i,print))
  })
  m.expenses.forEach(({title,price},i)=>rows.push(entry(title,price,'cancel:'+i,print)))
  const details=`<h4>${esc(m.title)} · ${tiers[m.tier][0]}</h4>
    <small>Гонорар ${cash(m.pay)}${m.away?' · выезд без аренды':''}</small>
    <strong>Бюджет · ${cash(left)} из ${cash(m.budget)}</strong>${rows.join('')}`
  if(print)return details
  const models=Object.fromEntries(Object.entries(acpaModels).map(([key,s])=>[key,s.name+' · '+cash(s.price)]))
  return `${details}<div class="redMissionRow">
    ${button('redShop','Снаряжение','backpack','small','loanGear')}
    ${button('redShop','Импланты','component','small','loanCyber')}</div>
    ${selector('model','Силовая броня',models)}
    ${action('issue','Получить ACPA')}
    <details><summary>Прочие расходы ${icon('chevron-down',16)}</summary>
      <small>Для услуг, тюнинга, расходников и других трат вне выдачи. Изменения на листе отметьте вручную.</small>
      ${text('expense','Назначение')}<div class="redMissionRow">${number('price','Стоимость, eb')}${action('expense','Списать')}</div>
    </details>
    <details><summary>Завершить миссию ${icon('chevron-down',16)}</summary>
      <small>Выданные предметы, импланты и ACPA вернутся работодателю. Магазины с выданными боеприпасами разрядятся. Остаток бюджета сгорит.</small>
      ${number('earned','Выплата в личный кошелёк, eb',m.pay)}
      <label class="redRepTick"><input type="checkbox" data-mission-field="confirm" required>Подтверждаю возврат снаряжения и выплату</label>
      ${action('finish','Закрыть контракт','check')}
      <small>Если вы выжили, для групповых очков миссия считается как минимум успешной. Начислите награду рефери в «Развитии».</small>
    </details>`
}
export function missionView(h,print=false){
  const {active:m,history}=h.missions
  const body=m?active(h,m,print):print?'':start()
  const records=history.slice().reverse().map(row=>`<p><b>${esc(row.title)}</b> · ${tiers[row.tier][0]}
    <small>Потрачено ${cash(row.spent)} из ${cash(row.budget)} · выплата ${cash(row.earned)}</small></p>`)
  if(print)return !m&&!history.length?'':`<div class="redMission"><h4>Миссии наёмника</h4>${body}${records[0]||''}</div>`
  return `<details class="redMission"><summary>Миссии наёмника${m?' · '+cash(remaining(h)):''} ${icon('chevron-down',16)}</summary>
    <small>Соло удачи 2045 · стр. 188–189</small>${body}
    <p role="alert" class="redAlert"></p>
    ${records.length?`<details><summary>Закрытые контракты · ${records.length} ${icon('chevron-down',16)}</summary>${records.join('')}</details>`:''}
  </details>`
}

export function changeMission(h,target,tools){
  const panel=target.closest('.redMission')
  const field=key=>panel.querySelector('[data-mission-field="'+key+'"]')
  if(target.dataset.missionField==='tier'){
    const tier=target.value
    panel.querySelector('[data-mission-range]').textContent=range(tier)
    field('budget').value=tiers[tier][1]
    field('pay').value=tiers[tier][3]
    return
  }
  const [op,key]=target.dataset.value.split(':'),m=h.missions.active
  let error
  if(op==='start'){
    error=startMission(h,{title:field('title').value,tier:field('tier').value,budget:field('budget').valueAsNumber,
      pay:field('pay').valueAsNumber,away:field('away').checked})
  }else if(!m)return
  else if(op==='issue')error=missionSuit(h,field('model').value)
  else if(op==='suit')error=returnAcpa(h,Number(key))
  else if(op==='return')error=missionPurchase(h,key,-1)
  else if(op==='expense')error=missionExpense(h,field('expense').value,field('price').valueAsNumber)
  else if(op==='cancel'&&m.expenses[Number(key)])m.expenses.splice(Number(key),1)
  else if(op==='finish'){
    if(!field('confirm').reportValidity())return
    error=finishMission(h,field('earned').valueAsNumber)
  }else return
  if(error){
    const alert=panel.querySelector('[role=alert]')
    alert.textContent=error
    alert.scrollIntoView({block:'nearest'})
    return
  }
  tools.done(op==='finish'?'Контракт закрыт · выплата '+cash(h.missions.history.at(-1).earned):'')
  document.querySelector('#editor .redMission').open=true
}

export function chargeCheck(h,d,key,tools){
  if(!['c9','miniC9'].includes(key)||stock(h,key).reserve<1)return
  const base=d.bases['Взрывотехника'],title=items.get(key).name+' · Взрывотехника'
  tools.rollRedCheck({base,title,dc:17,onResult:(roll,penalty)=>{
    const success=roll.total>17
    const dice=key==='c9'?success?8:5:success?6:4
    h.ammo.spent[key]=(h.ammo.spent[key]||0)+1
    tools.done()
    tools.show(title,`<div class="diceResult row"><b>${roll.total}</b><div>${checkFormula(base,penalty,roll)}</div></div>
      <p>СЛ17 · ${success?'Успех':'Провал'} · израсходовано 1 шт.</p>
      ${button('redChargeDamage','Бронебойный урон · '+dice+'к6','dices','primary wide',dice)}`)
  }})
}
