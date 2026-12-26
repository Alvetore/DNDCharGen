import {is14,incapacitated} from './dnd-14.js'
import {rollsFor14,spellById14} from './dnd-14-magic.js'
import {hasDamageDice14,matchesCast14,castOutcome14} from './dnd-14-metamagic.js'
import {formula} from './dnd-dice.js'
import {changeHitPoints,missingHp,isDead} from './rules.js'
import {button,info,esc} from './views.js'

// Recurring healing is handled by the active spell timer.
const multiple=['prayer-of-healing','mass-healing-word','mass-cure-wounds','mass-heal']
const direct=['healing-word','cure-wounds','regenerate','heal','power-word-heal',...multiple]
const blessed='Благословенный целитель'
const ready=(h,d)=>is14(h)&&d.classic&&d.canCast&&!h.rage&&!incapacitated(h)&&missingHp(h,d)>0&&h.damage<d.hp

// Preserve Life is Channel Divinity, not a spell. Neither Disciple of Life
// nor Blessed Healer affects it. Only the hero's own hit points are local.
export function preserveLife14(h,d,submit,target,confirm,show){
  const title='Сохранение жизни'
  const pool=5*d.counts.cleric
  const limit=Math.min(pool,Math.max(0,missingHp(h,d)-Math.ceil((d.shape?.hp??d.hp)/2)))
  if(!submit)return show(title,`<form class="stack">
    <p>Действие · распределите до ${pool} хитов между существами в 30 футах. Каждую цель можно вылечить лишь до половины её максимума. Нежить и конструкты не получают лечение.</p>
    <label class="field"><span>Себе · до ${limit} хитов</span>
      <input type="number" name="self" min="0" max="${limit}" step="1" value="${limit}" required></label>
    <label class="field"><span>Остальным целям в сумме</span>
      <input type="number" name="others" min="0" max="${pool}" step="1" value="0" required></label>
    <small>Другие игроки отмечают лечение на своих листах.</small>
    <div role="alert"></div>${button('divine14','Потратить 1 заряд канала','heart','small','preserve')}
  </form>`)
  const form=target?.form
  const self=form?.elements?.self?.valueAsNumber,others=form?.elements?.others?.valueAsNumber
  if(![self,others].every(n=>Number.isSafeInteger(n)&&n>=0)||self>limit||self+others<1||self+others>pool){
    const alert=form?.querySelector?.('[role=alert]')
    if(alert)alert.textContent='Распределите от 1 до '+pool+' хитов. Себе можно вернуть до '+limit+'.'
    return
  }
  if(self&&!changeHitPoints(h,d,self))return
  return confirm(title+' · себе '+self+' · другим '+others)
}

function healing(h,d,sourceId,id,level){
  if(!ready(h,d)||!direct.includes(id)||!Number.isInteger(level)||level>9)return
  const src=d.magic.sources.find(s=>s.id===sourceId)
  const row=src?.spells.find(r=>r.spell.id===id)
  if(!row||row.onlyRitual||level<row.spell.level)return
  // The slot has already been paid for. In particular, the last slot of a
  // given level is no longer in methods14. Daily spells have their own cost.
  const paid=row.daily?level===(row.level||row.spell.level)&&h.spent[row.daily]>0:
    d.magic.slotPools.some(p=>p.level===level&&h.spent[p.key]>0)
  if(!paid)return
  const life=d.jobs.find(j=>j.sub?.id==='life')?.levels||0
  const extra=life?level+2:0
  const pool=id==='mass-heal'
  let roll
  if(id==='heal')roll={count:0,bonus:70+10*(level-6)+extra}
  else if(id==='power-word-heal')roll={count:0,bonus:missingHp(h,d)}
  else if(pool)roll={count:0,bonus:extra}
  else roll=rollsFor14(d,src,row.spell,level)[0]
  const hope=d.effects.hope&&roll.count>0
  const self=hope?{...roll,count:0,bonus:roll.bonus+roll.count*roll.sides}:roll
  const reaction=castOutcome14(h,sourceId,row.spell,level)?.warCaster
  return {spell:row.spell,roll:self,other:roll,hope,pool,mass:multiple.includes(id)&&!reaction,reaction,blessing:life>=6?extra:0}
}

export function healingOptions14(h,d,source,spell,level,self){
  const plan=healing(h,d,source?.id,spell?.id,level)
  if(!plan)return ''
  const {roll,hope,pool,mass,blessing,reaction}=plan
  if(reaction&&!blessing)return ''
  const cast=[source.id,spell.id,level].join('|')
  const option=(mode,label)=>button('heal14',label,'heart','small',cast+'|'+mode)
  const amount=pool?'доля'+(roll.bonus?' + '+roll.bonus:''):formula(roll)
  const limit=Math.min(missingHp(h,d),700)
  return `<form class="stack" data-healing14="${cast}">
    ${pool&&!reaction?`<label class="field"><span>Себе из 700 хитов · до ${limit}</span>
      <input type="number" name="amount" inputmode="numeric" min="1" max="${limit}" step="1" value="${limit}" required></label>
      <div role="alert"></div>`:''}
    ${hope&&!reaction?'<small>Маяк надежды · максимум на костях лечения.</small>':''}
    ${spell.id==='regenerate'?'<small>Здесь применяется начальное лечение. '+(self===false?'Союзник отмечает лечение на своём листе.':'Дальнейшее лечение учитывается при продвижении времени.')+'</small>':''}
    ${self===false||reaction?'':option('self','Вылечить себя · '+amount)}
    ${blessing&&self!==true?`<small>Если вы восстановили хиты другому существу, выберите один из вариантов ниже.</small>
      ${option('ally',blessed+' · +'+blessing)}
      ${mass?option('both','Себя и другого · '+amount+' + '+blessing):''}`:''}
  </form>`
}

// Each cast renders a new sheet snapshot and a single result form. Mark both
// so that neither a repeated click nor a delayed second die roll can heal twice.
const resolved=new WeakSet()
export function heal14(h,d,key,target,{askDice,show,done}){
  const match=/^([\w-]+)\|([\w-]+)\|([1-9])\|(self|ally|both)$/.exec(key)
  if(!match)return
  const [,src,id,level,mode]=match
  const form=target?.form
  const cast=[src,id,level].join('|')
  const available=()=>!resolved.has(d)&&!resolved.has(form)&&!target?.disabled&&target?.isConnected!==false&&
    (!form?.dataset?.healing14||form.dataset.healing14===cast)
  if(!available())return
  const plan=healing(h,d,src,id,+level)
  if(!plan||plan.reaction&&mode!=='ally'||mode!=='self'&&!plan.blessing||mode==='both'&&!plan.mass)return
  const {spell,roll,other,pool,blessing}=plan
  let share=0
  if(pool&&mode!=='ally'){
    const limit=Math.min(missingHp(h,d),mode==='both'?699:700)
    share=form?.elements?.amount?.valueAsNumber
    if(!Number.isSafeInteger(share)||share<1||share>limit){
      const error=form?.querySelector?.('[role=alert]')
      if(error)error.textContent='Укажите целое число от 1 до '+limit+'.'+(mode==='both'?' Оставьте хотя бы 1 хит другой цели.':'')
      return
    }
  }
  function apply(faces){
    if(!available()||!healing(h,d,src,id,+level))return
    const base=mode==='ally'?0:Math.max(0,share+roll.bonus+faces.reduce((sum,n)=>sum+n,0))
    const bonus=mode==='ally'||mode==='both'&&base>0?blessing:0
    const restored=Math.min(missingHp(h,d),base+bonus)
    if(restored&&!changeHitPoints(h,d,restored))return
    resolved.add(d)
    if(form)resolved.add(form)
    done((mode==='ally'?blessed:spell.name)+' · восстановлено хитов '+restored)
    // The usual dice dialog replaces the cast result. For a different target,
    // keep the ordinary roll accessible after claiming Blessed Healer.
    const ally=mode==='ally'||mode==='both'&&plan.hope
    const otherResult=!ally||pool?'':other.count?
      button('dice14','Лечение другой цели · '+formula(other),'dices','small',cast+'|0'):
      info('Лечение другой цели',other.bonus)
    if(faces.length||mode!=='self'||share)show(spell.name,`<div class="stack">
      ${faces.length?info(formula(roll),faces.join(' + ')):''}
      ${mode==='ally'?'':info('Лечение заклинанием',base)}
      ${bonus?info(blessed,'+'+bonus):''}
      ${info('Восстановлено себе',restored)}
      ${pool?info('Осталось распределить',700-share):otherResult}
    </div>`)
  }
  if(mode==='ally'||!roll.count)return apply([])
  const {count,sides,bonus}=roll
  return askDice(spell.name+' · лечение',[{count,sides,bonus}],next=>{
    if(!available())return
    const faces=Array.from({length:count},()=>next(sides))
    if(faces.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=sides))apply(faces)
  })
}

// Grim Harvest is passive. A previous spell can kill while its caster is
// unconscious or in Wild Shape and cannot currently take a Cast action.
const harvestName='Мрачная жатва'
const canHarvest=(h,d)=>is14(h)&&d.classic&&!isDead(h,d)&&h.shape?.id===d.shape?.id&&missingHp(h,d)>0&&
  d.jobs.some(j=>j.id==='wizard'&&j.sub?.id==='necromancy'&&j.levels>=2)
const withoutDice=new Set(['armor-of-agathys','guardian-of-faith','etherealness','power-word-kill','divine-word','magic-jar'])

function harvestSpell(h,d,source,spell,level,index){
  if(!spell?.level||spellById14.get(spell.id)!==spell||!Number.isInteger(level)||level<spell.level||level>9)return
  if(source){
    if(!matchesCast14(h,source,spell,level))return
  }else if(![h.focus,...h.ongoing].some(e=>e?.id===spell.id&&e.level===level&&e.left>0))return
  if(!(index===undefined&&withoutDice.has(spell.id))&&!hasDamageDice14(spell,level,d.level,index))return
  return level*(spell.school==='Некромантия'?3:2)
}

function harvestForm(h,d,key,amount,title){
  const manual=key==='manual'
  const gain=Math.min(amount,missingHp(h,d))
  const label=manual?'Указать заклинание вручную':title+' · +'+gain+' хитов'
  return `<details><summary>${esc(label)}</summary>
    <form class="stack" data-harvest14="${esc(key)}">
      ${manual?`<label class="field">Круг при применении<span class="select"><select name="level">
        <option value="">Выберите круг</option>${Array.from({length:9},(_,i)=>'<option>'+(i+1)+'</option>').join('')}
      </select></span></label>
      <label class="field">Школа<span class="select"><select name="school">
        <option value="">Выберите школу</option><option value="necromancy">Некромантия · ×3</option>
        <option value="other">Другая школа · ×2</option></select></span></label>
      <label class="attune row"><input type="checkbox" name="approved">Мастер подтвердил круг, школу и гибель цели от моего заклинания.</label>`:''}
      <label class="field">Кого вы убили этим заклинанием?<span class="select"><select name="victim">
        <option value="">Выберите цель</option><option value="undead">Нежить</option>
        <option value="construct">Конструкт</option><option value="other">Существо другого типа</option>
      </select></span></label>
      <small>Раз за ход, независимо от числа целей и лучей. Нежить и конструкты не дают хитов.</small>
      ${h.spent.harvest?'<label class="attune row"><input type="checkbox" name="nextTurn">После прошлой жатвы начался другой ход.</label>':''}
      <div role="alert"></div>
      ${button('harvest14',d.shape?'Восстановить хиты облика':'Восстановить хиты','heart','small',key)}
    </form></details>`
}

// A card preview is not a cast. The sheet has a separate route for ongoing
// effects, including spells whose timer or victims are tracked by the DM.
export function harvestOptions14(h,d,source,spell,level,index){
  if(!canHarvest(h,d))return ''
  // There may be no running timer, and damage can occur on another
  // creature's turn without advancing a full round.
  if(!source)return button('harvest14',harvestName+' · отложенный урон','heart','small','later')+
    (h.spent.harvest?button('harvest14',harvestName+' · начался другой ход','','small','turn'):'')
  if(h.spent.harvest)return ''
  const amount=harvestSpell(h,d,source.id,spell,level,index)
  if(!amount)return ''
  const key=['cast',source.id,spell.id,level,index].join('|')
  return harvestForm(h,d,key,amount,harvestName+' · '+level+' ур.')
}

export function harvest14(h,d,key,target,{show,done}){
  if(!canHarvest(h,d)||target?.disabled||target?.isConnected===false)return
  if(key==='turn'&&h.spent.harvest){
    delete h.spent.harvest
    return done(harvestName+' снова доступна.')
  }
  if(key==='later'){
    const active=[h.focus,...h.ongoing].filter(Boolean).map(e=>{
      const spell=spellById14.get(e.id)
      const amount=harvestSpell(h,d,null,spell,e.level)
      return amount?harvestForm(h,d,'effect|'+e.id+'|'+e.level,amount,spell.name+' · '+e.level+' ур.'):''
    }).join('')
    return show(harvestName,'<div class="stack"><p>Отметьте гибель существа от своего ранее наложенного заклинания. Ещё одна ячейка не тратится.</p>'+
      active+harvestForm(h,d,'manual',0)+'</div>')
  }
  const form=target?.form
  if(!form?.elements||form.dataset?.harvest14!==key||resolved.has(form))return
  const fields=form.elements
  const warn=text=>{form.querySelector('[role=alert]').textContent=text}
  const manual=key==='manual'
  const cast=/^cast\|([\w-]+)\|([a-z-]+)\|([1-9])\|(\d*)$/.exec(key)
  const effect=/^effect\|([a-z-]+)\|([1-9])$/.exec(key)
  if(!manual&&!cast&&!effect)return
  if(h.spent.harvest&&(cast||!fields.nextTurn?.checked))return warn('Мрачная жатва уже использована в этот ход.')
  if(fields.victim?.value!=='other')return warn('Подтвердите гибель существа, которое не было нежитью или конструктом.')
  let amount
  if(manual){
    const level=fields.level?.value,school=fields.school?.value
    if(!/^[1-9]$/.test(level)||!['necromancy','other'].includes(school)||!fields.approved?.checked)
      return warn('Укажите круг с 1-го по 9-й, школу и подтверждение мастера.')
    amount=Number(level)*(school==='necromancy'?3:2)
  }else if(cast){
    amount=harvestSpell(h,d,cast[1],spellById14.get(cast[2]),+cast[3],cast[4]===''?undefined:+cast[4])
  }else amount=harvestSpell(h,d,null,spellById14.get(effect[1]),+effect[2])
  if(!amount)return warn('Проверьте заклинание и его круг. Для завершённого эффекта укажите данные вручную.')
  const restored=Math.min(amount,missingHp(h,d))
  if(!changeHitPoints(h,d,restored))return
  h.spent.harvest=1
  resolved.add(form)
  const message=harvestName+' · восстановлено хитов '+restored+(d.shape?' в текущем облике':'')
  // Keep the remaining rays and damage modifiers in the open dialog.
  if(cast)form.innerHTML='<small role="status">'+message+'</small>'
  else show(harvestName,info('Восстановлено хитов',restored))
  done(message)
}
