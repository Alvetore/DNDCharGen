import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {nameSkill} from '../red-skills.js'
import {editor,initSkillList,sheet,skillNames} from '../red-views.js'

test('RED skill filters use effective ranks and leave blocked checks, creation and print intact',()=>{
  const h=createRed()
  for(const item of ['link','socket','skillChip.Автоогонь'])assert.equal(changePurchase(h,item,1),'')
  assert.equal(nameSkill(h,'science','<Лёд>'),'')
  const d=calculateRed(h),html=sheet(h,d)
  assert.match(html,/data-search="redSkills"/)
  assert.match(html,/data-skill-mode="trained" aria-pressed="true"/)
  assert.match(skillNames(h,false),/data-focus-name="Наука"[^>]+value="&lt;Лёд&gt;"/)
  assert.match(editor(h,d,{step:2}),/data-focus-name="Наука"[^>]+value="&lt;Лёд&gt;"/)
  assert.doesNotMatch(editor(h,d,{step:2}),/data-focus-type/)
  assert.doesNotMatch(sheet(h,d,true),/data-focus-name/)
  assert.match(html,/class="redSkill" data-trained>\s*<button class="plain" data-skill-pin="Автоогонь"/)
  assert.match(html,/class="redSkill" data-named>\s*<button class="plain" data-skill-pin="Наука"[^>]+&lt;Лёд&gt;/)
  assert.match(html,/data-action="redCheck" class="plain redSkillRoll" data-value="Наука"[^>]*>\s*<span data-skill-label>Наука/)
  assert.doesNotMatch(html,/data-action="redCheck"[^>]+data-value="Боевые искусства \(Айкидо\)"/)
  for(const other of [editor(h,d,{step:2}),sheet(h,d,true)]){
    assert.doesNotMatch(other,/data-skill-pin|data-skill-mode|data-search="redSkills"/)
  }
})

test('RED skill filters keep searches on updates and store bookmarks per hero, including specializations',t=>{
  const storage=new Map(),original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const style=globalThis.getComputedStyle
  globalThis.getComputedStyle=()=>({scrollMarginTop:'0px'})
  t.after(()=>{
    if(style)globalThis.getComputedStyle=style
    else delete globalThis.getComputedStyle
  })
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  })
  const button=dataset=>({dataset,setAttribute(k,v){this[k]=v},focus(){}})
  const modes=['all','trained','saved'].map(skillMode=>button({skillMode}))
  const section=()=>({
    children:[],
    insertBefore(row,next){
      const source=row.parentElement.children
      source.splice(source.indexOf(row),1)
      this.children.splice(next?this.children.indexOf(next):this.children.length,0,row)
      row.parentElement=this
    },
    querySelector(){return this.children.find(r=>!r.hidden)}
  })
  const favorites=section(),group=section(),list={dataset:{},querySelector:()=>favorites}
  const row=(key,label,attr)=>{
    const pin=button({skillPin:key})
    const r={pin,hasAttribute:name=>name===attr,querySelector:q=>q==='[data-skill-label]'?{textContent:label}:pin}
    pin.closest=()=>r
    return r
  }
  const rows=[row('science.1','Наука (Теория полёта)','data-named'),row('Уклонение','Уклонение','data-trained'),row('Бухгалтерия','Бухгалтерия')]
  const input={},status={},panel={
    getBoundingClientRect:()=>({top:0}),
    querySelector:q=>q==='[data-search=redSkills]'?input:q==='.redSkills'?list:q==='[aria-pressed=true][data-skill-mode]'?modes.find(m=>m['aria-pressed']):status,
    querySelectorAll:q=>q==='[data-skill-mode]'?modes:q==='.redSkill'?rows:[favorites,group]
  }
  const open=(key,keep=false)=>{
    favorites.children=[]
    group.children=rows.slice()
    for(const row of rows)row.parentElement=group
    initSkillList({querySelector:()=>panel},key,keep)
  }
  const click=target=>panel.onclick({target:{closest:()=>target}})
  const find=value=>{input.value=value;input.oninput()}
  const visible=()=>[...favorites.children,...group.children].filter(r=>!r.hidden).map(r=>r.pin.dataset.skillPin)
  open('a')
  assert.deepEqual(visible(),['science.1','Уклонение'])
  assert.equal(favorites.hidden,true)
  click(modes[2])
  assert.deepEqual(visible(),[])
  find('бух')
  assert.deepEqual(visible(),['Бухгалтерия'])
  assert.ok(modes.every(m=>!m['aria-pressed']))
  click(rows[2].pin)
  find('ПОЛЕТ  нау')
  assert.deepEqual(visible(),['science.1'])
  open('a',true)
  assert.equal(input.value,'ПОЛЕТ  нау')
  assert.deepEqual(visible(),['science.1'])
  click(rows[0].pin)
  find('')
  assert.deepEqual(visible(),['science.1','Бухгалтерия'])
  assert.equal(group.hidden,true)
  assert.equal(favorites.hidden,false)
  find('уклон')
  click(modes[1])
  assert.equal(input.value,'')
  assert.deepEqual(visible(),['science.1','Бухгалтерия','Уклонение'])
  click(rows[2].pin)
  assert.deepEqual(visible(),['science.1','Уклонение'])
  click(modes[0])
  assert.deepEqual(visible(),['science.1','Уклонение','Бухгалтерия'])
  find('бух')
  open('b',true)
  assert.equal(input.value,'')
  assert.deepEqual(visible(),['science.1','Уклонение'])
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
