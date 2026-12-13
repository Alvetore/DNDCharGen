import {peoples,backgrounds,classes,skills,skillFeats,kit,armor,general} from './pf2-data.js'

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
    ancestry:'human',heritage:'skilled',ancestryFeat:'aid',general:'fleet',background:'warrior',profession:'fighter',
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
    h.heritage=sample(peoples[h.ancestry].heritages)
    h.ancestryFeat=sample(peoples[h.ancestry].feats)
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
function modifiers(h){
  const race=peoples[h.ancestry],values=[0,0,0,0,0,0]
  if(h.traditional){
    values[race.flaw]--
    for(const i of race.boosts)values[i]++
  }
  for(const i of [...h.folk,...h.origin,h.key,...h.free])values[i]++
  return values
}
function training(h,intelligence){
  const bg=backgrounds[h.background],c=classes[h.profession]
  const sources=[bg.skill,...(h.profession==='rogue'?['Скрытность','Воровство']:[h.baseSkill])]
  if(h.heritage==='winter')sources.push('Выживание')
  const locked=[...new Set(sources)]
  const available=allSkills.filter(k=>!locked.includes(k))
  const count=c.trained+intelligence+(h.heritage==='skilled'?1:0)+(h.ancestryFeat==='skill'?2:0)+sources.length-locked.length
  return {locked,available,count}
}
export function skillOptions(h){
  const {locked}=training(h,modifiers(h)[3])
  const list=[...locked,...h.trained]
  const options=Object.entries(skillFeats).filter(([id,[req]])=>list.includes(req)&&id!==backgrounds[h.background].feat).map(([id])=>id)
  return [...options,...list.map(k=>'Уверенность · '+k).filter(s=>s!==backgrounds[h.background].feat)]
}
export function skillNote(name){
  return skillFeats[name]?.[1]||'Вместо броска можно взять 10 плюс бонус умения в выбранном навыке. Остальные модификаторы не применяются.'
}
export function limit(h){return h.heritage==='scar'?5:4}
export function maxHP(h,con=modifiers(h)[2]){
  const hp={root:10,unbreakable:10,scar:12}[h.heritage]||peoples[h.ancestry].hp
  return hp+(classes[h.profession].hp+con+Number(h.heritage==='versatile'&&h.general==='tough'))*h.level
}
export function normalizePF(h){
  const r=peoples[h.ancestry],b=backgrounds[h.background],c=classes[h.profession]
  h.heritage=pick(r.heritages,h.heritage)
  h.ancestryFeat=pick(r.feats,h.ancestryFeat)
  h.general=pick(general,h.general)
  h.traditional=!!r.boosts&&h.traditional
  h.folk=h.traditional?unique(h.folk,1,stats.filter(i=>!r.boosts.includes(i))):unique(h.folk,2,stats)
  h.origin[0]=choose(h.origin[0],b.options)
  h.origin[1]=choose(h.origin[1],stats.filter(i=>i!==h.origin[0]))
  h.key=choose(h.key,c.keys)
  h.free=unique(h.free,4,stats)
  h.baseSkill=choose(h.baseSkill,['Атлетика','Акробатика'])
  const {locked,count,available}=training(h,modifiers(h)[3])
  h.trained=unique(h.trained,count,available)
  h.expert=choose(h.expert,[...locked,...h.trained])
  h.classFeat=choose(h.classFeat,Object.keys(c.feats).filter(k=>!c.feats[k][2]))
  h.secondFeat=choose(h.secondFeat,Object.keys(c.feats).filter(k=>k!==h.classFeat))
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
  }else if(['traditional','shield','sneak'].includes(field))h[field]=value===1
  else if(['kit','armor','baseSkill','ancestryFeat','heritage','classFeat','skillFeat','expert','general','secondFeat','secondSkill','key','level'].includes(field)){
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
  const a=armor[h.armor],w=kit[h.kit]
  const speedBonus=Number(h.ancestryFeat==='nimble')+Number(h.heritage==='versatile'&&h.general==='fleet')
  const speed=r.speed+5*speedBonus-(a.medium&&str<a.str&&h.ancestryFeat!=='iron'?5:0)
  const penalty=str<a.str?(a.medium?2:1):0
  const entries=[...Object.entries(skills),...h.trained.filter(k=>!Object.hasOwn(skills,k)).map(k=>[k,3])]
  const skillList=entries.map(([key,attr])=>{
    const rank=key===expert?2:Number(trainingInfo.locked.includes(key)||h.trained.includes(key))
    return {key,rank,attr,bonus:mods[attr]+proficiency(rank,h.level)-h.fear-(attr<=1?penalty:0)}
  })
  for(const lore of [b.lore,...(h.ancestryFeat==='obsession'?[h.lore.trim()||'Увлечение']:[])])
    skillList.push({key:'Знание · '+lore,attr:3,rank:1,bonus:intel+proficiency(1,h.level)-h.fear})
  const hp=maxHP(h,con)
  const attacks=h.log.reduce((n,m)=>n+(moves[m.id].attacks||0),0)
  const left=3-h.log.reduce((n,m)=>n+moves[m.id].cost,0)
  const raised=h.shield&&h.shieldHP>10&&h.damage<hp&&h.log.some(m=>m.id==='raise')
  const ac=10+proficiency(1,h.level)+Math.min(dex,a.cap)+a.bonus+2*Number(raised)-h.fear
  const baseAttack=proficiency(c.attack,h.level)+(w.finesse?Math.max(str,dex):str)-h.fear
  const map=Math.min(2,attacks)*(w.agile?4:5)
  const dmg=w.finesse&&h.profession==='rogue'?Math.max(str,dex):str
  const perception=wis+proficiency(2,h.level)-h.fear
  const saves=[con,dex,wis].map((mod,i)=>mod+proficiency(c.saves[i],h.level)-h.fear)
  const checks=[{key:'Внимание',bonus:perception,rank:2},...['Стойкость','Рефлекс','Воля'].map((key,i)=>({key,bonus:saves[i],rank:c.saves[i]})),...skillList]
  const classFeats=[h.classFeat,...(h.level===2?[h.secondFeat]:[])]
  const chosenSkills=[...(h.profession==='rogue'?[h.skillFeat]:[]),...(h.level===2?[h.secondSkill]:[])]
  const features=[r.heritages[h.heritage],r.feats[h.ancestryFeat],...(h.heritage==='versatile'?[general[h.general]]:[]),
    [b.feat,b.text],...c.traits,...classFeats.map(k=>c.feats[k]),...chosenSkills.map(k=>[k,skillNote(k)])]
  const gold=(1500-w.price-a.price-(h.shield?200:0))/100
  const bulk=Math.floor((w.bulk+a.bulk+(h.shield?10:0))/10)
  const vision=['cavern','umbral'].includes(h.heritage)?'Тёмное зрение':h.heritage==='twilight'?'Сумеречное зрение':r.vision
  const dc=10+proficiency(1,h.level)+mods[h.key]-h.fear
  return {r,b,c,mods,trainingInfo,checks,hp,ac,raised,perception,saves,dc,baseAttack,map,dmg,attacks,left,features,classFeats,vision,
    w,a,speed,gold,bulk,penalty,attack:baseAttack-map,extraLanguages:Math.max(0,intel)+Number(h.ancestry==='human')}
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
  h.fear=Math.max(0,h.fear-1)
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
export const recoveryDC=h=>10+h.dying-Number(h.heritage==='versatile'&&h.general==='tough')
export function recoverPF(h,die){
  if(!h.dying||h.dead)return
  const result=check(die,0,recoveryDC(h))
  h.dying=Math.max(0,h.dying+[2,1,-1,-2][result.grade])
  if(!h.dying)h.wounded++
  normalizePF(h)
  return result
}
