import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {shapes14} from '../dnd-14-shape-data.js'
import {companions14} from '../dnd-14-shape.js'
import {divine14} from '../dnd-14-divine.js'
import {shape14,shapeControls14,companionControls14} from '../dnd-14-shape-views.js'
import {beastFollow14} from '../dnd-14-beast.js'

const druid=id=>read14({...create14(),name:'Друид',level:20,path:Array(20).fill('druid'),
  subclasses:{druid:1},shape:{id,hp:3,left:100}})
const ranger=id=>read14({...create14(),name:'Следопыт',level:11,path:Array(11).fill('ranger'),
  subclasses:{ranger:1},choices:{beastCompanion:id}})
const val=n=>({value:String(n),valueAsNumber:Number(n)})
const yes={checked:true},defaults={modifier:val(0),defense:val('normal'),skill:val('Атлетика')}
const dice=roll=>roll.dice.map(g=>[g.count,g.sides])
const key=(h,verb,index=0,critical=false)=>'beast:'+verb+':'+(h.shape?.id||h.choices.beastCompanion)+':'+index+':'+Number(critical)
function press(h,action,fields={},target={},d=calculate14(h)){
  const alert={}
  const node=Object.assign(target,{form:{elements:{...defaults,...fields},querySelector:()=>alert}})
  const tools={show:(_,html)=>html,askDice:(_,dice,finish)=>({dice,roll:(...faces)=>finish(()=>faces.shift())})}
  const result=h.path[0]==='ranger'?divine14(h,d,'pet:'+action,node,tools):shape14(h,d,action,node,tools)
  return result??alert.textContent
}

test('Hit effects on sheets and printouts match all 38 SRD forms and 15 eligible companions',()=>{
  for(const [list,create,sheet,forms,count] of [[shapes14,druid,shapeControls14,38,41],[companions14,ranger,companionControls14,15,15]]){
    let active=0,buttons=0
    for(const f of list){
      const h=create(f.id),d=calculate14(h),html=sheet(h,d)
      assert.ok(html.includes('data-value="14/bestiary/'+f.id+'"'),f.id)
      assert.doesNotMatch(sheet(h,d,true),/14\/bestiary\//)
      const actions=html.match(/data-value="(?:pet:)?beast:open:[^"]+"/g)||[]
      assert.doesNotMatch(sheet(h,d,true),/beast:open|<button|<input/)
      if(actions.length)active++
      buttons+=actions.length
      for(const row of actions){
        const action=row.match(/beast:open:[^"]+/)[0],menu=press(h,action)
        assert.match(menu,/beast:(roll|escape):/)
        assert.doesNotMatch(menu,/undefined|NaN/)
      }
    }
    assert.deepEqual([active,buttons],[forms,count])
  }
})

test('Each poison with a Constitution save keeps its original DC, dice and success rule on a critical hit',()=>{
  for(const [id,index,dc,n,sides,half] of [
    ['scorpion',0,9,1,8,true],['spider',0,9,1,4,false],['poisonous-snake',0,10,2,4,true],
    ['giant-centipede',0,11,3,6,false],['giant-poisonous-snake',0,11,3,6,true],
    ['giant-wolf-spider',0,11,2,6,true],['giant-wasp',0,11,3,6,true],['giant-spider',0,11,2,8,true],
    ['giant-scorpion',1,12,4,10,true]
  ]){
    const h=druid(id),roll=()=>press(h,key(h,'roll',index,true),{critical:yes})
    const faces=[3,...Array(n-1).fill(2)]
    assert.deepEqual(dice(roll()),[[1,20],[n,sides]],id)
    assert.match(press(h,key(h,'open',index,true)),new RegExp('Телосложения · Сл '+dc))
    assert.ok(roll().roll(dc,...faces).includes('урон · яд</strong> '+(half?n:0)+'</div>'),id)
    const fail=roll().roll(dc-1,...faces)
    assert.ok(fail.includes('урон · яд</strong> '+(2*n+1)+'</div>'),id)
    assert.equal(fail.includes('парализована'),['giant-centipede','giant-wolf-spider','giant-wasp','giant-spider'].includes(id))
  }
})

test('Target defenses apply after halving, and a poison roll cannot change the user or companion',()=>{
  const h=ranger('giant-wolf-spider'),d=calculate14(h),before=JSON.stringify(h)
  const basic={adv:yes,modifier:val(2)}
  for(const [defense,expected] of [['normal',3],['resist',1],['weak',6],['immune',0]]){
    const roll=press(h,key(h,'roll'),{...basic,defense:val(defense)},{},d)
    assert.deepEqual(dice(roll),[[2,20],[2,6]])
    const result=roll.roll(3,9,4,3)
    assert.match(result,/Успех/)
    assert.equal(result.includes('парализована'),!!expected)
    assert.ok(result.includes('урон · яд</strong> '+expected+'</div>'))
  }
  assert.equal(JSON.stringify(h),before)
})

test('Direct poison doubles only the bonus dice and a giant toad also grapples its target',()=>{
  for(const [h,n,sides] of [[ranger('flying-snake'),3,4],[druid('flying-snake'),3,4],[druid('giant-toad'),1,10]]){
    const menu=press(h,key(h,'open',0,true))
    assert.match(menu,/name="critical" checked/)
    assert.doesNotMatch(menu,/Спасбросок/)
    assert.deepEqual(dice(press(h,key(h,'roll'))),[[n,sides]])
    const attack=press(h,key(h,'roll',0,true),{critical:yes})
    assert.deepEqual(dice(attack),[[2*n,sides]])
    const result=attack.roll(...Array(2*n).fill(1))
    assert.ok(result.includes('урон · яд</strong> '+(2*n)+'</div>'))
    assert.equal(result.includes('схвачена и опутана'),sides===10)
  }
})

test('Grapples happen on a hit, with a separate Athletics or Acrobatics check to escape. Web uses plain Strength',()=>{
  for(const [id,index,dc,restrained] of [
    ['octopus',0,10,false],['giant-crab',0,11,false],['giant-frog',0,11,true],
    ['constrictor-snake',1,14,true],['crocodile',0,12,true],['giant-octopus',0,16,true],
    ['giant-toad',0,13,true],['giant-constrictor-snake',1,16,true],
    ['giant-scorpion',0,12,false],['giant-crocodile',0,16,true]
  ]){
    const h=druid(id),html=press(h,key(h,'open',index))
    assert.match(html,/Цель схвачена/)
    assert.equal(html.includes('и опутана'),restrained,id)
    assert.equal(html.includes('Две клешни'),['giant-crab','giant-scorpion'].includes(id))
    assert.doesNotMatch(html,/Спасбросок/)
    const check=press(h,key(h,'escape',index),{skill:val('Акробатика'),dis:yes})
    assert.deepEqual(dice(check),[[2,20]])
    assert.match(check.roll(20,dc-1),/Акробатика.*остаётся схваченной/s)
    assert.match(press(h,key(h,'escape',index)).roll(dc),/Атлетика.*освободилась/s)
    assert.equal(press(h,key(h,'escape',index),{skill:val('Магия')}),undefined)
  }
  const h=druid('giant-spider')
  assert.doesNotMatch(press(h,key(h,'open',1)),/Акробатика|Атлетика|схвачена/)
  assert.match(press(h,key(h,'escape',1)).roll(11),/Сила · Сл 12.*остаётся опутанной/s)
  assert.match(press(h,key(h,'escape',1)).roll(12),/освободилась/)
  assert.equal(press(h,key(h,'escape',0)),undefined)
})

test('Prone uses Strength saves, not attacks. Charges require the run and only direct damage doubles',()=>{
  const h=ranger('wolf')
  assert.match(press(h,key(h,'roll'),{modifier:val(10),adv:yes,dis:yes}).roll(1),/Успех/)
  assert.match(press(h,key(h,'roll'),{modifier:val(-10)}).roll(20),/сбита с ног/)
  const boar=ranger('boar')
  assert.match(press(boar,key(boar,'roll')),/20 фт/)
  const hit=press(boar,key(boar,'roll',0,true),{run:yes,critical:yes})
  assert.deepEqual(dice(hit),[[1,20],[2,6]])
  assert.match(hit.roll(20,3,5),/Успех.*рубящий<\/strong> 8/s)
  const cat=druid('tiger'),d=calculate14(cat)
  assert.equal(beastFollow14(cat,d,0,true),'')
  assert.match(beastFollow14(cat,d,1,true),/beast:open:tiger:1:1/)
  assert.match(press(cat,key(cat,'roll',1),{run:yes}).roll(12),/сбита с ног.*бонусным действием.*Укус/s)
  assert.equal(press(cat,key(cat,'roll',0),{run:yes}),undefined)
})

test('Charge, pounce and trampling use the right attack, DC and bonus dice',()=>{
  for(const [id,index,dc,n=0,sides] of [
    ['goat',0,10,1,4],['boar',0,11,1,6],['elk',0,13,2,6],['panther',1,12],
    ['giant-goat',0,13,2,4],['giant-sea-horse',0,11,2,6],['warhorse',0,14],
    ['lion',1,13],['tiger',1,13],['giant-boar',0,13,2,6],['giant-elk',0,14,2,6],
    ['rhinoceros',0,15,2,8],['saber-toothed-tiger',1,14],['elephant',0,12],
    ['triceratops',0,13],['mammoth',0,18]
  ]){
    const h=druid(id),action=key(h,'roll',index)
    assert.match(press(h,action),/20 фт/,id)
    const roll=press(h,action,{run:yes})
    assert.deepEqual(dice(roll),n?[[1,20],[n,sides]]:[[1,20]],id)
    assert.match(roll.roll(dc,...Array(n).fill(1)),/Успех/,id)
    assert.match(press(h,action,{run:yes}).roll(dc-1,...Array(n).fill(1)),/сбита с ног/,id)
  }
  for(const [id,index,dc] of [['wolf',0,11],['mastiff',0,11],['dire-wolf',0,13],['giant-crocodile',1,16]]){
    const h=druid(id)
    assert.match(press(h,key(h,'roll',index)).roll(dc),/Успех/)
    assert.match(press(h,key(h,'roll',index)).roll(dc-1),/сбита с ног/)
  }
})

test('Misses have no follow-up. Two ordered hits retain separate critical flags for the pet',()=>{
  const h=ranger('flying-snake')
  assert.doesNotMatch(press(h,'attack:0').roll(1),/beast:open:/)
  assert.match(press(h,'attack:0').roll(20),/beast:open:flying-snake:0:1/)
  const plan={attack0:val(0),attack1:val(0),ac0:val(10),ac1:val(10)}
  const hits=press(h,'roll:order',plan).roll(15,20)
  const wounds=hits.match(/data-value="pet:(wounds:[^"]+)"/)[1]
  const damage=press(h,wounds,{hit0:yes,hit1:yes}).roll()
  assert.match(damage,/beast:open:flying-snake:0:0:0:1/)
  const first=press(h,'beast:roll:flying-snake:0:0:0:1').roll(1,2,3)
  assert.match(first,/beast:open:flying-snake:0:1.*Второе попадание/s)
})

test('Forged actions, stale actors, bad inputs and duplicate callbacks cannot resolve target effects',()=>{
  const h=druid('wolf'),d=calculate14(h),roll=key(h,'roll')
  for(const bad of ['beast:roll:goat:0:0','beast:roll:wolf:1:0','beast:roll:wolf:0:2','beast:roll:wolf:0:0:0:0','beast:escape:wolf:0:1']){
    assert.equal(press(h,bad),undefined)
  }
  assert.match(press(h,roll,{modifier:val(1.5)}),/целый модификатор/)
  assert.equal(press(h,roll,{},{disabled:true}),undefined)
  assert.equal(press(h,roll).roll(21),undefined)
  const first=press(h,roll)
  assert.match(first.roll(15),/Успех/)
  assert.equal(first.roll(15),undefined)
  const stale=press(h,roll,{},{},d)
  h.shape=null
  assert.equal(stale.roll(12),undefined)
  const r=ranger('mastiff'),target={isConnected:true},pending=press(r,key(r,'roll'),{},target)
  target.isConnected=false
  assert.equal(pending.roll(20),undefined)
  const dying=press(r,key(r,'roll'))
  r.spent.companionDamage=1000
  assert.equal(dying.roll(20),undefined)
})
