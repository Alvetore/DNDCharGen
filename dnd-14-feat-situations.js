import {is14,incapacitated} from './dnd-14.js'
import {sign} from './rules.js'
import {button,info} from './views.js'

const mounted='mounted-combatant',slayer='mage-slayer',skulker='skulker'
const enabled=(h,d,id)=>is14(h)&&d?.classic&&d.feats.some(f=>f.id===id)&&
  d.canAct&&h.damage<d.hp&&!incapacitated(h)
const action=(id,op,label)=>button('feat14',label,'','small',id+':'+op)
const number=(name,label,min,max)=>`<label class="field">${label}
  <input type="number" name="${name}" min="${min}" max="${max}" step="1" required ${min<0?'value="0"':'inputmode="numeric"'}></label>`
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
const error=(form,message)=>{form.querySelector('[role=alert]').textContent=message}
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const damage=label=>number('damage',label,1,9999)
const bonus=label=>number('bonus',label,-999,999)

export function situationMenu14(h,d,id){
  if(!enabled(h,d,id))return ''
  if(id===mounted)return `<details><summary>Спасбросок скакуна</summary>
    <form class="stack">
      <small>Пока вы в седле и дееспособны. Только для эффектов, где успешный спасбросок Ловкости обычно оставляет половину урона.</small>
      ${damage('Полный урон до спасброска')}
      <div role="alert"></div><div class="row wrapRow">
        ${action(id,'scenePass','Успех скакуна')}${action(id,'sceneFail','Провал скакуна')}
      </div>
    </form></details>
    <details><summary>Перенаправить атаку на себя</summary>
    <form class="stack">
      <small>Пока вы в седле, объявите смену цели до разрешения атаки по скакуну. Введите выбранный к20 атаки против вас, ваш КЗ · ${d.ac}.</small>
      ${number('face','Кость атаки противника без модификаторов',1,20)}
      ${bonus('Суммарный бонус атаки противника')}
      <div role="alert"></div>${action(id,'sceneRedirect','Проверить попадание по мне')}
    </form></details>`
  if(id===skulker){
    const blind=d.conditions.has('blinded')
    return `<div class="stack">
      <small>Можно попытаться спрятаться, если вы слабо заслонены от наблюдателя. Промах дальнобойной атакой оружием не выдаёт ваше местоположение существу, от которого вы скрыты.</small>
      ${action(id,'sceneHide','Скрытность · '+sign(d.skillBonus['Скрытность']))}
      ${blind?'<small>При слепоте зрительная проверка автоматически провалена.</small>':
        info('Пассивное Восприятие в сумраке',d.passive[0])+
        '<small>Сумрак не даёт помеху зрительному Восприятию. Другие источники помехи сохраняются.</small>'+
        action(id,'sceneSight','Зрительное Восприятие · '+sign(d.skillBonus['Восприятие']))}
    </div>`
  }
  if(id===slayer)return `<details><summary>Концентрация противника</summary>
    <form class="stack">
      <small>Если вы нанесли урон существу, которое поддерживает концентрацию, оно совершает спасбросок Телосложения с помехой. Каждый источник урона проверяется отдельно.</small>
      ${damage('Полученный противником урон после защит')}
      ${action(id,'sceneDC','Рассчитать Сл')}
      ${bonus('Бонус спасброска Телосложения противника')}
      ${check('advantage','У противника есть преимущество · бросить один к20')}
      <div role="alert"></div>${action(id,'sceneSave','Бросить спасбросок противника')}
    </form></details>`
  return ''
}

function redirect(d,form,show){
  const face=form.elements.face?.valueAsNumber,mod=form.elements.bonus?.valueAsNumber
  if(!valid(face,1,20))return error(form,'Введите результат на к20 от 1 до 20.')
  if(!valid(mod,-999,999))return error(form,'Укажите целый бонус атаки от −999 до 999.')
  const hit=face===20||face!==1&&face+mod>=d.ac
  const result=face===20?'Критическое попадание':face===1?'Автоматический промах':hit?'Попадание':'Промах'
  return show('Верховой боец',info('Атака по вам',face+' '+sign(mod)+' = '+(face+mod)+' · КЗ '+d.ac)+
    info('Итог',result)+'<p>Атака перенаправлена со скакуна на вас.'+(hit?' Внесите полученный урон в блоке хитов.':'')+'</p>')
}

function concentration(h,d,op,target,{askDice,show},dc){
  const title='Концентрация противника · Сл '+dc
  if(op==='sceneDC')return show(title,'<p>Спасбросок Телосложения с помехой. Если у противника есть преимущество, бросьте один к20.</p>')
  const {form}=target,mod=form.elements.bonus?.valueAsNumber
  if(!valid(mod,-999,999))return error(form,'Укажите целый бонус спасброска от −999 до 999.')
  const count=form.elements.advantage?.checked?1:2
  const label=count===2?'Помеха · худший из двух':'Преимущество и помеха погашены'
  // Only the enemy rolls. Do not spend the hero's Lucky or Portent.
  let resolved=false
  return askDice(title,[{count,sides:20,bonus:mod,label}],next=>{
    if(resolved||target.isConnected===false||target.disabled||!enabled(h,d,slayer))return
    const faces=Array.from({length:count},()=>next(20))
    if(!faces.every(face=>valid(face,1,20)))return
    resolved=true
    const total=Math.min(...faces)+mod
    return show(title,info(label,faces.join(' / '))+info('Телосложение',Math.min(...faces)+' '+sign(mod)+' = '+total)+
      info('Итог',total>=dc?'Концентрация сохранена':'Концентрация прервана'))
  })
}

export function situationAction14(h,d,id,op,target,tools){
  if(!enabled(h,d,id)||!target||target.disabled||target.isConnected===false)return
  if(id===skulker){
    if(op==='sceneHide')return tools.rollTest('Проныра · Скрытность',{kind:'skill',key:'Скрытность'},d,
      'Сравните с пассивным Восприятием наблюдателя. Слабая заслонённость позволяет попытаться спрятаться.')
    if(op==='sceneSight'&&!d.conditions.has('blinded'))return tools.rollTest('Проныра · Восприятие в сумраке',
      {kind:'skill',key:'Восприятие'},d,'Сумрак не даёт помеху. Пассивное Восприятие · '+d.passive[0])
    return
  }
  const {form}=target
  if(!form?.elements)return
  if(id===mounted&&op==='sceneRedirect')return redirect(d,form,tools.show)
  const mount=id===mounted&&(op==='scenePass'||op==='sceneFail')
  if(!mount&&!(id===slayer&&(op==='sceneDC'||op==='sceneSave')))return
  const n=form.elements.damage?.valueAsNumber
  if(!valid(n,1,9999))return error(form,'Введите целое число урона от 1 до 9999.')
  if(mount){
    const pass=op==='scenePass'
    return tools.show('Верховой боец',info('Спасбросок Ловкости скакуна',pass?'Успех':'Провал')+
      info('Урон скакуну до сопротивлений',n+' → '+(pass?0:Math.floor(n/2)))+
      '<small>Учтите сопротивления скакуна и запишите урон на его листе.</small>')
  }
  return concentration(h,d,op,target,tools,Math.max(10,Math.floor(n/2)))
}
