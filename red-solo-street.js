// «Соло удачи 2045», Interface Kr45n1y v2.0, стр. 207–210.
// Для шести веществ без зависимости СЛ основного эффекта и побочная
// проверка независимы. Неудачную побочную проверку нельзя перебрасывать
// из-за закрытия окна следующего к6 или спасброска.
export const soloDrugs=[
  {id:'antiBrain',name:'Антимозг',price:60,instant:true,dc:17,dice:1,
    primary:'ПЧ 1к6. Сразу проверьте побочный эффект.',secondary:'Дополнительно 1к6 ПЧ.'},
  {id:'delirium',name:'Делириум',price:50,minutes:10,primaryDC:17,dc:17,
    primary:'При провале временно действуют повреждение уха, разрыв мышц и повреждение глаза. Киберглаза исключают последнюю травму. Без бонусного урона.',
    secondary:'При зависимости от Голубого стекла 1к6 ПЧ.'},
  {id:'mindFire',name:'Пламя разума',price:50,rounds:20,primaryDC:15,dc:15,
    primary:'При провале без Подавителя боли −1 ПЗ в конце своего хода или каждые 3 секунды. Минимум 1 ПЗ.',
    secondary:'Без Подавителя боли при провале обеих проверок 1к6 ПЧ.'},
  {id:'mortal',name:'Смертный',price:250,rounds:3,primaryDC:21,dc:13,
    primary:'При провале штрафы смертельного ранения без спасбросков от смерти. С Усиленными антителами всего 1 раунд. ПКТ защищает от обоих эффектов.',
    secondary:'Спасбросок от смерти. При провале травма мозга и сотрясение без урона вместо гибели.'},
  {id:'frost',name:'Иней',price:60,hours:24,dc:15,
    primary:'РЕФ −2 до минимума 6. Отыгрывайте озноб по указанию рефери. Киберпозвоночник блокирует оба эффекта.',
    secondary:'Без киберпозвоночника 1к6 ПЧ.'},
  {id:'terror',name:'Ужасающий',price:40,hours:24,primaryDC:15,dc:17,
    primary:'При провале −2 против тех, кого вы видели или с кем взаимодействовали в первую минуту. Берите больший штраф. Имплант-ускоритель и имплант Берсерк защищают. Берсеркер и Прайм Тайм сразу снимают страх без побочного эффекта.',
    secondary:'Если первая проверка тоже провалена, страх перед теми же людьми продолжается ещё 24 ч.'},
  {id:'redLace',name:'Красное кружево',price:110,hours:24,dc:17,dice:1,
    primary:'Без зависимости от Красного кружева 1к6 ПЧ. ЧЕЛ сама не возвращается. Для критической травмы от Холодного оружия пятёрки считаются шестёрками. Снимает снижение РЕФ от зависимости от Чёрного кружева.',
    secondary:'Импульсивность. ЛВК −2 вне действия Красного или Белого кружева.'},
  {id:'whiteLace',name:'Белое кружево',price:20,hours:12,dc:15,dice:1,
    primary:'Временная ПЧ 1к6. Без зависимости от Чёрного кружева снимает штраф тяжёлого ранения. Подавляет снижение РЕФ и ЛВК от зависимостей от обоих кружев.',
    secondary:'ПЧ остаётся. Зависимость от Чёрного кружева.'}
].map((item,i)=>({...item,acute:i<6,sources:{interface:208+Math.floor(i/3)}}))

export const doseDice=(h,item)=>item.id==='redLace'&&h.street.addicted.includes('redLace')?0:item.dice||0
const fearless=h=>!!(h.kit.sandevistan||h.kit.kerenzikov||h.kit.berserk||h.street.doses.berserker||h.street.doses.primeTime)
export function protectedFrom(h,id){
  return id==='mortal'&&!!h.fbc||id==='frost'&&!!h.kit.cyberSpine||id==='terror'&&fearless(h)
}
function clearEffect(s,id){
  delete s.doses[id]
  delete s.failed[id]
  delete s.rounds[id]
  if(id==='terror')s.fear=false
}

export function startSolo(h,item,loss,total){
  const s=h.street,{id,primaryDC,rounds}=item
  if(id==='berserker'||id==='primeTime')clearEffect(s,'terror')
  if(id==='redLace'||id==='antiBrain')s.loss+=loss
  if(id==='whiteLace')s.whiteTemp+=loss
  if(primaryDC&&total<=primaryDC)s.failed[id]=true
  if(rounds)s.rounds[id]=(s.rounds[id]||0)+(id==='mortal'&&h.kit.antibodies?1:rounds)
}

const losesHumanity=(h,id)=>id==='antiBrain'||id==='delirium'&&h.street.addicted.includes('blueGlass')||
  id==='mindFire'&&!h.kit.pain&&h.street.failed.mindFire||id==='frost'&&!h.kit.cyberSpine

export function endSolo(h,id,failed){
  const s=h.street
  if(failed&&!protectedFrom(h,id)){
    if(losesHumanity(h,id)||id==='mortal')s.pending[id]=(s.pending[id]||0)+1
    if(id==='terror'&&s.failed.terror){
      s.doses.terror=1
      return
    }
  }
  clearEffect(s,id)
}

export function soloEffects(h){
  const {failed,doses,rounds,fear,addicted}=h.street
  const cyberEye=()=>h.kit.monoVision||Object.keys(h.kit).some(key=>key.startsWith('eye.')||key.startsWith('bugEye.')||key.startsWith('sponsoredEye.'))
  return {
    redLace:!!doses.redLace,
    dex:addicted.includes('redLace')&&!doses.redLace&&!doses.whiteLace?-2:0,
    mortal:!!(failed.mortal&&rounds.mortal&&!h.fbc),
    frost:!!(doses.frost&&!h.kit.cyberSpine),
    fear:!!(fear&&failed.terror&&!fearless(h)),
    delirium:failed.delirium?{'head.10':false,'body.9':false,...(cyberEye()?{}:{'head.4':false})}:null
  }
}

export function tickSolo(h,d,id,n=1){
  const s=h.street
  if(!Number.isInteger(n)||n<1||!Object.hasOwn(s.rounds,id)||s.rounds[id]<n)return 'Проверьте число раундов.'
  s.rounds[id]-=n
  if(id==='mindFire'&&s.failed.mindFire&&!h.kit.pain&&d.current>1)h.damage+=Math.min(n,d.current-1)
  return ''
}

export function settleSolo(h,d,id,face){
  const s=h.street,save=id==='mortal'
  if(!Object.hasOwn(s.pending,id)||!Number.isInteger(face)||face<1||face>(save?10:6))return
  if(!--s.pending[id])delete s.pending[id]
  if(!save){
    s.loss+=face
    return 'ПЧ '+face
  }
  const failed=face===10||face+d.trauma.death>=d.gear.body
  if(failed){
    // Травмы обязательны, без урона и без расходования ожидающих бросков по голове.
    h.trauma.wounds['head.3']=false
    h.trauma.wounds['head.5']=false
  }
  return 'к10 ('+face+') + '+d.trauma.death+' · '+(failed?'Травма мозга и сотрясение без урона.':'Спасбросок успешен.')
}

export const soloDefaults=()=>({failed:{},rounds:{},pending:{},fear:false,whiteTemp:0,multi:{}})
export function readSolo(raw,s,invalid){
  const {failed={},rounds={},pending={},fear=false,whiteTemp=0}=raw
  for(const record of [failed,rounds,pending])if(!record||typeof record!=='object'||Array.isArray(record))invalid()
  for(const [id,v] of Object.entries(failed)){
    if(v!==true||!s.doses[id]||!soloDrugs.some(item=>item.id===id&&item.primaryDC))invalid()
    s.failed[id]=true
  }
  if(typeof fear!=='boolean'||fear&&!s.failed.terror)invalid()
  s.fear=fear
  for(const [id,n] of Object.entries(rounds)){
    const max=soloDrugs.find(item=>item.id===id)?.rounds
    if(!max||!s.doses[id]||!Number.isInteger(n)||n<0||n>max*s.doses[id])invalid()
    s.rounds[id]=n
  }
  for(const id of ['mindFire','mortal'])if(s.doses[id]&&!Object.hasOwn(s.rounds,id))invalid()
  for(const [id,n] of Object.entries(pending)){
    if(!['antiBrain','delirium','mindFire','mortal','frost'].includes(id)||
      !Number.isInteger(n)||n<1||n>(s.spent[id]||0)-(s.doses[id]||0))invalid()
    s.pending[id]=n
  }
  const count=s.doses.whiteLace||0
  if(!Number.isInteger(whiteTemp)||whiteTemp<count||whiteTemp>6*count||s.doses.antiBrain>1||
    s.doses.terror&&(s.doses.berserker||s.doses.primeTime))invalid()
  s.whiteTemp=whiteTemp
  const prior=id=>(s.spent[id]||0)-(s.doses[id]||0)-(s.pending[id]||0)
  return 6*((s.spent.redLace||0)+(s.spent.antiBrain||0)+
    ['antiBrain','whiteLace','delirium','mindFire','frost'].reduce((sum,id)=>sum+prior(id),0))
}
