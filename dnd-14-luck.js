import {is14} from './dnd-14.js'
import {d20Test,sign} from './rules.js'
import {button,esc,info} from './views.js'

function available(h,d){
  if(!is14(h)||!d.classic)return 0
  const pool=d.resources.find(r=>r.key==='featLucky')
  return pool&&pool.max-pool.left===(h.spent.featLucky||0)?pool.left:0
}

const die=[{count:1,sides:20,label:'Везунчик'}]
const valid=face=>Number.isInteger(face)&&face>=1&&face<=20
const keepButton=text=>'<button type="button" class="primary wide" data-keep>'+esc(text)+'</button>'

// Keep the action that started the roll mounted until the chosen d20 is known.
function chooseDie(title,choices,original,finish){
  const dialog=document.createElement('dialog')
  dialog.id='diceChoice'
  dialog.setAttribute('aria-labelledby','diceTitle')
  dialog.innerHTML=`<div class="modalBar"><h2 id="diceTitle">${esc(title)}</h2></div>
    <div class="modalBody stack"><b>Везунчик · выберите к20</b>
    <small>Потрачено 1 очко удачи. При закрытии останется исходный результат.</small>
    ${choices.map(({label,face},i)=>'<button type="button" '+(face===original?'class="picked" data-cancel':'')+' data-index="'+i+'">'+esc(label)+'</button>').join('')}</div>`
  const pick=face=>{
    if(!dialog.open)return
    dialog.close()
    dialog.remove()
    finish(face)
  }
  dialog.oncancel=e=>{e.preventDefault();pick(original)}
  for(const item of dialog.querySelectorAll('[data-index]'))item.onclick=()=>pick(choices[item.dataset.index].face)
  document.body.append(dialog)
  dialog.showModal()
}

function draw(h,d,title,left,{askDice,save},offer,onDraw){
  let closed=false
  const keep=offer.keep&&(()=>{
    if(closed)return
    closed=true
    offer.keep()
  })
  askDice(title+' · Везунчик',die,next=>{
    if(closed||available(h,d)!==left)return
    closed=true
    const extra=next(20)
    if(!valid(extra))return
    h.spent.featLucky=(h.spent.featLucky||0)+1
    save()
    onDraw(extra)
  },false,{html:offer.html,keep})
}

export function luckyTest14(h,d,label,test,next,done,tools){
  const left=available(h,d)
  if(!left||next.portent14)return done(next)
  // Replay the original dice, including the halfling reroll and all bonus dice.
  // Only the final callback can affect HP, concentration or attack resources.
  const values=[]
  const check=d20Test(d,test.kind,test.key,(...args)=>{
    const value=next(...args)
    values.push(value)
    return value
  })
  if(check.autoFail)return done(next)
  const replay=luck=>{
    let i=0
    return Object.assign(()=>values[i++],{lucky14:luck})
  }
  let finished=false
  const finish=luck=>{
    if(finished)return
    finished=true
    done(replay(luck))
    if(luck)tools.refresh()
  }
  const offer={
    html:info('к20',check.rolls.join(' / ')+' '+sign(check.modifier))+
      (check.notes.length?'<small>'+esc(check.notes.join(' · '))+'</small>':'')+
      keepButton('Оставить результат · '+check.total)+
      '<small>Или потратьте 1 очко удачи из '+left+' на дополнительный к20. Бонусы сохранятся.</small>',
    keep:()=>finish()
  }
  draw(h,d,label,left,tools,offer,extra=>{
    const choose=(value,rerolled=false)=>{
      if(finished||!valid(value))return
      const luck={extra:value,rerolled}
      const choices=[...check.rolls,value].map((face,i)=>{
        const result=d20Test(d,test.kind,test.key,replay({...luck,face}))
        return {face,label:(i===check.rolls.length?'Везунчик':'Исходный')+' · к20 '+face+' → '+result.total+
          (result.critical?' · критический успех':result.miss?' · промах':'')}
      })
      const show=tools.choose||chooseDie
      show(label,choices,check.face,face=>{
        if(choices.some(c=>c.face===face))finish({...luck,face})
      })
    }
    if(extra===1&&d.r.id==='halfling'&&!values.slice(0,check.rolls.length).includes(1)){
      return tools.askDice('Удача полурослика · переброс единицы',die,roll=>choose(roll(20),true),false,
        {html:keepButton('Оставить 1 на дополнительном к20'),keep:()=>choose(1)})
    }
    choose(extra)
  })
}

export function luckyDefense14(h,d,key,target,tools){
  const left=available(h,d),title='Везунчик · атака по вам'
  if(!left||target.disabled||target.isConnected===false)return
  if(key==='open')return tools.show(title,`<form class="stack">
    <label class="field">к20 нападающего без модификаторов<input type="number" name="enemy" inputmode="numeric" min="1" max="20" required></label>
    <small>До объявления исхода атаки. Если оба участника тратят очко удачи, дополнительные к20 отменяют друг друга.</small>
    ${button('lucky14','Потратить 1 из '+left+' и бросить к20','dices','primary','draw')}</form>`)
  const input=target.form?.elements.enemy
  if(key!=='draw'||!input?.reportValidity()||!valid(input.valueAsNumber))return
  const original=input.valueAsNumber
  draw(h,d,title,left,tools,{},extra=>{
    const show=tools.choose||chooseDie
    show(title,[{face:original,label:'Нападающий · к20 '+original},{face:extra,label:'Везунчик · к20 '+extra}],original,face=>{
      if(face!==original&&face!==extra)return
      tools.refresh()
      tools.show(title,info('Выбран к20',face)+'<p>Примените модификаторы нападающего к этой кости. Потрачено 1 очко удачи.</p>')
    })
  })
}
