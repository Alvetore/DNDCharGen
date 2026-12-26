import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14,read14,rest14} from '../dnd-14.js'
import {action14} from '../dnd-14-actions.js'
import {faceRoller} from '../dnd-dice.js'

function cleric(level,other=0){
  return {...create14(),level:level+other,path:[...Array(other).fill('paladin'),...Array(level).fill('cleric')],
    mode:'manual',scores:[14,10,12,10,17,14]}
}

function turn(h){
  let d=calculate14(h)
  const alert={},log={insertAdjacentHTML(where,row){
    assert.equal(where,'afterbegin')
    ui.results.unshift(row)
  }}
  const fields={creature:{value:''},rating:{value:''},eligible:{checked:false},bonus:{valueAsNumber:0},
    mode:{value:'normal'},total:{valueAsNumber:NaN}}
  const form={elements:fields,dataset:{},querySelector:selector=>({'[role=log]':log,'[role=alert]':alert})[selector]}
  const target={form,isConnected:true}
  const tools={
    done(message){ui.messages.push(message);d=calculate14(h)},
    show(title,html){ui.html=html},
    askDice(label,groups,finish){ui.rolls.push({label,groups,roll:(...faces)=>finish(faceRoller(groups,[faces]))})}
  }
  const ui={results:[],rolls:[],messages:[],fields,target,alert,dc:8+d.pb+d.mods[4],
    press(key,attrs=target){return action14(h,d,'channel:'+key,attrs,tools)},
    total(n,rating=''){
      fields.eligible.checked=true
      fields.rating.value=rating
      fields.total.valueAsNumber=n
      ui.press('total')
      return ui.results[0]
    },
    save(mode='normal',bonus=0,rating=''){
      fields.eligible.checked=true
      fields.rating.value=rating
      fields.mode.value=mode
      fields.bonus.valueAsNumber=bonus
      ui.press('save')
      return ui.rolls.at(-1)
    }}
  ui.press('turn')
  form.dataset.turn14=ui.html.match(/data-turn14="(\d+)"/)[1]
  return ui
}

test('The final charge covers every target and only the charge persists in a character save',()=>{
  const h=cleric(5),ui=turn(h),after=structuredClone(h)
  assert.deepEqual(h.spent,{channel:1})
  assert.equal(calculate14(h).resources.find(r=>r.key==='channel').left,0)
  assert.match(ui.html,/в пределах 30 футов и видит или слышит вас/)
  assert.match(ui.html,/невосприимчивых к изгнанию/)
  assert.match(ui.html,/1 минуту или до получения урона/)
  assert.match(ui.html,/Рывок.*Уклонение/)
  assert.match(ui.html,/data-value="channel:save"/)
  assert.match(ui.html,/data-value="channel:total"/)
  ui.fields.creature.value='Скелет <img>'
  assert.match(ui.total(ui.dc-1,'1/4'),/Скелет &lt;img&gt; · ПО 1\/4.*уничтожена/)
  assert.equal(ui.fields.creature.value,'')
  assert.equal(ui.fields.eligible.checked,false)
  ui.press('total')
  assert.equal(ui.results.length,1)
  assert.match(ui.total(ui.dc-1,'1'),/Цель 2 · ПО 1.*изгнана/)
  assert.match(ui.total(ui.dc,'0'),/Цель 3 · ПО 0.*Успех · без эффекта/)
  assert.equal(ui.results.length,3)
  assert.equal(ui.messages.length,1)
  assert.deepEqual(h,after)
  const copy=read14(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy.spent,{channel:1})
  action14(copy,calculate14(copy),'channel:save',ui.target,{askDice:()=>assert.fail('stale form')})
})

test('Only cleric levels set Destroy Undead thresholds, including fractional and zero CR',()=>{
  for(const [level,limit,above] of [[2,null,'0'],[4,null,'1/8'],[5,'1/2','1'],[7,'1/2','1'],
    [8,'1','2'],[10,'1','2'],[11,'2','3'],[13,'2','3'],[14,'3','4'],[16,'3','4'],[17,'4','5'],[20,'4','30']]){
    const h=cleric(level,20-level),ui=turn(h)
    assert.match(ui.html,/Сл 18/)
    if(limit){
      for(const cr of ['0','1/8','1/4',limit])assert.match(ui.total(17,cr),/уничтожена/,level+' vs '+cr)
      assert.match(ui.total(18,limit),/без эффекта/)
    }else assert.match(ui.total(17),/изгнана/)
    assert.match(ui.total(17,above),/изгнана/)
    assert.equal(h.spent.channel,1)
  }
})

test('Enemy Wisdom saves use one face, best or worst of two, without automatic success or failure',()=>{
  const h=cleric(2),ui=turn(h)
  const best=ui.save('advantage',1)
  assert.equal(best.groups[0].count,2)
  assert.equal(best.groups[0].sides,20)
  assert.equal(best.groups[0].bonus,1)
  best.roll(2,ui.dc-1)
  assert.match(ui.results[0],/Преимущество.*Успех/)
  const worst=ui.save('disadvantage',-1)
  worst.roll(ui.dc,20)
  assert.match(ui.results[0],/Помеха.*изгнана/)
  const normal=ui.save('normal',ui.dc-1)
  assert.equal(normal.groups[0].count,1)
  normal.roll(1)
  assert.match(ui.results[0],/Успех/)
  ui.save('normal',-10).roll(20)
  assert.match(ui.results[0],/изгнана/)
  // A known total already includes every modifier and the chosen face.
  assert.match(ui.total(ui.dc),/Успех/)
  assert.equal(ui.rolls.length,4)
  assert.equal(ui.results.length,5)
  assert.equal(h.spent.channel,1)
})

test('Target eligibility, valid CR, mode, bonuses, manual totals and faces are required',()=>{
  const h=cleric(5),ui=turn(h)
  ui.press('save')
  assert.match(ui.alert.textContent,/тип цели/)
  for(const rating of ['','1/3','31','-1','abc'])ui.total(3,rating)
  assert.match(ui.alert.textContent,/показатель опасности/)
  for(const invalid of [NaN,-1000,1.5,10000]){
    ui.total(invalid,'1/2')
    ui.save('normal',invalid,'1/2')
  }
  ui.save('invalid',1,'0')
  assert.equal(ui.rolls.length,0)
  ui.save('advantage',0,'0').roll(5,21)
  ui.save('normal',0,'0').roll(0)
  assert.equal(ui.results.length,0)
  assert.match(ui.total(-1,'1/2'),/уничтожена/)
  assert.equal(ui.alert.textContent,'')
  assert.equal(h.spent.channel,1)
})

test('Cancelled, replayed and stale rolls cannot add more results or spend Channel Divinity',()=>{
  const h=cleric(6,3),ui=turn(h)
  const cancelled=ui.save('normal',0,'0')
  assert.equal(ui.results.length,0)
  const first=ui.save('normal',0,'1')
  first.roll(1)
  ui.fields.eligible.checked=true
  first.roll(20)
  cancelled.roll(20)
  assert.equal(ui.results.length,1)
  const detached=ui.save('normal',0,'1')
  ui.target.isConnected=false
  detached.roll(1)
  ui.target.isConnected=true
  const closed=ui.save('normal',0,'1')
  ui.target.form.closest=()=>({open:false})
  closed.roll(1)
  ui.target.form.closest=()=>({open:true})
  const superseded=ui.save('normal',0,'0')
  const next=turn(h)
  superseded.roll(1)
  ui.total(1,'0')
  assert.equal(ui.results.length,1)
  assert.equal(h.spent.channel,2)
  const pending=next.save('normal',0,'0')
  rest14(h,calculate14(h),false)
  pending.roll(1)
  next.total(1,'0')
  assert.equal(next.results.length,0)
  assert.equal(h.spent.channel,undefined)
})
