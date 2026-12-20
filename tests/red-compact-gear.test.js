import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createFromTemplate,createRed} from '../red.js'
import {items} from '../red-market.js'
import {changePurchase,takeHit} from '../red-gear.js'
import {consumeShot,planShot,reload,selectGun} from '../red-ammo.js'
import {combatLoadout,installedZone,loadout} from '../red-gear-views.js'

function buy(...keys){
  const h=createRed()
  h.money=50000
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const battle=h=>combatLoadout(h,calculateRed(h))
const firstWeapon=h=>battle(h).split('<details class="redWeaponInfo"><summary>')[1].split('</summary>')[0]

test('RED play keeps worn armor visible, with a single collapsed damage, healing and repair panel',()=>{
  const h=buy('lightJack.head','lightJack.body','heavyPistol.normal')
  assert.match(battle(h),/class="redHitPanel"><summary>Урон и лечение/)
  takeHit(h,'head',14,'normal')
  const html=combatLoadout(h,calculateRed(h),'<div>Инициатива</div>')
  assert.match(html,/Голова <b>ОС 10 из 11<\/b>/)
  const panel=html.split('<details class="redHitPanel">')[1].split('</details>')[0]
  assert.match(panel,/Урон, лечение и ремонт/)
  assert.match(panel,/id="redHit"[\s\S]*redHealHit[\s\S]*redRepair/)
  assert.equal(html.match(/id="redHit"/g).length,1)
  assert.match(html,/id="redHit"[\s\S]*Инициатива[\s\S]*data-red-weapon/)
  h.trauma.failed=true
  const dead=battle(h)
  assert.match(dead,/name="amount"[^>]+disabled/)
  assert.match(dead,/class="harm" disabled/)
  assert.match(dead,/data-action="redHealHit"[^>]+disabled/)
})

test('RED closed weapon rows report the current copy, its rounds and their damage without loading ammunition',()=>{
  const gun=items.get('shotgun.normal')
  const h=buy(gun.key,gun.key,'basic.slug','fire.shot')
  const before=structuredClone(h)
  assert.match(firstWeapon(h),/>5к6<.*При первом выстреле.*>4\/4<.*>1</)
  assert.deepEqual(h,before)
  consumeShot(h,planShot(h,gun,'single',2))
  assert.match(firstWeapon(h),/>5к6<.*>3\/4</)
  selectGun(h,gun,2)
  assert.equal(reload(h,gun,'fire.shot'),'')
  assert.match(firstWeapon(h),/>3к6<.*>4\/4</)
  assert.equal(reload(h,gun,'manual'),'')
  assert.match(firstWeapon(h),/>Вручную</)
  selectGun(h,gun,1)
  assert.match(firstWeapon(h),/>5к6<.*>3\/4</)
  assert.match(battle(h),/class="redWeaponInfo"><summary>[^\n]*<\/summary>\s*<div class="redGun">/)
  assert.match(battle(h),/data-red-inventory="basic.slug"><summary>.*Запас · 6">6<\/b>/)
})

test('RED play folds starter clothing by style while retaining each item, its quantity and its origin',()=>{
  const h=createFromTemplate({name:'Дым',role:'solo',method:'street',rolls:[6]}),d=calculateRed(h)
  const play=loadout(h,d,false,'play')
  assert.equal(play.match(/data-red-inventory="clothes:leisure"/g).length,1)
  assert.match(play,/Leisurewear ×10/)
  assert.match(play,/Куртка ×3 · Стартовый комплект · 3/)
  assert.match(play,/data-red-inventory="agent"><summary>[\s\S]*?<\/summary><small>Личный помощник/)
  for(const mode of ['edit','print']){
    const text=loadout(h,d,false,mode)
    assert.doesNotMatch(text,/data-red-inventory/)
    assert.equal(text.match(/<strong>Leisurewear/g).length,5)
  }
})

test('RED play opens installed cyberware details with an install action for the same zone',()=>{
  const h=buy('link','sandevistan','eye.eyeR','eye.eyeL','dazzle.eyeL-eyeR','chyron.eyeR'),d=calculateRed(h)
  const play=loadout(h,d,true,'play')
  assert.match(play,/data-action="redZoneInfo" data-value="zone:neural"/)
  assert.match(play,/data-action="redShop" data-value="zone:armR"/)
  assert.doesNotMatch(play,/к броскам инициативы/)
  const neural=installedZone(h,d,'zone:neural')
  assert.match(neural,/Занято слотов 1\/5/)
  assert.match(neural,/\+3 к броскам инициативы/)
  assert.match(neural,/data-action="redShop"[^>]+data-value="zone:neural"/)
  assert.doesNotMatch(neural,/data-action="redBuy"|data-action="redRemove"/)
  const left=installedZone(h,d,'zone:eyeL'),right=installedZone(h,d,'zone:eyeR')
  for(const text of [left,right])assert.ok(text.includes(items.get('dazzle.eyeL-eyeR').name))
  assert.ok(right.includes(items.get('chyron.eyeR').name))
  assert.ok(!left.includes(items.get('chyron.eyeR').name))
  assert.doesNotMatch(loadout(h,d,true,'edit'),/redZoneInfo/)
  assert.doesNotMatch(loadout(h,d,true,'print'),/redZoneInfo|redShop/)
})
