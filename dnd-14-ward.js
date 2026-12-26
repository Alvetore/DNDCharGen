// The existence of the counter distinguishes a depleted ward from a ward
// that has not been created since the last long rest. A full ward costs 0.
export function setupWard14(h,d){
  const ward=d.resources.find(r=>r.key==='ward')
  if(!ward)return
  d.ward=ward
  ward.dormant=!Object.hasOwn(h.spent,'ward')
  if(ward.dormant)ward.left=0
  if(d.counts.wizard>=14)d.effects.spellGuard=true
}

export function wardSpell14(d,spell){
  return !!d.ward&&spell.school==='Ограждение'&&spell.level>0
}

export function chargeWard14(h,d,spell,level,create=true){
  if(!wardSpell14(d,spell)||!Number.isInteger(level)||level<spell.level||level>9)return
  const spent=h.spent.ward
  if(spent==null){
    if(create)h.spent.ward=0
  }else h.spent.ward=Math.max(0,Math.min(spent,d.ward.max)-2*level)
}

// PHB 2014 p. 115. The ward has its own hit points, with no resistances
// or immunities inherited from the wizard. Return only the amount absorbed.
export function absorbWard14(h,d,amount){
  if(!d.ward||!Object.hasOwn(h.spent,'ward')||!Number.isSafeInteger(amount)||amount<1)return 0
  const absorbed=Math.min(amount,Math.max(0,d.ward.max-h.spent.ward))
  h.spent.ward+=absorbed
  return absorbed
}

export function projectWard14(h,d,amount){
  if(!d.ward||d.counts.wizard<6||!d.canAct||
    !Number.isSafeInteger(amount)||amount<1||amount>9999||d.ward.left!==d.ward.max-h.spent.ward)return
  const absorbed=absorbWard14(h,d,amount)
  if(absorbed)return {absorbed,remaining:amount-absorbed}
}
