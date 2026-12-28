import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {actions14,action14} from '../dnd-14-actions.js'
import {races14} from '../dnd-14-origins.js'
import {faceRoller} from '../dnd-dice.js'

const levels=(id,n)=>Array(n).fill(id)
const hero=(path,extra={})=>({...create14(),path,level:path.length,...extra})
const reload=h=>read14(JSON.parse(JSON.stringify(h)))
function controls(h){
  const d=calculate14(h)
  const ui={
    buttons:actions14(h,d),messages:[],prompts:[],
    press(key,target){action14(h,d,key,target,{
      show(title,html){ui.modal={title,html}},
      done(message){ui.messages.push(message)},
      askDice(label,groups,finish){ui.prompts.push({label,groups,finish})}
    })},
    roll(...faces){
      const {groups,finish}=ui.prompts.at(-1)
      finish(faceRoller(groups,[faces]))
    }
  }
  return ui
}
function hands(amount){
  const error={textContent:''}
  const target={form:{elements:{amount:{valueAsNumber:amount}},querySelector(selector){
    assert.equal(selector,'[role=alert]')
    return error
  }}}
  return {target,error}
}

test('second wind uses the fighter level, not total level, caps healing and consumes once after confirmation',()=>{
  const h=hero(['wizard',...levels('fighter',3)],{damage:5,temp:12})
  const ui=controls(h)
  assert.match(ui.buttons,/data-action="power14"[^>]+data-value="wind"/)
  assert.match(ui.buttons,/1к10 \+ 3/)
  ui.press('wind')
  assert.deepEqual(ui.prompts[0].groups,[{count:1,sides:10,bonus:3}])
  assert.equal(h.damage,5)
  assert.deepEqual(h.spent,{})
  ui.roll(9)
  assert.equal(h.damage,0)
  assert.equal(h.temp,12)
  assert.equal(h.spent.wind,1)
  assert.match(ui.messages[0],/9 \+ 3.*хитов 5/)
  h.damage=4
  ui.press('wind')
  assert.equal(ui.prompts.length,1)
  const copy=reload(h)
  assert.match(controls(copy).buttons,/data-value="wind" disabled/)
  rest14(copy,calculate14(copy),false)
  const again=controls(copy)
  again.press('wind')
  again.roll(1)
  assert.equal(copy.damage,0)
  assert.equal(copy.spent.wind,1)
})

test('zero HP, incapacitation, death and stale dice prompts prevent spending',()=>{
  const h=hero(['fighter'],{damage:3})
  const ui=controls(h)
  ui.press('wind')
  h.conditions=['stunned']
  ui.roll(5)
  assert.equal(h.damage,3)
  assert.deepEqual(h.spent,{})
  for(const condition of ['stunned','unconscious','petrified','incapacitated','paralyzed']){
    h.conditions=[condition]
    const blocked=controls(h)
    assert.match(blocked.buttons,/data-value="wind" disabled/)
    blocked.press('wind')
    assert.equal(blocked.prompts.length,0)
  }
  h.conditions=[]
  h.damage=calculate14(h).hp
  controls(h).press('wind')
  ui.roll(5)
  assert.deepEqual(h.spent,{})
  h.damage=1
  h.exhaustion=6
  assert.match(controls(h).buttons,/data-value="wind" disabled/)
  h.exhaustion=0
  h.damage=0
  assert.match(controls(h).buttons,/data-value="wind" disabled/)
  ui.roll(5)
  assert.deepEqual(h.spent,{})
})

test('lay on hands validates integers and distinct target limits and charges only when the choice is confirmed',()=>{
  const h=hero(['fighter','paladin','paladin'],{damage:4,temp:7})
  const ui=controls(h)
  ui.press('layOnHands')
  assert.match(ui.modal.html,/name="amount"[^>]+max="10"/)
  assert.match(ui.modal.html,/data-value="layOnHands:self"/)
  assert.match(ui.modal.html,/data-value="layOnHands:ally"/)
  assert.deepEqual(h.spent,{})
  for(const [key,n] of [['self',5],['self',0],['self',-1],['ally',NaN],['ally',1.25],['ally',Infinity],['ally',11]]){
    const {target,error}=hands(n)
    ui.press('layOnHands:'+key,target)
    assert.ok(error.textContent)
    assert.deepEqual(h.spent,{})
    assert.equal(h.damage,4)
  }
  const {target}=hands(3)
  ui.press('layOnHands:self',target)
  ui.press('layOnHands:self',target)
  assert.deepEqual(h.spent,{layOnHands:3})
  assert.equal(h.damage,1)
  assert.equal(h.temp,7)
  assert.equal(ui.messages.length,1)
  const next=controls(h)
  next.press('layOnHands:ally',hands(7).target)
  assert.equal(h.damage,1)
  assert.equal(h.spent.layOnHands,10)
  assert.match(next.messages[0],/союзнику \+7/)
  assert.match(controls(h).buttons,/data-value="layOnHands" disabled/)
  rest14(h,calculate14(h),false)
  assert.equal(h.spent.layOnHands,10)
  rest14(h,calculate14(h),true)
  assert.equal(h.spent.layOnHands,undefined)
  const full=controls(h)
  full.press('layOnHands')
  assert.match(full.modal.html,/data-value="layOnHands:self" disabled/)
  full.press('layOnHands:self',hands(2).target)
  assert.equal(h.spent.layOnHands,undefined)
  full.press('layOnHands:ally',hands(2).target)
  assert.equal(h.spent.layOnHands,2)
  assert.equal(h.damage,0)
})

test('wholeness of body heals only the Open Hand monk for three hit points per monk level, once per long rest',()=>{
  assert.doesNotMatch(controls(hero(levels('monk',5))).buttons,/data-value="wholeness"/)
  const other=hero(levels('monk',6),{subclasses:{monk:1},damage:10})
  controls(other).press('wholeness')
  assert.equal(other.damage,10)
  assert.deepEqual(other.spent,{})
  const h=hero(['wizard',...levels('monk',6)],{damage:24})
  const ui=controls(h)
  ui.press('wholeness')
  assert.equal(h.damage,6)
  assert.equal(h.spent.wholeness,1)
  rest14(h,calculate14(h),false)
  assert.match(controls(h).buttons,/data-value="wholeness" disabled/)
  rest14(h,calculate14(h),true)
  assert.match(controls(h).buttons,/data-value="wholeness" disabled/)
  h.damage=2
  const clipped=controls(h)
  clipped.press('wholeness')
  assert.equal(h.damage,0)
  assert.match(clipped.messages[0],/хитов 2/)
})

test('bardic inspiration can be handed over without rolling, or rolled once with its class-specific die',()=>{
  for(const [level,sides] of [[1,6],[4,6],[5,8],[9,8],[10,10],[14,10],[15,12],[20,12]]){
    const h=hero(levels('bard',level))
    const ui=controls(h)
    ui.press('inspire')
    assert.match(ui.modal.html,/inspire:give/)
    assert.match(ui.modal.html,/inspire:roll/)
    ui.press('inspire:roll')
    assert.equal(ui.prompts[0].groups[0].sides,sides)
    assert.deepEqual(h.spent,{})
    const {groups,finish}=ui.prompts[0]
    const roller=faceRoller(groups,[[sides]])
    finish(roller)
    finish(roller)
    assert.equal(h.spent.inspire,1)
    assert.equal(ui.messages.length,1)
    assert.ok(ui.messages[0].endsWith('выпало '+sides))
    rest14(h,calculate14(h),false)
    assert.equal(h.spent.inspire,level>=5?undefined:1)
  }
  const bard=hero(['bard'])
  const give=controls(bard)
  give.press('inspire:give')
  assert.equal(give.prompts.length,0)
  assert.equal(bard.spent.inspire,1)
  assert.equal(bard.inspiration,false)
})

test('Battle Master and Martial Adept keep independent dice and ignore invalid rolls or unrelated resource keys',()=>{
  for(const [level,sides] of [[3,8],[10,10],[18,12]]){
    const h=hero(levels('fighter',level),{subclasses:{fighter:1}})
    const ui=controls(h)
    ui.press('superiority')
    assert.equal(ui.prompts[0].groups[0].sides,sides)
    ui.roll(sides)
    assert.deepEqual(h.spent,{superiority:1})
  }
  const h=hero(levels('fighter',4),{subclasses:{fighter:1},advances:{4:{feat:'martial-adept'}}})
  const ui=controls(h)
  for(const key of ['surge','inspire','layOnHands','__proto__','wind:other'])ui.press(key)
  assert.equal(ui.prompts.length,0)
  assert.deepEqual(h.spent,{})
  ui.press('adept')
  assert.equal(ui.prompts[0].groups[0].sides,6)
  ui.roll(7)
  assert.deepEqual(h.spent,{})
  ui.roll(5)
  assert.deepEqual(h.spent,{adept:1})
  ui.press('superiority')
  ui.roll(8)
  assert.deepEqual(h.spent,{adept:1,superiority:1})
})

const dragonborn=races14.findIndex(r=>r.id==='dragonborn')

test('all ten dragonborn ancestors determine the area, saving throw and element independently of sorcerer ancestry',()=>{
  const phb=races14[dragonborn].sub.filter(s=>!s.source)
  assert.equal(phb.length,10)
  for(const [line,ancestor] of phb.entries()){
    const h=hero(['sorcerer'],{race:dragonborn,line,mode:'manual',scores:[10,10,16,10,10,12]})
    const ui=controls(h)
    assert.match(ui.buttons,/Оружие дыхания.*data-value="breath"/)
    ui.press('breath')
    assert.equal(ui.modal.title,'Оружие дыхания')
    for(const text of [ancestor.name,ancestor.area,ancestor.resist[0],'спасбросок '+ancestor.save+' Сл 13','2к6'])
      assert.ok(ui.modal.html.includes(text),ancestor.name+' · '+text)
    assert.match(ui.modal.html,/data-value="breath:roll"/)
    assert.equal(ui.prompts.length,0)
    assert.deepEqual(h.spent,{})
  }
  const human=hero(['sorcerer'])
  const ui=controls(human)
  assert.doesNotMatch(ui.buttons,/data-value="breath"/)
  ui.press('breath:roll')
  assert.equal(ui.prompts.length,0)
})

test('breath scales by character level, rolls once, halves odd totals down and returns on a short rest',()=>{
  for(const [level,count] of [[1,2],[5,2],[6,3],[10,3],[11,4],[15,4],[16,5],[20,5]]){
    const h=hero(['fighter',...levels('rogue',level-1)],{race:dragonborn,line:6})
    const ui=controls(h)
    ui.press('breath')
    ui.press('breath:roll')
    assert.deepEqual(ui.prompts[0].groups,[{count,sides:6}])
    assert.deepEqual(h.spent,{})
    const faces=[1,...Array(count-1).fill(6)],total=1+6*(count-1)
    ui.roll(...faces)
    assert.deepEqual(h.spent,{breath:1})
    assert.match(ui.modal.html,/Зелёный дракон.*яд.*конус 15 футов/)
    const d=calculate14(h)
    assert.ok(ui.modal.html.includes('спасбросок Телосложения Сл '+(8+d.pb+d.mods[2])))
    assert.ok(ui.modal.html.includes('<b>'+total+'</b>'))
    assert.ok(ui.modal.html.includes(faces.join(' + ')))
    assert.ok(ui.modal.html.includes('При успехе · <b>'+Math.floor(total/2)+'</b>'))
    ui.roll(...faces)
    assert.equal(ui.messages.length,1)
    assert.match(controls(reload(h)).buttons,/data-value="breath" disabled/)
    const spent=controls(h)
    spent.press('breath:roll')
    assert.equal(spent.prompts.length,0)
    rest14(h,calculate14(h),false)
    assert.equal(h.spent.breath,undefined)
    ui.roll(...faces)
    assert.equal(h.spent.breath,undefined)
    const again=controls(h)
    again.press('breath:roll')
    assert.equal(again.prompts.length,1)
  }
})

test('invalid dice, detached controls and changed states cannot spend a pending breath',()=>{
  const h=hero(['wizard'],{race:dragonborn})
  const ui=controls(h),target={isConnected:true}
  ui.press('breath:roll',{disabled:true})
  ui.press('breath:other')
  assert.equal(ui.prompts.length,0)
  ui.press('breath:roll',target)
  for(const invalid of [7,0,1.5,NaN])ui.roll(6,invalid)
  h.conditions=['stunned']
  ui.roll(6,2)
  h.conditions=[]
  h.line=1
  ui.roll(5,1)
  h.line=0
  h.damage=calculate14(h).hp
  ui.roll(6,6)
  h.damage=0
  target.isConnected=false
  ui.roll(6,6)
  assert.equal(ui.messages.length,0)
  assert.deepEqual(h.spent,{})
})

test('turn undead uses Wisdom and hero proficiency while destruction thresholds follow only cleric levels',()=>{
  for(const [level,cr] of [[2,null],[4,null],[5,'1/2'],[7,'1/2'],[8,1],[10,1],[11,2],[13,2],[14,3],[16,3],[17,4],[20,4]]){
    const h=hero([...levels('paladin',20-level),...levels('cleric',level)],{mode:'manual',scores:[12,10,10,10,17,13]})
    const ui=controls(h)
    assert.match(ui.buttons,/Изгнание нежити.*data-value="channel"/)
    ui.press('channel')
    assert.equal(ui.modal.title,'Изгнание нежити')
    assert.match(ui.modal.html,/30 футов.*спасбросок Мудрости Сл 18/)
    assert.match(ui.modal.html,/1 минуту или до получения урона/)
    assert.match(ui.modal.html,/data-value="channel:turn"/)
    if(cr)assert.ok(ui.modal.html.includes('ПО '+cr+' или ниже'))
    else assert.doesNotMatch(ui.modal.html,/Уничтожение|ПО /)
    assert.deepEqual(h.spent,{})
    assert.equal(ui.prompts.length,0)
  }
})

test('turn undead is not available from a paladin channel alone and spends one shared charge per confirmation',()=>{
  for(const path of [['cleric'],levels('paladin',6),['cleric',...levels('paladin',3)]]){
    const h=hero(path),ui=controls(h)
    assert.doesNotMatch(ui.buttons,/Изгнание нежити/)
    ui.press('channel')
    ui.press('channel:turn')
    assert.equal(ui.modal,undefined)
    assert.deepEqual(h.spent,{})
  }
  const h=hero([...levels('paladin',3),...levels('cleric',6)])
  const ui=controls(h)
  ui.press('channel')
  assert.match(ui.modal.html,/Божественный канал · 2 \/ 2/)
  ui.press('channel:turn',{isConnected:false})
  h.conditions=['unconscious']
  ui.press('channel:turn')
  assert.deepEqual(h.spent,{})
  h.conditions=[]
  const path=h.path
  h.path=levels('paladin',9)
  ui.press('channel:turn')
  assert.deepEqual(h.spent,{})
  h.path=path
  ui.press('channel:turn')
  ui.press('channel:turn')
  assert.deepEqual(h.spent,{channel:1})
  assert.equal(ui.messages.length,1)
  const one=controls(h)
  one.press('channel')
  assert.match(one.modal.html,/Божественный канал · 1 \/ 2/)
  one.press('channel:turn')
  assert.deepEqual(h.spent,{channel:2})
  const empty=controls(reload(h))
  assert.match(empty.buttons,/data-value="channel" disabled/)
  empty.press('channel:turn')
  assert.equal(empty.messages.length,0)
  rest14(h,calculate14(h),false)
  assert.equal(h.spent.channel,undefined)
})
