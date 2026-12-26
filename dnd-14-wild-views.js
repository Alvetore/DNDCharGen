import {is14} from './dnd-14.js'
import {changeHitPoints,missingHp,isDead,d20Test} from './rules.js'
import {button,esc,info,link} from './views.js'
import {surge14,wildLevel14,lowestSlots14,endWild14} from './dnd-14-wild.js'
import {spellById14} from './dnd-14-magic.js'
import {breakInvisibility14,timeLeft14} from './dnd-14-effects.js'
import {evasion14} from './dnd-14-martial.js'

const title='Волна дикой магии'
const go=(key,label)=>button('wild14',label,'','small',key)
const valid=(value,max)=>Number.isInteger(value)&&value>=1&&value<=max
const source=d=>d.magic.sources.find(s=>s.id==='sorcerer')
const ready=(h,d)=>is14(h)&&d.classic&&wildLevel14(d)>0
const range=id=>String(id).padStart(2,'0')+'–'+String((id+1)%100).padStart(2,'0')
const ignored=(reason,row)=>reason==='repeat'&&row.id===1

function choices(h,d){
  const {pending}=h.wild
  return '<div class="stack wave14">'+(pending.reason==='chaos'&&!h.spent.chaos?'<small>Поток хаоса восстановлен.</small>':'')+
    (pending.faces.length===2?'<b>Контролируемый хаос · выберите один исход</b>':'')+
    pending.faces.map((face,i)=>{
      const row=surge14(face)
      const skip=ignored(pending.reason,row)
      const slots=row.id===59?lowestSlots14(h,d):[]
      const controls=slots.length?slots.map(p=>go('pick:'+i+':'+p.key,'Вернуть · '+p.name)).join(''):
        go('pick:'+i,skip?'Пропустить повтор':row.dice?'Выбрать и бросить '+row.dice.count+'к'+row.dice.sides:'Применить результат')
      return '<div class="waveChoice14 stack"><b>к100 · '+face+' · '+row.name+'</b><small>'+
        (skip?'Повторная волна не продлевает серию.':row.text)+'</small><div class="row wrapRow">'+controls+'</div></div>'
    }).join('')+'</div>'
}

function rollOptions(h,d){
  const w=h.wild
  if(w?.pending)return choices(h,d)
  const buttons=[]
  const controlled=wildLevel14(d)>=14
  const percentile=(op,label)=>go(op,label+(controlled?' · 2к100':' · к100'))+
    (controlled?go(op+':one','Бросить один к100'):'')
  if(w?.required)buttons.push(percentile('surge','Волна'))
  else if(w?.cast){
    buttons.push(go(w.checked?'later':'check',w.checked?'Заклинание на другом ходу · к20':'Проверить волну · к20'))
    if(w.tides&&h.spent.chaos)buttons.push(percentile('chaos','Волна мастера · вернуть Поток хаоса'))
    buttons.push(go('skip','Без волны'))
  }
  if(w?.due)buttons.push(percentile('repeat','Начало хода · осталось '+w.due))
  if(!buttons.length)return ''
  const spell=w.cast&&spellById14.get(w.cast)
  return '<div class="stack wave14">'+(spell&&!w.required?
    '<small>После «'+esc(spell.name)+'» · по решению мастера. Проверка к20 доступна раз за ход. На единице бросьте к100.</small>':'')+
    '<div class="row wrapRow">'+buttons.join('')+'</div></div>'
}
export function wildCastMenu14(h,d,sourceId,spell){
  if(sourceId!=='sorcerer'||!spell.level||!ready(h,d)||h.wild?.cast!==spell.id)return ''
  return '<div class="stack" data-wild-cast><h4>'+title+'</h4>'+rollOptions(h,d)+'</div>'
}

function followUp(h,d,id,paper){
  const w=h.wild
  if(id===77){
    if(w.sheepHp)return info('Овца',w.sheepHp+' / 3 ХП')
    return paper?info('Мудрость','Сл '+source(d).dc):go('sheep','Спасбросок Мудрости · Сл '+source(d).dc)
  }
  if(id===85&&w.images){
    const dc=[0,11,8,6][w.images],ac=10+d.mods[1]
    return info('Двойники · '+w.images,'КЗ '+ac+' · подмена на '+dc+'–20')+
      (paper?'':'<details class="featMenu14"><summary>Атака по вам</summary><form class="stack">'+
        '<small>Проверяйте каждую атаку отдельно. Если противник вас не видит, не полагается на зрение или распознаёт иллюзию, подмены нет.</small>'+
        '<label class="field">Итог атаки противника<input type="number" step="1" name="total"></label>'+
        '<label class="field">Результат к20<select name="natural"><option value="normal">2–19</option><option value="miss">1 · промах</option><option value="crit">20 · попадание</option></select></label>'+
        '<div role="alert"></div>'+go('images','Проверить подмену · к20')+'</form></details>')
  }
  if(id===83&&w.drain){
    return info('Поглощение жизни',w.drain+' некротического урона каждой цели')+
      (paper?'':'<form class="stack featMenu14"><label class="field">Суммарный урон после защит всех целей<input type="number" name="amount" min="0" max="9999" step="1" inputmode="numeric"></label>'+
        '<small>Укажите фактически нанесённый урон. Лечение доступно один раз до следующего хода.</small><div role="alert"></div>'+
        go('drain','Восстановить хиты')+go('skipDrain','Разыграно за столом')+'</form>')
  }
  if(id===7&&w.fireball){
    const f=w.fireball
    return info('Огненный шар',f.loss==null?f.damage+' огнём · Ловкость Сл '+f.dc:f.loss+' огнём до сопротивления')+
      (paper?'':(f.loss==null?go('fireSave','Спасбросок Ловкости'):go('fireHit','Применить урон к себе'))+go('skipFire','Разыграно за столом'))
  }
  return ''
}

export function wildControls14(h,d,paper){
  if(!ready(h,d))return ''
  const active=Object.entries(h.wild?.effects||{}).map(([id,left])=>{
    const row=surge14(+id)
    const sight=+id===25&&d.canAct&&!d.conditions.has('blinded')
    return '<div class="waveChoice14 stack">'+info(row.name,timeLeft14(left))+
      (+id===77&&h.wild.sheepHp||+id===85?'':'<small>'+row.text+'</small>')+followUp(h,d,+id,paper)+
      (paper?'':'<div class="row wrapRow">'+(sight?go('sight','Зрительное Восприятие'):'')+go('end:'+id,'Завершить · '+row.name)+'</div>')+'</div>'
  }).join('')
  return '<section class="stack wave14"><h3>Дикая магия</h3>'+
    (paper?'':'<small>Поток хаоса · '+(h.spent.chaos?'потрачен. По решению мастера волна без проверки к20 вернёт его.':
      'выберите преимущество в окне атаки, проверки или спасброска.')+'</small>'+rollOptions(h,d))+
    (h.wild?followUp(h,d,7,paper)+followUp(h,d,83,paper):'')+active+(paper?'':go('table','Таблица волн · к100'))+'</section>'
}

function describe(row,d){
  const note=row.spell?'<p>'+link('14/spells/'+row.spell)+' · Сл '+source(d).dc+
    '</p><small>Без ячейки, метамагии и концентрации. Действует до полной длительности.</small>':''
  return '<b>'+range(row.id)+' · '+row.name+'</b><small>'+row.text+'</small>'+note
}

// Rolling the percentile die and resolving the outcome are separate events.
// Pending choices survive cancellation of secondary dice, reloads and exports.
function apply(h,d,index,slot,tools,guard){
  const w=h.wild,p=w.pending,row=surge14(p?.faces[index])
  if(!row)return
  const slots=row.id===59?lowestSlots14(h,d):[]
  const pool=slots.find(r=>r.key===slot)
  if((slots.length||slot!=null)&&!pool)return
  const resolve=next=>{
    if(!guard()||w.pending!==p)return
    const dice=row.dice
    const faces=dice?Array.from({length:dice.count},()=>next(dice.sides)):[]
    if(dice&&!faces.every(n=>valid(n,dice.sides)))return
    const value=faces.reduce((n,f)=>n+f,0)
    const messages=[]
    const skip=ignored(p.reason,row)
    if(!skip){
      if(row.spell)breakInvisibility14(h)
      if(row.rounds)w.effects[row.id]=row.rounds
      if(row.id===7)w.fireball={damage:value,dc:source(d).dc}
      if(row.id===83)w.drain=value
      if(row.id===85)w.images=3
      if(row.id===39){
        const before=missingHp(h,d)
        changeHitPoints(h,d,value)
        messages.push('Восстановлено хитов · '+(before-missingHp(h,d)))
      }
      if(row.id===59){
        if(pool){
          h.spent[pool.key]--
          messages.push('Возвращена ячейка · '+pool.name)
        }else messages.push('Нет потраченных ячеек.')
      }
      if(row.id===99){
        const spent=h.spent.sorcery||0
        delete h.spent.sorcery
        messages.push('Восстановлено очков чародейства · '+spent)
      }
      if(row.id===9)messages.push('Один дротик · '+(value+1)+' · всего за семь · '+(7*(value+1)))
      if(row.id===11||row.id===35)messages.push((value%2?'−':'+')+value+(row.id===11?' дюйм.':' лет'))
      if(row.id===7)messages.push('Урон при успешном спасброске · '+Math.floor(value/2))
    }
    delete w.pending
    tools.done('')
    const summary=skip?'<p>01–02 · повтор пропущен. Срок серии не изменился.</p>':describe(row,d)
    return tools.show(title,'<div class="stack wave14">'+summary+
      (dice?info(dice.count+'к'+dice.sides+' · '+faces.join(' + '),value):'')+
      messages.map(s=>'<p>'+esc(s)+'</p>').join('')+followUp(h,d,row.id,false)+'</div>')
  }
  if(row.dice)return tools.askDice(row.name,[row.dice],resolve)
  return resolve()
}

export function wildAction14(h,d,key,target,tools){
  if(!ready(h,d)||!target||target.disabled||target.isConnected===false||typeof key!=='string')return
  const level=wildLevel14(d),w=h.wild
  if(key==='table')return tools.show(title,'<div class="stack wave14">'+
    Array.from({length:50},(_,i)=>'<div class="waveChoice14 stack">'+describe(surge14(2*i+1),d)+'</div>').join('')+'</div>')
  if(!w)return
  const initial=JSON.stringify([w,h.spent])
  let used=false
  const guard=()=>{
    if(used||target.isConnected===false||target.disabled||w!==h.wild||initial!==JSON.stringify([w,h.spent])||!ready(h,d))return false
    used=true
    return true
  }
  if(/^end:\d{1,2}$/.test(key)){
    const id=key.slice(4)
    if(!w.effects[id])return
    endWild14(w,+id)
    return tools.done('Эффект завершён')
  }
  if(key==='skipDrain'&&w.drain||key==='skipFire'&&w.fireball){
    if(key==='skipDrain')delete w.drain
    else delete w.fireball
    return tools.done('Разыграно за столом')
  }
  const fail=text=>{target.form.querySelector('[role=alert]').textContent=text}
  if(key==='drain'&&w.drain&&target.form){
    const amount=target.form.elements.amount.valueAsNumber
    if(!Number.isInteger(amount)||amount<0||amount>9999)return fail('Укажите целое число от 0 до 9999.')
    const before=missingHp(h,d)
    if(amount)changeHitPoints(h,d,amount)
    delete w.drain
    return tools.done('Поглощение жизни · восстановлено хитов '+(before-missingHp(h,d)))
  }
  if(key==='images'&&w.images&&w.effects[85]&&target.form){
    const fields=target.form.elements,total=fields.total.valueAsNumber,natural=fields.natural.value
    if(!['normal','crit','miss'].includes(natural)||natural==='normal'&&(!Number.isInteger(total)||Math.abs(total)>999))
      return fail('Укажите итог атаки с модификаторами или выберите натуральную 1 либо 20.')
    const threshold=[0,11,8,6][w.images],ac=10+d.mods[1]
    return tools.askDice('Отражения · подмена на '+threshold+'–20',[{count:1,sides:20}],next=>{
      if(!guard())return
      const face=next(20)
      if(!valid(face,20))return
      const redirected=face>=threshold
      const hit=natural==='crit'||natural==='normal'&&total>=(redirected?ac:d.ac)
      if(redirected&&hit){
        w.images--
        if(!w.images)endWild14(w,85)
      }
      const outcome=redirected?(hit?'Двойник уничтожен':'Промах по двойнику'):(hit?'Попадание по вам · примените урон на листе':'Промах по вам')
      tools.done('')
      return tools.show('Отражения','<div class="stack wave14">'+info('к20 · '+face,outcome)+
        (w.images?followUp(h,d,85,false):'<p>Двойников не осталось.</p>')+'</div>')
    })
  }
  if(key==='fireHit'&&w.fireball?.loss!=null){
    const n=w.fireball.loss
    delete w.fireball
    if(n)changeHitPoints(h,d,-n,false,'Огонь','spell')
    return tools.done(n?'Огненный шар · урон учтён':'Огненный шар · без урона')
  }
  const fire=w.fireball
  if(key==='sheep'&&w.effects[77]&&!w.sheepHp||key==='fireSave'&&fire&&fire.loss==null){
    const sheep=key==='sheep',dc=sheep?source(d).dc:fire.dc
    const test={kind:d.effects.spellGuard?'spellSave':'magicSave',key:sheep?4:1}
    const label=(sheep?'Превращение · Мудрость':'Огненный шар · Ловкость')+' · Сл '+dc
    const left=w.effects[77]
    // Tides of Chaos or Lucky can legitimately change spent resources while
    // the save dialog is open. Guard the pending effect itself instead.
    return tools.askTest(label,test,(next,stats=d)=>{
      if(used||w!==h.wild||target.isConnected===false||target.disabled||isDead(h,d))return
      if(sheep?w.sheepHp||left!==w.effects[77]:fire!==w.fireball||fire.loss!=null)return
      const result=d20Test(stats,test.kind,test.key,next)
      if(!result.autoFail&&!result.rolls.every(n=>valid(n,20)))return
      used=true
      const pass=!result.autoFail&&result.total>=dc
      let note=''
      if(sheep){
        if(pass)endWild14(w,77)
        else{
          w.sheepHp=3
          delete h.prey.shape
          note='<p>Вы превратились в овцу. Хиты прежнего облика сохранены.</p>'
        }
      }else{
        const evade=!d.sheep&&evasion14(d)
        const avoided=pass&&(evade||stats.effects.circle)
        fire.loss=avoided?0:pass||evade?Math.floor(fire.damage/2):fire.damage
        note=(evade?'<small>Учтена Увёртливость</small>':'')+followUp(h,d,7,false)
      }
      tools.done('')
      return tools.show(label,'<div class="stack wave14">'+info(pass?'Успех':'Провал',result.autoFail?'Автоматический провал':'к20 · '+result.rolls.join(' / ')+' · итог '+result.total)+note+'</div>')
    },d)
  }
  if(key==='sight'&&w.effects[25]&&d.canAct&&!d.conditions.has('blinded')){
    const name='Восприятие',bonus={kind:'custom',name:'Третий глаз',scope:'skill',skill:name,mode:'adv'}
    return tools.rollTest('Зрительное Восприятие',{kind:'skill',key:name},{...d,bonuses:[...d.bonuses,bonus]})
  }
  const pick=/^pick:([01])(?::(slot[1-9]|pact))?$/.exec(key)
  if(pick)return apply(h,d,+pick[1],pick[2],tools,guard)
  if(w.pending||isDead(h,d))return
  const clearCast=()=>{delete w.cast;delete w.tides}
  if(key==='skip'&&w.cast&&!w.required){
    clearCast()
    return tools.done('Без волны дикой магии')
  }
  if((key==='check'&&!w.checked||key==='later'&&w.checked)&&w.cast&&!w.required){
    return tools.askDice('Волна дикой магии · проверка мастера',[{count:1,sides:20}],next=>{
      if(!guard())return
      const face=next(20)
      if(!valid(face,20))return
      clearCast()
      w.checked=true
      if(face===1)w.required=true
      tools.done('')
      return tools.show(title,info('к20',face)+(w.required?rollOptions(h,d):'<p>Волны нет.</p>'))
    })
  }
  const reason=key.split(':')[0]
  if(key!==reason&&!(level>=14&&key===reason+':one'))return
  if(!(reason==='surge'&&w.required||reason==='chaos'&&!w.required&&w.cast&&w.tides&&h.spent.chaos||
    reason==='repeat'&&w.due))return
  const count=level>=14&&key===reason?2:1
  const label=count===2?'Контролируемый хаос · выберите один из двух результатов':title
  return tools.askDice(label,[{count,sides:100,label:'Для 00 введите 100'}],next=>{
    if(!guard())return
    const faces=Array.from({length:count},()=>next(100))
    if(!faces.every(face=>valid(face,100)))return
    if(reason==='surge')delete w.required
    if(reason==='repeat')w.due--
    if(reason==='chaos'){
      clearCast()
      delete h.spent.chaos
    }
    w.pending={reason,faces}
    tools.done('')
    return tools.show(title,choices(h,d))
  })
}
