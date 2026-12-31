import {button,esc,icon,option,select,textField} from './views.js'
import {skills} from './cp2020-data.js'
import {textLimits} from './cp2020.js'
import {earnedLevels} from './cp2020-training.js'
import {euOrigins,euPlaces,euRequired,euMissing,euFamily,euSiblings,euWindfall,euCourts,euOffences,euPenalties} from './cp2020-europe.js'
import {euMonthly,euRegions,euZones,euAreas,monthlyRate} from './cp2020-europe-gear.js'
import {monthlyBill,payMonthlyBill} from './cp2020-market.js'
import {clinicPanel,bindClinic} from './cp2020-europe-clinic.js'

const read=(id,label)=>button('read',label,'book-open','plain cpRead','cp2020/europe/'+id)
const life=(id,label)=>button('cpEuropeLife',label,'dices','small',id)
const places=[['','Место не выбрано'],...[...euPlaces].map(([key,e])=>[key,e.name]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))]
const amount=n=>n.toLocaleString('ru-RU')+' eb'
export function europe(h,print=false){
  const place=euPlaces.get(h.euPlace),origin=euOrigins.get(h.euOrigin)
  if(print){
    if(!place&&!h.euOrigin)return ''
    return `<h4>Европа${place?' · '+esc(place.name):''}</h4>
      ${h.euOrigin?`<p>Происхождение · ${esc(origin)}${h.euLanguage?' · язык · '+esc(h.euLanguage):''}</p>`:''}
      ${place?'<p>'+esc(place.brief)+'</p>':''}`
  }
  const missing=euMissing(h)
  return `<details data-cp-group="europe" class="cpEurope"${place||h.euOrigin?' open':''}>
    <summary>Европа · ${esc(place?.name||'происхождение и поездки')}${icon('chevron-down')}</summary>
    <div class="cpFields">
      ${select('euPlace','Место действия',h.euPlace,places)}
      ${place?`<div class="cpInset"><strong>${esc(place.group)}</strong><p>${esc(place.brief)}</p>${read(place.id,'О месте')}</div>`:''}
      <div class="row wrapRow">${read('entry','Въезд')}${read('cards','Еврокарты')}${read('role-'+h.role,'Роль в Европе')}</div>
      ${button('cpEurope','Расходы, законы и клиники','coins')}
      ${select('euOrigin','Происхождение героя',h.euOrigin,[...euOrigins])}
      ${h.euOrigin?`<div class="cpInset cpFields">
        <strong>Обязательные навыки · от +2</strong>
        ${euRequired(h.euOrigin).map(key=>select('ranks.'+key,skills[key].name,h.ranks[key]||0,
          Array.from({length:11},(_,n)=>[n,'+'+n,n<earnedLevels(h,key)]),true)).join('')}
        ${textField(h,'euLanguage','Иностранный европейский язык','Например, итальянский')}
        <small>В бюджет профессии и других навыков входят только стартовые уровни. При смене происхождения навыки сохранятся.</small>
        ${missing.length?'<small class="cpAlert">Ниже +2 · '+missing.map(k=>skills[k].name).join(', ')+'</small>':''}
        ${read('lifepath','Правила жизненного пути')}
        <div class="cpActions">${life('family','Рейтинг семьи')}${h.role==='nomad'?'':life('siblings','Братья и сёстры')}${life('money','Выигрыш или потеря')}</div>
        <small>Бросок добавит строку в «Жизненные события». Для Номадов и пиратов число братьев и сестёр определите по основной книге. Деньги не списываются и не начисляются.</small>
      </div>`:''}
    </div></details>`
}

export function europeLife(h,id,{askDice,render,toast}){
  if(!h.euOrigin)return
  const append=text=>{
    const next=[h.events,text].filter(Boolean).join('\n')
    if(next.length>textLimits.events)return toast('Не хватает места в жизненных событиях. Записи остались без изменений.')
    h.events=next
    render()
    toast(text)
  }
  const d6=[{count:1,sides:6}]
  if(id==='siblings'&&h.role!=='nomad')return askDice('Братья и сёстры',d6,roll=>{
    const count=euSiblings(roll(6))
    append(count?'Братья и сёстры · '+count:'Единственный ребёнок в семье')
  })
  if(id==='money')return askDice('Выигрыш или потеря · 3к10 × 100 eb',[{count:3,sides:10}],roll=>{
    append('Выигрыш или потеря · '+amount(euWindfall([roll(10),roll(10),roll(10)])))
  })
  if(id==='family')return askDice('Рейтинг семьи',[{count:1,sides:10}],(roll,manual)=>{
    const rating=roll(10)
    const finish=extra=>append('Рейтинг семьи · '+rating+(extra?' (1к6 · '+extra+')':'')+' · '+euFamily(h.euOrigin,rating,extra))
    if(rating>3)return finish()
    if(manual)askDice('Корпорат или Комиссионер',d6,extra=>finish(extra(6)))
    else finish(roll(6))
  })
}

const menu=(key,label,values)=>`<label class="field"><span>${label}</span>
  <select data-eu="${key}">${values.map((name,i)=>option(i,name,0)).join('')}</select></label>`
const index=(root,key)=>Number(root.querySelector('[data-eu="'+key+'"]').value)
function lawPanel(){
  return `<h3>Примеры кодов преступлений · с. 150</h3>
    ${menu('court','Юрисдикция',euCourts)}
    ${menu('crime','Нарушение',euOffences.map(([name])=>name))}
    <div class="cpTotal" data-penalty role="status"></div>
    <small>Колонка ЕЭС применяется, когда дело ведёт Интерпол. Ядро включает Германию, Францию, Бенилюкс и Австрию. Скандинавия выделена отдельно. Для других стран ЕЭС смотрите «Окраины».</small>
    <small>Приговор определяет Рефери. Счёт уголовных судимостей Великобритании ведётся отдельно.</small>
    ${read('law','Все коды и наказания')}`
}
function billPanel(){
  return `<h3>Расходы за месяц · с. 145</h3>
    <div class="cpPair">${menu('region','Регион',euRegions)}${menu('area','Местность',euAreas)}</div>
    ${menu('zone','Зона для частной аренды',euZones.map(([name,m])=>name+' ×'+m))}
    <label class="euCheck"><input type="checkbox" data-id-card>Гражданин с удостоверением</label>
    <div class="euRows">${euMonthly.map(item=>`<label class="euCheck">
      <input type="checkbox" data-expense="${item.id}"><span>${esc(item.name)}</span><b></b></label>`).join('')}</div>
    <div class="cpTotal" data-bill role="status"></div>
    <button type="button" class="primary" data-pay>Оплатить за месяц</button>
    <small>Разовое списание с кошелька героя. Каждую строку можно отменить в снаряжении. Цены дополнительных месяцев и билетов есть в каталоге.</small>`
}
function bindBill(root,h,{modal,render,toast}){
  const checks=[...root.querySelectorAll('[data-expense]')]
  const result=root.querySelector('[data-bill]'),pay=root.querySelector('[data-pay]')
  function calculate(submit=false){
    const options={region:index(root,'region'),area:index(root,'area'),zone:index(root,'zone'),
      citizen:Number(root.querySelector('[data-id-card]').checked)}
    for(const [i,input] of checks.entries()){
      const cost=monthlyRate(euMonthly[i],options)
      input.disabled=cost===0&&!options.citizen
      if(input.disabled)input.checked=false
      input.parentElement.querySelector('b').textContent=input.disabled?'Нужно удостоверение':amount(cost)
    }
    const ids=checks.filter(el=>el.checked).map(el=>el.dataset.expense)
    try{
      if(submit){
        const bill=payMonthlyBill(h,ids,options)
        modal.close()
        render()
        return toast('За месяц оплачено · '+amount(bill.paid))
      }
      const {paid,balance}=monthlyBill(h,ids,options)
      result.textContent='За месяц · '+amount(paid)+(balance<0?' · не хватает '+amount(-balance):' · останется '+amount(balance))
      pay.disabled=balance<0
    }catch(error){result.textContent=error.message;pay.disabled=true}
  }
  root.oninput=()=>calculate()
  pay.onclick=()=>calculate(true)
  calculate()
}
export function europeTools(h,tools){
  const {show,modal,askDice}=tools
  const tabs=[['expenses','Расходы',billPanel()],['law','Законы',lawPanel()],['clinic','Клиники',clinicPanel()]]
  show('Путеводитель по Европе',`<div class="cpEuroTools cpFields">
    <div class="euNav">${tabs.map(([id,title],i)=>`<button type="button" class="small" data-eu-tab="${id}" aria-pressed="${i===0}">${title}</button>`).join('')}</div>
    ${tabs.map(([id,,body],i)=>`<section class="cpFields" data-eu-panel="${id}"${i?' hidden':''}>${body}</section>`).join('')}</div>`)
  const root=modal.querySelector('.cpEuroTools')
  const buttons=root.querySelectorAll('[data-eu-tab]')
  for(const button of buttons)button.onclick=()=>{
    for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
    for(const panel of root.querySelectorAll('[data-eu-panel]'))panel.hidden=panel.dataset.euPanel!==button.dataset.euTab
  }
  const law=root.querySelector('[data-eu-panel=law]')
  const update=()=>{
    const code=euOffences[index(law,'crime')][1][index(law,'court')]
    law.querySelector('[data-penalty]').textContent='Код '+code+' · '+euPenalties[code]
  }
  law.oninput=update
  update()
  bindBill(root.querySelector('[data-eu-panel=expenses]'),h,tools)
  bindClinic(root.querySelector('[data-eu-panel=clinic]'),askDice)
}
