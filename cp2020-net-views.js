import {button,icon,option,esc} from './views.js'
import {isCP} from './cp2020.js'
import {catalog} from './cp2020-market.js'
import {deckSpeed,speedLabel} from './cp2020-demons.js'
import {routeValues} from './cp2020-ldl.js'
import {softwareCards} from './cp2020-software.js'
import {effectPlan} from './cp2020-net-effects.js'
import {activeDeck,netModes,netConnections,netPrograms,netPlan,resolveNet} from './cp2020-net.js'

const options=values=>Object.entries(values).map(([id,name])=>option(id,name)).join('')
const signed=n=>n<0?'− '+Math.abs(n):'+ '+n
const rollText=n=>'1к10'+(n?' '+signed(n):'')
const personal=mode=>mode==='attack'||mode==='defense'
const opposition={
  initiative:'ИНТ компьютера',detect:'Сила скрытности',stealth:'Сила обнаружения',
  wall:'Сила стены или кода',attack:'Сила защиты',defense:'Сила атаки'
}
const resultText={
  initiative:['Компьютер ходит первым','Вы ходите первым'],
  detect:['Цель скрыта','Цель обнаружена'],
  stealth:['Вас заметили','Вы остались незамеченными'],
  wall:['Преграда устояла','Преграда преодолена'],
  attack:['Защита сработала','Атака прошла'],
  defense:['Атака прошла','Вы защитились'],
  utility:['Проверка провалена','Программа сработала'],
  trace:['След потерян','След найден']
}

function fields(programs,row,custom,connections){
  const boosters=programs.filter(p=>p.params?.includes('speed'))
  const speed=deckSpeed(row?.deck,custom)
  return `<div class="cpNet cpShot cpFields">
    <div class="between wrapRow">
      ${button('read','Дека и ход','book-open','plain small','cp2020/rule/net')}
      ${button('read','Броски в Сети','book-open','plain small','cp2020/rule/netCombat')}
    </div>
    ${row?`<small>${esc(catalog.get(row.id).name)} · ${speedLabel(row.deck,custom)} · Стена данных ${row.deck.wall} · загружено программ ${programs.length}</small>`:''}
    <label class="field"><span>Проверка</span><select data-net-mode>${options(netModes)}</select></label>
    <label class="field"><span>Подключение</span><select data-net-connection>${options(connections)}</select></label>
    <small data-net-warning hidden></small>
    ${boosters.length?`<label class="field"><span>Запущенная программа · Скорость +2</span>
      <select data-net-boost>${option('','Нет')}${boosters.map(p=>option(p.id,p.name)).join('')}</select></label>`:''}
    <label class="field"><span>Своя программа</span><select data-net-program>
      ${option('','Ввести Силу вручную','')}
      ${programs.map(p=>option(p.id,p.name+(p.demon?' · '+p.demon:'')+' · '+(p.power===null?'уточните Силу':'Сила '+(p.powers?.join('/')||p.power)))).join('')}
    </select></label>
    <small data-net-note hidden></small>
    <label class="field" hidden><span>Сила для этой цели</span><select data-net-target></select></label>
    <div class="cpPair" data-net-values>
      <label class="field"><span>Скорость деки с поправками</span>
        <input data-net-speed type="number" min="${Math.min(-99,speed)}" max="99" value="${speed}"></label>
      <label class="field"><span>Сила программы</span>
        <input data-net-power type="number" min="0" max="99" inputmode="numeric"></label>
      <label class="field"><span data-net-label></span>
        <input data-net-foe type="number" min="0" max="99" inputmode="numeric"></label>
    </div>
    <div class="cpPair" data-net-person>
      <label class="field"><span>ИНТ противника</span>
        <input data-net-int type="number" min="0" max="99" inputmode="numeric"></label>
      <label class="field"><span>Интерфейс противника</span>
        <input data-net-rank type="number" min="0" max="99" inputmode="numeric"></label>
    </div>
    <label class="field"><span>Значения LDL по маршруту</span>
      <input data-net-route type="text" maxlength="500" placeholder="Например, 1 + 3 + 2" autocomplete="off"></label>
    <div role="status" data-net-preview></div>
    <div role="status" data-net-result></div>
    <div class="modalFoot row wrapRow"><button type="button" class="primary" data-net-roll disabled>${icon('dices')} Бросить</button>
      ${button('close','Закрыть','','plain')}</div>
  </div>`
}

function preview(plan,speed,boost){
  const {mode,base,opposition,power,ref,int,rank,penalty,dice,comparison}=plan
  const pieces=mode==='initiative'?['РЕФ '+ref,'скорость '+speed]:['Сила '+power]
  if(boost)pieces.push('программа +2')
  if(personal(mode))pieces.push('ИНТ '+int,'Интерфейс '+rank)
  if(penalty)pieces.push('подключение −'+Math.abs(penalty))
  if(plan.low)pieces.push('кабель низкого сопротивления +1')
  if(mode==='trace')pieces.push('сумма LDL '+opposition)
  const target=dice===2?rollText(opposition):opposition
  const condition=mode==='initiative'?'против':comparison
  return `<div class="cpTotal"><strong>${rollText(base)} ${condition} ${target}</strong>
    <div>${pieces.join(' · ')}</div></div>`
}

export function netDialog(h,{modal,show,askDice,toast},preset){
  if(!isCP(h)||h.role!=='netrunner')return toast('Проверки в Сети доступны только Нетраннеру.')
  const programs=netPrograms(h)
  show('Нетраннинг',fields(programs,activeDeck(h),softwareCards(h.software),netConnections(h)))
  const root=modal.querySelector('.cpNet')
  modal.addEventListener('close',()=>root.remove(),{once:true})
  const get=key=>root.querySelector('[data-net-'+key+']')
  const mode=get('mode'),program=get('program'),connection=get('connection'),foe=get('foe')
  const info=get('preview'),result=get('result'),roll=get('roll')
  get('route').value=routeValues(h.ldl)
  if(preset){
    mode.value=preset.mode
    foe.value=preset.foe
    const back=document.createElement('button')
    back.type='button'
    back.textContent='К крепости'
    back.onclick=preset.back
    roll.after(back)
  }else{
    result.insertAdjacentHTML('afterend',button('cpNetEffects','Эффекты программ','binary','small'))
  }
  const value=key=>get(key).valueAsNumber
  function settings(){
    const m=mode.value
    if(m==='initiative')return {mode:m,connection:connection.value,speed:value('speed'),boost:get('boost')?.value,foe:foe.valueAsNumber}
    const opts={mode:m,program:program.value}
    if(!get('power').parentElement.hidden)opts.power=value('power')
    if(!get('target').parentElement.hidden)opts.power=Number(get('target').value)
    if(opposition[m])opts.foe=foe.valueAsNumber
    if(personal(m))Object.assign(opts,{connection:connection.value,foeInt:value('int'),foeInterface:value('rank')})
    if(m==='trace')opts.route=get('route').value
    return opts
  }
  function update(){
    result.replaceChildren()
    const m=mode.value,initiative=m==='initiative'
    if(!preset)root.querySelector('[data-action="cpNetEffects"]').dataset.value=initiative||m==='defense'?'':program.value
    const p=initiative?null:programs.find(entry=>entry.id===program.value)
    if(get('boost'))get('boost').parentElement.hidden=!initiative
    connection.parentElement.hidden=!initiative&&!personal(m)
    const warning=get('warning')
    warning.hidden=!personal(m)||!['keyboard','terminal'].includes(connection.value)
    warning.textContent=connection.value==='keyboard'?'Клавиатура защищает от антиперсональных программ, кроме «Поджигателя».':'Перед броском проверьте с Рефери, действует ли программа на цель с терминалом.'
    program.parentElement.hidden=initiative||!programs.length
    get('note').hidden=!p
    get('note').textContent=p?(p.demon?'Сила Демона «'+p.demon+'» · '+p.power+'. ':'')+p.kind+' · '+p.note:''
    if(m==='stealth'&&p?.params?.includes('invisible'))get('note').textContent+=' · Невидимость +2 учтена'
    const target=get('target')
    target.parentElement.hidden=!p?.powers
    if(target.dataset.program!==program.value||!target.options.length){
      target.dataset.program=program.value
      target.innerHTML=(p?.powers||[]).map(n=>option(n,n,p.power)).join('')
    }
    get('speed').parentElement.hidden=!initiative
    get('power').parentElement.hidden=initiative||p?.power!=null
    get('label').textContent=opposition[m]||''
    foe.parentElement.hidden=!opposition[m]
    get('values').hidden=!get('values').querySelector('label:not([hidden])')
    get('person').hidden=!personal(m)
    get('route').parentElement.hidden=m!=='trace'
    roll.disabled=true
    try{
      const opts=settings()
      info.innerHTML=preview(netPlan(h,opts),opts.speed,opts.boost)
      roll.disabled=false
    }catch(error){info.textContent=error.message}
  }
  root.oninput=update
  roll.onclick=()=>{
    const opts=settings(),plan=netPlan(h,opts)
    const groups=[{sides:10,count:1,label:'Ваша кость'}]
    if(plan.dice===2)groups.push({sides:10,count:1,label:plan.mode==='initiative'?'Компьютер':'Противник'})
    askDice(netModes[plan.mode],groups,next=>{
      const face=next(10),other=plan.dice===2?next(10):null
      const {success,total,opposingTotal}=resolveNet(h,opts,face,other)
      const title=success===null?'Ничья · порядок определяет Рефери':resultText[plan.mode][Number(success)]
      const left=face+(plan.base?' '+signed(plan.base):'')+' = '+total
      const right=other?other+' '+signed(plan.opposition)+' = '+opposingTotal:opposingTotal
      result.innerHTML=`<div class="cpTotal"><strong>${title}</strong><div>${left} против ${right}</div></div>`
      if(!success&&opts.mode==='wall'&&catalog.has(opts.program)){
        const {noise}=effectPlan(opts.program)
        if(noise===1)result.insertAdjacentHTML('beforeend','<b>Поднята тревога.</b>')
        else if(noise){
          const alarm=document.createElement('button')
          alarm.type='button'
          alarm.textContent='Проверить тревогу · 1к10'
          alarm.onclick=()=>askDice('Тревога · '+noise+'–10',[{count:1,sides:10}],roll=>{
            const n=roll(10)
            alarm.replaceWith('1к10 ('+n+') · '+(n>=noise?'Тревога':'Без тревоги'))
          })
          result.append(alarm)
        }
      }
    })
  }
  update()
}
