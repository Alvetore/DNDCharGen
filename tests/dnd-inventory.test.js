import test from 'node:test'
import assert from 'node:assert/strict'
import {backgrounds,equipment} from '../catalog.js'
import {calculate,changeGear,coinTransaction,coinValue,createHero,readHero} from '../rules.js'
import {fromLss,toLss} from '../lss.js'
import {purseEditor,shopRows,shopContents} from '../views.js'

const item=name=>equipment.findIndex(e=>e.name===name)
const dagger=item('Кинжал'),shield=item('Щит'),unpriced=equipment.findIndex(e=>e.price==null)
const hero=extra=>readHero({...createHero(),noBgPack:true,gear:-1,...extra})
const trade=(h,index,action)=>changeGear(h,calculate(h),index,action)
function transact(h,mode,values){
  const d=calculate(h),snapshot=structuredClone(h)
  const result=coinTransaction(h,d,mode,values)
  assert.deepEqual(h,snapshot,'preview must not change the character')
  assert.equal(result.error,undefined)
  h.coins=result.coins
  h.extraGold=result.extraGold
  assert.deepEqual(calculate(h).coins,result.coins)
  assert.equal(calculate(h).gold,result.gold)
  return result
}

test('a hero with no money can take weapons, a shield and items without a fixed price',()=>{
  const h=hero(),before=calculate(h)
  assert.equal(before.gold,0)
  assert.match(trade(h,dagger,'buy'),/Не хватает/)
  assert.match(trade(h,unpriced,'buy'),/нет фиксированной цены/)
  assert.deepEqual(h.cart,[])
  for(const i of [dagger,shield,unpriced])assert.equal(trade(h,i,'takeGear'),undefined)
  const d=calculate(h)
  assert.equal(d.gold,0)
  assert.ok(d.attacks.some(a=>a.name==='Кинжал'))
  assert.ok(d.shield)
  assert.equal(d.ac,before.ac+2)
  assert.deepEqual(d.addedItems,['Кинжал','Щит',equipment[unpriced].name])
  assert.equal(trade(h,shield,'dropGear'),undefined)
  assert.equal(calculate(h).ac,before.ac)
  assert.equal(calculate(h).gold,0)
  assert.deepEqual(readHero(h),h)
  assert.match(shopRows(d,{query:'Кинжал'}),/data-action="takeGear".*Взять.*data-action="buy".*disabled/s)
})

test('identical gifts and discounted purchases keep separate quantities and refunds',()=>{
  const h=hero({bg:backgrounds.findIndex(b=>b.feat==='Мастеровой'),extraGold:1.6})
  for(const op of ['takeGear','buy','takeGear'])assert.equal(trade(h,dagger,op),undefined)
  assert.equal(calculate(h).gold,0)
  assert.match(shopContents(h,calculate(h)),/Получено.*Кинжал × 2.*Куплено.*Кинжал/s)
  for(let n=0;n<2;n++)assert.equal(trade(h,dagger,'dropGear'),undefined)
  assert.ok(trade(h,dagger,'dropGear'))
  assert.equal(calculate(h).gold,0)
  assert.deepEqual(h.cart,[dagger])
  assert.equal(trade(h,dagger,'removeItem'),undefined)
  assert.ok(trade(h,dagger,'removeItem'))
  assert.equal(calculate(h).gold,1.6)
})

test('old and malformed saves do not turn purchases into gifts or bypass list limits',()=>{
  const h=hero({cart:[dagger,-1,null,unpriced,0.2],extraGold:5})
  delete h.loot
  assert.deepEqual(readHero(h).loot,[])
  assert.equal(calculate(readHero(h)).gold,3)
  const list=[-1,null,'0',0.2,equipment.length,...Array(501).fill(dagger)]
  const full=hero({cart:list,loot:list,extraGold:1200})
  for(const items of [full.cart,full.loot])assert.deepEqual(items,Array(500).fill(dagger))
  for(const op of ['takeGear','buy'])assert.match(trade(full,shield,op),/500/)
  assert.ok(trade(full,1.5,'takeGear'))
  assert.ok(trade(full,dagger,'sell'))
  assert.equal(calculate(full).gold,200)
})

test('the purse preserves exact coins and attunement notes across transactions and purchases',()=>{
  const h=hero({attunements:[{checked:true,name:'Амулет'}]})
  const html=purseEditor(calculate(h))
  for(const key of ['pp','gp','ep','sp','cp'])assert.ok(html.includes('name="'+key+'"'))
  const deposit={pp:1,gp:4,ep:1,sp:8,cp:2}
  assert.equal(transact(h,'receive',deposit).gold,15.32)
  assert.equal(transact(h,'spend',{gp:2,sp:1,cp:1}).exchanged,false)
  assert.equal(trade(h,dagger,'buy'),undefined)
  assert.deepEqual(calculate(h).coins,{pp:1,gp:0,ep:1,sp:7,cp:1})
  assert.deepEqual(fromLss(toLss(h)).hero,h)
  assert.equal(trade(h,dagger,'removeItem'),undefined)
  assert.deepEqual(calculate(h).coins,{pp:1,gp:2,ep:1,sp:7,cp:1})
  assert.equal(transact(h,'set',{}).gold,0)
  assert.deepEqual(h.attunements,[{checked:true,name:'Амулет'}])
})

test('change, mixed denominations and a negative balance after changing starting gear',()=>{
  const h=hero()
  transact(h,'set',{pp:1})
  const spent=transact(h,'spend',{gp:2,cp:1})
  assert.equal(spent.exchanged,true)
  assert.deepEqual(spent.coins,{pp:0,gp:7,ep:0,sp:9,cp:9})
  assert.equal(spent.gold,7.99)
  transact(h,'set',{ep:2,sp:4,cp:9})
  assert.equal(transact(h,'spend',{gp:1,cp:49}).gold,0)
  const debt=hero({cart:[dagger]})
  assert.equal(calculate(debt).gold,-2)
  assert.equal(transact(debt,'receive',{gp:3}).gold,1)
  assert.equal(trade(debt,dagger,'removeItem'),undefined)
  assert.equal(calculate(debt).gold,3)
})

test('invalid, empty or unaffordable transfers never mutate the sheet',()=>{
  const h=hero({extraGold:5}),d=calculate(h),before=structuredClone(h)
  for(const [mode,gp] of [['spend',6],['spend',0],['receive',0],['set',-1],['set',0.5],['set',NaN],
    ['spend',Infinity],['receive',99999],['set','4'],['unknown',1]]){
    assert.ok(coinTransaction(h,d,mode,{gp}).error)
  }
  assert.deepEqual(h,before)
})

test('spending exactly conserves copper value without negative denominations',()=>{
  for(let i=0;i<500;i++){
    const coins={pp:i%4,gp:i%7,ep:i%5,sp:i%3,cp:i%11}
    const request={gp:i%10,ep:i%2,sp:i%13,cp:i%17}
    const balance=Math.round(coinValue(coins)*100),cost=Math.round(coinValue(request)*100)
    const result=coinTransaction({extraGold:balance/100},{coins},'spend',request)
    if(cost>balance||!cost)assert.ok(result.error)
    else{
      assert.equal(result.gold,(balance-cost)/100)
      assert.ok(Object.values(result.coins).every(n=>Number.isInteger(n)&&n>=0))
    }
  }
})

test('LSS retains cash and duplicate items, including external edits and total-only purses',()=>{
  const h=hero({extraGold:12.51,coins:{pp:1,gp:2,ep:1,cp:1}})
  for(const op of ['takeGear','buy','takeGear'])assert.equal(trade(h,dagger,op),undefined)
  const file=toLss(h),data=JSON.parse(file.data)
  assert.deepEqual(fromLss(file).hero,h)
  const d=calculate(fromLss(data).hero)
  assert.equal((d.pack.match(/Кинжал/g)||[]).length,3)
  assert.deepEqual(d.coins,{pp:1,gp:0,ep:1,sp:0,cp:1})
  data.text.equipment={value:'<p>Карта</p>'}
  const edited=fromLss({...file,data}).hero
  assert.deepEqual([edited.loot,edited.cart],[[],[]])
  assert.equal(calculate(edited).pack,'Карта')
  assert.equal(calculate(edited).gold,10.51)
  for(const coins of [{total:{value:3.01}},{gp:{value:3},cp:{value:1}}]){
    data.coins=coins
    const saved=fromLss({...file,data}).hero
    assert.equal(calculate(saved).gold,3.01)
    assert.deepEqual(calculate(saved).coins,{pp:0,gp:3,ep:0,sp:0,cp:1})
    assert.deepEqual(fromLss(toLss(saved)).hero,saved)
  }
})
