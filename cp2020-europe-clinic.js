import {catalog,lossRule,validMoney} from './cp2020-market.js'
import {icon,option} from './views.js'

// Скандинавские кибер-клиники, с. 172. Отдельная оценка курса без покупки и установки.
export function clinicQuote(id,level,rate,fast=false){
  const item=catalog.get(id)
  if(item?.kind!=='cyber'||!Number.isInteger(level)||level<1||level>(item.levels||1))return null
  if(!validMoney(rate)||rate<=0||rate>1000||typeof fast!=='boolean')return null
  const rule=lossRule(item,level)
  if(!rule||rule.scale<=0)return null
  const days=rule.base+rule.count*6*rule.scale
  if(!(days>0))return null
  const cents=Math.round(rate*100)
  const price=Math.round(cents*days*(fast?110:100)/100)/100
  const penalty=Math.ceil((100000-cents)/10000)
  return {rule,days,price,penalty,fast}
}

export function clinicResult({rule,penalty,fast},roll){
  function d6(){
    const n=roll(6)
    if(!Number.isInteger(n)||n<1||n>6)throw Error('Нужен результат 1к6.')
    return n
  }
  const firstFaces=Array.from({length:rule.count},d6)
  const secondFaces=Array.from({length:rule.count},d6)
  const value=(faces,minus)=>Math.max(0,rule.base+rule.scale*faces.reduce((sum,n)=>sum+Math.max(0,n-minus),0))
  const first=value(firstFaces,0),second=value(secondFaces,penalty)
  const months=6-(fast?d6():0)
  return {firstFaces,secondFaces,first,second,loss:Math.max(0,first-second),months}
}

const format=n=>n.toLocaleString('ru-RU')
const menu=(key,label,options)=>`<label class="field"><span>${label}</span><span class="select"><select data-clinic="${key}">${options}</select>${icon('chevron-down',15)}</span></label>`
export function clinicPanel(){
  const implants=[...catalog.values()].filter(item=>clinicQuote(item.id,1,1000)).sort((a,b)=>a.name.localeCompare(b.name,'ru'))
  return `<h3>Скандинавские кибер-клиники · с. 172</h3>
    ${menu('item','Имплант',implants.map(item=>option(item.id,item.name,'c-kerenzikov')).join(''))}
    <div class="cpPair">
      ${menu('level','Уровень','')}
      <label class="field"><span>Цена дня, eb</span><input type="number" inputmode="decimal" min="0.01" max="1000" step="0.01" value="1000" data-clinic="rate"></label>
    </div>
    ${menu('fast','Запись',option(0,'За 6 месяцев',0)+option(1,'На 1к6 месяцев раньше (+10% за курс)',0))}
    <div class="cpTotal" data-clinic="preview" role="status"></div>
    <div class="cpActions"><button type="button" class="small" data-clinic="roll">${icon('dices',16)}Рассчитать цену человечности</button></div>
    <div class="cpTotal" data-clinic="result" role="status"></div>
    <small>Курс без цены импланта и операции. Лист героя не меняется. За каждые начатые 100 eb экономии в день вычтите 1 из каждой кости повторного броска. В расчёте минимум на кости и за бросок — 0. Для фиксированной цены вычитается та же величина, 0,5 ЦЧ занимает полдня.</small>`
}

export function bindClinic(root,askDice){
  const field=key=>root.querySelector('[data-clinic="'+key+'"]')
  const item=field('item'),level=field('level'),rate=field('rate'),fast=field('fast')
  const preview=field('preview'),button=field('roll'),result=field('result')
  const quote=()=>clinicQuote(item.value,Number(level.value),rate.valueAsNumber,fast.value==='1')
  function refresh(){
    const plan=quote()
    result.textContent=''
    button.disabled=!plan
    if(!plan){
      preview.textContent='Укажите цену дня от 0,01 до 1 000 eb с точностью до сотых.'
      return
    }
    const {rule,days,price,penalty}=plan
    const formula=rule.count+'к6'+(rule.scale===0.5?'/2':'')+(rule.base>0?'+'+rule.base:rule.base||'')
    const repeat=rule.count?'Повторный бросок '+formula+(penalty?' · −'+penalty+' с каждой кости':' без штрафа'):'Фиксированная ЦЧ'
    preview.textContent='Максимум ЦЧ '+format(days)+' · Курс '+format(days)+' дн. · '+format(price)+' eb · '+repeat
  }
  item.onchange=()=>{
    const max=catalog.get(item.value)?.levels||1
    level.innerHTML=Array.from({length:max},(_,i)=>option(i+1,i+1,1)).join('')
    level.disabled=max===1
    refresh()
  }
  level.onchange=rate.oninput=fast.onchange=refresh
  button.onclick=()=>{
    const plan=quote()
    if(!plan)return refresh()
    const {count}=plan.rule
    const groups=count?['Цена человечности','Повторный бросок'].map(label=>({label,count,sides:6})):[]
    if(plan.fast)groups.push({label:'Сокращение очереди',count:1,sides:6})
    const done=roll=>{
      const {firstFaces,secondFaces,first,second,loss,months}=clinicResult(plan,roll)
      const faces=count?' · Кости '+firstFaces.join(', ')+' / '+secondFaces.join(', '):''
      result.textContent='ЦЧ '+format(first)+' − '+format(second)+(second>first?' → 0':' = '+format(loss))+' · Очередь '+months+' мес.'+faces
    }
    if(groups.length)askDice('Кибер-клиника · '+catalog.get(item.value).name,groups,done)
    else done()
  }
  item.onchange()
}
