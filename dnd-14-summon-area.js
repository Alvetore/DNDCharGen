import {button,esc,info} from './views.js'
import {damageRoll} from './dnd-dice.js'
import {conjuredName14} from './dnd-14-summon-data.js'
import {saveFields14,readSave14} from './dnd-14-summon-check.js'
import {addTarget14,removeTarget14,waterSlots14} from './dnd-14-summon-targets.js'

// SRD 5.1. A breath and the same mephit's death burst can have different
// saves, damage types and outcomes. Only the shared damage is rolled once.
const cone='Конус 15 фт.',space='Все существа в пространстве элементаля'
const dex='Ловкости',str='Силы'
const actions=new Map([
  ['air-elemental',{name:'Вихрь',area:space,stat:str,dc:13,dice:'3к8+2',type:'дробящий',wind:true}],
  ['water-elemental',{name:'Захлёстывание',area:space,stat:str,dc:15,dice:'2к8+4',type:'дробящий',half:false,water:true}],
  ['dust-mephit',{name:'Ослепляющее дыхание',area:cone,stat:dex,dc:10,blind:true}],
  ['ice-mephit',{name:'Морозное дыхание',area:cone,stat:dex,dc:10,dice:'2к4',type:'холод'}],
  ['magma-mephit',{name:'Огненное дыхание',area:cone,stat:dex,dc:11,dice:'2к6',type:'огонь'}],
  ['steam-mephit',{name:'Паровое дыхание',area:cone,stat:dex,dc:10,dice:'1к8',type:'огонь'}]
])
const bursts=new Map([
  ['dust-mephit',{stat:'Телосложения',dc:10}],
  ['ice-mephit',{stat:dex,dc:10,dice:'1к8',type:'рубящий'}],
  ['magma-mephit',{stat:dex,dc:11,dice:'2к6',type:'огонь'}],
  ['steam-mephit',{stat:dex,dc:10,dice:'1к8',type:'огонь',half:false}],
  ['magmin',{stat:dex,dc:11,dice:'2к6',type:'огонь',ignite:true}]
])
const go=(key,label)=>button('conjuration14',label,'','small',key)
const active=target=>target&&!target.disabled&&target.isConnected!==false
const current=new WeakMap()
const snapshot=h=>JSON.stringify([h.conjuration,h.focus])
const sourceCreature=(h,ctx)=>ctx.source&&h.conjuration.groups[ctx.source.i].creatures[ctx.source.j]
const sizeField='<label class="field">Размер цели<select name="size">'+
  '<option value="small">Средний или меньше</option><option value="large">Большой</option>'+
  '<option value="huge">Огромный или больше</option></select></label>'

export function areaMenu14(t,i,j){
  const e=actions.get(t.form)
  if(!e)return ''
  const action=go('area:'+i+':'+j,e.name+' · '+(e.dice||'применить'))
  if(!e.water)return action
  const held=waterSlots14(t)
  const extra=held===2?'':'<label class="field">Кого ещё удерживает элементаль помимо отмеченных целей<select name="occupied">'+
    '<option value="0">Никого</option><option value="1">Одну цель Среднего размера или меньше</option>'+
    (held?'':'<option value="2">Большую цель или две цели поменьше</option>')+'</select></label>'
  return '<form class="stack">'+info('Занято мест по карточке',held+' из 2')+extra+action+'</form>'
}

export function deathBurst14(h,t){
  const burst=bursts.get(t.form)
  if(!burst||h.system!=='dnd5e14')return ''
  const e={...burst,name:'Взрыв при гибели',area:burst.ignite?'Радиус 10 фт.':'Радиус 5 фт.'}
  current.set(h,{e,before:snapshot(h)})
  return '<form class="stack featMenu14"><label class="attune row"><input type="checkbox" name="death">'+
    'Мастер подтвердил гибель существа. При исчезновении взрыв не происходит.</label>'+
    '<div role="alert"></div>'+go('zone:burst',e.name+' · '+e.area)+'</form>'
}

function draw(h,ctx,tools){
  const {e,rows,damage}=ctx
  const held=e.water&&sourceCreature(h,ctx).targets?.filter(t=>t.kind==='whelm').map(t=>t.name)
  const result=rows.length?rows.at(-1).html:''
  const previous=rows.length>1?'<details><summary>Предыдущие цели · '+(rows.length-1)+'</summary>'+
    rows.slice(0,-1).map(row=>row.html).join('')+'</details>':''
  return tools.show(e.name,'<div class="stack featMenu14 summon14"><b>'+e.area+'</b>'+damage+
    (e.ignite?'<small>Воспламеняются горючие предметы, которые никто не носит и не несёт.</small>':'')+
    (e.water?'<small>Можно удерживать одну Большую цель или две цели не крупнее Средней. Сначала проверьте уже захваченных под теми же именами. При успехе цель освобождается.</small>':'')+
    (held?.length?info('Удерживает по карточке',held.join(', ')):'')+
    previous+result+'<form class="stack"><label class="field">Имя или номер цели<input name="victim" maxlength="60" required></label>'+
    (e.water?sizeField:'')+saveFields14(e.stat,e.dc,e.type)+
    (e.water||e.blind?'<label class="attune row"><input type="checkbox" name="skipEffect">Не добавлять '+
      (e.water?'захват':'слепоту')+' на карточку при провале (иммунитет или решение мастера)</label>':'')+
    '<div role="alert"></div>'+
    go('zone:save','Спасбросок за цель')+'</form><small>Проверьте всех по очереди. Перенесите результаты на листы целей до закрытия окна.</small>'+
    go('zone:finish','Завершить')+'</div>')
}

function begin(h,e,tools,commit,source){
  const roll=e.dice&&damageRoll(e.dice)
  let used=false
  const finish=next=>{
    if(used)return
    const dice=roll?Array.from({length:roll.count},()=>next(roll.sides)):[]
    if(dice.some(n=>!Number.isInteger(n)||n<1||n>roll.sides)||!commit())return
    used=true
    const amount=dice.reduce((a,b)=>a+b,roll?.bonus||0)
    const damage=roll?info('Общий бросок · '+e.dice+' · '+e.type,amount)+
      '<small>Кости · '+dice.join(' + ')+(e.half===false?' · при успехе без урона':' · при успехе половина урона')+'</small>':''
    const ctx={e,amount,damage,source,rows:[],before:snapshot(h)}
    current.set(h,ctx)
    return draw(h,ctx,tools)
  }
  return roll?tools.askDice(e.name+' · общий урон',[roll],finish):finish()
}

export function startArea14(h,t,i,j,target,tools,commit){
  const e=actions.get(t.form)
  if(!e||!active(target)||h.system!=='dnd5e14'||h.conjuration?.groups[i]?.creatures[j]?.form!==t.form)return
  const occupied=e.water?target.form?.elements?.occupied?.value??'0':'0'
  if(!/^[012]$/.test(occupied)||e.water&&waterSlots14(t)+Number(occupied)>2)return
  return begin(h,e,tools,()=>active(target)&&commit(),{i,j,extra:Number(occupied)})
}

function consequence(ctx,t,name,size,pass,skip){
  const {e}=ctx
  if(e.water){
    const held=t.targets?.findIndex(p=>p.kind==='whelm'&&p.name.toLowerCase()===name.toLowerCase())??-1
    if(pass){
      if(held>=0)removeTarget14(t,held)
      return 'Цель вытолкнута из пространства элементаля.'+(held>=0?' Захват снят.':'')
    }
    if(held>=0)return 'Цель уже захвачена. Захват сохраняется.'
    if(skip)return 'Захват не добавлен.'
    if(size==='huge')return 'Цель слишком велика для захвата.'
    if(waterSlots14(t)+ctx.source.extra+(size==='large'?2:1)>2)return 'Захват занят другими целями.'
    return addTarget14(t,{kind:'whelm',name,size:size==='large'?3:2})||
      'Цель захвачена и опутана, не может дышать без водного дыхания. Освобождение Сл 14. Существо в 5 фт. может вытащить её действием, проверка Силы Сл 14. В начале каждого хода элементаля цель получает 2к8+4 дробящего урона. Захват записан на карточке.'
  }
  if(pass)return ''
  if(e.wind)return 'Цель отброшена на расстояние до 20 фт. в случайном направлении и сбита с ног. При ударе о препятствие добавьте 1к6 дробящего урона за каждые 10 фт. полёта. Если на пути другое существо, оно проходит спасбросок Ловкости Сл 13, при провале получает такой же урон и падает ничком.'
  if(e.blind){
    if(skip)return 'Слепота не добавлена.'
    return addTarget14(t,{kind:'blind',name})||
      'Цель ослеплена на минуту. Повторный спасбросок Ловкости Сл 10 в конце каждого своего хода при успехе снимает слепоту. Слепота записана на карточке.'
  }
  if(!e.dice)return 'Цель ослеплена на минуту. Повторный спасбросок '+e.stat+' Сл 10 в каждый свой ход при успехе снимает слепоту.'
  return ''
}

export function zoneAction14(h,d,key,target,tools){
  const ctx=current.get(h)
  const live=()=>ctx&&ctx===current.get(h)&&active(target)&&h.system==='dnd5e14'&&d.classic&&!d.sheep&&ctx.before===snapshot(h)
  if(!live())return
  const {e,rows}=ctx,fields=target.form?.elements
  if(key==='zone:finish'&&rows){
    current.delete(h)
    return tools.done('Проверено целей · '+rows.length)
  }
  if(!fields)return
  const fail=text=>{target.form.querySelector('[role=alert]').textContent=text}
  if(key==='zone:burst'&&!rows){
    if(!fields.death?.checked)return fail('Подтвердите гибель существа.')
    return begin(h,e,tools,live)
  }
  if(key!=='zone:save'||!rows)return
  const name=conjuredName14(fields.victim?.value),size=fields.size?.value
  if(!name||name.length>60)return fail('Укажите имя или номер цели до 60 знаков.')
  if(rows.some(r=>r.name===name.toLowerCase()))return fail('Эта цель уже проверена.')
  if(e.water&&!['small','large','huge'].includes(size))return fail('Укажите размер цели.')
  const test=readSave14(fields,e.stat,e.dc,e.type,e.half!==false)
  if(!test)return fail('Проверьте модификатор, режим броска и защиту цели.')
  const count=rows.length,skip=!!fields.skipEffect?.checked
  return tools.askDice(e.name+' · '+name,[test.group],next=>{
    if(!live()||rows.length!==count)return
    const result=test.resolve(next,ctx.amount)
    if(!result)return
    const row={name:name.toLowerCase()}
    // Saving a target recalculates the sheet, replacing all creature objects.
    const note=consequence(ctx,sourceCreature(h,ctx),name,size,result.pass,skip)
    if((e.water||e.blind)&&snapshot(h)!==ctx.before){
      tools.render?.()
      ctx.before=snapshot(h)
    }
    row.html='<div class="stack"><h4>'+esc(name)+'</h4>'+result.html+(note?'<small>'+esc(note)+'</small>':'')+'</div>'
    rows.push(row)
    return draw(h,ctx,tools)
  })
}
