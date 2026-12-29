import {calculate,changeMagicItem,dice,isDead,replicate,spend} from './rules.js'
import {recoveryRule,itemRecord} from './dnd-item-powers.js'
export {recoveryRule}

function slotChoices(d,armor){
  // Pact slots use slotN in single-class saves and pactN in multiclass saves.
  // They recover separately when the short rest that triggers the armor ends.
  const pools=d.magic.slotPools.filter(p=>p.left<p.max&&p.level<=3&&(!armor||!p.pact))
  const options=[]
  function choose(start,budget,parts){
    for(let i=start;i<pools.length;i++){
      const pool=pools[i]
      const limit=Math.min(pool.max-pool.left,Math.floor(budget/pool.level),armor?3:1)
      for(let count=1;count<=limit;count++){
        const slots=[...parts,{pool,count}]
        const key=slots.flatMap(s=>Array(s.count).fill(s.pool.key)).join('+')
        const label=slots.map(({pool,count})=>(pool.pact?'Магия договора · ':'')+pool.level+' ур.'+(count>1?' × '+count:'')).join(' + ')
        options.push({key,label,gains:slots})
        if(armor)choose(i+1,budget-count*pool.level,slots)
      }
    }
  }
  choose(0,3,[])
  const count=o=>o.gains.reduce((n,s)=>n+s.count,0)
  return options.sort((a,b)=>count(a)-count(b)||b.gains[0].count-a.gains[0].count)
}

function pointChoices(d){
  const pool=d.resources.find(r=>r.action==='points')
  if(!pool)return []
  return [2,1].filter(n=>n<=pool.max-pool.left).map(count=>({
    key:'points:'+count,label:(count===1?'1 очко':'2 очка')+' · '+pool.left+' → '+(pool.left+count)+' из '+pool.max,
    gains:[{pool,count}]
  }))
}

function chargeChoices(d){
  const options=[]
  for(const item of d.magicGear.items){
    if(item.away)continue
    for(const pool of item.pools){
      if(pool.uses||pool.when!=='На рассвете'||!pool.ready)continue
      const name=item.label||item.entry.name
      const label=name+' · '+pool.label+' '+pool.left+'/'+pool.max
      options.push({key:item.id+':'+pool.key,label,target:item,pool})
    }
  }
  return options
}

function recoveryState(h,d,id){
  const item=d.magicGear?.items.find(i=>i.id===id)
  if(!item||!recoveryRule(item.entry))return
  const {en}=item.entry
  const battery=en==='Arcane Battery',armor=en==='Spell-Fueling Armor',pearl=en==='Pearl of Power'
  const orb=en==='Orb of Sorcery'
  const note=orb?'Действие Магия · держите сферу в руке. Верните до двух потраченных очков чародейства раз до рассвета.':
    battery?'Действие Магия · возьмите накопитель в руку и коснитесь им предмета, который восстанавливает заряды на рассвете. Верните 1к4 + 1 заряда до максимума. Накопитель потеряет магию и будет удалён из рюкзака.':
    armor?'При завершении короткого отдыха · до 3 уровней ячеек суммарно. Отметьте отдых отдельно.'+
      (d.magic.slotPools.some(p=>p.pact)?' Ячейки Магии договора вернутся при отдыхе.':''):
    (pearl?'Действие Магия · держите жемчужину при себе':'Бонусное действие · наденьте кольцо')+'. Одна потраченная ячейка до 3-го уровня включительно.'
  let reason=''
  if(h.damage>=d.hp||isDead(h,d)||d.conditions.has('incapacitated'))reason='Герой недееспособен.'
  else if(d.effects.potionGas)reason='В газообразной форме нельзя пользоваться предметами.'
  else if(item.away)reason=item.away==='drop'?'Предмет на земле.':'Снаряжение слилось с обликом.'
  else if(!battery){
    if(item.usedPowers?.includes('recovery'))reason='Уже использовано до следующего рассвета.'
    else if(!item.bonded)reason=item.reason||(item.attuned?'Превышен лимит настройки.':'Сначала настройтесь на предмет.')
    else if(!pearl&&!item.active)reason=item.equipped?item.effect:orb?'Сначала возьмите сферу в руку.':'Сначала наденьте предмет.'
    else if(armor&&!d.worn)reason='Сначала выберите доспех в снаряжении.'
  }
  const options=reason?[]:battery?chargeChoices(d):orb?pointChoices(d):slotChoices(d,armor)
  if(!reason&&!options.length)reason=battery?'Нет потраченных зарядов, которые восстанавливаются на рассвете.':
    orb?'Нет потраченных очков чародейства.':
    'Нет подходящих потраченных ячеек 1–3-го уровня.'
  return {item,reason,note,options}
}

export function recoveryOptions(h,d,id){
  const state=recoveryState(h,d,id)
  if(!state)return
  const {reason,note,options}=state
  return {reason,note,options:options.map(({key,label})=>({key,label}))}
}

const samePool=(a,b)=>a.key===b.key&&a.max===b.max&&a.left===b.left&&a.pact===b.pact

// Keep the identity of both items. A replacement replica can reuse the same
// number while a dialog is open, and the same slot key can change its meaning.
export function prepareItemRecovery(h,id,key){
  const state=recoveryState(h,calculate(h),id)
  const pick=state?.options.find(o=>o.key===key)
  if(!pick)return
  const source=itemRecord(h,state.item),target=pick.target&&itemRecord(h,pick.target)
  const name=state.item.label||state.item.entry.name
  const groups=target?[{count:1,sides:4,bonus:1}]:[]
  let used=false
  return {label:name+' · '+pick.label,dice:groups,apply(roll=dice){
    if(used)return
    used=true
    const current=recoveryState(h,calculate(h),id)
    const choice=current?.options.find(o=>o.key===key)
    if(!choice||!source||source!==itemRecord(h,current.item))return
    if(choice.gains){
      const {gains}=choice
      if(gains.length!==pick.gains?.length||!gains.every((s,i)=>s.count===pick.gains[i].count&&samePool(s.pool,pick.gains[i].pool)))return
      if(!changeMagicItem(h,id,'usePower','recovery'))return
      for(const {pool,count} of gains)spend(h,pool,-count)
      const result=gains[0].pool.action==='points'?'Очки чародейства':
        gains.length===1&&gains[0].count===1?'Восстановлена ячейка':'Восстановлены ячейки'
      return name+' · '+result+' · '+choice.label
    }
    if(!target||target!==itemRecord(h,choice.target)||!samePool(choice.pool,pick.pool)||typeof roll!=='function')return
    const face=roll(4)
    if(!Number.isInteger(face)||face<1||face>4)return
    const {pool}=choice
    const gain=Math.min(face+1,pool.max-pool.left)
    const adjust=amount=>changeMagicItem(h,choice.target.id,'charges',{key:pool.key,action:'adjust',amount})
    if(!adjust(gain))return
    const removed=source.copy?replicate(h,'remove',{copy:source.copy,confirmed:true}):changeMagicItem(h,id,'remove')
    if(!removed){adjust(-gain);return}
    return name+' · 1к4 + 1 = '+(face+1)+' · '+(choice.target.label||choice.target.entry.name)+' · '+pool.label+
      ' +'+gain+' ('+(pool.left+gain)+'/'+pool.max+'). Накопитель потерял магию.'
  }}
}
