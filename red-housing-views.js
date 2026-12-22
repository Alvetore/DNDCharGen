import {button,icon} from './views.js'
import {askRedCheck} from './red-check.js'
import {allVehicles} from './red-fleet.js'
import {petBill} from './red-pets.js'
import {corporateHomes,homes,housingBill,lifestyles,rentFor,foodFor,sleepPenalty,updateHousing,hasMaintenance} from './red-housing.js'

const action=(key,title,symbol='',disabled=false)=>button('redHousing',title,symbol,'small',key,disabled?'disabled':'')
const eb=value=>value.toLocaleString('ru-RU')+' eb'
const option=(key,title,current)=>`<option value="${key}" ${key===current?'selected':''}>${title}</option>`
const select=(key,title,options)=>`<label class="field"><span>${title}</span>
  <span class="select"><select data-red-housing="${key}">${options}</select>${icon('chevron-down',15)}</span></label>`
const row=(...values)=>`<div class="redHousingRow">${values.join('')}</div>`

function plan(h,d,bill){
  const s=h.housing,{home,lifestyle,settled,paidHome,paidLife,rent,food}=bill
  const auto=corporateHomes(d.ranks.exec)[0]||'container'
  const homeOptions=option('','По роли · '+homes[auto][0],s.home)+Object.entries(homes).map(([id,[name,,price]])=>{
    const amount=rentFor(h,d,id)
    const cost=s.owned.includes(id)?'своё':amount===null?(price?'только покупка':'нужна корпорация'):eb(amount)
    return option(id,name+' · '+cost,s.home)
  }).join('')
  const foodOptions=Object.entries(lifestyles).map(([id,[name]])=>
    option(id,name+' · '+eb(foodFor(h,id)),lifestyle)).join('')
  const price=homes[home][2]
  const corporate=corporateHomes(d.ranks.exec).includes(home)&&!s.owned.includes(home)
  return `<strong>${settled?'На следующий месяц':'Расходы на этот месяц'}</strong>
    ${settled||!paidLife?select('lifestyle','Образ жизни · '+eb(food),foodOptions)+
      `<small>${lifestyles[lifestyle][2]} Дополнительные траты назначает рефери.</small>`:''}
    ${settled||!paidHome?`${select('home',rent===null?'Аренда недоступна':'Аренда · '+eb(rent),homeOptions)}
      <small>${homes[home][3]} ${corporate?'Корпорация оплачивает жильё, пока вы в штате.':''}</small>
      ${price&&!s.owned.includes(home)?`<details><summary>Покупка · ${eb(price)} ${icon('chevron-down',15)}</summary>
        <small>Стоимость спишется сразу. Уже внесённая аренда не возвращается.</small>
        ${action('buy','Купить · '+eb(price),'hand-coins',h.money<price)}</details>`:''}`:''}`
}

function payments(h,bill){
  const {settled,rent,food,total,paidLife,paidHome}=bill
  const hungry=h.fbc&&!h.fbc.fed&&!hasMaintenance(h)
  const fatal=hungry&&h.fbc.missed===1
  if(h.fbc?.missed===2)return '<p class="redAlert">Биосистема разрушена после двух месяцев без раствора.</p>'
  const due=total===null?(homes[bill.home][2]?'Смените или купите жильё':'Выберите другое жильё'):
    (settled?'С 1-го числа · ':'К оплате · ')+eb(total)
  return `<div class="redHousingBill"><b>${due}</b><span>В кошельке · ${eb(h.money)}</span></div>
    ${settled&&hungry?`<p class="redAlert">${fatal?'Второй месяц без раствора приведёт к гибели персонажа.':'Месяц без раствора даст штраф −2 ко всем проверкам.'}</p>
      ${row(button('redFbc','Раствор · 100 eb','plus','small','feed',h.money<100?'disabled':''))}
      ${fatal?'<label class="redDeflect"><input type="checkbox" data-red-housing="fatal">Подтверждаю гибель персонажа при смене месяца</label>':''}`:''}
    ${settled?row(action('next','Начать месяц '+(h.housing.month+1),'arrow-right',fatal)):`
      ${total>h.money?`<small class="redAlert">Не хватает ${eb(total-h.money)}.</small>`:''}
      ${!paidLife&&!paidHome&&rent!==0?row(action('food','Образ жизни · '+eb(food),'',food>h.money),
        rent===null?'':action('rent','Аренда · '+eb(rent),'',rent>h.money)):''}
      ${total===null?'':row(action('pay',total?'Оплатить · '+eb(total):'Подтвердить жильё','hand-coins',total>h.money))}
      ${!paidLife&&!h.fbc?'<small>После недели без оплаты образа жизни делайте спасбросок от смерти в начале каждого дня до оплаты.</small>':''}
      ${rent?'<small>За неоплаченную аренду могут выселить 2-го числа.</small>':''}`}`
}

const checks={street:'Выносливость',wild:'Выживание в дикой местности'}
function sleep(h,d){
  const {short,tired}=h.housing
  if(h.workshop?.surge===7)return '<small>Всплеск · 24 ч без штрафа за недосып. Завершите сутки в разделе «Травмы».</small>'
  if(h.fbc)return `<small>ПКТ защищает от измотанности из-за тесноты или неудобной постели. Недосып по-прежнему даёт штраф.</small>
    ${row(action('short','Меньше 6 ч · −2','plus',short===999),action('rest','Выспаться','check',!short))}`
  const cabin=allVehicles(h,d.ranks.nomad||0).find(v=>v.active&&v.current&&v.mods.cabin)
  return `<label class="redDeflect"><input type="checkbox" data-red-housing="tired" ${tired?'checked':''}>
      Измотанность после неудобного сна · −2</label>
    ${row(action('short','Меньше 6 ч · −2','plus',short===999),action('rest','Выспаться','check',!short&&!tired))}
    <details><summary>Ночёвка · СЛ 15 ${icon('chevron-down',15)}</summary>
      <small>На улице или в машине без кровати нужна Выносливость. В дикой местности проверку может пройти товарищ. Провал даёт измотанность на следующий день.</small>
      ${cabin?`<small>${cabin.copy?'У личного транспорта':'У транспорта семьи'} есть жилой отсек · ${cabin.name}.</small>`:''}
      ${d.gear.count.bed?'<small>В снаряжении есть надувная кровать.</small>':''}
      ${row(action('street','Выносливость','dices'),action('wild','Выживание в дикой местности','dices'))}
      <small>В доме тесно, если спящих больше, чем спален плюс один. В кубе помещается один человек. Людей в криостазисе и трупы не считайте.</small>
    </details>
    <small>За каждый день без 6 часов сна подряд добавьте −2. После полноценного сна нажмите «Выспаться». Стр. 105, 153, 165, 380–383.</small>`
}

function housingInfo(month,{paidHome,paidLife,settled,home,lifestyle}){
  const status=month===1?'Стартовый месяц оплачен':settled?'Оплачено':'Ожидает оплаты'
  const terms=`${homes[paidHome||home][0]}${!paidHome?' (план)':''} · ${lifestyles[paidLife||lifestyle][0]}${!paidLife?' (план)':''}`
  return {status,terms}
}

export function housingSummary(h,d){
  const {month}=h.housing
  const {status,terms}=housingInfo(month,housingBill(h,d))
  return `${month===1?'':'Месяц '+month+' · '}${status} · ${terms}`
}

export function housingView(h,d,print=false){
  const s=h.housing,bill=housingBill(h,d),{settled,home,lifestyle,total}=bill
  const penalty=sleepPenalty(h)
  const pets=petBill(h)
  const {status,terms}=housingInfo(s.month,bill)
  const summary=`<h4>Образ жизни и жильё</h4>
    <strong>Месяц ${s.month} · ${status}</strong>
    ${pets.due?`<small>Отдельно за питомцев · ${eb(pets.due)}. Оплата в карточках Cyberpet® на листе.</small>`:''}
    ${h.agent.paidMonth&&h.agent.paidMonth<s.month?'<small>Вдохновитель · продление на Агенте за 50 eb.</small>':''}
    <small>${terms}</small>
    ${s.owned.length?`<small>В собственности · ${s.owned.map(id=>homes[id][0]).join(', ')}</small>`:''}`
  const rest=penalty?`<p class="redAlert">Дней недосыпа · ${s.short}${s.tired?' · Измотанность':''} · −${penalty} ко всем действиям</p>`:''
  if(print)return `<div class="redHousing">${summary}
    ${h.missions?.active?.away?'<small>Выездная миссия · аренду оплачивает работодатель.</small>':''}
    <small>${settled?'Следующий месяц · '+homes[home][0]+' · '+lifestyles[lifestyle][0]:'К оплате'} · ${total===null?'аренда недоступна':eb(total)}</small>${rest}</div>`
  return `<div class="redHousing">${summary}${plan(h,d,bill)}${payments(h,bill)}
    ${row(button('redShop','Обстановка и техника','backpack','small','furniture'),button('redShop','Игры и приставки','dices','small','games'))}
    <strong>Сон</strong>${rest}${sleep(h,d)}</div>`
}

export function changeHousing(h,d,target,tools){
  const {redHousing:field,value}=target.dataset
  if(field==='fatal'){
    target.closest('.redHousing').querySelector('[data-value=next]').disabled=!target.checked
    return
  }
  const op=field||value
  if(Object.hasOwn(checks,op)){
    const name=checks[op],base=d.bases[name]
    return askRedCheck(tools.askDice,{title:name+' · СЛ 15',base,penalty:d.penalty},({total,luck})=>{
      updateHousing(h,d,'tired',total<=15)
      tools.done(name+' · '+total+' против СЛ 15 · '+(total>15?'удобный сон':'измотанность')+(luck?' · УДЧ −'+luck:''))
    })
  }
  const before=h.money
  const error=updateHousing(h,d,op,field==='tired'?target.checked:target.value)
  tools.done(error||(h.money<before?'Списано '+eb(before-h.money)+' · остаток '+eb(h.money):
    op==='next'?'Начался месяц '+h.housing.month:''))
}
