import test from 'node:test'
import assert from 'node:assert/strict'
import {markets} from '../red-black-markets.js'
import {prepareRedGuide} from '../red-guide.js'
import {market,marketBooks} from '../red-market.js'
import {lifestyles} from '../red-housing.js'
import {article} from '../views.js'
import {findEntries} from '../book.js'

const guide=prepareRedGuide()
const get=id=>guide.book.get('red/7/market'+id)
test('RED · Black Chrome markets use individual invitations, maps and clickable offers at every matching stand',()=>{
  assert.deepEqual(Object.keys(markets),['A','B','C','D','E','F'])
  const index=get('Stands')
  assert.equal(index.cellLinks.size,6)
  for(const [letter,name] of Object.entries(markets)){
    const e=get(letter),html=article(e.key)
    assert.equal(e.name,name)
    assert.equal(index.cellLinks.get(name),e.key)
    assert.ok(findEntries(7,name,{source:marketBooks.black,group:'Ночные рынки'},new Set(),guide).includes(e))
    for(const field of ['Код рынка','Хозяин','Где','Когда','План'])assert.ok(e.fields[field])
    assert.match(e.full,/Как попасть\n.+\nКак торговать\n.+\nОхрана\n.+/)
    assert.equal(html.match(/<table>/g)?.length,2)
    const rows=e.full.split('Стенд\tТовар\tЦена\n')[1].split('\n')
    assert.equal(rows.length,e.cellLinks.size)
    for(const row of rows){
      const [stand,title,price]=row.split('\t')
      assert.equal(stand[0],letter)
      assert.match(price,/ eb$/)
      const key=e.cellLinks.get(title)
      assert.equal(guide.book.get(key).name,title)
      assert.ok(html.includes('data-value="'+key+'"'),title)
      assert.ok(e.full.includes('\n'+stand+'\t'))
    }
    for(const row of market){
      const listed=row.choices.some(item=>item.stand?.split('/').some(s=>s.startsWith(letter)))
      const present=[...e.cellLinks.values()].some(key=>key.endsWith('/'+row.id)||key==='red/14/vehicle-'+row.id)
      assert.equal(present,listed,letter+' · '+row.id)
    }
  }
  assert.match(get('B').full,/четырьмя гостями/)
  assert.match(get('C').full,/ниже 6/)
  assert.match(get('D').full,/не выше 8/)
  assert.match(get('E').full,/500 покупателей/)
  assert.match(get('F').full,/52 подписанные/)
})
test('RED · Black Chrome street contacts and monthly benefits use existing skills and costs',()=>{
  const search=get('Search'),living=get('Lifestyle')
  assert.match(search.full,/КРУТ \+ Опыт на улицах \+ 1к10/)
  assert.deepEqual([...search.full.matchAll(/\t(\d+)\n/g)].map(m=>Number(m[1])),[15,17,21,24])
  assert.equal(article(living.key).match(/<table>/g).length,2)
  for(const [name,price] of Object.values(lifestyles)){
    const text=name+' · '+price.toLocaleString('ru-RU')+' eb'
    assert.equal(living.full.split(text).length-1,2)
  }
  for(const id of ['Supply','Search','Lifestyle','Local']){
    const e=get(id)
    assert.equal(e.group,'Экономика')
    assert.deepEqual(e.source,[marketBooks.black])
    assert.ok(e.related.every(key=>guide.book.has(key)))
  }
})
