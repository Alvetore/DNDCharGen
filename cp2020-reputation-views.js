import {button,esc,icon,option} from './views.js'
import {calculateCP} from './cp2020.js'
import {reputationLevels,recognized,repBase,facedown,changeRival,readFame} from './cp2020-reputation.js'

const field=(root,key)=>root.querySelector('[data-rep="'+key+'"]')
const select=(key,label,min,current,disabled=false)=>`<label class="field"><span>${label}</span>
  <select data-rep="${key}" ${disabled?'disabled':''}>
    ${disabled?option(current,current,current):Array.from({length:11-min},(_,i)=>option(i+min,i+min,current)).join('')}
  </select></label>`
const die=label=>({count:1,sides:10,label})

function side(id,{cool,reputation,coward},locked=false){
  return `<div class="cpPair">
    ${select(id+'Cool','КРУТ',1,cool,locked)}
    ${select(id+'Rank','Репутация',0,reputation)}
    </div><label class="euCheck"><input data-rep="${id}Coward" type="checkbox" ${coward?'checked':''}>Репутация труса</label>`
}
function participant(root,id){
  const value=name=>field(root,id+name)
  return {cool:Number(value('Cool').value),reputation:Number(value('Rank').value),coward:value('Coward').checked}
}
const breakdown=(who,face)=>who.total!==undefined?'заданный итог '+who.total:
  (who.base??(who.cool+(who.coward?' − ':' + ')+who.reputation))+' + 1к10 ('+face+')'

// Результат у Рефери остаётся внутри конкретной сцены. На листе только
// явное решение после поражения позволяет добавить имя в список соперников.
function duelControls(foe){
  const opponent=foe.total!==undefined?'Итог соперника · '+foe.total:
    foe.base!==undefined?'Соперник · '+foe.base+' + 1к10':'<b>Соперник</b>'+side('foe',foe)
  return `${opponent}
    <small data-rep="formula"></small>
    <button type="button" class="primary" data-rep="duel">${icon('dices')}Противостояние</button>
    <div role="status" data-rep="result"></div>`
}
function bindDuel(root,foe,askDice){
  const get=key=>field(root,key)
  const opponent=()=>get('foeCool')?participant(root,'foe'):foe
  const fixed=foe.total!==undefined
  const groups=[die('Герой')]
  if(!fixed)groups.push(die('Соперник'))
  get('duel').onclick=()=>{
    const a=participant(root,'hero'),b=opponent()
    askDice('Противостояние',groups,roll=>{
      const face=roll(10),other=fixed?undefined:roll(10)
      const {total,opposingTotal,outcome}=facedown(a,b,face,other)
      const verdict=outcome===0?'Ничья':outcome>0?'Победа героя':'Герой проиграл'
      const effect=outcome===0?'Новых штрафов нет.':
        (outcome>0?'Соперник':'Герой')+' может отступить или получить −3 к атакам против победителя до первой победы над ним.'
      get('result').innerHTML=`<div class="cpTotal"><strong>${verdict} · ${total} против ${opposingTotal}</strong>
        <div>Герой · ${breakdown(a,face)} = ${total}</div>
        <div>Соперник · ${breakdown(b,other)}${fixed?'':' = '+opposingTotal}</div></div>
        <div>${effect}</div>`
      const loss=get('loss')
      if(loss){
        loss.hidden=outcome>=0
        get('name').value=''
      }
      const focus=loss&&outcome<0?loss:get('result')
      focus.scrollIntoView({block:'nearest'})
    })
  }
  function update(){
    const a=participant(root,'hero'),b=opponent()
    const right=fixed?b.total:(b.base??repBase(b,true))+' + 1к10'
    get('formula').textContent=repBase(a)+' + 1к10 против '+right+' · ничья без штрафов'
    get('result').replaceChildren()
    if(get('loss'))get('loss').hidden=true
  }
  update()
  return update
}

export function refereeDuel(foe,index){
  return `<details><summary>Противостояние ${icon('chevron-down')}</summary>
    <div class="cpReputation cpFields cpShot" data-duel="${index}">
      <b>Герой · введите показатели участника</b>${side('hero',{cool:7,reputation:0})}
      ${duelControls(foe)}
    </div></details>`
}
export function refereeDuelEvents(root,foe,askDice){
  root.oninput=bindDuel(root,foe,askDice)
}

export function reputationSummary(h){
  const {coward,note,rivals}=h.fame
  if(!coward&&!note&&!rivals.length)return ''
  const reason=note?'<div>За что знают · '+esc(note)+'</div>':''
  return `<div class="cpReputation">${coward?'<b>Репутация труса</b>':''}${reason}
    ${rivals.length?'<div>Соперники (−3 к атакам) · '+esc(rivals.join(', '))+'</div>':''}</div>`
}
export function reputationDialog(h,{modal,show,askDice,render,toast}){
  let before
  function open(){
    const cool=calculateCP(h).current.cool
    const foe={cool:5,reputation:0}
    show('Репутация',`<div class="cpReputation cpFields cpShot">
      <div class="between wrapRow"><b>Герой · текущая Крутость</b>
        ${button('read','Правила','book-open','small plain','cp2020/rule/reputation')}</div>
      ${side('hero',{cool,reputation:h.reputation,coward:h.fame.coward},true)}
      <small data-rep="known"></small>
      <label class="field"><span>За что знают</span><input type="text" data-rep="note" maxlength="240" value="${esc(h.fame.note)}"></label>
      <button type="button" data-rep="save" hidden>Сохранить репутацию</button>
      <button type="button" data-rep="recognize">${icon('dices')}Узнавание · 1к10</button>
      <div role="status" data-rep="recognition"></div>
      ${duelControls(foe)}
      <div class="cpFields" data-rep="loss" hidden>
        <label class="field"><span>Имя соперника</span><input type="text" maxlength="80" data-rep="name"></label>
        <button type="button" data-rep="add">Записать штраф</button>
      </div>
      <div data-rep="rivals"></div>
      <div class="modalFoot row"><button type="button" data-rep="undo">Отменить</button>${button('close','Закрыть','','plain')}</div>
    </div>`)
    const root=modal.querySelector('.cpReputation')
    const get=key=>field(root,key)
    const updateDuel=bindDuel(root,foe,askDice)
    const hero=()=>participant(root,'hero')
    function refresh(){
      const {rivals,coward,note}=h.fame
      get('known').textContent=reputationLevels[hero().reputation]
      get('save').hidden=h.reputation===hero().reputation&&hero().coward===coward&&note===get('note').value
      get('undo').hidden=!before
      get('rivals').innerHTML=rivals.length?`<b>Штраф −3 к атакам</b>
        <div><small>Выберите соперника при атаке. После победы снимите штраф вручную.</small></div>
        ${rivals.map((name,i)=>`<div class="cpFortRow"><span>${esc(name)}</span>
          <button type="button" class="small" data-win="${i}">Победа · снять штраф</button></div>`).join('')}`:''
    }
    function commit(fame,reputation=h.reputation){
      before={fame:h.fame,reputation:h.reputation}
      Object.assign(h,{fame,reputation})
      render()
      refresh()
    }
    root.oninput=({target})=>{
      if(target===get('name'))return
      if(target!==get('note'))updateDuel()
      if(target===get('heroRank'))get('recognition').replaceChildren()
      if(target.dataset.rep.startsWith('hero')||target===get('note'))refresh()
    }
    get('save').onclick=()=>{
      const {reputation,coward}=hero()
      commit(readFame({...h.fame,coward,note:get('note').value}),reputation)
      toast('Репутация сохранена')
    }
    get('recognize').onclick=()=>askDice('Узнавание',[die('Бросок встречного')],roll=>{
      const face=roll(10),{reputation}=hero()
      get('recognition').textContent='1к10 ('+face+') · Репутация '+reputation+' · '+
        (recognized(reputation,face)?'О герое слышали':'Героя не узнали')
    })
    get('add').onclick=()=>{
      try{commit(changeRival(h.fame,get('name').value.trim()))}
      catch(e){return toast(e.message)}
      get('name').value=''
      get('loss').hidden=true
      get('rivals').scrollIntoView({block:'nearest'})
    }
    get('rivals').onclick=e=>{
      const btn=e.target.closest('[data-win]')
      if(btn)commit(changeRival(h.fame,h.fame.rivals[Number(btn.dataset.win)],true))
    }
    get('undo').onclick=()=>{
      Object.assign(h,before)
      before=null
      render()
      open()
    }
    refresh()
  }
  open()
}

export function rivalField(h){
  if(!h.fame.rivals.length)return ''
  return `<label class="field"><span>Соперник · штраф к атаке</span>
    <select data-rival>${option('','Без штрафа','')}${h.fame.rivals.map(name=>option(name,name+' · −3')).join('')}</select>
  </label>`
}
export function selectRival(root,attack){
  const input=root.querySelector('[data-rival]')
  if(!input)return ''
  input.parentElement.hidden=!attack
  if(!attack)input.value=''
  return input.value
}
export const rivalText=name=>name?'против '+name+' −3':''
