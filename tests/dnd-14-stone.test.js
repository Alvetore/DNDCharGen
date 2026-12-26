import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {applySpell14} from '../dnd-14-effects.js'
import {stone14,stoneControls14} from '../dnd-14-stone-views.js'
import {sheet,castMenu14} from '../dnd-14-views.js'
import {races14} from '../dnd-14-origins.js'
import {damageAfter} from '../dnd-effects.js'
import {d20Test} from '../rules.js'
import {toLss,importFile} from '../lss.js'

const transmutation=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='transmutation')
const book=['jump','longstrider','mage-armor','feather-fall','haste']
const wizard=(n=6,extra={})=>({...create14(),name:'Тала',level:n,path:Array(n).fill('wizard'),subclasses:{wizard:transmutation},
  picks:{wizard_book:book,wizard_prepared:book,wizard_cantrips:['prestidigitation']},...extra})
const act=(h,key,fields={},d=calculate14(h))=>{
  const alert={},result={messages:[]}
  const target={form:{elements:fields,querySelector:()=>alert}}
  stone14(h,d,key,target,{
    show:(title,html)=>{result.title=title;result.html=html},
    done:message=>result.messages.push(message),
    askDice:(label,dice,resolve)=>Object.assign(result,{label,dice,resolve})
  })
  result.alert=alert.textContent
  return result
}
const craft=(h,value='vision')=>act(h,'craft',{property:{value}})
const transfer=(h,value='Мира')=>act(h,'transfer',{recipient:{value}})
const master=(h,value,checked=true,years=50)=>act(h,'consume',{power:{value},confirm:{checked},age:{valueAsNumber:years}})
const ui=(h,paper=false)=>stoneControls14(h,calculate14(h),paper)
const menu=(h,id)=>castMenu14(h,calculate14(h),'wizard',id)
const cast=(h,id,key,stone)=>cast14(h,calculate14(h),'wizard',id,key,{stone})
const effect=(h,id)=>applySpell14(h,spellById14.get(id),spellById14.get(id).level)
const rest=(h,long=false)=>rest14(h,calculate14(h),long)

test('stone crafting requires six transmuter levels, confirms eight hours and never restores spell slots',()=>{
  const mixed=wizard(6)
  mixed.path[0]='fighter'
  for(const h of [wizard(5),mixed,wizard(6,{subclasses:{wizard:0}})]){
    assert.equal(ui(h),'')
    craft(h)
    assert.equal(h.stone,undefined)
  }
  const h=wizard(6,{spent:{slot1:2}})
  effect(h,'longstrider')
  effect(h,'haste')
  const before=structuredClone(h)
  assert.match(ui(h),/Создать камень · 8 ч/)
  const menu=act(h,'create')
  assert.equal(menu.html.match(/<option /g).length,8)
  for(const value of ['constructor','__proto__','poison','bogus'])craft(h,value)
  assert.deepEqual(h,before)
  craft(h)
  assert.deepEqual(h.stone,{effect:'vision',holder:''})
  assert.equal(h.focus,null)
  assert.deepEqual(h.ongoing,[])
  assert.deepEqual(h.spent,{slot1:2})
  assert.equal(calculate14(h).dark,60)
  assert.match(act(h,'create').html,/Прежний камень потеряет силу/)
  craft(h,'acid')
  assert.equal(calculate14(h).dark,0)
  assert.deepEqual(calculate14(h).wards.resist,['Кислота'])
})

test('all five stone resistances apply only to the holder and do not stack with the same resistance',()=>{
  const h=wizard(6)
  for(const [id,type] of Object.entries({acid:'Кислота',cold:'Холод',fire:'Огонь',lightning:'Электричество',thunder:'Звук'})){
    craft(h,id)
    assert.equal(damageAfter(calculate14(h),11,type),5)
    assert.equal(damageAfter(calculate14(h),11,'Яд'),11)
    transfer(h,' Мира ')
    assert.equal(h.stone.holder,'Мира')
    assert.equal(damageAfter(calculate14(h),11,type),11)
    act(h,'return')
    assert.equal(damageAfter(calculate14(h),11,type),5)
  }
  const tiefling=wizard(6,{race:races14.findIndex(r=>r.id==='tiefling')})
  craft(tiefling,'fire')
  assert.deepEqual(calculate14(tiefling).wards.resist,['Огонь'])
  const drow=wizard(6,{race:races14.findIndex(r=>r.id==='elf'),line:2})
  craft(drow)
  assert.equal(calculate14(drow).dark,120)
})

test('the stone grants Constitution saving throws and concentration proficiency exactly once',()=>{
  for(const fighter of [false,true]){
    const h=wizard(6)
    if(fighter){h.path.unshift('fighter');h.level++}
    const base=calculate14(h)
    craft(h,'save')
    const d=calculate14(h)
    assert.equal(d.saveProfs.filter(i=>i===2).length,1)
    assert.equal(d.saves[2],base.saves[2]+(fighter?0:d.pb))
    assert.equal(d20Test(d,'concentration',2,()=>11).total,d.saves[2]+11)
    transfer(h)
    assert.equal(calculate14(h).saves[2],base.saves[2])
  }
})

test('speed is added before haste and exhaustion but is suppressed by carrying capacity or manual encumbrance',()=>{
  const h=wizard()
  craft(h,'speed')
  assert.equal(calculate14(h).speed,40)
  effect(h,'haste')
  effect(h,'longstrider')
  assert.equal(calculate14(h).speed,100)
  h.exhaustion=2
  assert.equal(calculate14(h).speed,50)
  act(h,'load')
  assert.equal(calculate14(h).speed,40)
  assert.equal(calculate14(read14(h)).speed,40)
  act(h,'load')
  assert.equal(calculate14(h).speed,50)
  h.bag={barrel:4}
  assert.match(ui(h),/Превышена грузоподъёмность/)
  assert.equal(calculate14(h).speed,40)
  h.bag={}
  h.conditions=['restrained']
  assert.equal(calculate14(h).speed,0)
})

test('a spell cast may change one property only on a successful leveled transmutation while carrying the stone',()=>{
  const h=wizard()
  assert.doesNotMatch(menu(h,'jump'),/name="stoneChoice14"/)
  craft(h)
  assert.match(menu(h,'jump'),/name="stoneChoice14"/)
  assert.doesNotMatch(menu(h,'prestidigitation'),/name="stoneChoice14"/)
  assert.doesNotMatch(menu(h,'mage-armor'),/name="stoneChoice14"/)
  for(const args of [['jump','slot9','save'],['jump','slot1','__proto__'],['jump','slot1','vision'],
    ['prestidigitation','free','save'],['mage-armor','slot1','save']])assert.equal(cast(h,...args),false)
  assert.equal(h.stone.effect,'vision')
  assert.deepEqual(h.spent,{})
  assert.ok(cast(h,'jump','slot1'))
  assert.equal(h.stone.effect,'vision')
  assert.ok(cast(h,'longstrider','slot1','speed'))
  assert.equal(h.stone.effect,'speed')
  assert.equal(calculate14(h).speed,50)
  const stale=calculate14(h)
  transfer(h)
  assert.doesNotMatch(menu(h,'jump'),/name="stoneChoice14"/)
  assert.equal(cast14(h,stale,'wizard','jump','slot1',{stone:'save'}),false)
  assert.equal(cast(h,'jump','slot1','save'),false)
  assert.equal(h.spent.slot1,2)
  act(h,'return')
  assert.equal(h.stone.effect,'speed')
  assert.ok(cast(h,'jump','slot1','save'))
  assert.equal(h.stone.effect,'save')
  const shape=wizard(10)
  craft(shape)
  assert.ok(cast(shape,'polymorph','shapechange','thunder'))
  assert.equal(shape.stone.effect,'thunder')
  assert.deepEqual(shape.spent,{shapechange:1})
})

test('native and LSS imports keep the single holder, escape names, validate state and permit replacement while lent',()=>{
  const h=wizard(14)
  craft(h,'fire')
  for(const value of [' ','Тала','X'.repeat(61)])assert.ok(transfer(h,value).alert)
  const holder='<Мира & Дэн>'
  transfer(h,holder)
  assert.match(ui(h),/&lt;Мира &amp; Дэн&gt;/)
  assert.doesNotMatch(ui(h,true),/<button|<Мира/)
  assert.deepEqual(read14(JSON.parse(JSON.stringify(h))).stone,h.stone)
  assert.deepEqual(importFile(JSON.stringify(toLss(h))).hero.stone,h.stone)
  for(const stone of [null,{},'vision',{effect:'__proto__',holder:''},{effect:'vision',holder:[]},{effect:'vision',holder:' '}]){
    assert.equal(read14({...h,stone}).stone,undefined)
  }
  assert.equal(read14({...h,subclasses:{wizard:0}}).stone,undefined)
  assert.doesNotMatch(ui(h),/Мастер преобразования/)
  master(h,'self')
  assert.equal(h.stone.holder,holder)
  craft(h,'cold')
  assert.deepEqual(h.stone,{effect:'cold',holder:''})
  assert.deepEqual(calculate14(h).wards.resist,['Холод'])
})

test('Master Transmuter requires confirmation and touch, destroys the stone and locks creation until a long rest',()=>{
  const low=wizard(13)
  craft(low)
  master(low,'self')
  assert.equal(low.stone.effect,'vision')
  const h=wizard(14,{damage:23,temp:9,conditions:['poisoned','frightened']})
  craft(h,'fire')
  assert.match(sheet(h,calculate14(h)),/data-value="master"/)
  assert.match(act(h,'master').html,/Подтверждаю уничтожение/)
  for(const id of ['self','ally','transform','raise','youth'])assert.ok(master(h,id,false).alert)
  assert.ok(master(h,'unknown').alert)
  assert.equal(h.damage,23)
  assert.equal(h.stone.effect,'fire')
  master(h,'self')
  assert.equal(h.damage,0)
  assert.equal(h.temp,9)
  assert.deepEqual(h.conditions,['frightened'])
  assert.deepEqual(h.stone,{destroyed:true})
  assert.equal(damageAfter(calculate14(h),9,'Огонь'),9)
  const saved=read14(h)
  rest(saved)
  craft(saved)
  assert.deepEqual(saved.stone,{destroyed:true})
  assert.doesNotMatch(ui(saved),/<button/)
  rest(saved,true)
  assert.equal(saved.stone,undefined)
  craft(saved,'save')
  assert.equal(saved.stone.effect,'save')
  rest(saved,true)
  assert.equal(saved.stone.effect,'save')
})

test('youth roll cancellation, invalid dice and a stale choice do not destroy the stone or edit chronological age',()=>{
  const h=wizard(14,{age:'70'})
  craft(h)
  assert.ok(master(h,'youth',true,8).alert)
  const stale=master(h,'youth')
  assert.deepEqual(stale.dice,[{count:3,sides:10}])
  assert.equal(h.stone.effect,'vision')
  transfer(h)
  stale.resolve(()=>7)
  assert.equal(h.stone.holder,'Мира')
  act(h,'return')
  const action=master(h,'youth',true,29)
  action.resolve(()=>0)
  assert.equal(h.stone.effect,'vision')
  action.resolve(()=>9)
  action.resolve(()=>8)
  assert.equal(h.stone.destroyed,true)
  assert.equal(action.messages.length,1)
  assert.match(action.html,/Видимый возраст<\/strong> 13/)
  assert.equal(h.age,'70')
})

test('masterwork takes ten minutes and panacea or revival for another creature never heals the wizard',()=>{
  for(const power of ['transform','ally','raise']){
    const h=wizard(14,{damage:9,conditions:['poisoned']})
    craft(h)
    effect(h,'longstrider')
    const result=master(h,power)
    assert.equal(h.stone.destroyed,true)
    assert.equal(h.damage,9)
    assert.deepEqual(h.conditions,['poisoned'])
    assert.equal(h.ongoing[0].left,power==='transform'?500:600)
    assert.deepEqual(h.spent,{})
    if(power==='raise')assert.match(result.html,/алмаз.*500 зм/)
  }
})
