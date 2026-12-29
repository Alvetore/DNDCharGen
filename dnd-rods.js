// DMG 2024 pp. 299, 301. Keep absorbed levels separate from expendable
// energy. Neither counter is a charge pool or a real class spell slot.
const within=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
const hour=600,day=24*hour
export const stayDays=guests=>Math.floor(200/guests)
export const validEnergy=v=>within(v?.total,0,50)&&within(v.left,0,v.total)
export function readRod(entry,item,row){
  if(entry.en==='Rod of Absorption'&&validEnergy(row.energy)){
    const {total,left}=row.energy
    item.energy={total,left}
  }
  if(entry.en!=='Rod of Security'||!row.retreat)return
  const {guests,left,wait,heals}=row.retreat
  if(!within(guests,1,200))return
  const duration=stayDays(guests)*day
  if(!within(left,0,duration)||!within(wait,0,10*day)||!within(heals,0,Math.floor((duration-left)/hour)))return
  if(left&&wait!==Math.max(0,10*day-duration+left))return
  if(left||wait||heals)item.retreat={guests,left,wait,heals}
}
export function rodState(m,item){
  if(m.entry.en==='Rod of Absorption'){
    if(item.energy){
      const {total,left}=item.energy
      m.energy={total,left}
      if(total===50&&!left){
        m.active=false
        m.broken=true
        m.effect='Магия исчерпана · поглощено 50/50'+(m.attuned?' · снимите настройку':'')
      }else if(m.active)m.effect='Энергия · '+left+' ур. · поглощено '+total+'/50 за всё время'
    }else if(m.active)m.effect='Укажите начальную энергию либо бросьте 1к10 при находке'
  }
  if(m.entry.en==='Rod of Security'){
    if(item.retreat)m.retreat={...item.retreat}
    if(m.active||m.retreat)m.effect=m.retreat?.left?'На демиплане · существ '+m.retreat.guests+' · без старения, еда и вода есть':
      'Действие Магия · до 199 видимых согласных спутников и вы. Перерыв 10 дней с момента входа.'
  }
}

export function changeRod(m,item,action,value,d){
  if(!m||!item)return false
  if(m.entry.en==='Rod of Absorption'&&m.active){
    if(action==='setEnergy'&&!item.energy&&validEnergy(value)){
      item.energy={total:value.total,left:value.left}
      return true
    }
    const energy=item.energy
    if(action!=='absorbSpell'||!energy||!within(value,0,9)||energy.total===50||energy.total+value>50||d.effects.slow)return false
    energy.total+=value
    energy.left+=value
    return true
  }
  if(m.entry.en==='Rod of Security'){
    const r=item.retreat
    if(action==='exitPlane'&&r?.left){
      r.left=0
      if(!r.wait&&!r.heals)delete item.retreat
      return true
    }
    if(action==='enterPlane'&&m.active&&!r&&within(value,1,200)){
      item.retreat={guests:value,left:stayDays(value)*day,wait:10*day,heals:0}
      return true
    }
  }
  return false
}

export function tickRetreat(item,rounds,damage){
  const r=item.retreat
  if(!r)return
  const before=r.left
  r.left=Math.max(0,r.left-rounds)
  r.wait=Math.max(0,r.wait-rounds)
  const hours=Math.ceil(before/hour)-Math.ceil(r.left/hour)
  // Decide which class hit die to roll after the clock advances. No new
  // healing accrues when unhurt or outside the demiplane.
  if(!damage||!before)r.heals=0
  else r.heals+=hours
  if(!r.left&&!r.wait&&!r.heals)delete item.retreat
}

export function rodSlots(d,spell,mastery){
  const rod=d.magicGear.items.find(m=>m.active&&m.energy?.left)
  if(!rod)return []
  const max=Math.min(5,rod.energy.left,Math.max(0,...d.magic.slotPools.map(p=>p.level)))
  const options=[]
  for(let level=spell.level+Number(mastery);level<=max;level++){
    const method='rodSlot:'+rod.id+':'+level
    const pool={rod:rod.id,level,key:method,left:rod.energy.left,max:rod.energy.total}
    options.push({method,label:'Жезл поглощения · '+level+' ур. · −'+level+' энергии',cost:level,pool})
  }
  return options
}
