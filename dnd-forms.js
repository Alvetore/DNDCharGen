import {book} from './book.js'
import {skills,skillLabel} from './dnd-skills.js'

// Only individual beasts. The bestiary also contains swarms and spell stat blocks.
const forms=[...book.values()].filter(e=>e.group==='Зверь'&&e.cr&&!/^Swarm of /i.test(e.en)&&!e.pf).map(entry=>{
  const {fields,full,cr}=entry
  const scores=Array.from(full.split('\n')[1]?.matchAll(/(\d+) \(/g)||[],m=>+m[1])
  const [n,k=1]=cr.split('/').map(Number)
  const speed=fields.Скорость||''
  const skillBonus={}
  for(const part of fields.Навыки?.split(/, | · /)||[]){
    const m=part.match(/^(.+?) ([+−-]?\d+)$/)
    if(!m)continue
    const key=skills.find(s=>s===m[1]||skillLabel(s)===m[1])
    if(key)skillBonus[key]=Number(m[2].replace('−','-'))
  }
  const saves=Array.from(fields.Спасброски?.matchAll(/[+−-]\d+/g)||[],m=>Number(m[0].replace('−','-')))
  const attacks=[]
  for(const line of full.split('\n')){
    const hit=line.match(/^• (.+?) — (Ближняя или дальняя|Ближняя|Дальняя) ([+−-]?\d+) · (.*?)Урон (\d+)(?: \(([^)]+)\))?\s*([^+·]*)(.*)$/)
    if(!hit)continue
    attacks.push({name:hit[1],trained:true,attack:Number(hit[3].replace('−','-')),damage:hit[6]||hit[5],
      type:hit[7].trim(),stat:-1,properties:(hit[2]+' · '+hit[4]).replace(/ · $/,'').trim(),notes:hit[8].trim()})
  }
  return {entry,key:entry.key,cr:n/k,scores,saves,skillBonus,attacks,
    walk:Number(speed.match(/^(?:Ходьба )?(\d+)/)?.[1]||0),fly:Number(speed.match(/Пол[её]т (\d+)/)?.[1]||0),
    dark:Number(fields.Чувства?.match(/Т[её]мное зрение (\d+)/)?.[1]||0)}
}).filter(f=>f.cr<=6&&f.scores.length===6).sort((a,b)=>a.cr-b.cr||a.entry.name.localeCompare(b.entry.name,'ru'))

export const moonSpells=[[3,'Starry Wisp'],[3,'Cure Wounds'],[3,'Moonbeam'],[5,'Conjure Animals'],[7,'Fount of Moonlight'],[9,'Mass Cure Wounds']]
const recommended=['Wolf','Riding Horse','Rat','Spider','Black bear','Crocodile','Owl','Brown bear']
export function druidForms(h,jobs){
  const druid=jobs.find(j=>j.id==='druid')
  if(!druid||druid.levels<2)return
  const level=druid.levels,moon=druid.sub?.name==='Круг луны'
  const max=moon?Math.floor(level/3):level>=8?1:level>=4?.5:.25
  const options=forms.filter(f=>f.cr<=max&&(!f.fly||level>=8))
  const count=level>=8?8:level>=4?6:4,known=[]
  // Reserve explicit choices before filling empty slots so defaults cannot
  // displace a selected form after a level change.
  for(let i=0;i<count;i++){
    const form=options.find(f=>f.key===h.choices['beast'+i])
    known.push(known.includes(form)?undefined:form)
  }
  for(let i=0;i<count;i++)if(!known[i]){
    known[i]=options.find(f=>f.entry.en===recommended[i]&&!known.includes(f))||options.find(f=>!known.includes(f))
  }
  const active=known.find(f=>f.key===h.beastForm?.key)
  const duration=Math.floor(level/2)*600
  if(active)h.beastForm.left=Math.min(duration,h.beastForm.left)
  return {level,moon,max,known,options,active,duration,temp:level*(moon?3:1)}
}
export function canCastInForm(wild,spell){
  if(!wild?.active)return true
  if(wild.moon&&moonSpells.some(([l,en])=>l<=wild.level&&en===spell.en))return true
  const components=spell.custom?spell.components:book.get('spells/'+spell.id)?.fields.Компоненты
  return wild.level>=18&&!/стоимост|расходу|потребля|\d+\s*(?:зм|см|мм|эм|пм|gp|sp|cp|pp)|consum/i.test(components||'')
}
export function takeForm(h,d,key,wear=false){
  const wild=d.wildShape
  const pool=d.resources.find(r=>r.action==='shape')
  if(!wild||!wild.known.some(f=>f.key===key)||!pool?.left||h.damage>=d.hp||h.exhaustion>=6||d.conditions.has('incapacitated'))return false
  h.spent[pool.key]=pool.max-pool.left+1
  h.beastForm={key,left:wild.duration,wear:wear===true}
  h.temp=Math.max(h.temp,wild.temp)
  return true
}
// Only one slot per feature can be created between long rests. Keep these
// separate from sorcery points so a multiclass never grants the same slot twice.
export function readWildSlots(values){
  if(!Array.isArray(values))return []
  return [values.find(n=>n===1),values.find(n=>[2,4,6,8].includes(n))].filter(Boolean)
}
export function wildExchanges(h,d){
  const level=d.wildShape?.level
  const pool=d.resources.find(r=>r.action==='shape')
  if(!pool||level<5||h.damage>=d.hp||h.exhaustion>=6||d.conditions.has('incapacitated'))return []
  if(!pool.left)return d.magic.slotPools.filter(s=>s.left).map(slot=>({key:slot.key,slot,pool}))
  const options=[]
  const add=(slotLevel,cost)=>{
    if(d.magic.slots[slotLevel-1]<999)options.push({key:'create'+slotLevel,slotLevel,cost,pool})
  }
  if(!h.wildSlots.includes(1))add(1,1)
  if(level===20&&!h.wildSlots.some(n=>n>1))for(let i=1;i<=pool.left;i++)add(2*i,i)
  return options
}
export function exchangeWild(h,d,key){
  const choice=wildExchanges(h,d).find(o=>o.key===key)
  if(!choice)return false
  const {slot,pool,slotLevel,cost}=choice
  if(slot){
    h.spent[slot.key]=slot.max-slot.left+1
    h.spent[pool.key]=pool.max-1
  }else{
    h.spent[pool.key]=pool.max-pool.left+cost
    h.wildSlots.push(slotLevel)
  }
  return true
}
export function formDefense(wild,inv,mods){
  const beast=wild.active.entry
  const ac=Math.max(beast.ac,wild.moon?13+mods[4]:0)
  // Alternative AC calculations do not stack. Retain class features and
  // any shield explicitly allowed by the table for this shape.
  inv.ac=Math.max(inv.ac,ac+(inv.shield&&inv.training.shield?2:0))
}
export function applyFormChecks(wild,skillBonus,saves,mods){
  for(const [name,n] of Object.entries(wild.active.skillBonus))skillBonus[name]=Math.max(skillBonus[name],n)
  for(const [i,n] of wild.active.saves.slice(0,6).entries()){
    // A beast's base mental modifiers are replaced, not extra proficiencies.
    const base=Math.floor((wild.active.scores[i]-10)/2)
    if(n>base)saves[i]=Math.max(saves[i],n)
  }
  if(wild.moon&&wild.level>=6)saves[2]+=Math.max(0,mods[4])
}
