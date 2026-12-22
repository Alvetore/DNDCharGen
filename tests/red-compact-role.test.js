import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,roles} from '../red.js'
import {ability} from '../red-ability-views.js'
import {sheet} from '../red-views.js'
import {changeTraining} from '../red-abilities.js'
import {deckAction} from '../red-net.js'
import {planProject,recordProject} from '../red-workshop.js'

const hero=role=>({...createRed(),role,rank:4})
const play=h=>ability(h,calculateRed(h),'play')
const summary=h=>play(h).split('</summary>')[0]

test('RED play presents a closed role summary for each career without changing editing or print',()=>{
  for(const [role,[,name]] of Object.entries(roles)){
    const h=hero(role),d=calculateRed(h),title=summary(h)
    assert.ok(title.startsWith(`<details data-red-career="${role}" class="redRoleSummary">`),role)
    assert.ok(title.includes(`<b>${name} · 4</b>`),role)
    assert.match(title,/<span>[^<]+<\/span>/)
    assert.doesNotMatch(title,/undefined|NaN/)
    assert.doesNotMatch(ability(h,d,'edit'),/redRoleSummary|redWorkshop|redPharmacy|redNetShop/)
    assert.doesNotMatch(ability(h,d,'print'),/redRoleSummary|<button|<input|<select/)
  }
})

test('RED closed role reports spent points, disabled bonuses, team occupancy and vehicle damage',()=>{
  const solo=hero('solo')
  assert.match(summary(solo),/Очки 0 \/ 4/)
  assert.equal(changeTraining(solo,'precision',1),'')
  assert.match(summary(solo),/Очки 3 \/ 4 · Точная атака 1/)
  solo.rank=2
  assert.match(summary(solo),/redAlert">Бонусы отключены/)
  const exec=hero('exec')
  assert.match(summary(exec),/Команда 0 \/ 1/)
  exec.team=[{name:'Лис',line:0,job:'guard',damage:0,loyalty:null}]
  assert.match(summary(exec),/Команда 1 \/ 1/)
  const nomad=hero('nomad')
  nomad.fleet.slots=[{id:'car',damage:10,wear:0}]
  assert.match(summary(nomad),/Автомобиль · ПСП 40\/50/)
})

test('RED workshop and medicines appear before specializations and show their live state when closed',()=>{
  const tech=hero('tech')
  assert.equal(changeTraining(tech,'fabrication',1),'')
  const project={name:'<Модуль>',kind:'fabrication',skill:'Основы техники',price:100,notes:''}
  const plan=planProject(tech,calculateRed(tech),project)
  assert.equal(recordProject(tech,plan,18).success,true)
  assert.match(summary(tech),/&lt;Модуль&gt; · готово/)
  assert.match(play(tech),/class="redWorkshop"[\s\S]*class="redTraining"/)
  const med=hero('medtech')
  med.workshop.stock.stim=2
  assert.match(summary(med),/Доз · 2/)
  assert.match(play(med),/class="redPharmacy"[\s\S]*class="redTraining"/)
})

test('RED links a previous Interface career to one net tab and hides purchase controls online',()=>{
  const h=createFromTemplate({name:'Дым',role:'netrunner',method:'street',rolls:[6]})
  assert.match(sheet(h,calculateRed(h)),/redNetRemoval[\s\S]*Убрать без возврата eb/)
  assert.equal(deckAction(h,'enter'),'')
  assert.match(summary(h),/class="redRoleSummary">[\s\S]*В сети · 2 \/ 3/)
  h.role='solo'
  h.previousRoles={netrunner:4}
  const html=play(h)
  assert.match(html,/data-red-career="solo" class="redRoleSummary">/)
  assert.match(html,/data-red-career="netrunner" class="redRoleSummary">[\s\S]*Нетраннер · Интерфейс · 4[\s\S]*В сети · 2 \/ 3/)
  assert.match(html,/data-action="jump"[^>]+data-value="net"[\s\S]*class="redFacts"/)
  assert.doesNotMatch(html,/class="redNet"/)
  const d=calculateRed(h),page=sheet(h,d)
  assert.equal(page.match(/data-value="quick:/g)?.length,9)
  assert.match(page,/data-page="net"[\s\S]*В сети[\s\S]*data-value="leave"[\s\S]*Действия · 2 \/ 3/)
  assert.doesNotMatch(page,/data-value="refund:|redNetShop|redNetRemoval/)
  const printed=sheet(h,d,true)
  assert.equal(printed.match(/class="redNet"/g)?.length,1)
  assert.doesNotMatch(printed,/<button|redDeckDisplay|redNetQuick/)
})
