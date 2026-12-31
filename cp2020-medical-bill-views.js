import {button} from './views.js'
import {medicalPrices,medicalBill,medicalPayment} from './cp2020-medical-bill.js'

const eb=n=>n.toLocaleString('ru-RU')+' eb'
const labels={
  clinic:'Визиты в клинику',hospital:'Дни в госпитале',intensive:'Дни интенсивной терапии',
  minutes:'Минуты Trauma Team',speed:'Спидхил',nano:'Нанотехнология'
}
const quantities=['clinic','hospital','intensive','minutes']
const courses=['speed','nano']
const quantity=key=>`<label class="field"><span>${labels[key]} · ${eb(medicalPrices[key])}</span>
  <input type="number" inputmode="numeric" min="0" step="1" value="0" data-bill="${key}"></label>`
const course=key=>`<label class="euCheck"><input type="checkbox" data-bill="${key}">
  <span>${labels[key]}</span><b>${eb(medicalPrices[key])}</b></label>`

function summary({items,amount,before,after},detail){
  if(!amount)return 'Укажите услуги, которые нужно оплатить.'
  const lines=detail?Object.entries(items).filter(([,n])=>n).map(([key,n])=>{
    const price=medicalPrices[key]
    return `<div>${labels[key]} · ${n>1?n+' × '+eb(price)+' = ':''}${eb(Number(n)*price)}</div>`
  }).join(''):''
  const balance=after<0?`<div class="cpAlert">Не хватает ${eb(-after)}</div>`:
    `<div>Наличные · ${eb(before)} → ${eb(after)}</div>`
  return `${lines}<strong>К оплате · ${eb(amount)}</strong>${balance}`
}

export function medicalBillDialog(h,{modal,show,render,toast}){
  const prescribed=courses.filter(key=>h.care?.[key]).map(key=>labels[key])
  show('Медицинский счёт',`<div class="cpMedicalBill cpShot cpFields">
    <div class="between wrapRow"><b data-bill="balance"></b>
      ${button('read','Правила','book-open','plain small','cp2020/rule/medicalBill')}</div>
    <div class="cpFields" data-bill="fields">
      <small>Включите только неоплаченные услуги. Если уже заплатили через каталог, не добавляйте их повторно.</small>
      <div class="cpPair">${quantities.map(quantity).join('')}</div>
      <small>Считайте минуты от вызова Trauma Team до доставки в больницу. Ежемесячный взнос оплачивается в каталоге. Если вызов покрыт, оставьте 0.</small>
      <b>Курсы лечения</b>
      ${prescribed.length?'<small>По листу назначено · '+prescribed.join(', ')+'. Отметьте только курсы к оплате.</small>':''}
      <div>${courses.map(course).join('')}</div>
      <small>Части для пересадки и изменение внешности оплачиваются отдельно через каталог.</small>
      <div class="cpActions">${button('cpMarket','Банк Тел','backpack','small','Банк Тел')}
        ${button('cpMarket','Бодискульптинг','backpack','small','Бодискульптинг')}</div>
    </div>
    <small>Оплата меняет только наличные. Состояние героя и снаряжение сохранятся.</small>
    <div class="cpTotal" data-bill="total" role="status"></div>
    <button type="button" class="primary" data-bill="preview" disabled>Проверить счёт</button>
    <div class="row wrapRow" data-bill="actions" hidden>
      <button type="button" class="primary" data-bill="confirm">Оплатить</button>
      <button type="button" data-bill="cancel">Отмена</button>
    </div>
    <div role="status" data-bill="result"></div>
    <div class="modalFoot row">
      <button type="button" data-bill="undo" hidden>Отменить оплату</button>
      ${button('close','Закрыть','','plain')}
    </div></div>`)
  const root=modal.querySelector('.cpMedicalBill')
  const get=key=>root.querySelector('[data-bill="'+key+'"]')
  let pending=null,previous=null
  function selection(){
    const items={}
    for(const key of quantities)items[key]=get(key).valueAsNumber
    for(const key of courses)items[key]=get(key).checked
    return items
  }
  function draw(message=''){
    get('balance').textContent='Наличные · '+eb(h.money)
    get('fields').hidden=get('preview').hidden=!!pending
    get('actions').hidden=!pending
    get('undo').hidden=!!pending||!previous
    get('result').textContent=message
    get('preview').disabled=true
    try{
      const bill=pending||medicalBill(h,selection())
      get('total').innerHTML=summary(bill,!!pending)
      get('preview').disabled=!bill.available
    }catch(error){get('total').textContent=error.message}
  }
  get('fields').oninput=()=>draw()
  get('preview').onclick=()=>{
    try{
      const bill=medicalBill(h,selection())
      if(!bill.available)return draw()
      pending=bill
      draw()
      get('cancel').focus()
    }catch(error){toast(error.message)}
  }
  get('cancel').onclick=()=>{
    pending=null
    draw()
    get('preview').focus()
  }
  get('confirm').onclick=()=>{
    if(!pending)return
    const bill=pending
    pending=null
    try{Object.assign(h,medicalPayment(h,selection(),bill))}
    catch(error){return draw(error.message)}
    previous=bill
    for(const key of quantities)get(key).value='0'
    for(const key of courses)get(key).checked=false
    render()
    draw('Оплачено · '+eb(bill.amount)+'.')
    get('undo').focus()
  }
  get('undo').onclick=()=>{
    if(!previous||pending)return
    if(h.money!==previous.after)return toast('Наличные изменились. Отмена недоступна.')
    h.money=previous.before
    previous=null
    render()
    draw('Оплата отменена.')
  }
  draw()
}
