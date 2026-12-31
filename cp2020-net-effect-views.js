import {button,esc,option,icon} from './views.js'
import {catalog} from './cp2020-market.js'
import {netPrograms} from './cp2020-net.js'
import {effectDemon,effectPlan,effectText,addEffect,nextEffectDice,nextNetRound} from './cp2020-net-effects.js'

const all=[...catalog.values()].filter(item=>item.group==='Программы').sort((a,b)=>a.name.localeCompare(b.name,'ru'))
export function netSummary(log,print=false){
  if(!log)return ''
  return `<h4>Эффекты программ · раунд ${log.round}</h4>
    ${log.entries.map((row,i)=>`<div class="cpFortRow">
      <span>${esc(effectText(row,log.round))}</span>
      ${print?'':`<button type="button" class="small plain" data-fx-remove="${i}">Убрать</button>`}
    </div>`).join('')}`
}

export function effectsDialog(h,initial,{show,modal,askDice,render,toast}){
  const own=netPrograms(h)
  const history=[]
  show('Эффекты программ',`<div class="cpEffects cpShot cpFields">
    <div class="between wrapRow">${button('cpNet','Нетраннинг','dices','small plain')}
      ${button('read','Правила','book-open','small plain','cp2020/rule/netEffects')}</div>
    <label class="field"><span>Источник эффекта</span><select data-fx-source>
      ${own.length?option('own','Свои программы'):''}${option('all','Все программы · в том числе чужие')}
    </select></label>
    <label class="field"><span>Программа</span><select data-fx-program></select></label>
    <small data-fx-note></small>
    <label class="field"><span>Цель или пометка</span><input type="text" maxlength="80" data-fx-target></label>
    <button type="button" data-fx-roll class="primary"></button>
    <div role="status" data-fx-result></div>
    <small>Записывайте эффекты после проверки. Ранения, характеристики и состояние программ измените отдельно по решению Рефери.</small>
    <div class="cpFields" data-fx-log></div>
    <div class="modalFoot row">
      <button type="button" data-fx-next>Следующий раунд</button>
      <button type="button" data-fx-undo>Отменить</button>${button('close','Закрыть','','plain')}
    </div></div>`)
  const root=modal.querySelector('.cpEffects')
  const get=k=>root.querySelector('[data-fx-'+k+']')
  const source=get('source'),program=get('program'),target=get('target'),result=get('result'),log=get('log')
  function selected(){
    const id=program.value,demon=source.value==='own'?effectDemon(h,id):null
    if(catalog.has(id))return {id,demon}
    const p=own.find(p=>p.id===id)
    const note=[p.kind,'Сила '+p.power,p.note].filter(Boolean).join(' · ')
    return {id:'custom',demon,custom:{name:p.name,note}}
  }
  function select(id){
    const choices=source.value==='own'?own:all
    program.innerHTML=choices.map(p=>option(p.id,p.name+(p.demon?' · '+p.demon:''),id)).join('')
    preview()
  }
  function preview(){
    const {id,demon,custom}=selected()
    const item=custom??catalog.get(id),parent=catalog.get(demon)
    const p=effectPlan(id,demon,custom)
    get('note').textContent=(parent?'Сила Демона · '+parent.fields.Сила+'. ':'')+item.note+
      (p.noise>1?' Тревога на '+p.noise+'–10 при запуске, даже при неудаче (с. 153).':'')
    const dice=p.dice.map(g=>g.count+'к'+g.sides).join(' и ')
    get('roll').textContent=dice?'Бросить · '+dice:'Показать'
    result.replaceChildren()
  }
  function update(){
    result.replaceChildren()
    log.innerHTML=netSummary(h.netLog)
    get('next').disabled=!h.netLog
    get('undo').disabled=!history.length
  }
  function commit(value){
    history.push(h.netLog)
    if(history.length>50)history.shift()
    h.netLog=value
    render()
    update()
  }
  source.onchange=()=>select(program.value)
  program.onchange=preview
  target.oninput=()=>result.replaceChildren()
  get('roll').onclick=()=>{
    const options={...selected(),target:target.value.trim()}
    const plan=effectPlan(options.id,options.demon,options.custom)
    const before=h.netLog
    askDice((options.custom??catalog.get(options.id)).name,plan.dice,roll=>{
      let next
      try{next=addEffect(before,options,roll)}catch(err){return toast(err.message)}
      result.innerHTML=`<div class="cpTotal"><strong>${esc(effectText(next.entries.at(-1),next.round))}</strong></div>
        <button type="button" class="wide" data-fx-record>${icon('plus')} В журнал</button>`
      get('record').onclick=()=>{
        if(h.netLog!==before)return toast('Журнал изменился. Повторите расчёт.')
        commit(next)
      }
    })
  }
  get('next').onclick=()=>{
    const before=h.netLog
    askDice('Эффекты · раунд '+(before.round+1),nextEffectDice(before),roll=>{
      try{commit(nextNetRound(before,roll))}catch(err){toast(err.message)}
    })
  }
  log.onclick=e=>{
    const button=e.target.closest('[data-fx-remove]')
    if(!button)return
    const entries=h.netLog.entries.filter((_,i)=>i!==Number(button.dataset.fxRemove))
    commit(entries.length?{...h.netLog,entries}:null)
  }
  get('undo').onclick=()=>{
    h.netLog=history.pop()
    render()
    update()
  }
  select(initial)
  update()
}
