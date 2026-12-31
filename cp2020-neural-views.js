import {button,esc,option} from './views.js'
import {calculateCP,checkCP} from './cp2020.js'
import {skills} from './cp2020-data.js'
import {styles} from './cp2020-martial.js'
import {catalog} from './cp2020-market.js'
import {chipChange,chipTopics,directLinks,speedChange,visualPlan} from './cp2020-neural.js'
import {askCPCheck} from './cp2020-check-views.js'

const buy=(id,label)=>button('cpMarket',label,'backpack','small',id,'data-qty="1"')
const guide=(key,label)=>button('read',label,'book-open','plain small','cp2020/rule/'+key)
const close=()=>button('close','Закрыть','','plain')
export function linkField(h,target){
  const gun=target==='gun'
  if(!h.inventory.some(r=>gun?['c-smartgun-link','cb-limblink'].includes(r.id):r.id==='c-vehicle-link'))return ''
  const choices=directLinks(h.inventory,calculateCP(h).neural,target)
  const help=guide('connectors','Условия подключения')
  if(!choices.size)return `<small>Нет доступного подключения. Проверьте комплект и свободные разъёмы. ${help}</small>`
  return `<label class="field"><span>${gun?'Умное оружие':'Кибертранспорт'} · прямое подключение</span>
    <select data-link>${option('','Без подключения','')}${Array.from(choices,([id,v])=>option(id,v.name+' · +'+v.bonus)).join('')}</select>
    </label><small>Выберите кабель только при подключении к совместимой технике. ${help}</small>`
}
const status=n=>'Разъёмы '+Math.min(n.used,n.slots)+' / '+n.slots+' · работают '+n.running+' / ИНТ '+n.int+
  (n.used>n.slots?' · без разъёма '+(n.used-n.slots):'')
function speedText({processor,turns}){
  if(!processor)return 'нужен нейропроцессор'
  if(turns===undefined)return 'готов к запуску'
  if(turns===0)return 'готов к повторному запуску'
  const n=Math.abs(turns)
  return (turns<0?'до включения · ':'+3 к инициативе · ещё ')+n+(n===1?' ход':n===5?' ходов':' хода')
}
function chipName(c){
  const name=c.item.chip.skill?skills[c.item.chip.skill].name:c.item.name
  return name+(c.topic?' · '+(c.item.chip.skill==='martialArts'?styles[c.topic].name:c.topic):'')
}
function chipText(c){
  const required=c.level*(c.hours==null?2:1)
  const progress=c.item.chip.type==='reflex'?' · практика '+Math.min(required,c.days)+' / '+required+' дн.':''
  return (c.reason||(c.rank?'работает +'+c.rank:progress?'идёт адаптация':'работает'))+progress+
    (c.pack?' · сжатие №'+c.pack:'')+(c.hours!=null?' · отработано '+c.hours+' / 24 ч':'')
}
export function chipDetails(c){
  const topic=c.item.chip.skill==='martialArts'?styles[c.topic]?.name:c.topic
  return (topic?topic+' · ':'')+chipText(c)
}
export function neuralSummary(n,print=false){
  const speed=n.speed>=0?'Сандевистан · '+speedText(n):''
  const paused=n.chips.some(c=>c.mode==='on'&&c.reason)
  const chips=n.chips.length?'Чипсет · '+n.running+' / '+n.int+(paused?' · проверьте чипы':''):''
  if(!print)return (speed?button('cpNeural',speed,'zap','small','speed'):'')+
    (chips?button('cpNeural',chips,'binary','small','chips'):'')
  const rows=n.chips.filter(c=>c.mode!=='out'||c.days||c.topic||c.pack||c.hours!=null)
  return (speed?'<p>'+speed+'</p>':'')+(rows.length?'<p>'+status(n)+'<br>'+
    rows.map(c=>esc(chipName(c))+' +'+c.level+' · '+chipText(c)).join('<br>')+'</p>':'')
}

function speedPanel(n,initiative){
  return `<div class="cpInset" role="status"><b>${speedText(n)}</b><p>Инициатива +${initiative}</p></div>
    ${n.processor?`<button type="button" class="primary" data-speed="${n.turns?'turn':'start'}">
      ${n.turns?'Прошёл ход':n.turns===0?'Повторная команда · 2 хода':'Дать команду · 1 ход'}</button>`:buy('c-neural-processor','Нейропроцессор')}
    <small>После ожидания действует пять полных ходов. Отмечайте каждый прошедший ход один раз. Бросок инициативы не двигает счётчик.</small>
    <div class="row wrapRow">${n.turns!==undefined?'<button type="button" data-speed="reset" class="small">Новая сцена · сбросить</button>':''}
    ${guide('boosters','Ускорители рефлексов')}</div>`
}

function enhancements(n,c){
  if(!c.item.chip.skill)return ''
  const compress=n.compression&&c.level<3
  const feedback=n.feedback&&c.item.chip.type==='reflex'
  if(!compress&&!feedback)return ''
  const packs=[...n.packs].map(([id,group])=>option(id,'№'+id+' · '+group.members.map(chipName).join(', '),c.pack))
  if(n.packs.size<n.compression&&!c.pack){
    let id=1
    while(n.packs.has(id))id++
    packs.push(option(id,'Новый чип №'+id))
  }
  return `${compress?`<label class="field"><span>Сжатие памяти</span>
    <select data-pack>${option('','Отдельный чип',c.pack||'')}${packs.join('')}</select></label>
    <small>До трёх навыков одного типа суммарно до +3. Весь чип включается, выключается и извлекается вместе.</small>`:''}
    ${feedback?`<label class="field"><span>Улучшенная обратная связь · часы работы</span>
    <select data-hours>${option('','Обычная адаптация',c.hours??'')}
      ${Array.from({length:25},(_,i)=>option(i,i+' / 24 ч'+(i===24?' · ресурс исчерпан':''),c.hours)).join('')}</select></label>
    <small>С улучшением нужен один день практики за уровень. Отмечайте часы работы отдельно. Через 24 часа чип перестаёт действовать.</small>`:''}
    ${guide('chipOptions','Сжатие и практика')}`
}

function chipPanel(n,c){
  const {skill,type}=c.item.chip
  const label=chipTopics[skill]
  const topic=skill==='martialArts'?`<select data-topic>${option('','Выберите школу',c.topic)}${Object.entries(styles).map(([id,s])=>option(id,s.name,c.topic)).join('')}</select>`:
    `<input data-topic maxlength="70" value="${esc(c.topic)}">`
  return `<div class="between wrapRow"><b>${status(n)}</b>${guide('chipset','Правила чипсета')}</div>
    <label class="field"><span>Чип из инвентаря</span><select data-chip-select>${n.chips.map((v,i)=>
      option(v.index,(i+1)+'. '+chipName(v)+' +'+v.level+' · '+(v.reason||'включён'),c.index)).join('')}</select></label>
    <div class="cpInset"><b>${esc(c.item.name)} · +${c.level}</b><p>${chipText(c)}</p></div>
    ${label?`<label class="field"><span>${label}</span>${topic}</label>`:''}
    ${enhancements(n,c)}
    <div class="${type==='reflex'?'cpPair':'cpFields'}"><label class="field"><span>Подключение</span><select data-chip-mode>
      ${option('out','Извлечён',c.mode)}${option('off','Выключен',c.mode)}${option('on','Включён',c.mode)}
    </select></label>
    ${type==='reflex'?'<label class="field"><span>Полных дней практики</span><select data-days></select></label>':''}</div>
    <div role="status" data-preview></div>
    <button type="button" class="primary" data-apply>Применить</button>
    ${type==='visual'&&!c.reason?visualPanel(c):''}
    <small>Смена чипа занимает один ход. Выключенный чип остаётся в разъёме. При падении ИНТ первыми работают чипы в начале списка.</small>
    ${n.plugs?'<small>Интерфейсные разъёмы · '+n.plugs+'. Оставьте свободное место под каждый кабель.</small>':''}
    <div class="row wrapRow">
      ${!n.processor?buy('c-neural-processor','Нейропроцессор'):''}
      ${n.used>=n.slots?buy('c-chip-sockets','Разъёмы для чипсета')+buy('c-interface-plugs','Интерфейсные разъёмы'):''}
      ${type==='visual'&&!n.optics?(n.upgrade?buy('c-display','Всплывающее окно для обновления'):n.display?
        buy('cb-times-square-upgrade','Обновить TimesSquare'):buy('cb-times-square-plus','TimesSquare Plus')):''}
      ${c.item.id==='cb-chip-visual-rocker'&&!n.audio?buy('c-cyberaudio','Кибераудио для песен'):''}
    </div>`
}

function visualPanel(c){
  return `<div class="cpInset cpFields" data-visual>
    <b>TimesSquare Plus · распознавание</b>
    <label class="field"><span>Задача</span><select data-dc>
      ${['Легко','Средне','Сложно','Очень сложно'].map((label,i)=>option(10+i*5,'СЛ '+(10+i*5)+' · '+label,15)).join('')}
    </select></label><div data-task></div>
    <label class="field"><span>Подходящее знание · только ранг</span><select data-knowledge>
      ${Array.from({length:11},(_,i)=>option(i,'+'+i,0)).join('')}
    </select></label>
    <small>${esc(c.item.note)}</small>
    <button type="button" data-roll>Распознать</button>
    <div role="status" data-result></div></div>`
}

export function neuralDialog(h,value,tools){
  const {show,modal,askDice,render,toast}=tools
  const speed=value==='speed'
  let previous
  function open(selected){
    const d=calculateCP(h),n=d.neural
    const c=n.chips.find(v=>v.index===selected)??n.chips[0]
    const inventory=h.inventory,index=speed?n.speed:c?.index,row=inventory[index]
    if(!row)return modal.close()
    show(speed?'Сандевистан':'Чипсет',`<div class="cpFields cpNeural">
      ${speed?speedPanel(n,d.initiative):chipPanel(n,c)}
      <div class="row wrapRow">${previous?'<button type="button" data-undo>Отменить изменение</button>':''}${close()}</div></div>`)
    const root=modal.querySelector('.cpNeural'),get=key=>root.querySelector('[data-'+key+']')
    function valid(){
      return modal.open&&root.isConnected&&h.inventory===inventory&&inventory[index]===row
    }
    function commit(next){
      if(!valid())return
      previous=inventory
      h.inventory=next
      render()
      open(index)
    }
    if(previous)get('undo').onclick=()=>{
      if(!valid())return
      h.inventory=previous
      previous=null
      render()
      open(index)
    }
    if(speed){
      for(const control of root.querySelectorAll('[data-speed]'))control.onclick=()=>{
        try{
          const next=inventory.slice()
          next[index]=speedChange(row,control.dataset.speed,n.processor)
          commit(next)
        }
        catch(error){toast(error.message)}
      }
      return
    }
    const choose=get('chip-select'),apply=get('apply'),info=get('preview')
    const topic=get('topic'),days=get('days'),mode=get('chip-mode'),roll=get('roll')
    const pack=get('pack'),hours=get('hours')
    choose.onchange=()=>{previous=null;open(Number(choose.value))}
    function update(){
      const data={mode:mode.value,days:days?Number(days.value):0,topic:topic?.value.trim()||''}
      if(pack?.value)data.pack=Number(pack.value)
      if(hours?.value)data.hours=Number(hours.value)
      const changed=data.mode!==c.mode||data.days!==c.days||data.topic!==c.topic||data.pack!==c.pack||data.hours!==c.hours
      if(roll)roll.disabled=changed||!!get('task').dataset.error
      apply.disabled=true
      try{
        const {inventory:next,preview}=chipChange(inventory,n,index,data,catalog)
        const skill=c.item.chip.skill
        const own=skill==='martialArts'&&data.topic!==h.school?h.extraStyles[data.topic]:h.ranks[skill]
        const effect=preview.rank&&!preview.reason?'Для проверок · чип +'+preview.rank+' · свой ранг +'+(own||0):
          !preview.reason&&days?'До первого уровня действует собственный навык.':chipText(preview)
        info.textContent=changed?'После изменения · '+effect:skill&&!preview.reason?effect:''
        apply.disabled=!changed
        return next
      }catch(error){info.textContent=error.message}
    }
    function practice(){
      if(!days)return
      const step=hours?.value?1:2
      const value=days.value||c.days
      days.innerHTML=Array.from({length:2*c.level+1},(_,i)=>option(i,i+' дн. · +'+Math.min(c.level,Math.floor(i/step)),value)).join('')
    }
    if(days){
      practice()
      days.onchange=update
    }
    if(hours)hours.onchange=()=>{practice();update()}
    if(pack)pack.onchange=()=>{
      const group=n.packs.get(Number(pack.value))
      const joining=group&&Number(pack.value)!==c.pack
      mode.disabled=!!joining
      mode.value=group?.mode??c.mode
      if(hours){
        hours.disabled=!!joining
        hours.value=(group?group.hours:c.hours)??''
        practice()
      }
      update()
    }
    if(topic)topic.oninput=update
    mode.onchange=update
    apply.onclick=()=>{
      const next=update()
      if(next&&!apply.disabled)commit(next)
    }
    update()
    if(roll){
      const result=get('result')
      function describe(){
        const task=get('task')
        result.replaceChildren()
        try{
          const {target,base}=visualPlan(n,index,Number(get('dc').value),Number(get('knowledge').value))
          task.textContent=target
          delete task.dataset.error
          roll.textContent='Распознать · 1к10 + '+base
          roll.disabled=!apply.disabled
        }catch(error){
          task.textContent=error.message
          task.dataset.error='1'
          roll.textContent='Распознать'
          roll.disabled=true
        }
      }
      get('dc').onchange=get('knowledge').onchange=describe
      describe()
      roll.onclick=()=>{
        if(!valid()||roll.disabled)return
        try{
          const plan=visualPlan(n,index,Number(get('dc').value),Number(get('knowledge').value))
          const {base,difficulty,level,knowledge,target}=plan
          askCPCheck(askDice,'Распознавание · база '+base+' · СЛ '+difficulty,(face,extra)=>{
            if(!valid())return
            const {total,success,fumble}=checkCP(base,difficulty,face,extra)
            result.textContent=(success?'Успех':'Неудача')+' · '+total+' против '+difficulty+
              ' · ИНТ '+n.int+' + чип '+level+' + знания '+knowledge+' + 1к10 ('+face+')'+
              (fumble?' · сбой '+fumble:extra?' + 1к10 ('+extra+')':'')+(success?'. '+target:'')
          })
        }catch(error){toast(error.message)}
      }
    }
  }
  open(Number(value))
}
