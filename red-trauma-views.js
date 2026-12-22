import {icon,button} from './views.js'
import {neckProtection} from './red-black-actions.js'
import {askRedCheck} from './red-check.js'
import {hasMaintenance} from './red-housing.js'
import {injuries,traumaZones,addInjury,treatInjury,deathSave,stabilizationDC,stabilize,endDay,injuryScale,dailyRecovery} from './red-trauma.js'

const action=(value,title,symbol='',disabled=false,urgent=false)=>button('redTrauma',title,symbol,urgent?'small redUrgent':'small',value,disabled?'disabled':'')
const controls=(...html)=>`<div class="redTraumaActions">${html.join('')}</div>`
const zones=Object.entries(traumaZones)
export function pendingTraumaLinks(h){
  return zones.map(([zone,label])=>h.trauma.pending[zone]?
    button('jump','Травмы · '+label+' · '+h.trauma.pending[zone],'heart-pulse','small redUrgent','trauma','data-injury-zone="'+zone+'"'):'').join('')
}
const choose=(field,title,options)=>`<label class="select"><select data-red-trauma="${field}" aria-label="${title}">
  ${options}</select>${icon('chevron-down',15)}</label>`
const remaining=(h,zone)=>[...injuries.values()].filter(row=>zone===row.zone&&!Object.hasOwn(h.trauma.wounds,row.key))

function treatment(row,penetrating=false){
  const aid=penetrating&&row.cure?'':row.aid
  const text=`<small>${aid?'Быстрая помощь · '+aid+'. ':''}${row.cure?'Лечение · '+row.cure:'Быстрая помощь излечивает травму'}.</small>`
  return penetrating?text.replace(/СЛ(\d+)/g,(_,n)=>'СЛ'+(+n+2)):text
}
const firstAid=['Первая помощь','Парамедицина']
function skillSelect(d,row){
  const names=!row?firstAid:row.cure?['Парамедицина','Кибертехника']:[...firstAid,'Кибертехника']
  return choose('aid','Навык для проверки',names.map(name=>
    `<option value="${name}">${name} · ${d.bases[name]}</option>`).join(''))
}
function injuryCard(h,d,row,patched,print){
  const {name,zone,total,key,dc,cure}=row
  const scale=injuryScale(h,key)
  const effect=!scale?'Импланты блокируют эффект травмы.':
    scale===2?'MonoVision · −8 к дальнобойным атакам и Восприятию на зрение. Штраф к спасброску от смерти +2.':row.effect
  return `<div class="redTraumaCard">
    <strong>${name}</strong> · ${traumaZones[zone]} · ${total}
    ${patched?'<p>Эффект снят до конца дня.</p>':`<p>${effect}</p>`}
    ${treatment(row)}
    ${print?'':`<details data-red-panel="aid-${key}"><summary>Помощь и лечение ${icon('chevron-down',16)}</summary>
      ${dc&&!patched?`<p>Самопомощь · 1 минута. Для импланта можно выбрать Кибертехнику.</p>
        ${controls(skillSelect(d,row),action('quick:'+key,'СЛ'+dc,'dices'))}
        ${controls(action('relieve:'+key,'Отметить быструю помощь','check'))}`:''}
      ${cure?'<p>Лечение занимает 4 часа. Его проводит другой персонаж. Для импланта можно использовать Кибертехнику с той же СЛ.</p>':''}
      ${controls(action('heal:'+key,cure?'Отметить лечение':'Убрать из листа','check'))}
    </details>`}
  </div>`
}
function injuryPicker(h){
  const groups=zones.map(([zone,label])=>({zone,label,rows:remaining(h,zone)}))
  const choices='<option value="">Выбрать травму вручную</option>'+groups.map(({label,rows})=>
    `<optgroup label="${label}">${rows.map(row=>
      `<option value="${row.key}">${label} · ${row.total} · ${row.name}</option>`).join('')}</optgroup>`).join('')
  return `<p>Критическая травма · бросьте 2к6 или выберите травму. ${h.street.doses.berserker?'Берсеркер блокирует потерю 5 ПЗ.':h.fbc?'При иммунитете ПКТ травма и потеря 5 ПЗ отменяются без переброса.':'Герой теряет 5 ПЗ, даже если броня выдержала.'}</p>
    ${controls(...groups.map(({zone,label,rows})=>{
      const count=h.trauma.pending[zone]
      return action('roll:'+zone,label+' · 2к6'+(count?' · осталось '+count:''),'dices',!rows.length,count)
    }))}
    ${neckProtection(h)}
    ${controls(choose('injury','Выбрать травму вручную',choices),action('add','Добавить','plus',Object.keys(h.trauma.wounds).length===injuries.size))}
    <label class="redTraumaSkip"><input type="checkbox" data-red-trauma="skip">Потеря 5 ПЗ уже учтена</label>`
}
function care(h,d,print){
  const state=h.trauma,dc=stabilizationDC(d)
  if(state.failed)return `<p class="redAlert">Персонаж погиб. Спасбросок от смерти провален.</p>
    ${print?'':controls(action('undo','Отменить ошибочный бросок','rotate-ccw'))}`
  const resting=state.stable&&d.current>0&&h.damage>0
  const w=h.workshop,medicine=w&&(w.antibiotics||w.surge||w.stimUsed||w.speedhealUsed)
  return `${d.current?'':`<p class="redAlert">В начале хода · 1к10 + ${d.trauma.death} &lt; ТЕЛО ${d.gear.body}. На 10 всегда провал.</p>
      ${print?'':controls(action('save','Спасбросок от смерти','dices'))}`}
    ${resting?`<p>Стабилизирован · ${hasMaintenance(h)?'за сутки отдыха +'+dailyRecovery(h,d)+' ПЗ':'для восстановления нужен хороший полуфабрикат или лучше'}.</p>`:
      h.damage?`<p>Стабилизация · СЛ${dc} за действие.</p>
      ${print?'':controls(skillSelect(d),action('aid','СЛ'+dc,'dices'))+controls(action('rescue','Уже стабилизирован','check'))}`:''}
    ${medicine?'<small>При завершении суток обновятся сроки фармацевтических препаратов.</small>':''}
    ${!print&&(resting||medicine||h.acpa?.minutes||h.acpa?.fatigue||Object.values(state.wounds).includes(true))?
      controls(action('rest','Сутки отдыха'),action('expire',resting?'Перенапряжение':'Конец дня')):''}`
}
export function traumaSummary(h,d){
  const {pending,wounds,stable,failed}=h.trauma
  const count=pending.head+pending.body
  const urgent=count||!d.current||failed
  const title=failed?'Спасбросок провален':!d.current?'Травмы и спасбросок':count?'Травмы':
    Object.keys(wounds).map(key=>injuries.get(key).name).join(' · ')||'Без критических травм'
  const careStatus=!urgent&&h.damage?(stable?' · стабилизирован':' · стабилизация СЛ'+stabilizationDC(d)):''
  return `<details class="redFold redWounds" data-part="trauma" data-red-panel="trauma" ${urgent?'open':''}>
    <summary class="${urgent?'redUrgent':''}"><span>${title}${count?' · добавить '+count:''}${careStatus}</span>${icon('chevron-down',16)}</summary>
    <small>Тяжёлое ранение при ПЗ &lt; ${d.threshold} · Спасбросок от смерти &lt; ${d.gear.body-d.trauma.death}</small>
    <div id="redCare">${traumaView(h,d)}</div>
  </details>`
}
export function traumaView(h,d,print=false){
  const state=h.trauma,rows=Object.entries(state.wounds),{walking,death}=d.trauma
  return `<div class="redTrauma">
    ${death?`<p>Штраф к спасброску от смерти <strong>+${death}</strong></p>`:''}
    ${zones.map(([zone,label])=>state.pending[zone]?`<p class="redAlert">Удар при 0 ПЗ · ${label}. Добавьте травмы · ${state.pending[zone]}.</p>`:'').join('')}
    ${care(h,d,print)}
    ${walking&&!print&&!state.failed?controls(action('walk','Пешком дальше 4 м · −'+walking+' ПЗ','heart-pulse')):''}
    ${rows.length?rows.map(([key,patched])=>injuryCard(h,d,injuries.get(key),patched,print||state.failed)).join(''):'<p>Нет критических травм.</p>'}
    ${rows.length&&!print?'<small>Учитываются штрафы ко всем действиям, к атакам, СКО и спасброскам, а также множитель урона в голову. Ситуативные эффекты применяйте вручную.</small>':''}
    ${print||state.failed?'':`<details data-red-panel="injury" ${state.pending.head||state.pending.body?'open':''}>
      <summary>Добавить травму ${icon('chevron-down',16)}</summary>${injuryPicker(h)}</details>`}
  </div>`
}
// Карточки цели не добавляют травмы стрелку. Передаём первую сумму 2к6
// только при дополнительном броске по правилам конкретного боеприпаса.
const traumaAmmo=id=>['penetrating','hyperExpanding','hollow','expanding'].includes(id)
export function targetTrauma(ammo,onlyZone,power=false){
  const suffix=(traumaAmmo(ammo)?':'+ammo:power?':':'')+(power?'::power':'')
  if(onlyZone)return button('redTrauma',traumaZones[onlyZone]+' · 2к6','dices','wide','target:'+onlyZone+suffix)
  return `<div class="redTrauma"><p>Бросок для цели не изменит ваш лист.</p>
    ${controls(...zones.map(([zone,label])=>action('target:'+zone+suffix,label+' · 2к6','dices')))}</div>`
}
function targetResult(row,a,b,ammo,first,power){
  const {zone}=row
  const extra=ammo==='hyperExpanding'||row.total===7&&['hollow','expanding'].includes(ammo)
  const again='target:'+zone+':'+ammo+':'+(first||row.total)+(power?':power':'')
  const repeat=action(again,'Перебросить вторую травму','dices')
  const previous=first?injuries.get(zone+'.'+first):null
  if(previous===row)return `<p>Снова «${row.name}» · нужна другая травма.</p>${repeat}`
  const bonus=previous&&ammo!=='hollow'?'Вторая травма без дополнительного урона.':'Цель теряет '+(power?10:5)+' ПЗ напрямую.'
  return `<div class="diceResult row" role="status"><b>${row.total}</b>
    <div>${row.name}<small>2к6 · ${a} + ${b}</small></div></div>
    ${previous?`<p>Первая травма · ${previous.name}.</p>`:''}
    <p>${row.effect}</p>${treatment(row,ammo==='penetrating')}
    ${ammo==='penetrating'?'<p>Проникающие · СЛ +2 уже учтена. Временная помощь недоступна.</p>':''}
    ${ammo==='hollow'&&!previous?'<p>Штраф к спасброску от смерти +1 за первую травму этой атаки.</p>':''}
    <p>${bonus} Если такая травма уже есть, перебросьте.</p>
    ${previous?repeat:(extra?action(again,'Вторая травма · 2к6','dices'):'')+targetTrauma(ammo,undefined,power)}`
}
function rollInjury(h,zone,target,tools,take,repeat=false,ammo,first,power){
  if(!Object.hasOwn(traumaZones,zone))return
  if(ammo&&!traumaAmmo(ammo)||first&&!injuries.has(zone+'.'+first))return
  if(!target&&!remaining(h,zone).length)return tools.done('Все травмы этой зоны уже получены.')
  const title=(target?'Травма цели':'Травма')+' · '+traumaZones[zone]
  tools.askDice(repeat?'Такая травма уже есть · перебросьте':title,[{count:2,sides:6}],roll=>{
    const a=roll(6),b=roll(6),row=injuries.get(zone+'.'+(a+b))
    if(target)return tools.show(title,targetResult(row,a,b,ammo,first,power))
    if(Object.hasOwn(h.trauma.wounds,row.key))return rollInjury(h,zone,false,tools,take,true)
    take(row.key)
  })
}
function medicalCheck(d,skill,dc,tools,success){
  if(![...firstAid,'Кибертехника'].includes(skill))return
  const base=d.bases[skill],penalty=d.penalty
  askRedCheck(tools.askDice,{title:skill+' · СЛ'+dc,base,penalty},({total,luck})=>{
    tools.done(skill+' · '+total+' против СЛ'+dc+' · '+(total>dc?success():'провал')+(luck?' · УДЧ −'+luck:''))
  })
}
export function changeTrauma(h,d,el,tools){
  const state=h.trauma,{done,askDice}=tools
  const [op,key,ammo,first,rebuild]=el.dataset.value.split(':')
  const field=id=>el.closest('.redTraumaCard,.redTrauma')?.querySelector('[data-red-trauma="'+id+'"]')
  const receive=which=>{
    const apply=!field('skip')?.checked&&!h.street.doses.berserker
    const error=addInjury(h,d,which,apply)
    if(!error&&!injuryScale(h,which))return done((h.fbc?'Корпус ПКТ':which==='body.10'?'Киберпозвоночник Sycust':'Имплант')+' защитил от травмы и потери 5 ПЗ.')
    done(error||injuries.get(which).name+(apply?' · −5 ПЗ':h.street.doses.berserker?' · без урона':' · урон уже учтён'))
  }
  const help=()=>treatInjury(h,key,true)||(injuries.get(key).cure?'Эффект снят до конца дня.':'Травма вылечена.')
  const rescue=()=>{
    stabilize(h,d)
    return d.current?'Стабилизация прошла успешно.':'Стабилизирован · 1 ПЗ, без сознания одну минуту.'
  }
  switch(op){
    case 'target':return rollInjury(h,key,true,tools,receive,false,ammo,first,rebuild==='power')
    case 'roll':return rollInjury(h,key,false,tools,receive)
    case 'add':return receive(field('injury').value)
    case 'quick':{
      const row=injuries.get(key)
      if(!row?.dc||state.wounds[key]!==false)return
      return medicalCheck(d,field('aid').value,row.dc,tools,help)
    }
    case 'relieve':return done(help())
    case 'heal':return done(treatInjury(h,key,false)||'Травма снята. ПЗ без изменений.')
    case 'walk':
      h.damage=Math.min(d.hp,h.damage+d.trauma.walking)
      if(h.damage===d.hp)state.stable=false
      return done('Движение · −'+d.trauma.walking+' ПЗ')
    case 'save':
      if(d.current||state.failed)return
      return askDice('Спасбросок от смерти',[{count:1,sides:10,bonus:d.trauma.death}],roll=>{
        const face=roll(10),{failed,penalty}=deathSave(h,d,face)
        done('к10 ('+face+') + '+penalty+' · '+(failed?'провал':'выжили'))
      })
    case 'undo':
      if(!state.failed)return
      state.failed=false
      state.penalty=Math.max(0,state.penalty-1)
      return done('Последний спасбросок отменён.')
    case 'aid':
      if(!h.damage||state.failed)return
      return medicalCheck(d,field('aid').value,stabilizationDC(d),tools,rescue)
    case 'rescue':
      if(!h.damage||state.failed)return
      return done(rescue())
    case 'rest':return done('Сутки отдыха · +'+endDay(h,d,true)+' ПЗ. Быстрая помощь закончилась.')
    case 'expire':
      endDay(h,d,false)
      return done(h.damage?'День завершён. Для восстановления нужна стабилизация.':'День завершён.')
  }
}
