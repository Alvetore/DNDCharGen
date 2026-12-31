import {esc} from './views.js'
import {acquire} from './cp2020-market.js'
import {agencies,tickets,parking} from './cp2020-nightcity-gear.js'
import {ages,areas,callRate,fame,information,lines,origins,parkingRisk,phoneNumber,prefixes,topics} from './cp2020-nightcity-terminal.js'
import {cityRoll,citySelect} from './cp2020-nightcity-views.js'
import {transitPanel,setupTransit} from './cp2020-nightcity-transit.js'
import {tabbedWindow} from './cp2020-referee-views.js'

const percent=[{count:1,sides:100}]
const status='<div role="status" class="cpTotal"></div>'
const field=(panel,key)=>panel.querySelector('[data-'+key+']')
const check=(key,name)=>`<label class="euCheck"><input data-${key} type="checkbox">${esc(name)}</label>`
const indexed=entries=>entries.map((name,i)=>[i,name])
const sign=n=>n>0?'+'+n:String(n).replace('-','−')
const modifiers=rows=>indexed(rows.map(([label,n])=>label+(n?' · '+sign(n):'')))
function database(){
  return `<h3>Общая база · с. 182</h3>
    <div class="cpPair">
      <label class="field"><span>Число публикаций · +5 за каждую</span><input type="number" min="0" step="1" value="0" inputmode="numeric" data-publications></label>
      ${citySelect('person','Известность',modifiers(fame))}
      ${citySelect('age','Давность',modifiers(ages))}
      ${citySelect('place','Где появилась информация',modifiers(origins))}
    </div>
    <div class="ncChecks">
      ${check('open','Общедоступна · +10')}${check('secret','Секретна или незаконна · −70')}
      ${topics.map(([label,n],i)=>check('topic-'+i,label+' · '+sign(n))).join('')}
    </div>
    <div class="cpInset" data-chance aria-live="polite"></div>
    ${cityRoll('lookup','Найти информацию · 1к100')}${status}
    <small>Отметьте все подходящие признаки. Содержание найденной записи определяет Рефери.</small>`
}
function setupDatabase(panel,askDice){
  const button=field(panel,'lookup'),result=panel.querySelector('[role=status]')
  function refresh(){
    result.textContent=''
    const info=information({
      publications:field(panel,'publications').valueAsNumber,open:field(panel,'open').checked,secret:field(panel,'secret').checked,
      subjects:topics.map((_,i)=>i).filter(i=>field(panel,'topic-'+i).checked),
      person:field(panel,'person').value,age:field(panel,'age').value,place:field(panel,'place').value
    })
    button.disabled=!info
    field(panel,'chance').textContent=info?'Шанс · '+info.chance+'%'+(info.mods.length>1?
      ' · 95 '+info.mods.slice(1).map(sign).join(' ')+(info.total!==info.chance?' = '+info.total+'% до ограничения':''):''):
      'Укажите целое число публикаций от нуля.'
    if(!info)return
    button.onclick=()=>askDice('Найти сведения · '+info.chance+'%',percent,roll=>{
      const face=roll(100)
      result.textContent='1к100 · '+face+(face<=info.chance?' · Запись найдена':' · Нет сведений')
    })
  }
  panel.oninput=refresh
  refresh()
}

const codes=rows=>rows.map(([n,v])=>[n,n+' · '+v])
function phone(){
  return `<h3>Телефонный справочник · с. 182</h3>
    ${citySelect('line','Чей номер ищем',indexed(lines.map(([name,n])=>name+' · '+n+'%')))}
    ${citySelect('prefix','Префикс абонента',codes(prefixes),553)}
    ${cityRoll('find','Найти номер · 1к100')}${status}
    <small>Игровой номер. После удачного поиска бросьте 4к6 для четырёх последних цифр.</small>
    <h3>Стоимость звонка</h3>
    ${citySelect('from','Местный звонок из района',codes(prefixes),551)}
    <div class="cpInset" data-local aria-live="polite"></div>
    <div class="cpPair">
      ${citySelect('area-from','Межгород · откуда',codes(areas),666)}
      ${citySelect('area-to','Куда',codes(areas),213)}
    </div>
    <div class="cpInset" data-long aria-live="polite"></div>
    <small>Показаны ставки в eb по номиналу. Звонок не совершается, деньги не списываются.</small>`
}
function setupPhone(panel,askDice){
  const result=panel.querySelector('[role=status]'),prefix=field(panel,'prefix'),line=field(panel,'line')
  const number=key=>Number(field(panel,key).value)
  function refresh(){
    const rate=callRate(number('from'),number('prefix'),true)
    const long=callRate(number('area-from'),number('area-to'),false)
    field(panel,'local').textContent='До '+prefix.value+' · '+rate.toFixed(2)+' eb за 3 мин по примеру книги. С округлением до целого · '+Math.round(rate)+' eb.'
    field(panel,'long').textContent=long==null?'Внутри одной зоны действует местный тариф.':long.toFixed(2)+' eb за минуту'
  }
  panel.oninput=event=>{
    if(event.target===prefix||event.target===line)result.textContent=''
    refresh()
  }
  field(panel,'find').onclick=()=>askDice('Поиск номера · '+lines[line.value][1]+'%',percent,roll=>{
    const n=roll(100),found=n<=lines[line.value][1]
    result.textContent='1к100 · '+n+(found?' · Запись найдена':' · Номер не найден')
    if(found)askDice('Игровой номер · последние четыре цифры',[{count:4,sides:6}],next=>{
      result.textContent+=' · '+phoneNumber(prefix.value,next)
    })
  })
  refresh()
}

const when=['За неделю','За 3 дня','За 2 дня','Накануне','В день события']
function booking(isTicket){
  const items=isTicket?tickets:parking
  return `<h3>${isTicket?'Билетные агентства · с. 24':'Стоянка · с. 28'}</h3>
    ${citySelect('item',isTicket?'Агентство и событие':'Где оставить транспорт',indexed(items.map(e=>e.name)))}
    <div class="cpPair">
      ${citySelect('when',isTicket?'Когда покупаем':'Время',indexed(isTicket?when:['Днём','Ночью']))}
      <label class="field"><span data-unit></span><input data-qty type="number" inputmode="numeric" min="1" max="9999" step="1" value="1"></label>
    </div>
    <div class="cpInset" data-preview aria-live="polite"></div>
    <small data-note hidden></small>
    ${cityRoll('try','Проверить наличие · 1к100')}${status}
    <button class="primary" type="button" data-pay hidden>Оплатить</button>
    <small>${isTicket?'Цены в книге указаны в $. Кузница считает их в eb по номиналу. Проверка одна на заказ.':
      'Номера взяты с флэш-карты. Частные площадки доступны только в экстренных случаях и в список не входят.'}
    После оплаты расход сохраняется в снаряжении.</small>`
}
function setupBooking(panel,isTicket,h,{askDice,render}){
  const result=panel.querySelector('[role=status]'),pay=field(panel,'pay'),button=field(panel,'try')
  const reset=()=>{
    pay.hidden=true
    pay.onclick=null
    result.textContent=''
    const item=(isTicket?tickets:parking)[field(panel,'item').value]
    const date=Number(field(panel,'when').value),agency=agencies[item.agency]
    const qty=field(panel,'qty').valueAsNumber
    const chance=isTicket?agency.odds[date]:parkingRisk(item,date===1)
    const note=field(panel,'note')
    note.hidden=item.id!=='nc-lot-3'
    note.textContent=note.hidden?'':'По карте на с. 28 час стоит 6 eb, в описании C4#5 — 1 eb. Уточните у Рефери перед оплатой. Здесь действует тариф карты.'
    field(panel,'unit').textContent=isTicket?'Билеты':item.unit==='час'?'Часы':'Дни'
    button.disabled=!Number.isInteger(qty)||qty<1||qty>9999
    field(panel,'preview').textContent=button.disabled?'Укажите целое количество от 1 до 9999.':
      (isTicket?'Есть билеты · ':'Все места заняты · ')+chance+'%'+(agency?.over?' · Овербукинг '+agency.over+'%':'')+
      ' · '+item.price+' eb × '+qty+' = '+item.price*qty+' eb'
    if(button.disabled)return
    button.onclick=()=>askDice(item.name,percent,roll=>{
      pay.hidden=true
      const face=roll(100),available=isTicket?face<=chance:face>chance
      result.textContent='1к100 · '+face+(available?' · Есть места':' · Мест нет')
      if(!available)return
      function offer(){
        pay.hidden=false
        pay.textContent='Оплатить '+item.price*qty+' eb'
        pay.onclick=()=>{
          try{acquire(h,item.id,{qty})}
          catch(error){result.textContent=error.message;return}
          pay.hidden=true
          pay.onclick=null
          result.textContent='Оплачено · '+item.name+' · Осталось '+h.money+' eb'
          render()
        }
      }
      if(!agency?.over)return offer()
      result.textContent+=' · Требуется проверка овербукинга'
      askDice('КАРП · овербукинг '+agency.over+'%',percent,next=>{
        const over=next(100)
        result.textContent='Наличие · '+face+' · КАРП · '+over
        if(over<=agency.over){result.textContent+=' · Место продано дважды. Уточните у Рефери.';return}
        result.textContent+=' · Билеты доступны'
        offer()
      })
    })
  }
  panel.oninput=reset
  reset()
}

export function dataTerm(h,tools){
  const root=tabbedWindow(tools,'dt','Дата Терм · Найт-Сити',[
    ['info','Сведения',database()],['phone','Телефон',phone()],['transit','Транспорт',transitPanel],
    ['tickets','Билеты',booking(true)],['parking','Парковка',booking(false)]
  ])
  const panel=id=>root.querySelector('[data-dt-panel="'+id+'"]')
  setupDatabase(panel('info'),tools.askDice)
  setupPhone(panel('phone'),tools.askDice)
  setupTransit(panel('transit'),tools.askDice)
  setupBooking(panel('tickets'),true,h,tools)
  setupBooking(panel('parking'),false,h,tools)
}
