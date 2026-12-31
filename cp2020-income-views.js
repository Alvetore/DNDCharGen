import {button,esc,icon,option} from './views.js'
import {roles,skills} from './cp2020-data.js'
import {catalog,livingBill,maxMoney,payLivingBill} from './cp2020-market.js'
import {livingRates,rentZones} from './cp2020-gear.js'
import {incomeInfo,startAmount,incomePreview,incomeChange} from './cp2020-income.js'

const eb=n=>n.toLocaleString('ru-RU')+' eb'
const profession=({role,rank})=>roles[role].name+' · '+skills[roles[role].skills[0]].name+' +'+rank
const history=f=>'Начальный фонд зачислен · '+eb(startAmount(f))+' · '+profession(f)+' · 1к6 = '+f.face

export function incomeSummary(h){
  const info=incomeInfo(h)
  if(!info.salary&&!info.fund)return ''
  return '<h4>Доходы</h4>'+(info.salary?'<div>'+profession(info)+' · '+eb(info.salary)+'/мес.</div>':'')+
    (info.fund?'<div>'+history(info.fund)+'</div>':'')
}

export function incomeDialog(h,{modal,show,askDice,render,toast}){
  show('Доходы',`<div class="cpIncome cpShot cpFields">
    <div class="between wrapRow"><b data-income-balance></b>${button('read','Правила','book-open','plain small','cp2020/rule/income')}</div>
    <div class="cpTotal" data-income-salary></div>
    <div data-income-fund></div>
    <div class="cpFields" data-income-actions>
      <button type="button" data-income="roll">Бросить 1к6</button>
      <button type="button" data-income="month">Заработок за месяц</button>
      <small>Зачисляйте заработок вручную, когда герой получит оплату за месяц.</small>
    </div>
    <div class="cpFields" data-income-preview hidden>
      <div class="cpTotal" role="status" data-income-total></div>
      <div class="cpAlert" role="alert" data-income-warning></div>
      <div class="row wrapRow">
        <button type="button" class="primary" data-income="confirm">Зачислить</button>
        <button type="button" data-income="cancel">Отмена</button>
      </div>
    </div>
    <div role="status" data-income-result></div>
    <div class="modalFoot row">
      <button type="button" data-income="undo" hidden>Отменить начисление</button>
      ${button('close','Закрыть','','plain')}
    </div>
  </div>`)
  const root=modal.querySelector('.cpIncome')
  const field=k=>root.querySelector('[data-income-'+k+']')
  const cmd=k=>root.querySelector('[data-income="'+k+'"]')
  let pending=null,previous=null
  function draw(message=''){
    const info=incomeInfo(h)
    field('balance').textContent='Наличные · '+eb(h.money)
    field('salary').innerHTML='<strong>'+profession(info)+'</strong><div>'+
      (info.salary?eb(info.salary)+'/мес.':'Укажите уровень особой способности в конструкторе.')+'</div>'
    field('fund').textContent=info.fund?history(info.fund):'Начальный фонд · заработок за месяц × 1к6 / 3. Зачисляется один раз.'
    field('result').textContent=message
    field('actions').hidden=!!pending||!info.salary
    field('preview').hidden=!pending
    cmd('roll').hidden=!!info.fund
    cmd('undo').hidden=!previous||!!pending
    if(!pending)return
    const {kind,salary,face,before,amount,after,available}=pending
    const title=kind==='start'?'Начальный фонд · '+eb(salary)+' × '+face+' / 3':'Заработок за один месяц'
    field('total').innerHTML='<strong>'+title+' = '+eb(amount)+'</strong><div>Наличные · '+eb(before)+' → '+eb(after)+'</div>'
    field('warning').textContent=!available?'Сумма наличных превысит '+eb(maxMoney)+'.':
      kind==='start'&&before?'Фонд прибавится к имеющимся деньгам. Если вы уже учли его вручную, нажмите «Отмена».':''
    cmd('confirm').disabled=!available
  }
  function preview(kind,face){
    try{pending=incomePreview(h,kind,face)}catch(error){return toast(error.message)}
    draw()
    cmd('cancel').focus()
  }
  cmd('roll').onclick=()=>askDice('Начальный фонд',[{sides:6,count:1}],roll=>preview('start',roll(6)))
  cmd('month').onclick=()=>preview('month')
  cmd('cancel').onclick=()=>{
    const action=pending?.kind==='start'?'roll':'month'
    pending=null
    draw()
    cmd(action).focus()
  }
  cmd('confirm').onclick=()=>{
    if(!pending)return
    let change
    try{change=incomeChange(h,pending)}catch(error){return toast(error.message)}
    previous={before:change.startFund?{money:h.money,startFund:null}:{money:h.money},after:change}
    Object.assign(h,change)
    const amount=pending.amount
    pending=null
    render()
    draw('Зачислено · '+eb(amount)+'.')
  }
  cmd('undo').onclick=()=>{
    if(!previous||pending)return
    const {before,after}=previous
    if(Object.keys(after).some(key=>h[key]!==after[key]))return toast('Данные изменились. Отмена недоступна.')
    Object.assign(h,before)
    previous=null
    render()
    draw('Последнее начисление отменено.')
  }
  draw()
}

const {rent,food,monthly,metered}=livingRates
const charges=items=>option('','Не учитывать','')+items.map(i=>option(i.id,i.name+' · '+eb(i.price))).join('')
const quantity=(id,min,value)=>`<input type="number" inputmode="numeric" min="${min}" max="9999" step="1" value="${value}" data-cost="${id}">`

export function livingDialog(h,{modal,show,render,toast}){
  show('Расходы на жизнь',`<div class="cpLiving cpShot cpFields">
    <div class="between wrapRow"><b>Наличные · ${eb(h.money)}</b>${button('read','Тарифы','book-open','plain small','cp2020/rule/living')}</div>
    <label class="field"><span>Жильё</span><select data-cost="home">${charges(rent)}</select></label>
    <div class="cpPair" data-rent hidden>
      <label class="field"><span>Зона аренды</span><select data-cost="zone">${rentZones.map(([name,m],i)=>option(i,name+' ×'+m,0)).join('')}</select></label>
      <label class="field"><span data-rent-label></span>${quantity('units',1,1)}</label>
    </div>
    <div class="cpPair">
      <label class="field"><span>Еда за неделю</span><select data-cost="food">${charges(food)}</select></label>
      <label class="field" data-weeks hidden><span>Число недель</span>${quantity('weeks',1,4)}</label>
    </div>
    <b>Платежи за один месяц</b>
    <div class="euRows">${monthly.map(i=>`<label class="euCheck">
      <input type="checkbox" data-month="${i.id}"><span>${esc(i.name)}</span><b>${i.priceText??eb(i.price)}</b></label>
      ${i.minPrice?`<label class="field" hidden><span>${esc(i.name)} · тариф, eb</span>
        <input type="number" inputmode="decimal" min="${i.minPrice}" max="${maxMoney}" step="0.01" value="${i.minPrice}" data-cost="${i.id}"></label>`:''}`).join('')}</div>
    <details><summary>Поездки и минуты ${icon('chevron-down')}</summary>
      <div class="cpPair">${metered.map(i=>`<label class="field"><span>${esc(i.name)} · ${eb(i.price)} / ${i.unit}</span>${quantity(i.id,0,0)}</label>`).join('')}</div>
    </details>
    <div role="status" class="cpTotal" data-receipt></div>
    <small>Основная книга, с. 68. Сумма спишется один раз. В Европе используйте местные тарифы в «Жизненном пути».</small>
    <div class="modalFoot row"><button type="button" class="primary" data-pay disabled>Оплатить</button>${button('close','Отмена','','plain')}</div>
  </div>`)
  const root=modal.querySelector('.cpLiving'),get=id=>root.querySelector('[data-cost="'+id+'"]')
  const result=root.querySelector('[data-receipt]'),pay=root.querySelector('[data-pay]')
  const checks=[...root.querySelectorAll('[data-month]')]
  function lines(){
    const orders=[],home=catalog.get(get('home').value),ration=get('food').value
    root.querySelector('[data-rent]').hidden=!home
    root.querySelector('[data-weeks]').hidden=!ration
    if(home){
      root.querySelector('[data-rent-label]').textContent=home.unit==='ночь'?'Число ночей':'Комнат за месяц'
      orders.push({id:home.id,variant:Number(get('zone').value),qty:get('units').valueAsNumber})
    }
    if(ration)orders.push({id:ration,qty:get('weeks').valueAsNumber})
    for(const input of checks){
      const id=input.dataset.month,price=get(id)
      if(price)price.closest('label').hidden=!input.checked
      if(input.checked)orders.push({id,qty:1,price:price?.valueAsNumber})
    }
    for(const {id} of metered){
      const qty=get(id).valueAsNumber
      if(qty!==0)orders.push({id,qty})
    }
    return orders
  }
  function preview(){
    pay.disabled=true
    try{
      const {rows,paid,balance}=livingBill(h,lines())
      result.innerHTML=rows.map(({id,paid,qty})=>`<div class="between"><span>${esc(catalog.get(id).name)}${qty>1?' × '+qty:''}</span><b>${eb(paid)}</b></div>`).join('')+
        '<strong>К оплате '+eb(paid)+'</strong><div>'+(balance<0?'Не хватает '+eb(-balance):'Останется '+eb(balance))+'</div>'
      pay.disabled=balance<0
    }catch(error){result.textContent=error.message}
  }
  root.oninput=e=>{
    if(e.target===get('home'))get('units').value=1
    preview()
  }
  pay.onclick=()=>{
    if(pay.disabled||!modal.open||!root.isConnected)return
    const before=h.money,start=h.inventory.length
    let bill
    try{bill=payLivingBill(h,lines())}catch(error){preview();return toast(error.message)}
    render()
    show('Расходы на жизнь',`<div class="cpShot cpFields">
      <div class="cpTotal" role="status"><strong>Оплачено · ${eb(bill.paid)}</strong><div>Осталось · ${eb(bill.balance)}</div></div>
      <small>Каждую строку можно отменить отдельно в снаряжении.</small>
      <div class="modalFoot row"><button type="button" data-undo>Отменить весь платёж</button>${button('close','Готово','','primary')}</div></div>`)
    const undo=modal.querySelector('[data-undo]')
    undo.onclick=()=>{
      if(!modal.open||!undo.isConnected||h.money!==bill.balance||h.inventory.length!==start+bill.rows.length||
        bill.rows.some((row,i)=>h.inventory[start+i]!==row))return toast('Данные изменились. Отмена недоступна.')
      h.inventory.splice(start)
      h.money=before
      modal.close()
      render()
      toast('Платёж отменён.')
    }
  }
  preview()
}
