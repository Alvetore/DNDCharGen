import {button,esc,icon,option} from './views.js'
import {ldlNodes,ldlLimit,ldlDistance,ldlPlan,readLDL,routeValues} from './cp2020-ldl.js'

const points=[...ldlNodes.values()]
const coord=p=>String.fromCharCode(65+p.x)+(p.y+1)
const money=n=>String(n).replace('.',',')+' eb'
const minRounds=route=>Math.max(1,route.length-1)
const sameCell=(a,b)=>ldlDistance(a,b)===0
const tiles=new Map()
for(const p of points){
  const key=p.orbit?'orbit'+coord(p):coord(p)
  if(!tiles.has(key))tiles.set(key,[])
  tiles.get(key).push(p)
}

export function ldlSummary(ldl){
  if(!ldl)return ''
  const {nodes,distance,trace,rounds,fee}=ldlPlan(ldl)
  return `<div class="cpLDLSummary"><h4>Маршрут LDL</h4>
    <p>${nodes.map(n=>esc(n.name)).join(' → ')}</p>
    <p>Клеток · ${distance} · Раундов · ${rounds} · Сбор · ${money(fee)} (без списания)<br>
      Трассировка · ${routeValues(ldl)} = ${trace}</p></div>`
}

// Схематичный фон служит ориентиром. Все расчёты опираются на координаты LDL.
const land=`<g class="ldlLand">
  <path d="M.6 3.7 2 3.2 4 3.8 5 3 6.8 3.3 6.7 4.7 6.1 5.3 6 6.4 5 7.3 4 7.4 5.6 8.6 4.3 8.4 3 7.6 2 5.7 1.4 5Z"/>
  <path d="M5 8.7 5.7 8.1 7 8.6 8 9.5 7 11 6.4 12.5 6 10.4 5 9.4Z"/>
  <path d="M7 1.6 8.6 1.5 8.2 3.4 7.5 4Z M9.2 6.8 9.5 5.2 10.4 4.6 11.6 4.1 12 3.1 15 2.7 16 3 18.3 2 20.5 3 18.5 4.6 17 6.3 16 7.4 15 7.8 14.6 7.3 13.7 8.2 13.4 7.2 12.1 6.8 11 6.4Z"/>
  <path d="M9 6.7 11.1 6.8 12.3 8.1 11.4 9.6 10.4 10.9 9.8 9 8.6 8.7 8.3 7.8Z M16 10.8 17.8 10 18.7 11.3 17.8 12.5 16.9 11.8 16 12Z"/>
  </g>`
const space=`<g class="ldlOrbits">
  <circle cx="10.5" cy="6.5" r="5.4"/><circle cx="10.5" cy="6.5" r="3"/>
  <ellipse cx="13.8" cy="6.5" rx="5.2" ry="2.5"/>
  <circle cx="10.5" cy="6.5" r="1.25" class="ldlLand"/>
  <text x="10.5" y="6.65">Земля</text></g>`

function chart(selected,route){
  const path=route.map(id=>ldlNodes.get(id)).filter(p=>p.orbit===selected.orbit)
  const line=path.map(({x,y},i)=>{
    if(!i)return 'M'+(x+.5)+' '+(y+.5)
    const turn=Math.round((path[i-1].x+x)/2)+.5
    return 'H'+turn+'V'+(y+.5)+'H'+(x+.5)
  }).join(' ')
  const last=path.at(-1)
  const pins=[...tiles.values()].filter(group=>group[0].orbit===selected.orbit).map(group=>{
    const active=group.includes(selected)
    const onPath=group.some(p=>path.includes(p))
    const p=active?selected:group.find(node=>path.includes(node))??group.find(node=>node.id==='new-york')??group[0]
    const label=esc(coord(p)+' · '+group.map(n=>n.name).join(' / '))
    const far=last&&ldlDistance(last,p)>5
    return `<button type="button" class="ldlPin${onPath?' ldlVisited':''}${far?' ldlFar':''}"
      style="grid-area:${p.y+1}/${p.x+1}" data-ldl-node="${p.id}" aria-pressed="${active}"
      title="${label}" aria-label="${label}">${p.code}${group.length>1?'<sup>+</sup>':''}</button>`
  }).join('')
  return `<div class="ldlPlane"><svg viewBox="0 0 21 13" aria-hidden="true">
    ${selected.orbit?space:land}
    ${line?'<path class="ldlLine" d="'+line+'"/>':''}
    </svg>${pins}</div>`
}

function form(){
  const choices=[false,true].map(orbit=>`<optgroup label="${orbit?'Орбитсвилл':'Земля'}">${points.filter(p=>p.orbit===orbit)
    .map(p=>option(p.id,p.name+' · '+coord(p))).join('')}</optgroup>`).join('')
  return `<div class="cpLDL cpShot cpFields">
    <div class="between wrapRow"><b data-ldl-map-title></b>${button('read','Правила LDL','book-open','small plain','cp2020/rule/ldl')}</div>
    <div class="ldlLayout">
      <div class="cpFields">
        <div class="ldlChart" data-ldl-chart role="group" aria-label="Сетка LDL, 21 на 13 клеток"></div>
        <small>Знак «+» объединяет узлы в одной клетке. Приглушённые узлы дальше пяти клеток.</small>
        <div class="ldlPicker"><label class="field"><span>Узел LDL</span><select data-ldl-city>${choices}</select></label>
          <button type="button" class="primary" data-ldl-add>Добавить</button></div>
        <div class="row wrapRow" data-ldl-neighbors></div>
        <div data-ldl-info></div>
        <div class="between wrapRow">
          <button type="button" class="small" data-ldl-roll>${icon('dices')} Проверить безопасность</button>
          <small data-ldl-result role="status"></small>
        </div>
      </div>
      <div class="cpFields">
        <div class="between wrapRow"><b>Маршрут</b><button type="button" class="small" data-ldl-clear>Сбросить</button></div>
        <div class="cpFields" data-ldl-confirm hidden>
          <b>Сбросить маршрут, включая сохранённый?</b>
          <div class="row wrapRow"><button type="button" class="danger small" data-ldl-yes>Да, сбросить</button>
            <button type="button" class="small" data-ldl-no>Отмена</button></div></div>
        <div data-ldl-list class="ldlStops"></div>
        <label class="field"><span>Раундов в Сети</span>
          <input type="number" step="1" min="1" max="9999" value="1" inputmode="numeric" data-ldl-rounds></label>
        <div data-ldl-total class="cpTotal" role="status"></div>
        <div data-ldl-error role="alert"></div>
        <small>Сборы показаны для расчёта. Деньги не списываются.</small>
        <details><summary>Как читать схему ${icon('chevron-down')}</summary>
          <small>Выберите узел на карте или в списке. «Добавить» продолжает маршрут, «Заменить» меняет указанную точку на выбранную.
          Прыжок занимает раунд. Считайте по сторонам клеток, до пяти за прыжок. Между узлами в одной клетке расстояние равно нулю.
          На схеме с. 146 Найт-Сити отнесён к соседней клетке Пацифики по примеру с. 144.
          Для Земли и Орбитсвилла стройте отдельные маршруты. Переход между картами согласуйте с Рефери.
          Значения трассировки взяты со с. 147. У Денвера там 1, в примере на с. 152 — 2.</small>
        </details>
        <div class="modalFoot row"><button type="button" class="primary" data-ldl-save>Сохранить</button>
          ${button('close','Закрыть','','plain')}</div>
      </div>
    </div>
  </div>`
}

export function ldlDialog(h,{modal,show,render,toast,askDice}){
  if(h?.system!=='cp2020'||h.role!=='netrunner')return toast('Карта Сети доступна только Нетраннеру.')
  show('Карта Сети · LDL',form())
  const root=modal.querySelector('.cpLDL')
  const get=key=>root.querySelector('[data-ldl-'+key+']')
  const city=get('city'),rounds=get('rounds'),chartBox=get('chart'),list=get('list')
  let route=[...(h.ldl?.route??[])]
  city.value=route.at(-1)??'night-city'
  rounds.value=h.ldl?.rounds??1

  function preview(){
    const error=get('error'),total=get('total')
    error.textContent=''
    get('save').disabled=true
    if(!route.length){
      total.textContent='Выберите начальный узел.'
      return
    }
    try{
      const {distance,trace,fee}=ldlPlan({route,rounds:rounds.valueAsNumber})
      total.innerHTML=`<strong>${distance} кл. · ${money(fee)}</strong>
        <div>Прыжков · ${route.length-1} · Трассировка · ${trace}</div>
        <small>${distance} × ${rounds.valueAsNumber} × 0,2 eb</small>`
      get('save').disabled=false
    }catch(e){total.textContent='';error.textContent=e.message}
  }
  function select(id){
    const node=ldlNodes.get(id),last=ldlNodes.get(route.at(-1))
    const distance=last?ldlDistance(last,node):0
    city.value=id
    get('map-title').textContent=(node.orbit?'Орбитсвилл':'Земля')+' · '+coord(node)
    get('result').textContent=''
    get('confirm').hidden=true
    get('error').textContent=''
    chartBox.innerHTML=chart(node,route)
    const pin=chartBox.querySelector('[aria-pressed=true]')
    if(pin.offsetLeft<chartBox.scrollLeft||pin.offsetLeft+pin.offsetWidth>chartBox.scrollLeft+chartBox.clientWidth)
      chartBox.scrollLeft=pin.offsetLeft-(chartBox.clientWidth-pin.offsetWidth)/2
    if(!chartBox.dataset.centered||pin.offsetTop<chartBox.scrollTop||pin.offsetTop+pin.offsetHeight>chartBox.scrollTop+chartBox.clientHeight)
      chartBox.scrollTop=pin.offsetTop-(chartBox.clientHeight-pin.offsetHeight)/2
    chartBox.dataset.centered='1'
    const group=points.filter(p=>sameCell(p,node))
    const neighbors=get('neighbors')
    neighbors.hidden=group.length<2
    neighbors.innerHTML=group.length<2?'':group.map(p=>`<button class="small" type="button"
      data-ldl-node="${p.id}" aria-pressed="${id===p.id}">${esc(p.name)}</button>`).join('')
    const reason=route.length>=ldlLimit?'В маршруте уже '+ldlLimit+' узлов.':
      distance===null?'Другая карта. Начните отдельный маршрут.':last===node?'Текущая точка маршрута.':
      distance>5?'До узла '+distance+' кл. Добавьте промежуточный узел.':''
    get('add').disabled=!!reason
    get('info').innerHTML=`<b>${node.code} · ${esc(node.name)}</b> · ${esc(node.region)}
      <div>Безопасность · ${node.security} · Трассировка · ${node.trace}</div>
      <small>Контроль · ${esc(node.owner||'не указан')}</small>
      <div class="ldlHint">${reason||(last?'До узла · '+distance+' кл.':'Начало маршрута')}</div>`
    preview()
  }
  function update(next){
    const min=minRounds(next)
    const n=rounds.valueAsNumber
    const value=n===minRounds(route)?min:Math.max(n,min)
    try{
      if(next.length)readLDL({route:next,rounds:value})
    }catch(e){get('error').textContent=e.message;return}
    route=next
    rounds.min=min
    rounds.value=next.length?value:1
    rounds.disabled=!route.length
    get('clear').disabled=!route.length
    list.innerHTML=route.map((id,i)=>{
      const node=ldlNodes.get(id)
      const step=i?ldlDistance(ldlNodes.get(route[i-1]),node)+' кл.':'Старт'
      return `<div class="ldlStop">
        <button type="button" class="plain" data-ldl-pick="${id}"><span>${i+1}. ${esc(node.name)}
          <small>${step} · Трассировка ${node.trace}</small></span></button>
        <button type="button" class="small" data-ldl-replace="${i}" aria-label="Заменить узел ${i+1}">Заменить</button>
        <button type="button" class="square" title="Убрать" aria-label="Убрать узел ${i+1}" data-ldl-remove="${i}">${icon('x',15)}</button>
      </div>`
    }).join('')||'<small>Добавьте узлы в порядке прохождения.</small>'
    select(city.value)
  }
  const confirm=()=>{get('confirm').hidden=false;get('no').focus()}
  root.onclick=event=>{
    const target=event.target.closest('button')
    if(!target)return
    const {ldlNode,ldlPick,ldlReplace,ldlRemove}=target.dataset
    if(ldlNode||ldlPick){
      select(ldlNode||ldlPick)
      if(ldlNode&&!event.detail)chartBox.querySelector('[aria-pressed=true]').focus()
    }
    if(ldlReplace!==undefined)update(route.map((id,i)=>i===Number(ldlReplace)?city.value:id))
    if(ldlRemove!==undefined){
      if(route.length===1)return confirm()
      update(route.filter((_,i)=>i!==Number(ldlRemove)))
    }
  }
  city.onchange=()=>select(city.value)
  rounds.oninput=preview
  get('add').onclick=()=>{
    update([...route,city.value])
    list.scrollTop=list.scrollHeight
  }
  get('roll').onclick=()=>{
    const node=ldlNodes.get(city.value)
    askDice('Безопасность LDL · '+node.name,[{sides:10,count:1}],roll=>{
      const face=roll(10)
      get('result').textContent='1к10 ('+face+') против '+node.security+' · '+
        (face>=node.security?'Успех':'Неудача. Последствия определите с Рефери на с. 144–145.')
    })
  }
  get('clear').onclick=confirm
  get('no').onclick=()=>{get('confirm').hidden=true;get('clear').focus()}
  get('yes').onclick=()=>{
    h.ldl=null
    update([])
    render()
    toast('Маршрут LDL сброшен.')
  }
  get('save').onclick=()=>{
    try{h.ldl=readLDL({route,rounds:rounds.valueAsNumber})}
    catch(e){get('error').textContent=e.message;return}
    render()
    modal.close()
    toast('Маршрут LDL сохранён.')
  }
  update(route)
}
