// LSS v1 has switchable effects but no native round counters. Keep the
// remaining time in their readable descriptions. Only our own tagged rows
// can become timers, and only for a spell, condition or item on this sheet.
import {calculate,conditions} from './rules.js'
import {book} from './book.js'
import {durations,readBattle,damageTypes} from './dnd-effects.js'
import {buffNames,buffScopes,buffValues,readBuff,readSession} from './dnd-session.js'
import {heroSpell} from './dnd-spells.js'
import {readItemPowers,endItemEffect} from './dnd-item-powers.js'
import {replicaLabel} from './dnd-replicas.js'
import {number} from './lss-common.js'

const prefix='forge24:1:'
const row=(key,name,description)=>({id:prefix+key,name,description})
const between=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const round=n=>n===true?'До отмены':n+' р.'
const parseTime=s=>s==='До отмены'?true:/^\d+ р\.$/.test(s)?parseInt(s):undefined
const potionChoice={
  potionFire:['potionFireUses','Выдохов',v=>between(v,1,3)],
  potionDragon:['potionDragonType','Урон',v=>['Кислота','Огонь','Холод','Электричество','Яд'].includes(v)],
  potionLove:['loveMix','Миксология',v=>v===1],
  potionHeroism:['heroismTemp','Временные хиты',v=>between(v,1,15)]
}
function timed(key,n,choices){
  const [field,label,valid]=potionChoice[key]||[]
  const value=choices[field]
  const extra=valid?.(value)?' · '+label+' '+value:''
  return row('timer:'+key,durations[key][0],round(n)+extra)
}

const itemFields={
  cooldown:'Перерыв',speedSpent:'Потрачено раундов',fuelLeft:'Топливо',brewLeft:'Варка',rebirthLeft:'Возрождение',
  adderDamage:'Урон навершию',shieldDrop:'Обе руки заняты',keel:'Килевая лодка',hooded:'Колпак опущен',
  daylight:'Дневной свет',floating:'Парение',outsideCandle:'Вне света',smokeAge:'Рост дыма'
}
const hasGearState=item=>item.effectRounds||item.cooldown||item.speedSpent||item.fuelLeft||item.brewLeft||item.rebirthLeft||item.clouds
const gearKey=m=>'gear:'+(m.copy||0)+':'+m.key
function gearRow(item){
  const entry=book.get(item.key)
  // Two permanent toggles already have editable, unambiguous v11 item rows.
  if(!hasGearState(item)||['Immovable Rod',"Aviana's Feather"].includes(entry.en))return
  const lines=[item.effectRounds?round(item.effectRounds):'Остаток']
  for(const [key,name] of Object.entries(itemFields)){
    const value=item[key]
    if(value!=null)lines.push(value===true?name:name+' '+value)
  }
  if(item.ride)lines.push('Груз '+item.ride.weight+(item.ride.size?' · '+item.ride.size:''))
  if(item.clouds)lines.push('Облака '+item.clouds.map(c=>c.radius+'/'+c.left).join(', '))
  return row(gearKey(item),item.copy?replicaLabel(item):entry.name,lines.join('\n'))
}
function readGear(item,lines){
  const state={effectRounds:parseTime(lines[0])}
  for(const text of lines.slice(1)){
    if(text.startsWith('Груз ')){
      const [weight,size]=text.slice(5).split(' · ')
      state.ride={weight:Number(weight),size}
    }else if(text.startsWith('Облака ')){
      state.clouds=text.slice(7).split(', ').slice(0,100).map(s=>{
        const [radius,left]=s.split('/').map(Number)
        return {radius,left}
      })
    }else for(const [key,name] of Object.entries(itemFields)){
      if(text===name)state[key]=true
      else if(text.startsWith(name+' '))state[key]=Number(text.slice(name.length+1))
    }
  }
  const clean={key:item.key,copy:item.copy,equipped:item.equipped,charges:item.charges}
  readItemPowers(book.get(item.key),clean,{...item,...state})
  return clean
}
function clearGear(m){
  for(const field of Object.keys(itemFields))delete m[field]
  delete m.ride
  delete m.clouds
  delete m.effectRounds
}

const line=(label,s)=>s?'\n'+label+' '+s:''
function buffRow(b,index){
  const extra=b.kind==='custom'?line('Область',buffScopes[b.scope])+line('Режим',buffValues[b.mode])+line('Значение',b.value)+line('Навык',b.skill):''
  return row('buff:'+index+':'+b.kind,b.name||buffNames[b.kind],
    round(b.left||true)+line('Выбор',b.choice)+extra+line('Источник',b.source))
}
function focusRow(f,spell){
  const lines=[round(f.left),'Уровень '+f.level,f.self?'На себя':'На другую цель']
  if(f.itemVariant)lines.push('Жезл сноходца')
  if(f.phantom)lines.push('Иллюзия')
  if(f.markWind)lines.push('Старшая метка бури')
  if(f.sunChild)lines.push('Дитя солнца')
  if(f.checks.length)lines.push('Проверки Сл '+f.checks.join(', '))
  if(f.failedCheck){
    const {dc,total,rolls,ring}=f.failedCheck
    lines.push('Провал '+[dc,total,...rolls||[]].filter(n=>n!=null).join(', '))
    if(ring)lines.push('Кольцо '+[ring.base,...ring.rolls].join(', '))
  }
  return row('focus:'+f.id,'Концентрация · '+spell.name,
    lines.join('\n')+line('Выбор',f.choice)+line('Оружие',f.weapon))
}
const pending=n=>row('poison','Яд · Телосложение Сл 13','При провале · '+n*600+' р.')
const ogre=row('ogre','Проклятие Короны короля огров','Требуется втрое больше пищи')
const curse=t=>row('curse','Проклятие Доспеха уязвимости','Сопротивление · '+t)
const condition=(k,n)=>row('condition:'+k,conditions[k],round(n))

// Numeric fields and attacks are interpreted against the same resting sheet
// in both directions. Never turn a temporary increase into a permanent edit.
function detach(h,save){
  for(const [key,n] of Object.entries(h.effects)){
    // The artificer's suit already has its own editable duration in traits.
    if(!n||key==='armorGiant'||key==='armorFlight')continue
    const effect=timed(key,n,h.choices)
    delete h.effects[key]
    if(potionChoice[key])delete h.choices[potionChoice[key][0]]
    save(effect,/^(?:slow|faith|armor|haste|shield|longstrider|innate|potion(?:Str\d+|Haste|Titans|Freedom)|rage)$/.test(key))
  }
  if(h.choices.ogreCurse===1){delete h.choices.ogreCurse;save(ogre,false)}
  if(between(h.choices.potionPoisonSave,1,2)){
    save(pending(h.choices.potionPoisonSave),false)
    delete h.choices.potionPoisonSave
  }
  if(h.vulnerabilityCurse){save(curse(h.vulnerabilityCurse),false);delete h.vulnerabilityCurse}
  for(const [k,n] of Object.entries(h.conditionRounds)){
    if(!Object.hasOwn(conditions,k))continue
    save(condition(k,n),false)
    delete h.conditionRounds[k]
  }
  for(const m of [...h.magicItems,...h.replicas.items]){
    const effect=gearRow(m)
    if(!effect)continue
    clearGear(m)
    save(effect,['Animated Shield','Boots of Speed','Mechanical Mobility Wonder','Veteran’s Cane'].includes(book.get(m.key).en))
  }
  for(let i=h.buffs.length-1;i>=0;i--){
    const buff=h.buffs.pop()
    save(buffRow(buff,i))
  }
  const f=h.focus,spell=f&&!f.item&&heroSpell(h,f.id)
  // A bound creature and custom spells require their own source records.
  if(spell&&!spell.custom&&!h.summons.some(s=>s.bound)){
    h.focus=null
    save(focusRow(f,spell))
  }
}
export function pauseEffects(h){detach(h,()=>{})}

function changes(a,b){
  const out={ac:a.ac-b.ac,'speed.walk':a.speed-b.speed,'hp.max':a.hp-b.hp,
    'stat.str.score':a.scores[0]-b.scores[0],'save.dex':a.saves[1]-b.saves[1],
    'skill.stealth':a.skillBonus['Скрытность']-b.skillBonus['Скрытность']}
  const one=a.magic.sources[0],two=b.magic.sources[0]
  if(one&&two)out.spellDC=one.dc-two.dc
  return out
}
export function exportEffects(h,d){
  if(!Object.keys(h.effects).length&&!Object.keys(h.conditionRounds).length&&!h.focus&&!h.buffs.length&&
    !h.choices.ogreCurse&&!h.choices.potionPoisonSave&&!h.vulnerabilityCurse&&
    !h.magicItems.some(hasGearState)&&!h.replicas.items.some(hasGearState))return {}
  const working=structuredClone({...h,portrait:''}),effects=[],bonuses=[]
  working.beastForm=null
  let base=d
  detach(working,(effect,numeric=true)=>{
    effects.push(effect)
    if(!numeric)return
    // Calculation normalizes choices and can end other effects. Each probe is
    // isolated so that it cannot mutate the next exported timer.
    const next=calculate(structuredClone(working))
    for(const [target,value] of Object.entries(changes(base,next))){
      if(!value)continue
      const id=effect.id+':'+target+':'+value
      bonuses.push({id,label:effect.name,target,value,mode:'add',source:{kind:'effect',refId:effect.id,label:effect.name}})
    }
    base=next
  })
  return {effects,bonuses,base}
}

// Strip only the layers emitted for our timed effects. A player's own bonus
// linked to a status stays subject to LSS's normal layer and disable rules.
export function splitEffects(sheet){
  const supplied=Array.isArray(sheet.effects)
  const ours=e=>typeof e?.id==='string'&&e.id.startsWith(prefix)
  const rows=supplied?sheet.effects.filter(ours):[]
  const generated=b=>b?.source?.kind==='effect'&&typeof b.source.refId==='string'&&b.source.refId.startsWith(prefix)&&
    b.id===b.source.refId+':'+b.target+':'+b.value&&b.mode==='add'
  const bonuses=Array.isArray(sheet.bonuses)?sheet.bonuses.filter(b=>!generated(b)):sheet.bonuses
  if(!rows.length&&bonuses?.length===sheet.bonuses?.length)return {sheet,rows,supplied}
  const foreign=supplied?sheet.effects.filter(e=>!ours(e)):[]
  return {sheet:{...sheet,bonuses,effects:foreign?.length?foreign:undefined},rows,supplied}
}

function restore(h,e){
  if(e.id.length>200||typeof e.description!=='string'||e.description.length>4096||
    e.disabled!=null&&typeof e.disabled!=='boolean')return false
  const lines=e.description.split('\n'),key=e.id.slice(prefix.length)
  const [type,id,sub]=key.split(':')
  const valid=expected=>expected?.id===e.id&&e.name===expected.name&&e.description===expected.description
  const value=name=>lines.find(s=>s.startsWith(name+' '))?.slice(name.length+1)||''
  if(type==='timer'&&Object.hasOwn(durations,id)&&!['armorGiant','armorFlight'].includes(id)){
    const [time,extra]=lines[0].split(' · '),test={effects:{}}
    readBattle(test,{effects:{[id]:parseTime(time)}})
    const n=test.effects[id],choices={}
    if(!n)return false
    const [field,label,allowed]=potionChoice[id]||[]
    if(field&&extra){
      const raw=extra.slice(label.length+1),v=field==='potionDragonType'?raw:Number(raw)
      if(!allowed(v))return false
      if(field!=='heroismTemp'||v===h.temp)choices[field]=v
      else if(valid(timed(id,n,{[field]:v}))){
        // The player edited their temporary HP in LSS. Don't claim a
        // different source's temporary HP when this potion expires.
        if(!e.disabled)h.effects[id]=n
        return true
      }
    }
    if(!valid(timed(id,n,choices)))return false
    if(!e.disabled){
      h.effects[id]=n
      Object.assign(h.choices,choices)
    }else if(choices.heroismTemp&&choices.heroismTemp===h.temp)h.temp=0
  }else if(type==='condition'&&Object.hasOwn(conditions,id)){
    const n=parseTime(lines[0])
    if(!between(n,1,14400)||!valid(condition(id,n)))return false
    if(e.disabled)h.conditions=h.conditions.filter(k=>k!==id)
    else if(h.conditions.includes(id))h.conditionRounds[id]=n
  }else if(type==='gear'){
    const item=[...h.magicItems,...h.replicas.items].find(m=>gearKey(m)===key)
    if(!item||item.broken)return false
    const clean=readGear(item,lines)
    if(!valid(gearRow(clean)))return false
    if(e.disabled&&clean.effectRounds)endItemEffect(clean,h)
    // Never let an effect row override an inventory quantity, counter or bond.
    for(const k of [...Object.keys(itemFields),'effectRounds','ride','clouds','candleLeft','xrayUsed'])
      if(clean[k]!=null)item[k]=clean[k]
    if(e.disabled&&clean.equipped===false)item.equipped=false
  }else if(type==='buff'){
    const n=parseTime(lines[0])
    if(!between(Number(id),0,29)||h.buffs.length>=30)return false
    const b=readBuff({kind:sub,left:n===true?0:n,name:e.name,source:value('Источник'),choice:value('Выбор'),
      mode:Object.keys(buffValues).find(k=>buffValues[k]===value('Режим')),
      scope:Object.keys(buffScopes).find(k=>buffScopes[k]===value('Область')),
      value:Number(value('Значение')),skill:value('Навык')})
    if(!b||!valid(buffRow(b,Number(id))))return false
    if(!e.disabled)h.buffs.unshift(b)
  }else if(type==='focus'){
    const spell=heroSpell(h,id)
    if(!spell||spell.custom||h.focus)return false
    const checks=value('Проверки Сл')
    const [dc,total,...rolls]=value('Провал').split(', ').map(Number)
    const [base,...dice]=value('Кольцо').split(', ').map(Number)
    const failedCheck=dc?{dc,total,rolls:rolls.length?rolls:undefined,ring:dice.length?{base,rolls:dice}:undefined}:undefined
    const scratch={...h,summons:[],buffs:[],conditionRounds:{}}
    readSession(scratch,{focus:{id,left:parseTime(lines[0]),level:Number(value('Уровень')),self:lines.includes('На себя'),
      choice:value('Выбор'),weapon:value('Оружие'),itemVariant:lines.includes('Жезл сноходца')?'sleepwalker':undefined,
      phantom:lines.includes('Иллюзия'),markWind:lines.includes('Старшая метка бури'),sunChild:lines.includes('Дитя солнца'),
      checks:checks?checks.split(', ').map(Number):[],
      failedCheck}})
    if(!scratch.focus||!valid(focusRow(scratch.focus,spell)))return false
    if(!e.disabled)h.focus=scratch.focus
  }else if(valid(ogre)){
    if(!e.disabled)h.choices.ogreCurse=1
  }else if(type==='poison'){
    const n=[1,2].find(i=>valid(pending(i)))
    if(!n)return false
    if(!e.disabled)h.choices.potionPoisonSave=n
  }else if(type==='curse'){
    const t=damageTypes.slice(0,3).find(t=>valid(curse(t)))
    if(!t)return false
    if(!e.disabled)h.vulnerabilityCurse=t
  }else return false
  return true
}

export function restoreEffects(h,incoming,prior,warnings){
  const rows=incoming.supplied?incoming.rows:prior?.rows||[]
  if(!rows?.length&&!prior?.rows.length)return
  const old=new Map(prior?.rows.map(r=>[r.id,r]))
  const counts=new Map()
  for(const row of rows)counts.set(row.id,1+(counts.get(row.id)||0))
  const notes=[]
  for(const e of rows){
    if(counts.get(e.id)===1&&restore(h,e))continue
    if(old.has(e.id)){
      restore(h,old.get(e.id))
      old.delete(e.id)
    }
    if(typeof e.name==='string')notes.push([e.name,e.disabled?'выключен':'активен',
      typeof e.description==='string'&&e.description].filter(Boolean).join(' · '))
  }
  if(notes.length){
    let block=h.blocks.find(b=>b.key==='effects')
    if(!block){block={key:'effects',title:'Эффекты LSS',text:''};h.blocks.push(block)}
    block.text=[block.text,...new Set(notes)].filter(Boolean).join('\n')
    warnings.push('Некоторые таймеры LSS не удалось подтвердить. Проверьте раздел «Эффекты LSS».')
  }
  if(h.effects.potionTitans||old.has(prefix+'timer:potionTitans')){
    const current=number(incoming.sheet.vitality?.['hp-current'])
    if(current!=null)h.damage=Math.max(0,calculate(h).hp-current)
  }
}
