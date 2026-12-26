import {button,esc,info} from './views.js'
import {castOutcome14} from './dnd-14-metamagic.js'
import {timeLeft14} from './dnd-14-effects.js'
import {readSave14,saveFields14} from './dnd-14-summon-check.js'
import {controlRules14,controlSpell14,controlStat14,controlLimit14,initial14,activeControl14,controlName14} from './dnd-14-control.js'

const go=(key,label)=>button('control14',label,'','small',key)
const check=(key,label)=>'<label class="attune row"><input type="checkbox" name="'+key+'">'+esc(label)+'</label>'
const select=(key,label,options)=>'<label class="field">'+esc(label)+'<select name="'+key+'">'+
  options.map(([value,text])=>'<option value="'+esc(value)+'">'+esc(text)+'</option>').join('')+'</select></label>'
const form=(body,buttons)=>'<form class="stack">'+body+'<div role="alert"></div>'+buttons+'</form>'
const familiarity=[['5','По рассказам · +5'],['0','Встречались · +0'],['-5','Хорошо знаю · −5']]
const connection=[['0','Ничего'],['-2','Изображение · −2'],['-4','Вещь · −4'],['-10','Часть тела · −10']]
const current=r=>r.status==='active'||r.status==='stone'
const left=g=>controlLimit14(g)-g.rows.length
const canAdd=g=>left(g)>0&&initial14(g)
const height=g=>g.heightened&&!g.rows.some(r=>r.heightened)
const protections=g=>(g.protectedCount||0)-g.rows.filter(r=>r.protected).length

export function controlMenu14(h,src,s,level){
  const g=castOutcome14(h,src.id,s,level)?.control
  if(!g||!activeControl14(h,g))return ''
  return '<div class="stack control14" data-control14>'+
    go(['start',src.id,s.id,level].join('|'),controlRules14.get(s.id).direct?'Учёт целей':'Спасброски и цели')+
    (g.extra?'<small>Можно выбрать вторую цель без дополнительной ячейки.</small>':'')+'</div>'
}

function status(g,r){
  if(r.status==='pass')return 'Спасбросок успешен'
  if(r.status==='ended')return 'Эффект снят'
  if(r.status==='stone')return 'Окаменение'
  if(r.failures)return 'Опутывание · успехов '+r.successes+'/3 · провалов '+r.failures+'/3'
  return r.choice||controlRules14.get(g.id).effect
}

export function controlPanel14(h,paper){
  if(!h.control?.length)return ''
  return '<section class="stack control14"><h3>Цели заклинаний</h3>'+h.control.map((g,i)=>{
    const s=controlSpell14(g)
    const active=g.rows.filter(current)
    const names=active.map(r=>r.name).join(' · ')
    return '<div class="stack">'+info(s.name,timeLeft14(g.left)+' · Сл '+g.dc)+
      (paper?active.map(r=>info(r.name,status(g,r))).join(''):
        (names?'<small>'+esc(names)+'</small>':'')+go('open:'+i,'Цели · '+s.name+' · '+active.length))+'</div>'
  }).join('')+'</section>'
}

function addMenu(g,i,rule){
  const choice=rule.choices?select('choice','Эффект',rule.choices.map(name=>[name,name])):''
  const scry=g.id==='scrying'?select('known','Знакомство',familiarity)+select('link','Связь с целью',connection):''
  const bonus=rule.adv?check('combat',rule.adv+' · преимущество'):''
  const meta=(height(g)?controlLimit14(g)===1?'<small>Первый спасбросок с помехой.</small>':
    check('heightened','Непреодолимое заклинание · помеха первому спасброску этой цели'):'')+
    (protections(g)>0?check('protected','Автоматический успех · осталось '+protections(g)):'')
  return form('<label class="field">Имя или номер цели<input name="victim" maxlength="60" required></label>'+
    choice+scry+(rule.eligible?check('confirmed',rule.eligible):'')+
    (rule.direct?'':saveFields14(controlStat14(g),g.dc))+bonus+meta+
    (rule.voluntary?check('voluntary','Цель добровольно проваливает спасбросок'):''),
    go('save:'+i,rule.direct?'Добавить цель':'Проверить цель'))
}

const attempts={
  end:['В конце хода цели'],stone:['В конце хода цели'],laughter:['В конце хода цели','После урона · преимущество'],
  damage:['После урона'],sight:['В конце хода вне прямой видимости'],move:['После вынужденного движения'],
  duel:['Попытка удалиться дальше 30 фт.'],strength:['Вырваться действием'],maze:['Искать выход действием'],
  action:['Прекратить танец действием']
}
function repeatOp(rule,r){
  if(!rule.repeat||r.status!=='active')return []
  const key=rule.repeat,labels=attempts[key]
  const end=['end','laughter','stone','sight'].includes(key)
  const out=[]
  if(!end||!r.checked)out.push([end?'end':key,labels[0]])
  if(key==='laughter')out.push(['damage',labels[1]])
  return out
}

function saveType(g,rule){
  if(rule.repeat==='maze')return ['Проверка Интеллекта',20]
  if(rule.repeat==='strength')return ['Проверка Силы',g.dc]
  return [controlStat14(g),g.dc]
}

function rowMenu(g,i,rule,r,j){
  const label=info(r.name,status(g,r))
  if(!current(r))return label
  const key=':'+i+':'+j,ops=repeatOp(rule,r)
  const rolls=ops.length?form(saveFields14(...saveType(g,rule))+
    (rule.repeat==='maze'?check('automatic','Минотавр или гористро · автоматический успех'):''),
    ops.map(([op,text])=>go(op+key,text)).join('')):''
  return '<details><summary>'+esc(r.name)+' · '+esc(status(g,r))+'</summary><div class="stack">'+
    (r.checked?'<small>Спасбросок в конце этого хода уже сделан.</small>':'')+rolls+
    go('release'+key,'Снять эффект с цели')+'</div></details>'
}

function groupMenu(g,i,report=''){
  const rule=controlRules14.get(g.id),s=controlSpell14(g)
  const limit=rule.area&&!g.single?'Область или группа · учтено '+g.rows.length:'Цели · '+g.rows.length+' из '+controlLimit14(g)
  return '<div class="stack control14">'+info(limit,'Сл '+g.dc+' · '+timeLeft14(g.left))+
    (rule.note?'<small>'+esc(rule.note)+'</small>':'')+
    (g.disadvantage?'<small>Дикая магия · помеха на спасброски против этого заклинания.</small>':'')+
    (report?'<div role="status">'+report+'</div>':'')+
    g.rows.map((r,j)=>rowMenu(g,i,rule,r,j)).join('')+
    (canAdd(g)?addMenu(g,i,rule):'')+
    '<small>Расстояния и иммунитеты проверьте за столом. Перенесите состояния на листы целей. Новые цели можно указать до смены раунда.</small>'+
    go('close:'+i,'Завершить учёт'+(s.concentration?' · оставить концентрацию':''))+'</div>'
}

function start(h,key){
  const [,source,id,raw,extra]=key.split('|')
  if(extra!==undefined||!controlRules14.has(id)||!/^\d$/.test(raw))return
  const cast=castOutcome14(h,source,controlSpell14({id}),Number(raw))
  const g=cast?.control
  if(!g||!activeControl14(h,g))return
  h.control??=[]
  if(h.control.length>=32)return
  delete cast.control
  h.control.unshift(g)
  return g
}

function initialTarget(g,rule,f){
  const name=controlName14(f.victim?.value)
  if(!name)return 'Укажите имя или номер цели до 60 знаков.'
  if(g.rows.some(r=>r.name.toLowerCase()===name.toLowerCase()))return 'Эта цель уже проверена.'
  if(rule.eligible&&!f.confirmed?.checked)return 'Подтвердите условия выбора цели.'
  const row={name,status:'active'}
  if(rule.choices){
    if(!rule.choices.includes(f.choice?.value))return 'Выберите эффект.'
    row.choice=f.choice.value
  }
  if(f.heightened?.checked||height(g)&&controlLimit14(g)===1){
    if(!height(g))return 'Непреодолимое заклинание недоступно.'
    row.heightened=true
  }
  if(f.protected?.checked){
    if(!protections(g))return 'Нет свободной защиты.'
    row.protected=true
  }
  return row
}

// Conditions cancel in pairs of groups: one or more sources of advantage
// and one or more sources of disadvantage always mean a single d20.
function targetCheck(g,rule,op,r,f){
  const initial=op==='save'
  const [stat,dc]=initial?[controlStat14(g),g.dc]:saveType(g,rule)
  const ability=stat.startsWith('Проверка ')
  const mode=f.mode?.value,modifier=f.modifier?.valueAsNumber
  if(!['normal','adv','dis'].includes(mode)||!Number.isInteger(modifier)||Math.abs(modifier)>99)return
  const adv=mode==='adv'||initial&&rule.adv&&f.combat?.checked||op==='damage'&&rule.repeat==='laughter'
  const dis=mode==='dis'||!ability&&(g.disadvantage||r.heightened&&(initial||rule.direct&&!r.attempted))
  let total=modifier
  if(g.id==='scrying'){
    const a=f.known?.value,b=f.link?.value
    if(!familiarity.some(([k])=>k===a)||!connection.some(([k])=>k===b))return
    total+=Number(a)+Number(b)
  }
  return readSave14({mode:{value:!!adv===!!dis?'normal':adv?'adv':'dis'},modifier:{valueAsNumber:total}},stat,dc)
}

function finishTarget(r,status){
  r.status=status
  delete r.checked
  delete r.successes
  delete r.failures
}

export function controlAction14(h,d,key,target,tools){
  if(h.system!=='dnd5e14'||!d.classic||d.sheep||!target||target.disabled||target.isConnected===false||typeof key!=='string')return
  const begin=key.startsWith('start|')
  const match=begin?null:/^([a-z]+):(\d{1,2})(?::(\d{1,2}))?$/.exec(key)
  if(!begin&&!match)return
  const op=begin?'open':match[1],i=begin?0:Number(match[2]),j=begin?undefined:match[3]
  const g=begin?start(h,key):h.control?.[i]
  if(!g||!activeControl14(h,g))return
  const rule=controlRules14.get(g.id),s=controlSpell14(g)
  const draw=report=>{
    const html=groupMenu(g,i,report),host=target.closest?.('[data-control14]')
    if(!host)return tools.show(s.name,html)
    host.innerHTML=html
    host.querySelector?.('[role=status]')?.scrollIntoView?.({block:'nearest'})
  }
  if(op==='open'&&j===undefined){
    if(begin)tools.render?.()
    return draw()
  }
  if(op==='close'&&j===undefined){
    h.control.splice(i,1)
    return tools.done('Учёт целей завершён')
  }
  const f=target.form?.elements
  const fail=text=>{if(f)target.form.querySelector('[role=alert]').textContent=text}
  const initial=op==='save'
  if(initial&&(!canAdd(g)||j!==undefined||!f))return
  const r=initial?initialTarget(g,rule,f):g.rows[j]
  if(typeof r==='string')return fail(r)
  if(!r||!current(r))return
  if(op==='release'){
    finishTarget(r,'ended')
    tools.render?.()
    return draw()
  }
  if(!f||!initial&&!repeatOp(rule,r).some(([k])=>k===op))return
  const before=JSON.stringify(g)
  let used=false
  const resolve=(pass,html)=>{
    if(used||target.disabled||target.isConnected===false||h.system!=='dnd5e14'||h.control?.[i]!==g||
      !activeControl14(h,g)||before!==JSON.stringify(g))return
    used=true
    let note
    if(initial){
      if(pass)r.status='pass'
      else if(rule.repeat==='stone'){r.successes=0;r.failures=1}
      g.rows.push(r)
    }else{
      if(rule.direct&&r.heightened)r.attempted=true
      if(op==='end')r.checked=true
      if(rule.repeat==='stone'){
        if(pass&&++r.successes===3)finishTarget(r,'ended')
        if(!pass&&++r.failures===3)finishTarget(r,'stone')
      }else if(op==='duel')note=pass?'Можно отдалиться в этот ход.':'Нельзя отдалиться дальше 30 фт.'
      else if(pass)finishTarget(r,'ended')
    }
    const report=html+info(r.name,note||status(g,r))
    if(!initial&&['maze','stone'].includes(rule.repeat)&&r.status==='ended'&&!g.rows.some(current)&&(!left(g)||!initial14(g))){
      h.focus=null
      h.control.splice(i,1)
      tools.render?.()
      return tools.show(s.name,report+'<p>Заклинание завершено.</p>')
    }
    tools.render?.()
    return draw(report)
  }
  if(initial&&rule.direct)return resolve(false,'')
  if(r.protected||op==='maze'&&f.automatic?.checked)return resolve(true,'<b>Автоматический успех</b>')
  if(initial&&rule.voluntary&&f.voluntary?.checked)return resolve(false,'<b>Добровольный провал</b>')
  const save=targetCheck(g,rule,op,r,f)
  if(!save)return fail('Проверьте модификатор и условия броска.')
  return tools.askDice(s.name+' · '+r.name,[save.group],next=>{
    const result=save.resolve(next)
    if(result)return resolve(result.pass,result.html)
  })
}
