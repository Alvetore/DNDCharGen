import {button,info,esc} from './views.js'
import {sign} from './rules.js'
import {is14,incapacitated} from './dnd-14.js'
import {spellById14} from './dnd-14-magic.js'
import {companion14,companionSpells14} from './dnd-14-shape.js'
import {damageRoll,formula} from './dnd-dice.js'
import {companionSaveControls14,companionSaveAction14} from './dnd-14-companion-saves.js'
import {beastAction14,beastFollow14} from './dnd-14-beast.js'
import {preyAction14} from './dnd-14-prey-views.js'

export const petButton=(key,label,disabled=false)=>button('divine14',label,'','small','pet:'+key,disabled?'disabled':'')
const heading='Спутник следопыта'
const canOrder=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)
const field=(key,label,on=false)=>'<label class="attune row"><input type="checkbox" name="'+key+'"'+(on?' checked':'')+'>'+label+'</label>'
const error=(form,text)=>{form.querySelector('[role=alert]').textContent=text}
const has=(c,id)=>c.shared.some(e=>e.id===id)
const spellLabel=e=>spellById14.get(e.id).name+(e.choice?' · '+e.choice:'')
const reminders={
  'protection-from-energy':'Сопротивление выбранному виду урона.',
  'protection-from-poison':'Сопротивление урону ядом и преимущество на спасброски от отравления.',
  'fire-shield':'Сопротивление выбранному виду урона. Ответный урон щита учитывайте отдельно.',
  haste:'Преимущество на спасброски Ловкости. Дополнительное действие и последствия окончания учитывайте отдельно.',
  bless:'К атакам и спасброскам зверя добавлен 1к4.'
}
const master=mode=>mode==='order'||mode==='multi'
const self=mode=>mode==='alone'||mode==='aloneMulti'
const multi=mode=>mode==='multi'||mode==='aloneMulti'

export function orders14(h,d,paper){
  const c=d.companion
  const shared=c.shared.map(e=>info('Общее заклинание',spellLabel(e))+
    (reminders[e.id]?'<small>'+reminders[e.id]+'</small>':'')).join('')
  if(paper)return shared+companionSaveControls14(d,paper)
  if(!c.hp)return shared+'<small>У зверя нет хитов. Команды и атаки недоступны.</small>'
  return shared+companionSaveControls14(d,paper)+'<div class="row wrapRow">'+petButton('orders',canOrder(h,d)?'Команды и реакция':'Самостоятельный ход зверя')+
    (d.counts.ranger>=15?petButton('spells','Общие заклинания'):'')+'</div>'
}

function sharedMenu(h,d){
  const c=d.companion
  const rows=companionSpells14(h,d).map(e=>{
    const active=e.companion===c.id
    return '<form class="stack"><b>'+esc(spellLabel(e))+'</b>'+
      (active?'<small>Уже действует на зверя. Исправление отметки не прерывает ваше заклинание.</small>':
        field('near','При наложении я выбрал себя и спутника в пределах 30 футов'))+
      '<div role="alert"></div>'+petButton((active?'unshare:':'share:')+e.id,active?'Снять отметку':'Применить к спутнику',!active&&!canOrder(h,d))+'</form>'
  })
  return '<div class="stack featMenu14"><small>Отметьте эффект при наложении на себя. Срок и концентрация общие, вторая ячейка не нужна. '+
    'Остальные эффекты учитывайте вручную.</small>'+(rows.join('')||'<p>Сейчас на вас нет подходящих отслеживаемых заклинаний.</p>')+'</div>'
}

const actions={dash:'Рывок',disengage:'Отход',help:'Помощь'}
const commands=kind=>'<div class="row wrapRow">'+Object.entries(actions).map(([id,name])=>petButton(kind+':'+id,name)).join('')+'</div>'

function orderMenu(h,d){
  const c=d.companion,ready=canOrder(h,d)
  const attack=(mode,label)=>c.attacks.length?petButton('plan:'+mode,label):''
  const own=attack('alone','Одна атака')+(c.multi?attack('aloneMulti','Мультиатака'):'')
  return `<div class="stack featMenu14"><strong>${c.name} · ход в вашу инициативу</strong>
    ${ready?`<small>Приказы отдаются голосом. Укажите направление движения без траты действия. Без приказа зверь Уклоняется.</small>
      <div class="row wrapRow">${petButton('move','Движение')}${petButton('dodge','Без приказа · Уклонение')}</div>
      <b>Действие следопыта</b>
      <div class="row wrapRow">${attack('order',c.swings===2?'Две атаки':'Атака')}${c.multi&&c.swings===2?attack('multi','Мультиатака'):''}</div>
      ${commands('action')}
      ${c.bonusCommand?`<form class="stack"><b>Бонусное действие следопыта</b>
        ${field('peace','Зверь не атакует в этот ход')}<div role="alert"></div>${commands('bonus')}</form>`:''}`:
      '<small>Вы недееспособны. Зверь действует сам, защищая вас и себя.</small>'}
    ${!c.attacks.length?'<small>В описании зверя нет готовых атак. Иные действия определяет мастер.</small>':
      `<div class="row wrapRow">${attack('reaction','Провоцированная атака · реакция зверя')}</div>
      <b>${ready?'Если следопыт отсутствует':'Самостоятельный ход'}</b><div class="row wrapRow">${own}</div>`}
    <small>Реакция не требует команды. Доступность действий и дальность проверяйте за столом.</small></div>`
}

function movement(c,dash){
  const types={speed:'Ходьба',swim:'Плавание',climb:'Лазание',fly:'Полёт',burrow:'Копание'}
  return Object.entries(types).filter(([id])=>c[id]).map(([id,label])=>info(label,c[id]*(dash?2:1)+' фт.')).join('')
}
function utility(h,d,key,form,show){
  if(!canOrder(h,d))return
  const c=d.companion
  const order=/^(action|bonus):(dash|disengage|help)$/.exec(key)
  if(!order&&key!=='move'&&key!=='dodge')return
  const bonus=order?.[1]==='bonus',id=order?.[2]||key
  if(bonus){
    if(!c.bonusCommand||!form)return
    if(!form.elements.peace?.checked)return error(form,'Подтвердите, что зверь не атакует в этот ход.')
  }
  const text={
    dodge:'Уклонение до начала следующего хода зверя даёт помеху атакам видимых ему врагов и преимущество на спасброски Ловкости. Прекращается при недееспособности или скорости 0.',
    help:'Союзник получает преимущество на следующую подходящую проверку или на первую атаку по врагу в 5 футах от зверя до начала следующего хода зверя.',
    disengage:'До конца хода перемещение зверя не провоцирует атаки.',
    move:'Команда двигаться не требует действия. Дистанции для разных способов движения не складываются.',
    dash:'Общий запас движения с Рывком. Дистанции для разных способов движения не складываются.'
  }
  const cost=bonus?'Бонусное действие':order?'Действие':id==='move'?'Без действия':'Без приказа'
  return show(c.name+' · '+(actions[id]||cost),'<div class="stack">'+(order?'<b>'+cost+' следопыта</b>':'')+
    '<p>'+text[id]+'</p>'+(id==='dash'||id==='move'?movement(c,id==='dash'):'')+petButton('orders','К командам')+'</div>')
}

function countFor(h,d,mode){
  const c=d.companion
  if(!c.attacks.length)return 0
  if(master(mode)&&!canOrder(h,d))return 0
  if(mode==='order')return c.swings
  if(mode==='reaction'||mode==='alone')return 1
  // Only the giant badger in the PHB-eligible catalog has Multiattack.
  // Acting independently, it uses its own stat block, not Bestial Fury.
  if(multi(mode)&&c.multi&&c.id==='giant-badger'&&(self(mode)||c.swings===2))return c.multi
  return 0
}

function attackPlan(h,d,mode,n){
  const c=d.companion
  const rows=Array.from({length:n},(_,i)=>{
    const options=c.attacks.map((a,j)=>'<option value="'+j+'">'+a.name+' '+sign(a.attack)+' · '+a.damage+'</option>').join('')
    const pick=multi(mode)?'<b>'+c.attacks[i].name+'</b>':'<label class="field">Атака '+(i+1)+'<select name="attack'+i+'">'+options+'</select></label>'
    return pick+'<label class="field">КЗ цели, если известен<input type="number" step="1" min="0" max="99" inputmode="numeric" name="ac'+i+'"></label>'+
      '<div class="row wrapRow">'+field('adv'+i,'Преимущество')+field('dis'+i,'Помеха')+'</div>'
  })
  const note=master(mode)?'Действие следопыта · устный приказ атаковать.':self(mode)?'Зверь действует самостоятельно.':'Реакция зверя · одна рукопашная атака.'
  return '<form class="stack featMenu14"><b>'+note+'</b>'+
    (self(mode)&&canOrder(h,d)?field('absent','Следопыт отсутствует'):'')+
    (c.notes?'<small>'+esc(c.notes)+'</small>':'')+
    (c.magical?'<small>Атаки считаются магическими.</small>':'')+
    (has(c,'greater-invisibility')?'<small>Учтено преимущество от Высшей невидимости.</small>':'')+
    rows.join('')+'<div role="alert"></div>'+petButton('roll:'+mode,n===1?'Бросить атаку':'Бросить обе атаки')+'</form>'
}

function masterOptions(d,mode){
  if(!master(mode)||!d.companion.masterAttack)return ''
  const list=d.attacks.map((a,i)=>a.blocked||a.pole||a.spell?'':button('attack',a.name+' '+sign(a.attack)+(a.mode?' · '+a.mode:a.thrown?' · метание':''),'','small',i)).join('')
  return list?'<details><summary>Одна атака следопыта · Дополнительная атака</summary><div class="row wrapRow">'+list+'</div></details>':''
}

// The companion uses its own dice. The hero's Lucky, Portent, skill bonuses,
// conditions and concentration on unshared buffs do not change these rolls.
function ask(h,d,target,tools,title,groups,finish,attack=true){
  const c=d.companion
  const snapshot=()=>JSON.stringify([h.level,h.path,h.subclasses,h.choices.beastCompanion,h.spent.companionDamage,
    h.focus,h.ongoing,h.conditions,h.exhaustion,h.damage,h.shape?.id])
  const state=snapshot()
  let used=false
  return tools.askDice(title,groups,next=>{
    if(used||!is14(h)||target?.disabled||target?.isConnected===false||state!==snapshot()||!companion14(h,d)?.hp)return
    used=true
    const values=groups.map(g=>Array.from({length:g.count},()=>next(g.sides)))
    if(values.some((faces,i)=>faces.some(v=>!Number.isInteger(v)||v<1||v>groups[i].sides)))return
    return tools.show(title,'<div class="stack featMenu14">'+finish(values)+(attack&&c.magical?'<small>Атаки зверя считаются магическими.</small>':'')+'</div>')
  })
}
const sum=values=>values.reduce((s,n)=>s+n,0)

function attacks(h,d,target,tools,mode,rows){
  const c=d.companion,groups=[]
  for(const row of rows){
    const a=c.attacks[row.index]
    row.die=groups.push({count:row.mode?2:1,sides:20,bonus:a.attack,label:a.name+(row.mode>0?' · преимущество':row.mode<0?' · помеха':'')})-1
    if(has(c,'bless'))row.bless=groups.push({count:1,sides:4,label:'Благословение'})-1
  }
  const title=c.name+' · '+(rows.length===1?c.attacks[rows[0].index].name:'Атаки')
  return ask(h,d,target,tools,title,groups,values=>{
    const hits=[]
    const result=rows.map((row,i)=>{
      const a=c.attacks[row.index],dice=values[row.die]
      const face=row.mode<0?Math.min(...dice):Math.max(...dice)
      const bless=values[row.bless]?.[0]||0,total=face+a.attack+bless
      const crit=face===20,miss=face===1||!crit&&row.ac!=null&&total<row.ac
      const status=crit?'Критическое попадание':miss?'Промах':row.ac==null?'Сравните с КЗ цели':'Попадание'
      if(!miss)hits.push({...row,crit,i})
      return info(a.name+(row.ac!=null?' против КЗ '+row.ac:''),total)+'<small>к20 · '+dice.join(' / ')+' '+sign(a.attack)+
        (bless?' · Благословение +'+bless:'')+'</small><b>'+status+'</b>'
    }).join('')
    let damage=''
    if(mode==='single'&&hits.length){
      const hit=hits[0]
      damage=petButton((hit.crit?'critical:':'damage:')+hit.index,hit.crit?'Критический урон':'Бросить урон')+
        beastFollow14(h,d,hit.index,hit.crit,true)
    }else if(hits.length){
      const marks=hits.map(hit=>field('hit'+hit.i,'Урон · '+(hit.i+1)+'. '+c.attacks[hit.index].name+(hit.crit?' · критический':''),hit.crit||hit.ac!=null)).join('')
      // One triple per hit: sequence number, animal attack index, critical flag.
      const code=hits.map(hit=>''+hit.i+hit.index+Number(hit.crit)).join('')
      damage='<form class="stack">'+marks+'<div role="alert"></div>'+petButton('wounds:'+mode+':'+code,'Бросить урон попаданий')+'</form>'
    }
    return result+damage+masterOptions(d,mode)
  })
}

function damage(h,d,target,tools,mode,hits){
  const c=d.companion,groups=[]
  for(const hit of hits){
    const a=c.attacks[hit.index],roll=damageRoll(a.damage)||{count:0,bonus:Number(a.damage)}
    if(hit.crit)roll.count*=2
    hit.roll=roll
    if(roll.count)hit.die=groups.push(mode==='single'?roll:{...roll,label:a.name})-1
    if(has(c,'divine-favor'))hit.favor=groups.push({count:hit.crit?2:1,sides:4,label:'Божественное благоволение'})-1
  }
  return ask(h,d,target,tools,c.name+' · Урон',groups,values=>hits.map((hit,i)=>{
    const a=c.attacks[hit.index],dice=values[hit.die]||[],favor=values[hit.favor]||[]
    const total=Math.max(0,hit.roll.bonus+sum(dice))
    return info(a.name+' · '+a.type,total)+'<small>'+formula(hit.roll)+(dice.length?' · Кости '+dice.join(' + '):'')+'</small>'+
      (favor.length?info('Излучение · Божественное благоволение',sum(favor)):'')+
      beastFollow14(h,d,hit.index,hit.crit,true,hits[i+1])
  }).join('')+masterOptions(d,mode))
}

export function companionAction14(h,d,key,target,tools){
  const c=d.companion
  if(!c?.hp||!is14(h)||!d.classic||target?.disabled||target?.isConnected===false||
    h.choices.beastCompanion!==c.id||!companion14(h,d)?.hp)return
  const form=target?.form,fields=form?.elements
  if(key==='saves'||key==='save')return companionSaveAction14(h,d,key,target,tools,ask)
  if(key.startsWith('prey:'))return preyAction14(h,d,key,target,tools,true)
  if(key.startsWith('beast:'))return beastAction14(h,d,key,target,tools,true)
  if(key==='orders')return tools.show(heading,orderMenu(h,d))
  if(key==='spells'&&d.counts.ranger>=15)return tools.show('Общие заклинания',sharedMenu(h,d))
  const share=/^(share|unshare):([a-z-]+)$/.exec(key)
  if(share){
    const effect=companionSpells14(h,d).find(e=>e.id===share[2])
    if(!effect)return
    if(share[1]==='share'){
      if(!canOrder(h,d)||effect.companion===c.id||!fields)return
      if(!fields.near?.checked)return error(form,'Подтвердите выбор целей и расстояние при наложении.')
      effect.companion=c.id
    }else if(effect.companion===c.id)delete effect.companion
    else return
    return tools.done(c.name+' · '+spellLabel(effect))
  }
  const direct=/^(attack|damage|critical):(\d)$/.exec(key)
  if(direct){
    const index=Number(direct[2])
    if(!c.attacks[index])return
    return direct[1]==='attack'?attacks(h,d,target,tools,'single',[{index,mode:Number(has(c,'greater-invisibility'))}]):
      damage(h,d,target,tools,'single',[{index,crit:direct[1]==='critical'}])
  }
  const action=/^(plan|roll|wounds):(order|multi|alone|aloneMulti|reaction)(?::([0-9]{3}(?:[0-9]{3})?))?$/.exec(key)
  if(!action)return utility(h,d,key,form,tools.show)
  const [,verb,mode,code]=action,n=countFor(h,d,mode)
  if(!n||(verb==='wounds')!==!!code)return
  if(verb==='plan')return tools.show(c.name,attackPlan(h,d,mode,n))
  if(!fields)return
  if(verb==='wounds'){
    const hits=[]
    let last=-1
    for(const entry of code.match(/.../g)){
      const [i,index,crit]=[...entry].map(Number)
      if(i>=n||i<=last||crit>1||!c.attacks[index]||multi(mode)&&index!==i)return
      last=i
      if(fields['hit'+i]?.checked)hits.push({index,crit})
    }
    if(!hits.length)return error(form,'Отметьте попадания для броска урона.')
    return damage(h,d,target,tools,mode,hits)
  }
  if(self(mode)&&canOrder(h,d)&&!fields.absent?.checked)return error(form,'Подтвердите отсутствие следопыта.')
  const rows=[]
  for(let i=0;i<n;i++){
    const value=multi(mode)?String(i):fields['attack'+i]?.value
    if(!/^\d$/.test(value)||!c.attacks[value]||mode==='reaction'&&c.attacks[value].ranged)return
    const input=fields['ac'+i],ac=input?.value===''?null:input?.valueAsNumber
    if(input?.validity?.badInput||ac!==null&&(!Number.isInteger(ac)||ac<0||ac>99))return error(form,'Укажите целый КЗ от 0 до 99 или оставьте поле пустым.')
    const adv=has(c,'greater-invisibility')||fields['adv'+i]?.checked
    rows.push({index:Number(value),ac,mode:Number(!!adv)-Number(!!fields['dis'+i]?.checked)})
  }
  return attacks(h,d,target,tools,mode,rows)
}
