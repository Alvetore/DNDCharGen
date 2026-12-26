import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {sheet,castMenu14} from '../dnd-14-views.js'
import {importFile,toLss} from '../lss.js'
import {rollContext14} from '../dnd-14-feat-actions.js'
import {d20Test} from '../rules.js'
import {advance14} from '../dnd-14-effects.js'
import {elementalTypes14,affinityTypes14} from '../dnd-14-spells.js'
import {cast14,spellById14,rollsFor14} from '../dnd-14-magic.js'
import {applyMeta14,empowerMenu14,resetMeta14} from '../dnd-14-metamagic.js'

function hero(level=8,wild=false,element='Огонь'){
  return {...create14(),level,path:Array(level).fill('sorcerer'),subclasses:{sorcerer:Number(wild)},
    advances:{4:{feat:'elemental-adept'},8:{feat:'elemental-adept'}},
    choices:{'feat.elemental-adept.0':element,'feat.elemental-adept.1':'Звук',
      dragon:'Красный · огонь',meta0:'Усиленное заклинание'},
    picks:{sorcerer_known:['fireball','scorching-ray','chromatic-orb','shatter','ice-storm',
      'false-life','prismatic-spray','magic-missile']}}
}
const cast=(h,id,key)=>assert.ok(cast14(h,calculate14(h),'sorcerer',id,key),id)

// Model only the existing roll dialog, including cancellation and stale
// callbacks. Damage outside the spell dice (e.g. Hex) arrives in the total.
function damage(h,id,values,index=0,other=0,level=spellById14.get(id).level,source='sorcerer'){
  const d=calculate14(h),nodes=[]
  const total={textContent:String(values.reduce((a,b)=>a+b,other))},faces={textContent:values.join(' + ')}
  const actions={insertAdjacentHTML(where,html){
    assert.equal(where,'beforebegin')
    const inputs=[...html.matchAll(/<input[^>]*>/g)].map(([tag])=>({checked:tag.includes('checked')}))
    const row={insertAdjacentHTML:()=>inputs.push({checked:false})},button={},select={}
    const node={html,inputs,button,select,isConnected:true,
      querySelector:s=>({button,select,input:inputs[0],'.row':row})[s],
      querySelectorAll:()=>inputs,remove(){this.isConnected=false}}
    nodes.push(node)
    this.previousElementSibling=node
  }}
  const modal={querySelector:s=>({'.diceResult b':total,'.rolledFaces14':faces,'.rollActions':actions})[s]}
  let submit
  const api={modal,done(){},askDice(title,[group],callback){
    submit=(...rolls)=>{
      assert.equal(rolls.length,group.count)
      callback(sides=>{assert.equal(sides,group.sides);return rolls.shift()})
    }
  }}
  empowerMenu14(h,d,{id:source},spellById14.get(id),level,index,values,Number(total.textContent),api)
  const find=text=>nodes.find(n=>n.isConnected&&(n.textContent||n.html).includes(text))
  return {nodes,find,faces,get amount(){return Number(total.textContent)},
    get bombard(){return find('Бомбардировка')},
    submit:(...rolls)=>submit(...rolls),
    element(value){
      const {select}=find('Тип урона')
      select.value=value
      select.onchange()
    },
    adept(checked){
      const [input]=find('Стихийный адепт').inputs
      input.checked=checked
      input.onchange()
    },
    empower(...indices){
      const field=find('Усиленное заклинание')
      field.inputs.forEach((v,i)=>v.checked=indices.includes(i))
      field.onchange()
      assert.equal(field.button.disabled,false)
      field.button.onclick()
    }}
}

test('2014 elemental types distinguish sound, poison, mixed damage, colour and upcast rows',()=>{
  for(const id of ['thunderwave','thunderous-smite','shatter','destructive-wave','storm-of-vengeance']){
    assert.deepEqual(elementalTypes14(id,0),['звук'])
    assert.deepEqual(affinityTypes14(id,0),[])
  }
  for(const id of ['glyph-of-warding','elemental-weapon']){
    assert.deepEqual(elementalTypes14(id,0),['огонь','холод','кислота','электричество','звук'])
    assert.deepEqual(elementalTypes14(id,1),[])
  }
  for(const [id,index] of [['prismatic-spray',0],['meteor-swarm',1],['destructive-wave',1],
    ['ice-storm',0],['flame-strike',1],['storm-of-vengeance',3],['cure-wounds',0]])
    assert.deepEqual(elementalTypes14(id,index),[])
  assert.deepEqual(elementalTypes14('hunger-of-hadar',1),['кислота'])
  assert.deepEqual(elementalTypes14('flame-strike',2),['огонь','излучение'])
  assert.deepEqual(elementalTypes14('prismatic-spray',4),['яд'])
  assert.deepEqual(elementalTypes14('storm-of-vengeance',2),['электричество'])
})

test('Draconic ancestry and Actor combine on Charisma checks without granting or tripling proficiency',()=>{
  const h={...hero(6),advances:{4:{feat:'actor'}}}
  const d=calculate14(h)
  const context=(key,stats=d)=>rollContext14(stats,{kind:'skill',key,actor14:true,dragon14:true})
  const check=context('Обман')
  assert.match(check.html,/Общаюсь с драконами/)
  const result=d20Test(check.stats,'skill','Обман',()=>11)
  assert.equal(result.rolls.length,2)
  assert.equal(result.total,11+d.skillBonus['Обман']+d.pb)
  assert.ok(result.notes.includes('Преимущество'))
  assert.equal(d20Test(d,'skill','Обман',()=>11).total,11+d.skillBonus['Обман'])
  assert.doesNotMatch(context('Запугивание').html,/actor14/)
  assert.doesNotMatch(context('Выступление').html,/dragon14/)
  assert.match(context('Выступление').html,/actor14/)
  assert.equal(context('Атлетика').html,'')
  const expert={...d,prof:{...d.prof,expert:['Обман']}}
  assert.doesNotMatch(context('Обман',expert).html,/dragon14/)
  assert.doesNotMatch(context('Обман',calculate14(hero(8,true))).html,/dragon14|actor14/)
})

test('Elemental Affinity spends together with metamagic or cancels both costs and the spell slot',()=>{
  const h=hero()
  h.choices.meta1='Ускоренное заклинание'
  h.spent.sorcery=6
  const fire=()=>cast14(h,calculate14(h),'sorcerer','fireball','slot3',{affinity:true,meta:'quickened'})
  assert.match(castMenu14(h,calculate14(h),'sorcerer','fireball'),/name="affinity14"/)
  assert.equal(fire(),false)
  assert.deepEqual(h.spent,{sorcery:6})
  assert.equal(h.affinity,null)
  h.spent.sorcery=5
  assert.ok(fire())
  assert.deepEqual(h.spent,{sorcery:8,slot3:1})
  const d=calculate14(h)
  assert.ok(d.wards.resist.includes('Огонь'))
  assert.match(castMenu14(h,d,'sorcerer','fireball',3,'quickened'),/Сопротивление · огонь · 1 ч/)
  assert.match(sheet(h,d,true),/Сопротивление · огонь · 1 ч/)
  assert.equal(cast14(h,d,'sorcerer','fireball','slot3',{affinity:true}),false)
  assert.equal(h.spent.slot3,1)
})

test('Affinity follows the element of the spell and is independent of the damage bonus and concentration',()=>{
  const h=hero()
  h.focus={id:'hex',checks:[],left:600,level:1}
  for(const id of ['ice-storm','false-life','magic-missile']){
    const d=calculate14(h)
    assert.doesNotMatch(castMenu14(h,d,'sorcerer',id),/name="affinity14"/)
    assert.equal(cast14(h,d,'sorcerer',id,'slot'+spellById14.get(id).level,{affinity:true}),false)
  }
  assert.deepEqual(h.spent,{})
  assert.ok(cast14(h,calculate14(h),'sorcerer','chromatic-orb','slot1',{affinity:true}))
  assert.equal(h.focus.id,'hex')
  const ui=damage(h,'chromatic-orb',[3,1,6])
  assert.ok(ui.find('Родство со стихией'))
  assert.equal(h.spent.sorcery,1)
  advance14(h,99)
  assert.equal(h.affinity.left,501)
  assert.ok(cast14(h,calculate14(h),'sorcerer','fireball','slot3',{affinity:true}))
  assert.equal(h.affinity.left,600)
  assert.equal(calculate14(h).wards.resist.filter(x=>x==='Огонь').length,1)
  assert.equal(h.spent.sorcery,2)
})

test('Affinity lasts 600 rounds across native and LSS saves without surviving an ancestry change',()=>{
  const h=hero(6)
  h.picks.sorcerer_cantrips=['fire-bolt']
  assert.ok(cast14(h,calculate14(h),'sorcerer','fire-bolt','free',{affinity:true}))
  advance14(h,599)
  for(const saved of [read14(JSON.parse(JSON.stringify(h))),importFile(JSON.stringify(toLss(h))).hero]){
    assert.equal(saved.affinity.left,1)
    assert.ok(calculate14(saved).wards.resist.includes('Огонь'))
    advance14(saved,1)
    assert.ok(!calculate14(saved).wards.resist.includes('Огонь'))
  }
  for(const other of [hero(5),hero(8,true),{...h,choices:{dragon:'Белый · холод'}}]){
    assert.equal(read14({...other,affinity:h.affinity}).affinity,null)
  }
  for(const left of [0,1.1,601,'30'])assert.equal(read14({...h,affinity:{type:'огонь',left}}).affinity,null)
  rest14(h,calculate14(h),false)
  assert.equal(h.affinity,null)
})

test('critical rays apply Adept per die, keep Hex separate and grant affinity and empowerment only once',()=>{
  const h=hero(),id='scorching-ray',values=[1,1,6,3]
  assert.deepEqual(damage(h,id,values).nodes,[])
  cast(h,id,'slot2')
  const first=damage(h,id,values,0,2)
  assert.equal(first.amount,15)
  assert.match(first.find('Стихийный адепт').html,/Игнорируйте сопротивление.+Иммунитет сохраняется/)
  first.find('Родство со стихией').onclick()
  const cha=calculate14(h).mods[5]
  assert.equal(first.amount,15+cha)
  first.empower(0,2)
  first.submit(5,1)
  assert.equal(first.amount,14+cha)
  assert.equal(first.faces.textContent,'5 + (1 → 2) + (1 → 2) + 3')
  assert.deepEqual(values,[1,1,6,3])
  first.adept(false)
  assert.equal(first.amount,12+cha)
  first.adept(true)
  assert.equal(first.amount,14+cha)
  assert.equal(h.spent.sorcery,1)
  const second=damage(h,id,[1,5])
  assert.equal(second.amount,7)
  assert.equal(second.nodes.length,1)
  resetMeta14(h)
  second.adept(false)
  assert.equal(second.amount,7)
})

test('ambiguous rolls require a legal choice shared only by the current casting, even after a reroll',()=>{
  const h=hero(),id='chromatic-orb',roll=()=>damage(h,id,[1,3,5])
  cast(h,id,'slot1')
  const one=roll()
  assert.equal(one.amount,9)
  assert.ok(!one.find('Стихийный адепт')&&!one.find('Родство со стихией'))
  one.element('излучение')
  assert.equal(one.amount,9)
  one.empower(2)
  one.submit(1)
  assert.equal(one.amount,5)
  one.element('звук')
  assert.equal(one.amount,7)
  one.element('огонь')
  assert.ok(!one.find('Родство со стихией'))
  assert.equal(roll().amount,10)
  cast(h,id,'slot1')
  const another=roll()
  another.element('яд')
  assert.equal(another.amount,9)
  assert.ok(!another.find('Стихийный адепт')&&!another.find('Родство со стихией'))
  cast(h,id,'slot1')
  const fire=roll()
  fire.element('огонь')
  assert.equal(fire.amount,10)
  assert.ok(fire.find('Родство со стихией'))
  cast(h,'shatter','slot2')
  assert.equal(damage(h,'shatter',[1,1,1]).amount,6)
})

test('Fire Shield returns the opposite element, while Armor of Agathys only gets a resistance reminder',()=>{
  const h={...hero(8,false,'Холод'),path:Array(8).fill('wizard'),subclasses:{wizard:0},
    picks:{wizard_book:['fire-shield'],wizard_prepared:['fire-shield']}}
  for(const [choice,amount] of [['Холод',4],['Огонь',5]]){
    assert.ok(cast14(h,calculate14(h),'wizard','fire-shield','slot4',{choice}))
    const roll=damage(h,'fire-shield',[1,3],0,0,4,'wizard')
    assert.equal(roll.amount,amount)
    assert.ok(!roll.find('Тип урона'))
  }
  const d=calculate14(h)
  const [fixed]=rollsFor14(d,d.magic.sources[0],spellById14.get('armor-of-agathys'),5)
  assert.match(fixed.label,/игнорирует сопротивление/)
  assert.deepEqual([fixed.count,fixed.bonus],[0,25])
})

test('Flame Strike keeps the two base damage types independent of the upcast choice',()=>{
  const h={...hero(11),path:Array(11).fill('cleric'),subclasses:{cleric:0},picks:{cleric_prepared:['flame-strike']}}
  const roll=(index,values)=>damage(h,'flame-strike',values,index,0,6,'cleric')
  assert.ok(cast14(h,calculate14(h),'cleric','flame-strike','slot6'))
  const bonus=roll(2,[1])
  bonus.element('звук')
  assert.equal(bonus.amount,1)
  bonus.element('излучение')
  assert.equal(bonus.amount,1)
  assert.equal(roll(0,[1,1,1,1]).amount,8)
  assert.equal(roll(1,[1,1,1,1]).amount,4)
  assert.equal(roll(2,[1]).amount,1)
})

test('only actual damage dice qualify, never healing, checks, timers, colour, or another type of damage',()=>{
  const h=hero(18,true,'Холод'),d=calculate14(h)
  for(const [id,index,values] of [['prismatic-spray',0,[8]],['cure-wounds',0,[8]],['guidance',0,[4]],
    ['false-life',0,[4]],['time-stop',0,[4]],['teleport',2,[8]],['earthquake',1,[10]],
    ['confusion',0,[10]],['counterspell',0,[20]],['ice-storm',1,[1,1]],['fireball',0,Array(16).fill(1)]]){
    const spell=spellById14.get(id)
    assert.ok(applyMeta14(h,d,'sorcerer',{spell},{level:spell.level}))
    assert.deepEqual(damage(h,id,values,index).nodes,[],id)
  }
  cast(h,'ice-storm','slot4')
  assert.equal(damage(h,'ice-storm',[1,1]).amount,2)
  assert.equal(damage(h,'ice-storm',[1,2,1,3],1).amount,9)
})

test('Bombardment grants a single extra die on a maximum, including crits, with Adept and Empowered Spell',()=>{
  const h=hero(18,true),id='scorching-ray'
  cast(h,id,'slot2')
  const first=damage(h,id,[6,6,1,2],0,1)
  assert.equal(first.amount,17)
  first.bombard.onclick()
  first.submit(7)
  assert.equal(h.spent.bombardment,undefined)
  first.bombard.onclick()
  first.submit(1)
  assert.equal(first.amount,19)
  assert.equal(h.spent.bombardment,1)
  assert.match(first.bombard.textContent,/1 → 2/)
  first.empower(4)
  first.submit(6)
  assert.equal(first.amount,23)
  assert.equal(h.spent.sorcery,1)
  assert.ok(!damage(h,id,[6,1]).bombard)
  const saved=read14(h)
  assert.equal(saved.spent.bombardment,1)
  cast(saved,id,'slot2')
  const second=damage(saved,id,[6,1])
  assert.match(second.bombard.textContent,/другой ход/)
  second.bombard.onclick()
  assert.equal(saved.spent.bombardment,undefined)
  second.bombard.onclick()
  second.submit(6)
  assert.equal(second.amount,14)
  advance14(saved,1)
  assert.equal(saved.spent.bombardment,undefined)
  assert.match(damage(saved,id,[6,6]).bombard.textContent,/раз за ход/)
})

test('Empowerment can add or remove a maximum, and stale bonus dice never consume a turn',()=>{
  const id='scorching-ray',h=hero(18,true)
  cast(h,id,'slot2')
  const first=damage(h,id,[4,1],0,6)
  assert.ok(!first.bombard)
  first.empower(0)
  first.submit(6)
  assert.ok(first.bombard)
  first.bombard.onclick()
  cast(h,id,'slot2')
  first.submit(3)
  assert.equal(h.spent.bombardment,undefined)
  const second=damage(h,id,[6,3])
  assert.ok(second.bombard)
  second.empower(0)
  second.submit(1)
  assert.equal(second.amount,5)
  assert.ok(!second.bombard)
  for(const other of [hero(17,true),hero(18,false)]){
    cast(other,id,'slot2')
    assert.ok(!damage(other,id,[6,6]).bombard)
  }
})
