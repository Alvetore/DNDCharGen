import {button,esc,icon,option} from './views.js'
import {calculateCP,zones} from './cp2020.js'
import {skills} from './cp2020-data.js'
import {actions,defendingMove,attackMove,aimedMove,limbBoosts,meleeMethods,meleePlan,needsHold,resolveMelee,meleeDice,meleeDamage} from './cp2020-melee.js'
import {rivalField,selectRival,rivalText} from './cp2020-reputation-views.js'
import {hitKinds} from './cp2020-hit.js'

const field=(root,key)=>root.querySelector('[data-'+key+']')
const choices=(list,current)=>Object.entries(list).map(([id,name])=>option(id,name,current)).join('')
const signed=n=>n>0?'+'+n:String(n).replace('-','−')
const die=[{sides:10,count:1}]
const links=(id,title)=>button('read',title,'book-open','plain small','cp2020/rule/'+id)
const effect={
  grapple:'Цель захвачена. Следующим действием можно провести бросок, удержание или удушение.',
  throw:'Цель на земле. Нужен спасбросок от оглушения с −2.',
  hold:'Противник обездвижен до выхода из захвата.',
  escape:'Вы свободны и можете двигаться.',
  choke:'Цель получает урон каждый ход, пока длится удушение.',
  disarm:'Вы выбили оружие из рук соперника.',
  sweep:'Цель на земле. Её следующая атака получает −2, ваша +2.',
  block:'Атака остановлена. Учитывайте урон по предмету, которым вы парировали.',
  dodge:'Вы уклонились от атаки.'
}
const holdMessage=move=>move==='choke'?'В прошлый ход был захват или удержание':'Захват уже выполнен'

function explain(p){
  const {source,base,key,mod,dodging,zone,skillTotal,defending,difficulty,luck}=p
  const parts=[(source.style?source.name:skills[source.skill].name)+' с РЕФ '+skillTotal,key&&'приём +'+key,
    source.accuracy&&'точность '+signed(source.accuracy),zone&&'зона −4',dodging&&'уклонение −2',
    rivalText(p.rival),luck&&'Удача +'+luck,mod&&'поправка '+signed(mod)]
  return `<div class="cpTotal"><strong>1к10${base?' '+signed(base):''} · нужно ${difficulty} или больше</strong>
    <div>${defending?'При равенстве вы защищаетесь успешно.':'При равенстве защита побеждает.'}</div></div>
    <small>${esc(parts.filter(Boolean).join(' · '))}</small>`
}
function damageLabel(p){
  const {dice,divisor,strength,body,source}=p
  const label=dice.count+'к'+dice.sides+(divisor>1?' / '+divisor:'')+(dice.bonus?' '+signed(dice.bonus):'')
  const parts=['ТЕЛО '+body+' ('+signed(strength)+')',source.rank&&'школа +'+source.rank,
    source.damage?.bonus&&'оружие '+signed(source.damage.bonus)]
  return `<div>Урон · ${label}${p.double?' · удвоить':''}</div><small>${parts.filter(Boolean).join(' · ')}</small>`
}

function showResult(h,options,p,before,tools){
  const {show,modal,askDice,render}=tools
  const {move,face,extra,base,success,defending,fumble,source,total,opponent,target}=p
  const label=defending?(success?'Защита успешна':'Защита не удалась'):(success?'Успех':'Неудача')
  const damage=meleeDice(p)
  const kind=hitKinds[p.kind]||'Особая защита · по решению Рефери'
  show(actions[move],`<div class="cpShot cpMelee cpFields">
    <strong>${esc(source.name)}${p.luck?' · Удача −'+p.luck:''}</strong>
    ${p.rival?'<small>'+esc(rivalText(p.rival))+'</small>':''}
    <div class="cpTotal"><strong>${label} · ${total} против ${target}</strong>
      <div>${base} + 1к10 (${face})${face===10?' + 1к10 ('+extra+')':''} = ${total}</div>
      ${opponent!==target?'<div>Атака соперника · '+opponent+' − 2 = '+target+'</div>':''}
      ${p.double?'<div>Монолезвие · двойной урон</div>':''}
    </div>
    ${fumble?`<div class="cpAlert">Сбой · 1к10 (${extra})${p.broken?' · монолезвие сломано. Предмет остался в инвентаре.':''}</div>
      ${links('automatic','Таблица боевых сбоев')}`:''}
    ${success&&effect[move]?'<div>'+effect[move]+'</div>':''}
    ${defending?'<small>Каждое следующее действие в раунде получает ещё −3.</small>':''}
    ${success&&p.parry?`<button type="button" data-parry>${icon('dices')} Проверить клинок · 1к10 ≤ ${p.parry}</button>
      <div role="status" data-check-blade></div>`:''}
    ${source.note?'<small>'+esc(source.note)+'</small>':''}
    ${damage.length?`<div>${damageLabel(p)}</div>
      <button type="button" class="primary" data-damage>${icon('dices')} ${damage.length===2?'Зона и урон':'Бросить урон'}</button>
      <div role="status" data-damage-result></div>`:''}
    <div class="modalFoot row wrapRow">${button('close','Готово')}
      <button type="button" data-next>Ещё действие</button>
      ${p.luck?'<button type="button" class="plain" data-undo>Вернуть Удачу</button>':''}</div></div>`)
  const root=modal.querySelector('.cpMelee'),get=key=>field(root,key)
  if(get('parry'))get('parry').onclick=()=>askDice('Парирование · прочность клинка',die,roll=>{
    const n=roll(10),ok=n<=p.parry
    get('check-blade').textContent='1к10 ('+n+') · '+(ok?'Клинок цел.':'Клинок сломан. Предмет остался в инвентаре.')
    get('check-blade').classList.toggle('cpAlert',!ok)
    get('parry').disabled=true
  })
  if(damage.length)get('damage').onclick=()=>askDice('Урон до защиты',damage,roll=>{
    const hit=meleeDamage(p,roll)
    const sum=hit.faces.join(' + ')+(p.divisor>1?' / '+p.divisor+' → '+hit.rolled:'')
    const raw=sum+(p.dice.bonus?' '+signed(p.dice.bonus):'')
    get('damage-result').innerHTML=`<div class="cpTotal"><strong>${hit.location?zones[hit.location]+' · ':''}Урон ${hit.total}</strong>
      <div>${p.double?'('+raw+') × 2':raw}${hit.rolled+p.dice.bonus<1?' · минимум 1':''}</div>
      <small>До защиты цели · ${kind}</small></div>`
    get('damage').hidden=true
  })
  get('next').onclick=()=>meleeDialog(h,options.method,tools,move)
  if(p.luck)get('undo').onclick=()=>{
    h.luckSpent=before
    render()
    modal.close()
  }
}

function form(h,initialMove){
  const max=calculateCP(h).luck
  const luck=Array.from({length:max+1},(_,n)=>option(n,n+' из '+max,0)).join('')
  return `<div class="cpShot cpMelee cpFields">
    <div class="between wrapRow">${links('melee','Приёмы')}${links('martialArts','Школы')}${links('parry','Защита')}</div>
    <label class="field"><span>Действие</span><select data-move>${choices(actions,initialMove)}</select></label>
    <label class="field"><span>Навык, школа или оружие</span><select data-method></select></label>
    <small data-note></small>
    <label class="field"><span>Усилитель этой конечности</span><select data-boost></select></label>
    <label class="euCheck"><input data-held type="checkbox"><span data-held-label></span></label>
    <label class="field"><span data-opp-label></span>
      <input type="number" min="-99" max="999" data-opponent required placeholder="Итог с поправками и 1к10"></label>
    <label class="euCheck"><input data-dodging type="checkbox">Соперник объявил уклонение · −2 к моей атаке</label>
    ${rivalField(h)}
    <label class="field"><span>Место попадания</span><select data-zone>${option('','Случайное','')}${choices(zones,'')}</select></label>
    <div class="cpPair">
      <label class="field"><span>Потратить Удачу</span><select data-luck>${luck}</select></label>
      <label class="field"><span>Прочие поправки, ±</span><input data-mod type="number" min="-99" max="99" value="0"></label>
    </div>
    <div role="status" data-preview></div>
    <div class="modalFoot row wrapRow"><button class="primary" type="button" data-roll disabled>${icon('dices')} Проверить</button>
      ${button('close','Отмена','','plain')}</div></div>`
}

export function meleeDialog(h,initial='',tools,initialMove=initial.includes('/')?'strike':'punch'){
  const {modal,show,askDice,render,toast}=tools
  show('Ближний бой',form(h,initialMove))
  const root=modal.querySelector('.cpMelee'),get=key=>field(root,key)
  const move=get('move'),method=get('method'),info=get('preview'),control=get('roll')
  const d=calculateCP(h)
  const preferred=initial||Object.keys(d.schools)[0]||'brawling'
  function fillMethods(){
    const choices=meleeMethods(h,move.value,d)
    const current=choices.has(method.value)?method.value:preferred
    method.innerHTML=Array.from(choices,([id,m])=>{
      const rank=m.rank??d.ranks[m.skill]??0
      const chip=d.neural.applied[m.style||m.skill]
      return option(id,m.name+' · '+(m.item?skills[m.skill].name+' ':'')+(chip?'чип ':'')+'+'+rank,current)
    }).join('')
    const defending=defendingMove(move.value)
    get('opp-label').textContent=move.value==='dodge'?'Атака соперника до штрафа за уклонение':defending?'Атака соперника':'Защита соперника'
    get('dodging').parentElement.hidden=defending
    get('zone').parentElement.hidden=!aimedMove(move.value)
    get('zone').value=''
    get('dodging').checked=false
    fillSource()
  }
  function fillSource(){
    const source=meleeMethods(h,move.value,d).get(method.value)
    const boosts=limbBoosts(h,move.value,source)
    get('boost').parentElement.hidden=Object.keys(boosts).length===1
    get('boost').innerHTML=choices(boosts,1)
    get('held').checked=false
    get('held').parentElement.hidden=!needsHold(move.value,source)
    get('held-label').textContent=holdMessage(move.value)
    const note=source?source.note||effect[move.value]||'':'Добавьте оружие ближнего боя или имплант в инвентарь.'
    get('note').textContent=note
    get('note').hidden=!note
  }
  function options(){
    return {move:move.value,method:method.value,held:get('held').checked,boost:Number(get('boost').value),
      opponent:get('opponent').valueAsNumber,mod:get('mod').valueAsNumber,zone:get('zone').value,
      rival:selectRival(root,attackMove(move.value)),dodging:get('dodging').checked,luck:Number(get('luck').value)}
  }
  function update(){
    control.disabled=true
    const opts=options()
    if(!opts.method){info.replaceChildren();return}
    try{
      const p=meleePlan(h,opts)
      info.innerHTML=explain(p)+(p.dice?'<div>'+damageLabel(p)+'</div>':'')
      control.disabled=false
    }catch(error){info.textContent=error.message}
  }
  root.oninput=({target})=>{
    if(target===move)fillMethods()
    if(target===method)fillSource()
    update()
  }
  control.onclick=()=>{
    const opts=options(),plan=meleePlan(h,opts)
    askDice(actions[opts.move]+' · нужно '+plan.difficulty,die,(roll,manual)=>{
      const face=roll(10)
      function finish(extra){
        if(!root.isConnected||!modal.open)return
        const before=h.luckSpent
        let result
        try{result=resolveMelee(h,opts,face,extra)}
        catch(e){toast(e.message);update();return}
        if(result.source.row!==plan.source.row)return modal.close()
        if(opts.luck){Object.assign(h,result.changes);render()}
        showResult(h,opts,result,before,tools)
      }
      if(face!==1&&face!==10)return finish()
      if(!manual)return finish(roll(10))
      askDice(face===1?'Сбой · последствия':'Критический успех',die,next=>finish(next(10)))
    })
  }
  fillMethods()
  update()
}
