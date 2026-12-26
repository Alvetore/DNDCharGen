import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {wowSpells} from '../dnd-career.js'
import {article} from '../views.js'

test('all 16 Evoker spells show their effects and slot scaling in the offline reader',()=>{
  const expected=[
    [15556,1,/30 фт.*2к6.*10 фт.*до конца/, '+1к6'],
    [15558,6,/30 фт.*7к8.*1 минуту.*20 фт.*вдвое меньше/],
    [15560,3,/КЗ на 1.*рукопашной.*1к8/, '+1 чешуйка'],
    [15561,4,/60 фт.*5 фт.*раз за ход.*1к10/s],
    [15562,2,/15 фт.*2к6/, '+2к6'],
    [15563,5,/60 фт.*5 фт.*5к4.*раз за ход/s],
    [15564,1,/10 фт.*до конца.*1к4/i],
    [15565,4,/20 фт.*6к8.*гор.*1к8/s, '+1к8'],
    [15566,3,/конце каждого.*10 фт.*5 хитов.*20 хитов/, '+5 к запасу'],
    [15567,2,/20 фт.*3к8.*труднопроходимой.*до конца/s, '+1к8'],
    [15568,7,/120 фт.*10 фт.*12к6.*телепорт.*5 фт/s],
    [15571,5,/120 фт.*60 фт.*исходной.*5 фт/],
    [15572,1,/2к6.*2к8.*9-го — пять/s, '+1 цель за каждые 2 уровня'],
    [15573,5,/10к8.*КЗ.*на 2.*до начала/, '+1к8'],
    [15574,4,/реакцию.*4к8.*4к8.*1к8/s],
    [15575,4,/1к12.*3к8.*падает.*труднопроходимой/s, '+1к12 дробящего']
  ]
  const list=wowSpells.filter(s=>s.classes.includes('Пробудитель'))
  assert.equal(list.length,expected.length)
  for(const [number,level,effect,scale] of expected){
    const spell=list.find(s=>parseInt(s.id)===number)
    assert.equal(spell?.level,level,String(number))
    const e=book.get('spells/'+spell.id)
    assert.match(e.full,effect,e.key)
    const summary=e.fields['Числовые эффекты']
    if(scale){
      assert.ok(summary.includes(scale),e.key)
      assert.ok(summary.includes('ячейки выше '+level+'-го'),e.key)
    }else assert.doesNotMatch(summary,/ячейки выше/,e.key)
    const html=article(e.key)
    assert.ok(html.includes(summary),e.key)
    assert.ok(html.includes('https://next.dnd.su/'+e.key+'/'),e.key)
    for(const k of e.related)assert.ok(book.has(k),e.key+' → '+k)
  }
})
