import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {deckInfo,programInfo} from '../red-net-data.js'
import {importLegacyNet,netBonus,netHit,deckAction,changeProgram,destroyProgram,restorePrograms,newNetTurn} from '../red-net.js'
import {savePersonalDeck,saveProgram,moveProgram,trackProgram} from '../red-net-personal.js'
import {netView,changeNet} from '../red-net-views.js'
import {sheet} from '../red-views.js'
import {pdfValues} from '../red-pdf-values.js'

const hero=(role='netrunner')=>({...createRed(),role,rank:4,money:30000})
const profile={owned:true,name:'Kirama',slots:7,used:1,hardware:['Модуль']}
const old={
  cyberdeck:{name:'Kirama',hardwareSlotsMax:2,hardwareSlotsUsed:1,programSlotsMax:5,installedHardware:['Модуль']},
  programs:[
    {name:'SeeYa',category:'Booster',rezMax:7,rezCurrent:3,effect:'+2 к Следопыту',isInstalled:true,isActive:true},
    {name:'Sword',category:'Attacker',rezMax:0,atkBonus:1,isInstalled:true},
    {name:'Hellhound',category:'Black ICE',perception:6,speed:6,atkBonus:6,defBonus:2,rezMax:20,rezCurrent:18,isInstalled:false}
  ]
}
function check(h){
  assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
}
const html=h=>netView(h,calculateRed(h))
function click(h,value,face=5){
  const output={}
  changeNet(h,calculateRed(h),{dataset:{value},closest:()=>null},{
    askDice(title,rolls,callback){if(face)callback(()=>face,true)},
    show(title,body){Object.assign(output,{title,body})},
    done(message){output.message=message}
  })
  return output
}

test('RED previous sheet restores active programs, spare ICE, partial REZ and manual deck hardware without spending',()=>{
  const h=hero()
  assert.deepEqual(importLegacyNet(h,old),[])
  assert.deepEqual(h.net.personal,profile)
  assert.equal(deckInfo(h.net,h.kit).used,3)
  assert.equal(h.net.loadout[0].rez,3)
  assert.equal(h.net.reserve[0].manual.per,6)
  assert.equal(netBonus(h.net,'Следопыт'),2)
  assert.match(click(h,'quick:Следопыт').body,/<b>11<\/b>/)
  assert.match(click(h,'quick:Сканер').body,/СЛ 8/)
  assert.match(click(h,'manualAttack:1').body,/Программа · 2к6/)
  assert.equal(h.netSpent,0)
  assert.equal(moveProgram(h,'reserve',0),'')
  assert.equal(deckInfo(h.net,h.kit).used,5)
  assert.equal(trackProgram(h,2,'toggle'),'')
  assert.match(click(h,'manualAttack:2').body,/<b>11<\/b>/)
  assert.equal(trackProgram(h,0,'plus'),'')
  assert.equal(h.net.loadout[0].rez,4)
  for(let i=0;i<4;i++)assert.equal(trackProgram(h,0,'minus'),'')
  assert.equal(netBonus(h.net,'Следопыт'),0)
  assert.equal(h.net.loadout[0].active,false)
  assert.equal(h.money,30000)
  check(h)
})

test('RED offline manual deck remains available for other roles, with no network checks',()=>{
  const h=hero('solo')
  assert.deepEqual(importLegacyNet(h,old),[])
  assert.match(html(h),/Кибердека[\s\S]*Слоты 3 \/ 7[\s\S]*SeeYa/)
  assert.doesNotMatch(html(h),/quick:|manualAttack:|data-value="enter"/)
  assert.ok(deckAction(h,'enter'))
  assert.ok(trackProgram(h,0,'minus'))
  assert.deepEqual(click(h,'quick:Сканер'),{})
  const printed=sheet(h,calculateRed(h),true)
  assert.equal(printed.match(/class="redNet"/g)?.length,1)
  assert.match(printed,/Кибердека[\s\S]*Kirama[\s\S]*SeeYa/)
  assert.equal(moveProgram(h,'loadout',1),'')
  assert.equal(changeProgram(h,'sword'),'')
  check(h)
  assert.equal(savePersonalDeck(h,{...profile,owned:false}),'')
  assert.equal(h.net.loadout.length,0)
  assert.equal(h.net.reserve.length,4)
  assert.equal(h.net.reserve.some(p=>p.active),false)
  assert.equal(h.money,29950)
  assert.ok(moveProgram(h,'reserve',0))
  assert.equal(savePersonalDeck(h,profile),'')
  assert.equal(moveProgram(h,'reserve',0),'')
  assert.equal(h.net.loadout[0].rez,18)
  check(h)
})

test('RED overfilled or missing old decks preserve all programs in storage',()=>{
  for(const [cyberdeck,count] of [[{...old.cyberdeck,slotsMax:2},1],[{...old.cyberdeck,isOwned:false},0],[undefined,0]]){
    const h=hero()
    const messages=importLegacyNet(h,{...old,cyberdeck})
    assert.match(messages.join(' '),/в запас/)
    assert.equal(h.net.loadout.length,count)
    assert.equal(h.net.reserve.length,3-count)
    check(h)
  }
})

test('RED program editor and inventory validate spare slots and cannot create money or inject markup',()=>{
  const h=hero(),deck={...profile,name:'<img src=x>',hardware:['<svg>'],slots:3}
  assert.equal(savePersonalDeck(h,deck),'')
  const ice={name:'<script>',kind:'ice',atk:7,def:3,per:5,speed:6,rez:14,tip:'<strong>опасность</strong>'}
  assert.equal(saveProgram(h,ice),'')
  assert.equal(saveProgram(h,{...ice,atk:9},'loadout',0),'')
  assert.equal(h.net.loadout[0].manual.atk,9)
  assert.ok(saveProgram(h,ice))
  assert.ok(savePersonalDeck(h,{...deck,slots:2}))
  assert.equal(saveProgram(h,ice,'reserve'),'')
  assert.ok(moveProgram(h,'reserve',0))
  const ui=netView(h,calculateRed(h))
  assert.match(ui,/&lt;script&gt;/)
  assert.doesNotMatch(ui,/<script>|<img src=x>|<svg>|<strong>опасность/)
  assert.match(click(h,'personalProgram:loadout:0').body,/&lt;script&gt;/)
  assert.doesNotMatch(netView(h,calculateRed(h),true),/<button|<select|<input|undefined|NaN/)
  assert.equal(changeProgram(h,null,0),'')
  assert.equal(changeProgram(h,null,0,'reserve'),'')
  assert.equal(h.money,30000)
  check(h)
})

test('RED entering a native session resets manual tracking, enforces action costs and restores copies from backups',()=>{
  const h=hero()
  importLegacyNet(h,old)
  for(const id of ['link','plugs'])assert.equal(changePurchase(h,id,1),'')
  assert.equal(changeProgram(h,'backup'),'')
  assert.equal(saveProgram(h,{name:'Armor',kind:'defense',rez:7}),'')
  assert.equal(deckAction(h,'enter'),'')
  assert.equal(h.net.loadout[0].active,false)
  assert.equal(h.net.loadout[0].rez,7)
  assert.ok(moveProgram(h,'loadout',0))
  assert.ok(trackProgram(h,0,'toggle'))
  assert.equal(deckAction(h,'activate',0),'')
  assert.equal(deckAction(h,'activate',3),'')
  assert.match(netHit(h,'ice',6),/2 ПЗ/)
  newNetTurn(h)
  assert.deepEqual(click(h,'quick:Следопыт',0),{})
  assert.equal(h.netSpent,0)
  assert.match(click(h,'quick:Следопыт').body,/<b>11<\/b>/)
  assert.equal(h.netSpent,1)
  assert.match(destroyProgram(h,0),/сохранена/)
  check(h)
  newNetTurn(h)
  assert.match(restorePrograms(h),/восстановлены/)
  assert.equal(programInfo(h.net.loadout.at(-1)).skill,'Следопыт')
  assert.equal(deckAction(h,'unsafe'),'')
  check(h)
})

test('RED reserve retains issued status and rejects malformed program data',()=>{
  const h=createFromTemplate({name:'Дым',role:'netrunner',method:'street',rolls:[6]})
  const money=h.money
  assert.equal(moveProgram(h,'loadout',0),'')
  assert.equal(h.net.reserve[0].issued,true)
  check(h)
  assert.equal(changeProgram(h,null,0,'reserve'),'')
  assert.equal(h.money,money)
  assert.equal(saveProgram(h,{kind:'boost',name:'Worm',rez:7},'reserve'),'')
  for(const patch of [{active:true},{rez:8},{issued:true},{id:'sword'},{manual:{kind:'hardware',name:'X'}}]){
    const broken=structuredClone(h)
    Object.assign(broken.net.reserve[0],patch)
    assert.throws(()=>readRed(broken),/Cyberpunk RED/)
  }
  check(h)
})

test('RED PDF counts known aliases and sends arbitrary software names to notes, never form keys',()=>{
  const h=hero()
  importLegacyNet(h,old)
  assert.equal(saveProgram(h,{name:'__proto__',kind:'defense',rez:8,tip:'Свой эффект'}),'')
  const {values,extra,pages}=pdfValues(h)
  assert.equal(pages.deck,1)
  assert.equal(values['Название_транспорта 2'],'Kirama')
  assert.equal(values.Увидимся,1)
  assert.equal(values.Меч,1)
  assert.equal(values.Универсальные_слоты_1,4)
  assert.equal(Object.hasOwn(values,'__proto__'),false)
  assert.match(extra.join('\n'),/Модуль[\s\S]*SeeYa.*ЦЕЛ 3\/7[\s\S]*Свой эффект[\s\S]*Hellhound/)
})
