import {button,option} from './views.js'
import {roles,skills} from './cp2020-data.js'
import {styles} from './cp2020-martial.js'
import {studyInfo,studyLimit,trainingChange,maxIP,sessionAwards} from './cp2020-training.js'

const name=id=>(skills[id]||styles[id]).name
const byName=(a,b)=>name(a).localeCompare(name(b),'ru')
export function trainingSummary(h){
  const entries=Object.entries(h.training)
  if(!entries.length)return ''
  return '<h4>Развитие навыков</h4>'+entries.map(([id,{points,levels}])=>
    `<div>${name(id)} · ${points} ОУ${levels?' · +'+levels+' за ОУ':''}</div>`).join('')
}

function skillOptions(h,selected){
  function group(label,ids){
    return `<optgroup label="${label}">${ids.sort(byName).map(id=>{
      const {rank,points}=studyInfo(h,id)
      return option(id,name(id)+' +'+rank+(points?' · '+points+' ОУ':''),selected)
    }).join('')}</optgroup>`
  }
  return group('Особая способность',[roles[h.role].skills[0]])+
    group('Навыки',Object.keys(skills).filter(id=>!skills[id].special&&id!=='martialArts'))+
    group('Школы боевых искусств',Object.keys(styles))
}

export function trainingDialog(h,{modal,show,render,toast}){
  show('Развитие навыков',`<div class="cpTrain cpShot cpFields">
    <div class="between wrapRow"><b data-train-pool></b>${button('read','Правила ОУ','book-open','plain small','cp2020/rule/training')}</div>
    <label class="field"><span>Навык или школа</span><select data-train-skill></select></label>
    <label class="field" hidden><span>Множитель языковой семьи с учётом скидки</span>
      <select data-train-factor>${[1,2,3].map(n=>option(n,'×'+n,1)).join('')}</select></label>
    <div class="cpTotal" data-train-info role="status"></div>
    <button type="button" class="primary" data-train-raise>Повысить уровень</button>
    <div class="cpFields" data-train-funds>
      <label class="field"><span>Как получить ОУ</span>
        <select data-train-method>
          <option value="manual">Вручную</option>
          <option value="self">Самообучение</option>
          <option value="teacher">Занятие с учителем</option>
          <option value="session">Награда за сессию</option>
        </select></label>
      <div class="cpFields" data-numbers data-train-lesson hidden>
        <label class="field"><span data-train-teacher-label>Навык учителя</span>
          <input type="number" min="1" max="10" inputmode="numeric" data-train-teacher></label>
        <label class="field"><span>Преподавание</span>
          <input type="number" min="0" max="10" inputmode="numeric" data-train-teaching></label>
      </div>
      <label class="field" hidden><span>Как герой применил навык</span>
        <select data-train-session>${option('','Выберите награду','')}
          ${sessionAwards.map((label,i)=>option(i+1,(i+1)+' ОУ · '+label,'')).join('')}</select></label>
      <label class="field"><span data-train-label>Сколько ОУ добавить к навыку</span>
        <input type="number" min="1" max="${maxIP}" inputmode="numeric" data-train-amount></label>
      <small role="status" data-train-hint></small>
      <div class="row wrapRow">
        <button type="button" data-train-award>Начислить</button>
        <button type="button" data-train-transfer>Из общего запаса</button>
        <button type="button" class="plain small" data-train-reset>Сбросить ввод</button>
      </div>
    </div>
    <div role="status" data-train-result></div>
    <div class="modalFoot row"><button type="button" data-train-undo hidden>Отменить</button>${button('close','Закрыть','','plain')}</div>
  </div>`)
  const root=modal.querySelector('.cpTrain')
  const get=key=>root.querySelector('[data-train-'+key+']')
  const skill=get('skill'),amount=get('amount'),factor=get('factor'),undo=get('undo'),result=get('result')
  const method=get('method'),session=get('session'),teacher=get('teacher'),teaching=get('teaching')
  let previous=null
  const languageFactor=()=>skill.value==='language'?Number(factor.value):undefined
  const instructor=()=>({rank:teacher.valueAsNumber,teaching:skill.value==='teaching'?teacher.valueAsNumber:teaching.valueAsNumber})
  const quantity=()=>method.value==='session'?Number(session.value):amount.valueAsNumber
  function update(){
    const id=skill.value
    const {rank,points,levels,cost,factor:multiplier,requirement}=studyInfo(h,id,languageFactor())
    get('pool').textContent='Общий запас · '+h.ip+' ОУ'
    factor.parentElement.hidden=id!=='language'||cost===null
    const next=cost===null?'Максимальный уровень':`До +${rank+1} · ${cost} ОУ${rank?' (×'+multiplier+')':''}`
    const missing=requirement||(cost!==null&&points<cost?'Не хватает '+(cost-points)+' ОУ':'')
    const warning=styles[id]&&h.ranks.martialArts&&!h.school?'Укажите основную школу в конструкторе. Иначе эта школа будет дополнительной.':''
    get('info').innerHTML=`<strong>${name(id)} +${rank} · ${points} ОУ</strong>
      ${levels?'<div>Повышения за ОУ · +'+levels+'</div>':''}<div>${next}</div>
      ${missing?'<div>'+missing+'</div>':''}${warning?'<small>'+warning+'</small>':''}
      ${id==='language'?button('read','Языковые семейства','book-open','plain small','cp2020/rule/languages'):''}`
    get('raise').disabled=cost===null||points<cost||!!requirement
    get('funds').hidden=cost===null||points===maxIP
    undo.hidden=!previous
    validateAmount()
  }
  function validateAmount(){
    const mode=method.value,lesson=mode==='teacher',id=skill.value
    const info=studyInfo(h,id,languageFactor())
    get('lesson').hidden=!lesson
    get('teacher-label').textContent=id==='teaching'?'Преподавание учителя':'Навык учителя'
    teaching.parentElement.hidden=id==='teaching'
    session.parentElement.hidden=mode!=='session'
    amount.parentElement.hidden=mode==='session'
    get('transfer').hidden=mode!=='manual'
    get('label').textContent=lesson?'ОУ за один урок':mode==='self'?'Дней практики':'Сколько ОУ добавить к навыку'
    const n=quantity()
    let max=maxIP-info.points
    let hint='Начисляйте награду Рефери сразу в навык или переносите в него ОУ из общего запаса.'
    if(mode==='session'){
      hint=(n?sessionAwards[n-1]+'. ':'')+'Обычно за сессию дают до 6 ОУ на один навык. Оценки 7–9 оставьте для исключительных случаев.'
    }else if(lesson||mode==='self'){
      hint=lesson?'Обычно за урок дают от 1 до 5 ОУ. ':'Около 1 ОУ за день практики. '
      try{
        const {limit,remaining}=studyLimit(id,info,mode,instructor())
        max=lesson?Math.min(5,remaining):remaining
        if(lesson&&teaching.valueAsNumber>=teacher.valueAsNumber+2)hint+='Дальше уровня учителя продвинуться нельзя. '
        hint+='Предел +'+limit+'. '+(remaining?'Можно начислить ещё '+remaining+' ОУ.':
          info.rank<limit?'ОУ уже хватает на все повышения до предела.':'Ваш навык уже достиг этого уровня.')
      }catch(error){
        max=0
        hint+=error.message
      }
    }
    amount.max=max
    const invalid=info.cost===null||!Number.isInteger(n)||n<1||n>max
    if(n>max&&max>0&&(mode==='manual'||mode==='session'))hint+=' В навыке осталось место для '+max+' ОУ.'
    get('hint').textContent=hint
    get('award').disabled=invalid
    get('transfer').disabled=mode!=='manual'||invalid||n>h.ip
  }
  function resetInput(){
    amount.value=session.value=teacher.value=teaching.value=''
    result.textContent=''
    update()
  }
  function refresh(id,message){
    render()
    skill.innerHTML=skillOptions(h,id)
    result.textContent=message
    amount.value=session.value=''
    update()
  }
  function apply(action){
    const id=skill.value,n=quantity()
    if(action==='award'&&method.value!=='manual')action=method.value
    let changes
    try{changes=trainingChange(h,id,action,n,languageFactor(),instructor())}catch(error){return toast(error.message)}
    previous={id,factor:factor.value,values:Object.fromEntries(Object.keys(changes).map(k=>[k,h[k]]))}
    Object.assign(h,changes)
    const message=action==='raise'?'уровень повышен':(action==='transfer'?'перенесено ':'начислено ')+n+' ОУ'
    refresh(id,name(id)+' · '+message+'.')
  }
  undo.onclick=()=>{
    if(!previous)return
    const {id,values}=previous
    factor.value=previous.factor
    if(id!==skill.value)teacher.value=teaching.value=''
    previous=null
    Object.assign(h,values)
    refresh(id,name(id)+' · последнее действие отменено.')
  }
  for(const action of ['award','transfer','raise'])get(action).onclick=()=>apply(action)
  skill.onchange=method.onchange=get('reset').onclick=resetInput
  factor.onchange=update
  amount.oninput=teacher.oninput=teaching.oninput=session.onchange=validateAmount
  skill.innerHTML=skillOptions(h,roles[h.role].skills[0])
  update()
}
