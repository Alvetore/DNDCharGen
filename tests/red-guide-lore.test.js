import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {ALL,findEntries} from '../book.js'
import {prepareRedGuide} from '../red-guide.js'
import {article} from '../views.js'
import {agentItems} from '../red-lore.js'

const guide=prepareRedGuide()
const entries=[...guide.book.values()]
const card=key=>guide.book.get('red/'+key)

test('RED · every reader entry has a distinct description or a marked play example',()=>{
  assert.equal(new Set(entries.map(e=>e.type)).size,15)
  for(const entry of entries){
    const {key,lore,brief,full,loreExample}=entry
    assert.ok(lore?.trim(),key)
    assert.notEqual(lore,brief,key)
    assert.notEqual(lore,full,key)
    assert.doesNotMatch(lore,/[\x00-\x09\x0b-\x1f\u00ad\ufffd▶◀]|[а-яё]- [а-яё]|\.{5}/,key)
    const html=article(key)
    assert.equal(html.match(/class="expanded redLore" open/g)?.length,1,key)
    assert.equal(html.includes('<span>Пример в игре</span>'),loreExample,key)
  }
  for(const [agent,item] of Object.entries(agentItems)){
    const a=guide.book.get(agent),b=guide.book.get(item)
    assert.equal(a.lore,b.lore,agent)
    assert.equal(a.loreExample,b.loreExample,agent)
    assert.equal(a.publication,b.publication,agent)
  }
})

test('RED · role voices, arcana epigraphs and skill benchmarks remain separate from mechanics',()=>{
  for(const e of entries.filter(e=>e.type===0)){
    assert.match(e.lore,/^«.+»\n— .+\n.+/,e.key)
    assert.match(article(e.key),/<blockquote>.*<\/blockquote>.*Правила и параметры/s,e.key)
  }
  assert.match(article('red/0/rockerboy'),/Фоти, рокербой/)
  assert.match(card('2/VIII · Сила').lore,/Сила наполняет удар/)
  assert.match(card('2/XXI · Мир').lore,/Мир даёт/)
  for(const e of entries.filter(e=>e.type===4)){
    assert.deepEqual(e.lore.match(/При основе \d+/g),['При основе 10','При основе 14','При основе 18'],e.key)
    assert.equal(article(e.key).match(/class="redSkillBase"/g)?.length,3,e.key)
  }
  assert.match(article('red/8/Кендо'),/Путь меча.*Правила и параметры.*Разрез пули.*стр\. 68\./s)
  assert.match(card('6/acpa-rat').publication,/стр\. 281$/)
  assert.match(card('11/night').publication,/366 \/ Interface Kr45n1y · стр\. 117$/)
  assert.match(card('11/skillChip').publication,/365 \/ Interface Kr45n1y · стр\. 66–73$/)
  assert.match(card('13/program-worm').lore,/Золотой механический червь/)
  assert.match(card('14/fleet').lore,/кочев/)
  assert.ok(card('5/body.8').loreExample)
})

test('RED · free text search includes narrative and the handbook omits the duplicate synopsis',()=>{
  const results=findEntries(ALL,'царапин на дверных ручках',{},new Set(),guide)
  assert.deepEqual(results.map(e=>e.key),['red/4/Восприятие'])
  const handbook=card('12/guideEdge'),html=article(handbook.key)
  assert.match(html,/Максимум Майк/)
  assert.match(card('12/guideCharter').lore,/провокационными рекламными кампаниями/)
  assert.ok(!html.includes(handbook.full))
  assert.doesNotMatch(html,/Правила и параметры/)
  assert.match(article('red/5/Критическая травма'),/Пример в игре.*Правила и параметры.*<table>/s)
})

test('RED · narrative is plain text and cannot introduce markup into a quote, skill or paragraph',()=>{
  const entry=card('4/Восприятие'),original=entry.lore
  try{
    entry.lore='«<img>»\n— <b>Автор</b>\nПри основе 10 <script>\n<p>Рассказ</p>'
    const html=article(entry.key)
    assert.match(html,/«&lt;img&gt;».*&lt;b&gt;Автор.*&lt;script&gt;.*&lt;p&gt;Рассказ/s)
    assert.doesNotMatch(html,/<script>|<b>Автор|<p>Рассказ/)
  }finally{entry.lore=original}
})

test('RED · all narrative files are in the offline manifest',()=>{
  const manifest=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
  for(const suffix of ['','-edge','-interface','-equipment'])assert.ok(manifest.includes("'red-lore"+suffix+".js'"))
})
