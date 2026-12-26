import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {contestMenu14,contestAction14} from '../dnd-14-feat-contests.js'
import {featAction14} from '../dnd-14-feat-actions.js'
import {d20Test} from '../rules.js'
import {fromLss,toLss} from '../lss.js'

const hero=(feat,job='fighter',level=4,extra={})=>read14({...create14(),name:'Тест',mode:'roll',scores:[15,14,13,12,10,8],
  level,path:Array(level).fill(job),advances:{4:{feat}},...extra})
const yes={checked:true}
const score=value=>({value:String(value),valueAsNumber:value})
function uiFor(h,id=h.advances[4]?.feat){
  const d=calculate14(h)
  const ui={d,html:contestMenu14(h,d,id),requests:[],messages:[],alert:{},
    click(op,defense=10,fields={},attributes={}){
      const form={elements:{eligible:yes,defense:score(defense),...fields},querySelector:()=>ui.alert}
      ui.target={form,...attributes}
      return contestAction14(h,d,id,'contest'+op,ui.target,{
        askTest(label,test,finish,stats){ui.requests.push({test,finish,stats})},
        show(label,html){ui.html=html},done(message){ui.messages.push(message)}
      })
    },
    get last(){return ui.requests.at(-1)},
    roll(...faces){return ui.last.finish(()=>faces.shift())}
  }
  return ui
}

test('Grapple resolves a skill contest, preserving the position on ties even with natural 1 or 20',()=>{
  for(const [face,defense,result] of [[1,-1,/Цель схвачена/],[1,6,/Ничья/],[20,25,/Ничья/],[20,26,/Неудача/]]){
    const h=hero('grappler'),ui=uiFor(h)
    assert.match(ui.html,/grappler:contestGrapple/)
    assert.match(ui.html,/grappler:contestPin/)
    assert.doesNotMatch(ui.html,/contestProne|contestPush/)
    h.focus={id:'invisibility',self:true,allies:true}
    ui.click('Grapple',defense)
    assert.deepEqual(ui.last.test,{kind:'skill',key:'Атлетика'})
    assert.equal(ui.last.stats,ui.d)
    assert.equal(h.focus.self,true)
    ui.roll(face)
    assert.match(ui.html,result)
    assert.match(ui.html,new RegExp('<b>'+(face+5)+'</b>'))
    assert.deepEqual(h.focus,{id:'invisibility',self:false})
    assert.deepEqual(h.conditions,[])
    ui.roll(20)
    assert.equal(ui.messages.length,1)
  }
})

test('Athletics uses Rage, exhaustion, expertise, Reliable Talent, Lucky and Portent through d20Test',()=>{
  const barbarian=uiFor(hero('grappler','barbarian',4,{rage:10}))
  barbarian.click('Grapple',15)
  barbarian.roll(1,11)
  assert.match(barbarian.html,/Преимущество.*Цель схвачена/)
  const rogue=uiFor(hero('grappler','rogue',11))
  rogue.click('Grapple',20)
  rogue.roll(2)
  assert.match(rogue.html,/<b>21<\/b>.*Надежный талант.*Цель схвачена/)
  const h=hero('charger','fighter',6,{exhaustion:1,advances:{4:{feat:'charger'},6:{feat:'lucky'}}})
  const charger=uiFor(h)
  charger.click('Push',20)
  h.spent.featLucky=1
  charger.last.finish(Object.assign(()=>2,{lucky14:{extra:18,face:18}}))
  assert.match(charger.html,/Помеха.*Везунчик.*Оттолкните/)
  const wizard=uiFor(hero('charger','wizard',4,{subclasses:{wizard:2}}))
  wizard.click('Prone',20)
  wizard.last.finish(Object.assign(()=>assert.fail(),{portent14:19}))
  assert.match(wizard.html,/Знамение.*падает ничком/)
})

test('Charger allows a regular shove without a run, and a longer push or knocking prone with one',()=>{
  for(const [op,run,result] of [['Push',false,/на 5 футов/],['Push',true,/до 10 футов/],['Prone',true,/падает ничком/]]){
    const h=hero('charger'),ui=uiFor(h)
    assert.match(ui.html,/Рывок.*10 футов/s)
    h.focus={id:'invisibility',self:true}
    ui.click(op,8,{run:{checked:run}})
    ui.roll(4)
    assert.match(ui.html,result)
    if(op==='Prone')assert.doesNotMatch(ui.html,/футов/)
    assert.equal(h.focus,null)
  }
})

test('Shield Master requires a worn shield, never applies Charger distance and can shove incapacitated targets without rolling',()=>{
  const h=hero('shield-master'),ui=uiFor(h)
  assert.match(ui.html,/Атака.*5 футов/)
  assert.doesNotMatch(ui.html,/name="run"/)
  h.focus={id:'greater-invisibility',self:true}
  ui.click('Push',NaN,{run:yes,helpless:yes})
  assert.match(ui.html,/Проверка не требуется.*Оттолкните цель от себя на 5 футов/)
  assert.equal(ui.requests.length,0)
  assert.equal(h.focus.self,true)
  ui.click('Prone')
  h.shield='off'
  ui.roll(20)
  assert.equal(ui.messages.length,1)
  const noShield=uiFor(h)
  assert.equal(noShield.html,'')
  noShield.click('Push')
  assert.equal(noShield.requests.length,0)
})

test('Missing confirmation, bad totals, forged actions and stale or cancelled rolls cannot change the sheet',()=>{
  const h=hero('grappler'),ui=uiFor(h)
  h.focus={id:'invisibility',self:true}
  ui.click('Grapple',10,{eligible:null})
  assert.match(ui.alert.textContent,/Подтвердите/)
  for(const defense of [undefined,null,score(1.5),score(NaN),score(Infinity),score(2**53),{value:'',valueAsNumber:0}]){
    ui.click('Pin',10,{defense,markPin:yes})
    assert.match(ui.alert.textContent,/целый итог/)
  }
  ui.click('Prone')
  ui.click('Push')
  ui.click('Release')
  ui.click('Grapple',10,{},{disabled:true})
  ui.click('Grapple',10,{},{isConnected:false})
  assert.equal(ui.requests.length,0)
  ui.click('Grapple')
  ui.roll(21)
  ui.target.isConnected=false
  ui.roll(20)
  ui.click('Pin',10,{markPin:yes})
  h.advances[4].feat='charger'
  ui.roll(20)
  assert.equal(h.martial.pin,undefined)
  assert.equal(ui.messages.length,0)
  assert.equal(h.focus.self,true)
  const wrongFeat=uiFor(h,'grappler')
  assert.equal(wrongFeat.html,'')
  wrongFeat.click('Pin',10,{helpless:yes,markPin:yes})
  assert.equal(wrongFeat.messages.length,0)
  h.conditions.push('stunned')
  assert.equal(uiFor(h).html,'')
  assert.equal(contestMenu14({...h,system:'dnd5e24'},ui.d,'grappler'),'')
})

test('Pinning is optional on the sheet, requires a win and respects restraint immunity',()=>{
  for(const [face,mark,result] of [[4,true,/Неудача.*остаётся в захвате/],[5,true,/Ничья.*остаётся в захвате/],[6,false,/вручную/]]){
    const h=hero('grappler'),ui=uiFor(h)
    ui.click('Pin',10,{markPin:{checked:mark}})
    ui.roll(face)
    assert.equal(h.martial.pin,undefined)
    assert.match(ui.html,result)
  }
  const h=hero('grappler','druid',10,{subclasses:{druid:1},shape:{id:'air-elemental',hp:50,left:10}})
  const ui=uiFor(h)
  assert.doesNotMatch(ui.html,/name="markPin"/)
  ui.click('Pin',10,{helpless:yes,markPin:yes})
  assert.match(ui.html,/иммунитет/)
  assert.equal(h.martial.pin,undefined)
})

test('Pin applies restraint through martial state only, survives native and LSS saves and releases independently',()=>{
  for(const conditions of [[],['restrained']]){
    const h=hero('grappler','fighter',4,{conditions}),ui=uiFor(h)
    ui.click('Pin',10,{markPin:yes})
    ui.roll(18)
    assert.equal(h.martial.pin,true)
    assert.match(ui.html,/grappler:contestRelease/)
    assert.deepEqual(h.conditions,conditions)
    for(const copy of [read14(h),fromLss(toLss(h)).hero]){
      const active=uiFor(copy)
      assert.equal(active.d.conditions.has('restrained'),true)
      assert.equal(active.d.speed,0)
      assert.match(active.html,/grappler:contestRelease/)
      assert.doesNotMatch(active.html,/grappler:contestPin/)
      active.click('Pin')
      assert.equal(active.requests.length,0)
      active.click('Release')
      assert.equal(copy.martial.pin,undefined)
      assert.deepEqual(copy.conditions,conditions)
      assert.equal(calculate14(copy).conditions.has('restrained'),conditions.length>0)
      assert.equal(calculate14(copy).speed>0,!conditions.length)
    }
  }
})

test('A variant human can pin from level one, with a feat in the racial slot',()=>{
  const h=hero('grappler','fighter',1,{line:1,advances:{0:{feat:'grappler'}}})
  const ui=uiFor(h,'grappler')
  assert.match(ui.html,/grappler:contestPin/)
  ui.click('Pin',10,{markPin:yes,helpless:yes})
  assert.equal(h.martial.pin,true)
  for(const copy of [read14(h),fromLss(toLss(h)).hero]){
    assert.equal(copy.advances[0].feat,'grappler')
    assert.equal(calculate14(copy).conditions.has('restrained'),true)
    copy.line=0
    assert.equal(calculate14(copy).conditions.has('restrained'),false)
    assert.equal(copy.martial.pin,undefined)
  }
})

test('Feat dispatcher opens a single section per contest and applies restraint to attacks and Dexterity saves',()=>{
  for(const id of ['shield-master','charger','grappler']){
    const h=hero(id)
    let html=''
    const tools={show(label,content){html=content},done(){}}
    const use=(key,target={})=>featAction14(h,calculate14(h),id+key,target,tools)
    use('')
    assert.doesNotMatch(html,/<summary>[^<]+<\/summary>\s*<details>/)
    const pin=id==='grappler'
    assert.ok(html.includes(id+(pin?':contestPin':':contestPush')))
    use(pin?':contestPin':':contestPush',{form:{elements:{eligible:yes,helpless:yes,markPin:yes}}})
    if(!pin){
      assert.match(html,/Оттолкните цель/)
      continue
    }
    for(const [kind,key] of [['attack',0],['saveRoll',1]]){
      const check=d20Test(calculate14(h),kind,key,()=>10)
      assert.ok(check.notes.includes('Помеха'))
    }
    use(':contestRelease')
    assert.equal(calculate14(h).conditions.has('restrained'),false)
  }
})

test('Pin ends on rest, incapacitation or losing the feat',()=>{
  for(const end of ['short','long','incapacitated','lost']){
    const h=hero('grappler'),ui=uiFor(h)
    ui.click('Pin',10,{markPin:yes,helpless:yes})
    assert.equal(h.martial.pin,true)
    if(end==='incapacitated')h.conditions.push(end)
    else if(end==='lost')delete h.advances[4]
    else rest14(h,calculate14(h),end==='long')
    assert.equal(calculate14(h).conditions.has('restrained'),false)
    assert.equal(h.martial.pin,undefined)
  }
})
