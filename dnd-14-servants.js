// PHB 2014 pp. 118, 212, 229. A servant outlives its caster's prepared
// spell list. Command Undead (wizard level 14) has its own, unrelated state.
export const animate14='animate-dead',createUndead14='create-undead'
const day=14400
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):''
export const servantRange14=id=>id===animate14?60:120
// SRD 5.1 (2014), CC BY 4.0, see SOURCES.md. All listed strikes are
// weapon attacks. Keep their base damage separate from the summoner bonus.
const strike=(name,hit,count,sides,bonus,type,extra={})=>({name,hit,count,sides,bonus,type,...extra})
const pierce='колющий',slash='рубящий',blunt='дробящий'
export const servants14=new Map([
  ['skeleton',{name:'Скелет',spell:animate14,hp:13,ac:13,speed:30,defense:'Уязвимость к дробящему урону.',attacks:{
    sword:strike('Короткий меч',4,1,6,2,pierce),bow:strike('Короткий лук',4,1,6,2,pierce,{range:[80,320]})}}],
  ['zombie',{name:'Зомби',spell:animate14,hp:22,ac:8,speed:20,attacks:{
    slam:strike('Удар',3,1,6,1,blunt)}}],
  ['ghoul',{name:'Упырь',spell:createUndead14,hp:22,ac:12,speed:30,attacks:{
    claws:strike('Когти',4,2,4,2,slash,{save:'claws'}),bite:strike('Укус',2,2,6,2,pierce)}}],
  ['ghast',{name:'Вурдалак',spell:createUndead14,hp:36,ac:13,speed:30,defense:'Сопротивление некротическому урону.',attacks:{
    claws:strike('Когти',5,2,6,3,slash,{save:'claws'}),bite:strike('Укус',3,2,8,3,pierce)}}],
  ['wight',{name:'Умертвие',spell:createUndead14,hp:45,ac:14,speed:30,
    defense:'Сопротивление некротическому урону и дробящему, колющему и рубящему от немагического непосеребрённого оружия.',attacks:{
    sword:strike('Длинный меч',4,1,8,2,slash),versatile:strike('Меч двумя руками',4,1,10,2,slash),
    bow:strike('Длинный лук',4,1,8,2,pierce,{range:[150,600]}),drain:strike('Вытягивание жизни',4,1,6,2,'некротический',{save:'drain'})}}],
  ['mummy',{name:'Мумия',spell:createUndead14,hp:58,ac:11,speed:20,
    defense:'Иммунитет к некротическому урону, уязвимость к огню. Сопротивление дробящему, колющему и рубящему от немагического оружия.',attacks:{
    fist:strike('Гниющий кулак',5,2,6,3,blunt,{necrotic:3,save:'rot'})}}]
])

export const servantName14=t=>(t.name?t.name+' · ':'')+servants14.get(t.type).name+' №'+t.id
export function setServantHp14(t,hp){
  t.hp=hp
  if(!hp){
    t.left=0
    t.order=''
  }
}

export function servantLimits14(d,id,level){
  if(!d.classic||!valid(level,3,9))return []
  const wizard=d.jobs.find(j=>j.id==='wizard'&&j.sub?.id==='necromancy'&&j.levels>=6)
  const bonuses={hp:wizard?.levels||0,damage:wizard?d.pb:0}
  const group=(types,create,renew=create)=>({types,create,renew,...bonuses})
  if(id===animate14){
    const extra=2*(level-3)
    return [group(['skeleton','zombie'],(wizard?2:1)+extra,4+extra)]
  }
  if(id!==createUndead14||level<6)return []
  const groups=[group(['ghoul'],level-3)]
  if(level>=8)groups.push(group(['ghast','wight'],level-6))
  if(level===9)groups.push(group(['mummy'],2))
  return groups
}

export function readServants14(data){
  const list=[],seen=new Set()
  if(Array.isArray(data))for(const t of data){
    const type=servants14.get(t?.type)
    if(!type||!valid(t.id,1,1e9)||seen.has(t.id)||!valid(t.left,0,day))continue
    if(!(t.bonusHp===0&&t.damage===0||valid(t.bonusHp,6,20)&&valid(t.damage,3,6)))continue
    if(!valid(t.hp,0,type.hp+t.bonusHp))continue
    const left=t.hp?t.left:0
    list.push({id:t.id,type:t.type,name:text(t.name,50),bonusHp:t.bonusHp,damage:t.damage,hp:t.hp,left,order:left?text(t.order,160):''})
    seen.add(t.id)
  }
  return list
}

export function tickServants14(h,rounds){
  for(const t of h.servants||[])if(t.left){
    t.left=Math.max(0,t.left-rounds)
    if(!t.left)t.order=''
  }
}
export const servantSpell14=t=>servants14.get(t.type).spell
export function selectedServants14(h,id,ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>h.servants.length)return
  const keys=new Set(ids)
  const group=h.servants.filter(t=>keys.has(t.id)&&t.hp&&t.left&&servantSpell14(t)===id)
  if(group.length===ids.length)return group
}

// Build the complete change without spending anything. The caller commits
// only after validating the method, slot and metamagic for this cast.
export function servantPlan14(h,d,id,level,input){
  const limits=servantLimits14(d,id,level)
  if(!limits.length||!input||typeof input!=='object')return {error:'Неподходящее заклинание или круг.'}
  if(id===createUndead14&&input.night!==true)return {error:'«Сотворение нежити» доступно только ночью.'}
  const {counts={},renew=[]}=input
  if(!counts||typeof counts!=='object'||Array.isArray(counts)||!Array.isArray(renew))return {error:'Проверьте выбор целей.'}
  const types=[]
  for(const [kind,n] of Object.entries(counts)){
    if(!valid(n,0,limits[0].create)||servants14.get(kind)?.spell!==id)return {error:'Проверьте вид и количество слуг для '+level+' круга.'}
    for(let i=0;i<n;i++)types.push(kind)
  }
  if(input.manual===true)return renew.length||types.length?{error:'Для ручного учёта снимите отметки и обнулите число новых слуг.'}:{}
  if(renew.length&&types.length)return {error:'Выберите создание или продление контроля за одно применение.'}
  if(!renew.length&&!types.length)return {error:'Укажите число новых слуг или отметьте слуг для продления.'}
  const chosen=renew.length?selectedServants14(h,id,renew):[]
  if(!chosen)return {error:'Продлить можно только действующий контроль от этого заклинания.'}
  const kinds=renew.length?chosen.map(t=>t.type):types
  const group=limits.find(g=>kinds.every(k=>g.types.includes(k)))
  if(!group||kinds.length>(renew.length?group.renew:group.create))return {error:'Проверьте вид и число целей для '+level+' круга.'}
  if(renew.length){
    const selected=new Set(chosen)
    return {list:h.servants.map(t=>selected.has(t)?{...t,left:day}:t),label:'Контроль продлён на 24 ч · '+chosen.length}
  }
  const list=h.servants.slice(),ids=new Set(list.map(t=>t.id))
  let key=1
  for(const type of types){
    while(ids.has(key))key++
    list.push({id:key++,type,name:'',bonusHp:group.hp,damage:group.damage,hp:servants14.get(type).hp+group.hp,left:day,order:''})
  }
  return {list,label:'Новых слуг · '+types.length+' · контроль на 24 ч'}
}
