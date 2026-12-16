import {animals,forms} from './pf2-companion-data.js'
import {skills} from './pf2-data.js'
import {normalizeFamiliar,normalizeEvolutions,familiarEffects,eidolonEffects,fam,familiarThesis,resistanceFor} from './pf2-bonds.js'
import {driveBonus} from './pf2-tactics.js'

export const kinds={animal:'Верный зверь',construct:'Конструкт',familiar:'Фамильяр',eidolon:'Эйдолон'}
export const stages={
  animal:['Молодой','Взрослый','Ловкий','Свирепый','Ловкий со специализацией','Свирепый со специализацией'],
  construct:['Прототип','Продвинутый','Невероятный','Образцовый']
}
export const partnerActions={
  ranged:'Дальний удар',pairRanged:'Вместе · дальний удар',retort:'Расплата · основной',retortSecond:'Расплата · второй',glide:'Парение',
  guard:'Защита призывателя',pairGuard:'Вместе · защита',constrict:'Сжимающая хватка',trample:'Растаптывание',
  focus:'Фокусировка фамильяра',restore:'Восстанавливающий фамильяр',command:'Команда',program:'Сложная команда',move:'Перемещение',support:'Поддержка',other:'Другое действие',
  primary:'Основной удар',secondary:'Второй удар',manifest:'Воплощение',dismiss:'Отозвать',pairMove:'Вместе · перемещение',pairStrike:'Вместе · удар',pairSecond:'Вместе · второй удар',pairOther:'Вместе · другое'}
const abilityNames={stealth:'Скрытность',survival:'Выживание',intimidation:'Запугивание',thievery:'Воровство',diplomacy:'Дипломатия',performance:'Исполнение',acrobatics:'Акробатика',athletics:'Атлетика'}
const cap=(n,max,min=0)=>Number.isInteger(n)?Math.min(max,Math.max(min,n)):min
const clean=(v,n)=>typeof v==='string'?v.slice(0,n):''
const bonus=(rank,level)=>rank?level+rank*2:0
const defaultAnimal='ac/eBgMfYf0PVbsGOYp'
export const innovation=(h,c)=>h.profession==='inventor'&&c.primary==='Construct Innovation'
const automatic=(h,c,k)=>k==='eidolon'&&h.profession==='summoner'||k==='familiar'&&(h.profession==='witch'||familiarThesis(c))||k==='construct'&&innovation(h,c)
const active=(h,k)=>k!=='eidolon'||h.profession==='summoner'
export function normalizePartners(h,c,raw){
  const next={}
  for(const kind of Object.keys(kinds)){
    const p=raw?.[kind],auto=automatic(h,c,kind)
    if(!auto&&(!p||typeof p!=='object'||Array.isArray(p)))continue
    const pet={auto:p?p.auto===true:auto,name:clean(p?.name,54),notes:clean(p?.notes,1800),enabled:p?.enabled!==false,damage:cap(p?.damage,9999)}
    if(kind==='animal')pet.model=typeof p?.model==='string'&&Object.hasOwn(animals,p.model)?p.model:defaultAnimal
    if(kind==='construct')pet.size=cap(p?.size??1,2)
    if(stages[kind])pet.stage=cap(p?.stage,stages[kind].length-1)
    if(kind==='familiar')normalizeFamiliar(pet,p||{})
    if(kind==='eidolon'){
      normalizeEvolutions(pet,p||{})
      pet.damage=0
      pet.manifested=p?.manifested===true
      pet.dex=p?.dex===true
      pet.attack=cap(p?.attack,2)
      pet.boosts={}
      for(const level of [5,10,15,20]){
        if(level>h.level)break
        const picked=Array.isArray(p?.boosts?.[level])?p.boosts[level].slice(0,4).filter(n=>Number.isInteger(n)&&n>=0&&n<=5):[]
        pet.boosts[level]=[...new Set([...picked,0,1,2,4])].slice(0,4)
      }
    }
    next[kind]=pet
  }
  h.partners=next
}
export function configurePartner(h,d,kind,data){
  if(!Object.hasOwn(kinds,kind)||!active(h,kind)||h.log.some(x=>x.kind===kind))return false
  const p=h.partners[kind]
  const target={...p,...data,auto:p?.auto===true&&automatic(h,d.c,kind),used:p?.used,damage:p?.damage,manifested:data.manifested??p?.manifested}
  normalizePartners(h,d.c,{...h.partners,[kind]:target})
  return true
}
function animalStats(h,d,kind,p){
  const machine=kind==='construct'
  const [name,hp,speed,mods,attacks,trained,size,speeds={}]=machine?
    ['Конструкт',10,25,[3,3,2,-4,1,0],[['Удар',8,[]],['Быстрый удар',6,['agile','finesse']]],[],['sm','med','lg'][p.size]]:animals[p.model]
  const n=h.level,s=p.stage,mature=s>=1,special=machine?s===3:s>=4
  const nimble=!machine&&(s===2||s===4)
  const stats=[...mods]
  if(mature)for(const i of [0,1,2,4])stats[i]++
  if(s>=2){
    for(const i of [0,1,2,4])stats[i]+=machine?2:1
    if(!machine)stats[Number(nimble)]++
  }
  if(special){
    if(machine)for(const i of [0,1,2,4])stats[i]++
    else{stats[1]++;stats[3]+=2}
  }
  const rank=1+Number(mature)+Number(special)
  const saves=[2,1,4].map(i=>stats[i]+bonus(rank,n))
  const profs={Атлетика:1,Акробатика:1}
  for(const id of trained)profs[abilityNames[id]]=1
  if(mature)for(const id of ['Запугивание','Скрытность','Выживание'])profs[id]=(profs[id]||0)+1
  if(s>=2){
    if(!machine||!special)profs[nimble?'Акробатика':'Атлетика']=2
    if(machine)profs.Акробатика=profs.Атлетика=special?3:2
  }
  const checks=Object.entries(profs).map(([k,r])=>[k,bonus(r,n)+stats[skills[k]]])
  const isInnovation=machine&&innovation(h,d.c)
  const extra=s<2?0:(nimble||machine?2:3)*(special?2:1)
  const sizes=['tiny','sm','med','lg','huge','grg']
  const step=Number(!machine&&mature)+Number(!machine&&s>=2&&!nimble)
  const i=sizes.indexOf(size)
  return {name,stats,checks,speed,speeds,hp:hp+n*(6+stats[2]),ac:10+stats[1]+bonus(1+Number(machine&&special),n),saves,
    size:['Крошечный','Маленький','Средний','Большой','Огромный','Исполинский'][i<0?2:Math.max(i,Math.min(3,i+step))],
    ref:machine?'ac/JG6DlMcAdHpL2Hr7':p.model,perception:bonus(rank,n)+stats[4],attacks,dice:rank,
    hit:bonus(1+Number(special),n),add:extra+(isInnovation?driveBonus(h,d.mods[3]):0),boost:isInnovation&&n>=9}
}
function eidolonStats(h,d,p){
  const [ref,str,dex]=forms[d.c.primary],n=h.level
  const raw=[...(p.dex?dex:str)]
  for(const boosts of Object.values(p.boosts))for(const i of boosts)raw[i]+=raw[i]>=4 ? 0.5 : 1
  const stats=raw.map(Math.floor)
  const rank=1+Number(n>=5)+Number(n>=13)
  const defense=1+Number(n>=11)+Number(n>=19)
  const link=h.log.findLast(x=>x.id==='cast'&&['db/HStu2Yhw3iQER9tY','db/TYbCj4dgXDOZou9k'].includes(x.key))
  const reinforce=Number(link?.key==='db/TYbCj4dgXDOZou9k')
  const dice=1+h.striking
  const add=rank*(Number(n>=7)+Number(n>=15))+(link?.key==='db/HStu2Yhw3iQER9tY'?2*dice:0)
  const ac=10+bonus(defense,n)+Math.min(stats[1],p.dex?4:3)+(p.dex?1:2)+h.defense+reinforce
  const checks=d.checks.filter(t=>t.rank&&t.attr!=null).map(t=>[t.key,bonus(t.rank,n)+stats[t.attr]])
  const primary=[['Основной удар',8,[]],['Фехтовальный',6,['finesse','deadly']],['Фатальный',6,['fatal']]][p.attack]
  const effects=eidolonEffects(h,d,p,reinforce)
  const attacks=[[...primary,effects.types[0]],['Быстрый удар',6,['agile','finesse'],effects.types[1]]]
  if(effects.ranged)attacks.push(['Дальний удар',4,['propulsive','magical'],p.rangedType])
  return {...effects,name:d.c.chosen[0][1],stats,checks,hp:d.hp,ac,ref,dice,add,hit:bonus(rank,n)+h.potency,reinforce,
    saves:[2,1,4].map((x,i)=>stats[x]+bonus([2+Number(n>=11),1+Number(n>=9),2+Number(n>=15)][i],n)+h.resilient+reinforce),
    perception:bonus(n>=3?2:1,n)+stats[4]+effects.alert,attacks}
}
function familiarStats(h,d,p){
  const n=h.level,trained=n+d.mods[d.c.magic?d.c.spellAttribute:5]
  const strong=new Set(['Акробатика','Скрытность'])
  if(p.abilities.includes(fam.skill))for(const k of [p.skill,...p.extraSkills])strong.add(k)
  const base=bonus(d.protection[d.a.medium?'medium':d.a.category],n)+10+Math.min(d.mods[1],d.a.cap)+Math.max(d.a.bonus+h.defense,d.equipment.ac||0)
  const saves=[2,1,4].map((x,i)=>d.mods[x]+bonus(d.checks[i+1].rank,n)+Math.max(h.resilient,d.equipment['saving-throw']||0,d.equipment[['fortitude','reflex','will'][i]]||0))
  return {...familiarEffects(h,d.c,p),name:'Фамильяр',hp:n*(p.abilities.includes(fam.tough)?7:5),ac:base,perception:trained,saves,
    checks:Object.keys(skills).map(k=>[k,strong.has(k)?trained:n]),attacks:[],ref:'familiar-guide'}
}
export const partnerChecks=p=>[['Внимание',p.perception],...['Стойкость','Рефлекс','Воля'].map((k,i)=>[k,p.saves[i]]),...p.checks]
export function partnerInfo(h,d,kind){
  const p=h.partners[kind]
  if(!p?.enabled||!active(h,kind)||p.auto&&!automatic(h,d.c,kind))return
  const eidolon=kind==='eidolon'
  const data=eidolon?eidolonStats(h,d,p):kind==='familiar'?familiarStats(h,d,p):animalStats(h,d,kind,p)
  const log=h.log.filter(x=>x.kind===kind)
  const commanded=log.find(x=>['command','program'].includes(x.mode))
  const used=log.reduce((n,x)=>n+(['command','program'].includes(x.mode)?0:daily(x.mode)?2:1),0)
  let left=eidolon?d.left:Number(!!data.independent)-used
  if(commanded){
    // The minion takes its actions together, immediately after the command.
    left=h.log.at(-1)?.kind===kind?(commanded.mode==='program'?3:2)-used:0
  }
  const count=eidolon?d.attacks:log.filter(x=>hitAction(x.mode)).length
  const attacks=data.attacks.map(([name,die,traits,type],i)=>{
    const ranged=traits.includes('propulsive')
    const mod=ranged?data.stats[1]:traits.includes('finesse')?Math.max(...data.stats.slice(0,2)):data.stats[0]
    const map=Math.min(count,2)*(traits.includes('agile')?(data.agile||4):5)
    const str=data.stats[0],base=data.hit+mod
    return {name,die,traits,type,ranged,base,bonus:base-map,add:(ranged&&str>0?Math.floor(str/2):str)+data.add,extra:data.extra?.[i]}
  })
  const damage=eidolon?h.damage:p.damage
  const prior=h.log.at(-1)
  const together=eidolon&&!log.some(x=>x.mode.startsWith('pair'))&&prior?.id!=='partner'&&d.lastCost>0
  const free=eidolon&&prior?.mode==='manifest'
  return {...data,kind,attacks,name:p.name||data.name,current:Math.max(0,data.hp-damage),left:Math.max(0,left),commanded,used,together,free,log}
}

const attackModes={primary:0,secondary:1,ranged:2,pairStrike:0,pairSecond:1,pairRanged:2,retort:0,retortSecond:1}
const hitAction=mode=>Object.hasOwn(attackModes,mode)
const reaction=mode=>mode==='retort'||mode==='retortSecond'
const daily=mode=>mode==='focus'||mode==='restore'
const summoning=mode=>mode==='manifest'||mode==='dismiss'
export function partnerCost(h,info,mode){
  if(mode==='command')return 1
  if(mode==='program')return 2
  if(summoning(mode))return h.level>=19?1:3
  if(mode==='trample')return 3
  return info.kind==='eidolon'&&!reaction(mode)&&!info.free&&!mode.startsWith('pair')?1:0
}
export function partnerAllowed(h,d,info,mode,reading=false){
  if(!info||typeof mode!=='string'||!Object.hasOwn(partnerActions,mode)||partnerCost(h,info,mode)>d.left)return false
  if(!reading&&(h.dead||h.damage>=d.hp||!info.current))return false
  if(hitAction(mode)&&!info.attacks[attackModes[mode]])return false
  const {kind,used,commanded,log}=info
  if(kind==='eidolon'){
    if(summoning(mode))return reading||h.partners.eidolon.manifested===(mode==='dismiss')
    if(!reading&&!h.partners.eidolon.manifested)return false
    if(reaction(mode))return info.retort&&(reading||h.reaction)&&!log.some(x=>reaction(x.mode))
    if(mode.startsWith('pair')&&!info.together)return false
    if(mode==='guard'||mode==='pairGuard')return info.guard&&!log.some(x=>x.mode==='guard'||x.mode==='pairGuard')
    if(['glide','constrict','trample'].includes(mode))return info[mode]
    return hitAction(mode)||['move','other','pairMove','pairOther'].includes(mode)
  }
  if(mode==='command'||mode==='program'){
    return !commanded&&!used&&(mode==='command'||kind==='construct'&&innovation(h,d.c))
  }
  if(!info.left)return false
  if(daily(mode)){
    const p=h.partners.familiar
    if(kind!=='familiar'||info.left<2||!p.abilities.includes(fam[mode])||log.some(m=>m.mode===mode))return false
    if(reading)return p.used.includes(mode)
    return !p.used.includes(mode)&&(mode==='restore'?h.damage>0:h.magic?.focusUsed>0)
  }
  if(mode==='support')return kind==='animal'&&log.every(x=>['command','move'].includes(x.mode))
  return mode==='move'||['primary','secondary','other'].includes(mode)&&!log.some(x=>x.mode==='support')
}
function entry(h,info,mode){
  return {id:'partner',kind:info.kind,mode,cost:partnerCost(h,info,mode),attacks:Number(info.kind==='eidolon'&&hitAction(mode)&&!reaction(mode))}
}
export function readPartnerAction(h,d,a,readHit){
  if(typeof a.kind!=='string'||!Object.hasOwn(kinds,a.kind))return
  const info=partnerInfo(h,d,a.kind)
  if(!partnerAllowed(h,d,info,a.mode,true))return
  const m=entry(h,info,a.mode)
  if(hitAction(a.mode)){
    Object.assign(m,readHit(a))
    if(a.bleed)m.bleed=cap(a.bleed,9)
    if(a.slow)m.slow=cap(a.slow,99)
    if(a.slide===true)m.slide=true
  }
  if(reaction(a.mode))h.reaction=false
  if(a.mode==='restore'){
    m.after=cap(a.after,d.hp)
    m.amount=cap(a.amount,Math.min(8*Math.max(1,Math.floor(h.level/2)),d.hp-m.after))
  }
  if(a.mode==='constrict'||a.mode==='trample'){m.amount=cap(a.amount,999);m.dc=cap(a.dc,99)}
  return m
}
export function damageRoll(h,info,a,crit,roll){
  const fatal=crit&&a.traits.includes('fatal')
  let amount=a.add+(info.boost?roll(6):0)
  for(let i=0;i<info.dice;i++)amount+=roll(fatal?10:a.die)
  let damage=Math.max(1,amount)*(crit?2:1)
  if(fatal)damage+=roll(10)
  if(crit&&a.traits.includes('deadly'))for(let i=0;i<Math.max(1,h.striking);i++)damage+=roll(8)
  return damage
}
export function partnerAction(h,d,kind,mode,roll,check,health){
  if(!Object.hasOwn(kinds,kind))return false
  const info=partnerInfo(h,d,kind)
  if(!partnerAllowed(h,d,info,mode))return false
  const m=entry(h,info,mode)
  if(summoning(mode))h.partners.eidolon.manifested=mode==='manifest'
  if(daily(mode)){
    if(mode==='focus')h.magic.focusUsed--
    else{
      let total=0
      for(let i=0;i<Math.max(1,Math.floor(h.level/2));i++)total+=roll(8)
      m.amount=Math.min(total,h.damage)
      health(h,total)
      m.after=h.damage
    }
    h.partners.familiar.used.push(mode)
  }
  if(mode==='constrict'||mode==='trample'){
    m.amount=mode==='constrict'?h.level+info.stats[0]:damageRoll(h,info,info.attacks[1],false,roll)
    m.dc=d.dc
  }
  if(hitAction(mode)){
    const a=info.attacks[attackModes[mode]]
    const die=h.manual||roll(20),bonus=reaction(mode)?a.base:a.bonus,target=h.target
    const grade=check(die,bonus,target).grade
    const damage=grade>=2?damageRoll(h,info,a,grade===3,roll):0
    Object.assign(m,{die,bonus,target,damage})
    if(reaction(mode)){
      h.reaction=false
      if(info.guide&&damage)m.slide=true
    }
    if(grade===3){
      if(info.bleed&&!a.ranged&&['slashing','piercing'].includes(a.type))m.bleed=roll(6)+h.potency
      if(info.slow)m.slow=d.dc
    }
  }
  h.log.push(m)
  return true
}
export function undoPartner(h,m){
  if(summoning(m.mode)&&!h.dead&&!h.dying)h.partners.eidolon.manifested=m.mode==='dismiss'
  if(reaction(m.mode))h.reaction=true
  if(daily(m.mode)){
    const p=h.partners.familiar
    if(m.mode==='restore'){
      if(h.damage!==m.after||h.dead||h.dying)return
      h.damage+=m.amount
    }else if(h.magic)h.magic.focusUsed++
    p.used=p.used.filter(k=>k!==m.mode)
  }
}
export function changePartnerHealth(h,d,kind,delta,type='',health){
  if(!Object.hasOwn(kinds,kind)||!Number.isSafeInteger(delta)||!delta)return false
  const info=partnerInfo(h,d,kind)
  if(!info)return false
  const change=delta<0?Math.min(0,delta+resistanceFor(info,type)):delta
  if(kind==='eidolon')return !!health&&h.partners.eidolon.manifested&&(change===0||health(h,change))
  h.partners[kind].damage=cap(info.hp-info.current-change,info.hp)
  return true
}
