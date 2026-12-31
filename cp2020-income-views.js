import {button} from './views.js'
import {roles,skills} from './cp2020-data.js'
import {maxMoney} from './cp2020-market.js'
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
