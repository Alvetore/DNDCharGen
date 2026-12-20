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
    if(name.startsWith('Флажок '))assert.equal(value,true)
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
  assert.equal(v['Броня_голова'],'Подкожная броня')
  assert.equal(v.ОС_броня_голова,9)
  assert.equal(v['Броня_тело'],items.get('hybridMetalgear.body').name)
  assert.equal(v.ОС_броня_тело,items.get('hybridMetalgear.body').sp-1)
  assert.equal(v.Штраф_броня_тело,'РЕФ−3 ЛВК/СКО−4')
  assert.equal(v.ОС_щит,0)
  assert.equal(v.Внешние_импланты_1,'Подкожная броня')
  assert.equal(v.Снаряжение_1,'Кевлар')
  assert.equal(v.Заметки_снаряжение_1,'Голова · ОС 7 · '+itemDescription(items.get('kevlar.head')))
  h.wear.body=10
  const worn=fill(h).values
  assert.equal(worn['Броня_тело'],'Подкожная броня')
  assert.equal(worn.Штраф_броня_тело,'РЕФ−3 ЛВК/СКО−4')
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
  assert.equal(v['Оружие_1'],'Штурмовая винтовка №2')
  assert.equal(v.Боепр_оружие_1,'12/35')
  assert.equal(v.Урон_оружие_1,'5к6')
  assert.equal(v.СКОР_оружие_1,1)
  assert.match(v['Заметки_оружие_1'],/Базовые/)
  assert.equal(v['Оружие_2'],'Штурмовая винтовка №1')
  assert.equal(v.Боепр_оружие_2,'ручн.')
  assert.equal(v['Оружие_3'],'Среднее холодное оружие')
  assert.match(v['Заметки_оружие_1'],/подствольный · 1 Дымовые/)
  assert.match(extra,/Тяжёлое холодное оружие.*атака \+1/)
  assert.match(v.Боеприпасы,/запас 5 · заряжено 12 · расход 3/)
})

test('RED PDF distinguishes automatic first load, a mixed cylinder, batteries, pellets and auto-only damage',()=>{
  const h=buy('shotgun.normal','basic.shot','multiAmmo','basic.veryHeavy','fire.veryHeavy','victoria')
  h.ammo.mags['multiAmmo:1']={key:'basic.veryHeavy',qty:3,mixed:['basic.veryHeavy','fire.veryHeavy','fire.veryHeavy']}
  const {values:v}=fill(readRed(h))
  assert.equal(v.Боепр_оружие_1,'до 4')
  assert.equal(v.Урон_оружие_1,'3к6')
  assert.match(v['Заметки_оружие_1'],/автозарядка/)
  assert.match(v.Боепр_оружие_2,/^3\//)
  assert.match(v['Заметки_оружие_2'],/барабан.*Зажигательные.*×2/)
  assert.equal(v.Урон_оружие_3,'2к6×1–5')
  const {values:b}=fill(buy('taser'))
  assert.match(b['Заметки_оружие_1'],/аккумулятор/)
})

test('RED PDF uses actual left/right field pairs, including the last left arm rows',()=>{
  const h=buy('eye.eyeL','eye.eyeR','image.eyeL-eyeR','target.eyeR','arm.armL',
    'hand.armL','knuckles.armL','claws.armL','scratch.armL','leg.legL','leg.legR','jump.legL-legR',
    'audio','hearing','link','socket','skillChip.Восприятие','monitor','nose','pocket')
  const {values:v}=fill(h)
  for(const id of [14,15,16,9,11,12,10])assert.equal(v['Флажок '+id],true)
  assert.equal(v['Флажок 13'],undefined)
  assert.equal(v.Опция_кибераудио_1,'Усиленный слух')
  assert.equal(v.Опция_правый_глаз_1,v.Опция_левый_глаз_1)
  assert.equal(v.Опция_правый_глаз_2,'Прицельный модуль')
  assert.equal(v.Опция_левая_рука_1,'Стандартная кисть')
  assert.equal(v.Опция_левая_рука_2,'Большие костяшки')
  assert.equal(v.Опция_левая_рука_3,'Когти')
  assert.equal(v.Опция_левая_рука_4,'Царапки')
  assert.match(v.Данные_опция_левая_рука_3,/ПЧ 7/)
  assert.match(v.Данные_опция_левая_рука_4,/ПЧ 2/)
  assert.equal(v.Опция_правая_нога_1,v.Опция_левая_нога_1)
  assert.equal(v.Опция_правая_нога_1,'Усилитель прыжка')
  assert.equal(v.Опция_нейролинк_1,'Разъём для щепок')
  assert.equal(v.Опция_нейролинк_2,'Щепка навыка')
  assert.match(v.Данные_опция_нейролинк_2,/Восприятие/)
  assert.equal(v.Внутренние_импланты_1,'Назальные фильтры')
  assert.equal(v.Внешние_импланты_1,'Подкожный карман')
  assert.equal(v.Стилевые_киберимпланты_1,'Биомонитор')
})

test('RED PDF differentiates a flesh option, extra limbs, MonoVision, dropped plates and stored bodies',()=>{
  const h=buy('claws.armR')
  const bare=fill(h).values
  assert.equal(bare.Опция_правая_рука_1,'Когти')
  assert.equal(bare['Флажок 13'],undefined)
  assert.equal(transfer(h,'spyder'),'')
  const spider=fill(h)
  assert.ok(Object.values(spider.values).includes('Kiroshi MonoVision'))
  assert.equal(spider.values['Флажок 14'],undefined)
  assert.equal(spider.values['Флажок 16'],undefined)
  assert.match(spider.extra,/Четвёртая рука · Грейферная рука/)
  assert.match(spider.extra,/Снятые импланты · Когти/)
  assert.equal(transfer(h,'dragoon'),'')
  assert.equal(fill(h).values.ОС_броня_тело,15)
  h.platesOff=true
  const dropped=fill(h)
  assert.equal(dropped.values.ОС_броня_тело,undefined)
  assert.match(dropped.extra,/Запасной корпус ПКТ · Militech «Паук 2.0»/)
  assert.match(dropped.values.Данные_внешние_импланты_1,/снята/)
})

test('RED PDF keeps ACPA onboard gear separate from the pilot and applies factory weapon upgrades',()=>{
  const h=buy('link','plugs','plugs','lightJack.body','pistol.normal')
  assert.equal(buyAcpa(h,'nyx'),'')
  h.acpa.suits[0].wear=2
  h.acpa.suits[0].damage=3
  assert.equal(pilotAcpa(h,0),'')
  const {values:v,extra}=fill(h)
  assert.equal(v.ОС_броня_тело,14)
  assert.equal(v.ОС_броня_голова,14)
  assert.match(v['Броня_тело'],/ACPA/)
  assert.match(v.Заметки_снаряжение_1,/ПЗ 25\/28/)
  assert.ok(Object.values(v).includes('Лёгкий арморджек'))
  assert.equal(v.Урон_оружие_1,'6к6')
  assert.equal(v.Боепр_оружие_1,'ручн.')
  assert.match(v['Заметки_оружие_1'],/магазин 12/)
  assert.equal(v['Оружие_3'],'Средний пистолет')
  assert.equal(v['Флажок 14'],undefined)
  assert.match(extra,/бортовые импланты · ПНВ/)
  assert.equal(pilotAcpa(h,-1),'')
  const outside=fill(h)
  assert.equal(outside.values.ОС_броня_тело,11)
  assert.equal(outside.values['Оружие_1'],'Средний пистолет')
  assert.match(outside.extra,/бортовое оружие · Снайперская винтовка/)
})

test('RED PDF uses all 18 equipment rows without spilling into unrelated fields',()=>{
  const keys=['agent','airhypo','binoculars','rope','camera','grapple','bugs','recorder','drum','tape','amp',
    'computer','suit','cryo','pump','scanner','multitool','boost','torch','generic.g2','generic.g2']
  const h=buy(...keys)
  h.street.spent.boost=1
  const {values:v,extra}=fill(h)
  assert.equal(v.Снаряжение_1,'Агент')
  assert.equal(v.Заметки_снаряжение_1,itemDescription(items.get('agent')))
  assert.match(v.Заметки_снаряжение_1,/\+2 к Поиску информации/)
  assert.equal(v.Снаряжение_18,'Буст')
  assert.equal(v.Заметки_снаряжение_18,'доз 0 · '+itemDescription(items.get('boost')))
  assert.equal(v.Снаряжение_19,undefined)
  assert.equal(extra,'Снаряжение · Фонарь · '+itemDescription(items.get('torch')))
  assert.match(v.Стиль,/Generic Chic · Куртка ×2/)
  assert.match(v.Стиль,/700 eb/)
  for(const role of Object.keys(roles)){
    const hero=createRed()
    hero.kit=templateKit(role).kit
    const sheet=fill(hero)
    assert.equal(sheet.values.ОС_броня_голова,11)
    assert.equal(sheet.values.ОС_броня_тело,11)
    if(role==='solo'){
      assert.equal(sheet.extra,'')
      assert.match(sheet.values.Боеприпасы,/Очень тяжёлый пистолет ×30.*Винтовка ×70/)
    }
  }
})
