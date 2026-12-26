import {wizardLevel14} from './dnd-14-tradition.js'
import {timeLeft14 as time} from './dnd-14-effects.js'
import {incapacitated} from './dnd-14.js'
import {spells14} from './dnd-14-spells.js'
import {button,esc,icon,info} from './views.js'
import {sign} from './rules.js'
import {enchantmentName14,canAffect14,enchantmentSave14,changeGaze14,memoryDuration14,memoryLimit14,activeMemory14,
  pendingEnchantment14,declareEnchantment14,forgetMemory14} from './dnd-14-enchantment.js'

const gaze='Гипнотический взгляд',charm='Инстинктивное очарование'
const split='Раздвоенное очарование',memory='Изменение памяти'
const go=(key,label,style='small')=>button('enchantment14',label,'',style,key)
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
const number=(name,label,min,max,value='')=>`<label class="field">${label}
  <input type="number" name="${name}" step="1" min="${min}" max="${max}" value="${value}" ${min>=0?'inputmode="numeric"':''} required></label>`
const text=(name,label)=>'<label class="field">'+label+'<input name="'+name+'" maxlength="60"></label>'
const select=(name,label,rows)=>'<label class="field">'+label+'<span class="select"><select name="'+name+'">'+
  rows.map(([key,title])=>'<option value="'+key+'">'+title+'</option>').join('')+'</select>'+icon('chevron-down',15)+'</span></label>'
const error=(form,message)=>{form.querySelector('[role=alert]').textContent=message}
const ready=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)
const dc=d=>d.magic.sources.find(s=>s.id==='wizard')?.dc
const saveFields=stat=>number('bonus','Бонус спасброска цели · '+stat,-99,99,0)+
  select('mode','Условия броска',[['normal','Обычный'],['adv','Преимущество'],['dis','Помеха']])
const gazeInfo=g=>info(g.name,'Очарована · скорость 0 · недееспособна · до конца '+(g.left===1?'этого':'следующего')+' хода')
const memoryInfo=m=>info(m.name,spells14.find(s=>s.id===m.id).name+' · факт очарования скрыт · осталось '+time(memoryDuration14(m)-m.elapsed))

export function enchantmentControls14(h,d,paper){
  const level=wizardLevel14(h,'enchantment')
  if(!d.classic||level<2)return ''
  const e=h.enchantment
  const active=(e?.gazes||[]).map(gazeInfo).join('')
  const memories=e?.memories||[]
  if(paper)return active+memories.map(memoryInfo).join('')
  return '<div class="stack"><div class="row wrapRow">'+go('gaze',gaze)+(level>=6?go('charm',charm):'')+
    (memories.length?go('memories',memory+' · '+memories.length):'')+'</div>'+active+'</div>'
}

function featureMenu(h,d,kind){
  const first=kind==='gaze',e=h.enchantment,range=first?5:30
  const used=first?e?.gazeUsed:e?.charmUsed
  const list=used?.length?'<details><summary>Недоступны до долгого отдыха · '+used.length+'</summary><p>'+used.map(esc).join(' · ')+'</p></details>':''
  const active=first?(e?.gazes||[]).map((g,i)=>`<form class="stack">${gazeInfo(g)}
    <small>Завершите эффект, если цель получила урон, вы удалились более чем на 5 футов или цель вас больше не видит и не слышит.</small>
    ${g.left===1&&ready(h,d)?check('sustain','Цель в 5 футах, видит или слышит меня и не получала урон')+
      go('extend:'+i,'Действием продлить до конца следующего хода'):''}
    ${go('end:'+i,'Завершить взгляд')}<div role="alert"></div></form>`).join(''):''
  const conditions=first?check('senses','Цель видит или слышит меня'):
    check('reaction','Атакуют меня. Я использую реакцию до объявления попадания или промаха')+
    check('other','В пределах досягаемости атаки есть ещё одно существо помимо нас')
  const form=!ready(h,d)||h.conditions.includes('blinded')?'<small>Чтобы выбрать новую цель, нужно действовать и видеть её.</small>':
    `<form class="stack">
      <small>${first?'Действие':'Реакция'} · до ${range} футов · спасбросок Мудрости против Сл ${dc(d)} волшебника. При успехе цель защищена от этого умения до долгого отдыха.</small>
      ${text('creature','Уникальное имя цели')}${number('distance','Расстояние в футах',0,range)}
      ${check('visible','Вижу другое существо, у него нет иммунитета к очарованию')}${conditions}
      ${saveFields('Мудрость')}<div role="alert"></div>${go(first?'hypnotize':'redirect','Спасбросок цели','primary')}
    </form>`
  return '<div class="stack">'+active+list+form+'</div>'
}

export function enchantmentMenu14(h,d,src,s,used){
  const cast=pendingEnchantment14(h)
  if(!d.classic||!cast||cast.spell!==s||cast.level!==used||cast.sourceId!==src.id)return ''
  const options=[['none','Не скрывать'],['first','Первая цель очарована · скрыть от неё']]
  if(cast.split)options.push(['second','Вторая цель очарована · скрыть от неё'])
  return `<details><summary>${[cast.split&&split,cast.memory&&memory].filter(Boolean).join(' · ')}</summary>
    <form class="stack">
      ${text('first',cast.split?'Первая цель':'Имя очарованной цели')}
      ${cast.split?text('second',cast.memory?'Добавить вторую цель, если нужно':'Вторая цель')+
        '<small>Выберите две разные подходящие цели в пределах дистанции. Если вы уже указали цели для спасбросков, впишите здесь те же имена. Дополнительная ячейка не нужна.</small>':''}
      ${cast.memory?select('chosen','Скрыть факт очарования у одной цели',options)+
        '<small>Подтвердите только существо, которое стало очарованным. До окончания чар можно отдельно изменить его воспоминания.</small>':''}
      <div role="alert"></div>${go('declare','Подтвердить цели')}
    </form></details>`
}

function memoryMenu(h,d){
  return '<div class="stack">'+h.enchantment.memories.map((m,i)=>{
    const limit=memoryLimit14(d,m)
    const form=limit&&ready(h,d)?number('rounds','Стереть раундов · до '+limit,1,limit,limit)+
      saveFields('Интеллект')+go('forget:'+i,'Действие · спасбросок цели'):''
    return `<form class="stack">
      ${memoryInfo(m)}
      <small>Доступно прошедшее время очарования в пределах ${Math.max(1,1+d.mods[5])} ч. Прошло ${time(m.elapsed)}. Укажите длительность в раундах, 1 минута — 10 раундов. Завершите запись, если цель освободилась раньше.</small>
      ${form}${go('release:'+i,'Чары на этой цели окончены')}<div role="alert"></div>
    </form>`
  }).join('')+'</div>'
}

function targetSave(h,d,target,tools,title,stat,apply){
  const form=target.form,f=form.elements
  const bonus=f.bonus?.valueAsNumber,mode=f.mode?.value
  if(!Number.isInteger(bonus)||Math.abs(bonus)>99)return error(form,'Введите целый бонус от −99 до 99.')
  if(!['normal','adv','dis'].includes(mode))return
  const count=mode==='normal'?1:2,threshold=dc(d)
  const label=stat+(count===1?'':mode==='adv'?' · преимущество':' · помеха')
  const before=h.enchantment
  let resolved=false
  // The target makes this save. Hero-only bonuses and Lucky do not apply.
  return tools.askDice(title+' · Сл '+threshold,[{label,count,sides:20,bonus}],next=>{
    if(resolved||target.disabled||target.isConnected===false||h.enchantment!==before||!ready(h,d))return
    const faces=Array.from({length:count},()=>next(20))
    if(!faces.every(n=>Number.isInteger(n)&&n>=1&&n<=20))return
    const total=(mode==='dis'?Math.min(...faces):Math.max(...faces))+bonus,passed=total>=threshold
    const outcome=apply(passed)
    if(!outcome)return
    resolved=true
    tools.done('')
    tools.show(title,info(label+' · Сл '+threshold,faces.join(' / ')+' '+sign(bonus)+' = '+total)+
      info(passed?'Успех':'Провал',outcome))
  })
}

export function enchantmentAction14(h,d,key,target,tools){
  const level=wizardLevel14(h,'enchantment')
  if(!d.classic||level<2||!dc(d)||!target||target.disabled||target.isConnected===false)return
  const form=target.form,f=form?.elements
  if(key==='gaze'||key==='charm'&&level>=6)return tools.show(key==='gaze'?gaze:charm,featureMenu(h,d,key))
  if(key==='memories'&&level>=14&&h.enchantment?.memories.length)return tools.show(memory,memoryMenu(h,d))
  if(!f)return
  if(key==='declare'){
    const first=enchantmentName14(f.first?.value),second=enchantmentName14(f.second?.value)
    const cast=pendingEnchantment14(h)
    if(!cast||!ready(h,d))return
    const src=d.magic.sources.find(s=>s.id===cast.sourceId)
    if(!src?.spells.some(r=>r.spell===cast.spell))return
    if(!first||!cast.memory&&!second)return error(form,'Укажите имена целей.')
    const result=declareEnchantment14(h,first,second,f.chosen?.value||'none')
    if(!result)return
    if(result.error)return error(form,result.error)
    tools.done('')
    return tools.show(cast.spell.name,(second?info(split,first+' · '+second)+
      info(src.label,'Сл '+src.dc+' · '+cast.level+' круг. Разыграйте эффект отдельно для каждой цели.'):'')+
      (result.name?info(memory,result.name+' забывает сам факт очарования.')+go('memories','Воспоминания цели'):''))
  }
  if(key==='hypnotize'||key==='redirect'&&level>=6){
    const first=key==='hypnotize',kind=first?'gaze':'charm'
    const name=enchantmentName14(f.creature?.value),distance=f.distance?.valueAsNumber
    if(!name)return error(form,'Укажите уникальное имя цели до 60 знаков.')
    if(!canAffect14(h,kind,name))return error(form,'Цель уже под действием умения или защищена до долгого отдыха.')
    if(!Number.isInteger(distance)||distance<0||distance>(first?5:30))return error(form,'Проверьте дистанцию до цели.')
    if(!ready(h,d)||h.conditions.includes('blinded')||!f.visible?.checked||
      (first?!f.senses?.checked:!f.reaction?.checked||!f.other?.checked))return error(form,'Проверьте условия применения.')
    return targetSave(h,d,target,tools,first?gaze:charm,'Мудрость',passed=>{
      if(h.conditions.includes('blinded')||!enchantmentSave14(h,kind,name,passed))return
      return name+' · '+(passed?'умение недоступно против этой цели до долгого отдыха.':
        first?'очарована до конца вашего следующего хода. Скорость 0, недееспособна. В следующий ход продлите эффект действием.':
          'атака перенаправлена на ближайшее к атакующему существо, кроме вас и него самого. При равной дистанции выбирает атакующий.')
    })
  }
  const match=/^(extend|end|forget|release):(\d+)$/.exec(key)
  if(!match)return
  const [,op,index]=match,i=Number(index)
  if(op==='extend'||op==='end'){
    if(op==='extend'&&(!ready(h,d)||!f.sustain?.checked))return error(form,'Подтвердите условия продления.')
    if(changeGaze14(h,i,op==='extend'))tools.done(op==='extend'?'Взгляд продлён':'Взгляд завершён. Цель защищена до долгого отдыха.')
    return
  }
  const row=h.enchantment?.memories[i]
  if(level<14||!row)return
  if(op==='release'){
    forgetMemory14(h,i)
    return tools.done('Учёт чар на этой цели завершён.')
  }
  const rounds=f.rounds?.valueAsNumber
  const elapsed=row.elapsed
  if(!ready(h,d)||!Number.isInteger(rounds)||rounds<1||rounds>memoryLimit14(d,row))
    return error(form,'Проверьте доступное время очарования.')
  return targetSave(h,d,target,tools,memory,'Интеллект',passed=>{
    if(wizardLevel14(h,'enchantment')<14||h.enchantment?.memories[i]!==row||elapsed!==row.elapsed||!activeMemory14(h,row))return
    return row.name+' · '+(passed?'воспоминания сохранены.':'забывает события за '+time(rounds)+'. Уточните события с Мастером.')
  })
}
