import {is14,incapacitated} from './dnd-14.js'
import {advance14,breakInvisibility14} from './dnd-14-effects.js'
import {damageTypes} from './dnd-effects.js'
import {abilities,skills} from './dnd-skills.js'
import {changeHitPoints,missingHp,d20Test,sign} from './rules.js'
import {button,esc,icon} from './views.js'
import {spells14} from './dnd-14-spells.js'
import {career14} from './dnd-14-career.js'
import {theftLimit14,theftResult14} from './dnd-14-theft.js'

import {unarmed,technique,fangs} from './dnd-14-class-effects.js'
const melee=a=>a&&!a.blocked&&!a.item?.ranged&&!a.ranged&&!a.thrown&&a.damage!=='—'
const has=(d,id)=>d.jobs.some(j=>j.sub?.id===id)
const kiDc=d=>8+d.pb+d.mods[4]
export const evasion14=d=>d.counts.rogue>=7||d.counts.monk>=7||d.selected.hunterDefense==='Увёртливость'

const ready=(h,d)=>is14(h)&&d.classic&&h.damage<d.hp&&!incapacitated(h)
const pool=(d,key)=>d.resources.find(r=>r.key===key)
const canPay=(h,d,p,cost=p.cost)=>{
  if(!ready(h,d)||p.blocked)return false
  if(!cost)return true
  const r=pool(d,p.resource)
  return r?.left>=cost&&r.max-(h.spent[r.key]||0)===r.left
}
const go=(id,label,disabled=false,style='small')=>button('power14',label,'dices',style,'martial:'+id,disabled?'disabled':'')
const select=(name,label,rows)=>'<label class="field">'+label+'<span class="select"><select name="'+name+'">'+
  rows.map(([v,text])=>'<option value="'+esc(v)+'">'+esc(text)+'</option>').join('')+'</select>'+icon('chevron-down',15)+'</span></label>'
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
const amount=label=>'<label class="field">'+label+'<input name="amount" type="number" inputmode="numeric" min="1" max="9999" step="1" required></label>'
const saving=(d,stat)=>'Спасбросок '+stat+' · Сл '+kiDc(d)+'. '

// Build the same set of eligible features for rendering, confirmation and
// delayed rolls. Level thresholds refer to the class, proficiency to the hero.
function powers(h,d){
  const {barbarian:b,fighter:f,monk:m,rogue:r}=d.counts
  const rows=[]
  function add(id,name,detail,extra={}){
    const p={id,name,detail,resource:'ki',cost:0,...extra}
    if(p.filter&&!d.attacks.some(p.filter))p.blocked=true
    rows.push(p)
  }
  if(b>=2)add('reckless','Безрассудная атака','Заявите при первой атаке в свой ход. Выберите рукопашную атаку от Силы. До начала следующего хода атаки по вам совершаются с преимуществом.',
    {filter:a=>melee(a)&&a.stat===0,advantage:true})
  if(has(d,'berserker')){
    if(h.martial?.frenzy&&h.rage<10)add('frenzy','Атака в бешенстве','Бонусное действие в свой ход.',{filter:melee})
    if(b>=10)add('menace','Пугающее присутствие','Действие · видимая цель в 30 футах, которая видит или слышит вас. Спасбросок Мудрости · Сл '+(8+d.pb+d.mods[5])+'. При провале цель испугана до конца вашего следующего хода. При успехе повтор невозможен 24 часа.',{info:true})
    if(b>=14)add('retaliate','Ответный удар','Реакция на урон от существа в 5 футах. Атакуйте это существо в ближнем бою.',{filter:melee})
  }
  if(f>=2)add('surge','Всплеск действий','Ещё одно действие в свой ход. Только один всплеск за ход.'+
    (has(d,'eldritch')&&f>=15?' Магический рывок · можно телепортироваться на 30 футов в видимое свободное место.':''),{cost:1,resource:'surge'})
  if(f>=9)add('indomitable','Несгибаемый','Перебросьте проваленный спасбросок. Используйте новый результат.',{cost:1,resource:'indomitable',save:true})
  if(f>=18&&has(d,'champion')){
    const max=d.shape?.hp??d.hp,missing=missingHp(h,d)
    const healing=Math.min(missing,Math.max(0,5+d.mods[2]))
    add('survivor','Уцелевший','В начале своего хода, пока у вас от 1 до '+Math.floor(max/2)+' хитов, восстановите '+healing+' хитов. Применяйте один раз за ход.',
      {healing,blocked:missing*2<max||missing>=max||!healing})
  }
  if(f>=7&&has(d,'eldritch'))add('warMagic',f>=18?'Улучшенная боевая магия':'Боевая магия',
    'Бонусная атака оружием после того, как вы действием применили '+(f>=18?'заклинание.':'заговор.'),{filter:a=>!a.blocked&&!!a.item?.weapon})
  if(r>=5||d.selected.hunterDefense==='Невероятное уклонение')add('uncanny','Невероятное уклонение',
    'Реакция · видимый противник попал по вам атакой. Уменьшите её урон вдвое.',{defense:true})
  if(evasion14(d))add('evasion','Увёртливость',
    'Только если успех спасброска Ловкости обычно оставляет половину урона. При успехе урона нет, при провале остаётся половина.',{defense:true})
  if(has(d,'thief')&&r>=9)add('sneak','Высокая скрытность','Перемещение в этом ходу не превышает половины скорости · '+Math.floor(d.speed/2)+' футов. Проверка Скрытности с преимуществом.',{advantage:true})
  if(has(d,'assassin')){
    add('assassinate','Ликвидация','Преимущество против цели, которая ещё не ходила в бою. Попадание по застигнутой врасплох цели критическое.',{filter:a=>!a.blocked,advantage:true})
    if(r>=17)add('deathStrike','Смертельный удар','При попадании по застигнутой врасплох цели · спасбросок Телосложения Сл '+(8+d.pb+d.mods[1])+'. При провале удвойте полный урон атаки.')
  }
  if(r>=13&&has(d,'trickster'))add('trick','Многогранный ловкач','Бонусным действием отвлеките противника в 5 футах от волшебной руки. Атакуйте его с преимуществом до конца своего хода.',{filter:a=>!a.blocked,advantage:true})
  if(r>=17&&has(d,'trickster'))add('spellThief','Похититель заклинаний','Реакция сразу после заклинания, нацеленного на вас или включившего вас в область действия. Заклинатель совершает спасбросок своей заклинательной характеристикой, Сл '+(8+d.pb+d.mods[3])+'. При провале эффект на вас отменяется. Можно похитить заклинание любого класса с 1-го по '+theftLimit14(d)+'-й круг на 8 часов.',{resource:'spellThief',cost:1})
  if(r>=20)add('luck','Удача','После промаха считайте атаку попаданием или замените к20 проваленной проверки характеристики на 20.',{resource:'luck',cost:1})
  if(m>=2){
    add('flurry','Шквал ударов','Сразу после действия Атака сделайте два безоружных удара бонусным действием.',{cost:1,blocked:!d.attacks.some(unarmed)})
    add('dodge','Терпеливая оборона','Уклонение бонусным действием до начала следующего хода. Преимущество на спасброски Ловкости. Атаки видимых противников по вам с помехой.',{cost:1,blocked:!d.speed||!!h.martial?.dodge})
    add('step','Поступь ветра','Бонусное действие · Отход или Рывок (ещё '+d.speed+' футов). До конца хода дальность прыжков удвоена.',{cost:1,blocked:!!h.martial?.step})
  }
  if(m>=3)add('deflect','Отражение снарядов','Реакция на попадание дальнобойной атакой оружием. Снижение урона · 1к10 + Ловкость + уровень монаха.',{defense:true})
  if(m>=4)add('fall','Медленное падение','Реакция · уменьшите урон падения на '+5*m+'.',{defense:true})
  if(m>=5)add('stun','Ошеломляющий удар',saving(d,'Телосложения')+'При провале после рукопашного попадания цель ошеломлена до конца вашего следующего хода.',{cost:1})
  if(m>=7)for(const [state,label] of [['frightened','испуг'],['charmed','очарование']]){
    if(h.conditions.includes(state))add(state,'Спокойствие разума · '+label,'Действием завершите один эффект, вызывающий '+label+'.',{state})
  }
  if(m>=14)add('diamond','Алмазная душа','Перебросьте проваленный спасбросок. Используйте новый результат.',{cost:1,save:true})
  if(m>=18)add('empty','Пустое тело','Действие · на минуту станьте невидимым. Получите сопротивление всем типам урона, кроме силового.',{cost:4})
  if(has(d,'open')&&m>=17){
    add('palm','Дрожащая ладонь','При безоружном попадании начните вибрацию на '+m+' дней. Можно поддерживать её только на одной цели. Отметьте цель и срок в заметках.',{cost:3})
    add('release','Завершить вибрацию','Действие на том же плане. '+saving(d,'Телосложения')+'При провале у цели остаётся 0 хитов, при успехе она получает 10к10 некротического урона.',{dice:10})
  }
  if(has(d,'shadow')){
    if(m>=6)add('shadow','Шаг тени','Бонусное действие · телепортируйтесь на 60 футов между затенёнными местами. Следующая рукопашная атака в этом ходу с преимуществом.',{filter:melee,advantage:true})
    if(m>=17)add('opportunist','Оппортунист','Реакцией атакуйте существо в 5 футах, по которому только что попал другой атакующий.',{filter:melee})
  }
  if(has(d,'elements')){
    if(technique(d,'Водяной кнут'))add('water','Водяной кнут',saving(d,'Ловкости')+'Цель в 30 футах. При провале сбейте с ног или притяните до 25 футов. При успехе половина урона без перемещения.',{cost:2,dice:3,boost:true})
    if(technique(d,'Кулак несжатого воздуха'))add('air','Кулак несжатого воздуха',saving(d,'Силы')+'Цель в 30 футах. При провале можно оттолкнуть на 20 футов и сбить с ног. При успехе половина урона без перемещения.',{cost:2,dice:3,boost:true})
    if(technique(d,'Формирование текущей реки'))add('river','Формирование текущей реки','Действие · измените воду или лёд в квадрате со стороной до 30 футов в пределах 120 футов.',{cost:1})
    if(technique(d,fangs)){
      add('fangs',fangs,'При действии Атака увеличьте досягаемость безоружных ударов на 10 футов и замените урон на огонь до конца хода.',{cost:1,blocked:!!h.martial?.fangs})
      if(h.martial?.fangs)add('fire','Огненный удар','При безоружном попадании нанесите дополнительно 1к10 огнём.',{cost:1,dice:1})
    }
  }
  return rows
}

export function martialButtons14(h,d){
  const list=powers(h,d)
  if(!list.length)return ''
  const info=[]
  const ki=pool(d,'ki')
  if(ki)info.push('Ци '+ki.left+' / '+ki.max+' · Сл '+kiDc(d))
  const state=h.martial||{}
  const timers=[state.empty&&'Пустое тело · раундов '+state.empty,state.dodge&&'Уклонение · до следующего хода',
    state.fangs&&'Огонь · до конца хода',state.step&&'Поступь ветра · прыжки ×2 до конца хода'].filter(Boolean)
  const round=timers.length?'<p>'+timers.join(' · ')+'</p>'+go('round','Прошёл раунд'):''
  return round+'<details class="track14"><summary>Боевые умения'+(info.length?' · '+info.join(' · '):'')+icon('chevron-down',15)+'</summary>'+
    '<div class="row wrapRow">'+list.map(p=>go(p.id,p.name+(p.cost&&p.resource==='ki'?' · '+p.cost+' ци':''),!canPay(h,d,p))).join('')+'</div></details>'
}

export function martialHit14(h,d,i,critical){
  const a=d.attacks[i]
  if(!a||a.blocked||!ready(h,d))return ''
  const buttons=[]
  if(melee(a)&&d.counts.monk>=3){
    const hit='|'+i+'|'+(critical?1:0)
    const ki=pool(d,'ki')
    if(ki?.left&&d.counts.monk>=5)buttons.push(go('stun'+hit,'Ошеломляющий удар · Сл '+kiDc(d)))
    if(unarmed(a)&&ki?.left>=3&&has(d,'open')&&d.counts.monk>=17)buttons.push(go('palm'+hit,'Дрожащая ладонь · 3 ци'))
    if(unarmed(a)&&ki?.left&&h.martial?.fangs)buttons.push(go('fire'+hit,'Огненный удар · '+(critical?2:1)+'к10'))
  }
  if(has(d,'assassin')&&d.counts.rogue>=17)buttons.push(go('deathStrike','Смертельный удар · если цель застигнута врасплох'))
  if(melee(a)&&h.rage&&d.selected.attune==='Волк')buttons.push('<small>Волк · бонусным действием можно сбить с ног цель не крупнее Большой.</small>')
  return buttons.join('')
}

const attackRows=(d,filter)=>d.attacks.flatMap((a,i)=>filter(a)?[[i,a.name+' · '+sign(a.attack)]]:[])
const choices=names=>names.map((name,i)=>[i,name])
const pick=(fields,key,list)=>list.find(([id])=>String(id)===fields?.[key]?.value)?.[0]
const number=field=>Number.isSafeInteger(field?.valueAsNumber)&&field.valueAsNumber>=1&&field.valueAsNumber<=9999?field.valueAsNumber:null

function menu(h,d,p,critical,hit){
  const {id}=p
  let body='',label='Применить'
  if(p.cost)body+='<small>Расход · '+p.cost+' из '+pool(d,p.resource).left+(p.resource==='ki'?' ци':'')+'</small>'
  if(p.filter){
    body+=select('weapon','Атака',attackRows(d,p.filter))
    if(id==='assassinate')body+=check('surprised','Цель застигнута врасплох')
    label='Бросить атаку'
  }else if(p.save){
    body+=select('stat','Спасбросок',choices(abilities))+check('magic','Против магии')
    label='Перебросить'
  }else if(p.defense){
    body+=amount('Входящий урон до сопротивлений')
    if(id==='evasion')body+=check('passed','Спасбросок успешен')
    const types=id==='fall'?['Дробящий']:['',...damageTypes]
    body+=select('type','Тип урона',types.map(t=>[t,t||'Без сопротивления']))+
      select('source','Источник',[['','Другое'],['mundane','Немагическая атака'],['spell','Заклинание']])+
      check('apply','Учесть оставшийся урон на листе')
    label=id==='deflect'?'Бросить к10':'Рассчитать'
  }else if(id==='luck'){
    const options=[...attackRows(d,a=>!a.blocked).map(([i,text])=>['hit'+i,'Попадание · '+text]),
      ...abilities.map((name,i)=>['stat'+i,'Проверка · '+name]),...skills.map((name,i)=>['skill'+i,name])]
    body+=select('luck','Исправить результат',options)
  }else if(id==='spellThief'){
    const list=spells14.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(s=>[s.id,s.name+' · '+(s.level?s.level+' ур.':'заговор')])
    body+=select('theftSpell','Заклинание противника',[['','Выберите заклинание'],...list])+
      select('theftLevel','Круг применения',[['base','Базовый круг'],...Array.from({length:9},(_,i)=>[i+1,i+1+' ур.'])])+
      select('theftSave','Спасбросок заклинателя',[['','Выберите результат'],['failed','Провал'],['passed','Успех']])+
      '<small>Укажите круг, на котором противник применил заклинание. Попытка тратится даже при успехе его спасброска.</small>'
    label='Потратить реакцию и применение'
  }else if(id==='deathStrike')body+=amount('Суммарный урон попадания до сопротивлений')
  else if(p.boost){
    const left=pool(d,'ki').left
    body+=select('extra','Потратить дополнительные очки ци',Array.from({length:left-1},(_,n)=>[n,'+'+n+' ци · '+(3+n)+'к10']))
  }else if(id==='fire')body+=critical?'<b>Критическое попадание · 2к10</b>':hit?'':check('critical','Критическое попадание')
  if(id==='flurry'&&has(d,'open'))body+='<small>'+openHand(d)+'</small>'
  const submit=go(id+':use'+(hit||(critical?':critical':'')),label,false,'primary')
  return '<form class="stack"><p>'+p.detail+'</p>'+body+'<div role="alert"></div>'+(p.info?'':submit)+'</form>'
}

function openHand(d){
  return 'При каждом попадании Шквалом выберите один эффект. Цель не может реагировать до конца вашего следующего хода, падает ничком при провале спасброска Ловкости или отталкивается на 15 футов при провале спасброска Силы. Сл '+kiDc(d)+'.'
}

function hitDamage(d,i,critical){
  const a=d.attacks[i]
  return /[кd]/.test(a.damage)?button('damageRoll',(critical?'Крит. урон':'Урон')+' · '+a.damage,'dice-5','small',i,critical?'data-critical':''):
    '<small>Урон · '+esc(a.damage)+'</small>'
}

function hitOptions(h,d,i,critical,total,tools){
  return hitDamage(d,i,critical)+tools.strikeOptions14(h,d,i,critical,total)
}

function result(total,detail){
  return '<div class="diceResult row" role="status"><b>'+total+'</b><div>'+detail+'</div></div>'
}

function incoming(h,d,p,fields,tools,commit,pending){
  const n=number(fields.amount)
  if(!n||!['',...damageTypes].includes(fields.type?.value))return false
  const deflect=p.id==='deflect',bonus=d.mods[1]+(d.counts.monk||0)
  const finish=face=>{
    if(!commit())return
    const left=deflect?Math.max(0,n-Math.max(0,face+bonus)):p.id==='fall'?Math.max(0,n-5*d.counts.monk):
      p.id==='evasion'&&fields.passed?.checked?0:Math.floor(n/2)
    let text='Урон до сопротивлений · '+n+' → '+left
    if(deflect)text+=' · к10 выпало '+face+', модификатор '+sign(bonus)
    if(left&&fields.apply?.checked){
      const hp=d.hp-h.damage+h.temp+(h.shape?.hp||0),ward=h.spent.ward||0
      changeHitPoints(h,d,-left,false,fields.type.value,fields.source?.value)
      const loss=hp-(d.hp-h.damage+h.temp+(h.shape?.hp||0)),absorbed=(h.spent.ward||0)-ward
      if(absorbed)text+=' · барьер поглотил '+absorbed
      text+=' · потеряно хитов с учётом временных '+loss
      tools.done('Урон учтён')
    }
    const caught=deflect&&!left?'<p>Если снаряд можно удержать одной свободной рукой, его можно метнуть той же реакцией. Дистанция 20 / 60 футов.</p>'+
      go('return','Метнуть снаряд · 1 ци',!pool(d,'ki')?.left):''
    tools.show(p.name,result(left,text)+caught)
  }
  if(deflect)tools.askDice(p.name,[{count:1,sides:10,bonus}],next=>{
    if(!pending())return
    const face=next(10)
    if(Number.isInteger(face)&&face>=1&&face<=10)finish(face)
  })
  else finish(0)
  return true
}

function rollCheck(h,d,p,fields,tools,commit,pending){
  const {id}=p
  let kind,key
  if(p.save){
    kind=fields.magic?.checked?'magicSave':'saveRoll'
    key=pick(fields,'stat',choices(abilities))
  }else if(id==='sneak'){
    kind='skill'
    key='Скрытность'
  }else if(id==='return'){
    kind='strike'
    key={stat:1,attack:d.pb+d.mods[1],ranged:true}
  }else{
    kind='attack'
    key=pick(fields,'weapon',attackRows(d,p.filter))
  }
  if(key==null||!tools.askTest)return
  const stats=p.advantage?{...d,bonuses:[...d.bonuses,{kind:'custom',name:p.name,mode:'adv',scope:kind,skill:key}]}:d
  const surprised=id==='assassinate'&&fields.surprised?.checked
  return tools.askTest(p.name,{kind,key},(next,current=stats)=>{
    if(!pending())return
    const check=d20Test(current,kind,key,next)
    if(check.autoFail||!check.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=20)||!commit())return
    const attack=kind==='attack'||kind==='strike'
    const critical=attack&&!check.miss&&(check.critical||surprised)
    if(attack)breakInvisibility14(h)
    if(attack||p.cost)tools.done(p.cost?p.name+' · потрачено '+p.cost:'')
    const detail='к20 · '+check.rolls.join(' / ')+' '+sign(check.modifier)+'<small>'+esc(check.notes.join(' · '))+'</small>'
    const message=check.miss?'Промах':critical?'При попадании нанесите критический урон':attack?'Сравните итог с КЗ цели.':''
    let more=''
    if(!check.miss&&kind==='attack')more=hitOptions(h,d,key,critical,check.total,tools)
    if(!check.miss&&kind==='strike')more='<p>При попадании можно использовать кость боевых искусств · '+(critical?2:1)+'к'+d.martialDie+sign(d.mods[1])+'.</p>'
    return tools.show(p.name,result(check.total,detail)+'<p>'+message+'</p>'+more)
  },stats)
}

export function martialAction14(h,d,key,target,tools){
  const match=/^(\w+)(?::(use|critical)(:critical)?)?(\|(\d{1,3})\|([01]))?$/.exec(key)
  if(!ready(h,d)||!match||target?.disabled||target?.isConnected===false)return
  const [,id,verb,flag,hit,index,crit]=match
  if((flag||verb==='critical')&&(id!=='fire'||hit)||(id==='return'||id==='round')&&verb)return
  let follow=''
  if(hit){
    const a=d.attacks[+index]
    if(!['stun','fire','palm'].includes(id)||!melee(a)||id!=='stun'&&!unarmed(a))return
    follow=hitDamage(d,+index,crit==='1')
  }
  if(id==='round'){
    if(h.martial?.empty||h.martial?.dodge||h.martial?.fangs||h.martial?.step){
      advance14(h,1)
      tools.done('Прошёл раунд')
    }
    return
  }
  const p=id==='return'&&d.counts.monk>=3?{id,name:'Ответный бросок',cost:1,resource:'ki'}:powers(h,d).find(p=>p.id===id)
  if(!p||!canPay(h,d,p))return
  if(id!=='return'&&verb!=='use')return tools.show(p.name,menu(h,d,p,verb==='critical'||crit==='1',hit))
  const form=target?.form,fields=form?.elements
  if(!fields&&id!=='return')return
  const error=()=>{form.querySelector('[role=alert]').textContent='Укажите целое число от 1 до 9999.'}
  const boost=p.boost?Number(fields.extra?.value):0
  if(!Number.isSafeInteger(boost)||boost<0||!canPay(h,d,p,p.cost+boost))return
  const selection=()=>JSON.stringify([h.path,h.subclasses,h.choices])
  const initial=selection()
  let used=false
  const pending=()=>!used&&canPay(h,d,p,p.cost+boost)&&target?.isConnected!==false&&!target?.disabled&&
    selection()===initial&&h.shape?.id===d.shape?.id&&(id!=='fire'||h.martial?.fangs)
  const commit=()=>{
    if(!pending())return false
    if(p.cost)h.spent[p.resource]=(h.spent[p.resource]||0)+p.cost+boost
    used=true
    return true
  }
  if(p.filter||p.save||id==='sneak'||id==='return')return rollCheck(h,d,p,fields,tools,commit,pending)
  if(p.defense){
    if(!incoming(h,d,p,fields,tools,commit,pending))error()
    return
  }
  if(p.dice){
    const count=id==='fire'&&(flag||crit==='1'||!hit&&fields.critical?.checked)?2:p.dice+boost
    return tools.askDice(p.name,[{count,sides:10}],next=>{
      if(!pending())return
      const rolls=Array.from({length:count},()=>next(10))
      if(!rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=10)||!commit())return
      const sum=rolls.reduce((a,b)=>a+b,0)
      const detail=count+'к10 · '+rolls.join(' + ')+(p.boost?' · дробящий, при успехе '+Math.floor(sum/2):id==='fire'?' · огонь':' · некротический')
      if(p.cost)tools.done(p.name+' · потрачено ци '+(p.cost+boost))
      tools.show(p.name,result(sum,detail)+'<p>'+p.detail+'</p>'+follow)
    })
  }
  if(id==='deathStrike'){
    const n=number(fields.amount)
    if(!n)return error()
    return tools.show(p.name,result(2*n,'При провале спасброска · '+n+' × 2')+'<p>'+p.detail+'</p>')
  }
  if(id==='spellThief'){
    const current=career14(h,h.scores)
    if(current.counts.rogue!==d.counts.rogue||theftLimit14(current)!==theftLimit14(d))return
    const outcome=theftResult14(current,fields.theftSpell?.value,fields.theftLevel?.value,fields.theftSave?.value)
    if(!outcome)return
    if(outcome.error){
      form.querySelector('[role=alert]').textContent=outcome.error
      return
    }
    if(!commit())return
    const {spell,level,cancelled,theft}=outcome
    if(theft)h.theft=theft
    const effect=cancelled?'Спасбросок провален. Эффект на вас отменён. Другие цели не защищены.':
      'Спасбросок успешен. Примените эффект обычным образом.'
    const detail=theft?'Следующие 8 часов вы можете применять заклинание из списка плута за ячейки, используя Интеллект. Противник на это время теряет возможность его применять.':
      !cancelled?'Заклинание не похищено.':level?'Круг применения выше доступного. Заклинание не похищено.':'Заговор нельзя похитить.'
    tools.done('Реакция использована · восстановление после долгого отдыха')
    return tools.show(p.name,'<p><b>'+esc(spell.name)+' · '+(level?level+' ур.':'заговор')+'</b></p><p>'+effect+'</p><p>'+detail+'</p>')
  }
  if(id==='luck'){
    const match=/^(hit|stat|skill)(\d+)$/.exec(fields.luck?.value)
    if(!match)return
    const i=+match[2]
    let html
    if(match[1]==='hit'){
      if(!d.attacks[i]||d.attacks[i].blocked)return
      html='<p>Промах превращён в обычное попадание.</p>'+hitOptions(h,d,i,false,undefined,tools)
    }else{
      const stat=match[1]==='stat',name=(stat?abilities:skills)[i]
      if(!name)return
      const mod=stat?d.checks[i]:d.skillBonus[name]
      html=result(20+mod,name+' · 20 '+sign(mod))+'<p>Сохраните дополнительные кости исходной проверки.</p>'
    }
    if(!commit())return
    tools.done('Удача использована')
    return tools.show(p.name,html)
  }
  if(!commit())return
  if(p.healing)changeHitPoints(h,d,p.healing)
  if(p.state)h.conditions=h.conditions.filter(s=>s!==p.state)
  if(['dodge','empty','fangs','step'].includes(id))h.martial={...h.martial,[id]:id==='empty'?10:1}
  tools.done(p.name+(p.cost?' · потрачено '+p.cost:''))
  if(id==='flurry'){
    const i=d.attacks.findIndex(unarmed)
    return tools.show(p.name,'<p>'+p.detail+'</p>'+button('attack','Безоружный удар','dices','primary',i)+
      '<p>Для второго удара повторите бросок атаки без новой траты ци.</p>'+(has(d,'open')?'<p>'+openHand(d)+'</p>':''))
  }
  if(id==='stun'||id==='palm')tools.show(p.name,'<p>'+p.detail+'</p>'+follow)
}
