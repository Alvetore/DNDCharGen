import {button,esc,icon} from './views.js'
import {dice} from './rules.js'
import {items} from './red-market.js'
import {types,typeName,model,makers,patterns,grades,gradeFor,tableIndex,modTable,modsFor,fits,rollType,rollMod,gunName,randomGun,gunInfo,buyGun} from './red-gun.js'

const act=(id,text,symbol='dices',style='small')=>button('redGun',text,symbol,style,id)
const choice=(key,title,options,value,die)=>`<div class="redGunRow">
  <label class="field"><span>${title}</span><span class="select"><select data-red-gun="${key}">
    ${options.map(([id,text])=>`<option value="${id}" ${id===value?'selected':''}>${esc(text)}</option>`).join('')}
  </select>${icon('chevron-down',15)}</span></label>${act(key,'к'+die)}</div>`
const ranges=table=>table.map(([end,label],i)=>{
  const start=(table[i-1]?.[0]||0)+1
  return [i,(start===end?end:start+'–'+end)+' · '+label]
})
export function gunView(h){
  const g=h.guns.draft
  const intro=`<div class="redRepRow">${act('random','Случайная модель')}${act('pick','Собрать вручную','settings-2')}
    ${button('redShop','Готовые модели','hand-coins','small','toggle')}</div>`
  return `<details class="redHub redGunMaker" data-red-gun-panel="main">
    <summary>Храм Тоггла · генератор оружия${icon('chevron-down',16)}</summary>
    <small>Interface · стр. 174–179. Выберите строку таблицы или бросьте кость. Изменения сохраняются в черновике.</small>
    ${intro}${g?preview(h,g):''}</details>`
}
function preview(h,g){
  const {weapon,part,mag,price,category}=gunInfo(g)
  const options=types.map((k,i)=>[k,(i<8?i+1:['9 · чёт','9 · нечёт','10 · 1–4','10 · 5–6'][i-8])+' · '+typeName(k)])
  const mods=modsFor(g.type).map(k=>{
    const faces=modTable(g.type).flatMap((key,i)=>key===k?[i+1]:[])
    const label=k==='hypoBayonet'?'1 · 6':k==='bayonet'?'1 · 1–5':faces.join('–')
    return [k,label+' · '+items.get(k+'.'+model(g.type)).name]
  })
  return choice('maker','Производитель',ranges(makers),g.maker,100)+
    (makers[g.maker][2]?`<small>${makers[g.maker][2]}</small>`:'')+
    choice('type','Тип оружия',options,g.type,10)+
    choice('grade','Качество',grades.map((k,i)=>[k,['1–3 · Низкое','4–5 · Обычное','6 · Отличное'][i]]),g.grade,6)+
    choice('mod','Модуль',mods,g.mod,modTable(g.type).length)+
    choice('pattern','Схема названия',ranges(patterns),g.pattern,100)+
    `<div class="redGunRow"><label class="field"><span>Название модели</span><input data-red-gun="name" maxlength="90" value="${esc(g.name)}"></label>
      ${act('name','Новое')}</div>
    <div class="redHqBlock">
      <b>${esc(makers[g.maker][1])} · ${typeName(g.type)}</b>
      <small>${weapon.skill} · ${weapon.dice}к6 · СКОР ${weapon.rof}${mag?' · магазин '+mag:''}
      ${g.grade==='low'?' · клин на 1':weapon.bonus?' · атака +1':''}</small>
      <small>${part.name} · ${part.tip}</small>
      ${weapon.price} + ${part.price} = <b>${price} eb</b> · ${category}
    </div><small>Покупка добавит оружие с установленным модулем. В кошельке <span data-gun-wallet>${h.money}</span> eb. Для возврата сначала снимите модуль.</small>
    <div class="redRepRow">${act('buy','Купить · '+price+' eb','hand-coins','primary')}${act('clear','Убрать черновик','x')}</div>`
}
export function changeGun(h,d,target,tools){
  const field=target.dataset.redGun,op=field||target.dataset.value
  const g=h.guns.draft
  function save(key,value){
    g[key]=value
    if(key==='type'&&!fits(value,g.mod))g.mod=modsFor(value)[0]
    if(key==='pattern')g.name=gunName(value,dice)
    tools.done()
  }
  if(op==='random')h.guns.draft=randomGun(dice)
  else if(op==='pick')h.guns.draft={maker:0,type:'pistol',grade:'normal',mod:'extended',pattern:0,name:gunName(0,dice)}
  else if(op==='clear')h.guns.draft=null
  else if(!g)return
  else if(field==='name'){
    const text=target.value.replace(/[\u0000-\u001f]/g,' ').trim()
    if(!text){target.value=g.name;return}
    target.value=text
    save('name',text)
    return
  }else if(field)return save(field,['maker','pattern'].includes(field)?+target.value:target.value)
  else if(op==='buy'){
    const error=buyGun(h,g)
    if(error)return tools.show('Храм Тоггла','<p>'+esc(error)+'</p>')
    return tools.done('В снаряжении · '+gunInfo(g).name)
  }else if(op==='name')return save('name',gunName(g.pattern,dice))
  else{
    const sides=op==='type'?10:op==='grade'?6:op==='mod'?modTable(g.type).length:100
    const roll=()=>tools.askDice(op==='mod'?'Модуль · только совместимые варианты':'Храм Тоггла',[{count:1,sides}],(next,manual)=>{
      const face=next(sides)
      if(op==='maker'||op==='pattern')return save(op,tableIndex(op==='maker'?makers:patterns,face))
      if(op==='grade')return save(op,gradeFor(face))
      function finish(extra){
        const take=s=>s===sides?face:extra(s)
        const value=op==='type'?rollType(take):rollMod(g.type,take)
        if(!value)return roll()
        save(op,value)
      }
      if(manual&&(op==='type'&&face>=9||op==='mod'&&sides===10&&face===1))
        return tools.askDice(op==='type'?'Уточните тип оружия':'Вид штыка',[{count:1,sides:6}],finish)
      finish(next)
    })
    return roll()
  }
  tools.done()
}
