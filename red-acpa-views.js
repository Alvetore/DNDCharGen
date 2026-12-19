import {button,esc,icon} from './views.js'
import {attackBase} from './red-abilities.js'
import {checkFormula} from './red-check.js'
import {frames,shells,tuning,factoryMods,factoryMounts,acpaModels} from './red-acpa-data.js'
import {mountedWeapon} from './red-mounts.js'
import {rangesFor,rangeBands,aimBonus} from './red-ammo.js'
import {acpaDodge,acpaParts,acpaProblem,activeAcpa,buyAcpa,designAcpa,discardAcpa,finishAcpaWork,
  hitAcpa,logAcpaTime,pilotAcpa,planAcpaWork,repairQuote,suitInfo} from './red-acpa.js'

const op=(id,label,symbol='dices',blocked=false)=>button('redAcpa',label,symbol,'small',id,blocked?'disabled':'')
const row=(...values)=>'<div class="redAcpaRow">'+values.join('')+'</div>'
const summary=title=>'<summary>'+title+icon('chevron-down',16)+'</summary>'
const field=(label,content)=>'<label class="field"><span>'+label+'</span>'+content+'</label>'
const eb=n=>n.toLocaleString('ru-RU')+' eb'
const duration=n=>Math.floor(n/60)+' ч '+n%60+' мин'
const select=(key,label,options,selected)=>field(label,`<span class="select"><select data-red-acpa="${key}">
  ${options.map(([id,text])=>`<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(text)}</option>`).join('')}
  </select>${icon('chevron-down',15)}</span>`)
const number=(key,label,max,value='',min=1)=>field(label,`<input type="number" inputmode="numeric" min="${min}" max="${max}" data-red-acpa="${key}" value="${value}">`)
const tick=(key,label,checked=false)=>`<label class="redDeflect"><input type="checkbox" data-red-acpa="${key}" ${checked?'checked':''}>${label}</label>`
const control=(root,key)=>root.querySelector('[data-red-acpa="'+key+'"]')
const options=obj=>Object.entries(obj).map(([id,m])=>[id,m.name+' · '+eb(m.price)])
const result=(base,penalty,roll)=>`<div class="diceResult row" role="status"><b>${roll.total}</b><div>${checkFormula(base,penalty,roll)}</div></div>`
const componentName=(m,key,k)=>{
  const label=acpaParts()[key].get(k)?.name||k
  const extra=factoryMods[m.id]?.[k]
  return label+(extra?' ('+extra+')':'')
}
function kit(suit){
  return ['weapons','implants'].map(key=>{
    const list=suit[key]
    return list.length?`<small>${key==='weapons'?'Оружие':'Киберимпланты'} · ${Array.from(new Set(list),k=>{
      const count=list.filter(id=>id===k).length
      return esc(componentName(suit,key,k))+(count>1?' ×'+count:'')
    }).join(', ')}</small>`:''
  }).join('')
}
function parameters(m){
  const n=(v,label)=>v?' · '+(v>0?'+':'−')+Math.abs(v)+' '+label:''
  return `<strong>${m.current??m.hp}${m.current!=null?' / '+m.hp:''} ПЗ · ${m.protection??m.sp}${m.protection!=null?' / '+m.sp:''} ОС · ТЕЛО ${m.body}</strong>
    <small>${frames[m.frame].name} · ${shells[m.shell].name}${n(m.ref,'РЕФ')}${n(m.dex,'ЛВК')}${n(m.move,'СКО')}</small>`
}
const note=m=>m.id==='grasshopper'?'<small>Помещается на пассажирском сиденье обычного транспорта.</small>':''
function modelInfo(id){
  const m={...acpaModels[id],id}
  return `${parameters(m)}${kit(m)}${note(m)}<small>${m.availability} · ${eb(m.price)} · стр. ${m.page}</small>`
}
function partEditor(key,title,values){
  const choices=Array.from(acpaParts()[key],([k,v])=>[k,v.name+' · '+eb(v.price)]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))
  return `<div data-acpa-parts="${key}">
    ${row(select(key,title+' · до 6',choices),op('add:'+key,'Добавить','plus',values.length>=6))}
    <div data-acpa-list>${moduleList(key,values)}</div></div>`
}
function moduleList(key,values){
  return values.map((k,i)=>`<div class="redAcpaLine" data-acpa-item="${esc(k)}">
    <span>${esc(acpaParts()[key].get(k).name)}</span>${op('remove:'+key+':'+i,'Убрать','minus')}</div>`).join('')
}
function installOptions(panel,key){
  return Array.from(panel.querySelectorAll('[data-acpa-parts="'+key+'"] [data-acpa-item]'),el=>el.dataset.acpaItem)
}
function draft(panel){
  const get=key=>control(panel,key)?.value
  return {name:get('name')?.trim()||'Моя ACPA',frame:get('frame'),shell:get('shell'),
    tuning:Object.fromEntries(Object.keys(tuning).map(key=>[key,get(key)])),
    weapons:installOptions(panel,'weapons'),implants:installOptions(panel,'implants')}
}
function refreshPrice(h,panel){
  const raw=draft(panel),index=Number(panel.dataset.acpaDesign)
  const own=control(panel,'own')?.checked
  const box=panel.querySelector('[data-acpa-price]')
  panel.querySelector('[role=alert]').textContent=''
  if(index>=0){
    const work=planAcpaWork(h,'refit',index,raw,own)
    box.textContent=work.error||'Новые компоненты · '+eb(work.spend)+' · СЛ21 · 24 ч'
    return
  }
  const m=designAcpa(raw)
  box.innerHTML=m.error?m.error:`${parameters(m)}
    <small>${m.availability} · Компоненты ${eb(m.components)} · Заказ ${eb(m.price)}</small>
    ${control(panel,'own')?'<small>Техник · сборка СЛ24 за 24 ч · '+eb(2000+(own?0:m.components))+'</small>':''}`
}
function designer(h,d,index,tools){
  const existing=index>=0?suitInfo(h.acpa.suits[index]):null
  if(index>=0&&(!existing||h.acpa.suits[index].issued))return
  tools.show(existing?'Переоснащение ACPA':'Конструктор ACPA',`<div class="redAcpa" data-acpa-design="${index}">
    ${existing?'<strong>'+esc(existing.name)+'</strong>':`${field('Название','<input data-red-acpa="name" maxlength="60" placeholder="Моя ACPA">')}
      ${row(select('frame','Экзоскелет',options(frames),'sigma'),select('shell','Оболочка',options(shells)))}
      ${row(...Object.entries(tuning).map(([id,[label,a,b]])=>select(id,label,[['A','A · '+a],['B','B · '+b]])))}
      <small>Стоимость заказа включает базу 4 000 eb, раму, оболочку и цену каждого модуля с доплатой 500 eb. Стр. 216–218.</small>`}
    ${partEditor('weapons','Бортовое оружие',existing?.weapons||[])}
    ${partEditor('implants','Киберимпланты',existing?.implants||[])}
    <small>Сопряжённые опции устанавливаются за цену одной стороны. ПЧ пилота не меняется.</small>
    ${existing?`<small>Снятые модули отметьте вручную. Стоимость не возвращается.</small>
      ${tick('own','Новые компоненты уже оплачены отдельно')}`:
      d.ranks.tech?tick('own','Для сборки Техником все компоненты уже оплачены или изготовлены отдельно'):''}
    <div data-acpa-price aria-live="polite"></div><small class="redAlert" role="alert"></small>
    ${existing?row(op('refit:'+index,'Заменить модули · СЛ21')):
      row(op('order','Заказать','hand-coins'),d.ranks.tech?op('build','Собрать · СЛ24'):'')}
    </div>`)
  refreshPrice(h,document.querySelector('[data-acpa-design]'))
}

export function onboard(m){
  const all=acpaParts()
  const list=[]
  for(const key of ['weapons','implants'])for(const id of new Set(m[key])){
    const source=all[key].get(id)
    if(!source?.skill)continue
    const mounts=[...(source.factory||[]),...(factoryMounts[m.id]?.[id]||[])]
    const item={...mountedWeapon(source,{acpa:mounts},'acpa'),key:'acpa.'+id,
      smartLink:!!source.smartLink||mounts.includes('smartLink'),scope:!!source.scope||mounts.includes('scope')}
    const auto=rangesFor(item,'auto')&&(item.autoMax||(item.autoOnly?5:['smg','heavySmg'].includes(item.model||item.id)?3:4))
    if(!item.autoOnly)list.push(item)
    if(auto)list.push({...item,name:item.name+' · Автоогонь ×'+auto,skill:'Автоогонь',dice:2,auto})
  }
  return list
}
function distance(weapon){
  const ranges=rangesFor(weapon,weapon.auto?'auto':'single')
  if(!ranges)return ''
  return select('band','Дистанция',[['','Без дистанции'],...ranges.map((dc,i)=>[i,rangeBands[i]+' м · СЛ'+dc])])
}
function pilotControls(h,d,suit){
  const canDodge=acpaDodge(h,d)
  const weapons=onboard(suit)
  return `<p>Пилот · ТЕЛО ${d.effective.ТЕЛО} · РЕФ ${d.effective.РЕФ} · ЛВК ${d.effective.ЛВК} · СКО ${d.effective.СКО}</p>
    <small>Уклонение от пуль ${canDodge?'доступно':'недоступно'} · Радар/сонар 100 м</small>
    ${row(canDodge?op('evade','Уклонение'):'',op('exit','Покинуть · действие','arrow-left'))}
    <h4>Удар по корпусу</h4>
    ${row(number('amount','Урон до брони',999),select('kind','Тип урона',[['normal','Обычный / боевые искусства'],['piercing','Бронебойный'],['melee','Холодное оружие · ½ ОС'],['direct','В обход ОС корпуса']]))}
    ${tick('critical','Критическая травма · '+(h.fbc?'пилот ПКТ защищён':'5 урона пилоту напрямую'))}
    ${d.training.active.deflection?tick('deflect','Первый урон за раунд · −'+d.training.active.deflection):''}
    ${row(op('hit','Применить урон','shield'))}
    ${weapons.length?`<h4>Бортовое оружие</h4>${select('weapon','Проверка атаки',weapons.map((w,i)=>[i,w.name]))}
      <div data-acpa-band>${distance(weapons[0])}</div>
      ${row(number('dc','Вместо СЛ · итог цели',999,'',-999),op('attack','Атаковать'))}
      <small>Для автоогня укажите дистанцию или итог цели. Качество, смартлинк и оптика учтены. Поправки сцены и боезапас отслеживайте за столом.</small>`:''}
    <h4>Время в кабине</h4>
    ${row(number('minutes','Минуты',1440-h.acpa.minutes,60),op('time','Записать','clock'))}
    ${tick('consume','Использую кислород баллонов',true)}
    <small>После 4 ч −1 к проверкам, кроме ПКТ и пилотов с Мото или Интерфейсом 4+. После 8 ч −2 для всех. Смена суток и отдых в «Травмах».</small>`
}
function suitCard(h,d,raw,i,print){
  const m=suitInfo(raw),active=h.acpa.active===i
  const state=active?'Пилотирование':raw.stage==='parts'?'Разобрана':raw.stage?'Нужна сборка':!m.current?'Уничтожена':raw.damage||raw.wear?'Повреждена':'Готова'
  const quote=repairQuote(raw)
  const status=`<small>${raw.issued?'Выдано на задание · ':''}${state} · Кислород ${duration(raw.air)}</small>`
  const body=`${status}${parameters(m)}${kit(m)}${note(m)}
    ${raw.pending?'<small>Ожидают установки</small>'+kit(raw.pending):''}`
  if(print)return `<div class="redAcpaCard"><strong>${esc(m.name)}</strong>${body}</div>`
  const busy=h.acpa.active!==-1
  const manage=row(
    raw.stage?op('assemble:'+i,raw.stage==='parts'?'Сборка · 2 000 eb · СЛ24':'Повторить сборку · СЛ24','dices',busy):
      m.current?op('enter:'+i,'Пилотировать · действие','scan-face',busy):'',
    quote?op('repair:'+i,'Ремонт · СЛ'+quote.dc+' · '+quote.time,'dices',busy):'',
    raw.air<1440?op('fill:'+i,'Заправить · 1 ч','clock'):'')
  const service=raw.issued?'':`<details>${summary('Обслуживание')}
    ${row(!raw.stage&&m.current?(raw.pending?op('refit:'+i,'Повторить замену · СЛ21','dices',busy):op('design:'+i,'Переоснастить','settings-2',busy)):'',
      !raw.stage&&!quote&&!raw.pending&&d.ranks.tech?op('strip:'+i,'Разобрать · СЛ24 · 24 ч','dices',busy):'')}
    <small>После разборки комплект сохраняется. Сборка Техником стоит 2 000 eb.</small>
    <details>${summary('Списать без возврата eb')}${row(op('discard:'+i,'Удалить комплект','trash-2'))}</details></details>`
  return `<details class="redAcpaCard" data-acpa-index="${i}" ${active?'open':''}>
    ${summary(esc(m.name)+' · '+state)}${body}
    ${active?pilotControls(h,d,m):manage+service}</details>`
}
export function acpaView(h,d,print=false){
  const {suits,minutes,fatigue}=h.acpa
  if(print&&!suits.length&&!minutes&&!fatigue)return ''
  const active=activeAcpa(h)
  const body=`<small>За сутки ${duration(minutes)}${fatigue?' · Усталость −'+fatigue:''}</small>
    ${suits.map((row,i)=>suitCard(h,d,row,i,print)).join('')}`
  if(print)return `<div class="redAcpa"><h4>Силовая броня</h4>${body}</div>`
  const model=Object.keys(acpaModels)[0]
  return `<details class="redAcpa" ${active?'open':''}>
    ${summary('Силовая броня · ACPA'+(active?' · '+esc(active.name):suits.length?' · '+suits.length:''))}
    ${body}
    ${!active?`<small>${acpaProblem(h)||'Два интерфейсных разъёма доступны.'}</small>`:''}
    <details data-acpa-market>${summary('Покупка и сборка')}
      ${select('model','Серийная модель',options(acpaModels))}
      <div data-acpa-preview>${modelInfo(model)}</div>
      <small>В кошельке ${eb(h.money)}</small>${row(op('buy','Купить','hand-coins'),op('design','Конструктор','settings-2'))}
    </details>
    <details>${summary('Защита пилота · стр. 214–216')}
      <p>Один пилот, два разъёма. Своя броня продолжает давать штрафы. Экзоскелет не меняет ПЗ и спасбросок от смерти. Используйте свои навыки. Киберимпланты пилота нельзя выдвигать за корпус.</p>
      <p>Костюм не получает прицельных попаданий и травм. При критической травме срабатывает обратная связь. Боевые искусства используют полную ОС. Захват и бросок костюма требуют ТЕЛО 15+. Удушение невозможно.</p>
      <p>Кабина защищает от ЭМИ, электричества, радиации, токсинов извне, вспышек, шума и экстремальной среды. Баллонов хватает на сутки, заправка занимает час в атмосфере. При 0 ПЗ защита и бонусы исчезают. Выход свободный.</p>
      <p>Оружие подключается автоматически. Двуручное можно держать одной рукой, кроме луков. Бортовое оружие не занимает рук и его нельзя выбить. Применяйте ситуативные эффекты бортовых имплантов за столом.</p>
    </details></details>`
}

function attack(h,d,panel,tools){
  const suit=activeAcpa(h)
  if(!suit)return
  const i=+control(panel,'weapon').value,weapon=onboard(suit)[i],input=control(panel,'dc')
  if(!input.reportValidity()||!weapon)return
  const range=control(panel,'band')?.value,band=range?+range:undefined
  const mode=weapon.auto?'auto':'single'
  const dc=input.value===''?rangesFor(weapon,mode)?.[band]:input.valueAsNumber
  if(weapon.auto&&!Number.isSafeInteger(dc))return tools.show('Автоогонь','<p>Для автоогня введите СЛ или итог Уклонения цели.</p>')
  const base=attackBase(d,weapon.skill,weapon)+aimBonus(h,weapon,mode,band)
  tools.rollRedCheck({base,title:weapon.name,attack:true,onResult:(roll,penalty)=>{
    const success=dc===undefined||roll.total>dc
    const mult=weapon.auto?Math.min(weapon.auto,roll.total-dc):1
    const title='Урон · '+weapon.dice+'к6'+(weapon.auto?' ×'+mult:'')
    tools.show(weapon.name,result(base,penalty,roll)+
      `<p>${esc(weapon.skill)}${dc===undefined?'':' · СЛ'+dc+(success?' · Попадание':' · Промах')}</p>
        ${weapon.tip?'<p>'+esc(weapon.tip)+'</p>':''}
        ${success&&weapon.dice?op('damage:'+i+':'+mult,title):''}`)
  }})
}
function damage(h,d,i,mult,tools){
  const suit=activeAcpa(h)
  if(!suit)return
  const weapon=onboard(suit)[i]
  if(!weapon?.dice||!Number.isInteger(mult)||mult<1||mult>(weapon.auto||1))return
  tools.askDice(weapon.name,[{count:weapon.dice,sides:6}],roll=>{
    const values=Array.from({length:weapon.dice},()=>roll(6))
    const total=values.reduce((sum,n)=>sum+n,0)*mult
    const crit=!weapon.noCrit&&values.filter(n=>n===6).length>=2
    const weak=d.training.active.weakness||0
    tools.show(weapon.name,`<div class="diceResult row"><b>${total}</b><div>${values.join(' + ')}${weapon.auto?' · множитель '+mult:''}</div></div>
      ${weak?'<p>Первое попадание в раунде · '+(total+weak)+' до брони.</p>':''}
      ${crit?'<p>Две шестёрки или больше. Проверьте критическую травму цели.</p>':''}
      <p>Патроны и особые эффекты бортового оружия учитывайте за столом.</p>`)
  })
}
export function changeAcpa(h,d,target,tools){
  const designerPanel=target.closest('[data-acpa-design]')
  const panel=target.closest('.redAcpa')
  if(target.hasAttribute('data-red-acpa')){
    if(designerPanel)return refreshPrice(h,designerPanel)
    if(target.dataset.redAcpa==='model')panel.querySelector('[data-acpa-preview]').innerHTML=modelInfo(target.value)
    if(target.dataset.redAcpa==='weapon')panel.querySelector('[data-acpa-band]').innerHTML=distance(onboard(activeAcpa(h))[+target.value])
    return
  }
  const [action,key,value]=target.dataset.value.split(':')
  const index=Number(key),state=h.acpa,raw=state.suits[index]
  const get=key=>control(panel,key)
  const finish=(message,n=index)=>{
    if(designerPanel)designerPanel.closest('dialog')?.close()
    tools.done(message)
    const next=target.ownerDocument?.querySelector('#editor .redAcpa')
    if(!next)return
    next.open=true
    const card=next.querySelector('[data-acpa-index="'+n+'"]')
    if(card)card.open=true
  }
  const error=text=>{
    if(designerPanel)designerPanel.querySelector('[role=alert]').textContent=text
    else tools.show('Силовая броня','<p>'+esc(text)+'</p>')
  }
  if(action==='design')return designer(h,d,key===undefined?-1:index,tools)
  if(action==='add'||action==='remove'){
    const values=installOptions(panel,key)
    if(action==='add'&&values.length<6)values.push(get(key).value)
    if(action==='remove')values.splice(+value,1)
    panel.querySelector('[data-acpa-parts="'+key+'"] [data-acpa-list]').innerHTML=moduleList(key,values)
    panel.querySelector('[data-value="add:'+key+'"]').disabled=values.length>=6
    return refreshPrice(h,panel)
  }
  if(action==='buy'||action==='order'){
    const message=action==='buy'?buyAcpa(h,get('model').value):buyAcpa(h,'custom',draft(panel))
    if(message)return error(message)
    return finish('Силовая броня приобретена.',state.suits.length-1)
  }
  if(action==='discard'){
    const message=discardAcpa(h,index)
    return message?error(message):finish('Комплект списан без возврата eb.')
  }
  if(action==='enter'||action==='exit'){
    const n=action==='enter'?index:state.active
    const message=pilotAcpa(h,action==='enter'?index:-1)
    return message?error(message):finish('',n)
  }
  if(action==='evade'&&acpaDodge(h,d))return tools.rollRedCheck({title:'Уклонение · ACPA',base:d.bases.Уклонение})
  if(action==='attack')return attack(h,d,panel,tools)
  if(action==='damage')return damage(h,d,index,Number(value),tools)
  if(action==='hit'){
    const n=state.active
    const hit=hitAcpa(h,get('amount').valueAsNumber,get('kind').value,get('critical').checked,
      get('deflect')?.checked?d.training.active.deflection:0)
    if(!hit)return error('Укажите урон от 1 до 999.')
    return finish('Поглощено '+hit.absorbed+' · урон '+hit.damage+' · ОС −'+hit.wear+
      (hit.feedback?' · пилоту −5 ПЗ':'')+(hit.destroyed?' · ACPA уничтожена':''),n)
  }
  if(action==='time'){
    const message=logAcpaTime(h,get('minutes').valueAsNumber,get('consume').checked)
    return message?error(message):finish('За сутки · '+duration(state.minutes),state.active)
  }
  if(action==='fill'&&raw){
    raw.air=1440
    return finish('Баллоны заправлены · 1 ч на воздухе.')
  }
  if(['build','strip','refit','assemble','repair'].includes(action)){
    const plan=planAcpaWork(h,action,index,designerPanel?draft(panel):null,!!designerPanel&&get('own')?.checked)
    if(plan.error)return error(plan.error)
    const base=d.bases['Оружейная техника'],title=plan.title+' · Оружейная техника'
    return tools.rollRedCheck({base,title,dc:plan.dc,onResult:(roll,penalty)=>{
      const {success,time,error:problem}=finishAcpaWork(h,plan,roll.total)
      if(problem)return error(problem)
      finish('',plan.index)
      tools.show(title,result(base,penalty,roll)+`<p>СЛ${plan.dc} · ${success?'Успех':'Провал'} · ${time}</p>
        ${plan.spend?'<p>Списано '+eb(plan.spend)+'.</p>':''}
        ${!success?'<p>Повторите работу с начала. Компоненты сохранены.</p>':
          action==='repair'?'<p>ПЗ, ОС, бортовое оружие и киберимпланты восстановлены.</p>':''}`)
    }})
  }
}
