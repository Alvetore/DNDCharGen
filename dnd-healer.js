import {calculate,changeHitPoints,healingDie,isDead,spend} from './rules.js'

// Keep charges separate from item ownership. A long rest does not refill a
// kit or remove it from the inventory. Imported and custom packs use names.
function countKits(text){
  if(!text)return 0
  let kits=0
  for(const name of text.split(/[,;\n()]| и /i)){
    const m=name.trim().match(/^(?:[•*-]\s*)?(?:(\d+)\s*[xх×]?\s*)?комплект(?:а|ов)? целителя(?:\s*[xх×]\s*(\d+))?\.?$/i)
    if(m)kits+=Math.min(500,Number(m[1]||m[2]||1))
  }
  return kits
}
export function healerKit(h,d){
  if(d.classic)return
  const max=10*([d.pack,d.bgPack,h.extra].reduce((n,s)=>n+countKits(s),0)+
    (d.addedItems||[]).filter(s=>s==='Комплект целителя').length)
  const healer=d.traits.includes('Лекарь')
  if(!max&&!healer)return
  const used=Number.isInteger(h.choices.kitUses)?Math.max(0,Math.min(max,h.choices.kitUses)):0
  const ready=used<max&&h.damage<d.hp&&!isDead(h,d)&&!d.conditions.has('incapacitated')&&!d.effects.potionGas
  const options=[]
  if(ready&&healer){
    if(h.damage)for(const r of d.resources)if(r.hitDie&&r.left)
      options.push({...healingDie(d,r),key:r.key,pool:r,self:true,bonus:d.pb})
    for(const sides of [4,6,8,10,12,20])options.push({key:'ally'+sides,count:1,sides,bonus:d.pb})
  }
  if(ready)options.push({key:'stabilize'})
  return {max,left:max-used,used,options,healer,fast:d.jobs.some(j=>j.sub?.name==='Вор'&&j.levels>=3)}
}

export function useHealerKit(h,key,roll){
  const d=calculate(h),kit=healerKit(h,d)
  const action=kit?.options.find(o=>o.key===key)
  if(!action)return
  if(key==='stabilize'){
    h.choices.kitUses=kit.used+1
    return {stabilized:true}
  }
  const {sides,bonus,self,pool,maximum,double,minimum=1}=action
  const face=maximum?sides:roll(sides)
  if(!Number.isInteger(face)||face<1||face>sides)return
  const die=Math.max(minimum,face)
  const total=(die+bonus)*(double?2:1)
  const healed=self?Math.min(h.damage,total):total
  if(self){
    if(!changeHitPoints(h,d,healed))return
    spend(h,pool)
  }
  h.choices.kitUses=kit.used+1
  return {face,die,total,healed}
}
