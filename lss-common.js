import {codes,clamp,physical,skills,skillStat,skillLabel,passiveSkills,coinRates,isDead} from './rules.js'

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
const bio={personality:'hook',flaws:'weakness',quests:'reason',background:'past',appearance:'appearance',features:'notes'}
const slotKey=i=>'slots-'+(i+1)
const checkKey=(i,j)=>'level-'+(i+1)+'-slot-'+j

function makeText(name,lines,compat=true){
  const content=lines.flatMap(line=>String(line).split(/\r?\n/)).map(text=>text?
    {type:'paragraph',content:[{type:'text',text}]}:{type:'paragraph'})
  if(!content.length)content.push({type:'paragraph'})
  return {value:{...compat&&{id:uid('hover-toolbar-'+name)},data:{type:'doc',content}},size:9}
}

function makeResources(d,text,compat){
  const resources={},nodes=[]
  for(const r of d.resources){
    if(r.key==='hitDice'||!compat&&(r.die||r.key==='pact')||/^(slot|pact)\d+$/.test(r.key))continue
    const id=uid('resource'),location='traits'
    const short=r.reset==='short'
    resources[id]={id,name:r.name,current:r.left,...compat&&{resolvedMax:r.max},maxExpr:String(r.max),location,
      notes:r.recovery||(r.reset==='one'?'+1 за Короткий отдых':''),notesVisibility:false,
      ...(r.reset==='manual'?{isShortRest:false,isLongRest:false}:short?{isShortRest:true,icon:'short-rest'}:{isLongRest:true,icon:'long-rest'})}
    nodes.push({type:'resource',attrs:{id,textName:location}})
  }
  text.traits.value.data.content.unshift(...nodes)
  return resources
}

function exportAttacks(d,compat){
  return d.attacks.map(a=>{
    const bonus=compat?a.bonus:a.attack-d.mods[a.stat]-(a.trained?d.pb:0)
    return {id:uid('weapon'),name:field(a.name),...compat&&{mod:field((a.attack>=0?'+':'')+a.attack)},dmg:field(a.damage),
      ability:codes[a.stat]||'none',isProf:a.trained,dmgType:field(a.type),notes:field(compat?a.notes:a.notes||''),
      ...(bonus?{modBonus:field(bonus)}:{})}
  })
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
  return number(sheet.level)??number(inTitle?.[1])??number(file.level)??number(file.forge24?.level)??number(file.forge14?.level)??1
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
const cleanLabel=raw=>raw.replace(/\s*[\[(].*$/,'').replace(/\s+\d+\s*(?:ур\.?)?$/i,'')
function matchIndex(key,items,raw,id){
  const cleaned=cleanLabel(raw)
  const exact=items.findIndex(x=>norm(x.name)===norm(cleaned))
  if(exact>=0)return exact
  const value=norm(aliases[key]?.[norm(raw)]||aliases[key]?.[norm(cleaned)]||cleaned)
  const byName=items.findIndex(x=>norm(x.name)===value||x.id&&norm(x.id.replace(/^\d+-/,''))===value)
  return byName>=0||!id?byName:items.findIndex(x=>x.id&&norm(x.id.replace(/^\d+-/,''))===norm(id.split(':').pop()))
}
// An explicit list such as "Воин 2 / Волшебник 3" conveys counts, not the order of level gains.
function classList(raw,classes){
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

function money(sheet){
  if(!sheet.coins)return
  const values=Object.entries(coinRates).map(([k,rate])=>[number(sheet.coins[k]),rate])
  if(values.every(([n])=>n===undefined))return number(sheet.coins.total)
  return values.reduce((sum,[n,rate])=>sum+Math.round((n||0)*rate),0)/100
}
function spellList(file,sheet,old,byCard,byTitle){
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
function slotUse(slots,before,index,max){
  const checks=Array.from({length:max},(_,j)=>checkKey(index,j)).filter(k=>typeof slots[k]?.isChecked==='boolean')
  const filled=number(slots[slotKey(index)].filled)
  // LSS editors may update just the checkboxes or just the aggregate count.
  const useChecks=checks.length&&(filled==null||checks.some(k=>slots[k].isChecked!==before?.[k]?.isChecked))
  return useChecks?checks.filter(k=>slots[k].isChecked).length:filled??0
}

function writeSlots(slots,level,value,filled){
  slots[slotKey(level)]={value,filled}
  for(let n=0;n<value;n++)slots[checkKey(level,n)]={isChecked:n<filled}
}

function buildSheet({h,d,info,lines,makeMagic,coins,training,shieldBonus,hitDice,speed,hasCaster,edition}){
  // The older 2024 exporter also writes derived UI fields. Keep its file
  // shape intact. New files follow longstoryshort.app/schema/v1/character.json.
  const compat=edition==='2024'
  const numeric=n=>field(compat?n:String(n))
  const multi=!compat&&d.jobs.length>1?Object.fromEntries(d.resources.filter(r=>r.die)
    .map(r=>['d'+r.die,{max:r.max,current:r.left}])):{}
  const {c,prof}=d,auraBonus=d.auraBonus||0
  const stats={},saves={},skillData={},bonuses=[]
  function modifier(label,target,value){
    if(value)bonuses.push({id:uid('bonus'),label,target,expr:String(value),source:{kind:'user'},mode:'add',priority:20,kind:'modifier'})
  }
  codes.forEach((name,i)=>{
    stats[name]={name,score:d.scores[i]}
    saves[name]={name,isProf:d.saveProfs.includes(i)}
    modifier('Аура защиты','save.'+name,auraBonus)
    modifier('Спасбросок','save.'+name,d.saves[i]-d.mods[i]-(saves[name].isProf?d.pb:0)-auraBonus)
  })
  for(const skill of skills){
    const name=skillKeys[skill]
    const isProf=prof.expert.includes(skill)?2:prof.trained.includes(skill)?1:0
    skillData[name]={name,baseStat:codes[skillStat[skill]],...(isProf?{isProf}:{})}
    modifier('Умения класса · '+skillLabel(skill),'skill.'+name,d.skillBonus[skill]-d.mods[skillStat[skill]]-isProf*d.pb)
  }
  passiveSkills.forEach((s,i)=>modifier('Пассивная проверка','passive.'+skillKeys[s],d.passive[i]-10-d.skillBonus[s]))
  const text=Object.fromEntries(Object.entries(lines).map(([key,values])=>[key,makeText(key,values,compat)]))
  if(h.journal){
    let n=4
    while(text['notes-'+n])n++
    text['notes-'+n]={...makeText('notes-'+n,[h.journal],compat),customLabel:'Заметки Кузницы'}
  }
  const magic=makeMagic(h,d,text)
  const inner={
    jsonType:'character',template:'default',name:field(h.name),info,
    subInfo:named(Object.fromEntries(Object.keys(physical).map(k=>[k,h[k]]))),
    stats,saves,skills:skillData,proficiency:d.pb,prof:training,
    vitality:{'hp-max':field(d.hp),'hp-current':field(d.hp-h.damage),'hp-temp':field(h.temp),
      'hp-dice-current':field(hitDice),'hp-dice-multi':multi,
      ...compat&&{'hp-max-con-bonus':field(0)},'hit-die':field('d'+c.die),speed:field(String(speed)),
      ac:numeric(d.ac-shieldBonus),initiative:numeric(d.initiative),shield:{value:d.shield,mod:String(shieldBonus)},darkvision:field(d.dark),
      isDying:h.damage===d.hp&&!isDead(h,d)&&h.deathSuccesses<3,deathFails:h.deathFails,deathSuccesses:h.deathSuccesses},
    text,coins,resources:makeResources(d,text,compat),spellsInfo:magic.spellsInfo,spells:magic.standard,spellsPact:magic.pact,
    ...compat&&hasCaster&&{casterClass:field(c.name)},
    bonuses,...compat&&{bonusesSkills:{},bonusesStats:{},weapons:{}},weaponsList:exportAttacks(d,compat),
    attunementsList:(h.attunements||[]).map(a=>({id:uid('attunement'),checked:a.checked,value:a.name})),
    conditions:h.conditions,exhaustion:h.exhaustion,...compat&&{wizardStep:'initial',isDefault:true},
    inspiration:h.inspiration,createdAt:new Date().toISOString()
  }
  const disabledBlocks={_id:crypto.randomUUID().replaceAll('-','').slice(0,24)}
  for(const side of ['left','right'])for(const section of ['info','subinfo','notes'])disabledBlocks[section+'-'+side]=[]
  return {jsonType:'character',version:'2',edition,sheetEdition:edition,tags:[],rooms:[],disabledBlocks,
    linkAccess:'none',spells:magic.cards,data:JSON.stringify(inner),lastWriterSessionId:uid('sheet')}
}

export {skillKeys,unique,field,named,norm,bio,slotKey,makeText,buildSheet,writeSlots,slotUse,
  plain,val,string,number,sheetNumbers,same,sheetLevel,getText,splitList,list,matchIndex,cleanLabel,classList,money,spellList}
