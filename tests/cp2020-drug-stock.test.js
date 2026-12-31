import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP} from '../cp2020.js'
import {acquire,ammoSize,catalog,drugStock,readInventory,removeItem,useDrug} from '../cp2020-market.js'
import {inventory,marketAction} from '../cp2020-market-views.js'

test('CP2020 each drug is purchased by pack and spent one dose or can at a time',()=>{
  const drugs=[...catalog.values()].filter(item=>item.drug)
  assert.equal(drugs.length,9)
  for(const item of drugs){
    const h=createCP()
    h.money=5000.01
    const row=acquire(h,item.id,{qty:2})
    const total=item.id==='g-smash'?12:2
    assert.equal(ammoSize(item.id),0)
    assert.equal(drugStock(row),total)
    assert.equal(row.paid,item.price*2)
    const before=structuredClone(h)
    for(let n=1;n<=total;n++){
      h.inventory=useDrug(h.inventory,0)
      assert.deepEqual(h.inventory[0],{...row,spent:n})
      assert.equal(drugStock(h.inventory[0]),total-n)
      assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
    }
    assert.throws(()=>useDrug(h.inventory,0),/израсходован/)
    assert.deepEqual(h.inventory,[{...row,spent:total}])
    assert.deepEqual({...h,inventory:[row]},before)
  }
})

test('CP2020 consuming a selected pack preserves other rows, money and the original array',()=>{
  const h=createCP()
  h.money=500
  acquire(h,'g-smash')
  acquire(h,'g-smash',{qty:2})
  acquire(h,'g-speedheal',{free:true})
  const before=structuredClone(h)
  const rows=Object.freeze(h.inventory.map(row=>Object.freeze(row)))
  const next=useDrug(rows,1)
  assert.deepEqual(h,before)
  assert.notEqual(next,rows)
  assert.equal(next[0],rows[0])
  assert.equal(next[2],rows[2])
  assert.notEqual(next[1],rows[1])
  assert.deepEqual(next.map(drugStock),[6,11,1])
  h.inventory=next
  const spent=structuredClone(h)
  assert.throws(()=>removeItem(h,1,true),/использованный препарат/)
  assert.deepEqual(h,spent)
  removeItem(h,1)
  assert.equal(h.money,200)
  removeItem(h,0,true)
  assert.equal(h.money,300)
  h.inventory=useDrug(h.inventory,0)
  assert.throws(()=>removeItem(h,0,true))
  removeItem(h,0)
  assert.deepEqual(h.inventory,[])
  assert.equal(h.money,300)
})

test('CP2020 drug imports and consumption reject fabricated counts, types and indices',()=>{
  const smash={id:'g-smash',qty:1,paid:100}
  const rows=[smash,{id:'g-medkit',qty:1,paid:0},{id:'w-ammo-rifle',qty:1,paid:0}]
  const before=structuredClone(rows)
  for(const n of [-1,0.5,'0',null,NaN,1,2,3])assert.throws(()=>useDrug(rows,n))
  for(const data of [null,{},[],[null],[{id:'unknown'}]])assert.throws(()=>useDrug(data,0))
  assert.deepEqual(rows,before)
  for(const spent of [0,-1,'1',null,1.5,NaN,7,Infinity]){
    const row={...smash,spent}
    assert.throws(()=>drugStock(row))
    assert.throws(()=>useDrug([row],0))
    assert.throws(()=>readInventory([row]))
  }
  for(const qty of [0,1.5,10000,'1'])assert.throws(()=>useDrug([{...smash,qty}],0))
  assert.throws(()=>readInventory([{id:'g-speedheal',qty:1,paid:0,spent:2}]))
  assert.throws(()=>readInventory([{id:'g-medkit',qty:1,paid:0,spent:1}]))
  assert.throws(()=>readInventory([{...smash,spent:1,paid:50}]))
  assert.deepEqual(readInventory([{...smash,spent:6}]),[{...smash,spent:6}])
})

test('CP2020 stock in print and on screen shows remaining units, actions only for usable packs',()=>{
  const h=createCP()
  for(const id of ['g-speedheal','g-smash','g-stim'])acquire(h,id,{free:true})
  assert.match(inventory(h),/data-action="cpDrugs"[^>]+data-value="0"/)
  h.inventory=useDrug(useDrug(h.inventory,0),1)
  for(const print of [true,false]){
    const html=inventory(h,print)
    assert.match(html,/Осталось доз · 0 \/ 1/)
    assert.match(html,/Осталось банок · 5 \/ 6/)
    assert.match(html,/Осталось доз · 1 \/ 1/)
    const apply=[...html.matchAll(/data-action="cpDrugs"[^>]+data-value="(\d+)"/g)]
    assert.deepEqual(apply.map(m=>m[1]),print?[]:['1','2'])
  }
  let html
  marketAction(h,{dataset:{action:'cpRemove',value:'1'}},{modal:{querySelector:()=>({})},show:(_,s)=>{html=s}})
  assert.match(html,/Препарат уже использовали/)
  assert.match(html,/data-cp-undo disabled/)
  assert.doesNotMatch(html,/боеприпас/)
})
