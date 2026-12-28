import test from 'node:test'
import assert from 'node:assert/strict'
import {adjustRedFunds,calculateRed,createFromTemplate,createRed,readRed,roles,setRedFunds} from '../red.js'
import {sheetHit,changeHitZone} from '../red-sheet.js'
import {pendingTraumaLinks} from '../red-trauma-views.js'
import {bankDialog,editor,introActions,moneyDialog,sheet,sheetNav} from '../red-views.js'
import {changePurchase} from '../red-gear.js'
import {buyAcpa,pilotAcpa} from '../red-acpa.js'
import {startMission} from '../red-missions.js'
import {takeDose} from '../red-street.js'
import {chaseSources,newDriver,beginChase,endChase} from '../red-chase.js'

const solo=()=>createFromTemplate({name:'Дым',role:'solo',method:'street',rolls:[6]})
test('RED cash and account corrections replace both balances together, allowing zero',()=>{
  const h={...createRed(),money:500,bank:1200}
  const before=structuredClone(h)
  for(const n of [-1,0.5,NaN,Infinity,'',null,1000000000]){
    assert.ok(setRedFunds(h,n,0))
    assert.ok(setRedFunds(h,100,n))
    assert.deepEqual(h,before)
  }
  assert.equal(setRedFunds(h,999999999,0),'')
  assert.deepEqual(readRed(h),{...before,money:999999999,bank:0})
  assert.equal(setRedFunds(h,0,500),'')
  assert.deepEqual(readRed(h),{...before,money:0,bank:500})
})
test('RED income and expenses change only the selected balance and survive a reload',()=>{
  const h={...createRed(),money:500,bank:1200}
  assert.equal(adjustRedFunds(h,'money','add',75),'')
  assert.deepEqual([h.money,h.bank],[575,1200])
  assert.equal(adjustRedFunds(h,'bank','subtract',1200),'')
  assert.deepEqual([h.money,h.bank],[575,0])
  assert.equal(adjustRedFunds(h,'money','subtract',575),'')
  assert.equal(adjustRedFunds(h,'bank','add',999999999),'')
  assert.deepEqual([h.money,h.bank],[0,999999999])
  assert.deepEqual(readRed(h),h)
})
test('RED invalid amounts, insufficient funds and overflow leave the character unchanged',()=>{
  const h={...createRed(),money:50,bank:999999998}
  const before=structuredClone(h)
  for(const amount of [0,-5,1.5,NaN,Infinity,'10',null]){
    assert.ok(adjustRedFunds(h,'money','add',amount))
    assert.ok(adjustRedFunds(h,'bank','subtract',amount))
  }
  assert.ok(adjustRedFunds(h,'ip','add',10))
  assert.ok(adjustRedFunds(h,'money','unknown',10))
  assert.match(adjustRedFunds(h,'money','subtract',51),/Недостаточно наличных/)
  assert.match(adjustRedFunds(h,'bank','subtract',999999999),/Недостаточно денег на счёте/)
  assert.match(adjustRedFunds(h,'bank','add',2),/Максимальный/)
  assert.deepEqual(h,before)
})
test('RED wallet is editable on the sheet, keeps transfers separate and prints without buttons',()=>{
  const h={...createRed(),money:500,bank:1200},d=calculateRed(h)
  const page=sheet(h,d)
  assert.deepEqual([...page.matchAll(/data-action="redMoney" data-value="([^"]+)"/g)].map(m=>m[1]),['gear','cyber','garage','extra'])
  const form=moneyDialog(h)
  assert.match(form,/name="account" value="money" checked/)
  assert.match(moneyDialog(h,'bank'),/name="account" value="bank" checked/)
  assert.match(form,/min="1" max="999999999"[^>]+name="amount" required/)
  assert.match(form,/data-action="redAdjustFunds"[^>]+data-value="add"/)
  assert.match(form,/data-action="redAdjustFunds"[^>]+data-value="subtract"/)
  assert.match(form,/name="money" required value="500"/)
  assert.match(form,/name="bank" required value="1200"/)
  assert.doesNotMatch(form,/data-red-number/)
  assert.match(editor(h,d,{step:3}),/data-red-number="money"[\s\S]*data-red-number="bank"/)
  assert.equal(bankDialog(h).match(/data-action="redTransfer"/g).length,2)
  assert.match(bankDialog(h),/data-action="redMoney"/)
  assert.doesNotMatch(sheet(h,d,true),/redMoney|<button/)
})
const hit=(h,amount=14,zone='body',kind='normal')=>sheetHit(h,calculateRed(h),zone,amount,kind,false)
test('RED play has six distinct pages, one health form and role-specific tools for each career',()=>{
  const tabs=['top','skills','gear','garage','net','extra']
  assert.match(introActions(true),/data-action="redNotes"[^>]+aria-haspopup="dialog"/)
  assert.doesNotMatch(introActions(false),/data-action="redNotes"/)
  for(const role of Object.keys(roles)){
    const h=createFromTemplate({name:'Дым',role,method:'street',rolls:[6]})
    const d=calculateRed(h),page=sheet(h,d),nav=sheetNav(h,d)
    assert.deepEqual([...nav.matchAll(/data-action="jump"[^>]*data-value="([^"]+)"/g)].map(m=>m[1]),tabs)
    const pages=page.split(/(?=data-page=")/).slice(1)
    assert.deepEqual(pages.map(part=>part.split('"')[1]),tabs)
    const [main,skills,gear,garage,net,extra]=pages
    assert.match(garage,/data-part="garage"[\s\S]*data-action="redGarage"[^>]+data-value="catalog"/)
    assert.deepEqual([...page.matchAll(/data-bag-page="([^"]+)"/g)].map(m=>m[1]),['gear','implants'])
    assert.deepEqual([...gear.matchAll(/data-action="redInventory"[^>]*data-value="([^"]+)"/g)].map(m=>m[1]),['gear','implants'])
    assert.match(gear,/data-bag-page="implants"[^>]+data-part="implants"/)
    assert.match(skills,/data-search="redSkills"/)
    assert.doesNotMatch(skills,/data-focus-name=/)
    assert.match(extra,/data-focus-name="add"/)
    assert.match(extra,/data-part="story"/)
    assert.doesNotMatch(nav+page,/data-action="(?:redNotes|redSections|redArmorHit)"|id="hpAmount"/)
    assert.match(nav,/data-action="redHealth"/)
    assert.equal(page.match(/class="redHitPanel"/g)?.length,1)
    assert.equal(page.match(/id="redHit"/g)?.length,1)
    const form=page.split('id="redHit"')[1].split('</form>')[0]
    assert.match(form,/<option value="normal">Обычный/)
    assert.match(form,/<option value="direct">Прямой по ПЗ/)
    assert.equal(form.match(/name="amount"/g)?.length,1)
    assert.match(form,/data-action="redHealHit"/)
    for(const key of ['role','combat','trauma']){
      assert.ok(main.includes('data-part="'+key+'"'))
    }
    assert.match(nav,/data-value="net"[^>]*>[\s\S]*?<span>Нетраннинг<\/span>/)
    assert.doesNotMatch(main,/class="redNet"|data-red-role-panel="network"/)
    assert.equal(page.match(/class="redNet"/g)?.length,1)
    assert.match(net,/class="redNet"[\s\S]*data-value="personalDeck"/)
    assert.equal((net.match(/data-value="quick:/g)||[]).length,role==='netrunner'?9:0)
    assert.equal(net.includes('data-action="redNet"'),role==='netrunner')
    for(const [name,owner] of [['redWorkshop','tech'],['redPharmacy','medtech']]){
      assert.equal(main.includes('class="'+name+'"'),role===owner,role+' · '+name)
    }
    assert.doesNotMatch(sheet(h,d,true),/data-page=|data-bag-page=|id="redHit"|redHealHit|redArmorHit|redSkillFilters|redBattleHeader|<button/)
  }
})
test('RED netrunner without a deck can start with the market, a custom deck or offline checks',()=>{
  const h={...createRed(),role:'netrunner',rank:4}
  const page=sheet(h,calculateRed(h)).split('data-page="net"')[1].split('data-page="extra"')[0]
  assert.match(page,/data-action="redShop"[^>]+data-value="decks"/)
  assert.match(page,/data-value="personalDeck"/)
  assert.match(page,/data-value="personalProgram:reserve"/)
  assert.equal(page.match(/data-value="quick:/g)?.length,9)
  assert.doesNotMatch(page,/data-value="enter"|data-red-deck="item"|undefined|NaN/)
  for(const part of ['netInterface','netPrograms']){
    assert.ok(page.includes('data-part="'+part+'"'))
    assert.ok(page.includes('data-value="'+part+'"'))
  }
})
test('RED sheet links to active rules once and keeps inactive tools in Extra',()=>{
  const h=createRed()
  h.money=50000
  for(const key of ['link','plugs','plugs','blackLace'])assert.equal(changePurchase(h,key,1),'')
  const main=()=>sheet(h,calculateRed(h)).split('data-page="skills"')[0]
  assert.doesNotMatch(main(),/redActiveTools/)
  assert.equal(takeDose(h,'blackLace',5),'')
  assert.equal(buyAcpa(h,'guardian'),'')
  assert.equal(pilotAcpa(h,0),'')
  assert.equal(startMission(h,{tier:'danger',title:'Рейс',away:true,budget:30000,pay:6000}),'')
  h.tarot.enabled=true
  h.housing.short=1
  const d=calculateRed(h),driver=chaseSources(h,d)[0]
  h.chase.rows.push(newDriver(driver,0,true),newDriver({...driver,name:'Цель'},1))
  assert.equal(beginChase(h.chase,d,()=>5),'')
  const before=structuredClone(h),html=sheet(h,d)
  const links=[...main().matchAll(/data-action="jump"[^>]*data-value="([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(links.sort(),['acpa','chase','housing','mission','street','tarot'])
  const extra=html.split('data-page="extra"')[1]
  for(const key of links)assert.equal(extra.split('data-part="'+key+'"').length,2)
  assert.match(html,/При броске будет учтён штраф −2/)
  assert.deepEqual(h,before)
  endChase(h.chase)
  assert.doesNotMatch(main(),/data-value="chase"/)
})
test('RED direct HP entry on the shared form ignores head protection and multipliers and can be undone',()=>{
  const h=solo(),before=structuredClone(h)
  const direct=hit(h,14,'head','direct')
  assert.equal(direct.message(calculateRed(h)),'ПЗ 45 → 31')
  assert.equal(h.damage,14)
  assert.deepEqual(h.wear,before.wear)
  assert.deepEqual(h.trauma,before.trauma)
  direct.undo()
  assert.deepEqual(h,before)
})
test('RED undo restores worn armor and mortal hit effects without replacing unrelated player notes',()=>{
  const h=solo()
  h.damage=6
  const shot=hit(h)
  assert.equal(shot.message(calculateRed(h)),'ПЗ 39 → 36 · Тело · ОС 11 → 10 · Поглощено 11')
  h.notes='Погоня'
  shot.undo()
  assert.deepEqual([h.damage,h.wear.body,h.notes],[6,0,'Погоня'])
  h.damage=45
  const before=structuredClone(h)
  const mortal=hit(h,14,'head','piercing')
  assert.deepEqual([h.trauma.pending.head,h.trauma.penalty,h.wear.head],[1,1,2])
  assert.match(mortal.message(calculateRed(h)),/Добавьте травму/)
  const page=sheet(h,calculateRed(h))
  assert.match(page,/Травмы и спасбросок · добавить 1/)
  assert.match(page,/class="small redUrgent" data-action="redTrauma" aria-label="Голова · 2к6 · осталось 1" data-value="roll:head"/)
  assert.doesNotMatch(page,/Тело · 2к6 · осталось/)
  assert.match(pendingTraumaLinks(h),/Травмы · Голова · 1.*data-injury-zone="head"/)
  mortal.undo()
  assert.equal(pendingTraumaLinks(h),'')
  assert.deepEqual(h,before)
  assert.deepEqual(readRed(h),before)
})
test('RED the shield disables personal armor options and a single undo restores a broken shield',()=>{
  const h=createRed()
  assert.equal(changePurchase(h,'shield',1),'')
  const form={elements:{zone:{value:'shield'},kind:{},deflect:{}}}
  changeHitZone(form)
  assert.ok(form.elements.kind.disabled&&form.elements.deflect.disabled)
  const before=structuredClone(h)
  const shot=hit(h,999,'shield')
  assert.match(shot.message(calculateRed(h)),/Щит · ПЗ 10 → 0/)
  shot.undo()
  assert.deepEqual(h,before)
  form.elements.zone.value='head'
  changeHitZone(form)
  assert.ok(!form.elements.kind.disabled&&!form.elements.deflect.disabled)
})
test('RED a lost disposable vest and a destroyed powered suit can each be restored',()=>{
  const h=createRed()
  h.money=50000
  assert.equal(changePurchase(h,'scavenger.body',1),'')
  h.wear.body=10
  const before=structuredClone(h)
  const shot=hit(h,3)
  assert.equal(h.kit['scavenger.body'],undefined)
  shot.undo()
  assert.deepEqual(h,before)
  for(const item of ['link','plugs','plugs'])assert.equal(changePurchase(h,item,1),'')
  assert.equal(buyAcpa(h,'guardian'),'')
  assert.equal(pilotAcpa(h,0),'')
  const armored=structuredClone(h)
  const crash=hit(h,999)
  assert.match(crash.message(calculateRed(h)),/ACPA · ПЗ 25 → 0/)
  assert.equal(h.acpa.active,-1)
  crash.undo()
  assert.deepEqual(h,armored)
  assert.deepEqual(readRed(h),armored)
  assert.equal(hit(h,0),undefined)
  assert.deepEqual(h,armored)
})
