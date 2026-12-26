import {button,info} from './views.js'
import {sign} from './rules.js'
import {grips14,canSwallow} from './dnd-14-prey.js'
import {summonProfiles14} from './dnd-14-summon-data.js'
import {rememberSummonHit14} from './dnd-14-summon-actions.js'

const go=(key,text)=>button('conjuration14',text,'','small',key)
function prey(t){
  const e=grips14[t.form]
  if(!e?.acid||!t.targets||t.targets.some(p=>p.kind==='swallowed'))return
  const held=t.targets.find(p=>p.kind==='grip')
  if(held)return {held,eligible:canSwallow(e,{held:[held]}),bite:summonProfiles14.get(t.form).attacks[e.index]}
}

export function swallowMenu14(t,i,j){
  const p=prey(t)
  if(!p)return ''
  if(!p.eligible)return '<small>Цель слишком велика для проглатывания.</small>'
  return '<form class="stack">'+info('Проглатывание · действие',p.held.name)+
    '<small>Новый укус '+sign(p.bite.attack)+' с преимуществом по опутанной цели. Попадание завершает захват и проглатывает цель.</small>'+
    '<label class="field">КЗ цели<input name="ac" type="number" step="1" min="0" max="99" inputmode="numeric" required></label>'+
    '<label class="attune row"><input type="checkbox" name="dis">Помеха отменяет преимущество</label>'+
    '<div role="alert"></div>'+go('swallow:'+i+':'+j,'Проглотить · бросить укус')+'</form>'
}

export function swallowAction14(t,i,j,target,tools,commit,h){
  const p=prey(t),fields=target.form?.elements
  if(!p?.eligible||!fields)return
  const ac=fields.ac?.valueAsNumber
  if(!Number.isInteger(ac)||ac<0||ac>99){
    target.form.querySelector('[role=alert]').textContent='Укажите целый КЗ цели от 0 до 99.'
    return
  }
  const title='Проглатывание · '+p.held.name
  const count=fields.dis?.checked?1:2,bonus=p.bite.attack
  return tools.askDice(title,[{count,sides:20,bonus}],next=>{
    const dice=Array.from({length:count},()=>next(20))
    if(dice.some(n=>!Number.isInteger(n)||n<1||n>20))return
    const face=Math.max(...dice),total=face+bonus,crit=face===20
    const hit=crit||face!==1&&total>=ac
    if(!commit(hit?row=>{
      const held=row.targets.find(p=>p.kind==='grip')
      held.kind='swallowed'
      held.due=0
    }:null))return
    // Swallow replaces the bite's grapple. Only its damage remains to roll.
    if(hit)rememberSummonHit14(h,i,j,{a:p.bite,k:0,crit})
    return tools.show(title,'<div class="stack featMenu14 summon14">'+
      info('Укус против КЗ '+ac,dice.join(' / ')+' '+sign(bonus)+' = '+total)+
      (hit?'<b>'+(crit?'Критическое попадание':'Попадание')+' · цель проглочена</b>'+
        '<form class="stack">'+go('roll:'+i+':'+j+':damage','Урон укуса')+'</form>':
        '<b>Промах · захват сохраняется</b>')+
      go('edit:'+i+':'+j,'К действиям существа')+'</div>')
  })
}
