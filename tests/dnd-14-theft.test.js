import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {action14,actions14} from '../dnd-14-actions.js'
import {advance14} from '../dnd-14-effects.js'
import {spells14} from '../dnd-14-spells.js'
import {cast14,methods14} from '../dnd-14-magic.js'
import {theftLimit14,theftResult14} from '../dnd-14-theft.js'
import {sheet,castMenu14} from '../dnd-14-views.js'
import {toLss,fromLss} from '../lss.js'

function trickster(n=17,extra={},other=[]){
  const path=[...Array(n).fill('rogue'),...other]
  return read14({...create14(),name:'Тест',level:path.length,path,subclasses:{rogue:2},...extra})
}
const source=d=>d.magic.sources.find(s=>s.id==='rogue')
const known=d=>d.magic.groups.find(g=>g.key==='rogue_known')
const find=(d,id)=>source(d).spells.find(r=>r.spell.id===id)
function dialog(h){
  const d=calculate14(h)
  const ui={d,messages:[],alert:{},html:actions14(h,d),
    use(id,level='base',save='failed',attrs={}){
      const elements={theftSpell:{value:id},theftLevel:{value:String(level)},theftSave:{value:save}}
      const target={form:{elements,querySelector:()=>ui.alert},...attrs}
      action14(h,d,'martial:spellThief'+(id===undefined?'':':use'),target,{
        done:msg=>ui.messages.push(msg),show:(title,html)=>{ui.html=html}
      })
    }
  }
  return ui
}

test('only an Arcane Trickster with 17 rogue levels can use the reaction and declare the opposing save',()=>{
  for(const h of [trickster(16,{},['wizard']),trickster(17,{subclasses:{rogue:0}}),trickster(17,{subclasses:{rogue:1}})]){
    const ui=dialog(h)
    assert.doesNotMatch(ui.html,/martial:spellThief/)
    ui.use('magic-missile')
    assert.deepEqual(h.spent,{})
  }
  const h=trickster(),ui=dialog(h)
  ui.use()
  assert.ok(ui.html.includes('Сл '+source(ui.d).dc))
  assert.match(ui.html,/Реакция.*заклинательной характеристикой/)
  assert.match(ui.html,/name="theftSpell".*name="theftLevel".*name="theftSave"/)
  for(const s of spells14)assert.ok(ui.html.includes('value="'+s.id+'"'),s.name)
  assert.deepEqual(h.spent,{})
  assert.equal(h.theft,null)
  ui.use('fireball','base','passed')
  assert.match(ui.html,/Спасбросок успешен/)
  assert.equal(h.theft,null)
  assert.equal(h.spent.spellThief,1)
  assert.match(dialog(h).html,/martial:spellThief" disabled/)
  ui.use('cure-wounds')
  assert.equal(h.theft,null)
  assert.equal(ui.messages.length,1)
})

test('a failed opposing save negates even a cantrip or an over-level spell, without teaching it',()=>{
  for(const [id,level] of [['fire-bolt','base'],['fireball',4],['death-ward','base'],['wish',9]]){
    const h=trickster(),ui=dialog(h)
    ui.use(id,level)
    assert.match(ui.html,/Эффект на вас отменён/)
    assert.match(ui.html,/нельзя похитить|не похищено/)
    assert.equal(h.theft,null)
    assert.equal(h.spent.spellThief,1)
    assert.equal(find(calculate14(h),id),undefined)
  }
})

test('all PHB spells are evaluated at the incoming casting level, including multiclass slot progression',()=>{
  for(const [n,other,max] of [[17,[],3],[18,[],3],[19,[],4],[20,[],4],[17,['wizard','wizard'],4]]){
    const h=trickster(n,{},other),d=calculate14(h)
    assert.equal(theftLimit14(d),max)
    for(const s of spells14){
      const levels=s.level?Array.from({length:10-s.level},(_,i)=>s.level+i):[0]
      for(const level of levels){
        const result=theftResult14(d,s.id,String(level),'failed')
        assert.ok(result.cancelled)
        assert.equal(!!result.theft,level>=1&&level<=max,s.id+' · '+level)
      }
    }
  }
})

test('a borrowed cleric spell uses Intelligence, ordinary slots and no known-spell pick, even on a full list',()=>{
  const h=trickster(17,{mode:'manual',scores:[10,16,10,18,8,12]})
  const first=known(calculate14(h))
  h.picks.rogue_known=first.pool.filter(s=>['Иллюзия','Очарование'].includes(s.school)).slice(0,first.max).map(s=>s.id)
  const before=structuredClone(h.picks)
  const ui=dialog(h)
  assert.equal(known(ui.d).selected.length,first.max)
  ui.use('cure-wounds',3)
  assert.deepEqual(h.theft,{id:'cure-wounds',level:3,left:4800})
  assert.match(ui.html,/8 часов.*Интеллект/)
  const d=calculate14(h),row=find(d,'cure-wounds')
  assert.equal(source(d).stat,3)
  assert.equal(source(d).dc,8+d.pb+d.mods[3])
  assert.equal(row.stolen,true)
  assert.equal(known(d).max,first.max)
  assert.equal(known(d).selected.length,first.max)
  assert.deepEqual(h.picks,before)
  assert.deepEqual(methods14(d,row).map(m=>m.key),['slot1','slot2','slot3'])
  assert.match(castMenu14(h,d,'rogue','cure-wounds'),/slot1/)
  for(const key of ['ritual','free','slot4'])assert.equal(cast14(h,d,'rogue','cure-wounds',key),false)
  assert.ok(cast14(h,d,'rogue','cure-wounds','slot1'))
  assert.ok(cast14(h,calculate14(h),'rogue','cure-wounds','slot2'))
  assert.deepEqual(h.spent,{spellThief:1,slot1:1,slot2:1})
  assert.deepEqual(h.picks,before)
})

test('knowing a spell already does not duplicate or temporarily replace it, and exhausted slots grant no free cast',()=>{
  const h=trickster(17,{picks:{rogue_known:['hold-person']}})
  dialog(h).use('hold-person')
  assert.ok(h.theft)
  for(const left of [4800,0]){
    if(!left)advance14(h,4800)
    const d=calculate14(h)
    assert.equal(source(d).spells.filter(r=>r.spell.id==='hold-person').length,1)
    assert.ok(!find(d,'hold-person').stolen)
    assert.equal(known(d).selected.length,1)
  }
  const empty=trickster(17,{spent:{slot3:3}})
  dialog(empty).use('mass-healing-word')
  const d=calculate14(empty)
  assert.equal(empty.theft.id,'mass-healing-word')
  assert.deepEqual(methods14(d,find(d,'mass-healing-word')),[])
  assert.equal(cast14(empty,d,'rogue','mass-healing-word','slot3'),false)
})

test('the eight-hour timer survives native and embedded LSS saves without teaching the spell in public cards',()=>{
  const h=trickster()
  dialog(h).use('magic-missile')
  const html=sheet(h,calculate14(h))
  assert.match(html,/Похититель заклинаний · временное знание · 8 ч/)
  assert.match(html,/data-action="time14".*data-value="600"/)
  assert.doesNotMatch(html,/data-action="endEffect14"/)
  assert.doesNotMatch(sheet(h,calculate14(h),true),/data-action="time14"/)
  assert.deepEqual(h.ongoing,[])
  advance14(h,123)
  const lss=toLss(h)
  for(const copy of [read14(JSON.parse(JSON.stringify(h))),fromLss(lss).hero]){
    assert.deepEqual(copy.theft,{id:'magic-missile',level:1,left:4677})
    assert.ok(find(calculate14(copy),'magic-missile')?.stolen)
    rest14(copy,calculate14(copy),false)
    assert.equal(copy.theft.left,4077)
    assert.equal(copy.spent.spellThief,1)
    advance14(copy,4076)
    const stale=calculate14(copy)
    assert.equal(copy.theft.left,1)
    advance14(copy,1)
    assert.equal(copy.theft,null)
    assert.equal(cast14(copy,stale,'rogue','magic-missile','slot1'),false)
    assert.equal(find(calculate14(copy),'magic-missile'),undefined)
    assert.equal(copy.spent.spellThief,1)
  }
  delete lss.forge14
  const external=fromLss(lss).hero
  assert.equal(external.theft,null)
  assert.equal(find(calculate14(external),'magic-missile'),undefined)
  rest14(h,calculate14(h),true)
  assert.equal(h.theft,null)
  assert.equal(h.spent.spellThief,undefined)
})

test('the reaction only negates the incoming spell, and expiration does not end a later cast of the same spell',()=>{
  const h=trickster(17,{focus:{id:'hold-person',checks:[],left:9,self:false,level:2}})
  const before=structuredClone(h.focus)
  dialog(h).use('hold-person')
  assert.deepEqual(h.focus,before)
  advance14(h,4799)
  assert.ok(cast14(h,calculate14(h),'rogue','hold-person','slot2',{self:false}))
  advance14(h,1)
  assert.equal(h.theft,null)
  assert.equal(h.focus.id,'hold-person')
  assert.equal(h.focus.left,9)
})

test('malformed, detached, incapacitated or obsolete requests and imports cannot grant an invalid spell',()=>{
  const h=trickster(),ui=dialog(h)
  for(const [id,level,outcome] of [['none',1],['fire-bolt',1],['fireball',2],['fireball','3.5'],['fireball',10],['hold-person',2,'']]){
    ui.alert.textContent=''
    ui.use(id,level,outcome)
    assert.ok(ui.alert.textContent)
  }
  ui.use('fireball',3,'failed',{isConnected:false})
  h.conditions.push('stunned')
  ui.use('fireball')
  h.conditions=[]
  h.subclasses.rogue=1
  ui.use('fireball')
  h.subclasses.rogue=2
  h.path[0]='fighter'
  ui.use('fireball')
  h.path[0]='rogue'
  assert.equal(h.theft,null)
  assert.deepEqual(h.spent,{})
  const valid={id:'fireball',level:3,left:4800}
  const raw={...h,spent:{spellThief:1},theft:valid}
  for(const part of [{left:0},{left:4801},{left:1.5},{level:4},{level:1},{id:'invalid'},{id:'fire-bolt',level:0}])
    assert.equal(read14({...raw,theft:{...valid,...part}}).theft,null)
  assert.equal(read14({...raw,spent:{}}).theft,null)
  assert.equal(read14({...raw,subclasses:{rogue:0}}).theft,null)
  const loaded=read14(raw)
  loaded.subclasses.rogue=1
  calculate14(loaded)
  assert.equal(loaded.theft,null)
})
