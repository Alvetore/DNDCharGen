import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,change14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {rage14,rageControls14} from '../dnd-14-rage.js'
import {advance14,breakInvisibility14} from '../dnd-14-effects.js'
import {action14,actions14} from '../dnd-14-actions.js'
import {strikeOptions14} from '../dnd-14-strike.js'
import {damageAfter} from '../dnd-effects.js'
import {d20Test,changeHitPoints} from '../rules.js'
import {fromLss,toLss} from '../lss.js'

const hero=(id,n,sub=0,extra={})=>read14({...create14(),name:'Тест',level:n,path:Array(n).fill(id),subclasses:{[id]:sub},...extra})
const act=(h,key)=>rage14(h,calculate14(h),key)
const value=v=>({value:String(v),valueAsNumber:v})
const check={checked:true}
const testRoll=(d,kind,i)=>d20Test(d,kind,i,()=>12)
const incoming=(n,extra={})=>({type:value('Рубящий'),amount:value(n),apply:check,...extra})
function uiFor(h){
  const d=calculate14(h)
  const ui={d,messages:[],requests:[],alert:{},html:actions14(h,d),
    click(key,fields={},attributes={}){
      return action14(h,d,'martial:'+key,{form:{elements:fields,querySelector:()=>ui.alert},...attributes},{
        askDice(label,groups,finish){ui.requests.push({groups,finish})},
        askTest(label,test,finish,stats){ui.requests.push({test,stats,finish})},
        show(label,html){ui.html=html},done(message){ui.messages.push(message)}
      })
    },
    get last(){return ui.requests.at(-1)},
    finish(...numbers){return ui.last.finish(()=>numbers.shift())}
  }
  return ui
}

test('all eleven PHB martial subclasses expose only earned actions and level-correct resources at 1–20',()=>{
  let tested=0
  for(const id of ['barbarian','fighter','monk','rogue']){
    const c=classes14.find(c=>c.id===id)
    for(let sub=0;sub<c.sub.length;sub++)for(let n=1;n<=20;n++){
      const {html,d}=uiFor(hero(id,n,sub))
      const shown=name=>html.includes('data-value="martial:'+name+'"')
      assert.equal(shown('reckless'),id==='barbarian'&&n>=2)
      assert.equal(shown('surge'),id==='fighter'&&n>=2)
      assert.equal(shown('indomitable'),id==='fighter'&&n>=9)
      assert.equal(shown('survivor'),id==='fighter'&&!sub&&n>=18)
      assert.equal(shown('warMagic'),id==='fighter'&&sub===2&&n>=7)
      assert.equal(shown('flurry'),id==='monk'&&n>=2)
      assert.equal(shown('stun'),id==='monk'&&n>=5)
      assert.equal(shown('empty'),id==='monk'&&n>=18)
      assert.equal(shown('uncanny'),id==='rogue'&&n>=5)
      assert.equal(shown('evasion'),['monk','rogue'].includes(id)&&n>=7)
      assert.equal(shown('luck'),id==='rogue'&&n===20)
      if(id==='monk')assert.equal(d.resources.find(r=>r.key==='ki')?.max,n>=2?n:undefined)
      if(id==='rogue')assert.equal(d.sneak,Math.ceil(n/2))
      if(id==='fighter')assert.equal(d.maxAttacks,n===20?4:n>=11?3:n>=5?2:1)
      assert.ok(d.jobs[0].features.every(([level])=>level<=n))
      tested++
    }
  }
  assert.equal(tested,220)
})

test('Frenzy costs one Rage, allows attacks on later turns and causes exactly one exhaustion on every ending',()=>{
  for(const end of ['end','time','unconscious','zero','short','long']){
    const h=hero('barbarian',6)
    assert.match(rageControls14(h,calculate14(h)),/data-value="frenzy"/)
    act(h,'frenzy')
    assert.equal(h.spent.rage,1)
    assert.doesNotMatch(uiFor(h).html,/martial:frenzy/)
    act(h,'round')
    assert.match(uiFor(h).html,/martial:frenzy/)
    assert.equal(fromLss(toLss(h)).hero.martial.frenzy,true)
    if(end==='end')act(h,'end')
    if(end==='time')advance14(h,9)
    if(end==='unconscious')change14(h,calculate14(h),'condition','unconscious')
    if(end==='zero')changeHitPoints(h,calculate14(h),-calculate14(h).hp)
    if(end==='short'||end==='long')rest14(h,calculate14(h),end==='long')
    calculate14(h)
    advance14(h,1)
    assert.equal(h.rage,0,end)
    assert.equal(h.exhaustion,end==='long'?0:1,end)
    assert.equal(h.martial.frenzy,undefined)
  }
  for(const h of [hero('barbarian',2),hero('barbarian',3,1)]){
    act(h,'frenzy')
    assert.equal(h.rage,0)
    assert.deepEqual(h.spent,{})
  }
})

test('Reckless Attack accepts only melee Strength attacks and never enables advantage on future ordinary rolls',()=>{
  const h=hero('barbarian',5,0,{bag:{longbow:1}})
  const ui=uiFor(h),a=ui.d.attacks.findIndex(a=>a.item?.id==='greataxe')
  const bow=ui.d.attacks.findIndex(a=>a.item?.id==='longbow')
  ui.click('reckless:use',{weapon:value(bow)})
  assert.equal(ui.requests.length,0)
  ui.click('reckless:use',{weapon:value(a)})
  ui.finish(6,19)
  assert.match(ui.html,/6 \/ 19/)
  assert.match(ui.html,/Преимущество/)
  assert.equal(testRoll(calculate14(h),'attack',a).rolls.length,1)
  h.conditions.push('blinded')
  assert.equal(testRoll(calculate14(h),'saveRoll',1).rolls.length,1)
})

test('Survivor checks the current HP threshold, Action Surge and save rerolls preserve their own recovery rules',()=>{
  const h=hero('fighter',18)
  const d=calculate14(h)
  h.damage=Math.ceil(d.hp/2)-1
  uiFor(h).click('survivor:use')
  assert.equal(h.damage,Math.ceil(d.hp/2)-1)
  h.damage++
  uiFor(h).click('survivor:use')
  assert.equal(h.damage,Math.ceil(d.hp/2)-5-d.mods[2])
  const burst=uiFor(h)
  burst.click('surge:use')
  burst.click('surge:use')
  assert.equal(h.spent.surge,1)
  const repeat=uiFor(h)
  repeat.click('indomitable:use',{stat:value(4)})
  assert.equal(h.spent.indomitable,undefined)
  repeat.finish(13)
  repeat.finish(13)
  assert.equal(h.spent.indomitable,1)
  rest14(h,calculate14(h),false)
  assert.equal(h.spent.surge,undefined)
  assert.equal(h.spent.indomitable,1)
  rest14(h,calculate14(h),true)
  assert.equal(h.spent.indomitable,undefined)
})

test('Patient Defense and Empty Body preserve timers across saves and expire without altering permanent defenses',()=>{
  const h=hero('monk',18)
  uiFor(h).click('dodge:use')
  assert.equal(testRoll(calculate14(h),'saveRoll',1).rolls.length,2)
  advance14(h,1)
  assert.equal(testRoll(calculate14(h),'saveRoll',1).rolls.length,1)
  uiFor(h).click('empty:use')
  advance14(h,3)
  breakInvisibility14(h)
  assert.deepEqual(h.spent,{ki:5})
  for(const copy of [read14(h),fromLss(toLss(h)).hero]){
    const d=calculate14(copy)
    assert.equal(copy.martial.empty,7)
    assert.equal(testRoll(d,'attack',0).rolls.length,2)
    assert.equal(damageAfter(d,7,'Огонь'),3)
    assert.equal(damageAfter(d,7,'Силовой'),7)
    assert.equal(damageAfter(d,7,'Яд'),0)
    advance14(copy,7)
    assert.equal(damageAfter(calculate14(copy),7,'Огонь'),7)
    assert.equal(calculate14(copy).conditions.has('invisible'),false)
  }
  assert.deepEqual(read14({...hero('monk',1),martial:{empty:10,dodge:1,fangs:1,frenzy:true}}).martial,{})
})

test('Flurry, Stunning Strike, Stillness, Diamond Soul and Quivering Palm enforce class levels, costs and saves',()=>{
  const h=hero('monk',17,0,{conditions:['charmed','frightened']})
  const ui=uiFor(h)
  ui.click('flurry:use')
  assert.match(ui.html,/безоружных удара|Безоружный удар/)
  assert.match(ui.html,/15 футов/)
  const d=calculate14(h)
  assert.match(strikeOptions14(h,d,d.attacks.length-1,false),/Ошеломляющий удар.*Дрожащая ладонь/)
  assert.doesNotMatch(strikeOptions14(h,d,d.attacks.findIndex(a=>a.item?.ranged),false),/Ошеломляющий удар/)
  const stun=uiFor(h)
  stun.click('stun:use')
  assert.ok(stun.html.includes('Сл '+(8+d.pb+d.mods[4])))
  uiFor(h).click('palm:use')
  assert.equal(h.spent.ki,5)
  const release=uiFor(h)
  release.click('release:use')
  release.finish(...Array(10).fill(8))
  assert.match(release.html,/<b>80<\/b>/)
  uiFor(h).click('charmed:use')
  assert.deepEqual(h.conditions,['frightened'])
  const retry=uiFor(h)
  retry.click('diamond:use',{stat:value(3),magic:check})
  assert.equal(retry.last.test.kind,'magicSave')
  retry.finish(10)
  assert.equal(h.spent.ki,6)
  rest14(h,calculate14(h),false)
  assert.equal(h.spent.ki,undefined)
})

test('Four Elements non-spell disciplines consume only selected ki and preserve regular attack types after a turn',()=>{
  const h=hero('monk',17,2,{choices:{discipline0:'Клыки огненной змеи',discipline1:'Водяной кнут',
    discipline2:'Кулак несжатого воздуха',discipline3:'Формирование текущей реки'}})
  uiFor(h).click('fangs:use')
  const d=calculate14(h)
  assert.equal(d.attacks.at(-1).type,'огонь')
  assert.match(strikeOptions14(h,d,d.attacks.length-1,true),/Огненный удар · 2к10/)
  const fire=uiFor(h)
  fire.click('fire:use:critical')
  fire.finish(9,8)
  assert.match(fire.html,/<b>17<\/b>/)
  advance14(h,1)
  assert.equal(calculate14(h).attacks.at(-1).type,'дробящий')
  uiFor(h).click('river:use')
  for(const name of ['water','air']){
    const ui=uiFor(h)
    ui.click(name+':use',{extra:value(25)})
    assert.equal(ui.requests.length,0)
    ui.click(name+':use',{extra:value(2)})
    assert.equal(ui.last.groups[0].count,5)
    ui.finish(1,2,3,4,5)
    assert.match(ui.html,/при успехе 7/)
  }
  assert.equal(h.spent.ki,11)
  const novice=uiFor(hero('monk',3,2))
  novice.click('water:use',{extra:value(0)})
  assert.equal(novice.requests.length,0)
})

test('Monk hit options preserve the original attack and critical damage, including Fangs from level 3',()=>{
  for(const [id,n,sub,cost] of [['fire',3,2,1],['fire',4,2,1],['stun',5,0,1],['palm',17,0,3]]){
    for(const crit of [0,1]){
      const h=hero('monk',n,sub,{choices:{discipline0:'Клыки огненной змеи'}})
      if(sub===2)uiFor(h).click('fangs:use')
      const ui=uiFor(h),i=ui.d.attacks.length-1,hit='|'+i+'|'+crit
      const html=strikeOptions14(h,ui.d,i,!!crit)
      assert.ok(html.includes('data-value="martial:'+id+hit+'"'))
      if(n<5)assert.doesNotMatch(html,/Ошеломляющий удар/)
      ui.click(id+hit)
      assert.ok(ui.html.includes('data-value="martial:'+id+':use'+hit+'"'))
      ui.click(id+':use'+hit)
      if(id==='fire'){
        assert.equal(ui.last.groups[0].count,1+crit)
        ui.finish(5,6)
      }
      assert.equal(h.spent.ki,cost+Number(sub===2))
      assert.match(ui.html,/data-action="damageRoll"/)
      assert.ok(ui.html.includes('data-value="'+i+'"'))
      assert.equal(ui.html.includes('data-critical'),!!crit)
      assert.doesNotMatch(ui.html,/data-value="martial:/)
    }
  }
})

test('Cancelled, repeated or stale martial rolls cannot spend ki or use a new set of dice',()=>{
  for(const stop of ['cancel','invalid','spent','choice','expired','repeat']){
    const h=hero('monk',3,2,{choices:{discipline0:'Клыки огненной змеи'}})
    uiFor(h).click('fangs:use')
    const ui=uiFor(h)
    ui.click('fire:use')
    if(stop==='spent')h.spent.ki=3
    if(stop==='choice')h.choices.discipline0='Водяной кнут'
    if(stop==='expired')advance14(h,1)
    if(stop==='repeat')ui.finish(9)
    if(stop==='invalid')ui.finish(11)
    if(!['cancel','invalid'].includes(stop))ui.last.finish(()=>assert.fail('stale roll'))
    assert.equal(h.spent.ki,stop==='spent'?3:stop==='repeat'?2:1,stop)
    assert.equal(ui.messages.length,Number(stop==='repeat'))
  }
  const fighter=uiFor(hero('fighter',9))
  fighter.click('indomitable:use',{stat:value(1)})
  fighter.finish(14)
  fighter.last.finish(()=>assert.fail('repeat d20'))
})

test('Deflect Missiles, Slow Fall and Uncanny Dodge resolve damage only when requested',()=>{
  const h=hero('monk',5)
  const ui=uiFor(h)
  ui.click('deflect:use',incoming(10))
  ui.finish(10)
  assert.equal(h.damage,0)
  assert.match(ui.html,/Метнуть снаряд/)
  ui.click('return')
  ui.finish(20)
  assert.equal(h.spent.ki,1)
  assert.match(ui.html,/2к6/)
  uiFor(h).click('fall:use',incoming(31,{type:value('Дробящий')}))
  assert.equal(h.damage,6)
  const rogue=hero('rogue',5,0,{temp:2})
  uiFor(rogue).click('uncanny:use',incoming(13,{apply:{checked:false}}))
  assert.equal(rogue.temp,2)
  uiFor(rogue).click('uncanny:use',incoming(13))
  assert.equal(rogue.temp,0)
  assert.equal(rogue.damage,4)
  for(const id of ['rogue','monk']){
    const h=hero(id,7)
    uiFor(h).click('evasion:use',incoming(17,{passed:check}))
    assert.equal(h.damage,0)
    uiFor(h).click('evasion:use',incoming(17))
    assert.equal(h.damage,8)
  }
})

test('Assassinate distinguishes surprise from advantage, Stroke of Luck has one use, Supreme Sneak grants advantage',()=>{
  const h=hero('rogue',20,1),ui=uiFor(h)
  ui.click('assassinate:use',{weapon:value(0),surprised:check})
  ui.finish(7,15)
  assert.match(ui.html,/7 \/ 15/)
  assert.match(ui.html,/data-critical/)
  assert.match(ui.html,/Скрытая атака · 20к6/)
  ui.click('deathStrike:use',{amount:value(57)})
  assert.match(ui.html,/<b>114<\/b>/)
  const luck=uiFor(h)
  luck.click('luck:use',{luck:value('stat1')})
  assert.ok(luck.html.includes('<b>'+(20+luck.d.checks[1])+'</b>'))
  assert.equal(h.spent.luck,1)
  assert.match(uiFor(h).html,/data-value="martial:luck" disabled/)
  rest14(h,calculate14(h),false)
  const hit=uiFor(h)
  hit.click('luck:use',{luck:value('hit0')})
  assert.match(hit.html,/обычное попадание/)
  assert.doesNotMatch(hit.html,/data-critical/)
  const sneak=uiFor(hero('rogue',9))
  sneak.click('sneak:use')
  sneak.finish(4,17)
  assert.match(sneak.html,/Преимущество/)
})
