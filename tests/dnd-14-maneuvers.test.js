import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {maneuvers14} from '../dnd-14-career.js'
import {action14,actions14} from '../dnd-14-actions.js'
import {maneuverSheet14,relentless14} from '../dnd-14-maneuvers.js'
import {strike14,strikeOptions14,maneuver14,criticalDice14} from '../dnd-14-strike.js'
import {fromLss,toLss} from '../lss.js'

function fighter(names,n=3,other=[],extra={}){
  const choices=Object.fromEntries(names.map((name,i)=>['maneuver'+i,name]))
  const path=[...Array(n).fill('fighter'),...other]
  return read14({...create14(),name:'Тест',level:path.length,path,choices,subclasses:{fighter:1},shield:'off',
    bag:{rapier:1,longbow:1,dagger:1,net:1,shield:1},...extra})
}
const adept={'feat.martial-adept.0':'Сплочение','feat.martial-adept.1':'Парирование'}
const feat={4:{feat:'martial-adept'}}

function key(html,prefix){
  const found=[...html.matchAll(/data-value="([^"]+)"/g)].map(m=>m[1]).find(k=>k.startsWith(prefix+'|'))
  assert.ok(found,'Missing '+prefix+' in '+html.slice(0,320))
  return found
}
function controls(h){
  const d=calculate14(h)
  const ui={d,html:actions14(h,d),messages:[],prompts:[],damage:[],
    index:id=>d.attacks.findIndex(a=>a.item?.id===id&&!a.thrown),
    attack:(item='rapier',critical=false,total=14)=>strikeOptions14(h,d,ui.index(item),critical,total),
    press(value,fields={},target={}){
      const tools={
        askDice(label,groups,finish){ui.prompts.push({label,groups,finish})},
        askTest(label,test,finish,stats){ui.prompts.push({label,test,finish,stats})},
        done(value){ui.messages.push(value)},
        show(label,html){ui.html=html},
        damage(...args){ui.damage.push(args)}
      }
      const form={elements:{pool:{value:'superiority'},...fields},querySelector:()=>ui.error}
      const action=/^(smite|sneak|spend|weapon|marked)\|/.test(value)?strike14:maneuver14
      return action(h,d,value,{form,...target},tools)
    },
    open(name,html=ui.html){ui.press(key(html,'open|'+maneuvers14.indexOf(name)))},
    use(verb='roll',fields={}){ui.press(key(ui.html,verb),fields)},
    finish(...faces){ui.last.finish(()=>faces.shift())},
    get last(){return ui.prompts.at(-1)},error:{}
  }
  return ui
}

test('all sixteen PHB maneuvers have sheet controls and a printable rule, and use one die',()=>{
  assert.equal(maneuvers14.length,23)
  for(const name of maneuvers14.slice(0,16)){
    const h=fighter([name]),ui=controls(h)
    assert.match(ui.html,/data-action="maneuver14"/)
    assert.ok(ui.html.includes(name))
    const paper=maneuverSheet14(h,ui.d,true)
    assert.ok(paper.includes(name))
    assert.doesNotMatch(paper,/data-action/)
    assert.match(paper,/Силы .*Ловкости/)
    ui.open(name)
    assert.match(ui.html,/name="pool"/)
    ui.use(ui.html.includes('data-value="hit|')?'hit':'roll')
    assert.deepEqual(h.spent,{})
    assert.equal(ui.last.groups[0].sides,8,name)
    ui.finish(5)
    assert.deepEqual(h.spent,{superiority:1},name)
    assert.equal(ui.messages.length,1)
  }
  assert.equal(maneuverSheet14(create14(),calculate14(create14())),'')
  const novice=controls(fighter(['Выпад'],2))
  assert.doesNotMatch(novice.html,/maneuver14/)
})

test('maneuver saves use the higher current physical modifier and total proficiency, including multiclass',()=>{
  for(const physical of [[16,10],[9,17]])for(const [name,save] of [
    ['Обезоруживающая атака','Силы'],['Опрокидывающая атака','Силы'],['Толкающая атака','Силы'],
    ['Провоцирующая атака','Мудрости'],['Угрожающая атака','Мудрости']
  ]){
    const h=fighter([name],3,['rogue','rogue'],{mode:'manual',scores:[...physical,12,10,10,10]})
    const ui=controls(h),dc=8+3+Math.max(ui.d.mods[0],ui.d.mods[1])
    ui.open(name,ui.attack('longbow',true))
    assert.ok(ui.html.includes('Спасбросок '+save+' · Сл '+dc))
    ui.use()
    assert.equal(ui.last.groups[0].count,2)
    ui.finish(4,7)
    assert.ok(ui.html.includes('Спасбросок '+save+' · Сл '+dc))
    assert.match(ui.html,/<b>11<\/b>/)
    assert.doesNotMatch(ui.html,/data-action="maneuver14"/)
    ui.use('weapon')
    assert.deepEqual(ui.damage,[[ui.index('longbow'),true,11]])
  }
})

test('Martial Adept and Battle Master share known maneuvers and pay with independent dice',()=>{
  for(const [level,size] of [[4,8],[9,8],[10,10],[17,10],[18,12]]){
    const h=fighter([],level,[],{advances:feat,choices:{...adept,maneuver0:'Толкающая атака'}})
    const ui=controls(h)
    ui.open('Толкающая атака')
    assert.match(ui.html,/value="adept"/)
    ui.use('roll',{pool:{value:'adept'}})
    assert.equal(ui.last.groups[0].sides,6)
    ui.finish(5)
    const second=controls(h)
    second.open('Сплочение')
    assert.doesNotMatch(second.html,/value="adept"/)
    second.use()
    assert.equal(second.last.groups[0].sides,size)
    second.finish(size)
    assert.equal(h.temp,0)
    assert.ok(second.html.includes('<b>'+(size+second.d.mods[5])+'</b>'))
    assert.deepEqual(h.spent,{adept:1,superiority:1})
    const copy=fromLss(toLss(h)).hero
    assert.deepEqual(copy.spent,h.spent)
    rest14(copy,calculate14(copy),false)
    assert.deepEqual(copy.spent,{})
  }
  const h=fighter([],4,[],{advances:feat,choices:adept,subclasses:{fighter:0}})
  const ui=controls(h)
  ui.open('Парирование')
  assert.doesNotMatch(ui.html,/value="superiority"/)
  ui.use('roll',{pool:{value:'adept'}})
  ui.finish(2)
  assert.deepEqual(h.spent,{adept:1})
  assert.match(controls(h).html,/data-action="maneuver14"[^>]+disabled/)
})

test('Precision adds to the attack, Sweeping hits a second target and neither adds to primary damage',()=>{
  const h=fighter(['Точная атака','Размашистая атака','Атака с манёвром'])
  const ui=controls(h)
  assert.doesNotMatch(ui.attack('longbow'),/Размашистая атака/)
  assert.doesNotMatch(ui.attack('rapier',true),/Точная атака/)
  assert.match(ui.attack('net'),/Точная атака/)
  assert.doesNotMatch(ui.attack('net'),/Атака с манёвром|Размашистая атака/)
  assert.doesNotMatch(strikeOptions14(h,ui.d,'spell',false),/maneuver14/)
  ui.open('Точная атака',ui.attack('longbow',false,12))
  ui.use()
  ui.finish(6)
  assert.match(ui.html,/<b>18<\/b>/)
  ui.use('weapon')
  assert.deepEqual(ui.damage,[[ui.index('longbow'),false,0]])
  const sweep=controls(h)
  sweep.open('Размашистая атака',sweep.attack('rapier',true))
  sweep.use()
  assert.equal(sweep.last.groups[0].count,1)
  sweep.finish(6)
  assert.match(sweep.html,/Урон второй цели/)
  sweep.use('weapon')
  assert.deepEqual(sweep.damage,[[sweep.index('rapier'),true,0]])
})

test('pre-attack maneuvers charge on the attack including misses, and allow exactly one damage die on a hit',()=>{
  for(const name of ['Выпад','Ответный удар','Атака с финтом']){
    const h=fighter([name]),ui=controls(h)
    ui.open(name)
    ui.use('attack',{weapon:{value:String(ui.index('rapier'))}})
    assert.deepEqual(h.spent,{})
    assert.equal(ui.last.test.kind,'attack')
    assert.equal(ui.last.stats.bonuses.some(b=>b.mode==='adv'),name==='Атака с финтом')
    ui.finish(1,1)
    assert.deepEqual(h.spent,{superiority:1})
    assert.match(ui.html,/промах/)
    assert.doesNotMatch(ui.html,/data-value="damage\|/)
    const next=controls(h)
    next.open(name)
    next.use('attack',{weapon:{value:String(next.index('rapier'))}})
    next.finish(20,20)
    assert.deepEqual(h.spent,{superiority:2})
    next.use('damage')
    assert.equal(next.last.groups[0].count,2)
    next.finish(8,7)
    assert.deepEqual(h.spent,{superiority:2})
    assert.doesNotMatch(next.html,/data-action="maneuver14"/)
    next.use('weapon')
    assert.deepEqual(next.damage,[[next.index('rapier'),true,15]])
  }
  const ally=fighter(['Удар командующего']),ui=controls(ally)
  ui.open('Удар командующего')
  ui.use('miss')
  assert.deepEqual(ally.spent,{superiority:1})
  assert.equal(ui.prompts.length,0)
  const crit=controls(ally)
  crit.open('Удар командующего')
  crit.use('crit')
  crit.finish(2,7)
  assert.match(crit.html,/<b>9<\/b>/)
  assert.match(crit.html,/урон союзника/)
})

test('Parry checks the amount and applies remaining damage only by request, Evasive Footwork keeps AC temporary',()=>{
  const h=fighter(['Парирование','Манёвр уклонения'],4,[],{temp:2}),ui=controls(h)
  const fields={incoming:{value:'12',valueAsNumber:12},apply:{checked:true},damageType:{value:'Рубящий'}}
  ui.open('Парирование')
  ui.use('roll',{apply:fields.apply})
  assert.ok(ui.error.textContent)
  assert.equal(ui.prompts.length,0)
  ui.d.wards.resist.push('Рубящий')
  ui.use('roll',fields)
  ui.finish(2)
  assert.equal(h.damage,Math.floor((12-2-ui.d.mods[1])/2)-2)
  assert.equal(h.temp,0)
  const prior=h.damage,again=controls(h)
  again.open('Парирование')
  again.use('roll',{...fields,apply:{checked:false}})
  again.finish(4)
  assert.equal(h.damage,prior)
  const dodge=controls(h)
  dodge.open('Манёвр уклонения')
  dodge.use()
  dodge.finish(7)
  assert.ok(dodge.html.includes('<b>'+(dodge.d.ac+7)+'</b>'))
  assert.equal(calculate14(h).ac,dodge.d.ac)
})

test('one critical hit can combine sneak, smite, maneuver and mark without duplicating any feature',()=>{
  for(const first of [true,false]){
    const h=fighter(['Угрожающая атака'],3,['paladin','paladin','rogue'],{focus:{id:'hex',checks:[]}})
    const ui=controls(h)
    ui.html=ui.attack('rapier',true)
    function maneuver(){
      ui.open('Угрожающая атака')
      ui.use()
      ui.finish(2,3)
    }
    if(first)maneuver()
    ui.use('sneak')
    ui.finish(4,4)
    ui.use('smite')
    ui.use('spend',{slot:{value:'slot1'},special:{checked:false}})
    ui.finish(3,3,3,3)
    if(!first)maneuver()
    assert.doesNotMatch(ui.html,/data-value="(smite|sneak|open)\|/)
    ui.use('marked')
    assert.deepEqual(ui.damage,[[ui.index('rapier'),true,25,['Сглаз · некротический урон',6,1]]])
    assert.deepEqual(h.spent,{superiority:1,slot1:1})
  }
})

test('cancelled, stale, malformed, unlearned and duplicate maneuver attempts cannot consume dice',()=>{
  const h=fighter(['Атака с манёвром']),ui=controls(h)
  ui.press('open|15|manual|0|0|0|')
  assert.equal(ui.html,actions14(h,ui.d))
  ui.open('Атака с манёвром')
  for(const value of ['surge','__proto__','adept'])ui.use('roll',{pool:{value}})
  assert.equal(ui.prompts.length,0)
  ui.use()
  ui.finish(9)
  h.conditions.push('stunned')
  ui.finish(5)
  assert.deepEqual(h.spent,{})
  h.conditions=[]
  h.subclasses.fighter=0
  ui.finish(5)
  assert.deepEqual(h.spent,{})
  h.subclasses.fighter=1
  h.spent.superiority=1
  ui.finish(6)
  assert.equal(ui.messages.length,0)
  const accepted=controls(h)
  accepted.open('Атака с манёвром')
  accepted.use()
  accepted.finish(5)
  accepted.finish(5)
  assert.equal(accepted.messages.length,1)
  assert.deepEqual(h.spent,{superiority:2})
})

test('Relentless requires fighter level 15 and both pools empty, and restores exactly one die',()=>{
  for(const n of [14,15]){
    const h=fighter([],n,[],{advances:feat,choices:adept})
    h.spent.superiority=calculate14(h).resources.find(r=>r.key==='superiority').max
    assert.equal(relentless14(h,calculate14(h)),false)
    h.spent.adept=1
    const d=calculate14(h)
    assert.equal(relentless14(h,d),n===15)
    assert.equal(relentless14(h,d),false)
    assert.equal(calculate14(h).resources.find(r=>r.key==='superiority').left,n===15?1:0)
  }
})

test('Parry reduces raw damage before an arcane ward, resistance, temporary HP and concentration',()=>{
  const h=fighter(['Парирование'],3,['wizard','wizard'],{temp:1,subclasses:{fighter:1,wizard:1},focus:{id:'bless',checks:[]}})
  h.spent.ward=calculate14(h).ward.max-3
  const ui=controls(h)
  ui.d.wards.resist.push('Колющий')
  const value=14+ui.d.mods[1]
  ui.open('Парирование')
  ui.use('roll',{incoming:{value:String(value),valueAsNumber:value},apply:{checked:true},damageType:{value:'Колющий'}})
  ui.finish(2)
  assert.equal(h.spent.ward,ui.d.ward.max)
  assert.equal(h.damage,3)
  assert.equal(h.temp,0)
  assert.deepEqual(h.focus.checks,[10])
  assert.match(ui.html,/барьер поглотил 3.*временных 4/)
})

test('Wild Shape uses beast HP for self healing and natural melee attacks for maneuvers, smite and criticals',()=>{
  const druid=fighter([],0,['druid'])
  assert.equal(calculate14(druid).resources.some(r=>r.key==='wildShape'),false)
  const path=['druid','druid','paladin','paladin',...Array(9).fill('barbarian')]
  const h=fighter(['Размашистая атака'],3,path,{shape:{id:'wolf',hp:3,left:100}})
  const d=calculate14(h)
  assert.equal(d.shape.id,'wolf')
  assert.ok(d.attacks[0].natural)
  assert.match(strikeOptions14(h,d,0,true),/Божественная кара.*Размашистая атака/)
  assert.deepEqual(criticalDice14(d,d.attacks[0],4),[['Жестокий критический удар',4,1,1]])
  d.attacks[0].ranged=true
  assert.doesNotMatch(strikeOptions14(h,d,0,true),/Божественная кара|Размашистая атака/)
  assert.deepEqual(criticalDice14(d,d.attacks[0],4),[])
  action14(h,d,'wind',{},{
    askDice(label,groups,finish){finish(()=>10)},done(){}
  })
  assert.equal(h.shape.hp,d.shape.hp)
  assert.equal(h.damage,0)
  assert.equal(h.spent.wind,1)
  h.damage=4
  h.shape.hp-=2
  action14(h,calculate14(h),'layOnHands:self',{form:{elements:{amount:{valueAsNumber:2}}}},{done(){}})
  assert.equal(h.shape.hp,d.shape.hp)
  assert.equal(h.damage,4)
  assert.equal(h.spent.layOnHands,2)
})
