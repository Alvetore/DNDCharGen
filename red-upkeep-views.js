import {button,icon,esc} from './views.js'
import {checkFormula} from './red-check.js'
import {housingBill,lifestyles} from './red-housing.js'
import {gunTitle} from './red-gun.js'
import {conditions,purposes,upkeepTypes,timeSteps,faultDetails,upkeepRule,upkeepValue,upkeepCheck,
  finishUpkeep,trackUpkeep,setCondition,addFault,resolveFault,advanceUpkeep} from './red-upkeep.js'

const cash=n=>n.toLocaleString('ru-RU')+' eb'
const action=(op,title,symbol='dices')=>button('redUpkeep',title,symbol,'small',op)
const row=(...values)=>'<div class="redUpkeepRow">'+values.join('')+'</div>'
const summary=title=>'<summary>'+title+icon('chevron-down',16)+'</summary>'
const field=(label,content)=>'<label class="field"><span>'+label+'</span>'+content+'</label>'
const select=(key,label,options,selected='')=>field(label,`<span class="select"><select data-upkeep="${key}" ${key==='source'?'data-red-upkeep="source"':''}>
  ${options.map(([id,text])=>`<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(text)}</option>`).join('')}
  </select>${icon('chevron-down',15)}</span>`)
const input=(panel,key)=>panel.querySelector('[data-upkeep="'+key+'"]')
const detail=(title,body)=>'<details>'+summary(title)+body+'</details>'
const titles={inspect:'Осмотр',service:'Обслуживание',field:'Полевая починка',repair:'Ремонт',fault:'Неисправность'}
const duration=n=>n%1200===0?n/1200+' ч':n%20===0?n/20+' мин':n+' раунд.'
const itemName=item=>item.name+(item.label?' · '+item.label:'')
function typeFor(item){
  const {id,section}=item
  if(item.frame)return 'skeleton'
  if(id==='exoOmega')return 'frame'
  if(id==='mercurius'||id==='spider')return 'chair'
  if(id==='suzumebachi'||id==='observer'||section==='pet')return 'drone'
  if(id==='deck'||id.startsWith('deck.'))return 'deck'
  if(item.cyber){
    if(['arm','leg','limb'].includes(section)||id==='shoulder')return 'limb'
    if(['eye','audio'].includes(section)||['face','array','bugEye','monoVision'].includes(id))return 'sense'
    if(['neural','chip'].includes(section))return 'neural'
    return 'implant'
  }
  if(section==='armor')return 'armor'
  if(item.thrown||item.pack&&item.caliber==='grenade')return 'explosive'
  if(item.skill)return ['Холодное оружие','Луки и арбалеты'].includes(item.skill)?'blade':'weapon'
  if(section==='devices'||['agent','headphones','bd','camera','ex1','recorder','amp','computer','scanner','phone',
    'vr','radar','music','radio','smartGlasses','smartLens','smartEars','bugs'].includes(id))return 'electronics'
  return 'gear'
}
function seed(panel,item,gun){
  const id=item?.id,type=item?typeFor(item):'gear'
  const purpose=['camera','ex1','recorder'].includes(id)?'media':['guitar','amp','drum'].includes(id)?'rockerboy':
    ['bodyweight','vr'].includes(id)?'netrunner':'own'
  input(panel,'type').value=type
  input(panel,'purpose').value=purpose
  input(panel,'name').value=gun?gunTitle(gun).slice(0,120):item?itemName(item).slice(0,120):''
  input(panel,'price').value=item?.price??100
}
function newItem(h,d){
  const source=d.gear.lines.map(({item,n})=>[item.key,itemName(item)+(n>1?' ×'+n:'')])
  for(const [slot,gun] of Object.entries(h.guns.names))source.push([slot,gunTitle(gun)+' · № '+slot.split(':')[1]])
  return `<details data-red-upkeep-panel="add">${summary('Добавить экземпляр')}
    ${source.length?select('source','Заполнить из снаряжения',[['','Ввести вручную'],...source]):''}
    ${field('Предмет или отдельная опция','<input data-upkeep="name" maxlength="120" placeholder="Например, куртка №2">')}
    ${row(select('type','Тип',Object.entries(upkeepTypes).map(([id,[label]])=>[id,label])),
      field('Полная цена, eb','<input data-upkeep="price" type="number" min="0" max="999999999" inputmode="numeric" value="100">'))}
    ${select('purpose','Назначение',Object.entries(purposes))}
    ${row(select('state','Состояние',Object.entries(conditions)),action('add','Вести учёт','plus'))}
    <small>Для каждого экземпляра и опции создайте свою запись. Покупки и деньги не меняются. Тип и назначение можно уточнить перед добавлением.</small>
  </details>`
}
function faultView(item,i,f,j,print){
  const [,text,effect]=f.face?faultDetails(item,f.face):[0,f.note]
  const key=i+':'+j
  return `<div class="redUpkeepFault">
    <strong>${f.face?'к6 · '+f.face:'Решение рефери'}${f.left?' · '+duration(f.left):''}${item.field?' · приостановлено':''}</strong>
    <div>${esc(text)}</div>
    ${print?'':row(item.field?'':effect==='damage'?action('apply:'+key,'Снять 5 ПЗ у героя','heart-pulse'):
      effect==='break'?action('apply:'+key,'Использовано · разрушить','check'):
      Array.isArray(effect)?action('fault:'+key,effect[0]+' · СЛ'+effect[1]):'',
      action('end:'+key,'Завершить','check'))}
  </div>`
}
function faultForm(item,i){
  const results=Array.from({length:6},(_,n)=>[n+1,(n+1)+' · '+faultDetails(item,n+1)[1]])
  return detail('Неисправность',`<small>По решению рефери или после 1 на к10 при использовании повреждённой вещи. Стр. 22–26.</small>
    ${row(action('roll:'+i,'Бросить 1к6'))}
    ${row(select('face','По таблице',results),action('choose:'+i,'Применить','check'))}
    ${row(field('Своя неисправность','<input data-upkeep="note" maxlength="240">'),action('custom:'+i,'Записать','plus'))}
    <small>Завершайте разовые эффекты после отыгрыша. Ситуативные поправки и расход снаряжения учитывайте за столом.</small>`)
}
function itemView(h,d,item,i,print){
  const {state,type,purpose,serviced,faults}=item
  const rule=upkeepRule(h,d,item)
  const checked=serviced===h.housing.month
  const title=`№${i+1} · ${esc(item.name)} · ${conditions[state]}`
  const value=upkeepValue(item)
  const price=state==='ok'?'':value?' · для сделки или переработки ≈ '+cash(value):' · цену определяет рефери'
  const repair=state==='broken'?upkeepCheck(h,d,item,'repair'):null
  const service=rule.blocked?'Скрытый дефект мешает обслуживанию.':
    rule.exempt?'Обслуживание включено в ролевую льготу.':
    rule.covered?'Обслуживание входит в образ жизни'+(rule.boost?' с учётом роли':'')+'.':
    'Обслуживание · СЛ'+rule.dc+' · '+rule.time+' · при провале '+rule.half
  const note=state==='lost'?'Использовать и ремонтировать нельзя.':
    repair?'Нельзя использовать до ремонта · СЛ'+repair.dc+' · '+repair.time:service
  const info=`<small>${upkeepTypes[type][0]} · ${purposes[purpose]} · ${cash(item.price)}${price}</small>
    <small>${rule.skill} · основа ${d.bases[rule.skill]} · ${note}</small>
    ${state!=='lost'?`<small>${purpose==='other'?'Образ жизни не покрывает чужую вещь.':'Нужный образ жизни · '+rule.required}
    ${serviced?' · Обслужено в месяце '+serviced:''}</small>`:''}
    ${item.field?'<p>Полевая починка · осталось '+duration(item.field)+'</p>':''}
    ${faults.map((f,j)=>faultView(item,i,f,j,print)).join('')}`
  if(print)return `<div class="redUpkeepCard"><strong>${title}</strong>${info}</div>`
  const serviceButton=state==='lost'||rule.blocked||checked&&state==='ok'?'':repair?
    action('repair:'+i,'Ремонт · СЛ'+repair.dc):rule.covered?action('service:'+i,'Обслужить без броска','check'):
    action('service:'+i,'Обслужить · СЛ'+rule.dc)
  const fieldButton=item.field?action('resume:'+i,'Вернуть неисправности','clock'):
    faults.length&&d.training.active.field?action('field:'+i,'Полевая починка · СЛ'+rule.dc):''
  return `<details class="redUpkeepCard" data-red-upkeep-panel="item-${i}">
    ${summary(title)}${info}${row(serviceButton,fieldButton)}
    ${detail('Осмотр · 1 мин',`<small>СЛ13 или итог чужой Фальсификации. Фиксер ранга 4+ узнаёт о повреждении без броска, если его не скрывали.</small>
      ${row(field('Фальсификация','<input data-upkeep="opposed" type="number" min="-999" max="999" placeholder="Необязательно">'),
        action('inspect:'+i,'Осмотреть'))}`)}
    ${state==='damaged'&&!item.field?faultForm(item,i):''}
    ${detail('Решение рефери',`${row(select('state','Состояние',Object.entries(conditions),state),action('set:'+i,'Отметить','check'))}
      <small>Смена состояния снимает текущие неисправности. Износ ОС, ПЗ и ПСП учитывается отдельно.</small>
      ${row(action('remove:'+i,'Убрать из журнала','trash-2'))}`)}
  </details>`
}
export function upkeepView(h,d,print=false){
  const list=h.upkeep,life=housingBill(h,d).paidLife
  if(print&&!list.length)return ''
  const cards=list.map((item,i)=>itemView(h,d,item,i,print)).join('')
  if(print)return `<div class="redUpkeep"><h4>Обслуживание и поломки · месяц ${h.housing.month}</h4>${cards}</div>`
  const timed=list.some(item=>item.field||item.faults.some(f=>f.left))
  return `<details class="redUpkeep" data-red-upkeep-panel="main">${summary('Обслуживание и поломки · '+list.length)}
    <small>«Круши свои вещи» · месяц ${h.housing.month} · ${life?lifestyles[life][0]:'Образ жизни не оплачен'}</small>
    ${newItem(h,d)}
    ${timed?'<small>Прошло времени для всех записей</small>'+row(...timeSteps.map(([n,label])=>action('time:'+n,label,'clock'))):''}
    ${cards}
    ${detail('Когда повреждается вещь',`<small>Необязательные правила · стр. 18–22. Рефери может отметить повреждение при пропуске обслуживания, критической травме, ударе током, суровой погоде, уроне от 20 после ОС, новом попадании при нулевой защите, двух раундах огня или радиации, длительном действии наркотиков на имплант.</small>
      <small>Повреждённой вещью ещё можно пользоваться. Обслуживание снимает повреждение и все неисправности. Ремонт разрушенной вещи проводится отдельно. Оплата образа жизни и смена месяца в разделе «Ещё» → «Образ жизни и жильё».</small>`)}
  </details>`
}
function checkItem(h,d,item,op,value,tools){
  const plan=upkeepCheck(h,d,item,op,value)
  if(plan.error)return tools.show(titles[op],'<p>'+esc(plan.error)+'</p>')
  const {base,dc}=plan,title=titles[op]+' · '+plan.skill
  const done=(roll,penalty)=>{
    const outcome=finishUpkeep(h,item,plan,roll?.total)
    if(!outcome)return
    const {success,time}=outcome
    const description=op==='inspect'?success?'Состояние по записи · '+conditions[item.state]+'. Сверьте с рефери.':'Установить состояние не удалось.':
      op==='fault'?success?'Проверка пройдена.':plan.penaltyText:
      op==='field'?success?'Неисправности приостановлены на '+duration(item.field)+'.':'Неисправности остались.':
      !success?'Работу придётся начать заново.':
      op==='repair'?'Предмет снова исправен. Обслуживание учитывается отдельно.':'Обслужено. Повреждение и неисправности сняты.'
    if(success&&['service','field','repair'].includes(op))tools.done()
    tools.show(title,`${roll?`<div class="diceResult row"><b>${roll.total}</b><div>${checkFormula(base,penalty,roll)}</div></div>`:''}
      <p>${esc(item.name)} · ${roll?'СЛ'+dc+(success?' · Успех':' · Провал'):'Без проверки'}${time?' · '+time:''}</p>
      <p>${esc(description)}</p>`)
  }
  if(plan.auto)return done()
  return tools.rollRedCheck({base,dc,title,onResult:done})
}
export function changeUpkeep(h,d,target,tools){
  if(target.dataset.redUpkeep==='source'){
    const gun=h.guns.names[target.value],key=gun?target.value.split(':')[0]:target.value
    const source=d.gear.lines.find(({item})=>item.key===key)
    return seed(target.closest('[data-red-upkeep-panel="add"]'),source?.item,gun)
  }
  const [op,key,extra]=target.dataset.value.split(':')
  const i=+key,item=h.upkeep[i]
  const panel=target.closest('[data-red-upkeep-panel]')
  const value=name=>input(panel,name).value
  const fail=text=>tools.show('Обслуживание и поломки','<p>'+esc(text)+'</p>')
  const update=(error,message='')=>error?fail(error):tools.done(message)
  if(op==='add'){
    const error=trackUpkeep(h,{name:value('name'),price:input(panel,'price').valueAsNumber,type:value('type'),
      purpose:value('purpose'),state:value('state')})
    if(error)return fail(error)
    tools.done('Экземпляр добавлен.')
    const root=target.ownerDocument?.querySelector('#editor .redUpkeep')
    if(root){
      root.open=true
      root.querySelector('[data-red-upkeep-panel="add"]').open=false
      const card=root.querySelector('[data-red-upkeep-panel="item-'+(h.upkeep.length-1)+'"]')
      card.open=true
      card.querySelector('summary').focus()
    }
    return
  }
  if(op==='time')return update(advanceUpkeep(h,i))
  if(!Number.isInteger(i)||!item)return
  if(op==='set')return update(setCondition(item,value('state')))
  if(op==='remove'){
    h.upkeep.splice(i,1)
    return tools.done('Убрано из журнала. Покупки не изменились.')
  }
  if(op==='end'||op==='apply')return update(resolveFault(h,item,+extra,op==='apply'))
  if(op==='resume'){
    item.field=0
    return tools.done('Неисправности снова действуют.')
  }
  if(op==='custom')return update(addFault(item,0,value('note')))
  if(op==='roll'||op==='choose'){
    const showFault=face=>{
      const error=addFault(item,face)
      if(error)return fail(error)
      tools.done()
      tools.show('Неисправность · к6 ('+face+')','<p>'+esc(item.name)+'</p><p>'+esc(faultDetails(item,face)[1])+'</p>')
    }
    if(op==='choose')return showFault(+value('face'))
    return tools.askDice('Неисправность · '+item.name,[{count:1,sides:6}],roll=>showFault(roll(6)))
  }
  if(op==='inspect'){
    const field=input(panel,'opposed')
    if(!field.reportValidity())return
    return checkItem(h,d,item,op,field.value===''?undefined:field.valueAsNumber,tools)
  }
  return checkItem(h,d,item,op,+extra,tools)
}
