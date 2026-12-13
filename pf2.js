import {folkFeats} from './pf2-folk.js'
import {peoples,versatileHeritages,senses,backgrounds,classes,skills,skillFeats,kit,armor,general} from './pf2-data.js'

export const isPF=h=>h?.system==='pf2e'
const int=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isSafeInteger(n)?n:lo))
const choose=(value,options)=>options.includes(value)?value:options[0]
const pick=(data,key)=>choose(key,Object.keys(data))
const stats=[0,1,2,3,4,5]
const allSkills=[...Object.keys(skills),'Знание · Архитектура','Знание · Мореплавание','Знание · Генеалогия']
const sides=(n=20)=>1+Math.floor(Math.random()*n)
const unique=(list,n,available)=>[...new Set([...list.filter(x=>available.includes(x)),...available])].slice(0,n)

export function createPF(random=false){
  const sample=map=>Object.keys(map)[Math.floor(Math.random()*Object.keys(map).length)]
  const h={
    system:'pf2e',version:1,level:1,name:'Руна Вейл',portrait:'',portraitStyle:'female',portraitHidden:false,
    player:'',notes:'',equipment:'',languages:'',lore:'',appearance:'',past:'',
    ancestry:'human',heritage:'skilled',ancestryFeat:'aid',general:'fleet',bonusGeneral:'',bonusClass:'',elfHeritage:'',featChoice:'',background:'warrior',profession:'fighter',
    size:'Средний',adaptation:'',mighty:false,heritageSkill:'',folkSkill:'',folkLore:'',loreOne:'',loreTwo:'',
    traditional:false,folk:[0,2],origin:[0,4],key:0,free:[0,1,2,4],baseSkill:'Атлетика',
    trained:['Медицина','Скрытность','Выживание','Акробатика'],expert:'',classFeat:'sudden',secondFeat:'vicious',skillFeat:'',secondSkill:'',
    kit:'sword',armor:'breastplate',shield:true,shieldHP:20,
    damage:0,temp:0,wounded:0,dying:0,dead:false,heroPoints:1,fear:0,xp:0,
    turn:1,log:[],reaction:true,target:18,manual:0,dc:15,sneak:false
  }
  if(random){
    h.ancestry=sample(peoples)
    h.background=sample(backgrounds)
    h.portraitStyle=Math.random()<.5?'male':'female'
    h.heritage=sample(heritageOptions(h.ancestry))
    h.ancestryFeat=sample(featOptions(normalizePF(h)).feats)
    if(Math.random()<.5)setProfession(h,'rogue')
    h.classFeat=sample(Object.fromEntries(Object.entries(classes[h.profession].feats).filter(([,f])=>!f[2])))
  }
  return normalizePF(h)
}
function setProfession(h,key){
  h.profession=key
  const rogue=key==='rogue'
  h.key=rogue?1:0
  h.folk=[h.key,2]
  h.origin=[backgrounds[h.background].options[0],h.key]
  h.free=rogue?[1,2,3,4]:[0,1,2,4]
  h.kit=rogue?'short':'sword'
  h.armor=rogue?'leather':'breastplate'
  h.shield=!rogue
  h.sneak=false
  h.classFeat=h.secondFeat=''
}
export function heritageOptions(ancestry){
  const options={...peoples[ancestry].heritages,...versatileHeritages}
  if(ancestry==='skeleton')delete options.duskwalker
  return options
}
const heritageOf=h=>peoples[h.ancestry].heritages[h.heritage]||versatileHeritages[h.heritage]
// Only the first ancestry slot exists at character levels 1 and 2. Test
// prerequisites before applying benefits from that slot.
function featOptions(h){
  const heritage=heritageOf(h),r=peoples[h.ancestry]
  const options={...r.feats,...peoples[heritage.kin]?.feats,...heritage.feats}
  const {swim}=movements(h)
  const {locked}=training(h,0,null)
  const feats={},blocked={}
  for(const [key,f] of Object.entries(options)){
    let reason=''
    if(h.heritage==='h257'&&key==='luck')reason='Эту удачу заменяет сглаз проклятого полурослика.'
    else if(f.heritages&&!f.heritages.includes(h.heritage))reason=f.req
    else if(f.skill&&!locked.includes(f.skill)&&!h.trained.includes(f.skill))reason=f.req
    else if(f.lowLight&&!r.sight&&!heritage.vision)reason=f.req
    else if(f.requires)reason=f.req+' · нужен дополнительный выбор черты народа.'
    else if([4474,947].includes(f.id))reason=f.req
    else if((f.id===5300&&h.adaptation!=='aquatic')||(f.id===5303&&swim)||(f.id===5635&&!swim))reason=f.req
    else if([7612,7614].includes(f.id)&&h.heritage!=='ardande'&&
      (h.heritage==='h265'||h.ancestry==='yaoguai'&&h.heritage!=='h416'))reason=f.req
    if(reason)blocked[key]={feat:f,reason}
    else feats[key]=f
  }
  return {feats,blocked}
}
const featOf=h=>folkFeats[h.ancestryFeat]
const elfOf=h=>h.ancestryFeat==='feat4568'?peoples.elf.heritages[h.elfHeritage]:null
export const senseChoices=['Сумеречное зрение','Ночное зрение','Эхолокация 10 фт.','Обоняние 30 фт.','Виброчувствительность 30 фт.']
function folkStats(h){
  const r=peoples[h.ancestry],heritage=heritageOf(h)
  if(heritage.boosts&&(h.heritage!=='h374'||h.mighty))return heritage
  return r
}
function folkHP(h){
  if(h.ancestry==='awakened-animal')return h.size==='Большой'?10:h.size==='Средний'?8:6
  return heritageOf(h).hp||peoples[h.ancestry].hp
}
const hasGeneral=(h,k)=>h.heritage==='versatile'&&h.general===k||h.bonusGeneral===k
const tough=h=>heritageOf(h).tough||hasGeneral(h,'tough')
function movements(h,feat){
  const r=peoples[h.ancestry],heritage=heritageOf(h)
  let speed=heritage.speed??r.speed,swim=heritage.swim??r.swim
  if(h.heritage==='h372'&&h.adaptation==='swim')swim=15
  if(h.ancestry==='awakened-animal'&&h.adaptation==='aquatic'){
    speed=0
    swim=h.heritage==='h291'?30:20
  }
  let climb=heritage.climb
  switch(feat?.id){
    case 3342:speed=30;break
    case 5300:speed=20;break
    case 3986:case 5303:swim=Math.max(swim||0,10);break
    case 4568:swim=elfOf(h)?.swim||swim;break
    case 7202:
      if(h.featChoice==='Плавание')swim=Math.max(swim||0,10)
      else climb=Math.max(climb||0,10)
      break
    case 8076:swim=swim?swim+5:15;break
    case 8077:climb=climb?climb+5:20;break
    case 9002:if(h.heritage==='h362')swim=20;break
  }
  return {speed,swim,climb}
}
function normalizeFolk(h){
  const r=peoples[h.ancestry]
  const heritage=heritageOf(h)
  h.size=heritage.size||choose(h.size,r.sizes)
  h.adaptation=h.heritage==='h372'?choose(h.adaptation,['climb','swim']):
    h.ancestry==='awakened-animal'&&(h.heritage==='h291'||heritage.feats)?choose(h.adaptation,['land','aquatic']):''
  h.mighty=h.heritage==='h374'&&h.mighty
  h.heritageSkill=choose(h.heritageSkill,heritage.anySkill?Object.keys(skills):heritage.training||[''])
  const {feats}=featOptions(h)
  h.ancestryFeat=pick(feats,h.ancestryFeat)
  const feat=feats[h.ancestryFeat]
  h.elfHeritage=feat.id===4568?pick(peoples.elf.heritages,h.elfHeritage):''
  h.featChoice=choose(h.featChoice,feat.id===5302?senseChoices:feat.id===7202?['Плавание','Лазание']:[''])
  if(feat.id===8049)h.size='Небольшой'
  h.folkSkill=choose(h.folkSkill,feat.training||[''])
  h.folkLore=choose(h.folkLore,feat.lore||[''])
}
function modifiers(h){
  const race=folkStats(h),values=[0,0,0,0,0,0]
  if(h.traditional){
    if(race.flaw!=null)values[race.flaw]--
    for(const i of race.boosts)values[i]++
  }
  for(const i of [...h.folk,...h.origin,h.key,...h.free])values[i]++
  return values
}
function training(h,intelligence,feat=featOf(h)){
  const bg=backgrounds[h.background],c=classes[h.profession]
  const sources=[bg.skill,...(h.profession==='rogue'?['Скрытность','Воровство']:[h.baseSkill])]
  sources.push(...(heritageOf(h).trained||[]),...(feat?.trained||[]))
  if(h.heritageSkill)sources.push(h.heritageSkill)
  if(feat&&h.folkSkill)sources.push(h.folkSkill)
  const locked=[...new Set(sources)]
  const available=allSkills.filter(k=>!locked.includes(k))
  const count=c.trained+intelligence+(h.heritage==='skilled'?1:0)+(feat?.extraSkills||0)+sources.length-locked.length
  return {locked,available,count}
}
export function skillOptions(h){
  const {locked}=training(h,modifiers(h)[3])
  const list=[...locked,...h.trained]
  const options=Object.entries(skillFeats).filter(([id,[req]])=>list.includes(req)&&id!==backgrounds[h.background].feat&&id!==heritageOf(h).feat).map(([id])=>id)
  return [...options,...list.map(k=>'Уверенность · '+k).filter(s=>s!==backgrounds[h.background].feat)]
}
export function skillNote(name){
  return skillFeats[name]?.[1]||'Вместо броска можно взять 10 плюс бонус умения в выбранном навыке. Остальные модификаторы не применяются.'
}
export function limit(h){return heritageOf(h).diehard||h.ancestryFeat==='feat4543'?5:4}
export function maxHP(h,con=modifiers(h)[2]){
  return folkHP(h)+(classes[h.profession].hp+con+Number(!!tough(h)))*h.level
}
export function normalizePF(h){
  h.heritage=pick(heritageOptions(h.ancestry),h.heritage)
  const r=folkStats(h),b=backgrounds[h.background],c=classes[h.profession]
  h.general=pick(general,h.general)
  h.traditional=!!r.boosts&&h.traditional
  h.folk=h.traditional?unique(h.folk,1,stats.filter(i=>!r.boosts.includes(i))):unique(h.folk,2,stats)
  h.origin[0]=choose(h.origin[0],b.options)
  h.origin[1]=choose(h.origin[1],stats.filter(i=>i!==h.origin[0]))
  h.key=choose(h.key,c.keys)
  h.free=unique(h.free,4,stats)
  h.baseSkill=choose(h.baseSkill,['Атлетика','Акробатика'])
  normalizeFolk(h)
  h.bonusGeneral=h.ancestryFeat==='feat4476'?choose(h.bonusGeneral,Object.keys(general).filter(k=>h.heritage!=='versatile'||k!==h.general)):''
  const {locked,count,available}=training(h,modifiers(h)[3])
  // A change of class or Intelligence may reduce the number of free skills.
  const required=featOf(h).skill
  if(required&&h.trained.includes(required)&&!locked.includes(required)&&h.trained.indexOf(required)>=count)h.trained.unshift(required)
  h.trained=unique(h.trained,count,available)
  h.expert=choose(h.expert,[...locked,...h.trained])
  h.classFeat=choose(h.classFeat,Object.keys(c.feats).filter(k=>!c.feats[k][2]))
  h.bonusClass=h.ancestryFeat==='feat4478'?choose(h.bonusClass,Object.keys(c.feats).filter(k=>!c.feats[k][2]&&k!==h.classFeat)):''
  h.secondFeat=choose(h.secondFeat,Object.keys(c.feats).filter(k=>k!==h.classFeat&&k!==h.bonusClass))
  const options=skillOptions(h)
  h.skillFeat=choose(h.skillFeat,options)
  h.secondSkill=choose(h.secondSkill,options.filter(k=>h.profession!=='rogue'||k!==h.skillFeat))
  h.kit=pick(kit,h.kit)
  h.armor=pick(armor,h.armor)
  if(armor[h.armor].medium&&h.profession==='rogue')h.armor='leather'
  if(!kit[h.kit].finesse||h.profession!=='rogue')h.sneak=false
  h.damage=Math.min(h.damage,maxHP(h))
  h.wounded=int(h.wounded,0,9)
  h.dying=int(h.dying,0,limit(h))
  if(h.dying>=limit(h))h.dead=true
  if(h.dying||h.dead)h.damage=maxHP(h)
  return h
}

export function readPF(input){
  if(!isPF(input)||input.version!==1||![1,2].includes(input.level)||typeof input.name!=='string'||
    ![[peoples,'ancestry'],[classes,'profession'],[backgrounds,'background']].every(([map,key])=>typeof input[key]==='string'&&Object.hasOwn(map,input[key])))
    throw Error('Нужен герой PF2e Remaster из Кузницы, 1-го или 2-го уровня.')
  const h=createPF()
  for(const key of Object.keys(h)){
    const value=input[key]
    if(typeof h[key]==='string'&&typeof value==='string')h[key]=value.slice(0,key==='portrait'?400000:6000)
    if(typeof h[key]==='boolean'&&typeof value==='boolean')h[key]=value
  }
  if(h.portrait&&!/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(h.portrait))throw Error('Некорректный формат портрета.')
  h.portraitStyle=choose(h.portraitStyle,['female','male'])
  if(!h.portrait)h.portraitHidden=false
  h.level=input.level
  for(const [key,max] of Object.entries({damage:9999,temp:9999,dying:5,wounded:9,heroPoints:3,fear:9,xp:99999,turn:99999,target:99,dc:99,manual:20,shieldHP:20,key:5})){
    if(Number.isSafeInteger(input[key]))h[key]=int(input[key],['target','turn','dc'].includes(key)?1:0,max)
  }
  for(const key of ['folk','origin','free','trained'])if(Array.isArray(input[key]))h[key]=input[key].slice(0,20)
  if(Array.isArray(input.log)){
    for(const a of input.log.slice(0,4)){
      if(!a||typeof a.id!=='string'||!Object.hasOwn(moves,a.id))continue
      const {cost,attacks,reaction}=moves[a.id]
      if(reaction&&h.log.some(m=>m.id===a.id))continue
      if(cost+h.log.reduce((sum,m)=>sum+moves[m.id].cost,0)>3)break
      if((attacks||reaction)&&a.id!=='combat')h.log.push({id:a.id,die:int(a.die,1,20),bonus:int(a.bonus,-100,100),target:int(a.target,1,99),damage:int(a.damage,0,999)})
      else h.log.push({id:a.id})
    }
  }
  return normalizePF(h)
}

export function editPF(h,key,value){
  const [field,slot]=key.split('.')
  if(['folk','origin','free','trained'].includes(field))h[field][Number(slot)]=value
  else if(field==='profession'&&Object.hasOwn(classes,value)&&value!==h.profession)setProfession(h,value)
  else if(['ancestry','background','profession'].includes(field)){
    if(!Object.hasOwn({ancestry:peoples,background:backgrounds,profession:classes}[field],value))return
    h[field]=value
  }else if(['traditional','shield','sneak','mighty'].includes(field))h[field]=value===1
  else if(['size','adaptation','heritageSkill','bonusGeneral','bonusClass','elfHeritage','featChoice','folkSkill','folkLore','kit','armor','baseSkill','ancestryFeat','heritage','classFeat','skillFeat','expert','general','secondFeat','secondSkill','key','level'].includes(field)){
    if(field==='level'&&![1,2].includes(value))return
    h[field]=value
  }else return
  normalizePF(h)
}

export const moves={
  strike:{name:'Удар',cost:1,attacks:1},
  move:{name:'Перемещение',cost:1},raise:{name:'Поднять щит',cost:1},
  other:{name:'Другое действие',cost:1},combat:{name:'Другая атака',cost:1,attacks:1},
  reactive:{name:'Ответный удар',cost:0,reaction:true},
  sudden:{name:'Стремительная атака',cost:2,attacks:1,feat:true},
  vicious:{name:'Мощный удар',cost:2,attacks:2,feat:true},
  intimidating:{name:'Устрашающий удар',cost:2,attacks:1,feat:true},
  lunge:{name:'Выпад',cost:1,attacks:1,feat:true},
  quick:{name:'Быстрое извлечение',cost:1,attacks:1,feat:true}
}
export const degrees=['Критический провал','Провал','Успех','Критический успех']
export function check(die,bonus,dc){
  const total=die+bonus,delta=total-dc
  const base=delta>=10?3:delta>=0?2:delta<=-10?0:1
  const grade=int(base+(die===20?1:die===1?-1:0),0,3)
  return {total,grade,shift:grade-base}
}
const proficiency=(rank,level)=>rank?level+rank*2:0
export function calculatePF(h){
  const r=peoples[h.ancestry],b=backgrounds[h.background],c=classes[h.profession]
  const mods=modifiers(h),[str,dex,con,intel,wis]=mods
  const trainingInfo=training(h,intel)
  const expert=h.level===2&&h.profession==='rogue'?h.expert:''
  const heritage=heritageOf(h),{feats,blocked}=featOptions(h),feat=feats[h.ancestryFeat],elf=elfOf(h)
  const move=movements(h,feat)
  const natural=heritage.natural?h.heritage:feat.id===3095?h.ancestryFeat:''
  const a=heritage.natural?{...armor.breastplate,name:heritage.natural,price:0,bulk:0}:
    feat.id===3095?{...armor.none,name:feat.name,medium:true,bonus:3,cap:1}:
    h.armor==='none'&&[8051,5735].includes(feat.id)?{...armor.none,bonus:1,cap:3}:armor[h.armor]
  const w=kit[h.kit]
  const speedBonus=Number([4409,4552].includes(feat.id))+Number(hasGeneral(h,'fleet'))
  const speed=move.speed?Math.max(5,move.speed+5*speedBonus-(a.medium&&str<a.str&&h.ancestryFeat!=='iron'?5:0)):0
  const penalty=str<a.str?(a.medium?2:1):0
  const entries=[...Object.entries(skills),...h.trained.filter(k=>!Object.hasOwn(skills,k)).map(k=>[k,3])]
  const skillList=entries.map(([key,attr])=>{
    const rank=key===expert?2:Number(trainingInfo.locked.includes(key)||h.trained.includes(key))
    return {key,rank,attr,bonus:mods[attr]+Number(!rank&&h.ancestry==='samsaran')+proficiency(rank,h.level)-h.fear-(attr<=1?penalty:0)}
  })
  const lores=[b.lore,h.folkLore,...(heritage.lore||[])]
  if(h.ancestryFeat==='obsession')lores.push(h.lore.trim()||'Увлечение')
  if(heritage.loreCount)lores.push(h.loreOne.trim()||'Родословная 1')
  if(heritage.loreCount===2)lores.push(h.loreTwo.trim()||'Родословная 2')
  for(const lore of new Set(lores.filter(Boolean))){
    const key='Знание · '+lore
    if(!skillList.some(s=>s.key===key))skillList.push({key,attr:3,rank:1,bonus:intel+proficiency(1,h.level)-h.fear})
  }
  const hp=maxHP(h,con)
  const attacks=h.log.reduce((n,m)=>n+(moves[m.id].attacks||0),0)
  const left=3-h.log.reduce((n,m)=>n+moves[m.id].cost,0)
  const raised=h.shield&&h.shieldHP>10&&h.damage<hp&&h.log.some(m=>m.id==='raise')
  const ac=10+proficiency(a.medium&&h.profession==='rogue'?0:1,h.level)+Math.min(dex,a.cap)+a.bonus+2*Number(raised)-h.fear
  const baseAttack=proficiency(c.attack,h.level)+(w.finesse?Math.max(str,dex):str)-h.fear
  const map=Math.min(2,attacks)*(w.agile?4:5)
  const dmg=w.finesse&&h.profession==='rogue'?Math.max(str,dex):str
  const perception=wis+proficiency(2,h.level)-h.fear
  const saves=[con,dex,wis].map((mod,i)=>mod+proficiency(c.saves[i],h.level)-h.fear)
  saves[1]+=heritage.reflex||0
  const checks=[{key:'Внимание',bonus:perception,rank:2},...['Стойкость','Рефлекс','Воля'].map((key,i)=>({key,bonus:saves[i],rank:c.saves[i]})),...skillList]
  if(feat.id===1424)checks.push({key:'Инициатива · Внимание',bonus:perception+1,rank:2})
  const classFeats=[h.classFeat,...(h.bonusClass?[h.bonusClass]:[]),...(h.level===2?[h.secondFeat]:[])]
  const chosenSkills=[...(h.profession==='rogue'?[h.skillFeat]:[]),...(h.level===2?[h.secondSkill]:[])]
  const features=[[heritage.name,heritage.brief,h.heritage],[feat.name,feat.brief,h.ancestryFeat],
    ...(elf?[[elf.name,elf.brief,h.elfHeritage]]:[]),...(h.bonusGeneral?[general[h.bonusGeneral]]:[]),
    ...(h.featChoice?[[feat.name+' · Выбор',h.featChoice,h.ancestryFeat]]:[]),
    ...(heritage.tough?[general.tough]:[]),...(heritage.feat&&heritage.feat!==b.feat?[[heritage.feat,heritage.feat===backgrounds.hunter.feat?backgrounds.hunter.text:backgrounds.warrior.text]]:[]),...(h.heritage==='versatile'?[general[h.general]]:[]),
    [b.feat,b.text],...c.traits,...classFeats.map(k=>c.feats[k]),...chosenSkills.map(k=>[k,skillNote(k)])]
  const gold=(1500-w.price-a.price-(h.shield?200:0))/100
  const bulk=Math.floor((w.bulk+a.bulk+(h.shield?10:0))/10)
  let sight=r.sight
  for(const entry of [heritage,feat,elf||{}]){
    if(entry.vision==='up')sight=Math.min(2,sight+1)
    else sight=Math.max(sight,entry.vision||0)
  }
  if(feat.id===5302)sight=Math.max(sight,senses.indexOf(h.featChoice))
  const vision=senses[sight],languages=[r.languages,heritage.language,feat.id===4542?'Небесный':''].filter(Boolean).join(', ')
  const dc=10+proficiency(1,h.level)+mods[h.key]-h.fear
  return {r,b,c,mods,heritage,feat,feats,blocked,natural,folk:folkStats(h),folkHP:folkHP(h),swim:move.swim,climb:move.climb,languages,trainingInfo,checks,hp,ac,raised,perception,saves,dc,baseAttack,map,dmg,attacks,left,features,classFeats,vision,
    w,a,speed,gold,bulk,penalty,attack:baseAttack-map,extraLanguages:Math.max(0,intel)+Number(h.ancestry==='human')+(heritage.languages||0)+(feat.languages||0)}
}

export function canAct(h,d,id){
  if(!Object.hasOwn(moves,id)||h.dead||h.damage>=d.hp||moves[id].cost>d.left)return false
  if(id==='raise'&&(!h.shield||h.shieldHP<=10||d.raised))return false
  if(moves[id].reaction)return h.profession==='fighter'&&h.reaction&&!h.log.some(m=>m.id===id)
  return !moves[id].feat||d.classFeats.includes(id)
}
export function takeAction(h,id,roll=sides){
  const d=calculatePF(h),move=moves[id]
  if(!canAct(h,d,id))return false
  const item={id}
  if((move.attacks||move.reaction)&&id!=='combat'){
    const die=h.manual||roll(20),bonus=move.reaction?d.baseAttack:d.attack,target=h.target
    const {grade}=check(die,bonus,target)
    let damage=0
    if(grade>=2){
      const amount=roll(d.w.die)+(id==='vicious'?roll(d.w.die):0)+d.dmg+(h.sneak?roll(6):0)
      damage=Math.max(1,amount)*(grade===3?2:1)
    }
    Object.assign(item,{die,bonus,target,damage})
  }
  if(move.reaction)h.reaction=false
  h.log.push(item)
  return true
}
export function undoAction(h){
  if(h.log.pop()?.id==='reactive')h.reaction=true
}
export function nextTurn(h){
  h.turn=Math.min(99999,h.turn+1)
  h.log=[]
  h.reaction=true
  h.fear=Math.max(0,h.fear-(h.ancestryFeat==='feat4387'?2:1))
}
export function healthPF(h,delta,critical=false,block=false){
  if(h.dead||!Number.isSafeInteger(delta)||!delta)return false
  const d=calculatePF(h)
  if(delta>0){
    if(!h.damage)return false
    h.damage=Math.max(0,h.damage-delta)
    if(h.dying){h.dying=0;h.wounded++}
  }else{
    let amount=-delta
    if(block){
      if(!d.raised||!h.reaction||h.profession!=='fighter'||h.damage===d.hp)return false
      amount=Math.max(0,amount-5)
      h.shieldHP=Math.max(0,h.shieldHP-amount)
      h.reaction=false
    }
    const absorbed=Math.min(h.temp,amount)
    h.temp-=absorbed
    const old=h.damage
    h.damage=Math.min(d.hp,old+amount-absorbed)
    if(amount>=2*d.hp)h.dead=true
    else if(amount&&h.damage===d.hp)h.dying+=1+Number(critical)+(h.dying?0:h.wounded)
  }
  normalizePF(h)
  return true
}
export const recoveryDC=h=>10+(heritageOf(h).nine?0:h.dying)-Number(!!tough(h))
export function recoverPF(h,die){
  if(!h.dying||h.dead)return
  const result=check(die,0,recoveryDC(h))
  h.dying=Math.max(0,h.dying+[2,1,-1,-2][result.grade])
  if(!h.dying)h.wounded++
  normalizePF(h)
  return result
}
