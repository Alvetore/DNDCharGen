import {is14,incapacitated} from './dnd-14.js'
import {button,info} from './views.js'
import {sign} from './rules.js'

// Each Dash adds the full current speed. Count the Dash from Step of the
// Wind only when declared, since the monk may have chosen Disengage.
function dashLimit(h,d){
  const bonus=d.counts.rogue>=2||!!h.martial.step||h.focus?.id==='expeditious-retreat'||
    !!d.effects.rage&&d.selected.spirit==='Орёл'
  return 1+Number(!!d.effects.haste)+Number(bonus)+Number(d.counts.fighter>=2)
}
const owned=(h,d)=>is14(h)&&d.classic&&d.feats.some(f=>f.id==='athlete')&&
  Object.values(h.advances).some(a=>a.feat==='athlete')&&h.shape?.id===d.shape?.id

export function athlete14(h,d,{spent=0,dashes=0,rough=false}={}){
  if(!owned(h,d)||!Number.isSafeInteger(dashes)||dashes<0||dashes>dashLimit(h,d))return
  // Some forms only have a swim or fly speed, which the main sheet also
  // shows as its primary speed. Neither is a running start.
  const speed=d.shape?d.shape.movement.speed||0:d.speed
  const climb=Math.max(speed,d.shape?.movement.climb||0)
  const budget=speed*(1+dashes),climbBudget=climb*(1+dashes)
  if(!Number.isSafeInteger(spent)||spent<0||spent>climbBudget)return
  const prone=d.conditions.has('prone')
  const stand=prone?5:0
  const available=d.canAct&&!incapacitated(h)&&h.damage<d.hp&&climbBudget-spent>=stand
  const left=available?Math.max(0,budget-spent-stand):0
  const terrain=rough?2:1,run=5*terrain
  const champion=d.jobs.some(j=>j.sub?.id==='champion'&&j.levels>=7)
  const thief=d.jobs.some(j=>j.sub?.id==='thief'&&j.levels>=3)
  const extra=thief?d.mods[1]:0
  const multiplier=(d.effects.jump?3:1)*(h.martial.step?2:1)
  const distance=(base,bonus)=>{
    const standing=Math.max(0,Math.floor(base*multiplier/2))
    const running=Math.max(0,(base+bonus)*multiplier)
    return {standing,running,fromRest:Math.min(left,standing),afterRun:Math.min(Math.max(0,left-run),running)}
  }
  return {speed,prone,stand,budget,left,run,champion,thief,multiplier,
    canStand:prone&&available,climbing:available?Math.floor((climbBudget-spent-stand)/terrain):0,
    long:distance(d.scores[0],extra+(champion?d.mods[0]:0)),high:distance(3+d.mods[0],extra)}
}

// Luck and Tides of Chaos can refresh calculated stats after the roll.
// The landing result still belongs to the same hero until the menu reopens.
const pendingFall=new WeakSet()
const go=(op,label)=>button('feat14',label,'','small','athlete:'+op)
const feet=n=>n+' фт.'
function jumpRow(title,jump){
  const limit=(actual,max)=>actual===max?feet(actual):feet(actual)+' из '+max
  return info(title+' с места',limit(jump.fromRest,jump.standing))+
    info(title+' с разбега',limit(jump.afterRun,jump.running))
}

export function athleteMenu14(h,d,options={}){
  pendingFall.delete(h)
  const m=athlete14(h,d,options)
  if(!m||!d.canAct||!m.speed&&!m.climbing)return '<small>Сейчас движение недоступно. Для подъёма нужно 5 футов движения.</small>'
  const modifiers=[m.champion&&'Выдающийся атлет · в длину с разбега '+sign(d.mods[0]),
    m.thief&&'Форточник · с разбега '+sign(d.mods[1]),d.effects.jump&&'Прыжок ×3',h.martial.step&&'Поступь ветра ×2'].filter(Boolean)
  const {spent=0,dashes=0,rough=false}=options
  const dashChoices=Array.from({length:dashLimit(h,d)+1},(_,n)=>'<option'+(dashes===n?' selected':'')+'>'+n+'</option>').join('')
  return `<form class="stack featMenu14">
    ${info('Запас движения',feet(m.budget))}
    <label class="field">Уже потрачено в этот ход, фт.<input type="number" name="spent" step="1" min="0" inputmode="numeric" value="${spent}" required></label>
    <label class="field">Сколько Рывков уже совершено<span class="select"><select name="dashes">${dashChoices}</select></span></label>
    <label class="attune row"><input type="checkbox" name="rough"${rough?' checked':''}>Труднопроходимая местность при разбеге и лазании</label>
    <div role="alert"></div>${go('calculate','Пересчитать')}
    ${m.prone?m.canStand?go('stand','Встать · 5 фт. и снять состояние'):'<small>Для подъёма не хватает движения.</small>':'<small>Подъём с земли стоит 5 футов движения.</small>'}
    ${info(m.prone?'Остаток после подъёма':'Остаток движения',feet(m.left))}
    ${info('Лазание',feet(m.climbing))}
    <small>Лазание не требует дополнительного движения. Каждый фут прыжка расходует фут движения. Для разбега нужно пройти 5 футов прямо перед прыжком · затраты ${feet(m.run)}</small>
    ${modifiers.length?'<small>'+modifiers.join(' · ')+'</small>':''}
    ${jumpRow('В длину',m.long)}${jumpRow('В высоту',m.high)}
    ${!m.prone&&m.left?'<details><summary>Проверки движения</summary><div class="stack">'+
      '<small>По решению мастера · скользкая поверхность или мало зацепок. Сложность определяет мастер.</small>'+go('climb','Лазание · Атлетика')+
      '<small>Прыжок в длину через препятствие высотой до четверти дистанции прыжка.</small>'+go('obstacle','Перепрыгнуть · Атлетика, Сл 10')+
      '<small>Приземление на труднопроходимую местность после прыжка в длину.</small>'+go('land','Приземлиться · Акробатика, Сл 10')+'</div></details>':''}
  </form>`
}

export function athleteAction14(h,d,op,target,tools){
  if(!owned(h,d)||!d.canAct||incapacitated(h)||h.damage>=d.hp)return
  if(op==='fall'){
    if(!pendingFall.delete(h)||h.conditions.includes('prone')||d.immuneConditions.has('prone'))return
    h.conditions.push('prone')
    return tools.done('Вы упали ничком')
  }
  const form=target.form,fields=form?.elements
  if(!fields)return
  const options={spent:fields.spent?.valueAsNumber,dashes:Number(fields.dashes?.value),rough:!!fields.rough?.checked}
  const m=athlete14(h,d,options)
  const error=text=>{form.querySelector('[role=alert]').textContent=text}
  if(!m||options.spent==null)return error('Проверьте число Рывков и расход движения в целых футах в пределах запаса.')
  if(op==='calculate')return tools.show('Атлетичный',athleteMenu14(h,d,options))
  if(['climb','obstacle','land'].includes(op)){
    if(m.prone||!m.left)return error('Сначала встаньте и проверьте остаток движения.')
    pendingFall.delete(h)
    const land=op==='land',key=land?'Акробатика':'Атлетика'
    const test={kind:'skill',key}
    if(op!=='climb')test.after14=check=>{
      if(!land)return info('Сл 10',check.total>=10?'Препятствие преодолено':'Вы задели препятствие')
      if(check.total>=10||d.immuneConditions.has('prone'))return info('Сл 10','Вы остались на ногах')
      pendingFall.add(h)
      return info('Сл 10','Вы упали ничком')+go('fall','Отметить падение на листе')
    }
    return tools.rollTest('Атлетичный · '+key,test,d,op==='climb'?'Сложность определяет мастер.':land?'Приземление':'Прыжок через препятствие')
  }
  if(op!=='stand')return
  if(!m.canStand||!h.conditions.includes('prone'))return error('Для подъёма нужно хотя бы 5 футов движения.')
  h.conditions=h.conditions.filter(key=>key!=='prone')
  tools.done('Вы встали · потрачено 5 фт. · осталось '+feet(m.left))
}
