import {button,icon,option} from './views.js'
import {calculateCP} from './cp2020.js'
import {catalog,surgeries} from './cp2020-market.js'
import {surgeryPlan,surgeryResult} from './cp2020-surgery.js'
import {careRate} from './cp2020-care.js'

const names={Н:'Незначительная',М:'Малозначительная',ЗН:'Значительная',КР:'Критическая'}
function choices(h){
  const implants=[...new Set(h.inventory.map(row=>row.id))].map(id=>catalog.get(id)).filter(item=>item?.surgery)
  const codes=Object.keys(surgeries).map(code=>option(code,code+' · '+names[code])).join('')
  if(!implants.length)return codes
  const installed=implants.map(item=>option(item.id,item.name+' · '+item.surgery)).join('')
  return `<optgroup label="Установлено">${installed}</optgroup><optgroup label="Код вручную">${codes}</optgroup>`
}

export function surgeryDialog(h,{modal,show,askDice,render,toast}){
  show('Плановая операция',`<div class="cpSurgery cpFields cpShot">
    <div class="between wrapRow"><b>Установка кибернетики</b>
      ${button('read','Правила','book-open','plain small','cp2020/rule/surgery')}</div>
    <label class="field"><span>Имплант или код операции</span><select data-surgery="choice">${choices(h)}</select></label>
    <div data-surgery="info" role="status"></div>
    <small>Рассчитайте последствия успешной операции. При покупке через каталог установка уже учтена. Деньги, снаряжение и Человечность не изменятся.</small>
    <button class="primary" type="button" data-surgery="roll"></button>
    <div class="cpActions" data-surgery="catalog">
      ${button('cpMarket','Банк Тел','backpack','small','Банк Тел')}
      ${button('cpMarket','Бодискульптинг','backpack','small','Бодискульптинг')}
    </div>
    <div role="status" data-surgery="result"></div>
    <div class="modalFoot row">
      <button type="button" class="primary" hidden data-surgery="confirm">Применить урон и начать лечение</button>
      <button type="button" hidden data-surgery="cancel">Отмена</button>
      <button type="button" hidden data-surgery="undo">Отменить запись</button>
      ${button('close','Закрыть','','plain')}
    </div></div>`)
  const root=modal.querySelector('.cpSurgery')
  const get=key=>root.querySelector('[data-surgery="'+key+'"]')
  const choice=get('choice'),result=get('result'),roll=get('roll')
  const confirm=get('confirm'),cancel=get('cancel'),undo=get('undo')
  let pending,applied
  function reset(){
    pending=null
    result.replaceChildren()
    confirm.hidden=cancel.hidden=undo.hidden=true
    const {code,facility,hours,dc,fee,damage,dice}=surgeryPlan(h,choice.value)
    const price=fee?fee.toLocaleString('ru-RU')+' eb':'в цене импланта'
    get('info').innerHTML=`<div class="cpTotal"><strong>${code} · ${names[code]} · СЛ ${dc}</strong>
      <div>${facility}</div><div>${hours} ч · установка ${price} · урон ${damage}</div></div>`
    roll.innerHTML=dice?icon('dices')+' Бросить '+damage:'Рассчитать урон'
    roll.hidden=false
    get('catalog').hidden=false
  }
  choice.onchange=reset
  roll.onclick=()=>{
    const id=choice.value
    const {dice}=surgeryPlan(h,id)
    function preview(next){
      if(!root.isConnected||!modal.open||id!==choice.value||applied)return
      const faces=dice?Array.from({length:dice.count},()=>next(dice.sides)):[]
      const {damage,changes}=surgeryResult(h,id,faces)
      const formula=dice?' · '+faces.join(' + ')+' + '+dice.bonus+' = '+damage:' · '+damage
      const rate=careRate(changes?.care,h.inventory)
      const summary=changes?calculateCP({...h,...changes}).wound+' · Восстановление у медтехника · '+Math.ceil(damage/rate)+' дн. по '+rate+' в день.':
        'У героя уже есть ранения. Согласуйте с Рефери общий урон и лечение. Лист не изменён.'
      result.innerHTML=`<div class="cpTotal"><strong>Урон от операции${formula}</strong>
        <div>Броня и МТЕЛ не учитываются.</div><div>${summary}</div></div>`
      pending=changes?{id,faces}:null
      confirm.hidden=!pending
      roll.hidden=true
      get('catalog').hidden=true
      cancel.hidden=false
      cancel.focus()
    }
    if(!dice)return preview()
    askDice('Урон от операции',[{count:dice.count,sides:dice.sides}],preview)
  }
  cancel.onclick=()=>{
    reset()
    roll.focus()
  }
  confirm.onclick=()=>{
    if(!pending||applied||pending.id!==choice.value)return
    let changes
    try{changes=surgeryResult(h,pending.id,pending.faces).changes}
    catch(error){return toast(error.message)}
    if(!changes)return toast('Ранения изменились. Проверьте расчёт заново.')
    Object.assign(h,changes)
    applied=changes
    pending=null
    render()
    choice.disabled=confirm.hidden=cancel.hidden=true
    result.innerHTML=`<div class="cpTotal"><strong>Записан урон · ${h.wounds}</strong>
      <div>Медтехник начал лечение. Отмечайте дни восстановления в окне «Лечение».</div></div>`
    undo.hidden=false
    undo.focus()
  }
  undo.onclick=()=>{
    if(!applied)return
    if(h.wounds!==applied.wounds||h.care!==applied.care)return toast('Ранения или лечение изменились. Отмена недоступна.')
    h.wounds=0
    h.care=null
    applied=null
    render()
    modal.close()
  }
  reset()
}
