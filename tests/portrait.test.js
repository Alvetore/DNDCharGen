import test from 'node:test'
import assert from 'node:assert/strict'
import {portraitFrame} from '../portrait.js'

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
