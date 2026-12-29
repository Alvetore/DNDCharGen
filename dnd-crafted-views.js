import {button,esc,info,link,formSelect} from './views.js'
import {equipment} from './catalog.js'
import {craftNames,brews,hops,stones,elixirs,focusPool,elixirEffect,brewDie,tinkersPool,tinkersItems} from './dnd-crafted.js'

const check=(name,label,checked=false)=>`<label class="row"><input type="checkbox" name="${name}" ${checked?'checked':''}>${esc(label)}</label>`
const act=(value,label,disabled=false)=>button('craftItem',label,'','small',value,disabled?'disabled':'')
const group=html=>'<form class="stack">'+html+'</form>'
const tools=label=>check('tools',label)
const slotList=(d,min)=>d.magic.slotPools.filter(s=>s.level>=min&&s.left).map(s=>[s.key,s.name+' · осталось '+s.left])
const tag=x=>stones.slice(2,8).includes(x)?'Сопротивление · '+x:x
const stack=items=>[...new Set(items)].map(x=>{
  const n=items.filter(v=>v===x).length
  return x+(n>1?' × '+n:'')
}).join(', ')
function summary(c,p,key){
  switch(key){
    case 'tinkersMagic':return c.tinkered.length?stack(c.tinkered)+' · до Долгого отдыха':''
    case 'stone':return c.stone?(c.stone.held?'При вас':'Передан')+' · спасбросок Телосложения · '+c.stone.effects.map(tag).join(' + '):''
    case 'elixir':return [stack(c.elixirs),c.pending?'Выберите эффект × '+c.pending:''].filter(Boolean).join(' · ')
    case 'brew':return [c.brew?'Во фляге · '+c.brew.effects.join(' + '):'',
      p.active.length?'Действует · '+p.active.join(' + ')+' · '+c.active.rounds+' р.':''].filter(Boolean).join(' · ')
    case 'atlas':return c.atlas?'Карт в комплекте · '+c.atlas.maps+(p.mapped?' · своя карта, +1к4 к инициативе':' · у союзников'):''
  }
}
export function craftedPanel(h,d,paper){
  const p=d.crafted
  if(!p)return ''
  return Object.keys(p.levels).map(key=>{
    const text=summary(h.crafted,p,key),ready=key==='tinkersMagic'?tinkersPool(d)?.left:h.crafted.ready.includes(key)
    if(paper)return text?info(craftNames[key],text):''
    return `<div class="between wrapRow"><div class="info">${link(p.keys[key],craftNames[key])}</div>
      ${button('craftMenu',ready?'Создать':text?'Управлять':'Открыть','sparkles','small',key,'aria-haspopup="dialog"')}</div>
      ${text?'<div class="info">'+esc(text)+'</div>':''}`
  }).join('')
}
function stoneMenu(c,d,ready){
  const p=d.crafted,stone=c.stone
  const list=p.stoneOptions.map(x=>[x,tag(x)])
  const options=formSelect('first','Преимущество',stone?.effects[0],list)+
    (p.stoneMax>1?formSelect('second','Второе, отличное от первого',stone?.effects[1]||'',[['','Без второго преимущества'],...list]):'')
  let html='<p>Камень служит фокусировкой Волшебника. Носитель владеет спасбросками Телосложения и получает выбранные преимущества.</p>'
  if(ready)html+=group(options+act('stone',stone?'Создать взамен прежнего':'Создать камень'))
  if(!stone)return html
  html+=act('transfer',stone.held?'Передать другому':'Вернуть себе')
  if(p.held.includes('Чувство вибрации'))html+=info('Чувство вибрации','30 фт.')
  html+='<details><summary>Изменить преимущества</summary>'+group(options+
    check('cast','Уже сотворено заклинание Преобразования с тратой ячейки')+act('transform','Изменить без повторной траты'))+'</details>'
  if(stone.held&&p.levels.stone>=14)html+=group(link('class/wizard#feature.transmuter.master-transmuter','Мастер преобразования')+
    formSelect('slot','Действие Магия · примените эффект к цели вручную','',[['','Камень рассыплется'],...slotList(d,7)])+
    act('master','Применить умение'))
  return html
}
function elixirMenu(c,d,ready){
  const list=elixirs.map(x=>[x,x+' · '+elixirEffect(d,x)])
  const effects=formSelect('first','Эффект',null,list)
  const slots=slotList(d,1)
  const alchemy=tools('Держу Инструменты алхимика')
  let html='<p>Бонусным действием выпейте эликсир или влейте его существу в пределах 5 фт. Оставшиеся флаконы исчезнут после Долгого отдыха.</p>'
  if(ready)html+=group(alchemy+act('batch','Создать после отдыха · '+d.crafted.batch+'к6'))
  if(c.pending)html+=group(info('На к6 выпало 6','Осталось выбрать · '+c.pending)+effects+act('choose','Заполнить флакон'))
  for(const name of new Set(c.elixirs)){
    const n=c.elixirs.filter(x=>x===name).length
    html+=group(info(name+' × '+n,elixirEffect(d,name))+`<input type="hidden" name="first" value="${esc(name)}">`+act('useElixir','Потратить один'))
  }
  return html+(slots.length?group('<h4>Действие Магия</h4>'+effects+formSelect('slot','Ячейка',null,slots)+alchemy+act('extra','Создать за ячейку')):'<p>Для дополнительного эликсира нужна свободная ячейка.</p>')
}
function brewMenu(c,d,ready){
  const p=d.crafted,pool=focusPool(d)
  let html='<p>Невыпитый отвар исчезнет после любого отдыха. Выпейте пинту за минуту. Новый отвар заменяет эффект предыдущего.</p>'
  if(ready)html+=group(formSelect('first','Отвар',null,p.brewOptions)+
    (p.brewMax===2?formSelect('second','Второй эффект той же пинты','',[['','Без второго эффекта'],...brews]):'')+
    tools('Держу Инструменты пивовара, есть бутылка или фляга')+
    (pool?.left?check('strong','На 8 ч за 1 очко сосредоточенности · осталось '+pool.left):'')+
    act('brew','Создать отвар'))
  if(c.brew)html+=group((c.brew.effects.includes('Небесный хмель')?
    formSelect('first','Сопротивление',hops[0],hops)+formSelect('second','Второе сопротивление',hops[1],hops):'')+
    act('drink','Выпить · '+(c.brew.strong?8:1)+' ч'))
  if(p.active.includes('Коричный дракон'))html+=info('Коричный дракон','Конус 30 фт. · Ловкость Сл '+(8+d.pb+d.mods[4])+' · 4к'+brewDie(d)+' Огнём')
  if(p.active.includes('Небесный хмель'))html+=info('Сопротивление',c.active.types.join(', '))
  if(p.active.includes('Укрепляющий бальзам'))html+=act('brewDie','При лечении +1к'+brewDie(d)+' · осталось '+c.active.dice,!c.active.dice)
  if(p.levels.brew>=11)html+=link('class/monk#feature.brews.Wizened Brewer','Искушённый хмелевар')
  if(p.active.length)html+=act('endBrew','Завершить действие отвара')
  return html
}
function atlasMenu(c,d,ready){
  const p=d.crafted
  let html='<p>Коснитесь каждого получателя. Карты существуют до создания нового комплекта или смерти Картографа.</p>'
  if(ready)html+=group(formSelect('maps','Число получателей, включая вас, если берёте карту',2,Array.from({length:p.atlasMax-1},(_,i)=>i+2))+
    check('held','Одна из карт у меня',true)+tools('Держу Инструменты картографа')+act('atlas',c.atlas?'Заменить весь комплект':'Создать комплект'))
  if(c.atlas){
    if(p.levels.atlas>=15)html+=link('class/artificer#feature.сartographer.superior-atlas','Превосходный атлас')+
      info('Убежище','При падении до 0 без мгновенной смерти · '+2*p.levels.atlas+' хитов и телепортация. Примените вручную.')
    if(p.mapped)html+=act('destroyOwn','Уничтожить свою карту')
    if(c.atlas.maps>Number(p.mapped))html+=act('destroyOther','Списать карту союзника')
  }
  return html
}
function tinkersMenu(c,d){
  const pool=tinkersPool(d)
  let html='<p>Действием Магия создайте одну вещь в свободном месте в пределах 5 фт. Вещь исчезнет после Долгого отдыха.</p>'
  if(pool?.left)html+=group(formSelect('first','Временный предмет',null,tinkersItems)+
    tools('Держу Инструменты ремонтника')+act('tinkersMagic','Создать · осталось '+pool.left+' из '+pool.max))
  else html+='<small>Применения восстановятся после Долгого отдыха.</small>'
  for(const name of new Set(c.tinkered)){
    const item=equipment.find(e=>e.name===name)
    const n=c.tinkered.filter(v=>v===name).length
    html+=group('<div class="between wrapRow">'+(item?link('equipment/'+item.id,name):esc(name))+' × '+n+
      '<input type="hidden" name="first" value="'+esc(name)+'">'+act('dropTinkered','Убрать один')+'</div>')
  }
  return html
}
const menus={stone:stoneMenu,elixir:elixirMenu,brew:brewMenu,atlas:atlasMenu,tinkersMagic:tinkersMenu}
export function craftedMenu(h,d,key,message){
  const c=h.crafted,p=d.crafted,ready=c.ready.includes(key)
  const text=summary(c,p,key)
  return `<div class="stack" data-craft="${key}">
    ${message?'<p role="status">'+esc(message)+'</p>':''}
    ${link(p.keys[key],'Правила умения')}${text?info('Сейчас',text):''}
    ${ready||key==='tinkersMagic'?'':'<small>Создание доступно при завершении '+(key==='brew'?'Короткого или Долгого':'Долгого')+' отдыха.</small>'}
    ${menus[key](c,d,ready)}</div>`
}
