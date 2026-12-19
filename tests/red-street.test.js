import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {streetDrugs,takeDose,finishDose,treatAddiction} from '../red-street.js'
import {streetView,changeStreet} from '../red-street-views.js'

function buy(h,...ids){
  for(const id of ids)assert.equal(changePurchase(h,id,1),'',id)
}
function command(h,value,rolls=[],input={}){
  const messages=[],dialogs=[]
  const el={dataset:{value},closest:()=>({querySelector:()=>input})}
  changeStreet(h,calculateRed(h),el,{
    done:msg=>messages.push(msg),show:(title,body)=>dialogs.push(body),
    askDice:(label,[g],done)=>{
      const faces=rolls.shift()
      if(!faces)return // The user dismissed the dice dialog.
      assert.equal(faces.length,g.count)
      done(n=>{assert.equal(n,g.sides);return faces.shift()},true)
      assert.equal(faces.length,0)
    }
  })
  assert.equal(rolls.length,0)
  return {messages,dialogs}
}

test('RED five street drugs use market prices, extend duration, block spent refunds and never change raw stats',()=>{
  const h=createRed()
  assert.equal(streetDrugs.filter(item=>!item.sources).length,5)
  command(h,'buy',[],{value:'boost'})
  buy(h,'boost','boost','blueGlass','synthcoke','smash','blackLace')
  assert.equal(h.money,2300)
  h.stats.ИНТ=8
  const raw=structuredClone(h.stats)
  const {bases}=calculateRed(h)
  assert.equal(takeDose(h,'boost'),'')
  assert.equal(takeDose(h,'boost'),'')
  const d=calculateRed(h)
  assert.equal(d.effective.ИНТ,10)
  assert.equal(d.bases.Восприятие,bases.Восприятие+2)
  assert.match(streetView(h,d,true),/48 ч/)
  assert.equal(changePurchase(h,'boost',-1),'')
  const before=structuredClone(h)
  assert.ok(changePurchase(h,'boost',-1))
  assert.ok(takeDose(h,'boost'))
  assert.deepEqual(h,before)
  assert.equal(finishDose(h,'boost',17),true)
  assert.equal(calculateRed(h).effective.ИНТ,6)
  buy(h,'boost')
  assert.equal(takeDose(h,'boost'),'')
  assert.equal(calculateRed(h).effective.ИНТ,8)
  assert.equal(finishDose(h,'boost',18),false)
  assert.equal(calculateRed(h).effective.ИНТ,6)
  assert.deepEqual(h.stats,raw)
  assert.deepEqual(readRed(h),h)
})

test('RED Smash affects exactly six skills and uses DV17, blue glass reverses flashes for an addict',()=>{
  const h=createRed()
  buy(h,'smash','smash','blueGlass','blueGlass')
  const {bases}=calculateRed(h)
  assert.equal(takeDose(h,'smash'),'')
  const current=calculateRed(h)
  const names=['Танец','Акробатика','Общение','Проницательность','Убеждение','Актёрское мастерство']
  for(const [name,n] of Object.entries(bases))assert.equal(current.bases[name],n+(names.includes(name)?2:0),name)
  assert.equal(finishDose(h,'smash',16),true)
  assert.equal(calculateRed(h).bases.Общение,bases.Общение-2)
  assert.equal(takeDose(h,'smash'),'')
  assert.deepEqual(calculateRed(h).bases,bases)
  assert.equal(takeDose(h,'blueGlass'),'')
  assert.equal(finishDose(h,'blueGlass',15),true)
  assert.equal(takeDose(h,'blueGlass'),'')
  const print=streetView(h,calculateRed(h),true)
  assert.match(print,/Защищает от вспышек/)
  assert.doesNotMatch(print,/<button|<input|<select|undefined|NaN/)
  assert.deepEqual(readRed(h),h)
})

test('RED Black Lace checks after pain relief ends and leaves permanent humanity loss only on failure',()=>{
  const h=createRed()
  h.damage=25
  h.skills['Сопротивление пыткам/наркотикам']=6
  buy(h,'blackLace','blackLace','blackLace')
  command(h,'take:blackLace')
  assert.deepEqual(h.street.spent,{})
  command(h,'take:blackLace',[[2,4]])
  const d=calculateRed(h)
  assert.equal(d.penalty,0)
  assert.equal(d.humanity,54)
  h.damage=40
  assert.equal(calculateRed(h).penalty,4)
  h.damage=25
  const before=structuredClone(h)
  command(h,'end:blackLace',[[10]])
  assert.deepEqual(h,before)
  assert.match(command(h,'end:blackLace',[[7]]).dialogs[0],/Провал/)
  assert.equal(h.street.loss,6)
  assert.equal(calculateRed(h).humanity,54)
  assert.equal(calculateRed(h).effective.РЕФ,4)
  command(h,'take:blackLace',[[3,3]])
  command(h,'take:blackLace',[[1,2]])
  assert.equal(calculateRed(h).humanity,45)
  assert.deepEqual(readRed(h),h)
  assert.match(command(h,'end:blackLace',[[10],[3]]).dialogs[0],/Успех/)
  assert.equal(calculateRed(h).humanity,54)
  assert.equal(calculateRed(h).effective.РЕФ,4)
  command(h,'recover:blackLace',[],{valueAsNumber:7})
  assert.equal(h.street.loss,6)
  command(h,'recover:blackLace',[],{valueAsNumber:4})
  assert.equal(calculateRed(h).humanity,58)
  assert.deepEqual(readRed(h),h)
})

test('RED addiction therapy removes one penalty and retains one year of automatic relapse per substance',()=>{
  const h=createRed()
  h.stats.РЕФ=8
  command(h,'record',[],{value:'boost'})
  buy(h,'synthcoke','synthcoke','synthcoke')
  assert.equal(takeDose(h,'synthcoke'),'')
  assert.equal(calculateRed(h).effective.РЕФ,9)
  assert.equal(finishDose(h,'synthcoke',15),true)
  assert.equal(calculateRed(h).effective.РЕФ,6)
  h.money=999
  assert.ok(treatAddiction(h,'synthcoke',false))
  h.money=1000
  command(h,'clinic:synthcoke')
  assert.equal(h.money,0)
  assert.deepEqual(h.street.addicted,['boost'])
  assert.deepEqual(h.street.risk,['synthcoke'])
  assert.deepEqual(readRed(h),h)
  assert.equal(takeDose(h,'synthcoke'),'')
  command(h,'end:synthcoke')
  assert.deepEqual(h.street.addicted,['boost','synthcoke'])
  assert.deepEqual(h.street.risk,[])
  command(h,'treated:synthcoke')
  command(h,'year:synthcoke')
  assert.equal(takeDose(h,'synthcoke'),'')
  assert.equal(finishDose(h,'synthcoke',16),false)
  assert.deepEqual(h.street.addicted,['boost'])
  assert.deepEqual(readRed(h),h)
})

test('RED street imports reject invalid spending, impossible duration, fake humanity loss and contradictory effects',()=>{
  const h=createRed(),clean=structuredClone(h)
  delete clean.street
  assert.deepEqual(readRed(clean),h)
  buy(h,'blackLace','smash')
  assert.equal(takeDose(h,'blackLace',4),'')
  const bad=[{spent:{blackLace:2}},{spent:{blackLace:0.5}},{spent:{smash:1}},{doses:{smash:1}},
    {temp:1},{temp:13},{loss:1},{risk:['constructor']},{addicted:['boost','boost']},
    {risk:['boost'],addicted:['boost']},{risk:'smash'},{doses:[]},{spent:null}]
  for(const patch of bad)assert.throws(()=>readRed({...h,street:{...h.street,...patch}}),/Cyberpunk RED/)
  assert.throws(()=>readRed({...h,street:[]}),/Cyberpunk RED/)
  assert.deepEqual(readRed(h),h)
})
