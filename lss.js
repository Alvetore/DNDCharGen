import {classes, backgrounds, equipment, spells, specialOptions} from './catalog.js'
import {species,originalPortraitStyle} from './species.js'
import {jobFor,raceFor,jobCatalog,raceCatalog,progression,toggleWarcraft,wowJobs,wowFolk,wowSpells} from './dnd-career.js'
import {heroSpell} from './dnd-spells.js'
import {abilities, calculate, clamp, createHero, readHero, skillStat, skillLabel, skills, origins, codes, coinRates, physical, passiveSkills, packContents, trainingKeys, isDead, ancientLessons, repeatableInvocations} from './rules.js'
import {cards} from './lss-cards.js'
import {backgroundFor,rewardDetails,languageChoices} from './rules.js'
import {book,featKey} from './book.js'
import {isPF,readPF} from './pf2.js'
import {isRed,readRed} from './red.js'
import {legacyRed} from './red-legacy.js'

const skillKeys={
  'Атлетика':'athletics','Акробатика':'acrobatics','Ловкость рук':'sleight of hand','Скрытность':'stealth',
  'История':'history','Природа':'nature','Расследование':'investigation','Религия':'religion','Тайная магия':'arcana',
  'Восприятие':'perception','Выживание':'survival','Медицина':'medicine','Обращение с животными':'animal handling',
  'Проницательность':'insight','Выступление':'performance','Запугивание':'intimidation','Обман':'deception','Убеждение':'persuasion'
}
const unique=values=>[...new Set(values)]
const field=value=>({value})
const named=fields=>Object.fromEntries(Object.entries(fields).map(([name,value])=>[name,{name,value}]))
const uid=prefix=>prefix+'-'+crypto.randomUUID()
const norm=s=>String(s??'').toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]/g,'')
const byCard=new Map(spells.filter(s=>cards[s.id]).map(s=>[cards[s.id],s]))
// External editors may discard forge24. Preserve the catalogue even for identical names.
const wowLabel=name=>name+' (WoW)'
const byTitle=new Map(spells.flatMap(s=>[[norm(s.en),s],[norm(s.name),s]]))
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
const bio={personality:'hook',flaws:'weakness',quests:'reason',background:'past',appearance:'appearance',features:'notes'}
const slotKey=i=>'slots-'+(i+1)
const checkKey=(i,j)=>'level-'+(i+1)+'-slot-'+j

function makeText(name,lines){
  const content=lines.flatMap(line=>String(line).split(/\r?\n/)).map(text=>text?
    {type:'paragraph',content:[{type:'text',text}]}:{type:'paragraph'})
  if(!content.length)content.push({type:'paragraph'})
  return {value:{id:uid('hover-toolbar-'+name),data:{type:'doc',content}},size:9}
}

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
    for(const g of src.fixed)add(g.spell)
    for(const g of src.groups)for(const s of g.selected)add(s,!!g.book)
  }
  for(const [key,names] of fallback) text[key]=makeText(key,[...names])
  const standard={},pact={}
  for(const [key,values] of [['slot',d.magic.slots],['pact',d.magic.pact||[]]])values.forEach((value,i)=>{
    if(!value)return
    const warlock=key==='pact'||d.c.id==='warlock'&&d.jobs.length===1, slots=warlock?pact:standard, level=warlock?0:i
    const filled=clamp(h.spent[key+i],0,value)
    slots[slotKey(level)]={value,filled}
    for(let n=0;n<value;n++)slots[checkKey(level,n)]={isChecked:n<filled}
  })
  const primary=d.magic.sources[0]
  const lists=unique(d.magic.sources.flatMap(src=>{
    if(src.lists)return src.lists
    const cls=classes.find(c=>src.label.endsWith('· '+c.name))
    return cls?[cls.id]:[]
  }))
  const spellsInfo={
    base:{name:'base',value:primary?abilities[primary.stat]:'',code:codes[primary?.stat??3]},
    ...named({save:primary?primary.dc:'',mod:primary?.attack??''}),available:{classes:lists}
  }
  return {standard,pact,spellsInfo,cards:{mode:'cards',edition:'2024',prepared:[...prepared],book:[...book],granted:[],slotless:[]}}
}

function makeResources(d,text){
  const resources={},nodes=[]
  for(const r of d.resources){
    if(r.key==='hitDice'||/^(slot|pact)\d+$/.test(r.key))continue
    const id=uid('resource'),location='traits'
    const short=r.reset==='short'
    resources[id]={id,name:r.name,current:r.left,resolvedMax:r.max,maxExpr:String(r.max),location,
      notes:r.reset==='one'?'+1 за Короткий отдых':'',notesVisibility:false,
      ...(r.reset==='manual'?{isShortRest:false,isLongRest:false}:short?{isShortRest:true,icon:'short-rest'}:{isLongRest:true,icon:'long-rest'})}
    nodes.push({type:'resource',attrs:{id,textName:location}})
  }
  text.traits.value.data.content.unshift(...nodes)
  return resources
}

function exportAttacks(d){
  return d.attacks.map(a=>({
    id:uid('weapon'),name:field(a.name),mod:field((a.attack>=0?'+':'')+a.attack),dmg:field(a.damage),
    ability:codes[a.stat]||'none',isProf:a.trained,dmgType:field(a.type),notes:field(a.notes),
    ...(a.bonus?{modBonus:field(a.bonus)}:{})
  }))
}

const packs=equipment.filter(item=>item.group==='item_pack')
function sheetDetails(h,d,detailed){
  const {r,b,prof}=d
  const description=key=>detailed&&book.get(key)?.brief
  const feat=name=>[name,description(featKey(name))].filter(Boolean)
  const traits=d.jobs.flatMap(j=>j.features.flatMap(([level,name,id])=>{
    const header=(d.jobs.length>1?j.c.name+' ':'')+level+' ур. · '+name
    if(!detailed)return [header]
    const entry=book.get('class/'+j.id+'#'+id)
    const value=j.row[name]
    return [header+(value?' · '+value:''),entry?.name===name&&entry.brief].filter(Boolean)
  }))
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
  const items=[h.gear===-1?d.pack:packContents(d.pack),packContents(d.bgPack),...h.cart.map(i=>equipment[i].name)]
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

export const toLss=input=>exportSheet(input,true)
function exportSheet(input,detailed){
  // Use the same validation for local saves and the optional round-trip copy.
  const h=readHero(input),d=calculate(h)
  const {c,r,b,prof}=d
  const charClass=d.jobs.length>1?d.jobs.map(j=>j.c.name+' '+j.levels).join(' / '):c.path?wowLabel(c.name):c.name
  const info=named({charClass,charSubclass:d.sub?.name||'',level:h.level,background:b.name,
    playerName:h.player,race:raceCatalog(h)===wowFolk?wowLabel(r.name):r.name,alignment:h.alignment,experience:h.experience||''})
  info.size=field(d.size==='Маленький'?'small':'medium')
  const stats={},saves={},skillData={},bonuses=[]
  function modifier(label,target,value){
    if(value)bonuses.push({id:uid('bonus'),label,target,expr:String(value),source:{kind:'user'},mode:'add',priority:20,kind:'modifier'})
  }
  codes.forEach((name,i)=>{
    stats[name]={name,score:d.scores[i]}
    saves[name]={name,isProf:d.saveProfs.includes(i)}
    modifier('Аура защиты','save.'+name,d.auraBonus)
    modifier('Спасбросок','save.'+name,d.saves[i]-d.mods[i]-(saves[name].isProf?d.pb:0)-d.auraBonus)
  })
  for(const skill of skills){
    const name=skillKeys[skill]
    const isProf=prof.expert.includes(skill)?2:prof.trained.includes(skill)?1:0
    skillData[name]={name,baseStat:codes[skillStat[skill]],...(isProf?{isProf}:{})}
    modifier('Умения класса · '+skillLabel(skill),'skill.'+name,d.skillBonus[skill]-d.mods[skillStat[skill]]-isProf*d.pb)
  }
  passiveSkills.forEach((s,i)=>modifier('Пассивная проверка','passive.'+skillKeys[s],d.passive[i]-10-d.skillBonus[s]))
  const lines={
    prof:['Инструменты:','Языки:','Доспехи: '+d.armor,'Оружие: '+d.arms],
    ...sheetDetails(h,d,detailed),
    items:[],ideals:[],bonds:[],'notes-1':[],'notes-2':[],
    'notes-3':d.magic.sources.map(s=>s.label+' · '+abilities[s.stat]+' · Сл '+s.dc+' · атака '+(s.attack>=0?'+':'')+s.attack)
  }
  for(const [k,v] of Object.entries(bio))lines[k]=[h[v]]
  for(const block of h.blocks)if(/^[a-z0-9-]+$/i.test(block.key))lines[block.key]=[block.text]
  lines.items.push(...d.magicGear.items.map(m=>m.entry.name+(m.equipped?' (надето)':'')))
  lines.prof=[proficiencyText(lines.prof.join('\n'),prof,true)]
  const text=Object.fromEntries(Object.entries(lines).map(([key,values])=>[key,makeText(key,values)]))
  if(h.journal){
    let n=4
    while(text['notes-'+n])n++
    text['notes-'+n]={...makeText('notes-'+n,[h.journal]),customLabel:'Заметки Кузницы'}
  }
  const magic=makeMagic(h,d,text)
  const coins={total:field(d.gold)}
  for(const [key,value] of Object.entries(d.coins))coins[key]=field(value)
  const training={}
  for(const [key,slot] of Object.entries(trainingKeys))if(d.training[key])training[slot]=field(true)
  const shieldBonus=d.shield&&d.training.shield?2:0
  const inner={
    jsonType:'character',template:'default',name:field(h.name),info,
    subInfo:named(Object.fromEntries(Object.keys(physical).map(k=>[k,h[k]]))),
    stats,saves,skills:skillData,proficiency:d.pb,prof:training,
    vitality:{'hp-max':field(d.hp),'hp-current':field(d.hp-h.damage),'hp-temp':field(h.temp),
      'hp-dice-current':field(d.resources.find(r=>r.key==='hitDice').left),'hp-dice-multi':{},
      'hp-max-con-bonus':field(0),'hit-die':field('d'+c.die),speed:field(String(d.speed+5*h.exhaustion)),
      ac:field(d.ac-shieldBonus),initiative:field(d.initiative),shield:{value:d.shield,mod:String(shieldBonus)},darkvision:field(d.dark),
      isDying:h.damage===d.hp&&!isDead(h,d)&&h.deathSuccesses<3,deathFails:h.deathFails,deathSuccesses:h.deathSuccesses},
    text,coins,resources:makeResources(d,text),spellsInfo:magic.spellsInfo,spells:magic.standard,spellsPact:magic.pact,
    ...(d.magic.sources.some(s=>s.key==='job')?{casterClass:field(c.name)}:{}),
    bonuses,bonusesSkills:{},bonusesStats:{},weapons:{},weaponsList:exportAttacks(d),
    attunementsList:h.attunements.map(a=>({id:uid('attunement'),checked:a.checked,value:a.name})),
    conditions:h.conditions,exhaustion:h.exhaustion,wizardStep:'initial',
    isDefault:true,inspiration:h.inspiration,createdAt:new Date().toISOString()
  }
  const disabledBlocks={_id:crypto.randomUUID().replaceAll('-','').slice(0,24)}
  for(const side of ['left','right'])for(const section of ['info','subinfo','notes'])disabledBlocks[section+'-'+side]=[]
  return {jsonType:'character',version:'2',edition:'2024',sheetEdition:'2024',tags:[],rooms:[],disabledBlocks,
    linkAccess:'none',spells:magic.cards,data:JSON.stringify(inner),lastWriterSessionId:uid('sheet'),forge24:h,forge24TextVersion:2}
}

// Both ProseMirror documents and the older HTML fields are read as plain text.
// Imported strings are never mounted as HTML or used as remote image URLs.
function plain(block,resources){
  const data=block?.value?.data??block?.value??block
  if(typeof data==='string'){
    const entities={amp:'&',lt:'<',gt:'>',nbsp:' ',quot:'"',apos:"'",'#39':"'"}
    return data.replace(/<(?:br\b[^>]*|\/(?:p|li|div|h\d))>/gi,'\n').replace(/<[^>]*>/g,'')
      .replace(/&(amp|lt|gt|nbsp|quot|apos|#39);/g,(_,name)=>entities[name]).trim()
  }
  function visit(node,depth){
    if(depth>32||!node||node.attrs?.removed===true)return ''
    if(typeof node.text==='string')return node.text
    if(node.type==='hardBreak')return '\n'
    if(node.type==='resource'){
      const id=node.attrs?.id
      const resource=resources&&typeof id==='string'&&Object.hasOwn(resources,id)&&resources[id]
      return resource&&!resource.isDeleted&&string(resource.name)?string(resource.name)+'\n':''
    }
    const parts=Array.isArray(node.content)?node.content.map(n=>visit(n,depth+1)):[]
    if(node.type==='formula'||node.type==='roller')return string(node.attrs?.formula)||string(node.attrs?.value)||parts.join('')
    return parts.join('')+(['paragraph','heading','tableRow','spoilerSummary'].includes(node.type)||!node.type&&depth===1?'\n':'')
  }
  return visit(data,0).trim()
}
const val=o=>o?.value??o
const string=o=>typeof val(o)==='string'?val(o).trim():''
function number(o){
  const raw=val(o)
  if(typeof raw==='number'&&Number.isFinite(raw))return raw
  const m=string(raw).replace('−','-').match(/^([+-]?\d+(?:[.,]\d+)?)\s*(?:фт\.?|фут(?:ов|а)?|ур\.?|уровень)?$/i)
  return m?Number(m[1].replace(',','.')):undefined
}
// Only parse a bounded arithmetic grammar. Never execute expressions from a file.
function formula(value,vars){
  if(number(value)!=null)return number(value)
  const src=string(value).toLowerCase().replaceAll('−','-').replace(/\s/g,'')
  if(!src||src.length>200)return
  const tokens=src.match(/\[[a-z]+\]|\d+\.?\d*|[a-z]+|[-+*/(),]/g)
  if(!tokens||tokens.join('')!==src)return
  let pos=0
  function atom(){
    const t=tokens[pos++]
    if(t==='-'||t==='+')return (t==='-'?-1:1)*atom()
    if(t?.startsWith('['))return vars[t.slice(1,-1)]??NaN
    if(t==='('){
      const n=sum()
      return tokens[pos++]===')'?n:NaN
    }
    if(['floor','ceil','round','min','max','abs'].includes(t)&&tokens[pos++]==='('){
      const args=[sum()]
      while(tokens[pos]===','){pos++;args.push(sum())}
      return tokens[pos++]===')'?Math[t](...args):NaN
    }
    return Number(t)
  }
  function product(){
    let n=atom()
    while(tokens[pos]==='*'||tokens[pos]==='/')n=tokens[pos++]==='*'?n*atom():n/atom()
    return n
  }
  function sum(){
    let n=product()
    while(tokens[pos]==='+'||tokens[pos]==='-')n+=tokens[pos++]==='+'?product():-product()
    return n
  }
  const result=sum()
  if(pos===tokens.length&&Number.isFinite(result)&&Math.abs(result)<1000000)return result
}
function sheetNumbers(sheet,level,warnings){
  const vars={lvl:level,prof:number(sheet.proficiencyCustom)||number(sheet.proficiency)||2+Math.floor((level-1)/4)}
  const resolve=value=>{
    const n=formula(value,vars)
    if(n==null&&string(value))warnings.push('Формулу «'+string(value).slice(0,80)+'» нужно сверить вручную.')
    return n
  }
  const layers=new Map()
  const all=[...list(sheet.bonuses),...codes.flatMap(k=>list(sheet.stats[k]?.bonuses))]
  const ids=new Set()
  for(const b of all){
    if(!b||typeof b.target!=='string'||b.disabled||b.conditional?.default===false||b.id&&ids.has(b.id))continue
    if(b.id)ids.add(b.id)
    const {kind,refId}=b.source||{}
    if(kind==='effect'&&!list(sheet.effects).some(e=>e?.id===refId&&!e.disabled))continue
    if(kind==='attunement'&&!list(sheet.attunementsList).some(e=>e?.id===refId&&e.checked))continue
    const op=b.mode||(b.kind==='override'?'set':'add')
    if(!['add','set','multiply','upgrade','downgrade'].includes(op))continue
    const order=number(b.priority)??(op==='set'?100:op==='add'?20:30)
    if(!layers.has(b.target))layers.set(b.target,[])
    layers.get(b.target).push({op,order,raw:b.value??b.expr})
  }
  function apply(target,base){
    const stack=layers.get(target)
    if(!stack)return base
    for(const {op,raw} of stack.sort((a,b)=>a.order-b.order)){
      const n=resolve(raw)
      if(n==null)continue
      if(op==='set')base=n
      if(op==='add')base+=n
      if(op==='multiply')base*=n
      if(op==='upgrade')base=Math.max(n,base)
      if(op==='downgrade')base=Math.min(n,base)
    }
    return Math.floor(base)
  }
  const scores=keysOfStats(sheet)
  codes.forEach((k,i)=>vars[k]=Math.floor((scores[i]-10)/2))
  const totals=codes.map((k,i)=>clamp(apply('stat.'+k+'.score',scores[i]),1,30))
  codes.forEach((k,i)=>vars[k]=Math.floor((totals[i]-10)/2))
  return {resolve,apply,totals,vars,layers}
}
const same=(a,b)=>a.length===b.length&&a.every(k=>b.includes(k))
const keysOfStats=sheet=>codes.map(k=>number(sheet.stats?.[k]?.score??sheet.stats?.[k]))
function sheetLevel(sheet,file){
  if(sheet.info.level!=null&&val(sheet.info.level)!=='')return number(sheet.info.level)
  const inTitle=string(sheet.info.charClass).match(/\s(\d{1,2})\s*(?:ур\.?)?$/i)
  return number(sheet.level)??number(inTitle?.[1])??number(file.level)??number(file.forge24?.level)??1
}
const getText=(sheet,key)=>plain(sheet.text?.[key],key==='equipment'?sheet.resources:undefined)
const splitList=s=>s.split(/[,;\n]/).map(x=>x.trim()).filter(x=>x&&norm(x)!=='нет')
const list=s=>Array.isArray(s)?s:[]
const fail=message=>{throw new Error(message)}
export function decodeSheet(file){
  if(!file||typeof file!=='object'||Array.isArray(file))fail('Ожидался файл персонажа JSON.')
  if(file.jsonType&&file.jsonType!=='character')fail('Этот файл LongStoryShort не является персонажем.')
  const inner=typeof file.data==='string'?JSON.parse(file.data.replace(/^\uFEFF/,'')):file.data??file
  if(!inner?.info||typeof inner.info!=='object'||Array.isArray(inner.info)||!inner.stats||inner.jsonType&&inner.jsonType!=='character')
    fail('Выберите JSON персонажа из Кузницы героев или LongStoryShort.')
  if(keysOfStats(inner).some(n=>!Number.isInteger(n)||n<1||n>30))
    fail('В листе нужны шесть значений характеристик от 1 до 30.')
  const level=sheetLevel(inner,file)
  if(!Number.isInteger(level)||level<1||level>20)fail('Поддерживаются уровни с 1-го по 20-й.')
  return inner
}

const aliases={
  job:{изобретатель:'Артефактор',маг:'Волшебник',чернокнижник:'Колдун',волшебница:'Волшебник',чародейка:'Чародей'},
  race:{халфлингполурослик:'Полурослик',халфлинг:'Полурослик',кованный:'Кованый',шифтерзверолюд:'Шифтер',
    эльфийка:'Эльф',темныйэльф:'Эльф',дроу:'Эльф',леснойэльф:'Эльф',высшийэльф:'Эльф',дворф:'Дварф',гномка:'Гном',тифлингша:'Тифлинг'},
  bg:{гильдейскийрем:'Ремесленник',гильдейскаярем:'Ремесленник',гильдейскийремесленник:'Ремесленник',беспризорник:'Бродяга',благородный:'Дворянин',народныйгерой:'Фермер'}
}
const matches=[
  ['job','Класс','charClass',classes,wowJobs,'wowJob'],['race','Вид','race',species,wowFolk,'wowRace'],['bg','Предыстория','background',backgrounds]
]
const cleanLabel=raw=>raw.replace(/\s*[\[(].*$/,'').replace(/\s+\d+\s*(?:ур\.?)?$/i,'')
function matchIndex(key,items,raw,id){
  const cleaned=cleanLabel(raw)
  const exact=items.findIndex(x=>norm(x.name)===norm(cleaned))
  if(exact>=0)return exact
  const value=norm(aliases[key]?.[norm(raw)]||aliases[key]?.[norm(cleaned)]||cleaned)
  const byName=items.findIndex(x=>norm(x.name)===value||x.id&&norm(x.id.replace(/^\d+-/,''))===value)
  return byName>=0||!id?byName:items.findIndex(x=>x.id&&norm(x.id.replace(/^\d+-/,''))===norm(id.split(':').pop()))
}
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

// An explicit list such as "Воин 2 / Волшебник 3" conveys counts, not the order of level gains.
function classList(raw){
  const parts=raw.split(/\s*[/+,;]\s*/)
  if(parts.length<2||parts.length>classes.length)return
  const path=[]
  for(const part of parts){
    const match=part.match(/^(.+?)\s+(\d{1,2})\s*(?:ур\.?|lvl)?$/i)
    if(!match||!Number(match[2])||path.length+Number(match[2])>20)return
    const c=classes[matchIndex('job',classes,match[1])]
    if(!c||path.includes(c.id))return
    path.push(...Array(Number(match[2])).fill(c.id))
  }
  return path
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

function spellList(file,sheet,old){
  const prepared=new Set(),book=new Set(),unknown=[],unmapped=[]
  // Old exports used the same plain text for both versions of Find Steed.
  const previous=new Map()
  if(old)for(const s of [...old.prepared,...old.book])if(s.wow)previous.set(norm(s.name),s)
  for(const key of ['prepared','granted','slotless','book']){
    for(const item of list(file.spells?.[key])){
      const id=typeof item==='string'?item:item?._id||item?.id
      const spell=byCard.get(id)||byTitle.get(norm(id))||byTitle.get(norm(string(item?.name)))
      if(spell)(key==='book'?book:prepared).add(spell)
      else if(typeof id==='string'||string(item?.name)){
        unknown.push((string(item?.name)||id).slice(0,100))
        if((key==='prepared'||key==='book')&&typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id))unmapped.push({list:key,id})
      }
    }
  }
  for(const key of ['spellbook',...Array.from({length:10},(_,i)=>'spells-level-'+i)]){
    for(const name of splitList(getText(sheet,key))){
      const spell=previous.get(norm(name))||byTitle.get(norm(name))||byTitle.get(norm(name.match(/\[([^\]]+)\]/)?.[1]))||byTitle.get(norm(name.split('[')[0]))
      if(spell)(key==='spellbook'?book:prepared).add(spell)
      else unknown.push(name)
    }
  }
  return {prepared,book,unknown,unmapped}
}

function readSpells(h,file,sheet,prior,notes,warnings){
  const old=prior&&spellList(prior,JSON.parse(prior.data))
  const {prepared,book,unknown,unmapped}=spellList(file,sheet,old)
  if(!prior&&!h.wow&&[...prepared,...book].some(s=>s.wow))toggleWarcraft(h)
  h.unmappedCards=unmapped
  if(old&&same(unknown,old.unknown)&&same([...prepared],[...old.prepared])&&same([...book],[...old.book]))return
  const {sources,groups}=calculate(h).magic
  const fixed=new Set(sources.flatMap(src=>src.fixed.map(g=>g.spell)))
  for(const spell of fixed)prepared.delete(spell)
  // Prefer the narrowest sources (lineage, origin feat) before the class list.
  const selectable=groups.filter(g=>!g.book).sort((a,b)=>a.pool.length-b.pool.length)
  for(const g of selectable){
    // Imported preparation also supplies spellbook entries from the external editor.
    const pool=g.inBook&&g.key.endsWith('prepared')?groups.find(t=>t.book).pool:g.pool
    const available=[...prepared].filter(s=>pool.includes(s))
    // One LSS card can represent both a fixed spell and an independent free use.
    const preferred=g.selected.filter(s=>s.custom||available.includes(s)||fixed.has(s))
    const chosen=unique([...preferred,...available]).slice(0,g.max)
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
  const maximum=d.resources.find(r=>r.key==='hitDice').max
  if(hitDice!=null)setSpent('hitDice',maximum-hitDice,maximum)
  for(const [key,values] of [['slot',d.magic.slots],['pact',d.magic.pact||[]]])values.forEach((max,i)=>{
    if(!max)return
    const pact=key==='pact'||d.c.id==='warlock'&&d.jobs.length===1,slots=pact?sheet.spellsPact:sheet.spells,index=pact?0:i
    if(!slots?.[slotKey(index)])return
    const before=pact?old?.spellsPact:old?.spells
    const checks=Array.from({length:max},(_,j)=>checkKey(index,j)).filter(k=>typeof slots[k]?.isChecked==='boolean')
    const filled=number(slots[slotKey(index)].filled)
    // LSS editors may update just the checkboxes or just the aggregate count.
    const useChecks=checks.length&&(filled==null||checks.some(k=>slots[k].isChecked!==before?.[k]?.isChecked))
    setSpent(key+i,useChecks?checks.filter(k=>slots[k].isChecked).length:filled??0,max)
  })
  if(!sheet.resources||typeof sheet.resources!=='object')return
  const natural=d.resources.filter(r=>!r.key.startsWith('custom')&&!/^(slot|pact)\d+$/.test(r.key)&&r.key!=='hitDice')
  const charged=new Map(Object.entries(sheet.spellsInfo?.charges||{}).map(([id,ref])=>[ref,byCard.get(id)?.name]))
  h.resources=[]
  for(const [id,r] of Object.entries(sheet.resources)){
    if(!r||r.isDeleted)continue
    const name=string(r.name),max=resolve(r.maxExpr)??number(r.max)??number(r.resolvedMax)
    if(!name||!max||max<1)continue
    const canonical=charged.get(id)||(id==='resource:class:magical-cunning'?'Магическая искусность':name)
    const index=natural.findIndex(x=>norm(x.name)===norm(canonical)&&x.max===max)
    const existing=index>=0?natural.splice(index,1)[0]:null
    const key=existing?.key||'custom'+h.resources.length
    if(!existing){
      const short=r.isShortRest===true||r.icon==='short-rest'
      const manual=!short&&!r.isLongRest&&r.icon!=='long-rest'&&(r.location==='equipment'||r.isLongRest===false)
      h.resources.push({name,max,short,...(manual?{manual:true}:{})})
    }
    setSpent(key,max-(number(r.current)??max),existing?.max??max)
  }
}

function money(sheet){
  if(!sheet.coins)return
  const values=Object.entries(coinRates).map(([k,rate])=>[number(sheet.coins[k]),rate])
  if(values.every(([n])=>n===undefined))return number(sheet.coins.total)
  return values.reduce((sum,[n,rate])=>sum+Math.round((n||0)*rate),0)/100
}
function importItems(h,sheet,old){
  const equipment=getText(sheet,'equipment')||plain(sheet.equipment)
  if((!old||equipment!==getText(old,'equipment'))&&(!old||sheet.text?.equipment!=null||sheet.equipment!=null)){
    h.gear=-1
    h.custom=equipment
    h.cart=[]
    h.extra=''
    h.noBgPack=true
    h.armor='auto'
    h.shield='auto'
  }
  const shield=sheet.vitality?.shield
  if(!old||shield?.value!==old.vitality.shield.value&&shield?.mod!=null){
    if(val(shield)===true)h.shield='yes'
    else if(val(shield)===false)h.shield='no'
  }
  const gp=money(sheet)
  if(gp!==undefined){
    h.extraGold+=gp-calculate(h).gold
    const coins=Object.fromEntries(Object.keys(coinRates).map(k=>[k,number(sheet.coins[k])||0]))
    if(Object.keys(coinRates).some(k=>coins[k]!==calculate(h).coins[k]))h.coins=coins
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
    diff('passive',passiveSkills.map(k=>{
      const base=10+current.skillBonus[k]+(adj.skills?.[skills.indexOf(k)]||0)
      return (number(skillEntry(sheet,k)?.customPassive)??apply('passive.'+skillKeys[k],base))-base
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
      const n=number((pact?sheet.spellsPact:sheet.spells)?.[slotKey(pact?0:i)])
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
    n??=key==='speed'?current.speed+5*h.exhaustion:current[key]
    if(key==='hp')n+=number(v['hp-max-bonus'])||0
    if(key==='ac'&&explicit&&v.shield?.value)n+=apply('shield',resolve(v.shield.mod)??2)
    n=apply(target,n)
    if(key==='speed')n=Math.max(0,n-5*h.exhaustion)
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
    const prev=old?.weaponsList.find(a=>string(a.name)===name)
    const existing=d.attacks.find(a=>a.name===name&&a.stat===stat)
    if(prev&&existing&&attack===number(prev.mod)&&damage===string(prev.dmg)&&notes===string(prev.notes)&&
      string(prev.ability)===w.ability&&prev.isProf===trained&&norm(string(prev.dmgType)).startsWith(norm(type))){
      const custom=prior.find(a=>a.name===name)
      if(custom)h.attacks.push(custom)
      continue
    }
    // Editing a linked cantrip's text keeps its exported attack, which includes
    // gear. Older exports may still contain the original, unmodified attack.
    const included=prev&&existing?.gearAttack&&number(w.mod)===number(prev.mod)?existing.gearAttack:0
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
  if(Array.isArray(sheet.attunementsList))h.attunements=sheet.attunementsList.filter(a=>string(a)||a?.checked).map(a=>({name:string(a),checked:!!a.checked}))
  const custom=list(sheet.bonuses).filter(b=>b&&typeof b.target==='string'&&!old?.bonuses.some(x=>x.target===b.target&&x.label===b.label&&x.expr===b.expr))
  if(custom.length){
    const text=custom.map(b=>[string(b.label)||string(b.source?.label),b.target,string(b.mode),number(b.value)??string(b.expr),b.disabled?'выключен':''].join(' ')).join('\n')
    h.blocks.push({key:'modifiers',title:'Модификаторы LSS',text})
    warnings.push('Модификаторы LSS перенесены на момент импорта. Проверьте временные эффекты и особые условия.')
  }
}

export function fromLss(file,resolved={}){
  const sheet=decodeSheet(file),{info}=sheet
  let h=createHero(),prior=null
  if(file.forge24){
    try{
      h=readHero(file.forge24)
      // Old generated headings and unexpanded packs are not user edits.
      prior=exportSheet(h,file.forge24TextVersion===2)
    }catch{h=createHero()}
  }
  let old=prior&&JSON.parse(prior.data)
  const fields=file.dndBratislavaBuilder?.fields??{}
  const warnings=[],notes=[],missing=[]
  const classText=string(info.charClass)
  const levels=resolved.job===undefined&&classText!==string(old?.info.charClass)&&classList(classText)
  let changedCatalog=false
  for(const [key,label,field,normal,extra,flag] of matches){
    const raw=string(info[field])||string(info[field]?.id)||string(fields[field])||string(old?.info[field])
    if(key==='bg'&&h.bg===-1&&raw===h.customBg.name&&resolved.bg===undefined)continue
    const kept=key==='job'&&old&&h.path.length&&raw===string(old.info.charClass)
    const wasExtra=key==='job'?jobCatalog(h)===extra:key==='race'&&raceCatalog(h)===extra
    const selected=resolved[key]??(kept?h.job:levels&&key==='job'?classes.findIndex(c=>c.id===levels[0]):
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
    const {job,race,bg,customBg,rewards,portrait,portraitStyle,portraitHidden,wow,wowJob,wowRace}=h
    h={...createHero(),job,race,bg,customBg,rewards,portrait,portraitStyle,portraitHidden,wow,wowJob,wowRace}
    old=prior=null
  }
  h.name=string(sheet.name)||string(info.charName)||string(info.name)||string(file.name)||string(fields.characterName)||string(old?.name)
  h.level=sheetLevel(sheet,file)
  if(levels){
    if(info.level==null||val(info.level)==='')h.level=levels.length
    if(h.level!==levels.length)throw Error('Сумма уровней классов расходится с общим уровнем в файле LSS. Проверьте поля класса и уровня.')
    h.path=levels.slice(1)
    warnings.push('Классы распределены в порядке записи LSS. Проверьте последовательность уровней и подклассы.')
  }
  if(info.level==null||val(info.level)==='')warnings.push('Нет отдельного поля уровня LSS. Проверьте уровень перед добавлением.')
  if(!h.name)warnings.push('В файле нет имени персонажа. Его можно задать в разделе «Личность».')
  h.player=string(info.playerName)
  h.experience=number(info.experience)??0
  for(const k of Object.keys(physical))h[k]=string(sheet.subInfo?.[k])
  h.inspiration=val(sheet.inspiration)===true
  h.exhaustion=clamp(number(sheet.exhaustion),0,6)
  for(const k of ['deathFails','deathSuccesses'])h[k]=clamp(number(sheet.vitality?.[k]),0,3)
  h.conditions=list(sheet.conditions).map(string).filter(Boolean)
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
    if(string(res.notes)&&res.notes!=='+1 за Короткий отдых')notes.push(string(res.name)+' — '+string(res.notes))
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
    const {combatStyles:available,jobs}=calculate(h)
    const traits=getText(sheet,'traits').split('\n').map(s=>s.trim())
    const [style,second]=traits.filter(s=>available.includes(s))
    if(style)h.style=style
    if(second)h.choices.extraStyle=second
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
  if(!prior||calculate(h).scores.some((x,i)=>x!==scores[i]))inferScores(h,scores,warnings)
  readNotes(h,sheet,old,fields,notes,warnings)
  if(profChanged||JSON.stringify([sheet.skills,sheet.saves,sheet.prof])!==JSON.stringify([old.skills,old.saves,old.prof])||list(sheet.bonuses).some(b=>b?.target?.startsWith?.('prof.')))
    readProf(h,sheet,math,file.wizard?.choices)
  readMastery(h,sheet,old)
  importItems(h,sheet,old)
  readNumbers(h,sheet,old,math)
  readAttacks(h,sheet,old,math)
  readSpells(h,file,sheet,prior,notes,warnings)
  readCounters(h,sheet,old,math)
  if(Object.keys(h.adjustments).length)warnings.push('Отличия от авторасчёта сохранены в поправках LSS. Их можно сбросить на листе.')
  if(!prior)warnings.push('Перенесены данные листа. Проверьте классовые выборы и способности из дополнений.')
  h.notes=unique([h.notes,...notes].filter(Boolean)).join('\n\n')
  if(Object.entries(h).some(([k,v])=>k!=='portrait'&&typeof v==='string'&&v.length>6000)||h.resources.length>50||
    h.blocks.length>80||h.blocks.some(b=>b.text.length>30000)||h.attacks.length>200||h.attunements.length>30||h.conditions.length>40||
    h.attacks.some(a=>a.name.length>250||a.damage.length>250||a.notes.length>6000))
    warnings.push('Объём текста или ресурсов превышает лимит Кузницы. Часть данных будет обрезана. Сохраните исходный файл.')
  return {hero:readHero(h),warnings:unique(warnings),missing:[]}
}

export function readNative(file){
  if(isRed(file))return readRed(file)
  if(isPF(file))return readPF(file)
  if(file?.system&&file.system!=='dnd5e24')throw Error('Неизвестная игровая система.')
  return readHero(file)
}

export function importFile(raw,resolved){
  const file=JSON.parse(raw.replace(/^\uFEFF/,''))
  if(isRed(file)||isPF(file)||file?.version===1&&file.job!==undefined)return {hero:readNative(file),native:true}
  return legacyRed(file,resolved?.legacyIndex)??fromLss(file,resolved)
}
