import assert from 'node:assert/strict'
import test from 'node:test'
import {items} from '../red-market.js'
import {itemDescription} from '../red-descriptions.js'
import {createRed,calculateRed} from '../red.js'
import {info,shop} from '../red-gear-views.js'

const description=key=>itemDescription(items.get(key))

test('RED every market variant has plain text, preserving existing rules and source-specific notes',()=>{
  for(const item of items.values()){
    const text=itemDescription(item)
    assert.ok(text?.trim(),item.key)
    assert.doesNotMatch(text,/undefined|NaN|Infinity|<\/?[a-z]+\b/i,item.key)
    if(item.tip&&!item.option&&!item.partId)assert.ok(text.includes(item.tip),item.key)
  }
})

test('RED cyberware descriptions explain activation, incompatibilities and prerequisites',()=>{
  assert.match(description('sandevistan'),/действие.*\+3.*минуту.*час.*Керензиков.*нейролинк/)
  assert.match(description('kerenzikov'),/Постоянно.*\+2.*Сандевистан/)
  assert.match(description('touch'),/20 м.*разъём для щепок/)
  assert.match(description('tele.eyeL'),/800 м.*51 м.*\+1.*снайперским прицелом/)
  assert.match(description('night.eyeL-eyeR'),/дыма.*два сопряжённых киберглаза/)
  assert.match(description('night.mono'),/дыма.*MonoVision.*одной установки/)
  assert.doesNotMatch(description('night.mono'),/два сопряжённых/)
  assert.match(description('skate.legL-legR'),/6 м.*две киберноги/)
  assert.match(description('reflexCoProcessor'),/пуль.*нейролинк/)
  assert.match(description('dragoonMetal'),/−3 к РЕФ.*6 м/)
  assert.match(description('camouflage'),/20 раундов.*СЛ17.*2 м/)
})

test('RED external device options reuse the effect without requesting a body implant',()=>{
  assert.match(description('lensPart.micro-eyeL'),/400 раз/)
  assert.match(description('earsPart.hearing'),/\+2.*слух/)
  assert.match(description('glovePart.armScanner-armR'),/\+2.*Автомеханике/)
  assert.match(description('spiderPart.climb'),/лазать/)
  for(const key of ['lensPart.micro-eyeL','earsPart.hearing','glovePart.armScanner-armR','spiderPart.climb']){
    assert.doesNotMatch(description(key),/Нужн?о?а? (?:набор|кибер)|Больница|Клиника|ТЦ\./)
  }
})

test('RED ammunition, weapons and cyberdecks reflect the selected model and variant',()=>{
  assert.match(description('cityAmmo.smart'),/757.*прицельный модуль/)
  assert.doesNotMatch(description('cityAmmo.basic'),/прицельный модуль/)
  assert.match(description('sprayLoad.toxin'),/3к6/)
  assert.match(description('sprayLoad.poison'),/2к6/)
  assert.match(description('paintball.acid'),/1 ОС/)
  assert.match(description('deck.low'),/железо — 5/)
  assert.match(description('deck.high'),/железо — 9/)
  assert.match(description('minami'),/7–12 м.*13/)
  assert.match(description('crusherShot'),/дробь/i)
  assert.match(description('crusherSlug'),/жаканы/)
})

test('RED shop and owned equipment display the same cyberware effect exactly once',()=>{
  const hero=createRed(),d=calculateRed(hero)
  const item=items.get('sandevistan')
  const card=shop(hero,d,true,false,'neural').split('data-product="sandevistan"')[1].split('</article>')[0]
  for(const html of [card,info(item,1)]){
    assert.equal(html.split(itemDescription(item)).length,2)
    assert.match(html.replace(/<[^>]+>/g,''),/ПЧ (при создании )?7/)
  }
  assert.match(shop(hero,d,false,false,'armor'),/слот для железа/)
})
