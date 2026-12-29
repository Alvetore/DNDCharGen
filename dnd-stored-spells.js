import {calculate,castingOptions,spend} from './rules.js'
import {itemRecord} from './dnd-item-powers.js'
import {readStoredSpells,storageSpell,storageCatalogue} from './dnd-inscriptions.js'

// The index alone would silently switch to a different copy after a cast.
export function storedChoices(item){
  return item.storedSpells.map(({spell,level,stat,mod,attack,dc},index)=>({
    spell:storageSpell(spell),level,stat,mod,attack,dc,index,cost:0,
    sourceKey:['stored',index,item.storedSpells.length,level,stat,mod,attack,dc].join(':')
  }))
}

function slotChoices(h,d,token,free){
  const cast=castingOptions(h,d,token)
  if(!cast||cast.reason||cast.stone||cast.material)return []
  return cast.options.filter(o=>o.pool?.level<=free&&d.magic.slotPools.includes(o.pool))
}

export function storageOptions(h,d,item,own){
  const free=item.storageLimit-item.storedLevels
  const fits=s=>s.level>0&&s.level<=free&&(!s.wow||h.wow)
  if(!own)return [...storageCatalogue()].filter(fits).map(spell=>({spell,key:spell.id,
    levels:Array.from({length:free-spell.level+1},(_,i)=>[spell.level+i,(spell.level+i)+' ур.'])}))
  const rows=[]
  for(const src of d.magic.sources){
    for(const g of [...src.fixed,...src.groups]){
      for(const spell of g.spell?[g.spell]:g.selected){
        if(!fits(spell)||storageSpell(spell.id)!==spell)continue
        const key=[src.key,g.key||'',spell.id].join('|')
        const levels=slotChoices(h,d,key,free).map(o=>[o.method,o.label+' · '+o.pool.left+'/'+o.pool.max])
        if(levels.length)rows.push({key,spell,levels,src})
      }
    }
  }
  return rows
}

// Storing requires touching the item, not wearing or attuning to it. Only
// releasing a spell goes through applyCast and starts its actual effects.
export function storeSpell(h,id,choice){
  if(h?.version!==1||h.system&&h.system!=='dnd5e24'||!choice)return false
  const d=calculate(h),item=d.magicGear.items.find(m=>m.id===id)
  if(!item?.storageLimit||item.away)return false
  const free=item.storageLimit-item.storedLevels
  let row=choice,pool
  if(choice.token!==undefined){
    if(typeof choice.token!=='string')return false
    const [source,,spell]=choice.token.split('|')
    const src=d.magic.sources.find(s=>s.key===source)
    pool=slotChoices(h,d,choice.token,free).find(o=>o.method===choice.slot)?.pool
    if(!src||!pool)return false
    row={spell,level:pool.level,stat:src.stat,mod:d.mods[src.stat],attack:src.attack,dc:src.dc}
  }
  const [clean]=readStoredSpells(item.entry,[row])
  if(!clean||clean.level>free||storageSpell(clean.spell).wow&&!h.wow)return false
  const record=itemRecord(h,item)
  if(!record)return false
  if(pool)spend(h,pool)
  record.storedSpells=[...item.storedSpells,clean]
  return true
}

export function removeStoredSpell(h,item,spell,sourceKey){
  const record=itemRecord(h,item)
  if(!record?.storedSpells)return false
  const choice=storedChoices(record).find(o=>o.sourceKey===sourceKey&&o.spell?.id===spell)
  if(!choice)return false
  record.storedSpells.splice(choice.index,1)
  if(!record.storedSpells.length)delete record.storedSpells
  return true
}
