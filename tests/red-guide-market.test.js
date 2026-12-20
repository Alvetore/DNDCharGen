import assert from 'node:assert/strict'
import test from 'node:test'
import {equipment as guideItem} from '../red-guide-market.js'
import {market,items} from '../red-market.js'
import {createRed,readRed} from '../red.js'
import {equipment,changePurchase} from '../red-gear.js'
import {zoneInfo} from '../red-cyber-map.js'
import {itemDescription} from '../red-descriptions.js'

const cards=new Map(market.map(row=>[row.id,guideItem(row)]))
const card=id=>cards.get(id)
test('RED guide · market cards preserve labels, cite sources, name weapons’ skills and show installation rolls',()=>{
  for(const {id,choices} of market){
    const entry=card(id),first=choices[0]
    assert.ok(entry.brief.trim(),id)
    assert.match(entry.publication,/стр\. \d+/,id)
    assert.doesNotMatch(JSON.stringify(entry),/undefined|NaN|Infinity/,id)
    for(const choice of choices){
      if(choice.label&&choices.length>1)assert.ok(entry.full.includes(choice.label),choice.key)
    }
    if(first.skill){
      assert.ok(entry.fields.Проверка.includes(first.skill),id)
      assert.ok(entry.related.includes('red/4/'+first.skill),id)
      if(first.caliber&&!first.referee)assert.ok(entry.full.includes('Дистанция\t'),id)
    }
    if(first.cyber&&first.loss)assert.match([entry.fields.Параметры,entry.full].join(' '),/в игре (?:дважды по )?\dк6/,id)
  }
})

test('RED guide · single, auto, area and special attacks use their own distances and factory modules',()=>{
  const assault=card('assault')
  assert.equal(assault.fields.Проверка,'РЕФ + Длинноствольное оружие + 1к10')
  assert.match(assault.full,/0–6 м\t17\t22\n7–12 м\t16\t20/)
  assert.match(assault.full,/401–800 м\t30\t—/)
  assert.match(assault.fields.Автоогонь,/10 патр.*×4/)
  assert.match(card('victoria').fields.Автоогонь,/20 патр.*×5/)
  assert.match(card('helixCitrus').fields.Автоогонь,/10 патр.*×5/)
  assert.doesNotMatch(card('helix').full,/Выстрел/)
  assert.match(card('bigBoomer').full,/0–6 м\t12\t17/)
  assert.match(card('neoRapid').fields.Автоогонь,/4 патр/)
  assert.match(card('flamer').full,/0–6 м\t13/)
  assert.doesNotMatch(card('flamer').full,/7–12 м/)
  assert.doesNotMatch(card('sdf45').full,/Дистанция/)
  assert.match(card('shotgun').fields.Дробь,/0–6 м.*13/)
  assert.ok(!card('ocelot').fields.Дробь)
  assert.match(card('projectileSystem').full,/Граната · СЛ\tРакета · СЛ\n0–6 м\t16\t17/)
  assert.match(card('rangeMod').full,/0–6 м — СЛ 12 · 7–12 м — СЛ 14/)
  assert.match(itemDescription(items.get('rangeMod.pistol-pocket')),/51–100 м — СЛ 35/)
})

test('RED guide · optics share the effect, with separate paired and MonoVision conditions and humanity costs',()=>{
  const night=card('night')
  assert.match(night.brief,/темноты, дыма и тумана/)
  assert.doesNotMatch(night.full,/темноты, дыма и тумана/)
  assert.match(night.full,/Киберглаза\t.*ПЧ 6.*дважды по 1к6.*два сопряжённых/)
  assert.match(night.full,/Kiroshi MonoVision\t.*ПЧ 3.*в игре 1к6/)
  assert.equal(night.full.match(/ПЧ /g).length,2)
  assert.match(card('dazzle').full,/дважды по 1к6 \/ 2 с округлением вверх/)
  assert.match(card('omega').fields.Параметры,/в игре 8к6/)
  assert.match(card('neuroport').fields.Параметры,/ПЧ 7.*в игре 2к6/)
  assert.ok(card('neuroport').related.includes('red/12/port'))
  assert.ok(card('gorilla').related.includes('red/10/tungsten'))
  assert.ok(card('tungsten').related.includes('red/11/gorilla'))
})

test('RED guide · immunoblocker withdrawal and bicycle limits are available without a hero',()=>{
  assert.match(card('immunoblocker').brief,/СЛ 21.*−2 ко всем проверкам.*20 раундов.*две дозы.*4к6 Человечности/)
  assert.match(card('bicycle').full,/4–6\tСКО 10 · 32 км\/ч/)
  assert.match(card('bicycle').full,/ТЕЛО 7.*рефери/)
  assert.match(card('bicycle').full,/8–10\tСКО 15 · 48 км\/ч/)
  assert.match(card('bicycle').full,/11\+\t.*слишком велико/)
})

test('RED · standard hand and foot leave slots free in living and cyber limbs, independent of coatings',()=>{
  const h={...createRed(),money:50000}
  const buy=key=>assert.equal(changePurchase(h,key,1),'',key)
  for(const [id,part] of [['hand','armL'],['foot','legL']]){
    assert.match(card(id).brief,/Не занимает слот.*не учитывается/)
    assert.match(card(id).fields.Параметры,/Без слота/)
    buy(id+'.'+part)
    assert.equal(zoneInfo(equipment(h),part).status,'0/1')
    assert.ok(changePurchase(h,id+'.'+part,1))
  }
  buy('claws.armL')
  buy('talon.legL')
  assert.ok(changePurchase(h,'knuckles.armL',1))
  assert.ok(changePurchase(h,'perfectFit.legL',1))
  for(const key of ['arm.armL','leg.legL','chrome.armL','chrome.legL','knuckles.armL','popupGun.armL','shielding.legL','perfectFit.legL'])buy(key)
  assert.equal(zoneInfo(equipment(h),'armL').status,'4/4')
  assert.equal(zoneInfo(equipment(h),'legL').status,'3/3')
  assert.ok(changePurchase(h,'real.legL',1))
  assert.ok(changePurchase(h,'scratch.armL',1))
  assert.deepEqual(readRed(h),h)
  const legacy=structuredClone(h)
  legacy.kit['hand.armL']=2
  delete legacy.kit['popupGun.armL']
  assert.deepEqual(readRed(legacy),legacy)
  assert.equal(items.get('glovePart.hand-armL').slots,1)
  assert.equal(items.get('spiderPart.foot').slots,1)
})
