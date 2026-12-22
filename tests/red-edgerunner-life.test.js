import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,readRed} from '../red.js'
import {edgeLife,changeEdgeLife,rollEdgeLife,edgeLifeText} from '../red-edgerunner-life.js'

const first=()=>1,last=sides=>sides
function hero(){
  const h={...createRed(),roots:'Кри',story:'Прежняя история\n',path:'Рокер',notes:'Записи'}
  h.edge.enabled=true
  return h
}

test('RED Edgerunners lifepath uses 2d6 for origin and independent rolls in the order of the translated tables',()=>{
  const dice=[]
  const few=rollEdgeLife(sides=>{dice.push(sides);return 1})
  assert.deepEqual(dice,[6,6,10,6,6,6,10,10,10,6,6,6,6,6,6])
  const text=edgeLifeText(few)
  assert.match(text,/Южная Америка/)
  assert.match(text,/Застенчивый и скрытный/)
  assert.match(text,/Друзья · Нет\nВраги · Нет/)
  assert.doesNotMatch(text,/Враг 1|Друг 1|undefined/)
  const faces=[2,4,4,2,6,3,1,1,7,4,5,2,3,5,7,5,2,1,3,10,5]
  const example=edgeLifeText(rollEdgeLife(()=>faces.shift()))
  assert.equal(faces.length,0)
  assert.match(example,/Восточная Европа/)
  assert.match(example,/Китч\nДлина и стиль волос · Длинные и неухоженные\nЦвет и украшения · Натуральный цвет/)
  assert.match(example,/Друг 1 .*Рокер.*Участник банды/)
  assert.match(example,/Враг 1 .*Медтех.*Работник розничной торговли/)
  assert.match(example,/Трагичный роман · Тебя оставили/)
})

test('RED Edgerunners friend and enemy counts use 1, 2–5, 6 and each role has three non-role faces',()=>{
  for(let face=1;face<=6;face++){
    const answers=rollEdgeLife(()=>face)
    const count=face===1?0:face===6?2:1
    assert.equal(answers.friends,count)
    assert.equal(answers.enemies,count)
    assert.equal(Object.keys(answers).length,14+count*6)
  }
  const all=rollEdgeLife(last)
  assert.match(edgeLifeText(all),/Океания/)
  for(let face=1;face<=10;face++){
    const answers=rollEdgeLife(()=>face,all,'friends2Role')
    assert.equal(answers.friends2Role===0,[1,5,10].includes(face))
    assert.equal(answers.enemies2Role,all.enemies2Role)
  }
  const fewer=rollEdgeLife(first,all,'friends')
  assert.equal(fewer.friends1,undefined)
  assert.equal(fewer.enemies2,all.enemies2)
})

function panel(){
  const preview={},add={}
  const controls=Object.entries(rollEdgeLife(last)).map(([key,index])=>{
    const group={hidden:false}
    return {dataset:{redEdgeLife:key},value:String(index),closest:()=>group}
  })
  const root={querySelectorAll:()=>controls,querySelector:key=>key==='[data-edge-preview]'?preview:add}
  let closed=false
  const target=value=>({dataset:{value},closest:key=>key==='dialog'?{close(){closed=true}}:root})
  return {target,preview,add,closed:()=>closed}
}

test('RED Edgerunners preview is separate from the core lifepath, only add appends the chosen text',()=>{
  const h=hero(),before=structuredClone(h)
  assert.equal(edgeLife(createRed()),'')
  assert.match(edgeLife(h),/data-action="redEdgeLife"/)
  assert.match(edgeLife(h),/Добавить историю 2070-х/)
  const ui=panel()
  let html,saves=0
  const tools={show:(_,text)=>{html=text},done:()=>saves++}
  changeEdgeLife(h,ui.target('open'),tools)
  assert.match(html,/data-red-edge-life="enemies2Circle"/)
  assert.match(html,/data-value="add"/)
  assert.doesNotMatch(html,/undefined|NaN|data-red-life=/)
  const random=panel()
  changeEdgeLife(h,random.target('reroll'),tools)
  assert.match(random.preview.innerHTML,/Становление · Бегущие по Грани/)
  assert.doesNotMatch(random.preview.innerHTML,/undefined|NaN/)
  const friends=ui.target().closest().querySelectorAll().find(el=>el.dataset.redEdgeLife==='friends')
  friends.value='0'
  changeEdgeLife(h,ui.target(),tools)
  assert.doesNotMatch(ui.preview.innerHTML,/Друг 1/)
  assert.match(ui.preview.innerHTML,/Друзья · Нет\nВраги · 2/)
  assert.deepEqual(h,before)
  changeEdgeLife(h,ui.target('add'),tools)
  assert.equal(saves,1)
  assert.ok(ui.closed())
  assert.equal(h.story,before.story+'\n\n'+edgeLifeText(rollEdgeLife(first,rollEdgeLife(last),'friends')))
  assert.deepEqual(readRed(h),{...before,story:h.story})
})

test('RED Edgerunners story respects the 6000-character import limit without truncating player notes',()=>{
  const h=hero(),ui=panel()
  const text=edgeLifeText(rollEdgeLife(last))
  h.story='а'.repeat(6000-text.length-1)
  const before=structuredClone(h)
  changeEdgeLife(h,ui.target('add'),{done:assert.fail})
  assert.equal(ui.add.disabled,true)
  assert.ok(!ui.closed())
  assert.match(ui.preview.innerHTML,/не хватает места/)
  assert.deepEqual(h,before)
  h.story=h.story.slice(1)
  changeEdgeLife(h,ui.target('add'),{done(){}})
  assert.equal(h.story.length,6000)
  assert.deepEqual(readRed(h),h)
})

test('RED 2070s personal answers are escaped and retained on reroll before adding to biography',()=>{
  const h=hero(),ui=panel()
  const t=ui.target('reroll'),root=t.closest()
  root.querySelectorAll().find(el=>el.dataset.redEdgeLife==='region').value='custom'
  const original=root.querySelector
  root.querySelector=key=>key.includes('data-red-edge-text')?{value:'Купол <7>'}:original(key)
  changeEdgeLife(h,t,{})
  assert.match(ui.preview.innerHTML,/Купол &lt;7&gt;/)
  changeEdgeLife(h,ui.target('add'),{done(){}})
  assert.match(h.story,/Купол <7>/)
})
