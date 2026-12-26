import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {advance14,applySpell14} from '../dnd-14-effects.js'
import {spellById14,cast14} from '../dnd-14-magic.js'
import {alchemyAction14,alchemyControls14} from '../dnd-14-alchemy-views.js'
import {sheet,castMenu14} from '../dnd-14-views.js'
import {focusCheck} from '../views.js'
import {changeHitPoints,resolveFocus} from '../rules.js'
import {readNative,toLss,importFile} from '../lss.js'

const school=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='transmutation')
const book=['detect-magic','longstrider','jump']
const wizard=(level=2)=>({...create14(),name:'Тала',level,path:Array(level).fill('wizard'),subclasses:{wizard:school},
  picks:{wizard_book:book,wizard_prepared:book}})
const form=(options={})=>{
  const alert={}
  return {elements:{itemName:{value:'  Дверной   засов '},from:{value:'Железо'},to:{value:'Дерево'},
    volume:{valueAsNumber:1},single:{checked:true},...options},querySelector:()=>alert,alert}
}
function act(h,input,key='apply',d=calculate14(h),target={}){
  const result={}
  alchemyAction14(h,d,key,{form:input,...target},{
    show:(title,html)=>{result.html=html},done:message=>{result.done=message}
  })
  return result
}

test('Minor Alchemy requires two wizard levels and Transmutation even with a stale action',()=>{
  const h=wizard(),d=calculate14(h)
  assert.match(alchemyControls14(h,d),/Малая алхимия/)
  assert.equal(alchemyControls14(h,d,true),'')
  const menu=act(h,null,'open').html
  for(const name of ['Дерево','Камень','Железо','Медь','Серебро'])assert.equal(menu.split('>'+name+'</option>').length,3)
  assert.match(menu,/Драгоценные камни исключены/)
  const mixed=wizard()
  mixed.path[0]='fighter'
  for(const hero of [wizard(1),mixed,{...wizard(),subclasses:{wizard:0}}]){
    assert.equal(alchemyControls14(hero,calculate14(hero)),'')
    assert.equal(act(hero,form(),'apply',d).done,undefined)
    assert.equal(hero.focus,null)
  }
  for(const target of [{disabled:true},{isConnected:false}])assert.equal(act(h,form(),'apply',d,target).done,undefined)
  h.conditions.push('stunned')
  assert.equal(act(h,form(),'apply',d).done,undefined)
  h.conditions=[]
  h.rage=1
  assert.equal(act(h,form(),'apply',d).done,undefined)
  assert.equal(h.focus,null)
})

test('each started cubic foot advances ten minutes before the hour starts, without a rest or a spell cast',()=>{
  for(const [volume,rounds] of [[0.05,100],[1,100],[1.01,200],[6,600],[6.5,700]]){
    const h=wizard()
    h.spent.slot1=1
    applySpell14(h,spellById14.get('mage-armor'),1)
    const input=form({volume:{valueAsNumber:volume},replace:{checked:true}})
    assert.ok(act(h,input).done)
    assert.deepEqual(h.focus,{id:'minor-alchemy',object:'Дверной засов',from:'Железо',to:'Дерево',volume,left:600,checks:[]})
    assert.equal(h.ongoing[0].left,4800-rounds)
    assert.deepEqual(h.spent,{slot1:1})
    assert.equal(spellById14.has('minor-alchemy'),false)
    assert.equal(act(h,input).done,undefined)
    assert.equal(h.ongoing[0].left,4800-rounds)
    advance14(h,599)
    assert.equal(h.focus.left,1)
    advance14(h,1)
    assert.equal(h.focus,null)
  }
})

test('invalid input or unconfirmed replacement preserves the previous concentration, time and inventory',()=>{
  const h=wizard()
  applySpell14(h,spellById14.get('detect-magic'),1)
  h.bag={rope:1}
  const d=calculate14(h),before=structuredClone(h)
  assert.match(act(h,null,'open',d).html,/Завершить прежнюю концентрацию/)
  for(const bad of [{single:{checked:false}},{replace:{checked:false}},{itemName:{value:'  '}},{itemName:{value:'x'.repeat(61)}},
    {from:{value:'Алмаз'}},{to:{value:'Железо'}},{to:{value:'__proto__'}},
    ...[0,-1,'1',NaN,Infinity,Number.MAX_SAFE_INTEGER].map(valueAsNumber=>({volume:{valueAsNumber}}))]){
    const input=form({replace:{checked:true},...bad})
    assert.equal(act(h,input,'apply',d).done,undefined)
    assert.ok(input.alert.textContent)
    assert.deepEqual(h,before)
  }
  assert.ok(act(h,form({replace:{checked:true}}),'apply',d).done)
  assert.equal(h.focus.id,'minor-alchemy')
  assert.deepEqual(h.bag,before.bag)
})

test('a spell with concentration replaces the transformation, one without it leaves the object intact',()=>{
  const h=wizard()
  act(h,form())
  assert.match(castMenu14(h,calculate14(h),'wizard','detect-magic'),/Концентрация на «Малая алхимия»/)
  assert.ok(cast14(h,calculate14(h),'wizard','jump','slot1'))
  assert.equal(h.focus.id,'minor-alchemy')
  assert.ok(cast14(h,calculate14(h),'wizard','detect-magic','slot1'))
  assert.equal(h.focus.id,'detect-magic')
  h.subclasses.wizard=0
  calculate14(h)
  assert.equal(h.focus.id,'detect-magic')
})

test('alchemy uses normal saving throws for damage, including multiple pending checks and a failed save',()=>{
  const h=wizard()
  act(h,form())
  h.temp=40
  const d=calculate14(h)
  changeHitPoints(h,d,-26)
  changeHitPoints(h,d,-2)
  assert.deepEqual(h.focus.checks,[13,10])
  assert.match(focusCheck(h),/Малая алхимия · Сл 13/)
  assert.match(sheet(h,d),/Спасбросок · Сл 13/)
  assert.ok(resolveFocus(h,'roll',()=>20,d).success)
  assert.deepEqual(h.focus.checks,[10])
  assert.equal(resolveFocus(h,'fail',undefined,d).success,false)
  assert.equal(h.focus,null)
})

test('native saves and LSS retain only the temporary transformation with its duration and pending checks',()=>{
  const h=wizard()
  act(h,form({itemName:{value:'<b>Ключ</b>'},to:{value:'Серебро'}}))
  advance14(h,10)
  changeHitPoints(h,calculate14(h),-1)
  for(const copy of [readNative(h),importFile(JSON.stringify(toLss(h))).hero]){
    assert.deepEqual(copy.focus,h.focus)
    const d=calculate14(copy),print=sheet(copy,d,true)
    assert.match(print,/&lt;b&gt;Ключ&lt;\/b&gt;/)
    assert.match(print,/Железо → Серебро/)
    assert.match(print,/Концентрация · 59 мин/)
    assert.doesNotMatch(print,/data-action="(endFocus|focusCheck|alchemy14)"/)
    assert.match(sheet(copy,d),/data-action="endFocus"/)
  }
  const copy=read14({...h,focus:{...h.focus,checks:[9,10,1.5,9999,10000,'12'],self:true,level:6}})
  assert.deepEqual(copy.focus,{...h.focus,checks:[10,9999]})
  for(const bad of [{id:'unknown'},{object:null},{from:'Серебро'},{to:'Сталь'},{volume:-1},{left:0},{left:601},{left:1.5}])
    assert.equal(read14({...h,focus:{...h.focus,...bad}}).focus,null)
  assert.equal(read14({...h,conditions:['paralyzed']}).focus,null)
  assert.equal(read14({...h,subclasses:{wizard:0}}).focus,null)
})

test('rest, incapacitation, changing school or losing the second wizard level ends the transformation',()=>{
  for(const end of [h=>rest14(h,calculate14(h),false),h=>rest14(h,calculate14(h),true),h=>h.conditions.push('petrified'),
    h=>{h.subclasses.wizard=0},h=>{h.path[1]='fighter'}]){
    const h=wizard()
    assert.ok(act(h,form()).done)
    end(h)
    calculate14(h)
    assert.equal(h.focus,null)
  }
})
