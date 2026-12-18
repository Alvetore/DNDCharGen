import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,equipment} from '../catalog.js'
import {book} from '../book.js'
import {calculate,commonLanguages,createHero,phbArray,readHero,standard} from '../rules.js'
import {inspectHero} from '../dnd-check.js'
import {editor,introActions,ruleReport,importSummary} from '../views.js'
import {fromLss,toLss} from '../lss.js'

const job=id=>classes.findIndex(c=>c.id===id)
const rogue=(fields={})=>({...createHero(),race:9,bg:8,job:job('rogue'),choices:{
  lang0:'Гоблинский',lang1:'Гномий',lang2:'Небесный',mastery0:'Кинжал',mastery1:'Короткий меч'
},...fields})
const body=(sheet,key)=>sheet.text[key].value.data.content.flatMap(p=>p.content?.map(t=>t.text)).join('\n')

test('PHB standard arrays are optional, class-specific and leave background increases separate',()=>{
  assert.equal(classes.filter(phbArray).length,12)
  for(const [job,c] of classes.entries()){
    const h=readHero(rogue({job,mode:'phb'})),d=calculate(h)
    if(!phbArray(c)){
      assert.equal(h.mode,'auto')
      assert.doesNotMatch(editor(h,d,{step:3}),/value="phb"/)
      continue
    }
    assert.deepEqual([...d.base].sort((a,b)=>b-a),standard)
    assert.deepEqual(d.base,phbArray(c))
    assert.equal(h.mode,'phb')
    assert.match(editor(h,d,{step:3}),/По рекомендации PHB 2024/)
    assert.deepEqual(fromLss(toLss(h)).hero,h)
  }
  const h=rogue({mode:'phb',plus2:1,plus1:2})
  assert.deepEqual(calculate(h).base,[12,15,13,14,10,8])
  assert.deepEqual(calculate(h).scores,[12,17,14,14,10,8])
  h.mode='auto'
  assert.deepEqual(calculate(h).base,[8,15,13,12,14,10])
})

test('duplicate tool grants one proficiency and keeps both starter items, including old saves',()=>{
  const h=rogue(),d=calculate(h)
  assert.deepEqual(d.prof.toolList,['Воровские инструменты'])
  assert.equal(h.choices.swap0,undefined)
  assert.ok(d.pack.includes(d.b.tool)&&d.bgPack.includes(d.b.tool))
  assert.deepEqual(inspectHero(h,d),[])
  h.choices.swap0='Игральные карты'
  delete h.swapTools
  const old=readHero(h),active=calculate(old)
  assert.equal(old.swapTools,true)
  assert.deepEqual(active.prof.toolList,['Воровские инструменты','Игральные карты'])
  assert.match(inspectHero(old,active)[0].text,/Игральные карты/)
  assert.equal(readHero({...h,job:job('wizard')}).swapTools,false)
  const strict=readHero({...old,swapTools:false})
  assert.deepEqual(calculate(strict).prof.toolList,d.prof.toolList)
  assert.deepEqual(fromLss(toLss(strict)).hero,strict)
})

test('language choices keep sources distinct and allow rare languages through class features',()=>{
  const h=rogue(),d=calculate(h)
  const langs=d.prof.groups.filter(g=>g.key.startsWith('lang'))
  assert.equal(langs.length,3)
  assert.ok(langs.slice(0,2).every(g=>g.options.every(s=>commonLanguages.includes(s))))
  assert.equal(langs[2].value,'Небесный')
  assert.match(langs[2].label,/Воровской жаргон/)
  assert.equal(d.prof.fixedLanguages.get('Воровской жаргон'),'Плут')
  const ranger=calculate(rogue({job:job('ranger'),level:2}))
  assert.equal(ranger.prof.known.length,5)
  assert.ok(ranger.prof.groups.some(g=>g.label.includes('Искусный исследователь')))
  assert.ok(calculate(rogue({job:job('druid')})).prof.known.includes('Друидический'))
  const legacy=rogue({job:job('fighter'),choices:{lang0:'Сильван',lang1:'Гномий'}})
  const hero=readHero(legacy)
  assert.ok(calculate(hero).prof.known.includes('Сильван'))
  assert.ok(inspectHero(hero,calculate(hero)).some(r=>r.text.includes('Сильван')))
  hero.choices.lang0='Орочий'
  assert.ok(!calculate(hero).prof.groups.find(g=>g.key==='lang0').options.includes('Сильван'))
})

test('LSS order does not turn a legal bonus language into a restricted creation choice',()=>{
  const file=toLss(rogue()),sheet=JSON.parse(file.data)
  sheet.text.prof={value:'Языки: Общий, Небесный, Гномий, Воровской жаргон, Гоблинский'}
  file.data=JSON.stringify(sheet)
  const {hero:h}=fromLss(file)
  assert.equal(h.adjustments.known,undefined)
  assert.equal(h.choices.lang2,'Небесный')
  assert.deepEqual(inspectHero(h,calculate(h)),[])
})

test('legacy language names are recognized while off-list class skills still need review',()=>{
  const h=rogue({adjustments:{known:['Общий','Полуросликов','Всеобщий язык жестов','Воровской жаргон','Бездны'],
    trained:['Ловкость рук','Скрытность','История','Природа','Медицина','Религия']}})
  assert.deepEqual(inspectHero(h,calculate(h)).map(row=>row.id),['skills:rogue:0:4'])
})

test('LSS flags missing languages and shield training independently without rewriting the sheet',()=>{
  const file=toLss(rogue()),sheet=JSON.parse(file.data)
  delete file.forge24
  sheet.prof['armor-label']={value:true}
  sheet.text.prof={value:'Языки: Общий, Небесный, Гномий\nИнструменты: Воровские инструменты\nОружейное мастерство: Кинжал, Короткий меч'}
  file.data=JSON.stringify(sheet)
  const {hero:h}=fromLss(file),d=calculate(h),before=structuredClone(h)
  const issues=inspectHero(h,d)
  assert.deepEqual(issues.map(r=>r.id),['missing:Воровской жаргон','standard:1','training:shield:true'])
  assert.ok(issues.every(r=>book.has(r.rule)))
  assert.match(importSummary(h,d),/Щиты/)
  assert.doesNotMatch(importSummary(h,d),/allowRule/)
  assert.match(ruleReport(h,d),/Мастер разрешил/)
  assert.deepEqual(h,before)
  h.rulePermissions.push(issues[2].id)
  const copy=fromLss(toLss(h)).hero
  assert.deepEqual(inspectHero(copy,calculate(copy)).map(r=>r.allowed),[false,false,true])
  assert.deepEqual(copy.adjustments,h.adjustments)
  assert.ok(calculate(copy).training.shield)
  assert.match(introActions(true,false),/checkHero/)
  assert.match(introActions(false,false),/checkHero/)
  assert.doesNotMatch(introActions(false,true),/checkHero/)
})

test('missing choices, invalid expertise, mastery and imported numbers are reported safely',()=>{
  const h=rogue({mode:'buy',scores:Array(6).fill(8),adjustments:{
    hp:3,trained:[],expert:['Скрытность'],toolList:[],mastery:['<img src=x>'],saves:[]
  }})
  const d=calculate(h),html=ruleReport(h,d)
  for(const text of ['27','Хиты','+3','Воровские инструменты','Экспертность требует','Спасбросок','&lt;img src=x&gt;'])assert.ok(html.includes(text),text)
  assert.doesNotMatch(html,/<img|undefined|NaN/)
})

test('LSS includes class, species, feat, mastery and pack details, without duplicate gold',()=>{
  const h=rogue(),d=calculate(h),out=toLss(h),sheet=JSON.parse(out.data)
  assert.match(body(sheet,'traits'),/Коварная атака · 1к6\nРаз за ход/)
  assert.match(body(sheet,'allies'),/Исцеляющие руки .*2к4/)
  assert.match(body(sheet,'feats'),/Бдительный\nПрибавьте/)
  assert.match(body(sheet,'attacks'),/Мастерство Кинжал: Быстрое\. Когда/)
  assert.match(body(sheet,'attacks'),/Мастерство Короткий меч: Отвлекающее\. Если/)
  assert.match(body(sheet,'equipment'),/Набор взломщика \(состав\).*Металлические шарики, Рационы на 5 дней/)
  assert.doesNotMatch(body(sheet,'equipment'),/Факел|ЗМ/)
  assert.equal(sheet.coins.gp.value,24)
  assert.equal(d.gold,24)
  assert.deepEqual(fromLss(out).hero,h)
  h.cart=equipment.flatMap((e,i)=>e.group==='item_pack'?[i]:[])
  const packs=toLss(h)
  assert.equal(body(JSON.parse(packs.data),'equipment').match(/\(состав\)/g).length,7)
  assert.deepEqual(fromLss(packs).hero.cart,h.cart)
})

test('legacy exports keep starter packs and player-written descriptions survive regeneration',()=>{
  const h=rogue(),out=toLss(h),sheet=JSON.parse(out.data)
  delete out.forge24TextVersion
  delete out.forge24.swapTools
  out.forge24.choices.swap0='Игральные карты'
  sheet.text.equipment.value.data.content.pop()
  sheet.text.traits={value:'Моя заметка про класс'}
  out.data=JSON.stringify(sheet)
  const {hero}=fromLss(out)
  assert.equal(hero.gear,0)
  assert.equal(hero.swapTools,true)
  assert.equal(body(JSON.parse(toLss(hero).data),'traits').trim(),'Моя заметка про класс')
})
