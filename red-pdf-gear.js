import {kitItem,locations,sections} from './red-market.js'
import {itemDescription} from './red-descriptions.js'
import {blackStock,dogModes} from './red-black-gear.js'
import {gunTitle,typeName} from './red-gun.js'
import {combatWeapon,damageProfile,magazine,stock} from './red-ammo.js'
import {capacity,mountedWeapon,mountOptions} from './red-mounts.js'
import {acpaParts,activeAcpa,suitInfo} from './red-acpa.js'
import {factoryMods,factoryMounts} from './red-acpa-data.js'
import {bodies} from './red-fbc-data.js'
import {doseCount} from './red-street.js'
import {isGlove} from './red-exotics.js'
import {customDamage,currentWear,storage,weaponDetails,customSlots} from './red-custom.js'
import {zones} from './red-gear.js'

const join=(...parts)=>parts.filter(Boolean).join(' · ')
const amount=(name,n)=>name+(n>1?' ×'+n:'')
const title=item=>join(item.name,item.label)
const modifiers=(ref,dex,move)=>[['РЕФ',ref],['ЛВК',dex],['СКО',move]].filter(([,n])=>n)
    .map(([stat,n])=>stat+(n>0?'+':'−')+Math.abs(n)).join(' ')
const penalty=(n,ref)=>ref!==n?'РЕФ−'+ref+' ЛВК/СКО−'+n:n?'−'+n:''

// [Флажок базы, первая колонка, количество строк]. На жёлтой схеме те же
// поля с префиксом ЕМК и отдельный блок для встроенных функций Нейропорта.
const implants={
  audio:[15,'Опция_кибераудио',3],eyeR:[14,'Опция_правый_глаз',3],eyeL:[16,'Опция_левый_глаз',3],
  armR:[13,'Опция_правая_рука',4],armL:[9,'Опция_левая_рука',4],
  neural:[11,'Опция_нейролинк',5],legR:[12,'Опция_правая_нога',3],legL:[10,'Опция_левая_нога',3],
  internal:[0,'Внутренние_импланты',7],external:[0,'Внешние_импланты',7],
  fashion:[0,'Стилевые_киберимпланты',7],borg:[0,'Боргирование',7]
}
const gearRows=Array.from({length:18},(_,i)=>['Снаряжение_'+(i+1),'Заметки_снаряжение_'+(i+1)])
export const edgeSheet=h=>!!(h.kit.neuroport||h.edge?.enabled)

// Столбец «Заметки» на второй странице. Подпись нужна и на продолжении.
export function gearNoteItems(values){
  return new Map(gearRows.map(([item,note])=>[note,values[item]]))
}

// Подписи продолжений используют те же пары колонок, что и при заполнении.
export function gearFieldTitle(key){
  const match=/^(?:ЕМК_)?(Данные_|Заметки_)?(.+)_(\d+)$/i.exec(key)
  if(!match)return
  for(const [group,[,title]] of Object.entries({gear:[0,'Снаряжение'],...implants})){
    if(title.toLowerCase()===match[2].toLowerCase())
      return (locations[group]||sections[group])+' · строка '+match[3]+(match[1]?' · описание':'')
  }
}

function cyberware(h,gear,values,extra,write){
  const used={},prefix=edgeSheet(h)?'ЕМК_':''
  for(const {item,n,included,refitted} of gear.lines){
    if(!item.cyber)continue
    const {id,section,parts,base,slots}=item
    for(const part of parts||[section]){
      if(gear.techSlots[part]===item.key)extra.push(join(title(item),'Модификация Техника +1 слот','всего '+gear.capacity[part],locations[part]))
      const box=implants[part]?.[0]
      if(base!==undefined&&box){
        values[prefix+'Флажок '+box]=true
        if(id==='neuroport'){
          values['ЕМК_Флажок 17']=true
          const features=['слотов '+gear.capacity.neural,'СитиНет','встроен','без брейнданса','HUD','2 разъёма','встроен']
          features.forEach((value,i)=>values['ЕМК_Данные_опция_нейропорт_'+(i+1)]=value)
          continue
        }
        if(['eye','arm','leg','link','audio'].includes(id))continue
      }
      const group=part==='chip'?'neural':part==='mono'||section==='borg'?'borg':part
      const label=locations[group]||sections[group]
      const pos=(used[group]||0)+1
      const name=amount(item.name,n)
      const upgrades=Object.entries(h.chromeMods||{}).filter(([slot])=>slot.startsWith(item.key+':'))
        .map(([slot,upgrade])=>(n>1?'№'+slot.split(':')[1]+' ':'')+kitItem(upgrade).name)
      const data=join(!parts&&item.label,part==='mono'&&base===undefined&&'MonoVision',
        section==='borg'&&box&&locations[part],part==='chip'&&'щепка',
        id==='intraIce'&&'СЛ '+(4+2*n),
        base!==undefined?'слотов '+gear.capacity[part]:section==='finger'?'мест на кисти '+slots*n:group!=='borg'&&('сл. '+slots*n),
        id==='sponsoredEye'&&'Хирон',item.fingers&&('пальцы '+(gear.used['finger.'+part]||0)+'/'+item.fingers),
        item.plates&&h.platesOff?'снята':item.skin&&'ОС '+item.skin,
        id==='empCoat'&&'ост. '+(n-h.fbc.spent),
        included&&'ПКТ'+(included<n?' ×'+included:''),refitted&&'перенос ×'+refitted,
        !included&&!refitted&&item.loss&&'ПЧ '+item.loss*n+(item.pair?' за пару':''),...upgrades)
      const [,stem,count]=implants[group]||[]
      const row=stem+'_'+pos
      const first=prefix&&row==='Опция_кибераудио_1'?row.toLowerCase():row
      write(pos<=count?[prefix+first,prefix+'Данные_'+row.toLowerCase()]:null,label,name,data)
      used[group]=pos
    }
  }
  if(!h.fbc)return
  for(const [key,n] of Object.entries(h.fbc.packed))extra.push(join('Снятые импланты',amount(title(kitItem(key)),n)))
  for(const [id,shell] of Object.entries(h.fbc.reserve)){
    const model=bodies[id]
    extra.push(join('Запасной корпус ПКТ',model.name,'урон '+shell.damage,shell.platesOff&&'пластины сняты'))
    for(const [key,n] of Object.entries(shell.kit)){
      const added=n-(model.kit[key]||0)
      if(added)extra.push(join(model.name,'доп. имплант',amount(title(kitItem(key)),added)))
    }
  }
}

function protection(h,gear,suit,values,add){
  const {worn,sp,durability,lines}=gear
  const skin=lines.find(({item})=>!item.plates&&item.skin===durability.skinBody)?.item
  const plate=lines.find(({item})=>item.plates)?.item
  for(const [zone,key,label] of [['head','Head','Голова'],['body','Body','Тело']]){
    const layers=[]
    function layer(item,part,n=0,ref=n){
      if(item)layers.push({item,os:durability[part]-h.wear[part],n,ref})
    }
    layer(worn[zone],zone,worn[zone]?.penalty,worn[zone]?.refPenalty)
    layer(skin,'skin'+key,skin?.id==='heavySkin'&&!gear.model&&gear.body<14?2:0)
    if(!h.platesOff)layer(plate,'plate'+key,plate?.plates)
    const best=layers.find(row=>row.os===sp[zone])
    if(!suit&&!best)continue
    const part=label.toLowerCase()
    values['Броня_'+part]=suit?'ACPA · '+suit.name:best.item.name
    values['ОС_броня_'+part]=suit?suit.protection:sp[zone]
    // Изношенный слой всё ещё штрафует характеристики, даже когда его ОС уже ниже.
    const minus=suit?modifiers(suit.ref,suit.dex,suit.move):
      penalty(Math.max(...layers.map(row=>row.n)),Math.max(...layers.map(row=>row.ref)))
    if(minus)values['Штраф_броня_'+part]=minus
    for(const row of layers)if(suit||row!==best)add(row.item.name,join(label,'ОС '+row.os,penalty(row.n,row.ref),itemDescription(row.item)))
  }
  if(worn.shield){
    values['Щит']=worn.shield.name
    values['ОС_щит']=sp.shield
  }
}

function suits(h,active,add,guns,extra){
  h.acpa.suits.forEach((row,index)=>{
    const suit=suitInfo(row),piloting=active&&index===h.acpa.active
    const status=piloting?'пилот':row.stage==='parts'?'разобрана':row.stage?'сборка':!suit.current?'уничтожена':''
    const name='ACPA · '+suit.name
    add(name,join(status,row.issued&&'на миссию','ПЗ '+suit.current+'/'+suit.hp,'ОС '+suit.protection+'/'+suit.sp,
      'воздух '+row.air+' мин',modifiers(suit.ref,suit.dex,suit.move)))
    for(const type of ['weapons','implants'])for(const id of new Set(suit[type])){
      const item=acpaParts()[type].get(id),n=suit[type].filter(x=>x===id).length
      const mods=factoryMods[suit.id]?.[id]
      if(!piloting||!item.skill){
        extra.push(join(name,type==='weapons'?'бортовое оружие':'бортовые импланты',amount(item.name,n),mods))
        continue
      }
      // Боезапас ACPA учитывается вручную и не вычитается из запасов пилота.
      const mounts={acpa:[...(item.factory||[]),...(factoryMounts[suit.id]?.[id]||[])]}
      const weapon=mountedWeapon(item,mounts,'acpa')
      const limit=capacity(weapon,mounts,'acpa')
      guns.push({weapon,name:amount(item.name,n),ammo:weapon.caliber?'ручн.':'',note:join('ACPA',limit&&'магазин '+limit,mods)})
    }
  })
}

function roundName(key){
  const item=kitItem(key)
  return item?join(item.name.replace(/ боеприпасы$/i,''),item.label):''
}
function rounds(weapon,mag){
  if(!mag)return {}
  if(mag.broken)return {note:'Уничтожено'}
  if(mag.manual)return {ammo:'ручн.',note:mag.limit?'магазин '+mag.limit:weapon.round}
  if(weapon.thrown)return {ammo:mag.qty}
  const round=kitItem(mag.key)
  const mixed=mag.mixed&&[...new Set(mag.mixed)].map(key=>amount(roundName(key),mag.mixed.filter(k=>k===key).length)).join(', ')
  const pending=mag.initial&&mag.limit&&mag.qty
  return {round,ammo:pending?'до '+mag.qty:mag.limit?mag.qty+'/'+mag.limit:mag.qty,
    note:join(weapon.battery?'аккумулятор':roundName(mag.key),pending&&'автозарядка',mixed&&'барабан · '+mixed)}
}

function personalWeapons(h,lines,guns){
  // Отдельно показываем экземпляры с собственным магазином или модулями.
  // Все одинаковые нетронутые экземпляры помещаются в одну строку.
  const distinct=new Set([...Object.keys(h.mounts),...Object.keys(h.ammo.mags),...Object.keys(h.guns.names)].map(slot=>slot.split(':',2).join(':')))
  for(const {item,n} of lines){
    if(!item.skill)continue
    const current=combatWeapon(h,item.key)
    if(!current)continue
    const selected=h.ammo.active[item.key]||1
    const copies=[]
    let spare=0
    if(!item.thrown&&(item.caliber||item.power))for(let i=1;i<=n;i++){
      if(distinct.has(item.key+':'+i))copies.push(i)
      else if(!spare||i===selected)spare=i
    }
    if(spare)copies.push(spare)
    if(!copies.length)copies.push(1)
    copies.sort((a,b)=>Number(b===selected)-Number(a===selected))
    for(const i of copies){
      const slot=item.key+':'+i
      const weapon=i===selected?current:mountedWeapon(item,h.mounts,slot)
      const mag=weapon.caliber&&magazine(h,weapon,slot)
      const {ammo,note,round}=rounds(weapon,mag)
      const sub=h.ammo.mags[slot+':sub']
      const status=[]
      if(item.power)status.push('заряд '+(h.ammo.mags[slot+':power']?.qty??item.power)+'/'+item.power)
      if(h.ammo.mags[slot+':jam'])status.push('клин')
      if(h.ammo.mags[slot+':heat'])status.push('выстрелов за минуту '+h.ammo.mags[slot+':heat'].qty)
      for(const [key,mode] of Object.entries(item.modes||{})){
        const mag=h.ammo.mags[slot+':'+key]
        if(mag!==undefined)status.push(join(mode.name,mag?mag.qty+'/'+mode.mag:'ручной учёт',roundName(mag?.key)))
      }
      const mounts=mountOptions(h,weapon,slot,true)
      const modules=mounts?.attached.map(m=>m.name).join(', ')
      const count=item.thrown?1:i===spare||copies.length===1?n-copies.length+1:1
      const gun=h.guns.names[slot]
      const name=amount((gun?gunTitle(gun):weapon.name)+(copies.length>1&&count===1?' №'+i:''),count)
      guns.push({weapon,name,ammo,round,concealable:mounts?.concealable,modified:!!(gun||modules),
        note:join(gun&&typeName(gun.type),weapon.bonus&&('атака '+(weapon.bonus>0?'+':'−')+Math.abs(weapon.bonus)),(weapon.low||item.key.endsWith('.low'))&&'низкое качество',
        item.cyber&&item.label,note,...status,modules,sub===undefined?'':join('подствольный',sub?sub.qty+' '+roundName(sub.key):'ручной учёт'))})
    }
  }
}

function weapons(guns,values,extra){
  guns.forEach((gun,i)=>{
    const {weapon,name,ammo,round,note}=gun,row=i+1
    const {dice}=damageProfile(weapon,round)
    const damage=gun.damage??(weapon.autoOnly?'2к6×1–'+(weapon.autoMax||5):dice?dice+'к6':'—')
    gun.damage=damage
    if(i<3){
      values['Оружие_'+row]=name
      values['Урон_оружие_'+row]=damage
      if(ammo!==undefined&&ammo!=='')values['Боепр_оружие_'+row]=ammo
      values['СКОР_оружие_'+row]=weapon.rof
      if(i<2&&note)values['Заметки_оружие_'+row]=note
      if(i===2&&note)extra.push(join('Оружие',name,note))
    }else extra.push(join('Оружие',name,damage,'СКА '+weapon.rof,ammo||ammo===0?'боепр. '+ammo:'',note))
  })
}

function inventoryStatus(h,id){
  switch(id){
    case 'bcDrinkMaster':return 'напитков '+blackStock(h,id)
    case 'bcScent':return 'меток '+blackStock(h,id)
    case 'bcCase':return 'дымовых гранат '+blackStock(h,id)
    case 'bcCity':return h.black.cities?.join(', ')
    case 'bcDoberman':return h.black.dogs.map(({hp,sp,mode},i)=>join('№'+(i+1),dogModes[mode],'ПЗ '+hp+'/25','ОС '+sp+'/11')).join(', ')
  }
}

export function pdfGear(h,d,values,extra,weaponNotes=extra){
  const {gear}=d,active=activeAcpa(h),guns=[],supply=[],style=new Map()
  function write(pair,section,name,data){
    if(pair){
      values[pair[0]]=name
      if(data)values[pair[1]]=data
    }else extra.push(join(section,name,data))
  }
  let index=0
  const add=(name,data)=>write(gearRows[index++],'Снаряжение',name,data)
  suits(h,active,add,guns,extra)
  if(gear.model)add('ПКТ · '+gear.model.name,join('Биосистема · ПЧ '+h.fbc.bio,'ПКТ · ПЧ '+h.fbc.loss,
    h.fbc.missed&&'пропуск питания ×'+h.fbc.missed,gear.model.tip))
  protection(h,gear,active,values,add)
  if(h.black.airRider)extra.push(h.black.airRider==='inflated'?'AirRider · подушки надуты, СКО −5 (минимум 1). Сдуть действием.':'AirRider · замените баллон CO₂ за 20 eb.')
  for(const [key,n] of Object.entries(h.black.designs||{}))extra.push(join(title(kitItem(key)),'доп. образов '+n))
  personalWeapons(h,gear.lines,guns)
  for(const item of h.custom||[]){
    const {name,note,kind,ready}=item
    const text=join(note,item.cost&&item.cost+' eb')
    if(kind==='weapon'){
      const ammo=item.mag?item.ammo+'/'+item.mag:''
      const details=join(weaponDetails(item),text)
      if(ready)guns.push({weapon:{...item,id:'custom',dice:customDamage(item.damage)?.count||0},
        name,ammo,damage:item.damage,note:details,modified:true})
      else add(name,join('В рюкзаке',item.damage,'СКОР '+item.rof,ammo,details))
    }else if(kind==='armor'){
      if(!ready)add(name,join('В рюкзаке',zones[item.zone],(item.zone==='shield'?'ПЗ ':'ОС ')+(item.sp-currentWear(h,item))+'/'+item.sp,
        item.penalty&&'штраф −'+item.penalty,text))
      else if(text)extra.push(join(zones[item.zone],name,text))
    }else{
      const label=item.qty?amount(name,item.qty):name+' ×0'
      if(item.slot==='ammo'&&item.storage==='carried')supply.push(join(label,text))
      else add(label,join(customSlots[item.slot],storage[item.storage],text))
    }
  }
  weapons(guns,values,weaponNotes)
  cyberware(h,gear,values,extra,write)
  for(const {item,n,included} of gear.lines){
    const loan=h.missions.active?.loans[item.key]?.count
    if(loan)extra.push(join('Выдано на миссию',amount(title(item),loan)))
    if(item.pack&&item.caliber){
      const {reserve,loaded,spent}=stock(h,item.key)
      const name=roundName(item.key)
      supply.push(loaded||spent?join(name,'запас '+reserve,loaded&&'заряжено '+loaded,spent&&'расход '+spent):name+' ×'+reserve)
    }else if(item.section==='clothes'){
      if(!style.has(item.name))style.set(item.name,[])
      style.get(item.name).push(amount(item.label,n))
    }else if(!item.cyber&&!item.zone&&(!item.skill||item.option||item.device||item.externalFrame||isGlove(item.id))){
      add(amount(item.name,n),join(item.label,included&&'ПКТ',item.pack&&'в запасе '+stock(h,item.key).reserve+' шт.',item.street&&'доз '+doseCount(h.street,h.kit,item.id),
        inventoryStatus(h,item.id),item.externalFrame&&(h.frameOff?'выключен':'включён'),
        isGlove(item.id)&&(h.gloves.includes(item.parts[0])?'надета':'снята'),h.chair===item.id&&'в кресле',
        itemDescription(item)))
    }
  }
  if(supply.length)values['Боеприпасы']=supply.join('; ')
  values['Деньги']=h.money+' eb'
  const clothes=Array.from(style,([name,list])=>join(name,list.join(', ')))
  if(!h.creation)clothes.push('Остаток на стиль · '+gear.styleLeft+' eb')
  if(clothes.length)values['Стиль']=clothes.join('\n')
  for(const [key,label] of [['weapons','Оружие'],['armor','Броня'],['gear','Снаряжение'],['implants','Киберимпланты']]){
    for(const line of h[key].split(/\r?\n/))if(line.trim())extra.push(join(label,'заметки',line.trim()))
  }
  for(const [key,n] of Object.entries(h.backpack))extra.push(join('В рюкзаке',amount(title(kitItem(key)),n)))
  return guns
}
