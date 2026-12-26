import {calculate14,incapacitated} from './dnd-14.js'
import {hasWings14,hasPresence14,readPresence14,presence14,presenceImmune14,presenceSave14} from './dnd-14-draconic.js'
import {timeLeft14} from './dnd-14-effects.js'
import {enchantmentName14} from './dnd-14-enchantment.js'
import {button,esc,info,ib,icon} from './views.js'
import {sign} from './rules.js'

const title='Драконьи крылья'
const checkKey=d=>d.worn?.id||d.shape?.id
const speed=d=>d.effects.dragonWings+' фт.'

export function draconicControls14(h,d,paper=false){
  if(!d.classic||!hasWings14(h))return ''
  const active=h.wings===true
  const check=!active&&checkKey(d)
  const label=d.worn?'Доспех «'+d.worn.name+'» специально изготовлен для крыльев.':
    'Мастер подтвердил, что в этом облике можно расправить крылья.'
  const state=active?info('Скорость полёта',speed(d)):info('Крылья','Не призваны')
  const notice=active?(d.shape?'Проверьте с мастером, позволяет ли облик пользоваться крыльями.':
    d.worn?'Убедитесь, что надетый доспех не мешает крыльям.':''):
    'При призыве крыльев неприспособленная одежда может порваться.'
  return `<section class="stack"><h3>${title}</h3>${state}
    ${notice?'<small>'+esc(notice)+'</small>':''}
    ${paper?'':`<form class="stack">
      ${check?`<label class="attune row"><input type="checkbox" name="compatible" value="${esc(check)}">${esc(label)}</label>
        <div role="alert"></div>`:''}
      ${button('wings14',active?'Развеять крылья':'Расправить крылья','','small',active?'dismiss':'sprout',d.canAct?'':'disabled')}
      <small>Бонусное действие в свой ход. Крылья действуют до развеивания.</small>
    </form>`}
  </section>`+presenceControls14(h,d,paper)
}

export function wingsAction14(h,d,key,target,{done}){
  if(!d.classic||!d.canAct||!hasWings14(h)||target?.disabled||target?.isConnected===false)return
  if(key!==(h.wings?'dismiss':'sprout'))return
  const current=calculate14(h)
  if(!current.canAct)return
  if(!h.wings&&checkKey(current)){
    const form=target?.form,check=form?.elements.compatible
    if(!check||check.value!==checkKey(current))return
    if(!check.checked){
      form.querySelector('[role=alert]').textContent=current.worn?
        'Подтвердите, что доспех приспособлен для крыльев, или снимите его.':'Подтвердите совместимость облика с крыльями.'
      return
    }
  }
  h.wings=h.wings?null:true
  return done(h.wings?'Скорость полёта · '+current.speed+' фт.':'Крылья развеяны')
}

const presence='Драконье присутствие'
const remaining=n=>[n-n%600,n%600-n%10,n%10].filter(Boolean).map(timeLeft14).join(' ')
const modeName=a=>a.mode==='awe'?'Трепет':'Страх'
const effect=a=>a.mode==='awe'?'Очарована':'Испугана'
const dc=d=>d.magic.sources.find(s=>s.id==='sorcerer')?.dc
const ready=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)&&!h.rage
const available=(h,d)=>ready(h,d)&&d.resources.find(r=>r.key==='sorcery')?.max-(h.spent.sorcery||0)>=5
const go=(key,label,disabled=false)=>button('presence14',label,'','small',key,disabled?'disabled':'')

export function presenceTimer14(row,paper){
  return `<div class="list14 magicRow14">${icon('sparkles')}<div><strong>${presence} · ${modeName(row)}</strong>
    <small>Концентрация · ${timeLeft14(row.left)} · 60 фт.</small>
    ${!paper&&row.checks.length?button('focusCheck','Спасбросок · Сл '+row.checks[0],'dices','small'):''}</div>
    ${paper?'':ib('endFocus','x','Прекратить ауру',row.id)}</div>`
}

function presenceControls14(h,d,paper){
  if(!hasPresence14(h))return ''
  const aura=presence14(h)
  const active=aura?info(modeName(aura),'Мудрость · Сл '+dc(d)+' · '+timeLeft14(aura.left))+
    aura.affected.map((name,i)=>info(name,effect(aura)+' до конца ауры')+(paper?'':go('turn:'+i,'Новый ход цели'))).join(''):''
  const immunity=h.presenceImmunity.map(e=>info(e.name,'Иммунитет к обеим аурам · '+remaining(e.left))).join('')
  if(paper&&!active&&!immunity)return ''
  return `<section class="stack"><h3>${presence}</h3>${active}${immunity}
    ${paper?'':`<div class="row wrapRow">${aura?go('turn','Ход новой цели'):''}
      ${go('open',(aura?'Заменить ауру':'Создать ауру')+' · 5 очков',!available(h,d))}</div>
      <small>Действие · радиус 60 фт. В начале каждого хода врага в ауре проверьте его спасбросок Мудрости.</small>`}
  </section>`
}

const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
const form=(body,submit)=>'<form class="stack featMenu14">'+body+'<div role="alert"></div>'+submit+'</form>'
const used=new WeakSet()
export function presenceAction14(h,d,key,target,{askDice,show,done}){
  if(!d.classic||!hasPresence14(h)||!ready(h,d)||!target||target.disabled||target.isConnected===false)return
  const aura=presence14(h),threshold=dc(d)
  const f=target.form?.elements
  const warn=message=>{target.form.querySelector('[role=alert]').textContent=message}
  if(key==='open'&&available(h,d))return show(presence,form(
    '<label class="field">Аура · 60 фт.<select name="aura"><option value="awe">Трепет · очарование</option>'+
    '<option value="fear">Страх · испуг</option></select></label><small>Действие · концентрация до 1 минуты.</small>'+
    (h.focus?check('replace','Прекратить прежнюю концентрацию.'):''),
    go('start','Потратить 5 очков чародейства')))
  if(key==='start'&&f&&!used.has(target.form)&&available(h,d)){
    if(h.focus&&!f.replace?.checked)return warn('Подтвердите завершение прежней концентрации.')
    const next=readPresence14(h,{id:'draconic-presence',mode:f.aura?.value,left:10})
    if(!next)return warn('Выберите трепет или страх.')
    used.add(target.form)
    h.spent.sorcery=(h.spent.sorcery||0)+5
    h.focus=next
    return done(modeName(next)+' · концентрация до 1 минуты')
  }
  if(!aura||!threshold)return
  const turn=/^turn(?::(\d+))?$/.exec(key)
  if(turn){
    const name=turn[1]?aura.affected[Number(turn[1])]:''
    if(name===undefined)return
    return show(presence,form(info(modeName(aura),'Спасбросок Мудрости · Сл '+threshold)+
      '<label class="field">Уникальное имя цели<input name="creature" maxlength="60" value="'+esc(name)+'"></label>'+
      '<label class="field">Бонус спасброска Мудрости<input name="bonus" type="number" min="-99" max="99" value="0"></label>'+
      '<label class="field">Бросок<select name="mode"><option value="normal">Обычный</option>'+
      '<option value="adv">Преимущество</option><option value="dis">Помеха</option></select></label>'+
      check('hostile','Враг начинает ход в пределах 60 футов.')+
      check('immune','У цели есть иммунитет к '+(aura.mode==='awe'?'очарованию.':'испугу.')),go('save','Спасбросок цели')))
  }
  if(key!=='save'||!f||used.has(target.form))return
  const name=enchantmentName14(f.creature?.value),bonus=f.bonus?.valueAsNumber,mode=f.mode?.value
  if(!name)return warn('Укажите уникальное имя цели.')
  if(presenceImmune14(h,name))return warn('У цели ещё действует иммунитет к вашей ауре.')
  if(!f.hostile?.checked)return warn('Подтвердите начало хода врага в ауре.')
  if(!Number.isInteger(bonus)||Math.abs(bonus)>99)return warn('Введите целый бонус от −99 до 99.')
  if(!['normal','adv','dis'].includes(mode))return
  const count=mode==='normal'?1:2,left=aura.left,immune=f.immune?.checked===true
  const label='Мудрость'+(count===1?'':mode==='adv'?' · преимущество':' · помеха')
  return askDice(name+' · Сл '+threshold,[{label,count,sides:20,bonus}],next=>{
    if(used.has(target.form)||target.isConnected===false||aura!==h.focus||aura.left!==left||!hasPresence14(h)||
      !ready(h,d)||presenceImmune14(h,name))return
    const faces=Array.from({length:count},()=>next(20))
    if(!faces.every(n=>Number.isInteger(n)&&n>=1&&n<=20))return
    const total=(mode==='dis'?Math.min(...faces):Math.max(...faces))+bonus,passed=total>=threshold
    used.add(target.form)
    presenceSave14(h,name,passed,immune)
    done('')
    const failure=immune?'Иммунитет к состоянию.':effect(aura)+' до конца ауры.'
    return show(presence,info(label+' · Сл '+threshold,faces.join(' / ')+' '+sign(bonus)+' = '+total)+
      info(name,passed?'Успех · иммунитет к обеим аурам на 24 часа.':'Провал · '+failure))
  })
}
