import {abilities,skills,skillStat,skillLabel} from './dnd-skills.js'
import {classes14} from './dnd-14-classes.js'
import {career14,maneuvers14,maneuverNotes} from './dnd-14-career.js'
import {races14,backgrounds14,feats14,origin14,featRequirement14,resolveToolConflicts14,resolveFeatChoices14} from './dnd-14-origins.js'
import {inventoryItems14,gearItem14,startGear14,readSupport14,applySupport14,restSupport14,tradeKit14} from './dnd-14-gear.js'
import {hasRacialMagic14,magic14,spellById14} from './dnd-14-magic.js'
import {activeSpells14,advance14,readEffect14} from './dnd-14-effects.js'
import {applyShape14,finishShape14,readShape14} from './dnd-14-shape.js'
import {setupWard14} from './dnd-14-ward.js'
import {readStone14,applyStone14,restStone14} from './dnd-14-stone.js'
import {readAlchemy14,syncAlchemy14} from './dnd-14-alchemy.js'
import {readWings14,applyDraconic14,readPresence14,readPresenceImmunity14,ancestorElement14} from './dnd-14-draconic.js'
import {readTheft14} from './dnd-14-theft.js'
import {readWild14,applyWild14,wildLevel14,endWild14} from './dnd-14-wild.js'
import {readPrey14,syncPrey14} from './dnd-14-prey.js'
import {readUndead14,syncUndead14} from './dnd-14-undead.js'
import {readServants14} from './dnd-14-servants.js'
import {readConjuration14,syncConjuration14} from './dnd-14-conjuration.js'
import {readIllusion14,syncIllusion14} from './dnd-14-illusion.js'
import {readEnchantment14,syncEnchantment14,restEnchantment14} from './dnd-14-enchantment.js'
import {readControl14,activeControl14} from './dnd-14-control.js'
import {resetMeta14} from './dnd-14-metamagic.js'
import {applyDivine14,restDivine14,readMartial14,applyMartial14,endRage14} from './dnd-14-class-effects.js'
import {guide14} from './dnd-14-book.js'
import {damageTypes} from './dnd-effects.js'
import {clamp,conditions,standard,pick,randomName,points,physical,setHitPoints,isDead,sign} from './rules.js'

export const is14=h=>h?.system==='dnd5e14'
const classes=new Map(classes14.map(c=>[c.id,c]))
const featMap=new Map(feats14.map(f=>[f.id,f]))
const unique=a=>[...new Set(a)]
const array=v=>Array.isArray(v)?v:[]
const text=(v,max=6000)=>typeof v==='string'?v.slice(0,max):''
const num=(v,max=9999)=>clamp(Number.isSafeInteger(v)?v:0,0,max)
const record=(v,valid,n=200)=>Object.fromEntries(Object.entries(v||{}).filter(([k,val])=>
  /^[\w.-]{1,100}$/.test(k)&&!(k in Object.prototype)&&valid(val,k)).slice(0,n))
const personal=['player','alignment','appearance','hook','reason','past','weakness','notes','journal','inventory',...Object.keys(physical)]
function defaults(c){
  return abilities.map((_,i)=>standard[c.primary.indexOf(i)])
}
export function create14(random=false){
  const c=random?pick(classes14):classes.get('fighter')
  return {
    system:'dnd5e14',version:1,name:random?randomName():'',race:random?races14.indexOf(pick(races14)):races14.findIndex(r=>r.id==='human'),
    line:0,bg:random?backgrounds14.indexOf(pick(backgrounds14)):backgrounds14.findIndex(b=>b.name==='Солдат'),
    level:1,path:[c.id],subclasses:{},choices:{},advances:{},mode:'auto',scores:defaults(c),picks:{},spent:{},
    createdSlots:[0,0,0,0,0],damage:0,temp:0,massiveDamage:false,deathSuccesses:0,deathFails:0,exhaustion:0,conditions:[],experience:0,inspiration:false,
    portrait:'',portraitStyle:random?pick(['male','female']):'female',portraitHidden:false,refs:[],resources:[],focus:null,ongoing:[],summons:[],
    bag:{},goldDelta:0,armor:'auto',shield:'auto',hpBonus:0,acBonus:0,saveBonus:0,rage:0,shape:null,martial:{},portent:[],theft:null,wild:null,undead:null,
    conjuration:null,illusion:null,enchantment:null,control:[],servants:[],prey:{},wings:null,affinity:null,presenceImmunity:[],...Object.fromEntries(personal.map(k=>[k,'']))
  }
}
export function read14(data){
  const validIndex=(v,list)=>Number.isInteger(v)&&v>=0&&v<list.length
  if(!is14(data)||data.version!==1||typeof data.name!=='string'||!validIndex(data.race,races14)||
    !(data.line===0||validIndex(data.line,races14[data.race].sub))||!validIndex(data.bg,backgrounds14)||
    !Number.isInteger(data.level)||data.level<1||data.level>20||array(data.path).length!==data.level||
    !data.path.every(k=>classes.has(k))||array(data.scores).length!==6||
    !data.scores.every(n=>Number.isInteger(n)&&n>=1&&n<=30))throw Error('Проверьте класс, уровни, расу и характеристики героя D&D 5e14.')
  const h=create14()
  for(const key of ['level','line','race','bg'])h[key]=data[key]
  h.path=[...data.path]
  h.name=text(data.name,100)
  h.scores=[...data.scores]
  if(['auto','standard','manual','buy','roll'].includes(data.mode))h.mode=data.mode
  if(h.mode==='buy'&&(h.scores.some(v=>v<8||v>15)||points(h.scores)>27)||
     h.mode==='standard'&&!standard.every(v=>h.scores.includes(v)))h.mode='manual'
  h.subclasses=record(data.subclasses,(v,id)=>classes.has(id)&&validIndex(v,classes.get(id).sub))
  h.choices=record(data.choices,v=>typeof v==='string'&&v.length<=250,600)
  h.advances=Object.fromEntries(Object.entries(record(data.advances,(v,k)=>/^([0-9]|1\d|20)$/.test(k)&&v&&
    (featMap.has(v.feat)||!v.feat&&[v.a,v.b].every(i=>validIndex(i,abilities)))))
    .map(([k,v])=>[k,featMap.has(v.feat)?{feat:v.feat}:{a:num(v.a,5),b:num(v.b,5)}]))
  h.picks=Object.fromEntries(Object.entries(record(data.picks,Array.isArray,60))
    .map(([k,v])=>[k,unique(v.filter(id=>spellById14.has(id))).slice(0,400)]))
  h.spent=record(data.spent,v=>Number.isInteger(v)&&v>=0&&v<=9999)
  h.createdSlots=h.createdSlots.map((_,i)=>num(array(data.createdSlots)[i],99))
  h.resources=array(data.resources).slice(0,50).map(r=>({name:text(r?.name,60),max:Math.max(1,num(r?.max,999)),reset:r?.reset==='short'?'short':'long'}))
  h.bag=record(data.bag,(v,id)=>gearItem14(id)&&Number.isInteger(v)&&Math.abs(v)<=9999,inventoryItems14.length)
  readSupport14(h,data.support)
  h.goldDelta=Number.isFinite(data.goldDelta)?Math.round(Math.max(-1e8,Math.min(1e8,data.goldDelta))*100)/100:0
  if(data.armor==='none'||gearItem14(data.armor)?.group.endsWith('_armor'))h.armor=data.armor
  if(['on','off'].includes(data.shield))h.shield=data.shield
  for(const key of ['hpBonus','acBonus','saveBonus'])if(Number.isInteger(data[key]))h[key]=clamp(data[key],-999,999)
  for(const key of ['temp','damage','deathSuccesses','deathFails','experience','exhaustion'])
    h[key]=num(data[key],{deathSuccesses:3,deathFails:3,experience:9999999,exhaustion:6}[key])
  for(const key of ['massiveDamage','inspiration','portraitHidden'])h[key]=data[key]===true
  if(data.portrait&&(typeof data.portrait!=='string'||!/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(data.portrait)||data.portrait.length>400000))
    throw Error('Некорректный портрет в файле 5e14.')
  h.portrait=text(data.portrait,400000)
  if(data.portraitStyle==='male')h.portraitStyle='male'
  h.refs=unique(array(data.refs).filter(k=>guide14.book.has(k))).slice(0,100)
  h.conditions=unique(array(data.conditions).filter(k=>typeof k==='string'&&Object.hasOwn(conditions,k)))
  if(Number.isInteger(data.rage)&&data.rage>0&&data.rage<=10&&canKeepRage(h))h.rage=data.rage
  h.presenceImmunity=readPresenceImmunity14(h,data.presenceImmunity)
  for(const entry of array(data.ongoing).slice(0,32)){
    const spell=spellById14.get(entry?.id)
    if(!spell||spell.concentration||h.ongoing.some(e=>e.id===spell.id))continue
    const state=readEffect14(spell,entry)
    if(state)h.ongoing.push(state)
  }
  if(!incapacitated(h)&&!h.rage){
    const spell=spellById14.get(data.focus?.id)
    h.focus=spell?.concentration?readEffect14(spell,data.focus):readAlchemy14(h,data.focus)||readPresence14(h,data.focus)
  }
  for(const key of personal)h[key]=text(data[key])
  h.shape=readShape14(h,data.shape)
  h.wings=readWings14(h,data.wings)
  if(typeof data.affinity?.type==='string'&&Number.isInteger(data.affinity.left)&&data.affinity.left>0&&data.affinity.left<=600&&
      data.affinity.type===ancestorElement14(career14(h,h.scores)))h.affinity={type:data.affinity.type,left:data.affinity.left}
  readStone14(h,data.stone)
  h.martial=readMartial14(h,data.martial)
  h.theft=readTheft14(h,data.theft)
  h.wild=readWild14(h,data.wild)
  h.undead=readUndead14(h,data.undead)
  h.servants=readServants14(data.servants)
  h.conjuration=readConjuration14(h,data.conjuration)
  h.illusion=readIllusion14(h,data.illusion)
  h.enchantment=readEnchantment14(h,data.enchantment)
  h.control=readControl14(h,data.control)
  const faces=array(data.portent)
  if(faces.length<=3&&faces.every(n=>Number.isInteger(n)&&n>=1&&n<=20))h.portent=[...faces]
  h.prey=readPrey14(h,data.prey,!incapacitated(h))
  return h
}
export const incapacitated=h=>h.exhaustion===6||!!h.wild?.effects[41]||!!h.ongoing?.some(e=>e.id==='feign-death')||
  h.conditions.some(s=>['incapacitated','paralyzed','stunned','petrified','unconscious'].includes(s))
const canKeepRage=(h,d)=>h.path.includes('barbarian')&&h.exhaustion<6&&!h.conditions.includes('unconscious')&&(!d||h.damage<d.hp)

function progression(h){
  const choices=[],feats=[],warnings=[]
  const base=h.mode==='auto'?defaults(classes.get(h.path[0])):h.scores
  const raw=()=>origin14({...h,feats:feats.map(f=>f.id)})
  let origin=raw()
  const abilityBonus=[0,0,0,0,0,0]
  const scores=()=>base.map((v,i)=>v+origin.bonuses[i]+abilityBonus[i])
  const levels=career14(h,scores()).asi
  for(const level of [...origin.featSlots?[0]:[],...levels]){
    const choice=h.advances[level]
    const f=featMap.get(choice?.feat)
    if(f){
      if(feats.includes(f)&&f.id!=='elemental-adept'){
        warnings.push('Повторная черта «'+f.name+'» не применяется.')
      }else{
        const prior=career14({...h,level:level||1,path:h.path.slice(0,level||1)},scores())
        const race=races14[h.race]
        const spellcaster=!!prior.casters.length||hasRacialMagic14(race,h.line,origin,level||1)||
          prior.jobs.some(j=>j.sub?.id==='arcane-archer')||
          feats.some(f=>['magic-initiate','ritual-caster','wood-elf-magic','fey-teleportation','drow-high-magic',
            'artificer-initiate','shadow-touched','fey-touched','telekinetic','telepathic','aberrant-dragonmark','svirfneblin-magic',
            'gift-of-metallic-dragon','strixhaven-initiate','rune-shaper','scion-of-the-outer-planes','divinely-favored','initiate-of-high-sorcery'].includes(f.id))
        const reason=featRequirement14(f.id,{scores:scores(),training:armorTraining(prior,origin),spellcaster,
          level:level||1,feats,background:backgrounds14[h.bg],classes:prior.jobs.map(j=>j.id),spellcasting:prior.casters.some(c=>c.id!=='warlock'),
          classSpellcaster:!!prior.casters.length,arms:[...prior.prof.arms,...origin.arms,...origin.weapons],race:race.id,line:race.sub[h.line]?.id,size:origin.size})
        if(reason)warnings.push(f.name+' · '+reason)
        else{
          feats.push(f)
          origin=raw()
        }
      }
    }else if(level&&choice){
      for(const i of [choice.a,choice.b]){
        if(scores()[i]<20)abilityBonus[i]++
        else warnings.push('Уровень '+level+' · '+abilities[i]+' уже достигла 20.')
      }
    }else warnings.push(level?'Уровень '+level+' · выберите повышение или черту.':'Выберите начальную черту.')
    choices.push({level,choice})
  }
  const values=scores()
  return {origin,feats,advancement:choices,base,abilityBonus,scores:values,warnings}
}
function armorTraining(career,o){
  const keys=['light_armor','medium_armor','heavy_armor','shield']
  return unique([...o.training,...['Лёгкие доспехи','Средние доспехи','Тяжёлые доспехи','Щиты'].flatMap((name,i)=>career.prof.armor.includes(name)?[keys[i]]:[])])
}
function skillChoices(h,d){
  const {origin:o,prof,skillPicks}=d
  const picks=[],trained=[],expert=[...prof.expert]
  function choose(key,label,options,taken){
    const value=options.includes(h.choices[key])?h.choices[key]:options.find(s=>!taken.includes(s))
    if(value){
      picks.push({key,label,options,value})
      if(taken.includes(value))d.warnings.push(label+' · повторное владение «'+skillLabel(value)+'».')
      else taken.push(value)
    }
  }
  const add=skill=>{
    if(!trained.includes(skill))trained.push(skill)
    else choose('swap.'+picks.length,'Взамен повторного владения',skills,trained)
  }
  for(const skill of [...o.skills,...prof.skills])add(skill)
  for(const p of skillPicks)for(let i=0;i<p.count;i++)choose(p.key+'.'+i,p.label,p.options,trained)
  if(d.jobs.some(j=>j.sub?.id==='banneret'&&j.levels>=7)){
    if(trained.includes('Убеждение'))
      choose('skill.banneret','Посланник короны',['Обращение с животными','Проницательность','Запугивание','Выступление'],trained)
    else trained.push('Убеждение')
    if(!expert.includes('Убеждение'))expert.push('Убеждение')
  }
  for(let i=0;i<d.expertise;i++)
    choose('expert.'+i,'Компетентность',i<d.rogueExpertise?[...trained,'Воровские инструменты']:trained,expert)
  if(d.feats.some(f=>f.id==='prodigy'))
    choose('feat.prodigy.expert','Вундеркинд · компетентность',trained.filter(s=>!expert.includes(s)),expert)
  if(d.feats.some(f=>f.id==='skill-expert'))
    choose('feat.skill-expert.expert','Эксперт в навыке · компетентность',trained.filter(s=>!expert.includes(s)),expert)
  return {...prof,trained,expert,picks,arms:unique([...prof.arms,...o.arms]),
    tools:unique([...prof.tools,...o.tools]),languages:unique([...prof.languages,...o.languages])}
}
function equipment(h,d){
  const {mods,origin:o,styles,counts,training,prof,pb}=d
  const has=id=>d.feats.some(f=>f.id===id)
  const start=startGear14(d.c.id,h)
  const amounts={...h.bag}
  for(const id of start.items)amounts[id]=(amounts[id]||0)+1
  // Removed starting items can offset only the current pack, never a later purchase.
  for(const [id,n] of Object.entries(amounts))if(n<0){
    h.bag[id]-=n
    if(!h.bag[id])delete h.bag[id]
  }
  const items=Object.entries(amounts).flatMap(([id,n])=>n>0&&gearItem14(id)?[{item:gearItem14(id),n,extra:h.bag[id]>0}]:[])
  // A tortle keeps starting armor in the pack but can't wear it, even in auto mode.
  const race=d.r.legacyOf||d.r.id,shell=race==='tortle'
  const armors=shell?[]:items.filter(({item})=>item.group.endsWith('_armor')&&
    (race!=='warforged'||training.includes(item.group))).map(row=>row.item)
  const acFor=x=>x.base+(x.group==='heavy_armor'?0:x.group==='medium_armor'?Math.min(mods[1],has('medium-armor-master')?3:2):mods[1])
  const best=armors.filter(x=>training.includes(x.group)).sort((a,b)=>acFor(b)-acFor(a))[0]
  const worn=h.armor==='auto'?best:armors.find(x=>x.id===h.armor)
  // PHB 2014 p. 48. Heavy armor suppresses the three base benefits, not rage itself.
  if(h.rage&&worn?.group!=='heavy_armor')d.effects.rage=h.rage
  const rageBonus=d.effects.rage?d.rageDamage:0
  const shield=(h.shield==='on'||h.shield==='auto'&&training.includes('shield'))&&items.some(x=>x.item.group==='shield')
  const untrained=!!(worn&&!training.includes(worn.group)||shield&&!training.includes('shield'))
  const defense=styles.includes('Оборона')&&worn?1:0
  const dualAvailable=has('dual-wielder')&&!shield&&items.reduce((n,{item:w,n:qty})=>
    n+(w.weapon&&!w.ranged&&!w.twoHanded?qty:0),0)>=2
  const dual=dualAvailable&&h.choices.dual==='on'
  if(dual)d.effects.dual=true
  const monk=counts.monk&&!shield&&!worn
  const unarmoredClass=h.path.find(k=>k==='monk'||k==='barbarian')
  const natural=['autognome','thri-kreen'].includes(race)||has('dragon-hide')||d.jobs.some(j=>j.sub?.id==='draconic')?3:0
  const unarmored=10+mods[1]+Math.max(natural,monk&&unarmoredClass==='monk'?mods[4]:unarmoredClass==='barbarian'?mods[2]:0)
  const forge=worn?.group==='heavy_armor'&&d.jobs.some(j=>j.sub?.id==='forge'&&j.levels>=6)
  const baseAC=worn?acFor(worn):unarmored
  const racialAC=shell?17:race==='lizardfolk'?13+mods[1]:race==='loxodon'?12+mods[2]:race==='locathah'?12+mods[1]:0
  const racialArmorBonus=Number(race==='warforged'||!!o.carapace&&worn?.group!=='heavy_armor')
  const ac=Math.max(baseAC,racialAC)+racialArmorBonus+(shield?2:0)+defense+Number(dual)+Number(forge)+h.acBonus
  const noisy=!!worn?.stealth&&!(worn.group==='medium_armor'&&has('medium-armor-master'))
  if(untrained)d.warnings.push('Нет владения надетым доспехом или щитом. Нельзя накладывать заклинания.')
  const attacks=[]
  for(const {item:w} of items){
    if(!w.weapon)continue
    const martial=w.group.includes('martial')
    const trained=prof.arms.includes(martial?'Воинское оружие':'Простое оружие')||prof.arms.includes(w.name)||o.weapons.includes(w.name)
    const monkWeapon=monk&&(w.id==='shortsword'||prof.kensei?.includes(w.name)||!martial&&!w.ranged&&!w.twoHanded&&!w.heavy)
    const stat=w.finesse||monkWeapon?(mods[1]>mods[0]?1:0):w.ranged?1:0
    const attack=mods[stat]+(trained?pb:0)+(w.ranged&&styles.includes('Стрельба')?2:0)
    const bonus=mods[stat]+(!w.ranged&&!w.twoHanded&&!dual&&styles.includes('Дуэлянт')?2:0)
    const meleeBonus=!w.ranged&&stat===0?rageBonus:0
    const damage=(die,modifier)=>{
      if(!die)return '—'
      if(/^\d+$/.test(die))return String(Math.max(0,+die+modifier))
      const base=monkWeapon&&Number(die.split(/[кd]/)[1])<d.martialDie?'1к'+d.martialDie:die.replace('d','к')
      return base+sign(modifier)
    }
    const a={item:w,name:w.name,stat,attack,trained,damage:damage(w.damage,bonus+meleeBonus),type:w.type,heavy:w.heavy&&o.size==='Маленький',
      blocked:shield&&w.twoHanded||w.loading&&(shield||dual)}
    if(w.loading){
      a.crossbow=w.id.endsWith('-crossbow')
      a.shots=a.blocked?0:a.crossbow&&trained&&has('crossbow-expert')?d.maxAttacks:1
    }
    attacks.push(a)
    if(w.versatile&&!shield&&!dual)attacks.push({...a,twoHanded:true,name:w.name+' · двумя руками',damage:damage(w.versatile,mods[stat]+meleeBonus)})
    const pole=has('polearm-master')&&['glaive','halberd','quarterstaff','spear'].includes(w.id)
    if(pole)attacks.push({...a,pole:true,name:w.name+' · древко',mode:'Древко · бонусное действие',type:'дробящий',damage:damage('1d4',bonus+meleeBonus)})
    if(trained&&w.damage&&(w.ranged?has('sharpshooter'):w.heavy&&has('great-weapon-master'))){
      const mode=(w.ranged?'Меткий стрелок':'Мастер большого оружия')+' · −5 / +10'
      attacks.push({...a,name:w.name+' · '+mode,mode,attack:attack-5,damage:damage(w.damage,bonus+meleeBonus+10)})
      if(pole)attacks.push({...a,pole:true,name:w.name+' · древко · '+mode,mode:'Древко · −5 / +10',type:'дробящий',
        attack:attack-5,damage:damage('1d4',bonus+meleeBonus+10)})
    }
    if(w.thrown&&!w.ranged)
      attacks.push({...a,name:w.name+' · метание',thrown:true,damage:damage(w.damage,bonus)})
  }
  const stat=monk&&mods[1]>mods[0]?1:0
  const die=monk?d.martialDie:has('tavern-brawler')?4:0
  const unarmed=mods[stat]+(stat===0?rageBonus:0)
  attacks.push({name:'Безоружный удар',stat,attack:pb+mods[stat],trained:true,type:'дробящий',damage:die?'1к'+die+sign(unarmed):String(Math.max(0,1+unarmed))})
  return {items,start,armors,worn,shield,dualAvailable,untrained,noisy,ac,racialArmorBonus,attacks,gold:Math.round((o.gold+h.goldDelta)*100)/100}
}
// A surge casts Polymorph without concentration. Unlike a druid's Wild
// Shape it replaces all six scores and proficiencies. Keep the hero's
// underlying HP and any earlier form intact until excess damage reaches it.
function sheep14(h,d,types){
  const scores=[12,10,11,2,10,5],mods=scores.map(n=>Math.floor((n-10)/2))
  const skills=Object.fromEntries(Object.keys(d.skillBonus).map(k=>[k,mods[skillStat[k]]]))
  const f={...d,sheep:true,shape:null,canCast:false,ac:10,racialArmorBonus:0,pb:2,initiative:0,
    magic:{...d.magic,focusedConjuration:false},
    scores,mods,checks:mods,saves:mods,saveProfs:[],skillBonus:skills,
    prof:{...d.prof,trained:[],expert:[]},passive:[10,10,6].map(n=>n-(h.exhaustion?5:0)),
    attacks:[],feats:[],traits:[],resources:[],ward:null,bonuses:[],effects:{},dark:0,
    r:{...d.r,id:'sheep'},counts:{},worn:null,shield:false,noisy:false,untrained:false,
    conditions:new Set(h.conditions),immuneConditions:new Set(),exhaustion:h.exhaustion,
    wards:{resist:[],weak:[],immune:[]}}
  for(const key of ['climb','swim','fly'])delete f[key]
  activeSpells14({...h,acBonus:0},f)
  applyWild14(h,f,types)
  const stopped=['grappled','restrained','paralyzed','stunned','petrified','unconscious'].some(s=>f.conditions.has(s))
  f.speed=stopped||h.exhaustion>=5?0:Math.floor((30+(f.effects.longstrider?10:0))*(f.effects.haste?2:1)/(h.exhaustion>=2?2:1))
  finishMovement14(f)
  finishDefenses14(f)
  return f
}

function movement14(h,d){
  const {origin:o,r,counts,effects,worn}=d
  let bonus=effects.longstrider?10:0
  if(counts.barbarian>=5&&worn?.group!=='heavy_armor')bonus+=10
  if(counts.monk>=2&&!worn&&!d.shield)bonus+=10+5*[6,10,14,18].filter(n=>counts.monk>=n).length
  if(worn?.strength>d.scores[0]&&r.id!=='dwarf')bonus-=10
  const stopped=h.exhaustion>=5||['grappled','restrained','paralyzed','stunned','petrified','unconscious'].some(s=>d.conditions.has(s))
  const speed=base=>stopped?0:Math.max(0,Math.floor((base+bonus)*(effects.haste?2:1)/(h.exhaustion>=2?2:1)))
  const scout=d.jobs.some(j=>j.sub?.id==='scout'&&j.levels>=9)?10:0
  let walk=o.speed+scout+(effects.stoneSpeed||0)
  if(effects.rage&&d.selected.spirit==='Лось')walk+=15
  if(d.canAct&&d.jobs.some(j=>j.sub?.id==='glory'&&j.levels>=7))walk+=10
  d.speed=speed(walk)
  // A fixed speed has its own base. Mobile is already in o.speed, Squat Nimbleness affects walking only.
  const mobile=d.feats.some(f=>f.id==='mobile')?10:0
  const other=(base,extra=0)=>base===true?d.speed:speed(base+mobile+extra)
  if(o.swim)d.swim=other(o.swim,scout)
  if(o.climb)d.climb=other(o.climb,scout)
  if(o.fly&&worn?.group!=='heavy_armor'&&(r.id==='tiefling'||worn?.group!=='medium_armor'))d.fly=other(o.fly)
}

function finishMovement14(d){
  if(d.effects.feignDeath){
    for(const key of ['speed','climb','swim','fly'])if(d[key]!=null)d[key]=0
    if(d.shape)for(const key of Object.keys(d.shape.movement))d.shape.movement[key]=0
  }
  if(d.effects.spiderClimb){
    d.climb=Math.max(d.climb||0,d.shape?d.shape.movement.speed||0:d.speed)
    if(d.shape)d.shape.movement.climb=Math.max(d.climb,d.shape.movement.climb||0)
  }
}

function finishDefenses14(d){
  if(d.effects.mindBlank){
    d.wards.immune.push('Психический')
    d.immuneConditions.add('charmed')
  }
  if(d.effects.feignDeath)d.wards.resist.push(...damageTypes.filter(type=>type!=='Психический'))
  for(const key of d.immuneConditions)d.conditions.delete(key)
  if(!d.exhaustion&&d.conditions.has('poisoned'))d.passive=d.passive.map(n=>n-5)
  d.wards.immune=unique(d.wards.immune)
  d.wards.resist=unique(d.wards.resist).filter(t=>!d.wards.immune.includes(t))
}

export function calculate14(h,playing=true){
  const p=progression(h)
  const career=career14(h,p.scores,p.origin.languages)
  const r=races14[h.race],b=backgrounds14[h.bg],c=classes.get(h.path[0])
  const d={...career,...p,classic:true,r,b,c,level:h.level,sub:career.jobs[0].sub,exhaustion:h.exhaustion,
    conditions:new Set(h.conditions),effects:{},bonuses:[],magicGear:{saves:0},traits:p.feats.map(f=>f.name),
    warnings:[...p.warnings,...career.warnings]}
  const {origin:o,counts,pb}=d
  if(h.mode==='buy'&&points(p.base)!==27)d.warnings.push('Распределено '+points(p.base)+' из 27 очков.')
  if(p.scores.some(n=>n>20))d.warnings.push('Проверьте предел характеристик 20.')
  if(counts.barbarian===20)for(const i of [0,2])d.scores[i]=Math.min(24,d.scores[i]+4)
  const mods=d.mods=d.scores.map(n=>Math.floor((n-10)/2))
  const half=counts.bard>=2?Math.floor(pb/2):0
  const champion=career.jobs.some(j=>j.sub?.name==='Чемпион'&&j.levels>=7)
  const checks=d.checks=mods.map((n,i)=>n+(champion&&i<3?Math.ceil(pb/2):half))
  resolveToolConflicts14(h,d.origin,d.prof)
  resolveFeatChoices14(h,d)
  if(d.styles.includes('Превосходная техника')){
    const options=maneuvers14.filter(name=>!o.maneuvers.includes(name)&&!d.choices.some(c=>c.key.startsWith('maneuver')&&c.value===name))
    const key='maneuverStyle',value=options.includes(h.choices[key])?h.choices[key]:options[0]
    d.choices.push({key,label:'Превосходная техника · приём',options,value,brief:maneuverNotes[value]})
  }
  d.prof=skillChoices(h,d)
  d.training=armorTraining(career,o)
  d.skillBonus=Object.fromEntries(skills.map(s=>[s,d.prof.trained.includes(s)?mods[skillStat[s]]+pb*(d.prof.expert.includes(s)?2:1):checks[skillStat[s]]]))
  d.passive=['Восприятие','Проницательность','Расследование'].map((s,i)=>10+d.skillBonus[s]+[o.passivePerception,0,o.passiveInvestigation][i]-(h.exhaustion?5:0))
  // Hare-Trigger replaces half proficiency on this check only.
  d.initiative=((r.legacyOf||r.id)==='harengon'?mods[1]+pb:checks[1])+o.initiative
  d.saveProfs=counts.monk>=14?[0,1,2,3,4,5]:unique([...c.saves,...o.saves,...counts.rogue>=15?[4]:[]])
  d.wards={resist:o.resist.map(s=>s[0].toUpperCase()+s.slice(1)),weak:[],immune:[]}
  d.dark=o.dark
  for(const {sub,levels} of d.jobs){
    const tag=sub?.id
    if(tag==='war-magic')d.initiative+=mods[3]
    if(tag==='chronurgy')d.initiative+=Math.max(0,mods[3])
    if(tag==='battlerager'&&!['dwarf','duergar'].includes(r.id))
      d.warnings.push('Путь бушующего в бою · в Забытых Королевствах для этого происхождения нужно разрешение мастера.')
    if(tag==='swashbuckler')d.initiative+=mods[5]
    if(tag==='gloom-stalker'){
      d.initiative+=mods[4]
      d.dark=Math.max(d.dark,o.dark?o.dark+30:60)
    }
    if(tag==='shadow-magic')d.dark=Math.max(d.dark,120)
    if(tag==='twilight')d.dark=Math.max(d.dark,300)
    if(tag==='watchers'&&levels>=7)d.initiative+=pb
    if(tag==='fey-wanderer')for(const s of skills)if(skillStat[s]===5)d.skillBonus[s]+=Math.max(1,mods[4])
    if(tag==='rune-knight'){
      const known=d.choices.filter(c=>c.key.startsWith('rune')).map(c=>c.value)
      if(known.includes('Руна камня'))d.dark=Math.max(d.dark,120)
      if(known.includes('Руна холма'))d.wards.resist.push('Яд')
    }
    if(tag==='samurai'&&levels>=7)d.skillBonus['Убеждение']+=mods[4]
    if((tag==='samurai'||tag==='gloom-stalker')&&levels>=7){
      const key=tag+'Save',options=[3,5].filter(i=>!d.saveProfs.includes(i)).map(i=>abilities[i])
      if(!d.saveProfs.includes(4))d.saveProfs.push(4)
      else if(options.length){
        const value=options.includes(h.choices[key])?h.choices[key]:options[0]
        d.choices.push({key,label:sub.name+' · спасбросок',value,options})
        d.saveProfs.push(abilities.indexOf(value))
      }
    }
    if(levels<6)continue
    if(tag==='forge')d.wards[levels>=17?'immune':'resist'].push('Огонь')
    if(tag==='storm-herald')d.wards.resist.push({'Пустыня':'Огонь','Море':'Электричество','Тундра':'Холод'}[d.selected.stormAura])
    if(tag==='storm-sorcery')d.wards[levels>=18?'immune':'resist'].push('Электричество','Звук')
    if(tag==='celestial')d.wards.resist.push('Излучение')
    if(tag==='fathomless')d.wards.resist.push('Холод')
    if(tag==='genie')d.wards.resist.push({'Дао':'Дробящий','Джинн':'Звук','Ифрит':'Огонь','Марид':'Холод'}[d.selected.genie])
    if(tag==='aberrant-mind')d.wards.resist.push('Психический')
    if(tag==='alchemist'&&levels>=15)d.wards.resist.push('Кислота','Яд')
  }
  d.maxAttacks=career.attacks
  const diceBySize=new Map()
  const hp=h.path.reduce((sum,id,i)=>{
    const die=classes.get(id).die
    diceBySize.set(die,(diceBySize.get(die)||0)+1)
    return sum+Math.max(1,(i?die/2+1:die)+mods[2])+o.hpPerLevel
  },0)+(career.jobs.find(j=>j.sub?.id==='draconic')?.levels||0)+h.hpBonus
  d.hp=Math.max(1,Math.floor(hp/(h.exhaustion>=4?2:1)))
  h.damage=Math.min(d.hp,h.damage)
  d.canRest=h.damage<d.hp&&!isDead(h,d)
  if(h.wild&&!wildLevel14(d))h.wild=null
  if(h.wild&&h.damage>=d.hp)delete h.wild.effects[41]
  if(h.wild?.sheepHp&&(h.damage>=d.hp||isDead(h,d)))endWild14(h.wild,77)
  if(h.rage&&!canKeepRage(h,d)){
    endRage14(h)
    if(h.exhaustion!==d.exhaustion)return calculate14(h)
  }
  Object.assign(d,equipment(h,d))
  if(h.rage){
    // The Bear spirit (p. 50) has its own resistance, with no armor restriction.
    const resist=d.selected.spirit==='Медведь'?damageTypes.filter(t=>t!=='Психический'):d.effects.rage?damageTypes.slice(0,3):[]
    d.wards.resist=unique([...d.wards.resist,...resist])
    if(counts.barbarian>=6&&d.jobs.some(j=>j.sub?.id==='berserker')){
      d.effects.mindlessRage=true
      d.conditions.delete('charmed')
      d.conditions.delete('frightened')
    }
  }
  d.canAct=h.damage<d.hp&&!incapacitated(h)
  if(h.martial.pin){
    if(d.canAct&&d.feats.some(f=>f.id==='grappler'))d.conditions.add('restrained')
    else delete h.martial.pin
  }
  if(!d.canAct||!h.spent.thirdEye)delete h.choices.thirdEye
  if(h.focus&&(h.rage||!d.canAct))h.focus=null
  syncAlchemy14(h)
  if(h.shape)applyShape14(h,d)
  if(d.worn?.group==='heavy_armor'&&d.feats.some(f=>f.id==='heavy-armor-master'))d.effects.heavyMaster=true
  activeSpells14(h,d)
  applyWild14(h,d,damageTypes)
  applyStone14(h,d)
  if(!d.shape)movement14(h,d)
  d.canCast=d.canAct&&!h.rage&&!d.untrained&&(!d.shape||counts.druid>=18)
  d.auraBonus=counts.paladin>=6&&h.damage<d.hp&&!h.conditions.includes('unconscious')&&h.exhaustion<6?Math.max(1,mods[5]):0
  d.saves=mods.map((v,i)=>v+(d.saveProfs.includes(i)?pb:0)+d.auraBonus+h.saveBonus)
  if(d.shape)finishShape14(h,d)
  finishMovement14(d)
  applyMartial14(h,d,damageTypes)
  d.magic=magic14(h,d)
  // The cantrip can also come from a feat, Pact of the Tome or Magical Secrets.
  if(d.requiresBlast&&!d.magic.sources.some(src=>src.spells.some(r=>r.spell.id==='eldritch-blast')))
    d.warnings.push('Для выбранных воззваний требуется «Мистический заряд».')
  syncUndead14(h,d)
  if(h.wild?.cast&&!d.magic.sources.some(s=>s.id==='sorcerer'&&s.spells.some(r=>r.spell.level>0&&r.spell.id===h.wild.cast)))delete h.wild.cast
  for(const g of d.magic.groups)if(!g.optional&&g.selected.length<g.max)d.warnings.push(g.src+' · '+g.label+' '+g.selected.length+' / '+g.max)
  const hitDice=[...diceBySize].map(([die,max])=>({name:'Кости хитов · к'+die,key:'hit'+die,max,die,reset:'long'}))
  const extras=[]
  if(r.id==='dragonborn'){
    const fizban=r.sub[h.line].source==='FTD'
    extras.push({name:'Оружие дыхания',key:'breath',max:fizban?pb:1,reset:fizban?'long':'short'})
  }
  if(o.halfOrcTraits)extras.push({name:'Непоколебимая стойкость',key:'endurance',max:1,reset:'long'})
  if(d.feats.some(f=>f.id==='lucky'))extras.push({name:'Очки удачи',key:'featLucky',max:3,reset:'long'})
  if(d.feats.some(f=>f.id==='martial-adept'))extras.push({name:'Кость превосходства · к6',key:'adept',max:1,reset:'short'})
  if(d.feats.some(f=>f.id==='metamagic-adept'))extras.push({name:'Адепт метамагии · очки',key:'metaAdept',max:2,reset:'long'})
  if(d.styles.includes('Превосходная техника'))extras.push({name:'Превосходная техника · к6',key:'styleDie',max:1,reset:'short'})
  if(d.selected.pact==='Договор талисмана')extras.push({name:'Договор талисмана · к4',key:'talisman',max:pb,reset:'long'})
  d.resources=[...hitDice,...d.magic.slotPools,...career.resources,...d.magic.resources,...extras,
    ...h.resources.map((r,i)=>({...r,key:'custom'+i}))].map(r=>({...r,left:Math.max(0,r.max-(h.spent[r.key]||0))}))
  setupWard14(h,d)
  d.immuneConditions=new Set(d.shape?.immuneConditions)
  if(counts.monk>=10||r.immune?.includes('яд')){
    d.wards.immune.push('Яд')
    d.immuneConditions.add('poisoned')
  }
  for(const {sub,levels} of d.jobs){
    if(levels<10)continue
    if(sub?.id==='necromancy'||sub?.id==='undead')d.wards.resist.push('Некротический')
    if(sub?.id==='old')d.wards.resist.push('Психический')
    if(sub?.id==='archfey')d.immuneConditions.add('charmed')
    if(sub?.id==='divination'&&h.spent.thirdEye&&h.choices.thirdEye==='dark')d.dark=Math.max(d.dark,60)
  }
  applyDivine14(h,d)
  syncPrey14(h,d)
  applyDraconic14(h,d)
  applySupport14(h,d)
  syncConjuration14(h,d)
  syncIllusion14(h,d)
  syncEnchantment14(h,d)
  if(h.control?.length)h.control=h.control.filter(g=>activeControl14(h,g))
  if(playing&&h.wild?.sheepHp)return sheep14(h,d,damageTypes)
  finishDefenses14(d)
  return d
}

export function rest14(h,d,long){
  if(!d.canRest)return
  if(d.sheep)d=calculate14(h,false)
  resetMeta14(h)
  delete h.martial.pin
  restSupport14(h)
  advance14(h,long?4800:600)
  if(h.shape)delete h.shape.web
  delete h.spent.song
  delete h.spent.relentless
  delete h.choices.thirdEye
  let recovery=Math.max(1,Math.floor(h.level/2))
  for(const r of d.resources){
    if(!long&&r.key==='sorcery'&&d.counts.sorcerer===20)h.spent.sorcery=Math.max(0,r.max-r.left-4)
    if(r.die&&long){
      const n=Math.min(r.max-r.left,recovery)
      h.spent[r.key]=r.max-r.left-n
      recovery-=n
    }else if(r.reset==='short'||long&&r.reset==='long')delete h.spent[r.key]
  }
  if(long){
    restDivine14(h,d)
    restStone14(h)
    restEnchantment14(h)
    delete h.spent.overchannel
    h.portent=[]
    delete h.spent.ward
    h.shape=null
    h.createdSlots.fill(0)
    h.focus=null
    h.damage=h.temp=h.deathSuccesses=h.deathFails=0
    h.exhaustion=Math.max(0,h.exhaustion-1)
  }
}

export function change14(h,d,key,value){
  if(key==='condition'&&d.immuneConditions.has(value)&&!h.conditions.includes(value))return
  if(key==='exhaustion'&&d.shape?.elemental&&value>h.exhaustion)return
  const [field,id,part]=key.split('.')
  if(key==='level'){
    h.level=clamp(value,1,20)
    h.path=h.path.slice(0,h.level)
    while(h.path.length<h.level)h.path.push(h.path.at(-1))
  }else if(field==='path'&&classes.has(value)){
    if(!+id&&new Set(h.path).size===1)h.path.fill(value)
    else h.path[+id]=value
  }else if(field==='sub')h.subclasses[id]=+value
  else if(field==='choice')h.choices[key.slice(7)]=String(value)
  else if(field==='advance'){
    if(value==='')delete h.advances[id]
    else if(value==='asi')h.advances[id]={a:0,b:0}
    else h.advances[id]={feat:value}
  }else if(field==='increase')h.advances[id][part]=+value
  else if(key==='race'){h.race=+value;h.line=0}
  else if(['line','bg'].includes(key))h[key]=+value
  else if(key==='mode'){
    if(h.mode===value)return
    h.mode=value
    h.scores=value==='buy'?[8,8,8,8,8,8]:value==='manual'?[...d.base]:defaults(d.c)
  }else if(field==='score'){
    const i=+id
    const next=clamp(value,h.mode==='buy'?8:1,h.mode==='buy'?15:30)
    if(h.mode==='standard'){
      const at=h.scores.indexOf(next)
      if(at<0)return
      h.scores[at]=h.scores[i]
    }
    const proposed=[...h.scores]
    proposed[i]=next
    if(h.mode!=='buy'||points(proposed)<=27)h.scores=proposed
  }else if(key==='hp'&&h.wild?.sheepHp){
    h.wild.sheepHp=clamp(value,0,3)
    if(!h.wild.sheepHp)endWild14(h.wild,77)
  }else if(key==='hp'&&h.shape&&d.shape){
    h.shape.hp=clamp(value,0,d.shape.hp)
    if(!h.shape.hp)h.shape=null
  }else if(key==='hp')setHitPoints(h,d,value)
  else if(key==='shield'||key==='armor')h[key]=value
  else if(key==='gold')h.goldDelta=Math.round((Number(value)-d.origin.gold)*100)/100
  else if(key==='condition')h.conditions=h.conditions.includes(value)?h.conditions.filter(k=>k!==value):[...h.conditions,value]
  else if(['hpBonus','acBonus','saveBonus'].includes(key))h[key]=clamp(value,-999,999)
  else if(['experience','temp','exhaustion'].includes(key))h[key]=clamp(value,0,{experience:9999999,temp:9999,exhaustion:6}[key])
  if(incapacitated(h))h.focus=null
  if(h.rage&&!canKeepRage(h,d))endRage14(h)
}

export function inventory14(h,d,id,action){
  const item=gearItem14(id)
  if(!item||!['take','drop','buy','sell'].includes(action))return
  if(id==='healers-kit')return tradeKit14(h,d,action)
  const add=action==='buy'||action==='take'
  if((action==='buy'||action==='sell')&&item.price==null)return 'У предмета нет цены'
  if(add&&h.bag[id]>=9999)return 'Уже есть 9999 экземпляров этого предмета'
  if(action==='sell'&&!(h.bag[id]>0))return 'Стартовое снаряжение можно заменить или убрать'
  if(action==='buy'&&item.price>d.gold)return 'Не хватает золота'
  if(!add&&!d.items.some(row=>row.item===item))return
  h.bag[id]=(h.bag[id]||0)+(add?1:-1)
  if(!h.bag[id])delete h.bag[id]
  if(action==='buy'||action==='sell')h.goldDelta=Math.round((h.goldDelta+(item.price||0)*(add?-1:0.5))*100)/100
}
