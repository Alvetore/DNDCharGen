import {articles} from './book-data.js'

// Only record what the player actually made. The opportunity to create a
// batch belongs to a completed rest, independently of the items still held.
export const craftNames={stone:'Камень преобразования',elixir:'Экспериментальный эликсир',brew:'Таинственные отвары',atlas:'Атлас приключений',tinkersMagic:'Магия вещей'}
const features={
  stone:'feature.transmuter.transmuters-stone',elixir:'feature.alchemist.experimental-elixir',
  brew:'feature.brews.Mystic Brew',atlas:'feature.сartographer.adventurers-atlas',tinkersMagic:'feature.tinkers-magic'
}
const restFeatures=Object.keys(features).filter(k=>k!=='tinkersMagic')
export const tinkersItems=articles['class/artificer#'+features.tinkersMagic][1].split('\n')
  .filter(row=>row.includes('\t')).flatMap(row=>row.split('\t')).filter(item=>item!=='—').sort((a,b)=>a.localeCompare(b,'ru'))
export const tinkersPool=d=>d.resources.find(r=>r.job==='artificer'&&(r.key==='tinkersMagic'||r.key==='artificer_tinkersMagic'))
export const stones=['Тёмное зрение','Скорость','Звук','Кислота','Огонь','Холод','Электричество','Яд','Могучее сложение','Чувство вибрации']
export const elixirs=['Лечение','Проворность','Устойчивость','Смелость','Полёт']
export const brews=['Коричный дракон','Небесный хмель','Укрепляющий бальзам','Синяя молния','Удача пьяницы','Пошатывающийся монах']
export const hops=['Излучение','Холод','Некротический','Психический']
const choices=(list,allowed,max)=>Array.isArray(list)?[...new Set(list.slice(0,max).filter(x=>allowed.includes(x)))]:[]
const count=(n,max)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
export function readCrafted(raw){
  const c={ready:choices(raw?.ready,restFeatures,restFeatures.length),elixirs:[],pending:count(raw?.pending,5),tinkered:[]}
  if(Array.isArray(raw?.tinkered))c.tinkered=raw.tinkered.slice(0,100).filter(x=>tinkersItems.includes(x))
  if(Array.isArray(raw?.elixirs))c.elixirs=raw.elixirs.slice(0,100).filter(x=>elixirs.includes(x))
  const effects=choices(raw?.stone?.effects,stones,2)
  if(effects.length)c.stone={effects,held:raw.stone.held===true}
  const maps=count(raw?.atlas?.maps,11)
  if(maps)c.atlas={maps,held:raw.atlas.held===true}
  const bottled=choices(raw?.brew?.effects,brews,2)
  if(bottled.length)c.brew={effects:bottled,strong:raw.brew.strong===true}
  const active=choices(raw?.active?.effects,brews,2),rounds=count(raw?.active?.rounds,4800)
  if(active.length&&rounds)c.active={effects:active,rounds,dice:count(raw.active.dice,20),types:choices(raw.active.types,hops,2)}
  return c
}

export function tickCrafted(h,n=1){
  const c=h.crafted
  if(c?.active&&(c.active.rounds-=n)<=0)delete c.active
}
export function restCrafted(h,d,long){
  const c=h.crafted
  c.ready=restFeatures.filter(key=>d.crafted.levels[key]&&(long||key==='brew'))
  delete c.brew
  tickCrafted(h,long?4800:600)
  if(long){
    c.tinkered=[]
    c.elixirs=[]
    c.pending=0
  }
}

export function craftedProfile(h,jobs,mods){
  const c=h.crafted??=readCrafted()
  const levels={},keys={},grants=[]
  for(const [key,feature] of Object.entries(features)){
    const job=jobs.find(j=>j.features.some(f=>f[2]===feature))
    if(job){
      levels[key]=job.levels
      keys[key]='class/'+job.id+'#'+feature
    }
  }
  const {stone,elixir,brew,atlas}=levels
  const stoneOptions=stones.slice(0,stone>=10?10:8),brewOptions=brews.slice(0,brew>=11?6:3)
  const stoneMax=stone>=10?2:1,brewMax=brew>=17?2:1
  const held=stone&&c.stone?.held?choices(c.stone.effects,stoneOptions,stoneMax):[]
  const active=brew&&c.active?choices(c.active.effects,brewOptions,brewMax):[]
  const mapped=!!(atlas&&c.atlas?.held)
  const resist=held.filter(x=>stones.slice(2,8).includes(x))
  if(active.includes('Небесный хмель'))resist.push(...c.active.types)
  if(held.length)grants.push({kind:'stone',name:craftNames.stone+' · '+held.join(' + ')})
  if(elixir){
    for(const effect of c.elixirs)grants.push({kind:'elixir',effect,name:craftNames.elixir+' · '+effect})
    if(c.pending)grants.push({kind:'pending',name:craftNames.elixir+' · выбор эффекта × '+c.pending})
  }
  if(brew&&c.brew)grants.push({kind:'brew',name:'Таинственный отвар · '+c.brew.effects.join(' + ')+(c.brew.strong?' (8 ч)':'')})
  if(mapped)grants.push({kind:'atlas',name:'Магическая карта · Атлас приключений'})
  if(levels.tinkersMagic)for(const item of c.tinkered)
    grants.push({kind:'tinkersMagic',item,name:craftNames.tinkersMagic+' · '+item})
  return {levels,keys,grants,items:grants.map(g=>g.name),held,active,mapped,resist,stoneOptions,stoneMax,brewOptions,brewMax,
    strong:held.includes('Могучее сложение'),atlasMax:Math.max(2,1+mods[3]),
    batch:elixir>=15?5:elixir>=9?4:elixir>=5?3:2,
    brewDice:brew?Math.max(0,mods[4]+Math.floor(brew/2)):0}
}

export const focusPool=d=>d.resources.find(r=>r.job==='monk'&&r.name.endsWith('Очки сосредоточенности'))
export function elixirEffect(d,effect){
  const level=d.crafted.levels.elixir,tier=level>=15?2:level>=9?1:0
  return [
    (2+tier)+'к8 '+(d.mods[3]<0?'− '+Math.abs(d.mods[3]):'+ '+d.mods[3])+' хитов',
    '+'+(10+5*tier)+' фт. к скорости на 1 ч',
    '+1 к КЗ на '+['10 мин','1 ч','8 ч'][tier],
    '+1к4 к атакам и спасброскам на '+['1 мин','10 мин','1 ч'][tier],
    'Полёт '+(10+10*tier)+' фт. на 10 мин'
  ][elixirs.indexOf(effect)]
}
const validPair=(a,b,list,max)=>list.includes(a)&&(!b||max===2&&b!==a&&list.includes(b))
export function changeCrafted(h,d,action,o,roll,spend){
  const c=h.crafted,p=d.crafted,{stone,elixir,brew,atlas}=p.levels
  const {first,second,slot}=o
  const chosen=second?[first,second]:[first]
  const ready=k=>p.levels[k]&&c.ready.includes(k)
  const finish=k=>{c.ready=c.ready.filter(x=>x!==k)}
  const pay=min=>{
    const pool=d.magic.slotPools.find(r=>r.key===slot&&r.left&&r.level>=min)
    if(!pool)return false
    spend(h,pool)
    return true
  }
  switch(action){
    case 'tinkersMagic':{
      const pool=tinkersPool(d)
      if(!p.levels.tinkersMagic||!pool?.left||!o.tools||!tinkersItems.includes(first)||c.tinkered.length>=100)return
      spend(h,pool)
      c.tinkered.push(first)
      return first+' · до завершения Долгого отдыха.'
    }
    case 'dropTinkered':{
      const index=c.tinkered.indexOf(first)
      if(!p.levels.tinkersMagic||index<0)return
      c.tinkered.splice(index,1)
      return 'Убрано из снаряжения · '+first
    }
    case 'stone':
    case 'transform':
      if(action==='stone'?!ready('stone'):!stone||!c.stone||!o.cast)return
      if(!validPair(first,second,p.stoneOptions,p.stoneMax))return
      c.stone={effects:chosen,held:action==='stone'||c.stone.held}
      if(action==='stone')finish('stone')
      return 'Камень преобразования · '+chosen.join(' + ')
    case 'transfer':
      if(!stone||!c.stone)return
      c.stone.held=!c.stone.held
      return c.stone.held?'Камень снова при вас.':'Камень у другого существа.'
    case 'master':
      if(!(stone>=14&&c.stone?.held)||slot&&!pay(7))return
      if(!slot)delete c.stone
      return slot?'Мастер преобразования · камень сохранён.':'Мастер преобразования · камень рассыпался.'
    case 'batch':{
      if(!ready('elixir')||!o.tools)return
      const results=Array.from({length:p.batch},()=>roll(6))
      if(!results.every(n=>Number.isInteger(n)&&n>=1&&n<=6))return
      for(const n of results)if(n===6)c.pending++
      else c.elixirs.push(elixirs[n-1])
      finish('elixir')
      return results.map(n=>n+' · '+(elixirs[n-1]||'выберите эффект')).join(', ')
    }
    case 'choose':
    case 'extra':
      if(!elixir||!elixirs.includes(first)||c.elixirs.length>=100)return
      if(action==='choose'){
        if(!c.pending)return
        c.pending--
      }else if(!o.tools||!pay(1))return
      c.elixirs.push(first)
      return first+' · '+elixirEffect(d,first)
    case 'useElixir':{
      const index=c.elixirs.indexOf(first)
      if(!elixir||index<0)return
      c.elixirs.splice(index,1)
      return 'Потрачен эликсир · '+first+'. '+elixirEffect(d,first)+'. Примените эффект к получателю.'
    }
    case 'brew':{
      if(!ready('brew')||!o.tools||!validPair(first,second,p.brewOptions,p.brewMax))return
      if(o.strong){
        const pool=focusPool(d)
        if(!pool?.left)return
        spend(h,pool)
      }
      c.brew={effects:chosen,strong:!!o.strong}
      finish('brew')
      return 'Готов один отвар · '+chosen.join(' + ')
    }
    case 'drink':{
      if(!brew||!c.brew)return
      const effects=choices(c.brew.effects,p.brewOptions,p.brewMax)
      const types=effects.includes('Небесный хмель')?choices(chosen,hops,2):[]
      if(!effects.length||effects.includes('Небесный хмель')&&types.length!==2)return
      if(effects.includes('Удача пьяницы'))h.inspiration=true
      c.active={effects,rounds:c.brew.strong?4800:600,types,dice:effects.includes('Укрепляющий бальзам')?p.brewDice:0}
      delete c.brew
      return 'Отвар выпит · '+effects.join(' + ')
    }
    case 'brewDie':
      if(!p.active.includes('Укрепляющий бальзам')||!c.active.dice)return
      c.active.dice--
      return 'Дополнительные хиты · +'+roll(brewDie(d))
    case 'endBrew':
      if(!brew||!c.active)return
      delete c.active
      return 'Действие отвара завершено.'
    case 'atlas':
      if(!ready('atlas')||!o.tools||!Number.isInteger(o.maps)||o.maps<2||o.maps>p.atlasMax)return
      c.atlas={maps:o.maps,held:!!o.held}
      finish('atlas')
      return 'Создан комплект карт · '+o.maps
    case 'destroyOwn':
    case 'destroyOther':
      if(!atlas||!c.atlas)return
      if(action==='destroyOwn'){
        if(!c.atlas.held)return
        c.atlas.held=false
      }else if(c.atlas.maps<=Number(c.atlas.held))return
      if(!--c.atlas.maps)delete c.atlas
      return 'Карта уничтожена.'
  }
}
export const brewDie=d=>Number(d.jobs.find(j=>j.id==='monk').row['Боевые искусства'].slice(2))
