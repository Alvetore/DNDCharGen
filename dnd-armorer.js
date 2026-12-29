// Артефактор 2024, Бронник. The suit is a worn armor, not an extra inventory item.
import {tempGrant} from './dnd-feats.js'
export const armorModels=['Дредноут','Лазутчик','Страж']
const powers={
  Дредноут:['armorGiant','Гигантский стан'],
  Лазутчик:['armorFlight','Полёт лазутчика'],
  Страж:['armorPull','Притяжение стража']
}
export function armorerProfile(h,jobs,inv,dead,merged){
  const job=jobs.find(j=>j.id==='artificer'&&j.sub?.name==='Бронник'&&j.levels>=3)
  const c=h.choices,worn=inv.worn?.name
  // Taking the suit off suspends it. Donning a different suit ends the enchantment.
  if(dead||c.arcaneArmor!=='yes'||worn&&c.arcaneSuit&&c.arcaneSuit!==worn){
    delete c.arcaneSuit
    if(c.arcaneArmor==='yes')c.arcaneArmor='no'
  }
  const active=!!(job&&worn&&c.arcaneArmor==='yes')
  if(active){
    c.arcaneSuit=worn
    inv.slow=false
  }
  if(c.armorField){
    if(c.armorField!==h.temp)delete c.armorField
    else if(!active&&!merged){
      h.temp=0
      delete c.armorField
    }
  }
  const model=armorModels.includes(c.armorModel)?c.armorModel:armorModels[0]
  const perfect=job?.levels>=15
  const giant=active&&model==='Дредноут'
  const stealth=active&&model==='Лазутчик'
  if(!giant&&!merged)delete h.effects.armorGiant
  if(!(stealth&&perfect)&&!merged)delete h.effects.armorFlight
  if(!job)return
  const [key,name]=powers[model]
  const size=c.armorSize==='Нет места'||perfect&&c.armorSize==='Огромный'?c.armorSize:'Большой'
  const enlarged=!!(giant&&h.effects.armorGiant)
  return {active,model,levels:job.levels,perfect,stealth,size,
    stat:c.armorStat==='base'?Number(model==='Лазутчик'):3,
    power:active&&(giant||perfect)?{key,name}:null,
    enlarged,reach:enlarged?(perfect?10:5):0,flight:!!(stealth&&perfect&&h.effects.armorFlight)}
}

export function armorAttack(d){
  const {model,levels,perfect,stat,reach,stealth}=d.armorer
  const upgrade=Number(levels>=9)
  const bonus=upgrade+(stealth&&d.activeStyles.includes('Стрельба')?2:0)
  const damage=d.mods[stat]+upgrade
  const a={armorer:true,stat,trained:true,bonus,attack:d.pb+d.mods[stat]+bonus}
  if(model==='Дредноут')Object.assign(a,{
    name:'Силовой разрушитель',type:'Силовой',damage:perfect?'2к6':'1к10',
    properties:'Простое рукопашное · Досягаемость '+(10+reach)+' фт.',
    notes:'Попадание по цели меньше вас · можно оттолкнуть или притянуть по прямой на расстояние до 10 фт.'})
  if(model==='Лазутчик')Object.assign(a,{
    name:'Метатель молний',type:'Электричество',damage:perfect?'2к6':'1к6',
    properties:'Простое дальнобойное · 90/300 фт.',
    notes:'При попадании раз в свой ход можно нанести ещё 1к6 урона Электричеством.'+
      (perfect?' До начала вашего следующего хода получившая урон цель излучает Тусклый свет на 5 фт. и атакует вас с Помехой.':'')})
  if(model==='Страж')Object.assign(a,{
    name:'Звуковой удар',type:'Звук',damage:perfect?'1к10':'1к8',
    properties:'Простое рукопашное · 5 фт.',
    notes:'До начала вашего следующего хода поражённая цель с Помехой атакует всех, кроме вас.'})
  if(damage)a.damage+=(damage>0?'+':'')+damage
  return a
}

export function useArmorPower(h,d,key,spend){
  const a=d.armorer
  if(!a?.active)return null
  if(key==='armorField'){
    const amount=tempGrant(d,a.levels)
    if(a.model!=='Страж'||2*h.damage<d.hp||h.temp>=amount)return null
    h.temp=h.choices.armorField=amount
    return 'Защитное поле · '+h.temp+' временных хитов'
  }
  if(a.power?.key!==key)return null
  if(h.effects[key]){
    delete h.effects[key]
    return a.power.name+' · действие завершено'
  }
  const pool=d.resources.find(r=>r.key===key)
  if(!pool?.left)return null
  spend(h,pool)
  if(key==='armorGiant')h.effects.armorGiant=10
  if(key==='armorFlight')h.effects.armorFlight=1
  return a.power.name+' · осталось '+(pool.left-1)+' из '+pool.max
}
