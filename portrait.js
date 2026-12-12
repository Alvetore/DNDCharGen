// The focus can be close to an edge. Keep it when zooming, even if the
// largest square has to sit further in from that edge.
export function portraitFrame({width,height},zoom=1,x=width/2,y=height/2){
  const side=Math.min(width,height)/zoom
  const start=(focus,size)=>Math.max(0,Math.min(focus-side/2,size-side))
  return {left:start(x,width),top:start(y,height),side}
}

export async function cropPortrait(dialog,bitmap){
  const {width,height}=bitmap
  const stage=dialog.querySelector('.cropStage')
  const image=stage.querySelector('.cropImage')
  const source=image.querySelector('canvas')
  const ring=image.querySelector('.cropRing')
  const zoom=dialog.querySelector('input')
  const output=dialog.querySelector('output')
  const portrait=dialog.querySelector('.portrait')
  const ctx=portrait.getContext('2d')
  // Only the overview is scaled down. Always sample the portrait from the original.
  const scale=960/Math.max(width,height)
  source.width=Math.max(1,Math.round(width*scale))
  source.height=Math.max(1,Math.round(height*scale))
  source.getContext('2d').drawImage(bitmap,0,0,source.width,source.height)

  let x,y,frame
  function draw(){
    const factor=zoom.valueAsNumber/100
    output.value=zoom.value+'%'
    zoom.setAttribute('aria-valuetext',output.value)
    frame=portraitFrame(bitmap,factor,x,y)
    const {left,top,side}=frame
    ring.style.left=100*left/width+'%'
    ring.style.top=100*top/height+'%'
    ring.style.width=100*side/width+'%'
    ring.style.height=100*side/height+'%'
    ctx.fillStyle='#151b27'
    ctx.fillRect(0,0,portrait.width,portrait.height)
    ctx.drawImage(bitmap,left,top,side,side,0,0,portrait.width,portrait.height)
  }
  function move(cx,cy){
    x=Math.max(0,Math.min(cx,width))
    y=Math.max(0,Math.min(cy,height))
    draw()
  }
  function reset(){
    zoom.value=100
    move(width/2,height/2)
  }
  zoom.oninput=draw
  dialog.querySelector('[data-action=resetCrop]').onclick=reset
  reset()

  const pointers=new Map()
  let drag,pinch
  function point(e){
    const rect=image.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*width/rect.width,y:(e.clientY-rect.top)*height/rect.height}
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  // Chromium can treat a fast drag as a fling and swallow the next button tap.
  stage.addEventListener('touchmove',e=>e.preventDefault(),{passive:false})
  stage.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return
    stage.setPointerCapture(e.pointerId)
    const p=point(e)
    pointers.set(e.pointerId,p)
    if(pointers.size===2){
      pinch={span:distance(...pointers.values()),zoom:zoom.valueAsNumber}
      drag=null
      return
    }
    // Pinching also works in the margins of a tall image. Wait for a tap
    // or a drag before changing focus so the first finger cannot move it.
    if(!image.contains(e.target))return
    const center={x:frame.left+frame.side/2,y:frame.top+frame.side/2}
    const inside=distance(p,center)<=frame.side/2
    drag={start:p,from:inside?center:p,tap:true}
  }
  stage.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return
    const p=point(e)
    pointers.set(e.pointerId,p)
    if(pointers.size===2){
      if(pinch.span)zoom.value=pinch.zoom*distance(...pointers.values())/pinch.span
      draw()
    }else if(drag){
      if(drag.tap&&distance(p,drag.start)<width*3/image.clientWidth)return
      drag.tap=false
      move(drag.from.x+p.x-drag.start.x,drag.from.y+p.y-drag.start.y)
    }
  }
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
    if(!pointers.delete(e.pointerId))return
    if(e.type==='pointerup'&&drag?.tap)move(drag.start.x,drag.start.y)
    drag=null
  }
  stage.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(!delta)return
    e.preventDefault()
    const step=frame.side/(e.shiftKey?5:50)
    move(frame.left+frame.side/2+step*delta[0],frame.top+frame.side/2+step*delta[1])
  }
  dialog.returnValue=''
  dialog.showModal()
  await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}))
  if(dialog.returnValue==='save')return portrait.toDataURL('image/jpeg',.9)
}
