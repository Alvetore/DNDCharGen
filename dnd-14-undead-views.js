import {necromancyLevel14,thralls14,commandPlan14,commandResult14} from './dnd-14-undead.js'
import {button,esc,info} from './views.js'
import {incapacitated} from './dnd-14.js'
import {sign} from './rules.js'

const command='Управление нежитью',thralls='Неживые слуги'
const go=(key,label,style='small')=>button('undead14',label,'',style,key)
const number=(name,label,min,max,value='')=>`<label class="field">${label}
  <input type="number" name="${name}" min="${min}" max="${max}" step="1" value="${value}" ${min>=0?'inputmode="numeric"':''} required></label>`
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
const error=(form,message)=>{form.querySelector('[role=alert]').textContent=message}
const currentText=t=>t.name+(t.int<12?' · без повторного спасброска':
  (t.due?' · доступно повторов '+t.due:'')+' · следующий через '+t.left+' раунд.')
const limits=row=>'Создать до '+row.create+' или продлить контроль над '+row.renew
const wizard=d=>d.magic.sources.find(s=>s.id==='wizard')
const slots=d=>Array.from({length:7},(_,i)=>i+3).filter(n=>thralls14(d,n))

export function undeadControls14(h,d,paper){
  const level=necromancyLevel14(h)
  if(!d.classic||level<6||!wizard(d))return ''
  const t=h.undead?.current
  const raised='К максимуму хитов +'+level+' · к урону оружием '+sign(d.pb)
  const title=level>=14?command+' · Сл '+wizard(d).dc:''
  if(paper)return info(thralls,raised)+(title?info(title,t?currentText(t):'Харизма · 60 футов'):'')
  return '<div class="stack"><div class="row wrapRow">'+go('thralls',thralls)+(title?go('command',title):'')+'</div>'+
    (t?info('Под контролем',currentText(t)):'')+(t?.due?go('repeat','Повторить спасбросок · '+t.name):'')+'</div>'
}

function thrallMenu(d){
  const levels=slots(d),row=thralls14(d,3)
  const prepared=wizard(d).spells.some(r=>r.spell.id==='animate-dead')
  const cast=prepared?button('cast14','Применить «Восставший труп»','sparkles','small','wizard|animate-dead'):
    '<small>«Восставший труп» есть в книге. Для применения от волшебника подготовьте заклинание.</small>'
  return `<div class="stack">
    <small>Нежить, которую вы создаёте заклинанием некромантии, получает +${row.hp} к максимуму хитов и +${row.damage} к броскам урона оружием. Простое подчинение этих бонусов не даёт.</small>
    <h4>Восставший труп · 1 минута · 10 футов</h4>
    <small>Каждому скелету нужна отдельная груда костей, каждому зомби — труп. Выберите останки Маленьких или Средних гуманоидов. Дополнительная цель школы учтена только при создании.</small>
    ${levels.map(n=>info(n+' круг',limits(thralls14(d,n)))).join('')}
    <small>Повторите заклинание до истечения 24 часов, чтобы продлить контроль ещё на сутки. В свой ход бонусным действием можно отдать один мысленный приказ любому числу своих слуг в 60 футах.</small>
    ${cast}
    <details><summary>Посчитать хиты и урон одного слуги</summary><form class="stack">
      ${number('hp','Исходный максимум хитов',1,9999)}
      ${number('damage','Урон оружием до бонуса школы',0,9999)}
      <small>Расчёт не тратит ячейку. Итоговые значения внесите в лист существа.</small>
      <div role="alert"></div>${go('calculate','Рассчитать')}
    </form></details>
  </div>`
}

function commandMenu(h,d){
  const t=h.undead?.current,immune=h.undead?.immune||[]
  const history=immune.length?'<details><summary>Повторная попытка запрещена · '+immune.length+'</summary><p>'+
    immune.map(esc).join(' · ')+'</p></details>':''
  const controlled=t?info('Под контролем',currentText(t))+
    info('Интеллект '+t.int,'Харизма '+sign(t.bonus)+' · Сл '+t.dc):''
  const repeat=t?.due?'<small>В конце каждого часа цель может повторить спасбросок, даже если вышла из поля зрения.</small>'+
    go('repeat','Повторить спасбросок','primary')+go('skip','Цель пропускает один повтор')+
    (t.due>1?go('skipAll','Пропустить все доступные повторы · '+t.due):''):''
  const form=!d.canAct||t?.due?'':`<form class="stack">
    <small>Действие · одна видимая нежить в пределах 60 футов. Спасбросок Харизмы против Сл ${wizard(d).dc}. При успехе цель навсегда защищена от новых попыток.</small>
    <label class="field">Уникальное имя цели<input name="creature" maxlength="60" required placeholder="Скелет у ворот № 1"></label>
    ${number('distance','Расстояние до цели в футах',0,60)}
    ${check('visible','Вижу цель и подтверждаю, что это нежить')}
    ${number('int','Интеллект цели',1,30)}
    ${number('bonus','Бонус спасброска Харизмы цели',-99,99,0)}
    <small>При Интеллекте от 8 у цели преимущество, от 12 она также может повторять спасбросок каждый час.</small>
    ${t?check('replace','Прежний контроль закончится даже при успехе новой цели'):''}
    <div role="alert"></div>${go('attempt','Спасбросок цели','primary')}
  </form>`
  return '<div class="stack">'+controlled+repeat+history+form+
    (!d.canAct?'<small>Сейчас вы не можете подчинить новую цель.</small>':'')+'</div>'
}

function calculate(d,form,show){
  const row=thralls14(d,3)
  const hp=form.elements.hp?.valueAsNumber,damage=form.elements.damage?.valueAsNumber
  if(!row)return
  if(!Number.isInteger(hp)||hp<1||hp>9999||!Number.isInteger(damage)||damage<0||damage>9999)
    return error(form,'Введите целые значения до 9999. Максимум хитов должен быть положительным, урон может быть нулевым.')
  return show(thralls,info('Максимум хитов',hp+' + '+row.hp+' = '+(hp+row.hp))+
    info('Урон оружием',damage+' + '+row.damage+' = '+(damage+row.damage))+go('thralls','К слугам'))
}

export function undeadAction14(h,d,key,target,{askDice,show,done}){
  const level=necromancyLevel14(h)
  if(!d.classic||level<6||!wizard(d)||!target||target.disabled||target.isConnected===false)return
  if(key==='thralls')return show(thralls,thrallMenu(d))
  const form=target.form,f=form?.elements
  if(key==='calculate'&&f)return calculate(d,form,show)
  if(level<14)return
  if(key==='command')return show(command,commandMenu(h,d))
  if(!['attempt','repeat','skip','skipAll'].includes(key)||key==='attempt'&&!f)return
  const input=key==='attempt'?{
    name:f.creature?.value,int:f.int?.valueAsNumber,bonus:f.bonus?.valueAsNumber,distance:f.distance?.valueAsNumber,
    visible:f.visible?.checked===true,replace:f.replace?.checked===true
  }:{repeat:true,skipAll:key==='skipAll'}
  const before=h.undead,plan=commandPlan14(h,d,input)
  if(!plan)return
  if(plan.error)return error(form,plan.error)
  if(!plan.repeat&&incapacitated(h))return
  const t=plan.target,count=t.int>=8?2:1
  let finished=false
  const finish=faces=>{
    if(finished||target.disabled||target.isConnected===false||h.undead!==before||!plan.repeat&&incapacitated(h))return
    const fresh=commandPlan14(h,d,input)
    if(!fresh?.target||fresh.target.dc!==t.dc)return
    const result=commandResult14(before,plan,faces)
    if(!result)return
    finished=true
    h.undead=result.state
    done('')
    const previous=before?.current
    const detail=faces?info('Харизма · Сл '+t.dc,faces.join(' / ')+' '+sign(t.bonus)+' = '+result.total):''
    const outcome=result.passed?'Успех. Цель свободна. Повторно подчинить её нельзя.':
      !faces?'Пропущено повторов · '+(input.skipAll?t.due:1):plan.repeat?'Провал. Контроль сохраняется.':'Провал. Цель дружественна и выполняет ваши команды до следующего применения умения.'
    return show(command,'<div class="stack">'+(previous&&!plan.repeat?info('Прежний контроль прекращён',previous.name):'')+
      detail+info(t.name,outcome)+commandMenu(h,d)+'</div>')
  }
  if(key==='skip'||key==='skipAll')return finish(null)
  const label=count===2?'Харизма · преимущество · лучший из двух':'Харизма'
  return askDice(t.name+' · Сл '+t.dc,[{label,count,sides:20,bonus:t.bonus}],next=>
    finish(Array.from({length:count},()=>next(20))))
}
