import {book} from './book.js'
import {spells} from './catalog.js'
import {wowSpells} from './dnd-career.js'
import {spirits,spiritStats} from './dnd-spirits.js'
import {readCubeSummon} from './dnd-summon-cube.js'
import {summonChoice,returnItem,tickSummonWaits,waitTime} from './dnd-item-summons.js'

export const summonSpells=[...spells,...wowSpells].filter(s=>s.info.includes('Вызов существ')&&s.en!=='Wish'||
  ['Animate Dead','Create Undead','Animate Objects','Danse Macabre','Phantom Steed','Tiny Servant'].includes(s.en))
const creatures=[...book.values()].filter(e=>e.cr&&!e.pf).sort((a,b)=>a.name.localeCompare(b.name,'ru'))
const chainForms=['Imp','Quasit','Pseudodragon','Skeleton','Slaad Tadpole','Sprite','Sphinx of Wonder','Venomous Snake']
const familiarTypes=['Небожитель','Исчадие','Фея']
export const familiarEnergy=['Звук','Кислота','Огонь','Холод','Электричество']
export const familiarPower=['Некротический','Психический','Звук','Излучение','Яд']
const spellFor=id=>summonSpells.find(s=>s.id===id)
const familiarSpell=spellForName('Find Familiar')
const battleSpell=spellForName('Battle Familiar')
function spellForName(name){return summonSpells.find(s=>s.en===name).id}
export function activeSummon(h,spell){
  if([familiarSpell,battleSpell].includes(spell))return h.summons.findIndex(r=>[familiarSpell,battleSpell].includes(r.spell))
  return ['Find Steed','Homunculus Servant'].includes(spellFor(spell)?.en)?h.summons.findIndex(r=>r.spell===spell):-1
}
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
  if(spell?.en==='Create Undead')return creatures.filter(e=>['Ghoul','Ghast','Wight','Mummy'].includes(e.en))
  if(spell?.en==='Phantom Steed')return creatures.filter(e=>e.en==='Riding Horse')
  return creatures
}
export function spiritPreset(d,id,form,level,sourceKey){
  const c=spirits.get(id)
  if(!c)return
  const src=d.magic.sources.find(s=>s.key===sourceKey)||d.magic.sources.find(s=>s.fixed.some(g=>g.spell.id===id)||s.groups.some(g=>g.selected.some(t=>t.id===id)))||d.magic.sources[0]
  const stat=spiritStats(c,form,level,src?d.mods[src.stat]:0)
  if(stat)return {...stat.preset,attack:src?.attack,dc:src?.dc,sourceKey:src?.key}
}
export function summonPreset(key){
  const monster=book.get(key)
  if(!monster?.cr||monster.pf)return
  const hit=monster.full.match(/(?:Ближняя|Дальняя|Дальнобойная|Ближняя или дальняя) ([+−-]?\d+)[^\n]*?Урон (\d+)(?: \(([^)]+)\))?/)
  return {name:monster.name,hp:monster.hp,ac:monster.ac,speed:monster.fields.Скорость,type:monster.group,
    attack:hit?Number(hit[1].replace('−','-')):null,damage:hit?.[3]||hit?.[2]||'',dc:null}
}
export function summonRecord(data,focus){
  if(data?.fromItem)return readItemCreature(data)
  if(!data||!clean(data.name,60)||!number(data.hp,1,9999)||!number(data.ac,1,99))return
  const spell=spellFor(data.spell)
  const card=spirits.get(spell?.id)
  const spiritForm=card&&card.key===data.key&&card.forms.some(f=>f.label===data.spiritForm)?data.spiritForm:''
  const key=spiritForm||book.get(data.key)?.cr&&!book.get(data.key).pf?data.key:''
  const row={name:clean(data.name,60),key,spell:spell?.id||'',level:spell?number(data.level,spell.level,9,spell.level):0,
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
  if(spiritForm)Object.assign(row,{spiritForm,sourceKey:clean(data.sourceKey,100)})
  if(spell?.en==='Summon Beast'&&data.shadowBeast===true&&!row.slotted)row.shadowBeast=true
  if(spell?.en==='Summon Dragon'&&data.minuteDragon===true||spell?.en==='Summon Beast'&&data.minuteBeast===true){
    if(spell.en==='Summon Dragon')row.minuteDragon=true
    else row.minuteBeast=true
    row.bound=false
    row.left=number(data.left,1,10,10)
  }
  if(row.spell===battleSpell)row.left=number(data.left,1,600,600)
  if(row.spell===familiarSpell&&row.temp&&data.battle?.spell===battleSpell){
    const battle=summonRecord(data.battle)
    if(battle)row.battle=battle
  }
  if(data.cube===true)return readCubeSummon(row,data)
  return row
}

// Keep only the origin, remaining time and damage from the save. Read the
// creature's actual profile from the same bestiary as the manual editor.
function readItemCreature(data){
  const o=summonChoice(data)
  if(!o||!(o.animals?o.animals.includes(data.key):data.key===o.creature))return
  const preset=o.preset||summonPreset(data.key)
  const left=number(data.left,1,o.rounds)
  if(!preset||o.rounds&&!left)return
  const row=summonRecord({...preset,key:data.key,lost:data.lost,temp:data.temp})
  if(!row||row.lost>=row.hp)return
  row.fromItem=data.fromItem
  row.itemChoice=o.key
  if(left)row.left=left
  if(number(data.itemCopy,1,7))row.itemCopy=data.itemCopy
  if(o.count){
    row.ordinal=number(data.ordinal,1,o.count,1)
    row.name='Дух воина №'+row.ordinal
  }
  if(o.hostile||o.training&&data.hostile===true)row.hostile=true
  if(o.roll?.sides===100&&data.defiant===true)row.defiant=true
  if(o.noAttack)row.attack=null
  if(o.fly)row.speed+=', Полёт 30 фт.'
  if(o.travel)row.name='Ездовой козёл'
  if(o.concentration)row.bound=true
  else if(o.after&&!o.transform&&!o.preset)row.name=o.label
  return row
}

// Build the whole group before paying. No half-filled horn or paired lions
// when the sheet has less space than the chosen action needs.
export function itemCreatures(h,d,item,action){
  const forms=action.pair||Array(action.count||1).fill(action)
  if(h.summons.length+forms.length>20)return
  const rows=forms.map((o,i)=>summonRecord({fromItem:item.entry.key,itemCopy:item.copy,itemChoice:o.key,
    key:o.creature,left:o.rounds,lost:item.deviceDamage,ordinal:i+1,hostile:!!o.training&&!d.training[o.training],defiant:action.total<=10}))
  if(rows.every(Boolean))return rows
}
export function dismissSummon(h,index){
  const row=h.summons[index]
  if(!row)return false
  if(row.battle){
    delete row.battle
    row.temp=0
  }else{
    if(row.fromItem)returnItem(h,row)
    h.summons.splice(index,1)
  }
  return true
}
export function tickSummons(h,count){
  if(!h.summons)return
  if(h.system!=='dnd5e14')tickSummonWaits(h,count)
  h.summons=h.summons.filter(row=>{
    if(row.battle&&(row.battle.left-=count)<=0){
      delete row.battle
      row.temp=0
    }
    if(row.left===undefined)return true
    if((row.left-=count)>0){
      if(row.fromItem&&row.bound&&h.focus?.id===row.fromItem)h.focus.left=row.left
      return true
    }
    if(row.fromItem)returnItem(h,row,-row.left)
    return false
  })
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
  const active=row.battle||row
  const spirit=active.spiritForm&&spiritStats(spirits.get(active.spell),active.spiritForm,active.level)
  const traits=[],resistances=[...spirit?.resist||[]]
  if(spirit)traits.push(spirit.action+' · атак за действие '+spirit.attacks,...spirit.traits)
  if(active.shadowBeast)traits.push('Звери дурных знамений · враги в пределах 5 фт. от зверя совершают с Помехой спасброски против ваших заклинаний.')
  const immune=[...spirit?.immune||[]],weak=[...spirit?.weak||[]],rolls=[...spirit?.rolls||[]]
  if(row.fromItem){
    const o=summonChoice(row)
    const fields=entry?.fields||{}
    if(row.left)traits.push('Осталось · '+waitTime(row.left))
    if(row.defiant)traits.push('Кошмар не подчиняется вам.')
    if(o.manual){
      const {kind,absorption,damage,count,sides}=o.manual
      traits.push('Мультиатака · 2 атаки.'+(kind==='Clay'?' Со Спешкой 3.':''))
      if(absorption)traits.push('Поглощение · '+absorption+' восстанавливает хиты на величину урона.')
      if(kind==='Clay'||kind==='Flesh'){
        if(row.lost*2>=row.hp)rolls.push({label:'Берсерк · в начале хода на 6',count:1,sides:6,bonus:0})
        traits.push(kind==='Clay'?'Полученный целью урон Кислотой снижает её максимум хитов.':
          'После урона Огнём Помеха на атаки и проверки до конца следующего хода.')
      }
      rolls.push({label:'К урону вблизи · '+damage,count,sides,bonus:0})
    }else if(row.key==='bestiary/21291-efreeti'){
      traits.push('Мультиатака · 3 атаки. Сопротивление магии.')
      rolls.push({label:'Раскалённый клинок · Огонь',count:2,sides:12,bonus:0},
        {label:'Метание пламени · 120 фт. · Огонь',count:7,sides:6,bonus:0})
    }else if(o.concentration){
      traits.push('Мультиатака · 3 атаки. Сопротивление магии.')
      rolls.push({label:'Грозовой клинок · Электричество',count:2,sides:6,bonus:0},
        {label:'Грозовой разряд · 120 фт. · Звук',count:3,sides:8,bonus:0},
        {label:'Создание смерча · Сила Сл 17 · Звук',count:6,sides:6,bonus:0})
    }else if(row.hostile)traits.push(o.training?'Духи атакуют вас. Требуется владение · '+o.requirement+'.':'Враждебен всем существам.')
    else if(o.count)traits.push('Дружественный дух. Выполняет ваши приказы.')
    else if((o.after||o.travel)&&!o.transform)traits.push('Ход сразу после вас. Возврат при 0 хитов, по сроку или касанием действием Магия.')
    else if(!o.animals&&!o.uncontrolled&&!o.transform&&!o.consumePot)traits.push('Ход сразу после вас. Отпустить Бонусным действием.')
    if(o.note)traits.push(o.note)
    if(row.key==='bestiary/21472-nightmare')rolls.push({label:'Копыта · Огонь',count:3,sides:6,bonus:0})
    for(const [field,list,label] of [['Сопротивление урону',resistances,'Сопротивление'],['Иммунитеты',immune,'Иммунитеты'],['Уязвимость',weak,'Уязвимость']]){
      if(!fields[field])continue
      const text=fields[field].replace(/^к урону /,'')
      list.push(...text.split(/[;,] /))
      traits.push(label+' · '+text)
    }
  }else if(active.left)traits.push((active.cube?'Куб вызова · без концентрации':active.minuteDragon?'Дракон-спутник · без концентрации':active.minuteBeast?'Вызов зверя · без концентрации':'Боевая форма')+' · осталось раундов '+active.left+'.')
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
    else if(!row.battle)traits.push('Обычный фамильяр не может атаковать.')
    if(row.battle){
      speed=row.battle.speed
      dc=row.battle.dc
      traits.push('Исходный облик · '+row.name+'. Вернётся при потере временных хитов.')
    }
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
  return {...active,hp,dc,speed,type,temp:row.temp,lost:row.lost,extra,traits,resistances,familiar,durable,reaction:familiar&&master,current:Math.max(0,hp-row.lost),
    immune,weak,rolls,
    canAttack:!invalid&&(!familiar||!!row.battle||!!chain||!!necro)&&row.lost<hp&&active.attack!=null}
}
export function saveSummon(h,d,data,index=-1){
  const previous=h.summons[index]
  if(index!==-1&&!previous||!previous&&h.summons.length>=20||previous?.cube||data?.cube||previous?.fromItem||data?.fromItem)return false
  const existing=activeSummon(h,data.spell)
  if(existing>=0&&existing!==index)return false
  const recast=data.recast===true&&existing>=0
  const overlay=data.spell===battleSpell&&previous?.spell===familiarSpell
  const old=recast?undefined:overlay?previous.battle:previous
  const row=summonRecord({...data,lost:old?.lost,temp:old?.temp,split:old?old.split:data.split,left:old?.spell===data.spell?old?.left:undefined},h.focus)
  if(!row||data.spell&&!row.spell||data.key&&!row.key)return false
  if(overlay){
    previous.battle=row
    previous.temp=old?Math.min(row.hp,previous.temp):row.hp
    return true
  }
  row.friendLevel=spellFor(row.spell)?.en==='Find Familiar'&&d.traits.includes('Друг-фамильяр')?
    old?.spell===row.spell&&old.friendLevel||d.level:0
  const stats=summonStats(d,row)
  if(stats.familiar&&!summonForms(d,row.spell).some(e=>e.key===row.key))return false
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
export function changeSummonHP(h,d,index,delta,type,reaction=false,holdOn=false){
  const row=h.summons[index]
  if(!row||!Number.isInteger(delta)||!delta||Math.abs(delta)>9999)return false
  const stats=summonStats(d,row)
  if(delta<0&&type&&summonChoice(row)?.manual?.absorption===type)delta=-delta
  if(delta<0){
    if(stats.immune.includes(type))return true
    const resist=stats.durable&&row.temp&&type&&!['Некротический','Психический','Силовой','Излучение'].includes(type)
    if(resist||stats.resistances.includes(type)||reaction&&stats.reaction&&!d.conditions.has('incapacitated')&&h.damage<d.hp)delta=Math.ceil(delta/2)
    if(stats.weak.includes(type))delta*=2
    const absorbed=Math.min(row.temp,-delta)
    row.temp-=absorbed
    if(!row.temp)delete row.battle
    delta+=absorbed
  }
  row.lost=stats.hp-Math.min(stats.hp,Math.max(0,stats.current+delta))
  if(row.lost===stats.hp&&holdOn&&type!=='Электричество'&&row.fromItem&&row.key==='bestiary/29384-domestic-wonder')row.lost--
  if((row.fromItem||row.cube||row.spell===battleSpell||spellFor(row.spell)?.en==='Summon Dragon')&&row.lost===stats.hp)dismissSummon(h,index)
  return true
}
