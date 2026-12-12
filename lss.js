import {classes, backgrounds, equipment, spells} from './catalog.js'
import {species} from './species.js'
import {abilities, calculate, clamp, createHero, readHero, skillStat, skills, origins, hasWeaponTraining} from './rules.js'
import {cards} from './lss-cards.js'

const codes=['str','dex','con','int','wis','cha']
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
const byTitle=new Map(spells.flatMap(s=>[[norm(s.en),s],[norm(s.name),s]]))
const coinRates={pp:1000,gp:100,ep:50,sp:10,cp:1}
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
  const fallback=new Map()
  function add(s,inBook=false){
    const id=cards[s.id]
    if(id) (inBook?book:prepared).add(id)
    else {
      const field=inBook?'spellbook':'spells-level-'+s.level
      if(!fallback.has(field))fallback.set(field,new Set())
      fallback.get(field).add(s.name)
    }
  }
  for(const src of d.magic.sources){
    for(const g of src.fixed)add(g.spell)
    for(const g of src.groups)for(const s of g.selected){
      if(g.key!=='book')add(s)
      if(d.c.id==='wizard'&&src.key==='job'&&s.level)add(s,true)
    }
  }
  for(const [key,names] of fallback) text[key]=makeText(key,[...names])
  const standard={},pact={}
  d.magic.slots.forEach((value,i)=>{
    if(!value)return
    const warlock=d.c.id==='warlock', slots=warlock?pact:standard, level=warlock?0:i
    const filled=clamp(h.spent['slot'+i],0,value)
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
    ...named({save:primary?primary.attack+8:'',mod:primary?.attack??''}),available:{classes:lists}
  }
  return {standard,pact,spellsInfo,cards:{mode:'cards',edition:'2024',prepared:[...prepared],book:[...book],granted:[],slotless:[]}}
}

function makeResources(d,text){
  const resources={},nodes=[]
  for(const r of d.resources){
    if(r.key==='hitDice'||/^slot\d+$/.test(r.key))continue
    const id=uid('resource'),location='traits'
    const short=r.reset==='short'
    resources[id]={id,name:r.name,current:r.left,resolvedMax:r.max,maxExpr:String(r.max),location,
      notes:r.reset==='one'?'+1 за Короткий отдых':'',notesVisibility:false,
      ...(short?{isShortRest:true,icon:'short-rest'}:{isLongRest:true,icon:'long-rest'})}
    nodes.push({type:'resource',attrs:{id,textName:location}})
  }
  text.traits.value.data.content.unshift(...nodes)
  return resources
}

// Game dice for the equipment entries available in the shop.
const damageDice={
  'дробящ.':{'1к4':'Дубинка|Лёгкий молот|Праща','1к6':'Боевой посох|Булава','1к8':'Палица|Боевой молот|Цеп','2к6':'Молот'},
  'колющ.':{'1':'Духовая трубка','1к4':'Кинжал|Дротик','1к6':'Копьё|Метательное копьё|Короткий лук|Короткий меч|Одноручный арбалет',
    '1к8':'Лёгкий арбалет|Клевец|Моргенштерн|Рапира|Трезубец|Длинный лук','1к10':'Кавалерийское копьё|Пика|Пистоль|Тяжёлый арбалет','1к12':'Мушкет'},
  'рубящ.':{'1к4':'Серп|Кнут','1к6':'Одноручный топор|Скимитар','1к8':'Боевой топор|Длинный меч','1к10':'Алебарда|Глефа','1к12':'Секира','2к6':'Двуручный меч'}
}
function attackRows(h,d){
  const items=[d.pack,d.bgPack,h.extra,...h.cart.map(i=>equipment[i].name)].join(', ')
    .replace(/кинжала|кинжалов/gi,'Кинжал').replace(/метательных копий/gi,'Метательное копьё').replace(/одноручных топора/gi,'Одноручный топор')
    .split(/[,;\n()]| и /).map(t=>norm(t.replace(/^\s*\d+\s*/,'')))
  const rows=[]
  const signed=n=>n>=0?'+'+n:String(n)
  for(const [type,table] of Object.entries(damageDice))for(const [die,names] of Object.entries(table)){
    for(const name of names.split('|')){
      if(!items.includes(norm(name)))continue
      const item=equipment.find(x=>x.name===name),{group}=item
      const ranged=group.startsWith('ranged'), simple=group.includes('simple')
      const finesse=['Кинжал','Дротик','Рапира','Скимитар','Кнут','Короткий меч'].includes(name)
      const light=['Скимитар','Короткий меч','Одноручный арбалет'].includes(name)
      const monk=d.c.id==='monk'&&!ranged&&(light||simple)
      const isProf=hasWeaponTraining(d.training,item)
      const index=(finesse||monk&&d.free)?Number(d.mods[1]>d.mods[0]):Number(ranged)
      const mod=d.mods[index],attack=mod+(isProf?d.pb:0)+(ranged&&d.activeStyles.includes('Стрельба')?2:0)
      const damage=monk&&d.free&&Number(die.slice(2))<Number(d.row['Боевые искусства'].slice(2))?d.row['Боевые искусства']:die
      rows.push({id:uid('weapon'),name:field(name),mod:field(signed(attack)),dmg:field(damage+(mod?signed(mod):'')),
        ability:codes[index],isProf,dmgType:field(type)})
    }
  }
  return rows
}

export function toLss(input){
  // Use the same validation for local saves and the optional round-trip copy.
  const h=readHero(input),d=calculate(h)
  const {c,r,b,prof}=d
  const info=named({charClass:c.name,charSubclass:d.sub?.name||'',level:h.level,background:b.name,
    playerName:h.player,race:r.name,alignment:h.alignment,experience:''})
  info.size=field(d.size==='Маленький'?'small':'medium')
  const stats={},saves={},skillData={},bonuses=[]
  function modifier(label,target,value){
    if(value)bonuses.push({id:uid('bonus'),label,target,expr:String(value),source:{kind:'user'},mode:'add',priority:20,kind:'modifier'})
  }
  codes.forEach((name,i)=>{
    stats[name]={name,score:d.scores[i]}
    saves[name]={name,isProf:d.saveProfs.includes(i)}
    modifier('Аура защиты','save.'+name,d.auraBonus)
  })
  for(const skill of skills){
    const name=skillKeys[skill]
    const isProf=prof.expert.includes(skill)?2:prof.trained.includes(skill)?1:0
    skillData[name]={name,baseStat:codes[skillStat[skill]],...(isProf?{isProf}:{})}
    modifier('Умения класса · '+skill,'skill.'+name,d.skillBonus[skill]-d.mods[skillStat[skill]]-isProf*d.pb)
  }
  // Starter packs include their starting gold. The actual balance goes into coins only.
  const contents=pack=>pack.replace(/(?:,?\s*и\s+|, )?\d+\s*ЗМ\s*$/i,'').trim()
  const lines={
    prof:['Инструменты: '+prof.toolList.join(', '),'Языки: '+prof.known.join(', '),'Доспехи: '+d.armor,'Оружие: '+d.arms,
      prof.mastery.length?'Оружейное мастерство: '+prof.mastery.join(', '):''].filter(Boolean),
    equipment:[h.gear===-1?d.pack:contents(d.pack),contents(d.bgPack),...h.cart.map(i=>equipment[i].name),h.extra].filter(Boolean),
    traits:[...d.features.map(([level,name])=>level+' ур. · '+name),...d.activeStyles,...d.special.choices.map(g=>g.value)].filter(Boolean),
    allies:[r.options?.[h.line],r.details?.[h.line],...r.traits].filter(Boolean),feats:d.traits,
    attacks:[],items:[],ideals:[],bonds:[],'notes-1':[],'notes-2':[],
    'notes-3':d.magic.sources.map(s=>s.label+' · '+abilities[s.stat]+' · Сл '+(8+s.attack)+' · атака '+(s.attack>=0?'+':'')+s.attack)
  }
  for(const [k,v] of Object.entries(bio))lines[k]=[h[v]]
  const text=Object.fromEntries(Object.entries(lines).map(([key,values])=>[key,makeText(key,values)]))
  const magic=makeMagic(h,d,text)
  const coins={total:field(d.gold)}
  let copper=Math.round(d.gold*100)
  for(const [key,rate] of Object.entries(coinRates)){
    const value=['pp','ep'].includes(key)?0:Math.trunc(copper/rate)
    coins[key]=field(value)
    copper-=value*rate
  }
  const training={'weapon-simple':field(true)}
  if(d.training.martial)training['weapon-martial']=field(true)
  for(const type of ['light','medium','heavy']){
    if(d.training[type+'_armor']){
      training['armor-'+type]=field(true)
      training['armor-label']=field(true)
    }
  }
  const inner={
    jsonType:'character',template:'default',name:field(h.name),info,
    subInfo:named({age:'',height:'',weight:'',eyes:'',skin:'',hair:''}),
    stats,saves,skills:skillData,proficiency:d.pb,prof:training,
    vitality:{'hp-max':field(d.hp),'hp-current':field(d.hp-h.damage),'hp-temp':field(h.temp),
      'hp-dice-current':field(d.resources.find(r=>r.key==='hitDice').left),'hp-dice-multi':{},
      'hp-max-con-bonus':field(0),'hit-die':field('d'+c.die),speed:field(String(d.speed)),
      ac:field(d.ac),initiative:field(d.initiative),shield:field(false),darkvision:field(d.dark),
      isDying:false,deathFails:0,deathSuccesses:0},
    text,coins,resources:makeResources(d,text),spellsInfo:magic.spellsInfo,spells:magic.standard,spellsPact:magic.pact,
    ...(d.magic.sources.some(s=>s.key==='job')?{casterClass:field(c.name)}:{}),
    bonuses,bonusesSkills:{},bonusesStats:{},weapons:{},weaponsList:attackRows(h,d),
    attunementsList:[{id:uid('attunement'),checked:false,value:''}],conditions:[],wizardStep:'initial',
    isDefault:true,inspiration:false,createdAt:new Date().toISOString()
  }
  const disabledBlocks={_id:crypto.randomUUID().replaceAll('-','').slice(0,24)}
  for(const side of ['left','right'])for(const section of ['info','subinfo','notes'])disabledBlocks[section+'-'+side]=[]
  return {jsonType:'character',version:'2',edition:'2024',sheetEdition:'2024',tags:[],rooms:[],disabledBlocks,
    linkAccess:'none',spells:magic.cards,data:JSON.stringify(inner),lastWriterSessionId:uid('sheet'),forge24:h}
}

// Both ProseMirror documents and the older HTML fields are read as plain text.
// Imported strings are never mounted as HTML or used as remote image URLs.
function plain(block){
  const data=block?.value?.data??block?.value??block
  if(typeof data==='string'){
    const entities={amp:'&',lt:'<',gt:'>',nbsp:' ',quot:'"',apos:"'",'#39':"'"}
    return data.replace(/<(?:br\b[^>]*|\/(?:p|li|div|h\d))>/gi,'\n').replace(/<[^>]*>/g,'')
      .replace(/&(amp|lt|gt|nbsp|quot|apos|#39);/g,(_,name)=>entities[name]).trim()
  }
  function visit(node,depth){
    if(depth>32||!node)return ''
    if(node.type==='text')return typeof node.text==='string'?node.text:''
    if(node.type==='hardBreak')return '\n'
    if(node.type==='resource')return ''
    const parts=Array.isArray(node.content)?node.content.map(n=>visit(n,depth+1)):[]
    return parts.join('')+(['paragraph','heading'].includes(node.type)?'\n':'')
  }
  return visit(data,0).trim()
}
const val=o=>o?.value??o
const string=o=>typeof val(o)==='string'?val(o).trim():''
function number(o){
  const raw=val(o)
  if(typeof raw==='number'&&Number.isFinite(raw))return raw
  const m=string(raw).replace('−','-').match(/^[+-]?\d+(?:[.,]\d+)?/)
  return m?Number(m[0].replace(',','.')):undefined
}
const same=(a,b)=>a.length===b.length&&a.every(k=>b.includes(k))
const keysOfStats=sheet=>codes.map(k=>number(sheet.stats?.[k]?.score))
const getText=(sheet,key)=>plain(sheet.text?.[key])
const splitList=s=>s.split(/[,;\n]/).map(x=>x.trim()).filter(x=>x&&norm(x)!=='нет')
const list=s=>Array.isArray(s)?s:[]
const fail=message=>{throw new Error(message)}
export function decodeSheet(file){
  if(!file||typeof file!=='object'||Array.isArray(file))fail('Ожидался файл персонажа JSON.')
  if(file.jsonType&&file.jsonType!=='character')fail('Этот файл LongStoryShort не является персонажем.')
  const inner=typeof file.data==='string'?JSON.parse(file.data):file.data??file
  if(!inner?.info||typeof inner.info!=='object'||Array.isArray(inner.info)||!inner.stats||inner.jsonType&&inner.jsonType!=='character')
    fail('Выберите JSON персонажа из Кузницы героев или LongStoryShort.')
  if(keysOfStats(inner).some(n=>!Number.isInteger(n)||n<1||n>30))
    fail('В листе нужны шесть значений характеристик от 1 до 30.')
  const level=inner.info.level==null?1:number(inner.info.level)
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
  ['job','Класс','charClass',classes],['race','Вид','race',species],['bg','Предыстория','background',backgrounds]
]
function matchIndex(key,items,raw){
  const cleaned=raw.replace(/\s*[\[(].*$/,'').replace(/\s+\d+\s*(?:ур\.?)?$/i,'')
  const value=norm(aliases[key]?.[norm(raw)]||aliases[key]?.[norm(cleaned)]||cleaned)
  return items.findIndex(x=>norm(x.name)===value||x.id&&norm(x.id.replace(/^\d+-/,''))===value)
}

function inferScores(h,totals,warnings){
  // LSS stores final scores. Work backwards through the background, ASIs and capstone.
  h.mode='manual'
  const b=backgrounds[h.bg]
  const order=[...b.stats].sort((a,b)=>totals[b]-totals[a])
  if(!order.includes(h.plus2))h.plus2=order[0]
  if(!order.includes(h.plus1)||h.plus1===h.plus2)h.plus1=order.find(i=>i!==h.plus2)
  const base=totals.slice()
  const id=classes[h.job].id
  if(h.level===20&&['monk','barbarian'].includes(id))for(const i of id==='monk'?[1,4]:[0,2])base[i]-=4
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
  if(calculate(h).scores.some((n,i)=>n!==totals[i]))warnings.push('Проверьте итоговые характеристики. Бонусы выбранных правил не совпали с листом.')
}

function readProf(h,sheet){
  const refs=getText(sheet,'prof').split('\n')
  for(const [key,title] of [['known','Языки'],['toolList','Инструменты'],['mastery','Оружейное мастерство']]){
    const line=refs.find(t=>t.toLowerCase().startsWith(title.toLowerCase()+':'))
    if(line!==undefined) h.adjustments[key]=splitList(line.slice(title.length+1))
  }
  if(sheet.skills&&Object.keys(sheet.skills).length){
    const trained=[],expert=[]
    for(const skill of skills){
      const entry=sheet.skills[skillKeys[skill]]??sheet.skills[skillKeys[skill].replaceAll(' ','-')]
      const rank=Number(entry?.isProf)||0
      if(rank>=1)trained.push(skill)
      if(rank>=2)expert.push(skill)
    }
    const prof=calculate(h).prof
    const used=new Set(prof.fixed),specialized=new Set()
    // Fit legal choices first, so that editing a matching sheet still uses normal controls.
    for(const g of prof.groups){
      const expertise=/^(expert|academic)/.test(g.key)
      const desired=expertise?expert:trained
      const taken=expertise?specialized:used
      const next=desired.find(v=>g.options.includes(v)&&!taken.has(v))
      if(next){h.choices[g.key]=next;taken.add(next)}
    }
    Object.assign(h.adjustments,{trained,expert})
  }
  if(sheet.saves&&Object.keys(sheet.saves).length)
    h.adjustments.saves=codes.flatMap((k,i)=>Number(sheet.saves[k]?.isProf)?[i]:[])
  const natural=calculate({...h,adjustments:{}})
  for(const [k,v] of Object.entries(h.adjustments)){
    if(!Array.isArray(v))continue
    const base=k==='saves'?natural.saveProfs:natural.prof[k]
    if(same(v,base))delete h.adjustments[k]
  }
}

function spellList(file,sheet){
  const prepared=new Set(),book=new Set(),unknown=[]
  for(const key of ['prepared','granted','slotless','book']){
    for(const item of list(file.spells?.[key])){
      const id=typeof item==='string'?item:item?._id||item?.id
      const spell=byCard.get(id)||byTitle.get(norm(string(item?.name)))
      if(spell)(key==='book'?book:prepared).add(spell)
      else if(typeof id==='string'||string(item?.name))unknown.push((string(item?.name)||id).slice(0,100))
    }
  }
  for(const key of ['spellbook',...Array.from({length:10},(_,i)=>'spells-level-'+i)]){
    for(const name of splitList(getText(sheet,key))){
      const spell=byTitle.get(norm(name))||byTitle.get(norm(name.match(/\[([^\]]+)\]/)?.[1]))||byTitle.get(norm(name.split('[')[0]))
      if(spell)(key==='spellbook'?book:prepared).add(spell)
      else unknown.push(name)
    }
  }
  return {prepared,book,unknown}
}

function readSpells(h,file,sheet,prior,notes,warnings){
  const {prepared,book,unknown}=spellList(file,sheet)
  if(prior){
    const old=spellList(prior,JSON.parse(prior.data))
    if(!unknown.length&&same([...prepared],[...old.prepared])&&same([...book],[...old.book]))return
  }
  const {sources,groups}=calculate(h).magic
  const fixed=new Set(sources.flatMap(src=>src.fixed.map(g=>g.spell)))
  for(const spell of fixed)prepared.delete(spell)
  for(const s of prepared)book.delete(s)
  // Prefer the narrowest sources (lineage, origin feat) before the class list.
  const selectable=groups.filter(g=>g.key!=='book').sort((a,b)=>a.pool.length-b.pool.length)
  for(const g of selectable){
    const available=[...prepared].filter(s=>g.pool.includes(s))
    // One LSS card can represent both a fixed spell and an independent free use.
    const preferred=g.selected.filter(s=>available.includes(s)||fixed.has(s))
    const chosen=unique([...preferred,...available]).slice(0,g.max)
    h.picks[g.key]=chosen.map(s=>s.id)
    chosen.forEach(s=>prepared.delete(s))
  }
  const wizard=calculate(h).magic.groups.find(g=>g.key==='book')
  if(wizard){
    const extra=[...book].filter(s=>wizard.pool.includes(s)).slice(0,wizard.max)
    h.picks.book=extra.map(s=>s.id)
    extra.forEach(s=>book.delete(s))
  }
  const other=[...prepared,...book].map(s=>s.name).concat(unknown)
  if(other.length){
    notes.push('Другие заклинания LSS: '+other.join(', '))
    warnings.push('Часть заклинаний не удалось распределить. Их названия или идентификаторы перенесены в заметки класса.')
  }
}

function readCounters(h,sheet){
  const d=calculate(h)
  function setSpent(key,n,max){
    const amount=clamp(n,0,max)
    if(amount||Object.hasOwn(h.spent,key))h.spent[key]=amount
  }
  const hitDice=number(sheet.vitality?.['hp-dice-current'])
  if(hitDice!=null)setSpent('hitDice',h.level-hitDice,h.level)
  d.magic.slots.forEach((max,i)=>{
    if(!max)return
    const pact=d.c.id==='warlock',slots=pact?sheet.spellsPact:sheet.spells,index=pact?0:i
    if(!slots?.[slotKey(index)])return
    const checks=Array.from({length:max},(_,j)=>slots[checkKey(index,j)]?.isChecked)
    const marked=checks.filter(Boolean).length
    setSpent('slot'+i,marked||number(slots[slotKey(index)]?.filled)||0,max)
  })
  if(!sheet.resources||typeof sheet.resources!=='object')return
  const natural=d.resources.filter(r=>!r.key.startsWith('custom')&&!r.key.startsWith('slot')&&r.key!=='hitDice')
  h.resources=[]
  for(const r of Object.values(sheet.resources)){
    const name=string(r?.name),max=number(r?.resolvedMax)??number(r?.maxExpr)??number(r?.max)
    if(!name||!max||max<1)continue
    const index=natural.findIndex(x=>norm(x.name)===norm(name))
    const existing=index>=0?natural.splice(index,1)[0]:null
    const key=existing?.key||'custom'+h.resources.length
    if(!existing) h.resources.push({name,max,short:r.isShortRest===true||r.icon==='short-rest'})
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
  const equipment=getText(sheet,'equipment')
  if(!old||equipment!==getText(old,'equipment')){
    h.gear=-1
    h.custom=equipment
    h.cart=[]
    h.extra=''
    h.noBgPack=true
  }
  const gp=money(sheet)
  if(gp!==undefined)h.extraGold+=gp-calculate(h).gold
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
  for(const key of ['traits','allies','feats','items','attacks','bonds','notes-3']){
    const text=getText(sheet,key)
    if(text&&(!old||text!==getText(old,key)))notes.push(text)
  }
  const attacks=data=>list(data?.weaponsList).map(w=>[w?.name,w?.mod,w?.dmg,w?.dmgType,w?.notes].map(string).filter(Boolean).join(' ')).filter(Boolean)
  const previous=new Set(attacks(old))
  const changed=attacks(sheet).filter(line=>!previous.has(line))
  if(changed.length)notes.push('Атаки LSS: '+changed.join(', '))
  const items=list(sheet.attunementsList).map(string).filter(Boolean)
  if(items.length)notes.push('Настройка на предметы: '+items.join(', '))
  const custom=list(sheet.bonuses).filter(b=>!old?.bonuses.some(x=>x.target===b?.target&&x.label===b.label&&x.expr===b.expr))
  if(custom.length){
    const modifiers=custom.map(b=>[b?.label,b?.target,b?.expr].map(string).filter(Boolean).join(' ')).filter(Boolean)
    if(modifiers.length)notes.push('Модификаторы LSS: '+modifiers.join(', '))
    warnings.push('Проверьте пользовательские модификаторы. Формулы из файла не вычисляются.')
  }
}

export function fromLss(file,resolved={}){
  const sheet=decodeSheet(file),{info}=sheet
  let h=createHero(),prior=null
  if(file.forge24){
    try{
      h=readHero(file.forge24)
      prior=toLss(h)
    }catch{h=createHero()}
  }
  const old=prior&&JSON.parse(prior.data)
  const fields=file.dndBratislavaBuilder?.fields??{}
  const warnings=[],notes=[],missing=[]
  for(const [key,label,field,items] of matches){
    const raw=string(info[field])
    const selected=resolved[key]??matchIndex(key,items,raw)
    if(!Number.isInteger(selected)||selected<0||selected>=items.length){
      missing.push({key,label,raw,items})
    }else{
      h[key]=selected
      if(resolved[key]!==undefined&&raw)notes.push(label+' в LSS: '+raw)
    }
  }
  if(missing.length)return {missing}
  h.name=string(sheet.name)
  h.level=number(info.level)??1
  h.player=string(info.playerName)
  h.alignment=string(info.alignment)
  if(!old||string(info.size)!==string(old.info.size))h.size=string(info.size)==='small'?'Маленький':'Средний'
  const sub=string(info.charSubclass)
  const subIndex=classes[h.job].sub.findIndex(x=>norm(x.name)===norm(sub))
  if(subIndex<0&&(sub||h.level>=3)){
    h.subclass=0
    warnings.push('Проверьте подкласс. Включён первый вариант выбранного класса.')
    if(sub)notes.push('Подкласс LSS: '+sub)
  }
  if(subIndex>=0)h.subclass=subIndex
  const r=species[h.race]
  const lineage=string(fields.subrace)||getText(sheet,'allies').split('\n')[0]||string(info.race)
  const index=r.options?.findIndex(x=>norm(lineage).includes(norm(x.split(' · ')[0])))
  if(index>=0)h.line=index
  else if(!prior&&r.id==='elf'&&/\(л\)/i.test(string(info.race)))h.line=1
  else if(!prior&&r.options)warnings.push('В листе не найден вариант происхождения. Проверьте раздел «Вид».')
  if(!prior){
    const featLines=getText(sheet,'feats').split('\n')
    const origin=origins.find(o=>o!==backgrounds[h.bg].feat&&featLines.some(t=>t.startsWith(o)))
    if(origin)h.origin=origin
    const available=calculate(h).combatStyles
    const [style,second]=getText(sheet,'traits').split('\n').filter(s=>available.includes(s))
    if(style)h.style=style
    if(second)h.choices.extraStyle=second
    if(fields.backgroundBonusMode==='triple')h.scheme='triple'
    for(const n of [1,2]){
      const key='backgroundPlus'+n,code=string(fields[key])
      h['plus'+n]=Math.max(codes.indexOf(code),abilities.indexOf(code))
    }
    if(h.level>=4)warnings.push('Базовые характеристики восстановлены из итоговых. Сверьте черты по уровням.')
  }
  const scores=keysOfStats(sheet)
  if(!prior||calculate(h).scores.some((x,i)=>x!==scores[i]))inferScores(h,scores,warnings)
  readNotes(h,sheet,old,fields,notes,warnings)
  if(!old||JSON.stringify([sheet.skills,sheet.saves,getText(sheet,'prof')])!==JSON.stringify([old.skills,old.saves,getText(old,'prof')]))
    readProf(h,sheet)
  importItems(h,sheet,old)
  const current=calculate(h)
  for(const [key,field] of Object.entries(combatFields)){
    const n=number(sheet.vitality?.[field])
    if(n===undefined||n===current[key])continue
    const delta=Math.round(n-current[key]+(h.adjustments[key]||0))
    if(delta)h.adjustments[key]=delta
    else delete h.adjustments[key]
  }
  const maxHp=calculate(h).hp
  h.damage=maxHp-(number(sheet.vitality?.['hp-current'])??maxHp)
  h.temp=number(sheet.vitality?.['hp-temp'])??0
  readSpells(h,file,sheet,prior,notes,warnings)
  readCounters(h,sheet)
  if(Object.keys(h.adjustments).length)warnings.push('Отличия от авторасчёта сохранены в поправках LSS. Их можно сбросить на листе.')
  if(!prior)warnings.push('Перенесены данные листа. Проверьте классовые выборы и способности из дополнений.')
  h.notes=unique([h.notes,...notes].filter(Boolean)).join('\n\n')
  if(Object.entries(h).some(([k,v])=>k!=='portrait'&&typeof v==='string'&&v.length>6000)||h.resources.length>50)
    warnings.push('Объём текста или ресурсов превышает лимит Кузницы. Часть данных будет обрезана. Сохраните исходный файл.')
  return {hero:readHero(h),warnings,missing:[]}
}

export function importFile(raw,resolved){
  const file=JSON.parse(raw.replace(/^\uFEFF/,''))
  if(file?.version===1&&file.job!==undefined)return {hero:readHero(file),native:true}
  return fromLss(file,resolved)
}
