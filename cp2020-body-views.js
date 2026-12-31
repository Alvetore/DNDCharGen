import {button,icon,option} from './views.js'
import {checkCP} from './cp2020.js'
import {bankReward,bodyRollKind,bodyRollResult} from './cp2020-gear.js'
import {askCPCheck} from './cp2020-check-views.js'
import {fumbleHint} from './cp2020-fumbles.js'

// До подтверждения заказа бросок принадлежит только открытой карточке.
// Смена состояния меняет цену, но не позволяет перебросить наличие.
export function bodyOrder(root,item,askDice,preview){
  const kind=bodyRollKind(item,0)
  if(!kind&&!item.reward)return
  const skin=kind==='skin'
  const variant=root.querySelector('[data-option=variant]')
  const total=root.querySelector('.cpTotal')
  total.insertAdjacentHTML('beforebegin',`<div class="cpFields">
    ${item.reward?'<small data-body-reward></small>':''}
    ${kind?`<div class="cpFields" data-body-check>
      ${skin?`<label class="field"><span>Число риска на 1к10</span><select data-body-risk>
        ${option('','Выберите число','')}${Array.from({length:10},(_,i)=>option(i+1,i+1)).join('')}</select></label>`:''}
      <button type="button" data-body-roll>${icon('dices')} ${skin?'Проверить риск':'Проверить наличие'} · 1к10</button>
      <label class="euCheck"><input type="checkbox" data-body-external><span>Уже определили за столом</span></label>
      <div role="status" data-body-result></div>
    </div>`:''}</div>`)
  const get=key=>root.querySelector('[data-body-'+key+']')
  const box=get('check'),risk=get('risk'),external=get('external'),roll=get('roll')
  const grade=()=>variant?Number(variant.value):undefined
  let result
  if(roll)roll.onclick=()=>{
    if(roll.disabled||box.hidden)return
    const chosen=risk&&Number(risk.value)
    askDice(skin?'Преобразование кожи · выбрано '+chosen:'Банк Тел · '+item.name,[{count:1,sides:10}],next=>{
      if(!box.isConnected||root.hidden||box.hidden)return
      const face=next(10)
      result=skin?{face,risk:chosen}:{face}
      preview()
    })
  }
  return ()=>{
    const v=grade()
    if(item.reward){
      const reward=bankReward(item,v)
      get('reward').textContent=reward?'Вознаграждение при таком состоянии · '+reward+'. Только для справки.':
        'Банк Тканей из Пробирки · двойная цена прекрасного экземпляра. Бросок не нужен.'
    }
    if(!box)return
    box.hidden=!bodyRollKind(item,v)
    if(box.hidden)return
    external.parentElement.hidden=!!result
    if(risk)risk.disabled=!!result||external.checked
    roll.disabled=external.checked||!!risk&&!risk.value
    if(!result)return {ready:external.checked}
    const {available,text}=bodyRollResult(item,v,result)
    roll.hidden=available
    if(!available)roll.textContent='Повторить поиск в другой день'
    get('result').textContent=available?text:''
    get('result').classList.toggle('cpAlert',skin&&result.risk===result.face)
    return {ready:available,roll:result}
  }
}

export function detectionDialog(item,{show,modal,askDice}){
  if(!item?.detect)return
  const target=item.detect
  show('Изменение внешности',`<div class="cpFields cpDetect">
    <div class="between wrapRow"><b>Осведомлённость · СЛ ${target}</b>
      ${button('read','Правила','book-open','plain small','cp2020/rule/sculpting')}</div>
    <label class="field"><span>ИНТ + Осведомлённость наблюдателя с бонусами</span>
      <input type="number" min="1" max="99" inputmode="numeric" required placeholder="Без кости"></label>
    <button type="button" data-spot>${icon('dices')} Бросить 1к10</button>
    <div role="status"></div>
    <div class="modalFoot row">${button('close','Закрыть','','plain')}</div>
  </div>`)
  const root=modal.querySelector('.cpDetect'),input=root.querySelector('input'),result=root.querySelector('[role=status]')
  input.oninput=()=>result.replaceChildren()
  root.querySelector('[data-spot]').onclick=()=>{
    if(!input.reportValidity())return
    const base=input.valueAsNumber
    askCPCheck(askDice,'Осведомлённость · СЛ '+target,(face,extra)=>{
      if(!modal.open||!root.isConnected||base!==input.valueAsNumber)return
      const {success,total,fumble}=checkCP(base,target,face,extra)
      result.innerHTML=`<div class="cpTotal"><strong>${success?'Изменения заметны':'Изменения не замечены'}</strong>
        <div>${base} + 1к10 (${face})${face===10?' + 1к10 ('+extra+')':''} = ${total} · СЛ ${target}</div>
        ${fumble?'<div>Сбой · 1к10 ('+fumble+') · '+fumbleHint('awareness',fumble)+'</div>':''}</div>`
    })
  }
}
