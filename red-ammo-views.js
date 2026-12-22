import {icon,button,esc} from './views.js'
import {items} from './red-market.js'
import {gunTitle} from './red-gun.js'
import {attackBase} from './red-abilities.js'
import {magazine,stock,damageProfile,rangesFor,rangeBands,shotOutcome,areaAttack,combatWeapon,aimBonus,pellets,shotCost,
  targetingBonus,aimZones,shotZones,permitsSuppression,ammoBonus,powerSlot,powerLeft,weaponRequirement,jamSlot,consumeShot} from './red-ammo.js'
import {faceBase} from './red-reputation.js'
import {streetDrugs,doseCount} from './red-street.js'
import {armorHit} from './red-gear.js'
import {mountView} from './red-mount-views.js'
import {targetTrauma} from './red-trauma-views.js'
import {tarotPrompt} from './red-tarot-views.js'
import {chromeControls} from './red-edgerunner-chrome-views.js'
import {injuries} from './red-trauma.js'

function ammoName(key){
  const round=items.get(key)
  if(!round)return ''
  return round.name+(round.label?' · '+round.label:'')
}
export function supplyInfo(h,item,mode){
  const {spent,loaded,reserve}=stock(h,item.key)
  const left=spent||loaded?`<small>Запас ${reserve} · заряжено ${loaded} · расход ${spent}</small>`:''
  const collect=mode==='play'&&spent&&['basic.arrow','hypoArrow.arrow'].includes(item.key)?
    button('redCollect','Подобрать стрелы','plus','small',item.key):''
  if(mode!=='play'||!reserve)return left+collect
  if(item.caliber==='coating')return left+useButton(item,'coat','Нанести на катану · −1')
  if(item.caliber==='demolition')return left+(item.setup?useButton(item,'setup','Взрывотехника · СЛ 15'):'')+useButton(item,'damage','Урон 6к6 · −1')
  return left+collect
}
const useButton=(item,op,title)=>button('redWeaponUse',title,'dices','small',item.key,'data-op="'+op+'"')
const asiaPop=h=>Object.entries(h.kit).reduce((n,[k,q])=>n+(k.startsWith('asia.')?q:0),0)
// Действия со своим расходом, который не зависит от броска атаки.
export function useBlackWeapon(h,key,op,tools,d){
  const item=items.get(key)
  if(!item||!h.kit[key])return tools.done('Предмет отсутствует.')
  const spend=(id,n)=>{
    if(!(stock(h,id).reserve>=n))return tools.done('Запас исчерпан.')
    h.ammo.spent[id]=(h.ammo.spent[id]||0)+n
    return tools.done()
  }
  if(item.caliber==='demolition'){
    if(!stock(h,key).reserve)return tools.done('Запас исчерпан.')
    if(op==='setup'&&item.setup)return tools.rollRedCheck({base:d.bases.Взрывотехника,title:item.name+' · Взрывотехника',dc:15,
      success:'Подготовка за одно действие.'})
    if(op==='damage')return tools.askDice(item.name,[{count:6,sides:6}],roll=>{
      const dice=Array.from({length:6},()=>roll(6)),total=dice.reduce((sum,n)=>sum+n,0)
      spend(key,1)
      tools.show(item.name,`<div class="diceResult row"><b>${total}</b><div>6к6 · ${dice.join(' + ')}</div></div>
        ${item.id==='tr4'?'<p>Слабое место транспорта · '+total*2+' ПСП.</p>':''}<p>${item.tip}</p>`)
    })
  }
  if(op==='coat'&&item.caliber==='coating'){
    if(!h.kit.weepingReaver)return tools.done('Нужна катана Arasaka Weeping Reaver.')
    return spend(key,1)
  }
  if(op==='heat'&&item.id==='kleaver')return spend('powerPack',3)
  if(op==='recover'&&item.recoverable&&h.ammo.spent[key]){
    if(!--h.ammo.spent[key])delete h.ammo.spent[key]
    return tools.done()
  }
  if(op==='cool'&&item.id==='bubbaBuster'){
    delete h.ammo.mags[magazine(h,item).slot+':heat']
    return tools.done()
  }
  if(op==='clear'&&item.id==='m04'){
    delete h.ammo.mags[jamSlot(h,item)]
    return tools.done()
  }
  if(op==='extract'&&item.id==='engage'){
    const mag=magazine(h,item)
    if(!mag.qty||mag.manual)return tools.done('Нет заряженной ракеты.')
    const round=items.get(mag.key)
    consumeShot(h,{weapon:item,mag,round,cost:1,broken:true})
    tools.done()
    return tools.show(item.name,'<p>Ракета взорвалась с центром на оружии. Ракетница уничтожена.</p>'+damageButton(item,round,0,'Урон · '))
  }
  if(op==='recharge'&&item.power){
    delete h.ammo.mags[powerSlot(h,item)]
    return tools.done()
  }
  if(op==='pulse'&&item.id==='magnaKnuckles'&&powerLeft(h,item)>0){
    h.ammo.mags[powerSlot(h,item)]={key:'',qty:powerLeft(h,item)-1}
    return tools.done('Кибертехника цели СЛ 15. При провале два импланта отключены на минуту.')
  }
  if(op==='face'&&item.id==='overlord'){
    const base=faceBase(h,d).base+1
    return tools.askDice('Разборка · Overlord',[{count:1,sides:10,bonus:base}],roll=>{
      const die=roll(10)
      tools.show('Разборка · Overlord','<div class="diceResult row"><b>'+(base+die)+'</b><div>'+base+' + к10 ('+die+') · +1 учтён</div></div>')
    })
  }
  if(op==='interrogate'&&item.id==='tasmanianClaw'&&combatWeapon(h,key))
    return tools.rollRedCheck({base:d.bases.Допрос+2,title:'Допрос · угроза когтем +2'})
  if(op==='style'&&item.fashionBonus&&(item.id!=='ultraK8'||asiaPop(h)>=3))
    return tools.rollRedCheck({base:d.bases['Гардероб и стиль']+2,title:'Гардероб и стиль · открытое ношение +2'})
  return tools.done('Действие недоступно.')
}
function picker(title,name,options){
  return `<label class="field"><span>${title}</span><span class="select"><select ${name}>${options}</select>${icon('chevron-down',16)}</span></label>`
}
const choice=(value,text,selected=false)=>`<option value="${esc(value)}" ${selected?'selected':''}>${esc(text)}</option>`
function loadedText(weapon,mag){
  if(mag.broken)return 'Уничтожено · восстановление невозможно'
  if(weapon.thrown)return 'Осталось · '+mag.qty
  if(mag.manual)return 'Боеприпасы · ручной учёт'
  if(weapon.id==='fisherKitty')return 'Мини-гарпуны · '+mag.qty+' / '+mag.limit
  if(weapon.battery)return 'Аккумулятор · '+mag.qty+' / '+mag.limit
  const amount=mag.limit?mag.qty+' / '+mag.limit:mag.qty+' стрел'
  const label=mag.initial&&weapon.mag?'При первом выстреле':weapon.mag?'Магазин':'Колчан'
  const mixed=mag.mixed?(weapon.id==='satara'?' · в стволах ':' · в барабане ')+[...new Set(mag.mixed)].map(key=>
    ammoName(key)+' ×'+mag.mixed.filter(k=>k===key).length).join(', '):''
  return label+' · '+amount+(mag.key?' · '+ammoName(mag.key):'')+mixed
}
export function printMagazine(h,weapon,n){
  if(!weapon.caliber&&!weapon.power)return ''
  const prefix=weapon.key+':'
  const slots=new Set([...Object.keys(h.mounts),...Object.keys(h.ammo.mags)])
  const bases=new Set([...slots].filter(slot=>slot.startsWith(prefix)).map(slot=>slot.split(':').slice(0,2).join(':')))
  return [...bases].map(slot=>{
    const label=n>1?'№'+slot.slice(prefix.length)+' · ':''
    const main=Object.hasOwn(h.ammo.mags,slot)?`<small>${label}${loadedText(weapon,magazine(h,weapon,slot))}</small>`:''
    const sub=h.ammo.mags[slot+':sub']
    const extra=sub===undefined?'':`<small>${label}Подствольный магазин · ${sub?sub.qty+' '+ammoName(sub.key):'ручной учёт'}</small>`
    const modes=Object.entries(weapon.modes||{}).map(([id,mode])=>{
      const key=slot+':'+id
      return !slots.has(key)?'':`<small>${label}${mode.name} · ${loadedText(mode,magazine(h,{...mode,parent:weapon.key},key))}</small>`
    }).join('')
    const power=h.ammo.mags[slot+':power']
    return mountView(h,weapon,slot,true)+main+extra+modes+(power?`<small>${label}Аккумулятор · ${power.qty} / ${weapon.power}</small>`:'')
  }).join('')
}
const dodgeInput=`<label class="redDodge">Уклонение цели · РЕФ 8+ или со-процессор
  <input type="number" inputmode="numeric" data-red-dodge placeholder="Вместо СЛ"></label>`
export function readDodge(root){
  const field=root?.querySelector('[data-red-dodge]')
  if(field&&!field.validity.valid)return NaN
  return field?.value?field.valueAsNumber:undefined
}
export function readShotOptions(target){
  const panel=target.closest('.redAmmo')||target.closest('.redGun')?.querySelector('.redAmmo')
  return {
    previous:panel?.querySelector('[data-red-previous]')?.value,
    hot:!!panel?.querySelector('[data-red-hot]:checked'),
    kyudo:!!panel?.querySelector('[data-red-kyudo]:checked'),
    ricochet:!!panel?.querySelector('[data-red-ricochet]:checked'),
    charged:!!panel?.querySelector('[data-red-charged]:checked'),
    drug:panel?.querySelector('[data-red-drug]')?.value
  }
}
function specialControls(h,weapon,round){
  let html=''
  if(weapon.rebuild==='power')html+='<label class="redDeflect"><input type="checkbox" data-red-ricochet>Рикошет · −4, при прицельном только −8</label>'
  if(weapon.rebuild==='tech'){
    const charge=weapon.id==='burya'?'без действия движения':weapon.id==='omaha'?'СКА 2 · до 3 патронов за выстрел':'СКА 1'
    html+='<label class="redDeflect"><input type="checkbox" data-red-charged>Электромагнитный заряд · половина ОС · '+charge+'</label>'
  }
  if(weapon.id==='scatterRatter')html+=picker('Прошлый ход','data-red-previous',
    choice('','Без выстрела или подавление')+choice('single','Одиночный · отличное качество')+choice('auto','Автоогонь · без одиночного'))
  if(weapon.id==='deathwind')html+='<label class="redDeflect"><input type="checkbox" data-red-hot>Перегрев · плохое качество</label>'
  if(weapon.bowString)html+='<label class="redDeflect"><input type="checkbox" data-red-kyudo>Стойка Кюдо · тетива без бонуса, приём учитывайте отдельно</label>'
  if(round?.id==='hypoArrow'||round?.id==='airburst'){
    const n=round.id==='airburst'?3:1
    const doses=streetDrugs.map(({id,name})=>{
      const qty=doseCount(h.street,h.kit,id)
      return qty>=n?choice(id,name+' · '+qty):''
    }).join('')
    html+=picker('Уличный наркотик · расход '+n,'data-red-drug',choice('',n===1?'Без дозы':doses?'Выберите препарат':'Не хватает доз')+doses)
  }
  return html
}
function aimControls(h,weapon,round){
  const zones=aimZones(weapon,round)
  if(!zones.length)return ''
  return `<div class="redLoad">
    ${picker('Прицельная атака · СКОР 1','data-red-aim',zones.map(id=>choice(id,shotZones[id])).join(''))}
    <label class="field"><span>ОС цели в зоне попадания</span><input type="number" min="0" max="999" inputmode="numeric" data-red-aim-sp placeholder="По желанию"></label>
    ${button('redFire','Прицельный · −8','target','small',weapon.key,'data-mode="single" data-aimed="yes"')}
  </div><small>Занимает всё действие.${targetingBonus(h)?' Прицельный модуль даёт +1.':''} Для предмета и ноги берите ОС тела.</small>`
}
// Повтор, второй шанс умных патронов и урон используют зону исходного
// выстрела, даже если на листе уже открыта другая карточка оружия.
const aimData=aim=>aim?`data-aimed="yes" data-zone="${aim.zone}" data-sp="${aim.sp??''}"`:''
export function readAim(target){
  if(target.dataset.aimed!=='yes')return
  const panel=target.closest?.('.redAmmo')
  const zone=panel?.querySelector('[data-red-aim]')?.value??target.dataset.zone
  const field=panel?.querySelector('[data-red-aim-sp]')
  const value=field?.value??target.dataset.sp
  const sp=field&&!field.validity.valid?NaN:value?Number(value):undefined
  return {zone,label:shotZones[zone],sp}
}
function ammoTools(h,d,weapon,mag,n){
  const active=h.ammo.active[weapon.parent||weapon.sharedMagazine||weapon.key]||1
  if(weapon.contact)return '<small>'+loadedText(weapon,mag)+'</small>'
  const copy=n>1&&!weapon.thrown?picker('Экземпляр',`data-red-copy="${weapon.key}"`,
    Array.from({length:n},(_,i)=>{
      const gun=h.guns.names[weapon.key+':'+(i+1)]
      return choice(i+1,'№ '+(i+1)+(gun?' · '+gunTitle(gun):''),active===i+1)
    }).join('')):''
  if(mag.broken)return copy+'<small class="redAlert">'+loadedText(weapon,mag)+'</small>'
  const ammo=mag.choices.map(key=>{
    const round=items.get(key)
    const name=round.name.replace(/боеприпасы/i,'').trim()
    const kind=round.label&&(['shotgun','hurricane','airPistol','projectileSystem'].includes(weapon.id)||['dlcWeapon','toggle','soloWeapon'].includes(weapon.section))?' · '+round.label:''
    const label=name+kind
    const load=choice(key,(weapon.mix?'Заполнить · ':'')+label+' · запас '+stock(h,key).reserve,!mag.mixed&&key===mag.key)
    return weapon.mix?(mag.mixed?.includes(key)?choice('pick:'+key,'Выбрать · '+label,key===mag.key):'')+
      choice('add:'+key,'Добавить 1 · '+label)+load:load
  }).join('')
  const reload=picker(weapon.mag?'Боеприпасы':'Стрелы','data-red-ammo',ammo+
    (weapon.mag?choice('','Разрядить'):'')+choice('manual','Ручной учёт',mag.manual))
  const round=items.get(mag.key),effect=round&&damageProfile(weapon,round).effect
  const auto=rangesFor(weapon,'auto',round)
  const shot=pellets(weapon,round)
  const ranges=shot?[13]:weapon.autoOnly?auto:rangesFor(weapon,'single',round)
  const both=auto&&!weapon.autoOnly
  const distance=picker(weapon.referee?'Дистанция':both?'Дистанция · СЛ одиночного / автоогня':'Дистанция и СЛ','data-red-band',
    ranges.map((dc,i)=>choice(i,rangeBands[i]+' м'+(weapon.referee?'':' · '+dc)+(both?' / '+(shot?13:auto[i]||'—'):''))).join(''))
  const singleCost=shotCost(weapon,'single',mag)
  const fire=weapon.autoOnly?button('redFire','Автоогонь · '+shotCost(weapon,'auto',mag),'target','small primary',weapon.key,'data-mode="auto"'):
    button('redFire',weapon.thrown?'Бросить':weapon.referee?'Пуск · 2 ракеты':singleCost>1?'Выстрел · '+singleCost:'Выстрел','target','small primary',weapon.key,'data-mode="single"')
  const amount=mode=>weapon.id==='teenDreem'?'весь магазин':shotCost(weapon,mode,mag)
  const burst=weapon.id==='microCutie'?'Hypurrburst · весь магазин':'Очередь · 3'
  const charge=weapon.id==='fisherKitty'?'Втянуть гарпуны':'Сменить блок или зарядить за час'
  const support=(weapon.minBody||weapon.recoilBody)>d.effective.ТЕЛО
  const supportText=weapon.id==='deathwind'?'Положение лёжа · ТЕЛО 12+':weapon.prone?'Оружие на креплении или стрельба лёжа':'Оружие на креплении'
  const loading=weapon.thrown||weapon.sharedMagazine?'':copy+mountView(h,weapon,mag.slot)+
    (weapon.battery?button('redReload',charge,'rotate-ccw','small',weapon.key):
      weapon.includedRound&&mag.qty?'<details><summary>Извлечь ракету</summary><small>Ракета взорвётся и уничтожит ракетницу.</small>'+
        useButton(weapon,'extract','Подтвердить извлечение и взрыв')+'</details>':
      mag.choices.length?`<div class="redLoad">${reload}${button('redReload',weapon.mix?'Применить':weapon.mag?'Перезарядить':'Выбрать','rotate-ccw','small',weapon.key)}</div>`:
      weapon.prefilled?'<small>Одноразовый магазин. Перезарядка невозможна.</small>':
      '<small>Купите подходящие боеприпасы на Ночном рынке для автоматического учёта.</small>')
  const loaded=(copy?'№ '+active+' · ':'')+loadedText(weapon,mag)
  const aim=aimControls(h,weapon,round)
  const modes={}
  if(both)modes.Автоогонь=button('redFire','Автоогонь · '+amount('auto'),'target','small',weapon.key,'data-mode="auto"')
  if(auto&&permitsSuppression(weapon))modes.Подавляющий=button('redFire','Подавляющий · '+amount('suppress'),'target','small',weapon.key,'data-mode="suppress"')
  if(weapon.burst)modes.Очередь=button('redFire',burst,'target','small',weapon.key,'data-mode="burst"')
  if(weapon.id==='electroMag'){
    modes.Дробь=button('redFire','Дробь · СЛ13 до 6 м','target','small',weapon.key+':pellets','data-mode="single" data-band="0"')
    if(weapon.slugAuto)modes.Дробь+=button('redFire','Дробь · 4 патрона, Автоогонь','target','small',weapon.key+':pellets','data-mode="auto" data-band="0"')
  }
  if(weapon.id==='fisherKitty'&&mag.qty<=2)modes.Разряд=discharge(weapon,2)+(mag.qty<=1?discharge(weapon,3):'')
  const labels=Object.keys(modes)
  const buttons=labels.length?`<div class="row wrapRow">${Object.values(modes).join('')}</div>`:''
  if(aim)labels.unshift('Прицельный')
  return `<div class="redAmmo" data-gun="${weapon.key}" data-copy="${active}">
    ${loading?`<details class="redMagazine"><summary>${loaded} ${icon('chevron-down',16)}</summary>${loading}</details>`:`<b>${loaded}</b>`}
    ${effect&&effect!==weapon.tip?`<small>${effect}</small>`:''}
    ${support?`<label class="redTraumaSkip"><input type="checkbox" data-red-support>${supportText}</label>`:''}
    ${specialControls(h,weapon,round)}
    ${areaAttack(weapon,round)?'':dodgeInput}
    <div class="redLoad">${distance}${fire}</div>
    ${labels.length?`<details class="redFireModes"><summary>${labels.join(' · ')} ${icon('chevron-down',16)}</summary>${aim}${buttons}</details>`:''}
  </div>`
}
const discharge=(weapon,count)=>button('redDamage','Разряд · '+count+'к6 по ПЗ','zap','small',
  weapon.key,'data-discharge="'+count+'"')
// Кнопки результата переживают перерисовку листа и опустошение магазина.
const shotData=weapon=>(weapon.short?'data-short="yes" ':'')+(weapon.charged?'data-charged="yes" ':'')
function shotWeapon(weapon,aim,data){
  return {...weapon,short:weapon.triple&&data.short==='yes',charged:weapon.rebuild==='tech'&&data.charged==='yes',aimed:!!aim}
}
export function smartRetry(target,d,weapon,dodge){
  const data=target.dataset,round=items.get(data.round),dc=dodge??Number(data.dc)
  const enhanced=round?.id==='enhancedSmart'
  if(!Number.isInteger(dc)||(enhanced?weapon.rebuild!=='smart':(round?.ammoType||round?.id)!=='smart'))return
  const aim=readAim(target)
  const penalty=enhanced?d.penalty+d.trauma.ranged+(aim?8:0):0
  const base=(enhanced?14:10)-penalty
  return {title:round.name,base,dc,shot:{mode:'retry',aim,burst:data.burst==='yes',retryAuto:enhanced&&data.auto==='yes',
    weapon:shotWeapon(weapon,aim,data),round,dc,opposed:dodge!==undefined,penalty}}
}
function damageButton(weapon,round,multiplier=0,label='',burst=false,aim){
  const armored=aim?.sp>0
  const dice=multiplier?2:damageProfile(weapon,round,burst,armored).dice
  if(!dice)return ''
  const damage=(title,vsArmor=armored)=>button('redDamage',title,'dices',label?'wide primary':'small',
    weapon.key,`data-round="${round?.key||''}" data-multiplier="${multiplier}" data-burst="${burst?'yes':'no'}" data-armored="${vsArmor?'yes':'no'}" ${shotData(weapon)}${weapon.kyudo?'data-kyudo="yes"':''} ${aimData(aim)}`)
  return damage(label+dice+'к6'+(multiplier?' ×'+multiplier:''))+
    (aim?.sp===undefined&&!multiplier&&round?.id==='junk'?damage('ОС 1+ · '+Math.max(1,dice-1)+'к6',true):'')
}
// Captain Cuddlefish, Interface, стр. 113. Захват предмета разрешается
// встречной проверкой холодного оружия без патронов и броска урона.
export function snagItem(h,d,weapon,target,tools){
  if(weapon.id!=='cuddlefish')return
  const dc=readDodge(target.closest('.redSnag'))
  if(!Number.isSafeInteger(dc))return tools.done('Укажите результат Уклонения цели.')
  const base=attackBase(d,weapon.skill,weapon)-6+targetingBonus(h)
  tools.rollRedCheck({title:'Выхватить предмет · Уклонение '+dc,base,dc,attack:true,
    success:'Предмет у вас в руках. Бросок урона не нужен.'})
}
export function weaponStats(weapon,mag){
  if(!weapon||mag?.broken)return `<span class="redAlert">${weapon?'Уничтожено':'Недоступно'}</span>`
  const {dice}=damageProfile(shortMagazine(weapon,mag),items.get(mag?.key))
  const damage=weapon.autoOnly?'Авто':dice?dice+'к6':'—'
  const damageLabel=weapon.autoOnly?'Автоогонь · 2к6 × множитель':'Урон · '+damage
  const charge=!mag?'—':mag.manual?'Вручную':mag.limit?mag.qty+'/'+mag.limit:mag.qty
  const label=mag?esc(loadedText(weapon,mag)):'Без боеприпасов'
  return `<b aria-label="${damageLabel}">${damage}</b><b title="${label}" aria-label="${label}">${charge}</b><b aria-label="СКОР · ${weapon.rof||'—'}">${weapon.rof||'—'}</b>`
}
const shortMagazine=(weapon,mag)=>weapon.triple&&mag&&!mag.manual&&mag.qty>0&&mag.qty<3?{...weapon,short:true}:weapon
function blackControls(h,weapon,n,mag){
  if(weapon.modeKey||!weapon.sources?.black||mag?.broken)return ''
  const {id}=weapon
  let html=''
  if(weapon.recoverable&&h.ammo.spent[weapon.key])html+=useButton(weapon,'recover','Подобрать один')
  if(id==='kleaver'&&h.kit.powerPack)html+=useButton(weapon,'heat','Запустить нагрев · −3 блока')
  if(id==='overlord')html+=useButton(weapon,'face','Разборка · модель не узнали +1')
  if(id==='m04'&&h.ammo.mags[jamSlot(h,weapon)])html+=useButton(weapon,'clear','Устранить клин обоих режимов · действие')
  if(id==='tasmanianClaw')html+=useButton(weapon,'interrogate','Угроза · Допрос +2')
  if(weapon.fashionBonus)html+=id==='ultraK8'&&asiaPop(h)<3?'<small>Для бонуса к стилю нужны три вещи Asia Pop.</small>':
    useButton(weapon,'style','Носить открыто · Гардероб и стиль +2')
  if(id==='bubbaBuster'){
    const heat=h.ammo.mags[mag.slot+':heat']?.qty||0
    html+='<small>Выстрелы за минуту · '+heat+' / 3</small>'+(heat?useButton(weapon,'cool','Минута прошла · остудить'):'')
  }
  if(weapon.power){
    const qty=powerLeft(h,weapon)
    if(n>1&&!weapon.caliber)html+=picker('Экземпляр',`data-red-copy="${weapon.key}"`,
      Array.from({length:n},(_,i)=>choice(i+1,'№ '+(i+1),(h.ammo.active[weapon.key]||1)===i+1)).join(''))
    html+='<small>Аккумулятор · '+qty+' / '+weapon.power+'</small>'
    if(id==='magnaKnuckles'&&qty)html+=useButton(weapon,'pulse','Два попадания · разряд')
    if(qty<weapon.power)html+=useButton(weapon,'recharge','Сменить блок или зарядить за час')
  }
  return html?'<div class="row wrapRow">'+html+'</div>':''
}
export function weaponControls(h,d,weapon,n,mag=weapon.caliber?magazine(h,weapon):null){
  const reason=weaponRequirement(h,weapon)
  if(reason)return '<small class="redAlert">'+reason+'</small>'
  const round=items.get(mag?.key)
  const skill=weapon.rocketMode&&round?.caliber==='rocket'?'Тяжёлое оружие':weapon.skill
  const base=attackBase(d,skill,weapon)+(mag?aimBonus(h,weapon)+ammoBonus(round,'single'):0)
  const quick=!weapon.autoOnly&&!weapon.referee&&!weapon.thrown&&!mag?.broken&&!(weapon.minBody>d.effective.ТЕЛО)&&
    !(weapon.recoilBody>d.effective.ТЕЛО)&&!['airburst','hypoArrow'].includes(round?.id)&&!['scatterRatter','deathwind'].includes(weapon.id)&&!weapon.bowString
  const parts=weapon.id==='chainknife'?['motor']:weapon.id==='umbrella'?['melee']:
    mag&&!weapon.parent&&!weapon.sharedMagazine&&!weapon.exotic?['sub','blade','shockBayonet','hypoBayonet']:[]
  parts.push(...Object.keys(weapon.modes||{}))
  const extra=parts.map(part=>{
    const other=combatWeapon(h,weapon.key+':'+part)
    if(other?.modeKey){
      const subtitle=[other.name,other.skill,other.dice?other.dice+'к6':'',other.rof&&'СКОР '+other.rof].filter(Boolean).join(' · ')
      return `<details class="redAccessory" data-red-panel="mode:${esc(other.key)}"><summary>${esc(subtitle)} ${icon('chevron-down',16)}</summary>
        ${other.tip!==weapon.tip?`<small>${esc(other.tip)}</small>`:''}${weaponControls(h,d,other,1)}</details>`
    }
    return other?`<div class="redAccessory"><strong>${other.name}</strong>${weaponControls(h,d,other,1)}</div>`:''
  }).join('')
  // Быстрый бросок вне .redAmmo не читает ни дистанцию, ни уклонение.
  return `<div class="redGun">${mag?ammoTools(h,d,weapon,mag,n):''}${quick?`<div class="row redAttack">
    ${button('redAttack',(mag&&!weapon.contact?'Без СЛ и уклонения · ':'Атака ')+base,'target','small',weapon.key)}
    ${damageButton(shortMagazine(weapon,mag),round)}
    </div>`:''}${blackControls(h,weapon,n,mag)}${extra}${weapon.chromeTarget?chromeControls(h,weapon):''}
    ${weapon.id==='cuddlefish'?`<div class="redSnag redLoad">
      <label class="field"><span>Уклонение цели · до 10 м</span><input type="number" inputmode="numeric" data-red-dodge required></label>
      ${button('redSnag','Выхватить · −6','target','small',weapon.key)}
    </div>`:''}</div>`
}
export function shotResult(shot,total){
  const {round,weapon,mode,band,rangeDC,mag,cost,opposed,aim}=shot
  const {dice,effect,retry,scatter,multiplier}=shotOutcome(shot,total)
  const second=round?.id==='enhancedSmart'?14:10
  const applies=shot.dc===undefined||total>shot.dc||scatter||weapon.id==='shrieker'||weapon.modeKey==='sound'
  const adjust=(shot.bonus||0)-(shot.ammoMod||0)
  const chooseAgain=['deathwind','scatterRatter','grad'].includes(weapon.id)||weapon.modeKey==='scrap'||shot.locked||weapon.bowString||shot.ricochet||weapon.charged||shot.recoil||['airburst','hypoArrow'].includes(round?.id)
  const ammo=mode==='retry'?'Второй шанс без расхода патрона':mag.manual?'Ручной учёт боеприпасов':
    weapon.thrown?'Осталось · '+(mag.qty-cost):
    weapon.id==='fisherKitty'?'Мини-гарпуны · осталось '+(mag.qty-cost)+' / '+mag.limit:
    weapon.battery?'Аккумулятор · осталось '+(mag.qty-cost)+' / '+mag.limit:
    `${ammoName(round.key)} · −${cost} шт. · осталось ${mag.qty-cost}${weapon.mag?' в магазине':''}`
  return `<p>${ammo}</p>
    ${aim?`<p>${aim.label} · ${mode==='retry'?'повтор с основой '+second:'прицельный выстрел −8, СКОР 1'}</p>`:''}
    ${shot.penalty?`<p>Штрафы первой атаки −${shot.penalty} учтены в основе.</p>`:''}
    ${shot.ricochet?`<p>Рикошет · ${aim?'без дополнительного штрафа':'−4 учтено в основе'}.</p>`:''}
    ${weapon.charged?`<p>Заряд · СКА ${weapon.rof}, половина ОС. Выстрел сквозь ${weapon.id==='nekomata'?'тонкое или толстое':'тонкое'} укрытие без урона укрытию.${weapon.id==='omaha'?' Заряд сохранён до конца хода.':''}</p>`:''}
    ${weapon.id==='grad'?'<p>Перед следующим выстрелом требуется действие на затвор.</p>':''}
    ${shot.recoil?`<div class="redTrauma"><p class="redAlert">Отдача · ${injuries.get(shot.recoil).name.toLowerCase()} у стрелка.</p>
      <input type="hidden" data-red-trauma="injury" value="${shot.recoil}">${button('redTrauma','Записать травму стрелку','plus','small','add')}</div>`:''}
    ${aim?.sp!==undefined&&applies&&round?.key==='paintball.acid'?`<p>ОС головы ${aim.sp} → ${Math.max(0,aim.sp-1)}</p>`:''}
    ${shot.power?`<p>Заряд рельсотрона · ${shot.power-1} / 8</p>`:shot.power===0?'<p>Блок разряжен. Обычная атака винтовкой.</p>':''}
    ${shot.broken?`<p class="redAlert">${weapon.id==='engage'?'Ракета взрывается с центром на оружии. ':''}Оружие уничтожено${weapon.id==='teenDreem'?' огнём очереди':''}.</p>`:''}
    ${shot.jam?'<p class="redAlert">Оружие заклинило. На устранение нужно действие.</p>':''}
    ${adjust?`<p>Приспособления и оптика · +${adjust} учтено в основе.</p>`:''}
    ${shot.ammoMod?`<p>Боеприпасы · ${shot.ammoMod>0?'+':''}${shot.ammoMod} учтено в основе.</p>`:''}
    ${shot.dodgePenalty?`<p>Уклонение цели −${shot.dodgePenalty}${opposed?' учтено':''}.</p>`:''}
    ${shot.drug?`<p>${shot.drug.name} · потрачено доз ${shot.doses}.</p>`:''}
    ${effect&&applies?`<p>${effect}</p>`:''}
    ${scatter&&!(shot.broken&&weapon.id==='engage')?'<p>Рефери определяет точку взрыва при промахе.</p>':''}
    ${areaAttack(weapon,round)&&!retry&&!weapon.referee?`<p>${pellets(weapon,round)?shot.ricochet?'До поверхности 6 м, разлёт от неё до 6 м в новом направлении.':'Один бросок на все видимые цели впереди в пределах 6 м.':'Один бросок на область взрыва 10 × 10 м.'} При РЕФ 8+ или с со-процессором можно уклоняться индивидуально.</p>`:''}
    ${retry?(areaAttack(weapon,round)||aim?.zone==='vehicle'?'':dodgeInput)+button('redSmart','Второй шанс · основа '+second,'dices','wide',weapon.key,`data-round="${round.key}" data-dc="${rangeDC}" data-burst="${shot.burst?'yes':'no'}" data-auto="${mode==='auto'?'yes':'no'}" ${shotData(weapon)}${aimData(aim)}`):''}
    ${dice?damageButton(weapon,round,multiplier,weapon.referee?'Урон ракеты · ':'Урон · ',shot.burst,aim):''}
    ${weapon.id==='rodeo'&&mode==='auto'&&total-shot.dc>2?
      '<p>Для ×3 пройдите проверку «Короткоствольное оружие» СЛ15.</p>'+damageButton(weapon,round,3,'При успехе СЛ15 · '):''}
    ${mode==='retry'||opposed||retry||shot.broken||shot.jam||weapon.referee||chooseAgain?button('close','Готово','check','wide'):
      button('redFire',aim?'Следующий прицельный выстрел':band===undefined?'Ещё без СЛ и уклонения':'Следующая атака','target','wide',weapon.key,`data-mode="${mode}" ${shot.supported?'data-supported="yes"':''} ${band===undefined?'':'data-band="'+band+'"'} ${aimData(aim)}`)}`
}
function aimedDamage(aim,weapon,round,total){
  const {zone,label,sp}=aim
  const doubled=zone==='head'||zone==='vehicle'
  let html=`<p>${label}${doubled?' · ×2 после брони':''}</p>`
  if(sp!==undefined){
    const hit=armorHit(weapon.charged?Math.ceil(sp/2):sp,total,round?.id==='piercing'?'piercing':'normal',doubled)
    if(hit.damage&&round?.id==='piercing')hit.wear=Math.min(sp,2)
    if(round?.id==='rubber'||weapon.id==='taser'||weapon.noWear)hit.wear=0
    if(weapon.id==='needler')hit.wear=Math.min(sp,4)
    html+=`<p>Поглощено ${hit.absorbed} · <strong>урон после брони ${hit.damage} ${zone==='vehicle'?'ПСП':'ПЗ'}</strong> · ОС ${sp} → ${sp-hit.wear}</p>`
    if(!hit.damage)return html
  }
  const effect=zone==='item'?'цель роняет выбранный предмет перед собой.':
    zone==='leg'?'перелом ноги, если осталась целая нога. Новая травма наносит ещё '+(weapon.rebuild==='power'?10:5)+' урона напрямую по ПЗ.':''
  return html+(effect?`<p>${sp===undefined?'При пробитии брони':'Броня пробита'} · ${effect}</p>`:'')
}
export function rollDamage(d,weapon,target,askDice,show){
  if(weapon.bowString&&target.dataset.kyudo==='yes')weapon={...weapon,kyudo:true,dice:items.get(weapon.key).dice}
  const round=items.get(target.dataset.round)
  const aim=readAim(target)
  weapon=shotWeapon(weapon,aim,target.dataset)
  const multiplier=Number(target.dataset.multiplier)||0
  const burst=target.dataset.burst==='yes'
  const shock=weapon.id==='fisherKitty'&&[2,3].includes(Number(target.dataset.discharge))
  const profile=shock?{dice:Number(target.dataset.discharge),direct:true,effect:'Разряд наносит урон напрямую по ПЗ.'}:
    damageProfile(weapon,round,burst,target.dataset.armored==='yes')
  const count=multiplier?2:profile.dice
  if(!count)return
  askDice(weapon.name+' · урон',[{count,sides:6}],roll=>{
    const values=Array.from({length:count},()=>roll(6))
    const total=values.reduce((sum,n)=>sum+n,0)*(multiplier||1)
    const bonus=!profile.direct&&d.training.active.weakness
    const fives=round?.id==='rupture'||d.street?.redLace&&weapon.skill==='Холодное оружие'
    const crit=profile.critical&&aim?.zone!=='vehicle'&&values.filter(n=>n>=(fives?5:6)).length>=2
    const zone=aim?.zone==='head'?'head':'body'
    const power=weapon.rebuild==='power'
    // У Mono-Guard то же правило второй травмы, что у экспансивных боеприпасов.
    const injury=targetTrauma(weapon.id==='monoGuard'?'expanding':round?.id,aim?zone:undefined,power)
    show(weapon.name+' · урон',`<div class="diceResult row" role="status"><b>${total}</b>
      <div>${count}к6 · (${values.join(' + ')})${multiplier?' × '+multiplier:''}</div></div>
      ${profile.effect?`<p>${profile.effect}</p>`:''}
      ${weapon.charged?'<p>Электромагнитный заряд · половина ОС с округлением вверх.</p>':''}
      ${aim?aimedDamage(aim,weapon,round,total):''}
      ${bonus?`<p>Если это первое попадание за раунд, урон до брони <b>${total+bonus}</b> (Выявление слабости +${bonus}).</p>`:''}
      ${bonus&&aim?.sp!==undefined?aimedDamage(aim,weapon,round,total+bonus):''}
      ${crit?tarotPrompt(d.tarot,values,'<p class="redAlert">Критическая травма · '+(power?10:5)+' дополнительного урона напрямую по ПЗ цели.</p>'+injury,areaAttack(weapon,round),total):''}
      ${shock?discharge(weapon,count):damageButton(weapon,round,multiplier,'Бросить ещё · ',burst,aim)}`)
  })
}
