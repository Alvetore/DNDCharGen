import {book} from './book.js'
import {spells} from './catalog.js'
import {storageSpell,storageCatalogue} from './dnd-inscriptions.js'

const byName=new Map(spells.map(s=>[s.en,s]))
const gemSpells=['Prismatic Spray','Wall of Fire','Fireball','Daylight']
export const gemNames=['Алмаз','Рубин','Огненный опал','Опал']
export const prayers=['Bless','Cure Wounds','Greater Restoration','Shining Smite','Guardian of Faith','Wind Walk'].map(en=>byName.get(en))
const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
const tattooSpell=s=>s?.level>0&&s.level<=3
export const staffModes=['Анафема','Благодарение']
export function readRelic(entry,item,row){
  const {en}=entry
  if(en==='Staff of Light and Shadow'&&staffModes.includes(row.staffMode))item.staffMode=row.staffMode
  if(en==='Helm of Brilliance'&&Array.isArray(row.gems)&&row.gems.length===4&&
    row.gems.every((n,i)=>valid(n,10*(i+1))))item.gems=row.gems.slice()
  if(en==='Necklace of Prayer Beads'&&Array.isArray(row.beads)&&row.beads.length>=3&&row.beads.length<=6&&
    row.beads.every(n=>valid(n,6)&&n))item.beads=row.beads.slice()
  if(en==='Thayan Spell Tattoo'&&tattooSpell(storageSpell(row.tattoo)))item.tattoo=row.tattoo
  if(en==='Ruby of the War Mage'&&typeof row.rubyWeapon==='string'&&/^[a-z0-9-]{1,100}$/.test(row.rubyWeapon))item.rubyWeapon=row.rubyWeapon
  if(en==='Wind Fan'&&row.fanUses&&valid(row.fanUses,6))item.fanUses=row.fanUses
  if(en==='Candle of Invocation'&&valid(row.candleLeft,2400))item.candleLeft=row.candleLeft
  if(en==='Cauldron of Rebirth'){
    if(row.brewLeft&&valid(row.brewLeft,14400))item.brewLeft=row.brewLeft
    if(row.rebirthLeft&&valid(row.rebirthLeft,100800))item.rebirthLeft=row.rebirthLeft
  }
}

export function configureRelic(item,record,value,wow){
  if(!item||!record||!item.setup)return false
  if(item.setup==='rubyWeapon'){
    if(!item.active)return false
    if(value==='')delete record.rubyWeapon
    else if(!record.rubyWeapon&&item.weapons.some(w=>w.id===value))record.rubyWeapon=value
    else return false
    return true
  }
  if(record[item.setup]!=null)return false
  if(item.setup==='tattoo'&&!wow&&storageSpell(value)?.wow)return false
  readRelic(item.entry,record,{[item.setup]:value})
  return record[item.setup]!=null
}

export function relicState(state,item){
  const {en}=state.entry
  readRelic(state.entry,state,item)
  if(en==='Necklace of Prayer Beads'&&!state.beads)state.setup='beads'
  if(en==='Thayan Spell Tattoo'&&!state.tattoo)state.setup='tattoo'
  if(en==='Helm of Brilliance'&&!state.gems)state.setup='gems'
  if(en==='Candle of Invocation'&&item.effectRounds)state.candleLeft=item.effectRounds
  if(en==='Ruby of the War Mage'&&!state.attuned){
    delete item.rubyWeapon
    delete state.rubyWeapon
  }
  if(state.gems?.every(n=>!n)||state.fanUses===6||state.candleLeft===0){
    state.active=false
    state.broken=true
    state.effect=(state.gems?'Самоцветов не осталось':state.fanUses?'Веер разорван':'Свеча сгорела')+(state.attuned?' · снимите настройку':'')
  }
}

function tooExpensive(s){
  const text=book.get('spells/'+s.id)?.fields.Компоненты||''
  const prices=[...text.matchAll(/([\d\s]+)\s*ЗМ/gi)]
  return prices.reduce((sum,m)=>sum+Number(m[1].replace(/\s/g,'')),0)>1000
}

// These spells draw on a class book, separate gems, or an expendable
// property. They cannot share the ordinary fixed list and charge pool.
export function relicSpells(item,h,d){
  const {en}=item.entry
  if(en==='Book of Exalted Deeds'&&item.bonded){
    item.effect='Иммунитет к Очарованию и Испугу · сопротивление Психическому урону. После 80 ч. чтения отметьте постоянные свойства и условия их утраты у Мастера.'
    return
  }
  if(!item.active)return
  const rows=[]
  const add=(spell,method,label,extra={})=>rows.push({spell,method,label,level:spell.level,cost:0,...extra})
  const wizard=()=>d.magic.sources.find(s=>s.jobId==='wizard'&&s.key.endsWith('job'))
  switch(en){
    case 'Ruby of the War Mage':{
      item.setup='rubyWeapon'
      item.weapons=[...new Set(d.attacks.map(a=>a.item).filter(w=>w?.group?.endsWith('_weapon')))]
      const bound=item.weapons.find(w=>w.id===item.rubyWeapon)
      item.effect=bound?'Заклинательная фокусировка · '+bound.name:item.rubyWeapon?'Прикреплённое оружие отсутствует на листе':
        'Прижмите к оружию на 10 минут. Оно станет заклинательной фокусировкой.'
      return
    }
    case 'Cauldron of Rebirth':
      item.effect='Фокусировка и компонент «Наблюдения» · приготовление зелья за 1 минуту после долгого отдыха. '+
        (item.rebirthLeft?'Оживление через '+Math.ceil(item.rebirthLeft/600)+' ч.':'Оживление · тело Гуманоида под 200 фунтами соли (10 зм) от 8 ч., возвращение на рассвете.')
      item.cauldron=true
      return
    case 'Helm of Brilliance':
      item.effect=item.gems?item.gems.map((n,i)=>gemNames[i]+' × '+n).join(' · ')+
        (item.gems[0]?' · Нежити в 30 фт. 1к6 Излучением в начале хода':'')+(item.gems[1]?' · сопротивление Огню':'')+
        (item.gems[2]?' · зажжённое оружие +1к6 Огнём, свет 10 + 10 фт.':''):'Укажите оставшиеся самоцветы'
      item.gems?.forEach((n,i)=>{
        if(n)add(byName.get(gemSpells[i]),'gem'+i,'Сотворить · '+gemNames[i]+' −1 из '+n,{gem:i,dc:18})
      })
      break
    case 'Necklace of Prayer Beads':
      item.effect=item.beads?'Бонусное действие · бусин '+item.beads.length+' · каждая раз до рассвета':'Укажите 1к4 + 2 магические бусины'
      item.beads?.forEach((n,i)=>{
        const power='bead'+(i+1),spell=prayers[n-1]
        if(!item.usedPowers.includes(power))add(spell,power,'Бусина '+(i+1)+' · бонусное действие'+(n===2?' · 2 ур.':''),{power,level:n===2?2:spell.level})
      })
      break
    case 'Amulet of the Planes':
      item.effect='Назовите знакомое место на другом плане · Интеллект (Магия) Сл 15'
      add(byName.get('Plane Shift'),'planes','Проверить и перейти',{arcana:15,failure:'При провале вас, существ и предметы в 15 фт. перенесёт в случайное место.'})
      break
    case 'Candle of Invocation':
      if(!item.activation.left&&item.candleLeft==null)add(byName.get('Gate'),'gate','Врата · свеча сгорит',{note:'Только при первом зажжении. Внешний план определяет Мастер.'})
      break
    case 'Wind Fan':{
      const risk=(item.fanUses||0)*20
      item.effect='Порыв ветра · Сл 13 · '+(risk?'риск разрыва '+risk+'% до рассвета':'первое применение безопасно')
      add(byName.get('Gust of Wind'),'wind'+risk,risk?'Сотворить · риск '+risk+'%':'Сотворить',{dc:13,risk})
      break
    }
    case 'Thayan Spell Tattoo':{
      item.effect='Подготовлено на теле · бесплатное сотворение или снятие настройки уничтожит татуировку'
      if(!item.tattoo){
        item.tattooOptions=[...storageCatalogue()].filter(s=>tattooSpell(s)&&(!s.wow||h.wow))
        return
      }
      const spell=storageSpell(item.tattoo)
      if(spell.wow&&!h.wow){item.effect='Включите World of Warcraft для этой татуировки';return}
      item.classSources=d.magic.sources.filter(s=>s.jobId&&s.key.endsWith('job'))
      const fixed=item.classSources.length?{}:{dc:13,attack:5}
      for(const slot of d.magic.slotPools)if(slot.left&&slot.level>=spell.level)
        add(spell,slot.key,(slot.pact?'Магия договора':'Ячейка')+' · '+slot.level+' ур. · '+slot.left+'/'+slot.max,{...fixed,slot,level:slot.level})
      add(spell,'erase','Без ячейки и компонентов · татуировка исчезнет',fixed)
      break
    }
    case 'Tome of the Stilled Tongue':
    case 'Hat of Many Spells':{
      const src=wizard(),tome=src?.groups.find(g=>g.book)
      if(!tome)return
      item.classSources=[src]
      if(en==='Tome of the Stilled Tongue'){
        item.effect='Фокусировка · подтвердите, что страница в этом гримуаре. Без ячейки, речи и жестов, материальные компоненты нужны.'
        if(!item.usedPowers.includes('tongue'))for(const s of tome.selected)
          add(s,'tongue','Записано в этом гримуаре · бонусное действие',{power:'tongue'})
      }else{
        item.effect='Фокусировка · достаньте заклинание рукой. Интеллект (Магия) Сл 10 + уровень. При успехе следующий раз после короткого отдыха.'
        if(item.usedPowers.includes('unknown'))break
        const known=new Set(d.magic.sources.flatMap(s=>[...s.fixed.map(g=>g.spell),...s.groups.flatMap(g=>g.selected)]))
        for(const s of tome.pool){
          if(!s.level||known.has(s)||s.custom||tooExpensive(s))continue
          for(const slot of d.magic.slotPools)if(slot.left&&slot.level===s.level)
            add(s,slot.key,(slot.pact?'Магия договора':'Ячейка')+' · '+s.level+' ур. · '+slot.left+'/'+slot.max,
              {slot,arcana:10+s.level,power:'unknown',failure:'Ячейка тратится при любом исходе. При провале сработает случайный эффект, можно попытаться снова.'})
        }
        if(!rows.length)item.effect+=' Нет подходящих ячеек или неизвестных заклинаний.'
      }
      break
    }
    default:return
  }
  item.relicSpells=rows
}

const planes=[
  ['План Воздуха','План Земли','План Огня','План Воды','Страна Фей','Царство Теней'],
  ['Арборея','Аркадия','Звериные Земли','Битопия','Элизиум','Механус','Гора Целестия','Асгард'],
  ['Бездна','Ахерон','Карцери','Геенна','Гадес','Лимбо','Девять Преисподних','Пандемониум']
]
const wild=['Увеличение','Уменьшение','Огонь фей','Огненный шар','Порыв ветра','Невидимость на себя','Молния','Воображаемая сила','Превращение','Зловонное облако']
export function mishap(amulet,roll){
  const first=roll(100)
  if(!valid(first,100)||!first)return
  const label='к100 → '+first+' · '
  function pick(list){
    const n=roll(list.length)
    if(valid(n,list.length)&&n)return label+'к'+list.length+' → '+n+' · '+list[n-1]
  }
  if(amulet){
    if(first<=60||first>90)return label+(first<=60?'Названный план':'Астральный план')
    return pick(planes[Math.floor((first-61)/10)])
  }
  if(first<=50)return pick(wild)
  if(first<=55)return label+'Ошеломление до конца следующего хода'
  if(first<=60)return label+'Бабочки в кубе 10 фт. в пределах 30 фт. на минуту'
  if(first<=65)return pick(['Кислота','Алхимический огонь','Лом','Горящий факел'])
  if(first<=70)return label+'Отравление на час'
  if(first<=75)return label+'Окаменение до конца следующего хода'
  if(first<=80)return pick(['Кинжал','Верёвка с крюком','Шарики с шипами','Самоцвет 50 зм'])
  if(first<=85)return pick(['Верблюд','Удав','Слон','Мул'].map(s=>s+' · не подчиняется, до часа или 0 хитов'))
  if(first<=90)return label+'Враждебная стая летучих мышей атакует вас'
  if(first<=95)return label+'Двусторонний портал в 30 фт. до конца следующего хода. План выбирает Мастер'
  return pick(['Обычный','Обычный','Обычный','Необычный','Необычный','Редкий'].map(r=>r+' магический предмет на час по выбору Мастера'))
}
