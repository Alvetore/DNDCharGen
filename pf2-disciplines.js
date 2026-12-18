import {orders,transcend,apparitions} from './pf2-discipline-data.js'
import {runeByName,runeName,tattooFeat,flyFree,shades,fluency,isMark,markIssue,limitedMark} from './pf2-runes.js'
import {wellspring} from './pf2-magic-conditions.js'
import {magic} from './pf2-tables.js'

export const grave={create:'db/1JaRoJvlf8EPvnnD',charge:'db/NWDTNTpfPEc821pu',bomb:'db/cg1l2AxBenLU6JFE'}
export const paths={puppeteer:'db/vt0idZAV9EDD1UN1',reaper:'db/u9U4ySRgjX77gwsq'}
const cap=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
const ids=(raw,options,n)=>Array.isArray(raw)?[...new Set(raw.slice(0,n).filter(k=>typeof k==='string'&&options.includes(k)))]:[]
const name=v=>typeof v==='string'?v.trim().slice(0,48):''
const list=(v,n)=>Array.isArray(v)?v.slice(0,n).map(name):[]
const options=Object.keys(orders),ikons=Object.keys(transcend),spirits=Object.keys(apparitions)
export const disciplines=['commander','exemplar','runesmith','necromancer','animist']
export const activeIkon=h=>h.profession==='exemplar'?h.battle.spark:''
export const stages=[7,15,19]
export function disciplineState(job,b){
  switch(job){
    case 'commander':return {folio:ids(b.folio,options,13),ready:ids(b.ready,options,6),
      used:ids(b.used,options,options.length).filter(k=>orders[k][3]),banner:b.banner!==false}
    case 'exemplar':return {others:ids(b.others,ikons,3),spark:ikons.includes(b.spark)?b.spark:'',to:ikons.includes(b.to)?b.to:''}
    case 'animist':return {others:ids(b.others,spirits,3)}
    case 'runesmith':return {runes:list(b.runes,16).map(runeName),etched:list(b.etched,6).map(runeName),traces:list(b.traces,6).map(runeName),
      ...(Array.isArray(b.reserve)?{reserve:list(b.reserve,16).map(runeName)}:{}),
      ...(Array.isArray(b.reserveEtched)?{reserveEtched:list(b.reserveEtched,6).map(runeName)}:{}),
      tattoo:runeName(name(b.tattoo)),faded:b.faded===true,fluentUsed:b.fluentUsed===true,
      cooling:list(b.cooling,4).map(runeName).filter(limitedMark),
      accent:runeName(name(b.accent)),onto:name(b.onto),
      signs:Object.fromEntries(Object.entries(b.signs||{}).filter(([id])=>/^(?:[et][0-5]|body)$/.test(id))
        .map(([id,s])=>[id,{name:runeName(name(s?.name)),older:s?.older===true}])),
      older:cap(b.older,6),selected:runeName(name(b.selected)),invoke:ids(b.invoke,Array.from({length:13},(_,i)=>String(i)),2)}
    case 'necromancer':return {method:b.method==='reaper'?'reaper':'puppeteer',thralls:cap(b.thralls,99),consumed:b.consumed===true,
      immediate:b.immediate===true,sacrifice:b.sacrifice===true}
    default:return {}
  }
}
export function commandSlots(h,feats){
  const tier=stages.filter(n=>h.level>=n).length
  const bonus=feats.includes('db/7CbjQCIEiGRp9Q2n')?2:0
  return {levels:[...Array(5).fill(1),...stages.slice(0,tier).flatMap(n=>[n,n]),...Array(bonus).fill(h.level)],count:3+tier}
}
export const runeLimit=h=>2+Math.floor((h.level-1)/4)
export function runeCapacity(h,feats){
  const etched=runeLimit(h)
  const any=2*etched+Number(feats.includes('db/C3Tt3ciAZiAFTyOe')) // Living Lexicon
  const known=any+(feats.includes('db/whpgUz2YV7hWeIRY')?2:0) // Expanded Glossary
  const total=known+Number(feats.includes('db/Y5yPsY9qhLiHE87e')) // Forge New Word
  return {etched,any,known,total}
}
// Stable targets for a traced sign, even with repeated copies of one rune.
export function runeGroups(b){
  const rows=[]
  const add=(id,name,mark='')=>{
    if(isMark(name))return
    const sign=mark||b.signs?.[id]?.name||''
    rows.push({id,name,mark:sign,label:sign?name+' + '+sign:name})
  }
  b.etched.forEach((name,i)=>{
    const sign=b.etched[i+1]
    add('e'+i,name,isMark(sign)&&!markIssue(name,sign)?sign:'')
  })
  b.traces.forEach((name,i)=>add('t'+i,name))
  if(b.tattoo&&!b.faded&&!b.inactiveTattoo)add('body',b.tattoo)
  return rows
}
export const activeRunes=b=>runeGroups(b).map(row=>row.label)
export function signAvailable(b,mark){
  return b.runes.includes(mark)&&isMark(mark)&&(!limitedMark(mark)||
    !b.cooling.includes(mark)&&!runeGroups(b).some(r=>r.mark===mark))
}
export const canPair=b=>b.shades||b.fluent&&!b.fluentUsed
function normalizeSigns(b){
  for(const [id,s] of Object.entries(b.signs)){
    const row=runeGroups(b).find(r=>r.id===id)
    if(!row||row.mark!==s.name||!b.runes.includes(s.name)||markIssue(row.name,s.name))delete b.signs[id]
  }
  if(!canPair(b)||!signAvailable(b,b.accent)||markIssue(b.selected,b.accent))b.accent=''
  if(!runeGroups(b).some(r=>r.id===b.onto&&!r.mark&&!markIssue(r.name,b.selected)))b.onto=''
}
// Reserved slots retain their position, including repeated etchings. Spending
// a lower slot must not free a higher one while the character is downleveled.
function originalSlots(active,reserve,max){
  const slots=reserve.slice(0,max)
  let i=0
  for(const name of active){
    while(slots[i])i++
    if(i===max)break
    slots[i++]=name
  }
  return slots
}
export function runeSelection(b,level,capacity){
  const runes=[],reserve=[]
  const all=originalSlots(b.runes,b.reserve||[],16)
  let known=0,high=0
  for(const [i,name] of all.entries()){
    if(!name||runes.includes(name)||reserve.includes(name))continue
    const rune=runeByName.get(name)
    if(rune?.level>level||runes.length>=capacity.total||rune&&known>=capacity.known||rune?.level>9&&high>=capacity.any){
      while(reserve.length<i)reserve.push('')
      reserve.push(name)
      continue
    }
    runes.push(name)
    if(rune)known++
    if(rune?.level>9)high++
  }
  return {runes,reserve}
}
function normalizeRunes(b,level,capacity,feats){
  const {runes,reserve}=runeSelection(b,level,capacity)
  b.shades=feats.includes(shades)
  b.fluent=feats.includes(fluency)
  b.inactiveTattoo=!feats.includes(tattooFeat)||!runes.includes(b.tattoo)||isMark(b.tattoo)
  const before=activeRunes(b)
  const etched=[],reserveEtched=[]
  const slots=originalSlots(b.etched,b.reserveEtched||[],6)
  for(const [i,name] of slots.entries()){
    if(!name)continue
    if(i<capacity.etched&&runes.includes(name)&&(!isMark(name)||!markIssue(slots[i-1],name)&&etched.at(-1)===slots[i-1]&&!reserveEtched[i-1]))etched.push(name)
    else if(runes.includes(name)||reserve.includes(name)){
      while(reserveEtched.length<i)reserveEtched.push('')
      reserveEtched.push(name)
    }
  }
  const available=name=>runes.includes(name)
  const trace=name=>available(name)&&!isMark(name)
  const traces=b.traces.filter(trace)
  const older=b.traces.slice(0,b.older).filter(trace).length
  // An index can now point at another copy. Never invoke a different rune.
  if(etched.length!==b.etched.length||traces.length!==b.traces.length||etched.some((name,i)=>name!==b.etched[i])){
    b.invoke=[]
    b.signs={}
  }
  Object.assign(b,{runes,etched,traces,older})
  if(reserve.length)b.reserve=reserve
  else delete b.reserve
  if(reserveEtched.length)b.reserveEtched=reserveEtched
  else delete b.reserveEtched
  if(!available(b.selected))b.selected=runes[0]||''
  normalizeSigns(b)
  const after=activeRunes(b)
  b.invoke=b.invoke.filter(k=>after[k]&&after[k]===before[k])
}
const complete=(selected,pool,n)=>[...new Set([...selected.filter(k=>pool.includes(k)),...pool])].slice(0,n)
export function normalizeDiscipline(h,c,feats){
  const b=h.battle,n=h.level
  if(h.profession==='commander'){
    const {levels,count}=commandSlots(h,feats)
    const result=[]
    for(const level of levels){
      const eligible=k=>orders[k][2]<=level&&!result.includes(k)
      result.push(b.folio.find(eligible)||options.find(eligible))
    }
    b.folio=result
    b.ready=complete(b.ready,result,count)
  }
  if(h.profession==='runesmith')normalizeRunes(b,h.level,runeCapacity(h,feats),feats)
  if(['exemplar','animist'].includes(h.profession)){
    const exemplar=h.profession==='exemplar'
    const size=exemplar?2+Number(feats.includes('db/z8ZtBvlXQ4VGCpJr')):1+Number(n>=7)+Number(n>=15)
    const main=c.chosen[0][0]
    b.others=complete(b.others,(exemplar?ikons:spirits).filter(k=>k!==main),size)
    if(exemplar){
      if(b.spark!==main&&!b.others.includes(b.spark))b.spark=''
      if(b.to!==main&&!b.others.includes(b.to))b.to=''
    }
  }
}
export function selectDiscipline(h,c,key,i,v){
  const b=h.battle
  if(['folio','ready','others'].includes(key)&&Array.isArray(b[key])&&Number.isInteger(i)&&i>=0&&i<b[key].length){
    if(h.log.length||b[key].includes(v))return
    const available=key==='folio'?options:key==='ready'?b.folio:h.profession==='animist'?spirits:ikons
    if(available.includes(v))b[key][i]=v
  }else if(key==='primary'&&h.profession==='animist'&&!h.log.length&&b.others.includes(v)){
    const tag=c.paths[0][0]
    b.others[b.others.indexOf(v)]=h.paths[tag]
    h.paths[tag]=v
  }else if(key==='to'&&h.profession==='exemplar'&&[c.chosen[0][0],...b.others,''].includes(v))b.to=v
  else if(key==='selected'&&h.profession==='runesmith'&&b.runes.includes(v))b.selected=v
  else if(key==='accent'&&h.profession==='runesmith'&&(!v||canPair(b)&&signAvailable(b,v)&&!markIssue(b.selected,v)))b.accent=v
  else if(key==='onto'&&h.profession==='runesmith')b.onto=v
  else if(key==='invoke'&&h.profession==='runesmith'&&activeRunes(b).some((_,j)=>String(j)===v)){
    b.invoke=b.invoke.includes(v)?b.invoke.filter(x=>x!==v):[...b.invoke,v].slice(-2)
  }else if(key==='method'&&h.profession==='necromancer'&&!h.log.length&&Object.hasOwn(paths,v))b.method=v
  else if(key==='thralls'&&h.profession==='necromancer'&&!h.log.length)b.thralls=cap(v,99)
  else if(['banner','immediate','sacrifice'].includes(key)&&Object.hasOwn(b,key))b[key]=!b[key]
}
export const disciplineMoves={
  ...Object.fromEntries(Object.entries(orders).map(([k,[name,cost]])=>[k,{name,cost,job:'commander'}])),
  ...Object.fromEntries(Object.values(transcend).map(([k,name,cost])=>[k,{name,cost,job:'exemplar'}])),
  shiftSpark:{job:'exemplar',name:'Перенести искру',cost:1},firstSpark:{job:'exemplar',name:'Искра при инициативе',cost:0},
  trace:{job:'runesmith',name:'Начертить рядом',cost:1},traceFar:{job:'runesmith',name:'Начертить до 30 фт.',cost:2},
  invoke:{job:'runesmith',name:'Призвать руны',cost:1},
  flyFree:{job:'runesmith',name:'Татуировка · конус 15 фт.',cost:1},
  orderThrall:{job:'necromancer',name:'Команда трэллу',cost:1},
  consumeThrall:{job:'necromancer',name:'Поглощение трэлла',cost:0},
  returnThrall:{job:'necromancer',name:'Неизбежное возвращение',cost:0,reaction:true}
}
export function disciplineActions(h){
  const b=h.battle
  switch(h.profession){
    case 'commander':return [...b.ready]
    case 'exemplar':return ['shiftSpark',...(!h.log.length&&h.turn===1?['firstSpark']:[]),...(b.spark?[transcend[b.spark][0]]:[])]
    case 'runesmith':return ['trace','traceFar','invoke',...(Object.values(h.picks).includes(flyFree)?['flyFree']:[])]
    case 'necromancer':return ['orderThrall',...(b.method==='puppeteer'?['consumeThrall']:[]),...(h.level>=3?['returnThrall']:[])]
    default:return []
  }
}
export function disciplineAllowed(h,id,spark=h.battle.spark,to=h.battle.to){
  const b=h.battle
  if(orders[id])return !b.used.includes(id)
  if(h.profession==='exemplar'){
    if(to===spark)return false
    if(id==='firstSpark')return !h.log.length&&h.turn===1
    if(id==='shiftSpark')return !h.log.some(x=>x.id==='shiftSpark')
    return !h.log.some(x=>x.spark!==undefined&&x.id!=='shiftSpark'&&x.id!=='firstSpark')
  }
  if(id==='invoke')return !!b.invoke.length&&b.invoke.every(k=>runeGroups(b)[k])
  if(id==='flyFree')return !!b.tattoo&&!b.inactiveTattoo&&!b.faded&&b.traces.length<6&&Object.values(h.picks).includes(flyFree)
  if(id==='trace'||id==='traceFar'){
    if(isMark(b.selected))return signAvailable(b,b.selected)&&runeGroups(b).some(r=>r.id===b.onto&&!r.mark&&!markIssue(r.name,b.selected))
    return !!b.selected&&b.traces.length<6&&(!b.accent||canPair(b)&&signAvailable(b,b.accent)&&!markIssue(b.selected,b.accent))
  }
  if(id==='returnThrall')return b.thralls<99
  if(id==='orderThrall')return b.thralls>0
  if(id==='consumeThrall')return b.thralls>0&&!b.consumed
  return true
}
function snapshot(b){
  return {etched:[...b.etched],traces:[...b.traces],older:b.older,invoke:[...b.invoke],signs:{...b.signs},
    faded:b.faded,fluentUsed:b.fluentUsed,cooling:[...b.cooling],accent:b.accent,onto:b.onto}
}
function removeRunes(b,drop){
  const signs={}
  for(const [field,prefix] of [['etched','e'],['traces','t']]){
    const kept=[]
    for(const [i,name] of b[field].entries()){
      const id=prefix+i
      if(drop.has(id))continue
      if(b.signs[id])signs[prefix+kept.length]=b.signs[id]
      kept.push(name)
    }
    b[field]=kept
  }
  if(drop.has('body'))b.faded=true
  else if(b.signs.body)signs.body=b.signs.body
  b.signs=signs
  b.onto=''
  b.invoke=[]
}
export function useDiscipline(h,id){
  const m={id},b=h.battle
  if(orders[id]){
    if(orders[id][3])b.used.push(id)
  }else if(h.profession==='exemplar'){
    m.spark=b.spark
    m.to=b.to
    b.spark=b.to
    b.to=m.spark
  }else if(h.profession==='runesmith'){
    m.before=snapshot(b)
    if(id==='invoke'){
      const groups=runeGroups(b),selected=b.invoke.map(k=>groups[k]),drop=new Set()
      m.names=selected.map(r=>r.label)
      for(const {id,mark} of selected){
        drop.add(id)
        const i=Number(id.slice(1))
        if(id[0]==='e'&&isMark(b.etched[i+1]))drop.add('e'+(i+1))
        if(id[0]==='t'&&i<m.before.older)b.older--
        if(limitedMark(mark))b.cooling.push(mark)
      }
      removeRunes(b,drop)
    }else if(id==='flyFree'){
      m.names=[b.tattoo]
      removeRunes(b,new Set(['body']))
      b.traces.push(b.tattoo)
    }else if(isMark(b.selected)){
      b.signs[b.onto]={name:b.selected,older:false}
      m.names=[runeGroups(b).find(r=>r.id===b.onto).label]
      b.onto=''
    }else{
      if(b.accent){
        b.signs['t'+b.traces.length]={name:b.accent,older:false}
        if(!b.shades)b.fluentUsed=true
      }
      m.names=[b.selected+(b.accent?' + '+b.accent:'')]
      b.accent=''
      b.invoke=[]
      b.traces.push(b.selected)
    }
  }else if(id==='consumeThrall'){
    b.thralls--
    b.consumed=true
    h.magic.focusUsed--
  }else if(id==='returnThrall'){
    h.reaction=false
    b.thralls=Math.min(99,b.thralls+1)
  }
  return m
}
export function readDiscipline(h,a){
  const m={id:a.id}
  if(h.profession==='commander'&&!h.battle.ready.includes(a.id))return
  if(h.profession==='exemplar'){
    const held=['',h.paths['exemplar-ikon'],...h.battle.others]
    if(!held.includes(a.spark)||!held.includes(a.to))return
    if(a.id!=='firstSpark'&&a.id!=='shiftSpark'&&transcend[a.spark]?.[0]!==a.id)return
    if(!disciplineAllowed(h,a.id,a.spark,a.to))return
    m.spark=a.spark
    m.to=a.to
  }
  if(h.profession==='runesmith'){
    if(!disciplineActions(h).includes(a.id))return
    const prev=disciplineState('runesmith',a.before||{})
    Object.assign(prev,{fluent:h.battle.fluent,shades:h.battle.shades,tattoo:h.battle.tattoo,inactiveTattoo:h.battle.inactiveTattoo,runes:h.battle.runes,selected:h.battle.selected})
    prev.etched=prev.etched.filter(k=>h.battle.runes.includes(k)).slice(0,runeLimit(h))
    prev.traces=prev.traces.filter(k=>!isMark(k)&&h.battle.runes.includes(k))
    normalizeSigns(prev)
    prev.older=Math.min(prev.older,prev.traces.length)
    prev.invoke=prev.invoke.filter(k=>Number(k)<activeRunes(prev).length)
    m.before=snapshot(prev)
    m.names=Array.isArray(a.names)?a.names.slice(0,2).filter(s=>typeof s==='string'&&s.length<=100&&
      (prev.runes.includes(s)||prev.runes.some(k=>s.startsWith(k+' + ')&&prev.runes.includes(s.slice(k.length+3))))):[]
  }
  if(a.id==='returnThrall'){
    if(h.level<3)return
    h.reaction=false
  }
  if(a.id==='consumeThrall'&&(!h.battle.consumed||h.battle.method!=='puppeteer'))return
  return m
}
export function undoDiscipline(h,m){
  const b=h.battle
  if(orders[m.id])b.used=b.used.filter(k=>k!==m.id)
  if(m.spark!==undefined){b.spark=m.spark;b.to=m.to}
  if(m.before)Object.assign(b,m.before)
  if(m.id==='consumeThrall'){b.thralls=Math.min(99,b.thralls+1);b.consumed=false;h.magic.focusUsed++}
  if(m.id==='returnThrall'){b.thralls=Math.max(0,b.thralls-1);h.reaction=true}
}
export function tickDiscipline(h,end=false){
  const b=h.battle
  if(h.profession==='runesmith'){
    const drop=new Set(b.traces.slice(0,end?b.traces.length:b.older).map((_,i)=>'t'+i))
    removeRunes(b,drop)
    for(const [id,s] of Object.entries(b.signs)){
      if(end||s.older)delete b.signs[id]
      else b.signs[id]={...s,older:true}
    }
    b.older=b.traces.length
    b.invoke=[]
  }
}
export function restDiscipline(h,day=false){
  const b=h.battle
  if(h.profession==='runesmith'){
    b.cooling=[]
    b.fluentUsed=false
    if(day)b.faded=false
  }
  if(h.profession==='commander')b.used=day?[]:b.used.filter(k=>orders[k][3]==='day')
  if(day&&h.profession==='necromancer'){b.thralls=0;b.consumed=false}
}

export function attuned(h){
  if(h.profession!=='animist')return []
  const primary=h.paths['animist-apparition']
  return [primary,...h.battle.others].filter(k=>Object.hasOwn(apparitions,k))
}
export function spiritMagic(h){
  const ranks=[],pool=new Set()
  for(let rank=1;rank<=Math.ceil(h.level/2);rank++){
    ranks.push(rank)
    if(h.level>=Math.max(10,2*rank+3))ranks.push(rank)
  }
  for(const key of attuned(h)){
    const [,keys]=apparitions[key]
    for(const k of keys.slice(0,Math.ceil(h.level/2)+1))pool.add(k)
  }
  if(h.level>=19)pool.add('db/ckUOoqOM7Kg7VqxB')
  if(h.classArchetype===wellspring){
    const cantrips=[...pool].filter(k=>!magic[k][1])
    const omitted=cantrips.includes(h.magic?.omitted)?h.magic.omitted:cantrips.at(-1)
    pool.delete(omitted)
    return {ranks:ranks.filter((rank,i)=>ranks.indexOf(rank)!==i),pool:[...pool],cantrips,omitted}
  }
  return {ranks,pool:[...pool]}
}
export function classLore(h,level=h.level){
  const bonus=1+Number(level>=3)+Number(level>=7)+Number(level>=15)
  if(h.profession==='commander')return [['Знание · Военное дело',bonus]]
  if(h.profession==='necromancer')return [['Знание · Нежить',bonus]]
  return [...new Set(attuned(h).flatMap(k=>apparitions[k][0]))].map(k=>['Знание · '+k,1])
}
export function disciplineBonus(h,w,rank){
  const n=h.level,tier=Number(n>=7)+Number(n>=15)
  if(h.profession==='runesmith')return h.striking&&!w.consumable&&w.category!=='unarmed'?w.dice*tier:0
  if(h.profession!=='exemplar')return 0
  const spirit=rank>=2?rank*tier:0
  const k=activeIkon(h)
  const match=k==='db/ndSCXO9Dg57fmZIY'&&(['spear','polearm'].includes(w.group)||w.name.includes('посох'))||
    k==='db/o8Q7wWx2oKvKMi1s'&&['sword','knife'].includes(w.group)||
    k==='db/jpS7wcMnBXK1rS4J'&&['club','hammer'].includes(w.group)
  return spirit+(match?2*w.dice:0)
}
export function payGrave(h,m){
  const b=h.battle
  let delta=0
  if(m.key===grave.create){
    const proliferation=b.method==='puppeteer'&&!h.log.some(x=>x.key===grave.create)
    delta=Math.min(99-b.thralls,(b.immediate?1:2)+Number(proliferation))
    if(b.immediate)m.immediate=true
  }
  if(m.key===grave.bomb||m.key===grave.charge&&b.sacrifice)delta=-1
  if(delta){b.thralls+=delta;m.thralls=delta}
}
