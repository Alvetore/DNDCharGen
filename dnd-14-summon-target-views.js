import {button,esc,info} from './views.js'
import {damageRoll} from './dnd-dice.js'
import {timeLeft14} from './dnd-14-effects.js'
import {sizes} from './dnd-14-prey.js'
import {targetRule14,removeTarget14} from './dnd-14-summon-targets.js'
import {defenseFields14,readDefense14,saveFields14,readSave14} from './dnd-14-summon-check.js'

const go=(key,label)=>button('conjuration14',label,'','small',key)
const check=(name,text)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+text+'</label>'
const form=(body,action)=>'<form class="stack">'+body+'<div role="alert"></div>'+action+'</form>'
const hag='После окончания испуга цель получает иммунитет к Ужасному облику этой карги на 24 часа.'
const skill='<label class="field">Освобождение действием<select name="skill">'+
  '<option>Атлетика</option><option>Акробатика</option></select></label>'
const notes={
  swallowed:'Цель ослеплена и опутана, в полном укрытии. Урон кислотой в начале хода зверя.',
  whelm:'Цель опутана и не может дышать без водного дыхания. Урон в начале хода элементаля.',
  web:'Опутана. Паутина имеет КЗ 10, уязвимость к огню и иммунитет к дробящему урону, яду и психическому урону.',
  drain:'В начале хода кровопийцы цель теряет хиты. При потере 10 хитов или гибели цели он отцепляется.',
  charm:'Новый спасбросок доступен после вреда от дриады или её союзников.'
}

function line(t,r){
  const rule=targetRule14(t.form,r.kind)
  const size=r.kind==='whelm'&&r.size===2?'Средний или меньше':sizes[r.size]
  return [rule.label,size,r.type==='beast'?'Зверь':r.type==='humanoid'?'Гуманоид':'',
    r.left?timeLeft14(r.left):'',r.asleep?'Без сознания':'',r.hp?'Хиты сети '+r.hp+'/5':'',
    r.kind==='drain'?'Потеряно хитов '+r.lost+'/10':'',r.due?'Бросков урона · '+r.due:''].filter(Boolean).join(' · ')
}

export function targetMenu14(t,i,j,paper=false){
  if(!t.targets?.length)return ''
  if(paper)return t.targets.map(r=>info(r.name,line(t,r))).join('')
  const rows=t.targets.map((r,k)=>{
    const rule=targetRule14(t.form,r.kind),web=r.kind==='web',charm=r.kind==='charm'
    const action=(op,label)=>go('target:'+i+':'+j+':'+op+':'+k,label)
    const hint=r.kind==='burn'?(t.form==='magmin'?'В конце':'В начале')+' хода цели до тушения действием.':notes[r.kind]
    let body=hint?'<small>'+hint+'</small>':''
    if(rule.dice){
      body+=r.due?form(rule.type?defenseFields14(rule.type):'',action('damage',
        (r.kind==='drain'?'Потеря хитов':'Урон')+' · '+rule.dice+' · один ход')):
        '<small>Для следующего броска нажмите «Прошёл раунд» на листе.</small>'
    }
    if(rule.escape){
      body+=form((web?'':skill)+saveFields14(web?'Проверка Силы':'Проверка освобождения',rule.escape),
        action('escape','Проверить освобождение'))
      if(web)body+=form('<label class="field">Урон паутине после защит<input type="number" inputmode="numeric" name="amount" min="1" max="9999" step="1"></label>',
        action('cut','Повредить паутину'))
      if(r.kind==='whelm')body+='<details><summary>Помощь со стороны</summary>'+
        form(check('near','Помощник в пределах 5 фт. тратит действие')+saveFields14('Проверка Силы',14),
          action('rescue','Вытащить цель'))+'</details>'
    }
    if(rule.dc){
      if(r.kind==='fear'&&t.form==='sea-hag')body+='<small>'+hag+'</small>'
      const condition=charm?check('hurt','Дриада или союзник навредили цели'):
        '<small>В конце хода цели, один раз за раунд.</small>'+
        (r.kind==='fear'?check('visible','Источник испуга в поле зрения · добавить помеху'):'')
      body+=r.checked?'<small>Повторный спасбросок уже сделан в этом раунде.</small>':
        form(condition+saveFields14(rule.stat,rule.dc),action('repeat','Повторить спасбросок'))
    }
    if(r.asleep)body+=action('wake','Цель разбудили · оставить отравление')
    const stop=rule.escape&&!web?'Отпустить цель':r.kind==='drain'?'Отцепиться':
      r.kind==='burn'?'Огонь потушен':'Снять отметку'
    return '<details><summary>'+esc(r.name)+' · '+esc(line(t,r))+'</summary><div class="stack">'+
      body+action('release',stop)+'</div></details>'
  })
  return '<div class="stack summonTargets14"><b>Цели и эффекты</b>'+rows.join('')+
    '<small>Изменения хитов и состояний перенесите на листы целей. Записи хранятся до смены вида или исчезновения существа.</small></div>'
}

function ongoing(t,r,k,fields,tools,commit,show,error){
  const rule=targetRule14(t.form,r.kind)
  if(!rule.dice||!r.due)return
  const defense=readDefense14(fields,rule.type)
  if(!defense)return error('Укажите защиту цели.')
  const roll=damageRoll(rule.dice)
  return tools.askDice(rule.label+' · '+r.name,[roll],next=>{
    const dice=Array.from({length:roll.count},()=>next(roll.sides))
    if(dice.some(face=>!Number.isInteger(face)||face<1||face>roll.sides))return
    const base=dice.reduce((n,face)=>n+face,roll.bonus)
    const drain=r.kind==='drain',total=drain?r.lost+base:0,detach=total>=10
    if(!commit(row=>{
      if(detach)return removeTarget14(row,k)
      const current=row.targets[k]
      current.due--
      if(drain)current.lost+=base
    }))return
    return show(info(rule.dice+' · Кости '+dice.join(' + '),base)+
      (drain?info('Всего потеряно хитов',total)+(detach?'<b>Кровопийца отцепился.</b>':''):defense(base).html))
  })
}

export function targetAction14(t,i,j,detail,target,tools,commit){
  const parts=/^([a-z]+):(\d{1,2})$/.exec(detail)
  if(!parts)return
  const op=parts[1],k=Number(parts[2]),r=t.targets?.[k]
  if(!r)return
  const fields=target.form?.elements,rule=targetRule14(t.form,r.kind)
  const show=html=>tools.show(rule.label+' · '+r.name,'<div class="stack featMenu14 summon14">'+html+
    go('edit:'+i+':'+j,'К действиям существа')+'</div>')
  const error=text=>{target.form.querySelector('[role=alert]').textContent=text}
  const end=()=>r.kind==='fear'&&t.form==='sea-hag'?'<small>'+hag+'</small>':''
  if(op==='release'&&commit(row=>removeTarget14(row,k)))return show('Отметка снята.'+end())
  if(op==='wake'&&r.asleep&&commit(row=>{delete row.targets[k].asleep}))return show('Цель в сознании. Отравление сохраняется.')
  if(!fields)return
  if(op==='damage')return ongoing(t,r,k,fields,tools,commit,show,error)
  if(op==='cut'&&r.kind==='web'){
    const n=fields.amount?.valueAsNumber
    if(!Number.isInteger(n)||n<1||n>9999)return error('Введите целый урон от 1 до 9999.')
    const left=r.hp-n
    if(commit(row=>{
      if(left>0)row.targets[k].hp=left
      else removeTarget14(row,k)
    }))return show(left>0?info('Хиты паутины',left):'Паутина уничтожена. Цель свободна.')
    return
  }
  let stat,dc
  if(op==='escape'&&rule.escape){
    dc=rule.escape
    if(r.kind==='web')stat='Проверка Силы'
    else if(['Акробатика','Атлетика'].includes(fields.skill?.value))
      stat=fields.skill.value==='Атлетика'?'Проверка Атлетики':'Проверка Акробатики'
    else return error('Выберите навык цели.')
  }else if(op==='rescue'&&r.kind==='whelm'){
    if(!fields.near?.checked)return error('Подтвердите расстояние и действие помощника.')
    stat='Проверка Силы'
    dc=rule.escape
  }else if(op==='repeat'&&rule.dc&&!r.checked){
    if(r.kind==='charm'&&!fields.hurt?.checked)return error('Подтвердите вред цели.')
    stat=rule.stat
    dc=rule.dc
  }else return
  let input=fields
  if(r.kind==='fear'&&fields.visible?.checked&&['adv','normal'].includes(fields.mode?.value))
    input={modifier:fields.modifier,mode:{value:fields.mode.value==='adv'?'normal':'dis'}}
  const save=readSave14(input,stat,dc)
  if(!save)return error('Проверьте модификатор и режим броска.')
  return tools.askDice(rule.label+' · '+r.name,[save.group],next=>{
    const result=save.resolve(next)
    if(!result||!commit(row=>{
      if(result.pass)removeTarget14(row,k)
      else if(rule.dc&&r.kind!=='charm')row.targets[k].checked=true
    }))return
    const note=result.pass?(rule.escape?'Цель свободна.':'Эффект снят.'):'Эффект сохраняется.'
    return show(result.html+'<b>'+note+'</b>'+(result.pass?end()+
      (r.kind==='charm'?'<small>Иммунитет к очарованию этой дриады на 24 часа.</small>':''):''))
  })
}
