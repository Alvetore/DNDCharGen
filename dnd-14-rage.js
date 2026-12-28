import {is14,incapacitated,calculate14} from './dnd-14.js'
import {advance14} from './dnd-14-effects.js'
import {endRage14} from './dnd-14-class-effects.js'
import {changeHitPoints,d20Test,relentlessDC14} from './rules.js'
import {button,info} from './views.js'

const pool=d=>d.resources.find(r=>r.key==='rage')
function startReason(h,d){
  if(h.rage)return 'Ярость уже действует'
  if(h.damage>=d.hp||incapacitated(h))return 'Герой недееспособен'
  const r=pool(d)
  if(d.counts.barbarian<20&&(!r?.left||(h.spent.rage||0)>=r.max))return 'Применения закончились до долгого отдыха'
  return ''
}

export function rage14(h,d,key){
  if(!is14(h)||!d.classic||!d.counts.barbarian||!h.path.includes('barbarian'))return 'Ярость доступна варвару'
  if(key==='start'||key==='frenzy'){
    if(key==='frenzy'&&!d.jobs.some(j=>j.sub?.id==='berserker'))return 'Бешенство доступно берсерку'
    const reason=startReason(h,d)
    if(reason)return reason
    if(d.counts.barbarian<20)h.spent.rage=(h.spent.rage||0)+1
    const focused=!!h.focus
    h.focus=null
    h.rage=10
    if(key==='frenzy')h.martial={...h.martial,frenzy:true}
    return (key==='frenzy'?'Бешенство':'Ярость')+' · 10 раундов'+(focused?' · концентрация прервана':'')
  }
  if(!h.rage)return 'Ярость не действует'
  if(key!=='round'&&key!=='end')return 'Неизвестное действие'
  const frenzy=h.martial?.frenzy
  if(key==='round')advance14(h,1)
  else endRage14(h)
  return h.rage?'Ярость · осталось раундов '+h.rage:'Ярость завершена'+(frenzy?' · истощение +1':'')
}

// Returning true hands this hit to the pending save, including cancellation.
// The sheet applies the real damage once, only after the final d20 is chosen.
export function relentless14(h,d,delta,critical,type,source,askTest,apply){
  const dc=relentlessDC14(h,d)
  if(!dc||!is14(h)||!Number.isSafeInteger(delta)||delta>=0)return false
  const trial=structuredClone(h)
  if(!changeHitPoints(trial,d,delta,critical,type,source)||trial.damage!==d.hp||trial.massiveDamage)return false
  // Excess damage can reach the character after the beast form is gone.
  // Make that Constitution save with the character's own attributes.
  const stats=d.shape?calculate14({...trial,damage:h.damage}):d
  const title='Непреклонная ярость · Телосложение Сл '+dc
  const state=()=>JSON.stringify([h.path,h.rage,h.exhaustion,h.conditions,h.damage,h.temp,h.shape,h.ongoing,h.spent.ward,h.spent.relentless])
  const initial=state()
  let resolved=false
  askTest(title,{kind:'saveRoll',key:2},(next,current=stats)=>{
    if(resolved||initial!==state()||dc!==relentlessDC14(h,d))return
    resolved=true
    const check=d20Test(current,'saveRoll',2,next)
    if(!Number.isSafeInteger(check.total)||!check.rolls.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=20))return
    const result=check.total>=dc?'успех, остаётся 1 хит':'провал'
    const message=[title,'к20 '+check.rolls.join(' / ')+' → '+check.total,...check.notes,result].join(' · ')
    apply({kind:'relentless',dc,total:check.total,message})
  },stats)
  return true
}

export function rageControls14(h,d){
  if(!is14(h)||!d.classic||!d.counts.barbarian)return ''
  const r=pool(d)
  const heavy=d.worn?.group==='heavy_armor'
  const bear=d.selected.spirit==='Медведь'
  const warning=heavy?'<p class="warning">Тяжёлый доспех отключает бонус урона, преимущество Силы и базовые сопротивления.'+
    (bear?' Сопротивления духа медведя сохраняются.':'')+'</p>':''
  if(!h.rage){
    const reason=startReason(h,d)
    const count=r?r.left+' / '+r.max:'без ограничений'
    const hint=reason||'Бонусное действие · 1 минута'+(h.focus?' · прервёт концентрацию':'')
    const frenzy=d.jobs.some(j=>j.sub?.id==='berserker')?
      button('rage14','Ярость с бешенством','flame','small','frenzy',reason?'disabled':'')+'<small>Когда ярость закончится, истощение возрастёт на один уровень.</small>':''
    return '<div class="stack">'+button('rage14','Войти в ярость · '+count,'flame','small','start',reason?'disabled':'')+frenzy+
      '<small>'+hint+'</small>'+warning+'</div>'
  }
  const duration=d.counts.barbarian>=15?'Непрерывная ярость действует и без атак или полученного урона.':
    'Если с прошлого хода вы не атаковали врага и не получали урон, завершите ярость в конце хода.'
  const benefits=heavy?'':'Преимущество на проверки и спасброски Силы. +'+d.rageDamage+' к урону рукопашных атак от Силы. '
  const mindless=d.effects.mindlessRage?' Испуг и очарование временно не действуют.':''
  const dc=relentlessDC14(h,d)
  return '<div class="stack">'+info('Ярость','Раундов осталось · '+h.rage+' / 10')+warning+
    (h.martial?.frenzy?'<small>Бешенство · со следующего хода доступна бонусная рукопашная атака. В конце ярости истощение +1.</small>':'')+
    (dc?'<small>Непреклонная ярость · выберите защиту перед вводом урона. Спасбросок Телосложения Сл '+dc+' оставляет 1 хит. После каждой попытки Сл растёт на 5 до короткого или долгого отдыха.</small>':'')+
    '<small>'+benefits+'Заклинания и концентрация недоступны.'+mindless+'</small>'+
    '<small>'+duration+'</small><div class="tabs">'+button('rage14','Прошёл раунд','','small','round')+
    button('rage14','Завершить ярость','','small','end')+'</div></div>'
}
