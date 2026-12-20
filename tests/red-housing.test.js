import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {improve} from '../red-advancement.js'
import {homes,lifestyles,housingBill,readHousing,rentFor,sleepPenalty,updateHousing} from '../red-housing.js'
import {housingSummary,housingView,changeHousing} from '../red-housing-views.js'

function setup(role='solo',rank=4,previousRoles={}){
  const h={...createRed(),role,rank,previousRoles}
  const d=calculateRed(h)
  const change=(...args)=>assert.equal(updateHousing(h,d,...args),'')
  const reject=(...args)=>{
    const before=structuredClone(h)
    assert.ok(updateHousing(h,d,...args))
    assert.deepEqual(h,before)
  }
  return {h,d,change,reject,bill:()=>housingBill(h,d)}
}

test('RED builder shows current housing and marks only unpaid items as planned',()=>{
  const {h,d,change}=setup()
  change('home','studio')
  assert.equal(housingSummary(h,d),'Стартовый месяц оплачен · Грузовой контейнер · На киббле')
  change('next')
  change('food')
  assert.equal(housingSummary(h,d),'Месяц 2 · Ожидает оплаты · Квартира-студия (план) · На киббле')
  change('rent')
  assert.equal(housingSummary(h,d),'Месяц 2 · Оплачено · Квартира-студия · На киббле')
  const manager=setup('exec')
  assert.equal(housingSummary(manager.h,manager.d),'Стартовый месяц оплачен · Корпоративный конапт · На хороших полуфабрикатах')
})

test('RED first month is prepaid and later costs come from the selected plan exactly once',()=>{
  const {h,bill,change,reject}=setup()
  assert.equal(bill().paidHome,'container')
  assert.equal(bill().paidLife,'kibble')
  assert.equal(bill().total,1100)
  reject('pay')
  change('next')
  reject('next')
  assert.equal(h.money,2550)
  change('pay')
  assert.equal(h.money,1450)
  reject('rent')
  reject('pay')
  change('home','studio')
  change('lifestyle','prepack')
  assert.equal(bill().paidHome,'container')
  assert.equal(bill().paidLife,'kibble')
  assert.equal(bill().total,1800)
  assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
  change('next')
  reject('pay')
  assert.equal(h.money,1450)
})

test('RED food and rent can be paid in either order without paying the same item twice',()=>{
  const {h,bill,change,reject}=setup()
  h.money=100
  change('next')
  reject('rent')
  reject('pay')
  change('food')
  reject('food')
  reject('lifestyle','good')
  reject('next')
  assert.equal(bill().total,1000)
  change('home','street')
  assert.equal(bill().total,0)
  change('pay')
  assert.equal(h.money,0)
  change('home','cube')
  change('next')
  h.money=600
  change('rent')
  reject('home','container')
  reject('rent')
  assert.equal(bill().total,100)
  change('pay')
  assert.equal(h.money,0)
  reject('pay')
})

test('RED executive housing tracks Teamwork at 2, 7 and 10 without rewriting the starting role',()=>{
  const manager=setup('exec')
  assert.equal(manager.bill().paidHome,'corporate')
  assert.equal(manager.bill().total,600)
  const {h,d,bill,change}=setup('solo',2,{exec:7})
  assert.equal(bill().paidLife,'good')
  assert.equal(bill().home,'house')
  assert.equal(bill().rent,0)
  assert.equal(rentFor(h,d,'mansion'),null)
  d.ranks.exec=10
  assert.equal(bill().home,'mansion')
  change('home','penthouse')
  assert.equal(bill().total,600)
  const second=setup().h
  second.ip=180
  assert.equal(improve(second,'career','exec'),'')
  assert.equal(housingBill(second,calculateRed(second)).total,1100)
  assert.equal(improve(second,'role','exec'),'')
  const copy=readRed(JSON.parse(JSON.stringify(second)))
  const plan=housingBill(copy,calculateRed(copy))
  assert.equal(plan.total,100)
  assert.equal(plan.paidHome,'container')
  assert.equal(plan.paidLife,'kibble')
})

test('RED property purchase is distinct from rent and survives moving elsewhere',()=>{
  const {h,d,bill,change,reject}=setup()
  assert.equal(Object.keys(homes).length,11)
  assert.deepEqual(Object.values(lifestyles).map(row=>row[1]),[100,300,600,1500])
  reject('buy')
  change('home','corporate')
  change('next')
  assert.equal(bill().total,null)
  reject('pay')
  reject('buy')
  change('home','house')
  reject('rent')
  reject('buy')
  h.money=215100
  change('buy')
  assert.equal(h.money,15100)
  reject('buy')
  change('pay')
  assert.equal(h.money,15000)
  change('home','container')
  change('buy')
  assert.equal(h.money,0)
  assert.equal(rentFor(h,d,'container'),0)
  change('home','house')
  assert.equal(bill().total,100)
  assert.deepEqual(readHousing(h.housing).owned,['house','container'])
})

test('RED sleep deprivation stacks by day and exhaustion adds a single penalty',()=>{
  const {h,d,change}=setup()
  change('short')
  change('short')
  change('tired',true)
  change('tired',true)
  assert.equal(sleepPenalty(h),6)
  assert.match(housingView(h,d,true),/−6 ко всем действиям/)
  change('rest')
  assert.equal(sleepPenalty(h),0)
  const dice=(op,...faces)=>changeHousing(h,calculateRed(h),{dataset:{value:op}},{
    askDice:(title,groups,done)=>done(()=>faces.shift(),true),done:()=>{}
  })
  dice('street',9)
  assert.equal(sleepPenalty(h),2) // 6 + 9 = 15, нужно превысить СЛ
  dice('wild',10,2)
  assert.equal(sleepPenalty(h),0)
  dice('street',1,5)
  assert.equal(sleepPenalty(h),2)
  h.damage=d.hp-1
  assert.equal(calculateRed(h).penalty,4)
  assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
})

test('RED housing shows available sleeping gear and prints the record without controls',()=>{
  const {h,d}=setup('nomad')
  h.fleet={active:1,slots:[{id:'car',damage:0,wear:0},{target:1,mod:'heavy'},{target:1,mod:'cabin'}]}
  d.gear.count.bed=1
  const screen=housingView(h,d)
  assert.match(screen,/жилой отсек · Автомобиль/)
  assert.match(screen,/надувная кровать/)
  assert.match(screen,/data-value="next"/)
  const paper=housingView(h,d,true)
  assert.match(paper,/Грузовой контейнер/)
  assert.doesNotMatch(paper,/<(?:button|select|input|details)\b/)
})

test('RED housing rejects malformed imports, duplicate deeds and unknown choices',()=>{
  const {reject}=setup()
  const raw=readHousing()
  const legacy=createRed()
  delete legacy.housing
  assert.deepEqual(readRed(legacy).housing,raw)
  for(const entry of [null,[],{},...[
    {month:0},{short:-1},{short:1.5},{tired:1},{owned:['street']},{owned:['studio','studio']},
    {owned:['__proto__']},{owned:null},{home:['studio']},{lifestyle:'constructor'},{paidHome:'container'},
    {month:2,paidLife:'bad'},{month:2,paidHome:{}}
  ].map(patch=>({...raw,...patch}))])assert.throws(()=>readHousing(entry))
  reject('home','constructor')
  reject('lifestyle','__proto__')
  reject('tired','true')
})
