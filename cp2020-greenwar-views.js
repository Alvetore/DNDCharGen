import {esc,button,icon,option} from './views.js'
import {issued,majority,finale,gwTypes,gwFunds,gwTeams,journal,previewEntry,impactRolls,nextTable,marketRoll,reward} from './cp2020-greenwar.js'
import {gwInvestors} from './cp2020-greenwar-investors.js'
import {gwReferee} from './cp2020-greenwar-referee.js'

const number=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:5})
const n=value=>number.format(value)
const eb=value=>n(value)+' eb'
const percent=value=>n(value*100/issued)+'%'
const read=(id,label)=>button('read',label,'book-open','plain cpRead','cp2020/greenwar/'+id)
const heading=(label,content)=>`<details><summary>${esc(label)}${icon('chevron-down')}</summary>${content}</details>`
const control=(key,label,min,value='',step=1,max=999999999)=>`<label class="field"><span>${esc(label)}</span>
  <input data-gw="${key}" type="number" inputmode="${min<0?'text':step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`
const menu=(key,label,values,current)=>`<label class="field"><span>${esc(label)}</span>
  <select data-gw="${key}">${Object.entries(values).map(([v,s])=>option(v,s,current)).join('')}</select></label>`
const dayField=day=>control('day','День операции',day,day,1,9999)
const summary=s=>`День ${s.day} · ${n(s.shares)} акций Liverpool Shipping (${percent(s.shares)}) · поддержка ${n(s.support)} голосов`
export function gwLink(h,print=false){
  const s=h.greenwar.length?journal(h.greenwar).state:null
  if(print)return s?`<h4>Зелёная война</h4><p>${summary(s)}. Основной счёт · ${eb(s.capital/100)}. Резерв · ${eb(s.reserve/100)}. Гонорар · ${n(s.fee)} акций Браунинга.</p>`:''
  return `<div class="cpGWLink">${button('cpGreenwar','Зелёная война · журнал','landmark','wide')}${s?`<small>${summary(s)}</small>`:''}</div>`
}

function overview(s){
  const votes=s.shares+s.support
  const figures=[['Основной счёт',eb(s.capital/100)],['Конфиденциальный',eb(s.reserve/100)],['Котировка',s.quote===null?'Не задана':eb(s.quote)]]
  return `<section class="gwOverview">
    <div class="between"><strong>Liverpool Shipping</strong><small>День ${s.day}</small></div>
    <div class="between"><b>${percent(s.shares)}</b><span>${n(s.shares)} из ${n(issued)} акций</span></div>
    <progress max="${issued}" value="${s.shares}" aria-label="Доля Браунинга"></progress>
    <div class="gwFigures">${figures.map(([title,v])=>`<div><small>${title}</small><strong>${v}</strong></div>`).join('')}</div>
    <p>Голоса союзников · ${n(s.support)}. ${votes>=majority?'У коалиции большинство.':'Для большинства не хватает '+n(majority-votes)+' голосов.'}</p>
    <p>Гонорар на человека · ${n(s.fee)} акций группы Браунинга.</p>
    </section>`
}

function entryText(row){
  const {kind,privateDeal,qty,price}=row
  if(kind==='support')return 'Поддержка · '+n(qty)+' голосов'
  if(kind==='fee')return 'Гонорар · '+n(qty)+' акций Браунинга'
  if(kind==='expense')return gwFunds[row.fund]+' · −'+eb(price)
  if(kind==='quote')return 'Котировка · '+eb(price)
  const amount=qty*Math.round(price*100)/100
  return gwTypes[kind]+(privateDeal?' напрямую':' на бирже')+' · '+n(qty)+' × '+eb(price)+' · '+(kind==='buy'?'−':'+')+eb(amount)
}

function fields(kind,s){
  if(kind==='support')return control('qty','Всего голосов союзников',0,s.support,1,issued)+
    '<small>Укажите новый итог без собственных акций. Пересмотрите поддержку при смене владельца пакета.</small>'
  if(kind==='fee')return control('qty','Акций Браунинга на человека',1,s.fee,1,1000)+
    '<small>Гонорар за работу. Он не меняет пакет Liverpool Shipping и личный баланс.</small>'
  if(kind==='expense')return menu('fund','Списать со счёта',gwFunds,'capital')+
    control('price','Сумма, eb',0.01,'',0.01)+`<div class="gwWide">${heading('Найм команды · с. 55',
      '<p>Поиск через Фиксера · ЭМП + Уличный делец, сложность 15. Для скидки 20% · КРУТ + Знание улиц, сложность 18.</p>'+
      gwTeams.map(([name,fee])=>`<div class="gwTeam"><span>${name}</span>${[fee,fee*0.8].map((cost,i)=>
        `<button type="button" class="small" data-cost="${cost}" data-team="${name}">${i?'−20% · ':''}${eb(cost)}</button>`).join('')}</div>`).join(''))}</div>`
  const cost=control('price','За акцию, eb',0.01,s.quote??'',0.01)
  if(kind==='quote')return cost+'<small>Введите объявленную Рефери цену Liverpool Shipping.</small>'
  return control('qty','Число акций',1,'',1,issued)+cost+
    '<label class="gwWide gwCheck"><input data-gw="privateDeal" type="checkbox">Прямая сделка с владельцем вне биржи</label>'
}
function history(entries){
  if(!entries.length)return ''
  return `<div class="gwLog"><div class="between"><h3>Записи · ${entries.length}</h3>
    <button type="button" class="small" data-undo>Отменить последнюю</button></div>
    <ol>${entries.slice().reverse().map(row=>`<li><small>День ${row.day}</small> ${esc(entryText(row))}${row.note?`<p>${esc(row.note)}</p>`:''}</li>`).join('')}</ol></div>`
}
const field=(root,key)=>root.querySelector('[data-gw="'+key+'"]')
const numeric=(root,key)=>field(root,key)?.valueAsNumber

export function greenwar(h,{show,modal,render,askDice}){
  // Секретные параметры живут только до закрытия журнала и не входят в героя.
  let pending=0
  function open(kind='buy',message='',draft){
    const book=journal(h.greenwar),{state:s,entries}=book
    show('Зелёная война',`<div class="cpGW">
      ${overview(s)}
      <div class="cpActions">${read('briefing','Брифинг')}${read('budget','Счета')}${read('quote','Прогноз')}
        <button type="button" class="small" data-referee>Рефери · спойлеры</button></div>
      ${message?`<div class="cpReceipt" role="status">${esc(message)}</div>`:''}
      <div class="cpPair">${menu('kind','Запись',gwTypes,kind)}${dayField(s.day)}</div>
      <div class="cpPair gwEdit">${fields(kind,s)}</div>
      <label class="field"><span>Пометка для команды</span><input data-gw="note" maxlength="180" placeholder="Например, договор в Йорке"></label>
      <div class="cpTotal" role="status"></div>
      <button type="button" class="primary wide" data-post>Записать</button>
      <small>Журнал хранится у этого героя. Личные деньги и инвентарь остаются без изменений.</small>
      ${history(entries)}
    </div>`)
    const root=modal.querySelector('.cpGW'),post=root.querySelector('[data-post]'),total=root.querySelector('.cpTotal')
    const get=key=>field(root,key)
    if(draft)for(const input of root.querySelectorAll('[data-gw]')){
      const value=draft[input.dataset.gw]
      if(input.type==='checkbox')input.checked=value
      else input.value=value
    }
    const preview=()=>{
      try{
        const result=previewEntry(book,{kind:get('kind').value,day:numeric(root,'day'),qty:numeric(root,'qty'),
          price:numeric(root,'price'),fund:get('fund')?.value,privateDeal:get('privateDeal')?.checked,note:get('note').value.trim()})
        const {row,state}=result
        const balance=row.kind==='expense'?row.fund:['buy','sell'].includes(row.kind)?'capital':null
        total.textContent=entryText(row)+(balance?' · остаток '+eb(state[balance]/100):'')
        post.disabled=false
        return result
      }catch(error){total.textContent=error.message;post.disabled=true}
    }
    get('kind').oninput=()=>{root.querySelector('.gwEdit').innerHTML=fields(get('kind').value,s)}
    root.oninput=preview
    root.querySelector('.gwEdit').onclick=e=>{
      const team=e.target.closest('[data-cost]')
      if(!team)return
      get('price').value=team.dataset.cost
      if(!get('note').value||get('note').value===get('note').dataset.suggestion){
        get('note').value=get('note').dataset.suggestion='Найм · '+team.dataset.team
      }
      preview()
    }
    post.onclick=()=>{
      const result=preview()
      if(!result)return
      h.greenwar.push(result.row)
      render()
      open(result.row.kind,'Записано · '+entryText(result.row))
    }
    const undo=root.querySelector('[data-undo]')
    if(undo)undo.onclick=()=>{
      const last=h.greenwar.pop()
      render()
      open(last.kind,'Отменено · '+entryText(last)+'. Можно исправить и записать заново.',last)
    }
    root.querySelector('[data-referee]').onclick=()=>referee(book)
    preview()
  }
  function referee(book){
    const s=book.state
    show('Зелёная война · Рефери',`<div class="cpGW">
      <button class="plain" type="button" data-return>${icon('arrow-left')}Скрыть и вернуться в журнал</button>
      ${refereePanel(s,pending)}
    </div>`)
    const root=modal.querySelector('.cpGW')
    root.querySelector('[data-return]').onclick=()=>open()
    const result=root.querySelector('[data-result]')
    for(const button of root.querySelectorAll('[data-table]'))button.onclick=()=>{
      const table=Number(button.dataset.table),price=numeric(root,'price'),modifier=numeric(root,'modifier'),pr=field(root,'pr').checked
      const die=[{count:1,sides:10}]
      const finish=(face,extra)=>{
        try{
          const step=marketRoll({price,modifier,table,face,extra,pr})
          const second=step.table!==table?' → табл. '+step.table+' · '+extra:''
          result.textContent='Табл. '+table+' · бросок '+face+(table===9?' · итог '+step.total:'')+second+' · '+eb(price)+' → '+eb(step.price)+' · следующая поправка '+signed(step.modifier)
          field(root,'price').value=step.price
          field(root,'modifier').value=pending=step.modifier
        }catch(error){result.textContent=error.message}
      }
      if(![field(root,'price'),field(root,'modifier')].every(input=>input.reportValidity()&&input.value!=='')){
        result.textContent='Укажите цену и целую поправку.'
        return
      }
      askDice('Рынок · таблица '+table,die,(roll,manual)=>{
        const face=roll(10),next=table===9?nextTable(face+modifier+(pr?2:0)):table
        if(next===table)return finish(face)
        if(!manual)return finish(face,roll(10))
        askDice('Рынок · таблица '+next,die,extra=>finish(face,extra(10)))
      })
    }
    root.querySelector('[data-publish]').onclick=()=>{
      let row
      try{
        row=previewEntry(book,{kind:'quote',price:numeric(root,'price'),day:numeric(root,'day'),note:''}).row
      }catch(error){result.textContent=error.message;return}
      h.greenwar.push(row)
      render()
      open('buy','В журнал внесена котировка · '+eb(row.price))
    }
    const payout=root.querySelector('[data-payout]')
    const calculate=()=>{
      try{payout.textContent=rewardText(reward(s.fee,numeric(root,'incidents'),field(root,'lost').checked))}
      catch(error){payout.textContent=error.message}
    }
    field(root,'incidents').oninput=field(root,'lost').oninput=calculate
    calculate()
    root.querySelector('[data-months]').onclick=e=>askDice('Срок изменения цены',[{count:2,sides:6}],roll=>{
      e.target.textContent='Срок в месяцах · '+(roll(6)+roll(6))+' (2к6)'
    })
  }
  open()
}

const signed=value=>value>0?'+'+value:String(value)
function rewardText({now,dividend,later}){
  const show=value=>value<0?'уточните у Рефери':eb(value)
  return 'Сейчас · '+show(now)+' / В квартал · '+show(dividend)+' / Через 2к6 месяцев · '+show(later)
}
function refereePanel(s,pending){
  const investors=gwInvestors.map(i=>heading(i.name,`<p>${i.shares===null?'Размер пакета не указан':n(i.shares)+' акций · '+percent(i.shares)} · с. ${i.pages}</p><p>${esc(i.note)}</p>`))
  const chapters=[...new Set(gwReferee.map(e=>e.group))].map(group=>heading(group,gwReferee.filter(e=>e.group===group).map(e=>
    `<article><b>${esc(e.name)}</b> <small>с. ${e.pages}</small><p>${esc(e.brief)}</p><p>${esc(e.full)}</p>
     ${Object.entries(e.fields||{}).map(([k,v])=>`<p><b>${esc(k)}</b> · ${esc(v)}</p>`).join('')}</article>`).join('')))
  return `<section class="gwOverview">
    <div class="between"><strong>Рынок · день ${s.day}</strong><small>PDF, с. 60–63</small></div>
    <p>Покупки на бирже · ${n(s.buy)}. Продажи · ${n(s.sell)}.</p>
    <p>По объёму за день · подъёмов ${impactRolls(s,'buy')}, падений ${impactRolls(s,'sell')}. Броски сделайте вручную за каждые полные 5% в каждом направлении.</p>
    <p>${s.shares>=finale?'У Браунинга есть 51% для финала.':'До пакета 51% · '+n(finale-s.shares)+' акций.'} Голоса коалиции · ${percent(s.shares+s.support)}.</p>
  </section>
  <div class="cpPair">${control('price','Котировка, eb',0.01,s.quote??'',0.01)}${control('modifier','Поправка к таблице 9',-9999,pending,1,9999)}</div>
  <label class="gwCheck"><input data-gw="pr" type="checkbox">Кампания Альказара · +2 к таблице 9</label>
  <div class="cpActions">${['День · 9','Падение · 10','Подъём · 11'].map((name,i)=>`<button type="button" class="small" data-table="${9+i}">${icon('dices',16)}${name}</button>`).join('')}</div>
  <div class="cpTotal" data-result role="status">Бросьте по таблице 9 один раз за день наблюдения. Для событий используйте таблицы 10 и 11.</div>
  <div class="cpPair">${dayField(s.day)}<button type="button" class="primary" data-publish>Записать только цену</button></div>
  <small>Броски скрыты. Запишите поправку отдельно до закрытия журнала. День укажите вручную. В журнал попадут только день и цена.</small>
  ${heading('Гонорар · '+n(s.fee)+' акций на человека',`<p>Сначала вычитается ущерб, затем учитывается потеря контракта. Отрицательные суммы требуют решения Рефери.</p>
    ${control('incidents','Число инцидентов',0,0,1,999)}
    <label class="gwCheck"><input data-gw="lost" type="checkbox">Утрачен контракт Biotechnica</label>
    <div class="cpTotal" role="status" data-payout></div><button type="button" class="small" data-months>Срок · 2к6 месяцев</button>`)}
  ${heading('Акционеры на начало операции','<p>Неполный реестр. Для Мишо и свободной продажи точные числа не приведены.</p>'+investors.join(''))}
  <h3>Памятки по главам</h3>${chapters.join('')}`
}
