import {orders,transcend,apparitions} from './pf2-discipline-data.js'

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
    case 'runesmith':return {runes:list(b.runes,16),etched:list(b.etched,6),traces:list(b.traces,6),
      older:cap(b.older,6),selected:name(b.selected),invoke:ids(b.invoke,Array.from({length:12},(_,i)=>String(i)),2)}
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
export const activeRunes=b=>[...b.etched,...b.traces]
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
  if(h.profession==='runesmith'){
    const capacity=runeCapacity(h,feats)
    b.runes=[...new Set(b.runes.filter(Boolean))].slice(0,capacity.total)
    b.etched=b.etched.filter(k=>b.runes.includes(k)).slice(0,capacity.etched)
    b.traces=b.traces.filter(k=>b.runes.includes(k))
    b.older=Math.min(b.traces.length,b.older)
    if(!b.runes.includes(b.selected))b.selected=b.runes[0]||''
    b.invoke=b.invoke.filter(k=>Number(k)<activeRunes(b).length)
  }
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
  orderThrall:{job:'necromancer',name:'Команда трэллу',cost:1},
  consumeThrall:{job:'necromancer',name:'Поглощение трэлла',cost:0},
  returnThrall:{job:'necromancer',name:'Неизбежное возвращение',cost:0,reaction:true}
}
export function disciplineActions(h){
  const b=h.battle
  switch(h.profession){
    case 'commander':return [...b.ready]
    case 'exemplar':return ['shiftSpark',...(!h.log.length&&h.turn===1?['firstSpark']:[]),...(b.spark?[transcend[b.spark][0]]:[])]
    case 'runesmith':return ['trace','traceFar','invoke']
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
  if(id==='invoke')return !!b.invoke.length
  if(id==='trace'||id==='traceFar')return !!b.selected&&b.traces.length<6
  if(id==='returnThrall')return b.thralls<99
  if(id==='orderThrall')return b.thralls>0
  if(id==='consumeThrall')return b.thralls>0&&!b.consumed
  return true
}
function snapshot(b){
  return {etched:[...b.etched],traces:[...b.traces],older:b.older,invoke:[...b.invoke]}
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
      m.names=b.invoke.map(k=>activeRunes(b)[k])
      const offset=b.etched.length
      b.etched=b.etched.filter((_,i)=>!b.invoke.includes(String(i)))
      b.traces=b.traces.filter((_,i)=>!b.invoke.includes(String(offset+i)))
      b.older-=b.invoke.filter(k=>Number(k)>=offset&&Number(k)<offset+b.older).length
      b.invoke=[]
    }else{
      m.names=[b.selected]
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
    const prev=disciplineState('runesmith',a.before||{})
    prev.etched=prev.etched.filter(k=>h.battle.runes.includes(k)).slice(0,runeLimit(h))
    prev.traces=prev.traces.filter(k=>h.battle.runes.includes(k))
    prev.older=Math.min(prev.older,prev.traces.length)
    prev.invoke=prev.invoke.filter(k=>Number(k)<activeRunes(prev).length)
    m.before=snapshot(prev)
    m.names=list(a.names,2).filter(k=>h.battle.runes.includes(k))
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
    b.traces=end?[]:b.traces.slice(b.older)
    b.older=b.traces.length
    b.invoke=[]
  }
}
export function restDiscipline(h,day=false){
  const b=h.battle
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
  if(h.profession==='runesmith')return h.striking&&w.category!=='unarmed'?(1+h.striking)*tier:0
  if(h.profession!=='exemplar')return 0
  const spirit=rank>=2?rank*tier:0
  const k=activeIkon(h)
  const match=k==='db/ndSCXO9Dg57fmZIY'&&(['spear','polearm'].includes(w.group)||w.name.includes('посох'))||
    k==='db/o8Q7wWx2oKvKMi1s'&&['sword','knife'].includes(w.group)||
    k==='db/jpS7wcMnBXK1rS4J'&&['club','hammer'].includes(w.group)
  return spirit+(match?2*(h.striking+1):0)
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
