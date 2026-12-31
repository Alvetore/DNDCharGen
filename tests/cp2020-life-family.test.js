import test from 'node:test'
import assert from 'node:assert/strict'
import {lifeFamily} from '../cp2020-life-family.js'

// Обычное число означает 1к10, массив [6, грань] — 1к6.
function family(faces,origin,role){
  const labels=[]
  const result=lifeFamily((label,sides=10)=>{
    assert.ok(label&&!labels.includes(label),label)
    const next=faces[labels.length]
    const [expected,value]=Array.isArray(next)?next:[10,next]
    assert.equal(sides,expected,label)
    assert.ok(value>=1&&value<=sides,label)
    labels.push(label)
    return value
  },origin,role)
  assert.equal(labels.length,faces.length)
  assert.doesNotMatch(result,/undefined|null/)
  return result
}

test('Family rating and childhood each cover the ten core results',()=>{
  const ratings=['руководители','менеджеры','техники','Номадов','Пиратский','банда','лорды','Беднота','бездомные','аркологии']
  const childhood=['улице','пригороде','переездах','ветхом','квартале','Боевой зоны','поселении','аркологии','пиратов','ферме']
  for(let n=1;n<=10;n++){
    const result=family([n,6,7,n,8])
    assert.ok(result.split('\n')[0].includes(ratings[n-1]))
    assert.ok(result.includes('Оба родителя живы.'))
    assert.ok(result.includes('С семьёй всё в порядке.'))
    assert.ok(result.split('\n')[3].includes(childhood[n-1]))
    assert.match(result,/Единственный ребёнок/)
  }
})

test('Parental mishap and family tragedy are independent optional rolls',()=>{
  const parents=['войне','несчастного случая','убили','память','неизвестно','скрываются','родственникам','улица','отказались','продали']
  const tragedy=['предательства','управление','изгнали','тюрьме','исчезла','по заказу','заговором','разбросало','вражда','долг']
  for(let n=1;n<=10;n++){
    const result=family([1,7,n,6,n,1,10])
    assert.ok(result.split('\n')[1].includes(parents[n-1]))
    assert.ok(result.split('\n')[2].includes(tragedy[n-1]))
  }
  assert.match(family([1,1,1,9,1,9]),/Оба родителя живы\.\nСемейная вражда/)
  assert.match(family([1,10,3,10,1,9]),/Родителей убили\.\nС семьёй всё в порядке/)
})

test('Core siblings use 1–7 children, no extra rolls on 8–10, even brothers and odd sisters',()=>{
  for(let face=1;face<=10;face++){
    const count=face<=7?face:0
    const rolls=Array.from({length:count},(_,i)=>[i+1,5,1]).flat()
    const result=family([4,1,8,1,face,...rolls])
    const lines=result.split('\n').slice(5)
    assert.equal(lines.length,count)
    for(const [i,line] of lines.entries())assert.match(line,i%2?/Старший брат/:/Старшая сестра/)
  }
})

test('Each sibling gets an independent age and one attitude per pair of faces',()=>{
  const attitudes=['недолюбливает меня','любит меня','относится ко мне нейтрально','считает меня героем','ненавидит меня']
  for(let n=1;n<=10;n++){
    const [brother,sister]=family([2,1,10,4,2,10,n,n,9,n,n]).split('\n').slice(5)
    const attitude=attitudes[Math.floor((n-1)/2)]
    assert.ok(brother.endsWith(attitude)&&sister.endsWith(attitude))
    assert.match(brother,n<=5?/Старший брат/:n<=9?/Младший брат/:/Брат-близнец/)
    assert.match(sister,n<=5?/Старшая сестра/:n<=9?/Младшая сестра/:/Сестра-близнец/)
  }
})

test('European rating keeps the core title unless its own rule replaces it',()=>{
  for(const origin of ['core','europe']){
    for(const rating of [1,2,3]){
      for(const extra of [1,4,5,6]){
        const result=family([rating,[6,extra],6,7,1,[6,5]],origin)
        assert.match(result,extra>=5?/Комиссионер/:/Корпоративные/)
      }
    }
    assert.match(family([9,1,7,1,[6,6]],origin),/Городской безработный/)
    assert.match(family([8,1,7,1,[6,6]],origin),origin==='core'?/Городской безработный/:/Беднота/)
  }
})

test('Only ordinary European families use 1к6 for the number of siblings',()=>{
  for(const [i,count] of [1,1,2,3,0,0].entries()){
    const rolls=Array(count).fill([2,9,7]).flat()
    const result=family([6,1,7,3,[6,i+1],...rolls],'core','solo')
    assert.equal(result.split('\n').slice(5).length,count)
  }
  for(const [rating,role] of [[4,'solo'],[5,'solo'],[7,'nomad']]){
    const result=family([rating,1,7,3,7,...Array(7).fill([1,2,3]).flat()],'europe',role)
    assert.match(result,/Братья и сёстры · 7/)
  }
})
