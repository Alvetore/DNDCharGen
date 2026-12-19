import {button,icon,esc} from './views.js'
import {roleCheck} from './red-abilities.js'
import {kitItem} from './red-market.js'
import {healthFor} from './red-gear.js'
import {bodies} from './red-fbc-data.js'
import {bodyPrice,bioPrice,feedBio,fitPacked,repairBody,transfer} from './red-fbc.js'
import {hasMaintenance} from './red-housing.js'

const cash=n=>n.toLocaleString('ru-RU')+' eb'
const action=(op,title,symbol='check',disabled=false,primary=false)=>
  button('redFbc',title,symbol,primary?'primary small':'small',op,disabled?'disabled':'')
const toggle=(field,text)=>`<label class="redDeflect"><input type="checkbox" data-red-conversion="${field}">${text}</label>`
const name=key=>{
  const item=kitItem(key)
  return item.name+(item.label?' · '+item.label:'')
}
function parts(kit,packed=false){
  return Object.entries(kit).map(([key,n])=>`<div><span>${esc(name(key))}${n>1?' ×'+n:''}</span>
    ${packed?action('fit:'+key,'Установить','plus'):''}</div>`).join('')
}
function preview(h,d,id){
  const body=bodies[id],stored=h.fbc?.reserve[id],first=!h.fbc
  const cost=bodyPrice(h,id),hp=healthFor(body.body,h.stats.ВОЛЯ)
  const surgery=roleCheck(h,d,'surgery')
  const disabled=h.money<cost||h.net.online||h.trauma.failed||h.fbc?.missed===2
  const loss=body.loss+(first?14:0)
  return `<div class="redFbcPreview">
    <strong>${body.name}</strong><small>Interface · стр. ${body.page} · ${stored?'Освоен':'Новый корпус'}</small>
    <div class="redFbcStats"><b>ТЕЛО ${body.body}</b><b>ПЗ ${hp-(stored?.damage||0)} / ${hp}</b><b>${stored?'Без повторной ПЧ':'ПЧ '+body.loss}</b></div>
    <p>${body.tip}</p>
    <details class="redFbcParts"><summary>Заводская комплектация ${icon('chevron-down',15)}</summary>${parts(body.kit)}</details>
    ${first?`<small>Биосистема · ${cash(bioPrice)} · ПЧ 14 или 4к6<br>Корпус · ${cash(body.price)} · ПЧ ${body.loss}</small>`:''}
    <div class="redFbcBill"><b>${cost?cash(cost):'Уже куплен'}</b>${stored?'':`<span class="${d.humanity<loss?'redAlert':''}">ЧЕЛ ${d.humanity} → ${d.humanity-loss}${first?' при ПЧ 14':''}</span>`}</div>
    ${first?`<p>Конверсия необратима. Прежние импланты перейдут в снятые, их ПЧ сохранится. Для копии исходного героя сначала экспортируйте JSON.</p>
      ${toggle('roll','Бросить 4к6 за Биосистему вместо ПЧ 14')}${toggle('confirm','Подтверждаю полную конверсию тела')}`:
      '<small>Смена занимает 4 часа. При провале СЛ17 можно повторить попытку. Старый корпус сохраняет повреждения и импланты.</small>'}
    ${h.money<cost?`<p class="redAlert">Не хватает ${cash(cost-h.money)}.</p>`:h.net.online?'<p class="redAlert">Перед операцией выйдите из сети.</p>':''}
    <div class="redFbcActions">${first?action('convert','Установить в госпитале','component',true,true):
      action('tech','Кибертехника · '+d.bases['Кибертехника'],'dices',disabled,true)+
      (surgery?action('surgery','Хирургия · '+surgery.base,'dices',disabled):'')+
      action('external','СЛ17 пройдена у специалиста','check',disabled)}</div>
  </div>`
}
function picker(h,d){
  const list=Object.keys(bodies).filter(id=>id!==h.fbc?.model).sort((a,b)=>bodyPrice(h,a)-bodyPrice(h,b))
  return `<details class="redBodyPicker"><summary>${h.fbc?'Сменить корпус':'Полная конверсия тела'} ${icon('chevron-down',16)}</summary>
    <label class="select"><select data-red-conversion="model" aria-label="Корпус ПКТ">
      ${list.map(id=>`<option value="${id}">${h.fbc?.reserve[id]?'✓ ':''}${bodies[id].name}</option>`).join('')}
    </select>${icon('chevron-down',15)}</label>${preview(h,d,list[0])}</details>`
}
export function fbcView(h,d,mode){
  const print=mode==='print',model=d.gear.model
  if(!model)return print?'':`<div class="redFbc">${picker(h,d)}</div>`
  const f=h.fbc,service=hasMaintenance(h)
  const stored=Object.keys(f.reserve).map(id=>bodies[id].name).join(', ')
  const emp=(h.kit.empCoat||0)-f.spent
  const kitLabel=`<strong>${model.name}</strong><small>ПКТ · Interface, стр. ${model.page} · Биосистема, ПЧ ${f.bio}</small>`
  return `<div class="redFbc">
    ${kitLabel}<p>${model.tip}</p>
    ${stored?`<small>Резерв · ${stored}</small>`:''}
    <small>Нет штрафов за степень ранения и удвоения урона в голову. При нуле ПЗ нужен спасбросок. Препараты действуют только через порт биосистемы.</small>
    <small>${f.missed===2?'Биосистема разрушена.':service?'Раствор и обслуживание включены в образ жизни.':(f.fed?'Раствор введён.':'Нужен раствор для мозга раз в месяц.')+' Для ремонта и восстановления ПЗ оплатите хорошие полуфабрикаты или свежую еду.'}</small>
    ${!print?`<div class="redFbcActions">
      ${!service&&!f.fed?action('feed','Раствор · 100 eb','plus',h.money<100||f.missed===2):''}
      ${service?action('repair','Ремонт · 4 ч · СЛ15','dices',!h.damage||h.trauma.failed):''}
      ${h.kit.empCoat?action('emp','Защита от ЭМИ · '+emp,'shield',!emp):''}</div>
      ${Object.keys(f.packed).length?`<details class="redFbcParts"><summary>Снятые импланты ${icon('chevron-down',15)}</summary>
        <small>Можно установить без повторной оплаты и ПЧ, если в корпусе достаточно места.</small>${parts(f.packed,true)}</details>`:''}
      <details class="redFbcParts"><summary>Комплектация корпуса ${icon('chevron-down',15)}</summary>${parts(model.kit)}</details>${picker(h,d)}`:
      `<small>Штатно · ${Object.entries(model.kit).filter(([key])=>kitItem(key).cyber).map(([key,n])=>name(key)+(n>1?' ×'+n:'')).join(', ')}</small>`}
  </div>`
}

export function changeFbc(h,d,el,tools){
  const field=el.dataset.redConversion
  const root=el.closest('.redFbc'),select=root?.querySelector('[data-red-conversion=model]')
  const id=select?.value,op=el.dataset.value
  if(field==='model'){
    if(Object.hasOwn(bodies,id))root.querySelector('.redFbcPreview').outerHTML=preview(h,d,id)
    return
  }
  const confirmed=()=>root.querySelector('[data-red-conversion=confirm]')?.checked
  if(field==='confirm'){
    root.querySelector('[data-value=convert]').disabled=!confirmed()||h.money<bodyPrice(h,id)||h.net.online||h.trauma.failed
    return
  }
  if(field){
    if(field==='roll')root.querySelector('.redFbcBill span').textContent=el.checked?'ПЧ '+bodies[id].loss+' + 4к6':
      'ЧЕЛ '+d.humanity+' → '+(d.humanity-bodies[id].loss-14)+' при ПЧ 14'
    return
  }
  const {done,rollRedCheck,askDice}=tools
  if(op==='plates'){
    if(!d.gear.durability.plateBody)return
    h.platesOff=!h.platesOff
    return done(h.platesOff?'Пластины сброшены':'Пластины закреплены')
  }
  if(op==='feed')return done(feedBio(h)||'Раствор введён')
  if(op==='emp'&&h.fbc&&h.fbc.spent<h.kit.empCoat){
    h.fbc.spent++
    return done('Покрытие поглотило воздействие ЭМИ')
  }
  if(op.startsWith('fit:'))return done(fitPacked(h,op.slice(4))||'Имплант установлен')
  const tech={title:'Кибертехника',base:d.bases['Кибертехника']}
  if(op==='repair'&&h.fbc&&hasMaintenance(h)&&h.damage&&!h.trauma.failed)
    return rollRedCheck({...tech,title:'Ремонт ПКТ · СЛ15',onResult:({total})=>
      done('Ремонт · '+total+' против СЛ15 · +'+repairBody(h,total)+' ПЗ за 4 часа')})
  if(!Object.hasOwn(bodies,id))return
  const apply=(bio,report='')=>done(transfer(h,id,bio)||report+'Установлен корпус · '+bodies[id].name)
  if(!h.fbc&&op==='convert'&&confirmed()){
    if(root.querySelector('[data-red-conversion=roll]').checked)return askDice('ПЧ за Биосистему',[{count:4,sides:6}],
      roll=>apply(roll(6)+roll(6)+roll(6)+roll(6)))
    return apply()
  }
  if(!h.fbc)return
  if(op==='external')return apply()
  const check=op==='tech'?tech:op==='surgery'?roleCheck(h,d,'surgery'):null
  if(check)rollRedCheck({...check,title:check.title+' · СЛ17',onResult:({total})=>total>17?
    apply(undefined,total+' против СЛ17 · '):done(total+' против СЛ17 · корпус не сменился, прошло 4 часа')})
}
