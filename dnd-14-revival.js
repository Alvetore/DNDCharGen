import {button,esc,info} from './views.js'
import {castOutcome14} from './dnd-14-metamagic.js'
import {enchantmentName14} from './dnd-14-enchantment.js'
import {spells14} from './dnd-14-spells.js'

const spare='spare-the-dying',repose='gentle-repose',revive='revivify',raise='raise-dead'
const resurrect='resurrection',trueReturn='true-resurrection'
const day=86400,year=365*day
const limits=new Map([[revive,60],[raise,10*day],[resurrect,100*year],[trueReturn,200*year]])
export const revivalSpells14=new Set([spare,repose,...limits.keys()])
const deadlines=spells14.filter(s=>limits.has(s.id))
const current=new WeakMap()

const units=[[1,'Секунды'],[6,'Раунды'],[60,'Минуты'],[3600,'Часы'],[day,'Сутки'],[year,'Годы']]
const number=(key,label,value='')=>'<label class="field">'+label+
  '<input type="number" step="1" min="0" inputmode="numeric" name="'+key+'" value="'+value+'" required></label>'
const check=(key,label)=>'<label class="attune row"><input type="checkbox" name="'+key+'">'+label+'</label>'
const select=(key,label,options,choice)=>'<label class="field">'+label+'<select name="'+key+'">'+
  options.map(([key,text])=>'<option value="'+key+'"'+(key===choice?' selected':'')+'>'+text+'</option>').join('')+'</select></label>'
const interval=(key,label,unit)=>number(key,label,key==='held'?0:'')+select(key+'Unit','Единица · '+label,units,unit)
const kind=[['living','Живое существо'],['undead','Нежить'],['construct','Конструкт'],['dead','Мёртвое существо']]
const body=[['present','Тело сохранилось'],['vital','Нет жизненно важной части тела'],['gone','Останков нет']]
const replace=[['present','Тело или останки сохранились'],['named','Тела нет, произношу имя цели'],['gone','Тела нет, имя не произнесено']]

function fields(id){
  if(id===spare)return select('kind','Цель',kind)+number('hp','Текущие хиты без временных',0)+
    '<small>Для стабильной цели без лечения определите время до восстановления одного хита · 1к4 ч.</small>'
  const full=id===resurrect||id===trueReturn
  const time=interval('elapsed','Со смерти',full?year:id===raise?day:6)+
    interval('held','Из них под «Нетленными останками»',day)+
    '<small>Считайте к моменту окончания сотворения, включая время ритуала. Пересечения сроков защиты учитывайте один раз. Год принят за 365 суток.</small>'
  if(id===repose)return time+check('remains','Есть тело или останки. Монеты останутся на глазах на весь срок.')
  return time+select('body','Состояние тела',id===trueReturn?replace:body)+
    (id===raise?'':check('age','Причина смерти · старость'))+
    (id===revive?'':check('undead','Цель была нежитью')+check('soul','Душа свободна и согласна вернуться'))+
    (full?number('maxHp','Максимум хитов цели'):'')+
    (id===raise||id===resurrect?number('rests','Для прогноза штрафа · долгих отдыхов цели после возвращения',0):'')
}

function journal(ctx){
  const {cast,rows,limit}=ctx,id=cast.spell.id
  const action=id===spare?'Проверить стабилизацию':id===repose?'Рассчитать сроки':'Проверить возвращение'
  const form=rows.length<limit?'<form class="stack">'+
    '<label class="field">Имя или номер цели<input name="victim" maxlength="60" required></label>'+fields(id)+
    '<div role="alert"></div>'+button('revival14',action,'','small','resolve')+'</form>':''
  return (limit>1?'<b>Проверено целей · '+rows.length+' / '+limit+'</b>':'')+
    rows.map(r=>'<div class="stack" role="status"><b>'+esc(r.name)+'</b>'+r.result+'</div>').join('')+form+
    '<small>Проверьте дистанцию и компоненты за столом. Перенесите результат на листы до закрытия окна.</small>'
}

function seconds(f,key){
  const count=f[key]?.valueAsNumber
  const unit=units.find(([n])=>String(n)===f[key+'Unit']?.value)?.[0]
  if(Number.isSafeInteger(count)&&count>=0&&Number.isSafeInteger(count*unit))return count*unit
}
function duration(n){
  const parts=[]
  for(const [unit,name] of [[year,'г.'],[day,'сут.'],[3600,'ч'],[60,'мин'],[1,'с']]){
    if(n>=unit)parts.push(Math.floor(n/unit)+' '+name)
    n%=unit
  }
  return parts.join(' ')||'0 с'
}

// PHB 2014, ch. 11. Repose pauses a deadline, never restores one already missed.
function returnResult(id,f,fail){
  const elapsed=seconds(f,'elapsed'),held=seconds(f,'held')
  if(elapsed===undefined||held===undefined||held>elapsed)
    return fail('Укажите целые интервалы от нуля. Срок защиты не может превышать время со смерти.')
  const age=elapsed-held
  let html=info('Срок без времени под защитой',duration(age))
  if(id===repose){
    if(!f.remains?.checked)return fail('Подтвердите наличие останков и условия защиты.')
    return html+'<small>Останки защищены от разложения и превращения в нежить на 10 суток. До окончания сроков с учётом новой защиты осталось</small>'+
      deadlines.map(s=>{
        const remaining=limits.get(s.id)-age
        return info(s.name,remaining<0?'Срок уже истёк':duration(10*day+remaining))
      }).join('')
  }
  const state=f.body?.value
  if(!(id===trueReturn?replace:body).some(([v])=>v===state))return fail('Укажите состояние тела.')
  const denied=reason=>html+info('Возвращение невозможно',reason)
  if(age>limits.get(id))return denied('Срок истёк · предел '+duration(limits.get(id)))
  if(id!==raise&&f.age?.checked)return denied('Смерть от старости')
  if(state==='gone')return denied(id===trueReturn?'Для нового тела произнесите имя цели':'Нет тела или останков')
  if(id===raise&&state==='vital')return denied('Отсутствует жизненно важная часть тела')
  if(id!==revive){
    if(!f.soul?.checked)return denied('Нужна свободная душа, согласная вернуться')
    if(id!==trueReturn&&f.undead?.checked)return denied('Цель была нежитью')
  }
  const hp=id===raise||id===revive?1:f.maxHp?.valueAsNumber
  if(!Number.isSafeInteger(hp)||hp<1)return fail('Укажите целый положительный максимум хитов.')
  html+=info('Хиты после возвращения',hp)
  if(id===revive)return html+'<small>Утраченные части тела не восстанавливаются.'+
    (state==='vital'?' Возможность выжить решите с мастером.':'')+'</small>'
  if(id===trueReturn)return html+
    '<small>Восстановлены органы и конечности. Сняты яды, болезни и проклятия, действовавшие при смерти.'+
    (f.undead?.checked?' Цель вернулась в прежний облик до превращения в нежить.':'')+
    (state==='named'?' Новое тело появляется в свободном месте в пределах 10 фт. от вас.':'')+'</small>'
  const rests=f.rests?.valueAsNumber
  if(!Number.isSafeInteger(rests)||rests<0)return fail('Укажите целое число долгих отдыхов от нуля.')
  html+='<small>Смертельные раны закрыты, яды и обычные болезни сняты. Магические болезни и проклятия сохраняются. '+
    (id===raise?'Утраченные части тела не восстанавливаются.':'Утраченные части тела восстановлены.')+'</small>'+
    info('Атаки, проверки и спасброски цели','−4 сразу, на 1 меньше за каждый долгий отдых')+
    info('После долгих отдыхов · '+rests,rests>=4?'Штраф снят':'Штраф −'+(4-rests))
  // The casting drawback uses elapsed time. Only the eligibility deadline is paused.
  if(id===resurrect&&elapsed>=year)html+=info('Заклинатель · со смерти прошёл год или больше',
    'До конца долгого отдыха нельзя накладывать заклинания. Атаки, проверки и спасброски с помехой.')
  return html
}

export function revivalMenu14(h,d,src,s,level){
  if(h.system!=='dnd5e14'||!d.classic||!revivalSpells14.has(s.id))return ''
  const cast=castOutcome14(h,src.id,s,level)
  if(!cast||!src.spells.some(r=>r.spell===s))return ''
  if(current.get(h)?.cast!==cast)current.set(h,{cast,limit:cast.meta==='twinned'?2:1,rows:[]})
  return '<div class="stack control14" data-revival14>'+journal(current.get(h))+'</div>'
}

export function revivalAction14(h,d,key,target,tools){
  const ctx=current.get(h),f=target?.form?.elements
  if(!ctx||!f||!d.classic||key!=='resolve')return
  const {cast,rows,limit}=ctx,{spell,sourceId,level}=cast,index=rows.length
  const active=()=>h.system==='dnd5e14'&&target.isConnected!==false&&!target.disabled&&
    current.get(h)===ctx&&rows.length===index&&index<limit&&castOutcome14(h,sourceId,spell,level)===cast
  if(!active())return
  const fail=text=>{target.form.querySelector('[role=alert]').textContent=text}
  const name=enchantmentName14(f.victim?.value)
  if(!name)return fail('Укажите имя или номер цели до 60 знаков.')
  if(rows.some(r=>r.name.toLowerCase()===name.toLowerCase()))return fail('Эта цель уже проверена.')
  const record=result=>{
    if(!result||!active())return
    rows.push({name,result})
    const host=target.closest?.('[data-revival14]')
    if(!host)return tools.show(spell.name,journal(ctx))
    host.innerHTML=journal(ctx)
    host.querySelectorAll('[role=status]')[index]?.scrollIntoView?.({block:'nearest'})
  }
  if(spell.id!==spare)return record(returnResult(spell.id,f,fail))
  const hp=f.hp?.valueAsNumber,type=f.kind?.value
  if(!Number.isSafeInteger(hp)||hp<0||!kind.some(([v])=>v===type))return fail('Проверьте тип цели и целое число хитов от нуля.')
  if(type!=='living'||hp!==0)return record(info('Заговор не действует','Нужно живое существо с 0 хитов, кроме нежити и конструктов.'))
  // PHB 2014, ch. 9. A stable creature recovers 1 HP after 1d4 hours without help.
  return tools.askDice(spell.name+' · '+name,[{label:'До восстановления 1 хита · часы',count:1,sides:4,bonus:0}],next=>{
    if(!active())return
    const hours=next(4)
    if(!Number.isInteger(hours)||hours<1||hours>4)return
    return record(info('Цель стабильна','0 хитов. Обнулите успехи и провалы спасбросков от смерти.')+
      info('Без лечения и нового урона','1 хит через '+hours+' ч'))
  })
}
