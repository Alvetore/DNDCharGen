import {classes, backgrounds, equipment, spells, specialOptions} from './catalog.js'
import {species,originalPortraitStyle} from './species.js'
import {jobFor,jobKey,careerJobs,raceFor,jobCatalog,raceCatalog,progression,toggleWarcraft,wowJobs,wowFolk,wowSpells} from './dnd-career.js'
import {beasts,hunterFamilies} from './dnd-azeroth.js'
import {heroSpell} from './dnd-spells.js'
import {weaponDamage} from './dnd-effects.js'
import {exportEffects,pauseEffects,splitEffects,restoreEffects} from './dnd-lss-effects.js'
import {replicaProfile,readReplicas,spellStorage} from './dnd-replicas.js'
import {chargePools,isLooseItem} from './dnd-charges.js'
import {itemPowers,runeTypes,ringMaterial,absorptionLimit,studyAbility,returnPoint,readItemPowers} from './dnd-item-powers.js'
import {summonRule,summonFamily,readSummonWait} from './dnd-item-summons.js'
import {inscriptionRule,inscribedSpell,spellTitle,stockLimit,isAmmunition,storageLimit,readStoredSpells,storageSpell,protectionTypes} from './dnd-inscriptions.js'
import {changeMagicItem} from './rules.js'
import {armorModels} from './dnd-armorer.js'
import {craftNames,tinkersPool,tinkersItems} from './dnd-crafted.js'
import {abilities, calculate, clamp, createHero, readHero, skillStat, skills, origins, codes, coinRates, physical, passiveSkills, packContents, trainingKeys, ancientLessons, repeatableInvocations} from './rules.js'
import {cards} from './lss-cards.js'
import {armors,backgroundFor,rewardDetails,languageChoices,coinValue,spend,deathKnightRunes,thirdEyeModes} from './rules.js'
import {book,canonicalItemName,featKey,classFeatureKey} from './book.js'
import {isPF,readPF} from './pf2.js'
import {isRed,readRed} from './red.js'
import {isCP,readCP} from './cp2020.js'
import {legacyRed} from './red-legacy.js'
import {is14,read14} from './dnd-14.js'
import {toLss14,fromLss14} from './dnd-14-lss.js'
import {skillKeys,unique,field,named,norm,bio,slotKey,makeText,buildSheet,slotUse,
  plain,val,string,number,sheetNumbers,same,sheetLevel,getText,splitList,list,decodeSheet,matchIndex,cleanLabel,classList,money,spellList} from './lss-common.js'
export {decodeSheet}

const byCard=new Map(spells.filter(s=>cards[s.id]).map(s=>[cards[s.id],s]))
// External editors may discard forge24. Preserve the catalogue even for identical names.
const wowLabel=name=>name+' (WoW)'
const byTitle=new Map(spells.flatMap(s=>[[norm(s.en),s],[norm(s.name),s]]))
for(const entry of book.values())if(entry.indexName&&entry.spell)byTitle.set(norm(entry.indexName),entry.spell)
for(const s of wowSpells){
  for(const name of [s.name,s.en]){
    byTitle.set(norm(wowLabel(name)),s)
    if(!byTitle.has(norm(name)))byTitle.set(norm(name),s)
  }
}
// The SRD wizard and the grimoire use different IDs for the same cantrip.
byCard.set('698197eda5dc6923c7029220',byTitle.get('thaumaturgy'))
byTitle.set('тавматургия',byTitle.get('thaumaturgy'))
const combatFields={hp:'hp-max',ac:'ac',speed:'speed',initiative:'initiative',dark:'darkvision'}
// A feature may cast a spell without preparing it. Its LSS card, if present,
// belongs to a separate choice such as an Alchemist's prepared spells.
const preparedGifts=src=>src.fixed.filter(g=>!g.fragmentOnly&&!g.featureOnly).map(g=>g.spell)
function makeMagic(h,d,text){
  const prepared=new Set(),book=new Set()
  for(const card of h.unmappedCards)(card.list==='book'?book:prepared).add(card.id)
  const fallback=new Map()
  function add(s,inBook=false){
    const id=cards[s.id]
    if(id) (inBook?book:prepared).add(id)
    else {
      const field=inBook?'spellbook':'spells-level-'+s.level
      if(!fallback.has(field))fallback.set(field,new Set())
      fallback.get(field).add(s.wow?wowLabel(s.name):s.name)
    }
  }
  for(const src of d.magic.sources){
    for(const spell of preparedGifts(src))add(spell)
    for(const g of src.groups)for(const s of g.selected)add(s,!!g.book)
  }
  for(const [key,names] of fallback) text[key]=makeText(key,[...names])
  const standard={},pact={}
  for(const [key,values] of [['slot',d.magic.slots],['pact',d.magic.pact||[]]])values.forEach((value,i)=>{
    if(!value)return
    const warlock=key==='pact'||d.c.id==='warlock'&&d.jobs.length===1, slots=warlock?pact:standard
    const filled=clamp(h.spent[key+i],0,value)
    slots[slotKey(i)]={value,filled}
  })
  const primary=d.magic.sources[0]
  const lists=unique(d.magic.sources.flatMap(src=>{
    if(src.lists)return src.lists
    const cls=classes.find(c=>src.label.endsWith('· '+c.name))
    return cls?[cls.id]:[]
  }))
  const spellsInfo={
    base:{name:'base',value:primary?abilities[primary.stat]:'',code:codes[primary?.stat??3]},
    ...named({save:String(primary?.dc??''),mod:String(primary?.attack??'')}),available:{classes:lists}
  }
  return {standard,pact,spellsInfo,cards:{mode:'cards',edition:'2024',prepared:[...prepared],book:[...book],granted:[],slotless:[]}}
}

const packs=equipment.filter(item=>item.group==='item_pack')
// LSS has a single subclass field and groups class levels by name. Keep the
// remaining choices readable in the sheet if an editor drops the native copy.
const levelLabel='Уровни · '
const classLabel=c=>c.path?wowLabel(c.name):c.name
const subclassLabel=c=>'Подкласс · '+classLabel(c)+' · '
const spellLabel=(src,g)=>'Магия · '+(g.label.startsWith(src.label+' · ')?g.label:src.label+' · '+g.label)+' — '
function addClassRows(lines,h,d){
  const suit=d.armorer
  if(suit?.active){
    const timer=suit.enlarged?h.effects.armorGiant:suit.flight?h.effects.armorFlight:0
    lines.traits.unshift(['Арканный доспех',d.worn.name,suit.model,abilities[suit.stat],
      suit.model==='Дредноут'&&suit.size,timer&&timer+' р.',
      h.choices.armorField&&'Защитное поле '+h.temp].filter(Boolean).join(' · '))
  }
  if(d.jobs.length<2)return
  const rows=[levelLabel+progression(h).steps.map(t=>classLabel(t.c)).join(' → ')]
  for(const {c,sub} of d.jobs.slice(1))if(sub)rows.push(subclassLabel(c)+sub.name)
  lines.traits.unshift(...rows)
  // Prepared cards are a set in LSS: one spell can belong to both classes.
  for(const src of d.magic.sources)for(const g of src.groups){
    if(g.book)continue
    const names=g.selected.filter(s=>!s.custom).map(s=>s.wow?wowLabel(s.name):s.name)
    if(names.length)lines['notes-3'].push(spellLabel(src,g)+names.join(' | '))
  }
}

// A standalone LSS sheet has no forge24 state. Recognize only our explicit
// markers and keep ordinary item names, including identical purchases, as text.
const planPrefix=i=>'Схема Артефактора '+(i===8?'(Бронник)':i+1)+' · '
const magicPrefix='Магический предмет · '
// Keep the historical LSS resource name for the amulet's daily use.
const chargeName=(m,p)=>(p.uses&&!p.supply?'Заряды':p.label)+' · '+(m.label||m.entry.name)
// A generic potion and its lowest-rarity variant can share the same name.
const magicName=e=>e.kind==='Зелье'&&e.rarity==='редкость варьируется'?e.name+' ('+e.rarity+')':e.name
const summoning=e=>summonRule(e)||summonFamily(e)
const newSummonRow=e=>summoning(e)&&!chargePools(e,{}).length
// Prior to text version 9 these rows were plain inventory names. Leave
// unrelated player notes intact, including a note named after the same ring.
const wornNames=new Set(['Ring of Djinni Summoning','Ring of Feather Falling','Ring of Mind Shielding','Ring of Regeneration',
  'Ring of Spell Storing','Ring of X-ray Vision','Adventurer’s Ring',"Boon Companions' Bands",'Ring of Dedicated Focus',
  'Spell Component Ring',"Scholar's Anchoring Bangle",'Plate Armor of Etherealness','Ioun Stone','Belt of Giant Strength',
  'Instrument of the Bards','Amulet of Proof against Detection and Location','Dread Helm','Pole of Angling',
  'Pole of Collapsing','Instrument of Illusions'])
const wornRow=e=>wornNames.has(e.en)||e.en.startsWith('Ioun Stone (')||/^Belt of \w+ Giant Strength$/.test(e.en)
const v10Names=new Set(['Dark Shard Amulet','Hat of Wizardry','Scarlet Spellbook','Candle of the Deep','Lantern of Revealing',
  'Driftglobe','Eversmoking Bottle','Gloves of Missile Snaring',"Thief's Thimble",'Cloak of Displacement',"Thespian's Playbill",
  'Nature’s Mantle','Saddle of the Cavalier','Horseshoes of Speed','Horseshoes of a Zephyr','Boots of False Tracks','Portable Hole',
  'Sweeping Broom','Dictation Quill',"Spell-Slinger's Puppet",'Hearthstone',
  'Amulet of the Planes','Apparatus of Kwalish','Bag of Devouring','Bag of Holding','Book of Exalted Deeds',
  'Candle of Invocation','Cauldron of Rebirth','Charlatan’s Die','Cloak of Billowing','Cloak of Many Fashions',
  'Clothes of Mending','Daern’s Instant Fortress','Decanter of Endless Water','Deck of Illusions','Deck of Many Things',
  'Dimensional Shackles','Efreeti Bottle','Enduring Spellbook','Ersatz Eye','Folding Boat',
  'Hat of Many Spells','Helm of Brilliance','Heward’s Handy Haversack','Horn of Blasting','Iron Bands of Bilarro',
  'Iron Flask','Lock of Trickery','Mirror of Life Trapping','Necklace of Prayer Beads','Orb of Direction',
  'Orb of Time','Perfume of Bewitching','Pipe of Smoke Monsters','Pot of Awakening','Prosthetic Limb',
  'Quiver of Ehlonna','Robe of Useful Items','Rope of Climbing','Rope of Entanglement','Rope of Mending',
  'Ruby of the War Mage','Sphere of Annihilation','Talisman of the Sphere','Talking Doll','Tankard of Sobriety',
  'Tome of the Stilled Tongue','Veteran’s Cane','Well of Many Worlds','Wind Fan','Boots of the Winding Path',
  'Harper Pin','Tome of the Dragon','Silver Harper Pin','Mechanical Wonder','Mechanical Domestic Wonder',
  'Mechanical Flying Wonder',"Conjurer's Canopy",'Dream Weaver',"Elocutionist's Lexicon",'Ensorcelled Missive',
  'Homeward Compass','Lucky Foot',"Magewright's Gloves",'Orb of Divination Detection',"Secret Keeper's Circlet",
  'Universal Pantograph','Workshop Wrecker','Thayan Spell Tattoo'])
const v10Row=e=>studyAbility(e)!=null||e.en.startsWith('Manual of Golems')||v10Names.has(e.en)
const v11Names=new Set(['Animated Shield','Armor of Gleaming','Cast-Off Armor','Shield of Expression','Smoldering Armor',
  'Rod of Absorption','Immovable Rod','Rod of Security','Staff of Adornment','Staff of the Adder','Tentacle Rod','Scroll of Protection',
  "Aviana's Feather",'Crown of the Ogre King','Goblin Jumper Cables','Judgment Armor',"Philosopher's Stone",'Staff of Light and Shadow'])
const v12Names=new Set(['Boots of Speed','Broom of Flying','Cap of Water Breathing','Carpet of Flying','Ear Horn of Hearing',
  'Flame Tongue','Ring of Invisibility','Wings of Flying','Mechanical Gyrocopter Wonder','Mechanical Mobility Wonder','Experimental Goblin Jetpack'])
const wornVersion=e=>v12Names.has(e.en)?12:v11Names.has(e.en)?11:v10Row(e)?10:wornRow(e)?9:0
const magicEntries=new Map([...book.values()].filter(e=>e.magicItem&&(wornVersion(e)||summoning(e)||chargePools(e,{}).length||isLooseItem(e)||e.kind==='Зелье'||isAmmunition(e)||inscriptionRule(e.en)||itemPowers(e).length)).map(e=>[magicName(e),e]))
for(const entry of magicEntries.values())if(entry.indexName)magicEntries.set(entry.indexName,entry)
const canBreak=e=>summonRule(e)||e.en==='Horn of Blasting'||e.en==='Staff of the Adder'
// Each list belongs to a single item or numbered replica. Real charges stay
// in LSS resource counters, independently of these time-of-day limits.
const powerHeadings={dawn:'Потрачено до рассвета — ',dusk:'Потрачено до сумерек — ',long:'Потрачено до долгого отдыха — ',short:'Потрачено до короткого отдыха — '}
function splitItemRow(row){
  const text=row.replace(/ \(надето\)$/,'')
  // The destination is player text, so keep its punctuation and separators.
  const place=text.indexOf(' · Возврат — «')
  if(place>=0)return [text.slice(0,place),text.slice(place+3)]
  return text.split(/ · (?=Потрачено до |Тип руны — |Перерыв призыва|Предмет разрушен|Кольцо лишилось магии|Бутылка лишилась магии|Состояние — |Вложено — |Компонент — |Поглощено уровней — |Зрение использовано|Изучение — |Хиты напёрстка — )/)
}
const waitHeading='Перерыв призыва (раунды) — '
const brokenLabel=e=>e.en==='Ring of Djinni Summoning'?'Кольцо лишилось магии':e.en==='Efreeti Bottle'?'Бутылка лишилась магии':'Предмет разрушен'
const signed=n=>n>=0?'+'+n:String(n)
function wornLabel(m){
  if(m.study)return ' · Изучение — '+m.study.hours+'/48 ч.'
  if(m.trapHp!=null)return ' · Хиты напёрстка — '+m.trapHp+'/30'
  if(m.returnPoint)return ' · Возврат — «'+m.returnPoint+'»'
  if(m.storageLimit)return ' · Вложено — '+(m.storedSpells.map(s=>spellTitle(storageSpell(s.spell))+
    ' ['+s.level+' ур., '+abilities[s.stat]+' '+signed(s.mod)+', атака '+signed(s.attack)+', Сл '+s.dc+']').join(' | ')||'нет')
  if(m.absorbLimit)return ' · Поглощено уровней — '+m.absorbed
  if(m.component&&!m.component.custom)return ' · Компонент — '+spellTitle(m.component)
  if(m.xrayUsed)return ' · Зрение использовано до долгого отдыха'
  return ''
}
function parseStorage(entry,text){
  if(text==='Вложено — нет')return {storedSpells:[]}
  if(!text.startsWith('Вложено — '))return
  const rows=[]
  for(const part of text.slice('Вложено — '.length).split(' | ')){
    const m=/^(.+) \[([1-5]) ур\., (\S+) ([+-]\d{1,2}), атака ([+-]\d{1,2}), Сл (\d{1,2})\]$/.exec(part)
    if(!m)return
    rows.push({spell:inscriptionIds.get(m[1]),level:Number(m[2]),stat:abilities.indexOf(m[3]),mod:Number(m[4]),attack:Number(m[5]),dc:Number(m[6])})
  }
  const storedSpells=readStoredSpells(entry,rows)
  if(storedSpells.length===rows.length)return {storedSpells}
}
function powerLabel(m){
  let suffix=''
  for(const [reset,heading] of Object.entries(powerHeadings)){
    const powers=m.powers.filter(p=>p.reset===reset)
    if(!powers.length)continue
    const labels=powers.filter(p=>m.usedPowers.includes(p.key)).map(p=>p.label)
    suffix+=' · '+heading+(labels.join(' | ')||'нет')
  }
  return suffix
}
// One bounded property per item. Full records, including containers and
// player-entered text, stay in the native save rather than the LSS notes.
const itemStatus={
  energy:'энергия жезла',staffMode:'форма посоха',retreat:'демиплан',
  gems:'самоцветы',beads:'бусины',fanUses:'применения веера',candleLeft:'остаток свечи в раундах',
  tattoo:'татуировка',efreetUses:'открытия бутылки',deviceDamage:'урон диву',dream:'Мудрость снов',consumed:'израсходовано'
}
const statusHeading='Состояние — '
const persistentStates=new Map([
  ["Aviana's Feather",['крылья убраны','крылья раскрыты']],
  ['Immovable Rod',['жезл свободен','жезл зафиксирован']]
])
function statusLabel(m){
  const states=persistentStates.get(m.entry?.en)
  if(states)return statusHeading+states[m.activation?.left?1:0]
  for(const [key,name] of Object.entries(itemStatus)){
    const raw=m[key]
    if(raw==null)continue
    if(key==='energy')return statusHeading+name+' '+raw.left+' из '+raw.total
    if(key==='retreat')return statusHeading+name+' '+raw.guests+' сущ., '+raw.left+' р., перерыв '+raw.wait+' р., лечение '+raw.heals+' ч.'
    const value=key==='tattoo'?spellTitle(storageSpell(raw)):Array.isArray(raw)?raw.join(', '):raw
    return statusHeading+name+(raw===true?'':' '+value)
  }
}
function parsePowers(entry,parts){
  const status=parts.find(s=>s.startsWith(statusHeading))
  if(!status)return parseLimits(entry,parts)
  const result=parseLimits(entry,parts.filter(s=>s!==status))
  if(!result||result.broken||parts.indexOf(status)!==parts.lastIndexOf(status))return
  const states=persistentStates.get(entry.en)
  if(states){
    const index=states.indexOf(status.slice(statusHeading.length))
    if(index>=0)return {...result,effectRounds:index===1}
    return
  }
  for(const [key,name] of Object.entries(itemStatus)){
    const prefix=statusHeading+name
    if(!status.startsWith(prefix))continue
    const text=status.slice(prefix.length).trim()
    let value
    if(key==='energy'){
      const [left,total]=text.split(' из ').map(Number)
      value={left,total}
    }else if(key==='retreat'){
      const [guests,left,wait,heals]=text.match(/\d+/g)?.map(Number)||[]
      value={guests,left,wait,heals}
    }else value=key==='tattoo'?inscriptionIds.get(text):key==='consumed'?true:key==='staffMode'?text:
      key==='beads'||key==='gems'?text.split(', ').map(Number):Number(text)
    const state={}
    readItemPowers(entry,state,{[key]:value,usedPowers:result.usedPowers})
    // Validate against both the item's rules and the canonical rendering.
    if(statusLabel(state)!==status)return
    if(state.dream&&!result.usedPowers?.includes('dream'))return
    if(state.fanUses&&(state.fanUses<6)!==!!result.usedPowers?.includes('fan'))return
    return {...result,[key]:state[key]}
  }
}
function parseLimits(entry,parts){
  if(!parts.length)return {} // Earlier exports had no usage status.
  if(parts.length===1){
    const text=parts[0]
    if(studyAbility(entry)!=null){
      const hours=/^Изучение — (\d|[1-3]\d|4[0-8])\/48 ч\.$/.exec(text)
      if(hours)return {studyHours:Number(hours[1])}
    }
    if(entry.en==="Thief's Thimble"){
      const hp=/^Хиты напёрстка — (\d|[12]\d|30)\/30$/.exec(text)
      if(hp)return {trapDamage:30-Number(hp[1])}
    }
    if(entry.en==='Hearthstone'){
      const place=returnPoint(/^Возврат — «(.+)»$/.exec(text)?.[1])
      if(place)return {returnPoint:place}
    }
    if(storageLimit(entry))return parseStorage(entry,text)
    if(absorptionLimit(entry)&&/^Поглощено уровней — (?:\d|1\d|20)$/.test(text))return {absorbed:Number(text.split(' ').at(-1))}
    if(entry.en==='Ring of X-ray Vision'&&text==='Зрение использовано до долгого отдыха')return {xrayUsed:true}
    if(entry.en==='Spell Component Ring'&&text.startsWith('Компонент — ')){
      const spell=storageSpell(inscriptionIds.get(text.slice('Компонент — '.length)))
      if(ringMaterial(spell))return {component:spell.id}
    }
  }
  if(parts.length===1&&canBreak(entry)){
    const text=parts[0],state={}
    if(text===brokenLabel(entry)){
      readItemPowers(entry,state,{broken:true})
      return state.broken?state:undefined
    }
    if(text.startsWith(waitHeading)){
      const values=text.slice(waitHeading.length).split(' | ')
      if(values.length>2||!values.every(v=>/^\d{1,6}$/.test(v)))return
      readSummonWait(entry,state,{summonWait:values.map(Number)})
      return state.summonWait?.join(' | ')===values.join(' | ')?state:undefined
    }
  }
  if(entry.en==='Prismatic Rune'){
    const type=runeTypes.find(t=>parts[0]==='Тип руны — '+t)
    if(type&&parts.length===1)return {runeType:type}
    return
  }
  const powers=itemPowers(entry)
  const resets=new Set(powers.map(p=>p.reset))
  if(parts.length!==resets.size)return
  const used=new Set()
  for(const part of parts){
    const reset=[...resets].find(k=>part.startsWith(powerHeadings[k]))
    if(!reset)return
    resets.delete(reset)
    const text=part.slice(powerHeadings[reset].length)
    if(text==='нет')continue
    for(const label of text.split('|')){
      const power=powers.find(p=>p.reset===reset&&p.label===label.trim())
      if(!power||used.has(power.key))return
      used.add(power.key)
    }
  }
  return {usedPowers:powers.filter(p=>used.has(p.key)).map(p=>p.key)}
}
function applyPowers(item,powers){
  const {usedPowers,runeType,summonWait,broken,absorbed,xrayUsed,component,storedSpells,studyHours,trapDamage,returnPoint}=powers
  if(powers.effectRounds)item.effectRounds=true
  else if(powers.effectRounds===false)delete item.effectRounds
  for(const key of Object.keys(itemStatus))if(powers[key]!=null)item[key]=powers[key]
  if(returnPoint)item.returnPoint=returnPoint
  if(trapDamage)item.trapDamage=trapDamage
  else if(trapDamage===0)delete item.trapDamage
  if(studyHours)item.studyHours=studyHours
  else if(studyHours===0)delete item.studyHours
  if(storedSpells?.length)item.storedSpells=storedSpells
  else if(storedSpells)delete item.storedSpells
  if(absorbed)item.absorbed=absorbed
  else if(absorbed===0)delete item.absorbed
  if(xrayUsed)item.xrayUsed=true
  if(component)item.component=component
  if(summonWait)item.summonWait=summonWait
  if(broken)item.broken=true
  if(runeType)item.runeType=runeType
  if(!usedPowers)return
  if(usedPowers.length)item.usedPowers=usedPowers
  else delete item.usedPowers
}
const inscriptionIds=new Map([...spells,...wowSpells].map(s=>[spellTitle(s),s.id]))
const blankSpell='Без заклинания'
const blankWard='Тип не определён'
function stockLabel(m,item){
  const label=magicPrefix+magicName(m.entry)
  if(m.scrolls||m.wardScrolls){
    // Merge consecutive copies only. A later blank scroll must stay in place.
    const groups=[]
    for(const id of item.scrolls||item.wardScrolls){
      if(groups.at(-1)?.id===id)groups.at(-1).count++
      else groups.push({id,count:1})
    }
    return label+' · '+groups.map(({id,count})=>
      (m.wardScrolls?id||blankWard:id?spellTitle(inscribedSpell(m.rule,id)):blankSpell)+' × '+count).join(' | ')
  }
  if(m.quantity)return label+' × '+m.quantity+(m.ammunition&&m.enhancement?.variable?' · +'+m.enhancement.bonus:'')
  return label+' · '+(m.inscribed?spellTitle(m.inscribed):blankSpell)
}
function parseMagicRow(row){
  const [base,...usage]=splitItemRow(row.slice(magicPrefix.length))
  const [name,detail,...extra]=base.split(' · ')
  const [title,count,...suffix]=name.split(' × ')
  const entry=magicEntries.get(title)
  if(!entry||extra.length||suffix.length)return
  const stock={},wowSpellsUsed=new Set(),rule=inscriptionRule(entry.en)
  const validCount=n=>/^[1-9]\d?$/.test(n)&&Number(n)<=stockLimit
  if(entry.en==='Scroll of Protection'){
    if(count!=null||!detail||usage.length)return
    stock.wardScrolls=[]
    for(const part of detail.split(' | ')){
      const [name,n,...rest]=part.split(' × ')
      const type=name===blankWard?'':name
      if(!name||!protectionTypes.includes(type)||rest.length||!validCount(n)||stock.wardScrolls.length+Number(n)>stockLimit)return
      for(let i=0;i<Number(n);i++)stock.wardScrolls.push(type)
    }
  }else if(entry.kind==='Зелье'||isAmmunition(entry)||isLooseItem(entry)){
    if(!validCount(count)&&!((isAmmunition(entry)||isLooseItem(entry))&&count==='0'))return
    if(entry.en==='Ammunition, +1, +2, or +3'&&/^\+[123]$/.test(detail))stock.bonus=Number(detail)
    else if(detail!=null)return
    stock.quantity=Number(count)
  }else if(count!=null)return
  else if(detail!=null){
    if(!rule)return
    const scroll=rule.kind==='Scroll',ids=[]
    for(const part of scroll?detail.split(' | '):[detail]){
      const [text,n,...rest]=scroll?part.split(' × '):[part,'1']
      if(rest.length||!validCount(n)||ids.length+Number(n)>stockLimit)return
      const spell=inscribedSpell(rule,inscriptionIds.get(text))
      if(!spell&&text!==blankSpell)return
      if(spell?.wow)wowSpellsUsed.add(spell.id)
      for(let i=0;i<Number(n);i++)ids.push(spell?.id||'')
    }
    if(scroll)stock.scrolls=ids
    else stock.inscribed=ids[0]
  }else if(!chargePools(entry,{}).length&&!usage.length&&!summoning(entry)&&!wornVersion(entry))return // v4 charged items had no spell suffix.
  const powers=parsePowers(entry,usage)
  if(powers?.tattoo&&storageSpell(powers.tattoo)?.wow)wowSpellsUsed.add(powers.tattoo)
  for(const row of powers?.storedSpells||[])if(storageSpell(row.spell)?.wow)wowSpellsUsed.add(row.spell)
  if(powers?.component&&storageSpell(powers.component)?.wow)wowSpellsUsed.add(powers.component)
  if(powers)return {entry,stock,wowSpellsUsed,row,powers}
}
function removeLegacyItemRows(h,old,version){
  // An unrelated notes edit copies the full LSS block into h.blocks. Before
  // v6 uncharged powers, before v7 supplies, and before v8 summoning
  // devices were just names, appended after the player's own text.
  // Remove at most one confirmed generated occurrence. Never infer ownership
  // from a bare name on a standalone sheet.
  const block=h.blocks.find(b=>b.key==='items')
  if(!block)return
  const prior=getText(old,'items').split('\n'),lines=block.text.split('\n')
  for(const item of h.magicItems){
    const entry=book.get(item.key)
    const power=version<6&&itemPowers(entry).length&&!(version>=4&&entry.fields.Заряды)
    const stock=version<7&&(isLooseItem(entry)||chargePools(entry,item)[0]?.supply)
    if(!power&&!stock&&!(version<8&&newSummonRow(entry))&&version>=wornVersion(entry))continue
    const label=entry.name+(item.equipped?' (надето)':'')
    const count=prior.filter(row=>row===label).length
    if(count&&lines.filter(row=>row===label).length===count)lines.splice(lines.lastIndexOf(label),1)
  }
  block.text=lines.join('\n')
}
function readMagicRows(h,sheet,old,version){
  const text=getText(sheet,'items')
  if(old&&text===getText(old,'items'))return
  if(old&&version<12)removeLegacyItemRows(h,old,version)
  const found=new Map(),consumed=new Set()
  for(const row of text.split('\n')){
    if(!row.startsWith(magicPrefix))continue
    const parsed=parseMagicRow(row)
    if(parsed)found.set(parsed.entry,found.has(parsed.entry)?null:parsed)
  }
  for(const parsed of found.values()){
    if(!parsed)continue
    const {entry,stock,wowSpellsUsed,row}=parsed
    let item=h.magicItems.find(m=>m.key===entry.key)
    if(stock.quantity===0){
      if(item)h.magicItems.splice(h.magicItems.indexOf(item),1)
      consumed.add(row)
      continue
    }
    if(!item&&!old&&changeMagicItem(h,entry.key,'take'))item=h.magicItems.at(-1)
    if(!item)continue
    if(!h.wow&&old&&[...wowSpellsUsed].some(id=>id!==item.inscribed&&id!==item.component&&id!==item.tattoo&&!item.storedSpells?.some(r=>r.spell===id)&&!item.scrolls?.includes(id)))continue
    if(!h.wow&&!old&&(entry.wow||wowSpellsUsed.size))toggleWarcraft(h)
    Object.assign(item,stock)
    applyPowers(item,parsed.powers)
    item.equipped=row.endsWith(' (надето)')
    consumed.add(row)
  }
  removeGeneratedRows(h,'items',consumed)
}
function readReplicaRows(h,sheet,old){
  const p=replicaProfile(h,progression(h).jobs)
  if(!p)return
  const rows=getText(sheet,'traits').split('\n'),items=getText(sheet,'items').split('\n')
  const r=h.replicas
  for(const {index,plan} of p.slots){
    const prefix=planPrefix(index)
    const chosen=old?plan:p.options.find(x=>(index!==8||x.armor)&&rows.includes(prefix+x.name))
    if(!chosen)continue
    if(!old){
      if(r.plans.includes(chosen.key))continue
      r.plans[index]=chosen.key
    }
    removeGeneratedRows(h,'traits',new Set([prefix+chosen.name]))
  }
  const consumed=new Set()
  if(p.level>=11){
    const stored=spellStorage(h,calculate(h).magic)
    const prefix='Хранящий заклинания предмет · '
    const line=items.find(row=>row.startsWith(prefix))
    if(line){
      const [title,...parts]=line.slice(prefix.length).split(' · ')
      const name=parts.join(' · ').trim(),spell=stored.options.find(s=>s.name===title)
      if(name&&name.length<=80&&spell&&(!old||stored.spell===spell&&stored.name===name)){
        if(!old)r.stored={spell:spell.id,name}
        consumed.add(line)
      }
    }
  }
  if(p.level>=6){
    for(const level of [1,2]){
      const marker='Вытягивание энергии · ячейка '+level+'-го уровня'
      if(!rows.includes(marker)||old&&r.slot!==level)continue
      if(!old)r.slot=level
      removeGeneratedRows(h,'traits',new Set([marker]))
      break
    }
  }
  const counts=new Map()
  for(const row of items){
    const number=/^Реплика №([1-7]) · /.exec(row)?.[1]
    if(number)counts.set(number,(counts.get(number)||0)+1)
  }
  for(const row of items){
    if(!row.startsWith('Реплика №'))continue
    const [base,...usage]=splitItemRow(row)
    const match=/^Реплика №([1-7]) · (.+?)(?: · заряды (\d{1,3}))?$/.exec(base)
    if(!match)continue
    const copy=Number(match[1]),key=r.plans.find(k=>k&&book.get(k).name===match[2])
    if(!key)continue
    const powers=parsePowers(book.get(key),usage)
    if(!powers||(old||usage.length)&&counts.get(match[1])!==1)continue
    let item=r.items.find(m=>m.copy===copy)
    if(!old){
      if(item)continue
      item={key,copy}
      if(match[3]!=null)item.charges=Number(match[3])
      r.items.push(item)
    }else{
      if(!item||item.key!==key)continue
      if(match[3]!=null){
        const [pool]=chargePools(book.get(key),item)
        if(!pool||Number(match[3])>pool.max)continue
        item.charges=Number(match[3])
      }
    }
    item.equipped=row.endsWith(' (надето)')
    applyPowers(item,powers)
    consumed.add(row)
  }
  if(!old)h.replicas=readReplicas(r)
  removeGeneratedRows(h,'items',consumed)
}
function readArcaneSuit(h,sheet,old){
  const job=progression(h).jobs.find(j=>j.id==='artificer'&&j.sub?.name==='Бронник')
  if(!job)return
  const marker=s=>getText(s,'traits').split('\n').find(row=>row.startsWith('Арканный доспех · '))
  const line=marker(sheet)
  if(!line)return
  const [,armor,model,ability,...state]=line.split(' · ')
  if(!armors.some(a=>a.name===armor)||!armorModels.includes(model)||
     ![abilities[3],abilities[Number(model==='Лазутчик')]].includes(ability))return
  removeGeneratedRows(h,'traits',new Set([line]))
  if(old&&marker(old)===line)return
  h.armor=armor
  Object.assign(h.choices,{arcaneArmor:'yes',arcaneSuit:armor,armorModel:model,armorStat:ability===abilities[3]?'int':'base'})
  if(model==='Дредноут'){
    h.choices.armorSize=state.find(s=>['Большой','Огромный','Нет места'].includes(s))||'Большой'
    const timer=state.find(s=>/^([1-9]|10) р\.$/.test(s))
    if(timer)h.effects.armorGiant=parseInt(timer)
  }
  if(model==='Лазутчик'&&job.levels>=15&&state.includes('1 р.'))h.effects.armorFlight=1
  const field=state.find(s=>/^Защитное поле ([1-9]|1\d|20)$/.test(s))
  if(field)return Math.min(job.levels,Number(field.split(' ').at(-1)))
}

function removeGeneratedRows(h,key,rows){
  if(!rows.size)return
  for(const b of h.blocks)if(b.key===key)b.text=b.text.split('\n').filter(row=>!rows.has(row)).join('\n')
}

function readClassRows(h,sheet,levels,warnings){
  const rows=getText(sheet,'traits').split('\n')
  const consumed=new Set()
  const read=prefix=>{
    const matches=rows.filter(s=>s.startsWith(prefix))
    return matches.length===1?matches[0].slice(prefix.length):''
  }
  const raw=read(levelLabel)
  const path=raw.split(' → ',21).map(name=>careerJobs.find(c=>classLabel(c)===name)).map(c=>c&&jobKey(c))
  if(path.every(Boolean))consumed.add(levelLabel+raw)
  if(levels){
    // The explicit class totals and primary class always win over stale text.
    if(path[0]===levels[0]&&path.slice().sort().join()===levels.slice().sort().join()){
      h.path=path.slice(1)
    }else{
      h.path=levels.slice(1)
      warnings.push('Классы распределены в порядке записи LSS. Проверьте последовательность уровней и подклассы.')
    }
  }
  for(const {c,sub} of progression(h).jobs.slice(1)){
    if(!sub)continue
    const prefix=subclassLabel(c),raw=read(prefix)
    const index=c.sub.findIndex(s=>s.name===raw)
    if(index>=0){
      h.choices['sub_'+c.id]=index
      consumed.add(prefix+raw)
    }else if(raw||levels)warnings.push('Проверьте подкласс дополнительного класса «'+c.name+'».')
  }
  return consumed
}

function sheetDetails(h,d,detailed){
  const {r,b,prof}=d
  const description=key=>detailed&&book.get(key)?.brief
  const feat=name=>[name,description(featKey(name))].filter(Boolean)
  const traits=d.jobs.flatMap(j=>j.features.flatMap(([level,name,id])=>{
    const header=(d.jobs.length>1?j.c.name+' ':'')+level+' ур. · '+name
    if(!detailed)return [header]
    const entry=book.get(classFeatureKey(j.c,id))
    const value=j.row[name]
    return [header+(value?' · '+value:''),entry?.name===name&&entry.brief].filter(Boolean)
  }))
  if(d.pet){
    const {family,beast,bond,nearby}=d.pet
    traits.push(['Питомец охотника',family.name,beast.name,bond?'Чувство зверя':'Выживание',
      nearby?'В пределах 60 фт.':'Вне 60 фт.'].join(' · '))
  }
  for(const j of d.jobs)if(j.special.eye)traits.push('Третий глаз · '+j.special.eye)
  traits.push(...d.activeStyles.flatMap(feat))
  for(const j of d.jobs)for(const g of j.special.choices){
    if(!g.value)continue
    traits.push([g.value,g.origin?.value||g.cantrip?.value].filter(Boolean).join(' — '))
    const brief=description(g.article||'class/'+j.id+'/'+j.special.path+'@'+g.value)
    if(brief)traits.push(brief)
  }
  const feats=[...d.traitLabels.flatMap(feat),...h.rewards.map(r=>
    [r.name,...rewardDetails(r),...(r.spells||[]).map(s=>heroSpell(h,s.id).name)].join(' · '))]
  // Keep the selected lineage first for editors which drop the native copy.
  const allies=[r.options?.[h.line],r.details?.[h.line],detailed&&r.name+' · '+d.size,
    detailed&&d.dark&&'Тёмное зрение · '+d.dark+' футов',
    ...r.traits.map(t=>detailed&&r.id==='aasimar'&&t.startsWith('Исцеляющие руки')?
      'Исцеляющие руки — действием Магия коснитесь существа и восстановите ему '+d.pb+'к4 хитов. Один раз до Долгого отдыха.':t),
    b.description].filter(Boolean)
  // Starting gold belongs in coins. Do not reinterpret a player's custom inventory.
  const items=[h.gear===-1?d.pack:packContents(d.pack),packContents(d.bgPack),...d.personalItems]
  const lines={traits,feats,allies,equipment:[...items,h.extra].filter(Boolean),attacks:[]}
  if(!detailed)return lines
  for(const name of prof.mastery){
    const item=equipment.find(i=>i.group.endsWith('_weapon')&&i.name===name)
    const entry=item&&book.get('equipment/'+item.id)
    const effect=entry?.full?.split('Мастерство:')[1]?.trim()||entry?.fields['Мастерство']
    if(effect)lines.attacks.push('Мастерство '+name+': '+effect)
  }
  // One description per type of pack. The actual quantities stay in the inventory.
  const names=items.slice(h.gear===-1?1:0).flatMap(row=>row.split(/,\s*/))
  for(const pack of packs)if(names.includes(pack.name)){
    const contents=book.get('equipment/'+pack.id)?.fields['В наборе']
    if(contents)lines.equipment.push(pack.name+' (состав): '+contents)
  }
  return lines
}

const classItemLabel=g=>'Подкласс · '+g.source+' · '+g.name
export const toLss=input=>is14(input)?toLss14(input):exportSheet(input,12)
function exportSheet(input,version){
  // Use the same validation for local saves and the optional round-trip copy.
  // Export the persistent character sheet, keeping the temporary form in forge24.
  const h=readHero(input),d=calculate(h.beastForm||h.effects.potionGas?
    {...h,beastForm:null,effects:{...h.effects,potionGas:0}}:h)
  const detailed=version>=2
  const {c,r,b,prof}=d
  const charClass=d.jobs.length>1?d.jobs.map(j=>classLabel(j.c)+' '+j.levels).join(' / '):classLabel(c)
  const info=named({charClass,charSubclass:d.sub?.name||'',level:h.level,background:b.name,
    playerName:h.player,race:raceCatalog(h)===wowFolk?wowLabel(r.name):r.name,alignment:h.alignment,experience:h.experience||''})
  info.size=field((d.armorer?.baseSize||d.size)==='Маленький'?'small':'medium')
  const lines={
    prof:['Инструменты:','Языки:','Доспехи: '+d.armor,'Оружие: '+d.arms],
    ...sheetDetails(h,d,detailed),
    items:[],ideals:[],bonds:[],'notes-1':[],'notes-2':[],
    'notes-3':d.magic.sources.map(s=>s.label+' · '+abilities[s.stat]+' · Сл '+s.dc+' · атака '+(s.attack>=0?'+':'')+s.attack)
  }
  for(const [k,v] of Object.entries(bio))lines[k]=[h[v]]
  for(const block of h.blocks)if(/^[a-z0-9-]+$/i.test(block.key))lines[block.key]=[block.text]
  if(detailed)addClassRows(lines,h,d)
  // Keep the zero as well: some editors only retain the equipment text.
  if(version>=3)for(const g of d.classGear)if(!g.hidden)
    lines.equipment.push(classItemLabel(g)+(g.pool?' × '+g.count:''))
  if(version>=3)for(const name of d.crafted.items)lines.equipment.push('Создано · '+name)
  if(d.replicas)for(const {index,plan} of d.replicas.slots)if(plan)lines.traits.push(planPrefix(index)+plan.name)
  if(d.replicas?.slot)lines.traits.push('Вытягивание энергии · ячейка '+d.replicas.slot+'-го уровня')
  const stored=d.replicas?.storage
  if(stored?.spell)lines.items.push('Хранящий заклинания предмет · '+stored.spell.name+' · '+stored.name)
  const resources=[...d.resources]
  for(const m of d.magicGear.items){
    let label=m.label||m.entry.name
    // Reconstruct the original text to distinguish old rows from edits.
    const introduced=wornVersion(m.entry)
    const legacyName=version<7&&(m.loose||m.pools[0]?.supply)||version<8&&newSummonRow(m.entry)||version<introduced
    if(version>=4&&!legacyName){
      if(version>=5&&!m.copy&&(m.quantity||m.rule))label=stockLabel(m,h.magicItems.find(i=>i.key===m.id))
      else if(!m.copy&&(m.pools.length||version>=6&&m.powers.length||version>=8&&summoning(m.entry)||introduced))label=magicPrefix+label
      if(version>=8&&m.summonWait)label+=' · '+waitHeading+m.summonWait.join(' | ')
      if(version>=8&&m.broken&&canBreak(m.entry))label+=' · '+brokenLabel(m.entry)
      if(version>=10){
        const status=statusLabel(m)
        if(status)label+=' · '+status
      }
      if(version>=9)label+=wornLabel(m)
      if(version>=6&&m.powers.length)label+=powerLabel(m)
      if(version>=6&&m.runeType)label+=' · Тип руны — '+m.runeType
      for(const p of m.pools)if(p.max)resources.push({key:m.id+'-'+p.key,location:'items',name:chargeName(m,p),
        max:p.max,left:p.left,reset:'manual',recovery:p.when?p.when+' +'+p.restore:'Без автоматического восстановления'})
    }else if(!legacyName&&m.copy&&m.pools.length)label+=' · заряды '+m.pools[0].left
    lines.items.push(label+(m.equipped?' (надето)':''))
  }
  lines.prof=[proficiencyText(lines.prof.join('\n'),prof,true)]
  const coins={}
  for(const [key,value] of Object.entries(d.coins))coins[key]=field(value)
  const training={}
  for(const [key,slot] of Object.entries(trainingKeys))if(d.training[key])training[slot]=field(true)
  const shieldBonus=d.shield&&d.training.shield?2:0
  const active={...h,conditions:h.conditions.filter(k=>d.conditions.has(k)||k==='incapacitated'&&h.effects.willToSurvive),exhaustion:d.exhaustion}
  const hitDice=resources.filter(r=>r.hitDie).reduce((sum,r)=>sum+r.left,0)
  const {base=d,effects,bonuses}=version>=12?exportEffects(h,d):{}
  return {...buildSheet({h:active,d:{...base,resources},info,lines,makeMagic,coins,training,shieldBonus,hitDice,
    effects,effectBonuses:bonuses,currentHP:d.hp-h.damage,speed:base.speed+5*base.exhaustion,edition:'2024'}),forge24:h,forge24TextVersion:version}
}

const matches=[
  ['job','Класс','charClass',classes,wowJobs,'wowJob'],['race','Вид','race',species,wowFolk,'wowRace'],['bg','Предыстория','background',backgrounds]
]
// The mapping dialog appends WoW to the base list. Keep the same indices for automatic matches.
function catalogIndex(key,normal,extra,raw,id,wasExtra){
  const index=matchIndex(key,normal,raw,id)
  if(!extra)return index
  const tagged=/\(wow\)|\[wow\]/i.test(raw)
  if(!tagged&&!wasExtra&&index>=0)return index
  const name=norm(cleanLabel(raw))
  const wowIndex=extra.findIndex(x=>norm(x.name)===name)
  if(wowIndex>=0)return normal.length+wowIndex
  return tagged?-1:index
}
const subNames={lifedomain:'Домен жизни',champion:'Чемпион',thief:'Вор',collegeoflore:'Коллегия знаний',pathoftheberserker:'Путь берсерка',evoker:'Воплотитель',circleoftheland:'Круг земли',warrioroftheopenhand:'Воин открытой ладони',oathofdevotion:'Клятва преданности',hunter:'Охотник',draconicsorcery:'Драконье чародейство',fiendpatron:'Исчадие'}

// LSS v1 has no level field on feats. Only our complete ordered sequence
// (origin, grants, each level slot, each exact reference blurb) is evidence
// of that order. Never scan free text, rewards or a later matching line.
function readLevelFeats(h,sheet,totals){
  if(h.level<4)return
  const rows=getText(sheet,'feats').split('\n')
  const trial=structuredClone({...h,portrait:''})
  const initial=calculate(trial)
  const slots=initial.advances.filter(a=>!a.reward)
  if(!slots.length)return
  const asi='Увеличение характеристик'
  if(initial.traitLabels.filter(n=>n===asi).length!==slots.length)return
  const lines=name=>[name,book.get(featKey(name))?.brief].filter(Boolean).join('\n').split('\n')
  let index=0,slot=0,matched=false
  for(let name of initial.traitLabels){
    if(name===asi){
      const {level,options}=slots[slot++]
      const exact=options.filter(f=>f.name===rows[index])
      if(exact.length!==1)return
      name=exact[0].name
      trial.choices['feat'+level]=name
      if(name!==asi)matched=true
    }
    for(const text of lines(name))if(rows[index++]!==text)return
  }
  if(!matched)return
  // Validate prerequisites with the reconstructed *base* scores. Applying
  // a half-feat after inferScores would count its ability increase twice.
  inferScores(trial,totals,[])
  const current=calculate(trial)
  if(current.advances.some(a=>a.blocked.has(a.feat.name)||a.feat.name!==trial.choices['feat'+a.level]))return
  if(current.traitLabels.flatMap(lines).join('\n')!==rows.slice(0,index).join('\n'))return
  for(const a of current.advances)h.choices['feat'+a.level]=a.feat.name
}

function inferScores(h,totals,warnings){
  // LSS stores final scores. Work backwards through the background, ASIs and capstone.
  h.mode='manual'
  delete h.adjustments.scores
  const b=backgroundFor(h)
  const order=[...b.stats].sort((a,b)=>totals[b]-totals[a])
  if(!order.includes(h.plus2))h.plus2=order[0]
  if(!order.includes(h.plus1)||h.plus1===h.plus2)h.plus1=order.find(i=>i!==h.plus2)
  const base=totals.slice()
  const id=jobFor(h).id
  if(h.level===20&&!h.path.length&&['monk','barbarian'].includes(id))for(const i of id==='monk'?[1,4]:[0,2])base[i]-=4
  const {bonus,advances}=calculate({...h,scores:[2,2,2,2,2,2]})
  for(const a of advances){
    for(const x of a.changes){
      const chosen=x.available.includes(h.choices[x.key])?h.choices[x.key]:
        [...x.available].sort((i,j)=>(base[j]-bonus[j])-(base[i]-bonus[i]))[0]
      h.choices[x.key]=chosen
      base[chosen]--
    }
  }
  h.scores=base.map((n,i)=>clamp(n>20?n:n-bonus[i],1,30))
  const diff=calculate(h).scores.map((n,i)=>totals[i]-n)
  if(diff.some(Boolean)){
    h.adjustments.scores=diff
    warnings.push('Итоговые характеристики сохранены с поправками. Сверьте бонусы предыстории и черт.')
  }
}

const skillEntry=(sheet,skill)=>sheet.skills?.[skillKeys[skill]]??sheet.skills?.[skillKeys[skill].replaceAll(' ','-')]
const profTitles={toolList:'Инструменты',known:'Языки',mastery:'Оружейное мастерство'}
function proficiencyRow(refs,title){
  const index=refs.findIndex(t=>norm(t.split(':',1)[0])===norm(title))
  if(index<0)return
  const colon=refs[index].indexOf(':')
  if(colon>=0)return {index,count:1,values:splitList(refs[index].slice(colon+1))}
  // A spoiler heading occupies its own line. Never consume a neighbouring heading.
  const next=refs[index+1]
  if(next!=null&&!next.includes(':')&&!Object.values(profTitles).includes(next.trim()))
    return {index,count:2,values:splitList(next)}
}

// Keep free-form notes intact while showing and exporting the current selections.
export function proficiencyText(text,prof,append=false){
  const refs=text.split('\n')
  for(const [key,title] of Object.entries(profTitles)){
    const row=proficiencyRow(refs,title)
    const line=title+': '+(prof[key].join(', ')||'Нет')
    if(row)refs.splice(row.index,row.count,line)
    else if(append&&(key!=='mastery'||prof.mastery.length))refs.push(line)
  }
  return refs.join('\n')
}

const weaponNames=new Map(equipment.filter(e=>e.group.endsWith('_weapon')).map(e=>[norm(e.name),e.name]))
function masterySources(sheet){
  const refs=getText(sheet,'prof').split('\n').map(s=>s.trim())
  const names=proficiencyRow(refs,profTitles.mastery)?.values
  const headings=[]
  for(const line of getText(sheet,'attacks').split('\n')){
    const match=line.match(/^\s*(?:Оружейное\s+)?Мастерство\s+([^:]{1,100}):/i)
    const weapon=match&&weaponNames.get(norm(match[1]))
    if(weapon)headings.push(weapon)
  }
  return {listed:names&&unique(names.map(name=>weaponNames.get(norm(name))||name)),headings:unique(headings)}
}
function readMastery(h,sheet,old){
  const {listed,headings}=masterySources(sheet)
  const prev=old&&masterySources(old)
  const listChanged=listed&&JSON.stringify(listed)!==JSON.stringify(prev?.listed)
  const attacksChanged=headings.length&&JSON.stringify(headings)!==JSON.stringify(prev?.headings)
  if(!listChanged&&!attacksChanged)return
  const names=listChanged?listed:headings
  // Store legal selections in the builder. Keep an override only for a nonstandard list.
  delete h.adjustments.mastery
  const slots=calculate(h).prof.groups.filter(g=>g.key.startsWith('mastery'))
  const allowed=slots[0]?.options||[]
  const picks=names.filter(name=>allowed.includes(name))
  slots.forEach((g,i)=>{if(picks[i])h.choices[g.key]=picks[i]})
  if(picks.length!==names.length||picks.length!==slots.length)h.adjustments.mastery=names
}

function readLists(h,sheet,choices){
  const refs=getText(sheet,'prof').split('\n').map(s=>s.trim())
  for(const key of ['known','toolList']){
    const values=proficiencyRow(refs,profTitles[key])?.values
    if(values)h.adjustments[key]=unique(values.map(x=>key==='toolList'&&norm(x)==='каллиграфическиепринадлежности'?'Инструменты каллиграфа':x))
  }
  const langs=h.adjustments.known??list(choices?.languages?.languages).map(string)
  const {fixedLanguages,languageSources}=calculate({...h,choices:{...h.choices}}).prof
  const {common,extra}=languageChoices(langs,fixedLanguages)
  common.forEach((s,i)=>h.choices['lang'+i]=s)
  extra.slice(0,languageSources.length-2).forEach((s,i)=>h.choices['lang'+(i+2)]=s)
}

function readProf(h,sheet,{apply,layers},choices){
  if(Object.keys(sheet.skills||{}).length||list(sheet.bonuses).some(b=>b?.target?.startsWith?.('prof.skill.'))){
    const trained=[],expert=[]
    for(const skill of skills){
      const entry=skillEntry(sheet,skill)
      const rank=apply('prof.skill.'+skillKeys[skill],Number(entry?.isProf)||0)
      if(rank>=1)trained.push(skill)
      if(rank>=2)expert.push(skill)
    }
    // The order of the bonus rows is not the order of the builder's skill slots.
    // Use wizard choices only for skills still granted by the current sheet.
    for(const [key,id] of [['race',raceFor(h).id],['class',jobFor(h).id]]){
      const granted=list(sheet.bonuses).filter(b=>b?.source?.refId==='skill-pick-'+key&&!b.disabled&&typeof b.target==='string'&&b.target.startsWith('prof.skill.'))
      const picked=granted.length?granted.map(b=>b.target.slice('prof.skill.'.length)):list(choices?.['srd-2024:'+id]?.skills)
      picked.slice(0,skills.length).forEach((code,i)=>{
        const skill=trained.find(s=>skillKeys[s]===code)
        if(skill)h.choices[key+i]=skill
      })
    }
    const prof=calculate(h).prof
    const used=new Set(prof.fixed),specialized=new Set()
    // Fit legal choices first, so that editing a matching sheet still uses normal controls.
    for(const g of prof.groups){
      const expertise=/^(expert|academic)/.test(g.key)
      const desired=expertise?expert:trained
      const taken=expertise?specialized:used
      const next=desired.includes(g.value)&&!taken.has(g.value)?g.value:desired.find(v=>g.options.includes(v)&&!taken.has(v))
      if(next){h.choices[g.key]=next;taken.add(next)}
    }
    Object.assign(h.adjustments,{trained,expert})
  }
  if(sheet.saves&&Object.keys(sheet.saves).length)
    h.adjustments.saves=codes.flatMap((k,i)=>apply('prof.save.'+k,Number(sheet.saves[k]?.isProf)||0)?[i]:[])
  const natural=calculate({...h,choices:{...h.choices},adjustments:{}})
  if(sheet.prof||Object.values(trainingKeys).some(k=>layers.has('prof.'+k))){
    const training=Object.keys(trainingKeys).filter(key=>{
      const field=trainingKeys[key]
      const base=sheet.prof?val(sheet.prof[field])===true:natural.training[key]
      return apply('prof.'+field,Number(base))>0
    })
    if(training.length===Object.keys(trainingKeys).filter(k=>natural.training[k]).length&&training.every(k=>natural.training[k]))delete h.adjustments.training
    else h.adjustments.training=training
  }
  for(const [k,v] of Object.entries(h.adjustments)){
    if(!Array.isArray(v)||!(k in natural.prof||k==='saves'))continue
    const base=k==='saves'?natural.saveProfs:natural.prof[k]
    if(k==='toolList'&&natural.prof.duplicateTool)continue
    if(same(v,base))delete h.adjustments[k]
  }
}

function readSpells(h,file,sheet,prior,notes,warnings){
  const old=prior&&spellList(prior,JSON.parse(prior.data),null,byCard,byTitle)
  const {prepared,book,unknown,unmapped}=spellList(file,sheet,old,byCard,byTitle)
  if(!prior&&!h.wow&&[...prepared,...book].some(s=>s.wow))toggleWarcraft(h)
  h.unmappedCards=unmapped
  const unchanged=old&&same(unknown,old.unknown)&&same([...prepared],[...old.prepared])&&same([...book],[...old.book])
  // An unrelated notes edit can copy generated spell rows into a free-text
  // block even when the cards are unmodified. Keep just the player's text.
  if(unchanged&&!h.path.length)return
  const {sources,groups}=calculate(h).magic
  const selectablePool=g=>g.inBook&&g.key.endsWith('prepared')?groups.find(t=>t.book).pool:g.pool
  const assigned=new Map()
  if(h.path.length){
    const rows=getText(sheet,'notes-3').split('\n'),consumed=new Set()
    for(const src of sources)for(const g of src.groups){
      if(g.book)continue
      const label=spellLabel(src,g)
      const row=rows.findLast(s=>s.startsWith(label))
      if(!row)continue
      const pool=selectablePool(g)
      const spells=row.slice(label.length).split(' | ').map(name=>byTitle.get(norm(name)))
      if(spells.some(s=>!s))continue
      consumed.add(row)
      // These rows identify the source only. The edited cards decide what remains.
      assigned.set(g,unique(spells.filter(s=>prepared.has(s)&&pool.includes(s))).slice(0,g.max))
    }
    removeGeneratedRows(h,'notes-3',consumed)
    if(unchanged)return
    for(const picks of assigned.values())for(const s of picks)prepared.delete(s)
  }
  const fixed=new Set(sources.flatMap(preparedGifts))
  for(const spell of fixed)prepared.delete(spell)
  // Prefer the narrowest sources (lineage, origin feat) before the class list.
  const selectable=groups.filter(g=>!g.book).sort((a,b)=>a.pool.length-b.pool.length)
  for(const g of selectable){
    // Imported preparation also supplies spellbook entries from the external editor.
    const pool=selectablePool(g)
    const available=[...prepared].filter(s=>pool.includes(s))
    // One LSS card can represent both a fixed spell and an independent free use.
    const preferred=g.selected.filter(s=>s.custom||available.includes(s)||!assigned.has(g)&&fixed.has(s))
    const chosen=unique([...(assigned.get(g)||[]),...preferred,...available]).slice(0,g.max)
    h.picks[g.key]=chosen.map(s=>s.id)
    chosen.forEach(s=>prepared.delete(s))
  }
  const wizard=groups.find(g=>g.book)
  if(wizard){
    const extra=unique([...wizard.selected.filter(s=>s.custom),...[...book].filter(s=>wizard.pool.includes(s))])
    h.picks[wizard.key]=extra.filter(s=>s!==wizard.book.familiar).map(s=>s.id)
    extra.forEach(s=>book.delete(s))
  }
  const other=[...prepared,...book].map(s=>s.name).concat(unknown)
  if(other.length){
    const text='Другие заклинания LSS: '+unique(other).join(', ')
    if(!h.notes.split('\n').includes(text))notes.push(text)
    warnings.push('Часть заклинаний не удалось распределить. В заметках класса сохранены названия или идентификаторы: '+unique(other).slice(0,5).join(', '))
  }
}

function readCounters(h,sheet,old,{resolve}){
  const d=calculate(h)
  function setSpent(key,n,max){
    const amount=clamp(n,0,max)
    if(amount||Object.hasOwn(h.spent,key))h.spent[key]=amount
  }
  const hitDice=number(sheet.vitality?.['hp-dice-current'])
  const dice=d.resources.filter(r=>r.hitDie)
  for(const r of dice){
    const multi=number(sheet.vitality?.['hp-dice-multi']?.['d'+r.hitDie]?.current)
    const left=(d.jobs.length>1?multi:null)??(r.key==='hitDice'?hitDice:null)
    if(left!=null)setSpent(r.key,r.max-left,r.max)
  }
  for(const [key,values] of [['slot',d.magic.slots],['pact',d.magic.pact||[]]])values.forEach((max,i)=>{
    if(!max)return
    const pact=key==='pact'||d.c.id==='warlock'&&d.jobs.length===1,slots=pact?sheet.spellsPact:sheet.spells
    const index=pact&&!slots?.[slotKey(i)]?0:i
    if(!slots?.[slotKey(index)])return
    const before=pact?old?.spellsPact:old?.spells
    setSpent(key+i,slotUse(slots,before,index,max),max)
  })
  if(!sheet.resources||typeof sheet.resources!=='object')return
  const natural=d.resources.filter(r=>!r.key.startsWith('custom')&&!/^(slot|pact)\d+$/.test(r.key)&&r.key!=='hitDice')
  const charged=new Map(Object.entries(sheet.spellsInfo?.charges||{}).map(([id,ref])=>[ref,byCard.get(id)?.name]))
  const pools=new Map()
  for(const m of d.magicGear.items)for(const p of m.pools)pools.set(chargeName(m,p),{m,p})
  const counts=new Map()
  for(const r of Object.values(sheet.resources))if(r?.location==='items'&&!r.isDeleted){
    const name=string(r.name)
    counts.set(name,(counts.get(name)||0)+1)
  }
  h.resources=[]
  for(const [id,r] of Object.entries(sheet.resources)){
    if(!r||r.isDeleted)continue
    const name=string(r.name),max=resolve(r.maxExpr)??number(r.max)??number(r.resolvedMax)
    if(!name||!max||max<1)continue
    if(r.location==='items'&&counts.get(name)===1&&pools.has(name)){
      const {m,p}=pools.get(name)
      const item=m.copy?h.replicas.items.find(x=>x.copy===m.copy):h.magicItems.find(x=>x.key===m.id)
      const left=number(r.current)
      const limit=p.initial&&!p.max?chargePools(m.entry,{chargeLimit:max})[0].max:p.max
      if(item&&limit===max&&Number.isInteger(left)&&left>=0&&left<=max){
        if(p.initial)item.chargeLimit=max
        item[p.key]=left
        continue
      }
    }
    const canonical=charged.get(id)||(id==='resource:class:magical-cunning'?'Магическая искусность':name)
    const index=natural.findIndex(x=>norm(x.name)===norm(canonical)&&x.max===max)
    const existing=index>=0?natural.splice(index,1)[0]:null
    const key=existing?.key||'custom'+h.resources.length
    if(!existing){
      const short=r.isShortRest===true||r.icon==='short-rest'
      const manual=!short&&!r.isLongRest&&r.icon!=='long-rest'&&(r.location==='equipment'||r.isLongRest===false)
      h.resources.push({name,max,short,...(manual?{manual:true}:{})})
    }
    if(key==='soulTrinkets')h.trinkets=clamp(number(r.current)??h.trinkets,0,existing.max)
    // The LSS counter only knows whether the first use remains. A spent
    // use in native data may also contain Wish's delay or Overchannel's count.
    else if(['intervention','overchannel'].includes(existing?.action)&&h.spent[key]>max&&number(r.current)===0)continue
    else setSpent(key,max-(number(r.current)??max),existing?.max??max)
  }
}

// Only consume our own rows. An identically named purchase, a character's
// notes or a second copy in a starting pack must remain in the personal list.
function splitClassGear(text,gear,plainStock=false){
  const grants=new Map()
  if(!gear.length)return {personal:text,grants}
  const personal=text.split('\n').filter(line=>{
    const row=line.trim()
    const qty=row.match(/ [xх×] *(\d+)$/i)
    const name=qty?row.slice(0,qty.index).trim():row
    const item=gear.find(g=>classItemLabel(g)===name||plainStock&&g.pool&&norm(g.name)===norm(name))
    if(!item)return true
    const count=Number(qty?.[1]??1)
    grants.set(item.id,plainStock?(grants.get(item.id)||0)+count:count)
    return false
  }).join('\n').trim()
  return {personal,grants}
}

function importItems(h,sheet,old,version){
  let equipment=getText(sheet,'equipment')||plain(sheet.equipment)
  let previous=old&&getText(old,'equipment')
  if((!old||equipment!==previous)&&(!old||sheet.text?.equipment!=null||sheet.equipment!=null)){
    const d=calculate(h),{classGear:gear,crafted}=d
    // Only the explicit source marker distinguishes a temporary item from a purchase.
    const tinkers=!old&&tinkersPool(d)
    if(tinkers){
      const prefix='Создано · '+craftNames.tinkersMagic+' · '
      equipment=equipment.split('\n').filter(line=>{
        const name=line.slice(prefix.length)
        if(!line.startsWith(prefix)||!tinkersItems.includes(name)||h.crafted.tinkered.length>=100)return true
        h.crafted.tinkered.push(name)
        return false
      }).join('\n')
      if(h.crafted.tinkered.length)spend(h,tinkers,h.crafted.tinkered.length)
    }
    // With the original state, match only generated copies, once per bottle.
    if(old&&crafted.grants.length){
      const current=equipment.split('\n'),prior=previous.split('\n'),c=h.crafted
      for(const {kind,name,effect,item} of crafted.grants){
        const row='Создано · '+name,index=prior.lastIndexOf(row)
        if(index<0)continue
        prior.splice(index,1)
        const kept=current.lastIndexOf(row)
        if(kept>=0)current.splice(kept,1)
        else if(kind==='elixir')c.elixirs.splice(c.elixirs.indexOf(effect),1)
        else if(kind==='tinkersMagic')c.tinkered.splice(c.tinkered.indexOf(item),1)
        else if(kind==='pending')c.pending=0
        else if(kind==='atlas'||kind==='stone')c[kind].held=false
        else if(kind==='brew')delete c.brew
      }
      equipment=current.join('\n')
      previous=prior.join('\n')
    }
    const plainStock=!old&&version<3&&!equipment.includes('Подкласс · ')
    const {personal,grants}=splitClassGear(equipment,gear,plainStock)
    const before=old&&splitClassGear(previous,gear)
    const marked=version>=3||!plainStock&&grants.size>0
    const listed=!marked&&gear.length?personal.split(/[,;\n]| и /i).map(s=>
      norm(s.replace(/^\s*(?:[•*-]\s*)?\d+\s*[xх×]?/i,'').replace(/\s+[xх×]\s*\d+\s*$/i,''))):[]
    for(const g of gear){
      const count=grants.get(g.id)
      if(g.pool){
        // A surviving counter is read last and takes precedence over this text.
        if(count!=null&&count!==g.pool.left)spend(h,g.pool,g.pool.left-count)
      }else if(count>0)delete h.choices['stash_'+g.id]
      else if(marked?(!old||before.grants.has(g.id)):listed.includes(norm(g.name)))h.choices['stash_'+g.id]=1
    }
    // Removing only a grant is not an edit to the underlying purchases.
    if(!old||personal!==before.personal){
      h.gear=-1
      h.custom=personal
      h.cart=[]
      h.loot=[]
      h.extra=''
      h.noBgPack=true
      h.armor='auto'
      h.shield='auto'
    }
  }
  const shield=sheet.vitality?.shield
  if(!old||shield?.value!==old.vitality.shield.value&&shield?.mod!=null){
    if(val(shield)===true)h.shield='yes'
    else if(val(shield)===false)h.shield='no'
  }
  const gp=money(sheet)
  if(gp!==undefined){
    h.extraGold=Math.round((h.extraGold+gp-calculate(h).gold)*100)/100
    if(h.coins&&coinValue(h.coins)!==gp)h.coins=null
    const keys=Object.keys(coinRates)
    if(keys.some(k=>number(sheet.coins[k])!==undefined)){
      const coins=Object.fromEntries(keys.map(k=>[k,number(sheet.coins[k])||0]))
      const current=calculate(h).coins
      if(keys.some(k=>coins[k]!==current[k]))h.coins=coins
    }
  }
}

function readNumbers(h,sheet,old,math){
  const {resolve,apply,layers,vars}=math
  const v=sheet.vitality||{},adj=h.adjustments
  const naturalPB=2+Math.floor((h.level-1)/4)
  if(sheet.proficiencyCustom||!old||number(sheet.proficiency)!==old.proficiency){
    if(vars.prof!==naturalPB)adj.pb=vars.prof-naturalPB
    else delete adj.pb
  }
  const stat=string(sheet.spellsInfo?.base?.code)
  if(codes.includes(stat)&&(!old||stat!==old.spellsInfo.base.code)){
    delete adj.spellStat
    const src=calculate(h).magic.sources.find(s=>s.key==='job')
    if(src&&codes[src.stat]!==stat)adj.spellStat=stat
  }
  const reset=['skills','passive','saving','spellDC','spellAttack','slots']
  // Exports assign fresh ids. Compare numeric effects without these transient identifiers.
  const signature=s=>JSON.stringify([s.skills,s.saves,list(s.bonuses).map(b=>[b?.target,b?.expr,b?.value,b?.mode,b?.disabled,b?.priority]),
    s.spellsInfo,s.spells,s.spellsPact,s.effects,list(s.attunementsList).map(a=>a?.checked)])
  if(old&&signature(sheet)===signature(old))reset.length=0
  for(const key of reset)delete adj[key]
  const current=calculate(h)
  function diff(key,values){
    if(values.some(Boolean))adj[key]=values
  }
  if(reset.length){
    diff('skills',skills.map(k=>{
      const e=skillEntry(sheet,k),code=skillKeys[k],i=skillStat[k]
      const base=current.mods[i]+(current.prof.expert.includes(k)?2:current.prof.trained.includes(k)?1:0)*current.pb
      const target='skill.'+code
      const raw=resolve(e?.bonusExpr)??((layers.has(target)?base:current.skillBonus[k])+(number(e?.bonus)||0))
      const score=resolve(e?.customModifier)??apply(target,apply('stat.'+codes[i]+'.check',apply('check.all',raw)))
      return score-current.skillBonus[k]
    }))
    diff('passive',passiveSkills.map((k,i)=>{
      const base=10+current.skillBonus[k]+(adj.skills?.[skills.indexOf(k)]||0)
      // A condition such as Poisoned already modifies the local passive
      // value. Its LSS bonus must not become a second permanent penalty.
      const natural=current.passive[i]+(adj.skills?.[skills.indexOf(k)]||0)
      const target='passive.'+skillKeys[k]
      return (number(skillEntry(sheet,k)?.customPassive)??apply(target,layers.has(target)?base:natural))-natural
    }))
    diff('saving',codes.map((k,i)=>{
      const e=sheet.saves?.[k]
      const base=current.mods[i]+(current.saveProfs.includes(i)?current.pb:0)
      const raw=resolve(e?.bonusExpr)??((layers.has('save.'+k)||layers.has('save.all')?base:current.saves[i])+(number(e?.bonus)||0))
      const total=resolve(e?.customModifier)??apply('save.'+k,apply('save.all',raw))
      return total-current.saves[i]
    }))
    const src=current.magic.sources.find(s=>s.key==='job')
    if(src){
      for(const [key,field,base] of [['spellAttack','mod',src.attack],['spellDC','save',src.dc]]){
        const n=apply(key,resolve(sheet.spellsInfo?.[field]?.customModifier)??base)
        if(n!==base)adj[key]=n-base
      }
    }
    const pact=current.c.id==='warlock'&&current.jobs.length===1
    diff('slots',Array.from({length:9},(_,i)=>{
      const natural=current.magic.slots[i]||0
      if(pact&&!natural)return 0
      const n=number(pact?sheet.spellsPact?.[slotKey(i)]??sheet.spellsPact?.[slotKey(0)]:sheet.spells?.[slotKey(i)])
      const key=(pact?'pactSlot.':'spellSlot.')+(i+1)
      return apply(key,n??(layers.has(key)?0:natural))-natural
    }))
  }
  for(const [key,field] of Object.entries(combatFields)){
    const target=({hp:'hp.max',speed:'speed.walk'})[key]||key
    let n=resolve(v[field])
    if(n==null&&!layers.has(target))continue
    const explicit=n!=null
    // speed.walk bonuses, including a standalone "set", describe pre-exhaustion speed.
    n??=key==='speed'?current.speed+5*current.exhaustion:current[key]
    if(key==='hp')n+=number(v['hp-max-bonus'])||0
    if(key==='ac'&&explicit&&v.shield?.value)n+=apply('shield',resolve(v.shield.mod)??2)
    n=apply(target,n)
    if(key==='speed')n=Math.max(0,n-5*current.exhaustion)
    const delta=Math.round(n-current[key]+(adj[key]||0))
    if(delta)adj[key]=delta
    else delete adj[key]
  }
  const maxHp=calculate(h).hp
  h.damage=maxHp-(number(v['hp-current'])??(old?maxHp-h.damage:maxHp))
  h.temp=number(v['hp-temp'])??h.temp
}

function readAttacks(h,sheet,old,{apply,resolve}){
  const rows=list(sheet.weaponsList)
  if(old&&!rows.length&&!Array.isArray(sheet.weaponsList))return
  const prior=h.attacks
  const d=calculate(h)
  const seen=new Map()
  h.attacks=[]
  for(const w of rows){
    const name=string(w?.name)
    if(!name)continue
    const stat=codes.indexOf(string(w.ability).toLowerCase())
    const trained=!!val(w.isProf),perStat='stat.'+codes[stat]
    const base=(d.mods[stat]??0)+(trained?d.pb:0)
    const bonus=number(w.modBonus)??number(w.modCustom)
    const attack=apply('weapon.'+w.id+'.attack',apply(perStat+'.attack',apply('attack.all',
      bonus!=null?base+bonus:resolve(w.mod)??base)))
    const extra=apply('weapon.'+w.id+'.damage',apply(perStat+'.damage',apply('damage.weapon',0)))
    const damage=string(w.dmg)+(extra?(extra>0?'+':'')+extra:'')
    const type=string(w.dmgType),notes=string(w.notes)
    const ordinal=seen.get(name)||0
    seen.set(name,ordinal+1)
    const prev=old?.weaponsList.filter(a=>string(a.name)===name)[ordinal]
    const existing=d.attacks.filter(a=>a.name===name)[ordinal]
    // Keep an unchanged built-in weapon dynamic, even in a standalone LSS file.
    if(existing?.armorer&&existing.stat===stat&&existing.trained===trained&&existing.attack===attack&&
       existing.damage===damage&&existing.type===type&&existing.notes===notes)continue
    if(prev&&existing&&attack===existing.attack&&damage===string(prev.dmg)&&notes===string(prev.notes)&&
      string(prev.ability)===w.ability&&prev.isProf===trained&&norm(string(prev.dmgType)).startsWith(norm(type))){
      const custom=prior.filter(a=>a.name===name)[ordinal]
      if(custom)h.attacks.push(custom)
      continue
    }
    // LSS stores final weapon values. Retain the unmodified attack in the
    // hero, including after edits to notes or damage, so re-equipping is reversible.
    if(prev&&existing?.unarmed?.bonus){
      const n=existing.unarmed.bonus
      const baseDamage=weaponDamage(damage,-n)
      if(baseDamage!==null){
        h.choices.unarmedApply='apply'
        const keepType=existing.type===type
        if(!keepType)delete h.choices.unarmedType
        h.attacks.push({name,stat,trained,bonus:attack-base-n,damage:baseDamage,
          type:keepType?existing.unarmed.normal:type,notes})
        continue
      }
      delete h.choices.unarmedApply
    }
    if(prev&&existing?.weaponKey){
      const gear=existing.replicaCopy?h.replicas.items.find(m=>m.copy===existing.replicaCopy):h.magicItems.find(m=>m.key===existing.weaponKey)
      const baseDamage=weaponDamage(damage,-existing.weaponBonus)
      if(gear&&baseDamage!==null){
        gear.weaponTarget=existing.weaponTarget
        const baseType=type===existing.type?existing.baseWeaponType:type
        h.attacks.push({name,stat,trained,bonus:attack-base-existing.weaponBonus-(existing.singingBonus||0),damage:baseDamage,type:baseType,notes})
        continue
      }
      if(gear)gear.weaponTarget=''
    }
    // Editing a linked cantrip's text keeps its exported attack, which includes
    // gear. Older exports may still contain the original, unmodified attack.
    const included=prev&&existing?.gearAttack&&attack===existing.attack?existing.gearAttack:0
    h.attacks.push({name,stat,trained,bonus:attack-base-included,damage,type,notes})
  }
}

function readNotes(h,sheet,old,fields,notes,warnings){
  for(const [key,prop] of Object.entries(bio)){
    const text=getText(sheet,key)
    if(!old||text!==getText(old,key))h[prop]=text
  }
  if(!old){
    h.hook||=string(fields.characterHook)
    h.weakness||=string(fields.characterWeakness)
    h.reason||=string(fields.characterReason)
  }
  for(const [key,prop,prefix] of [['notes-1','hook',/^Фишка[:.\s]+/i],['notes-2','weakness',/^Слабость[:.\s]+/i],['ideals','reason',/^/]]){
    const text=getText(sheet,key).replace(prefix,'')
    if(text&&h[prop]&&h[prop]!==text)notes.push(text)
    else h[prop]||=text
  }
  const labels={traits:'Умения',allies:'Союзники и организации',feats:'Черты',items:'Сокровища и предметы',
    attacks:'Атаки и заклинания',weapons:'Оружие',bonds:'Привязанности',attunement:'Настройка',prof:'Владения и языки'}
  const used=new Set([...Object.keys(bio),'notes-1','notes-2','ideals','equipment','spellbook'])
  for(const [key,block] of Object.entries(sheet.text||{})){
    if(used.has(key)||key.startsWith('spells-level-'))continue
    const text=plain(block)
    if(old&&text===getText(old,key))continue
    if(/^notes-\d+$/.test(key)&&string(block?.customLabel)==='Заметки Кузницы'&&(!h.journal||old?.text[key]?.customLabel==='Заметки Кузницы')){
      h.journal=text
      continue
    }
    h.blocks=h.blocks.filter(b=>b.key!==key)
    const title=string(block?.customLabel)||labels[key]||key.replace(/^notes-/,'Заметки ')
    if(text)h.blocks.push({key,title,text})
  }
  if(Array.isArray(sheet.effects)){
    h.blocks=h.blocks.filter(b=>b.key!=='effects')
    const text=sheet.effects.filter(e=>string(e?.name)).map(e=>[string(e.name),e.disabled?'выключен':'активен',string(e.description)].filter(Boolean).join(' · ')).join('\n')
    if(text)h.blocks.push({key:'effects',title:'Эффекты LSS',text})
  }
  if(Array.isArray(sheet.attunementsList))h.attunements=sheet.attunementsList.filter(a=>string(a)||a?.checked).map(a=>({name:canonicalItemName(string(a)),checked:!!a.checked}))
  const custom=list(sheet.bonuses).filter(b=>b&&typeof b.target==='string'&&!old?.bonuses.some(x=>x.target===b.target&&x.label===b.label&&x.expr===b.expr))
  if(custom.length){
    const text=custom.map(b=>[string(b.label)||string(b.source?.label),b.target,string(b.mode),number(b.value)??string(b.expr),b.disabled?'выключен':''].join(' ')).join('\n')
    h.blocks.push({key:'modifiers',title:'Модификаторы LSS',text})
    warnings.push('Модификаторы LSS перенесены на момент импорта. Проверьте временные эффекты и особые условия.')
  }
}

export function fromLss(file,resolved={}){
  let sheet=decodeSheet(file)
  const {info}=sheet
  // sheetEdition controls layout in LSS. Only the rules edition and native
  // copy can identify the game. Keep unmarked legacy files on the old path.
  const edition=String(file.edition??sheet.edition??'').trim()
  if(edition&&!['2014','2024'].includes(edition))throw Error('Неизвестная редакция правил LSS. Поддерживаются 2014 и 2024.')
  const classic=is14(file.forge14)
  if(classic&&edition==='2024'||file.forge24&&(classic||edition==='2014'))
    throw Error('Редакция LSS не совпадает с копией Кузницы. Проверьте редакцию исходного листа.')
  if(edition==='2014'||classic)return fromLss14(file,sheet,resolved)
  const version=[2,3,4,5,6,7,8,9,10,11,12].includes(file.forge24TextVersion)?file.forge24TextVersion:1
  let h=createHero(),prior=null
  if(file.forge24){
    try{
      h=readHero(file.forge24)
      // Old generated headings and unexpanded packs are not user edits.
      prior=exportSheet(h,version)
    }catch{h=createHero()}
  }
  const effects=splitEffects(sheet)
  sheet=effects.sheet
  if(prior&&version>=12)pauseEffects(h)
  const savedForm=h.beastForm,savedGas=h.effects.potionGas
  delete h.effects.potionGas
  h.beastForm=null
  const previous=prior&&splitEffects(JSON.parse(prior.data))
  let old=previous?.sheet
  const fields=file.dndBratislavaBuilder?.fields??{}
  const warnings=[],notes=[],missing=[]
  const classText=string(info.charClass)
  const keepPath=old&&resolved.job===undefined&&(!classText||classText===string(old.info.charClass))
  const levels=resolved.job===undefined&&!keepPath&&classList(classText,careerJobs,name=>{
    const c=careerJobs[catalogIndex('job',classes,wowJobs,name)]
    return c&&jobKey(c)
  })
  let changedCatalog=false
  for(const [key,label,field,normal,extra,flag] of matches){
    const raw=string(info[field])||string(info[field]?.id)||string(fields[field])||string(old?.info[field])
    if(key==='bg'&&h.bg===-1&&raw===h.customBg.name&&resolved.bg===undefined)continue
    const kept=key==='job'&&old&&h.path.length&&raw===string(old.info.charClass)
    const wasExtra=key==='job'?jobCatalog(h)===extra:key==='race'&&raceCatalog(h)===extra
    const selected=resolved[key]??(kept?careerJobs.indexOf(jobFor(h)):levels&&key==='job'?careerJobs.findIndex(c=>jobKey(c)===levels[0]):
      catalogIndex(key,normal,extra,raw,string(info[field]?.id),wasExtra))
    if(!Number.isInteger(selected)||selected<0||selected>=normal.length+(extra?.length||0)){
      const items=extra?[...normal,...extra.map(x=>({name:wowLabel(x.name)}))]:normal
      missing.push({key,label,raw,items})
    }else{
      const useExtra=selected>=normal.length
      if(extra&&wasExtra!==useExtra){
        h[flag]=useExtra
        changedCatalog=true
      }
      h[key]=useExtra?selected-normal.length:selected
      if(resolved[key]!==undefined&&raw)notes.push(label+' в LSS: '+raw)
    }
  }
  if(missing.length)return {missing}
  if(changedCatalog&&!h.wow&&(h.wowJob||h.wowRace))toggleWarcraft(h)
  if(!prior)h.portraitStyle=originalPortraitStyle(raceFor(h).art??h.race)
  if(old&&(changedCatalog||h.job!==file.forge24.job||h.bg!==file.forge24.bg||h.race!==file.forge24.race)){
    const {job,race,bg,customBg,rewards,portrait,portraitStyle,portraitHidden,wow,wowJob,wowRace,path}=h
    h={...createHero(),job,race,bg,customBg,rewards,portrait,portraitStyle,portraitHidden,wow,wowJob,wowRace,path:keepPath?path:[]}
    old=prior=null
  }
  h.name=string(sheet.name)||string(info.charName)||string(info.name)||string(file.name)||string(fields.characterName)||string(old?.name)
  h.level=sheetLevel(sheet,file)
  if(levels){
    if(info.level==null||val(info.level)==='')h.level=levels.length
    if(h.level!==levels.length)throw Error('Сумма уровней классов расходится с общим уровнем в файле LSS. Проверьте поля класса и уровня.')
  }else if(!keepPath)h.path=[]
  const classRows=levels||h.path.length?readClassRows(h,sheet,levels,warnings):new Set()
  if(levels&&!old&&!h.wow&&progression(h).jobs.some(j=>j.c.path))toggleWarcraft(h)
  if(info.level==null||val(info.level)==='')warnings.push('Нет отдельного поля уровня LSS. Проверьте уровень перед добавлением.')
  if(!h.name)warnings.push('В файле нет имени персонажа. Его можно задать в разделе «Личность».')
  h.player=string(info.playerName)
  h.experience=number(info.experience)??0
  for(const k of Object.keys(physical))h[k]=string(sheet.subInfo?.[k])
  h.inspiration=val(sheet.inspiration)===true
  if(!old||number(sheet.exhaustion)!==number(old.exhaustion))h.exhaustion=clamp(number(sheet.exhaustion),0,6)
  for(const k of ['deathFails','deathSuccesses'])h[k]=clamp(number(sheet.vitality?.[k]),0,3)
  if(!old||JSON.stringify(sheet.conditions)!==JSON.stringify(old.conditions))h.conditions=list(sheet.conditions).map(string).filter(Boolean)
  for(const type of ['webp','jpeg']){
    const src=string(sheet.avatar?.[type])
    if(src&&src.length<399970&&/^(?:data:image\/(?:jpeg|webp);base64,)?[A-Za-z0-9+/=]+$/.test(src)){
      h.portrait=src.startsWith('data:')?src:'data:image/'+type+';base64,'+src
      h.portraitHidden=false
      break
    }
  }
  if(!h.portrait&&['webp','jpeg'].some(k=>/^https?:\/\//i.test(string(sheet.avatar?.[k]))))
    warnings.push('В файле есть только ссылка на портрет. Чтобы добавить его для игры без сети, выберите изображение на устройстве.')
  h.alignment=string(info.alignment)
  if(!old||string(info.size)!==string(old.info.size))h.size=string(info.size)==='small'?'Маленький':'Средний'
  const sub=string(info.charSubclass)||string(info.charSubclass?.id)
  const subkeys=[sub,string(info.charSubclass?.id)].filter(Boolean).map(s=>norm(s.split(':').pop().replace(new RegExp('^'+jobFor(h).id+'-','i'),'')))
  const subIndex=jobFor(h).sub.findIndex(x=>subkeys.some(k=>norm(x.name)===k||x.name===subNames[k]))
  if(subIndex<0&&(sub||progression(h).jobs[0].levels>=3)){
    h.subclass=0
    warnings.push('Проверьте подкласс. Включён первый вариант выбранного класса.')
    if(sub)notes.push('Подкласс LSS: '+sub)
  }
  if(subIndex>=0)h.subclass=subIndex
  const chosenJobs=progression(h).jobs
  const knight=chosenJobs.find(j=>j.c.deathKnight)
  if(knight){
    const rune=getText(sheet,'traits').split('\n').find(line=>deathKnightRunes.includes(line.trim()))
    if(rune){
      h.choices[knight===chosenJobs[0]?'classRune':'paladin_classRune']=rune.trim()
      classRows.add(rune)
    }
  }
  const seer=chosenJobs.find(j=>j.sub?.name==='Прорицатель'&&j.levels>=10)
  if(seer){
    const rows=getText(sheet,'traits').split('\n')
    const eye=thirdEyeModes.find(mode=>rows.includes('Третий глаз · '+mode))
    if(eye){
      h.choices.thirdEye=eye
      h.spent[jobFor(h)===seer.c?'thirdEye':'wizard_thirdEye']=1
      classRows.add('Третий глаз · '+eye)
    }
  }
  if(chosenJobs.some(j=>j.c.hunter&&j.sub?.name==='Повелитель зверей')){
    const petLine=s=>getText(s,'traits').split('\n').find(row=>row.startsWith('Питомец охотника · '))
    const line=petLine(sheet)
    if(line&&(!old||line!==petLine(old))){
      const [,name,block,spec,range]=line.split(' · ')
      const family=hunterFamilies.find(f=>f.name===name)
      const form=family?.forms.find(key=>beasts[key].name===block)
      if(form&&['Чувство зверя','Выживание'].includes(spec)){
        Object.assign(h.choices,{classPet:name,classPetForm:form,classHunter:spec,classPetRange:range==='Вне 60 фт.'?'far':'near'})
      }else warnings.push('Проверьте семейство и специализацию питомца охотника.')
    }
  }
  const r=raceFor(h)
  const lineage=string(info.subrace)||string(fields.subrace)||getText(sheet,'allies').split('\n')[0]||string(info.race)
  // Prefer a complete name before looking inside longer LSS descriptions (Гном / Механогном).
  const exact=r.options?.findIndex(x=>norm(x)===norm(lineage))
  const index=exact>=0?exact:r.options?.findIndex(x=>norm(lineage).includes(norm(x.split(' · ')[0])))
  if(index>=0)h.line=index
  else if(!prior&&r.id==='elf'&&/\(л\)/i.test(string(info.race)))h.line=1
  else if(!prior&&r.options)warnings.push('В листе не найден вариант происхождения. Проверьте раздел «Вид».')
  if(string(info.subrace)&&!(index>=0))notes.push('Происхождение LSS: '+string(info.subrace))
  if(string(sheet.living))notes.push('Образ жизни: '+string(sheet.living))
  for(const res of Object.values(sheet.resources||{})){
    if(!res||res.isDeleted||!string(res.name))continue
    if(string(res.notes)&&res.notes!=='+1 за Короткий отдых'&&!(res.name==='Сувениры усопших'&&res.notes==='Долгий отдых · до 2'))
      notes.push(string(res.name)+' — '+string(res.notes))
  }
  for(const [key,ref] of Object.entries(sheet.spellsInfo?.charges||{})){
    const res=sheet.resources?.[ref]
    if(res&&!res.isDeleted&&string(res.name))notes.push((byCard.get(key)?.name||key)+' — ресурс «'+string(res.name)+'»')
  }
  for(const [key,code] of Object.entries(sheet.spellsInfo?.abilities||{})){
    if(codes.includes(code))notes.push((byCard.get(key)?.name||key)+' — '+abilities[codes.indexOf(code)])
  }
  // Load explicit lists before the first calculation can seed automatic choices.
  const profChanged=!old||getText(sheet,'prof')!==getText(old,'prof')
  if(profChanged)readLists(h,sheet,file.wizard?.choices)
  if(!prior){
    // The human origin precedes any extra feats from invocations in exported sheets.
    if(r.id==='human'){
      const lines=getText(sheet,'feats').split('\n').map(s=>s.trim())
      const background=lines.indexOf(backgroundFor(h).feat)
      if(background>=0)lines.splice(background,1)
      for(const line of lines){
        const origin=origins.find(o=>line.startsWith(o))
        if(origin){h.origin=origin;break}
      }
    }
    const {combatStyles:available,extraStyles,jobs}=calculate(h)
    const traits=getText(sheet,'traits').split('\n').map(s=>s.trim())
    const mods=jobs.find(j=>j.sub?.name==='Реаниматор')?.special.choices
    if(mods?.length){
      const names=unique(traits.filter(name=>mods[0].options.includes(name)))
      for(const [i,name] of names.slice(0,mods.length).entries())h.choices[mods[i].key]=name
    }
    for(const job of jobs)for(const choice of job.special.choices){
      if(!choice.quick)continue
      const selected=traits.find(line=>choice.options.includes(line))
      if(!selected)continue
      h.choices[choice.key]=selected
      classRows.add(selected)
    }
    // Styles appear in the same order as their classes. Later lists exclude
    // styles already selected, so refresh them after restoring each choice.
    const stylePicks=traits.filter(s=>available.includes(s)||jobs.some(j=>j.styles?.includes(s)))
    if(available.includes(stylePicks[0]))h.style=stylePicks.shift()
    if(extraStyles.length&&available.includes(stylePicks[0]))h.choices.extraStyle=stylePicks.shift()
    for(const j of jobs.slice(1)){
      if(!j.styles||!stylePicks.length)continue
      const current=calculate(h).jobs.find(job=>job.id===j.id)
      if(current.styles.includes(stylePicks[0]))h.choices['style_'+j.id]=stylePicks.shift()
    }
    const archer=jobs.find(j=>j.special.path==='arcane-shots')
    if(archer){
      const slots=archer.special.choices
      const selected=unique(traits.filter(line=>slots[0].options.includes(line)))
      for(const [i,name] of selected.slice(0,slots.length).entries()){
        h.choices[slots[i].key]=name
        classRows.add(name)
      }
    }
    const warlock=jobs.find(j=>j.id==='warlock')
    if(warlock){
      const names=new Map(specialOptions.warlock.map(([name])=>[norm(name),name]))
      names.set('маскатысячилиц','Маска многих лиц')
      const invocations=warlock.special.choices.filter(g=>!g.article)
      const selected=new Set()
      let i=0
      for(const line of traits){
        const [title,detail]=line.split(' — ')
        const name=names.get(norm(title))
        if(!name||!repeatableInvocations.has(name)&&selected.has(name))continue
        const slot=invocations[i++]
        if(!slot)break
        selected.add(name)
        h.choices[slot.key]=name
        if(name===ancientLessons&&origins.includes(detail))h.choices[slot.key+'Origin']=detail
        else if(detail&&repeatableInvocations.has(name)&&spells.some(s=>!s.level&&s.name===detail))h.choices[slot.key+'Cantrip']=detail
      }
    }
    if(fields.backgroundBonusMode==='triple')h.scheme='triple'
    for(const n of [1,2]){
      const key='backgroundPlus'+n,code=string(fields[key])
      h['plus'+n]=Math.max(codes.indexOf(code),abilities.indexOf(code))
    }
    if(h.level>=4)warnings.push('Базовые характеристики восстановлены из итоговых. Сверьте черты по уровням.')
  }
  const math=sheetNumbers(sheet,h.level,warnings)
  const scores=math.totals
  if(!prior)readLevelFeats(h,sheet,scores)
  if(!prior||calculate(h).scores.some((x,i)=>x!==scores[i]))inferScores(h,scores,warnings)
  readNotes(h,sheet,old,fields,notes,warnings)
  readMagicRows(h,sheet,old,version)
  readReplicaRows(h,sheet,old)
  removeGeneratedRows(h,'traits',classRows)
  if(profChanged||JSON.stringify([sheet.skills,sheet.saves,sheet.prof])!==JSON.stringify([old.skills,old.saves,old.prof])||list(sheet.bonuses).some(b=>b?.target?.startsWith?.('prof.')))
    readProf(h,sheet,math,file.wizard?.choices)
  readMastery(h,sheet,old)
  importItems(h,sheet,old,version)
  const fieldHits=readArcaneSuit(h,sheet,old)
  readNumbers(h,sheet,old,math)
  if(fieldHits&&fieldHits===h.temp)h.choices.armorField=fieldHits
  readAttacks(h,sheet,old,math)
  readSpells(h,file,sheet,prior,notes,warnings)
  readCounters(h,sheet,old,math)
  restoreEffects(h,effects,old&&previous,warnings)
  if(Object.keys(h.adjustments).length)warnings.push('Отличия от авторасчёта сохранены в поправках LSS. Их можно сбросить на листе.')
  if(!prior)warnings.push('Перенесены данные листа. Проверьте классовые выборы и способности из дополнений.')
  h.notes=unique([h.notes,...notes].filter(Boolean)).join('\n\n')
  if(Object.entries(h).some(([k,v])=>k!=='portrait'&&typeof v==='string'&&v.length>6000)||h.resources.length>50||
    h.blocks.length>80||h.blocks.some(b=>b.text.length>30000)||h.attacks.length>200||h.attunements.length>30||h.conditions.length>40||
    h.attacks.some(a=>a.name.length>250||a.damage.length>250||a.notes.length>6000))
    warnings.push('Объём текста или ресурсов превышает лимит Кузницы. Часть данных будет обрезана. Сохраните исходный файл.')
  h.beastForm=savedForm
  if(savedGas)h.effects.potionGas=savedGas
  return {hero:readHero(h),warnings:unique(warnings),missing:[]}
}

export function readNative(file){
  if(isCP(file))return readCP(file)
  if(is14(file))return read14(file)
  if(isRed(file))return readRed(file)
  if(isPF(file))return readPF(file)
  if(file?.system&&file.system!=='dnd5e24')throw Error('Неизвестная игровая система.')
  return readHero(file)
}

export function importFile(raw,resolved){
  const file=JSON.parse(raw.replace(/^\uFEFF/,''))
  if(isCP(file)||is14(file)||isRed(file)||isPF(file)||file?.version===1&&file.job!==undefined)return {hero:readNative(file),native:true}
  return legacyRed(file,resolved?.legacyIndex)??fromLss(file,resolved)
}
