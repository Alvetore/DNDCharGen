import test from 'node:test'
import assert from 'node:assert/strict'
import {decks,deckProfile} from '../cp2020-decks.js'
import {catalog,acquire,readInventory} from '../cp2020-market.js'

const profile=id=>deckProfile(catalog.get(id))
const stats=id=>{
  const {mu,speed,wall}=profile(id)
  return [mu,speed,wall]
}

test('CP2020 pp. 129 and 133–134 add five buyable decks without duplicating the standard or cellular modem',()=>{
  assert.deepEqual(decks.map(({id,page,price})=>[id,page,price]),[
    ['deck-kirama',129,8025],
    ['deck-elysia',133,4260],['deck-parraline-5750',133,3600],
    ['deck-portable',133,2000],['deck-assault',134,3000]
  ])
  const h={inventory:[],money:20885}
  for(const item of decks){
    assert.deepEqual(catalog.get(item.id),{...item,edition:'Основная книга'})
    assert.equal(item.kind,'gear')
    assert.equal(item.group,'Системы данных')
    assert.ok(!Object.hasOwn(item,'mu'))
    assert.ok(!Object.hasOwn(item,'sp'))
    assert.equal(acquire(h,item.id).paid,item.price)
  }
  assert.equal(h.money,0)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
  assert.deepEqual(stats('deck-elysia'),[20,3,5])
  assert.deepEqual(stats('deck-kirama'),[20,3,2])
  assert.match(profile('deck-kirama').note,/сотовой связи.*Стена данных не указана/)
  assert.deepEqual(stats('deck-parraline-5750'),[10,2,4])
  assert.equal(catalog.get('deck-assault').fields['Защита корпуса'],'20 SP')
  assert.match(profile('g-cybermodem').note,/500 eb.*1000 eb/)
  assert.match(profile('g-cell-modem').note,/4000 eb.*25%/)
  for(const id of ['g-cybermodem','g-cell-modem'])assert.equal(catalog.get(id).price,null)
})

test('CP2020 generic models and implanted modems disclose the standard 10 MU, speed 0 and wall 2 assumption',()=>{
  for(const id of ['g-cybermodem','g-cell-modem','deck-portable','deck-assault','c-limb-modem','c-limb-cell-modem','cb-bell-modem']){
    assert.deepEqual(stats(id),[10,0,2],id)
    assert.match(profile(id).note,/стандартн.*без улучшений/i)
  }
  assert.match(profile('c-limb-modem').note,/3 часа/)
  assert.match(profile('c-limb-cell-modem').note,/25%/)
  assert.deepEqual(stats('cb-datatel-case'),[20,2,2])
  assert.match(profile('cb-datatel-case').note,/Стена данных.*не указана.*стандартное значение 2/)
})

test('CP2020 Chromebook wearable decks use their own data walls, preserving the conflicting Net-Runner capacities',()=>{
  assert.deepEqual(stats('cb-headgear'),[10,2,2])
  for(const id of ['cb-net-runner','cb-net-runner-ir']){
    assert.deepEqual(stats(id),[33,1,3])
    assert.match(profile(id).note,/33 MU.*20 MU/)
    assert.equal(catalog.get(id).sp,12)
  }
  const suit=profile('cb-net-runner')
  suit.mu=20
  assert.equal(profile('cb-net-runner').mu,33)
})

test('CP2020 deck profiles do not treat accessories, computers, memory or programs as decks',()=>{
  const items=[...catalog.values()].filter(item=>deckProfile(item))
  assert.equal(items.length,14)
  for(const item of items){
    const p=deckProfile(item)
    assert.ok(p.note.includes(item.note),item.id)
    assert.equal(deckProfile({...item,kind:'weapon'}),null)
    assert.equal(deckProfile({...item,group:'Программы'}),null)
  }
  for(const id of ['g-laptop','g-pocket-pc','g-interface-cable','g-keyboard','g-electrodes','g-terminal','c-modem-link',
    'c-chip-cyberdeck-design','cb-wat-drive','cb-wat-drive-memory','cb-deck-fingerprint','cb-deck-retina','cb-newsdeck',
    'cb-auto-punchout','cb-bell-spy-eye','cb-fatal-attractor']){
    assert.ok(catalog.has(id),id)
    assert.equal(profile(id),null,id)
  }
  for(const item of [null,undefined,{...decks[0],id:'constructor'},{...decks[0],id:['deck-elysia']}])
    assert.equal(deckProfile(item),null)
})
