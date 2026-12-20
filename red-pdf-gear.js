import {kitItem,locations,sections} from './red-market.js'
import {itemDescription} from './red-descriptions.js'
import {gunTitle,typeName} from './red-gun.js'
import {combatWeapon,damageProfile,magazine,stock} from './red-ammo.js'
import {capacity,mountedWeapon,mountOptions} from './red-mounts.js'
import {acpaParts,activeAcpa,suitInfo} from './red-acpa.js'
import {factoryMods,factoryMounts} from './red-acpa-data.js'
import {bodies} from './red-fbc-data.js'
import {doseCount} from './red-street.js'
import {isGlove} from './red-exotics.js'

const join=(...parts)=>parts.filter(Boolean).join(' · ')
const amount=(name,n)=>name+(n>1?' ×'+n:'')
const title=item=>join(item.name,item.label)
const modifiers=(ref,dex,move)=>[['РЕФ',ref],['ЛВК',dex],['СКО',move]].filter(([,n])=>n)
    .map(([stat,n])=>stat+(n>0?'+':'−')+Math.abs(n)).join(' ')
const penalty=(n,ref)=>ref!==n?'РЕФ−'+ref+' ЛВК/СКО−'+n:n?'−'+n:''

// В оригинале нумерация не следует порядку строк. В частности, последние
// две строки левой руки идут 102/104 и 103/105, а не 102/103 и 104/105.
const rows=(start,n,step=1)=>Array.from({length:n},(_,i)=>[start+i*step,start+i*step+(step===1?n:1)])
const implants={
  audio:[18,rows(62,3)],eyeR:[16,rows(68,3)],eyeL:[19,rows(92,3)],
  armR:[17,rows(74,4,2)],armL:[20,[[98,99],[100,101],[102,104],[103,105]]],
  neural:[21,rows(82,5,2)],legR:[22,rows(106,3,2)],legL:[23,rows(112,3)],
  internal:[0,rows(118,7)],external:[0,rows(132,7)],fashion:[0,rows(146,7)],borg:[0,rows(160,7)]
}
const gearRows=Array.from({length:18},(_,i)=>[21+i,41+i])

// Столбец «Заметки» на второй странице. Подпись нужна и на продолжении.
export function gearNoteItems(values){
  return new Map(gearRows.map(([item,note])=>['Текст'+note,values['Текст'+item]]))
}

// Подписи продолжений используют те же пары колонок, что и при заполнении.
export function gearFieldTitle(n){
  for(const [group,[,table]] of Object.entries({gear:[0,gearRows],...implants})){
    const index=table.findIndex(pair=>pair.includes(n))
    if(index<0)continue
    const title=locations[group]||sections[group]
    return title+' · строка '+(index+1)+(table[index][1]===n?' · описание':'')
  }
}

function cyberware(h,gear,values,extra,write){
  const used={}
  for(const {item,n,included,refitted} of gear.lines){
    if(!item.cyber)continue
    const {id,section,parts,base,slots}=item
    for(const part of parts||[section]){
      const box=implants[part]?.[0]
      if(base!==undefined&&box){
        values['Check Box'+box]=true
        if(['eye','arm','leg','link','audio'].includes(id))continue
      }
      const group=part==='chip'?'neural':part==='mono'||section==='borg'?'borg':part
      const label=locations[group]||sections[group]
      const pos=used[group]||0
      const name=amount(item.name,n)
      const data=join(!parts&&item.label,part==='mono'&&base===undefined&&'MonoVision',
        section==='borg'&&box&&locations[part],part==='chip'&&'щепка',
        base!==undefined?'слотов '+gear.capacity[part]:group!=='borg'&&('сл. '+slots*n),
        item.plates&&h.platesOff?'снята':item.skin&&'ОС '+item.skin,
        id==='empCoat'&&'ост. '+(n-h.fbc.spent),
        included&&'ПКТ'+(included<n?' ×'+included:''),refitted&&'перенос ×'+refitted,
        !included&&!refitted&&item.loss&&'ПЧ '+item.loss*n+(item.pair?' за пару':''))
      write(implants[group]?.[1][pos],label,name,data)
      used[group]=pos+1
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
  for(const [zone,key,label,name] of [['head','Head','Голова','Броня Головы'],['body','Body','Тело','Броня Тела']]){
    const layers=[]
    function layer(item,part,n=0,ref=n){
      if(item)layers.push({item,os:durability[part]-h.wear[part],n,ref})
    }
    layer(worn[zone],zone,worn[zone]?.penalty,worn[zone]?.refPenalty)
    layer(skin,'skin'+key,skin?.id==='heavySkin'&&!gear.model&&gear.body<14?2:0)
    if(!h.platesOff)layer(plate,'plate'+key,plate?.plates)
    const best=layers.find(row=>row.os===sp[zone])
    if(!suit&&!best)continue
    values[name]=suit?'ACPA · '+suit.name:best.item.name
    values['ОС_'+label]=suit?suit.protection:sp[zone]
    // Изношенный слой всё ещё штрафует характеристики, даже когда его ОС уже ниже.
    const minus=suit?modifiers(suit.ref,suit.dex,suit.move):
      penalty(Math.max(...layers.map(row=>row.n)),Math.max(...layers.map(row=>row.ref)))
    if(minus)values['Штраф_'+label]=minus
    for(const row of layers)if(suit||row!==best)add(row.item.name,join(label,'ОС '+row.os,penalty(row.n,row.ref),itemDescription(row.item)))
  }
  if(worn.shield){
    values['Щит']=worn.shield.name
    values['ОС_Щит']=sp.shield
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
  const distinct=new Set([...Object.keys(h.mounts),...Object.keys(h.ammo.mags),...Object.keys(h.guns.names)].map(slot=>slot.replace(/:sub$/,'')))
  for(const {item,n} of lines){
    if(!item.skill)continue
    const current=combatWeapon(h,item.key)
    if(!current)continue
    const selected=h.ammo.active[item.key]||1
    const copies=[]
    let spare=0
    if(!item.thrown&&item.caliber)for(let i=1;i<=n;i++){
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
      const modules=mountOptions(h,weapon,slot,true)?.attached.map(m=>m.name).join(', ')
      const count=item.thrown?1:i===spare||copies.length===1?n-copies.length+1:1
      const gun=h.guns.names[slot]
      const name=amount((gun?gunTitle(gun):weapon.name)+(copies.length>1&&count===1?' №'+i:''),count)
      guns.push({weapon,name,ammo,round,note:join(gun&&typeName(gun.type),weapon.bonus&&'атака +1',(weapon.low||item.key.endsWith('.low'))&&'низкое качество',
        item.cyber&&item.label,note,modules,sub===undefined?'':join('подствольный',sub?sub.qty+' '+roundName(sub.key):'ручной учёт'))})
    }
  }
}

function weapons(guns,values,extra){
  guns.forEach(({weapon,name,ammo,round,note},i)=>{
    const row=i*2+1
    const {dice}=damageProfile(weapon,round)
    const damage=weapon.autoOnly?'2к6×1–'+(weapon.autoMax||5):dice?dice+'к6':'—'
    if(i<3){
      values['Оружие '+row]=name
      values['Урон'+row]=damage
      if(ammo!==undefined&&ammo!=='')values['Боеп'+row]=ammo
      values['СКА'+row]=weapon.rof
      if(i<2&&note)values['Оружие '+(row+1)]=note
      if(i===2&&note)extra.push(join('Оружие',name,note))
    }else extra.push(join('Оружие',name,damage,'СКА '+weapon.rof,ammo||ammo===0?'боепр. '+ammo:'',note))
  })
}

export function pdfGear(h,d,values,extra){
  const {gear}=d,active=activeAcpa(h),guns=[],supply=[],style=new Map()
  function write(pair,section,name,data){
    if(pair){
      values['Текст'+pair[0]]=name
      if(data)values['Текст'+pair[1]]=data
    }else extra.push(join(section,name,data))
  }
  let index=0
  const add=(name,data)=>write(gearRows[index++],'Снаряжение',name,data)
  suits(h,active,add,guns,extra)
  if(gear.model)add('ПКТ · '+gear.model.name,join('Биосистема · ПЧ '+h.fbc.bio,'ПКТ · ПЧ '+h.fbc.loss,
    h.fbc.missed&&'пропуск питания ×'+h.fbc.missed,gear.model.tip))
  protection(h,gear,active,values,add)
  personalWeapons(h,gear.lines,guns)
  weapons(guns,values,extra)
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
    }else if(!item.cyber&&!item.zone&&(!item.skill||item.option||item.device)){
      add(amount(item.name,n),join(item.label,included&&'ПКТ',item.pack&&'в запасе '+stock(h,item.key).reserve+' шт.',item.street&&'доз '+doseCount(h.street,h.kit,item.id),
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
}
