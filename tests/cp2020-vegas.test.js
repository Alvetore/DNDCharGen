import test from 'node:test'
import assert from 'node:assert/strict'
import {roles} from '../cp2020-data.js'
import {createCP,readCP,changeCP,calculateCP,textLimits} from '../cp2020.js'
import {cpGuide} from '../cp2020-book.js'
import {sheet,editor,action} from '../cp2020-views.js'
import {vegasGuide,vegasPlaces,vegasStarts} from '../cp2020-vegas-guide.js'
import {vegasScenes} from '../cp2020-vegas-scenes.js'
import {vegasCast} from '../cp2020-vegas-cast.js'
import {crises,encounters,dailyProfit,schedule,deadline,clockTime,vegasClock} from '../cp2020-vegas-referee.js'
import {findEntries,ALL,SAVED} from '../book.js'
import {importFile} from '../lss.js'

const vegas=id=>'cp2020/vegas/'+id
const search=(text,group)=>findEntries(6,text,{group},new Set(),cpGuide)

test('Vegas is searchable by both titles and includes a playable start for every CP2020 role',()=>{
  assert.equal(vegasGuide.length,21)
  for(const name of ['Лас-Вегас','Путешествие по Лас-Вегасу','Всё рушится','Las Vegas','Бумертаун']){
    assert.equal(search(name)[0].key,vegas('city'),name)
  }
  assert.equal(search('','Районы').length,8)
  assert.equal(search('','Зацепки для ролей').length,10)
  assert.equal(search('Саут-Энд','Районы')[0].key,vegas('combat'))
  assert.equal(search('Шайнинг Спрингс')[0].key,vegas('map'))
  assert.equal(search('Последний рубеж')[0].key,vegas('frontier'))
  for(const role of Object.keys(roles)){
    const key=vegas('start-'+role),related='cp2020/role/'+role
    assert.ok(cpGuide.book.get(related).related.includes(key))
    assert.ok(cpGuide.book.get(key).related.includes(related))
    const h=createCP()
    changeCP(h,'role',role)
    assert.ok(editor(h,calculateCP(h),{step:4}).includes(vegasStarts[role][1]))
  }
})

test('All Vegas districts and map numbers survive import independently of Britain and Greenwar',()=>{
  const h=createCP(),legacy={...h}
  delete legacy.vegasPlace
  assert.deepEqual(readCP(legacy),h)
  assert.doesNotMatch(sheet(h,calculateCP(h),true),/Лас-Вегас/)
  changeCP(h,'ukPlace','truro')
  h.greenwar=[{kind:'quote',price:5,day:1,note:''}]
  assert.equal(vegasPlaces.size,20)
  for(let n=1;n<=12;n++)assert.ok(vegasPlaces.get('point-'+n).name.startsWith('№ '+n+' ·'))
  for(const [id,p] of vegasPlaces){
    assert.ok(cpGuide.book.has(vegas(p.article)))
    changeCP(h,'vegasPlace',id)
    assert.equal(h.vegasPlace,id)
    assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
    assert.ok(sheet(h,calculateCP(h),true).includes(p.name))
  }
  for(const bad of [null,2,'__proto__','point-13',{},['civic'],'truro','city','start-media']){
    changeCP(h,'vegasPlace',bad)
    assert.equal(h.vegasPlace,'point-12')
    assert.throws(()=>readCP({...h,vegasPlace:bad}),/Cyberpunk 2020/)
  }
  changeCP(h,'vegasPlace','')
  assert.equal(h.vegasPlace,'')
  assert.equal(h.ukPlace,'truro')
  assert.equal(h.greenwar.length,1)
})

test('A repeated or oversized Vegas start leaves the existing backstory intact',()=>{
  const h=createCP()
  for(const background of ['Мой текст\n'+vegasStarts.solo[1],'А'.repeat(textLimits.background)]){
    h.background=background
    action(h,calculateCP(h),{dataset:{action:'cpVegasStart'}},{toast(){},render(){assert.fail('unexpected write')}})
    assert.equal(h.background,background)
  }
})

test('Referee cast, scene details and session state stay outside player records and indexes',()=>{
  assert.equal(vegasScenes.length,9)
  assert.equal(vegasCast.length,14)
  assert.equal(new Set(vegasScenes.map(e=>e.group)).size,3)
  assert.equal(new Set(vegasCast.map(e=>e.id)).size,14)
  assert.deepEqual(vegasCast.filter(n=>n.accelerated).map(n=>[n.id,n.initiative,n.accelerated]),
    [['james',6,9],['dave-bob',10,13],['cop',6,9],['bouncer',7,10],['sage',6,9]])
  for(const npc of vegasCast)for(const stat of ['initiative','save','btm'])assert.ok(Number.isInteger(npc[stat]))
  const hero=readCP({...createCP(),vegasPlace:'point-2',vegasReferee:{clock:715,scene:'split',npc:'Каччоло'}})
  const print=sheet(hero,calculateCP(hero),true)
  assert.match(print,/№ 2 · Биотехника/)
  assert.doesNotMatch(print,/Каччоло|Лазарь|Рефери · спойлеры|<button|<input/)
  assert.ok(!Object.hasOwn(hero,'vegasReferee'))
  for(const name of ['Каччоло','Лиза Томес','Капитан Питер Рэдвин','Падение Картера']){
    assert.equal(findEntries(ALL,name,{},new Set(),cpGuide).length,0,name)
  }
  assert.deepEqual(findEntries(SAVED,'',{},new Set([vegas('split'),vegas('sage'),vegas('city')]),cpGuide),[cpGuide.book.get(vegas('city'))])
})

test('Vegas scene 5 uses the printed daily profit formula and both encounter lists cover a d10',()=>{
  assert.equal(dailyProfit(4,10),120)
  assert.equal(dailyProfit(1,9),0)
  assert.equal(dailyProfit(1,0),-270)
  for(const args of [[0,1],[1,-1],[3,0.5],[1,NaN],['3',1],[1,Number.MAX_SAFE_INTEGER]])assert.equal(dailyProfit(...args),null)
  assert.equal(crises.length,10)
  assert.equal(encounters.length,10)
  assert.match(crises[1],/1к6.*500/)
  assert.match(crises[8],/600/)
  assert.match(encounters[9],/экраном/)
})

test('Vegas clock handles transitions, the 00:55 call and reinforcements crossing midnight',()=>{
  assert.equal(deadline,720)
  assert.equal(clockTime(0),'13:00')
  assert.equal(clockTime(deadline),'01:00')
  assert.equal(vegasClock(0).previous,undefined)
  assert.equal(vegasClock(deadline).next,undefined)
  assert.equal(vegasClock(0).arrival,null)
  for(const [i,[at]] of schedule.entries()){
    const state=vegasClock(at)
    assert.equal(at%5,0)
    assert.equal(state.at,at)
    assert.equal(state.previous,schedule[i-1]?.[0])
    assert.equal(state.next,schedule[i+1]?.[0])
  }
  const inBetween=vegasClock(350)
  assert.deepEqual([inBetween.at,inBetween.previous,inBetween.next],[345,345,360])
  assert.match(vegasClock(360).detail,/Скрытность/)
  assert.doesNotMatch(vegasClock(600).detail,/Скрытность/)
  assert.equal(clockTime(vegasClock(660,650).arrival),'00:20')
  assert.equal(clockTime(vegasClock(660).next),'00:55')
  assert.equal(clockTime(vegasClock(720,715).arrival),'01:25')
  for(const bad of [-1,721,NaN,0.1,'0']){
    assert.throws(()=>vegasClock(bad))
    assert.throws(()=>vegasClock(0,bad))
  }
})
