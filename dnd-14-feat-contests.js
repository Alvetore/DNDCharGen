import {is14,incapacitated} from './dnd-14.js'
import {breakInvisibility14} from './dnd-14-effects.js'
import {d20Test,sign} from './rules.js'
import {button,esc} from './views.js'

const ready=(h,d,id)=>is14(h)&&d?.classic&&d.canAct&&h.damage<d.hp&&!incapacitated(h)&&
  d.feats.some(f=>f.id===id)&&Object.values(h.advances).some(a=>a.feat===id)&&h.shape?.id===d.shape?.id&&
  (id==='grappler'||id==='charger'||id==='shield-master'&&d.shield&&h.shield!=='off')
const go=(id,op,label)=>button('feat14',label,'','small',id+':'+op)
const check=(name,text,checked=false)=>'<label class="attune row"><input type="checkbox" name="'+name+'"'+(checked?' checked':'')+'>'+text+'</label>'
const release=()=>go('grappler','contestRelease','Прекратить удержание')
const targetSize='Цель может быть крупнее вас максимум на одну категорию размера.'
const rollFields=()=>
  '<label class="field">Итог Атлетики или Акробатики цели<input name="defense" type="number" step="1" placeholder="По выбору цели, с модификаторами"></label>'+
  check('helpless','Цель недееспособна · автоматический успех без проверки')+
  '<div role="alert"></div>'

export function contestMenu14(h,d,id){
  if(!ready(h,d,id))return ''
  if(id==='grappler'){
    const mark=d.immuneConditions.has('restrained')?'<small>У вас иммунитет к состоянию «Опутанный».</small>':
      check('markPin','При успехе отметить «Опутанный» на моём листе',true)
    return '<details><summary>Захват · вместо одной атаки</summary><form class="stack">'+
      '<p>Замените одну атаку в действии «Атака» проверкой Силы (Атлетика). '+targetSize+'</p>'+
      check('eligible','Цель в пределах досягаемости, размер подходит и у меня свободна рука')+
      rollFields()+go(id,'contestGrapple','Захватить')+'</form></details>'+
      (h.martial.pin?'<p>Удержание действует до конца захвата.</p>'+release():
        '<details><summary>Удержание · действие</summary><form class="stack">'+
        '<p>Повторите проверку захвата. При успехе вы оба опутаны до конца захвата.</p>'+
        check('eligible','Цель уже в моём захвате и в пределах досягаемости')+mark+
        rollFields()+go(id,'contestPin','Удержать')+'</form></details>')
  }
  const charger=id==='charger'
  return '<details><summary>Толчок '+(charger?'после Рывка':'щитом')+' · бонусное действие</summary><form class="stack">'+
    '<small>Оттолкните цель на 5 футов или сбейте с ног. '+targetSize+'</small>'+
    check('eligible',charger?'В этот ход использовано действие «Рывок», цель в пределах досягаемости и подходит по размеру':
      'В этот ход использовано действие «Атака», цель в пределах 5 футов и подходит по размеру')+
    (charger?check('run','Разбег по прямой не менее 10 футов прямо перед толчком · оттолкнуть до 10 футов'):'')+
    rollFields()+'<div class="row wrapRow">'+go(id,'contestPush','Оттолкнуть')+go(id,'contestProne','Сбить с ног')+'</div></form></details>'
}

export function contestAction14(h,d,id,op,target,tools){
  if(!ready(h,d,id)||target?.disabled||target?.isConnected===false)return
  if(id==='grappler'&&op==='contestRelease'){
    if(!h.martial.pin)return
    delete h.martial.pin
    return tools.done('Удержание прекращено')
  }
  const pin=op==='contestPin',grab=op==='contestGrapple',push=op==='contestPush'
  const allowed=id==='grappler'?grab||pin&&!h.martial.pin:push||op==='contestProne'
  if(!allowed)return
  const form=target?.form,fields=form?.elements
  if(!fields)return
  const error=text=>{form.querySelector('[role=alert]').textContent=text}
  if(!fields.eligible?.checked)return error('Подтвердите условия действия.')
  const defense=fields.defense?.valueAsNumber,automatic=fields.helpless?.checked===true
  if(!automatic&&(!Number.isSafeInteger(defense)||fields.defense.value===''))return error('Введите целый итог проверки цели.')
  const title=pin?'Удержание':grab?'Захват':push?'Толчок':'Сбивание с ног'
  const immune=pin&&d.immuneConditions.has('restrained')
  const mark=pin&&!immune&&fields.markPin?.checked
  const distance=id==='charger'&&fields.run?.checked?'до 10 футов':'на 5 футов'
  const state=()=>JSON.stringify([h.path,h.subclasses,h.advances,h.choices,h.conditions,h.shield,h.rage,h.exhaustion,h.martial.pin])
  const initial=state()
  let used=false
  const resolve=(next,stats=d)=>{
    if(used||target.disabled||target.isConnected===false||!ready(h,d,id)||state()!==initial)return
    const test=automatic?null:d20Test(stats,'skill','Атлетика',next)
    if(test&&(test.autoFail||!Number.isSafeInteger(test.total)||!test.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=20)))return
    used=true
    const won=automatic||test.total>defense
    // A pin repeats the check as an action. Grappling and shoving are special melee attacks.
    if(!pin)breakInvisibility14(h)
    if(won&&mark)h.martial.pin=true
    const detail=automatic?'<p>Цель недееспособна. Проверка не требуется.</p>':
      '<div class="diceResult row" role="status"><b>'+test.total+'</b><div>Атлетика против '+defense+
      '<small>к20 · '+test.rolls.join(' / ')+' '+sign(test.modifier)+'</small><small>'+esc(test.notes.join(' · '))+'</small></div></div>'
    const result=!won?(test.total===defense?'Ничья. ':'Неудача. ')+(pin?'Цель остаётся в захвате.':'Положение не меняется.'):
      grab?'Цель схвачена. Её скорость равна 0.':push?'Оттолкните цель от себя '+distance+'.':
      !pin?'Цель падает ничком.':immune?'Цель опутана до конца захвата. У вас иммунитет.':
      'Вы оба опутаны до конца захвата.'+(mark?' На вашем листе состояние отмечено.':' Отслеживайте состояние вручную.')
    tools.done('')
    tools.show(title,detail+'<p>'+result+'</p>'+(won&&mark?release():''))
  }
  if(automatic)return resolve()
  return tools.askTest(title+' · Атлетика',{kind:'skill',key:'Атлетика'},resolve,d)
}
