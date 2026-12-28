import {button,info,esc,link} from './views.js'
import {sign} from './rules.js'
import {is14,incapacitated} from './dnd-14.js'
import {shapes14} from './dnd-14-shape-data.js'
import {shapeRules14,allowedShape14,shapeHp14,healShape14,companions14,companion14} from './dnd-14-shape.js'
import {petButton,orders14,companionAction14} from './dnd-14-companion.js'
import {beastAction14,beastFollow14} from './dnd-14-beast.js'
import {webControls14,webAction14} from './dnd-14-web.js'
import {preyControls14,preyAction14} from './dnd-14-prey-views.js'

const title='Дикий облик'
const labels={speed:'Ходьба',swim:'Плавание',fly:'Полёт',climb:'Лазание',burrow:'Копание'}
const cr=n=>n>0&&n<1?'1/'+(1/n):String(n)
const control=(key,label,icon='',disabled=false)=>button('shape14',label,icon,'small',key,disabled?'disabled':'')
const active=(h,d)=>is14(h)&&d.classic&&h.damage<d.hp&&!incapacitated(h)&&h.shape?.id===d.shape?.id
const available=(h,p)=>p&&p.left>0&&p.max-p.left===(h.spent[p.key]||0)
const resource=d=>d.resources.find(r=>r.key==='wildShape')
const movement=f=>Object.entries(labels).filter(([k])=>f[k]||f.movement?.[k]).map(([k,label])=>label+' '+(f.movement?.[k]??f[k])+' фт.').join(' · ')
const senses=f=>[f.dark&&'Тёмное зрение '+f.dark,f.blind&&'Слепое зрение '+f.blind,f.tremor&&'Чувство вибрации '+f.tremor]
  .filter(Boolean).map(s=>s+' фт.').join(' · ')
const rounds=n=>n+' раунд'+(n%100>=11&&n%100<=14?'ов':n%10===1?'':n%10>=2&&n%10<=4?'а':'ов')
const minutes=n=>[n>=600&&Math.floor(n/600)+' ч',n%600>=10&&Math.floor(n%600/10)+' мин',n%10&&rounds(n%10)].filter(Boolean).join(' ')

function description(f){
  const protection=f.elemental?'Иммунитет к яду'+(f.id==='fire-elemental'?' и огню':'')+
    ', истощению, параличу, окаменению, отравлению и потере сознания.'+
    (f.id==='earth-elemental'?' Уязвимость к звуку.':' Нельзя захватить, опутать или сбить с ног.')+
    (f.id==='air-elemental'?' Сопротивление звуку и электричеству.':f.id==='water-elemental'?' Сопротивление кислоте.':'')+
    ' Для сопротивления дробящему, колющему и рубящему урону выберите тип урона и отметьте немагическую атаку.':''
  return [movement(f),senses(f),f.notes,protection,!f.attacks.length&&'У этого облика нет собственных атак.'].filter(Boolean).map(t=>'<small>'+esc(t)+'</small>').join('')
}

const petTitle='Спутник следопыта'
const beastName=(f,paper)=>paper?esc(f.name):link('14/bestiary/'+f.id,f.name)
export function companionControls14(h,d,paper){
  if(!d.jobs.some(j=>j.sub?.id==='beast'))return ''
  const c=d.companion,n=d.counts.ranger
  const details=c?`<strong>${beastName(c,paper)} · ${c.size} · ПО ${cr(c.cr)}</strong>
    ${info('Хиты спутника',c.hp+' / '+c.max)}${info('КЗ',c.ac)}
    ${description(c)}
    ${preyControls14(h,d,paper,true)}
    ${Object.entries(c.skills).map(([skill,v])=>info(skill,sign(v))).join('')}
    ${c.attacks.map((a,i)=>`<div class="between"><b>${a.name}</b>
      <div class="row">${paper?sign(a.attack)+' · '+a.damage:petButton('attack:'+i,'Атака '+sign(a.attack),!c.hp)+petButton('damage:'+i,a.damage,!c.hp)}</div></div><small>${a.type}</small>
      ${paper?'':beastFollow14(h,d,i,false,true)}`).join('')}
    ${paper?'':`<form class="row wrapRow"><label class="field"><span>Текущие хиты спутника</span>
      <input type="number" name="petHp" min="0" max="${c.max}" step="1" value="${c.hp}" required></label>
      ${petButton('hp','Записать хиты')}<div role="alert"></div></form>`}
    <small>Зверь ходит в вашу инициативу. Действием прикажите атаковать, совершить Рывок, Отход или Помощь. Без приказа он Уклоняется, при вашей недееспособности действует сам.</small>
    ${c.masterAttack?'<small>Приказав атаковать, вы можете сами провести одну атаку оружием.</small>':''}
    ${c.magical?'<small>Атаки зверя считаются магическими. Если зверь не атакует, можно бонусным действием приказать совершить Рывок, Отход или Помощь.</small>':''}
    ${c.swings===2&&c.attacks.length?'<small>Звериная ярость · по приказу две атаки'+(c.multi?' или Мультиатака':'')+'.</small>':''}
    ${n>=15?'<small>Заклинанием на себя можно затронуть и зверя в пределах 30 фт.</small>':''}
    ${orders14(h,d,paper)}`:''
  if(paper&&!c)return ''
  return `<section class="stack"><h3>${petTitle}</h3>${details}
    ${paper?'':petButton('choose',c?'Сменить спутника':'Выбрать зверя',!d.canAct)}
  </section>`
}

export function handleCompanion14(h,d,key,target,tools){
  const {done,show}=tools
  if(!d.jobs.some(j=>j.sub?.id==='beast'))return
  const c=d.companion
  if(key==='choose'&&d.canAct&&active(h,d)){
    const options=companions14.filter(f=>f.id!==c?.id).map(f=>{
      const row=companion14(h,d,f.id)
      return `<option value="${row.id}">${row.name} · КЗ ${row.ac} · хиты ${row.max}</option>`
    })
    return show(petTitle,`<form class="stack"><label class="field"><span>Зверь до Среднего размера с ПО до 1/4</span>
      <select name="beast">${options.join('')}</select></label>
      <small>Если спутник погиб, проведите 8 часов рядом с новым не враждебным зверем. При замене хиты записываются заново.</small>
      ${petButton('select','Выбрать спутника')}</form>`)
  }
  if(key==='select'&&d.canAct&&active(h,d)){
    const id=target?.form?.elements?.beast?.value
    const row=companion14(h,d,id)
    if(!row||row.id===h.choices.beastCompanion)return
    for(const effect of [...h.ongoing,h.focus])if(effect)delete effect.companion
    h.choices.beastCompanion=row.id
    if(h.prey)delete h.prey.pet
    delete h.spent.companionDamage
    return done(petTitle+' · '+row.name)
  }
  if(!c||h.choices.beastCompanion!==c.id)return
  if(key==='hp'){
    const form=target?.form,value=form?.elements?.petHp?.valueAsNumber
    if(!Number.isSafeInteger(value)||value<0||value>c.max){
      const alert=form?.querySelector?.('[role=alert]')
      if(alert)alert.textContent='Укажите целое число от 0 до '+c.max+'.'
      return
    }
    h.spent.companionDamage=c.max-value
    if(!value&&h.prey)delete h.prey.pet
    return done(c.name+' · хиты '+value+' / '+c.max)
  }
  return companionAction14(h,d,key,target,tools)
}

function selection(h,d,rules){
  const groups=new Map(),uses=resource(d)
  for(const f of shapes14.filter(f=>allowedShape14(rules,f))){
    const key=f.elemental?'Элементали · 2 применения':'Звери · ПО '+cr(f.cr)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(f)
  }
  const entries=[...groups].reverse()
  return `<div class="stack shapeList14">
    <p>Выберите зверя, которого видели раньше. Снаряжение сливается с обликом. Концентрация сохраняется.</p>
    ${h.shape?'<small>Новый облик заменит текущий и получит собственный запас хитов.</small>':''}
    ${entries.map(([key,list],i)=>`<details ${i===0?'open':''}><summary>${key} · ${list.length}</summary>
      ${list.sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(f=>{
        const disabled=!rules.unlimited&&(!available(h,uses)||uses.left<f.cost)
        const attacks=f.attacks.map(a=>a.name+' '+sign(a.attack)+' · '+a.damage+' '+a.type).join(' / ')
        return `<div class="stack shapeCard14">
          <div class="between"><strong>${beastName(f)}</strong><button type="button" class="small" data-action="shape14" aria-label="Принять облик · ${esc(f.name)}" data-value="enter:${f.id}" ${disabled?'disabled':''}><span>Принять облик</span></button></div>
          <small>${f.size} · КЗ ${f.ac} · ${shapeHp14(h,f)} хитов · Сил / Лов / Тел ${f.scores.join(' / ')}</small>
          ${description(f)}${attacks?'<small>'+attacks+'</small>':''}
        </div>`
      }).join('<hr>')}
    </details>`).join('')}
  </div>`
}

export function shapeControls14(h,d,paper=false){
  const rules=shapeRules14(h)
  if(rules.level<2)return ''
  const f=d.shape,uses=resource(d),ready=active(h,d)
  const modes=[rules.level<4?'Без плавания и полёта':rules.level<8?'Без полёта':'',rules.moon&&rules.level>=10?'Элементали за 2 применения':''].filter(Boolean)
  const limits=[rules.moon?'Бонусное действие':'Действие','ПО до '+cr(rules.cr),minutes(rules.duration),...modes]
  const charges=rules.unlimited?'без ограничений':uses.left+' / '+uses.max
  const timer=[[1,'Раунд'],[10,'1 мин'],[100,'10 мин'],[600,'1 ч']]
  const slots=d.magic.slotPools.filter(p=>available(h,p))
  const heal=rules.moon&&f&&h.shape.hp<f.hp&&!paper
  return `<section class="stack wild14">
    <h3>${title}</h3>
    <small>${limits.join(' · ')}</small>
    ${f?`<strong>${beastName(f,paper)} · ${f.size} · ПО ${cr(f.cr)}</strong>
      ${info('Хиты облика',h.shape.hp+' / '+f.hp)}${info('Хиты друида',(d.hp-h.damage)+' / '+d.hp)}
      ${info('Осталось',minutes(h.shape.left)+(h.shape.left>=10?' · '+rounds(h.shape.left):''))}
      ${description(f)}
      ${webControls14(h,d,paper)}
      ${preyControls14(h,d,paper)}
      ${paper?'':d.attacks.map((a,i)=>beastFollow14(h,d,i,false)).join('')}
      ${f.magical?'<small>Первобытный удар · атаки зверя считаются магическими.</small>':''}
      ${paper?'':'<small>Время пройдёт для облика и всех действующих эффектов.</small><div class="tabs">'+timer.filter(([n])=>n<=h.shape.left).map(([n,label])=>button('time14',label,'','small',n)).join('')+'</div>'}
    `:''}
    ${paper?'':`<div class="row wrapRow">
      ${control('choose',(f?'Сменить':'Выбрать')+' облик · '+charges,'refresh-cw',!ready||!rules.unlimited&&!available(h,uses))}
      ${f?control('leave','Вернуться','rotate-ccw',!ready):''}
    </div>`}
    ${heal?`<small>Лечение Круга луны · бонусное действие за одну ячейку</small>
      <div class="row wrapRow">${slots.map(p=>control('heal:'+p.key,(p.pact?'Договор':'Ячейка')+' '+p.level+' · '+p.level+'к8','heart',!ready)).join('')||'Нет свободных ячеек'}</div>`:''}
  </section>`
}

export function shape14(h,d,key,target,tools){
  const {askDice,show,done}=tools
  if(key.startsWith('prey:'))return preyAction14(h,d,key,target,tools)
  const ready=()=>active(h,d)&&!target?.disabled&&target?.isConnected!==false
  if(!ready())return
  if(key==='web')return webAction14(h,d,target,{askDice,done})
  const rules=shapeRules14(h)
  if(rules.level<2||d.counts.druid!==rules.level)return
  if(key.startsWith('beast:'))return beastAction14(h,d,key,target,tools)
  if(key==='leave'&&h.shape){
    h.shape=null
    if(h.prey)delete h.prey.shape
    return done('Вы вернулись в свой облик')
  }
  const uses=resource(d)
  if(key==='choose'||key.startsWith('enter:')){
    if(!rules.unlimited&&!available(h,uses))return
    if(key==='choose')return show(title,selection(h,d,rules))
    const f=shapes14.find(f=>f.id===key.slice(6))
    if(!allowedShape14(rules,f)||!rules.unlimited&&uses.left<f.cost)return
    if(!rules.unlimited)h.spent.wildShape=uses.max-uses.left+f.cost
    if(h.prey)delete h.prey.shape
    h.shape={id:f.id,hp:shapeHp14(h,f),left:rules.duration}
    return done(f.name+' · '+minutes(rules.duration))
  }
  if(!key.startsWith('heal:')||!rules.moon||!h.shape)return
  const p=d.magic.slotPools.find(p=>p.key===key.slice(5))
  const state=h.shape
  const canHeal=()=>ready()&&h.shape===state&&state.hp<d.shape.hp&&available(h,p)&&shapeRules14(h).moon
  if(!canHeal())return
  let used=false
  function apply(next){
    if(used||!canHeal())return
    const faces=Array.from({length:p.level},()=>next(8))
    if(!faces.every(v=>Number.isSafeInteger(v)&&v>=1&&v<=8))return
    const gain=healShape14(h,faces.reduce((sum,n)=>sum+n,0))
    if(!gain)return
    used=true
    h.spent[p.key]=p.max-p.left+1
    done(d.shape.name+' · '+faces.join(' + ')+' · восстановлено хитов '+gain)
  }
  if(d.effects.hope)return apply(()=>8)
  return askDice('Лечение облика · '+p.name,[{count:p.level,sides:8}],apply)
}
