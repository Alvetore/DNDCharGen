import {tickSummons,summonRecord} from './dnd-summons.js'
import {returnItem} from './dnd-item-summons.js'
import {book} from './book.js'
import {spells} from './catalog.js'
import {heroSpell,slotFocusRounds,spellFields} from './dnd-spells.js'
import {skills,abilities,skillLabel} from './dnd-skills.js'

// A character may maintain one spell and benefit from other casters independently.
export const buffNames={
  bless:'Благословение',guidance:'Наставление',enhance:'Улучшение характеристики',faith:'Щит веры',
  haste:'Ускорение',pass:'Бесследное передвижение',hope:'Маяк надежды',aura:'Аура святости',
  invisible:'Невидимость',greater:'Высшая невидимость',size:'Увеличение/уменьшение',stoneskin:'Каменная кожа',
  longstrider:'Скороход',armor:'Магические доспехи',energy:'Защита от энергии',
  mantle:'Ореол крестоносца',evasion:'Аура увёртливости',circle:'Круг силы',purity:'Аура очищения',
  bane:'Порча',slow:'Замедление',custom:'Свой эффект'
}
export const buffScopes={attack:'Атаки',save:'Спасброски',check:'Проверки и навыки',skill:'Один навык',all:'Все тесты к20',ac:'Класс Защиты'}
export const buffValues={flat:'Число',die:'Кость',adv:'Преимущество',dis:'Помеха'}
export const spellEffects={
  Bless:'bless',Guidance:'guidance','Enhance Ability':'enhance','Shield of Faith':'faith',Haste:'haste',
  'Pass without Trace':'pass','Beacon of Hope':'hope','Holy Aura':'aura',Invisibility:'invisible',
  'Greater Invisibility':'greater','Enlarge/Reduce':'size',Stoneskin:'stoneskin','Protection from Energy':'energy',
  'Mage Armor':'armor',Longstrider:'longstrider',Shield:'shield',
  Hex:'hex',"Hunter's Mark":'mark','Faerie Fire':'faerie',Invulnerability:'invulnerable',
  'Shining Smite':'faerie','Elemental Weapon':'elemental','Fount of Moonlight':'moonlight',
  'Crusader’s Mantle':'mantle','Conjure Minor Elementals':'minor','Aura of Evasion':'evasion',
  'Circle of Power':'circle','Elminster’s Elusion':'circle','Aura of Purity':'purity'
}
export const targetEffects=['mark','hex','faerie','minor']
const elements=['Кислота','Огонь','Холод','Электричество','Звук'].map(s=>[s,s])
export const choiceLists={
  guidance:skills.map(s=>[s,skillLabel(s)]),enhance:abilities.flatMap((s,i)=>i===2?[]:[[String(i),s]]),
  size:[['large','Увеличить'],['small','Уменьшить']],energy:elements,elemental:elements
}
const text=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
function choice(kind,value){
  const list=choiceLists[kind]
  if(!list)return ''
  return list.some(([id])=>id===value)?value:list[0][0]
}
export function readBuff(data){
  if(!data||typeof data.kind!=='string'||!Object.hasOwn(buffNames,data.kind)||!integer(data.left,0,14400))return null
  const {kind,left}=data
  const row={kind,left,source:text(data.source,60),choice:choice(kind,data.choice)}
  if(kind!=='custom')return row
  const {scope,mode,value}=data,name=text(data.name,60)
  if(!name||typeof scope!=='string'||!Object.hasOwn(buffScopes,scope)||typeof mode!=='string'||!Object.hasOwn(buffValues,mode))return null
  if(scope==='skill'&&!skills.includes(data.skill)||scope==='ac'&&mode!=='flat')return null
  if(mode==='flat'&&(!integer(value,-99,99)||!value)||mode==='die'&&![4,6,8,10,12].includes(value))return null
  return {...row,name,scope,mode,value:['flat','die'].includes(mode)?value:0,skill:scope==='skill'?data.skill:''}
}
export function buffKey(b){
  if(b.kind==='custom')return 'custom:'+b.name.toLowerCase()
  if(['enhance','guidance','energy'].includes(b.kind))return b.kind+':'+b.choice
  return b.kind
}
export function timedSpell(s){
  return s.custom?s.concentration:s.info.includes('Концентрация')
}
export function needsFocus(s,level){
  return timedSpell(s)&&slotFocusRounds(s,level)!==0
}
export function buffDuration(kind){
  if(kind==='custom')return 0
  const spell=spells.find(s=>spellEffects[s.en]===kind)
  return spell?rounds(spell,spell.level):10
}
function rounds(s,level,itemVariant){
  const focus=slotFocusRounds(s,level,itemVariant)
  if(focus!==undefined)return focus
  const duration=spellFields(s).Длительность||''
  const [,n,unit]=duration.match(/(\d+) (минут|час|дн|раунд)/)||[]
  return n?Math.min(14400,Math.max(1,Number(n)*({минут:10,час:600,дн:14400,раунд:1}[unit]))):10
}
export function stopFocus(h){
  h.focus=null
  h.summons=h.summons.filter(s=>{
    if(s.bound&&s.fromItem)returnItem(h,s)
    return !s.bound
  })
}
export const focusSource=h=>h.focus&&(h.focus.item?book.get(h.focus.id):heroSpell(h,h.focus.id))
export function focusOnSummon(h,row){
  stopFocus(h)
  h.focus={id:row.fromItem,item:true,left:row.left,checks:[]}
}
export function endInvisibility(h){
  if(h.focus?.kind==='invisible'&&h.focus.self)stopFocus(h)
  h.buffs=h.buffs.filter(b=>b.kind!=='invisible')
}
export function applyCast(h,s,level,options={}){
  const kind=spellEffects[s.en]
  endInvisibility(h)
  if(options.noFocus&&['Beast Sense','Alter Self'].includes(s.en))return
  if(s.en==='Alter Self'&&options.itemVariant==='appearance')return
  if(s.en==='Summon Dragon'&&options.minuteDragon===true||s.en==='Summon Beast'&&options.minuteBeast===true)return
  if(needsFocus(s,level)){
    stopFocus(h)
    h.focus={id:s.id,level,left:rounds(s,level,options.itemVariant),kind:kind||'',self:options.self!==false,
      choice:choice(kind,options.choice),checks:[]}
    if(s.en==='Dominate Monster'&&level===8&&options.itemVariant==='sleepwalker')h.focus.itemVariant='sleepwalker'
    if(options.phantom===true&&['Summon Beast','Summon Fey'].includes(s.en))h.focus.phantom=true
    if(options.markWind===true&&s.en==='Gust of Wind')h.focus.markWind=true
    if(options.sunChild===true&&s.en==='Faerie Fire')h.focus.sunChild=true
    if(kind==='elemental')h.focus.weapon=text(options.weapon,140)
  }else if(kind==='shield')h.effects.shield=1
  else if(['longstrider','armor'].includes(kind)&&options.self!==false)h.effects[kind]=rounds(s,level)
}
export function readSession(h,input){
  const f=input.focus,s=f&&typeof f.id==='string'&&heroSpell(h,f.id)
  if(s&&integer(f.level,s.level,9)&&needsFocus(s,f.level)&&integer(f.left,1,14400)){
    // Only the rod has a longer concentration timer. Other item options
    // (such as the brooch's concentration-free disguise) cannot be saved here.
    const {self,choice,weapon,phantom,markWind,sunChild,itemVariant}=f
    applyCast(h,s,f.level,{self,choice,weapon,phantom,markWind,sunChild,itemVariant:itemVariant==='sleepwalker'?itemVariant:undefined})
    if(h.focus)h.focus.left=Math.min(h.focus.left,f.left)
  }
  // An item focus and its creature are one effect. Restore both together or
  // neither, using the shorter timer if an external editor changed one side.
  h.summons=[]
  if(Array.isArray(input.summons))for(const data of input.summons.slice(0,20)){
    const row=summonRecord(data,h.focus)
    if(!row)continue
    if(row.bound&&row.fromItem){
      const item=h.magicItems.find(m=>m.key===row.fromItem)
      if(h.focus||f?.id!==row.fromItem||!integer(f.left,1,14400)||!item||row.itemCopy||item.broken||item.summonWait)continue
      row.left=Math.min(row.left,f.left)
      focusOnSummon(h,row)
    }
    h.summons.push(row)
  }
  if(h.focus){
    if(Array.isArray(f.checks))h.focus.checks=f.checks.filter(n=>integer(n,10,30)).slice(0,100)
    const failed=f.failedCheck
    if(failed?.dc&&failed.dc===h.focus.checks[0]){
      const {dc,total,rolls,ring}=failed
      if(total===undefined&&rolls===undefined)h.focus.failedCheck={dc}
      else if(Number.isSafeInteger(total)&&total<dc&&Array.isArray(rolls)&&
        rolls.length>=1&&rolls.length<=2&&rolls.every(n=>integer(n,1,20)))
        h.focus.failedCheck={dc,total,rolls:rolls.slice()}
      if(h.focus.failedCheck&&Number.isSafeInteger(ring?.base)&&(total===undefined||ring.base===total)&&
        Array.isArray(ring.rolls)&&integer(ring.rolls.length,1,2)&&ring.rolls.every(n=>integer(n,1,12))&&
        ring.base+ring.rolls.reduce((a,b)=>a+b,0)<dc)
        h.focus.failedCheck.ring={base:ring.base,rolls:ring.rolls.slice()}
    }
    if(s&&f.bonus?.kind==='custom'){
      const bonus=readBuff({...f.bonus,name:s.name,left:0})
      if(bonus)h.focus.bonus=bonus
    }
  }
  if(Array.isArray(input.buffs))h.buffs=input.buffs.slice(0,30).map(readBuff).filter(Boolean)
  for(const key of h.conditions)if(integer(input.conditionRounds?.[key],1,14400)&&!Object.hasOwn(Object.prototype,key))
    h.conditionRounds[key]=input.conditionRounds[key]
}
export function tickSession(h,count){
  tickSummons(h,count)
  if(h.focus&&!h.focus.item&&(h.focus.left-=count)<=0)stopFocus(h)
  if(h.buffs)h.buffs=h.buffs.filter(b=>!b.left||(b.left-=count)>0)
  for(const key of Object.keys(h.conditionRounds||{}))if((h.conditionRounds[key]-=count)<=0){
    delete h.conditionRounds[key]
    h.conditions=h.conditions.filter(k=>k!==key)
  }
}
export function activeMagic(h){
  const effects={...h.effects},bonuses=[],seen=new Set()
  const personal=h.focus?.self?[h.focus.kind&&h.focus,h.focus.bonus].filter(Boolean):[]
  for(const buff of [...personal,...h.buffs]){
    const id=buffKey(buff)
    if(seen.has(id))continue
    seen.add(id)
    if(buff.kind==='minor')effects.minor=buff.level-2
    else if(buff.kind==='size')effects[buff.choice]=true
    else if(buff.kind==='custom'||choiceLists[buff.kind])bonuses.push(buff)
    else effects[buff.kind]=true
  }
  return {effects,bonuses}
}
export function rollBonuses(d,{attack,save,stat,key}){
  const check=!save&&!attack
  return d.bonuses.filter(b=>{
    if(b.kind==='guidance')return check&&key===b.choice
    if(b.kind==='enhance')return check&&stat===Number(b.choice)
    if(b.kind!=='custom')return false
    return b.scope==='all'||(attack?b.scope==='attack':save?b.scope==='save':b.scope==='check'||b.scope==='skill'&&key===b.skill)
  })
}
export function concentrationDC(h,d,damage){
  if(!h.focus||damage<=0)return
  if(d.classic)return d.magic.focusedConjuration?undefined:Math.max(10,Math.floor(damage/2))
  const spell=focusSource(h)
  if(d.traits?.includes('Дар железного разума')||
    spell.en==='Otto’s Irresistible Dance'&&d.traits?.includes('Дар безудержного веселья')||
    h.focus.sunChild&&d.traits?.includes('Дитя солнца'))return
  if(spell.en==="Hunter's Mark"&&d.counts.ranger>=13)return
  if(!h.focus.phantom&&spell.school==='Призыв'&&d.jobs.some(j=>j.sub?.name==='Призыватель'&&j.levels>=10))return
  return Math.min(30,Math.max(10,Math.floor(damage/2)))
}
export function extraDamage(d,attack){
  if(!attack||attack.save)return []
  const extras=[]
  if(!d.classic&&attack.weaponDice)extras.push([...attack.weaponDice])
  // PHB 2014 p. 85 keys Improved Divine Smite to the weapon category.
  // A thrown javelin is still a melee weapon, though the attack is ranged.
  if(d.classic&&d.counts.paladin>=11&&(attack.item?.weapon&&!attack.item.ranged||attack.natural&&!attack.ranged)&&!attack.blocked)
    extras.push(['Улучшенная божественная кара · излучение',8,1])
  if(d.effects.mark)extras.push(['Метка охотника',d.counts.ranger===20?10:6,1])
  if(d.effects.hex)extras.push(['Сглаз',6,1])
  if(d.effects.minor)extras.push(['Призыв малых элементалей',8,1,d.effects.minor])
  if(attack.elemental)extras.push(['Стихийное оружие · '+attack.elemental.choice,4,1,attack.elemental.bonus])
  if(d.effects.moonlight&&(attack.item?.group.startsWith('melee')||attack.name==='Безоружный удар'))extras.push(['Источник лунного света',6,1,2])
  if(!d.classic&&d.effects.potionPugilism&&attack.name==='Безоружный удар')extras.push(['Кулачный бой · силовой',6,1])
  if(!attack.spell&&!attack.linkedSpell||attack.spell?.en==='True Strike'||attack.linkedSpell?.en==='True Strike'){
    if(d.classic&&d.effects.favor)extras.push(['Божественное благоволение · излучение',4,1])
    if(d.effects.mantle)extras.push([d.classic?'Мантия крестоносца · излучение':'Ореол крестоносца',4,1])
    if(d.effects.large&&(!d.classic||attack.item))extras.push(['Увеличение',4,1])
    if(d.effects.small&&(!d.classic||attack.item))extras.push(['Уменьшение',4,-1])
  }
  return extras
}
