import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed,notes} from '../red.js'
import {editor,sheet} from '../red-views.js'
import {setEra} from '../red-edgerunner.js'
import {nameSkill} from '../red-skills.js'

const page=(h,step)=>editor(h,calculateRed(h),{step})
const medtech=()=>createFromTemplate({method:'street',role:'medtech',rolls:[6]})

test('RED builder keeps point buy open and shows raw template stats before manual editing',()=>{
  const h=createRed()
  assert.match(page(h,0),/data-red-panel="rank">[^]*?data-red-current="rank">4<[^]*?data-red-number="rank"/)
  assert.match(page(h,0),/Новый герой по шаблону/)
  assert.doesNotMatch(page(h,1),/data-red-panel="base-stats"/)
  assert.equal(page(h,1).match(/data-group="stats"/g).length,10)
  const t=medtech(),d=calculateRed(t)
  assert.notEqual(t.stats.ЭМП,d.effective.ЭМП)
  assert.doesNotMatch(page(t,0),/data-red-number="rank"/)
  assert.match(page(t,1),/data-red-panel="base-stats">[^]*?data-group="stats"/)
  assert.match(page(t,1),new RegExp('data-red-base-stats>[^]*?ЭМП</small><strong>'+t.stats.ЭМП+'<'))
  assert.match(sheet(t,d),new RegExp('ЭМП</small><strong>'+d.effective.ЭМП+'<'))
  t.stats.ИНТ=t.stats.ИНТ===8?7:8
  assert.match(page(t,1),/изменены вручную/)
})

test('RED builder starts with all skills for point buy and selected ones for templates',()=>{
  for(const h of [createRed(),medtech()]){
    assert.equal(nameSkill(h,'science','Биология'),'')
    const body=page(h,2)
    assert.match(body,/data-search="redBuildSkills"/)
    assert.match(body,new RegExp('data-build-mode="'+(h.creation?'trained':'all')+'" aria-pressed="true"'))
    assert.match(body,/class="redSkill" data-named>\s*<span>Наука<\/span>[^]*?aria-label="Наука \(Биология\)" data-red-number="Наука"/)
    assert.match(body,/data-focus-name="Наука"[^>]+value="Биология"/)
    assert.doesNotMatch(body,/data-focus-type|redFocusRow|Специализации навыков/)
    assert.doesNotMatch(sheet(h,calculateRed(h)),/redBuildSkills|data-build-mode/)
  }
})

test('RED builder puts specializations beside their own skills without replacing the native language',()=>{
  const h=createRed()
  for(const [type,name] of [['science','Биология'],['music','Скрипка'],['science','<Химия>'],['area','Кабуки'],['language','Японский'],['area','Хейвуд'],['music','Флейта']]){
    assert.equal(nameSkill(h,type,name),'')
  }
  const html=page(h,2)
  assert.equal((html.match(/data-add-skill=/g)||[]).length,4)
  assert.equal((html.match(/data-remove-skill/g)||[]).length,4)
  assert.doesNotMatch(html,/<h4>Специализации|<Химия>|data-focus-name="Язык \(/)
  assert.match(html,/data-focus-name="science\.1"[^>]+value="&lt;Химия&gt;"/)
  for(const [type,key] of [['science','Наука'],['music','Игра на инструменте'],['area','Знание района (твой дом)'],['language','Язык (культурные корни)']]){
    const family=html.split('<div class="redSkillFamily">').find(part=>part.includes('data-add-skill="'+type+'"'))
    const name=type+'.1'
    assert.ok(family.startsWith('<div class="redSkill"'))
    assert.ok(family.includes('data-red-number="'+key+'"'))
    assert.equal(family.split('data-red-number="')[2].split('"')[0],name)
    assert.equal(html.split('data-red-number="'+name+'"').length,2)
  }
  assert.match(sheet(h,calculateRed(h)),/data-focus-type/)
})

test('RED builder separates corrections from free text and keeps campaign controls on the sheet',()=>{
  const h=medtech()
  assert.equal(setEra(h,'starter'),'')
  const keys=Object.keys(notes)
  for(const key of keys)h[key]='<текст> '+key+' & '+key.repeat(100)
  const copy=readRed(JSON.parse(JSON.stringify(h)))
  const gear=page(copy,3),cyber=page(copy,4),story=page(copy,5)
  assert.ok(gear.indexOf('data-action="redShop"')<gear.indexOf('Храм Тоггла'))
  assert.equal(gear.match(/data-red-number="money"/g).length,1)
  assert.match(cyber,/data-red-current="loss">3</)
  assert.match(story,/data-action="jump"[^>]+data-value="housing"/)
  assert.doesNotMatch(story,/data-red-housing|data-action="redHousing"|Начать месяц/)
  assert.match(story,/data-red-panel="progress">[^]*?data-red-number="ip"[^]*?data-red-number="reputation"/)
  const play=sheet(copy,calculateRed(copy))
  assert.match(play,/data-part="housing"[^]*?data-action="redHousing"/)
  const html=gear+cyber+story
  for(const key of keys){
    assert.ok(html.includes('data-preview="'+key+'">'+notes[key]+' · &lt;текст&gt; '+key+' &amp;'))
    for(const text of [html,play])assert.match(text,new RegExp('data-text="'+key+'"[^>]*>&lt;текст&gt; '+key+' &amp; '+key.repeat(100)+'</textarea>'))
  }
  assert.doesNotMatch(gear+cyber+story,/<текст>/)
  assert.deepEqual(copy,h)
})
