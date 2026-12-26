import {companions14} from './dnd-14-shape.js'

// SRD 5.1, beast attacks. An automatic grapple uses the attack's own
// restrictions. Size limits below apply to Swallow, not to the initial hit.
const grip=(escape,restrained=true,index=0)=>({escape,restrained,index,limit:1})
const claws=escape=>({...grip(escape,false),claws:true,limit:2})
export const grips14={
  octopus:grip(10,false),'giant-crab':claws(11),'constrictor-snake':grip(14,true,1),
  'giant-frog':{...grip(11),maxSize:1,acid:'2к4'},crocodile:grip(12),'giant-octopus':grip(16),
  'giant-toad':{...grip(13),maxSize:2,acid:'3к6'},'giant-constrictor-snake':grip(16,true,1),
  'giant-scorpion':claws(12),'giant-crocodile':grip(16)
}
export const sizes=['Крошечный','Маленький','Средний','Большой','Огромный','Громадный']
export const side=pet=>pet?'pet':'shape'
const eligible=(e,p)=>!!p&&p.size<=e.maxSize
const same=(a,b)=>a?.name.toLowerCase()===b.name.toLowerCase()
export const canSwallow=(e,state)=>!state.swallowed&&eligible(e,state.held[0])
function targetData(data){
  const name=typeof data?.name==='string'?data.name.trim():''
  if(name&&name.length<=60&&Number.isInteger(data.size)&&sizes[data.size])return {name,size:data.size}
}

export function readPrey14(h,data,canHold){
  const out={}
  for(const key of ['shape','pet']){
    const raw=data?.[key],id=raw?.id
    if(typeof id!=='string'||!Object.hasOwn(grips14,id))continue
    if(key==='shape'){
      if(h.shape?.id!==id)continue
    }else{
      const ranger=h.path.filter(k=>k==='ranger').length
      const f=companions14.find(f=>f.id===id)
      if(ranger<3||h.subclasses.ranger!==1||h.choices.beastCompanion!==id||!f||
        h.spent.companionDamage>=Math.max(f.hp,4*ranger))continue
    }
    const e=grips14[id],state={id,held:[]}
    const swallowed=targetData(raw.swallowed)
    if(eligible(e,swallowed)){
      state.swallowed=swallowed
      state.due=Number.isSafeInteger(raw.due)&&raw.due>0?Math.min(raw.due,9999):0
    }
    if(Array.isArray(raw.held)&&(key==='pet'||canHold)){
      for(const row of raw.held.slice(0,e.limit)){
        const p=targetData(row)
        if(p&&!same(state.swallowed,p)&&!state.held.some(t=>same(t,p)))state.held.push(p)
      }
    }
    if(state.held.length||state.swallowed)out[key]=state
  }
  return out
}

export function syncPrey14(h,d){
  for(const key of ['shape','pet']){
    const state=h.prey?.[key]
    if(!state)continue
    const actor=key==='shape'?d.shape:d.companion
    if(key==='shape'&&!d.canAct)state.held=[]
    if(!actor?.hp||actor.id!==state.id||!state.held.length&&!state.swallowed)delete h.prey[key]
  }
}

export function tickPrey14(h,rounds){
  if(!h.prey)return
  if(!h.shape)delete h.prey.shape
  for(const state of [h.prey.shape,h.prey.pet]){
    if(state?.swallowed)state.due=Math.min(9999,state.due+rounds)
  }
}

export function capture14(h,ctx,fields){
  const {pet,id,e,state}=ctx
  if(state?.held.length>=e.limit)return 'Все захваты заняты.'
  const size=fields.preySize?.value
  const p=targetData({name:fields.preyName?.value,size:/^[0-5]$/.test(size)?Number(size):-1})
  if(!p)return 'Укажите имя и размер цели.'
  if(state&&(state.held.some(t=>same(t,p))||same(state.swallowed,p)))return 'Эта цель уже отмечена.'
  h.prey??={}
  const entry=h.prey[side(pet)]??={id,held:[]}
  entry.held.push(p)
}
