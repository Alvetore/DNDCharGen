import {calculate14,incapacitated,is14} from './dnd-14.js'
import {readSupport14,supportName14,supportKey14,useKit14,gearItem14} from './dnd-14-gear.js'
import {advance14} from './dnd-14-effects.js'
import {changeHitPoints,missingHp} from './rules.js'
import {button,esc,info} from './views.js'

const kit='Комплект целителя',healer='Лекарь',leader='Воодушевляющий лидер'
const enabled=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)&&!h.shape
const control=(key,label,disabled=false)=>button('support14',label,'','small',key,disabled?'disabled':'')
const temporary=d=>d.level+d.mods[5]
const has=(list,name)=>list.some(s=>supportKey14(s)===supportKey14(name))
const readySelf=(h,d)=>missingHp(h,d)>0&&!d.support.treated.includes('')
const inspireSelf=(h,d)=>temporary(d)>h.temp&&!d.support.inspired.includes('')
const recipients=s=>[...new Map([...s.treated,...s.inspired].filter(Boolean).map(name=>[supportKey14(name),name])).values()]
const listNames=names=>names.map(name=>name||'Вы').join(', ')

export function kitLabel14(d,id){
  if(id!=='healers-kit'||!d.support?.kits)return ''
  const {left,kits,used}=d.support
  const trade=used?(kits>1?' · сначала убирается целый комплект':' · продажа за '+(gearItem14(id).price*left/20)+' ЗМ'):''
  return '<small>Осталось применений · '+left+' / '+kits*10+trade+'</small>'
}

export function supportControls14(h,d,paper=false){
  const s=d.support
  if(!s)return ''
  const act=enabled(h,d),rows=[]
  if(s.kits||s.healer){
    if(paper)rows.push(info(kit,'применений '+s.left))
    else if(s.left)rows.push(control('kit',kit+' · '+s.left,!act))
    else rows.push(button('step','Лекарь · нужен комплект целителя','heart','small',6))
  }
  if(s.leader){
    const text=leader+' · '+temporary(d)+' врем. хитов'
    rows.push(paper?'<small>'+esc(text)+'</small>':control('speech',text,!act))
  }
  if(s.treated.length)rows.push(info('Лечение снова доступно после отдыха',listNames(s.treated)))
  if(s.inspired.length)rows.push(info('Воодушевление снова доступно после отдыха',listNames(s.inspired)))
  if(!paper&&recipients(s).length)rows.push(control('rest','Отдых союзника'))
  if(!paper&&h.shape&&(s.kits||s.leader))rows.push('<small>Для использования снаряжения и речи вернитесь в свой облик.</small>')
  return rows.length?'<section class="stack"><h3>Помощь группе</h3>'+rows.join('')+'</section>':''
}

function kitMenu(h,d){
  const s=d.support
  const self=s.healer?control('self','Вылечить себя · 1к6+'+(4+d.level),!readySelf(h,d)):''
  return `<form class="stack">
    <p>Действие · одно применение. Осталось ${s.left}. Укажите имя или короткую метку союзника. Его игрок сам записывает результат.</p>
    ${self}
    ${s.treated.includes('')?'<small>Повторное лечение себя доступно после короткого или долгого отдыха.</small>':''}
    <label class="field"><span>Союзник</span><input type="text" name="ally" maxlength="60" autocomplete="off"></label>
    ${control('stabilize','Стабилизировать умирающего'+(s.healer?' · вернуть 1 хит':''))}
    <small>Без проверки Медицины. Для стабилизации не нужно указывать кости хитов.</small>
    ${s.healer?`<label class="field"><span>Сколько костей хитов у цели всего</span>
      <input type="number" name="hitDice" inputmode="numeric" min="1" max="999" step="1"></label>
      ${control('ally','Вылечить союзника · 1к6 + 4 + кости хитов')}
      <small>Лечение по формуле доступно каждой цели раз до её короткого или долгого отдыха. У персонажа число костей равно общему уровню.</small>`:''}
    <div role="alert"></div>
  </form>`
}

function speechMenu(h,d){
  const self=inspireSelf(h,d)
  return `<form class="stack">
    <p>За 10 минут речи до шести дружественных существ в 30 футах получают по ${temporary(d)} временных хитов. Они должны видеть или слышать вас и понимать речь.</p>
    <label class="row"><input type="checkbox" name="includeSelf" ${self?'checked':'disabled'}>Включить себя</label>
    ${self?'':d.support.inspired.includes('')?'<small>Вы уже получали воодушевление до отдыха.</small>':'<small>Текущие временные хиты не меньше предлагаемых.</small>'}
    <label class="field"><span>Союзники · каждое имя или метка с новой строки</span>
      <textarea name="allies" rows="5" maxlength="400"></textarea></label>
    <small>Временные хиты не складываются. Впишите только тех, кто принимает новые хиты. Союзники меняют свои листы сами. Время пройдёт и для других действующих эффектов.</small>
    <div role="alert"></div>
    ${control('inspire','Завершить речь · 10 минут')}
  </form>`
}

function allyRest(h,d,key,{show,done}){
  const names=recipients(d.support)
  if(!names.length)return
  if(key==='rest')return show('Отдых союзника',`<div class="stack">
    <p>Если союзник завершил короткий или долгий отдых, он снова может получить лечение и временные хиты. Ваш отдых учитывается отдельно.</p>
    ${names.map((name,i)=>control('rest:'+i,name)).join('')}</div>`)
  const m=/^rest:(\d+)$/.exec(key)
  if(!m||!names[+m[1]])return
  const name=names[+m[1]]
  const remove=list=>list.filter(s=>supportKey14(s)!==supportKey14(name))
  readSupport14(h,{...h.support,treated:remove(d.support.treated),inspired:remove(d.support.inspired)})
  return done('Отдых отмечен · '+name)
}

function invalid(form,message){
  const warning=form?.querySelector?.('[role=alert]')
  if(warning)warning.textContent=message
}

function speech(h,d,form,{show,done}){
  const s=d.support,fields=form?.elements
  if(!s.leader||!fields?.allies)return
  const self=!!fields.includeSelf?.checked
  const names=fields.allies.value.split(/[\r\n,]+/).map(supportName14).filter(Boolean)
  const size=names.length+Number(self)
  if(!size||size>6)return invalid(form,'Выберите от одного до шести получателей, включая себя.')
  if(self&&!inspireSelf(h,d))return invalid(form,'Уберите отметку «Включить себя».')
  if(names.some(s=>s.length>60))return invalid(form,'Каждое имя должно быть не длиннее 60 символов.')
  if(names.some(s=>supportKey14(s)===supportKey14(h.name)))return invalid(form,'Для своего героя используйте отметку «Включить себя».')
  if(new Set(names.map(supportKey14)).size!==names.length)return invalid(form,'Не повторяйте получателей.')
  const prior=names.find(name=>has(s.inspired,name))
  if(prior)return invalid(form,'До отдыха нельзя повторно воодушевить · '+prior)
  if(self)names.unshift('')
  const hp=temporary(d)
  if(self)h.temp=hp
  readSupport14(h,{...h.support,inspired:[...s.inspired,...names]})
  advance14(h,100)
  done('Речь завершена · прошло 10 минут')
  return show(leader,info('Временные хиты каждому',hp)+info('Получатели',listNames(names)))
}

// Discard replies to a stale dice dialog, even if an item was sold or a
// target rested without changing the level or feat selection.
function current(h,d,target){
  if(!is14(h)||!d?.classic||!d.support||target?.disabled||target?.isConnected===false||h.level!==d.level)return false
  const live=calculate14(h)
  return live.hp===d.hp&&live.mods[5]===d.mods[5]&&live.effects.hope===d.effects.hope&&
    JSON.stringify(live.support)===JSON.stringify(d.support)
}

export function support14(h,d,key,target,tools){
  if(!current(h,d,target))return
  const {askDice,show,done}=tools
  if(key==='rest'||key.startsWith('rest:'))return allyRest(h,d,key,tools)
  if(!enabled(h,d))return
  const s=d.support,form=target?.form
  if(key==='speech'&&s.leader)return show(leader,speechMenu(h,d))
  if(key==='inspire')return speech(h,d,form,tools)
  if(s.left<1)return
  if(key==='kit')return show(kit,kitMenu(h,d))
  const self=key==='self'
  if(!self&&key!=='ally'&&key!=='stabilize')return
  const name=self?'':supportName14(form?.elements?.ally?.value)
  if(!self&&(!name||name.length>60||supportKey14(name)===supportKey14(h.name)))
    return invalid(form,'Укажите имя союзника или отдельную метку до 60 символов.')
  // The kit can always stabilize another dying creature. The second benefit
  // of Healer is the one limited by the target's short or long rest.
  if(key==='stabilize'){
    if(!useKit14(h))return
    done('Стабилизация · осталось применений '+(s.left-1))
    return show(kit,info(name,s.healer?'Состояние стабильно · восстановлен 1 хит':'Состояние стабильно · 0 хитов'))
  }
  if(!s.healer||self&&!readySelf(h,d))return
  if(has(s.treated,name))return invalid(form,'Повторное лечение этой цели доступно после её отдыха.')
  const hd=self?d.level:form?.elements?.hitDice?.valueAsNumber
  if(!Number.isSafeInteger(hd)||hd<1||hd>999)return invalid(form,'Укажите число костей хитов цели от 1 до 999.')
  const bonus=4+hd
  let used=false
  function apply(next){
    if(used||!current(h,d,target)||!enabled(h,d)||self&&!readySelf(h,d))return
    const face=next(6)
    if(!Number.isSafeInteger(face)||face<1||face>6)return
    const total=face+bonus
    const restored=self?Math.min(missingHp(h,d),total):total
    if(self&&!changeHitPoints(h,d,restored))return
    used=true
    useKit14(h)
    readSupport14(h,{...h.support,treated:[...s.treated,name]})
    done('Лечение · осталось применений '+(s.left-1))
    return show(healer,info('1к6+'+bonus,face+' + '+bonus+' = '+total)+
      info(self?'Восстановлено себе':'Лечение · '+name,restored)+
      (self?'':'<small>Союзник отмечает лечение в своём листе в пределах максимума хитов.</small>'))
  }
  if(self&&d.effects.hope)return apply(()=>6)
  return askDice(healer+' · '+(self?'себе':name),[{count:1,sides:6,bonus}],apply)
}
