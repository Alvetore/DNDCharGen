import {classes14} from './dnd-14-classes.js'

// PHB 2014, School of Transmutation. The stone belongs to its creator.
// While another creature holds it, do not apply bonuses to the wizard.
const wizard=classes14.find(c=>c.id==='wizard')
const resistance={acid:'Кислота',cold:'Холод',fire:'Огонь',lightning:'Электричество',thunder:'Звук'}
export const stoneChoices14={
  vision:'Тёмное зрение 60 фт.',speed:'Скорость +10 фт. без перегруза',save:'Владение спасброском Телосложения',
  ...Object.fromEntries(Object.entries(resistance).map(([id,label])=>[id,'Сопротивление · '+label]))
}
const effect=id=>typeof id==='string'&&Object.hasOwn(stoneChoices14,id)
export const stoneLevel14=h=>wizard.sub[h.subclasses.wizard]?.id==='transmutation'?h.path.filter(id=>id==='wizard').length:0
export const stoneHolder14=name=>typeof name==='string'?name.trim().replace(/\s+/gu,' '):''

function state(h,raw){
  if(!raw||Array.isArray(raw))return
  const level=stoneLevel14(h)
  if(level<6)return
  if(raw.destroyed===true)return level>=14?{destroyed:true}:undefined
  if(!effect(raw.effect)||typeof raw.holder!=='string')return
  const holder=stoneHolder14(raw.holder)
  if(holder.length>60||!holder&&raw.holder!=='')return
  return {effect:raw.effect,holder,...raw.encumbered===true?{encumbered:true}:{}}
}

export function readStone14(h,raw){
  const stone=state(h,raw)
  if(stone)h.stone=stone
  else delete h.stone
}

export function restStone14(h){
  if(h.stone?.destroyed)delete h.stone
}

// Called before the common speed multiplier and before computing all saves.
export function applyStone14(h,d){
  const level=stoneLevel14(h)
  if(level<6)return
  const stone=state(h,h.stone)
  const active=!!stone?.effect&&!stone.holder&&!d.shape
  d.stone={level,active,...stone}
  if(!active)return
  const id=stone.effect
  if(id==='vision')d.dark=Math.max(d.dark,60)
  if(id==='save'&&!d.saveProfs.includes(2))d.saveProfs.push(2)
  if(Object.hasOwn(resistance,id))d.wards.resist.push(resistance[id])
  if(id==='speed'){
    const weight=d.items.reduce((sum,row)=>sum+row.item.weight*row.n,0)
    const capacity=15*d.scores[0]*(d.selected.aspect==='Медведь'?2:1)
    // The free-form inventory, coins and the optional encumbrance rule are
    // adjudicated by the player. Listed gear alone can exceed capacity.
    d.stone.load={weight:Math.round(weight*100)/100,capacity}
    if(weight<=capacity&&!stone.encumbered)d.effects.stoneSpeed=10
  }
}

export function canRetune14(h,d,spell,id){
  return !!(d.stone?.active&&d.canCast&&spell?.school==='Преобразование'&&spell.level>=1&&
    effect(id)&&id!==d.stone.effect&&!h.shape&&stoneLevel14(h)===d.stone.level&&
    h.stone?.effect===d.stone.effect&&h.stone.holder===''&&!h.stone.destroyed)
}

// The caller commits the choice only after a successful cast. There is no
// banked permission that could be spent after giving the stone away.
export function retune14(h,id){
  if(effect(id)&&stoneLevel14(h)>=6&&h.stone?.holder===''&&!h.stone.destroyed&&!h.shape)
    h.stone={...h.stone,effect:id}
}
