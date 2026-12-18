import {animals,forms,undeadModels,mountModels} from './pf2-companion-data.js'
import {partnerSources,languageNames} from './pf2-tables.js'
import {spokenAt} from './pf2-origins.js'
import {skills} from './pf2-data.js'
import {normalizeFamiliar,normalizeEvolutions,familiarEffects,eidolonEffects,fam,familiarThesis,familiarSlots,resistanceFor,evo} from './pf2-bonds.js'
import {driveBonus} from './pf2-tactics.js'

export const kinds={animal:'Верный зверь',construct:'Конструкт',familiar:'Фамильяр',eidolon:'Эйдолон'}
export const companionCry='db/TORYSZMLMAGgsSEW',masterCall='db/VS28L98uFhr3j1HC',leadPack='db/Aeea44xyJqYArFun'
export const lord='db/DgYC8yxISZ6Dfmky',reborn='db/z74e0oQxRSiviC91',myth='db/FQzAifYHaMd9Qf1R'
export const family=id=>/^undead[234]?$/.test(id)?'undead':/^animal[234]?$/.test(id)?'animal':''
export const memberIds=(type,count)=>Array.from({length:Math.min(count,4)},(_,i)=>type+(i?i+1:''))
for(const id of memberIds('animal',4).slice(1))kinds[id]='Верный зверь '+id.at(-1)
for(const id of memberIds('undead',4))kinds[id]='Спутник-нежить '+(id==='undead'?1:id.at(-1))
export const memberName=(h,id)=>h.partners[id]?.name||animals[h.partners[id]?.model]?.[0]||kinds[id]
// Older sheets had just one animal slot, including undead species. Never
// move a separately granted animal or overwrite a second profile.
export function migrateUndead(h){
  const pet=h.partners.animal
  if(!pet||h.partners.undead||pet.externalAt||!undeadModels.includes(pet.model)||
     !Object.values(h.picks).includes(undeadMaster)||Object.values(h.picks).includes(beastmaster)||
     h.qualifications.united==='animal'||h.qualifications.reincarnated==='animal')return false
  h.partners.undead=pet
  delete h.partners.animal
  if(h.activeCompanion==='animal')h.activeCompanion='undead'
  return true
}
// Saved choices use short keys. The guide owns the displayed names and effects.
export const specialization='ac/alc3ET2e0J4TSbfD'
export const specialties={ambush:'ac/wRzmLu4JR4A421So',bully:'ac/OUoQGBy9Gk3DSWWi',dare:'ac/Pa0h9IoePPvnEvUn',
  racer:'ac/wDiFVxRBktQVj7uI',tracker:'ac/umbj0foct0eZ7Jcj',wrecker:'ac/wZXL6VgEK88BCF0C'}
export const mythOptions={acid:'Едкое тело · кислота',fire:'Едкое тело · огонь',poison:'Едкое тело · яд',heads:'Головы химеры',
  'immune-acid':'Защита · кислота','immune-cold':'Защита · холод','immune-electricity':'Защита · электричество','immune-fire':'Защита · огонь',
  flight:'Величественный полёт',silver:'Прочная шкура · серебро',iron:'Прочная шкура · холодное железо'}
export const hasHeadStrike=p=>animals[p?.model]?.[4].some(a=>['bite','beak','jaws','fangs','head','headbutt','horn','mandible','antler','tusk'].includes(a[4]))
export function packMembers(h,d){
  const {pack,undeadPack}=d.advanced
  return [...memberIds('animal',pack||Number(!!h.partners.animal||!undeadPack)),...memberIds('undead',undeadPack)]
}
export function activeMembers(h,d){
  const list=packMembers(h,d).filter(k=>h.partners[k]?.enabled)
  const main=list.includes(h.activeCompanion)?h.activeCompanion:list[0]
  const second=h.secondCompanion
  const team=packMaster(h.picks,h.study)===undeadMaster?'undead':'animal'
  return main&&second!==main&&list.includes(second)&&family(main)===team&&family(second)===team&&d.classFeats.includes(leadPack)?[main,second]:main?[main]:[]
}
export function chooseMember(h,d,id,second=false){
  if(h.log.some(x=>family(x.kind))||!packMembers(h,d).includes(id)||!h.partners[id]?.enabled)return false
  if(second){
    if(activeMembers(h,d)[1]===id)delete h.secondCompanion
    else if(activeMembers({...h,secondCompanion:id},d)[1]===id)h.secondCompanion=id
    else return false
  }else{
    h.activeCompanion=id
    delete h.secondCompanion
  }
  return true
}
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
    if(kind!=='eidolon'&&Number.isInteger(p?.externalAt)&&p.externalAt>=1&&p.externalAt<=20)pet.externalAt=p.externalAt
    if(family(kind)){
      const undead=family(kind)==='undead'
      const valid=typeof p?.model==='string'&&Object.hasOwn(animals,p.model)&&(!undead||undeadModels.includes(p.model))
      pet.model=valid?p.model:undead?'ac/xiSoZz2JHX095nHo':defaultAnimal
      pet.stage=cap(p?.stage,5)
      pet.specialties=Array.isArray(p?.specialties)?[...new Set(p.specialties.slice(0,3).filter(k=>typeof k==='string'&&Object.hasOwn(specialties,k)))]:[]
      pet.raceSpeed=['fly','swim'].includes(p?.raceSpeed)?p.raceSpeed:'land'
    }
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
  if(family(kind)&&kind!=='animal'&&!packMembers(h,d).includes(kind))return false
  if(family(kind)==='undead'&&data.model&&!undeadModels.includes(data.model))return false
  const p=h.partners[kind]
  const target={...p,...data,auto:p?.auto===true&&automatic(h,d.c,kind),used:p?.used,damage:p?.damage,manifested:data.manifested??p?.manifested}
  if(kind==='familiar'&&Array.isArray(data.abilities)&&d.awards?.includes(reborn)&&h.qualifications.reincarnated==='familiar')
    target.bonusAbilities=data.abilities.slice(familiarSlots(h,d)-2,familiarSlots(h,d))
  normalizePartners(h,d.c,{...h.partners,[kind]:target})
  return true
}
const sizes=['tiny','sm','med','lg','huge','grg']
function sizeIndex(size,stage){
  const i=sizes.indexOf(size)
  const step=Number(stage>=1)+Number(stage===3||stage===5)
  return i<0?2:Math.max(i,Math.min(3,i+step))
}
const naturalAttacks={
  claw:[['claw','claws','fist','pincer','talon'],'коготь, кулак или клешня'],
  foot:[['foot','hoof','talon'],'лапа, копыто или птичий коготь'],
  jaws:[['jaws','fangs'],'челюсти или клыки'],
  horn:[['antler','head','horn'],'рога, голова или рог'],
  tail:[['tail'],'хвост']
}
export const beastmaster='db/wdmUH6hdat7jpEWt',undeadMaster='db/M6cWLywN0aWnX5Gl'
const captain='db/bw2atPkRJL83Av9G'
const followers=new Set([...partnerSources.animal,...partnerSources.construct,undeadMaster])
export const captainConflict=(taken,k)=>taken.has(captain)&&followers.has(k)
// Dragonet, drake and wyvern all have Mount and a damaging Support benefit.
const dragons=new Set(['ac/HKhug57z7GS07TM7','ac/pAiHiUC9NfbndLNG','ac/j3UBiLbni9on3pAW'])
// Wings are anatomical. A riding dragonet has them without a fly Speed.
const winged=new Set(['HKhug57z7GS07TM7','j3UBiLbni9on3pAW','SSkujfe48TvY2yNK','0vPoztJIf2GiscEe',
  '1LE7VyvXCiOOmdE6','iyrY2PZ4YII66JhD','ikbae8cDXga00PbG','Qwm9g6hS7f45sAIj','SMYGh6WPjKIMAmXc',
  'O50K7MUf0Xw8wHd6','5mO4H9Etz6OZDXDp','MTLituSKaObePjOL','vvlTOzxghrlewzB0','a9luOko3LqrhIe2k','wcS3dKMoIxc77rtp'].map(id=>'ac/'+id))
export const additionalCompanion='db/zBLrZE5aCkpaTK2N'
export const maturePack='db/uCElsebJ45ltmZMT'
const incrediblePack='db/aEws1NR19Lbu1Kio',specializedPack='db/bki36RiEM5FR4aiT'
export function packMaster(picks,study){
  const slot=Object.keys(picks).find(id=>picks[id]===maturePack)
  return slot&&study[slot+'_master']===undeadMaster?undeadMaster:beastmaster
}
// The action has the same name in both archetypes. Count companions from
// the corresponding source only, even when both dedications are present.
export function packSize(h,level,taken,picks,study=h.study,master=beastmaster){
  if(!taken.has(master))return 0
  const more=Object.entries(picks).filter(([id,k])=>k===additionalCompanion&&(study[id+'_master']||beastmaster)===master).length
  if(master===undeadMaster)return 1+more
  const prior=h.partners.animal?.externalAt<=level||partnerSources.animal.some(k=>k!==beastmaster&&taken.has(k))
  return 1+Number(prior)+more
}
// A profile supplies the species and strikes. Ownership comes from an earlier
// grant, or an explicit outside source. Hiding a profile is only a display choice.
export function partnerRequirement(h,c,level,taken,key,picks=h.picks,study=h.study){
  const has=kind=>partnerSources[kind].some(k=>taken.has(k)&&
    (![maturePack,incrediblePack,specializedPack].includes(k)||packMaster(picks,study)===beastmaster))
  const external=kind=>h.partners[kind]?.externalAt<=level
  if(key==='eidolon')return taken.has(evo.weapon)&&['Толчок','Опрокидывание'].includes(h.partners.eidolon?.trait)?'':
    'Нужно улучшенное вооружение эйдолона с признаком «Толчок» или «Опрокидывание»'
  if(key==='familiar')return automatic(h,c,'familiar')||has(key)||external(key)?'':'Нужен фамильяр'
  if(key==='construct')return innovation(h,c)||has(key)||external(key)?'':'Нужен конструкт-компаньон'
  if(key==='advanced')return has(key)||external('construct')&&h.partners.construct.stage>=1?'':'Нужен продвинутый конструкт-компаньон'
  if(key==='specialized')return has(key)||external('animal')&&h.partners.animal.stage>=4?'':'Нужна специализация связанного зверя'
  if(key==='matureUndead'||key==='specializedUndead'){
    const feat=key==='matureUndead'?maturePack:specializedPack
    return taken.has(undeadMaster)&&taken.has(feat)&&packMaster(picks,study)===undeadMaster?'':
      key==='matureUndead'?'Нужен взрослый спутник-нежить':'Нужна специализация связанного спутника-нежити'
  }
  const pet=h.partners.animal,outside=external('animal')
  const incredible=has('incredible')||outside&&pet.stage>=2
  const mature=incredible||has('mature')||outside&&pet.stage>=1
  if(key==='captain')return mature||outside||has('animal')||innovation(h,c)||has('construct')||external('construct')||taken.has(undeadMaster)?
    'У капитана не может быть зверя, конструкта или аналогичного спутника':''
  if(key==='mature')return mature?'':'Нужен взрослый зверь-компаньон'
  if(key==='incredible')return incredible?'':'Нужен ловкий или свирепый зверь-компаньон'
  if(!mature&&!outside&&!has('animal'))return 'Нужен верный зверь'
  if(key==='animal')return ''
  if(!pet)return 'Укажите вид верного зверя в разделе «Личность»'
  const [name,,,,attacks,,size]=animals[pet.model]
  if(key==='mountDragon'||key==='supportDragon')return dragons.has(pet.model)?'':
    'Нужен дракон-компаньон '+(key==='mountDragon'?'со способностью «Ездовой»':'с уроном от поддержки')+' · сейчас '+name
  if(key==='wings')return winged.has(pet.model)?'':'Нужен зверь с крыльями · сейчас '+name
  if(key==='horse')return pet.model==='ac/8gSeDqJLLQRlQWis'?'':'Нужна лошадь · сейчас '+name
  if(key==='large'){
    const stage=incredible?pet.stage===3||pet.stage===5?3:2:mature?1:0
    return sizeIndex(size,stage)>=3?'':'Нужен зверь размера «Большой» или больше'
  }
  if(key==='agile')return attacks.some(a=>a[2].includes('agile')||a[2].includes('finesse'))?'':'Нужна быстрая или фехтовальная атака зверя'
  const [types,label]=naturalAttacks[key]
  return attacks.some(a=>types.includes(a[4]))?'':'Нужна атака зверя · '+label+' (сейчас '+name+')'
}
export function packGrowth(h,d,kind,p={}){
  const team=family(kind)
  const matches=team===(packMaster(h.picks,h.study)===undeadMaster?'undead':'animal')
  const pack=team==='undead'?d.advanced.undeadPack:d.advanced.pack
  const trained=matches&&pack
  const count=d.classFeats.filter(k=>k===specializedPack?trained:kind==='animal'&&partnerSources.specialized.includes(k)).length
  const extra=Number(d.awards?.includes(reborn)&&kind===h.qualifications.reincarnated)
  const manual=!pack||kind==='animal'&&p.externalAt<=h.level
  const choices=Math.min(3,Math.max(count,Number(manual&&p.stage>=4))+extra)
  const incredible=trained&&d.classFeats.includes(incrediblePack)||manual&&p.stage>=2||choices
  const stage=incredible?(p.stage===3||p.stage===5?3:2)+(choices?2:0):
    Number(!!(trained&&d.classFeats.includes(maturePack)||manual&&p.stage>=1))
  return {stage,choices,selected:(p.specialties||[]).slice(0,choices)}
}
function awardEffects(h,d,kind,pet,info){
  const q=h.qualifications
  info.notes=[]
  if(d.awards?.includes(reborn)&&q.reincarnated===kind){
    info.notes.push([reborn,(kind==='familiar'?'+2 способности':'Ещё одна специализация')+'. При гибели замените бесплатно при ежедневной подготовке.'])
  }
  if(!d.awards?.includes(lord)||q.united!==kind)return
  info.stats[3]=info.stats[3]>0?info.stats[3]+1:0
  const lang=spokenAt(h,q['award-'+lord]||12,new Set(d.classFeats)).has(q.unionLanguage)?languageNames[q.unionLanguage]:'уточните язык'
  info.notes.push([lord,'Язык связи · '+lang+'. Только вы понимаете ответ. В пределах 30 фт. при сознании против ментального эффекта оба делают спасбросок, цель берёт лучший результат.'])
  const union='db/mvw7TJcuwAipUqB7'
  if(d.awards.includes(union))info.notes.push([union,'Разговаривайте мысленно в пределах мили. На одном плане вы чувствуете эмоции друг друга.'])
  if(!d.awards.includes(myth))return
  const gift=q.mythGift
  if(!gift){info.notes.push([myth,'Выберите дар в разделе особых черт.']);return}
  let text=mythOptions[gift]+'. '
  if(gift.startsWith('immune-')){
    info.immune=gift.slice(7)
    text+='Иммунитет. +1 состояния к КБ и спасброскам против соответствующего признака. За очко мифа при команде ◆ распространите защиту на соседей до начала своего следующего хода.'
  }else if(gift==='silver'||gift==='iron'){
    info.hp+=30
    info.weak=gift
    text+='+30 ПЗ и слабость 10. За очко мифа при команде получите быстрое исцеление '+h.level+' на минуту.'
  }else if(gift==='flight'){
    const mounted=mountModels.includes(pet.model)&&(pet.model!=='ac/bBy7LGZB2GamqkML'||h.level>=8)
    if(mounted||info.speeds.fly===info.speed){info.speed+=10;text+='Скорость +10 фт. '}
    else{info.speeds.fly=info.speed;text+='Полёт и способность «Ездовой». '}
    text+='За очко мифа при команде ◆◆ пролетите до двух скоростей с одним безоружным Ударом ближнего боя в пути.'
  }else if(gift==='heads'){
    text+='Круговой обзор. За очко мифа при команде ◆ два безоружных Удара по одной цели с текущим штрафом. Сложите урон попаданий, для штрафа это одна атака.'
  }else{
    text+='При уроне от ближней атаки нападающий получает '+Math.floor(h.level/2)+' урона. За очко мифа при команде ◆◆ конус 15 или линия 30 фт., 14к6, простой Рефлекс против большей СЛ класса или заклинаний.'
  }
  info.notes.push([myth,text])
}
function animalStats(h,d,kind,p){
  const machine=kind==='construct'
  const [name,hp,speed,mods,attacks,trained,size,speeds={}]=machine?
    ['Конструкт',10,25,[3,3,2,-4,1,0],[['Удар',8,[]],['Быстрый удар',6,['agile','finesse']]],[],['sm','med','lg'][p.size]]:animals[p.model]
  const growth=machine?{stage:p.stage,selected:[]}:packGrowth(h,d,kind,p)
  const n=h.level,s=growth.stage,mature=s>=1,special=machine?s===3:s>=4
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
  const profs={Атлетика:1,Акробатика:1}
  for(const id of trained)profs[abilityNames[id]]=1
  if(mature)for(const id of ['Запугивание','Скрытность','Выживание'])profs[id]=(profs[id]||0)+1
  if(s>=2){
    if(!machine||!special)profs[nimble?'Акробатика':'Атлетика']=2
    if(machine)profs.Акробатика=profs.Атлетика=special?3:2
  }
  const has=k=>growth.selected.includes(k)
  const improve=k=>profs[k]=Math.max(profs[k]||0,trained.some(id=>abilityNames[id]===k)?3:2)
  if(has('ambush')){stats[1]++;improve('Скрытность')}
  if(has('bully')){stats[0]++;stats[5]+=3;improve('Атлетика');improve('Запугивание')}
  if(has('dare')){stats[1]++;profs.Акробатика=3}
  if(has('tracker')){stats[4]++;improve('Выживание')}
  if(has('wrecker')){stats[0]++;profs.Атлетика=3}
  const movement={speed,speeds:{...speeds}}
  if(has('racer')){
    stats[2]++
    if(speeds[p.raceSpeed])movement.speeds[p.raceSpeed]+=10
    else movement.speed+=10
  }
  const saves=[2,1,4].map(i=>stats[i]+bonus(i===2&&has('racer')?4:rank,n))
  const checks=Object.entries(profs).map(([k,r])=>[k,bonus(r,n)+stats[skills[k]]])
  const isInnovation=machine&&innovation(h,d.c)
  const extra=s<2?0:(nimble||machine?2:3)*(special?2:1)
  return {name,stats,checks,...movement,growth,hp:hp+n*(6+stats[2]),ac:10+stats[1]+bonus(1+Number(machine&&special||has('ambush')||has('dare')),n),saves,
    size:['Крошечный','Маленький','Средний','Большой','Огромный','Исполинский'][sizeIndex(size,machine?0:s)],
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
  if(family(kind)&&!packMembers(h,d).includes(kind))return
  const eidolon=kind==='eidolon'
  const data=eidolon?eidolonStats(h,d,p):kind==='familiar'?familiarStats(h,d,p):animalStats(h,d,kind,p)
  awardEffects(h,d,kind,p,data)
  if(family(kind)){
    data.inactive=!activeMembers(h,d).includes(kind)
    const slot=Object.keys(h.picks).find(k=>h.picks[k]===companionCry)
    data.cry=d.classFeats.includes(companionCry)&&family(kind)===(h.study[slot+'_master']===undeadMaster?'undead':'animal')
  }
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
  if(info.inactive)return false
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
    if(family(kind)&&h.log.some(x=>family(x.kind)&&x.kind!==kind))return false
    return !commanded&&!used&&(mode==='command'||!!info.cry||kind==='construct'&&innovation(h,d.c))
  }
  if(!info.left)return false
  if(daily(mode)){
    const p=h.partners.familiar
    if(kind!=='familiar'||info.left<2||!p.abilities.includes(fam[mode])||log.some(m=>m.mode===mode))return false
    if(reading)return p.used.includes(mode)
    return !p.used.includes(mode)&&(mode==='restore'?h.damage>0:h.magic?.focusUsed>0)
  }
  if(mode==='support')return !!family(kind)&&log.every(x=>['command','program','move'].includes(x.mode))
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
  if(delta<0&&type&&type===info.immune)return true
  const change=delta<0?Math.min(0,delta+resistanceFor(info,type)-(type&&type===info.weak?10:0)):delta
  if(kind==='eidolon')return !!health&&h.partners.eidolon.manifested&&(change===0||health(h,change))
  h.partners[kind].damage=cap(info.hp-info.current-change,info.hp)
  return true
}
