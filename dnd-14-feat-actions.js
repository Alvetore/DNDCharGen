import {is14,incapacitated} from './dnd-14.js'
import {sign} from './rules.js'
import {skillStat} from './dnd-skills.js'
import {button,esc,icon,info} from './views.js'
import {contestMenu14,contestAction14} from './dnd-14-feat-contests.js'
import {defenseMenu14,defenseAction14} from './dnd-14-feat-defense.js'
import {situationMenu14,situationAction14} from './dnd-14-feat-situations.js'
import {methods14} from './dnd-14-magic.js'
import {athleteMenu14,athleteAction14} from './dnd-14-feat-movement.js'

const expert='crossbow-expert',mounted='mounted-combatant',master='great-weapon-master',archer='sharpshooter'
const has=(d,id)=>d.feats.some(f=>f.id===id)
const ready=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)
const ranged=a=>a?.ranged||a?.item?.ranged||a?.thrown
const mode=(d,name,mode)=>({...d,bonuses:[...d.bonuses,{kind:'custom',name,scope:'attack',mode}]})

// These switches belong to a single roll. Recompute the dice before accepting
// typed faces, since disadvantage may cancel an existing advantage.
export function rollContext14(d,test){
  const a=test.kind==='attack'?d.attacks[test.key]:test.kind==='strike'?test.key:null
  const spell=test.kind==='spellAttack',checks=test.cast14?.spell.checks
  let stats=d,html=''
  if(!d.classic)return {stats,html}
  function toggle(key,name,label,modifier,value){
    const active=!!test[key]
    if(active)stats=test.kind==='skill'?{...stats,bonuses:[...stats.bonuses,
      {kind:'custom',name,scope:'skill',skill:test.key,mode:modifier,value}]}:mode(stats,name,modifier)
    html+='<button type="button" class="small'+(active?' picked':'')+'" data-context14="'+key+'" aria-pressed="'+active+'">'+label+'</button>'
  }
  if(d.sheep&&test.kind==='saveRoll'&&[0,1].includes(test.key)){
    const active=!!test.sureFooted14
    if(active)stats={...d,bonuses:[...d.bonuses,{kind:'custom',name:'Устойчивость',scope:'all',mode:'adv'}]}
    html+='<button type="button" class="small'+(active?' picked':'')+'" data-context14="sureFooted14" aria-pressed="'+active+'">Против сбивания с ног · преимущество</button>'
  }
  if(test.kind==='skill'&&skillStat[test.key]===5){
    if(has(d,'actor')&&['Обман','Выступление'].includes(test.key))
      toggle('actor14','Артистичный','Выдаю себя за другого · преимущество','adv')
    if(d.jobs.some(j=>j.sub?.id==='draconic')&&d.prof.trained.includes(test.key)){
      if(d.prof.expert.includes(test.key))html+='<small>Драконий предок · мастерство уже удвоено компетентностью.</small>'
      else toggle('dragon14','Драконий предок','Общаюсь с драконами · ещё '+sign(d.pb)+' за владение','flat',d.pb)
    }
  }
  if(!a&&!spell)return {stats,html}
  const canShoot=ranged(a)||spell&&!checks?.startsWith('Рукопашная')
  if(canShoot){
    const range=a?.web14?'30/60':a?.item?.range
    if(range){
      const [normal,max]=range.split('/')
      if(has(d,archer))html+='<small>Меткий стрелок · до '+max+' фт. без помехи за дальность. Укрытие наполовину и на три четверти не повышает КЗ цели.</small>'
      else toggle('longRange14','Дальняя дистанция','Дальше '+normal+' фт. и до '+max+' фт. · помеха','dis')
    }
    if(has(d,expert))html+='<small>Эксперт в арбалетах · враг в 5 футах не даёт помеху дальнобойной атаке.</small>'
    else toggle('nearby14','Враг в 5 футах','Дальнобойная атака · в 5 футах видящий меня дееспособный враг · помеха','dis')
  }
  if(test.feat14!=='grappler'&&has(d,'grappler'))toggle('held14','Борец','Цель в моём захвате · преимущество','adv')
  if(test.feat14!==mounted&&has(d,mounted)&&!ranged(a)&&!checks?.startsWith('Дальнобойная')&&!(canShoot&&test.nearby14))
    toggle('saddle14','Верховой боец','Рукопашная атака из седла по пешей цели меньше скакуна · преимущество','adv')
  return {stats,html}
}

const attacks={
  [master]:['Бонусная атака','Сейчас мой ход, я могу потратить бонусное действие','Атаковать бонусным действием'],
  [archer]:['Стрельба и метание','','Атаковать'],
  grappler:['Атака по захваченной цели','Цель в моём захвате','Атаковать с преимуществом'],
  [mounted]:['Рукопашная атака из седла','Я в седле, пешая цель меньше скакуна','Атаковать с преимуществом'],
  charger:['Атака после Рывка','В этот ход я совершил действие «Рывок» и могу потратить бонусное действие','Атаковать бонусным действием'],
  sentinel:['Атака реакцией','У меня есть реакция, условие выбранной атаки выполнено','Провоцированная атака'],
  'mage-slayer':['Атака реакцией','Существо в пределах 5 футов накладывает заклинание, у меня есть реакция','Ударить заклинателя'],
  skulker:['Атака из укрытия','Я скрыт от цели, она меня не видит','Стрелять или метнуть с преимуществом'],
  [expert]:['Бонусный выстрел','Действием «Атака» я атаковал одноручным оружием. Для зарядки есть свободная рука и болт','Выстрелить бонусным действием']
}
const active=new Set([...Object.keys(attacks),'shield-master','dungeon-delver','defensive-duelist','war-caster','athlete'])

function warCasterMenu(h,d){
  if(!ready(h,d)||!d.canCast)return '<small>Сейчас вы не можете накладывать заклинания.</small>'
  if(d.conditions.has('blinded')&&!d.shape?.blind)return '<small>Чтобы совершить провоцированную атаку, нужно видеть врага.</small>'
  const groups=d.magic.sources.map(src=>{
    const spells=src.spells.filter(row=>methods14(d,row,true).length)
    if(!spells.length)return ''
    return '<h4>'+esc(src.label)+'</h4><div class="row wrapRow">'+spells.map(({spell:s})=>
      button('cast14',s.name+' · '+(s.level?s.level+' ур.':'заговор'),'sparkles','small',src.id+'|'+s.id+'|war-caster')).join('')+'</div>'
  }).join('')
  return '<p>Когда движение видимого врага провоцирует атаку, вместо неё потратьте реакцию на заклинание за одно действие. Выберите только этого врага. Проверьте дальность и требования к цели.</p>'+
    '<small>Можно выполнять жесты с оружием или щитом в руках. Преимущество на спасбросок концентрации при уроне учитывается автоматически.</small>'+
    (groups||'<small>Сейчас нет подходящих заклинаний с доступными применениями.</small>')
}
function eligible(a,id){
  if(!a||a.blocked||a.pole)return false
  if(id===expert)return a.item?.id==='hand-crossbow'
  if(id===archer)return !!(ranged(a)&&a.item?.range)
  if(id==='skulker')return !!ranged(a)
  return id==='grappler'||!ranged(a)
}
const section=(label,content)=>content?'<details><summary>'+label+'</summary>'+content+'</details>':''
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
// A thrown dagger is still a melee weapon for the trigger. The bonus
// attack itself is a melee weapon attack and cannot be another throw.
export function greatWeaponFollow14(h,d,a,critical){
  if(!d.classic||!has(d,master)||h.spent.greatWeapon||!ready(h,d)||!a||a.blocked||
     !(a.item?.weapon&&!a.item.ranged||a.natural&&!a.ranged))return ''
  return button('feat14',critical?'Бонусная атака после крита':'Цель на 0 ХП · бонусная атака','','small',master+(critical?':crit':':zero'))
}

function attackMenu(h,d,id,trigger){
  if(!Object.hasOwn(attacks,id)||!ready(h,d))return ''
  if(id===master&&h.spent.greatWeapon)return '<small>Бонусная атака уже использована в этот ход.</small>'
  const [title,condition,label]=attacks[id]
  const options=d.attacks.flatMap((a,i)=>eligible(a,id)?['<option value="'+i+'">'+esc(a.name)+' · '+sign(a.attack)+' · '+esc(a.damage)+(id===archer?' · '+a.item.range+' фт.':'')+'</option>']:[])
  const crossbows=id===expert?'<small>Враг в 5 футах не даёт помеху дальнобойным атакам, включая заклинания. Ручной арбалет подходит и для первой атаки.</small>'+
    d.attacks.filter(a=>a.crossbow&&!a.mode).map(a=>info(a.name,a.blocked?'Освободите руки':a.trained?'Выстрелов за действие · '+a.shots:'Без владения · 1 выстрел за действие')).join(''):''
  if(!options.length)return crossbows+'<small>'+(id===expert?'Для бонусного выстрела нужны ручной арбалет и свободная рука.':'Нет доступных атак для этого действия.')+'</small>'
  const strike=(op,text)=>button('feat14',text,'dices','small',id+':'+op)
  const form=`<form class="stack">
    ${id===master?`<label class="field">Попадание рукопашным оружием в свой ход<span class="select"><select name="trigger">
      <option value="">Что произошло?</option><option value="crit" ${trigger==='crit'?'selected':''}>Критическое попадание</option>
      <option value="zero" ${trigger==='zero'?'selected':''}>Хиты существа опустились до 0</option></select>${icon('chevron-down',15)}</span></label>
      <small>Для бонусной атаки не требуется тяжёлое оружие. Вариант −5 / +10 доступен с освоенным тяжёлым оружием.</small>`:''}
    <label class="field">Атака<span class="select"><select name="weapon">${options.join('')}</select>${icon('chevron-down',15)}</span></label>
    ${id===archer?`<label class="field">Дистанция, фт.<input type="number" name="distance" min="0" step="1" inputmode="numeric" required></label>
      <label class="field">Укрытие цели<span class="select"><select name="cover">
        <option value="none">Нет</option><option value="half">Наполовину</option><option value="three">На три четверти</option><option value="full">Полное</option>
      </select>${icon('chevron-down',15)}</span></label>
      <small>Укажите КЗ без укрытия. Помеха за дальность не действует и при метании рукопашного оружия.</small>`:''}
    <label class="field">КЗ цели, если известен<input type="number" name="ac" step="1" min="0" max="99" inputmode="numeric" placeholder="По решению мастера"></label>
    ${id==='sentinel'?'<small>Когда враг покидает досягаемость, даже после Отхода, выберите провоцированную атаку. Если враг в 5 футах атакует другую цель без этой черты, выберите защиту союзника.</small>':''}
    ${condition?check('eligible',condition):''}
    ${id==='charger'?check('run','Прямо перед атакой разбежался по прямой на 10 футов или больше · +5 к урону'):''}
    <div role="alert"></div><div class="row wrapRow">${strike('attack',label)}${id==='sentinel'?strike('protect','Защитить союзника'):''}</div>
  </form>`
  return id===master||id===archer?form:crossbows+section(title,form)
}

function attackResult(id,op,ac,check){
  const hit=check.critical||!check.miss&&(ac===null?null:check.total>=ac)
  const result=ac===null?'':info('Против КЗ '+ac,hit?'Попадание':'Промах')
  if(id==='sentinel'&&op==='attack'&&hit!==false)
    return result+'<p>'+(hit?'Скорость цели равна 0':'При попадании скорость цели станет равна 0')+' до конца текущего хода.</p>'
  if(id==='skulker'&&!hit)
    return result+'<p>'+(hit===null?'При промахе вы не выдаёте своё местоположение.':'Промах не выдал ваше местоположение.')+'</p>'
  return result
}
function attackAction(h,d,feat,op,target,tools){
  const {id,name}=feat,form=target.form,fields=form?.elements
  if(!fields||!ready(h,d)||!Object.hasOwn(attacks,id)||op==='protect'&&id!=='sentinel')return
  const error=text=>{form.querySelector('[role=alert]').textContent=text}
  if(attacks[id][1]&&!fields.eligible?.checked)return error('Подтвердите условия атаки.')
  const index=fields.weapon?.value
  if(!/^\d+$/.test(index))return
  const key=Number(index),a=d.attacks[key]
  if(!eligible(a,id))return
  let detail=''
  if(id===master){
    if(h.spent.greatWeapon)return error('Бонусная атака уже использована.')
    if(!['crit','zero'].includes(fields.trigger?.value))return error('Выберите, что дало бонусную атаку.')
    detail=fields.trigger.value==='crit'?'Бонусная атака после критического попадания.':'Бонусная атака после снижения хитов цели до 0.'
  }
  if(id===archer){
    const distance=fields.distance?.valueAsNumber,cover=fields.cover?.value
    const [normal,max]=a.item.range.split('/').map(Number)
    if(!Number.isInteger(distance)||distance<0)return error('Укажите дистанцию в целых футах.')
    if(distance>max)return error('Цель за пределами дальности оружия · максимум '+max+' фт.')
    if(cover==='full')return error('Нельзя атаковать эту цель за полным укрытием.')
    if(!['none','half','three'].includes(cover))return
    detail=distance+' фт. · '+(distance>normal?'дальняя дистанция без помехи':'обычная дистанция')+
      (cover==='none'?'.':' · укрытие не даёт +'+(cover==='half'?2:5)+' к КЗ.')
  }
  const ac=fields.ac?.value===''?null:fields.ac?.valueAsNumber
  if(fields.ac?.validity?.badInput||ac!==null&&(!Number.isInteger(ac)||ac<0||ac>99))return error('Введите целый КЗ от 0 до 99 или оставьте поле пустым.')
  const stats=['grappler',mounted,'skulker'].includes(id)?mode(d,name,'adv'):d
  const charge14=id==='charger'&&fields.run?.checked===true
  const note=charge14?'Налётчик · при попадании +5 к урону один раз.':op==='protect'?'Защита союзника не снижает скорость цели.':detail
  const test={kind:'attack',key,charge14,ac14:ac,after14:check=>attackResult(id,op,ac,check)}
  if(id===master)test.commit14=()=>{
    if(h.spent.greatWeapon||!ready(h,d))return false
    h.spent.greatWeapon=1
    return true
  }
  return tools.rollTest(name+' · '+a.name,test,stats,note)
}

function usedThisTurn(h,d){
  return [has(d,master)&&h.spent.greatWeapon&&'Мастер большого оружия',has(d,'savage-attacker')&&h.spent.savageAttacker&&'Дикий атакующий'].filter(Boolean)
}

export function featControls14(h,d,paper){
  if(paper||!is14(h)||!d.classic)return ''
  const rows=d.feats.filter(f=>active.has(f.id))
  const used=usedThisTurn(h,d)
  return rows.length||used.length?'<div class="featControls14"><h4>Действия черт</h4><div class="row wrapRow">'+
    rows.map(f=>button('feat14',f.name,'','small',f.id)).join('')+'</div>'+
    (used.length?'<small>Уже использовано в этот ход · '+used.join(', ')+'</small>'+button('feat14','Начался другой ход','','small','turn'):'')+'</div>':''
}

export function featAction14(h,d,key,target,tools){
  if(!is14(h)||!d.classic||!target||target.disabled||target.isConnected===false||typeof key!=='string')return
  if(key==='turn'&&usedThisTurn(h,d).length){
    delete h.spent.greatWeapon
    delete h.spent.savageAttacker
    return tools.done('Черты снова доступны')
  }
  const [id,op,...extra]=key.split(':')
  const feat=active.has(id)&&d.feats.find(f=>f.id===id)
  if(!feat||extra.length)return
  if(id==='war-caster')return op?undefined:tools.show(feat.name,'<div class="stack featMenu14">'+warCasterMenu(h,d)+'</div>')
  if(id==='athlete')return op?athleteAction14(h,d,op,target,tools):tools.show(feat.name,athleteMenu14(h,d))
  if(!op||id===master&&['crit','zero'].includes(op)){
    const content=attackMenu(h,d,id,op)+defenseMenu14(h,d,id)+situationMenu14(h,d,id)+contestMenu14(h,d,id)
    return tools.show(feat.name,'<div class="stack featMenu14">'+(content||'<small>Сейчас действие недоступно.</small>')+'</div>')
  }
  if(op==='attack'||op==='protect')return attackAction(h,d,feat,op,target,tools)
  if(op.startsWith('contest'))return contestAction14(h,d,id,op,target,tools)
  if(op.startsWith('scene'))return situationAction14(h,d,id,op,target,tools)
  return defenseAction14(h,d,id,op,target,tools)
}
