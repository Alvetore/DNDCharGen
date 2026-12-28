import {is14,incapacitated} from './dnd-14.js'
import {damageRoll,formula} from './dnd-dice.js'
import {button,esc,icon} from './views.js'
import {maneuverOptions14,useManeuver14} from './dnd-14-maneuvers.js'
import {divineStrike14} from './dnd-14-divine.js'
import {martialHit14} from './dnd-14-martial.js'

// 2014 Divine Smite spends a spell slot but is not a spell. In particular,
// it can use Pact Magic slots, works during rage and preserves concentration.
const ready=(h,d)=>is14(h)&&d.classic&&h.damage<d.hp&&!incapacitated(h)
const available=(h,p)=>p.left>0&&p.max-p.left===(h.spent[p.key]||0)
const canSmite=(h,d)=>d.counts.paladin>=2&&d.magic.slotPools.some(p=>available(h,p))
const smiteDice=(level,special=false)=>Math.min(level+1,5)+Number(special)
const smite='Божественная кара',sneak='Скрытая атака'

function eligible(attack){
  return attack&&!attack.blocked&&(attack.natural&&attack.damage!=='—'||attack.item?.weapon&&attack.item.damage)
}
const melee=a=>eligible(a)&&!a.item?.ranged&&!a.ranged&&!a.thrown
const precise=a=>eligible(a)&&(a.item?.finesse||a.item?.ranged)

// These dice apply only to a critical hit. They are added AFTER doubling
// the normal damage, and always use a single weapon die (even for 2d6).
export function criticalDice14(d,attack,sides){
  if(!melee(attack))return []
  const extras=[]
  const brutal=[9,13,17].filter(n=>d.counts.barbarian>=n).length
  if(brutal)extras.push(['Жестокий критический удар',sides,1,brutal])
  if(d.origin.halfOrcTraits)extras.push(['Свирепые атаки',sides,1])
  return extras
}

// A single hit can combine these three features in any order, but only once
// each. Carry the subtotal and used features through the open roll dialog.
const SMITE=1,SNEAK=2,MANEUVER=4
const action=(kind,i,critical,prior=0,used=0)=>[kind,i,critical?1:0,prior].join('|')+(used?'|'+used:'')
const rollButton=(label,key,disabled=false)=>button('strike14',label,'dice-5','small',key,disabled?'disabled':'')

// Concentration identifies the effect, not the target. Always let the player
// choose the marked target for this hit, including each separate spell ray.
function mark(h,d,i){
  if(i!=='spell'){
    const a=d.attacks[i]
    if(!a||a.blocked||a.damage==='—')return
    if(h.focus?.id==='hunters-mark')return 'Метка охотника'
  }
  if(h.focus?.id==='hex')return 'Сглаз · некротический урон'
}
function markedButton(h,d,i,critical,subtotal){
  const name=mark(h,d,i)
  if(!name)return ''
  const label=(i==='spell'?'':'Урон атаки + ')+name+' · '+(critical?2:1)+'к6'
  return rollButton(label,action('marked',i,critical,subtotal))
}

export function smiteButton14(h,d){
  if(!(d.counts.paladin>=2))return ''
  return rollButton(smite,action('smite','manual',false),!ready(h,d)||!canSmite(h,d))
}

function options(h,d,i,critical,used=0,subtotal=0,total){
  const attack=d.attacks[i]
  const showSmite=!(used&SMITE)&&melee(attack)&&canSmite(h,d)
  const showSneak=!(used&SNEAK)&&precise(attack)&&d.sneak>0
  const buttons=[]
  if(showSmite)buttons.push(rollButton(smite,action('smite',i,critical,subtotal,used)))
  if(showSneak)buttons.push(rollButton(sneak+' · '+d.sneak*(critical?2:1)+'к6',action('sneak',i,critical,subtotal,used)))
  if(!(used&MANEUVER)){
    const maneuvers=maneuverOptions14(h,d,{i,critical,prior:subtotal,used,total})
    if(maneuvers)buttons.push(maneuvers)
  }
  return buttons.length?`<div class="row wrapRow">${buttons.join('')}</div>
    ${showSneak?'<small>Скрытая атака доступна раз за ход при преимуществе либо без помехи, если в 5 футах от цели есть другой её дееспособный враг.</small>':''}`:''
}

export function strikeOptions14(h,d,i,critical,total,prior=0,belowAC=false){
  if(!ready(h,d))return ''
  const precision=maneuverOptions14(h,d,{i,critical,total,prior,used:0},true)
  const actions=belowAC?'':followUp(h,d,i,critical,prior,0,!!prior,total)+divineStrike14(h,d,i,critical)+martialHit14(h,d,i,critical)
  return (precision?'<h4>До объявления результата</h4>'+precision:'')+(actions?'<h4>При попадании</h4>'+actions:'')
}

function followUp(h,d,i,critical,prior,used,damage=true,total){
  const a=d.attacks[i]
  if(!a)return markedButton(h,d,i,critical,prior)
  const weapon=damage&&damageRoll(a.damage)?rollButton('Бросить урон оружия',action('weapon',i,critical,prior,used)):''
  const fixed=prior&&/^\d+$/.test(a.damage)?'<p>С учётом урона атаки · '+a.damage+' + '+prior+' = <b>'+(Number(a.damage)+prior)+'</b></p>':''
  return fixed+options(h,d,i,critical,used,prior,total)+weapon+markedButton(h,d,i,critical,prior)
}

export function maneuver14(h,d,key,target,tools){
  return useManeuver14(h,d,key,target,{...tools,afterHit:({i,critical,prior,used},bonus)=>
    followUp(h,d,i,critical,prior+bonus,used|MANEUVER)})
}

function smiteMenu(h,d,i,critical,prior,used){
  const slots=d.magic.slotPools.filter(p=>available(h,p)).map(p=>{
    const label=(p.pact?'Договор · ':'')+p.level+' ур. · '+smiteDice(p.level)*(critical?2:1)+'к8 · осталось '+p.left+' / '+p.max
    return `<option value="${esc(p.key)}">${label}</option>`
  })
  return `<form class="stack">
    <p>При попадании оружием в ближнем бою добавьте урон излучением. Ячейка тратится после подтверждения броска.</p>
    ${critical?'<b>Критическое попадание · кости уже удвоены</b>':''}
    <label class="field">Ячейка и урон по обычной цели<span class="select"><select name="slot">${slots.join('')}</select>${icon('chevron-down',15)}</span></label>
    <label class="attune row"><input type="checkbox" name="special">Исчадие или нежить · +${critical?2:1}к8</label>
    ${i==='manual'?'<label class="attune row"><input type="checkbox" name="critical">Критическое попадание · удвоить все кости</label>':''}
    ${button('strike14','Бросить кости','dices','primary',action('spend',i,critical,prior,used))}
  </form>`
}

export function strike14(h,d,key,target,{askDice,show,done,damage}){
  if(!ready(h,d)||target?.disabled||target?.isConnected===false)return
  const match=/^(smite|spend|sneak|weapon|marked)\|(manual|spell|\d+)\|([01])\|(\d{1,3})(?:\|([0-7]))?$/.exec(key)
  if(!match)return
  const [,kind,index,crit,first,flags='0']=match,used=Number(flags)
  const manual=index==='manual',i=manual||index==='spell'?index:Number(index),prior=Number(first)
  const a=d.attacks[i]
  let critical=crit==='1'
  if(kind==='marked'){
    const label=mark(h,d,i)
    if(label)return damage?.(i,critical,prior,[label,6,1])
    return
  }
  if(kind==='weapon'){
    if(a&&!a.blocked&&(prior||used&MANEUVER)&&damageRoll(a.damage))return damage?.(i,critical,prior)
    return
  }
  if(manual&&(prior||critical||used)||!manual&&!eligible(a))return
  let pool,special=false,count,sides
  if(kind==='sneak'){
    if(used&SNEAK||!precise(a)||!d.sneak)return
    count=d.sneak
    sides=6
  }else{
    if(used&SMITE||!canSmite(h,d)||!manual&&!melee(a))return
    if(kind==='smite')return show(smite,smiteMenu(h,d,i,critical,prior,used))
    const fields=target?.form?.elements
    pool=d.magic.slotPools.find(p=>p.key===fields?.slot?.value&&available(h,p))
    if(!pool||typeof fields.special?.checked!=='boolean'||manual&&typeof fields.critical?.checked!=='boolean')return
    special=fields.special.checked
    if(manual)critical=fields.critical.checked
    count=smiteDice(pool.level,special)
    sides=8
  }
  const group={count:count*(critical?2:1),sides}
  const label=pool?smite:sneak
  const notes=[pool&&pool.name,special&&'Исчадие или нежить',critical&&'Критическое попадание'].filter(Boolean)
  let resolved=false
  return askDice([label,...notes].join(' · '),[group],next=>{
    if(resolved||!ready(h,d)||pool&&!available(h,pool))return
    const faces=Array.from({length:group.count},()=>next(sides))
    if(!faces.every(n=>Number.isInteger(n)&&n>=1&&n<=sides))return
    resolved=true
    const total=faces.reduce((sum,n)=>sum+n,0)
    if(pool){
      h.spent[pool.key]=pool.max-pool.left+1
      done('Потрачена ячейка · '+pool.level+' ур.'+(pool.pact?' · договор':''))
    }
    const more=manual?'':followUp(h,d,i,critical,prior+total,used|(pool?SMITE:SNEAK),!!damage)
    return show(label,`<div class="stack">
      <div class="diceResult row" role="status"><b>${total}</b><div>${formula(group)} · ${faces.join(' + ')}
        <small>${pool?'Излучение':esc(a.type)}${notes.length?' · '+esc(notes.join(' · ')):''}</small></div></div>
      ${prior?'<p>Дополнительный урон · '+prior+' + '+total+' = <b>'+(prior+total)+'</b></p>':''}
      ${more}</div>`)
  })
}
