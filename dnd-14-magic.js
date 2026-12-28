import {spells14,spellRolls14} from './dnd-14-spells.js'
import {classes14} from './dnd-14-classes.js'
import {applySpell14,restorations14,restorationChoices14} from './dnd-14-effects.js'
import {chargeWard14} from './dnd-14-ward.js'
import {applyMeta14,silentOnly14,canSubtle14,castOutcome14,warCasterSpell14,warCasterMeta14,hasDamageDice14} from './dnd-14-metamagic.js'
import {changeHitPoints} from './rules.js'
import {canRetune14,retune14} from './dnd-14-stone.js'
import {grantTheft14} from './dnd-14-theft.js'
import {wildCast14} from './dnd-14-wild.js'
import {servantPlan14} from './dnd-14-servants.js'
import {conjurationCast14} from './dnd-14-conjuration.js'
import {illusionCast14} from './dnd-14-illusion.js'
import {enchantmentCast14} from './dnd-14-enchantment.js'
import {prepareControl14} from './dnd-14-control.js'
import {knewMinorIllusion14} from './dnd-14-tradition.js'

export const spellById14=new Map(spells14.map(s=>[s.id,s]))
export const focusName14=id=>id==='minor-alchemy'?'Малая алхимия':
  id==='draconic-presence'?'Драконье присутствие':spellById14.get(id)?.name
const canonical=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const byEnglish=new Map(spells14.map(s=>[canonical(s.en),s]))
const spellNamed=name=>byEnglish.get(canonical(name))
const forJob=id=>spells14.filter(s=>s.classes.includes(id))
const casterStat={wizard:3,cleric:4,druid:4,warlock:5,sorcerer:5,bard:5}
const jobLabel=id=>classes14.find(c=>c.id===id)?.name

// MPMM chapter 1. Unlocks use total hero level, independent of class spell slots.
const noMaterial={noMaterial:true,hint:'Расовое применение не требует материального компонента.'}
const invisibleHand={hint:'Созданная этой особенностью рука невидима.'}
const onSelf={selfOnly:true,noMaterial:true,hint:'Только на себя. '+noMaterial.hint}
const mpmmSpells={
  aarakocra:[[3,'gust-of-wind',noMaterial]],
  aasimar:[[1,'light']],
  githzerai:[[1,'mage-hand',invisibleHand],[3,'shield'],[5,'detect-thoughts',noMaterial]],
  githyanki:[[1,'mage-hand',invisibleHand],[3,'jump',noMaterial],[5,'misty-step']],
  'deep-gnome':[[3,'disguise-self'],[5,'nondetection',onSelf]],
  air:[[1,'shocking-grasp'],[3,'feather-fall'],[5,'levitate',noMaterial]],
  earth:[[1,'blade-ward',{hint:'Также можно наложить бонусным действием число раз, равное бонусу мастерства за долгий отдых.'}],
    [5,'pass-without-trace',noMaterial]],
  fire:[[1,'produce-flame'],[3,'burning-hands'],[5,'flame-blade',noMaterial]],
  water:[[1,'acid-splash'],[3,'create-or-destroy-water'],[5,'water-walk',noMaterial]],
  duergar:[[3,'enlarge-reduce',onSelf],[5,'invisibility',onSelf]],
  triton:[[1,'fog-cloud'],[3,'gust-of-wind'],[5,'water-walk']],
  firbolg:[[1,'detect-magic'],[1,'disguise-self',{hint:'Можно выглядеть на 3 фута выше или ниже своего роста.'}]],
  fairy:[[1,'druidcraft'],[3,'faerie-fire'],[5,'enlarge-reduce']],
  'yuan-ti':[[1,'poison-spray'],[1,'animal-friendship',{hint:'Только на змей.',atWill:'Только на змей',onlyInvocation:true}],
    [3,'suggestion']]
}
// Earlier printings may grant the same spells with different components,
// casting abilities or recovery rules. Keep their counters separate.
const psionics=spells=>spells.map(([min,id])=>[min,id,{noComponents:true,
  hint:(id==='mage-hand'?invisibleHand.hint+' ':'')+'Псионика гитов не требует компонентов.'}])
const racialSpells={
  ...mpmmSpells,
  'gith-githzerai':psionics(mpmmSpells.githzerai),
  'gith-githyanki':psionics(mpmmSpells.githyanki),
  'aasimar-vgm':mpmmSpells.aasimar,
  'yuan-ti-pureblood-vgm':mpmmSpells['yuan-ti'],
  'triton-vgm':[[1,'fog-cloud'],[3,'gust-of-wind'],[5,'wall-of-water']],
  'firbolg-vgm':[[1,'detect-magic',{reset:'short'}],
    [1,'disguise-self',{hint:'Можно казаться ниже своего роста на величину до 3 футов.',reset:'short'}]],
  'genasi-poa-air':[[1,'levitate',noMaterial]],
  'genasi-poa-earth':[[1,'pass-without-trace',noMaterial]],
  'genasi-poa-fire':[[1,'produce-flame'],[3,'burning-hands']],
  'genasi-poa-water':[[1,'shape-water'],[3,'create-or-destroy-water',{hint:'Расовое применение — 2-го уровня.',level:2}]],
  'fairy-wbw':mpmmSpells.fairy,
  hexblood:[[1,'disguise-self'],[1,'hex']]
}
function racialKey(r,line){
  if(r.id==='genasi')return (r.sub[line]||r.sub[0]).id
  if(r.id==='genasi-poa'||r.id==='gith')return r.id+'-'+(r.sub[line]||r.sub[0]).id
  return r.id
}
export function hasRacialMagic14(r,line,origin,level){
  const sub=r.sub[line]
  if(sub?.source)return !!sub.wizardCantrip||!!sub.innate?.some(([min])=>level>=min)
  if(r.id==='kobold')return !!origin.koboldMagic
  if(r.id==='astral-elf'||racialSpells[racialKey(r,line)]?.some(([min])=>level>=min))return true
  return r.id==='tiefling'||r.id==='elf'&&(line===0||line===2)||r.id==='gnome'&&line===0
}

// These invocations grant a specific way to cast a spell. They do not teach it
// as a normal warlock spell, even when it also appears on the warlock list.
const atWill={
  'Видения далёких миров':'arcane-eye','Восходящий шаг':'levitate','Доспех теней':'mage-armor',
  'Дьявольская энергия':'false-life','Звериная речь':'speak-with-animals','Маска многих лиц':'disguise-self',
  'Мастер бесчисленных обликов':'alter-self','Мистическое зрение':'detect-magic','Потусторонний прыжок':'jump',
  'Туманные видения':'silent-image','Цепи Карцери':'hold-monster','Шёпот могил':'speak-with-dead','Саван теней':'invisibility'
}
const freeOnce={'Дар глубин':'water-breathing','Побег обманщика':'freedom-of-movement','Бессмертный раб':'animate-dead'}
const pactOnce={
  'Воровство пяти судеб':'bane','Знак дурного предзнаменования':'bestow-curse','Приспешники хаоса':'conjure-elemental',
  'Скульптор плоти':'polymorph','Ужасающее слово':'confusion','Умопомрачение':'slow','Колдовской шёпот':'compulsion'
}
// PHB pp. 80–81. Only disciplines that actually gain an effect at a higher
// level offer extra ki. Ride the Wind is always limited to the monk.
const disciplines=new Map([
  ['Кулак четырёх громов',['thunderwave',2]],['Огненная змеиная пасть',['burning-hands',2]],
  ['Кулак могучего шторма',['gust-of-wind',2]],['Захват северного ветра',['hold-person',3]],
  ['Рокочущий удар',['shatter',3]],['Оседлать ветер',['fly',4,true]],
  ['Пламя феникса',['fireball',4]],['Туманная стойка',['gaseous-form',4,true]],
  ['Защита вечной горы',['stoneskin',5,true]],['Дыхание зимы',['cone-of-cold',6]],
  ['Река голодного пламени',['wall-of-fire',5]],['Волна катящейся земли',['wall-of-stone',6]]
])
const scalableKi=new Set(['thunderwave','burning-hands','hold-person','shatter','fireball','wall-of-fire'])

// Spell ownership is per source. A spell in two classes can use different
// ability scores and need preparation in just one of them.
export function magic14(h,d){
  const {slots,pact,casters,pb,mods,origin,r,feats}=d
  // Guild, college and dragonmark lists expand class choices without granting known spells.
  const lineage=r.sub[h.line]
  const addedSpells=new Set([...(d.b?.spells||[]),...(lineage?.spells||[])])
  const onClassList=s=>s.classes.length>0||addedSpells.has(s.id)
  const sources=[],groups=[],slotPools=[],resources=[]
  function pool(key,level,max,isPact=false){
    if(!max)return
    slotPools.push({key,level,name:(isPact?'Магия договора':'Ячейки')+' · '+level+' ур.',max,
      left:Math.max(0,max-(h.spent[key]||0)),reset:isPact?'short':'long',pact:isPact})
  }
  const created=d.counts.sorcerer>=2?h.createdSlots:[]
  for(let i=0;i<Math.max(slots.length,created.length);i++){
    const extra=created[i]||0
    pool('slot'+(i+1),i+1,(slots[i]||0)+extra)
    if(extra)slotPools.at(-1).created=extra
  }
  if(pact)pool('pact',pact.level,pact.count,true)
  function source(id,label,stat){
    const src={id,label,stat,attack:pb+mods[stat],dc:8+pb+mods[stat],spells:[],groups:[]}
    sources.push(src)
    return src
  }
  function grant(src,s,extra={}){
    if(!s)return
    const existing=src.spells.find(x=>x.spell===s)
    if(existing)return existing
    const row={spell:s,...extra}
    src.spells.push(row)
    if(row.daily)resources.push({key:row.daily,name:src.label+' · '+s.name,max:row.uses||1,reset:row.reset||'long'})
    return row
  }
  function group(src,key,label,max,pool,extra={},limit){
    if(!max)return []
    key=src.id+'_'+key
    const list=pool.filter(s=>!src.spells.some(x=>x.spell===s))
    const available=new Map(list.map(s=>[s.id,s]))
    const selected=[]
    for(const id of h.picks[key]||[]){
      const s=available.get(id)
      if(!s||selected.length>=max||selected.includes(s)||limit&&!limit(s,selected))continue
      selected.push(s)
    }
    const g={key,label,max,pool:list,selected,limit,src:src.label}
    src.groups.push(g)
    groups.push(g)
    if(!extra.book)for(const s of selected)grant(src,s,extra)
    return selected
  }
  for(const a of casters){
    const {id,maxLevel,restricted}=a,src=source(id,jobLabel(id),a.stat)
    const listId=restricted?'wizard':id
    const expanded=new Set((a.expanded||[]).map(spellNamed))
    const native=s=>s.classes.includes(listId)||s.classes.includes(a.extraList)||expanded.has(s)||addedSpells.has(s.id)||
      a.expandedList&&s.optionalClasses.includes(id)||a.dunamancy&&s.source==='EGW'
    const own=spells14.filter(s=>native(s)&&s.level<=maxLevel)
    for(const en of a.granted){
      const spell=spellNamed(en)
      if(a.phases&&spell.level===1){
        const phase=Object.keys(a.phases).find(key=>a.phases[key][0]===en)
        const separate=d.counts.sorcerer>=6
        if(separate||phase===d.selected.lunarPhase){
          grant(src,spell,{fixed:true,allowSlots:true,phase,daily:separate?'lunar-'+spell.id:'lunarSpell'})
          continue
        }
      }
      const daily=(id==='warlock'&&en==="Evard's Black Tentacles")||(id==='ranger'&&en==='Summon Fey')
      const free=id==='druid'&&en==='Guiding Bolt'?pb:daily?1:0
      grant(src,spell,{fixed:true,ritual:a.ritual,...free&&{daily:'grant-'+spell.id,uses:free,allowSlots:true}})
    }
    // Pact of the Chain teaches the spell and also allows ritual casting.
    // Rituals copied via Book of Ancient Secrets remain ritual-only below.
    for(const en of a.ritualGrants)grant(src,spellNamed(en),{fixed:true,ritual:true})
    if(id==='druid'&&d.jobs.some(j=>j.sub?.id==='moon'&&j.levels>=14))
      grant(src,spellById14.get('alter-self'),{fixed:true,atWill:'Тысяча лиц',onlyInvocation:true,
        hint:'Тысяча лиц · без ячейки вне Дикого облика.'})
    const secrets=!!a.secrets
    const schools=restricted?.split(' и ')
    // A cantrip chosen through Magical Secrets occupies one of the secrets
    // and one known-spell pick, even if the cantrip is also on the bard list.
    const isOther=s=>restricted?!schools.includes(s.school):!s.level||!native(s)
    const limit=(s,chosen)=>!isOther(s)||chosen.filter(isOther).length<(restricted?a.unrestricted:a.secrets)
    const cantrips=own.filter(s=>!s.level&&!(id==='rogue'&&s.en==='Mage Hand'))
    group(src,'cantrips','Заговоры',a.cantrips,cantrips)
    if(a.reaper)group(src,'reaper','Жнец · заговор Некромантии',1,
      spells14.filter(s=>!s.level&&s.school==='Некромантия'&&onClassList(s)))
    if(a.bonusCantrips)group(src,'bonus','Дополнительные заговоры',a.bonusCantrips,
      spells14.filter(s=>!s.level&&(a.bonusList==='all'?onClassList(s):s.classes.includes(a.bonusList))))
    if(a.arcanaMastery)for(const level of [6,7,8,9])
      group(src,'arcana'+level,'Мастерство магии · '+level+' ур.',1,
        spells14.filter(s=>s.level===level&&s.classes.includes('wizard')),{ritual:true})
    let available=own.filter(s=>s.level)
    const mastery=[]
    const school=id==='wizard'&&d.jobs.find(j=>j.id===id)?.sub?.id
    const freeBookSpell=school==='necromancy'&&d.counts.wizard>=6?spellById14.get('animate-dead'):
      school==='transmutation'&&d.counts.wizard>=10?spellById14.get('polymorph'):null
    if(a.book){
      const learned=group(src,'book','Книга заклинаний',a.book,available,{book:true})
      const copied=group(src,'copied','Переписаны в книгу',available.length,available.filter(s=>!learned.includes(s)),{book:true})
      src.groups.at(-1).optional=true
      available=[...learned,...copied]
      // These features add a missing entry to the spellbook, not to the
      // prepared list. A copy already learned does not earn a replacement.
      if(freeBookSpell&&!available.includes(freeBookSpell))available.push(freeBookSpell)
      if(d.counts.wizard>=18)for(const level of [1,2])
        mastery.push(...group(src,'mastery'+level,'Мастерство · '+level+' ур.',1,available.filter(s=>s.level===level),{book:true}))
      if(d.counts.wizard>=20){
        const third=available.filter(s=>s.level===3)
        for(const n of [1,2])group(src,'signature'+n,'Фирменное заклинание '+n+' · 3 ур.',1,third,
          {fixed:true,ritual:true,signature:'signature'+n,hint:'Фирменное заклинание '+n+' · без ячейки раз за короткий или долгий отдых.'})
        // Filling the second choice first must not let the first displace it.
        const [first,second]=src.groups.slice(-2)
        first.pool=first.pool.filter(s=>!second.selected.includes(s))
      }
    }
    if(a.known){
      const pool=secrets?spells14.filter(s=>s.level<=maxLevel&&onClassList(s)):available
      group(src,'known','Известные',a.known,pool,{ritual:a.ritual},restricted||secrets?limit:null)
    }
    group(src,'prepared','Подготовленные',a.prepared,available,{ritual:a.ritual})
    if(freeBookSpell?.id==='polymorph'){
      const row=grant(src,freeBookSpell,{fixed:true,shapeOnly:true})
      row.shapechange=true
      row.hint='Изменение формы · без ячейки только на себя, зверь с ПО до 1. Для обычного применения подготовьте заклинание.'
    }
    for(const row of src.spells)if(mastery.includes(row.spell)){
      row.mastery=true
      row.hint='Мастерство заклинателя · без ячейки на базовом уровне.'
    }
    if(a.book)for(const s of available.filter(s=>s.ritual))grant(src,s,{ritual:true,onlyRitual:true})
    for(const level of a.arcanum)group(src,'arcanum'+level,'Таинственный арканум · '+level+' ур.',1,
      spells14.filter(s=>s.level===level&&(native(s)||a.genie&&s.id==='wish')),{daily:'arcanum'+level})
    src.hint=restricted?restricted+' · без ограничения школы до '+a.unrestricted:
      secrets?'Тайны магии · до '+a.secrets+' заклинаний других классов или дополнительных заговоров в известных.':''
    if(freeBookSpell)src.hint='Школа добавляет в книгу «'+freeBookSpell.name+'», если заклинания ещё нет.'
    if(a.dunamancy)src.hint+=(src.hint?' ':'')+'Для изучения доступна дюнамантия. Введите «дюнамантия» в поиске заговоров или книги.'
    if(a.phases)src.hint='Фаза луны · '+d.selected.lunarPhase+'. Все изученные лунные заклинания доступны в любой фазе. Без ячейки можно применить «'+spellNamed(a.phases[d.selected.lunarPhase][0]).name+'».'
    if(expanded.size)src.hint='Покровитель расширяет список для изучения · '+[...expanded].map(s=>s.name).join(', ')+'. Эти заклинания входят в лимит известных.'
    if(id==='artificer')src.hint='Для магии изобретателя держите в руке освоенные воровские или ремесленные инструменты. Со 2-го уровня подойдёт и предмет с вашей инфузией.'
    if(id==='wizard'&&d.counts.wizard>=18){
      src.hint+=(src.hint?' ':'')+'Для мастерства выберите из книги по заклинанию 1-го и 2-го уровня. Чтобы применять их без ячеек, подготовьте их. Смена выбора занимает 8 часов.'
      if(d.counts.wizard>=20)src.hint+=' Два фирменных заклинания 3-го уровня всегда подготовлены сверх лимита.'
    }
    if(id==='warlock'){
      const invocations=d.choices.filter(c=>c.key.startsWith('invocation')&&c.value)
      if(invocations.some(c=>c.value==='Книга древних секретов')){
        src.hint='Выберите два ритуала 1-го уровня любых классов. С гримуаром можно применять записанные ритуалы и известные ритуалы колдуна. Переписывание стоит 50 зм и занимает 2 часа за уровень заклинания.'
        for(const row of src.spells)if(row.spell.ritual)row.ritual=true
        const rituals=spells14.filter(s=>s.ritual&&onClassList(s)&&s.level<=Math.ceil(d.counts.warlock/2))
        const ritualOnly={ritual:true,onlyRitual:true}
        group(src,'ritual','Гримуар · ритуалы 1-го уровня',2,rituals.filter(s=>s.level===1),ritualOnly)
        group(src,'copied','Переписаны в гримуар',rituals.length,rituals,ritualOnly)
        src.groups.at(-1).optional=true
      }
      for(const {value,brief} of invocations){
        const spell=spellById14.get(atWill[value]||pactOnce[value]||freeOnce[value])
        if(!spell)continue
        const row=grant(src,spell,{fixed:true,onlyInvocation:true})
        row.hint=value+' · '+brief
        if(freeOnce[value]){
          row.daily='invoke-'+spell.id
          row.selfOnly=spell.id==='freedom-of-movement'
          resources.push({key:row.daily,name:value+' · '+spell.name,max:1,reset:'long'})
        }else if(pactOnce[value]){
          row.invoke='invoke-'+spell.id
          resources.push({key:row.invoke,name:value+' · '+spell.name,max:1,reset:'long'})
        }else{
          row.atWill=value
          row.selfOnly=['mage-armor','false-life','levitate','jump','invisibility'].includes(spell.id)
        }
      }
    }
  }
  for(const {id,sub,levels} of d.jobs){
    if(sub?.id==='giant'){
      const src=source(id,sub.name,4)
      group(src,'giant','Сила великана · заговор',1,['druidcraft','thaumaturgy'].map(key=>spellById14.get(key)))
    }
    if(sub?.id==='arcane-archer'){
      const src=source(id,sub.name,3)
      group(src,'archer','Заговор лучника',1,['prestidigitation','druidcraft'].map(key=>spellById14.get(key)))
    }
    if(sub?.id==='totem'){
      const src=source(id,jobLabel(id),4)
      const rituals=['beast-sense','speak-with-animals']
      if(levels>=10)rituals.push('commune-with-nature')
      for(const name of rituals)grant(src,spellById14.get(name),{fixed:true,ritual:true,onlyRitual:true})
      src.hint='Путь тотемного воина · только ритуалы вне ярости.'
    }
    if(id!=='monk')continue
    const kiSpells=[]
    if(sub?.id==='shadow')for(const name of ['darkness','darkvision','pass-without-trace','silence'])kiSpells.push([name,2])
    if(sub?.id==='elements')for(const {key,value} of d.choices){
      if(key.startsWith('discipline')&&disciplines.has(value))kiSpells.push(disciplines.get(value))
    }
    if(levels>=18)kiSpells.push(['astral-projection',8,true])
    if(!kiSpells.length)continue
    const src=source(id,jobLabel(id),4)
    if(sub?.id==='shadow')grant(src,spellById14.get('minor-illusion'),{fixed:true})
    for(const [name,ki,selfOnly=false] of kiSpells)grant(src,spellById14.get(name),{
      fixed:true,ki,selfOnly,hint:'За ци без материальных компонентов.'+(selfOnly?' Только на себя.':'')
    })
  }
  if(hasRacialMagic14(r,h.line,origin,h.level)){
    const drow=r.id==='elf'&&h.line===2,tiefling=r.id==='tiefling',forest=r.id==='gnome'
    const src=source('race',lineage?.source?lineage.name:r.name,origin.spellStat??(drow||tiefling?5:3))
    const key=lineage?.source?r.id+'-'+lineage.id:racialKey(r,h.line)
    const innate=lineage?.innate||racialSpells[key]
    if(r.id==='kobold')group(src,'kobold','Драконье чародейство',1,forJob('sorcerer').filter(s=>!s.level))
    else if(r.id==='astral-elf')group(src,'astral','Астральное пламя',1,
      ['dancing-lights','light','sacred-flame'].map(id=>spellById14.get(id)))
    else if(innate){
      const allowSlots=r.source==='MPMM'||r.id==='fairy-wbw'||r.id==='hexblood'
      for(const [min,id,extra] of innate){
        if(h.level<min)continue
        const spell=spellById14.get(id)
        const daily=spell.level&&!extra?.atWill
        grant(src,spell,{fixed:true,...extra,...daily&&{daily:'race-'+key+'-'+id,allowSlots}})
      }
    }else if(r.id==='elf'&&!h.line||lineage?.wizardCantrip)group(src,'cantrip','Заговор волшебника',1,forJob('wizard').filter(s=>!s.level))
    else{
      grant(src,spellNamed(drow?'Dancing Lights':tiefling?'Thaumaturgy':'Minor Illusion'),{fixed:true})
      if(!forest&&h.level>=3)grant(src,spellNamed(drow?'Faerie Fire':'Hellish Rebuke'),{daily:'race3',level:drow?1:2})
      if(!forest&&h.level>=5)grant(src,spellNamed('Darkness'),{daily:'race5'})
    }
  }
  for(const {id,name} of feats){
    if(id==='eldritch-adept'&&!d.counts.warlock){
      const value=d.selected.invocationAdept,spell=spellById14.get(atWill[value])
      if(spell)grant(source(id,name,5),spell,{fixed:true,atWill:value,onlyInvocation:true,selfOnly:['mage-armor','false-life'].includes(spell.id)})
    }
    if(id==='artificer-initiate'){
      const src=source(id,name,3),pool=forJob('artificer')
      group(src,'cantrip','Заговор изобретателя',1,pool.filter(s=>!s.level))
      group(src,'first','Заклинание изобретателя',1,pool.filter(s=>s.level===1),{daily:id,allowSlots:true})
    }
    if(id==='telekinetic'||id==='telepathic'){
      const src=source(id,name,origin.featStats[id])
      if(id==='telekinetic')grant(src,spellById14.get('mage-hand'),{fixed:true,hint:'Без слов и жестов, руку можно сделать невидимой.'})
      else grant(src,spellById14.get('detect-thoughts'),{fixed:true,daily:id,allowSlots:true})
    }
    if(id==='shadow-touched'||id==='fey-touched'){
      const src=source(id,name,origin.featStats[id]),shadow=id==='shadow-touched'
      const schools=shadow?['Иллюзия','Некромантия']:['Очарование','Прорицание']
      grant(src,spellById14.get(shadow?'invisibility':'misty-step'),{fixed:true,daily:id,allowSlots:true})
      group(src,'first',schools.join(' или ')+' · 1 ур.',1,spells14.filter(s=>s.level===1&&onClassList(s)&&schools.includes(s.school)),
        {daily:id+'-first',allowSlots:true})
    }
    if(id==='drow-high-magic'){
      const src=source(id,name,5)
      grant(src,spellById14.get('detect-magic'),{fixed:true,atWill:name,onlyInvocation:true})
      for(const key of ['levitate','dispel-magic'])grant(src,spellById14.get(key),{daily:'drow-'+key})
    }
    if(id==='wood-elf-magic'){
      const src=source(id,name,4)
      group(src,'cantrip','Заговор друида',1,forJob('druid').filter(s=>!s.level))
      for(const key of ['longstrider','pass-without-trace'])grant(src,spellById14.get(key),{daily:'wood-'+key})
    }
    if(id==='fey-teleportation')grant(source(id,name,3),spellById14.get('misty-step'),{daily:id,reset:'short'})
  }
  for(const id of ['magic-initiate','ritual-caster','spell-sniper']){
    const feat=feats.find(f=>f.id===id)
    if(!feat)continue
    const option=origin.groups.find(g=>g.key==='feat.'+id+'.class')
    const job=classes14.find(c=>c.name===(option?.value||h.choices['feat.'+id+'.class']))?.id||'wizard'
    const src=source(id,feat.name,casterStat[job])
    if(id==='ritual-caster'){
      const pool=forJob(job).filter(s=>s.ritual&&s.level<=Math.ceil(h.level/2))
      group(src,'ritual','Ритуальная книга · изначально два 1-го уровня',pool.length,pool,{ritual:true,onlyRitual:true})
      if(src.groups.length)src.groups[0].optional=true
    }else if(id==='magic-initiate'){
      group(src,'cantrips','Заговоры',2,forJob(job).filter(s=>!s.level))
      group(src,'daily','Заклинание 1-го уровня',1,forJob(job).filter(s=>s.level===1),{daily:'initiate'})
    }else{
      group(src,'cantrip','Атакующий заговор',1,forJob(job).filter(s=>!s.level&&s.attack))
    }
  }
  if(knewMinorIllusion14(h,d,sources)){
    const wizard=sources.find(s=>s.id==='wizard')
    group(wizard,'illusion','Вместо уже известной «Малой иллюзии»',1,forJob('wizard').filter(s=>!s.level))
    wizard.spells=wizard.spells.filter(r=>r.spell.id!=='minor-illusion')
  }
  grantTheft14(h,d,sources)
  for(const src of sources)src.spells.sort((a,b)=>a.spell.level-b.spell.level||a.spell.name.localeCompare(b.spell.name,'ru'))
  const focusedConjuration=spellById14.get(h.focus?.id)?.school==='Вызов'&&
    d.jobs.some(j=>j.sub?.id==='conjuration'&&j.levels>=10)
  return {sources,groups,slotPools,resources,focusedConjuration}
}

export function changeSpell14(h,g,id){
  const s=g?.pool.find(s=>s.id===id)
  if(!s)return 'Заклинание недоступно'
  const ids=g.selected.map(x=>x.id)
  if(ids.includes(id)){
    h.picks[g.key]=ids.filter(x=>x!==id)
    return
  }
  if(ids.length>=g.max)return 'Сначала освободите место в списке'
  if(g.limit&&!g.limit(s,g.selected))return 'Достигнут предел заклинаний вне списка или школы'
  h.picks[g.key]=[...ids,id]
}

export function rollsFor14(d,src,spell,level=spell.level){
  const rolls=spellRolls14(spell,level,d.level,d.mods[src.stat])
  // The target may oppose a deeper probe with Intelligence, even if the
  // caster normally uses Charisma. Let the ordinary ability-check path roll.
  if(spell.id==='detect-thoughts')
    rolls.push({label:'Встречная проверка Интеллекта',count:1,sides:20,bonus:d.checks[3],checkStat:3})
  if(spell.id==='alter-self'){
    rolls[0].bonus+=d.mods[0]
    rolls[0].label='Природное оружие · Сила'
  }
  // Counterspell and Dispel Magic have no check at 9th level. A spell's
  // casting ability follows its source even when another class grants a bonus.
  if(rolls.length&&['counterspell','dispel-magic','telekinesis'].includes(spell.id)){
    const abjuration=spell.school==='Ограждение'&&d.jobs.some(j=>j.sub?.id==='abjuration'&&j.levels>=10)
    if(abjuration||d.counts.bard>=2){
      rolls[0].bonus+=abjuration?d.pb:Math.floor(d.pb/2)
      rolls[0].label+=abjuration?' · Улучшенное ограждение':' · Мастер на все руки'
    }
  }
  // Arcana's wizard cantrips are cleric spells. Exclude utility dice and other sources.
  if(src.id==='cleric'&&!spell.level&&hasDamageDice14(spell,0,d.level,0)&&
      d.jobs.some(j=>j.id==='cleric'&&j.features.some(([,name])=>name==='Могущественное колдовство'))){
    rolls[0].bonus+=d.mods[4]
    rolls[0].label+=' · Могущественное колдовство'
  }
  const healer=d.jobs.find(j=>j.sub?.id==='life')
  // Numerical results without dice are displayed as information. They do
  // not directly change the hero's HP, equipment or another creature's sheet.
  const fixed=(label,bonus)=>rolls.push({label,count:0,bonus})
  switch(spell.id){
    case 'aid':fixed('К текущим и максимальным хитам каждой цели',5*(level-1));break
    case 'armor-of-agathys':
      fixed('Временные хиты и ответный урон холодом'+(d.origin.elements.includes('Холод')?' · урон игнорирует сопротивление':''),5*level)
      break
    case 'goodberry':fixed('Лечение одной ягодой'+(healer?' · Поборник жизни':''),1+(healer?level+2:0));break
    case 'guardian-of-faith':fixed('Излучение · при успехе вдвое меньше',20);fixed('Предел суммарного урона',60);break
    case 'heroism':fixed('Временные хиты в начале хода',Math.max(0,d.mods[src.stat]));break
    case 'magic-weapon':fixed('Бонус к атаке и урону оружия',Math.min(3,Math.floor(level/2)));break
    case 'elemental-weapon':fixed('Бонус к атаке оружием',rolls[0].count);break
    case 'meld-into-stone':fixed('Полное разрушение или превращение камня',50);break
  }
  if(healer&&level>0&&['cure-wounds','healing-word','mass-cure-wounds','mass-healing-word','prayer-of-healing','aura-of-vitality','regenerate'].includes(spell.id)){
    const r=rolls[0]
    r.bonus+=2+level
    r.label+=' · Поборник жизни'
    if(healer.levels>=17){
      r.bonus+=r.count*r.sides
      r.count=0
      r.label+=' · Высшее исцеление'
    }
  }
  if(spell.id==='eldritch-blast'&&d.choices.some(c=>c.value==='Мучительный взрыв'))rolls[0].bonus+=d.mods[5]
  return rolls
}

// A self-only racial grant stays self-only when paid for with slots.
// An invocation may share a row with an independently learned spell.
const selfOnlyMethod=(row,method)=>row.selfOnly&&(method.key==='free'||method.ki||method.key===row.daily||row.allowSlots)

export function methods14(d,row,warCaster=false){
  if(warCaster){
    if(d.conditions.has('blinded')&&!d.shape?.blind)return []
    if(!d.classic||!d.canCast||!d.feats.some(f=>f.id==='war-caster')||!warCasterSpell14(row.spell))return []
    return methods14(d,row).filter(m=>m.key!=='ritual'&&m.key!=='shapechange'&&!selfOnlyMethod(row,m))
  }
  const s=row.spell
  if(silentOnly14(d,row)&&!canSubtle14(d))return []
  if(d.shape){
    // Beast Spells only covers spells granted by the druid class. Archdruid
    // can omit ordinary materials, never priced or consumed components.
    if(!(d.counts.druid>=18)||row.atWill||!d.magic.sources.some(src=>src.id==='druid'&&src.spells.includes(row)))return []
    if(s.components.includes('М')&&(d.counts.druid<20||s.components.includes('М (')))return []
  }
  if(!s.level)return [{key:'free',name:'Заговор',level:0}]
  if(row.ki){
    const left=d.resources.find(r=>r.key==='ki')?.left||0
    const cap=scalableKi.has(s.id)&&d.counts.monk>=5?Math.floor((d.counts.monk+7)/4):row.ki
    const list=[]
    for(let ki=row.ki;ki<=Math.min(left,cap);ki++){
      const level=s.level+ki-row.ki
      list.push({key:'ki'+ki,name:ki+' ци · '+level+' ур.',level,ki,costs:[]})
    }
    return list
  }
  const list=[]
  if(row.daily){
    const r=d.resources.find(r=>r.key===row.daily)
    if(r?.left&&(!row.phase||row.phase===d.selected.lunarPhase))
      list.push({key:r.key,name:r.reset==='short'?'Раз за короткий отдых':row.allowSlots?'Без ячейки · '+r.left+' / '+r.max:'Раз в день',level:row.level||s.level})
    if(!row.allowSlots)return list
  }
  if(row.mastery||row.atWill&&!(s.id==='mage-armor'&&d.worn))
    list.push({key:'free',name:(row.atWill||'Мастерство')+' · без ячейки',level:s.level})
  if(row.signature&&d.resources.some(r=>r.key===row.signature&&r.left))
    list.push({key:row.signature,name:'Фирменное · без ячейки',level:s.level})
  if(row.shapechange&&d.resources.some(r=>r.key==='shapechange'&&r.left))
    list.push({key:'shapechange',name:'Изменение формы · на себя, ПО до 1',level:s.level})
  if(row.invoke&&d.resources.some(r=>r.key===row.invoke&&r.left)){
    const pact=d.magic.slotPools.find(p=>p.pact&&p.left&&p.level>=s.level)
    if(pact)list.push({...pact,key:row.invoke,name:'Воззвание · '+pact.name,costs:[row.invoke,pact.key]})
  }
  if(!row.onlyRitual&&!row.onlyInvocation&&!row.shapeOnly)list.push(...d.magic.slotPools.filter(p=>p.left&&p.level>=s.level))
  if(row.ritual&&s.ritual)list.push({key:'ritual',name:'Ритуал · +10 минут',level:s.level})
  return list
}

// Expert Divination works with an expended slot, including Pact Magic, but
// not a ritual, a daily grant, or an at-will use of a spell of the same level.
function divinationSlots(d,row,methods){
  if(row.spell.school!=='Прорицание'||!d.jobs.some(j=>j.sub?.id==='divination'&&j.levels>=6))return []
  const pools=d.magic.slotPools
  const spent=methods.filter(m=>pools.some(p=>(m.costs||[m.key]).includes(p.key)))
  return pools.filter(p=>p.left<p.max&&p.level<=5&&spent.some(m=>m.level>p.level))
}

export function divinationMenu14(d,row,methods){
  const pools=divinationSlots(d,row,methods)
  if(!pools.length)return ''
  return '<label class="field">Экспертное прорицание<span class="select"><select name="recoverSlot14">'+
    '<option value="">Без восстановления</option>'+pools.map(p=>
      '<option value="'+p.key+'">'+p.name+' · '+p.left+'/'+p.max+'</option>').join('')+
    '</select></span></label><small>Потратьте ячейку более высокого уровня, чтобы вернуть выбранную. Ритуалы и бесплатные применения не подходят.</small>'
}

export function cast14(h,d,sourceId,id,key,options={}){
  if(!d.canCast)return false
  const row=d.magic.sources.find(s=>s.id===sourceId)?.spells.find(r=>r.spell.id===id)
  if(row?.stolen&&h.theft?.id!==id)return false
  const method=row&&methods14(d,row,options.warCaster).find(m=>m.key===key)
  if(!method)return false
  if(options.warCaster){
    if(h.system!=='dnd5e14'||!Object.values(h.advances).some(a=>a.feat==='war-caster')||h.rage||h.damage>=d.hp)return false
    if(options.self||options.allies||options.protectedCount>1||!warCasterMeta14(options.meta))return false
    options={...options,self:false}
  }
  if(silentOnly14(d,row)&&options.meta!=='subtle')return false
  if(options.stone&&!canRetune14(h,d,row.spell,options.stone))return false
  if(selfOnlyMethod(row,method)&&(options.self===false||options.allies))return false
  if(row.fixedChoice){
    if(options.choice&&options.choice!==row.fixedChoice)return false
    options={...options,choice:row.fixedChoice}
  }
  if(key==='shapechange'&&(options.self===false||options.meta==='twinned'))return false
  if(id==='invisibility'&&options.allies&&options.self!==false&&method.level<3&&options.meta!=='twinned')return false
  if(id==='mage-armor'&&d.worn&&options.self!==false)return false
  const restore=restorations14.has(id)&&options.choice
  if(restore&&(options.self===false||!restorationChoices14(h,id).includes(restore)))return false
  const costs=method.costs||(key==='free'||key==='ritual'?[]:[key])
  const recover=options.recoverSlot
  if(recover&&!divinationSlots(d,row,[method]).some(p=>p.key===recover&&h.spent[p.key]>0&&h.spent[p.key]<=p.max))return false
  // Validate both the invocation and its pact slot before spending either.
  if(costs.some(k=>!d.resources.some(r=>r.key===k&&(h.spent[k]||0)<r.max)))return false
  if(method.ki&&(h.spent.ki||0)+method.ki>d.counts.monk)return false
  const servants=options.servants===undefined?null:servantPlan14(h,d,id,method.level,options.servants)
  if(servants?.error)return false
  if(!applyMeta14(h,d,sourceId,row,method,options.meta,options.choice,options))return false
  for(const k of costs)h.spent[k]=(h.spent[k]||0)+1
  if(method.ki)h.spent.ki=(h.spent.ki||0)+method.ki
  if(recover)h.spent[recover]--
  if(h.spent.transport&&method.level>=1&&row.spell.school==='Вызов'&&d.resources.some(r=>r.key==='transport'))
    h.spent.transport=0
  applySpell14(h,row.noConcentration?{...row.spell,concentration:false}:row.spell,method.level,options,d.jobs.some(j=>j.sub?.id==='life'))
  wildCast14(h,d,sourceId,row.spell)
  conjurationCast14(h,d,sourceId,row.spell,method.level,options)
  illusionCast14(h,d,sourceId,row.spell,method.level,options)
  enchantmentCast14(h,d,sourceId,row.spell,method.level,options)
  chargeWard14(h,d,row.spell,method.level,options.createWard)
  if(options.stone)retune14(h,options.stone)
  // Resolve the cost after the spell takes effect, so damage can force a
  // concentration save for the spell that was just cast.
  const cast=castOutcome14(h,sourceId,row.spell,method.level)
  prepareControl14(h,d,cast,key==='shapechange'||selfOnlyMethod(row,method))
  if(restore){
    if(restore==='exhaustion')h.exhaustion--
    else h.conditions=h.conditions.filter(key=>key!==restore)
    cast.restored=restore
  }
  if(servants?.list){
    h.servants=servants.list
    cast.servants=servants.label
  }
  if(cast.backlash){
    const before=h.spent.endurance
    const warded=h.ongoing.some(e=>e.id==='death-ward')
    changeHitPoints(h,d,-cast.backlash,false,'Некротический','overchannel',options.lastHit)
    if(warded&&!h.ongoing.some(e=>e.id==='death-ward'))cast.deathWard=true
    cast.endured=before!==h.spent.endurance
  }
  return true
}
