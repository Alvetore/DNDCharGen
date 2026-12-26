import {button,info,esc} from './views.js'
import {sign} from './rules.js'
import {is14,incapacitated} from './dnd-14.js'
import {companion14,readShape14} from './dnd-14-shape.js'
import {damageRoll,formula} from './dnd-dice.js'
import {capture14} from './dnd-14-prey.js'
import {beastEffects14 as effects} from './dnd-14-beast-effects.js'
import {captureFields14} from './dnd-14-prey-views.js'

function actor(h,d,pet){
  if(!is14(h)||!d.classic)return
  if(pet){
    const c=d.companion
    if(c?.hp&&c.id===h.choices.beastCompanion&&companion14(h,d)?.hp)return c
  }else if(d.canAct&&h.damage<d.hp&&!incapacitated(h)&&d.shape&&d.shape.id===readShape14(h,h.shape)?.id)return d.shape
}
const control=(pet,key,label)=>button(pet?'divine14':'shape14',label,'','small',(pet?'pet:':'')+'beast:'+key)
const effectName=e=>e.web?'Паутина':e.poison?(e.escape?'Яд и захват':'Яд'):e.escape?'Захват':e.run?'С разбега':'Сбивание с ног'

export function beastFollow14(h,d,index,critical,pet=false,next){
  const f=actor(h,d,pet)
  const e=f&&effects[f.id]?.[index],a=(pet?f?.attacks:d.attacks)?.[index]
  if(!e||!a?.natural||a.blocked&&!e.web||a.name!==f.attacks[index]?.name)return ''
  const tail=pet&&next&&effects[f.id][next.index]?':'+next.index+':'+Number(!!next.crit):''
  return control(pet,'open:'+f.id+':'+index+':'+Number(!!critical)+tail,effectName(e)+' · при попадании'+
    (f.attacks.length>1&&!e.web?' · '+a.name:''))
}

const check=(name,label,on=false)=>'<label class="attune row"><input type="checkbox" name="'+name+'"'+(on?' checked':'')+'>'+label+'</label>'
const modifier='<label class="field">Модификатор цели<input type="number" step="1" min="-99" max="99" name="modifier" value="0" required></label>'+
  '<div class="row wrapRow">'+check('adv','Преимущество')+check('dis','Помеха')+'</div>'
const defenses='<label class="field">Защита цели от яда<select name="defense"><option value="normal">Нет</option>'+
  '<option value="resist">Сопротивление</option><option value="immune">Иммунитет</option><option value="weak">Уязвимость</option></select></label>'
const skill='<label class="field">Проверка цели<select name="skill"><option>Атлетика</option><option>Акробатика</option></select></label>'
const save=e=>'Спасбросок '+(e.poison?'Телосложения':'Силы')+' · Сл '+e.dc
const onCrit=e=>e.dice&&(!e.poison||!e.dc)
const form=(ctx,body,verb,label)=>'<form class="stack">'+body+'<div role="alert"></div>'+control(ctx.pet,verb+':'+ctx.code,label)+'</form>'

function escapeForm(ctx){
  const {e,state}=ctx
  if(!e.escape)return ''
  const text=e.web?'Цель опутана паутиной. У паутины КЗ 10 и 5 хитов, уязвимость к огню, иммунитет к дробящему, психическому урону и яду.':
    'Цель схвачена'+(e.restrained?' и опутана':'')+'. Скорость равна 0. '+
    (e.claws?'Две клешни удерживают по одной цели каждая.':'До освобождения эту атаку нельзя применить к другой цели.')
  const held=state?.held||[]
  const select=held.length?'<label class="field">Схваченная цель<select name="held">'+held.map((p,i)=>
    '<option value="'+i+'">'+esc(p.name)+'</option>').join('')+'</select></label>':''
  const capture=e.web?'':held.length>=e.limit?'<small>Все захваты заняты.</small>':form(ctx,captureFields14(),'hold','Записать захват')
  return '<small>'+text+'</small>'+capture+form(ctx,'<b>Освобождение · действие цели · Сл '+e.escape+'</b>'+
    select+(e.web?'<small>Проверка Силы</small>':skill)+modifier,'escape','Проверить освобождение')
}

function effectMenu(ctx,critical){
  const {e}=ctx
  let html=''
  if(e.dc||e.dice){
    const body=(e.run?check('run','В этот ход зверь преодолел не менее 20 фт. по прямой к цели перед попаданием'):'')+
      (e.dc?'<b>'+save(e)+'</b>'+modifier:'')+
      (e.dice?'<small>Дополнительный урон · '+e.dice+(e.poison?' ядом':'')+
        (e.poison&&e.dc?(e.half?' · половина при успехе':' · только при провале'):'')+'</small>':'')+
      (onCrit(e)?check('critical','Критическое попадание',critical):'')+(e.poison?defenses:'')
    html=form(ctx,body,'roll',e.dc?'Бросить за цель':'Бросить урон ядом')
  }
  return '<div class="stack featMenu14"><small>При попадании по существу. Основной урон бросайте отдельно.</small>'+
    html+escapeForm(ctx)+'</div>'
}

function resolve(ctx,escape,test,roll,defense,values){
  const {e,a}=ctx
  let result='',success=false
  if(test){
    const dice=values.shift(),face=test.mode<0?Math.min(...dice):Math.max(...dice)
    const total=face+test.bonus
    success=total>=test.dc
    result=info(test.label,total)+'<small>к20 · '+dice.join(' / ')+' '+sign(test.bonus)+'</small>'
    if(escape)return {success,result:result+'<b>'+(success?'Цель освободилась':e.web?'Цель остаётся опутанной':'Цель остаётся схваченной')+'</b>'}
    result+='<b>'+(success?'Успех':e.poison?'Провал':'Провал · цель сбита с ног')+'</b>'
    if(e.follow)result+='<small>Если цель лежит, зверь может бонусным действием провести по ней атаку «'+e.follow+'».</small>'
  }
  if(roll){
    const dice=values.shift(),raw=dice.reduce((a,b)=>a+b,0)
    let damage=e.poison&&success?(e.half?Math.floor(raw/2):0):raw
    if(defense==='immune')damage=0
    if(defense==='resist')damage=Math.floor(damage/2)
    if(defense==='weak')damage*=2
    const note={immune:'Иммунитет',resist:'Сопротивление',weak:'Уязвимость'}[defense]
    result+=info('Дополнительный урон · '+(e.poison?'яд':a.type),damage)+
      '<small>'+formula(roll)+' · '+dice.join(' + ')+(e.poison&&success?(e.half?' · половина при успехе':' · без урона при успехе'):'')+
      (note?' · '+note:'')+'</small>'
    if(damage&&e.paralysis)result+='<small>Если яд снизил хиты цели до 0, она стабильна и отравлена на 1 час даже после лечения. До конца этого отравления цель парализована.</small>'
  }
  return {result:result+escapeForm(ctx)}
}

// These rolls belong to the target, so the hero's save proficiencies, spell
// effects, Lucky, and the companion's shared spells must not apply here.
export function beastAction14(h,d,key,target,tools,pet=false){
  const match=/^beast:(open|roll|escape|hold):(([a-z-]+):(\d):([01])(?::(\d):([01]))?)$/.exec(key)
  if(!match)return
  const [,verb,code,id,index,crit,nextIndex,nextCrit]=match
  const shape=h.shape
  const ready=()=>!target?.disabled&&target?.isConnected!==false&&(pet||shape===h.shape)&&actor(h,d,pet)?.id===id
  if(!ready()||!beastFollow14(h,d,index,false,pet))return
  const e=effects[id][index],a=(pet?d.companion:d.shape).attacks[index]
  const side=pet?'pet':'shape',state=h.prey?.[side]
  if(state&&state.id!==id)return
  const ctx={e,a,pet,code,id,state},title=(pet?d.companion:d.shape).name+' · '+a.name
  let following=''
  if(nextIndex!=null){
    if(!pet||d.companion.swings!==2||!beastFollow14(h,d,nextIndex,false,true))return
    following=control(true,'open:'+id+':'+nextIndex+':'+nextCrit,'Второе попадание · '+effectName(effects[id][nextIndex]))
  }
  if(verb==='open')return tools.show(title,effectMenu(ctx,crit==='1')+following)
  const escape=verb==='escape',fields=target?.form?.elements
  if(!fields)return
  const error=text=>{target.form.querySelector('[role=alert]').textContent=text}
  if(verb==='hold'){
    if(!e.limit)return
    const reason=capture14(h,ctx,fields)
    if(reason)return error(reason)
    if(!following)return tools.done('Захват записан')
    tools.render?.()
    return tools.show(title,'<p>Захват записан.</p>'+following)
  }
  if(escape?!e.escape:!e.dc&&!e.dice)return
  const indexHeld=fields.held?.value
  const held=escape&&state?.held.length?state.held[indexHeld]:null
  if(escape&&state?.held.length&&(!/^[01]$/.test(indexHeld)||!held))return
  if(!escape&&e.run&&!fields.run?.checked)return error('Подтвердите разбег на 20 фт. по прямой.')
  const groups=[]
  let test,roll
  if(escape||e.dc){
    const bonus=fields.modifier?.valueAsNumber
    if(!Number.isInteger(bonus)||Math.abs(bonus)>99)return error('Укажите целый модификатор от −99 до 99.')
    const mode=Number(!!fields.adv?.checked)-Number(!!fields.dis?.checked)
    const name=e.web?'Сила':fields.skill?.value
    if(escape&&!e.web&&!['Атлетика','Акробатика'].includes(name))return
    const label=escape?name+' · Сл '+e.escape:save(e)
    test={mode,bonus,label,dc:escape?e.escape:e.dc}
    groups.push({count:mode?2:1,sides:20,bonus,label:label+(mode>0?' · преимущество':mode<0?' · помеха':'')})
  }
  const defense=!escape&&e.poison?fields.defense?.value:'normal'
  if(!['normal','immune','resist','weak'].includes(defense))return
  if(!escape&&e.dice){
    roll=damageRoll(e.dice)
    if(onCrit(e)&&fields.critical?.checked)roll.count*=2
    groups.push({...roll,label:e.poison?'Яд':'Урон с разбега'})
  }
  let used=false
  return tools.askDice(title,groups,next=>{
    if(used||!ready()||held&&(h.prey?.[side]!==state||state.held[indexHeld]!==held))return
    used=true
    const values=groups.map(g=>Array.from({length:g.count},()=>next(g.sides)))
    if(values.some((dice,i)=>dice.some(v=>!Number.isInteger(v)||v<1||v>groups[i].sides)))return
    const {result,success}=resolve(ctx,escape,test,roll,defense,values)
    if(held&&success){
      state.held.splice(Number(indexHeld),1)
      tools.render?.()
    }
    return tools.show(title,'<div class="stack featMenu14">'+result+following+'</div>')
  })
}
