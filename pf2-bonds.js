// Selections that affect both a companion and its owner. Store IDs, never calculated modifiers.
import {skills} from './pf2-data.js'
import {familiar} from './pf2-companion-data.js'

export const evo={
  glide:'db/Bj0GvPgyPiC2kDH1',senses:'db/rPzEnABFjkbOARiB',heart:'db/0PCDkVnRxVqxsp9j',weapon:'db/kFpVgcqREAfDmjXp',
  ranged:'db/oVSlTmdmho8ZQo2k',amphibious:'db/U6lS758rtYGR6aw9',fast:'db/Veaf8vm2M9w8bcBI',
  guard:'db/xlparPCGhkgjdhx2',bleed:'db/lpG7ZXFDZygmkbH4',vibration:'db/TgYs2m9scSyEJwdr',dual:'db/XGZUjc9I3sjfniDg',
  retort:'db/588O3jurogttvqgm',huge:'db/ixIKF2LMmbFthI8Z',large:'db/H6qletvAJUCC1aIa',constrict:'db/si8FGX2ZRxetdVHp',
  resist:'db/lVXk0fhZqjqKilhB',nimble:'db/UANazM5XMYdMkVtX',dig:'db/IeiTuTZExH5DQOqH',fly:'db/h8OB6zcdIqUPS6PC',
  magic:'db/cgtVYaZRVaTIW4sk',shell:'db/N02sHmzuF9XQj93m',vigilant:'db/a6xUSibsRaclbSz3',trample:'db/7GGxxoYNA4YrtML9',
  slow:'db/StP6HOWSfx6eZG3k',guide:'db/birGvU6VvEQgLeo6'
}
export const firstEvolutions=[evo.glide,evo.senses,evo.heart,evo.weapon]
export const fam={
  tough:'db/Le8UWr5BU8rV3iBf',fly:'db/ZHSzNt3NxkXbj1mI',fast:'db/BXssJhTJjKrfojwG',independent:'db/2fiQzoEKu6YUnrU9',
  skill:'db/jevzf9JbJJibpqaI',climb:'db/dWTfO5WbLkD5mw2H',swim:'db/A0C86V3MUECpX5jd',dig:'db/uy15sDBuYNK48N3v',
  restore:'db/Q42nrq9LwDdbeZM5',focus:'db/jdlefpPcSCIe27vO',refocus:'db/O5TIjqXAuta8iVSz',cantrip:'db/rs4Awf4k1e0Mj797',
  alchemy:'db/ModT5b0jvnaitzJH',accompany:'db/92lgSEPFIDLvKOCF',
  resist:'db/FcQQLMAJMgOLjnSv',greater:'db/zKTL9y9et0oTHEYS',major:'db/hMrxiUPHXKpKu1Ha',
  avoidance:'db/mK3mAUWiRLZZYNdz',scent:'db/FlRUb8U13Crj3NaA',dark:'db/0Xrkk46IM43iI1Fv',echo:'db/jfCmKk6pXcINVROk',
  tremor:'db/LrDnat1DsGJoAiKv',waves:'db/Amzezp93MZckBYRZ',gills:'db/lpyJAl5B4j2DC7mc'
}
const patrons={
  'Baba Yaga':'Fouq5RMNS8P1CDzx','Choir Politic':'HNoR0D2sKQaDNh5Z',Cobyslarni:'YptMhsztTS9dYGAY',
  'Devourer of Decay':'J5Wyh1EPmk848ivR',"Faith's Flamekeeper":'ZCze1FY3Rmnvd6Dx','Mosquito Witch':'t6nzeTpsTJDwAUFZ',
  'Paradox of Opposites':'bhpa7DVdMsaNfodz','Ripple in the Deep':'xH7lvZkYYAAuxR62','Silence in Snow':'9xTjRt8LkZPB42Vi',
  'Spinner of Threads':'6ZmgkMHUGGb1mDhr','Starless Shadow':'FeEts6s2ABVEi0H6','The Inscribed One':'9ypX5ZMor6RMiFKv',
  'The Resentment':'mu9OL8v4rmr9311e','The Unseen Broker':'xXMPZXcwQgKRAu38','Whisper of Wings':'uFsWy6Ii1WxA0u0w',
  'Wilding Steward':'onye3PN84lmca11D'
}
export const giftForPatron=en=>Object.hasOwn(patrons,en)?'db/'+patrons[en]:''
export const patronGift=(h,c)=>h.profession==='witch'?giftForPatron(c.primary):''
export const familiarThesis=c=>!!c?.chosen.some(x=>x[2]==='Improved Familiar Attunement'||x[2]==='Shaman')
export const familiarMaster='db/4zaU3GlTGMNqLFS8',familiarSage='db/YKBDNQEqYPKE8dlH',enhancedFamiliar='db/N7dTFxpjXGn4ddq8'
export function familiarSlots(h,d){
  const feats=[...d.classFeats,...d.c.grants.map(x=>x[0])]
  const bonus=h.profession==='witch'||h.profession==='wizard'&&familiarThesis(d.c)
  const enhanced=d.advanced.enhancedFamiliar
  const incredible=feats.some(k=>['db/Joy1e6pdqx6fN9mH','db/OnlmhRfHvtwgY2Z4','db/KcNXoSvULnuQjC9a'].includes(k))
  const reborn=h.qualifications.reincarnated==='familiar'&&d.awards?.includes('db/z74e0oQxRSiviC91')
  return (incredible?6:enhanced?4:2)+(bonus?1+Math.floor(h.level/6):0)+(reborn?2:0)
}
export const physical=['bludgeoning','piercing','slashing']
export const energy=['acid','cold','electricity','fire']
export const elements=[...energy,'poison','sonic']
export const rangedTypes=[...physical,...energy,'spirit','vitality','void']
export const damageTypes={bludgeoning:'дробящий',piercing:'колющий',slashing:'рубящий',acid:'кислота',cold:'холод',electricity:'электричество',
  fire:'огонь',poison:'яд',sonic:'звук',spirit:'дух',vitality:'жизненная сила',void:'пустота',negative:'негативный',all:'любой урон',physical:'физический'}
export const extraTraits=['Разоружение','Захват','Несмертельное','Толчок','Опрокидывание','Универсальное Д','Универсальное К','Универсальное Р']
export const speeds={land:'Наземная',swim:'Плавание',fly:'Полёт',climb:'Лазание',burrow:'Копание'}
export const skillChoices=Object.keys(skills).filter(k=>!['Акробатика','Скрытность'].includes(k))
const pick=(v,list)=>list.includes(v)?v:list[0]
const list=(v,options,max)=>Array.isArray(v)?[...new Set(v.slice(0,max).filter(k=>options.includes(k)))]:[]
export function normalizeFamiliar(p,raw={}){
  p.abilities=list(raw.abilities,Object.keys(familiar),20)
  const extra=list(raw.bonusAbilities,Object.keys(familiar),2)
  if(extra.length)p.bonusAbilities=extra
  p.skill=pick(raw.skill,['Медицина',...skillChoices])
  p.extraSkills=list(raw.extraSkills,skillChoices,skillChoices.length).filter(k=>k!==p.skill)
  p.fast=pick(raw.fast,['land','swim','fly','climb'])
  p.resistance=pick(raw.resistance,elements)
  p.other=pick(raw.other,elements.filter(k=>k!==p.resistance))
  p.save=pick(raw.save,[0,1,2])
  p.nearby=raw.nearby!==false
  p.used=list(raw.used,['restore','focus'],2)
}
export function normalizeEvolutions(p,raw={}){
  p.energy=pick(raw.energy,energy)
  p.second=pick(raw.second,energy.filter(k=>k!==p.energy))
  p.energyAttack=pick(raw.energyAttack,[0,1])
  p.weaponAttack=pick(raw.weaponAttack,[0,1])
  p.trait=pick(raw.trait,extraTraits)
  p.primaryType=pick(raw.primaryType,physical)
  p.secondaryType=pick(raw.secondaryType,physical)
  p.rangedType=pick(raw.rangedType,rangedTypes)
}
export function familiarHas(h,c,ability){
  const p=h.partners?.familiar
  return !!p?.enabled&&(!p.auto||h.profession==='witch'||familiarThesis(c))&&p.abilities.includes(fam[ability])
}
export function familiarEffects(h,c,p){
  const has=k=>p.abilities.includes(fam[k])
  const mobility={land:25}
  for(const k of ['fly','climb','swim'])if(has(k))mobility[k]=25
  if(has('dig'))mobility.burrow=5
  if(has('fast'))mobility[mobility[p.fast]?p.fast:'land']=40
  if(has('swim'))mobility.land=mobility.swim=Math.max(mobility.land,mobility.swim)
  const {land:speed,...speeds}=mobility
  const senses=[has('dark')?'Ночное зрение':'Сумеречное зрение',has('scent')&&'Обоняние 30 фт.',has('echo')&&'Эхолокация 20 фт.',
    has('tremor')&&'Виброчувствительность 30 фт.',has('waves')&&'Ощущение волн 30 фт.',(has('gills')||has('swim'))&&'Дышит под водой',
    has('avoidance')&&['Стойкость','Рефлекс','Воля'][p.save]+' · при успехе без урона'].filter(Boolean)
  const half=Math.floor(h.level/2)
  const amount=has('major')&&h.level>=8?h.level:has('greater')?3+half:Math.max(1,half)
  const resistances=has('resist')?{[p.resistance]:amount,[p.other]:amount}:{}
  return {speed,speeds,senses,resistances,gift:patronGift(h,c),independent:has('independent')}
}

export function eidolonEffects(h,d,p,reinforce){
  const has=k=>h.evolution===evo[k]||d.classFeats.includes(evo[k])
  const speed=(d.c.primary==='Ooze Eidolon'?20:25)+(has('fast')?10:0)
  const speeds={},resistances={},senses=[]
  if(has('fly'))speeds.fly=speed
  if(has('dig'))speeds.burrow=15
  if(has('amphibious'))speeds.swim=Math.min(25,speed)
  if(has('senses'))senses.push('Ночное зрение','Обоняние 30 фт.')
  if(has('vibration'))senses.push('Виброчувствительность 30 фт.',...(has('amphibious')?['Ощущение волн 30 фт.']:[]))
  if(has('vigilant'))senses.push('Видит невидимое')
  if(has('magic'))senses.push('+1 к спасброскам от магии (статус)')
  const size=has('huge')?'Огромный':has('large')?'Большой':''
  const reach=has('huge')?15:has('large')?10:5
  const types=[p.primaryType,p.secondaryType]
  if(has('heart')){
    types[p.energyAttack]=p.energy
    resistances[p.energy]=has('resist')?h.level:Math.max(1,Math.floor(h.level/2))
    if(has('dual'))resistances[p.second]=resistances[p.energy]
  }
  if(has('shell'))resistances.physical=h.level>=17?6:5
  if(reinforce)resistances.all=Math.max(1,Math.floor(Math.ceil(h.level/2)/2))
  const extra=[[],[]]
  if(has('weapon'))extra[p.weaponAttack].push(p.trait)
  if(has('dual'))extra[p.energyAttack].push('Универсальное · '+damageTypes[p.second])
  return {speed,speeds,senses,resistances,size,reach,types,extra,agile:has('nimble')?3:4,alert:has('vigilant')?2:0,
    ranged:has('ranged'),guard:has('guard'),retort:has('retort'),constrict:has('constrict'),trample:has('trample'),glide:has('glide'),
    bleed:has('bleed'),slow:has('slow'),guide:has('guide')}
}
export function resistanceFor(info,type){
  const r=info.resistances||{}
  return Math.max(r.all||0,Object.hasOwn(r,type)?r[type]:0,physical.includes(type)?r.physical||0:0)
}
