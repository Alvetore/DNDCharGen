import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed,toggleFreeStats} from '../red.js'
import {editor,summary,sheet} from '../red-views.js'
import {changePurchase} from '../red-gear.js'
import {takeDose} from '../red-street.js'
import {importFile} from '../lss.js'
import {pdfValues} from '../red-pdf-values.js'

const page=h=>editor(h,calculateRed(h),{step:1})
test('RED free stats apply per hero and keep existing saves and skill limits intact',()=>{
  const h=createRed(),old={...h}
  delete old.freeStats
  assert.deepEqual(readRed(old),h)
  assert.match(page(h),/role="switch" aria-checked="false"[^>]+>Снять ограничения по правилам/)
  assert.equal(page(h).match(/min="2" max="8"/g)?.length,10)
  assert.throws(()=>readRed({...old,stats:{...old.stats,ЭМП:0}}),/Cyberpunk RED/)
  for(const freeStats of [null,1,'true',[]])assert.throws(()=>readRed({...h,freeStats}),/Cyberpunk RED/)
  assert.equal(toggleFreeStats(h),'')
  assert.match(page(h),/role="switch" aria-checked="true"/)
  assert.equal(page(h).match(/min="0" max="10"/g)?.length,9)
  assert.match(page(h),/min="0" max="20"[^>]+id="redStat-ТЕЛО"/)
  assert.doesNotMatch(page(h)+summary(h,calculateRed(h)),/62 очка|\/ 62/)
  for(const stats of [{ИНТ:-1},{СКО:0.5},{РЕФ:11},{ТЕЛО:21},{ТЕЛО:'0'}])
    assert.throws(()=>readRed({...h,stats:{...h.stats,...stats}}),/Cyberpunk RED/)
  assert.throws(()=>readRed({...h,skills:{...h.skills,Атлетика:0}}),/Cyberpunk RED/)
  assert.equal(createRed().freeStats,false)
})

test('RED zero stats survive JSON, PDF values, gear and action calculations',()=>{
  const h=createRed()
  toggleFreeStats(h)
  for(const key of Object.keys(h.stats))h.stats[key]=0
  const d=calculateRed(h)
  assert.deepEqual(d.effective,h.stats)
  assert.deepEqual([d.hp,d.current,d.threshold,d.humanity,d.luck,d.statPoints],[10,10,5,0,0,0])
  assert.equal(d.bases.Атлетика,h.skills.Атлетика)
  const {values}=pdfValues(h)
  for(const key of ['УДЧ','УДЧ1','ЭМП','ЭМП1','ТЕЛО','РЕФ','Человечность'])assert.equal(values[key],0,key)
  assert.equal(values.Пункты_здоровья,10)
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  assert.doesNotMatch(sheet(h,d)+summary(h,d)+page(h),/NaN|undefined|Infinity/)
  assert.equal(changePurchase(h,'sixgun',1),'')
  assert.equal(takeDose(h,'sixgun'),'')
  assert.equal(calculateRed(h).effective.СКО,0)
  assert.equal(calculateRed(h).effective.РЕФ,0)
  assert.deepEqual(readRed(h),h)
})

test('RED free stats on a template retain the roll and refuse a lossy return to standard limits',()=>{
  const h=createFromTemplate({name:'Дым',role:'solo',method:'street',rolls:[5]})
  const creation=structuredClone(h.creation)
  toggleFreeStats(h)
  assert.doesNotMatch(page(h),/data-red-panel="base-stats"/)
  Object.assign(h.stats,{ИНТ:0,ВОЛЯ:10,ТЕЛО:20})
  const d=calculateRed(h)
  assert.equal(d.effective.ТЕЛО,20)
  assert.equal(d.hp,85)
  assert.deepEqual(readRed(h),h)
  const before=structuredClone(h)
  assert.match(toggleFreeStats(h),/ИНТ.*ВОЛЯ.*ТЕЛО/)
  assert.deepEqual(h,before)
  Object.assign(h.stats,{ИНТ:2,ВОЛЯ:8,ТЕЛО:8})
  assert.equal(toggleFreeStats(h),'')
  assert.equal(h.freeStats,false)
  assert.deepEqual(h.creation,creation)
  assert.match(page(h),/data-red-panel="base-stats"/)
  assert.deepEqual(readRed(h),h)
})
