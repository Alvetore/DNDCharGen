import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed,roles} from '../red.js'
import {items} from '../red-market.js'
import {itemDescription} from '../red-descriptions.js'
import {changePurchase} from '../red-gear.js'
import {transfer} from '../red-fbc.js'
import {buyAcpa,pilotAcpa} from '../red-acpa.js'
import {templateKit} from '../red-template-gear.js'
import {pdfGear} from '../red-pdf-gear.js'

function buy(...keys){
  const h=createRed()
  h.money=999999
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
function fill(h){
  const values={},extra=[]
  const before=structuredClone(h)
  pdfGear(h,calculateRed(h),values,extra)
  assert.deepEqual(h,before)
  for(const [name,value] of Object.entries(values)){
    if(name.startsWith('Check Box'))assert.equal(value,true)
    else assert.ok(typeof value==='string'&&value.trim()||Number.isFinite(value),name)
    assert.doesNotMatch(String(value),/undefined|NaN|\[object Object\]/)
  }
  return {values,extra:extra.join('\n')}
}

test('RED PDF leaves all empty slots editable and preserves zero cash and personal notes',()=>{
  const h=createRed()
  Object.assign(h,{money:0,weapons:'Клинок\nСтрелы',armor:'Запасной шлем',gear:'Записная книжка',implants:'Починить глаз'})
  const {values,extra}=fill(h)
  assert.deepEqual(values,{'Деньги':'0 eb','Стиль':'Остаток на стиль · 800 eb'})
  for(const text of ['Клинок','Стрелы','Запасной шлем','Записная книжка','Починить глаз'])assert.ok(extra.includes(text))
})

test('RED PDF uses remaining armor, both penalty types and the depleted shield',()=>{
  const h=buy('hybridMetalgear.body','kevlar.head','shield','subdermal')
  Object.assign(h.wear,{body:1,skinHead:2,shield:10})
  const {values:v}=fill(h)
  assert.equal(v['Броня Головы'],'Подкожная броня')
  assert.equal(v.ОС_Голова,9)
  assert.equal(v['Броня Тела'],items.get('hybridMetalgear.body').name)
  assert.equal(v.ОС_Тело,items.get('hybridMetalgear.body').sp-1)
  assert.equal(v.Штраф_Тело,'РЕФ−3 ЛВК/СКО−4')
  assert.equal(v.ОС_Щит,0)
  assert.equal(v.Текст132,'Подкожная броня')
  assert.equal(v.Текст21,'Кевлар')
  assert.equal(v.Текст41,'Голова · ОС 7 · '+itemDescription(items.get('kevlar.head')))
  h.wear.body=10
  const worn=fill(h).values
  assert.equal(worn['Броня Тела'],'Подкожная броня')
  assert.equal(worn.Штраф_Тело,'РЕФ−3 ЛВК/СКО−4')
})

test('RED PDF keeps the selected copy first, mounted and secondary magazines, spent rounds, overflow and notes',()=>{
  const h=buy('assault.normal','assault.normal','subLauncher.assault','extended.assault',
    'basic.rifle','basic.rifle','smoke.grenade','blade.normal','heavyBlade.high')
  h.mounts['assault.normal:2']=['extended','subLauncher']
  h.ammo.active['assault.normal']=2
  h.ammo.mags={'assault.normal:1':null,'assault.normal:2':{key:'basic.rifle',qty:12},
    'assault.normal:2:sub':{key:'smoke.grenade',qty:1}}
  h.ammo.spent['basic.rifle']=3
  const {values:v,extra}=fill(readRed(h))
  assert.equal(v['Оружие 1'],'Штурмовая винтовка №2')
  assert.equal(v.Боеп1,'12/35')
  assert.equal(v.Урон1,'5к6')
  assert.equal(v.СКА1,1)
  assert.match(v['Оружие 2'],/Базовые/)
  assert.equal(v['Оружие 3'],'Штурмовая винтовка №1')
  assert.equal(v.Боеп3,'ручн.')
  assert.equal(v['Оружие 5'],'Среднее холодное оружие')
  assert.match(v['Оружие 2'],/подствольный · 1 Дымовые/)
  assert.match(extra,/Тяжёлое холодное оружие.*атака \+1/)
  assert.match(v.Боеприпасы,/запас 5 · заряжено 12 · расход 3/)
})

test('RED PDF distinguishes automatic first load, a mixed cylinder, batteries, pellets and auto-only damage',()=>{
  const h=buy('shotgun.normal','basic.shot','multiAmmo','basic.veryHeavy','fire.veryHeavy','victoria')
  h.ammo.mags['multiAmmo:1']={key:'basic.veryHeavy',qty:3,mixed:['basic.veryHeavy','fire.veryHeavy','fire.veryHeavy']}
  const {values:v}=fill(readRed(h))
  assert.equal(v.Боеп1,'до 4')
  assert.equal(v.Урон1,'3к6')
  assert.match(v['Оружие 2'],/автозарядка/)
  assert.match(v.Боеп3,/^3\//)
  assert.match(v['Оружие 4'],/барабан.*Зажигательные.*×2/)
  assert.equal(v.Урон5,'2к6×1–5')
  const {values:b}=fill(buy('taser'))
  assert.match(b['Оружие 2'],/аккумулятор/)
})

test('RED PDF uses actual left/right field pairs, including the irregular last left arm rows',()=>{
  const h=buy('eye.eyeL','eye.eyeR','image.eyeL-eyeR','target.eyeR','arm.armL',
    'hand.armL','knuckles.armL','claws.armL','scratch.armL','leg.legL','leg.legR','jump.legL-legR',
    'audio','hearing','link','socket','skillChip.Восприятие','monitor','nose','pocket')
  const {values:v}=fill(h)
  for(const id of [16,18,19,20,21,22,23])assert.equal(v['Check Box'+id],true)
  assert.equal(v['Check Box17'],undefined)
  assert.equal(v.Текст62,'Усиленный слух')
  assert.equal(v.Текст68,v.Текст92)
  assert.equal(v.Текст69,'Прицельный модуль')
  assert.equal(v.Текст98,'Стандартная кисть')
  assert.equal(v.Текст100,'Большие костяшки')
  assert.equal(v.Текст102,'Когти')
  assert.equal(v.Текст103,'Царапки')
  assert.match(v.Текст104,/ПЧ 7/)
  assert.match(v.Текст105,/ПЧ 2/)
  assert.equal(v.Текст106,v.Текст112)
  assert.equal(v.Текст106,'Усилитель прыжка')
  assert.equal(v.Текст82,'Разъём для щепок')
  assert.equal(v.Текст84,'Щепка навыка')
  assert.match(v.Текст85,/Восприятие/)
  assert.equal(v.Текст118,'Назальные фильтры')
  assert.equal(v.Текст132,'Подкожный карман')
  assert.equal(v.Текст146,'Биомонитор')
})

test('RED PDF differentiates a flesh option, extra limbs, MonoVision, dropped plates and stored bodies',()=>{
  const h=buy('claws.armR')
  const bare=fill(h).values
  assert.equal(bare.Текст74,'Когти')
  assert.equal(bare['Check Box17'],undefined)
  assert.equal(transfer(h,'spyder'),'')
  const spider=fill(h)
  assert.ok(Object.values(spider.values).includes('Kiroshi MonoVision'))
  assert.equal(spider.values['Check Box16'],undefined)
  assert.equal(spider.values['Check Box19'],undefined)
  assert.match(spider.extra,/Четвёртая рука · Грейферная рука/)
  assert.match(spider.extra,/Снятые импланты · Когти/)
  assert.equal(transfer(h,'dragoon'),'')
  assert.equal(fill(h).values.ОС_Тело,15)
  h.platesOff=true
  const dropped=fill(h)
  assert.equal(dropped.values.ОС_Тело,undefined)
  assert.match(dropped.extra,/Запасной корпус ПКТ · Militech «Паук 2.0»/)
  assert.match(dropped.values.Текст139,/снята/)
})

test('RED PDF keeps ACPA onboard gear separate from the pilot and applies factory weapon upgrades',()=>{
  const h=buy('link','plugs','plugs','lightJack.body','pistol.normal')
  assert.equal(buyAcpa(h,'nyx'),'')
  h.acpa.suits[0].wear=2
  h.acpa.suits[0].damage=3
  assert.equal(pilotAcpa(h,0),'')
  const {values:v,extra}=fill(h)
  assert.equal(v.ОС_Тело,14)
  assert.equal(v.ОС_Голова,14)
  assert.match(v['Броня Тела'],/ACPA/)
  assert.match(v.Текст41,/ПЗ 25\/28/)
  assert.ok(Object.values(v).includes('Лёгкий арморджек'))
  assert.equal(v.Урон1,'6к6')
  assert.equal(v.Боеп1,'ручн.')
  assert.match(v['Оружие 2'],/магазин 12/)
  assert.equal(v['Оружие 5'],'Средний пистолет')
  assert.equal(v['Check Box16'],undefined)
  assert.match(extra,/бортовые импланты · ПНВ/)
  assert.equal(pilotAcpa(h,-1),'')
  const outside=fill(h)
  assert.equal(outside.values.ОС_Тело,11)
  assert.equal(outside.values['Оружие 1'],'Средний пистолет')
  assert.match(outside.extra,/бортовое оружие · Снайперская винтовка/)
})

test('RED PDF uses all 18 equipment rows without spilling into unrelated fields',()=>{
  const keys=['agent','airhypo','binoculars','rope','camera','grapple','bugs','recorder','drum','tape','amp',
    'computer','suit','cryo','pump','scanner','multitool','boost','torch','generic.g2','generic.g2']
  const h=buy(...keys)
  h.street.spent.boost=1
  const {values:v,extra}=fill(h)
  assert.equal(v.Текст21,'Агент')
  assert.equal(v.Текст41,itemDescription(items.get('agent')))
  assert.match(v.Текст41,/\+2 к Поиску информации/)
  assert.equal(v.Текст38,'Буст')
  assert.equal(v.Текст58,'доз 0 · '+itemDescription(items.get('boost')))
  assert.equal(v.Текст39,undefined)
  assert.equal(extra,'Снаряжение · Фонарь · '+itemDescription(items.get('torch')))
  assert.match(v.Стиль,/Generic Chic · Куртка ×2/)
  assert.match(v.Стиль,/700 eb/)
  for(const role of Object.keys(roles)){
    const hero=createRed()
    hero.kit=templateKit(role).kit
    const sheet=fill(hero)
    assert.equal(sheet.values.ОС_Голова,11)
    assert.equal(sheet.values.ОС_Тело,11)
    if(role==='solo'){
      assert.equal(sheet.extra,'')
      assert.match(sheet.values.Боеприпасы,/Очень тяжёлый пистолет ×30.*Винтовка ×70/)
    }
  }
})
