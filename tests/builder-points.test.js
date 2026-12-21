import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate,createHero,points,readHero,scoreChoices,standard} from '../rules.js'
import {jobCatalog} from '../dnd-career.js'
import {editor,pointMoves} from '../views.js'
import '../pf2-book.js'
import {createPF,calculatePF,editPF,readPF} from '../pf2.js'
import {attributes} from '../pf2-data.js'
import {modifiers} from '../pf2-advance.js'
import * as pf from '../pf2-views.js'

const scores=h=>editor(h,calculate(h),{step:3})
const buttons=(html,action)=>[...html.matchAll(new RegExp('<button [^>]*data-action="'+action+'"[^>]*>','g'))].map(m=>m[0])

test('D&D and WoW only offer affordable increases, including the two-point steps',()=>{
  for(const wow of [false,true]){
    const h={...createHero(),wow,job:0,race:0,mode:'buy',scores:[13,15,15,11,8,8]}
    assert.equal(points(h.scores),26)
    assert.equal(scoreChoices(h,0).at(-1),13)
    assert.equal(scoreChoices(h,3).at(-1),12)
    const controls=buttons(scores(h),'scorePoint')
    assert.equal(controls.length,12)
    assert.match(controls[1],/disabled/)
    assert.doesNotMatch(controls[7],/disabled/)
    assert.match(controls[8],/disabled/)
    h.scores=[15,15,15,8,8,8]
    assert.equal(points(h.scores),27)
    assert.deepEqual(scoreChoices(h,4),[8])
    assert.ok(buttons(scores(h),'scorePoint').filter((_,i)=>i%2).every(b=>b.includes('disabled')))
  }
})

test('D&D keeps automatic scores fixed, offers distinct rolled values and preserves manual entry',()=>{
  const h=createHero()
  for(const mode of ['auto','phb']){
    h.mode=mode
    assert.equal(buttons(scores(h),'scorePoint').length,0)
  }
  h.mode='standard'
  assert.deepEqual(scoreChoices(h,0),[...standard].reverse())
  h.mode='roll'
  h.scores=[12,10,9,10,12,16]
  assert.deepEqual(scoreChoices(h,0),[9,10,12,16])
  h.mode='manual'
  h.scores=[1,30,9,10,12,16]
  const html=scores(h),controls=buttons(html,'scorePoint')
  assert.equal((html.match(/<input type="number" inputmode="numeric"/g)||[]).length,6)
  assert.match(controls[0],/disabled/)
  assert.match(controls[3],/disabled/)
  assert.deepEqual(readHero(h).scores,h.scores)
})

test('D&D can move class skills and expertise without replacing fixed skills or imported lists',()=>{
  const h=createHero()
  h.job=jobCatalog(h).findIndex(c=>c.id==='rogue')
  const d=calculate(h),moves=pointMoves(h,d)
  for(const key of ['choices.class0','choices.expert0']){
    const m=moves.find(m=>m.key===key)
    assert.ok(m)
    const copy=structuredClone(h)
    copy.choices[key.split('.')[1]]=m.to
    const result=calculate(copy)
    assert.equal(result.skillBonus[m.to],d.skillBonus[m.to]+d.pb)
    assert.equal(result.skillBonus[m.from],d.skillBonus[m.from]-d.pb)
    assert.ok(d.prof.fixed.every(k=>result.prof.trained.includes(k)))
    assert.deepEqual(result.prof.known,d.prof.known)
    assert.deepEqual(result.prof.toolList,d.prof.toolList)
  }
  h.adjustments={trained:d.prof.trained,expert:d.prof.expert}
  assert.deepEqual(pointMoves(h,calculate(h)),[])
})

test('PF2e transfers just one boost at a time and shows half boosts without adding them to checks',()=>{
  const h=createPF()
  editPF(h,'level',5)
  const d=calculatePF(h),moves=pf.pointMoves(h,d,3)
  assert.equal(d.mods[0],4)
  assert.match(pf.editor(h,d,{step:3}),/\+4 ½/)
  assert.ok(moves.some(m=>m.key.startsWith('advances.5.')))
  const count=hero=>[...hero.folk,...hero.origin,hero.key,...hero.free,...hero.advances[5]].sort()
  for(const move of moves){
    const copy=structuredClone(h),before=count(h)
    editPF(copy,move.key,move.value)
    before[before.indexOf(attributes.indexOf(move.from))]=attributes.indexOf(move.to)
    assert.deepEqual(count(copy),before.sort())
    assert.ok(modifiers(copy,d.folk)[move.value]>modifiers(h,d.folk)[move.value])
  }
  for(const step of [2,5])assert.equal(buttons(pf.editor(h,d,{step}),'level').length,2)
})

test('PF2e moves starting training or expertise without displacing locked skills and custom Lore',()=>{
  const h=createPF()
  editPF(h,'trained.0','Знание · Старая гавань')
  const moves=pf.pointMoves(h,calculatePF(h),4)
  assert.ok(moves.length)
  assert.ok(moves.every(m=>h.trained.includes(m.from)&&!m.from.startsWith('Знание')&&m.to!=='Атлетика'))
  editPF(h,moves[0].key,moves[0].to)
  assert.ok(h.trained.includes(moves[0].to))
  assert.ok(readPF(h).trained.includes('Знание · Старая гавань'))
  editPF(h,'profession','rogue')
  editPF(h,'level',2)
  const expert=pf.pointMoves(h,calculatePF(h),4).find(m=>m.key==='expert')
  editPF(h,expert.key,expert.to)
  const {ranks}=calculatePF(h).advanced
  assert.equal(ranks[expert.from],1)
  assert.equal(ranks[expert.to],2)
})

test('PF2e respects later increases, automatic training and level caps when spending a free slot',()=>{
  const h=createPF()
  const moves=()=>pf.pointMoves(h,calculatePF(h),4)
  const add=skill=>moves().find(m=>!m.from&&m.to===skill)
  editPF(h,'level',5)
  assert.equal(add('Атлетика').key,'increases.3')
  assert.equal(add(h.skilled),undefined)
  editPF(h,'increases.5','Атлетика')
  assert.equal(add('Атлетика'),undefined)
  editPF(h,'level',7)
  const raise=add('Атлетика')
  assert.equal(raise.key,'increases.7')
  editPF(h,raise.key,raise.to)
  assert.deepEqual(h.increases,{5:'Атлетика',7:'Атлетика'})
  assert.equal(calculatePF(h).advanced.ranks.Атлетика,3)
  const last=moves().filter(m=>m.from==='Атлетика'&&!m.to).at(-1)
  editPF(h,last.key,last.to)
  assert.deepEqual(readPF(h).increases,{5:'Атлетика'})
})
