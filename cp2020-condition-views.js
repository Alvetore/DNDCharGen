import {esc} from './views.js'
import {calculateCP} from './cp2020.js'
import {timeLeft} from './cp2020-drugs.js'
import {conditionAction,conditionName,conditionTime,recoveryCheck} from './cp2020-conditions.js'
import {askCPCheck} from './cp2020-check-views.js'

const hints={
  psychological:'Каждый час нужен результат ниже КРУТ. При провале обсудите поведение героя с Рефери.',
  physical:'Каждый час нужен результат ниже ТЕЛО. При провале герой получает 2к6 урона.',
  cancer:'Обычное лечение не снимает последний пункт урона. Нужен Медицинский техник, СЛ 25.'
}
const labels={psychological:'КРУТ',physical:'ТЕЛО'}
const title=row=>row.kind==='boost'?conditionName(row.kind):conditionName(row.kind)+' · '+row.name+(row.kind==='cancer'?' · 1 постоянный пункт урона':'')

export function conditionList(list,controls=false){
  if(!list?.length)return ''
  return '<b>Длительные последствия</b>'+list.map((row,i)=>{
    const {kind}=row,clock=conditionTime(row)
    const due=clock?.due
    const times=kind==='boost'?(clock.left?'До приступов осталось '+timeLeft(clock.left):
      'Прошло 12 ч без Буста. Истерия и галлюцинации, обсудите отыгрыш с Рефери.'):clock?[due?'проверок за прошлые часы · '+due:'',
      'следующий час через '+timeLeft(clock.left)].filter(Boolean).join(' · '):''
    if(!controls)return '<div>'+esc(title(row))+(times?' · '+times:'')+'</div>'
    const action=(key,text)=>`<button type="button" class="small" data-condition="${i}" data-follow="${key}">${text}</button>`
    const medical=kind==='cancer'
    const recovery=medical||labels[kind]?`<details><summary>Выздоровление · СЛ 25</summary>
      <div class="cpFields">
        <small>Время проверки назначает Рефери.</small>
        ${medical?`<label class="field"><span>ТЕХ + Медицинский техник помощника</span>
          <input required type="number" inputmode="numeric" min="1" max="99" data-helper="${i}" placeholder="Без кости"></label>`:''}
        ${action('recover',medical?'Проверить лечение':'Проверить Выносливость')}
        <div role="status" data-cure="${i}"></div>
      </div>
    </details>`:''
    return `<div class="cpCondition cpFields">
      <b>${esc(title(row))}</b>
      ${times?'<div>'+times+'</div>':''}
      ${hints[kind]?'<small>'+hints[kind]+(labels[kind]?' Для преодоления зависимости нужна Выносливость, СЛ 25.':'')+'</small>':''}
      <div class="row wrapRow">
        ${due?action('check','Проверить час')+action('acknowledge','Учтено за столом'):''}
        ${action('clear','Снять по решению Рефери')}
      </div>
      ${recovery}
    </div>`
  }).join('')
}

export function conditionDialog(h,{condition,follow},{askDice,modal,toast},preview){
  const index=Number(condition),row=h.drugs.conditions[index],kind=row.kind
  const {drugs,care,wounds}=h
  const source=modal.querySelector('.cpDrugs')
  function valid(){
    if(!source.isConnected||!modal.open)return false
    if(h.drugs===drugs&&h.wounds===wounds&&h.care===care)return true
    toast('Состояние изменилось. Откройте расчёт снова.')
    return false
  }
  function present(changes,lines,button){
    if(follow==='clear'||follow==='recover'){
      const due=conditionTime(row)?.due
      if(due)lines.push('Вместе с записью будут сняты проверки за прошлые часы · '+due+'.')
      if(kind==='cancer')lines.push('Пункт урона останется на шкале. Его можно будет снять обычным лечением или вручную.')
    }
    preview(changes,'<div class="cpTotal"><strong>'+esc(title(row))+'</strong>'+
      lines.map(line=>'<div>'+esc(line)+'</div>').join('')+'</div>',button)
  }
  if(follow==='recover'){
    const input=source.querySelector('[data-helper="'+index+'"]')
    if(input&&!input.reportValidity())return
    const output=source.querySelector('[data-cure="'+index+'"]')
    const helper=input?.valueAsNumber
    output.replaceChildren()
    return askCPCheck(askDice,(input?'Медицинский техник':'Выносливость')+' · СЛ 25',(face,extra)=>{
      if(!valid()||helper!==input?.valueAsNumber)return
      const {changes,total,base,fumble}=recoveryCheck(h,index,{helper,face,extra})
      const formula=base+' + 1к10 ('+face+')'+(face===10?' + 1к10 ('+extra+')':'')+' = '+total+' · СЛ 25'
      if(changes)return present(changes,[formula,'Успех. Подтвердите снятие последствия с Рефери.'],'Снять последствие')
      output.textContent=formula+' · неудача'+(fumble?' · сбой ('+fumble+')':'')+'. '+
        (input?'Болезнь смертельно опасна. Обсудите исход с Рефери.':'Зависимость сохраняется.')
      if(input)input.oninput=()=>output.replaceChildren()
    })
  }
  function resolve(face,damageDice,auto){
    if(!valid())return
    const result=conditionAction(h,index,{action:follow,face,damageDice})
    if(result.needsDamage){
      const finish=roll=>resolve(face,[roll(6),roll(6)])
      if(auto)return finish(auto)
      return askDice('Провал · урон от зависимости',[{count:2,sides:6}],finish)
    }
    const {changes,threshold,failed,damage,due,overflow}=result
    const lines=[]
    if(follow==='clear')lines.push('Убрать это последствие с листа по решению Рефери?')
    if(follow==='acknowledge')lines.push('Часов · '+due+'. Подтвердите, что вы уже учли результаты. Урон не изменится.')
    if(follow==='check'){
      lines.push('1к10 ('+face+') · нужно меньше '+labels[kind]+' '+threshold+' · '+(failed?'провал':'успех'))
      if(failed&&kind==='psychological')lines.push('Тревога, страх и поиск новой дозы. Отыгрыш определяет Рефери.')
      if(due>1)lines.push('Останется проверок · '+(due-1))
    }
    if(damage){
      lines.push('2к6 ('+damageDice.join(' + ')+') · урон '+damage)
      lines.push('Ранения · '+wounds+' → '+changes.wounds+(overflow?' · сверх шкалы '+overflow:''))
      if(care)lines.push('Новый урон прервёт текущий уход.')
      const d=calculateCP({...h,...changes})
      if(d.death!==null)lines.push('Понадобится стабилизация. Спасбросок против смерти ≤ '+d.death+'.')
    }
    present(changes,lines,damage?'Применить урон':'Подтвердить')
  }
  if(follow!=='check')return resolve()
  askDice(title(row),[{count:1,sides:10,label:'Ниже '+labels[kind]}],(roll,manual)=>resolve(roll(10),undefined,manual?null:roll))
}
