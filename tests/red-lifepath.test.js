import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,readRed,roles} from '../red.js'
import {pdfValues} from '../red-pdf-values.js'
import {lifeGroups,readLife,setLife,homeLanguage} from '../red-lifepath.js'
import {lifeEditor,lifeSheet,changeLife} from '../red-lifepath-views.js'

const first=()=>1,last=sides=>sides
const choose=(h,key,value)=>changeLife(h,{dataset:{redLife:key},value:String(value)})
const roll=(h,key,die=first)=>assert.equal(setLife(h,key,undefined,die),'')

test('RED lifepath only offers a full reroll for visible answers',()=>{
  const h={...createRed(),story:'Своя история'}
  const empty=lifeEditor(h)
  assert.match(empty,/data-value="fill"/)
  assert.match(empty,/data-value="region"/)
  assert.doesNotMatch(empty,/data-value="reroll"|redHint/)
  assert.equal(choose(h,'region',0),'')
  assert.match(lifeEditor(h),/data-value="reroll"/)
  assert.equal(choose(h,'language0',0),'')
  assert.equal(choose(h,'region',''),'')
  assert.equal(h.life.language0,0)
  assert.doesNotMatch(lifeEditor(h),/data-value="reroll"|redHint/)
})

test('RED lifepath has independent questions for all ten roles, and generates in dependency order',()=>{
  const keys=new Set(lifeGroups('solo').slice(0,-1).flatMap(group=>group.rows.map(q=>q.key)))
  for(const role of Object.keys(roles)){
    const h={...createRed(),role}
    const groups=lifeGroups(role)
    const roleGroup=groups.at(-1)
    assert.equal(roleGroup.role,role)
    assert.ok(roleGroup.rows.length>=4)
    for(const row of roleGroup.rows){
      assert.ok(!keys.has(row.key),row.key)
      keys.add(row.key)
    }
    for(const die of [first,last]){
      roll(h,'reroll',die)
      const active=groups.flatMap(g=>g.rows).filter(row=>row.visible(h.life))
      for(const row of active)assert.ok(row.options[h.life[row.key]],row.key)
      assert.equal((lifeEditor(h).match(/data-red-life=/g)||[]).length,active.length)
      assert.match(lifeSheet(h,true),new RegExp(roles[h.role][0]))
      assert.doesNotMatch(lifeSheet(h,true),/<select|<button|undefined|NaN/)
      assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
    }
  }
})

test('RED lifepath fills blanks without overwriting selected answers or manual notes',()=>{
  const notes={roots:'Свои корни',story:'Своя история',path:'Ролевая заметка',notes:'Записи'}
  const h={...createRed(),...notes}
  assert.equal(choose(h,'region',3),'')
  assert.equal(choose(h,'language3',4),'')
  roll(h,'fill')
  assert.match(lifeSheet(h),/Русский/)
  const before=structuredClone(h.life)
  roll(h,'fill',()=>assert.fail('complete lifepath should not reroll anything'))
  assert.deepEqual(h.life,before)
  roll(h,'region')
  assert.doesNotMatch(lifeSheet(h),/Русский/)
  assert.equal(choose(h,'region',3),'')
  assert.deepEqual(h.life,before)
  assert.equal(choose(h,'region',''),'')
  assert.equal(h.life.region,undefined)
  assert.doesNotMatch(lifeSheet(h),/Русский/)
  assert.equal(changeLife(h,{dataset:{value:'reroll'}}),'')
  for(const [key,value] of Object.entries(notes))assert.equal(h[key],value)
})

test('RED lifepath preserves 1d10−7 counts and weighted reactions when menu choices repeat',()=>{
  const h=createRed()
  for(let face=1;face<=10;face++){
    for(const key of ['friends','enemies','romances','attitude'])roll(h,key,n=>{assert.equal(n,10);return face})
    const count=Math.max(0,face-7)
    for(const key of ['friends','enemies','romances'])assert.equal(h.life[key],count)
    assert.equal(h.life.attitude,Math.max(0,face-2))
    assert.equal((lifeEditor(h).match(/data-red-life="enemy\dWho"/g)||[]).length,count)
  }
  for(const [i,index] of [0,0,1,1,2,2,3,3,4,5].entries()){
    roll(h,'enemy3Revenge',()=>i+1)
    assert.equal(h.life.enemy3Revenge,index)
  }
  choose(h,'enemies',0)
  assert.ok(choose(h,'enemy3Revenge',1))
  assert.doesNotMatch(lifeSheet(h),/Объявить охоту/)
  choose(h,'enemies',3)
  assert.match(lifeSheet(h),/Объявить охоту/)
})

test('RED lifepath switches branches for a solo artist, a partner and a nomad clan, retaining inactive answers',()=>{
  const h=createRed()
  assert.equal(lifeSheet(h),'')
  assert.doesNotMatch(lifeEditor(h),/data-red-life="split"/)
  choose(h,'band',1)
  choose(h,'pastBand',0)
  choose(h,'split',2)
  assert.match(lifeSheet(h),/Группа погибла в аварии/)
  h.role='netrunner'
  assert.doesNotMatch(lifeSheet(h),/Группа погибла в аварии/)
  assert.doesNotMatch(lifeEditor(h),/data-red-life="netrunnerPartner"/)
  choose(h,'netrunnerTeam',1)
  choose(h,'netrunnerPartner',3)
  assert.match(lifeSheet(h),/искин-бунтарь/)
  h.role='nomad'
  choose(h,'clanBase',2)
  roll(h,'sea',last)
  assert.match(lifeSheet(h),/Подводная война/)
  choose(h,'clanBase',0)
  roll(h,'fill')
  assert.doesNotMatch(lifeSheet(h),/Подводная война/)
  assert.match(lifeSheet(h),/Дорожная банда/)
  const saved=readRed(h)
  saved.role='rockerboy'
  assert.match(lifeSheet(saved),/Группа погибла в аварии/)
})

test('RED lifepath rejects malformed data including forged choices for inactive questions',()=>{
  const h=createRed()
  const {life,...legacy}=h
  assert.deepEqual(readRed(legacy),h)
  assert.deepEqual(readLife(undefined),{})
  for(const raw of [null,[],'hero',{region:10},{friends:4},{air:6},{sea:-1},{band:1.5},
    {friend1:'<script>'},{constructor:1},JSON.parse('{"__proto__":1}')]){
    assert.throws(()=>readRed({...h,life:raw}),/становление Cyberpunk RED/)
  }
  for(const [key,value] of [['region','bad'],['region','99'],['fill','2'],['clanJob','1'],['constructor','0']]){
    assert.ok(choose(h,key,value))
    assert.deepEqual(h.life,{})
  }
})

test('RED custom answers survive random generation, escaping, reload and PDF export',()=>{
  const h=createRed()
  assert.equal(choose(h,'region','custom'),'')
  assert.match(lifeEditor(h),/data-red-life-text="region"/)
  const enter=(key,value)=>changeLife(h,{dataset:{redLifeText:key},value})
  assert.equal(enter('region','Луна'),'')
  assert.equal(enter('languageOther','Говор <колонии>'),'')
  assert.equal(enter('personality','<img src=x>'),'')
  assert.equal(choose(h,'enemies',1),'')
  assert.equal(enter('enemy1Hurt','Оба'),'')
  assert.equal(homeLanguage(h.life),'Говор <колонии>')
  assert.doesNotMatch(lifeEditor(h)+lifeSheet(h),/<img src=x>|<колонии>/)
  assert.match(lifeSheet(h),/&lt;img src=x&gt;/)
  assert.equal(pdfValues(h).values['Враг_1'],'Оба')
  roll(h,'fill')
  roll(h,'reroll',last)
  const saved=readRed(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(saved.life,h.life)
  assert.equal(saved.life.region.text,'Луна')
  assert.equal(pdfValues(saved).values['Личность'],'<img src=x>')
  assert.match(pdfValues(saved).values['Культурные_корни'],/Говор <колонии>/)
  roll(h,'personality')
  assert.equal(h.life.personality,0)
})

test('RED free text respects limits, counters, and languages learned as extra skills',()=>{
  for(const raw of [{friends:{text:'2'}},{region:{text:'a'.repeat(501)}},{languageOther:{text:'a'.repeat(61)}},
    {region:{text:'Кри',other:1}},{goal:{text:'две\nстроки'}}])assert.throws(()=>readLife(raw))
  const h=createRed()
  h.skillNames={'language.1':'Кри'}
  assert.equal(choose(h,'region','custom'),'')
  assert.match(setLife(h,'languageOther',{text:'КРИ'}),/уже изучается/)
  assert.equal(h.life.languageOther,undefined)
})
