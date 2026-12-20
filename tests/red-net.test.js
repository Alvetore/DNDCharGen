import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {changePurchase,maxMoney} from '../red-gear.js'
import {programs,deckInfo} from '../red-net-data.js'
import {changeProgram,deckAction,netBonus,netHit,readNet,newNetTurn,destroyProgram,restorePrograms} from '../red-net.js'
import {netView,rollInterface,changeNet,restoreNetItem} from '../red-net-views.js'

function runner(...keys){
  const h={...createRed(),role:'netrunner',money:20000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
function ready(...ids){
  const h=runner('link','plugs','deck.normal')
  for(const id of ids)assert.equal(changeProgram(h,id),'',id)
  return h
}
function act(h,op,i){
  assert.equal(deckAction(h,op,i),'',op+' '+i)
}
function denied(h,attempt){
  const before=structuredClone(h)
  assert.ok(attempt())
  assert.deepEqual(h,before)
}
function tools(...values){
  const output={messages:[],html:''}
  return Object.assign(output,{
    askDice(title,[g],done){
      if(!values.length)return
      done(n=>{
        assert.equal(n,g.sides)
        return values.shift()
      },true)
    },
    done(msg){output.messages.push(msg)},
    show(title,html){output.html=html}
  })
}
const command=(h,value,handlers)=>changeNet(h,calculateRed(h),{dataset:{value},closest:()=>null},handlers)

test('RED deck catalogue, copies, slot limits and purchases retain the original balance',()=>{
  assert.equal(programs.size,36)
  const h=runner('deck.low'),initial=h.money
  const html=netView(h,calculateRed(h))
  for(const item of programs.values())assert.ok(html.includes('value="'+item.id+'"'),item.id)
  assert.equal(deckInfo(h.net,h.kit).slots,5)
  for(const id of ['hellhound','worm','worm','armor'])assert.equal(changeProgram(h,id),'')
  assert.equal(h.money,initial-650)
  denied(h,()=>changeProgram(h,'sword'))
  denied(h,()=>changePurchase(h,'deck.low',-1))
  denied(h,()=>deckAction(h,'enter'))
  while(h.net.loadout.length)assert.equal(changeProgram(h,null,0),'')
  assert.equal(h.money,initial)
  h.money=20
  denied(h,()=>changeProgram(h,'worm'))
  assert.equal(changeProgram(h,'see'),'')
  h.money=maxMoney
  denied(h,()=>changeProgram(h,null,0))
})
test('RED deck shows installed copies before the collapsed shop and restores its preview',()=>{
  const h=ready('hammer','worm')
  const html=netView(h,calculateRed(h))
  assert.match(html,/1 · Банхаммер[\s\S]*2 · Червь[\s\S]*<details class="redNetShop" data-red-role-panel="netShop">/)
  const [main,removal]=html.split('<details class="redNetRemoval">')
  assert.doesNotMatch(main,/refund:/)
  assert.match(removal,/Снять программы и железо[\s\S]*refund:0[\s\S]*refund:1[\s\S]*Отменить · 50 eb/)
  const picker={},preview={}
  const editor={querySelector:s=>s==='[data-red-deck=item]'?picker:preview}
  restoreNetItem(editor,'worm')
  assert.equal(picker.value,'worm')
  assert.match(preview.innerHTML,/Червь · 50 eb/)
  assert.doesNotMatch(netView(h,calculateRed(h),true),/redNetShop|redNetRemoval|refund:/)
  act(h,'enter')
  assert.doesNotMatch(netView(h,calculateRed(h)),/redNetShop|redNetRemoval|refund:/)
})
test('RED Bodyweight carries one single-slot hardware item, arm deck adds one universal slot',()=>{
  const h=runner('link','plugs','arm.armL','armDeck.armL','bodyweight','deck.high')
  assert.equal(deckInfo(h.net,h.kit).slots,10)
  for(let i=0;i<5;i++)assert.equal(changeProgram(h,'hellhound'),'')
  denied(h,()=>changeProgram(h,'worm'))
  denied(h,()=>changeProgram(h,'barrier'))
  assert.equal(changeProgram(h,'range'),'')
  const deck=deckInfo(h.net,h.kit)
  assert.equal(deck.range,8)
  assert.equal(deck.suitUsed,true)
  denied(h,()=>changePurchase(h,'bodyweight',-1))
  denied(h,()=>changePurchase(h,'armDeck.armL',-1))
  assert.deepEqual(readRed(h),h)
})
test('RED activation costs actions, individual copies stack and broken programs require a restart',()=>{
  const h=ready('worm','worm')
  act(h,'enter')
  denied(h,()=>changePurchase(h,'plugs',-1))
  denied(h,()=>changeProgram(h,'worm'))
  act(h,'activate',0)
  act(h,'activate',1)
  assert.equal(netBonus(h.net,'Бэкдор'),4)
  assert.equal(h.netSpent,3)
  denied(h,()=>deckAction(h,'leave'))
  netHit(h,1,7)
  assert.equal(netBonus(h.net,'Бэкдор'),2)
  assert.deepEqual(readRed(h),h)
  newNetTurn(h)
  denied(h,()=>deckAction(h,'activate',1))
  act(h,'stop',1)
  act(h,'activate',1)
  assert.equal(h.net.loadout[1].rez,7)
  act(h,'stop',1)
  newNetTurn(h)
  act(h,'activate',1)
  act(h,'leave')
  assert.equal(h.netSpent,2)
  assert.equal(netBonus(h.net,'Бэкдор'),0)
  assert.ok(h.net.loadout.every(p=>!p.used&&!p.active))
})
test('RED online Interface applies boosters, charges a completed check only, limits the Slide and Scanner',()=>{
  const h=ready('worm')
  const roll=(skill,...values)=>{
    const harness=tools(...values)
    rollInterface(h,calculateRed(h),skill,harness)
    return harness
  }
  act(h,'enter')
  act(h,'activate',0)
  assert.equal(roll('Бэкдор',10).html,'')
  assert.equal(h.netSpent,2)
  assert.match(roll('Бэкдор',5).html,/<b>11<\/b>/)
  assert.equal(h.netSpent,3)
  assert.match(roll('Следопыт',4).messages[0],/Нет сетевых/)
  newNetTurn(h)
  assert.match(roll('Подкат',10,3).html,/<b>17<\/b>/)
  assert.match(roll('Подкат',6).messages[0],/раз за ход/)
  assert.match(roll('Сканер',5).messages[0],/мясного/)
  newNetTurn(h)
  assert.match(roll('Сканер',1,5).html,/<b>0<\/b>/)
  assert.equal(h.netSpent,3)
})
test('RED brain damage bypasses physical armor, Shield blocks non-ICE exactly once and Armor reduces ICE',()=>{
  const h=ready('armor','shield','shield')
  assert.equal(changePurchase(h,'lightJack.body',1),'')
  act(h,'enter')
  act(h,'activate',0)
  act(h,'activate',1)
  newNetTurn(h)
  denied(h,()=>deckAction(h,'activate',2))
  netHit(h,'ice',8)
  assert.equal(h.damage,4)
  assert.equal(h.wear.body,0)
  netHit(h,'program',14)
  assert.equal(h.net.loadout[1].rez,0)
  assert.equal(h.damage,4)
  netHit(h,'program',14)
  assert.equal(h.damage,14)
  act(h,'stop',1)
  denied(h,()=>deckAction(h,'activate',1))
  act(h,'activate',2)
  act(h,'leave')
  newNetTurn(h)
  act(h,'enter')
  act(h,'activate',1)
})
test('RED ICE attacks with its own rating and normal programs spend one action per copy',()=>{
  const h=ready('sword','hellhound','glue')
  act(h,'enter')
  act(h,'activate',1)
  command(h,'attack:0',tools())
  assert.equal(h.netSpent,2)
  const sword=tools(5)
  command(h,'attack:0',sword)
  assert.match(sword.html,/<b>10<\/b>/)
  assert.match(sword.html,/Лёд · 3к6/)
  assert.equal(h.netSpent,3)
  const ice=tools(5)
  command(h,'attack:1',ice)
  assert.match(ice.html,/<b>11<\/b>/)
  assert.equal(h.netSpent,3)
  denied(h,()=>deckAction(h,'attack',1))
  newNetTurn(h)
  act(h,'attack',0)
  denied(h,()=>deckAction(h,'attack',0))
  act(h,'attack',2)
  newNetTurn(h)
  denied(h,()=>deckAction(h,'attack',2))
  act(h,'unsafe')
  assert.ok(!h.net.online)
})
test('RED backup disk restores normal programs for a meat action without refreshing once-per-run defenses',()=>{
  const h=ready('backup','shield','hellhound'),money=h.money
  act(h,'enter')
  act(h,'activate',1)
  destroyProgram(h,2)
  assert.equal(h.net.backup.length,0)
  destroyProgram(h,1)
  assert.equal(h.money,money)
  assert.equal(h.net.backup.length,1)
  assert.deepEqual(readRed(h),h)
  denied(h,()=>restorePrograms(h))
  newNetTurn(h)
  restorePrograms(h)
  assert.equal(h.netSpent,3)
  assert.equal(h.net.loadout[1].id,'shield')
  newNetTurn(h)
  denied(h,()=>deckAction(h,'activate',1))
  destroyProgram(h,1)
  act(h,'leave')
  denied(h,()=>changeProgram(h,null,0))
  newNetTurn(h)
  restorePrograms(h)
  assert.equal(h.net.loadout[1].used,false)
  assert.equal(h.net.backup.length,0)
})
test('RED deck imports reject impossible states, old heroes load and print contains no controls',()=>{
  const h=ready('armor','worm')
  const {net,...legacy}=h
  assert.deepEqual(readRed(legacy).net,readNet())
  const row=net.loadout[0]
  for(const patch of [null,[],{}, {...net,slide:true},{...net,backup:null},{...net,backup:[{id:'worm',used:false}]},...[
    [null],[{...row,id:'__proto__'}],[{...row,rez:8}],[{...row,active:true}],
    [{...row,attacked:true}],[{...row,used:true}],Array(8).fill(row)
  ].map(loadout=>({...net,loadout}))])assert.throws(()=>readRed({...h,net:patch}),/Cyberpunk RED/)
  act(h,'enter')
  act(h,'activate',0)
  const print=netView(h,calculateRed(h),true)
  assert.doesNotMatch(print,/<input|<button|<select|undefined|NaN/)
  assert.match(print,/Доспехи/)
  assert.match(print,/ЦЕЛ 7\/7/)
  assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
  const both={...h.net,loadout:[h.net.loadout[0],h.net.loadout[0]]}
  assert.throws(()=>readRed({...h,net:both}),/Cyberpunk RED/)
})
