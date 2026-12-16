import {book} from './book.js'
import {spells} from './catalog.js'

export const summonSpells=spells.filter(s=>s.info.includes('Вызов существ')&&!['Wish','Battle Familiar'].includes(s.en)||
  ['Animate Dead','Create Undead','Animate Objects','Danse Macabre','Phantom Steed','Tiny Servant'].includes(s.en))
const creatures=[...book.values()].filter(e=>e.cr&&!e.pf).sort((a,b)=>a.name.localeCompare(b.name,'ru'))
const chainForms=['Imp','Quasit','Pseudodragon','Skeleton','Slaad Tadpole','Sprite','Sphinx of Wonder','Venomous Snake']
const familiarTypes=['Небожитель','Исчадие','Фея']
export const familiarEnergy=['Звук','Кислота','Огонь','Холод','Электричество']
export const familiarPower=['Некротический','Психический','Звук','Излучение','Яд']
const spellFor=id=>summonSpells.find(s=>s.id===id)
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
const number=(n,min,max,fallback=0)=>Number.isInteger(n)&&n>=min&&n<=max?n:fallback
export function summoner(d){
  const wizard=d.jobs.find(j=>j.id==='wizard')
  const school=wizard?.sub?.name
  const invocations=d.jobs.find(j=>j.id==='warlock')?.special.choices.map(g=>g.value)||[]
  const chain=invocations.includes('Договор цепи')
  return {chain,master:chain&&invocations.includes('Облачение хозяина цепи'),
    necro:school==='Некромант'?wizard.levels:0,conjurer:school==='Призыватель'?wizard.levels:0}
}
export function summonForms(d,spellId){
  const {chain,necro}=summoner(d)
  const spell=spellFor(spellId)
  if(spell?.en==='Find Familiar')return creatures.filter(e=>e.group==='Зверь'&&e.cr==='0'||
    chain&&chainForms.includes(e.en)||necro&&['Zombie','Skeleton'].includes(e.en))
  if(spell?.en==='Animate Dead')return creatures.filter(e=>['Zombie','Skeleton'].includes(e.en))
  return creatures
}
export function summonPreset(key){
  const monster=book.get(key)
  if(!monster?.cr||monster.pf)return
  const hit=monster.full.match(/(?:Ближняя|Дальняя|Дальнобойная|Ближняя или дальняя) ([+−-]?\d+)[^\n]*?Урон (\d+)(?: \(([^)]+)\))?/)
  return {name:monster.name,hp:monster.hp,ac:monster.ac,speed:monster.fields.Скорость,type:monster.group,
    attack:hit?Number(hit[1].replace('−','-')):null,damage:hit?.[3]||hit?.[2]||'',dc:null}
}
export function summonRecord(data,focus){
  if(!data||!clean(data.name,60)||!number(data.hp,1,9999)||!number(data.ac,1,99))return
  const spell=spellFor(data.spell)
  const key=book.get(data.key)?.cr&&!book.get(data.key).pf?data.key:''
  return {name:clean(data.name,60),key,spell:spell?.id||'',level:spell?number(data.level,spell.level,9,spell.level):0,
    slotted:!!spell&&data.slotted===true,bound:!!spell&&spell.id===focus?.id&&data.bound===true,
    type:clean(data.type,40),hp:data.hp,ac:data.ac,speed:clean(data.speed,160),attack:number(data.attack,-30,99,null),
    damage:clean(data.damage,80),dc:number(data.dc,1,99,null),notes:clean(data.notes,1000),
    lost:number(data.lost,0,9999),temp:number(data.temp,0,9999),move:data.move==='swim'?'swim':'fly',
    near:data.near!==false,book:data.book!==false,split:data.split===true,
    phantom:data.phantom===true&&!data.slotted&&['Summon Beast','Summon Fey'].includes(spell?.en),
    wildCompanion:data.wildCompanion===true&&spell?.en==='Find Familiar',
    friendLevel:number(data.friendLevel,1,20),
    energy:familiarEnergy.includes(data.energy)?data.energy:'',
    power:familiarPower.includes(data.power)?data.power:''}
}
export function undeadTargets(h,d){
  if(!summoner(d).necro)return []
  return h.summons.flatMap((row,index)=>{
    const s=summonStats(d,row)
    return s.near&&s.lost&&s.current&&s.type==='Нежить'?[{index,name:s.name,lost:s.lost}]:[]
  })
}
export const splitSpell=id=>{
  const spell=spellFor(id)
  return spell?.school==='Призыв'&&spell.en.startsWith('Summon ')
}
export function summonStats(d,row){
  const {chain,master,necro,conjurer}=summoner(d)
  const spell=spellFor(row.spell),familiar=spell?.en==='Find Familiar'
  const entry=book.get(row.key)
  const traits=[],resistances=[]
  let hp=row.hp,dc=row.dc,speed=row.speed,type=row.type,extra=0
  if(row.phantom){
    hp=Math.max(1,Math.floor(hp/2))
    traits.push('Призрачные существа · Иллюзия, половина хитов.')
  }else if(row.split){
    hp=Math.max(1,Math.floor(hp/2))
    traits.push('Разделённый вызов · половина хитов.')
  }
  if(familiar){
    if(entry?.group==='Зверь'&&!familiarTypes.includes(type)&&!(necro&&type==='Нежить'))type=familiarTypes[0]
    if(row.wildCompanion){
      type='Фея'
      traits.push('Дикий спутник · исчезает после долгого отдыха.')
    }
    if(d.traits.includes('Друг-фамильяр')){
      const bonus=2*(row.friendLevel||d.level)
      hp+=bonus
      traits.push('Друг-фамильяр · +'+bonus+' к хитам.')
      if(d.traits.includes('Стихийный фамильяр')&&row.energy)resistances.push(row.energy)
      if(d.traits.includes('Потусторонний фамильяр')&&row.power){
        if(!resistances.includes(row.power))resistances.push(row.power)
        traits.push('Фазирование · может проходить сквозь объекты и существ.')
      }
      if(resistances.length)traits.push('Сопротивление · '+resistances.join(', ')+'.')
      if(d.traits.includes('Благодатный фамильяр'))traits.push('Целительный светоч · союзники в 5 фт. могут считать 1 и 2 на костях лечения за 3, пока фамильяр в 120 фт. от вас.')
      if(d.traits.includes('Воинственный фамильяр'))traits.push('Перехват атаки · реакцией +'+d.pb+' к КЗ существа в 5 фт. против попавшей атаки.')
    }
    if(chain||necro)traits.push('Может атаковать реакцией вместо одной вашей атаки.')
    else traits.push('Обычный фамильяр не может атаковать.')
    if(master){
      dc=d.magic.sources.find(s=>s.jobId==='warlock')?.dc
      speed=[speed,row.move==='swim'?'Плавание 40 фт.':'Полёт 40 фт.'].filter(Boolean).join(' · ')
      traits.push('Облачение хозяина цепи · приказ атаковать бонусным действием. Можно заменить физический урон некротическим или излучением и дать сопротивление реакцией.')
    }
  }
  if(necro>=6&&row.book&&type==='Нежить'){
    if(spell?.school==='Некромантия'){
      const amount=d.mods[3]+Math.floor(necro/2)
      hp=Math.max(1,hp+amount)
      traits.push('Стойкость нежити · '+amount+' к максимуму хитов.')
    }
    if(row.near){
      extra=Math.max(1,d.mods[3])
      traits.push('Иссушающий удар · +'+extra+' некротического урона при попадании.')
    }
  }
  const durable=conjurer>=6&&row.slotted&&spell?.school==='Призыв'
  if(durable&&row.temp)traits.push('Надёжный вызов · сопротивление всему урону, кроме некротического, психического, силового и излучения.')
  const invalid=familiar&&(!entry||!summonForms(d,row.spell).includes(entry))
  if(invalid)traits.push('Для текущего класса выберите допустимый облик фамильяра.')
  return {...row,hp,dc,speed,type,extra,traits,resistances,familiar,durable,reaction:familiar&&master,current:Math.max(0,hp-row.lost),
    canAttack:!invalid&&(!familiar||!!chain||!!necro)&&row.lost<hp&&row.attack!=null}
}
export function saveSummon(h,d,data,index=-1){
  const previous=h.summons[index]
  if(index!==-1&&!previous||!previous&&h.summons.length>=20)return false
  const recast=previous&&data.recast===true&&previous.spell===data.spell&&['Find Familiar','Find Steed'].includes(spellFor(data.spell)?.en)
  const old=recast?undefined:previous
  const row=summonRecord({...data,lost:old?.lost,temp:old?.temp,split:old?old.split:data.split},h.focus)
  if(!row||data.spell&&!row.spell||data.key&&!row.key)return false
  row.friendLevel=spellFor(row.spell)?.en==='Find Familiar'&&d.traits.includes('Друг-фамильяр')?
    old?.spell===row.spell&&old.friendLevel||d.level:0
  const stats=summonStats(d,row)
  if(stats.familiar&&!summonForms(d,row.spell).some(e=>e.key===row.key))return false
  if((stats.familiar||spellFor(row.spell)?.en==='Find Steed')&&h.summons.some((s,i)=>s.spell===row.spell&&i!==index))return false
  if(!previous&&row.split){
    const pool=d.resources.find(r=>r.action==='split')
    if(!pool?.left||h.spent[pool.key]||!row.slotted||!splitSpell(row.spell)||h.summons.length>18)return false
    h.spent[pool.key]=1
  }
  if(!old&&stats.durable)row.temp=2*d.counts.wizard
  if(previous)h.summons[index]=row
  else{
    h.summons.push(row)
    if(row.split)h.summons.push({...row})
  }
  return true
}
export function changeSummonHP(h,d,index,delta,type,reaction=false){
  const row=h.summons[index]
  if(!row||!Number.isInteger(delta)||!delta||Math.abs(delta)>9999)return false
  const stats=summonStats(d,row)
  if(delta<0){
    const resist=stats.durable&&row.temp&&type&&!['Некротический','Психический','Силовой','Излучение'].includes(type)
    if(resist||stats.resistances.includes(type)||reaction&&stats.reaction&&!d.conditions.has('incapacitated')&&h.damage<d.hp)delta=Math.ceil(delta/2)
    const absorbed=Math.min(row.temp,-delta)
    row.temp-=absorbed
    delta+=absorbed
  }
  row.lost=stats.hp-Math.min(stats.hp,Math.max(0,stats.current+delta))
  return true
}
