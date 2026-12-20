import {button,icon} from './views.js'
import {calculateRed} from './red.js'
import {askRedCheck,checkFormula,redCheck,spendLuck} from './red-check.js'
import {changePurchase} from './red-gear.js'
import {streetDrugs,takeDose,finishDose,treatAddiction,dependency,activeDrug,duration,doseCount,loadInjector,injectorTriggers,loadMulti,applyMulti} from './red-street.js'
import {protectedFrom,doseDice,tickSolo,settleSolo} from './red-solo-street.js'
import {drugs} from './red-abilities.js'
import {useMedicine} from './red-workshop.js'
import {clinicMenu,clinicNights} from './red-therapy-views.js'
import {therapies} from './red-therapy.js'

const btn=(value,title,symbol='',disabled=false)=>button('redStreet',title,symbol,'small',value,disabled?'disabled':'')
const controls=(...buttons)=>`<div class="redStreetActions">${buttons.join('')}</div>`
function injectorPanel(h,id,canLoad,print){
  if(!h.kit.autoInjector)return ''
  const rows=h.street.injectors.map((row,i)=>{
    if(row.id!==id)return ''
    return `<div class="redLoadedDose"><b>АвтоИнъектор ${i+1} · ${injectorTriggers[row.trigger]}</b>
      ${print?'':controls(btn('inject:'+id+':'+i,'Ввести дозу','check'),btn('eject:'+id+':'+i,'Выгрузить','minus'))}</div>`
  }).join('')
  if(print||!canLoad||h.street.injectors.length>=h.kit.autoInjector)return rows
  const triggers=(h.kit.monitor||h.kit.neuroport)?`<label class="select"><select data-red-trigger aria-label="Условие срабатывания">
    ${Object.entries(injectorTriggers).map(([key,title])=>`<option value="${key}">${title}</option>`).join('')}
    </select>${icon('chevron-down',15)}</label>`:''
  return rows+`<details><summary>Зарядить АвтоИнъектор ${icon('chevron-down',15)}</summary>
    <small>Загрузка занимает действие. ${(h.kit.monitor||h.kit.neuroport)?'При наступлении выбранного условия нажмите «Ввести дозу».':'Для автоматического срабатывания нужен Биомонитор.'}</small>
    ${controls(triggers,btn('load:'+id,'Зарядить','plus'))}</details>`
}
const substance=id=>streetDrugs.find(row=>row.id===id)
const primaryChecks=(h,unit)=>Object.keys(unit).map(substance).filter(item=>item?.primaryDC&&!protectedFrom(h,item.id)&&
  !(item.id==='terror'&&(unit.berserker||unit.primeTime)))
const portField='<label class="redDeflect"><input type="checkbox" data-red-port>Введение через порт биосистемы</label>'
function multiPanel(h,d,key,print){
  const unit=h.street.multi[key]||{},loaded=Object.keys(unit)
  const caption=id=>substance(id)?.name||drugs[id]
  const available=[...streetDrugs.filter(row=>doseCount(h.street,h.kit,row.id)>0).map(row=>row.id),
    ...(d.ranks.medtech?Object.keys(h.workshop.stock):[])].filter(id=>unit[id]?unit[id]<4:loaded.length<4)
  const checks=primaryChecks(h,unit)
  const luck=checks.length>1&&d.luck?`<details><summary>Удача перед проверками · осталось ${d.luck} ${icon('chevron-down',15)}</summary>
    ${checks.map(item=>`<label class="redMultiDose">${item.name} · СЛ${item.primaryDC}
      <select data-red-multi-luck="${item.id}">${Array.from({length:d.luck+1},(_,n)=>`<option value="${n}">+${n} УДЧ</option>`).join('')}</select>
    </label>`).join('')}</details>`:''
  return `<div class="redStreetCard redMulti">
    <strong>Мультигипо №${key} · отсеков ${loaded.length} / 4</strong>
    ${loaded.map(id=>`<div class="redMultiDose"><span>${caption(id)} · ${unit[id]} / 4</span>
      ${print?'':btn('unpack:'+key+':'+id,'Выгрузить','minus')}</div>`).join('')}
    ${print?'':`<small>Зарядка за действие. При применении цель получает по одной дозе каждого препарата. Нужно согласие цели, если она в сознании.</small>
      ${available.length?controls(`<label class="select"><select data-red-multi aria-label="Препарат для Мультигипо">
        ${available.map(id=>`<option value="${id}">${caption(id)}</option>`).join('')}</select>${icon('chevron-down',15)}</label>`,
        btn('pack:'+key,'Загрузить дозу','plus')):loaded.length?'':'<small>Для загрузки купите дозы или добавьте их в запас Медтеха.</small>'}
      ${loaded.length?(luck+(h.fbc?portField:'')+controls(btn('multiSelf:'+key,'Себе','heart-pulse'),btn('multiOther:'+key,'Другой цели','check'))):''}`}
  </div>`
}
function card(h,item,print){
  const {id,name,dc,primary,secondary}=item
  const {doses,addicted,risk,temp,primeTemp,whiteTemp,rounds,failed,pending,fear}=h.street
  const n=doseCount(h.street,h.kit,id),active=doses[id],dependent=addicted.includes(id),relapse=risk.includes(dependency(id))
  const injector=injectorPanel(h,id,n,print)
  if(!n&&!injector&&!active&&!dependent&&!pending[id]&&!(relapse&&id===dependency(id)))return ''
  const facts=[name+' · в запасе '+n]
  if(active)facts.push(item.instant?'Проверьте побочный эффект':item.rounds?'Осталось раундов · '+rounds[id]:'Эффект на '+duration(item,active))
  if(active&&item.primaryDC)facts.push(failed[id]?'Сопротивление не удалось':'Основной эффект предотвращён')
  if(id==='terror'&&fear)facts.push('Выбрана пугающая цель')
  const actions=[]
  if(n&&!(item.instant&&active))actions.push(btn('take:'+id,active?'Ещё доза · +'+duration(item):'Принять дозу',doseDice(h,item)||item.primaryDC?'dices':'plus'))
  if(rounds[id]){
    actions.push(btn('tick:'+id,'Конец хода','clock'))
    if(id==='mindFire'&&rounds[id]>1)actions.push(btn('all:'+id,'Учесть оставшиеся ходы','clock'))
  }
  if(id==='terror'&&failed.terror)actions.push(btn('fear:'+id,fear?'Снять штраф цели':'Пугающая цель · −2','target'))
  if(pending[id])actions.push(btn('settle:'+id,id==='mortal'?'Спасбросок от смерти':'Определить ПЧ','dices'))
  if(active)actions.push(btn('end:'+id,relapse?'Завершить · срыв':'Завершить · СЛ'+dc,relapse?'':'dices'))
  if(relapse&&id===dependency(id))actions.push(btn('year:'+id,'Прошёл год после терапии','check'))
  const primaryText=id==='blueGlass'&&dependent?'Защищает от вспышек.':primary
  const describe=active||(!print&&(n||injector))||(id==='smash'&&dependent)
  return `<div class="redStreetCard">
    <strong>${facts.join(' · ')}</strong>
    ${id==='piranhaSmash'?'<small>Общая зависимость со Смэшем. Бонусы двух вариантов не складываются.</small>':''}
    ${describe?`<p>${active?'Сейчас':'При приёме'} · ${primaryText}</p>`:''}
    ${item.acute&&describe?`<small>Без зависимости. Побочный эффект СЛ${dc} · ${secondary}</small>`:''}
    ${pending[id]?`<p class="redAlert">Побочный эффект · осталось бросков ${pending[id]}.</p>`:''}
    ${dependent?`<p>Зависимость · ${secondary}</p>`:''}
    ${id==='blackLace'&&temp?`<p>Временная ПЧ ${temp} · при провале останется.</p>`:''}
    ${id==='whiteLace'&&whiteTemp?`<p>Временная ПЧ ${whiteTemp} · при провале останется. Зависимость общая с Чёрным кружевом.</p>`:''}
    ${id==='primeTime'&&active?`<p>Временная ПЧ ${primeTemp} · вернётся в конце эффекта.</p>`:''}
    ${item.loss&&describe?`<small>При провале дополнительно −${item.loss} ЧЕЛ.</small>`:''}
    ${relapse?'<p class="redAlert">Год после терапии · автоматический провал проверки побочного эффекта.</p>':''}
    ${!print&&(n||injector)&&h.fbc?.model?portField:''}
    ${!print&&actions.length?controls(...actions):''}
    ${injector}
    ${!print&&dependent&&!activeDrug(doses,id)?`<details><summary>Терапия зависимости ${icon('chevron-down',15)}</summary>
      <p>Если лечит другой медтех, ему нужны материалы за 500 eb и Медицинские технологии СЛ15. Отметьте успешную терапию. В течение года повторная проверка приведёт к срыву.</p>
      ${clinicMenu(h,id)}
      ${controls(btn('treated:'+id,'Уже оплачено','check'))}
    </details>`:''}
  </div>`
}
function lastingLoss(loss,print){
  if(!loss)return ''
  return `<div class="redStreetCard"><strong>Потеря ЧЕЛ от препаратов · ${loss}</strong>
    ${!print?`<details><summary>Восстановление ЧЕЛ ${icon('chevron-down',15)}</summary>
      <p>Пройти терапию можно в разделе «Ещё» → «Терапия и человечность». Если лечились отдельно, укажите, сколько ЧЕЛ уже вернули от этой потери.</p>
      ${controls(`<input type="number" min="1" max="${loss}" inputmode="numeric" placeholder="ЧЕЛ" aria-label="Восстановлено ЧЕЛ">`,btn('recover','Восстановить','plus'))}
    </details>`:''}
  </div>`
}
export function streetView(h,d,print=false){
  const body=Array.from({length:h.kit.multiHypo||0},(_,i)=>multiPanel(h,d,i+1,print)).join('')+
    streetDrugs.map(item=>card(h,item,print)).join('')+lastingLoss(h.street.loss,print)
  if(print&&!body)return ''
  return `<div class="redStreet"><h4>Уличные наркотики и зависимости</h4>${body}
    ${!print?`<div class="redStreetActions">
      <label class="select"><select data-red-street aria-label="Уличный наркотик">${streetDrugs.map(item=>
        `<option value="${item.id}">${item.name} · ${item.price} eb</option>`).join('')}</select>${icon('chevron-down',15)}</label>
      ${btn('buy','Купить дозу','plus')}</div>
      <details><summary>Записать прежнюю зависимость ${icon('chevron-down',15)}</summary>
        <p>Выберите вещество выше и перенесите зависимость из заметок. Покупки и приём не требуются.</p>
        ${controls(btn('record','Отметить зависимость','check'))}
      </details>
      ${body?'<small>По истечении всего срока нажмите «Завершить». Бросок Сопротивления пыткам/наркотикам учитывает штрафы за ранения и недосып.</small>':''}`:''}
    </div>`
}
const resistance='Сопротивление пыткам/наркотикам'
function settle(h,item,{askDice,done},after){
  if(!h.street.pending[item.id])return
  const d=calculateRed(h),save=item.id==='mortal'
  const title=item.name+(save?' · спасбросок от смерти':' · потеря человечности')
  askDice(title,[{count:1,sides:save?10:6,bonus:save?d.trauma.death:0}],roll=>{
    const message=settleSolo(h,d,item.id,roll(save?10:6))
    done(item.name+' · '+message)
    if(after)after(message)
  })
}
function end(h,item,tools){
  const {askDice,done,show}=tools
  const {id,name,dc}=item
  if(!h.street.doses[id])return
  if(h.street.risk.includes(dependency(id))){
    finishDose(h,id)
    return done(name+' · срыв в течение года после терапии.')
  }
  // Бросок после снятия эффекта. Отмена диалога не должна менять лист.
  const future={...h,street:structuredClone(h.street)}
  finishDose(future,id,dc+1)
  const {bases,penalty}=calculateRed(future)
  const base=bases[resistance]
  const title=name+' · побочный эффект'
  askRedCheck(askDice,{title,base,penalty},result=>{
    const {total}=result
    const temp=id==='primeTime'?h.street.primeTemp:id==='whiteLace'?h.street.whiteTemp:id==='blackLace'?h.street.temp:0
    const pending=h.street.pending[id]||0
    const failed=finishDose(h,id,total)
    done()
    const report=message=>show(title,`<div class="diceResult row" role="status"><b>${total}</b><div>${checkFormula(base,penalty,result)}</div></div>
      <p>СЛ${dc} · ${item.acute?(failed?'Провал. '+message:'Успех. Побочного эффекта нет.'):
        failed?'Провал. Зависимость от вещества. '+item.secondary:h.street.addicted.includes(dependency(id))?'Успех. Прежняя зависимость сохраняется.':'Успех. Зависимости нет.'}</p>
      ${temp?`<p>${failed&&id!=='primeTime'?'ПЧ сохраняется':'ЧЕЛ восстановлена'} · ${temp}</p>`:''}
      ${failed&&item.loss?`<p>Дополнительно −${item.loss} ЧЕЛ.</p>`:''}`)
    if(h.street.pending[id]>pending)return settle(h,item,tools,report)
    report(id==='terror'&&h.street.doses.terror?'Страх продлён на 24 ч.':'Условия побочного эффекта не выполнены.')
  })
}
function primary(d,item,askDice,done){
  const title=item.name+' · основной эффект · СЛ'+item.primaryDC
  askRedCheck(askDice,{title,base:d.bases[resistance],penalty:d.penalty},done)
}
function multiAction(h,d,el,tools,op,key,id){
  const {done,askDice}=tools,unit=h.street.multi[key]
  if(op==='pack')return done(loadMulti(h,key,el.closest('.redMulti').querySelector('[data-red-multi]').value,1))
  if(!unit)return
  if(op==='unpack')return done(loadMulti(h,key,id,-unit[id]))
  if(op==='multiOther')return done(applyMulti(h,d,key)||'Дозы списаны. Отметьте эффекты на листе цели.')
  const port=h.fbc&&el.closest('.redMulti').querySelector('[data-red-port]')?.checked
  if(h.fbc&&!port)return done('Для ПКТ подтвердите введение через порт биосистемы.')
  const list=Object.keys(unit).map(substance).filter(Boolean)
  const lossDice=list.filter(item=>doseDice(h,item)),checks=primaryChecks(h,unit)
  const rolls=Object.fromEntries(list.map(item=>[item.id,{loss:doseDice(h,item),total:0}]))
  const error=applyMulti({...h},d,key,rolls,port,useMedicine)
  if(error)return done(error)
  const luck=checks.map(item=>checks.length>1?Number(el.closest('.redMulti').querySelector('[data-red-multi-luck="'+item.id+'"]')?.value||0):0)
  const points=luck.reduce((sum,n)=>sum+n,0)
  if(points>d.luck||luck.some(n=>!Number.isInteger(n)||n<0))return done('Проверьте распределение УДЧ. Осталось '+d.luck+'.')
  const apply=()=>{
    const error=applyMulti(h,d,key,rolls,port,useMedicine)
    if(!error&&points)spendLuck(h,points)
    done(error||'Мультигипо · использовано по одной дозе каждого препарата.')
    if(!error&&unit.antiBrain)end(h,substance('antiBrain'),tools)
  }
  const resist=()=>{
    if(!checks.length)return apply()
    if(checks.length===1)return primary(d,checks[0],askDice,result=>{
      rolls[checks[0].id]=result
      apply()
    })
    const base=d.bases[resistance],penalty=d.penalty
    const groups=checks.map((item,i)=>({label:item.name+' · СЛ'+item.primaryDC,count:1,sides:10,bonus:base-penalty+luck[i]}))
    askDice('Мультигипо · сопротивление',groups,(next,manual)=>{
      const faces=checks.map(()=>next(10))
      const complete=extra=>{
        checks.forEach(({id},i)=>{rolls[id]=redCheck(base+luck[i],penalty,faces[i],extra)})
        apply()
      }
      const extra=groups.filter((_,i)=>faces[i]===1||faces[i]===10)
      if(manual&&extra.length)return askDice('Дополнительные к10',extra.map(({label})=>({label,count:1,sides:10})),complete)
      complete(next)
    })
  }
  if(!lossDice.length)return resist()
  askDice('Мультигипо · потеря человечности',lossDice.map(item=>({count:item.dice,sides:6,label:item.name})),roll=>{
    for(const {id,dice} of lossDice)rolls[id]={loss:Array.from({length:dice},()=>roll(6)).reduce((a,b)=>a+b,0)}
    resist()
  })
}
export function changeStreet(h,d,el,tools){
  const [op,key,index]=el.dataset.value.split(':')
  if(['pack','unpack','multiSelf','multiOther'].includes(op))return multiAction(h,d,el,tools,op,+key,index)
  if(op==='recover'){
    const amount=el.closest('.redStreetCard').querySelector('input').valueAsNumber
    if(!Number.isInteger(amount)||amount<1||amount>h.street.loss)
      return tools.done('Укажите восстановление от 1 до '+h.street.loss+'.')
    h.street.loss-=amount
    return tools.done('ЧЕЛ +'+amount)
  }
  const id=key||el.closest('.redStreet').querySelector('[data-red-street]').value
  const item=substance(id)
  if(!item)return
  const {name}=item,{done,askDice}=tools,state=h.street
  switch(op){
    case 'buy':return done(changePurchase(h,id,1)||name+' · куплена доза.')
    case 'load':{
      const trigger=el.closest('.redStreetCard').querySelector('[data-red-trigger]')?.value||'manual'
      return done(loadInjector(h,id,trigger)||name+' · АвтоИнъектор заряжен.')
    }
    case 'eject':
      if(state.injectors[index]?.id!==id)return
      state.injectors.splice(+index,1)
      return done(name+' · доза возвращена в запас.')
    case 'inject':
    case 'take':{
      const injector=op==='inject'?+index:undefined
      if(op==='inject'&&state.injectors[injector]?.id!==id)return
      if(op==='take'&&!doseCount(state,h.kit,id))return done('Доз в запасе нет.')
      const port=h.fbc?.model&&el.closest('.redStreetCard')?.querySelector('[data-red-port]')?.checked
      if(h.fbc?.model&&!port)return done('Для ПКТ подтвердите введение через порт биосистемы.')
      if(protectedFrom(h,id))return done(takeDose(h,id,0,{port,injector})||name+' · защита от эффекта.')
      if(item.primaryDC)return primary(d,item,askDice,result=>{
        const error=takeDose(h,id,0,{port,injector,total:result.total})
        done(error||name+' · '+result.total+' против СЛ'+item.primaryDC+' · '+(result.total>item.primaryDC?'успех':'провал'))
      })
      const dice=doseDice(h,item)
      if(dice)return askDice(name+' · потеря человечности',[{count:dice,sides:6}],roll=>{
        const loss=Array.from({length:dice},()=>roll(6)).reduce((sum,n)=>sum+n,0)
        const before=state.temp+state.primeTemp+state.whiteTemp+state.loss
        const error=takeDose(h,id,loss,{port,humanity:d.humanity,injector})
        done(error||name+' · ПЧ '+(state.temp+state.primeTemp+state.whiteTemp+state.loss-before))
        if(!error&&item.instant)end(h,item,tools)
      })
      return done(takeDose(h,id,0,{port,injector})||name+' · использована доза.')
    }
    case 'end':return end(h,item,tools)
    case 'settle':return settle(h,item,tools)
    case 'tick':
    case 'all':{
      const error=tickSolo(h,d,id,op==='tick'?1:state.rounds[id])
      done(error)
      if(!error&&!state.rounds[id])end(h,item,tools)
      return
    }
    case 'fear':
      if(id==='terror'&&state.failed.terror){
        state.fear=!state.fear
        done(state.fear?'Штраф действует против выбранной цели.':'Штраф цели снят.')
      }
      return
    case 'record':
      if(item.acute)return done(name+' не вызывает зависимости.')
      if(state.addicted.includes(dependency(id))||state.risk.includes(dependency(id)))return done('Зависимость или терапия уже отмечена.')
      state.addicted.push(dependency(id))
      return done(name+' · зависимость отмечена.')
    case 'clinic':
    case 'treated':{
      const paid=op==='treated',nights=paid?0:clinicNights(el,h)
      if(!Number.isFinite(nights))return
      if(!paid&&h.money<therapies.addiction.price+nights*100)return done('Недостаточно денег на терапию.')
      const error=treatAddiction(h,id,paid)
      if(!error)h.money-=nights*100
      return done(error||name+' · терапия завершена.')
    }
    case 'year':
      if(!state.risk.includes(id))return
      state.risk=state.risk.filter(key=>key!==id)
      return done(name+' · проверка снова доступна.')
  }
}
