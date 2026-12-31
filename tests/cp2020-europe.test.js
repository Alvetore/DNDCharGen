import test from 'node:test'
import assert from 'node:assert/strict'
import {roles} from '../cp2020-data.js'
import {createCP,changeCP,calculateCP,readCP,skillBase} from '../cp2020.js'
import {euPlaces,euFamily,euSiblings,euWindfall,euCourts,euOffences,euPenalties,euMissing} from '../cp2020-europe.js'
import {euGuide} from '../cp2020-europe-guide.js'
import {euGear,euMonthly} from '../cp2020-europe-gear.js'
import {acquire,quote,readInventory,removeItem,monthlyBill,payMonthlyBill,toggleArmor} from '../cp2020-market.js'
import {cpGuide} from '../cp2020-book.js'
import {sheet} from '../cp2020-views.js'
import {findEntries} from '../book.js'
import {importFile} from '../lss.js'

const wallet=(money=1000000)=>({...createCP(),money})
test('European guide covers the map, roles, UK cross-links and local products',()=>{
  assert.equal(euPlaces.size,70)
  assert.equal(euGuide.length,130)
  assert.equal(new Set(euGuide.map(e=>e.id)).size,euGuide.length)
  const search=(q,group)=>findEntries(7,q,{group},new Set(),cpGuide)
  assert.equal(search('Путеводитель по Европе')[0].key,'cp2020/europe/entry')
  assert.equal(search('Кремль','Окраины')[0].key,'cp2020/europe/moscow')
  const prague=search('Прага','Новая Центральная Европа')
  assert.equal(prague[0].key,'cp2020/europe/prague')
  assert.ok(prague.some(e=>e.key==='cp2020/europe/czechia'))
  for(const key of Object.keys(roles)){
    const role='cp2020/role/'+key,article='cp2020/europe/role-'+key
    assert.ok(cpGuide.book.get(role).related.includes(article))
    assert.ok(cpGuide.book.get(article).related.includes(role))
  }
  assert.ok(cpGuide.book.get('cp2020/uk/entry').related.includes('cp2020/europe/uk'))
  assert.equal(findEntries(3,'',{edition:'Путеводитель по Европе'},new Set(),cpGuide).length,52)
  for(const item of euGear){
    const record=cpGuide.book.get('cp2020/item/'+item.id)
    assert.ok(record.related.some(key=>key.startsWith('cp2020/europe/')),item.id)
  }
})

test('Travel does not set origin, modify skills or mix British and European rules',()=>{
  const h=createCP(),legacy={...h}
  for(const key of ['euPlace','euOrigin','euLanguage'])delete legacy[key]
  assert.deepEqual(readCP(legacy),h)
  assert.doesNotMatch(sheet(h,calculateCP(h),true),/Европа/)
  changeCP(h,'ukPlace','truro')
  changeCP(h,'ukRecord',3)
  const initial=calculateCP(h)
  for(const key of euPlaces.keys()){
    changeCP(h,'euPlace',key)
    assert.equal(h.euPlace,key)
    assert.deepEqual(calculateCP(h),initial)
    assert.deepEqual(readCP(h),h)
  }
  changeCP(h,'euPlace','paris')
  changeCP(h,'euOrigin','europe')
  assert.deepEqual(euMissing(h),['education','language'])
  changeCP(h,'ranks.education',2)
  changeCP(h,'ranks.language',4)
  assert.deepEqual(euMissing(h),[])
  changeCP(h,'euOrigin','core')
  assert.deepEqual(euMissing(h),['programming'])
  assert.ok(calculateCP(h).issues.some(issue=>issue.includes('Программирование')))
  changeCP(h,'ranks.programming',2)
  h.euLanguage='<тест>'
  assert.deepEqual(euMissing(h),[])
  assert.equal(calculateCP(h).budgets.pickup[0],8)
  changeCP(h,'role','netrunner')
  assert.equal(calculateCP(h).budgets.career[0],4)
  assert.equal(calculateCP(h).budgets.pickup[0],4)
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  const printed=sheet(h,calculateCP(h),true)
  assert.match(printed,/Париж.*Ядро Европы.*&lt;тест&gt;.*Труро.*СУС · 3/s)
  assert.doesNotMatch(printed,/<тест>|<input|<button/)
  for(const extra of [{euPlace:null},{euPlace:'truro'},{euPlace:'clinics'},{euPlace:['paris']},{euOrigin:'__proto__'},
    {euOrigin:1},{euLanguage:'я'.repeat(71)},{euLanguage:{}}])assert.throws(()=>readCP({...h,...extra}),/Cyberpunk 2020/)
  changeCP(h,'euOrigin','')
  assert.equal(h.ranks.language,4)
  assert.equal(h.euPlace,'paris')
})

test('European family and money tables apply only the page 178 changes',()=>{
  assert.match(euFamily('europe',9),/безработный/)
  assert.match(euFamily('core',8),/безработный/)
  assert.match(euFamily('europe',8),/основной/)
  for(const n of [1,2,3]){
    assert.match(euFamily('core',n,4),/основной/)
    assert.match(euFamily('europe',n,5),/Комиссионер/)
    assert.throws(()=>euFamily('core',n))
  }
  assert.deepEqual([1,2,3,4,5,6].map(euSiblings),[1,1,2,3,0,0])
  assert.equal(euWindfall([10,1,4]),1500)
  for(const f of [()=>euFamily('',1,6),()=>euSiblings(7),()=>euWindfall([2,10]),()=>euWindfall([1,2,11])])assert.throws(f)
})

test('Jurisdiction table distinguishes Interpol and all three territorial codes',()=>{
  assert.equal(euOffences.length,17)
  for(const [,codes] of euOffences){
    assert.equal(codes.length,euCourts.length)
    for(const code of codes)assert.ok(euPenalties[code])
  }
  assert.deepEqual(euOffences.at(-1),['Хулиганство','FFDS'])
  assert.deepEqual(euOffences[11],['Кража','DFDE'])
  assert.match(euPenalties.S,/Социальные/)
})

test('European cards use a one-time application fee and a regional multiplier on the whole application',()=>{
  const h=wallet()
  assert.equal(quote(h,'eu-card-white',{qty:4}).row.paid,550)
  assert.equal(quote(h,'eu-card-green',{qty:10,urgent:1}).row.paid,2400)
  assert.equal(quote(h,'eu-card-yellow',{qty:52}).row.paid,26150)
  assert.equal(quote(h,'eu-card-red',{urgent:1}).row.paid,400)
  assert.equal(quote(h,'eu-sponsor',{north:1}).row.paid,300000)
  for(const [color,qty] of [['white',5],['green',11],['yellow',53],['red',2]]){
    assert.throws(()=>acquire(h,'eu-card-'+color,{qty}))
  }
  assert.equal(quote(h,'eu-plane',{qty:800}).row.paid,160)
  assert.equal(quote(h,'eu-maglev',{qty:800}).row.paid,80)
  assert.throws(()=>quote(h,'eu-athens',{price:999.99}))
  const row=acquire(h,'eu-card-white',{qty:2,north:1,urgent:1})
  assert.equal(row.paid,720)
  assert.deepEqual(readInventory([row]),[row])
  for(const patch of [{north:0},{urgent:0},{qty:8},{paid:721},{urgent:'1'}])assert.throws(()=>readInventory([{...row,...patch}]))
  removeItem(h,0,true)
  assert.deepEqual(h,wallet())
})

test('Regional billing is atomic, includes only marked services and preserves the quoted historical price',()=>{
  assert.equal(euMonthly.length,25)
  assert.equal(cpGuide.book.get('cp2020/item/eu-debit').fields.Цена,'0 / 0 / 20 eb / месяц')
  const h=wallet(1244.99),before=structuredClone(h)
  const ids=['eu-house-3','eu-power'],options={region:2,area:2,zone:2}
  assert.equal(monthlyBill(h,ids,options).paid,1245)
  for(const bad of [ids,[],['eu-power','eu-power'],['eu-water','eu-public'],['eu-plane']]){
    assert.throws(()=>payMonthlyBill(h,bad,options))
    assert.deepEqual(h,before)
  }
  h.money=1245
  const {rows}=payMonthlyBill(h,ids,options)
  assert.equal(h.money,0)
  assert.deepEqual(rows.map(row=>row.paid),[1125,120])
  assert.deepEqual(readCP(h),h)
  for(const patch of [{zone:1},{area:4},{region:5},{qty:2},{paid:0.01}])assert.throws(()=>readInventory([{...rows[0],...patch}]))
  removeItem(h,0,true)
  assert.equal(h.money,1125)
  assert.equal(quote(h,'eu-cube',{area:2,zone:3}).row.paid,300)
  assert.equal(quote(h,'eu-water',{region:1,area:1,qty:3}).row.paid,30)
  assert.equal(quote(h,'eu-debit',{region:2}).row.paid,20)
  assert.throws(()=>quote(h,'eu-debit',{region:1}))
  assert.equal(acquire(h,'eu-debit',{region:1,citizen:1}).paid,0)
  assert.throws(()=>readInventory([{...h.inventory.at(-1),citizen:0}]))
  h.inventory=Array(499).fill(rows[0])
  assert.throws(()=>payMonthlyBill(h,ids,options),/инвентаре/)
})

test('European permanent bonuses change derived values without buying creation points or adding temporary effects',()=>{
  const h=wallet(),original=calculateCP(h)
  acquire(h,'eu-bio-map')
  const body=acquire(h,'eu-bio-body',{qty:2,double:1})
  assert.equal(body.paid,13600)
  assert.throws(()=>acquire(h,'eu-bio-body'))
  assert.throws(()=>readInventory([body,body]))
  assert.throws(()=>readInventory([{...body,double:0}]))
  acquire(h,'eu-bio-ma',{qty:4})
  acquire(h,'eu-bio-ref')
  acquire(h,'eu-bio-attr',{qty:3})
  acquire(h,'eu-bio-pain')
  const d=calculateCP(h)
  assert.deepEqual(d.budgets,original.budgets)
  assert.deepEqual([d.current.body,d.current.attr,d.current.ref,d.current.ma,d.carry,d.stun,d.btm],[10,8,9,11,100,10,4])
  assert.equal(d.run,original.run+12)
  assert.equal(d.initiative,original.initiative+1)
  assert.equal(skillBase(h,d,'handgun'),skillBase(h,original,'handgun')+1)
  assert.equal(d.loss,0)
  assert.deepEqual(readCP(h),h)
  removeItem(h,1,true)
  assert.equal(calculateCP(h).current.body,original.current.body)
})

test('Enhanced skin is a permanent inner layer and cannot bypass the three layer cap',()=>{
  const h=wallet()
  acquire(h,'eu-bio-skin')
  assert.throws(()=>acquire(h,'eu-bio-skin'))
  assert.ok(Object.values(calculateCP(h).protection).every(v=>v===6))
  acquire(h,'a-medium-jacket')
  toggleArmor(h,1)
  acquire(h,'a-light-jacket')
  toggleArmor(h,2)
  const before=structuredClone(h)
  assert.throws(()=>acquire(h,'c-skinweave',{},()=>2),/три слоя/)
  assert.deepEqual(h,before)
  removeItem(h,0,true)
  assert.equal(calculateCP(h).armor.sp.head,0)
})
