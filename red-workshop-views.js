import {button,icon,esc} from './views.js'
import {techSkills,drugs} from './red-abilities.js'
import {checkFormula} from './red-check.js'
import {projectKinds,upgrades,prices,vehicleDamage,transport,completed,quoteProject,planProject,recordProject,forgetProject,
  planSynthesis,synthesize,changeStock,useMedicine} from './red-workshop.js'

const action=(op,title,symbol='dices',blocked=false)=>button('redWorkshop',title,symbol,'small',op,blocked?'disabled':'')
const eb=n=>n.toLocaleString('ru-RU')+' eb'
const row=(...values)=>`<div class="redWorkshopRow">${values.join('')}</div>`
const field=(title,body,id='')=>`<label class="field" ${id?'data-work-field="'+id+'"':''}
  ${id&&!['kind','skill','price','stock'].includes(id)?'hidden':''}><span>${title}</span>${body}</label>`
const select=(key,title,options)=>field(title,`<span class="select"><select data-red-workshop="${key}">
  ${options.map(([id,text])=>`<option value="${esc(id)}">${esc(text)}</option>`).join('')}</select>${icon('chevron-down',15)}</span>`,key)
const priceOptions=prices.map(([n,title])=>[n,title+' · '+eb(n)+(n===10000?' и выше':'')])
const fullPrice=(key,title)=>field(title,`<input type="number" inputmode="numeric" min="10000" max="999999999" value="10000" data-red-workshop="${key}">`,key)
const summary=title=>`<summary>${title}${icon('chevron-down',15)}</summary>`
const result=(base,penalty,roll)=>`<div class="diceResult row" role="status"><b>${roll.total}</b><div>${checkFormula(base,penalty,roll)}</div></div>`
const outcome={invention:'Готов чертёж',fabrication:'Изготовлено',upgrade:'Установлено',repair:'Восстановлено',field:'Временно восстановлено'}
const duration=(p,q,success)=>p.kind==='field'?'1 действие':success?q.time:q.half

function projectCard(p,i,print){
  const done=completed(p),q=quoteProject(p)
  const controls=print?'':`${done?'':row(action('retry:'+i,'Повторить · СЛ'+q.dc))}
    ${done&&p.mod==='slot'&&p.skill==='Кибертехника'?row(button('redShop','Отметить +1 слот на схеме имплантов','component','small','cyber')):''}
    <details>${summary('Убрать запись')}<small>Материалы и деньги не возвращаются.</small>
      ${row(action('delete:'+i,'Удалить из журнала','trash-2'))}</details>`
  return `<div class="redProject">
    <strong>${esc(p.name)}</strong> · ${done?outcome[p.kind]:'Нужно начать заново'}
    <small>${projectKinds[p.kind]} · ${p.skill} · ${p.damage?vehicleDamage[p.damage][0]:eb(p.price)}
    ${p.mod?' · '+upgrades[p.mod]:''}${p.extra?' · ещё '+eb(p.extra):''}</small>
    <small>Попыток ${p.attempts} · последний бросок ${p.total} против СЛ${q.dc} · ${duration(p,q,done)}</small>
    ${q.materials?`<small>${done?'Израсходовано':'Сохранены материалы'} · ${eb(q.materials)}</small>`:''}
    ${p.notes?`<p>${esc(p.notes)}</p>`:''}${controls}</div>`
}
const input=(panel,key)=>panel.querySelector('[data-red-workshop="'+key+'"]')
function draft(panel){
  const get=key=>input(panel,key).value
  const kind=get('kind'),skill=get('skill'),mod=kind==='upgrade'?get('mod'):''
  const damage=['field','repair'].includes(kind)&&transport(skill)?get('damage'):''
  const amount=key=>+get(key)===10000?input(panel,key+'Full').valueAsNumber:+get(key)
  const price=damage?0:mod==='vehicle'?1000:amount('price')
  return {name:get('name'),notes:get('notes'),kind,skill,mod,damage,price,extra:mod==='blueprint'?amount('extra'):0}
}
function preview(p){
  const q=quoteProject(p)
  if(q.error)return `<span class="redAlert">${q.error}</span>`
  const time=p.kind==='field'?'1 действие':q.time+' · при провале '+q.half
  return `<strong>СЛ${q.dc} · ${time}</strong>
    <small>${q.materials?'Материалы · '+eb(q.materials)+' за первую попытку. При провале они сохраняются.':
      p.kind==='invention'?'Согласуйте с рефери свойства и цену. Чертёж нужно отдельно воплотить.':'Материалы не списываются.'}</small>`
}
function refreshDraft(panel){
  const kind=input(panel,'kind').value
  const prices=input(panel,'price')
  for(const entry of prices.options)entry.disabled=kind==='invention'&&+entry.value<500
  if(kind==='invention'&&+prices.value<500)prices.value='500'
  const p=draft(panel)
  const showPrice=!p.damage&&p.mod!=='vehicle'
  const visible={mod:p.kind==='upgrade',price:showPrice,priceFull:showPrice&&+prices.value===10000,
    extra:p.mod==='blueprint',extraFull:p.mod==='blueprint'&&+input(panel,'extra').value===10000,damage:!!p.damage}
  for(const [key,show] of Object.entries(visible))panel.querySelector('[data-work-field="'+key+'"]').hidden=!show
  panel.querySelector('[data-work-preview]').innerHTML=preview(p)
}
// Состояние полей нужно только при перерисовке того же листа, отдельно от сохранения героя.
export function captureWorkshop(editor){
  const fields=editor.querySelectorAll('.redWorkshop:not([data-project-recorded]) [data-red-workshop],.redPharmacy [data-red-workshop]')
  return new Map(Array.from(fields,field=>
    [field.dataset.redWorkshop,field.type==='checkbox'?field.checked:field.value]))
}
export function restoreWorkshop(editor,snapshot){
  if(!snapshot?.size)return
  for(const field of editor.querySelectorAll('[data-red-workshop]')){
    const key=field.dataset.redWorkshop,value=snapshot.get(key)
    if(value===undefined)continue
    if(field.type==='checkbox')field.checked=value
    else if(!field.options||[...field.options].some(option=>option.value===value))field.value=value
  }
  const panel=editor.querySelector('.redWorkshop')
  if(panel)refreshDraft(panel)
}
function projectForm(h,d){
  const kinds=Object.entries(projectKinds).filter(([id])=>id==='repair'||d.training.active[id])
  return `${row(select('kind','Работа',kinds),select('skill','Навык ремонта',techSkills.map(skill=>[skill,skill])))}
    ${field('Предмет или чертёж','<input data-red-workshop="name" maxlength="80" placeholder="Например, куртка №1">')}
    ${select('mod','Модификация',Object.entries(upgrades))}
    ${select('damage','Состояние транспорта',Object.entries(vehicleDamage).map(([id,[label]])=>[id,label]))}
    ${select('price','Категория цены',priceOptions)}
    ${fullPrice('priceFull','Полная цена, eb')}
    ${select('extra','Цена модификации',priceOptions.slice(4))}
    ${fullPrice('extraFull','Полная цена модификации, eb')}
    ${field('Свойства и условия','<textarea data-red-workshop="notes" rows="2" maxlength="360"></textarea>')}
    ${h.kit.masterMechanic?'<label class="redDeflect"><input type="checkbox" data-red-workshop="toolkit">Мастер-механик · +4 к проверке специализации</label>':''}
    <div data-work-preview aria-live="polite">${preview({kind:kinds[0][0],skill:techSkills[0],price:10})}</div>
    ${row(action('start','Начать проект'))}
    <small>Назовите разные экземпляры по-разному. Модификация доступна один раз для каждого предмета. Записи хранятся отдельно от покупок. Эффекты на снаряжении отмечайте вручную.</small>`
}
export function workshopView(h,d,print=false){
  const list=h.workshop.projects
  const projects=list.map((p,i)=>projectCard(p,i,print)).reverse()
  if(print)return list.length?'<h4>Проекты Техника</h4>'+projects.join(''):''
  const latest=projects.shift()||''
  const earlier=projects.length?`<details data-red-role-panel="earlierProjects">
    ${summary('Предыдущие проекты · '+projects.length)}${projects.join('')}</details>`:''
  return `<details class="redWorkshop" data-red-role-panel="workshop">${summary('Проекты Техника · '+list.length)}
    ${latest}${earlier}
    ${latest?'<h4>Новый проект</h4>':''}${projectForm(h,d)}</details>`
}

export const medicineEffects={
  antibiotics:'После стабилизации ещё 2 ПЗ за сутки отдыха в течение недели. Действует один курс.',
  detox:'Снимает действие наркотика, яда или интоксиканта. Текущую дозу завершите в разделе «Ещё» → «Уличные наркотики и зависимости».',
  surge:'24 часа без штрафа за недосып. Раз в неделю.',
  speedheal:'Восстанавливает ТЕЛО + ВОЛЯ ПЗ раз в день. Не действует при смертельном ранении и на ПКТ.',
  stim:'Отменяет штраф тяжёлого ранения на час. Раз в день.',
  sedative:'С согласия цели сон длится 4 часа, Хирургия +2. Для несогласной цели Сопротивление пыткам/наркотикам СЛ15. При провале цель без сознания до 20 раундов, пока её не ранят или не разбудят действием.',
  veritas:'Сопротивление пыткам/наркотикам СЛ17. При провале на 10 минут −5 к Актёрскому мастерству, Концентрации, Общению, Дедукции, Проницательности и Убеждению.'
}
export function pharmacyView(h,print=false){
  const w=h.workshop
  const status=[w.speedhealUsed&&'Спидхил уже применён сегодня',w.stimUsed&&(w.stim?'Стим действует · 1 ч':'Стим уже применён сегодня'),
    w.antibiotics&&'Антибиотики · осталось '+w.antibiotics+' дн.',w.surge&&(w.surge===7?'Всплеск действует · 24 ч':'До Всплеска · '+w.surge+' дн.')].filter(Boolean).join(' · ')
  const doses=Object.entries(w.stock).map(([id,n])=>{
    const self=['stim','speedheal','surge','antibiotics'].includes(id)
    return `<div class="redProject"><strong>${drugs[id]} ×${n}</strong>
      <small>${medicineEffects[id]}</small>
      ${print?'':row(self?action('self:'+id,'Себе','heart-pulse'):'',action('spend:'+id,self?'Другой цели':'Списать дозу','minus'))}</div>`
  }).join('')
  if(print)return doses||status?`<h4>Запас препаратов</h4>${status}${doses}`:''
  return `<details class="redPharmacy" data-red-role-panel="pharmacy">${summary('Запас препаратов · '+Object.values(w.stock).reduce((a,b)=>a+b,0))}
    ${status?`<p>${status}</p>
      ${w.stim?row(action('expire','Закончить действие Стима','clock')):''}
      <small>Обновите сроки в конце дня в разделе «Травмы».</small>`:''}
    ${h.fbc?'<label class="redDeflect"><input type="checkbox" data-red-workshop="port">Ввод через порт биосистемы</label>':''}
    ${doses}
    <small>Доза вводится за действие. На сопротивляющейся цели нужна успешная атака Аэрогипо. Реакцию и эффекты на других персонажах отмечайте на их листах.</small>
    ${row(select('stock','Получено вне синтеза',Object.entries(drugs)),action('receive','Записать дозу','plus'))}
  </details>`
}

function projectRoll(h,d,panel,raw,tools,done){
  const plan=planProject(h,d,raw,input(panel,'toolkit')?.checked)
  if(plan.error)return tools.show('Проект Техника','<p>'+plan.error+'</p>')
  const {base,title,dc,project:p,spend,quote}=plan
  tools.rollRedCheck({base,title,dc,onResult:(roll,penalty)=>{
    const {success,error}=recordProject(h,plan,roll.total)
    if(error)return done(error)
    if(!plan.previous)panel.dataset.projectRecorded='1'
    const field=p.kind==='field'&&success
    done()
    tools.show(title,result(base,penalty,roll)+`<p>СЛ${dc} · ${success?outcome[p.kind]:'Провал. Повторите попытку в журнале.'} · ${duration(p,quote,success)}</p>
      ${field?`<p>Полные ОС и ПЗ на ${10*d.training.active.field} мин. Затем верните прежние повреждения. Для повтора нужен полный ремонт.</p>`:''}
      ${quote.materials?`<p>${spend?'Списано '+eb(spend):'Материалы уже оплачены.'} ${success?'Материалы израсходованы.':'Материалы сохранены.'}</p>`:''}`)
  }})
}
function synthesisRoll(h,d,id,tools,done){
  const plan=planSynthesis(h,d,id)
  if(plan.error)return tools.show('Синтез','<p>'+plan.error+'</p>')
  const {base,dc,title}=plan
  tools.rollRedCheck({base,dc,title,onResult:(roll,penalty)=>{
    const {made,error}=synthesize(h,d,id,roll.total)
    if(error)return done(error)
    done()
    tools.show(title,result(base,penalty,roll)+`<p>СЛ${dc} · ${made?'Доз изготовлено · '+made:'Провал. Материалы потеряны.'}</p>
      <p>Потрачены 1 ч и 200 eb. В запасе · ${h.workshop.stock[id]||0}</p>`)
  }})
}
export function changeWorkshop(h,d,target,tools){
  const panel=target.closest('.redWorkshop')
  if(target.dataset.redWorkshop){
    if(panel)refreshDraft(panel)
    return
  }
  const [op,key]=target.dataset.value.split(':')
  const done=msg=>{
    tools.done(msg)
    if(typeof document==='undefined')return
    const next=document.querySelector('#editor '+(panel?'.redWorkshop':'.redPharmacy'))
    if(next)next.open=true
  }
  if(op==='synthesis')return synthesisRoll(h,d,target.closest('.redAbilityControls').querySelector('[data-red-option]').value,tools,done)
  if(panel){
    if(op==='start')return projectRoll(h,d,panel,draft(panel),tools,done)
    if(op==='retry')return projectRoll(h,d,panel,+key,tools,done)
    if(op==='delete')return done(forgetProject(h,+key)||'Запись удалена без возврата eb.')
    return
  }
  const pharmacy=target.closest('.redPharmacy')
  if(!pharmacy)return
  if(op==='expire'&&h.workshop.stim){
    h.workshop.stim=false
    return done('Действие Стима закончилось.')
  }
  if(op==='receive')return done(changeStock(h,d,input(pharmacy,'stock').value,1)||'Доза добавлена.')
  if(op==='spend')return done(changeStock(h,d,key,-1)||'Списана доза. Эффект отметьте на листе цели.')
  if(op==='self'){
    const damage=h.damage
    const error=useMedicine(h,d,key,input(pharmacy,'port')?.checked)
    return done(error||drugs[key]+(damage>h.damage?' · +'+(damage-h.damage)+' ПЗ':' · использована доза.'))
  }
}
