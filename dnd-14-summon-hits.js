import {button,esc,info} from './views.js'
import {damageRoll,formula} from './dnd-dice.js'
import {beastEffects14} from './dnd-14-beast-effects.js'
import {saveFields14,readSave14} from './dnd-14-summon-check.js'
import {captureFields14} from './dnd-14-prey-views.js'
import {summonGrip14,targetRule14} from './dnd-14-summon-targets.js'

// SRD 5.1. Use the same attack indices as the summon profiles. Keep
// unconditional second damage (flying snake, giant toad) in damagePlan.
const poisonSave=(dc,dice,half=false)=>({poison:true,dc,dice,half})
const extra={
  imp:[poisonSave(11,'3к6',true)],quasit:[poisonSave(10,'2к4')],
  pseudodragon:[null,poisonSave(11)],sprite:[null,poisonSave(10)],
  couatl:[poisonSave(13)],unicorn:[null,{run:true,dc:15,dice:'2к8'}],
  'giant-rat-diseased':[{disease:true,dc:10}],
  'fire-elemental':[{later:'В начале хода горящей цели',dice:'1к10'}],
  magmin:[{later:'В конце хода горящей цели',dice:'1к6'}],
  stirge:[{later:'В начале хода присосавшегося существа',dice:'1к4+3'}]
}

export function summonImpact14(id,index){
  const grip=summonGrip14(id)
  if(grip?.index===index)return grip
  const e=beastEffects14[id]?.[index]||extra[id]?.[index]
  if(e?.poison&&!e.dc)return
  return e
}

export function trackKind14(id,e){
  if(e.escape)return e.web?'web':'grip'
  if(e.later)return id==='stirge'?'drain':'burn'
  if(e.poison&&targetRule14(id,'poison'))return 'poison'
}

const check=(name,text)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+text+'</label>'
const skill='<label class="field">Освобождение действием<select name="skill">'+
  '<option>Атлетика</option><option>Акробатика</option></select></label>'
const stat=e=>e.poison||e.disease?'Телосложения':'Силы'
const type=e=>e.poison&&e.dice?'яд':''
const title=e=>e.web?'Паутина':e.escape?'Захват':e.poison?'Яд':e.disease?'Болезнь':
  e.later||(e.run?'С разбега':'Сбивание с ног')

function effectFields(id,e){
  if(e.escape){
    const text=e.web?'Цель опутана. Паутина · КЗ 10, 5 хитов, уязвимость к огню, иммунитет к дробящему урону, яду и психическому урону. Освобождение действием.':
      (e.medium?'Только для существ не крупнее Среднего. ':'')+'Цель схвачена'+(e.restrained?' и опутана':'')+'. '+
      (e.claws?'Одна цель на каждую клешню.':'Пока держите цель, эта атака недоступна против других целей.')
    return '<small>'+text+'</small>'+(e.web?'':skill)+saveFields14(e.web?'Проверка Силы':'Проверка освобождения',e.escape)
  }
  if(e.later)return '<small>'+(id==='stirge'?
    'Пока кровопийца держится, он не атакует. После потери 10 хитов от высасывания или гибели цели он отцепляется.':
    'Цель горит, пока не потратит действие на тушение.')+'</small>'+check('due','Наступил следующий ход и эффект продолжается')
  const run=e.run?check('run','В этот ход до попадания существо прошло не менее 20 фт. по прямой к цели'):''
  return run+saveFields14(stat(e),e.dc,type(e))
}

export function summonImpactForms14(id,hits,key){
  return hits.map(({a,e,k,crit})=>{
    const dice=e.dice?damageRoll(e.dice):null
    if(dice&&e.run&&crit)dice.count*=2
    const hint=dice?'<small>'+formula(dice)+(e.poison?(e.half?' ядом · половина при успехе':' ядом · только при провале'):
      e.run?' · сверх урона атаки независимо от спасброска':'')+'</small>':''
    const kind=trackKind14(id,e),at='<input type="hidden" name="impact" value="'+k+'">'
    const name='<label class="field">Имя или номер цели<input name="victim" maxlength="60"></label>'
    const save=kind&&kind!=='poison'?'<form class="stack">'+at+
      (kind==='grip'?captureFields14():name)+'<div role="alert"></div>'+
      button('conjuration14','Отслеживать на карточке','','small',key+'track')+'</form>':''
    const body='<form class="stack">'+at+hint+(kind==='poison'?
      '<small>Укажите цель, чтобы сохранить отравление при провале.</small>'+name:'')+
      effectFields(id,e)+'<div role="alert"></div>'+
      button('conjuration14',e.escape?'Проверить освобождение':e.later?'Бросить кости':'Бросить за цель','','small',key+'impact')+'</form>'
    return '<b>'+(k+1)+'. '+esc(a.name)+' · '+title(e)+'</b>'+save+
      (save?'<details><summary>Разовая проверка без записи</summary>'+body+'</details>':body)
  }).join('')
}

function consequence(id,e,{pass,total,damage}){
  if(e.escape)return pass?'Цель освободилась.':e.web?'Цель остаётся опутанной.':'Захват сохраняется.'
  if(e.paralysis&&damage)return 'Если яд снизил хиты до 0, цель стабильна и отравлена на час даже после лечения. До конца этого отравления она парализована.'
  if(e.follow)return (pass?'':'Цель сбита с ног. ')+'Если цель лежит ничком, доступна бонусная атака «'+e.follow+'».'
  if(pass)return ''
  if(e.disease)return 'Цель заболела. Лечение только магией. Каждые сутки до выздоровления максимум хитов уменьшается на 1к6. При нуле цель погибает.'
  if(!e.poison)return 'Цель сбита с ног.'
  if(id==='quasit')return 'Цель отравлена на минуту. В конце каждого своего хода она может повторить спасбросок и при успехе снять отравление.'
  if(id==='couatl')return 'Цель отравлена на сутки и без сознания до окончания отравления или пробуждения действием другого существа.'
  if(id==='pseudodragon'||id==='sprite')return 'Цель отравлена на '+(id==='sprite'?'минуту.':'час.')+
    (total<=e.dc-5?' На это же время теряет сознание до получения урона или пробуждения действием другого существа.':'')
  return ''
}

export function summonImpactPlan14(id,{a,e,k,crit},fields){
  if(e.run&&!fields.run?.checked)return {error:'Подтвердите разбег.'}
  if(e.later&&!fields.due?.checked)return {error:'Подтвердите наступление хода и действие эффекта.'}
  if(e.escape&&!e.web&&!['Атлетика','Акробатика'].includes(fields.skill?.value))return {error:'Выберите проверку освобождения.'}
  const ability=e.escape?'Проверка '+(e.web?'Силы':fields.skill.value==='Атлетика'?'Атлетики':'Акробатики'):stat(e)
  const save=!e.later&&readSave14(fields,ability,e.escape||e.dc,type(e),!!e.half)
  if(!e.later&&!save)return {error:'Проверьте модификатор цели, режим броска и защиту.'}
  const label=(k+1)+'. '+a.name+' · '+title(e)
  const groups=save?[save.group]:[]
  const roll=e.dice&&damageRoll(e.dice)
  if(roll){
    if(crit&&e.run)roll.count*=2
    groups.push({...roll,label:title(e)})
  }
  return {label,groups,resolve:values=>{
    const faces=roll?values.at(-1):[]
    const amount=roll?faces.reduce((n,v)=>n+v,roll.bonus):0
    const result=save&&save.resolve(()=>values[0].shift(),e.poison?amount:0)
    const note=result&&consequence(id,e,result)
    const damage=e.run?'Дополнительный урон · '+a.type:id==='stirge'?'Потеря хитов':'Урон огнём'
    const html='<b>'+esc(label)+'</b>'+(result?result.html:'')+
      (roll?'<small>'+formula(roll)+' · Кости '+faces.join(' + ')+'</small>'+(e.poison?'':info(damage,amount)):'')+
      (note?'<small>'+note+'</small>':'')
    return {html,result}
  }}
}
