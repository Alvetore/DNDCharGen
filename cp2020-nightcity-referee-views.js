import {esc} from './views.js'
import {fold,refereeWindow} from './cp2020-referee-views.js'
import {ncZones,ncSites,securityText,securityLevels,decodeThreat} from './cp2020-nightcity.js'
import {cityRoll,citySelect,zoneOptions,siteOptions} from './cp2020-nightcity-views.js'
import {districts,opponents,streetTables,rollStreet,storefronts} from './cp2020-nightcity-referee.js'

const list=rows=>'<ol>'+rows.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ol>'
const status='<div class="cpTotal" role="status"></div>'
function encounters(area,askDice,code){
  const district=districts.get(code),zone=ncZones.get(code)
  if(!district?.encounters.length){
    area.innerHTML=`<div class="cpInset">${esc(zone.brief)}<p>С. ${zone.pages} · ${code==='D'?'Соберите улицу на вкладке «Боевая зона».':'В книге для пригорода нет отдельной таблицы встреч.'}</p></div>`
    return
  }
  const {contacts,encounters:events,pages}=district
  area.innerHTML=`<small>С. ${pages} · ${esc(zone.brief)}</small>
    ${cityRoll('encounter','Встреча · 1к'+events.length)}${status}
    ${fold('Все исходы · '+events.length,list(events))}
    ${fold('Связи и личности · '+contacts.length,list(contacts))}`
  area.querySelector('[data-encounter]').onclick=()=>askDice(zone.name+' · встреча',[{count:1,sides:events.length}],roll=>{
    const n=roll(events.length)
    area.querySelector('[role=status]').textContent=n+' · '+events[n-1]
  })
}
function street(){
  return `<h3>Улица в Боевой зоне · с. 171–172</h3>
    <small>Бросайте отдельно для каждого элемента. Для здания первая кость даёт тип, вторая — состояние. Для банды вторая кость даёт численность с прибавкой 1.</small>
    <div class="cpPair ncStreet">${streetTables.map((t,i)=>`<div class="cpInset">
      ${cityRoll('street',t.name+' · '+t.count+'к'+t.sides,i)}${status}</div>`).join('')}</div>
    <h3>Маленький Китай · с. 158</h3>
    <small>Сначала определите число лавок в доме, затем бросьте по 1к10 за каждую.</small>
    ${cityRoll('shops','Заполнить дом · 1к10')}<div data-stores role="status"></div>`
}
function securityPanel(code,address){
  const zone=ncZones.get(code)
  const rows=zone.sites.length?[['','Выберите место'],...siteOptions(zone)]:[['','Нет нумерованных мест']]
  const site=ncSites.get(address)
  return `<h3>Охрана здания · с. 40–41</h3>
    ${citySelect('address',zone.name,rows,site?.code===code?address:'')}
    <small data-assessment></small>
    <small>Район сцены можно сменить на вкладке «Встречи». Выбор героя при этом сохранится.</small>
    ${citySelect('level','Уровень безопасности',[['','Уточнить у Рефери'],...securityLevels.map(([name],i)=>[i,i+' · '+name])])}
    <div class="cpInset" role="status"></div>`
}
function setupSecurity(panel,code,address){
  panel.innerHTML=securityPanel(code,address)
  const selected=panel.querySelector('[data-address]'),levels=panel.querySelector('[data-level]')
  const result=panel.querySelector('[role=status]')
  levels.onchange=()=>{
    if(!levels.value){result.textContent='Выберите уровень для этой сцены.';return}
    const [,lock,trap,detail]=securityLevels[levels.value]
    result.innerHTML=`<strong>Замки · ${lock} · Сигнализация или ловушки · ${trap}</strong><p>${esc(detail)}</p>`
  }
  selected.onchange=()=>{
    const site=ncSites.get(selected.value)
    panel.querySelector('[data-assessment]').textContent=site?'С. '+site.page+' · Охрана · '+securityText(site.security):'Можно задать уровень вручную.'
    levels.value=Number.isInteger(site?.security)?site.security:''
    levels.onchange()
  }
  selected.onchange()
}
function threat(){
  return `<h3>Код угрозы · с. 40–41, 54–55</h3>
    ${citySelect('opponent','Служба или банда',[['','Свой код'],...opponents.map((g,i)=>[i,g.name+' · '+g.threat])],0)}
    <small data-profile></small>
    <label class="field"><span>Мастерство, оружие, броня</span>
      <input type="text" data-code maxlength="3" placeholder="E4D" autocomplete="off"></label>
    <div class="cpInset" role="status"></div>
    <small>Уровень угрозы от E до AA оценивает противника в целом. Код задаёт параметры при РЕФ 8 и ТЕЛО 7.</small>`
}
function setupThreat(panel){
  const select=panel.querySelector('[data-opponent]'),input=panel.querySelector('[data-code]')
  const result=panel.querySelector('[role=status]'),profile=panel.querySelector('[data-profile]')
  function update(){
    const t=decodeThreat(input.value)
    if(!t){result.textContent='Введите букву A–E, цифру 1–5 и букву A–E. Например, E4D.';return}
    result.innerHTML=`<strong>${t.code} · База ${t.base} · SP ${t.sp}</strong>
      <p>РЕФ 8 + навык ${t.rank} = ${t.base}</p>${esc(t.weapon)}`
  }
  select.onchange=()=>{
    const g=opponents[select.value]
    profile.textContent=g?'Уровень '+g.level+' · '+g.detail:''
    if(g)input.value=g.threat
    update()
  }
  input.oninput=()=>{select.value='';select.onchange()}
  select.onchange()
}

export function cityReferee(zone,address,tools){
  const {askDice}=tools
  const root=refereeWindow(tools,'nc','Найт-Сити',[
    ['meet','Встречи',`${citySelect('district','Район сцены',zoneOptions,zone||'A1')}<div class="cpFields" data-events></div>`],
    ['street','Боевая зона',street()],['security','Охрана',''],['threat','Угрозы',threat()]
  ],[])
  const selector=root.querySelector('[data-district]')
  selector.onchange=()=>{
    encounters(root.querySelector('[data-events]'),askDice,selector.value)
    setupSecurity(root.querySelector('[data-nc-panel=security]'),selector.value,address)
  }
  selector.onchange()
  setupThreat(root.querySelector('[data-nc-panel=threat]'))
  for(const button of root.querySelectorAll('[data-street]')){
    const table=streetTables[button.dataset.street]
    button.onclick=()=>askDice('Боевая зона · '+table.name,[{count:table.count,sides:table.sides}],roll=>{
      button.nextElementSibling.textContent=rollStreet(table,roll)
    })
  }
  root.querySelector('[data-shops]').onclick=()=>askDice('Число лавок',[{count:1,sides:10}],roll=>{
    const count=roll(10),output=root.querySelector('[data-stores]')
    output.textContent='Лавок в доме · '+count
    askDice('Лавки в доме · по 1к10 на каждую',[{count,sides:10}],next=>{
      output.innerHTML=list(storefronts(count,next))
    })
  })
  if(zone==='D')root.querySelector('[data-nc-tab=street]').click()
}
