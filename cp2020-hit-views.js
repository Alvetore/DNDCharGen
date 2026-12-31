import {button,esc,icon,option} from './views.js'
import {zones,limits} from './cp2020.js'
import {covers,hitArmor,hitKinds,hitZone,hitZones,incomingHit} from './cp2020-hit.js'

const options=(values,current)=>Object.entries(values).map(([id,name])=>option(id,name,current)).join('')
const die10=[{sides:10,count:1}]
const fields=()=>`<div class="cpHit cpFields">
  <small>Одно попадание · с. 100–104, 109, 112</small>
  <div class="cpHitRow">
    <label class="field"><span>Место попадания</span>
      <select data-zone>${hitZones.map(([zone,min,max])=>option(zone,zones[zone]+' · '+min+(min===max?'':'–'+max),'torso')).join('')}</select>
    </label><button type="button" data-location>${icon('dices')} 1к10</button>
  </div>
  <small data-defense></small>
  <label class="field"><span>Тип попадания</span><select data-kind>${options(hitKinds,'normal')}</select></label>
  <small hidden data-mono>Если при атаке моноклинком выпало 10, введите уже удвоенный урон.</small>
  <label class="field" hidden><span>Защита по решению Рефери</span><select data-material></select></label>
  <div class="cpPair" data-shelter>
    <label class="field"><span>Укрытие для этой зоны</span><select data-cover>
      ${option('','Без укрытия','')}${covers.map(([label,sp],i)=>option(i,label+' · '+sp,'')).join('')}${option('other','Свой SP','')}
    </select></label>
    <label class="field" hidden><span>SP укрытия</span><input data-sp type="number" inputmode="numeric" min="0" max="999"></label>
  </div>
  <label class="field"><span>Урон до защиты, со всеми бонусами атаки</span>
    <input data-damage type="number" inputmode="numeric" placeholder="Введите сумму или бросьте кости" min="1" max="9999">
  </label>
  <details><summary>Бросить урон ${icon('chevron-down')}</summary>
    <div class="cpStats">
      <label class="field"><span>Число костей</span><input data-count type="number" inputmode="numeric" min="1" max="50" value="2" required></label>
      <label class="field"><span>Кость</span><select data-sides>${option(6,'к6',6)}${option(10,'к10',6)}</select></label>
      <label class="field"><span>Поправка</span><input data-mod type="number" min="-99" max="99" value="0" required></label>
    </div>
    <button type="button" class="wide" data-roll-damage>${icon('dices')} Бросить кости</button>
  </details>
  <small data-faces></small>
  <label class="euCheck"><input data-wear type="checkbox" checked><span data-loss-label></span></label>
  <div role="status" data-preview></div>
  <div class="modalFoot row wrapRow"><button class="primary" data-apply type="button" disabled>Применить</button>${button('close','Отмена','','plain')}</div>
</div>`

function report(hit,previous){
  const {zone,base,manual,cover,sp,through,damage,halfDamage,afterAmmo,btm,afterBody,injury,changes,nextSP}=hit
  const lines=[
    zones[zone]+' · '+(manual?'ручной SP ':'SP ')+base+(cover?' · укрытие '+cover+' SP':''),
    'Урон '+damage+' − защита '+sp+' = '+through
  ]
  if(!through)lines[1]='Защита '+sp+' остановила весь урон ('+damage+').'
  else{
    if(halfDamage)lines.push('После деления урона пополам · '+afterAmmo)
    lines.push('После МТЕЛ ('+(btm?'−'+btm:'0')+') · '+afterBody+(afterAmmo<=btm?' · минимум 1':''))
    if(zone==='head')lines.push('Попадание в голову · '+afterBody+' × 2 = '+injury)
    if(base!==nextSP)lines.push('Износ · SP '+base+' → '+nextSP+(manual?' (ручное значение)':base-nextSP>1?' (один из слоёв разрушен)':''))
  }
  return `<div class="cpTotal">
    <strong>${injury?'Урон +'+injury+' · '+hit.wound:'Без ранений от этого попадания'}</strong>
    <div>Шкала ранений · ${previous} → ${changes.wounds} / ${limits.wounds[1]}</div>
  </div>
  <div class="cpHitSteps">${lines.map(line=>'<div>'+esc(line)+'</div>').join('')}</div>
  ${hit.overflow?'<div class="cpAlert">За пределами шкалы ещё '+hit.overflow+' урона. В листе останется 40. Обсудите исход с Рефери.</div>':''}
  ${hit.fatal?'<div class="cpAlert">Свыше 8 в голову · автоматическая гибель. Герой останется в библиотеке.</div>':''}
  ${hit.lostLimb?'<div class="cpAlert">Потеря конечности · немедленный спасбросок против смерти как при «Смертельном 0».</div>':''}`
}

function receipt(h,hit,before,tools){
  const {modal,show,askDice,render}=tools
  show('Попадание учтено',`<div class="cpHit cpFields">
    <b>${zones[hit.zone]} · ${hitKinds[hit.kind]}</b>
    ${report(hit,before.wounds)}
    ${hit.saves.map(([label,target],i)=>`<div class="cpFields">
      <button type="button" data-hit-save="${i}">${icon('dices')} ${label} ≤ ${target}</button>
      <div role="status"></div></div>`).join('')}
    ${hit.stunImmune?'<small>Чёрное кружево · оглушение и шок не действуют.</small>':''}
    ${hit.saves.length&&!hit.stunImmune?'<small>При провале проверки оглушения герой выбывает из боя до успешного броска.</small>':''}
    ${hit.saves.length>(hit.stunImmune?0:1)?'<small>Провал спасброска против смерти означает гибель в конце раунда.</small>'+button('cpTrauma','Trauma Team','heart-pulse'):''}
    ${hit.lostLimb?button('cpMarket','Банк Тел · '+(hit.zone.endsWith('Arm')?'рука':'нога'),'backpack','','g-bank-'+(hit.zone.endsWith('Arm')?'arm':'leg'),'data-qty="1"'):''}
    <div class="modalFoot row wrapRow">${button('close','Готово','','primary')}
      <button type="button" data-undo>Отменить попадание</button></div></div>`)
  const root=modal.querySelector('.cpHit')
  modal.addEventListener('close',()=>root.remove(),{once:true})
  for(const control of root.querySelectorAll('[data-hit-save]')){
    const [label,target]=hit.saves[Number(control.dataset.hitSave)]
    control.onclick=()=>askDice(label,die10,roll=>{
      const face=roll(10),output=control.nextElementSibling
      output.textContent='1к10 · '+face+' · '+(face<=target?'Успех':'Неудача')
      output.classList.toggle('cpAlert',face>target)
      control.disabled=true
    })
  }
  root.querySelector('[data-undo]').onclick=()=>{
    Object.assign(h,before)
    render()
    modal.close()
  }
}

export function hitDialog(h,tools){
  const {show,modal,askDice,render}=tools
  show('Рассчитать попадание',fields())
  const root=modal.querySelector('.cpHit')
  modal.addEventListener('close',()=>root.remove(),{once:true})
  const field=name=>root.querySelector('[data-'+name+']')
  const zone=field('zone'),kind=field('kind'),material=field('material'),cover=field('cover')
  const damage=field('damage'),preview=field('preview'),apply=field('apply')
  function protection(location=''){
    const {base,manual,layers,choices}=hitArmor(h,zone.value,kind.value)
    const source=manual?'вручную':layers.map(({item,sp})=>item.name+' ('+sp+')').join(', ')
    field('defense').textContent=location+'SP '+base+(source?' · '+source:'')
    field('mono').hidden=kind.value!=='mono'
    field('wear').parentElement.hidden=!base
    field('loss-label').textContent=manual?'При пробитии снизить ручной SP на 1':'Износ при пробитии · −1 SP у каждого слоя'
    material.parentElement.hidden=!choices
    material.innerHTML=choices?option('','Выберите тип защиты','')+options(choices,''):''
    field('shelter').hidden=kind.value==='blade'||kind.value==='mono'
  }
  function calculate(){
    const sp=field('shelter').hidden||cover.value===''?0:cover.value==='other'?field('sp').valueAsNumber:covers[Number(cover.value)][1]
    return incomingHit(h,{zone:zone.value,kind:kind.value,material:material.value,damage:damage.valueAsNumber,cover:sp,wear:field('wear').checked})
  }
  function update(){
    apply.disabled=true
    preview.replaceChildren()
    if(!damage.value&&!damage.validity.badInput)return
    try{
      const hit=calculate()
      preview.innerHTML=report(hit,h.wounds)
      apply.disabled=!hit.injury
    }catch(error){preview.textContent=error.message}
  }
  root.oninput=({target})=>{
    if(target===zone||target===kind)protection()
    if(target===damage)field('faces').textContent=''
    if(target===cover)field('sp').parentElement.hidden=cover.value!=='other'
    update()
  }
  field('location').onclick=()=>askDice('Место попадания',die10,roll=>{
    const face=roll(10)
    zone.value=hitZone(face)
    protection('1к10 · '+face+' · ')
    update()
  })
  field('roll-damage').onclick=()=>{
    if(!field('count').reportValidity()||!field('mod').reportValidity())return
    const count=field('count').valueAsNumber,sides=Number(field('sides').value),bonus=field('mod').valueAsNumber
    askDice('Урон до защиты',[{count,sides,bonus}],roll=>{
      const faces=Array.from({length:count},()=>roll(sides))
      const total=faces.reduce((sum,n)=>sum+n,bonus)
      damage.value=Math.max(1,total)
      root.querySelector('details').open=false
      field('faces').textContent=count+'к'+sides+' · '+faces.join(' + ')+(bonus?' '+(bonus>0?'+ ':'− ')+Math.abs(bonus):'')+
        ' = '+total+(total<1?' · минимум 1':'')
      update()
    })
  }
  apply.onclick=()=>{
    const hit=calculate()
    if(!hit.injury)return
    const before={wounds:h.wounds,care:h.care,armor:h.armor,inventory:h.inventory}
    Object.assign(h,hit.changes)
    render()
    receipt(h,hit,before,tools)
  }
  protection()
}
