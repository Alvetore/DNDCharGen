import {soloDrugs,soloEffects,doseDice,protectedFrom,startSolo,endSolo,soloDefaults,readSolo} from './red-solo-street.js'
import {drugs} from './red-abilities.js'

// Стр. 227–230, 363–364. СЛ Смэша берём из обоих полных описаний.
// Часы отсчитывает рефери. Дополнительные дозы продлевают один эффект.
const smashSkills=['Танец','Акробатика','Общение','Проницательность','Убеждение','Актёрское мастерство']
const smash={price:10,hours:4,primary:'+2 к навыкам «'+smashSkills.join('», «')+'».',secondary:'Апатия и тяга. −2 к тем же шести навыкам.'}
// В «Досье» у Смэша Пираний другая СЛ, но зависимость общая со Смэшем.
export const dependency=id=>id==='piranhaSmash'?'smash':id==='whiteLace'?'blackLace':id
export const activeDrug=(doses,id)=>Object.keys(doses).some(key=>dependency(key)===dependency(id))
export const duration=(item,n=1)=>item.instant?'Сразу':item.rounds?item.rounds*n+' раунд.':item.minutes?item.minutes*n+' мин':item.hours*n+' ч'
export const streetDrugs=[
  {id:'boost',name:'Буст',price:50,hours:24,dc:17,
    primary:'ИНТ +2, даже выше 8.',secondary:'ИНТ −2.'},
  {id:'blueGlass',name:'Голубое стекло',price:20,hours:4,dc:15,
    primary:'Во время вспышки нельзя действовать. Момент определяет рефери.',
    secondary:'Возможны вспышки с потерей действий. Пока действует доза, вспышек нет.'},
  {id:'synthcoke',name:'Синтококс',price:20,hours:4,dc:15,
    primary:'РЕФ +1, даже выше 8. Возможна паранойя.',secondary:'Тяга. РЕФ −2 вне действия дозы.'},
  {id:'smash',name:'Смэш',dc:17,...smash},
  {id:'piranhaSmash',name:'Смэш Пираний',dc:9,sources:{danger:148},...smash},
  {id:'blackLace',name:'Чёрное кружево',price:50,hours:24,dc:17,dice:2,
    primary:'ПЧ 2к6. Снимает штраф тяжёлого ранения.',secondary:'ПЧ остаётся. РЕФ −2 вне действия дозы.'},
  // «Аптека Хорнета», Interface Kr45n1y v2.0, стр. 120–122.
  {id:'berserker',name:'Берсеркер',price:100,minutes:10,dc:17,sources:{interface:120},loss:2,
    primary:'Нет бонусного урона от критических травм. Штрафы тяжёлого и смертельного ранений вдвое меньше. За столом уменьшите вдвое штраф проигранной разборки. Крайняя агрессия.',
    secondary:'Штраф к спасброску от смерти +1.'},
  {id:'primeTime',name:'Прайм Тайм',price:50,hours:4,dc:17,sources:{interface:121},dice:4,loss:2,
    primary:'ПЧ 4к6 до конца эффекта, минимум 0 ЧЕЛ. КРУТ и ВОЛЯ +2 без повышения ПЗ. Эмоции подавлены.',
    secondary:'КРУТ −2 вне действия дозы.'},
  {id:'sixgun',name:'Шестистволка',price:100,hours:4,dc:17,sources:{interface:121},
    primary:'СКО и РЕФ −2, минимум 1. В сети скорость +2. Раз в ход можно обменять 1 ЧЕЛ на сетевое действие. Небезопасный выход считается безопасным, если его не вызвала программа.',
    secondary:'Скорость в сети −2 вне действия дозы.'},
  {id:'timeWarp',name:'Искажение Времени',price:100,minutes:1,dc:17,sources:{interface:122},
    primary:'Инициатива +3. При приёме в бою прибавьте 3 к уже выпавшей инициативе.',
    secondary:'Инициатива −2 вне действия дозы.'},
  ...soloDrugs
].map(item=>({...item,tip:duration(item)+(item.primaryDC?' · СЛ'+item.primaryDC:'')+' · '+item.primary+
  ' Побочный эффект СЛ'+item.dc+'. '+item.secondary+(item.acute?' Без зависимости.':'')}))

const known=id=>streetDrugs.some(item=>item.id===id)
export const injectorTriggers={manual:'По команде',initiative:'Инициатива',critical:'Критическая травма',
  light:'Лёгкое ранение',serious:'Тяжёлое ранение',mortal:'Смертельное ранение'}
export const doseCount=(street,kit,id)=>(kit[id]||0)-(street.spent[id]||0)-street.injectors.filter(row=>row.id===id).length-
  Object.values(street.multi||{}).reduce((sum,unit)=>sum+(unit[id]||0),0)
export function spendDoses(h,id,n){
  if(!known(id)||!Number.isInteger(n)||n<1)return 'Выберите препарат и количество доз.'
  if(doseCount(h.street,h.kit,id)<n)return 'В запасе недостаточно доз.'
  h.street.spent[id]=(h.street.spent[id]||0)+n
  return ''
}
export function validateInjector(street,kit){
  for(const [key,unit] of Object.entries(street?.multi||{})){
    if(+key>(kit.multiHypo||0))return 'Сначала разгрузите Мультигипо №'+key+'.'
    for(const id of Object.keys(unit))if(known(id)&&doseCount(street,kit,id)<0)return 'Доза уже в Мультигипо.'
  }
  if(!street?.injectors?.length)return ''
  if(street.injectors.length>(kit.autoInjector||0))return 'Сначала разгрузите АвтоИнъектор Bodyweight.'
  for(const {id,trigger} of street.injectors){
    if(trigger!=='manual'&&!kit.monitor&&!kit.neuroport)return 'Для автоматического срабатывания нужен Биомонитор.'
    if(doseCount(street,kit,id)<0)return 'Доза уже в АвтоИнъекторе Bodyweight.'
  }
  return ''
}
// Резерв уличных доз учитывается в doseCount. Дозы Медтеха на время
// загрузки переходят из запаса мастерской в отдельный отсек.
const pharma=id=>typeof id==='string'&&Object.hasOwn(drugs,id)
export function loadMulti(h,key,id,delta){
  if(!Number.isInteger(key)||key<1||key>(h.kit.multiHypo||0)||!known(id)&&!pharma(id)||
    !Number.isInteger(delta)||!delta)return 'Проверьте Мультигипо и препарат.'
  const multi=h.street.multi,unit=multi[key]||{},n=(unit[id]||0)+delta
  if(n<0||n>4||!unit[id]&&Object.keys(unit).length>=4)return 'В Мультигипо четыре отсека по четыре дозы.'
  if(pharma(id)){
    const stock=h.workshop.stock,left=(stock[id]||0)-delta
    if(left<0||left>999)return 'Проверьте запас Медтеха.'
    if(left)stock[id]=left
    else delete stock[id]
  }else if(doseCount(h.street,h.kit,id)<delta)return 'В запасе недостаточно доз.'
  if(n)unit[id]=n
  else delete unit[id]
  if(Object.keys(unit).length)multi[key]=unit
  else delete multi[key]
  return ''
}
export function applyMulti(h,d,key,rolls,port,useMedicine){
  const unit=h.street.multi[key]
  if(!Number.isInteger(key)||!unit)return 'Мультигипо пуст.'
  const draft={...h,street:structuredClone(h.street),workshop:structuredClone(h.workshop),trauma:structuredClone(h.trauma)}
  let humanity=d.humanity
  // Одновременный Берсеркер или Прайм Тайм сразу предотвращает страх.
  // Оцениваем Прайм Тайм последним, уже после прочих потерь ЧЕЛ.
  const ids=Object.keys(unit).sort((a,b)=>Number(a==='primeTime')-Number(b==='primeTime'))
  for(const id of ids){
    const loaded=draft.street.multi[key]
    if(!--loaded[id])delete loaded[id]
    if(!Object.keys(loaded).length)delete draft.street.multi[key]
    if(pharma(id)){
      if(!rolls)continue
      draft.workshop.stock[id]=(draft.workshop.stock[id]||0)+1
      const error=useMedicine?.(draft,d,id,port)??'Недоступный препарат.'
      if(error)return error
    }else{
      const {loss=0,total}=rolls?.[id]||{}
      const active=rolls&&!(id==='terror'&&(unit.berserker||unit.primeTime))
      const error=active?takeDose(draft,id,loss,{humanity,port,total}):spendDoses(draft,id,1)
      if(error)return error
      humanity-=loss
    }
  }
  for(const field of ['street','workshop','trauma','damage'])h[field]=draft[field]
  return ''
}
export function loadInjector(h,id,trigger){
  if(!known(id)||typeof trigger!=='string'||!Object.hasOwn(injectorTriggers,trigger))return 'Выберите дозу и условие срабатывания.'
  const injectors=[...h.street.injectors,{id,trigger}]
  const error=validateInjector({...h.street,injectors},h.kit)
  if(error)return error
  h.street.injectors=injectors
  return ''
}
export function readStreet(raw,h){
  const state={spent:{},doses:{},addicted:[],risk:[],injectors:[],temp:0,primeTemp:0,loss:0,...soloDefaults()}
  if(raw===undefined)return state
  const record=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  const invalid=()=>{throw Error('Некорректные дозы или зависимости Cyberpunk RED.')}
  if(!record(raw))invalid()
  for(const key of ['spent','doses']){
    if(!record(raw[key]))invalid()
    for(const [id,n] of Object.entries(raw[key])){
      const limit=key==='spent'?h.kit[id]:state.spent[id]
      if(!known(id)||!Number.isInteger(n)||n<1||n>(limit||0))invalid()
      state[key][id]=n
    }
  }
  for(const key of ['addicted','risk']){
    if(!Array.isArray(raw[key])||raw[key].length>streetDrugs.length)invalid()
    for(const id of raw[key]){
      if(!streetDrugs.some(item=>item.id===id&&!item.acute)||id!==dependency(id)||state.addicted.includes(id)||state.risk.includes(id))invalid()
      state[key].push(id)
    }
  }
  if(raw.injectors!==undefined){
    if(!Array.isArray(raw.injectors)||raw.injectors.length>(h.kit.autoInjector||0))invalid()
    for(const row of raw.injectors){
      if(!record(row)||!known(row.id)||typeof row.trigger!=='string'||!Object.hasOwn(injectorTriggers,row.trigger))invalid()
      state.injectors.push({id:row.id,trigger:row.trigger})
    }
  }
  if(raw.multi!==undefined){
    if(!record(raw.multi))invalid()
    for(const [key,unit] of Object.entries(raw.multi)){
      if(!/^[1-9]\d{0,2}$/.test(key)||!record(unit)||!Object.keys(unit).length||Object.keys(unit).length>4)invalid()
      for(const [id,n] of Object.entries(unit))if(!known(id)&&!pharma(id)||!Number.isInteger(n)||n<1||n>4)invalid()
      state.multi[key]={...unit}
    }
  }
  if(validateInjector(state,h.kit))invalid()
  const doses=state.doses.blackLace||0,prime=state.doses.primeTime||0
  const prior=id=>(state.spent[id]||0)-(state.doses[id]||0)
  const possible=12*prior('blackLace')+2*(prior('primeTime')+prior('berserker'))+readSolo(raw,state,invalid)
  const primeTemp=raw.primeTemp===undefined&&!prime?0:raw.primeTemp
  if(!Number.isInteger(raw.temp)||raw.temp<2*doses||raw.temp>12*doses||
     !Number.isInteger(primeTemp)||primeTemp<0||primeTemp>24*prime||
     !Number.isInteger(raw.loss)||raw.loss<0||raw.loss>possible)invalid()
  return {...state,temp:raw.temp,primeTemp,loss:raw.loss}
}
export function streetEffects(h){
  const {doses,addicted,loss,temp,primeTemp,whiteTemp}=h.street
  const offset=id=>(activeDrug(doses,id)?2:0)-(addicted.includes(id)?2:0)
  const smash=offset('smash')
  const bonuses=smash?Object.fromEntries(smashSkills.map(skill=>[skill,smash])):{}
  const ref=(doses.synthcoke?1:addicted.includes('synthcoke')?-2:0)-
    (!doses.blackLace&&!doses.whiteLace&&!doses.redLace&&addicted.includes('blackLace')?2:0)
  const modifier=(id,bonus=2)=>doses[id]?bonus:addicted.includes(id)?-2:0
  return {int:offset('boost'),ref,...soloEffects(h),bonuses,loss:loss+temp+primeTemp+whiteTemp,
    pain:!!(doses.blackLace||doses.whiteLace&&!addicted.includes('blackLace')),
    cool:modifier('primeTime'),will:doses.primeTime?2:0,berserk:!!doses.berserker,
    six:!!doses.sixgun,netSpeed:modifier('sixgun'),initiative:modifier('timeWarp',3)}
}
export function returnDose(h,item,n){
  return item.street&&n<(h.street.spent[item.id]||0)?'Нельзя вернуть использованную дозу.':''
}
export function takeDose(h,id,loss=0,{humanity,port,injector,total}={}){
  const {spent,doses,injectors}=h.street
  const item=streetDrugs.find(row=>row.id===id)
  if(!item)return 'Неизвестный препарат.'
  if(injector===undefined){
    if(doseCount(h.street,h.kit,id)<1)return 'Доз в запасе нет.'
  }else if(!Number.isInteger(injector)||injectors[injector]?.id!==id)return 'Нет такой дозы в АвтоИнъекторе.'
  if(h.fbc?.model&&port!==true)return 'Для ПКТ подтвердите введение через порт биосистемы.'
  if(item.instant&&doses[id])return 'Сначала проверьте побочный эффект.'
  if(item.primaryDC&&!protectedFrom(h,id)&&!Number.isInteger(total))return 'Нужна проверка Сопротивления пыткам/наркотикам.'
  const dice=doseDice(h,item)
  if(!Number.isInteger(loss)||loss<dice||loss>dice*6)return 'Проверьте бросок ПЧ.'
  if(id==='primeTime'){
    if(!Number.isInteger(humanity))return 'Укажите текущую ЧЕЛ.'
    // Учитываем реально снятую ЧЕЛ, чтобы после эффекта не вернуть лишнее.
    h.street.primeTemp+=Math.min(loss,Math.max(0,humanity))
  }
  if(id==='blackLace')h.street.temp+=loss
  if(injector!==undefined)injectors.splice(injector,1)
  spent[id]=(spent[id]||0)+1
  if(protectedFrom(h,id))return ''
  startSolo(h,item,loss,total)
  doses[id]=(doses[id]||0)+1
  return ''
}
export function finishDose(h,id,total){
  const state=h.street,item=streetDrugs.find(row=>row.id===id)
  const drug=dependency(id),relapse=state.risk.includes(drug)
  if(!item||!state.doses[id]||!relapse&&!Number.isInteger(total))return
  const failed=relapse||total<=item.dc
  if(item.acute){
    endSolo(h,id,failed)
    return failed
  }
  delete state.doses[id]
  if(failed&&!state.addicted.includes(drug))state.addicted.push(drug)
  if(relapse)state.risk=state.risk.filter(key=>key!==drug)
  if(id==='blackLace'){
    if(failed)state.loss+=state.temp
    state.temp=0
  }
  if(id==='primeTime')state.primeTemp=0
  if(id==='whiteLace'){
    if(failed)state.loss+=state.whiteTemp
    state.whiteTemp=0
  }
  if(failed&&item.loss)state.loss+=item.loss
  return failed
}
export function treatAddiction(h,id,paid){
  const {addicted,risk,doses}=h.street
  id=dependency(id)
  if(!known(id)||!addicted.includes(id)||activeDrug(doses,id))return 'Сначала завершите действие дозы.'
  if(!paid&&h.money<1000)return 'Для терапии нужно 1 000 eb.'
  if(!paid)h.money-=1000
  addicted.splice(addicted.indexOf(id),1)
  h.agent.therapyRoll=0
  risk.push(id)
  return ''
}
