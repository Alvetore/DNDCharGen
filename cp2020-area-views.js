import {button,esc,icon,option} from './views.js'
import {formula} from './dnd-dice.js'
import {calculateCP} from './cp2020.js'
import {skills} from './cp2020-data.js'
import {distances} from './cp2020-shooting.js'
import {rivalField,selectRival,rivalText} from './cp2020-reputation-views.js'
import {areaWeapons,areaPlan,areaAttack,areaDice,areaResult} from './cp2020-area.js'

const list=(rows,current)=>Object.entries(rows).map(([id,row])=>option(id,row.name??row,current)).join('')
const range=(max,label)=>Array.from({length:max+1},(_,i)=>option(i,label(i),0)).join('')
const link=(id,name)=>button('read',name,'book-open','plain small','cp2020/rule/'+id)
const signed=n=>n>0?'+'+n:String(n).replace('-','−')
const die=[{count:1,sides:10}]
const modes={attack:'Атака',effect:'Только эффект',scatter:'Только рассеивание'}

function form(h,initial){
  const max=calculateCP(h).luck
  return `<div class="cpArea cpShot cpFields">
    <div class="between wrapRow">${link('area','Правила')}${link('scatter','Рассеивание')}</div>
    <label class="field"><span>Оружие или эффект</span><select data-weapon>${list(areaWeapons,initial)}</select></label>
    <label class="field"><span>Режим</span><select data-mode></select></label>
    <label class="field"><span>Тип</span><select data-payload></select></label>
    <label class="field"><span>Игровые единицы</span>
      <input data-units type="number" min="1" max="999" value="1" inputmode="numeric"></label>
    <div class="cpFields" data-attack>
      ${rivalField(h)}
      <div class="cpFields" data-numbers>
        <label class="field"><span>Дистанция</span><select data-band></select></label>
        <label class="field"><span>До цели, м</span>
          <input data-meters type="number" min="0" step="any" inputmode="decimal"></label>
        <label class="field"><span>Кг сверх первого</span>
          <input data-weight type="number" min="0" max="99" inputmode="numeric" value="0"></label>
        <label class="field"><span>Прицеливание</span><select data-aim>${range(3,n=>n?'+'+n:'Нет')}</select></label>
      </div>
      <div class="cpPair">
        <label class="field"><span>Потратить Удачу</span><select data-luck>${range(max,n=>n+' из '+max)}</select></label>
        <label class="field"><span>Поправки, ±</span><input data-mod type="number" min="-99" max="99" value="0"></label>
      </div>
    </div>
    <div role="status" data-preview></div>
    <small>Здоровье, броня и инвентарь не изменятся.</small>
    <div class="modalFoot row wrapRow"><button type="button" class="primary" data-fire disabled></button>
      ${button('close','Отмена','','plain')}</div></div>`
}

function preview(p){
  if(p.mode==='scatter')return '<strong>1к10 · направление, затем 1к10 · расстояние в метрах</strong>'
  const damage=p.damage.map(d=>formula(d)+(d.divisor>1?' / '+d.divisor:'')).join(' → ')
  const zone=esc(p.zone)+(damage?(p.damage.length>1?' · по ходам ':' · урон ')+damage:'')
  const note=p.note?'<small>'+esc(p.note)+'</small>':''
  if(p.mode==='effect')return '<strong>'+zone+'</strong>'+note
  const parts=[skills[p.skill].name+' с РЕФ '+p.skillTotal,p.accuracy&&'точность '+signed(p.accuracy),
    p.aim&&'прицеливание +'+p.aim,rivalText(p.rival),p.luck&&'Удача +'+p.luck,p.mod&&'поправка '+signed(p.mod)]
  return `<div class="cpTotal"><strong>1к10 ${signed(p.base)} · СЛ ${p.difficulty}</strong>
    <div>${distances[p.band]} · дальность ${p.range} м</div></div>
    <small>${esc(parts.filter(Boolean).join(' · '))}</small><div>${zone}</div>${note}`
}

// В ручном режиме состав следующего броска зависит от уже введённой кости.
// Пока не подтверждены все броски, закрытие любой формы не тратит Удачу.
export function rollArea(plan,askDice,done){
  function finish(attack,auto){
    const groups=areaDice(attack)
    const resolve=roll=>done(attack,areaResult(attack,roll))
    if(auto||!groups.length)return resolve(auto)
    askDice(attack.scatter?'Рассеивание и эффект':'Эффект в зоне',groups,resolve)
  }
  if(plan.mode!=='attack')return finish(areaAttack(plan))
  askDice('Атака по площади · СЛ '+plan.difficulty,die,(roll,manual)=>{
    const face=roll(10)
    const next=extra=>finish(areaAttack(plan,face,extra),manual?null:roll)
    if(face!==1&&face!==10)return next()
    if(!manual)return next(roll(10))
    askDice(face===1?'Сбой · последствия':'Критический успех',die,extra=>next(extra(10)))
  })
}

function report(p,{scatter,wind,turns}){
  const shift=value=>'1к10 ('+value.face+') · '+value.direction+' · '+value.meters+' м'
  const hit=p.check?`<div class="cpTotal"><strong>${p.check.success?'Попадание':'Промах'} · ${p.check.total} против СЛ ${p.difficulty}</strong>
    <div>${p.base} + 1к10 (${p.face})${p.face===10?' + 1к10 ('+p.extra+')':''}${p.luck?' · Удача −'+p.luck:''}</div></div>`:''
  const rows=turns.map(({faces,total,divisor,maximum},i)=>{
    const parts=maximum?'Максимум':faces.join(' + ')+(divisor>1?' / '+divisor+' · минимум 1':'')
    const label=turns.length>1?'Ход '+(i+1)+' · ':p.gas?'При провале · ':''
    return `<div><b>${label}Урон ${total}</b><small>${parts}</small></div>`
  }).join('')
  return `${hit}
    ${p.rival?'<small>'+esc(rivalText(p.rival))+'</small>':''}
    ${p.check?.fumble?`<div class="cpAlert">Сбой · 1к10 (${p.extra}). Сначала уточните последствия у Рефери.</div>${link('automatic','Таблица боевых сбоев')}`:''}
    ${scatter?'<div><b>Смещение от цели</b><div>'+shift(scatter)+'</div></div>':''}
    ${p.zone?'<strong>'+esc(p.zone)+'</strong>':''}
    ${scatter&&p.zone?'<small>Считайте зону от новой точки. Уточните у Рефери, кто в неё попал.</small>':''}
    ${wind?`<div>2-й ход · смещение облака от первой точки<br>${shift(wind)}</div>
      <small>Проверяйте обе области и полосу между ними. На 3-м ходу облако рассеивается. Против газа броня не помогает.</small>`:''}
    ${rows?'<div class="cpImpacts">'+rows+'</div><small>Урон до защиты, без выбора части тела.</small>':''}
    ${p.note?'<small>'+esc(p.note)+'</small>':''}`
}

function receipt(h,id,opts,attack,result,before,tools){
  const {show,modal,render}=tools
  show(attack.name||'Рассеивание',`<div class="cpArea cpShot cpFields">
    <div class="cpFields" role="status" data-results>${report(attack,result)}</div>
    <div class="modalFoot row wrapRow">${button('close','Готово')}
      <button type="button" data-again>Ещё расчёт</button>
      ${attack.luck?'<button type="button" class="plain" data-undo>Вернуть Удачу</button>':''}</div></div>`)
  const root=modal.querySelector('.cpArea')
  root.querySelector('[data-again]').onclick=()=>areaDialog(h,id,tools,opts)
  if(attack.luck)root.querySelector('[data-undo]').onclick=()=>{
    h.luckSpent=before
    render()
    modal.close()
  }
}

export function areaDialog(h,initial='',tools,previous={}){
  const {modal,show,askDice,render,toast}=tools
  show('Урон по площади',form(h,initial||'w-grenade'))
  const root=modal.querySelector('.cpArea'),get=key=>root.querySelector('[data-'+key+']')
  const weapon=get('weapon'),mode=get('mode'),payload=get('payload'),band=get('band')
  const info=get('preview'),fire=get('fire')
  function configure(opts={}){
    const profile=areaWeapons[weapon.value]
    mode.innerHTML=list(profile.skill?modes:{effect:modes.effect,scatter:modes.scatter},opts.mode)
    payload.innerHTML=list(profile.payloads||{},opts.payload)
    band.innerHTML=list(profile.thrown?distances.slice(0,4):distances,1)+option('meters','Ввести метры')
    get('units').value=opts.units??1
    get('weight').value=opts.extraKg??0
    get('luck').value='0'
  }
  function options(){
    const profile=areaWeapons[weapon.value]
    const opts={mode:mode.value,payload:payload.value,units:get('units').valueAsNumber}
    opts.rival=selectRival(root,mode.value==='attack')
    if(mode.value!=='attack')return opts
    return {...opts,band:Number(band.value),meters:band.value==='meters'?get('meters').valueAsNumber:null,
      extraKg:profile.thrown?get('weight').valueAsNumber:0,aim:Number(get('aim').value),
      luck:Number(get('luck').value),mod:get('mod').valueAsNumber}
  }
  function update(){
    const profile=areaWeapons[weapon.value],scatter=mode.value==='scatter',attack=mode.value==='attack'
    get('attack').hidden=!attack
    get('units').parentElement.hidden=scatter||!profile.scalable
    payload.parentElement.hidden=scatter||!profile.payloads
    get('weight').parentElement.hidden=!profile.thrown
    get('meters').parentElement.hidden=band.value!=='meters'
    fire.disabled=true
    fire.textContent='Рассчитать'
    try{
      const p=areaPlan(h,weapon.value,options())
      info.innerHTML=preview(p)
      if(attack||scatter||p.damage.length||p.gas)
        fire.innerHTML=icon('dices')+' '+(attack?'Бросить атаку':scatter?'Бросить 2к10':'Бросить эффект')
      fire.disabled=false
    }catch(error){info.textContent=error.message}
  }
  root.oninput=({target})=>{
    if(target===weapon)configure()
    update()
  }
  fire.onclick=()=>{
    const id=weapon.value,opts=options(),before=h.luckSpent
    const plan=areaPlan(h,id,opts)
    rollArea(plan,askDice,(p,result)=>{
      if(!root.isConnected||!modal.open)return
      if(before!==h.luckSpent){toast('Удача изменилась. Проверьте бросок.');update();return}
      if(p.luck){h.luckSpent+=p.luck;render()}
      receipt(h,id,opts,p,result,before,tools)
    })
  }
  configure(previous)
  update()
}
