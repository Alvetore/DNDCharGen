import {is14,incapacitated} from './dnd-14.js'
import {preserveLife14} from './dnd-14-healing.js'
import {days} from './dnd-14-class-effects.js'
import {companionControls14,handleCompanion14} from './dnd-14-shape-views.js'
import {button,info,esc} from './views.js'
import {formula} from './dnd-dice.js'
import {changeHitPoints,d20Test,isDead,sign} from './rules.js'
import {abilities,skills,skillStat,skillLabel} from './dnd-skills.js'
import {races14} from './dnd-14-origins.js'

const job=(d,id)=>d.jobs.find(j=>j.id===id)
const sub=(d,id)=>job(d,id)?.sub?.id
const resource=(d,key)=>d.resources.find(r=>r.key===key)
const available=(h,r,cost=1)=>!!r&&r.left>=cost&&r.max-r.left===(h.spent[r.key]||0)
const pay=(h,r,cost=1)=>{h.spent[r.key]=r.max-r.left+cost}
const control=(key,label,disabled=false)=>button('divine14',label,'','small',key,disabled?'disabled':'')
const active=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)
const canStand=(h,d,key='sentinel')=>(key==='sentinel'?sub(d,'paladin')==='ancients':key==='endurance'&&d.origin.halfOrcTraits)&&
  h.damage===d.hp&&!isDead(h,d)&&!h.deathSuccesses&&!h.deathFails&&available(h,resource(d,key))

// Each cleric domain has one Channel option at level 2. Knowledge, Trickery
// and War add a second one at 6. Every oath offers two at paladin level 3.
function channels(d){
  const list=[]
  for(const id of ['cleric','paladin']){
    const j=job(d,id),tag=j?.sub?.id
    if(!tag)continue
    const priest=id==='cleric'
    const levels=priest?['knowledge','trickery','war'].includes(tag)?[2,6]:[2]:[3]
    const dc=8+d.pb+d.mods[priest?4:5]
    const channelNames={conquest:['Покоряющее присутствие','Направленный удар'],redemption:['Посол мира','Возмездие жестокости'],
      glory:['Несравненный спортсмен','Впечатляющий удар'],watchers:['Воля смотрителей','Изгнание экстрапланара'],
      crown:['Вызов чемпиона','Повернуть вспять'],oathbreaker:['Божественный канал · Контроль нежити','Божественный канал · Жуткий вид']}[tag]
    const rows=j.sub.features.filter(([n,name])=>levels.includes(n)&&j.levels>=n&&(!channelNames||channelNames.includes(name)))
    for(const [i,[,name,text]] of rows.entries()){
      const save=({light:'Телосложение',nature:'Мудрость',knowledge:i?'Мудрость':'',
        devotion:i?'Мудрость':'',ancients:i?'Мудрость':'Сила или Ловкость',vengeance:i?'':'Мудрость',
        conquest:i?'':'Мудрость',redemption:i?'Мудрость':'',watchers:i?'Мудрость':'',order:'Мудрость',
        arcana:'Мудрость',crown:i?'':'Мудрость',oathbreaker:'Мудрость'})[tag]
      const hint=save?save+' · Сл '+dc:tag==='devotion'&&!i?'Бонус к атаке '+sign(Math.max(1,d.mods[5])):
        tag==='life'?'Лечение до '+5*j.levels+' хитов':''
      list.push({key:tag+i,name,text,hint})
    }
  }
  return list
}

const strikeTypes={life:'излучение',nature:'огонь, холод или электричество',tempest:'звук',trickery:'яд',war:'как у оружия',death:'некротическая энергия'}
function onHit(d,i,crit){
  const a=d.attacks[i]
  if(!a||a.blocked||!a.item?.weapon&&!a.natural||!a.damage||a.damage==='—')return []
  const tag=sub(d,'cleric'),level=d.counts.cleric
  const rows=[]
  if(level>=8&&strikeTypes[tag])rows.push({key:'strike',name:'Божественный удар',type:tag==='war'?a.type:strikeTypes[tag],
    count:(level>=14?2:1)*(crit?2:1),note:'Раз в свой ход при попадании оружием.'})
  if(sub(d,'ranger')==='hunter'&&d.selected.prey==='Убийца колоссов')
    rows.push({key:'colossus',name:'Убийца колоссов',type:a.type,count:crit?2:1,note:'Раз за ход по цели, уже потерявшей хиты.'})
  return rows
}

export function divineStrike14(h,d,i,critical){
  if(!active(h,d)||i==='spell')return ''
  return onHit(d,i,critical).map(r=>control(r.key+':'+i+':'+Number(!!critical),r.name+' · '+r.count+'к8')+
    '<small>'+r.note+'</small>').join('')
}

// Keep situational modifiers local to one check. Even in a favored terrain,
// a check may be unrelated to it, and two sources of expertise never stack.
function rangerChecks(d){
  const selected=key=>d.choices.filter(c=>c.key.startsWith(key)&&/^\d+$/.test(c.key.slice(key.length))&&c.value).map(c=>c.value)
  const terrains=selected('terrain'),enemies=selected('enemy')
  const rows=[]
  function add(name,note,eligible,mode,value){
    const list=skills.filter(eligible)
    if(list.length)rows.push({name,note,list,mode,value})
  }
  const trained=k=>[3,4].includes(skillStat[k])&&d.prof.trained.includes(k)&&!d.prof.expert.includes(k)
  const tracking=k=>k==='Выживание'||skillStat[k]===3
  if(terrains.length)add('Исследователь природы',terrains.join(', ')+' · удвоение владения для проверки, связанной с местностью.',trained,'flat',d.pb)
  if(enemies.length)add('Избранный враг',enemies.join(', ')+' · преимущество при выслеживании или попытке вспомнить сведения.',tracking,'adv')
  if(enemies.length&&terrains.length)add('Враг в избранной местности','Если к одной проверке применимы оба умения, удвойте владение и получите преимущество.',k=>trained(k)&&tracking(k),'both',d.pb)
  if(d.counts.ranger>=10)add('Маскировка на виду','После минуты подготовки у подходящей поверхности, до движения, действия или реакции.',k=>k==='Скрытность','flat',10)
  return rows
}

function explore(d,key,ready,tools){
  const title='Проверки следопыта'
  const rows=rangerChecks(d)
  if(key==='explore')return tools.show(title,'<div class="stack">'+rows.map((r,i)=>
    `<strong>${r.name}</strong><small>${esc(r.note)}</small><div class="row wrapRow">${r.list.map((k,j)=>
      control('explore:'+i+':'+j,skillLabel(k)+' '+sign(d.skillBonus[k]+(r.value||0))+(r.mode==='flat'?'':' · преимущество'))).join('')}</div>`
  ).join('')+'</div>')
  const parts=/^explore:(\d):(\d{1,2})$/.exec(key)
  const r=parts&&rows[parts[1]],skill=r&&r.list[parts[2]]
  if(!skill)return
  const stats={...d,bonuses:[...d.bonuses],skillBonus:{...d.skillBonus}}
  if(r.value)stats.skillBonus[skill]+=r.value
  if(r.mode!=='flat')stats.bonuses.push({kind:'custom',name:'Избранный враг',scope:'skill',skill,mode:'adv'})
  return contextualTest(stats,'skill',skill,r.name+' · '+skillLabel(skill),ready,tools)
}

function contextualTest(stats,kind,key,label,ready,{askTest,show}){
  return askTest?.(label,{kind,key},(next,current=stats)=>{
    if(!ready())return
    const check=d20Test(current,kind,key,next)
    if(check.autoFail)return show(label,'<p>Автоматический провал из-за состояния.</p>')
    if(!check.rolls.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=20))return
    return show(label,info('Итог',check.total)+info('к20',check.rolls.join(' / '))+info('Модификатор',sign(check.modifier))+
      '<small>'+esc(check.notes.join(' · '))+'</small>')
  },stats)
}

// Situational racial traits share the roll dialog with ranger checks, but
// live in a separate sheet section and never alter ordinary rolls.
function racialTests(h,d){
  const rows=[],race=d.r.id,line=d.r.sub[h.line]?.id
  if(race==='dwarf'||line==='rock')rows.push({key:'history',skill:'История',
    name:race==='dwarf'?'История каменной кладки':'История магических предметов, алхимии и устройств'})
  if(line==='drow'||line==='duergar')rows.push({key:'sun',name:'Зрительное Восприятие при прямом солнечном свете',skill:'Восприятие'})
  if(race==='dwarf'||line==='stout')rows.push({key:'poison',name:'Спасбросок против яда'})
  if(race==='halfling')rows.push({key:'fear',name:'Спасбросок против испуга'})
  if(race==='elf'||race==='half-elf')rows.push({key:'charm',name:'Спасбросок против очарования'})
  return rows
}

function raceControls(h,d,paper){
  if(paper)return ''
  const rows=racialTests(h,d).map(r=>control('race:'+r.key,r.name,r.skill?!active(h,d):h.damage>=d.hp))
  if(canStand(h,d,'endurance'))rows.push(control('endurance','Непоколебимая стойкость · остаться с 1 хитом'))
  return rows.length?'<section class="stack"><h3>Расовые особенности</h3><div class="row wrapRow">'+rows.join('')+'</div></section>':''
}

function racialTest(h,d,key,target,tools){
  const m=/^race:(\w+)(?::([0-5]))?$/.exec(key)
  const row=m&&racialTests(h,d).find(r=>r.key===m[1])
  if(!row||h.damage>=d.hp)return
  const {name,skill}=row,race=h.race,line=h.line
  const ready=()=>current(h,d,target)&&h.race===race&&h.line===line&&h.damage<d.hp
  if(skill&&m[2]!==undefined||skill&&!active(h,d))return
  if(!skill&&m[2]===undefined)return tools.show(name,'<p>Выберите характеристику для спасброска с преимуществом.</p><div class="row wrapRow">'+
    abilities.map((label,i)=>control(key+':'+i,label+' '+sign(d.saves[i]))).join('')+'</div>')
  const stats={...d,bonuses:[...d.bonuses],skillBonus:{...d.skillBonus}}
  if(row.key==='history'){
    stats.skillBonus['История']=d.mods[3]+2*d.pb
    if(!d.prof.trained.includes('История'))stats.prof={...d.prof,trained:[...d.prof.trained,'История']}
  }else stats.bonuses.push({kind:'custom',name,scope:skill?'skill':'save',skill,mode:skill?'dis':'adv'})
  return contextualTest(stats,skill?'skill':'saveRoll',skill||+m[2],name,ready,tools)
}

export function divineControls14(h,d,paper=false){
  const rows=[],buttons=[]
  const {paladin,ranger,cleric}=d.counts,awake=active(h,d)
  function add(key,label,enabled=true){buttons.push(control(key,label,!awake||!enabled))}
  if(ranger===20)rows.push('Убийца врагов · раз в свой ход прибавьте '+sign(d.mods[4])+' к броску атаки или урона против избранного врага до определения результата.')
  if(d.effects.natureWard)rows.push('Покровительство природы · иммунитет к яду, отравлению и болезням. Испуг и очарование от фей и элементалей исключайте вручную.')
  if(d.effects.avatarBattle)rows.push('Воплощение битвы · укажите тип физического урона и отметьте немагическую атаку.')
  if(d.auraBonus){
    const effects=['к спасброскам '+sign(d.auraBonus)]
    if(paladin>=10)effects.push('защита от испуга')
    if(paladin>=7&&sub(d,'paladin')==='devotion')effects.push('защита от очарования')
    if(d.effects.ancients)effects.push('сопротивление урону заклинаний, отметьте источник урона')
    rows.push('Ауры · '+(paladin>=18?30:10)+' фт. · '+effects.join(' · '))
  }
  if(cleric>=10&&days(h))rows.push('Божественное вмешательство · до следующего обращения дней '+days(h)+'. Один долгий отдых засчитывается за день.')
  if(!paper){
    if(channels(d).length)add('channel','Канал · '+(cleric>=2&&paladin>=3?'домен и клятва':cleric>=2?'домен':'клятва'),available(h,resource(d,'channel')))
    if(resource(d,'wrath'))add('wrath','Гнев бури · 2к8',available(h,resource(d,'wrath')))
    if(cleric>=10)add('intervention','Божественное вмешательство · '+(cleric>=20?'успех':'к100'),!days(h)&&available(h,resource(d,'intervention')))
    if(paladin&&h.conditions.includes('poisoned'))add('cleanse','Наложение рук · снять отравление за 5',available(h,resource(d,'layOnHands'),5))
    if(canStand(h,d))buttons.push(control('stand','Бессмертный страж · остаться с 1 хитом'))
    if(ranger&&rangerChecks(d).length)add('explore','Проверки следопыта')
    if(ranger>=3)add('sense','Первозданная осведомлённость',d.magic.slotPools.some(p=>available(h,p)))
  }
  const panel=rows.length||buttons.length?`<section class="stack"><h3>Умения класса</h3>
    ${rows.map(s=>'<small>'+esc(s)+'</small>').join('')}
    ${buttons.length?'<div class="row wrapRow">'+buttons.join('')+'</div>':''}</section>`:''
  return panel+companionControls14(h,d,paper)+raceControls(h,d,paper)
}

function current(h,d,target){
  return is14(h)&&d.classic&&!target?.disabled&&target?.isConnected!==false&&h.level===d.level&&races14[h.race]===d.r&&
    d.jobs.every(j=>h.path.filter(id=>id===j.id).length===j.levels&&(!j.sub||j.sub===(j.c.sub[h.subclasses[j.id]]||j.c.sub[0])))
}

export function divine14(h,d,key,target,tools){
  const {askDice,show,done}=tools
  if(!current(h,d,target))return
  if(key.startsWith('pet:'))return handleCompanion14(h,d,key.slice(4),target,tools)
  if(key.startsWith('race:'))return racialTest(h,d,key,target,tools)
  if(key==='stand'||key==='endurance'){
    const pool=key==='stand'?'sentinel':'endurance'
    if(!canStand(h,d,pool)||!changeHitPoints(h,d,1))return
    const r=resource(d,pool)
    pay(h,r)
    return done(r.name+' · 1 хит')
  }
  const ready=()=>active(h,d)&&current(h,d,target)
  if(!ready())return
  const {ranger,cleric,paladin}=d.counts
  if(ranger&&key.startsWith('explore'))return explore(d,key,ready,tools)
  const channel=resource(d,'channel'),wrath=resource(d,'wrath')
  const canChannel=()=>available(h,channel)
  function spend(message){
    if(!canChannel())return
    pay(h,channel)
    done(message)
  }
  function roll(label,dice,resolve){
    let used=false
    return askDice(label,[dice],next=>{
      if(used||!ready())return
      const faces=Array.from({length:dice.count},()=>next(dice.sides))
      if(!faces.every(v=>Number.isSafeInteger(v)&&v>=1&&v<=dice.sides))return
      used=true
      const total=faces.reduce((sum,n)=>sum+n,dice.bonus||0)
      return resolve(total,info(formula(dice),total)+info('Кости',faces.join(' + ')))
    })
  }
  if(key==='intervention'&&cleric>=10){
    const r=resource(d,'intervention')
    if(days(h)||!available(h,r))return
    function result(n,details){
      if(days(h)||!available(h,r))return
      pay(h,r)
      const success=n<=cleric
      if(success)h.spent.interventionDays=7
      done(r.name)
      return show(r.name,details+'<p>'+(success?'Божество откликнулось. Следующее обращение через 7 дней.':
        'Ответа нет. Повторить можно после долгого отдыха.')+'</p>')
    }
    return cleric===20?result(0,'<b>Автоматический успех</b>'):roll(r.name+' · до '+cleric,{count:1,sides:100},result)
  }
  if(key==='cleanse'&&paladin&&h.conditions.includes('poisoned')){
    const r=resource(d,'layOnHands')
    if(!available(h,r,5))return
    h.conditions=h.conditions.filter(k=>k!=='poisoned')
    pay(h,r,5)
    return done('Наложение рук · отравление снято')
  }
  if(key.startsWith('sense')&&ranger>=3){
    const title='Первозданная осведомлённость'
    const pools=d.magic.slotPools.filter(p=>available(h,p))
    if(!pools.length)return
    if(key==='sense')return show(title,`<div class="stack"><p>Действие · почувствуйте присутствие аберраций, драконов, исчадий, небожителей, нежити, фей и элементалей в пределах 1 мили или 6 миль в избранной местности. Число и положение существ неизвестны.</p>
      ${pools.map(p=>control('sense:'+p.key,p.name+' · '+p.level+' мин')).join('')}</div>`)
    const p=pools.find(p=>key==='sense:'+p.key)
    if(!p)return
    pay(h,p)
    return done(title+' · '+p.level+' мин')
  }
  const strike=/^(strike|colossus):(\d{1,4}):([01])$/.exec(key)
  if(strike){
    const row=onHit(d,+strike[2],strike[3]==='1').find(r=>r.key===strike[1])
    if(row)return roll(row.name,{count:row.count,sides:8},(_,html)=>show(row.name,html+'<p>'+esc(row.type)+' · '+row.note+'</p>'))
    return
  }
  if(key.startsWith('wrath')&&available(h,wrath)&&sub(d,'cleric')==='tempest'){
    const hint='Урон звуком или электричеством · Ловкость Сл '+(8+d.pb+d.mods[4])
    if(key==='wrath')return show(wrath.name,`<div class="stack"><p>Реакция после попадания по вам в 5 футах. ${hint}.</p>
      ${control('wrath:roll','Бросить 2к8')}${canChannel()?control('wrath:max','Разрушительный гнев · 16 за заряд канала'):''}</div>`)
    const max=key==='wrath:max'
    function resolve(n,html){
      if(!available(h,wrath)||max&&!canChannel())return
      pay(h,wrath)
      if(max)pay(h,channel)
      done(wrath.name)
      return show(wrath.name,html+info('При успехе',Math.floor(n/2))+'<p>'+hint+'</p>')
    }
    if(max)return resolve(16,info('Разрушительный гнев',16))
    if(key==='wrath:roll')return roll(wrath.name,{count:2,sides:8},resolve)
    return
  }
  if(!canChannel())return
  const options=channels(d)
  if(!options.length)return
  if(key==='channel')return show(channel.name,`<div class="stack">
    ${info('Осталось применений',channel.left+' / '+channel.max)}
    ${options.map(row=>`<div class="stack"><strong>${row.name}</strong><small>${row.text}</small>
      ${row.hint?'<b>'+row.hint+'</b>':''}${control('channel:'+row.key,row.name+(row.key==='life0'?' · распределить хиты':row.key==='light0'?' · 2к10+'+cleric:' · потратить заряд'))}</div>`).join('<hr>')}
    <small>Эффекты на других существ и временные состояния отмечайте вручную.</small></div>`)
  const row=options.find(r=>key==='channel:'+r.key||key==='preserve'&&r.key==='life0')
  if(!row)return
  if(row.key==='life0')return preserveLife14(h,d,key==='preserve',target,spend,show)
  if(row.key==='light0')return roll(row.name,{count:2,sides:10,bonus:cleric},(n,html)=>{
    if(!canChannel())return
    spend(row.name)
    return show(row.name,html+info('При успехе',Math.floor(n/2))+'<p>Излучение · '+row.hint+'</p>')
  })
  return spend(row.name+(row.hint?' · '+row.hint:''))
}
