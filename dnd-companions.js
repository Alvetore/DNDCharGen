import {beasts} from './dnd-azeroth.js'

const limit=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
const name=value=>typeof value==='string'?value.trim().slice(0,60):''
export function readCompanions(input){
  const out={}
  for(const id of ['ranger','artificer']){
    const raw=input?.[id]
    if(!raw||typeof raw!=='object')continue
    out[id]={name:name(raw.name),damage:limit(raw.damage,999),repairs:limit(raw.repairs,3),
      form:id==='ranger'&&typeof raw.form==='string'&&Object.hasOwn(beasts,raw.form)?raw.form:'land'}
  }
  return out
}
const plus=n=>n<0?String(n):'+'+n
export function classCompanions(h,d){
  const list=[]
  for(const {id,sub,levels:l,pet} of d.jobs){
    const steel=id==='artificer'&&sub?.name==='Боевой кузнец'
    if(!steel&&(id!=='ranger'||sub?.name!=='Повелитель зверей'))continue
    const state=h.companions[id],form=pet?.form||state?.form||'land'
    const beast=beasts[form],mod=d.mods[steel?3:4]
    const caster=d.magic.sources.find(s=>s.jobId===id)
    const modifiers=steel?[2,1,2,-3,0,-2]:form==='land'?[2,2,2,-1,2,0]:[-2,3,1,-1,2,0]
    const hp=steel?5*(l+1):(beast.hitDie/2+1)*(l+1)+(pet?.hpBonus||0)
    const speed=pet?.speedBonus||0
    list.push({id,steel,level:l,form,source:sub.name,warcraft:!!pet,
      key:steel?'class/artificer#feature.battle-smith.steel-defender':beast.key,
      name:state?.name||'',title:steel?'Стальной защитник':beast.name,
      hp,current:Math.max(0,hp-(state?.damage||0)),ac:(steel?12:13)+mod,
      attack:caster?.attack??d.pb+mod,dc:caster?.dc??8+d.pb+mod,
      damage:'1к'+(steel?8:beast.damageDie)+plus((steel||form!=='sky'?2:3)+mod),
      speed:steel?'40 фт.':(beast.walk+speed)+' фт., '+beast.move+' '+(beast.speed+speed)+' фт.',
      repairs:3-(state?.repairs||0),mod,dark:!steel&&form==='sea'?90:60,
      checks:modifiers.map(n=>n+d.pb),
      note:steel?'Иммунитет к яду, истощению, отравлению и очарованию. Отражение атаки даёт помеху при атаке на другую цель в пределах 5 фт.':beast.strike})
  }
  return list
}
export function restCompanions(h,d){
  for(const c of d.companions){
    const state=h.companions[c.id]
    if(!state)continue
    if(c.current)state.damage=0
    state.repairs=0
  }
}
export function changeCompanion(h,d,id,action,value,roll){
  const c=d.companions.find(x=>x.id===id)
  if(!c)return
  const state=h.companions[id]||{damage:0,name:'',form:c.form,repairs:0}
  let message
  if(action==='name')state.name=name(value)
  else if(action==='form'&&!c.steel&&!c.warcraft&&typeof value==='string'&&Object.hasOwn(beasts,value)){
    if(value!==c.form)state.damage=0
    state.form=value
  }else if(c.current&&['damage','heal'].includes(action)&&Number.isInteger(value)&&value>0&&value<=999){
    state.damage=limit(c.hp-c.current+(action==='damage'?value:-value),c.hp)
  }else if(action==='repair'&&c.steel&&c.repairs&&c.current&&c.current<c.hp&&roll){
    const n=Math.max(0,roll(8)+roll(8)+c.mod)
    state.damage=Math.max(0,state.damage-n)
    state.repairs++
    message='Ремонт · восстановлено '+Math.min(n,c.hp-c.current)+' хитов'
  }else if(action==='replace'&&!c.current){
    state.damage=state.repairs=0
    message='Новый спутник после долгого отдыха'
  }else if(action==='revive'&&!c.current){
    const slot=d.magic.slotPools.find(p=>p.key===value&&p.left)
    if(!slot||d.conditions.has('incapacitated')||h.damage>=d.hp||h.exhaustion===6)return
    h.spent[slot.key]=slot.max-slot.left+1
    state.damage=0
    message='Ячейка потрачена · восстановление после 1 минуты'
  }else return
  h.companions[id]=state
  return message||'Сведения о спутнике обновлены'
}
