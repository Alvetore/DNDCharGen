import {is14,incapacitated} from './dnd-14.js'
import {advance14,breakInvisibility14} from './dnd-14-effects.js'
import {stoneLevel14,stoneHolder14,stoneChoices14,canRetune14} from './dnd-14-stone.js'
import {button,esc,info} from './views.js'
import {changeHitPoints} from './rules.js'

const title='Камень преобразователя',master='Мастер преобразования'
const control=(key,label,disabled=false)=>button('stone14',label,'','small',key,disabled?'disabled':'')
const pick=(id,label)=>'<option value="'+id+'">'+esc(label)+'</option>'
const options=rows=>rows.map(([key,label])=>pick(key,label)).join('')
const valid=(h,d)=>is14(h)&&d.classic&&d.stone&&d.stone.level===stoneLevel14(h)&&
  d.stone.effect===h.stone?.effect&&d.stone.holder===h.stone?.holder&&
  !!d.stone.destroyed===!!h.stone?.destroyed&&!!d.stone.encumbered===!!h.stone?.encumbered
const ready=(h,d)=>valid(h,d)&&!d.stone.destroyed&&d.canAct&&h.damage<d.hp&&!incapacitated(h)&&!h.shape

export function stoneSpell14(h,d,spell){
  if(!d.stone?.active)return ''
  const choices=Object.entries(stoneChoices14).filter(([id])=>canRetune14(h,d,spell,id))
  if(!choices.length)return ''
  return `<label class="field"><span>${title} · сменить эффект при применении</span>
    <select name="stoneChoice14">${pick('','Оставить · '+stoneChoices14[d.stone.effect])}${options(choices)}</select>
    <small>Выбранное свойство заменит прежнее, когда заклинание будет наложено.</small></label>`
}

export function stoneControls14(h,d,paper=false){
  const s=d.stone
  if(!s)return ''
  const rows=[],buttons=[]
  const add=(key,label)=>{if(!paper)buttons.push(control(key,label,!ready(h,d)))}
  if(s.destroyed)rows.push('<small>Камень уничтожен. Новый можно создать после долгого отдыха.</small>')
  else{
    if(s.effect){
      rows.push(info('У кого камень',s.holder||'У вас'),info('Свойство',stoneChoices14[s.effect]))
      if(s.holder)rows.push('<small>Свойство действует на владельца. Он отмечает эффект на своём листе.</small>')
      else if(d.shape)rows.push('<small>Камень слился с обликом. Свойство временно не действует.</small>')
      else rows.push('<small>Смените свойство при наложении заклинания Преобразования от 1-го круга.</small>')
      if(s.load){
        const {weight,capacity}=s.load
        rows.push(info('Вес снаряжения',weight+' из '+capacity+' фнт.'))
        if(weight>capacity)rows.push('<small>Превышена грузоподъёмность. Прибавка к скорости не действует.</small>')
        else{
          rows.push('<small>Другие вещи, монеты и перегруз по дополнительному правилу отметьте вручную.</small>')
          if(s.encumbered)rows.push('<small>Перегруз · прибавка к скорости отключена.</small>')
          add('load',s.encumbered?'Снять перегруз':'Отметить перегруз')
        }
      }
      add(s.holder?'return':'give',s.holder?'Вернуть камень':'Передать камень')
      if(s.active&&s.level>=14)add('master',master)
    }else if(paper)rows.push('<small>Камень ещё не создан.</small>')
    add('create',(s.effect?'Заменить камень':'Создать камень')+' · 8 ч')
  }
  return `<section class="stack"><h3>${title}</h3>${rows.join('')}
    ${buttons.length?'<div class="row wrapRow">'+buttons.join('')+'</div>':''}</section>`
}

function createMenu(s){
  return `<form class="stack">
    <p>Посвятите созданию камня 8 часов. Время пройдёт и для других действующих эффектов. Это не восстанавливает ресурсы отдыха.</p>
    ${s.effect?'<p class="warning">Прежний камень потеряет силу'+(s.holder?', даже если он у другого существа':'')+'.</p>':''}
    <label class="field"><span>Свойство нового камня</span>
      <select name="property">${options(Object.entries(stoneChoices14))}</select></label>
    ${control('craft',s.effect?'Заменить прежний камень · 8 ч':'Подтвердить создание · 8 ч')}
  </form>`
}

const powers={
  transform:['Великое преобразование','За 10 минут работы измените немагический предмет, помещающийся в куб со стороной 5 футов. Новый предмет также немагический, близок по массе и размеру и стоит не дороже прежнего. Измените инвентарь вручную.'],
  self:['Панацея · себе','Полностью восстановите хиты, снимите отравление. Болезни, иные яды и проклятия вычеркните из записей.'],
  ally:['Панацея · касание союзника','Цель восстанавливает все хиты и избавляется от проклятий, болезней и ядов. Игрок обновляет свой лист.'],
  raise:['Возвращение к жизни','Касанием наложите «Оживление» без ячейки и записи в книге. Для заклинания нужен алмаз стоимостью не менее 500 зм. Компонент расходуется. Проверьте согласие души, срок смерти до 10 дней и остальные ограничения заклинания.'],
  youth:['Возвращение молодости','С согласия цели её видимый возраст уменьшится на 3к10 лет, минимум до 13 лет. Срок жизни и настоящий возраст сохраняются.']
}

function masterMenu(d){
  return `<form class="stack">
    <p>Действие · выберите одно свойство. Уничтоженный камень можно создать заново только после долгого отдыха.</p>
    ${Object.entries(powers).map(([id,[label,detail]])=>`<label>
      <span class="row"><input type="radio" name="power" value="${id}" ${id==='raise'&&!d.canCast?'disabled':''}>${label}</span>
      <small>${detail}</small></label>`).join('')}
    <label class="field"><span>Для омоложения · видимый возраст цели в годах</span>
      <input type="number" name="age" min="13" step="1" inputmode="numeric"></label>
    <label class="row"><input type="checkbox" name="confirm">Подтверждаю уничтожение камня</label>
    <div role="alert"></div>${control('consume','Применить и уничтожить')}
  </form>`
}

function invalid(form,message){
  const error=form?.querySelector?.('[role=alert]')
  if(error)error.textContent=message
}

function consume(h,d,form,readyNow,{askDice,show,done}){
  const fields=form?.elements
  const id=fields?.power?.value
  if(!Object.hasOwn(powers,id)||id==='raise'&&!d.canCast)return invalid(form,'Выберите доступное свойство.')
  if(!fields.confirm?.checked)return invalid(form,'Сначала подтвердите уничтожение камня.')
  const [name,detail]=powers[id],stone=h.stone
  function finish(extra=''){
    if(!readyNow()||h.stone!==stone||h.stone.holder)return
    if(id==='transform')advance14(h,100)
    if(id==='self'){
      const restored=h.damage
      if(restored&&!changeHitPoints(h,d,restored))return
      h.conditions=h.conditions.filter(key=>key!=='poisoned')
      extra=info('Восстановлено хитов',restored)
    }
    if(id==='raise')breakInvisibility14(h)
    h.stone={destroyed:true}
    done('Камень уничтожен')
    return show(name,'<div class="stack"><p>'+detail+'</p>'+extra+'<small>Создание нового камня доступно после долгого отдыха.</small></div>')
  }
  if(id!=='youth')return finish()
  const age=fields.age?.valueAsNumber
  if(!Number.isSafeInteger(age)||age<13)return invalid(form,'Укажите видимый возраст от 13 лет.')
  return askDice(name,[{count:3,sides:10}],next=>{
    if(!readyNow()||h.stone!==stone)return
    const faces=Array.from({length:3},()=>next(10))
    if(!faces.every(v=>Number.isSafeInteger(v)&&v>=1&&v<=10))return
    const years=faces.reduce((sum,n)=>sum+n,0)
    return finish(info('3к10',faces.join(' + ')+' = '+years)+info('Видимый возраст',Math.max(13,age-years)))
  })
}

const crafted=new WeakSet()
export function stone14(h,d,key,target,tools){
  const readyNow=()=>ready(h,d)&&!target?.disabled&&target?.isConnected!==false
  if(!readyNow())return
  const {done,show}=tools,s=d.stone,form=target?.form
  if(key==='create')return show(title,createMenu(s))
  if(key==='craft'){
    const effect=form?.elements?.property?.value
    if(crafted.has(d)||typeof effect!=='string'||!Object.hasOwn(stoneChoices14,effect))return
    crafted.add(d)
    advance14(h,4800)
    h.stone={effect,holder:''}
    return done('Создан камень · '+stoneChoices14[effect])
  }
  if(!s.effect)return
  if(s.holder){
    if(key!=='return')return
    h.stone={...h.stone,holder:''}
    return done('Камень снова у вас')
  }
  if(key==='give')return show(title,`<form class="stack">
    <p>Получатель отмечает свойство на своём листе. Пока камень у него, бонусы на вашем листе перестанут действовать.</p>
    <label class="field"><span>Имя или метка получателя</span><input name="recipient" maxlength="60" required></label>
    <div role="alert"></div>${control('transfer','Подтвердить передачу')}</form>`)
  if(key==='transfer'){
    const holder=stoneHolder14(form?.elements?.recipient?.value)
    if(!holder||holder.length>60||holder.toLowerCase()===stoneHolder14(h.name).toLowerCase())
      return invalid(form,'Укажите имя или метку другого существа до 60 символов.')
    h.stone={...h.stone,holder}
    return done('Камень передан · '+holder)
  }
  if(key==='load'&&s.load&&s.load.weight<=s.load.capacity){
    h.stone={effect:'speed',holder:'',...s.encumbered?{}:{encumbered:true}}
    return done(s.encumbered?'Перегруз снят':'Перегруз отмечен')
  }
  if(s.level<14||!s.active)return
  if(key==='master')return show(master,masterMenu(d))
  if(key==='consume')return consume(h,d,form,readyNow,tools)
}
