import {button,info} from './views.js'
import {saveFields14,readSave14} from './dnd-14-summon-check.js'
import {conjuredName14} from './dnd-14-summon-data.js'
import {addTarget14,charmLeft14,targetRule14} from './dnd-14-summon-targets.js'

const kind=options=>'<label class="field">Тип цели<select name="kind"><option value="">Выберите тип</option>'+
  options.map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label>'
const fear=name=>'Испуг на 1 минуту. Цель может повторять спасбросок в конце каждого своего хода, с помехой, если '+
  name+' в поле зрения. Успех снимает испуг.'
const hagImmunity='После успеха или окончания испуга цель получает иммунитет к Ужасному облику этой карги на 24 часа.'
const heartTypes=[['other','Другое существо'],['celestial','Небожитель'],['fiend','Исчадие'],['undead','Нежить']]
const ongoing=(form,effect)=>({form,effect,...targetRule14(form,effect)})

// SRD 5.1. The caster's spells, proficiency and conditions do not affect the target's save.
const actions={
  charm:{
    ...ongoing('dryad','charm'),name:'Очарование феи',range:30,
    fields:kind([['humanoid','Гуманоид'],['beast','Зверь']])+
      '<label class="field">Очаровано целей этого типа вне карточки<input type="number" inputmode="numeric" name="charmed" min="0" max="3" step="1" value="0"></label>'+
      '<small>Одновременно не более одного гуманоида и трёх зверей.</small>',
    confirm:'Дриада и цель видят друг друга. У цели нет иммунитета к этому очарованию.',
    pass:'Цель получает иммунитет к очарованию этой дриады на 24 часа.',
    fail:'Цель очарована на 24 часа. Она считает дриаду близким другом и сохраняет свободу действий. После вреда от дриады или её союзников цель может повторить спасбросок. Успех снимает эффект и даёт иммунитет на 24 часа. Эффект также кончается при гибели дриады, разделении по разным планам или снятии дриадой бонусным действием.'
  },
  appearance:{
    ...ongoing('sea-hag','fear'),name:'Ужасный облик',range:30,
    fields:'<small>Если цель не застигнута врасплох и облик не раскрылся внезапно, она может отвести взгляд. Тогда пропустите проверку. До начала следующего хода цели её атаки по карге совершаются с помехой.</small>',
    confirm:'Гуманоид начинает ход, видит истинный облик карги и не имеет иммунитета к нему.',
    pass:hagImmunity,fail:fear('карга')+' '+hagImmunity
  },
  glare:{
    form:'sea-hag',name:'Смертельный взгляд',stat:'Мудрости',dc:11,range:30,
    confirm:'Цель испугана. Карга и цель видят друг друга.',
    pass:'Хиты цели остаются прежними.',fail:'Хиты цели опускаются до 0. Отметьте это на её листе.'
  },
  heart:{
    form:'sprite',name:'Взгляд в сердце',stat:'Харизмы',dc:10,
    fields:kind(heartTypes)+'<small>Небожитель, исчадие или нежить автоматически проваливает спасбросок. Модификатор и режим броска для них не нужны.</small>',
    confirm:'Спрайт касается цели.',
    pass:'Спрайт узнаёт текущее эмоциональное состояние цели.',
    fail:'Спрайт узнаёт текущее эмоциональное состояние и мировоззрение цели.'
  },
  scare:{
    ...ongoing('quasit','fear'),name:'Испуг',range:20,
    fields:'<small>Раз в день. Применение тратится даже при успехе цели и восстанавливается после продолжительного отдыха квазита.</small>',
    pass:'Цель избежала испуга.',fail:fear('квазит')
  }
}

export function feyMenu14(t,i,j){
  if(t.form==='quasit'&&t.scare)return ''
  return Object.entries(actions).filter(([,a])=>a.form===t.form).map(([op,a])=>
    '<details><summary>'+a.name+'</summary><form class="stack">'+(a.fields||'')+
    (op==='charm'?info('Свободно на карточке','Гуманоиды · '+charmLeft14(t,'humanoid')+' · Звери · '+charmLeft14(t,'beast')):'')+
    (a.effect?'<label class="field">Имя или номер цели для учёта эффекта (необязательно)<input name="victim" maxlength="60"></label>':'')+
    (a.range?'<label class="field">До цели, фт. · до '+a.range+'<input type="number" name="distance" inputmode="decimal" min="0" max="'+a.range+'" step="any"></label>':'')+
    (a.confirm?'<label class="attune row"><input type="checkbox" name="confirmed">'+a.confirm+'</label>':'')+
    saveFields14(a.stat,a.dc)+'<div role="alert"></div>'+
    button('conjuration14','Проверить эффект','','small','fey:'+i+':'+j+':'+op)+'</form></details>'
  ).join('')
}

export function feyAction14(h,t,i,j,op,target,tools,commit){
  const a=actions[op],f=target?.form?.elements
  if(h.system!=='dnd5e14'||!f||target.disabled||target.isConnected===false||!a||a.form!==t.form||
    op==='scare'&&t.scare)return
  const error=text=>{target.form.querySelector('[role=alert]').textContent=text}
  const distance=f.distance?.valueAsNumber
  if(a.range&&(!Number.isFinite(distance)||distance<0||distance>a.range))
    return error('Укажите расстояние от 0 до '+a.range+' футов.')
  if(a.confirm&&!f.confirmed?.checked)return error('Подтвердите условия действия.')
  const type=f.kind?.value
  if(op==='charm'){
    const count=f.charmed?.valueAsNumber
    if(!['humanoid','beast'].includes(type))return error('Выберите гуманоида или зверя.')
    if(!Number.isInteger(count)||count<0)return error('Укажите число уже очарованных целей этого типа.')
    if(count>=charmLeft14(t,type))return error('Дриада уже достигла предела для этого типа целей.')
  }
  const name=a.effect&&conjuredName14(f.victim?.value)
  let draft
  if(name){
    // Validate before asking for dice. Cancellation or a successful save discards the draft.
    draft={form:t.form,targets:structuredClone(t.targets||[])}
    const reason=addTarget14(draft,{kind:a.effect,name,type})
    if(reason)return error(reason)
  }
  const show=(pass,html)=>{
    const track=!pass&&draft
    if(!commit(track?row=>{row.targets=draft.targets}:null))return
    return tools.show(a.name,'<div class="stack featMenu14">'+(name?info(track?'Цель на карточке':'Цель',name):'')+
      html+'<p>'+(pass?a.pass:a.fail)+'</p>'+
      button('conjuration14','К действиям существа','','small','edit:'+i+':'+j)+'</div>')
  }
  if(op==='heart'){
    const row=heartTypes.find(([key])=>key===type)
    if(!row)return error('Укажите тип цели.')
    if(type!=='other')return show(false,info(row[1],'Автоматический провал'))
  }
  const save=readSave14(f,a.stat,a.dc)
  if(!save)return error('Проверьте модификатор и режим спасброска.')
  return tools.askDice(a.name,[save.group],next=>{
    const result=save.resolve(next)
    if(result)return show(result.pass,result.html)
  })
}
