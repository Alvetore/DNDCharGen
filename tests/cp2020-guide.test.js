import test from 'node:test'
import assert from 'node:assert/strict'
import {ALL,SAVED,findEntries} from '../book.js'
import {cpGuide,itemKey} from '../cp2020-book.js'
import {article,referenceRows} from '../views.js'
import {roles,skills} from '../cp2020-data.js'
import {skillFactor,trainingCost} from '../cp2020-costs.js'
import {fumbleHint,fumbles,fumbleTable} from '../cp2020-fumbles.js'
import {acquire,ammoOptions,ammoSize,ammoStock,catalog,loadAmmo,spendAmmo} from '../cp2020-market.js'
import {firearm} from '../cp2020-firearms.js'
import {livingRates,rentZones} from '../cp2020-gear.js'
import {vehicleProfile} from '../cp2020-transport.js'
import {calculateCP,changeCP,createCP,readCP} from '../cp2020.js'
import {action,sheet} from '../cp2020-views.js'
import {euMonthly} from '../cp2020-europe-gear.js'
import {euOffences} from '../cp2020-europe.js'
import {agencies} from '../cp2020-nightcity-gear.js'
import {securityLevels} from '../cp2020-nightcity.js'

const {book,sections,sectionOrder,filters}=cpGuide
const entries=[...book.values()]
const entry=path=>book.get('cp2020/'+path)
const search=(query,type=ALL,filter={},saved=new Set())=>findEntries(type,query,filter,saved,cpGuide)
function linked(from,to){
  assert.ok(entry(from).related.includes('cp2020/'+to),from+' → '+to)
  assert.ok(entry(to).related.includes('cp2020/'+from),to+' → '+from)
}

test('CP2020 narrow tables retain every regional price, modifier, offence, ticket chance and security target',()=>{
  const rent=entry('europe/rent').full.split('\n'),law=entry('europe/law').full.split('\n')
  for(const item of euMonthly){
    assert.ok(rent.includes([item.name,...item.rates].join('\t')),item.id)
    const [city,village,industrial]=item.areaRates
    assert.equal(city,1)
    if(village!==1||industrial!==1)assert.ok(rent.includes([item.name,'×'+village,'×'+industrial].join('\t')),item.id)
  }
  for(const [name,codes] of euOffences)assert.ok(law.includes([name,...codes].join('\t')),name)
  const tickets=entry('nightcity/tickets').full.split('\n').slice(0,6).map(s=>s.split('\t'))
  for(const [i,agency] of agencies.entries()){
    assert.equal(tickets[0][i+1],agency.name)
    assert.deepEqual(tickets.slice(1).map(row=>row[i+1]),agency.odds.map(n=>n+'%'))
  }
  const security=entry('nightcity/security').full
  for(const [name,lock,trap,detail] of securityLevels)assert.ok(security.includes([name,lock+'/'+trap,detail].join('\t')),name)
})

test('CP2020 every filter covers its section, all links are unique and old section IDs stay stable',()=>{
  assert.deepEqual(sectionOrder,[0,1,2,3,11,4,5,6,7,8,9,10])
  assert.equal(sections[11],'Мир 2020')
  assert.equal(sections[10],'Евротур')
  assert.equal(new Set(entries.map(e=>e.publication.split(', с.')[0])).size,9)
  for(const e of entries){
    assert.ok(e.key.startsWith('cp2020/'))
    assert.equal(new Set(e.related).size,e.related.length,e.key)
    assert.ok(!e.related.includes(e.key),e.key)
  }
  for(const type of sectionOrder){
    const all=new Set(search('',type))
    for(const [key,,choices] of filters[type]||[]){
      const covered=new Set()
      for(const opt of choices){
        const value=Array.isArray(opt)?opt[0]:opt
        const hits=search('',type,{[key]:value})
        assert.ok(hits.length,sections[type]+' / '+value)
        for(const e of hits)covered.add(e)
      }
      assert.equal(covered.size,all.size,sections[type]+' / '+key)
    }
  }
  assert.deepEqual(filters[2][0][2],['Создание','Навыки','Проверки','Бой','Снаряжение','Рефери'])
  assert.deepEqual(search('Арасака',SAVED,{},new Set(['cp2020/world/arasaka','red/role/solo'])),[entry('world/arasaka')])
})

test('CP2020 action names and Russian book aliases rank the intended article ahead of incidental mentions',()=>{
  for(const [id,queries] of [
    ['rule/round',['Порядок хода','Перезарядка','Сколько действий']],
    ['rule/ammo',['Боеприпасы','Патроны','Цена патронов','Боезапас','Зарядить магазин']],
    ['rule/living',['Расходы на жизнь','Стоимость жизни','Аренда жилья']],
    ['rule/cityRates',['Стоимость проезда','Тарифы связи']],['rule/fashion',['Стили одежды','Множитель стиля']],
    ['rule/housing',['Корпоративное жильё']],['rule/services',['Услуги и доплаты','Плата за доставку']],
    ['rule/chipset',['Чипсет','ЧРЕФ','ЧПАМ','APTR','MRAM']],
    ['rule/chipOptions',['Сжатый чип','Ускоренное чипирование']],
    ['rule/boosters',['Ускорители рефлексов']],['item/c-sandevistan',['Сандевистан','Sandevistan']],
    ['rule/connectors',['Кибертранспорт','Смартган']],['rule/recognition',['Чипы визуальной идентификации']],
    ['rule/fumble',['Таблица сбоев','Критический провал']],['rule/npc',['Быстро и грязно']],
    ['rule/drugs',['Наркотики']],['rule/trauma',['Trauma Team','Вызов Траума Тим']],
    ['world/trauma',['Траума Тим']],['world/arasaka',['Арасака','Arasaka']],
    ['world/slang',['Ронин','Рипердок']],['world/screamsheets',['Скримлисты']],
    ['nightcity/entry',['Найт-Сити','Night City']],['item/g-av-7',['AV-7','АВ-7']],
    ['nightcity/site-c5-10',['Морган Блэкхенд']],['rule/surgery',['Морган Блэкхэнд']]
  ])for(const q of queries)assert.equal(search(q)[0]?.key,entry(id).key,q)
  const chrome=entries.filter(e=>e.publication.startsWith('Chromebook № 1,'))
  assert.equal(chrome.length,335)
  for(const q of ['Хромбук','Chromebook #1','Chromebook'])assert.deepEqual(new Set(search(q)),new Set(chrome),q)
  for(const [query,group] of [['Модная одежда','Мода'],['Специализированное снаряжение','Особая экипировка']]){
    assert.deepEqual(search(query,3),search('',3,{group}))
  }
})

test('CP2020 skills explain the same IP prices as the sheet and roles include ability examples',()=>{
  let advanced=0
  for(const id of Object.keys(skills)){
    const e=entry('skill/'+id)
    assert.ok(e.full&&e.full!==e.brief,id)
    assert.ok(e.related.includes('cp2020/rule/training'),id)
    if(id==='martialArts'||id==='language'){
      assert.match(e.fields['Множитель ОУ'],id==='martialArts'?/×1–4/:/×1–3/)
      assert.ok(!('С +4 на +5' in e.fields))
    }else{
      const factor=skillFactor(id)
      assert.equal(e.fields['Множитель ОУ'],'×'+factor,id)
      assert.equal(e.fields['С +4 на +5'],trainingCost(id,4)+' ОУ',id)
      if(factor>1)advanced++
    }
  }
  assert.equal(advanced,14)
  assert.equal(entry('skill/stealth').fields['С +4 на +5'],'80 ОУ')
  assert.equal(entry('skill/pilotRotor').fields['С +4 на +5'],'120 ОУ')
  assert.deepEqual(search('',1,{stat:'Без характеристики'}),[entry('skill/combatSense')])
  for(const [id,role] of Object.entries(roles)){
    const ability='skill/'+role.skills[0]
    assert.ok(entry('role/'+id).full.includes(entry(ability).full),id)
    linked('role/'+id,ability)
  }
})

test('CP2020 each second d10 face gives the same consequence on the sheet and in the guide',()=>{
  for(const [key,skill,ends] of [
    ['combat','combat',[4,5,6,7,8,10]],['athletics','athletics',[4,7,10]],
    ['tech','basicTech',[4,7,10]],['emp','persuasion',[4,6,10]],['int','awareness',[4,7,10]]
  ]){
    const table=fumbles[key],lines=fumbleTable(table).join('\n')
    assert.ok(entry('rule/fumble').full.includes(lines),key)
    if(key==='combat')assert.ok(entry('rule/automatic').full.includes(lines))
    assert.deepEqual(table.rows.map(([end])=>end),ends)
    for(let n=1;n<=10;n++){
      const row=ends.findIndex(end=>end>=n)
      assert.equal(fumbleHint(skill,n),table.title+' · '+table.rows[row][1])
    }
  }
  assert.match(fumbleHint('juryRig',6),/\+5 к сложности/)
  assert.match(fumbleHint('humanPerception',6),/−4/)
  assert.match(fumbleHint('awareness',7),/−2/)
  for(const id of ['driving','firstAid','ref','tech','int','emp'])assert.match(fumbleHint(id,6),/Рефери/)
})

test('CP2020 difficulty additions affect the roll, invalid values and cancelled rolls spend no luck',t=>{
  const prev=globalThis.document
  t.after(()=>{if(prev===undefined)delete globalThis.document;else globalThis.document=prev})
  const inputs={cpDifficulty:{value:'15'},cpSpend:{value:'2'},cpDifficultyMod:{valueAsNumber:0}}
  globalThis.document={getElementById:id=>inputs[id]}
  const run=(modifier,...faces)=>{
    const h=createCP()
    changeCP(h,'role','techie')
    const d=calculateCP(h),calls=[]
    inputs.cpDifficultyMod.valueAsNumber=modifier
    const result={h,calls}
    action(h,d,{dataset:{action:'cpRoll',value:'basicTech'}},{
      askDice(title,dice,next){
        calls.push(title)
        if(faces.length)next(()=>faces.shift(),true)
      },
      show(_,html){result.html=html},toast(msg){result.error=msg},render(){result.rendered=true}
    })
    return result
  }
  const success=run(6,10,3)
  assert.match(success.calls[0],/СЛ 21/)
  assert.match(success.html,/Успех · 21/)
  assert.match(success.html,/сложность 21 \(15 \+ 6\)/)
  assert.ok(success.rendered)
  assert.equal(success.h.luckSpent,2)
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(success.h))),success.h)
  assert.doesNotMatch(sheet(success.h,calculateCP(success.h),true),/cpDifficultyMod/)
  assert.match(run(7,10,3).html,/Неудача · 21/)
  const failed=run(0,1,6)
  assert.match(failed.html,/\+5 к сложности/)
  assert.match(failed.html,/cp2020\/rule\/fumble/)
  for(const invalid of [-1,0.5,Number.EPSILON,NaN,Number.MAX_SAFE_INTEGER]){
    const result=run(invalid,2)
    assert.match(result.error,/целым числом/)
    assert.equal(result.calls.length,0)
    assert.equal(result.h.luckSpent,0)
  }
  for(const faces of [[],[1],[10]]){
    const result=run(6,...faces)
    assert.equal(result.calls.length,faces.length+1)
    assert.equal(result.h.luckSpent,0)
    assert.ok(!result.html&&!result.rendered)
  }
})

test('CP2020 equipment notes, supporting rules and loadable ammunition are reachable from catalog entries',()=>{
  for(const item of catalog.values()){
    const e=book.get(itemKey(item.id))
    assert.ok(e.brief.trim()&&e.brief!==e.group,e.key)
    assert.ok(e.related.some(k=>k!=='cp2020/rule/income'),e.key)
    if(item.skill)linked('skill/'+item.skill,'item/'+item.id)
    if(item.zones)linked('rule/armor','item/'+item.id)
    for(const id of item.links||[])linked('item/'+item.id,'item/'+id)
    if(item.group==='Боеприпасы')assert.ok(e.related.includes('cp2020/rule/shooting'),e.key)
    for(const id of ammoOptions(item))linked('item/'+item.id,'item/'+id)
  }
  for(const [id,rate] of [['security-scanner','75%'],['motion-sensor','95%'],['poison-detector','85%']]){
    const e=entry('item/g-'+id)
    assert.ok(e.brief.includes(rate)&&e.brief.includes('с. 70'),id)
  }
  linked('item/g-cryo','rule/care')
  linked('item/g-security-scanner','skill/electronicSecurity')
  linked('item/cb-bell-spy-eye','item/cb-bell-ir')
  linked('item/cb-malorian-3516','nightcity/site-c5-10')
  assert.ok(!entry('item/w-hk-mp5').related.includes(itemKey('w-ammo-medium')))
  assert.ok(!entry('item/uk-mpk-20').related.includes(itemKey('uk-mpk-ammo')))
})

test('CP2020 every article is reachable from any other article, even without search',()=>{
  const reverse=new Map(entries.map(e=>[e.key,[]]))
  for(const e of entries){
    const groups=[]
    for(const key of e.related){
      reverse.get(key).push(e.key)
      const {type}=book.get(key)
      if(groups.at(-1)!==type)groups.push(type)
    }
    assert.equal(new Set(groups).size,groups.length,e.key)
  }
  // Достаточно проверить пути от одной вершины и к ней по обратным рёбрам.
  for(const targets of [key=>book.get(key).related,key=>reverse.get(key)]){
    const visited=new Set(['cp2020/role/solo'])
    for(const key of visited)for(const next of targets(key))visited.add(next)
    assert.deepEqual(entries.filter(e=>!visited.has(e.key)).map(e=>e.key),[])
  }
})

test('CP2020 every ammo table link, charge and remainder agrees with loading a single pack on the sheet',()=>{
  const priceList=entry('rule/ammo')
  for(const [name,key] of priceList.cellLinks){
    const item=catalog.get(book.get(key).itemId)
    assert.ok(priceList.full.includes([name,ammoSize(item.id),item.price].join('\t')))
  }
  const items=[...catalog.values()]
  for(const pack of items.filter(i=>i.group==='Боеприпасы')){
    linked('item/'+pack.id,'rule/ammo')
    const card=book.get(itemKey(pack.id))
    const guns=items.filter(i=>ammoOptions(i).includes(pack.id))
    if(!guns.length){
      assert.match(card.fields['Учёт на листе'],/вручную/)
      assert.ok(!card.cellLinks)
      continue
    }
    assert.deepEqual([...card.cellLinks.values()],guns.map(i=>itemKey(i.id)))
    assert.equal(card.full.split('\n').length,guns.length+2)
    for(const [label,key] of card.cellLinks){
      const gun=catalog.get(book.get(key).itemId),{capacity}=firearm(gun)
      const h=createCP()
      acquire(h,gun.id,{free:true})
      acquire(h,pack.id,{free:true})
      const available=()=>ammoStock(h.inventory,pack.id).free
      const count=Math.min(available(),capacity)
      loadAmmo(h,0,pack.id,count)
      const expected=[label,h.inventory[0].load.count+' / '+capacity,available()].join('\t')
      assert.ok(card.full.split('\n').includes(expected),pack.id+' → '+gun.id)
    }
  }
  const h=createCP()
  h.money=40
  acquire(h,'w-sternmeyer-cg13',{free:true})
  const id='w-ammo-rifle'
  acquire(h,id)
  assert.equal(h.money,0)
  loadAmmo(h,0,id,90)
  assert.equal(ammoStock(h.inventory,id).free,10)
  spendAmmo(h,0,3)
  loadAmmo(h,0,id,0)
  assert.equal(ammoStock(h.inventory,id).free,97)
  assert.match(priceList.full,/в запасе будет 97/)
})

test('CP2020 implant options distinguish eyes, ears, hands and feet',()=>{
  for(const [base,option] of [
    ['c-cybereye','c-eye-video'],['c-cybereye','cb-times-square-plus'],['c-cyberaudio','c-sound-editor'],
    ['c-cyberaudio','cb-frequency-switch'],['c-neural-processor','c-tactile-boost'],
    ['c-cyberarm','c-modular-hand'],['c-cyberleg','c-leg-holster'],['c-cyberleg','c-heel-spike'],
    ['c-hand','cb-digits-dart'],['cb-psiberstuff-hand','cb-digits-light'],['c-cyberarm','cb-limblink'],
    ['c-cyberarm','c-hydraulics'],['c-cyberleg','c-hydraulics'],['c-cyberleg','cb-skate-feet'],
    ['c-digital-recorder-link','c-limb-recorder'],['cb-chip-poser','cb-chip-poser-feedback']
  ])linked('item/'+base,'item/'+option)
  for(const [base,option] of [
    ['c-cyberarm','c-leg-holster'],['c-cyberarm','c-foot'],['c-cyberleg','c-artificial-shoulders'],
    ['c-cyberleg','c-popup-gun'],['c-cyberleg','c-hand'],['c-cybereye','cb-optishields']
  ])assert.ok(!entry('item/'+base).related.includes(itemKey(option)),option)
  assert.match(entry('item/c-cyberleg').fields['Ступня (с. 89–90)'],/1 слот из 3.*200 eb/)
  assert.match(entry('item/c-voice-analyzer').brief,/говорит правду/)
  linked('uk/roads','uk/food')
  linked('uk/food','item/uk-eureka')
})

test('CP2020 identical equipment names keep their own book and page in search and related links',()=>{
  for(const [path,name,source1,source2] of [
    ['skill/smg','H&K MPK-9','Основная книга, с. 61','Великобритания, с. 43'],
    ['skill/basicTech','Технический сканер','Основная книга, с. 68','Основная книга, с. 79']
  ]){
    const hits=search(name,3).filter(e=>e.name===name)
    assert.equal(hits.length,2)
    const rows=referenceRows(hits,new Set()),related=article(entry(path).key)
    for(const source of [source1,source2]){
      assert.ok(rows.includes(source),source)
      assert.ok(related.includes('<small>'+source+'</small>'),source)
    }
    assert.equal(related.split('<h4>Снаряжение</h4>').length,2)
  }
})

test('CP2020 living tariffs, accommodation deposits and service supplements link to the right costs',()=>{
  for(const [group,items] of Object.entries(livingRates)){
    const key=group==='metered'?'rule/cityRates':'rule/living'
    for(const i of items){
      linked(key,'item/'+i.id)
      const rate=i.priceText??i.price.toLocaleString('ru-RU')+' eb'
      assert.ok(entry(key).full.includes([i.name,rate,i.unit].join('\t')),i.id)
      assert.ok(entry('item/'+i.id).fields.Цена.endsWith(' / '+i.unit))
    }
  }
  for(const [name,m] of rentZones)assert.ok(entry('rule/living').full.includes(name+'\t×'+m))
  for(const [group,key] of [['Услуги','services'],['Жильё','housing']]){
    const hits=search('',3,{group,edition:'Chromebook № 1'})
    assert.equal(hits.length,key==='services'?39:23)
    for(const hit of hits)linked('rule/'+key,'item/'+hit.itemId)
  }
  for(const [from,to] of [
    ['cb-asf-phone','cb-asf-phone-advance'],['cb-asf-privacy','cb-asf-privacy-deposit'],
    ['cb-sycust-limblite','cb-sycust-chip'],['cb-party-time-plan','cb-party-time-evening'],
    ['cb-security-apartments','cb-security-delivery'],['cb-allfood','cb-allfood-delivery'],
    ['cb-baskin','cb-baskin-risk'],['uk-filter-rent','uk-filter-deposit'],['g-taxi','nc-taxi']
  ])linked('item/'+from,'item/'+to)
  linked('rule/living','europe/rent')
  linked('rule/cityRates','nightcity/services')
  linked('rule/fashion','skill/wardrobe')
  linked('rule/housing','item/cb-asf')
  linked('item/uk-eureka','uk/food')
})

test('CP2020 seven named models keep their own prices and survive a purchase and save',()=>{
  const models=[
    ['toyo-omega',10000,181],['hi-profile',875,184],['av-7',400000,184],['metrocar',2000,185],
    ['avante',24000,185],['v-22f',750000,185],['luxus-14',40000,185]
  ]
  const h=createCP()
  h.money=models.reduce((sum,[,price])=>sum+price,0)
  for(const [model,price,page] of models){
    const id='g-'+model,e=entry('item/'+id)
    assert.equal(e.fields.Цена,price+' eb',model)
    assert.equal(e.publication,'Основная книга, с. '+page)
    assert.equal(acquire(h,id).paid,price)
  }
  assert.equal(h.money,0)
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
  assert.equal(catalog.get('g-video-camera').price,800)
  assert.equal(catalog.get('g-sports-car').price,20000)
  const av=entry('item/g-av-7')
  assert.equal(av.fields.SDP,'50')
  linked('item/g-av-7','skill/pilotAV')
  linked('item/g-av-7','rule/vehicle')
  const v=vehicleProfile(catalog.get('g-v-22f'))
  assert.equal(v.sdp,null)
  assert.equal(v.sp,null)
  assert.ok(!('SDP' in entry('item/g-v-22f').fields))
  for(const item of catalog.values()){
    const profile=vehicleProfile(item)
    if(!profile)continue
    const {fields}=book.get(itemKey(item.id))
    if(profile.skill)linked('item/'+item.id,'skill/'+profile.skill)
    if(profile.sdp!==null)assert.ok(fields.SDP,item.id)
    if(profile.sp!==null)assert.ok(fields.SP,item.id)
    if(profile.speed)assert.ok(fields.Скорость,item.id)
  }
})

test('CP2020 world chronology, corporate profiles and links to the city use the core book',()=>{
  const world=search('',11)
  assert.equal(world.length,30)
  for(const e of world){
    assert.match(e.publication,/^Основная книга, с\. \d+/)
    assert.ok(e.brief&&e.full,e.key)
  }
  const years=[...entry('world/timeline').full.matchAll(/^(\d{4})\t.+$/gm)].map(m=>Number(m[1]))
  assert.deepEqual(years,Array.from({length:31},(_,i)=>1990+i))
  const profiles=search('',11,{group:'Досье корпораций'})
  assert.equal(profiles.length,14)
  for(const e of profiles){
    linked(e.key.slice('cp2020/'.length),'world/companies')
    assert.ok(e.fields['Головной офис']&&e.fields['Крупный акционер'],e.key)
    assert.match(e.full,/Идея для сцены\./)
    for(const key of e.related.filter(k=>k.startsWith('cp2020/nightcity/'))){
      assert.ok(book.get(key).related.includes(e.key),key)
    }
  }
  linked('world/arasaka','nightcity/site-b3-13')
  linked('world/zetatech','item/g-hi-profile')
  linked('world/exchange','greenwar/briefing')
  linked('world/contracts','europe/spies')
})

test('CP2020 each street encounter table covers 01 through 100 exactly once',()=>{
  const tables=entry('rule/encounters').full.split('1к100\t').slice(1)
  assert.equal(tables.length,3)
  for(const [i,table] of tables.entries()){
    const outcomes=[]
    for(const [,lo,hi,text] of table.matchAll(/^(\d+)(?:–(\d+))?\t(.+)$/gm)){
      assert.equal(Number(lo),outcomes.length+1)
      assert.ok(Number(hi??lo)>=Number(lo))
      for(let n=Number(lo);n<=Number(hi??lo);n++)outcomes.push(text)
    }
    assert.equal(outcomes.length,100)
    assert.match(outcomes[72],[/обеденный перерыв/,/под огнём/,/Кровавых Бритв/][i])
  }
  linked('rule/encounters','nightcity/gang-inquisitors')
})
