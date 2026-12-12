import test from 'node:test'
import assert from 'node:assert/strict'
import {portraitFrame} from '../portrait.js'
import {species} from '../species.js'
import {createHero,readHero,calculate} from '../rules.js'
import {editHero,summary,sheet,library} from '../views.js'
import {toLss,importFile} from '../lss.js'

test('all species keep their original portrait in old saves and have a second style in every hero view',()=>{
  const faces=new Set()
  for(const [race,r] of species.entries()){
    const saved={...createHero(),race}
    delete saved.portraitStyle
    delete saved.portraitHidden
    const original=readHero(saved)
    assert.equal(original.portraitStyle,['Эльф','Тифлинг','Аасимар','Полуэльф','Полуорк','Дженази','Ченжлинг'].includes(r.name)?'female':'male')
    for(const style of ['male','female']){
      const h=readHero({...saved,portraitStyle:style}),d=calculate(h)
      const art=summary(h,d).match(/<span class="art [^>]+>/)[0]
      assert.equal(art.includes('alternate'),style!==original.portraitStyle,r.name)
      faces.add(art)
      for(const html of [sheet(h,d),sheet(h,d,true),library([['hero',h]],'hero')])assert.ok(html.includes(art),r.name)
      assert.ok(editHero(h).includes(`data-value="${style}" aria-pressed="true"`))
    }
  }
  assert.equal(faces.size,2*species.length)
})

test('native and Long Story Short round trips preserve the selected portrait and the optional photo',()=>{
  const photo='data:image/jpeg;base64,AAAA'
  for(const [portrait,portraitHidden] of [['',false],[photo,false],[photo,true]]){
    const h={...createHero(),portrait,portraitHidden,portraitStyle:'male'}
    for(const file of [h,toLss(h)]){
      const {hero}=importFile(JSON.stringify(file))
      assert.equal(hero.portraitStyle,'male')
      assert.equal(hero.portrait,portrait)
      assert.equal(hero.portraitHidden,portraitHidden)
      assert.equal(summary(hero,calculate(hero)).includes(photo),!!portrait&&!portraitHidden)
    }
  }
  const old=readHero({...createHero(),race:0,portrait:photo,portraitStyle:'invalid'})
  assert.equal(old.portraitStyle,'male')
  assert.ok(summary(old,calculate(old)).includes(photo))
})

test('default portrait retains the centered square, including odd image sizes',()=>{
  assert.deepEqual(portraitFrame({width:700,height:1701}),{left:0,top:500.5,side:700})
  assert.deepEqual(portraitFrame({width:900,height:300}),{left:300,top:0,side:300})
  assert.deepEqual(portraitFrame({width:72,height:72}),{left:0,top:0,side:72})
})

test('zooming in on a face near the top centers the selected point when it fits',()=>{
  const image={width:600,height:1800}
  assert.deepEqual(portraitFrame(image,1,200,125),{left:0,top:0,side:600})
  assert.deepEqual(portraitFrame(image,3,200,125),{left:100,top:25,side:200})
})

test('dragging past either edge never leaves blank space in a portrait',()=>{
  for(const image of [{width:360,height:1080},{width:1080,height:360},{width:360,height:360}]){
    for(const zoom of [1,2.4,6]){
      const side=360/zoom
      assert.deepEqual(portraitFrame(image,zoom,-50,-20),{left:0,top:0,side})
      assert.deepEqual(portraitFrame(image,zoom,2000,3000),{left:image.width-side,top:image.height-side,side})
    }
  }
})
