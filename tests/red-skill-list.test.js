import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {nameSkill} from '../red-skills.js'
import {editor,initSkillList,sheet} from '../red-views.js'

test('RED skill filters use effective ranks and leave blocked checks, creation and print intact',()=>{
  const h=createRed()
  for(const item of ['link','socket','skillChip.Автоогонь'])assert.equal(changePurchase(h,item,1),'')
  assert.equal(nameSkill(h,'science','<Лёд>'),'')
  const d=calculateRed(h),html=sheet(h,d)
  assert.match(html,/data-search="redSkills"/)
  assert.match(html,/data-focus-name="add"/)
  assert.match(html,/data-focus-name="Наука"[^>]+value="&lt;Лёд&gt;"/)
  assert.match(html,/class="redSkill" data-trained>\s*<button class="plain" data-skill-pin="Автоогонь"/)
  assert.match(html,/class="redSkill">\s*<button class="plain" data-skill-pin="Наука"[^>]+&lt;Лёд&gt;/)
  assert.doesNotMatch(html,/data-action="redCheck"[^>]+data-value="Боевые искусства \(Айкидо\)"/)
  for(const other of [editor(h,d,{step:2}),sheet(h,d,true)]){
    assert.doesNotMatch(other,/data-skill-pin|data-skill-mode|data-search="redSkills"/)
  }
})

test('RED skill filters keep searches on updates and store bookmarks per hero, including specializations',t=>{
  const storage=new Map(),original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  const button=dataset=>({dataset,setAttribute(){},focus(){}})
  const modes=['all','trained','saved'].map(skillMode=>button({skillMode}))
  const row=(key,label,trained)=>{
    const pin=button({skillPin:key})
    return {pin,hasAttribute:()=>trained,querySelector:q=>q==='span'?{textContent:label}:pin}
  }
  const rows=[row('science.1','Наука (Теория полёта)',false),row('Уклонение','Уклонение',true)]
  const input={},status={},panel={
    querySelector:q=>q==='[data-search=redSkills]'?input:q==='[data-skill-mode=saved]'?modes[2]:status,
    querySelectorAll:q=>q==='[data-skill-mode]'?modes:q==='.redSkill'?rows:[]
  }
  const open=(key,keep=false)=>initSkillList({querySelector:()=>panel},key,keep)
  const click=target=>panel.onclick({target:{closest:()=>target}})
  const visible=()=>rows.filter(r=>!r.hidden).map(r=>r.pin.dataset.skillPin)
  open('a')
  input.value='ПОЛЕТ  нау'
  input.oninput()
  assert.deepEqual(visible(),['science.1'])
  click(rows[0].pin)
  click(modes[1])
  assert.deepEqual(visible(),[])
  open('a',true)
  assert.equal(input.value,'ПОЛЕТ  нау')
  assert.deepEqual(visible(),[])
  open('b',true)
  assert.equal(input.value,'')
  assert.equal(visible().length,2)
  click(modes[2])
  assert.deepEqual(visible(),[])
  open('a')
  click(modes[2])
  assert.deepEqual(visible(),['science.1'])
  click(rows[0].pin)
  assert.deepEqual(visible(),[])
  assert.equal(storage.size,0)
  // Removed specialties can reuse the same numeric key for a new subject.
  storage.set('a',JSON.stringify(['science.1','Уклонение']))
  rows.shift()
  open('a')
  assert.deepEqual(JSON.parse(storage.get('a')),['Уклонение'])
  storage.set('b','{')
  open('b')
  assert.deepEqual(visible(),['Уклонение'])
  click(modes[2])
  assert.deepEqual(visible(),[])
})
