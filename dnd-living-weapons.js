import {calculate,isDead} from './rules.js'
import {itemRecord,endItemEffect} from './dnd-item-powers.js'
import {damageTypes} from './dnd-effects.js'

export const adderImmune=['Яд','Психический']

// Keep monster-facing decisions with the player. A held creature takes damage
// at the start of its own turn, independently of any later attack roll.
export function livingStrike(d,item){
  const p=item?.activation
  if(!item?.active||d.classic)return
  if(p?.adder&&p.left)return {name:'Укус гадюки',reach:5,kind:'strike',key:{attack:d.pb+d.mods[4],stat:4},
    damage:'1к6 Колющий + 3к6 Яд',type:'Колющий',extras:[['Яд',6,1,3]],attacks:1}
  if(p?.tentacle)return {name:'Щупальце',reach:15,kind:'spellAttack',key:{attack:9,stat:-1},
    damage:'1к6 Психический',type:'Психический',extras:[],attacks:3}
}

export function hurtAdder(h,id,n,type=''){
  if(!Number.isSafeInteger(n)||n<1||type&&!damageTypes.includes(type))return
  const item=calculate(h).magicGear.items.find(m=>m.id===id)
  if(!item?.activation?.adder||!item.activation.left||!item.bonded||item.broken)return
  if(adderImmune.includes(type))return 'Иммунитет навершия · '+type
  const record=itemRecord(h,item)
  record.adderDamage=(record.adderDamage||0)+n
  if(record.adderDamage<20)return 'Хиты навершия · '+(20-record.adderDamage)+'/20'
  endItemEffect(record)
  record.broken=true
  return 'Хиты навершия · 0/20 · посох уничтожен'
}

export function rollLivingWeapon(h,id,action,{roll,rollDamage,modal,button},history=[]){
  const d=calculate(h),item=d.magicGear.items.find(m=>m.id===id)
  if(action==='holdDamage'){
    if(item?.activation?.tentacle&&item.activation.left)
      rollDamage('Опутанная цель · Психический',{count:3,sides:6,bonus:0},[],false)
    return
  }
  const attack=livingStrike(d,item)
  if(!attack||history.length>=attack.attacks)return
  if(d.conditions.has('incapacitated')||d.effects.potionGas||h.damage>=d.hp||isDead(h,d))return
  const {name,reach,kind,key,type,extras,attacks}=attack
  const next=history.length+1
  const label=name+(attacks>1?' '+next+'/'+attacks:'')+' · '+reach+' фт.'
  const damage=(critical,follow)=>rollDamage(name+' · '+type,{count:1,sides:6,bonus:0},extras,critical,follow)
  if(action==='livingDamage')return damage(false)
  roll(label,20,0,1,{kind,key},[],(_faces,_result,_raw,test)=>{
    const results=[...history,test]
    const after=()=>{
      if(attacks===1)return
      const row=modal.querySelector('.rollActions')
      const summary=results.map((r,i)=>(i+1)+') '+(r.miss?'промах':r.total+(r.critical?' крит':''))).join(' · ')
      const save=next===attacks&&!results.some(r=>r.miss)
      row.insertAdjacentHTML('beforebegin','<p>Щупальца · '+summary+(save?'<br>Все три попали по одной цели? Ловкость Сл 15, при провале цель Опутана.':'')+'</p>')
      if(next<attacks){
        row.insertAdjacentHTML('beforeend',button('nextTentacle','Щупальце '+(next+1)+'/3','dices'))
        row.querySelector('[data-action=nextTentacle]').onclick=()=>rollLivingWeapon(h,id,action,{roll,rollDamage,modal,button},results)
      }else if(save&&!item.activation.left)
        row.insertAdjacentHTML('beforeend',button('itemEffect','Провал · опутать цель','','small',id))
    }
    const row=modal.querySelector('.rollActions')
    if(!test.miss){
      const label=test.critical?'Крит · '+(attacks===1?'2к6 + 6к6':'2к6'):'Урон · '+attack.damage
      row.insertAdjacentHTML('beforeend',button('livingHit',label,'dice-5','picked'))
      row.querySelector('[data-action=livingHit]').onclick=()=>damage(test.critical,after)
    }
    after()
  })
}
