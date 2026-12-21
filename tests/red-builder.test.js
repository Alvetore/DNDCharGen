import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed,notes} from '../red.js'
import {editor,sheet} from '../red-views.js'
import {edgeEffect,setEra} from '../red-edgerunner.js'
import {changePurchase} from '../red-gear.js'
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

test('RED point buttons surround every editable stat and skill and respect individual limits',()=>{
  const h=createRed()
  h.stats.ИНТ=8
  h.stats.РЕФ=2
  h.skills.Автоогонь=10
  assert.equal(nameSkill(h,'science','Биология'),'')
  assert.equal(nameSkill(h,'science','Химия'),'')
  for(const hero of [h,medtech()]){
    const d=calculateRed(hero)
    for(const [step,count] of [[1,10],[2,Object.values(d.groups).flat().length]]){
      const controls=page(hero,step).split('<div class="redStepper"').slice(1)
      assert.equal(controls.length,count)
      for(const block of controls){
        const [minus,input,plus]=block.split('</div>')[0].match(/<(?:button|input)\b[^>]*>/g)
        const [,min,max,label,value]=input.match(/type="number" inputmode="numeric" min="(\d+)" max="(\d+)" aria-label="([^"]+)" .*value="(\d+)"/)
        assert.match(minus,/data-action="redPoint".*data-value="-1"/)
        assert.match(plus,/data-action="redPoint".*data-value="1"/)
        assert.ok(minus.includes('aria-label="Уменьшить · '+label+'"'))
        assert.ok(plus.includes('aria-label="Увеличить · '+label+'"'))
        assert.equal(minus.includes('disabled'),value===min,label)
        assert.equal(plus.includes('disabled'),value===max,label)
      }
    }
    assert.doesNotMatch(sheet(hero,d)+sheet(hero,d,true),/data-action="redPoint"/)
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
  const play=sheet(copy,calculateRed(copy)),print=sheet(copy,calculateRed(copy),true)
  assert.match(play,/data-part="housing"[^]*?data-action="redHousing"/)
  assert.match(story,/data-action="redEdgeLife"/)
  assert.doesNotMatch(play,/data-action="redEdgeLife"|class="redEraPicker"|class="redHub redGunMaker"/)
  const html=gear+cyber+story
  for(const key of keys){
    assert.ok(html.includes('data-preview="'+key+'">'+notes[key]+' · &lt;текст&gt; '+key+' &amp;'))
    const text='&lt;текст&gt; '+key+' &amp; '+key.repeat(100)
    assert.match(html,new RegExp('data-text="'+key+'"[^>]*>'+text+'</textarea>'))
    assert.ok(!play.includes('data-text="'+key+'"'))
    assert.equal(play.split(text).length,key==='notes'?1:2)
    assert.ok(print.includes(text))
  }
  assert.doesNotMatch(html+play+print,/<текст>/)
  assert.deepEqual(copy,h)
})

test('RED Extra shows only filled records with links to their owning steps and keeps campaign actions',()=>{
  const h=createRed()
  const extra=()=>page(h,8).split('data-page="extra"')[1]
  const start=extra()
  assert.doesNotMatch(start,/data-part="notes"|data-part="edge"|data-action="redGun"|data-action="redNotes"/)
  assert.match(start,/data-value="5" data-part="story"/)
  for(const key of ['housing','therapy','street','mission','chase','acpa','tarot']){
    assert.equal(start.split('data-part="'+key+'"').length,2,key)
  }
  for(const name of ['redResetLuck','redFocus','redAdvancement','redReputation','redHustle','redHq','redAgent','redUpkeep','redElf']){
    assert.ok(start.includes(name),name)
  }
  h.story='Одна строка\nВторая строка'
  h.weapons='Клинок'
  const first=extra()
  assert.match(first,/data-red-panel="story"[^]*?<p>Одна строка\nВторая строка<\/p>[^]*?data-value="5"/)
  const records=first.split('data-red-panel="notes"')[1].split('</details>')[0]
  assert.match(records,/<p>Клинок<\/p>[^]*?data-value="3"/)
  assert.doesNotMatch(records,/data-value="4"|<textarea/)
  h.injuries='Перелом'
  assert.match(extra(),/data-red-panel="notes"[^]*?<p>Перелом<\/p>[^]*?data-value="4"/)
})

test('RED Extra retains 2070s actions when returning to 2045 with supplies or an active dose',()=>{
  const h=createRed()
  assert.equal(setEra(h,'edge'),'')
  assert.match(page(h,8),/data-part="edge"[^]*?data-red-panel="edgerolls"/)
  assert.equal(changePurchase(h,'immunoblocker',1),'')
  assert.equal(setEra(h,'red'),'')
  assert.match(page(h,8),/data-part="edge"[^]*?data-value="dose"/)
  h.loss=6
  assert.equal(edgeEffect(h,calculateRed(h),'dose',6),'')
  assert.ok(!h.kit.immunoblocker)
  assert.match(page(h,8),/data-part="edge"[^]*?data-value="expire"/)
})
