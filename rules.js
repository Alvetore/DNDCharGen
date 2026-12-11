import {classes, backgrounds, spells, equipment, feats, specialOptions} from './catalog.js'
import {species} from './species.js'

export const abilities = ['Сила','Ловкость','Телосложение','Интеллект','Мудрость','Харизма']
export const short = ['Сил','Лов','Тел','Инт','Мдр','Хар']
export const skillStat = {'Атлетика':0,'Акробатика':1,'Ловкость рук':1,'Скрытность':1,'История':3,'Природа':3,'Расследование':3,'Религия':3,'Тайная магия':3,'Восприятие':4,'Выживание':4,'Медицина':4,'Обращение с животными':4,'Проницательность':4,'Выступление':5,'Запугивание':5,'Обман':5,'Убеждение':5}
export const skills = Object.keys(skillStat)
const languages = ['Эльфийский','Дварфийский','Великаний','Гномий','Гоблинский','Драконий','Орочий','Полуросликов','Всеобщий язык жестов','Бездны','Небесный','Глубинная речь','Инфернальный','Первичный','Сильван','Подземный']
const instruments = 'Бандура|Барабан|Виола да гамба|Волынка|Дульцимер|Лира|Лютня|Рожок|Флейта|Флейта Пана|Цистра|Шалмей|Яртинг'.split('|')
const tools = equipment.filter(i=>i.group==='artisan_tool').map(i=>i.name)
const games = ['Кости','Игральные карты','Драконьи шахматы','Ставка трёх драконов']
const allTools = equipment.filter(i=>['artisan_tool','toolkit'].includes(i.group) && !['Игровой набор','Музыкальный инструмент'].includes(i.name)).map(i=>i.name)
export const armors = equipment.filter(i=>i.group.endsWith('_armor'))
export const origins = feats.filter(f=>f.kind==='origin' && parseInt(f.id)<=319).map(f=>f.name)
export const styles = feats.filter(f=>f.kind==='fighting_style').map(f=>f.name)
export const standard = [15,14,13,12,10,8]
const priorities = {
  barbarian:'021435',bard:'512430',fighter:'021435',wizard:'312450',druid:'421350',cleric:'421053',
  warlock:'521430',monk:'142053',paladin:'052413',rogue:'142350',ranger:'142035',sorcerer:'521430',artificer:'321405'
}
export const cost = v=>[0,1,2,3,4,5,7,9][v-8]
export const points = a=>a.reduce((n,x)=>n+cost(x),0)
export const sign = n=>n<0?'−'+Math.abs(n):'+'+n
export const dice = sides=>1+Math.floor(Math.random()*sides)
export const pick = arr=>arr[dice(arr.length)-1]
export const clamp = (n,lo,hi)=>Math.min(hi,Math.max(lo,Math.floor(Number(n)||0)))
export const rollStat = ()=>Array.from({length:4},()=>dice(6)).sort((a,b)=>a-b).slice(1).reduce((a,b)=>a+b)
export const randomName = ()=>pick('Лиора Кай Орин Нивея Исса Астер Марек Брин Эйрин Фарен Мира Ольгерд Тави Элвин Кира Торин Элин Лаэрт'.split(' '))+' '+pick('Рейн Дрейк Сильвер Вейл Ривен Нокс Эмбер Сторм Грей Роан Таль Эверин Винд Скай'.split(' '))
export function createHero(random=false){
  return {
    version:1, name:random?randomName():'Элира Вейл', level:1, race:random?dice(10)-1:1, job:random?dice(13)-1:10,
    bg:random?dice(16)-1:9, line:0, size:'Средний', origin:'Везучий', subclass:0, style:'Стрельба', order:0,
    mode:'auto', scores:[...standard], scheme:'pair', plus2:-1, plus1:-1, choices:{}, picks:{},
    gear:0, goldBg:false, armor:'auto', shield:'auto', extra:'', custom:'', cart:[], extraGold:0,
    player:'', alignment:'', appearance:'', hook:'', reason:'', past:'', weakness:'', notes:'', portrait:'',
    damage:0, temp:0, spent:{}, resources:[], adjustments:{}, noBgPack:false
  }
}

export function readHero(input){
  if(!input || input.version!==1 || typeof input.name!=='string' || ![input.job,input.race,input.bg,input.level].every(Number.isInteger)
      || !classes[input.job] || !species[input.race] || !backgrounds[input.bg] || input.level<1 || input.level>20) throw Error('Нужен JSON персонажа из Кузницы героев.')
  const h=createHero()
  for(const key of Object.keys(h)){
    const val=input[key]
    if(typeof val!==typeof h[key]) continue
    if(typeof val==='string') h[key]=val.slice(0, key==='portrait'?400000:6000)
    if(typeof val==='number' && Number.isSafeInteger(val) || typeof val==='boolean') h[key]=val
  }
  if(h.portrait && !/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(h.portrait)) throw Error('Некорректный формат портрета.')
  if(!Array.isArray(input.scores) || input.scores.length!==6 || !input.scores.every(Number.isInteger)) throw Error('Проверьте характеристики в файле.')
  h.scores=input.scores.map(n=>clamp(n,1,30))
  if(Number.isFinite(input.extraGold)) h.extraGold=input.extraGold
  const adj=input.adjustments
  if(adj && typeof adj==='object'){
    for(const k of ['hp','ac','speed','initiative','dark']){
      if(Number.isInteger(adj[k])&&adj[k]) h.adjustments[k]=clamp(adj[k],-9999,9999)
    }
    for(const key of ['trained','expert','known','toolList','saves','mastery']){
      if(!Array.isArray(adj[key]))continue
      const valid=value=>key==='saves'?Number.isInteger(value)&&value>=0&&value<=5:
        ['trained','expert'].includes(key)?skills.includes(value):typeof value==='string'&&value.length<=150
      h.adjustments[key]=[...new Set(adj[key].filter(valid))].slice(0,100)
    }
  }
  if(!['auto','standard','manual','buy','roll'].includes(h.mode)) h.mode='auto'
  if(h.mode==='standard' && String([...h.scores].sort((a,b)=>b-a))!==String(standard)) h.mode='auto'
  if(h.mode==='buy' && (h.scores.some(n=>n<8||n>15)||points(h.scores)>27)) h.mode='auto'
  if(Array.isArray(input.cart)) h.cart=input.cart.filter(i=>Number.isInteger(i)&&equipment[i]?.price!=null).slice(0,500)
  if(Array.isArray(input.resources)) h.resources=input.resources.slice(0,50).filter(r=>r && typeof r.name==='string' && Number.isSafeInteger(r.max)).map(r=>({name:r.name.slice(0,60),max:clamp(r.max,1,999),short:r.short===true}))
  for(const field of ['picks','spent','choices']){
    for(const [k,v] of Object.entries(input[field]||{}).slice(0,300)){
      if(!/^[a-zA-Z0-9_-]{1,60}$/.test(k)||Object.hasOwn(Object.prototype,k)) continue
      if(field==='choices' && (typeof v==='string'||Number.isSafeInteger(v))) h.choices[k]=typeof v==='string'?v.slice(0,150):v
      if(field==='spent' && Number.isSafeInteger(v)) h.spent[k]=clamp(v,0,999)
      if(field==='picks' && Array.isArray(v)) h.picks[k]=v.filter(id=>typeof id==='string' && id.length<=100).slice(0,100)
    }
  }
  calculate(h)
  return h
}

// Each slot belongs to one source. Preserve existing choices while excluding duplicates.
function proficiencies(h,c,b,r,sub,traits,row){
  const groups=[], fixed=[...b.skills], known=['Общий'], granted=[]
  const prof=[...fixed]
  function add(label,key,allowed,count=1,list=prof){
    for(let i=0;i<count;i++){
      const options=allowed.filter(a=>!list.includes(a))
      if(!options.length) continue
      const value=options.includes(h.choices[key+i])?h.choices[key+i]:options[0]
      h.choices[key+i]=value
      list.push(value)
      groups.push({label:label+(count>1?' '+(i+1):''),key:key+i,options,value})
    }
  }
  const id=c.id, l=h.level
  if(r.name==='Табакси') fixed.push('Восприятие','Скрытность')
  if(r.name==='Полуорк') fixed.push('Запугивание')
  if(r.name==='Эладрин') fixed.push('Восприятие')
  for(const s of fixed.slice(2)) if(!prof.includes(s)) prof.push(s); else add('Замена навыка','replace'+prof.length,skills)
  if(r.id==='elf') add('Обострённые чувства','elf',['Восприятие','Выживание','Проницательность'])
  if(['human','warforged'].includes(r.id)||r.name==='Полуэльф') add('Вид','race',skills,r.name==='Полуэльф'?2:1)
  if(r.id==='shifter') add('Звериные инстинкты','shift',['Акробатика','Атлетика','Выживание','Запугивание'])
  if(r.id==='changeling') add('Инстинкты подменыша','change',['Выступление','Запугивание','Обман','Проницательность','Убеждение'],2)
  const pool=c.skills.length?c.skills:skills
  const n=c.count+(id==='barbarian'&&l>=3?1:0)
  add('Навык класса','class',pool,n)
  if(sub?.name==='Коллегия знаний') add('Коллегия знаний','lore',skills,3)
  if(['rogue','artificer'].includes(id)) granted.push('Воровские инструменты')
  if(id==='artificer') granted.push('Инструменты ремонтника')
  if(id==='druid') granted.push('Набор травника')
  add('Одарённый','skilled',[...skills,...allTools.filter(t=>t!==b.tool&&!granted.includes(t))],traits.filter(t=>t==='Одарённый').length*3)
  const expert=[]
  const expertise={ranger:l>=9?3:l>=2?1:0,bard:l>=9?4:l>=2?2:0,rogue:l>=6?4:2}
  const trained=prof.filter(s=>skills.includes(s))
  add('Экспертность','expert',trained,expertise[id]||0,expert)
  if(id==='wizard'&&l>=2) add('Академические знания','academic',trained.filter(s=>skillStat[s]===3||s==='Медицина'),1,expert)
  if(id==='rogue') known.push('Воровской жаргон')
  if(id==='druid') known.push('Друидический')
  add('Язык','lang',languages,2+(id==='ranger'&&l>=2?2:id==='rogue'?1:0),known)
  const toolList=prof.filter(s=>!skills.includes(s))
  toolList.push(...granted)
  if(b.tool==='Игровой набор') add('Игровой набор','game',games,1,toolList)
  else if(b.tool==='Музыкальный инструмент') add('Инструмент предыстории','perform',instruments,1,toolList)
  else if(b.tool.includes('емесленны')) add('Ремесло','craft',tools,1,toolList)
  else if(toolList.includes(b.tool)) add('Замена инструмента','swap',allTools,1,toolList)
  else toolList.push(b.tool)
  if(id==='bard') add('Инструмент барда','bard',instruments,3,toolList)
  if(id==='monk') add('Инструмент монаха','monk',[...tools,...instruments],1,toolList)
  if(id==='artificer') add('Инструмент артефактора','art',tools,1,toolList)
  if(r.id==='warforged') add('Специализация','wf',allTools,1,toolList)
  if(traits.includes('Музыкант')) add('Музыкант','music',instruments,3,toolList)
  if(traits.includes('Мастеровой')) add('Мастеровой','crafter',tools,3,toolList)
  const mastery=[]
  const types=equipment.filter(i=>i.group.endsWith('_weapon')&&(id!=='rogue'||i.group.includes('simple')||['Кнут','Короткий меч','Рапира','Скимитар','Одноручный арбалет'].includes(i.name)))
  add('Оружейное мастерство','mastery',types.map(t=>t.name),Number(row['Оружейное мастерство'])||(['rogue','paladin','ranger'].includes(id)?2:0),mastery)
  return {groups,trained,expert,known,toolList,mastery,fixed}
}

function growth(h,c,b,r,priority){
  const auto=standard.map((_,i)=>standard[priority.indexOf(i)])
  const base=h.mode==='auto'?auto:h.scores.slice()
  const order=priority.filter(x=>b.stats.includes(x))
  if(!order.includes(h.plus2)) h.plus2=order[0]
  if(!order.includes(h.plus1)||h.plus1===h.plus2) h.plus1=order.find(i=>i!==h.plus2)
  const bonus=abilities.map((_,i)=>h.scheme==='triple'?Number(b.stats.includes(i)):i===h.plus2?2:i===h.plus1?1:0)
  const scores=base.map((v,i)=>Math.min(30,v+bonus[i]))
  const traits=[b.feat], advances=[]
  if(r.id==='human'){
    if(!origins.includes(h.origin)||h.origin===b.feat) h.origin=origins.find(o=>o!==b.feat)
    traits.push(h.origin)
  }
  const levels=[4,8,12,16,19,...(c.id==='fighter'?[6,14]:c.id==='rogue'?[10]:[])].sort((a,b)=>a-b)
  for(const level of levels.filter(l=>l<=h.level)){
    const options=feats.filter(f=>f.level<=level && (['general','origin','epic_boon'].includes(f.kind)) && (!traits.includes(f.name)||['Одарённый','Увеличение характеристик'].includes(f.name)))
    const feat=options.find(f=>f.name===h.choices['feat'+level])||options.find(f=>f.name==='Увеличение характеристик')
    const asi=feat.name==='Увеличение характеристик'
    const max=feat.kind==='epic_boon'?30:20
    const changes=[]
    for(let j=0;j<(asi?2:feat.stats.length?1:0);j++){
      const key='stat'+level+j
      const available=priority.filter(i=>feat.stats.includes(i)&&scores[i]<max)
      if(!available.length) break
      const value=available.includes(h.choices[key])?h.choices[key]:available[0]
      scores[value]++
      changes.push({key,value,available})
    }
    advances.push({level,feat,changes,options})
    traits.push(feat.name)
  }
  if(h.level===20 && ['barbarian','monk'].includes(c.id)){
    for(const i of c.id==='monk'?[1,4]:[0,2]) scores[i]=Math.min(25,scores[i]+4)
  }
  return {base,bonus,scores,advances,traits}
}

function inventory(h,c,b,r,mods,scores,style){
  const pack=h.gear===-1?h.custom:c.gear[h.gear]
  const bgPack=h.noBgPack?'':h.goldBg?'50 ЗМ':b.gear
  const goldOf=txt=>Number(txt.match(/(\d+)\s*ЗМ/i)?.[1]||0)
  const money=(h.gear===-1?0:goldOf(pack))+goldOf(bgPack)+h.extraGold
  const gold=(Math.round(money*100)-h.cart.reduce((n,i)=>n+Math.round(equipment[i].price*100),0))/100
  const carried=[pack,...h.cart.map(i=>equipment[i].name)]
  const worn=armors.find(a=>a.name===h.armor) || (h.armor==='auto' && armors.find(a=>carried.some(txt=>txt.startsWith(a.name)||a.base===16&&txt.startsWith('Кольчуга'))))
  const shield=h.shield==='yes'||h.shield==='auto'&&carried.some(t=>t.includes('Щит'))
  const free=!worn&&!shield
  let ac=10+mods[1]
  if(worn) ac=worn.base+(worn.group==='light_armor'?mods[1]:worn.group==='medium_armor'?Math.min(mods[1],2):0)
  else if(c.id==='barbarian') ac+=Math.max(0,mods[2])
  else if(free&&c.id==='monk') ac+=Math.max(0,mods[4])
  if(!worn&&c.id==='sorcerer'&&h.level>=3&&c.sub[h.subclass].name==='Драконье чародейство') ac+=Math.max(0,mods[5])
  ac+=(shield?2:0)+(r.id==='warforged'?1:0)+(worn&&style==='Оборона'?1:0)
  const heavy=worn?.group==='heavy_armor'
  const slow=worn?.strength>scores[0]
  return {ac,pack,bgPack,gold,shield,worn,free,heavy,slow}
}

export const terrains=['Засушливая местность','Полярная местность','Умеренная местность','Тропическая местность']
function classChoices(h,c,sub,row){
  const l=h.level
  const count=c.id==='warlock'?+row['Таинственные воззвания']:
    sub?.name==='Мастер боя'?3+2*[7,10,15].filter(x=>l>=x).length:
    c.id==='sorcerer'?2*[2,10,17].filter(x=>l>=x).length:0
  const label={warlock:'Воззвание',fighter:'Приём',sorcerer:'Метамагия'}[c.id]
  const path={warlock:'invocations',fighter:'maneuvers',sorcerer:'metamagic'}[c.id]
  const requires={'Жаждущий клинок':'Договор клинка','Мистическая кара':'Договор клинка','Пожирающий клинок':'Жаждущий клинок','Пьющий жизни':'Договор клинка','Дар защитников':'Договор гримуара','Облачение хозяина цепи':'Договор цепи'}
  const choices=[]
  for(let i=0;i<count;i++){
    const key=c.id+i, picked=choices.map(x=>x.value)
    const options=specialOptions[c.id].filter(([name,min])=>min<=l&&!picked.includes(name)&&(!requires[name]||picked.includes(requires[name]))).map(([name])=>name)
    const value=options.includes(h.choices[key])?h.choices[key]:options[0]
    choices.push({key,label:label+' '+(i+1),options,value})
  }
  if(sub?.name==='Круг земли') choices.push({key:'terrain',label:'Заклинания круга земли',options:terrains,value:terrains.includes(h.choices.terrain)?h.choices.terrain:terrains[0]})
  return {path,choices}
}
const spellNames=new Map(spells.map(s=>[s.en.toLowerCase(),s]))
const byName = name=>spellNames.get(name.toLowerCase())
function magic(h,c,r,sub,row,traits,mods,pb,style,special){
  const l=h.level, id=c.id
  const caster={wizard:3,artificer:3,cleric:4,druid:4,ranger:4,sorcerer:5,bard:5,paladin:5,warlock:5}
  const third=['Мистический рыцарь','Мистический ловкач'].includes(sub?.name)
  const ability=third?3:caster[id]
  const sources=[], groups=[]
  const chosen=(key,values,fallback)=>values.includes(h.choices[key])?h.choices[key]:fallback
  const mental=[3,4,5], best=[...mental].sort((a,b)=>mods[b]-mods[a])[0]
  function source(label,key,attr,options=false){
    const stat=options?chosen(key,mental,best):attr
    const src={label,key,stat,options,attack:pb+mods[stat],fixed:[],groups:[]}
    sources.push(src)
    return src
  }
  function gift(src,spell,free=0){
    if(spell&&!src.fixed.some(g=>g.spell===spell)) src.fixed.push({spell,free})
  }
  function group(src,key,label,pool,max,free=false){
    if(!max) return
    const allowed=pool.filter(s=>!src.fixed.some(g=>g.spell===s))
    const defaults=['Guidance','Starry Wisp','Fire Bolt','Ray of Frost','Eldritch Blast','Sacred Flame','Cure Wounds','Entangle','Goodberry','Healing Word','Bless','Magic Missile','Shield','Hex','Mage Armor','Sleep','Thunderwave']
    const fresh=allowed.filter(s=>!groups.some(g=>g.selected.includes(s)))
    const preferred=defaults.map(byName).filter(s=>fresh.includes(s))
    const selected=h.picks[key]?h.picks[key].map(i=>allowed.find(s=>s.id===i)).filter(Boolean):[...preferred,...fresh,...allowed]
    const list={key,label,pool:allowed,max,selected:[...new Set(selected)].slice(0,max),free}
    src.groups.push(list)
    groups.push(list)
  }
  let slots=[], cantrips=+row['Заговоры']||0, prepared=+row['Подготовленные заклинания']||0
  if(ability!==undefined){
    const src=source(third?sub.name:c.name,'job',ability)
    if(third){
      slots=classes.find(x=>x.id==='wizard').levels[Math.ceil(l/3)-1].slice(2).map(Number).filter(Boolean)
      cantrips=l>=10?3:2
      prepared=[3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13][l-3]
      if(id==='rogue') gift(src,byName('Mage Hand'))
    } else if(id==='warlock'){
      slots=Array(+row['Уровень ячеек']).fill(0)
      slots[slots.length-1]=+row['Ячейки заклинаний']
    } else {
      slots=c.levels[l-1].slice(c.labels.indexOf('Подготовленные заклинания')+1).map(Number).filter(Boolean)
    }
    if(id==='ranger') gift(src,byName("Hunter's Mark"),+row['Избранный враг'])
    if(id==='druid') gift(src,byName('Speak with Animals'))
    if(id==='paladin'&&l>=2) gift(src,byName('Divine Smite'),1)
    if(id==='bard'&&l>=20) ['Power Word Heal','Power Word Kill'].forEach(s=>gift(src,byName(s)))
    if(sub){
      const start=sub.name==='Круг земли'?terrains.indexOf(special.choices[0].value)*6:0
      const gifts=sub.name==='Круг земли'?sub.gifts.slice(start,start+6):sub.gifts
      for(const [level,key] of gifts) if(l>=level) gift(src,spells.find(s=>s.id===key))
      if(sub.name==='Круг звёзд'){
        gift(src,byName('Guidance'))
        gift(src,byName('Guiding Bolt'),Math.max(1,mods[4]))
      }
      if(sub.name==='Круг луны') ['Starry Wisp','Cure Wounds','Moonbeam','Conjure Animals','Fount of Moonlight','Mass Cure Wounds'].forEach((s,i)=>{if(l>=[3,3,3,5,7,9][i])gift(src,byName(s))})
      if(sub.name==='Круг моря') ['Thunderwave','Shatter','Ray of Frost','Gust of Wind','Fog Cloud','Lightning Bolt','Water Breathing','Control Water','Ice Storm','Conjure Elemental','Hold Monster'].forEach((s,i)=>{if(l>=[3,3,3,3,3,5,5,7,7,9,9][i])gift(src,byName(s))})
    }
    if((id==='cleric'||id==='druid')&&h.order===1) cantrips++
    const lists=third?['Волшебник']:id==='bard'&&l>=10?[c.name,'Волшебник','Друид','Жрец']:[c.name]
    const pool=spells.filter(s=>s.classes.some(k=>lists.includes(k)))
    group(src,'cantrip','Заговоры',pool.filter(s=>!s.level),cantrips)
    group(src,'prepared','Подготовленные заклинания',pool.filter(s=>s.level && s.level<=slots.length),prepared)
    if(id==='wizard'){
      const ready=src.groups.find(g=>g.key==='prepared').selected
      group(src,'book','В книге сверх подготовленных',pool.filter(s=>s.level && s.level<=slots.length&&!ready.includes(s)),6+(l-1)*2-prepared)
    }
    if(id==='warlock') for(let tier=6;tier<=9;tier++) if(l>=tier*2-1) group(src,'arcanum'+tier,'Таинственный арканум · '+tier+' ур.',pool.filter(s=>s.level===tier),1,true)
    if(special.choices.some(x=>x.value==='Договор гримуара')){
      group(src,'tome','Гримуар · заговоры',spells.filter(s=>!s.level),3)
      group(src,'ritual','Гримуар · ритуалы',spells.filter(s=>s.level===1&&s.info.includes('Ритуал')),2)
    }
    if(['Благословенный воитель','Воин-друид'].includes(style)) group(src,'style',style,spells.filter(s=>!s.level&&s.classes.includes(id==='ranger'?'Друид':'Жрец')),2)
  }
  if(r.spells||r.id==='aasimar'){
    const src=source(r.name,'innate',5,r.id!=='aasimar')
    if(r.id==='aasimar') gift(src,byName('Light'))
    if(r.id==='tiefling') gift(src,byName('Thaumaturgy'))
    if(r.id==='gnome') gift(src,byName(h.line?'Prestidigitation':'Speak with Animals'),h.line?0:pb)
    r.spells?.[h.line].forEach((n,i)=>{
      if(l<i*2+1)return
      if(r.id==='elf'&&!h.line&&!i){
        const pool=spells.filter(s=>s.classes.includes('Волшебник')&&!s.level)
        group(src,'highElf','Заговор высшего эльфа',pool,1)
        if(!h.picks.highElf) src.groups[0].selected=[byName('Prestidigitation')]
      } else gift(src,byName(n),i?1:0)
    })
  }
  traits.forEach((feat,i)=>{
    if(!feat.startsWith('Посвящённый в магию'))return
    const fixed=feat.match(/\((.+)\)/)?.[1]
    const list=fixed||chosen('list'+i,['Друид','Жрец','Волшебник'],'Волшебник')
    const src=source((i===0?'Предыстория':'Черта')+' · '+list,'init'+i,best,true)
    if(!fixed) src.chooseList={key:'list'+i,value:list}
    const pool=spells.filter(s=>s.classes.includes(list))
    group(src,'miCantrip'+i,'Заговоры',pool.filter(s=>!s.level),2)
    group(src,'miSpell'+i,'Заклинание 1-го уровня',pool.filter(s=>s.level===1),1,true)
  })
  return {slots,groups,sources}
}

function counters(h,d){
  const {c,r,traits,pb,mods,row,magic}=d, list=[], l=h.level
  const add=(name,max,reset='long',key='r'+list.length)=>{
    if(max>0) list.push({name,max,reset,key,left:max-clamp(h.spent[key],0,max)})
  }
  add('Кости хитов · к'+c.die,l,'long','hitDice')
  const ability=(n)=>Math.max(1,mods[n])
  switch(c.id){
    case 'barbarian':add('Ярость',+row['Ярость'],'one');break
    case 'bard':add('Бардовское вдохновение',ability(5),l>=5?'short':'long');break
    case 'fighter':
      add('Второе дыхание',+row['Второе дыхание'],'one')
      if(d.sub?.name==='Мастер боя') add('Кости превосходства',l>=15?6:l>=7?5:4,'short','superiority')
      if(l>=2)add('Всплеск действий',l>=17?2:1,'short')
      if(l>=9)add('Неукротимый',l>=17?3:l>=13?2:1)
      break
    case 'wizard':add('Магическое восстановление',1);break
    case 'monk':if(l>=2){add('Очки сосредоточенности',l,'short');add('Феноменальный метаболизм',1)}break
    case 'sorcerer':add('Врождённое чародейство',2);if(l>=2)add('Очки чародейства',l);break
    case 'paladin':add('Наложение рук',l*5);break
    case 'ranger':if(l>=10)add('Неутомимость',ability(4));if(l>=14)add('Завеса природы',ability(4));break
    case 'warlock':if(l>=2)add('Магическая искусность',1);break
    case 'rogue':if(l===20)add('Улыбка фортуны',1,'short');break
  }
  for(const name of ['Дикий облик','Проведение божественности']) add(name,+row[name],'one')
  if(traits.includes('Везучий')) add('Очки удачи',pb,'long','luck')
  const racial={dragonborn:'Оружие дыхания',goliath:'Наследие великанов',dwarf:'Знание камня',shifter:'Переворот',orc:'Прилив адреналина'}
  if(racial[r.id]) add(racial[r.id],pb,r.id==='orc'?'short':'long','race'+r.id)
  if(r.id==='aasimar'){add('Исцеляющие руки',1,'long','heal');if(l>=3)add('Небесное откровение',1,'long','reveal')}
  if(r.id==='goliath'&&l>=5)add('Большая форма',1,'long','large')
  if(r.id==='dragonborn'&&l>=5)add('Драконий полёт',1,'long','fly')
  if(r.id==='orc'||r.name==='Полуорк') add('Непоколебимая стойкость',1,'long','endure')
  magic.slots.forEach((n,i)=>add('Ячейки · '+(i+1)+' ур.',n,c.id==='warlock'?'short':'long','slot'+i))
  for(const src of magic.sources){
    for(const g of src.fixed) if(g.free)add(g.spell.name,g.free,'long','free'+parseInt(g.spell.id))
    for(const g of src.groups) if(g.free && g.selected.length) add(g.selected[0].name,1,'long',g.key)
  }
  h.resources.forEach((res,i)=>add(res.name,res.max,res.short?'short':'long','custom'+i))
  return list
}

export function calculate(h){
  const c=classes[h.job], b=backgrounds[h.bg], r=species[h.race], id=c.id, l=h.level
  h.line=clamp(h.line,0,(r.options?.length||1)-1)
  h.subclass=clamp(h.subclass,0,c.sub.length-1)
  h.gear=clamp(h.gear,-1,c.gear.length-1)
  h.extraGold=clamp(Math.round(h.extraGold*100),-9999900,9999900)/100
  h.temp=clamp(h.temp,0,9999)
  const sub=l>=3?c.sub[h.subclass]:null
  const pb=2+Math.floor((l-1)/4)
  const row=Object.fromEntries(c.labels.filter(k=>!k.startsWith('Ячейки заклинаний на')).map((k,i)=>[k,c.levels[l-1][i]]))
  const priority=[...priorities[id]].map(Number)
  const stats=growth(h,c,b,r,priority)
  const {traits,scores}=stats
  const mods=scores.map(n=>Math.floor((n-10)/2))
  const size=r.small||r.sizes&&h.size==='Маленький'?'Маленький':'Средний'
  const adj=h.adjustments
  const dark=Math.max(0,(r.id==='elf'&&h.line===2?120:r.dark||0)+(adj.dark||0))
  const combatStyles=id==='fighter'?[...styles]:l>=2&&['ranger','paladin'].includes(id)?[...styles,id==='ranger'?'Воин-друид':'Благословенный воитель']:[]
  const style=combatStyles.includes(h.style)?h.style:combatStyles[0]
  const inv=inventory(h,c,b,r,mods,scores,style)
  inv.ac+=adj.ac||0
  const healthBonus=(r.id==='dwarf'?1:0)+(traits.includes('Крепкий')?2:0)
  const draconic=sub?.name==='Драконье чародейство'
  const hp=Math.max(1,Math.max(1,c.die+mods[2])+(l-1)*Math.max(1,c.die/2+1+mods[2])+l*(healthBonus+Number(draconic))+(adj.hp||0))
  h.damage=clamp(h.damage,0,hp)
  let speed=r.speed||(r.id==='elf'&&h.line===1?35:30)
  if(inv.slow) speed-=10
  if(id==='monk'&&inv.free) speed+=parseInt(row['Движение без доспехов'])||0
  if(id==='barbarian'&&l>=5&&!inv.heavy||id==='ranger'&&l>=6&&!inv.heavy) speed+=10
  if(traits.includes('Быстрый')) speed+=10
  speed=Math.max(0,speed+(adj.speed||0))
  const prof=proficiencies(h,c,b,r,sub,traits,row)
  for(const key of ['trained','expert','known','toolList','mastery']) if(adj[key])prof[key]=adj[key]
  const skillBonus=Object.fromEntries(skills.map(s=>[s,mods[skillStat[s]]+(prof.expert.includes(s)?2*pb:prof.trained.includes(s)?pb:id==='bard'&&l>=2?Math.floor(pb/2):0)]))
  const priest=['cleric','druid'].includes(id)
  if(priest&&h.order===1){
    for(const s of ['Тайная магия',id==='cleric'?'Религия':'Природа']) skillBonus[s]+=Math.max(1,mods[4])
  }
  const armor=priest&&!h.order?c.armor+(id==='cleric'?', Тяжёлые доспехи':', Средние доспехи'):c.armor
  const arms=priest&&!h.order?'Простое и Воинское оружие':c.arms
  const saves=abilities.map((_,i)=>mods[i]+(c.saves.includes(i)||id==='monk'&&l>=14||id==='rogue'&&l>=15&&i>=4?pb:0))
  for(const a of stats.advances) if(a.feat.name==='Устойчивый'&&a.changes.length) saves[a.changes[0].value]=mods[a.changes[0].value]+pb
  if(adj.saves) saves.forEach((_,i)=>saves[i]=mods[i]+(adj.saves.includes(i)?pb:0))
  const initiative=mods[1]+(traits.includes('Бдительный')?pb:0)+(sub?.name==='Сумрачный охотник'?mods[4]:0)+(adj.initiative||0)
  const features=[...c.features,...(sub?.features||[])].filter(x=>x[0]<=l).sort((a,b)=>a[0]-b[0])
  const special=classChoices(h,c,sub,row)
  const magicData=magic(h,c,r,sub,row,traits,mods,pb,style,special)
  const result={c,r,b,sub,row,pb,...stats,...inv,prof,armor,arms,special,skillBonus,saves,initiative,features,magic:magicData,combatStyles,style,hp,speed,size,dark,mods}
  result.resources=counters(h,result)
  return result
}

export function rest(h,d,long){
  if(long){h.spent={};h.damage=0;h.temp=0;return}
  for(const res of d.resources){
    if(res.reset==='short') h.spent[res.key]=0
    if(res.reset==='one') h.spent[res.key]=Math.max(0,res.max-res.left-1)
  }
}
