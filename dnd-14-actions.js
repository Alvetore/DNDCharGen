import {is14,incapacitated} from './dnd-14.js'
import {changeHitPoints,missingHp,sign} from './rules.js'
import {superioritySides14} from './dnd-14-career.js'
import {maneuverSheet14} from './dnd-14-maneuvers.js'
import {martialButtons14,martialAction14} from './dnd-14-martial.js'
import {strikeOptions14} from './dnd-14-strike.js'
import {button,icon,info} from './views.js'

const powers=['wind','layOnHands','wholeness','inspire','superiority','adept','breath','channel']
const turn='Изгнание нежити'
const control=(key,label,icon,disabled=false)=>button('power14',label,icon,'small',key,disabled?'disabled':'')

function hasPower(d,id){
  // Clerics and paladins share the pool, but not the uses of Channel Divinity.
  return powers.includes(id)&&(id!=='channel'||d.counts.cleric>=2)&&(id!=='breath'||d.r.id==='dragonborn')
}

// The sheet holds a snapshot. Recheck the live character before committing a
// delayed die roll or a modal choice, including the case of two submissions.
function available(h,d,r){
  return is14(h)&&d.classic&&h.damage<d.hp&&!incapacitated(h)&&
    r.left>0&&r.left===r.max-(h.spent[r.key]||0)&&
    (r.key!=='channel'||h.path.filter(id=>id==='cleric').length===d.counts.cleric)&&
    (missingHp(h,d)>0||!['wind','wholeness'].includes(r.key))
}

export function actions14(h,d){
  const buttons=d.resources.filter(r=>hasPower(d,r.key)).map(r=>{
    if(r.key==='channel')return control(r.key,turn,'sparkles',!available(h,d,r))
    if(r.key==='breath')return control(r.key,r.name,'flame',!available(h,d,r))
    const healing=r.key==='wind'||r.key==='wholeness'||r.key==='layOnHands'
    const icon=healing?'heart':r.key==='inspire'?'sparkles':'dices'
    const amount=r.key==='wind'?' · 1к10 + '+d.counts.fighter:r.key==='wholeness'?' · '+3*d.counts.monk:''
    return control(r.key,r.name+amount,icon,!available(h,d,r))
  })
  return (buttons.length?'<div class="row wrapRow">'+buttons.join('')+'</div>':'')+maneuverSheet14(h,d)+martialButtons14(h,d)
}

// Resolving each creature belongs to the same use, even after spending the
// last charge. Keep the results in the dialog and out of the character file.
const turns=new WeakMap()
let turnNumber=0
const ratings=['0','1/8','1/4','1/2',...Array.from({length:30},(_,i)=>String(i+1))]
const modes={normal:'Обычный',advantage:'Преимущество',disadvantage:'Помеха'}
const turned='Нежить бежит от вас 1 минуту или до получения урона. Каждый ход она обязана удаляться как можно дальше. Она не может совершать реакции или добровольно перемещаться в точку в пределах 30 футов от вас. Действием она может только совершить Рывок или попытаться освободиться от эффекта, мешающего двигаться. Если бежать некуда, она может совершить Уклонение.'

function turnMenu({id,dc,limit}){
  return `<form class="stack" data-turn14="${id}">
    <b>Спасбросок Мудрости · Сл ${dc}${limit?' · уничтожение при ПО до '+limit:''}</b>
    <small>Заряд уже потрачен. Проверьте каждую цель один раз. Результаты видны до закрытия окна.</small>
    <label class="attune row"><input type="checkbox" name="eligible">Нежить находится в пределах 30 футов и видит или слышит вас</label>
    <small>Пропустите невосприимчивых к изгнанию. При сопротивлении изгнанию выберите преимущество. Преимущество и помеха вместе дают обычный бросок.</small>
    <div class="fields">
      <label class="field">Цель<input name="creature" maxlength="60" autocomplete="off" placeholder="Имя или номер"></label>
      <label class="field">Показатель опасности<span class="select"><select name="rating">
        <option value="">${limit?'Выберите ПО':'Необязательно'}</option>
        ${ratings.map(cr=>'<option>'+cr+'</option>').join('')}
      </select>${icon('chevron-down',15)}</span></label>
      <label class="field">Бонус спасброска Мудрости<input type="number" name="bonus" min="-999" max="999" step="1" value="0"></label>
      <label class="field">Бросок цели<span class="select"><select name="mode">
        ${Object.entries(modes).map(([v,label])=>'<option value="'+v+'">'+label+'</option>').join('')}
      </select>${icon('chevron-down',15)}</span></label>
    </div>
    ${control('channel:save','Бросить спасбросок цели','dices')}
    <details><summary>Итог спасброска уже известен</summary>
      <label class="field">Итог с учётом всех бонусов<input type="number" name="total" min="-999" max="9999" step="1"></label>
      ${control('channel:total','Сравнить итог со Сл','check')}
    </details>
    <div role="alert"></div><div role="log" aria-label="Результаты изгнания"></div>
    <details><summary>Как действует изгнание</summary><p>${turned}</p></details>
    ${button('close','Завершить','check')}
  </form>`
}

function turnSave(h,d,key,target,{askDice}){
  const cast=turns.get(h),form=target?.form,fields=form?.elements
  const current=()=>cast&&turns.get(h)===cast&&form?.dataset?.turn14===cast.id&&
    target.isConnected!==false&&!target.disabled&&form.closest?.('dialog')?.open!==false&&
    is14(h)&&d.classic&&h.spent.channel===cast.spent&&
    h.path.filter(id=>id==='cleric').length===cast.level
  if(!fields||!current())return
  const error=text=>{form.querySelector('[role=alert]').textContent=text}
  const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
  const rating=fields.rating.value,number=cast.count+1
  if(!fields.eligible.checked)return error('Проверьте тип цели, расстояние и возможность видеть или слышать жреца. Поставьте отметку, если цель подходит.')
  if((cast.limit||rating)&&!ratings.includes(rating))return error('Выберите показатель опасности цели.')
  const name=fields.creature.value.trim().slice(0,60)||'Цель '+number
  error('')
  function record(total,detail){
    if(!current()||cast.count>=number||!fields.eligible.checked)return
    const destroy=cast.limit&&ratings.indexOf(rating)<=ratings.indexOf(cast.limit)
    const outcome=total>=cast.dc?'Успех · без эффекта':destroy?'Провал · уничтожена':'Провал · изгнана'
    const log=form.querySelector('[role=log]')
    log.insertAdjacentHTML('afterbegin',info(name+(rating?' · ПО '+rating:''),
      detail+total+' против Сл '+cast.dc+' · '+outcome))
    log.firstElementChild?.scrollIntoView({block:'nearest'})
    cast.count=number
    fields.eligible.checked=false
    fields.creature.value=fields.total.value=''
  }
  if(key==='channel:total'){
    const total=fields.total.valueAsNumber
    if(!valid(total,-999,9999))return error('Введите целый итог спасброска от −999 до 9999.')
    return record(total,'Итог ')
  }
  const mode=fields.mode.value,bonus=fields.bonus.valueAsNumber
  if(!Object.hasOwn(modes,mode)||!valid(bonus,-999,999))return error('Выберите бросок и укажите целый бонус от −999 до 999.')
  const count=mode==='normal'?1:2
  return askDice(name+' · Мудрость Сл '+cast.dc,[{count,sides:20,bonus,label:modes[mode]}],next=>{
    if(!current()||cast.count>=number)return
    const faces=Array.from({length:count},()=>next(20))
    if(!faces.every(face=>valid(face,1,20)))return
    const face=mode==='advantage'?Math.max(...faces):Math.min(...faces)
    record(face+bonus,(count===2?modes[mode]+' '+faces.join(' / ')+' → ':'')+face+' '+sign(bonus)+' = ')
  })
}

function channel14(h,d,r,confirm,show,apply){
  const level=d.counts.cleric
  const dc=8+d.pb+d.mods[4]
  const limit=level>=17?'4':level>=14?'3':level>=11?'2':level>=8?'1':level>=5?'1/2':null
  if(confirm){
    if(!apply(turn+' · Сл '+dc+(limit?' · уничтожение при ПО до '+limit:'')))return
    const cast={id:String(++turnNumber),level,dc,limit,spent:h.spent.channel,count:0}
    turns.set(h,cast)
    return show(turn,turnMenu(cast))
  }
  return show(turn,`<div class="stack">
    <p>Действие · покажите священный символ и произнесите молитву. Каждая нежить в пределах 30 футов, которая видит или слышит вас, совершает <b>спасбросок Мудрости Сл ${dc}</b>.</p>
    ${limit?'<p><b>Уничтожение нежити.</b> При провале нежить с ПО '+limit+' или ниже мгновенно уничтожается.</p>':''}
    <p>При провале ${limit?'остальная ':''}нежить изгнана. ${turned}</p>
    <small>Божественный канал · ${r.left} / ${r.max} · восстановление после короткого или долгого отдыха</small>
    ${control('channel:turn','Изгнать · потратить 1 заряд','sparkles')}
  </div>`)
}

function breath14(h,d,r,roll,target,{askDice,show},apply){
  const {race,line}=h
  const sub=d.r.sub[line],ancestor=d.origin.ancestor||sub
  if(!sub||!ancestor?.area)return
  const choice=d.origin.groups.find(g=>g.key==='race.ancestor')
  const sameAncestor=()=>{
    if(!choice)return true
    const selected=h.choices[choice.key]
    return (choice.options.includes(selected)?selected:choice.options[0])===ancestor.name
  }
  if(!sameAncestor())return
  const fizban=sub.source==='FTD'
  const count=fizban?1+[5,11,17].filter(level=>d.level>=level).length:2+Math.floor((d.level-1)/5)
  const sides=fizban?10:6,dice=count+'к'+sides
  const dc=8+d.pb+d.mods[2]
  const element=ancestor.resist[0]
  const detail=`<p><b>${ancestor.name}</b> · ${element} · ${ancestor.area}</p>
    <p>Каждое существо в области совершает спасбросок ${ancestor.save} Сл ${dc}.</p>`
  if(!roll)return show(r.name,`<div class="stack">${detail}
    <p>${fizban?'В свой ход вместо одной атаки в рамках действия «Атака»':'Действие'} · ${dice} урона при провале, половина при успехе.</p>
    <small>${fizban?'Осталось применений '+r.left+' / '+r.max+' до продолжительного отдыха.':'Одно применение до короткого или долгого отдыха.'}</small>
    ${control('breath:roll','Применить и бросить '+dice,'dices')}
  </div>`)
  let resolved=false
  return askDice(r.name+' · '+element,[{count,sides}],next=>{
    if(resolved||target?.disabled||target?.isConnected===false||!available(h,d,r)||h.race!==race||h.line!==line||h.level!==d.level)return
    if(!sameAncestor())return
    const faces=Array.from({length:count},()=>next(sides))
    if(!faces.every(n=>Number.isInteger(n)&&n>=1&&n<=sides))return
    resolved=true
    const total=faces.reduce((sum,n)=>sum+n,0)
    if(!apply(r.name+' · применено'))return
    return show(r.name,`<div class="stack">
      <div class="diceResult row" role="status"><b>${total}</b><div>${dice} · ${faces.join(' + ')}
        <small>Урон при провале · ${element}</small></div></div>
      <p>При успехе · <b>${Math.floor(total/2)}</b> урона.</p>${detail}
    </div>`)
  })
}

function handsMenu(h,d,left){
  const limit=Math.min(missingHp(h,d),left)
  return `<form class="stack">
    <p>Действие · касание. В запасе ${left} хитов. Нежить и конструкты не получают лечение.</p>
    <label class="field">Сколько хитов восстановить
      <input name="amount" type="number" inputmode="numeric" min="1" max="${left}" step="1" value="${limit||1}" required>
    </label>
    <div role="alert"></div>
    <div class="row wrapRow">${control('layOnHands:self',limit?'Себе · до '+limit:'Хиты полные','heart',!limit)}
      ${control('layOnHands:ally','Союзнику','heart')}</div>
    <small>При лечении союзника спишется только ваш запас. Союзник отмечает лечение в своём листе.</small>
  </form>`
}

export function action14(h,d,key,target,{askDice,askTest,show,done}){
  if(target?.isConnected===false||target?.disabled)return
  if(key==='channel:save'||key==='channel:total')return turnSave(h,d,key,target,{askDice})
  if(key.startsWith('martial:'))return martialAction14(h,d,key.slice(8),target,{askDice,askTest,show,done,strikeOptions14})
  const id=key.split(':')[0]
  if(!hasPower(d,id))return
  const r=d.resources.find(row=>row.key===id)
  if(!r||!available(h,d,r))return
  function apply(message,cost=1,healing=0){
    if(!available(h,d,r)||cost>r.left)return
    if(healing){
      const restored=Math.min(missingHp(h,d),healing)
      if(!changeHitPoints(h,d,restored))return
      message+=' · восстановлено хитов '+restored
    }
    h.spent[id]=r.max-r.left+cost
    done(message)
    return true
  }
  switch(key){
    case 'channel':
    case 'channel:turn':return channel14(h,d,r,key==='channel:turn',show,apply)
    case 'breath':
    case 'breath:roll':return breath14(h,d,r,key==='breath:roll',target,{askDice,show},apply)
    case 'layOnHands':return show(r.name,handsMenu(h,d,r.left))
    case 'layOnHands:self':
    case 'layOnHands:ally':{
      const form=target?.form
      if(!form)return
      const amount=form.elements.amount.valueAsNumber
      const self=key==='layOnHands:self'
      const limit=self?Math.min(r.left,missingHp(h,d)):r.left
      if(!Number.isSafeInteger(amount)||amount<1||amount>limit){
        form.querySelector('[role=alert]').textContent=limit?'Введите целое число от 1 до '+limit+'.':'У вас полные хиты.'
        return
      }
      return self?apply(r.name,amount,amount):apply(r.name+' · союзнику +'+amount+' хитов',amount)
    }
    case 'wholeness':return apply(r.name,1,3*d.counts.monk)
    case 'inspire':
      return show(r.name,`<div class="stack"><p>Бонусным действием передайте кость другому существу в 60 футах, которое вас слышит. У него может быть только одна кость вдохновения.</p>
        <p>В течение 10 минут получатель может добавить её к проверке, атаке или спасброску до объявления результата.</p>
        <div class="row wrapRow">${control('inspire:give','Передать кость','sparkles')}
          ${control('inspire:roll','Бросить сейчас','dices')}</div></div>`)
    case 'inspire:give':return apply(r.name+' · кость передана на 10 минут')
    case 'wind':
    case 'inspire:roll':
    case 'superiority':
    case 'adept':{
      const {bard,fighter}=d.counts
      const sides=id==='wind'?10:id==='adept'?6:id==='superiority'?superioritySides14(fighter):
        bard>=15?12:bard>=10?10:bard>=5?8:6
      const bonus=id==='wind'?fighter:0
      if(id==='wind'&&d.effects.hope)return apply(r.name+' · Маяк надежды',1,10+bonus)
      return askDice(r.name,[{count:1,sides,bonus}],next=>{
        if(!available(h,d,r))return
        const face=next(sides)
        if(!Number.isInteger(face)||face<1||face>sides)return
        if(id==='wind')return apply(r.name+' · '+face+' + '+bonus,1,face+bonus)
        apply(r.name+' · выпало '+face)
      })
    }
  }
}
