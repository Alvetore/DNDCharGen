// Flat checks, class resources and effects that need a target or an innovation.
export const levelDC=[14,15,16,18,19,20,22,23,24,26,27,28,30,31,32,34,35,36,38,39,40,42,44,46,48,50]
export const gates={
  'Water Gate':['Вода',8,'дробящий / холод','Сдвиг цели на 5 фт. или 10 в воде'],
  'Air Gate':['Воздух',6,'электричество / рубящий','Шаг или Перемещение на половину скорости'],
  'Wood Gate':['Дерево',8,'дробящий / жизненная сила','Временные ПЗ до следующего хода'],
  'Earth Gate':['Земля',8,'дробящий / колющий','КБ +1 до следующего хода'],
  'Metal Gate':['Металл',8,'колющий / рубящий','Ответный урон при касании до следующего хода'],
  'Fire Gate':['Огонь',6,'огонь','Кость огня увеличена на ступень']
}
export const tactics={
  channel:{job:'kineticist',name:'Проведение стихий',cost:1},
  channelBlast:{job:'kineticist',name:'Проведение и Удар',cost:1,attacks:1},
  blast:{job:'kineticist',name:'Удар стихии',cost:1,attacks:1},
  blastTwo:{job:'kineticist',name:'Удар стихии',cost:2,attacks:1},
  overdrive:{job:'inventor',name:'Перегрузка',cost:1},
  explode:{job:'inventor',name:'Взорвать',cost:2},
  exploit:{job:'thaumaturge',name:'Эксплуатировать уязвимость',cost:1},
  swiftExploit:{job:'thaumaturge',name:'Эксплуатировать уязвимость',cost:0},
  taunt:{job:'guardian',name:'Провокация',cost:1}
}
const limit=(n,max,min=0)=>Number.isInteger(n)?Math.max(min,Math.min(max,n)):min
export function tacticState(job,b={}){
  switch(job){
    case 'kineticist':return {aura:b.aura===true,melee:b.melee===true,gate:typeof b.gate==='string'&&Object.hasOwn(gates,b.gate)?b.gate:'',
      ...(typeof b.activeGate==='string'&&Object.hasOwn(gates,b.activeGate)?{activeGate:b.activeGate}:{}),
      second:b.second===true&&typeof b.gate==='string'&&Object.hasOwn(gates,b.gate),attenuator:limit(b.attenuator,2),wood:b.wood===true,
      impulses:Array.isArray(b.impulses)?b.impulses.slice(0,2):[]}
    case 'inventor':return {drive:limit(b.drive,10),power:limit(b.power,3),lock:limit(b.lock,10),unstable:b.unstable===true,boost:b.boost===true}
    case 'thaumaturge':return {exposed:limit(b.exposed,3),other:b.other===true,empower:b.empower===true,weakness:limit(b.weakness,99),
      enemy:Number.isInteger(b.enemy)?limit(b.enemy,25,-1):1}
    case 'guardian':return {saved:b.saved===true,spent:b.spent===true}
    default:return {}
  }
}
export function editTactic(h,k,value){
  const b=h.battle
  if(k==='activeGate'&&h.profession==='kineticist'){
    if(typeof value!=='string'||!Object.hasOwn(gates,value))return
    b.second=value===b.gate
    b.activeGate=value
    return
  }
  if(!Object.hasOwn(b,k))return
  if(k==='aura'){b.aura=false;return}
  if(['gate','attenuator','enemy','weakness'].includes(k)){
    b[k]=tacticState(h.profession,{...b,[k]:value})[k]
    if(k==='gate'){b.second=false;delete b.activeGate}
  }else if(['melee','second','other','empower','boost','spent'].includes(k))b[k]=!b[k]
}
export const craftRank=n=>1+Number(n>=3)+Number(n>=7)+Number(n>=15)
export const unstableDC=n=>n>=15?13:15
export const guardReaction=h=>h.profession==='guardian'&&h.level>=7&&!h.battle.spent
export const resist=(h,armor)=>h.profession==='guardian'&&['medium','heavy'].includes(armor.category)?1+Math.floor(h.level/2):0
export const exposed=h=>h.battle.exposed&&!h.battle.other?(h.battle.exposed>=2&&h.battle.weakness||2+Math.floor(h.level/2)):0
export const driveBonus=(h,int)=>!h.battle.drive?0:h.battle.power===1?1:craftRank(h.level)-1+(h.battle.power===3?int:Math.floor(int/2))
export const boostAllowed=(h,c,w)=>h.level>=9&&h.profession==='inventor'&&
  (c.primary==='Weapon Innovation'||c.primary==='Armor Innovation'&&!w.range)
export function tacticMoves(h){
  switch(h.profession){
    case 'kineticist':return h.battle.aura?['blast','blastTwo']:['channelBlast','channel']
    case 'inventor':return ['overdrive','explode']
    case 'thaumaturge':return [h.level>=19?'swiftExploit':'exploit']
    case 'guardian':return ['taunt']
    default:return []
  }
}
export function tacticAllowed(h,id){
  if(id==='overdrive')return !h.battle.lock&&!h.log.some(x=>x.id===id)
  if(id==='explode')return !h.battle.unstable
  if(id==='exploit'||id==='swiftExploit')return !h.log.some(x=>x.id===id)
  return true
}
export function blastInfo(h,d,two){
  const b=h.battle
  const gate=b.activeGate||b.second&&b.gate||d.c.primary
  const [name,base,type,effect]=gates[gate]
  const hasJunction=!b.gate&&gate===d.c.primary||Object.values(h.study).includes('impulse:'+gate)
  const junction=two&&hasJunction&&!h.log.some(x=>x.junction)
  return {gate,name,type,effect:junction?effect:'',range:base===6?60:30,
    die:base+2*Number(junction&&gate==='Fire Gate'),dice:1+Math.floor((h.level-1)/4),
    bonus:d.dc-10+b.attenuator-5*Math.min(2,d.attacks),add:(b.melee?d.mods[0]:0)+(two?d.mods[2]:0)}
}
function total(roll,count,sides){
  let sum=0
  for(let i=0;i<count;i++)sum+=roll(sides)
  return sum
}
export function performTactic(h,d,id,roll,check,health){
  const item={id},b=h.battle,n=h.level
  function test(bonus,target){
    const die=h.manual||roll(20)
    Object.assign(item,{die,bonus,target})
    return check(die,bonus,target).grade
  }
  function backlash(amount){
    if(!amount)return
    item.backlash=amount
    item.before={damage:h.damage,temp:h.temp,dying:h.dying,dead:h.dead}
    health(h,-amount)
    item.after={damage:h.damage,temp:h.temp,dying:h.dying,dead:h.dead}
  }
  if(id==='channel'||id==='channelBlast')b.aura=true
  if(tactics[id].attacks){
    const a=blastInfo(h,d,id==='blastTwo')
    item.gate=a.gate
    const grade=test(a.bonus,h.target)
    item.damage=grade>=2?Math.max(1,total(roll,a.dice,a.die)+a.add)*(grade===3?2:1):0
    if(a.effect){
      item.junction=true
      if(a.gate==='Wood Gate'&&h.temp<n){
        item.previous=h.temp
        h.temp=n
        b.wood=true
      }
    }
  }
  if(id==='overdrive'){
    item.previous={drive:b.drive,power:b.power}
    const grade=test(d.checks.find(t=>t.key==='Ремесло').bonus,levelDC[n])
    if(!grade){
      b.drive=b.power=0
      item.cooldown=b.lock=roll(4)
      backlash(Math.ceil(n/2))
      const machine=h.partners.construct
      if(d.c.primary==='Construct Innovation'&&machine){
        item.machine=machine.damage
        machine.damage=Math.min(9999,machine.damage+item.backlash)
      }
    }else if(!b.drive||grade===3){
      b.drive=b.drive||10
      b.power=grade
    }
  }
  if(id==='explode'){
    item.amount=total(roll,Math.max(2,n),6)
    const result=test(0,unstableDC(n))
    if(result<2)b.unstable=true
    if(result===0)backlash(Math.floor(n/2))
  }
  if(id==='exploit'||id==='swiftExploit'){
    item.previous={exposed:b.exposed,other:b.other,weakness:b.weakness}
    b.exposed=test(d.checks.find(t=>t.key==='Эзотерические знания').bonus,b.enemy<0?13:levelDC[b.enemy])
    b.other=false
    b.weakness=0
  }
  return item
}
export function undoTactic(h,m){
  const b=h.battle
  if(m.id==='channel'||m.id==='channelBlast')b.aura=false
  if(m.junction&&m.previous!=null&&b.wood){
    h.temp=h.temp===h.level?m.previous:0
    b.wood=false
  }
  if(m.id==='overdrive'){
    b.lock=0
    Object.assign(b,m.previous)
    const machine=h.partners.construct
    if(machine&&m.machine!=null&&machine.damage===m.machine+m.backlash)machine.damage=m.machine
  }
  if(m.id==='explode')b.unstable=false
  if(m.id==='exploit'||m.id==='swiftExploit')Object.assign(b,m.previous)
  if(m.before&&Object.keys(m.after).every(k=>h[k]===m.after[k]))Object.assign(h,m.before)
}
export function readTactic(a){
  const id=a.id,m={id},move=tactics[id],prev=a.previous
  if(!['channel','taunt'].includes(id))Object.assign(m,{die:limit(a.die,20,1),bonus:limit(a.bonus,99,-99),target:limit(a.target,99,1)})
  if(move.attacks){
    if(typeof a.gate!=='string'||!Object.hasOwn(gates,a.gate))return
    m.gate=a.gate
    m.damage=limit(a.damage,999)
    if(id==='blastTwo'&&a.junction===true){
      m.junction=true
      if(a.gate==='Wood Gate'&&a.previous!=null)m.previous=limit(a.previous,20)
    }
  }
  if(id==='overdrive'){
    m.previous={drive:limit(prev?.drive,10),power:limit(prev?.power,3)}
    if(a.cooldown)m.cooldown=limit(a.cooldown,4)
    if(a.machine!=null)m.machine=limit(a.machine,9999)
  }
  if(id==='explode')m.amount=limit(a.amount,120)
  if((id==='explode'||id==='overdrive')&&a.backlash){
    m.backlash=limit(a.backlash,10)
    for(const k of ['before','after']){
      const s=a[k]
      m[k]={damage:limit(s?.damage,9999),temp:limit(s?.temp,9999),dying:limit(s?.dying,5),dead:s?.dead===true}
    }
  }
  if(id==='exploit'||id==='swiftExploit')m.previous={exposed:limit(prev?.exposed,3),other:prev?.other===true,weakness:limit(prev?.weakness,99)}
  return m
}
export function expireWood(h){
  if(h.battle.wood){h.temp=0;h.battle.wood=false}
}
export function resetTactics(h,day=false){
  const b=h.battle
  expireWood(h)
  if(h.profession==='inventor')Object.assign(b,{drive:0,power:0,lock:0,unstable:false})
  if(h.profession==='guardian')b.spent=false
  if(day){
    if(h.profession==='guardian')b.saved=false
    if(h.profession==='kineticist')b.aura=false
    if(h.profession==='thaumaturge')Object.assign(b,{exposed:0,weakness:0,other:false})
  }
}
export function tickTactics(h){
  const b=h.battle
  expireWood(h)
  if(h.profession==='guardian')b.spent=false
  if(b.drive&&!--b.drive){b.power=0;b.lock=10}
}
