import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {dlcStyles} from '../red-skills.js'
import {dlcMoves} from '../red-martial-dlc.js'
import {items,market} from '../red-market.js'
import {marketRows,loadout} from '../red-gear-views.js'
import {sheet} from '../red-views.js'
import {prepareRedGuide} from '../red-guide.js'
import {article} from '../views.js'
import {changePurchase,takeHit,repairArmor,toggleGlove,toggleChair} from '../red-gear.js'
import {aimBonus,combatWeapon} from '../red-ammo.js'
import {changeProgram,deckAction} from '../red-net.js'

const buy=(h,...keys)=>{
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),role:'netrunner',money:50000}
  buy(h,...keys)
  return h
}
function blocked(h,action){
  const before=structuredClone(h)
  assert.ok(action())
  assert.deepEqual(h,before)
}

test('RED market keeps unique keys and filters individual variants by book and translated name',()=>{
  const variants=market.flatMap(row=>row.choices)
  assert.equal(variants.length,items.size)
  assert.equal(new Set(market.map(row=>row.id)).size,market.length)
  for(const item of variants){
    assert.equal(items.get(item.key),item)
    for(const [book,page] of Object.entries(item.sources||{})){
      assert.ok(['interface','danger','edge','chrome','black'].includes(book))
      assert.ok(Number.isInteger(page)&&page>0)
    }
  }
  const search=(q,src)=>marketRows(false,'',q,src).map(r=>r.id)
  assert.deepEqual(search('HUSAFELL','interface'),['husafell'])
  assert.deepEqual(search('Мародера','danger'),['scavenger'])
  assert.deepEqual(search('Мародёра','core'),[])
  assert.deepEqual(search('Crusher','interface'),['crusherSlug'])
  assert.deepEqual(search('Crusher','danger'),['crusherShot'])
  for(const book of ['interface','danger'])assert.deepEqual(search('Mercurius',book),['mercurius'])
  const chips=src=>marketRows(true,'chip','',src).find(r=>r.id==='skillChip').choices
  assert.ok(chips('core').every(item=>!dlcStyles.has(item.label)))
  assert.deepEqual(chips('interface').map(c=>c.label),[...dlcStyles.keys()])
  assert.equal(marketRows(true,'chip','Бокс','core').length,0)
  assert.deepEqual(marketRows(true,'eye','Антиослепление','interface')[0].choices.map(c=>c.key),['dazzle.mono'])
  assert.equal(marketRows(false,'dlcWeapon','','interface').length,70)
  assert.equal(marketRows(false,'dlcWeapon','','danger').length,15)
  assert.equal(marketRows(false,'dlcWeapon','','edge').length,13)
  assert.equal(marketRows(false,'dlcWeapon','','black').length,45)
  assert.equal(marketRows(false,'dlcWeapon').length,89)
})

test('RED sheets with four forms migrate without changing training or chips and hide unlearned DLC forms',()=>{
  const h=hero('link','socket','skillChip.Боевые искусства (Каратэ)')
  h.skills['Боевые искусства (Дзюдо)']=4
  const old=structuredClone(h)
  for(const name of dlcStyles.keys())delete old.skills[name]
  delete old.chair
  assert.deepEqual(readRed(old),h)
  const print=()=>sheet(h,calculateRed(h),true)
  assert.doesNotMatch(print(),/Киберкулаки ярости|Нокаутирующий удар/)
  buy(h,'socket','skillChip.Боевые искусства (Бокс)')
  assert.match(print(),/Нокаутирующий удар/)
  assert.deepEqual(readRed(h),h)
  const damaged=structuredClone(h)
  delete damaged.skills['Боевые искусства (Кунг-фу)']
  assert.throws(()=>readRed(damaged))
  const guide=[...prepareRedGuide().book.values()].filter(e=>e.type===8).map(e=>article(e.key)).join('')
  for(const move of Object.values(dlcMoves).flat())assert.ok(guide.includes(move.title))
  assert.doesNotMatch(guide,/undefined|NaN/)
})

test('RED scavenger armor is only refundable before damage and falls off at zero SP without damaging skin',()=>{
  const h=hero('scavenger.head','scavenger.body')
  const before=h.money
  assert.equal(changePurchase(h,'scavenger.head',-1),'')
  assert.equal(h.money,before+50)
  takeHit(h,'body',12,'normal')
  repairArmor(h,'body')
  assert.equal(h.wear.body,1)
  assert.match(loadout(h,calculateRed(h),false,'edit'),/Списать/)
  assert.equal(changePurchase(h,'scavenger.body',-1),'')
  assert.equal(h.money,before+50)
  buy(h,'scavenger.body','fleshweave')
  const cash=h.money
  h.wear.body=10
  takeHit(h,'body',12,'normal')
  assert.equal(h.kit['scavenger.body'],undefined)
  assert.equal(h.wear.body,0)
  assert.equal(h.wear.skinBody,1)
  assert.equal(h.money,cash)
  assert.deepEqual(readRed(h),h)
})

test('RED DLC shields take hits independently of armor and cannot share one shield slot',()=>{
  for(const [id,hp] of [['compactShield',10],['denseShield',15]]){
    const h=hero(id,'lightMetalgear.body')
    blocked(h,()=>changePurchase(h,id==='compactShield'?'denseShield':'compactShield',1))
    takeHit(h,'shield',9,'normal')
    assert.equal(calculateRed(h).gear.sp.shield,hp-9)
    takeHit(h,'shield',20,'normal')
    assert.equal(h.damage+h.wear.body,0)
    assert.equal(h.wear.shield,hp)
    assert.deepEqual(readRed(h),h)
  }
})

test('RED worn Xtra-Dex, network access and smart weapons compete for the same interface plugs',()=>{
  const h=hero('link','plugs','deck.low','xtraDex.armL','arasakaWaa')
  const aim=()=>aimBonus(h,items.get('arasakaWaa'),'single',0)
  assert.equal(aim(),1)
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(aim(),0)
  blocked(h,()=>deckAction(h,'enter'))
  assert.equal(toggleGlove(h,'armL'),'')
  assert.equal(deckAction(h,'enter'),'')
  blocked(h,()=>toggleGlove(h,'armL'))
  assert.throws(()=>readRed({...h,gloves:['armL']}))
  buy(h,'plugs')
  assert.equal(toggleGlove(h,'armL'),'')
  blocked(h,()=>changePurchase(h,'plugs',-1))
  assert.equal(aim(),0)
  buy(h,'cyberDude.armR')
  assert.equal(toggleGlove(h,'armR'),'')
  assert.equal(aim(),1)
  assert.deepEqual(readRed(h),h)
})

test('RED Spider deactivates both weapons and neural options when unoccupied and protects a loaded deck',()=>{
  const h=hero('link','plugs','deck.low','spider','spiderPart.knuckles','spiderPart.microWaldo','spiderPart.chrome')
  blocked(h,()=>changePurchase(h,'spiderPart.plastic',1))
  assert.equal(combatWeapon(h,'spiderPart.knuckles'),undefined)
  assert.equal(toggleChair(h,'spider'),'')
  assert.equal(combatWeapon(h,'spiderPart.knuckles').dice,2)
  assert.equal(calculateRed(h).gear.count.microWaldo,1)
  assert.equal(calculateRed(h).gear.used.neural,2)
  assert.equal(toggleChair(h,'spider'),'')
  assert.equal(calculateRed(h).gear.count.microWaldo,undefined)
  assert.equal(changePurchase(h,'spiderPart.microWaldo',-1),'')
  buy(h,'spiderPart.armDeck')
  assert.equal(toggleChair(h,'spider'),'')
  for(let i=0;i<6;i++)assert.equal(changeProgram(h,'speed'),'')
  blocked(h,()=>toggleChair(h,'spider'))
  assert.throws(()=>readRed({...h,chair:''}))
  assert.throws(()=>readRed({...h,chair:'mercurius'}))
  assert.deepEqual(readRed(h),h)
})
