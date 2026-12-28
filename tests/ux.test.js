import test from 'node:test'
import assert from 'node:assert/strict'
import {book,dndGuide} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,createHero} from '../rules.js'
import {createRed} from '../red.js'
import {editor,emptySystem,esc,library,previewArticle,referenceHome,sheet,sheetNav,statusEditor,diceControls,importSummary} from '../views.js'

test('system home keeps the inline guide and creation actions when returning from a hero',()=>{
  const empty=emptySystem(false,dndGuide)
  const home=emptySystem(false,dndGuide,{name:'Лира "Сон" <эльф>'})
  assert.doesNotMatch(empty,/data-action="resumeHero"/)
  assert.match(home,/data-action="resumeHero"[^>]+title="Лира &quot;Сон&quot; &lt;эльф&gt;"/)
  assert.doesNotMatch(home,/пока нет героев|<эльф>/)
  for(const html of [empty,home])assert.match(html,/createDnd.*import.*reference.*refType/s)
})

test('every sheet shortcut has a destination, including for non-casters',()=>{
  for(const id of ['wizard','fighter']){
    const h={...createHero(),race:0,job:classes.findIndex(c=>c.id===id),level:1,bg:0}
    const d=calculate(h),nav=sheetNav(h,d),html=editor(h,d,{step:8})
    const targets=[...nav.matchAll(/data-action="jump"[^>]+data-value="(\w+)"/g)].map(m=>m[1])
    assert.deepEqual(targets,['resources','top','attacks','states','checks','skills',...(id==='wizard'?['magic']:[]),'inventory','features','origin','notes'])
    for(const key of targets)assert.equal(html.split('data-part="'+key+'"').length,2,key)
    assert.equal(html.match(/data-action="initiative"/g).length,1)
    assert.equal(html.match(/data-action="saveRoll"/g).length,6)
    assert.match(html,/data-action="inspire"[^>]*aria-pressed="false"/)
    h.refs=['glossary/not-a-rule']
    assert.doesNotMatch(sheetNav(h,d),/data-value="refs"/)
    h.refs.push('glossary/exhaustion')
    assert.match(sheetNav(h,d),/data-value="refs"/)
    assert.match(sheet(h,d),/data-part="refs"/)
    assert.doesNotMatch(sheet(h,d,true),/data-action="(?:jump|initiative|inspire|edit)"|quickHp/)
  }
})

test('quick health controls respect full, zero and temporary hit points',()=>{
  const h=createHero(),d=calculate(h)
  const disabled=action=>new RegExp('data-action="'+action+'"[^>]*disabled').test(sheetNav(h,d))
  assert.ok(disabled('restore'))
  assert.ok(!disabled('spend'))
  h.damage=d.hp
  assert.ok(!disabled('restore'))
  assert.ok(disabled('spend'))
  h.temp=2
  assert.ok(!disabled('spend'))
  assert.ok(sheetNav(h,d).includes('0/'+d.hp+' +2'))
  assert.match(sheet(h,d),/id="hpAmount".*inputmode="numeric"/)
  assert.match(sheet(h,d),/id="hpCritical"/)
  h.damage=0
  assert.doesNotMatch(sheet(h,d),/id="hpCritical"/)
  assert.match(sheet(h,d),/data-action="applyHp"[^>]+data-value="healing"[^>]+disabled/)
  assert.doesNotMatch(sheet(h,d,true),/hpAmount|hpCritical|applyHp|hpResult/)
})

test('the library opens each hero directly in either mode',()=>{
  const html=library([['hero-1',createHero()],['hero-2',createHero()]],'hero-2')
  for(const id of ['hero-1','hero-2']){
    for(const action of ['load','buildHero']){
      assert.match(html,new RegExp('data-action="'+action+'"[^>]*data-value="'+id+'"'))
    }
  }
})

test('library ordering keeps same-name heroes distinct and restricts moves to the visible list',()=>{
  const first=createHero(),last=createHero()
  first.name=last.name='Рин <Тень>'
  const heroes=[['a',first],['b',createRed()],['c',last]]
  const normal=library(heroes,'a')
  assert.match(normal,/data-ordering[^>]*>.*Порядок/)
  assert.doesNotMatch(normal,/data-action="moveHero"/)
  assert.doesNotMatch(library(heroes,'b',false,'Cyberpunk RED'),/data-ordering/)
  const sorted=library(heroes,'a',false,'D&D 5e24',true)
  assert.deepEqual([...sorted.matchAll(/data-hero-id="([^"]+)"/g)].map(m=>m[1]),['a','c'])
  assert.doesNotMatch(sorted,/<Тень>|data-action="(load|buildHero|copy|delete)"/)
  assert.match(sorted,/data-value="D&amp;D 5e24"[^>]*>.*Готово/)
  const buttons=[...sorted.matchAll(/<button [^>]+data-action="moveHero"[^>]+>/g)]
  assert.deepEqual(buttons.map(([tag])=>tag.includes('disabled')),[true,false,false,true])
  assert.ok(buttons.every(([tag])=>tag.includes('Рин &lt;Тень&gt;')))
})

test('play dialogs show all dice, conditions and proficiency data directly',()=>{
  const dice=diceControls(3,-2)
  assert.deepEqual([...dice.matchAll(/data-action="roll"[^>]+data-value="(\d+)"/g)].map(m=>Number(m[1])),[4,6,8,10,12,20,100])
  assert.match(dice,/id="count"[^>]*value="3"/)
  assert.match(dice,/id="mod"[^>]*value="-2"/)
  const h={...createHero(),conditions:['blinded','<img>'],adjustments:{known:['Общий','Тайный'],toolList:['Лира']}}
  const status=statusEditor(h)
  assert.match(status,/data-value="blinded" aria-pressed="true"/)
  assert.doesNotMatch(status,/<img>|<details/)
  assert.equal(status.match(/data-action="condition"/g).length,15)
  assert.equal(status.match(/data-action="death"/g).length,8)
  assert.match(importSummary(h,calculate(h)),/Языки.*Общий, Тайный.*Инструменты.*Лира.*Снаряжение/s)
})

test('the guide home shows the newest three bookmarks and recents with offline previews',()=>{
  const saved=new Set(['class/wizard','class/fighter','class/rogue','class/paladin'])
  const recent=['spells/10514-fireball']
  assert.match(previewArticle(recent[0]),/Действие · 150 футов · Мгновенная/)
  assert.match(previewArticle('equipment/4-dagger'),/1к4, Колющий · Быстрое/)
  const html=referenceHome(recent,saved)
  const links=[...html.matchAll(/data-action="read" data-value="([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(links,['class/paladin','class/rogue','class/fighter',...recent])
  for(const key of links){
    const preview=previewArticle(key)
    assert.ok(preview.includes(esc(book.get(key).brief)))
    assert.doesNotMatch(preview,/<a |<button|<details|undefined/)
  }
})
