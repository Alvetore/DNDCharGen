import {tacticState,tactics,tacticMoves,tacticAllowed} from './pf2-tactics.js'
import {abilities} from './pf2-play.js'
import {talents} from './pf2-effects.js'
import {disciplines,disciplineState,disciplineMoves,disciplineActions,disciplineAllowed,disciplineBonus,grave} from './pf2-disciplines.js'
import {familiarHas} from './pf2-bonds.js'
import {curses} from './pf2-tables.js'
import {curseLimit,isHealing} from './pf2-spellcasting.js'

// Class state that survives the end of the turn. Per-turn uses are derived from the log.
const bounded=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
export function battleState(job,s={}){
  switch(job){
    case 'barbarian':return {animal:bounded(s?.animal,animalAttacks.length-1),rage:bounded(s?.rage,10),lock:bounded(s?.lock,10),temporary:s?.temporary===true&&!!bounded(s?.rage,10),
      instinct:s?.instinct!==false,fatigued:s?.fatigued===true}
    case 'ranger':return {prey:s?.prey===true,other:s?.prey===true&&s?.other===true}
    case 'swashbuckler':return {panache:bounded(s?.panache,2)}
    case 'oracle':return {curse:bounded(s?.curse,4),trance:bounded(s?.trance,10)}
    case 'psychic':return {psyche:s?.strain?0:bounded(s?.psyche,2),strain:bounded(s?.strain,2),ready:s?.ready===true}
    case 'magus':return {discharged:s?.discharged===true}
    case 'alchemist':return {vials:bounded(s?.vials,20),prepared:bounded(s?.prepared,30)}
    default:return disciplines.includes(job)?disciplineState(job,s||{}):tacticState(job,s||{})
  }
}
export const classMoves={
  ...disciplineMoves,
  teamwork:{job:'necromancer',name:'Совместный удар',cost:0,attacks:1},
  ...tactics,
  ...Object.fromEntries(Object.entries(curses).map(([id,[cost,curse]])=>[id,{job:'oracle',name:abilities[id][0],cost,curse}])),
  unleash:{job:'psychic',name:'Раскрытие психики',cost:0},
  rage:{job:'barbarian',name:'Ярость',cost:1},quickRage:{job:'barbarian',name:'Вспыльчивый',cost:0},
  furious:{job:'barbarian',name:'Яростный последний удар',cost:1,attacks:1},
  hunt:{job:'ranger',name:'Выследить добычу',cost:1},swiftHunt:{job:'ranger',name:'Быстрая добыча',cost:0},
  huntedShot:{job:'ranger',name:'Охотничий выстрел',cost:1,attacks:2,double:true,flourish:true},
  flurry:{job:'monk',name:'Шквал ударов',cost:1,attacks:2,double:true,flourish:true},
  bravado:{job:'swashbuckler',name:'Проскочить',cost:1},finisher:{job:'swashbuckler',name:'Уверенный финишер',cost:1,attacks:1},
  riposte:{job:'swashbuckler',name:'Своевременная контратака',cost:0,reaction:true},
  devise:{job:'investigator',name:'Стратагема',cost:1},lead:{job:'investigator',name:'По расследованию',cost:0},
  recharge:{job:'magus',name:'Перезарядить удар',cost:1},
  alchemy:{job:'alchemist',name:'Быстрая алхимия',cost:1}
}
export const animalAttacks=[
  ['Челюсти, рога или хвост',10],['Быстрая атака',6,'agile'],['Челюсти или клыки',8],
  ['Жало',6],['Парирующая атака',4],['Челюсти тираннозавра',8,'deadly-d12'],['Жало осы',4,'deadly-d8']
]
export function unarmed(h,c,w,fist){
  if(h.profession==='exemplar'&&w.category==='simple')return {...w,die:Math.min(12,w.die+2)}
  if(activePath(h,c)==='Animal Instinct'){
    const [name,die,trait]=animalAttacks[h.battle.animal]
    return {...fist,name,die:die+(h.level>=7?2:0),agile:trait==='agile',finesse:false,traits:trait?[trait]:[],ref:c.chosen[0][0]}
  }
  return w===fist&&(h.profession==='monk'||Object.values(h.picks).includes(talents.monk))?{...w,die:6}:w
}
const instincts={
  'Fury Instinct':[3,7,13],'Spirit Instinct':[3,7,13],'Superstition Instinct':[3,7,13],
  'Elemental Instinct':[4,6,12],'Dragon Instinct':[4,8,16],'Giant Instinct':[6,10,18],
  'Ligneous Instinct':[6,10,18],'Decay Instinct':[6,10,18],'Animal Instinct':[2,5,12]
}
const tier=level=>Number(level>=7)+Number(level>=15)
export const canChooseInstinct=path=>Object.hasOwn(instincts,path)&&!['Fury Instinct','Animal Instinct','Superstition Instinct'].includes(path)
export const activePath=(h,c)=>h.battle.rage&&(!canChooseInstinct(c.primary)||h.battle.instinct)?c.primary:''
export function endRage(h,atBoundary=false){
  const b=h.battle
  if(!b.rage)return
  if(b.temporary)h.temp=0
  b.rage=0
  b.temporary=false
  b.lock=h.level>=17?(atBoundary?1:2):10
}
export function endPsyche(b){
  if(b.psyche){b.psyche=0;b.strain=2}
}
export function tickBattle(h,c){
  const b=h.battle
  const decay=activePath(h,c)==='Decay Instinct'?[1,5,10][tier(h.level)]:0
  if(b.lock&&(!b.rage||h.level<17))b.lock--
  if(b.rage===1)endRage(h,true)
  else if(b.rage)b.rage--
  if(b.panache===1)b.panache=0
  if(b.trance)b.trance--
  if(h.profession==='psychic'){
    b.ready=h.log.some(m=>m.id==='cast'&&!m.disrupted)
    if(b.strain)b.strain--
    if(b.psyche===1)endPsyche(b)
    else if(b.psyche)b.psyche--
  }
  return decay
}
export function classSpeed(h){
  if(h.battle.trance)return 5*h.battle.curse
  if(h.profession==='barbarian'){
    const bonus=h.level<3?0:h.battle.rage?10:5
    return bonus
  }
  if(h.profession==='swashbuckler'){
    const steps=1+Math.floor((h.level+1)/4)
    return 5*(h.battle.panache?steps:Math.floor(steps/2))
  }
  return 0
}
export const agileAttack=w=>!w.range&&(w.finesse||w.agile)
export const onPrey=h=>h.battle.prey&&!h.battle.other
export const isFirearm=w=>['firearm','crossbow'].includes(w.group)
export const monastic=(w,feats)=>w.category==='unarmed'||feats.includes('db/YW4FdWgzTwRFneFF')&&w.traits.includes('monk')&&w.category!=='advanced'
export function classRank(h,c,w,feats){
  const base=c.ranks[w.category]||0
  if(h.profession==='fighter'&&h.level>=5&&h.level<19&&h.weaponGroup===w.group)return base+1
  if(h.profession==='monk'&&monastic(w,feats))return Math.max(base,c.ranks.unarmed)
  if(h.profession==='gunslinger'&&isFirearm(w))return 2+Number(h.level>=5)+Number(h.level>=13)-Number(w.category==='advanced')
  return base
}
export function classCombat(h,c,w,rank,feats){
  const n=h.level,b=h.battle,actions=disciplines.includes(h.profession)?disciplineActions(h):tacticMoves(h),path=activePath(h,c)
  if(h.profession==='necromancer'&&b.method==='reaper'&&!w.range&&h.log.at(-1)?.key===grave.create&&!h.log.some(x=>x.id==='teamwork'))actions.push('teamwork')
  let penalty=w.agile?(feats.includes('db/BJKTUGplI9nwhJxg')?3:4):5
  let extra=disciplineBonus(h,w,rank),precision=0,precisionDie=6,finisher=0,strategy=null,plan=null
  const precise=agileAttack(w)
  const finished=h.log.some(m=>m.id==='finisher')
  const usedFlourish=h.log.some(m=>classMoves[m.id]?.flourish||m.id==='sudden')
  if(h.profession==='fighter'||feats.includes('db/NMWXHGWUcZGoLDKb')||feats.includes(talents.reactiveStrike))actions.push('reactive')
  switch(h.profession){
    case 'barbarian':{
      if(!b.rage&&!b.fatigued)actions.push('rage','quickRage')
      if(b.rage&&feats.includes('db/5gnBhockV7O32jTR'))actions.push('furious')
      if(b.rage&&(!w.range||feats.includes('db/5pGMffGKkBTZKvjw')&&w.traits.some(t=>t.startsWith('thrown')))){
        const value=instincts[path]?.[tier(n)]??2
        extra=w.agile?Math.floor(value/2):value
        if(n>=11&&h.turn===1&&h.log[0]?.id==='quickRage'&&!h.log.some(m=>m.damage!==undefined))extra*=2
      }
      break
    }
    case 'ranger':{
      actions.push(n>=19&&!h.log.length?'swiftHunt':'hunt')
      if(!onPrey(h))break
      if(feats.includes('db/c3b7DhnDBC7YEgRG')&&w.range&&w.reload==='0')actions.push('huntedShot')
      if(c.primary==='Flurry')penalty=3-Number(w.agile)-Number(n>=17&&rank>=3)
      if(c.primary==='Precision'){
        const hits=h.log.reduce((sum,m)=>sum+(m.preyHits||0),0)
        precision=preyDice(n,hits)
        precisionDie=8
      }
      break
    }
    case 'monk':
      if(monastic(w,feats)&&!w.range)actions.push('flurry')
      break
    case 'swashbuckler':
      actions.push('bravado')
      if(n>=3)actions.push('riposte')
      if(precise){
        finisher=2+Math.floor((n-1)/4)
        extra=finisher
        actions.push('finisher')
      }
      break
    case 'investigator':{
      plan=h.log.find(m=>m.id==='devise'||m.id==='lead')
      if(!plan)actions.push('devise','lead')
      else if(!plan.skill&&!h.log.some(m=>m.strategic)&&!plan.other){
        const eligible=w.agile||w.finesse||w.range&&!w.traits.some(t=>t.startsWith('thrown'))
        strategy={die:plan.die,intelligence:!!eligible&&!plan.physical}
        if(strategy.intelligence)precision=1+Math.floor((n-1)/4)
      }
      break
    }
    case 'psychic':
      if(b.ready&&!b.psyche&&!b.strain&&!h.log.length)actions.push('unleash')
      break
    case 'oracle':
      for(const key of new Set([...c.grants.map(x=>x[0]),...feats]))if(curses[key])actions.push(key)
      break
    case 'magus':if(b.discharged)actions.push('recharge');break
    case 'alchemist':actions.push('alchemy');break
    case 'gunslinger':
      if(isFirearm(w)&&!w.traits.some(t=>t.startsWith('repeating'))){
        if(w.group==='crossbow')extra=n>=13?3:2
        else{precision=1;precisionDie=n>=13?6:4}
      }
      break
  }
  return {actions,penalty,extra,precision,precisionDie,finisher,finished,usedFlourish,strategy,plan}
}
export function changePlan(h,plan,mode){
  if(!plan||h.log.some(x=>x.strategic))return
  if(mode==='other')plan.other=!plan.other
  else if(!plan.other&&!plan.checked){
    if(mode==='physical'&&!plan.skill)plan.physical=!plan.physical
    if(mode==='clue'&&plan.skill)plan.clue=!plan.clue
    if(mode==='skill'){
      plan.skill=!plan.skill
      plan.clue=false
    }
  }
}
export function preyDice(n,hits){
  if(!hits)return 1+Number(n>=11)+Number(n>=19)
  if(hits===1&&n>=17)return 1+Number(n>=19)
  return hits===2&&n>=19?1:0
}
export function classResources(h,intelligence,feats){
  if(h.profession!=='alchemist')return null
  const vials=2+intelligence
  const prepared=(feats.includes('db/bGCQg3XAF0twCU9w')?(h.level>=16?10:8):feats.includes('db/c7jNms3ZQ8eaMUqv')?6:4)+intelligence+Number(familiarHas(h,null,'alchemy'))
  return {vials,prepared}
}
export function classActionAllowed(h,d,id){
  const b=h.battle
  if((classMoves[id]?.flourish||id==='sudden')&&d.combat.usedFlourish)return false
  if(id==='reactive'||classMoves[id]){
    if(!d.combat.actions.includes(id))return false
    if(disciplineMoves[id])return disciplineAllowed(h,id)&&(id!=='consumeThrall'||d.magic.focus===0)
    if(tactics[id])return tacticAllowed(h,id)
    if(id==='quickRage'&&(h.log.length||h.turn!==1||d.a.category==='heavy'&&!d.passive.heavyRage||d.bulk>d.bulkLimit))return false
    if(classMoves[id]?.curse){
      if(b.curse>=curseLimit(h))return false
      if(!classMoves[id].cost&&h.log.some(x=>x.id===id))return false
      if(classMoves[id].curse==='oracular-warning'&&(h.log.length||h.turn!==1))return false
      if(classMoves[id].curse==='foretell-harm'){
        const last=h.log.at(-1)
        if(last?.id!=='cast'||last.disrupted||last.slot<0&&!last.focus||last.amount===0||isHealing(last.key))return false
      }
    }
    if(id==='finisher'&&!b.panache)return false
    if(id==='alchemy'&&b.vials>=d.resources.vials)return false
  }
  if(['sudden','lunge','vicious','intimidating','reactive','riposte'].includes(id)&&d.w.range)return false
  return true
}
export function startClassAction(h,d,item,roll,grade){
  const b=h.battle
  const curse=classMoves[item.id].curse
  if(curse){
    if(curse==='trance-of-celerity'){
      item.previous=b.trance
      b.trance=10
    }
    if(curse==='oracular-warning')item.previous=b.curse
    if(curse==='foretell-harm')item.amount=2*(h.log.at(-1).rank||1)
    if(curse==='nudge-the-scales')item.amount=2*(1+h.level)
    b.curse++
  }
  switch(item.id){
    case 'unleash':b.psyche=2;break
    case 'quickRage':case 'rage':{
      b.rage=10
      const amount=h.level+d.mods[2]
      if(!b.lock&&amount>h.temp){
        item.previous=h.temp
        item.granted=amount
        h.temp=amount
        b.temporary=true
      }
      break
    }
    case 'hunt':case 'swiftHunt':
      item.previous=b.prey
      item.other=b.other
      b.prey=true
      b.other=false
      break
    case 'bravado':{
      item.previous=b.panache
      item.die=h.manual||roll(20)
      item.bonus=d.checks.find(t=>t.key==='Акробатика').bonus+1
      item.target=h.dc
      const success=grade(item.die,item.bonus,item.target).grade
      b.panache=Math.max(item.previous,Math.min(2,success))
      break
    }
    case 'finisher':item.previous=b.panache;b.panache=0;break
    case 'devise':case 'lead':
      item.die=h.manual||roll(20)
      item.other=false
      item.physical=false
      item.skill=false
      item.clue=false
      break
    case 'alchemy':b.vials++;break
    case 'recharge':b.discharged=false;break
  }
}
export function undoClassAction(h,m){
  const b=h.battle
  if(classMoves[m.id]?.curse){
    b.curse=Math.max(0,b.curse-1)
    if(classMoves[m.id].curse==='trance-of-celerity')b.trance=m.previous
  }
  switch(m.id){
    case 'unleash':b.psyche=0;break
    case 'quickRage':case 'rage':
      if(b.temporary&&m.granted&&h.temp===m.granted)h.temp=m.previous
      else if(b.temporary)h.temp=0
      b.temporary=false;b.rage=0
      break
    case 'hunt':case 'swiftHunt':b.prey=m.previous;b.other=m.other;break
    case 'bravado':case 'finisher':b.panache=m.previous;break
    case 'recharge':b.discharged=true;break
    case 'alchemy':b.vials=Math.max(0,b.vials-1);break
    case 'furious':
      b.fatigued=false
      if(!h.dying&&!h.dead){
        b.rage=m.remaining
        b.lock=m.lock
        if(m.previous&&!h.temp){b.temporary=true;h.temp=m.previous}
      }
      break
  }
}
export function finishClassAction(h,item){
  if(item.id!=='furious')return
  const b=h.battle
  item.remaining=b.rage
  item.lock=b.lock
  item.previous=b.temporary?h.temp:0
  endRage(h)
  b.fatigued=true
}
export function readClassFields(item,raw){
  if(classMoves[item.id]?.curse){
    if(raw.previous!=null)item.previous=bounded(raw.previous,10)
    if(raw.amount)item.amount=bounded(raw.amount,42)
  }
  switch(item.id){
    case 'rage':case 'quickRage':
      if(raw.granted){item.granted=bounded(raw.granted,40);item.previous=bounded(raw.previous,item.granted)}
      break
    case 'hunt':case 'swiftHunt':item.previous=raw.previous===true;item.other=raw.other===true;break
    case 'bravado':case 'finisher':item.previous=bounded(raw.previous,2);break
    case 'devise':case 'lead':
      item.die=Math.max(1,bounded(raw.die,20))
      item.other=raw.other===true
      item.physical=raw.physical===true
      item.skill=raw.skill===true
      if(item.skill&&raw.checked===true)item.checked=true
      item.clue=item.skill&&raw.clue===true
      break
    case 'furious':
      item.remaining=bounded(raw.remaining,10)
      item.previous=bounded(raw.previous,40)
      item.lock=bounded(raw.lock,10)
      break
  }
  if(raw.strategic===true)item.strategic=true
  if(raw.preyHits)item.preyHits=bounded(raw.preyHits,2)
  return item
}
