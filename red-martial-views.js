import {button,icon} from './views.js'
import {injuries,traumaZones} from './red-trauma.js'
import {animals} from './red-martial-dlc.js'
import {checkFormula} from './red-check.js'
import {tarotPrompt} from './red-tarot-views.js'
import {fightingStyles,martialDamage,martialPlan,targets,unarmedDice} from './red-martial.js'

const action=(op,title,symbol='dices',style='small',disabled=false)=>
  button('redMartial',title,symbol,style,op,disabled?'disabled':'')
const select=(key,label,options)=>`<label class="field"><span>${label}</span>
  <span class="select"><select data-red-martial="${key}">${options}</select>${icon('chevron-down',16)}</span></label>`
const toggle=(field,label,always=false)=>`<label class="redDeflect"><input type="checkbox" data-red-martial="${field}"
  ${always?'checked disabled':''}>${label}</label>`
const statLabel=move=>(move.stat?' · '+move.stat+' '+(move.min||8)+'+':'')+
  (move.skill?' · '+move.skill+' '+move.rank+'+'+(move.solo?' или Соло 1+':''):'')
const difficulty=move=>move.id==='armed'?'СЛ15/17':move.id==='chrome'?'СЛ11 + 2 за имплант':
  move.dc?'СЛ'+move.dc:move.opposed||''
const protection=p=>p.kind==='melee'?'Половина ОС с округлением вверх':'Полная ОС'
const rival=p=>p.move.opposed||(p.attack?'Уклонение цели':'Драка цели')
function movePicker(style){
  return select('move','Действие',style.moves.map(m=>
    `<option value="${m.id}">${m.title}${difficulty(m)?' · '+difficulty(m):''}${statLabel(m)}</option>`).join(''))
}
function specialChoices(d,p){
  if(p.move.id==='five'){
    const options=chosen=>Object.keys(animals).map(key=>`<option${key===chosen?' selected':''}>${key}</option>`).join('')
    return `<div class="redMartialRow">${select('animal','Сейчас',options('Журавль'))}${select('nextAnimal','В следующий ход',options('Дракон'))}</div>`
  }
  if(p.move.id==='armed')return toggle('repeat','Повторная попытка за ход · СЛ17')
  if(p.move.id==='chrome')return (d.humanity<0?'':toggle('fbc','Полная конверсия тела',!!d.gear.model))+
    '<label class="redDodge">Недоступно имплантов<input type="number" min="1" max="999" required inputmode="numeric" value="1" data-red-martial="disabled"></label>'
  if(['aiki','throwTechnique','borg'].includes(p.move.id))return `<label class="redDodge">${p.move.id==='throwTechnique'?'Взять ТЕЛО цели вместо своего':'ТЕЛО цели'}
    <input type="number" min="1" max="999" inputmode="numeric" placeholder="Необяз." data-red-martial="targetBody"></label>`
  return ''
}
const rollLabel=p=>(p.attack?'Атака':'Проверка')+' · '+p.base+(p.move.dc?' / СЛ'+p.dc:'')
function preview(p,penalty){
  if(p.blocked)return `<p class="redAlert">Требуется ${p.blocked}.</p><small>${effect(p)}</small>`
  if(!p.check)return `<p>${effect(p)}</p>`
  return `${effect(p)?`<p>При успехе · ${effect(p)}</p>`:''}
    ${p.attack?`<small>${protection(p)} · ${p.dice}к6${p.zone==='head'?' · ×2 после брони':''}</small>`:''}
    ${penalty?`<small>Общий штраф −${penalty} учитывается при броске.</small>`:''}
    <div class="redMartialRow">${action('roll',rollLabel(p),'dices','small primary')}
    ${p.attack?action('damage','Урон · '+p.dice+'к6','dice-5'):''}</div>`
}
function controls(d,p){
  const {move,attack,check}=p
  const options=move.aim?.map(zone=>`<option value="${zone}">${targets[zone]}${zone==='body'?'':' · −8'}</option>`)
  return `${move.page?`<b>${p.name} · ${move.title}</b><small>Interface · стр. ${move.page}${statLabel(move)}</small>`:''}
    <p>${(move.once??move.dc===15)?'Раз за ход. ':''}${move.condition}</p>
    ${specialChoices(d,p)}
    ${check&&(!p.blocked||move.id==='chrome')?`
      ${options?select('zone','Цель',options.join('')):''}
      <div class="redMartialRow">
        ${move.dc?'':`<label class="field"><span>${rival(p)}</span><input type="number" inputmode="numeric" name="opposed" placeholder="Итог броска"></label>`}
        ${attack?'<label class="field"><span>ОС в зоне удара</span><input type="number" inputmode="numeric" name="armor" min="0" max="999" placeholder="По желанию"></label>':''}
      </div>
      ${toggle('grapple','В борьбе · −2 ко всем действиям',move.hold)}
      ${attack&&d.training.active.weakness?toggle('first','Первое попадание за раунд · +'+d.training.active.weakness+' к урону'):''}`:''}
    <div class="redMartialPreview" aria-live="polite">${preview(p,d.penalty)}</div>`
}
function effect(p){
  const trauma=p.injury?injuries.get(p.injury):null
  return [p.direct?p.direct+' урона напрямую по ПЗ, без потери ОС.':'',p.effect,
    trauma?'«'+trauma.name+'» · −5 ПЗ напрямую, только если этой травмы ещё нет.':'',
    p.injury==='head.9'?'Примените трещину черепа после расчёта урона.':''].filter(Boolean).join(' ')
}
export function martialView(h,d,print=false){
  const styles=fightingStyles(d),count=unarmedDice(d)
  if(print)return `<div class="redMartial"><h4>Рукопашный бой · СКОР 2 · ${count}к6</h4>
    ${styles.map(({name,moves})=>{
      const p=martialPlan(d,name,'strike')
      return `<p><b>${name} · ${p.base}</b> · ${protection(p)}. ${moves.slice(1).map(m=>
        m.title+statLabel(m)+(difficulty(m)?' ('+difficulty(m)+')':'')).join(', ')}.</p>`
    }).join('')}<small>Удушение и бросок · ${d.effective.ТЕЛО} урона напрямую по ПЗ.</small></div>`
  const first=styles[0]
  return `<details class="redMartial">
    <summary>Рукопашный бой · ${count}к6 ${icon('chevron-down',16)}</summary>
    <small>ТЕЛО ${d.effective.ТЕЛО}${d.gear.count.arm&&d.effective.ТЕЛО<5?' · киберрука':''} · стр. 176–180. ${styles.length===1?'Для спецприёмов изучите хотя бы одну форму боевых искусств.':'Условия хода и временные эффекты отмечайте самостоятельно.'}</small>
    <div class="redMartialRow">
      ${select('style','Навык',styles.map(s=>`<option value="${s.name}">${s.name} · ур. ${d.levels[s.skill]}</option>`).join(''))}
      <div class="redMartialMoves">${movePicker(first)}</div>
    </div>
    <div class="redMartialControls">${controls(d,martialPlan(d,first.name,'strike'))}</div>
  </details>`
}

function showCheck(p,result,penalty,recovery,show){
  const {total,face}=result
  const known=p.dc!==undefined,success=!known||total>p.dc
  const title=p.name+' · '+p.move.title
  const label=p.move.dc?'СЛ':rival(p)+' '
  show(title,`<div class="diceResult row" role="status"><b>${total}</b><div>${checkFormula(p.base,penalty,result)}</div></div>
    ${face===1&&recovery?'<p>Восстановление после осечки · второй кубик не вычитается.</p>':''}
    <p>${known?label+p.dc+' · '+(success?'Успех':'Провал'):'Нужно превзойти результат цели. При равенстве побеждает цель.'}</p>
    ${success&&effect(p)?`<p>${known?'':'При успехе · '}${effect(p)}</p>`:''}
    ${!success&&p.move.failure?`<p>${p.move.failure}</p>`:''}
    ${success&&p.move.follow?action('follow','Доп. атака · '+p.move.follow,'dices','wide primary'):''}
    ${success&&p.attack?action(p.follow?'followDamage':'damage',(known?'Урон':'Урон при попадании')+' · '+p.dice+'к6','dice-5','wide primary'):''}
    ${button('close','Готово','check','wide')}`)
}
function rollDamage(p,{askDice,show},tarot){
  const title=p.name+' · урон'
  askDice(title,[{count:p.dice,sides:6,bonus:p.bonus}],roll=>{
    const values=Array.from({length:p.dice},()=>roll(6))
    const {total,hit,critical}=martialDamage(p,values)
    const zone=p.zone==='head'?'head':'body'
    const aimed=p.zone==='leg'?'Перелом ноги, если у цели осталась целая нога. Новая травма наносит ещё 5 урона напрямую по ПЗ.':
      p.zone==='item'?'Цель роняет выбранный предмет.':''
    show(title,`<div class="diceResult row" role="status"><b>${total}</b><div>${p.dice}к6 · (${values.join(' + ')})${p.bonus?' + '+p.bonus+' за выявление слабости':''}</div></div>
      <p>${targets[p.zone]} · ${protection(p)}${zone==='head'?' · ×2 после брони':''}</p>
      ${hit?`<p>Поглощено ${hit.absorbed} · <strong>урон после брони ${hit.damage}</strong> · ОС ${p.sp} → ${p.sp-hit.wear}</p>`:''}
      ${effect(p)?`<p>${effect(p)}</p>`:''}
      ${aimed&&(!hit||hit.damage)?`<p>${hit?'':'При пробитии брони · '}${aimed}</p>`:''}
      ${critical?tarotPrompt(tarot,values,`<p class="redAlert">Две шестёрки · критическая травма и ещё 5 урона напрямую по ПЗ цели.</p>
        ${button('redTrauma',traumaZones[zone]+' · 2к6','dices','wide','target:'+zone)}`,false,total):''}
      ${p.move.id==='dirty'?action('dirtyTrauma','Травма от приёма · 2к6','dices','wide'):''}
      ${action(p.follow?'followDamage':'damage','Бросить ещё · '+p.dice+'к6','dices','wide')}`)
  })
}
function dirtyTrauma({askDice,show}){
  askDice('Грязный удар · травма тела',[{count:2,sides:6}],roll=>{
    const a=roll(6),b=roll(6),injury=injuries.get('body.'+(a+b))
    const info=injury.key==='body.7'?'Инородное тело · перебросьте по правилам приёма.':
      injury.name+' · −5 ПЗ напрямую. '+injury.effect+' Если у цели уже есть эта травма, перебросьте.'
    show('Грязный удар · травма тела',`<p>2к6 · ${a} + ${b} = ${a+b}</p><p>${info}</p>
      ${action('dirtyTrauma','Перебросить · 2к6','dices','wide')}`)
  })
}
export function changeMartial(h,d,target,tools){
  // Кнопка урона есть и в диалоге. Лист под ним сохраняет выбранную атаку.
  const panel=target.closest('.redMartial')||document.querySelector('#editor .redMartial')
  if(!panel)return
  const field=key=>panel.querySelector('[data-red-martial="'+key+'"]')
  const style=fightingStyles(d).find(s=>s.name===field('style').value)
  if(!style)return
  const change=target.dataset.redMartial
  if(change==='style')panel.querySelector('.redMartialMoves').innerHTML=movePicker(style)
  const id=field('move').value
  if(change==='style'||change==='move'){
    const p=martialPlan(d,style.name,id)
    if(p)panel.querySelector('.redMartialControls').innerHTML=controls(d,p)
    return
  }
  const opposed=panel.querySelector('[name=opposed]'),armor=panel.querySelector('[name=armor]')
  const op=target.dataset.value,body=field('targetBody'),disabled=field('disabled')
  if([body,disabled,op==='roll'&&opposed,!change&&armor].some(el=>el&&!el.reportValidity()))return
  let p=martialPlan(d,style.name,id,{zone:field('zone')?.value,grapple:field('grapple')?.checked,
    first:field('first')?.checked,opposed:op==='roll'&&opposed?.value?opposed.valueAsNumber:undefined,
    sp:!change&&armor?.value?armor.valueAsNumber:undefined,repeat:field('repeat')?.checked,
    animal:field('animal')?.value,nextAnimal:field('nextAnimal')?.value,fbc:field('fbc')?.checked,
    disabled:disabled?.valueAsNumber,targetBody:body?.value?body.valueAsNumber:undefined})
  if(!p)return
  if(change){
    const box=panel.querySelector('.redMartialPreview')
    // У числового поля change может прийти между нажатием и отпусканием кнопки.
    // Сохраняем саму кнопку, чтобы одно касание сразу запустило бросок.
    const roll=target.type==='number'&&!p.blocked&&box.querySelector('[data-value=roll]')
    if(roll){
      roll.querySelector('span').textContent=rollLabel(p)
      roll.setAttribute('aria-label',rollLabel(p))
      box.querySelector('p').textContent='При успехе · '+effect(p)
    }else box.innerHTML=preview(p,d.penalty)
    return
  }
  if(p.blocked||!p.check)return
  if(op==='dirtyTrauma'&&id==='dirty')return dirtyTrauma(tools)
  if(op==='follow'||op==='followDamage'){
    if(!p.move.follow)return
    p=martialPlan(d,p.move.follow,'strike',{grapple:p.wrestling})
    p.follow=true
  }
  if((op==='damage'||op==='followDamage')&&p.attack)return rollDamage(p,tools,d.tarot)
  if(op==='roll'||op==='follow')return tools.rollRedCheck({title:p.name+' · '+p.move.title,base:p.base,attack:p.attack,
    onResult:(result,penalty,recovery)=>showCheck(p,result,penalty,recovery,tools.show)})
}
