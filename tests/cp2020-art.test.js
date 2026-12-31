import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {cpGuide} from '../cp2020-book.js'
import {cpArticleArt,cpCover} from '../cp2020-guide-art.js'
import {dndGuide} from '../book.js'
import {prepareRedGuide} from '../red-guide.js'
import {article,emptySystem,favoriteArticles,previewArticle,recentArticles,referenceHome,referenceRows} from '../views.js'

const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const entries=[...cpGuide.book.values()]
const art=id=>cpArticleArt(cpGuide.book.get('cp2020/'+id))
const group=prefix=>entries.filter(e=>e.key.startsWith('cp2020/'+prefix))
const grid=name=>name.startsWith('index-')?[2,3]:name==='roles'?[4,3]:[4,4]

function cell(html){
  const match=html.match(/cpArt-([a-z-]+)" style="--x:([\d.]+)%;--y:([\d.]+)%" aria-hidden="true"/)
  assert.ok(match,html)
  const [,sheet,x,y]=match,[cols,rows]=grid(sheet)
  const col=x*(cols-1)/100,row=y*(rows-1)/100
  assert.ok(col>=0&&col<cols&&row>=0&&row<rows,html)
  assert.ok(Math.abs(col-Math.round(col))<0.001&&Math.abs(row-Math.round(row))<0.001,html)
  return sheet+'/'+(Math.round(row)*cols+Math.round(col))
}

test('CP2020 uses its own twelve covers on both guide and character home',()=>{
  const home=referenceHome([],new Set(),cpGuide),start=emptySystem(false,cpGuide)
  for(const [type] of cpGuide.sections.entries()){
    const cover=cpCover(type)
    assert.equal(cell(cover),(type<6?'index-west/':'index-east/')+type%6)
    for(const html of [home,start])assert.ok(html.includes(cover),cpGuide.sections[type])
  }
  for(const guide of [dndGuide,prepareRedGuide()]){
    const first=guide.book.values().next().value
    for(const html of [referenceHome([],new Set(),guide),article(first.key),previewArticle(first.key),
      referenceRows([first],new Set())])assert.doesNotMatch(html,/cpArt|cpCover|cpBrief|cpThumb/)
  }
})

test('CP2020 rows, recents, bookmarks, previews and the reader show the same illustration once',()=>{
  for(const e of entries){
    const pic=cpArticleArt(e),saved=new Set([e.key]),reader=article(e.key)
    assert.ok(pic,e.key)
    for(const html of [referenceRows([e],saved),recentArticles([e.key]),favoriteArticles(saved),previewArticle(e.key),reader]){
      assert.ok(html.includes(pic),e.key)
      assert.equal(html.match(/class="cpArt /g)?.length,1,e.key)
    }
    assert.ok(reader.includes('<span class="cpIllustration">'+pic),e.key)
    if(e.type===5)assert.doesNotMatch(reader,/<small>Предыстория<\/small>/)
    if(reader.includes('data-action="readRelated"'))assert.match(reader,/Связанные статьи/)
  }
  assert.ok(article('cp2020/role/solo',true).includes(art('role/solo')))
  const unknown=cpArticleArt({key:'cp2020/skill/"><script>',type:1})
  assert.equal(cell(unknown),cell(cpCover(1)))
  assert.doesNotMatch(unknown,/script/)
})

test('CP2020 roles keep their portraits across abilities and supplements',()=>{
  const roles=group('role/')
  assert.equal(new Set(roles.map(cpArticleArt)).size,10)
  for(const e of roles)assert.match(cpArticleArt(e),/cpArt-roles/)
  for(const role of roles){
    const id=role.key.split('/').at(-1)
    const ability=entries.find(e=>e.group==='Особая способность'&&e.related.includes(role.key))
    assert.equal(cpArticleArt(ability),cpArticleArt(role),role.key)
    for(const prefix of ['europe/role-','vegas/start-','eurotour/crew-']){
      assert.equal(art(prefix+id),cpArticleArt(role),prefix+id)
    }
  }
})

test('CP2020 city districts, gangs, locations, equipment and adventures have distinct motifs',()=>{
  for(const [prefix,count] of [['nightcity/zone-',25],['nightcity/gang-',36],['greenwar/',10],
    ['vegas/',21],['northwest/',14],['eurotour/',18],['world/',30]]){
    assert.equal(new Set(group(prefix).map(cpArticleArt)).size,count,prefix)
  }
  for(const [key,expected] of Object.entries({
    'nightcity/site-b6-2-1b':'venues/8','nightcity/zone-a3':'city/2','nightcity/gang-black-queens':'street/0',
    'item/c-cybereye':'cyberware/0','item/cb-pacesetter':'chrome/2','item/c-chip-first-aid':'chips/13',
    'item/g-motorcycle':'transport/2','item/net-hammer':'net/4','item/nw-twin-otter':'frontier/6',
    'uk/central-london':'britain/0','europe/moscow':'east/12','eurotour/stage':'business/12'
  }))assert.equal(cell(art(key)),expected,key)
  for(const e of group('item/'))assert.notEqual(cell(cpArticleArt(e)),cell(cpCover(3)),e.key)
})

test('CP2020 uses every atlas cell and bundles the matching local WebP files and module offline',()=>{
  const css=read('cp2020.css').toString(),sw=read('sw.js').toString()
  const images=readdirSync(new URL('../assets/',import.meta.url)).filter(file=>/^cp2020-.*\.webp$/.test(file))
  const used=new Set([...cpGuide.sections.map((_,type)=>cell(cpCover(type))),...entries.map(e=>cell(cpArticleArt(e)))])
  const cells=new Set()
  assert.equal(sw.split("'cp2020-guide-art.js'").length-1,1)
  for(const file of images){
    const name=file.slice('cp2020-'.length,-5),path='assets/'+file,bytes=read(path)
    assert.equal(sw.split("'"+path+"'").length-1,1,path)
    assert.ok(css.includes('.cpArt-'+name+'{background-image:url('+path+')'),path)
    assert.equal(bytes.toString('ascii',0,4),'RIFF',path)
    assert.equal(bytes.toString('ascii',8,16),'WEBPVP8 ',path)
    const [cols,rows]=grid(name),w=bytes.readUInt16LE(26)/cols,h=bytes.readUInt16LE(28)/rows
    assert.ok(w>=256&&h>=256,path)
    assert.equal(w/h,cols===2?9/4:1,path)
    for(let i=0;i<cols*rows;i++)cells.add(name+'/'+i)
  }
  assert.deepEqual(used,cells)
})
