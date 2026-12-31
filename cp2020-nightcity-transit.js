// «Путеводитель по Найт-Сити», с. 15–19. Только игровые расписания.
// Начало интервала включено, конец исключён. Промежутки без данных оставлены пустыми.
export const transitWindows={
  bus:[
    ['05:00','08:00',20,20],['08:00','16:00',35,20],
    ['16:30','19:00',10,20],['19:00','24:00',30,40]
  ],
  rail:[
    ['05:00','08:00',10,30],['08:30','12:00',15,20],['12:30','16:00',30,10],
    ['16:30','19:00',10,50],['19:30','24:00',30,30]
  ]
}
export const delayEvents={
  bus:['Драка на дороге','Нападение на автобус','Поломка автобуса','Авария','Угон автобуса','Бунт водителя'],
  rail:['Мятеж в вагоне','Захват заложников','Техническая неисправность','Столкновение с транспортом','Человек на путях','Бунт машиниста']
}

// Два направления рейсов. В каждой строке время по трём портам в порядке следования.
const outbound=[
  ['06:00','07:00','10:30'],['09:30','10:30','12:00'],['12:00','13:00','14:30'],
  ['17:00','18:00','19:30'],['21:00','22:00','23:30']
]
const inbound=[
  ['04:00','05:00','06:30'],['06:30','08:00','09:00'],['08:30','10:00','11:00'],
  ['13:30','15:00','16:00'],['18:00','19:30','20:30']
]
const ferries=[
  ['Найт-Сити → Норт-Оук',outbound,0,1],['Найт-Сити → Пасифика',outbound,0,2],
  ['Норт-Оук → Найт-Сити',inbound,1,2],['Пасифика → Найт-Сити',inbound,0,2]
]
// На с. 15 для Лос-Анджелеса у TCA стоит невозможное 50:00. Час не восстанавливаем.
const west='Западные Тихоокеанские',atlas='Atlas',tca='TCA'
const flights=[
  ['Лос-Анджелес',[west,'06:00 12:00 18:00 00:00'],[atlas,'06:00 12:00 18:00 00:00'],[tca,'13:00 18:00 00:00']],
  ['Сиэтл',[west,'07:00 12:30 19:00 01:00'],[atlas,'03:00 12:00 18:00 12:00']],
  ['Сан-Франциско',[west,'06:00 13:00 20:00 22:00'],[atlas,'04:00 13:00 20:00 01:30'],[tca,'04:00 13:00 21:00 01:00']],
  ['Сакраменто',[west,'05:00 14:00 18:00 03:00']],
  ['Денвер',[west,'09:00 13:00 21:00 02:00'],[tca,'07:00 15:00 19:00 01:00']],
  ['Солт-Лейк-Сити',[west,'05:00 15:00 18:00 01:00'],[tca,'08:00 16:00 20:00 23:00']],
  ['Гавайи',[atlas,'05:00 11:00 19:00 23:00']],
  ['Австралия',[atlas,'06:00 11:00 21:00 01:15']],
  ['Токио',[atlas,'07:00 12:00 16:00 02:00']],
  ['Гуам',[atlas,'09:00 15:00 23:00 04:00']],
  ['Сент-Луис',[tca,'06:00 14:00 19:00 23:00']],
  ['Даллас',[tca,'07:00 15:00 20:00 22:00']],
  ['Атланта',[tca,'06:00 14:00 20:00 12:00']]
]
const modes={bus:'Автобус НСТК',rail:'Поезд НСРСТ',ferry:'Паром',air:'Вылет из Найт-Сити'}
const routes={ferry:ferries,air:flights}
const clock=time=>typeof time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
const minutes=time=>Number(time.slice(0,2))*60+Number(time.slice(3))

export function transitAt(mode,time){
  if(!clock(time)||!Object.hasOwn(transitWindows,mode))return null
  const windows=transitWindows[mode]
  const found=windows.find(([start,end])=>time>=start&&time<end)
  if(!found)return {next:windows.find(([start])=>start>time)?.[0]??windows[0][0]}
  const [start,end,interval,chance]=found
  return {start,end,interval,chance}
}

export function upcomingTransit(mode,index,time){
  if(!clock(time)||!Object.hasOwn(routes,mode)||!Number.isInteger(index))return []
  const route=routes[mode][index]
  if(!route)return []
  const [,rows,from,to]=route
  const times=mode==='ferry'
    ?rows.map(row=>({at:row[from],arrival:row[to],duration:minutes(row[to])-minutes(row[from])}))
    :route.slice(1).flatMap(([carrier,list])=>list.split(' ').map(at=>({at,carrier})))
  return times.map(trip=>({...trip,wait:(minutes(trip.at)-minutes(time)+1440)%1440,nextDay:trip.at<time}))
    .sort((a,b)=>a.wait-b.wait)
}

export function transitDelay(mode,roll){
  if(!Object.hasOwn(delayEvents,mode))throw Error('Выберите автобус или поезд.')
  const die=sides=>{
    const n=roll(sides)
    if(!Number.isInteger(n)||n<1||n>sides)throw Error('Нужен результат 1к'+sides+'.')
    return n
  }
  const faces=[die(10),die(10),die(10)],event=die(6)
  return {faces,minutes:faces.reduce((a,b)=>a+b),event,reason:delayEvents[mode][event-1]}
}

const duration=n=>n<60?n+' мин.':Math.floor(n/60)+' ч'+(n%60?' '+n%60+' мин.':'')
const options=rows=>rows.map(([key,title])=>`<option value="${key}">${title}</option>`).join('')
export const transitPanel=`
  <h3>Городской транспорт и рейсы</h3>
  <div class="cpPair">
    <label class="field"><span>Транспорт</span><select data-transit="mode">${options(Object.entries(modes))}</select></label>
    <label class="field"><span>Время по расписанию</span><input type="time" value="09:00" data-transit="time"></label>
  </div>
  <div data-transit="destination" hidden>
    <label class="field"><span>Направление</span><select data-transit="route"></select></label>
  </div>
  <div class="cpInset" data-transit="preview" role="status"></div>
  <div data-transit="actions"><button type="button" class="small" data-transit="roll">Проверить задержку · 1к100</button></div>
  <div class="cpTotal" data-transit="result" role="status"></div>
  <details><summary>Расписание</summary><div data-transit="list"></div></details>
  <small data-transit="note"></small>`

export function setupTransit(root,askDice){
  const field=key=>root.querySelector('[data-transit="'+key+'"]')
  const mode=field('mode'),time=field('time'),route=field('route'),preview=field('preview')
  const actions=field('actions'),button=field('roll'),result=field('result'),list=field('list'),note=field('note')
  const lines=items=>'<ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul>'
  function refresh(){
    const type=mode.value,at=time.value
    result.textContent=''
    button.disabled=true
    list.innerHTML=''
    note.textContent=''
    if(!clock(at)){
      preview.textContent='Укажите часы и минуты.'
      return
    }
    if(Object.hasOwn(transitWindows,type)){
      const current=transitAt(type,at)
      preview.textContent=current.next
        ?'Для этого времени интервал не указан. Следующий начинается в '+current.next+'.'
        :'С '+current.start+' до '+current.end+' · каждые '+current.interval+' мин. · шанс задержки '+current.chance+'%'
      button.disabled=!!current.next
      list.innerHTML=lines(transitWindows[type].map(([a,b,m,p])=>a+'–'+b+' · '+m+' мин. · '+p+'%'))
      note.textContent='С. '+(type==='bus'?18:19)+'. Начало интервала включено. При задержке бросьте 3к10 на минуты и 1к6 на причину.'
      return
    }
    const trips=upcomingTransit(type,Number(route.value),at)
    if(!trips.length){
      preview.textContent='Выберите направление.'
      return
    }
    const first=trips[0]
    preview.textContent=(first.wait?'Отправление через '+duration(first.wait):'Отправление сейчас')+
      ' · '+(first.nextDay?'завтра в ':'')+first.at+
      (first.arrival?' · прибытие '+first.arrival+' · в пути '+duration(first.duration)
        :' · '+[...new Set(trips.filter(t=>t.wait===first.wait).map(t=>t.carrier))].join(', '))
    list.innerHTML=lines(trips.map(t=>(t.nextDay?'Завтра ':'')+t.at+(t.arrival?' → '+t.arrival:' · '+t.carrier)))
    note.textContent=type==='ferry'?'С. 16. Для рейсов после полуночи используется то же расписание.':
      'С. 15. Указано время вылета. Для следующих суток расписание повторяется.'+
      (route.value==='0'?' У TCA пропущено ошибочное время «50:00».':'')+
      (route.value==='1'?' В книге у Atlas полдень указан дважды.':'')
  }
  mode.onchange=()=>{
    const destinations=routes[mode.value]
    field('destination').hidden=!destinations
    actions.hidden=!!destinations
    route.innerHTML=destinations?options(destinations.map(([title],i)=>[i,title])):''
    refresh()
  }
  time.oninput=route.onchange=refresh
  button.onclick=()=>{
    const type=mode.value,current=transitAt(type,time.value)
    if(!current?.chance)return
    askDice(modes[type]+' · шанс задержки '+current.chance+'%',[{count:1,sides:100}],roll=>{
      const n=roll(100)
      const prefix='1к100 · '+n+' из 100 · '
      if(n>current.chance){
        result.textContent=prefix+'без задержки'
        return
      }
      result.textContent=prefix+'задержка'
      askDice('Задержка · '+modes[type],[{label:'Минуты',count:3,sides:10},{label:'Причина',count:1,sides:6}],next=>{
        const delay=transitDelay(type,next)
        result.textContent=prefix+delay.faces.join(' + ')+' = '+delay.minutes+' мин. · 1к6 ('+delay.event+') · '+delay.reason
      })
    })
  }
  mode.onchange()
}
