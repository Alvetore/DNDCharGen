import {button,esc,icon} from './views.js'
import {roles} from './red.js'
import {audiences,earnWeek,faceBase,faceOff,keyEvent,recognized,recordEvent,undoEvent,undoWeek,weeklyJob,weekResult} from './red-reputation.js'
import {moraleRank} from './red-hq.js'

const action=(op,title,symbol='dices')=>button('redReputation',title,symbol,'small',op)
const select=(key,title,options)=>`<label class="field"><span>${title}</span>
  <span class="select"><select data-rep="${key}">${options}</select>${icon('chevron-down',16)}</span></label>`
const result=(total,text)=>`<div class="diceResult row" role="status"><b>${total}</b><div>${text}</div></div>`
const eventLine=e=>`<b>${e.level}</b> · ${esc(e.text)}${e.coward?' · трусость':''}`
function weekLine(row){
  const {role,rank,die,month,second}=row,job=weekResult(row)
  return `<b>+${job.pay} eb</b> · ${job.title}<small>Месяц ${month} · ${roles[role][0]} · ранг ${rank} · к6 (${die}${second?', '+second:''})</small>`
}
function printed(h,key){
  const {events,weeks}=h.reputationLog
  if(!events.length&&!weeks.length)return ''
  return `<div class="redReputation">
    ${key?`<p>Ключевое событие · ${eventLine(key)}</p>`:''}
    ${events.length&&events.at(-1)!==key?`<p>Последнее событие · ${eventLine(events.at(-1))}</p>`:''}
    ${weeks.length?`<p>Последняя подработка · ${weekLine(weeks.at(-1))}</p>`:''}
  </div>`
}
function journal(rows,line,undo){
  if(!rows.length)return ''
  return `<div class="redRepJournal">
    <ol>${rows.slice().reverse().map(row=>`<li>${line(row)}</li>`).join('')}</ol>
    ${action(undo,undo==='undoWeek'?'Отменить подработку':'Отменить событие','rotate-ccw')}
  </div>`
}
function hustle(h,d){
  const options=Object.entries(d.ranks).map(([role,rank])=>
    `<option value="${role}">${roles[role][0]} · ранг ${rank}</option>`).join('')
  return `<details class="redHustle">
    <summary>Подработка · 7 дней ${icon('chevron-down',16)}</summary>
    <small>Одна роль за полную неделю. Заработок поступит в кошелёк. Игровой месяц меняется в разделе жилья. Стр. 384–388.</small>
    ${select('role','Роль на эту неделю',options)}
    <label class="redRepTick"><input type="checkbox" data-rep="week" required>Выделено семь свободных дней подряд</label>
    ${action('hustle',moraleRank(h)>=8?'Обе выплаты · 2к6':moraleRank(h)>=6?'Выбрать задание · 2к6':'Заработок · 1к6','hand-coins')}
    ${journal(h.reputationLog.weeks,weekLine,'undoWeek')}
  </details>`
}
function confrontation(h,d){
  const {reputation}=faceBase(h,d)
  const rep=reputation<0?'− '+Math.abs(reputation):'+ '+reputation
  return 'КРУТ '+d.effective.КРУТ+' '+rep+' за репутацию'+(d.penalty?' − '+d.penalty+' (штрафы)':'')
}
export function reputationView(h,d,print=false){
  const key=keyEvent(h)
  if(print)return printed(h,key)
  const levels=audiences.map((name,i)=>i?`<option value="${i}" ${i===h.reputation?'selected':''}>${i} · ${name}</option>`:'').join('')
  return `<details class="redReputation">
    <summary>Репутация и разборки ${icon('chevron-down',16)}</summary>
    <strong>${h.reputation} · ${audiences[h.reputation]}</strong>
    ${key?`<p>Ключевое событие · ${eventLine(key)}</p>`:''}
    <small>При первой встрече собеседник слышал о вас, если на к10 выпало меньше уровня репутации. Стр. 193.</small>
    ${action('recognize','Первая встреча · 1к10')}
    <h4>Разборка</h4>
    <small>КРУТ ${key?.coward?'−':'+'} ${h.reputation} за репутацию + 1к10. Общие штрафы учитываются при броске. При ничьей ничего не происходит. Стр. 194.</small>
    <div class="redRepRow">
      <label class="field"><span>Итог соперника</span><input type="number" step="1" data-rep="opponent" placeholder="По желанию"></label>
      ${action('face','Разборка · 1к10')}
    </div>
    <h4>События репутации</h4>
    <small>Уровень назначает рефери. Более высокий заменяет текущий. При равном уровне можно описать ещё не записанное ключевое событие.</small>
    <label class="field"><span>Что произошло</span><input data-rep="text" maxlength="240" required></label>
    ${select('level','Уровень события',levels)}
    <label class="redRepTick"><input type="checkbox" data-rep="coward">Трусость · если событие ключевое, репутация вычитается при разборке</label>
    ${action('add','Записать событие','plus')}
    ${journal(h.reputationLog.events,eventLine,'undoEvent')}
  </details>`+hustle(h,d)
}

const defeated='Проигравший отступает или получает −2 ко всем действиям против победителя, пока не победит его хотя бы раз.'
function showdown(h,d,opponent,tools){
  const {base}=faceBase(h,d)
  tools.askDice('Разборка',[{count:1,sides:10,bonus:base}],roll=>{
    const die=roll(10),outcome=faceOff(h,d,die,opponent)
    const label={win:'Победа',loss:'Поражение',tie:'Ничья · ничего не происходит'}
    const text=outcome.result?label[outcome.result]+' · у соперника '+opponent:'Сравните с итогом соперника. При ничьей ничего не происходит.'
    tools.show('Разборка',result(outcome.total,confrontation(h,d)+' + к10 ('+die+')')+
      `<p>${text}</p>${outcome.result==='tie'?'':`<p>${defeated} Учитывайте этот штраф вручную.</p>`}`)
  })
}
export function changeReputation(h,d,target,tools){
  const op=target.dataset.value
  const panel=target.closest('.redReputation,.redHustle')
  const field=key=>panel.querySelector('[data-rep="'+key+'"]')
  const finish=message=>{
    const role=field('role')?.value
    tools.done(message)
    // После перерисовки оставляем журнал открытым и сохраняем выбранную роль.
    const next=target.ownerDocument?.querySelector(role?'#editor .redHustle':'#editor .redReputation')
    if(!next)return
    next.open=true
    if(role)next.querySelector('[data-rep=role]').value=role
    const focus=next.querySelector('[data-value="'+op+'"]')||next.querySelector('summary')
    focus.focus({preventScroll:true})
  }
  if(op==='hustle'){
    if(!field('week').reportValidity())return
    const role=field('role').value
    const morale=moraleRank(h)
    function pay(die,second){
      const job=earnWeek(h,role,die,second)
      if(job.error)return tools.show('Подработка',`<p>${job.error}</p>`)
      finish()
      tools.show('Подработка · '+roles[role][0],result('+'+job.pay+' eb',job.title)+
        `<p>7 дней · ранг ${d.ranks[role]} · к6 (${die}${second?', '+second:''})</p><p>В кошельке ${h.money} eb.</p>`)
    }
    tools.askDice('Подработка · '+roles[role][0],[{count:morale>=6?2:1,sides:6}],roll=>{
      const die=roll(6)
      if(morale<6)return pay(die)
      const second=roll(6)
      if(morale>=8)return pay(die,second)
      tools.show('Моральный буст · выберите задание',`<div class="exportGrid">${[die,second].map(face=>{
        const job=weeklyJob(role,d.ranks[role],face)
        return `<button type="button" data-week-die="${face}">к6 (${face}) · ${job.title} · ${job.pay} eb</button>`
      }).join('')}</div>`)
      for(const btn of target.ownerDocument.querySelectorAll('#modal [data-week-die]'))btn.onclick=()=>pay(+btn.dataset.weekDie)
    })
  }else if(op==='undoWeek')finish(undoWeek(h)||'Подработка отменена.')
  else if(op==='add'){
    if(!field('text').reportValidity())return
    const error=recordEvent(h,field('text').value,+field('level').value,field('coward').checked)
    if(error)return tools.show('Репутация',`<p>${error}</p>`)
    finish('Событие записано · репутация '+h.reputation)
  }else if(op==='undoEvent')finish(undoEvent(h)||'Событие отменено · репутация '+h.reputation)
  else if(op==='recognize'){
    tools.askDice('Первая встреча · к10 < '+h.reputation,[{count:1,sides:10}],roll=>{
      const die=roll(10)
      tools.show('Первая встреча',result(die,recognized(h.reputation,die)?'О вас уже слышали':'О вас не слышали')+
        `<p>Репутация ${h.reputation} · нужно меньше ${h.reputation}.</p>`)
    })
  }else if(op==='face'){
    const input=field('opponent')
    if(!input.reportValidity())return
    const opponent=input.value===''?undefined:input.valueAsNumber
    if(opponent!==undefined&&!Number.isSafeInteger(opponent))return tools.show('Разборка','<p>Введите целый итог соперника.</p>')
    showdown(h,d,opponent,tools)
  }
}
