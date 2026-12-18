import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pfGuide} from '../pf2-book.js'
import {peoples,classes} from '../pf2-play.js'
import {sprite,standardPortrait,portrait} from '../views.js'
import {createPF,readPF,calculatePF,editPF} from '../pf2.js'
import {advancePicker,filterAdvances,sheet,editor} from '../pf2-views.js'

test('selecting an ancestry marks it without rearranging the 54 cards',()=>{
  const h=createPF()
  const expected=Object.keys(peoples).sort((a,b)=>peoples[a].name.localeCompare(peoples[b].name,'ru'))
  for(const key of [expected.at(-1),expected[24],expected[0]]){
    editPF(h,'ancestry',key)
    const cards=[...editor(h,calculatePF(h),{step:0}).matchAll(/data-action="pfFolk" data-value="([^"]+)" aria-pressed="(true|false)"/g)]
    assert.deepEqual(cards.map(m=>m[1]),expected)
    assert.deepEqual(cards.filter(m=>m[2]==='true').map(m=>m[1]),[key])
  }
})

test('PF2 guide and builder share 108 distinct ancestry portraits and 29 distinct class portraits',()=>{
  const serviceWorker=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
  for(const name of ['pf2-folk-5','pf2-classes']){
    const file='assets/'+name+'.webp'
    assert.ok(serviceWorker.includes("'"+file+"'"))
    assert.equal(readFileSync(new URL('../'+file,import.meta.url)).toString('ascii',8,12),'WEBP')
  }
  const folk=new Set(),jobs=new Set()
  for(const p of Object.values(peoples)){
    assert.equal(pfGuide.book.get('pf/'+p.ref).art,p.art)
    for(const mode of ['male','female'])folk.add(standardPortrait(p.art,mode))
  }
  for(const c of Object.values(classes)){
    assert.equal(pfGuide.book.get('pf/'+c.ref).classArt,c.art)
    jobs.add(sprite(c.art,'classes'))
  }
  assert.equal(folk.size,108)
  assert.equal(jobs.size,29)
  for(const cell of [...folk,...jobs])assert.doesNotMatch(cell,/NaN|undefined|:-/)
})

test('switching default portraits preserves an uploaded portrait on the sheet and in print',()=>{
  const photo='data:image/jpeg;base64,QUJD'
  const h=readPF({...createPF(),portrait:photo,portraitHidden:true,portraitStyle:'female'})
  editPF(h,'ancestry','shoony')
  assert.match(portrait(h),/pf2-folk-5.*--x:100%;--y:100%/)
  const saved=readPF(JSON.parse(JSON.stringify(h)))
  assert.equal(saved.portrait,photo)
  saved.portraitHidden=false
  for(const paper of [false,true])assert.ok(sheet(saved,calculatePF(saved),paper).includes(photo))
})

test('a newly eligible dedication remains selectable under the blocked filter until the next search',()=>{
  const h=createPF(),id='db/LlV0KHIebzdczgyD'
  editPF(h,'level',5)
  const picker=()=>advancePicker(h,calculatePF(h),'classFeat2')
  assert.ok(picker().includes('deity.classFeat2.'+id))
  editPF(h,'deity','db/fTJLgTfEMZreJ19r')
  assert.ok(picker().includes('data-value="classFeat2.'+id+'"'))
  const row={dataset:{advance:id,state:'review'},classList:{add(){},remove(){}}}
  const count={},empty={},list={}
  const fields={'[data-advance-filter]':{value:'blocked',dataset:{custom:'1'}},
    '[data-advance-kind]':{value:'Посвящение'},'#advanceCount':count,'#advanceEmpty':empty,'.pfSpellList':list}
  const input={value:'Посвящение',parentElement:{querySelector:q=>fields[q],querySelectorAll:()=>[row]}}
  filterAdvances(input,row)
  assert.equal(row.hidden,false)
  assert.match(count.textContent,/вне фильтра/)
  assert.equal(empty.hidden,true)
  filterAdvances(input)
  assert.equal(row.hidden,true)
  assert.equal(empty.hidden,false)
})
