import {itemDC} from './dnd-inscriptions.js'
import {mishap,gemNames} from './dnd-relic-spells.js'
import {spend} from './rules.js'
import {storedChoices,removeStoredSpell} from './dnd-stored-spells.js'
import {carriedSupply,chargePools} from './dnd-charges.js'
import {itemSpells} from './dnd-item-spells.js'
import {powerKey,resetTime,itemRecord,rideStats,endItemEffect,switchItemEffect} from './dnd-item-powers.js'
import {actionOutcome} from './dnd-item-actions.js'
import {damageAfter} from './dnd-effects.js'
import {addDeferred} from './dnd-azeroth-feats.js'
import {hornRolls,resolveHorn} from './dnd-devices.js'
import {itemCreatures} from './dnd-summons.js'
import {applyCast,readBuff,focusOnSummon} from './dnd-session.js'
import {calculate,castingRestriction,changeMagicItem,d20Test,dice,abilities,classSpellLists,azerothList,isDead,changeHitPoints,setCondition} from './rules.js'

export const deviceExpert=d=>d.jobs.some(j=>j.sub?.name==='Вор'&&j.levels>=13)
// The skill and tools share the proficiency bonus. Training in both grants advantage.
export function tinkerStats(d){
  if(!d.prof.toolList.includes('Инструменты ремонтника'))return d
  const skill='Тайная магия'
  if(d.prof.trained.includes(skill))return {...d,magicGear:{...d.magicGear,arcana:true}}
  return {...d,skillBonus:{...d.skillBonus,[skill]:d.skillBonus[skill]+d.pb}}
}
// Validate the rolled dice without losing a confirmed d20 replacement.
function deviceTest(d,{kind,key},roll){
  let invalid=false
  const next=Object.assign((sides,label)=>{
    const n=typeof roll==='function'&&roll(sides,label)
    if(!Number.isInteger(n)||n<1||n>sides)invalid=true
    return n
  },roll)
  const test=d20Test(d,kind,key,next)
  if(!invalid&&Number.isFinite(test.total))return test
}
export function itemChoices(item){
  if(item.relicSpells)return item.relicSpells
  if(item.cantripSpells)return item.cantripSpells.map(spell=>({spell,level:0,cost:0}))
  if(item.storageLimit)return storedChoices(item)
  if(!item.rule)return itemSpells(item.entry)
  const spells=item.scrolls?item.scrolls.map(s=>s.spell):[item.inscribed]
  return spells.filter(Boolean).map(spell=>{
    const dc=itemDC(spell.level)
    return {spell,level:spell.level,dc,attack:dc-8,cost:item.scrolls?0:1,pool:'charges',note:''}
  })
}

// Spell scrolls require a class spell list. A racial cantrip or a magic
// item that grants the same spell doesn't grant an entire class list.
function scrollSources(d,spell){
  const sources=[]
  for(const {id,c,sub,levels} of d.jobs){
    const src=d.magic.sources.find(s=>s.jobId===id&&s.key.endsWith('job'))
    if(!src)continue
    // Magical Secrets expands the available picks, not the whole bard list.
    const lists=spell.wow?[azerothList(c)]:id==='bard'?[c.baseName||c.name]:classSpellLists(c,sub,levels)
    if(spell.classes.some(name=>lists.includes(name))||src.groups.some(g=>g.selected.includes(spell))||
      src.fixed.some(g=>g.spell===spell&&!g.featureOnly&&!g.fragmentOnly))
      sources.push(src)
  }
  return sources
}

function scrollCheck(d,spell,stat,thief){
  const arcanum=d.magic.sources.flatMap(s=>s.groups.filter(g=>/arcanum[6-9]$/.test(g.key)).flatMap(g=>g.selected.map(s=>s.level)))
  const max=Math.max(0,...d.magic.slotPools.filter(p=>p.max>0).map(p=>p.level),...arcanum)
  if(spell.level<=(thief?1:max))return
  const dc=10+spell.level
  return thief?{kind:'skill',key:'Тайная магия',label:'Интеллект (Магия)',dc}:
    {kind:'test',key:stat,label:abilities[stat],dc}
}

export function itemCasting(h,d,id,spellId,sourceKey){
  const item=d.magicGear.items.find(m=>m.id===id)
  if(!item)return
  let choices=itemChoices(item).filter(o=>o.spell.id===spellId)
  if(item.storageLimit)choices=choices.filter(o=>!sourceKey||o.sourceKey===sourceKey).slice(0,1)
  if(!choices.length)return
  const {spell,dc,attack,itemVariant}=choices[0],scroll=!!item.scrolls
  const stored=item.storageLimit&&choices[0]
  const supply=item.pools[0]?.supply?item.pools[0]:null
  const expert=deviceExpert(d)
  const cantrip=item.cantripSource
  const sources=item.classSources|| (cantrip?[cantrip]:stored?[{key:stored.sourceKey,stat:stored.stat}]:scroll?scrollSources(d,spell):
    d.magic.sources.filter((s,i,all)=>s.stat>=0&&all.findIndex(t=>t.stat===s.stat)===i))
  if(scroll&&expert)sources.push({stat:3,key:'thief',label:'Вор · Использование магических предметов'})
  const src=sources.find(s=>s.key===sourceKey)||sources[0]
  if(sourceKey&&src?.key!==sourceKey)return
  const label=item.label||item.entry.name
  const stat=src?.stat??-1
  // An item doesn't become a warlock or sorcerer spell by borrowing an ability.
  const bonus=d.pb+(d.mods[stat]??0)
  const caster=cantrip||(item.classSources||item.beads)&&src||{label,stat,dc:dc??8+bonus+d.magicGear.dc,attack:attack??bonus+d.magicGear.spell,gearAttack:0}
  if(stored)caster.mod=stored.mod
  if(itemVariant)caster.itemVariant=itemVariant
  const {arcana,failure}=choices[0]
  const check=cantrip||arcana?{kind:'skill',key:'Тайная магия',label:'Интеллект (Магия)',dc:arcana||10}:scroll&&src&&scrollCheck(d,spell,stat,src.key==='thief')
  if(failure)check.failure=failure
  const token=[id,spell.id,src?.key||''].join('|')
  const cast={item,spell,source:label,caster,sources,sourceKey:src?.key,check,token,options:[]}
  cast.reason=castingRestriction(h,d,spell)
  if(!cast.reason){
    if(item.away)cast.reason=item.away==='drop'?'Предмет на земле.':'Снаряжение слилось с обликом.'
    else if(scroll&&!src)cast.reason='Заклинание отсутствует в списках ваших классов.'
    else if(supply&&!supply.left)cast.reason=supply.warning||'Применения закончились.'
    else if(item.entry.en==='Figurine of Wondrous Power (silver raven)'&&!item.called?.length)cast.reason='Сначала оживите серебряного ворона.'
    else if(!scroll&&!item.active&&!item.carriedUse&&!carriedSupply(item.entry))cast.reason=item.equipped?item.effect:'Сначала наденьте предмет.'
    else if(item.rule?.kind==='Armor'&&!d.worn)cast.reason='Сначала выберите доспех в снаряжении.'
  }
  if(cast.reason)return cast
  if(item.relicSpells){
    cast.options=choices
    return cast
  }
  if(cantrip){
    if(item.usedPowers.includes('cantrip'))cast.reason='Следующая попытка после долгого отдыха.'
    else cast.options.push({method:'cantrip',level:0,label:'Проверить и сотворить · раз за долгий отдых'})
    return cast
  }
  if(stored){
    cast.options.push({...stored,method:'stored',label:stored.level+' ур. · израсходовать запись'})
    return cast
  }
  for(const o of choices){
    const pool=item.pools.find(p=>p.key===o.pool)
    const spent=o.reset&&item.usedPowers.includes(powerKey(o))
    const available=!spent&&(!o.cost||pool?.left>=o.cost)
    let price=scroll?'Прочесть свиток':o.cost&&pool?(item.pools.length>1||pool.uses?pool.label+' · ':'')+'−'+o.cost+' из '+pool.left:'Без затрат'
    if(spent)price='Уже использовано · '+resetTime[o.reset].toLowerCase()
    else if(!available)price=!pool?.max?'Сначала определите запас':'Не хватает зарядов · нужно '+o.cost
    else if(o.reset)price=(o.cost?price+' · ':'')+(o.reset==='dawn'?'Раз до рассвета':'Раз до сумерек')
    const level=o.level?o.level+' ур.':'Заговор'
    cast.options.push({...o,method:o.pool+':'+o.level+':'+o.cost,label:level+' · '+price,
      unavailable:!available,saveCharge:!!o.cost&&expert&&!pool?.uses})
  }
  return cast
}

// Manual charge adjustments never roll. Only using a property invokes the
// Thief feature, once for the whole cost, even for an upcast spell.
export function spendItemCharges(h,item,poolKey,cost,thief,roll){
  const pool=item.pools.find(p=>p.key===poolKey)
  if(!pool||!Number.isInteger(cost)||cost<1||cost>pool.left)return
  const notes=[]
  if(thief&&!pool.uses){
    const die=roll(6)
    if(!Number.isInteger(die)||die<1||die>6)return
    notes.push('Вор · к6 → '+die)
    if(die===6)return notes.concat('Заряды сохранены')
  }
  if(!changeMagicItem(h,item.id,'charges',{key:poolKey,action:'adjust',amount:-cost}))return
  notes.push(pool.label+' · '+(pool.left-cost)+'/'+pool.max)
  if(pool.left===cost){
    const warning=pool.supply?chargePools(item.entry,itemRecord(h,item))[0].warning:item.entry.fields['Последний заряд']
    if(warning)notes.push(warning)
  }
  return notes
}

export const availableUses=item=>item.loose?item.quantity:item.pools[0]?.left||0
function usableAction(h,d,id,key){
  const item=d.magicGear.items.find(m=>m.id===id)
  const action=item?.actions?.find(o=>o.key===key)
  if(!action||action.blocked||!item.active&&!item.carriedUse||availableUses(item)<action.cost||action.reaction&&d.effects.slow||
    action.concentration&&d.effects.rage||action.summon&&h.summons.length+(action.count||action.pair?.length||1)>20||
    isDead(h,d)||key!=='regenerate'&&(d.effects.potionGas||key!=='heal'&&(d.conditions.has('incapacitated')||h.damage>=d.hp)))return
  const source=item.label||item.entry.name
  const buff=key==='athletics'?readBuff({kind:'custom',name:'Сила мифаллара',source,scope:'skill',skill:'Атлетика',mode:'adv',left:10}):
    key==='disappear'?readBuff({kind:'invisible',left:10,source}):null
  const previous=buff&&h.buffs.find(b=>b.kind===buff.kind&&b.source===source&&b.name===buff.name)
  if(buff&&!previous&&h.buffs.length>=30)return
  return {item,action,buff,previous,maximum:(key==='heal'||key==='regenerate')&&!!d.effects.hope,
    thief:!!action.cost&&!item.loose&&!item.pools[0].uses&&deviceExpert(d)}
}

// The action's own dice and the Thief check are one confirmation. Rejecting
// a die, replacing the item, or cancelling cannot leave a partial payment.
export function prepareItemAction(h,id,key,workDone=false){
  const state=usableAction(h,calculate(h),id,key)
  if(!state||(state.action.manual||state.action.consumePot||state.action.check?.tinker)&&workDone!==true)return
  const {item,action,thief,maximum}=state,record=itemRecord(h,item)
  const focus=h.focus
  const groups=action.roll&&!maximum?[{...action.roll}]:[]
  if(action.blast)groups.push(...hornRolls(action.glass))
  if(thief)groups.push({count:1,sides:6,label:'Вор · на 6 заряды сохранятся'})
  const name=item.label||item.entry.name
  let used=false
  return {label:name+' · '+action.label+(action.conditional||!action.cost?'':' · −'+action.cost),check:action.check,dice:groups,apply(roll=dice){
    if(used||typeof roll!=='function')return
    used=true
    const d=calculate(h),now=usableAction(h,d,id,key)
    if(!now||action.concentration&&h.focus!==focus||now.thief!==thief||now.maximum!==maximum||itemRecord(h,now.item)!==record||
      availableUses(item)!==availableUses(now.item)||item.absorbed!==now.item.absorbed||action.cost!==now.action.cost||
      item.efreetUses!==now.item.efreetUses||item.deviceDamage!==now.item.deviceDamage)return
    const faces=action.roll?Array.from({length:action.roll.count},()=>maximum?action.roll.sides:roll(action.roll.sides)):[]
    let outcome=actionOutcome(now.action,faces)
    if(!outcome||action.blast&&!resolveHorn(outcome,roll))return
    if(action.check){
      const test=deviceTest(action.check.tinker?tinkerStats(d):d,now.action.check,roll)
      if(!test)return
      if(key==='shock'){
        const success=test.total>=action.check.dc
        const dice=success?[]:[roll(6),roll(6)]
        if(dice.some(n=>!Number.isInteger(n)||n<1||n>6))return
        if(!changeMagicItem(h,id,'usePower','shock'))return
        const damage=success?0:damageAfter(d,dice[0]+dice[1],'Электричество',undefined,undefined,()=>addDeferred(h))
        if(damage)changeHitPoints(h,d,-damage)
        const result=['Магия · к20 ['+test.rolls.join(', ')+']',...test.notes,test.total+' против Сл 15',success?'Успех':'Провал'].join(' · ')
        const note=success?'Цель оживает с 1 хитом, если умерла не от старости и не более минуты назад.':
          'Электричество · '+dice.join(' + ')+' · получено урона '+damage
        return {...outcome,name,result,note,success,damage,spent:'Следующая попытка на рассвете'}
      }
      const result=['Атака · к20 ['+test.rolls.join(', ')+'] · '+test.total,...test.notes,
        test.miss?'Промах':test.critical?'Критическое попадание':''].filter(Boolean).join(' · ')
      outcome={...outcome,total:test.total,result}
    }
    if(outcome.keep)return {...outcome,name,spent:'Ключ сохранён'}
    const rows=action.summon&&itemCreatures(h,d,now.item,outcome)
    if(action.summon&&!rows)return
    const daily=action.daily||(key==='protect'?'protect':item.powers.some(p=>p.key==='summon')?'summon':'')
    const spent=action.manual?changeMagicItem(h,id,'remove')&&['Справочник сгорел. Голем ожил.']:
      daily?changeMagicItem(h,id,'usePower',daily)&&[daily==='protect'?'Оба кольца использованы до рассвета':daily==='bands'?'Следующий бросок на рассвете':'Следующий призыв на рассвете']:
      !action.cost?['Без расхода зарядов']:item.loose?changeMagicItem(h,id,'consume')&&['Осталось · '+(item.quantity-1)]:
      spendItemCharges(h,now.item,'charges',action.cost,thief,roll)
    if(!spent)return
    if(outcome.exploded){
      record.broken=true
      spent[0]='Рог уничтожен'
    }else if(action.consumePot||key==='efreetEscape'||action.efreet&&outcome.key!=='summon'){
      record.broken=true
      delete record.efreetUses
      spent[0]=action.consumePot?'Корни разбили горшок':'Бутылка лишилась магии'
    }else if(action.efreet)record.efreetUses=(item.efreetUses||0)+1
    if(action.absorb!==undefined){
      record.absorbed=Math.min(20,item.absorbed+action.absorb)
      outcome.result=record.absorbed===20?'Камень выгорел. Снимите настройку.':'Поглощено '+record.absorbed+'/20 уровней'
      if(!record.absorbed)delete record.absorbed
    }
    if(key==='regenerate'){
      const before=h.damage
      if(!changeHitPoints(h,d,outcome.total))return
      outcome.result=(action.roll?(maximum?'Маяк надежды · максимум 6':outcome.result)+' · ':'')+'Хиты +'+(before-h.damage)
    }
    if(rows){
      if(action.concentration)focusOnSummon(h,rows[0])
      h.summons.push(...rows)
      if(action.wait)record.summonWait=[action.roll?outcome.total*14400:action.wait]
      outcome.summoned=true
    }
    if(key==='heal'){
      const before=h.damage
      changeHitPoints(h,d,outcome.total)
      setCondition(h,'poisoned',false)
      delete h.choices.potionPoisonSave
      outcome.result=(maximum?'Маяк надежды · максимум 18':outcome.result)+' · Хиты +'+(before-h.damage)
    }
    if(now.buff){
      const {buff,previous}=now
      if(key==='disappear')buff.left=outcome.total*10
      if(previous){
        if(previous.left)previous.left=Math.max(previous.left,buff.left)
      }else h.buffs.push(buff)
    }
    if(item.entry.en==='Gem of Brightness')delete record.effectRounds
    return {...outcome,name,spent:spent.join(' · ')}
  }}
}

export function prepareItemEffect(h,id,stop=false,load){
  const d=calculate(h),item=d.magicGear.items.find(m=>m.id===id)
  const power=item?.activation
  const mode=load?.mode
  const option=power?.switches?.find(([key])=>key===mode)
  if(!power||power.animatedShield&&!d.shield||(mode!==undefined?stop||!option:stop!==!!power.left))return
  const record=itemRecord(h,item)
  const thief=!!power.cost&&!stop&&deviceExpert(d)
  if(!stop&&(d.effects.potionGas||!item.active||power.remaining===0||power.cost&&!record.charges||power.plate&&d.worn?.id!=='54-plate-armor'||
    d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d)))return
  const vehicle=!stop&&(power.vehicle||power.carpets)
  const ride=vehicle&&rideStats(power,load)
  if(vehicle&&!ride)return
  const label=item.label||item.entry.name
  // Roll once on activation so a later expiry, including during rest or
  // on loss of attunement, needs no extra dialog or automatic reroll.
  const delay=!stop&&power.cooldownDie
  const dicePlan=delay?[{count:1,sides:delay}]:thief?[{count:1,sides:6}]:[]
  let used=false
  const check=!stop&&power.repeatSave?{kind:'saveRoll',key:2}:null
  return {label:label+(check?' · Телосложение Сл 15':delay?' · перерыв, ч.':thief?' · Вор, на 6 заряд сохранится':''),check,dice:dicePlan,apply(roll=dice){
    if(used)return
    used=true
    const now=calculate(h),current=now.magicGear.items.find(m=>m.id===id)
    if(!current||itemRecord(h,current)!==record||record.effectRounds!==power.left||power.animatedShield&&!now.shield)return
    if(stop){
      if(power.adder&&(!current.active||now.effects.potionGas||now.conditions.has('incapacitated')||h.damage>=now.hp||isDead(h,now)))return
      endItemEffect(record,h)
      if(power.animatedShield)return label+(record.equipped?' · в свободной руке':' · на земле')
      return label+(power.smoke?' · дым останется на месте на 10 мин.':' · эффект завершён')
    }
    if(now.effects.potionGas||!current.active||power.remaining!==current.activation.remaining||power.plate&&now.worn?.id!=='54-plate-armor'||
      power.repeatSave!==current.activation.repeatSave||
      now.conditions.has('incapacitated')||h.damage>=now.hp||isDead(h,now))return
    if(option){
      if(!switchItemEffect(current,record,mode))return
      return label+' · '+option[1]
    }
    const notes=[label]
    if(check){
      const save=deviceTest(now,check,roll)
      if(!save)return
      const failed=save.autoFail||save.total<15
      if(failed&&!now.timeless)setCondition(h,'exhaustion',h.exhaustion+1)
      notes.push('Телосложение · к20 ['+save.rolls.join(', ')+'] · итог '+save.total+' против Сл 15',
        failed?now.timeless?'Иммунитет к Истощению':'Истощение +1':'Успех')
    }
    if(power.xray)record.xrayUsed=true
    if(power.daily&&!changeMagicItem(h,id,'usePower',power.daily))return
    if(delay){
      const hours=roll(delay)
      if(!Number.isInteger(hours)||hours<1||hours>delay)return
      record.cooldown=hours*600
      notes.push((power.fromStart?'С открытия':'После окончания')+' перерыв '+hours+' ч.')
    }
    if(ride){
      record.ride=ride
      notes.push('Полёт транспорта '+ride.flight+' фт.')
    }
    if(power.cost){
      if(thief!==deviceExpert(now)||item.pools[0].left!==current.pools[0].left)return
      const spent=spendItemCharges(h,current,'charges',power.cost,thief,roll)
      if(!spent)return
      notes.push(...spent)
    }
    if(power.split)record.speedSpent??=0
    if(power.fuel)delete record.fuelLeft
    if(power.smoke)record.smokeAge=0
    record.effectRounds=power.remaining??true
    return notes.join(' · ')
  }}
}

export function relicAction(h,id,action,roll=dice){
  const d=calculate(h),item=d.magicGear.items.find(m=>m.id===id)
  if(!item?.active||d.effects.potionGas||isDead(h,d)||h.damage>=d.hp||d.conditions.has('incapacitated'))return
  const record=itemRecord(h,item)
  if(!record)return
  if(item.gems&&action==='fireSave'){
    const n=roll(20)
    if(!Number.isInteger(n)||n<1||n>20)return
    if(n!==1)return 'к20 → '+n+' · шлем уцелел'
    const total=record.gems.reduce((sum,n)=>sum+n,0)
    record.gems=[0,0,0,0]
    return 'к20 → 1 · шлем уничтожен. Все существа в 60 фт. совершают спасбросок Ловкости Сл 17. При провале '+total+' урона Излучением.'
  }
  if(!item.cauldron)return
  if(action==='rebirth'&&!record.rebirthLeft){
    record.rebirthLeft=100800
    return 'Соль израсходована. Оживление на следующем рассвете. Перерыв 7 дней.'
  }
  if(action==='brew'&&!record.brewLeft&&changeMagicItem(h,id,'usePower','brew')){
    record.brewLeft=14400
    return 'Зелье большого лечения · 4к4+4, действует сутки.'
  }
  if(record.brewLeft&&(action==='drink'||action==='give')){
    const dice=Array.from({length:4},()=>d.effects.hope&&action==='drink'?4:roll(4))
    if(dice.some(n=>!Number.isInteger(n)||n<1||n>4))return
    const heal=dice.reduce((sum,n)=>sum+n,4),before=h.damage
    if(action==='drink')changeHitPoints(h,d,heal)
    delete record.brewLeft
    return '4к4 ['+dice.join(', ')+'] + 4 · '+(action==='drink'?'Хиты +'+(before-h.damage):'Передайте союзнику '+heal+' лечения')
  }
}

export function castFromItem(h,token,method,options={},roll=dice,random=dice){
  if(typeof token!=='string')return
  const d=calculate(h),cast=itemCasting(h,d,...token.split('|'))
  const o=cast?.options.find(x=>x.method===method)
  if(!o||o.unavailable||cast.token!==token)return
  const {item,spell,check,caster}=cast
  const notes=[]
  if(item.storageLimit){
    if(!removeStoredSpell(h,item,spell.id,o.sourceKey))return
    notes.push('Освобождено уровней · '+o.level)
  }else if(item.scrolls||check){
    const test=check&&deviceTest(d,check,roll)
    if(check&&!test)return
    if(test)notes.push(check.label+' · к20 ['+test.rolls.join(', ')+'] · '+test.total+' против Сл '+check.dc,...test.notes)
    if(o.arcana){
      if(test.autoFail||test.total<check.dc){
        const result=mishap(method==='planes',random)
        if(!result)return
        if(o.slot)spend(h,o.slot)
        notes.push(method==='planes'?'Провал · вы и всё в 15 фт. в случайном месте':'Провал · ячейка потрачена, эффект определён по таблице',result)
        return {success:false,message:notes.join(' · ')}
      }
    }else if(item.cantripSource){
      if(!changeMagicItem(h,item.id,'usePower','cantrip'))return
      notes.push('Следующая попытка после долгого отдыха')
    }else{
      if(!changeMagicItem(h,item.id,'consume',spell.id))return
      notes.push('Свиток израсходован')
    }
    if(test&&(test.autoFail||test.total<check.dc))
      return {success:false,message:notes.join(' · ')+' · Провал.'}
  }else if(o.cost){
    const spent=spendItemCharges(h,item,o.pool,o.cost,o.saveCharge,roll)
    if(!spent)return
    notes.push(...spent)
  }
  if(item.relicSpells){
    const record=itemRecord(h,item)
    if(!record)return
    if(o.power&&!changeMagicItem(h,item.id,'usePower',o.power))return
    if(o.slot){
      spend(h,o.slot)
      notes.push('Ячейка '+o.slot.level+' ур. · осталось '+(o.slot.left-1))
    }
    if(o.gem!=null){
      const left=--record.gems[o.gem]
      notes.push(gemNames[o.gem]+' · осталось '+left)
    }
    if(method==='gate')record.candleLeft=0
    if(method==='erase'){
      if(!changeMagicItem(h,item.id,'attune'))return
      notes.push('Татуировка исчезла')
    }
    if(o.risk!=null){
      const face=o.risk?roll(100):0
      if(o.risk&&(!Number.isInteger(face)||face<1||face>100))return
      if(o.risk&&face<=o.risk){
        record.fanUses=6
        delete record.usedPowers
        return {success:false,message:'к100 → '+face+' · Веер разорван, заклинание не сработало.'}
      }
      if(!o.risk&&!changeMagicItem(h,item.id,'usePower','fan'))return
      record.fanUses=(record.fanUses||0)+1
      notes.push((face?'к100 → '+face+' · ':'')+'Следующая попытка · риск '+record.fanUses*20+'%')
    }
  }
  if(o.reset){
    if(!changeMagicItem(h,item.id,'usePower',powerKey(o)))return
    notes.push('Следующее применение · '+resetTime[o.reset].toLowerCase())
  }
  applyCast(h,spell,o.level,{self:o.selfOnly||options.self,choice:o.overrideChoice||options.choice,weapon:options.weapon,itemVariant:o.itemVariant})
  return {success:true,spell,caster,level:o.level,message:[spell.name,...notes].join(' · ')}
}
