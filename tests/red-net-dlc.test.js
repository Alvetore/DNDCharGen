import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items} from '../red-market.js'
import {bodies} from '../red-fbc-data.js'
import {transfer} from '../red-fbc.js'
import {changePurchase} from '../red-gear.js'
import {takeDose,finishDose} from '../red-street.js'
import {deckInfo} from '../red-net-data.js'
import {changeProgram,deckAction,netBonus,netHit,readNet,newNetTurn,destroyProgram,selectDeck,
  leaveFactory,readPresets,extraNetAction} from '../red-net.js'
import {netView,rollInterface,changeNet} from '../red-net-views.js'

function runner(...keys){
  const h={...createRed(),role:'netrunner',money:20000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
function install(h,...ids){
  for(const id of ids)assert.equal(changeProgram(h,id),'',id)
}
function denied(h,attempt){
  const before=structuredClone(h)
  assert.ok(attempt())
  assert.deepEqual(h,before)
}
function tools(...values){
  const t={
    html:'',message:'',
    askDice(title,[group],done){
      assert.equal(group.sides,10)
      if(values.length>=group.count)done(()=>values.shift(),true)
    },
    done(msg){t.message=msg},
    show(title,html){t.html=html}
  }
  return t
}
function view(h){
  return netView(h,calculateRed(h))
}

test('RED special decks share the selected layout and keep hardware out of the seven program slots',()=>{
  const h=runner('link','plugs','deck.fighter','deck.normal','deck.kestrel')
  assert.equal(items.get('deck.fighter').price,1000)
  assert.equal(items.get('deck.kestrel').sources.interface,158)
  assert.match(view(h),/data-red-deck="deck"/)
  install(h,'range')
  denied(h,()=>selectDeck(h,'deck.fighter'))
  denied(h,()=>selectDeck(h,'deck.high'))
  denied(h,()=>selectDeck(h,'left'))
  assert.equal(changePurchase(h,'bodyweight',1),'')
  assert.equal(selectDeck(h,'deck.fighter'),'')
  denied(h,()=>changePurchase(h,'bodyweight',-1))
  denied(h,()=>changeProgram(h,'barrier'))
  install(h,'armor','armor')
  assert.match(view(h),/data-red-deck="starts"/)
  denied(h,()=>deckAction(h,'enter',2))
  assert.equal(deckAction(h,'enter',1),'')
  assert.equal(h.netSpent,1)
  assert.equal(h.net.loadout[1].active,true)
  assert.equal(h.net.loadout[2].active,false)
  denied(h,()=>selectDeck(h,'deck.kestrel'))
  netHit(h,'ice',7)
  assert.equal(h.damage,3)
  assert.equal(deckAction(h,'leave'),'')
  assert.equal(selectDeck(h,'deck.kestrel'),'')
  install(h,'speed','speed','speed')
  assert.equal(deckAction(h,'enter',2),'')
  assert.equal(h.netSpent,3)
  assert.equal(netBonus(h.net,'Реакция'),4)
  assert.equal(h.net.loadout[5].active,false)
  assert.deepEqual(readRed(h),h)
  assert.doesNotMatch(netView(h,calculateRed(h),true),/<input|<button|<select|NaN|undefined/)
})

test('RED integrated deck upgrades add universal slots and automatic deck choice stays locked during a run',()=>{
  const h=runner('link','plugs','deck.kestrel','arm.armL','armDeck.armL')
  denied(h,()=>changePurchase(h,'deckUpgrade.armR',1))
  assert.equal(changePurchase(h,'deckUpgrade.armL',1),'')
  assert.equal(deckInfo(h.net,h.kit).slots,9)
  install(h,'barrier',...Array(7).fill('speed'))
  denied(h,()=>changePurchase(h,'deckUpgrade.armL',-1))
  assert.equal(deckAction(h,'enter',0),'')
  assert.equal(netBonus(h.net,'Реакция'),0)
  assert.equal(changePurchase(h,'deck.high',1),'')
  assert.equal(deckInfo(h.net,h.kit).key,'deck.kestrel')
  assert.equal(deckAction(h,'leave'),'')
  assert.equal(deckInfo(h.net,h.kit).key,'deck.high')
  assert.deepEqual(readRed(h),h)
})

test('RED Quick Wash resolves both critical dice before charging one action and limits Cloak to once per run',()=>{
  const h=runner('link','plugs','deck.high')
  install(h,'quickWash','eraser')
  assert.equal(deckAction(h,'enter'),'')
  assert.equal(deckAction(h,'activate',1),'')
  const wash=(...rolls)=>{
    const t=tools(...rolls)
    rollInterface(h,calculateRed(h),'Плащ',t)
    return t
  }
  assert.equal(wash(1,10).html,'')
  assert.equal(h.netSpent,2)
  assert.equal(h.net.washUsed,false)
  const success=wash(1,10,7,2)
  assert.match(success.html,/<b>18<\/b>/)
  assert.match(success.html,/результаты 0 и 18/)
  assert.equal(h.netSpent,3)
  newNetTurn(h)
  assert.match(wash(9,8).message,/раз за нетран/)
  assert.deepEqual(readRed(h),h)
  assert.equal(deckAction(h,'leave'),'')
  assert.equal(deckAction(h,'enter'),'')
  assert.match(wash(9,2).html,/<b>13<\/b>/)
})

test('RED Snake Trap blocks only a random destruction once, before the backup disk',()=>{
  const h=runner('link','plugs','deck.high')
  install(h,'snakeTrap','snakeTrap','backup','worm','speed','see')
  assert.equal(deckAction(h,'enter'),'')
  destroyProgram(h,4)
  assert.equal(h.net.trapUsed,false)
  assert.match(destroyProgram(h,3,true),/Змееловка/)
  assert.equal(h.net.backup.length,1)
  newNetTurn(h)
  destroyProgram(h,3,true)
  assert.equal(h.net.backup.length,2)
  assert.deepEqual(readRed(h),h)
  assert.equal(deckAction(h,'leave'),'')
  assert.equal(h.net.trapUsed,false)
})

test('RED Wiseman presets preserve the personal deck, loss of a copy and the shared hardware',()=>{
  const h=runner()
  h.kit={...bodies.wiseman.kit}
  h.fbc={model:'wiseman',loss:84}
  install(h,'worm')
  const cash=h.money
  for(const [key,limit] of [['left',11],['fighter',9],['right',11],['kestrel',10]]){
    assert.equal(selectDeck(h,key),'')
    const info=deckInfo(h.net,h.kit)
    assert.equal(info.slots,limit)
    assert.equal(info.used,limit)
    assert.equal(info.range,10)
    assert.equal(info.fromSuit,6)
    assert.equal(info.plugs,0)
    assert.equal(info.integrated,true)
    denied(h,()=>changeProgram(h,null,0))
    denied(h,()=>changeProgram(h,'worm'))
    assert.deepEqual(readNet(h.net,h),h.net)
    assert.doesNotMatch(view(h),/Отменить ·|data-red-deck="item"/)
  }
  assert.equal(deckAction(h,'enter',2),'')
  destroyProgram(h,0)
  assert.deepEqual(readNet(h.net,h),h.net)
  assert.equal(deckAction(h,'leave'),'')
  assert.equal(selectDeck(h,'left'),'')
  assert.equal(selectDeck(h,'kestrel'),'')
  assert.equal(deckInfo(h.net,h.kit).used,8)
  const prior=leaveFactory(h.net)
  assert.deepEqual(prior,{kestrel:[0]})
  assert.deepEqual(h.net.loadout.map(row=>row.id),['worm'])
  assert.equal(h.money,cash)
  h.net.presets=readPresets(prior)
  assert.equal(selectDeck(h,'kestrel'),'')
  assert.equal(deckInfo(h.net,h.kit).used,8)
  for(const invalid of [{right:[9]},{left:[-1]},{left:[0,0]},{wrong:[0]},{fighter:[9]},null]){
    assert.throws(()=>readPresets(invalid))
  }
  assert.throws(()=>readNet({...h.net,loadout:h.net.loadout.slice(1)},h))
  assert.throws(()=>readNet(h.net,runner()))
})

test('RED leaving and re-entering the Wiseman body preserves preset damage without granting equipment to the other body',()=>{
  const h=runner()
  h.money=100000
  assert.equal(transfer(h,'wiseman'),'')
  assert.equal(selectDeck(h,'left'),'')
  assert.equal(deckAction(h,'enter'),'')
  denied(h,()=>transfer(h,'alpha'))
  destroyProgram(h,2)
  assert.equal(deckAction(h,'leave'),'')
  assert.deepEqual(readRed(h),h)
  assert.equal(transfer(h,'alpha'),'')
  assert.deepEqual(h.fbc.reserve.wiseman.presets,{left:[2]})
  assert.equal(h.net.loadout.length,0)
  assert.deepEqual(readRed(h),h)
  assert.equal(transfer(h,'wiseman'),'')
  assert.equal(selectDeck(h,'left'),'')
  assert.equal(h.net.loadout.some(row=>row.id==='hellbolt'),false)
  assert.deepEqual(readRed(h),h)
})

test('RED Sixgun boosts network reaction, trades humanity for a single action per turn and respects meat actions',()=>{
  const h=runner('link','plugs','deck.low','sixgun')
  assert.equal(takeDose(h,'sixgun'),'')
  denied(h,()=>extraNetAction(h))
  assert.equal(deckAction(h,'enter'),'')
  assert.match(view(h),/Реакция · 6/)
  const t=tools(5)
  changeNet(h,calculateRed(h),{dataset:{value:'react'},closest:()=>null},t)
  assert.match(t.html,/<b>11<\/b>/)
  assert.equal(extraNetAction(h),'')
  assert.equal(h.netSpent,0)
  assert.equal(h.loss,1)
  denied(h,()=>extraNetAction(h))
  newNetTurn(h)
  rollInterface(h,calculateRed(h),'Сканер',tools(5))
  denied(h,()=>extraNetAction(h))
  assert.deepEqual(readRed(h),h)
  newNetTurn(h)
  finishDose(h,'sixgun',5)
  assert.match(view(h),/Реакция · 2/)
})

test('RED deck imports reject impossible choices, missing once-per-run hardware and invalid metadata',()=>{
  const h=runner('link','plugs','deck.normal')
  assert.equal(deckAction(h,'enter'),'')
  for(const patch of [{deck:'deck.fighter'},{deck:'__proto__'},{washUsed:true},{trapUsed:true},
    {factory:'left'},{auto:1},{sixUsed:1},{custom:{loadout:[]}}]){
    assert.throws(()=>readNet({...h.net,...patch},h))
  }
  assert.deepEqual(readNet({online:false,slide:false,loadout:[]},h),readNet())
})
