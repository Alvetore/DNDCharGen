import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {doseCount,spendDoses,takeDose,finishDose,loadInjector,loadMulti,applyMulti,treatAddiction} from '../red-street.js'
import {soloDrugs,tickSolo,settleSolo} from '../red-solo-street.js'
import {streetView,changeStreet} from '../red-street-views.js'

function hero(...ids){
  const h={...createRed(),money:50000}
  for(const id of ids)assert.equal(changePurchase(h,id,1),'',id)
  return h
}
const roundTrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const blocked=(h,act)=>{
  const before=structuredClone(h)
  assert.ok(act())
  assert.deepEqual(h,before)
}
const start=(h,id,total)=>assert.equal(takeDose(h,id,0,{total}),'')
function command(h,value,rolls=[],choice){
  const messages=[],el={dataset:{value},closest:()=>({querySelector:selector=>({value:typeof choice==='function'?choice(selector):choice})})}
  changeStreet(h,calculateRed(h),el,{
    askDice(label,groups,done){
      const faces=rolls.shift()
      if(!faces)return
      const dice=groups.flatMap(g=>Array(g.count).fill(g.sides))
      assert.equal(faces.length,dice.length,label)
      done(n=>{assert.equal(n,dice.shift());return faces.shift()},true)
      assert.equal(dice.length,0)
    },
    done:msg=>messages.push(msg),show:(title,body)=>messages.push(body)
  })
  assert.equal(rolls.length,0)
  return messages.at(-1)
}

test('Solo of Fortune offers eight substances and one MultiHypo at the translated prices and page numbers',()=>{
  assert.equal(soloDrugs.length,8)
  const data={antiBrain:[60,208,17],delirium:[50,208,17],mindFire:[50,208,15],mortal:[250,209,13],
    frost:[60,209,15],terror:[40,209,17],redLace:[110,210,17],whiteLace:[20,210,15]}
  for(const {id,dc,acute} of soloDrugs){
    const row=items.get(id)
    assert.deepEqual([row.price,row.sources.interface,dc],data[id],id)
    assert.equal(row.street,true)
    if(acute){
      const h=hero()
      assert.match(command(h,'record',[],id),/не вызывает зависимости/)
      assert.deepEqual(h.street.addicted,[])
      for(const field of ['risk','addicted'])assert.throws(()=>readRed({...h,street:{...h.street,[field]:[id]}}),/Cyberpunk RED/)
    }
  }
  assert.equal(items.get('multiHypo').price,500)
  assert.equal(items.get('multiHypo').sources.interface,207)
})

test('Anti-Brain checks immediately, retaining an unresolved side effect on cancellation without rerolling resistance',()=>{
  const h=hero('antiBrain')
  command(h,'take:antiBrain')
  assert.deepEqual(h.street.spent,{})
  command(h,'take:antiBrain',[[4],[3]])
  assert.equal(h.street.loss,4)
  assert.deepEqual(h.street.doses,{})
  assert.deepEqual(h.street.pending,{antiBrain:1})
  assert.deepEqual(h.street.addicted,[])
  roundTrip(h)
  assert.match(streetView(h,calculateRed(h)),/settle:antiBrain/)
  command(h,'settle:antiBrain',[[5]])
  assert.equal(h.street.loss,9)
  assert.equal(calculateRed(h).humanity,51)
  assert.deepEqual(h.street.pending,{})
  assert.equal(settleSolo(h,calculateRed(h),'antiBrain',6),undefined)
  roundTrip(h)
})

test('Delirium preserves existing injuries, grants no bonus damage and checks cyber eyes and Blue Glass',()=>{
  const h=hero('delirium')
  h.trauma.wounds['head.10']=true
  h.street.addicted=['blueGlass']
  const before=structuredClone(h)
  command(h,'take:delirium',[[10]])
  assert.deepEqual(h,before)
  start(h,'delirium',17)
  const d=calculateRed(h)
  assert.equal(d.trauma.melee,2)
  assert.equal(d.trauma.ranged,4)
  assert.equal(d.trauma.death,1)
  assert.equal(d.trauma.walking,5)
  assert.equal(h.damage,0)
  assert.deepEqual(h.trauma,before.trauma)
  roundTrip(h)
  command(h,'end:delirium',[[4],[6]])
  assert.equal(h.street.loss,6)
  assert.deepEqual(calculateRed(h).trauma,calculateRed(before).trauma)
  const eye=hero('delirium','eye.eyeL')
  start(eye,'delirium',4)
  assert.equal(calculateRed(eye).trauma.ranged,0)
  assert.equal(calculateRed(eye).trauma.melee,2)
  assert.equal(finishDose(eye,'delirium',17),true)
  assert.deepEqual(eye.street.pending,{})
  roundTrip(eye)
})

test('Mindfire tracks 20 rounds, never lowers HP below 1 and requires both failures without a pain editor',()=>{
  const h=hero('mindFire')
  h.damage=37
  start(h,'mindFire',15)
  assert.equal(h.street.rounds.mindFire,20)
  command(h,'tick:mindFire')
  assert.equal(h.damage,38)
  assert.equal(h.street.rounds.mindFire,19)
  roundTrip(h)
  command(h,'all:mindFire',[[4],[2]])
  assert.equal(calculateRed(h).current,1)
  assert.equal(h.street.loss,2)
  assert.deepEqual(h.street.rounds,{})
  roundTrip(h)
  for(const immune of [true,false]){
    const target=hero('mindFire',...immune?['link','socket','pain']:[])
    start(target,'mindFire',immune?14:16)
    command(target,'all:mindFire',[[4]])
    assert.equal(target.damage,0)
    assert.deepEqual(target.street.pending,{})
    roundTrip(target)
  }
})

test('Mortal applies wound and MOVE penalties without reducing HP, then replaces death with injuries',()=>{
  const h=hero('mortal')
  start(h,'mortal',21)
  const d=calculateRed(h)
  assert.equal(d.penalty,4)
  assert.equal(d.effective.СКО,1)
  assert.equal(d.current,d.hp)
  assert.equal(h.street.rounds.mortal,3)
  assert.equal(tickSolo(h,d,'mortal',3),'')
  assert.equal(calculateRed(h).penalty,0)
  roundTrip(h)
  assert.equal(finishDose(h,'mortal',13),true)
  roundTrip(h)
  h.trauma.pending.head=1
  command(h,'settle:mortal',[[10]])
  assert.deepEqual(h.trauma.wounds,{'head.3':false,'head.5':false})
  assert.equal(h.trauma.pending.head,1)
  assert.equal(h.trauma.failed,false)
  assert.equal(h.damage,0)
  roundTrip(h)
  const immune=hero('mortal','antibodies')
  start(immune,'mortal',12)
  assert.equal(immune.street.rounds.mortal,1)
  command(immune,'tick:mortal',[[2],[3]])
  assert.deepEqual(immune.trauma.wounds,{})
  const cyborg=hero('mortal')
  cyborg.fbc={model:'alpha'}
  blocked(cyborg,()=>takeDose(cyborg,'mortal'))
  assert.equal(takeDose(cyborg,'mortal',0,{port:true}),'')
  assert.deepEqual(cyborg.street.doses,{})
  assert.deepEqual(cyborg.street.spent,{mortal:1})
})

test('Frost never raises low REF, respects armor and is blocked by a cyber spine',()=>{
  const h=hero('frost')
  assert.equal(takeDose(h,'frost'),'')
  for(const [ref,result] of [[4,4],[6,6],[7,6],[8,6]]){
    h.stats.РЕФ=ref
    assert.equal(calculateRed(h).effective.РЕФ,result)
  }
  assert.equal(changePurchase(h,'mediumJack.body',1),'')
  assert.equal(calculateRed(h).effective.РЕФ,4)
  command(h,'end:frost',[[3],[5]])
  assert.equal(h.street.loss,5)
  assert.equal(calculateRed(h).effective.РЕФ,6)
  roundTrip(h)
  const immune=hero('cyberSpine','frost')
  assert.equal(takeDose(immune,'frost'),'')
  assert.deepEqual(immune.street.doses,{})
  roundTrip(immune)
})

test('Terror applies only to selected targets, never stacks and is broken by Hornet drugs',()=>{
  const h=hero('terror','berserker','terror','primeTime')
  start(h,'terror',15)
  assert.equal(calculateRed(h).penalty,0)
  command(h,'fear:terror')
  assert.equal(calculateRed(h).penalty,2)
  h.damage=25
  assert.equal(calculateRed(h).penalty,2)
  assert.equal(finishDose(h,'terror',17),true)
  assert.equal(h.street.doses.terror,1)
  assert.equal(h.street.fear,true)
  roundTrip(h)
  assert.equal(takeDose(h,'berserker'),'')
  assert.equal(h.street.doses.terror,undefined)
  assert.equal(h.street.fear,false)
  finishDose(h,'berserker',19)
  start(h,'terror',3)
  assert.equal(takeDose(h,'primeTime',8,{humanity:60}),'')
  assert.equal(h.street.doses.terror,undefined)
  roundTrip(h)
  const immune=hero('link','sandevistan','terror')
  assert.equal(takeDose(immune,'terror'),'')
  assert.deepEqual(immune.street.doses,{})
  roundTrip(immune)
})

test('Red and white lace separate lasting from temporary loss and share only the specified dependencies',()=>{
  const h=hero('redLace','redLace','whiteLace','whiteLace')
  h.damage=25
  assert.equal(takeDose(h,'whiteLace',5),'')
  assert.equal(calculateRed(h).woundPenalty,0)
  assert.equal(calculateRed(h).humanity,55)
  assert.equal(finishDose(h,'whiteLace',16),false)
  assert.equal(calculateRed(h).humanity,60)
  h.street.addicted.push('blackLace')
  assert.equal(takeDose(h,'redLace',4),'')
  assert.equal(calculateRed(h).street.redLace,true)
  assert.equal(calculateRed(h).effective.РЕФ,6)
  assert.equal(finishDose(h,'redLace',17),true)
  assert.equal(calculateRed(h).effective.ЛВК,4)
  assert.equal(calculateRed(h).effective.РЕФ,4)
  assert.equal(h.street.loss,4)
  blocked(h,()=>takeDose(h,'redLace',1))
  assert.equal(takeDose(h,'redLace'),'')
  assert.equal(calculateRed(h).effective.ЛВК,6)
  assert.equal(finishDose(h,'redLace',18),false)
  assert.equal(takeDose(h,'whiteLace',6),'')
  assert.equal(calculateRed(h).woundPenalty,2)
  assert.equal(calculateRed(h).effective.РЕФ,6)
  assert.equal(calculateRed(h).effective.ЛВК,6)
  blocked(h,()=>treatAddiction(h,'blackLace',true))
  roundTrip(h)
  assert.equal(finishDose(h,'whiteLace',15),true)
  assert.deepEqual(h.street.addicted,['blackLace','redLace'])
  assert.equal(h.street.loss,10)
  assert.equal(h.street.whiteTemp,0)
  roundTrip(h)
})

test('MultiHypo tracks separate reservoirs, reserves against injectors and ammo, and commits different doses atomically',()=>{
  const h=hero('multiHypo','multiHypo','autoInjector','boost','boost','boost','boost','boost','boost','frost','terror','blackLace','smash')
  assert.equal(loadMulti(h,1,'boost',4),'')
  assert.equal(loadInjector(h,'boost','manual'),'')
  assert.equal(doseCount(h.street,h.kit,'boost'),1)
  blocked(h,()=>loadMulti(h,1,'boost',1))
  blocked(h,()=>spendDoses(h,'boost',2))
  assert.equal(spendDoses(h,'boost',1),'')
  blocked(h,()=>changePurchase(h,'boost',-1))
  for(const id of ['frost','terror','blackLace'])assert.equal(loadMulti(h,1,id,1),'')
  blocked(h,()=>loadMulti(h,1,'smash',1))
  command(h,'pack:2',[],'smash')
  blocked(h,()=>changePurchase(h,'multiHypo',-1))
  roundTrip(h)
  const before=structuredClone(h)
  command(h,'multiSelf:1',[[3,4],[10]])
  assert.deepEqual(h,before)
  blocked(h,()=>applyMulti(h,calculateRed(h),1,{}))
  command(h,'multiSelf:1',[[3,4],[7]])
  assert.deepEqual(h.street.multi,{1:{boost:3},2:{smash:1}})
  assert.equal(h.street.temp,7)
  assert.equal(calculateRed(h).effective.ИНТ,8)
  command(h,'multiOther:2')
  assert.equal(h.street.doses.smash,undefined)
  assert.equal(h.street.spent.smash,1)
  assert.equal(changePurchase(h,'multiHypo',-1),'')
  const print=streetView(h,calculateRed(h),true)
  assert.match(print,/Мультигипо/)
  assert.doesNotMatch(print,/<button|<select|<input|undefined|NaN/)
  command(h,'unpack:1:boost')
  assert.equal(doseCount(h.street,h.kit,'boost'),3)
  roundTrip(h)
})

test('MultiHypo combines medical stock and multiple primary checks with ordered extra rolls',()=>{
  const h=hero('multiHypo','delirium','mindFire')
  h.role='medtech'
  h.workshop.stock={stim:2}
  for(const id of ['stim','delirium','mindFire'])assert.equal(loadMulti(h,1,id,1),'')
  assert.deepEqual(h.workshop.stock,{stim:1})
  roundTrip(h)
  const before=structuredClone(h)
  command(h,'multiSelf:1',[[10,1]])
  assert.deepEqual(h,before)
  command(h,'multiSelf:1',[[10,1],[2,4]])
  assert.equal(h.workshop.stim,true)
  assert.deepEqual(h.workshop.stock,{stim:1})
  assert.deepEqual(h.street.failed,{mindFire:true})
  roundTrip(h)
})

test('MultiHypo groups allocate luck per check and charge it only after the complete volley of dice',()=>{
  const h=hero('multiHypo','mindFire','delirium')
  for(const id of ['mindFire','delirium'])assert.equal(loadMulti(h,1,id,1),'')
  assert.match(streetView(h,calculateRed(h)),/data-red-multi-luck="delirium"/)
  const before=structuredClone(h)
  command(h,'multiSelf:1',[],4)
  command(h,'multiSelf:1',[[10,1]],2)
  assert.deepEqual(h,before)
  command(h,'multiSelf:1',[[8,8]],selector=>selector.includes('mindFire')?2:3)
  assert.equal(h.spentLuck,5)
  assert.deepEqual(h.street.failed,{delirium:true})
  roundTrip(h)
})

test('Solo street import migrates old sheets but rejects missing durations, free doses and forged consequences',()=>{
  const h=hero('multiHypo','frost','mortal')
  const old=structuredClone(h)
  for(const key of ['failed','rounds','pending','fear','whiteTemp','multi'])delete old.street[key]
  assert.deepEqual(readRed(old),h)
  start(h,'mortal',12)
  for(const patch of [{rounds:{}},{rounds:{mortal:4}},{fear:true},{failed:{mindFire:true}},{whiteTemp:1},
    {pending:{mortal:1}},{pending:{boost:1}},{loss:1},{multi:{1:{frost:2}}},{multi:{2:{frost:1}}},
    {multi:{1:{unknown:1}}},{multi:{'01':{frost:1}}},{multi:{1:{mortal:1}}},{multi:null}]){
    assert.throws(()=>readRed({...h,street:{...h.street,...patch}}),/Cyberpunk RED/)
  }
})
