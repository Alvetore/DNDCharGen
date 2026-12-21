import {button,esc} from './views.js'
import {calculateRed,changeRedHumanity} from './red.js'
import {askRedCheck,checkFormula} from './red-check.js'
import {edgeEffect,edgeStatusLines,humanityEvents,setEra} from './red-edgerunner.js'

const btn=(value,title,symbol='',disabled=false)=>button('redEdge',title,symbol,'small',value,disabled?'disabled':'')
export function eraPicker(h){
  const {enabled,freePort}=h.edge
  const era=(value,year,active)=>button('redEdge',year,active?'check':'','',value,`aria-pressed="${active}"`)
  const swap=h.kit.link&&!h.fbc?(h.granted.link?' Нейролинк вернётся в рюкзак.':h.creation?.issued.link?' Заменит выданный Нейролинк.':' Заменит Нейролинк с возвратом 500 eb.'):''
  return `<div class="redEraPicker">
    <div class="between">
      <strong>Эпоха<small>${enabled?'Бегущие по Грани':'Cyberpunk RED'}</small></strong>
      <div class="row" role="group" aria-label="Эпоха">
        ${era('red','2045',!enabled)}${era('edge','2070-е',enabled)}
      </div>
    </div>
    ${h.kit.neuroport?`<small>Нейропорт установлен${freePort?' без потери ЧЕЛ':''}. При смене эпохи снаряжение сохраняется.</small>`:
      `<div class="row wrapRow">
        ${btn('starter',enabled?'Установить Нейропорт':'В 2070-е с Нейропортом','component')}
        <small>При создании бесплатно, без потери ЧЕЛ.${swap}${enabled?' Нужен для немедицинских имплантов.':''}</small>
      </div>`}
    ${enabled?'<small>Становление — в биографии. Для событий и эффектов среды нажмите ЧЕЛ на листе.</small>':''}
  </div>`
}

export function edgeStatus(h,d){
  const active=edgeStatusLines(h,d)
  return active.length?`<p class="redHint">${active.join(' · ')}</p>`:''
}
export function humanityRolls(){
  return `<details class="redEra" data-red-panel="edgerolls"><summary>Потеря и восстановление ЧЕЛ · 2070-е</summary>
    <p class="redHint">События учитывайте сразу, среду — в начале месяца после оплаты образа жизни. Бросок сразу изменит ЧЕЛ до предела терапии.</p>
    ${humanityEvents.map(([title,...examples],i)=>`<h4>${title}</h4>${examples.map((text,j)=>
      `<div class="redEdgeRow">${btn('human:'+i+':'+(j+1),(i%2?'+':'−')+(j+1)+'к6','dices')}<small>${text}</small></div>`).join('')}`).join('')}
  </details>`
}

export function edgePanel(h,d){
  const e=h.edge,n=h.kit.immunoblocker||0
  if(!e.enabled&&!n&&!e.doseMonth&&!e.withdrawal&&!h.kit.berserkEdge&&!h.kit.davidSandy)return ''
  const blocker=e.doseMonth?btn('expire','Завершить эффект · СЛ 21','dices'):
    e.withdrawal?`<p class="redHint">${e.rescued?'Дополнительная потеря предотвращена.':'Две дозы за действие до конца минуты предотвратят потерю 4к6 ЧЕЛ.'}</p>
       <div class="row wrapRow">${e.rescued?'':btn('rescue','Ввести 2 дозы','',n<2)}
       ${btn('tick','Прошёл раунд','',e.withdrawal<=1)}
       ${btn('resolve',e.rescued?'Прошла минута':'Прошла минута · −4к6 ЧЕЛ')}</div>`:
    btn('dose','Ввести дозу · +2к6 ЧЕЛ','dices',!n)
  return `${edgeStatus(h,d)}
    ${h.kit.berserkEdge?`<h4>Имплант Берсерк</h4>
      <p class="redHint">20 раундов без штрафов за ранения. Спасброски от смерти остаются.</p>
      <div class="row wrapRow">${e.berserk<0?btn('cool','Прошёл час'):e.berserk?
        btn('round','Прошёл раунд')+btn('end','Прошла минута'):btn('start','Активировать действием','zap')}</div>`:''}
    ${h.kit.davidSandy?`<h4>Сандевистан Дэвида</h4>
      <p class="redHint">Свободная активация. Если ЧЕЛ уже ниже нуля, ПЧ также наносит прямой урон по ПЗ.</p>
      ${btn('sandy','Активировать · −2к6 ЧЕЛ','zap')}`:''}
    ${e.enabled||n||e.doseMonth||e.withdrawal?`<h4>Иммуноблокаторы · ${n} доз</h4>
      <p class="redHint">До следующего месяца или решения ГМ. При окончании эффекта проверьте Сопротивление пыткам/наркотикам.</p>
      ${blocker} ${button('redShop','Аптека','hand-coins','small','street')}`:''}
    ${e.enabled?humanityRolls():''}`
}
export function changeEdge(h,d,target,{done,askDice,show}){
  const [action,index,count]=target.dataset.value.split(':')
  if(action===(h.edge.enabled?'edge':'red'))return
  if(['red','edge','starter'].includes(action))return done(setEra(h,action))
  const result=(title,body)=>{
    done()
    const after=calculateRed(h)
    show(title,`<p>${body}</p><p><strong>ЧЕЛ ${d.humanity} → ${after.humanity}</strong> · ЭМП ${after.effective.ЭМП}${d.current===after.current?'':' · ПЗ '+after.current}</p>
      ${after.humanity<0?'<p class="redAlert">Экстремальный киберпсихоз. Передайте контроль ГМ.</p>':''}${edgeStatus(h,after)}`)
  }
  if(action==='expire'){
    const base=d.bases['Сопротивление пыткам/наркотикам'],title='Иммуноблокаторы · СЛ 21'
    return askRedCheck(askDice,{title,base,penalty:d.penalty},check=>{
      const error=edgeEffect(h,d,action,check.total)
      if(error)return done(error)
      result(title,checkFormula(base,d.penalty,check)+' = '+check.total+'. '+(check.total>21?'Без побочных эффектов.':'За 20 раундов введите две дозы действием или потеряете 4к6 ЧЕЛ.'))
    })
  }
  const human=action==='human'&&h.edge.enabled&&humanityEvents[index]?.[count]
  const dice=human?Number(count):action==='dose'||action==='sandy'?2:action==='resolve'&&!h.edge.rescued?4:0
  if(!dice)return done(edgeEffect(h,d,action))
  const title=human?humanityEvents[index][0]:action==='sandy'?'Сандевистан Дэвида':'Иммуноблокаторы'
  askDice(title,[{count:dice,sides:6}],roll=>{
    const faces=Array.from({length:dice},()=>roll(6)),sum=faces.reduce((a,b)=>a+b,0)
    if(human)changeRedHumanity(h,d,index%2?sum:-sum)
    else{
      const error=edgeEffect(h,d,action,sum)
      if(error)return done(error)
    }
    const tip=action==='sandy'?' Переместитесь на вершину Инициативы. При активации в свой ход получите дополнительное Действие или Движение.':''
    result(title,esc(faces.join(' + '))+' = '+sum+'.'+tip)
  })
}
