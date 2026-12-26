import {button,info} from './views.js'
import {changeHitPoints,missingHp,isDead} from './rules.js'
import {inkRadius14,rechargeMin14} from './dnd-14-conjuration.js'
import {timeLeft14} from './dnd-14-effects.js'
import {areaMenu14,startArea14} from './dnd-14-summon-area.js'
import {feyMenu14,feyAction14} from './dnd-14-summon-fey.js'
import {swallowMenu14,swallowAction14} from './dnd-14-summon-swallow.js'
import {targetAction14} from './dnd-14-summon-target-views.js'

const go=(key,text)=>button('conjuration14',text,'','small',key)
const check=(key,text)=>'<label class="attune row"><input type="checkbox" name="'+key+'">'+text+'</label>'
const number=(key,text,max)=>'<label class="field">'+text+'<input type="number" step="1" min="0" max="'+max+
  '" name="'+key+'" inputmode="numeric" required></label>'
const form=(op,key,label,fields)=>'<form class="stack">'+fields+'<div role="alert"></div>'+go(op+key,label)+'</form>'
const range=min=>min===6?'6':min+'–6'

export function summonStatus14(t){
  if(t.recharge)return t.recharge==='roll'?'Перезарядка · 1к6':'До следующего хода'
  if(t.cloud)return 'Чернила · '+timeLeft14(t.cloud)
  if(t.ink)return 'Чернила потрачены'
  if(t.scare)return 'Испуг потрачен'
  if(t.form==='unicorn')return 'Касание · '+(3-(t.touches||0))+'/3'+(t.teleported?' · Телепортация потрачена':'')
  return ''
}

function teleport(t,key){
  const dog=t.form==='blink-dog'
  if(t.teleported)return info('Телепортация','Израсходована')
  const description=dog?'Место свободно и видно псу. Он может один раз укусить до или после телепортации.':
    'Единорог знает место. Все спутники согласны, видимы ему и находятся в пределах 5 футов.'
  return form('teleport',key,'Телепортация',number('distance','Расстояние, фт. · до '+(dog?'40':'5280 (1 миля)'),dog?40:5280)+
    (dog?'':number('allies','Спутники без единорога · до 3',3))+check('confirmed',description))
}

export function summonPowers14(t,i,j){
  const key=':'+i+':'+j,min=rechargeMin14(t.form)
  const radius=inkRadius14(t.form)
  let html=''
  if(min){
    const text='Перезарядка · '+range(min)+' на к6'
    if(t.recharge==='roll')html=go('recharge'+key,text+' · бросить')
    else if(t.recharge)html='<small>Действие потрачено. На листе нажмите «Прошёл раунд» в начале следующего хода. '+text+'.</small>'
    else html=(t.form==='blink-dog'?teleport(t,key):t.form==='giant-spider'?info('Паутина','Готова'):areaMenu14(t,i,j))+
      '<small>'+text+'.</small>'
  }else if(radius){
    html=t.ink?'<small>Чернильное облако восстановится после короткого или продолжительного отдыха существа.</small>':
      form('ink',key,'Выпустить чернила · радиус '+radius+' фт.',check('underwater','Осьминог под водой'))
    if(t.cloud)html+=info('Сильное заслонение',timeLeft14(t.cloud))+go('clearink'+key,'Течение рассеяло чернила')
  }else if(t.form==='unicorn'){
    const left=3-(t.touches||0)
    html=(left?form('touch',key,'Лечащее касание · 2к8+2 · осталось '+left,
      check('confirmed','Единорог касается рогом другого существа')+
      check('self','Применить лечение к моему герою и снять отравление')):info('Лечащее касание','Израсходовано'))+
      teleport(t,key)
  }else html=t.scare?info('Испуг','До продолжительного отдыха квазита'):feyMenu14(t,i,j)
  html+=swallowMenu14(t,i,j)
  return html?'<div class="stack summonPowers14">'+html+'</div>':''
}

// Recalculating the sheet replaces summon objects. Validate the current
// creature after a delayed roll and update that copy, never the stale one.
export function summonPower14(h,d,g,i,j,op,detail,target,tools){
  const t=g.creatures[j],fields=target.form?.elements
  const snapshot=group=>JSON.stringify([group?.id,group?.level,group?.left,group?.hostile,group?.dismissed,
    group?.creatures.length,group?.creatures[j],h.focus?.id,h.focus?.level,h.path,h.choices?.pact])
  const before=snapshot(g)
  let used=false
  const commit=change=>{
    const current=h.conjuration?.groups[i]
    if(used||target.disabled||target.isConnected===false||h.system!=='dnd5e14'||!current||before!==snapshot(current))return false
    used=true
    if(change){
      change(current.creatures[j])
      tools.render?.()
    }
    return true
  }
  const alert=text=>{target.form.querySelector('[role=alert]').textContent=text}
  const result=(label,html)=>tools.show(label,'<div class="stack featMenu14 summon14">'+html+
    go('edit:'+i+':'+j,'К действиям существа')+'</div>')
  const min=rechargeMin14(t.form)
  if(op==='target')return targetAction14(t,i,j,detail,target,tools,commit)
  if(op==='swallow')return swallowAction14(t,i,j,target,tools,commit,h)
  if(op==='recharge'&&min&&t.recharge==='roll'){
    return tools.askDice('Перезарядка · '+range(min),[{count:1,sides:6}],next=>{
      const face=next(6)
      if(!Number.isInteger(face)||face<1||face>6)return
      if(!commit(row=>{
        if(face>=min)delete row.recharge
        else row.recharge='spent'
      }))return
      return result('Перезарядка',info('к6 · '+face,face>=min?'Действие готово':'Новая попытка в следующий ход'))
    })
  }
  if(op==='area'&&min&&!t.recharge)
    return startArea14(h,t,i,j,target,tools,()=>commit(row=>{row.recharge='spent'}))
  if(op==='fey'&&!t.scare)
    return feyAction14(h,t,i,j,detail,target,tools,change=>commit(detail==='scare'?row=>{
      row.scare=true
      change?.(row)
    }:change))
  if(op==='clearink'&&t.cloud&&commit(row=>{delete row.cloud}))return tools.done('Чернила рассеялись')
  if(!fields)return
  if(op==='ink'&&inkRadius14(t.form)&&!t.ink){
    if(!fields.underwater?.checked)return alert('Подтвердите, что осьминог под водой.')
    if(commit(row=>{row.ink=true;row.cloud=10}))return result('Чернильное облако',
      info('Радиус',inkRadius14(t.form)+' фт. · 1 мин')+'<p>Область сильно заслонена. Осьминог может совершить Рывок бонусным действием.</p>')
  }
  const dog=t.form==='blink-dog'
  if(op==='teleport'&&(dog||t.form==='unicorn')&&!t.recharge&&!t.teleported){
    const distance=fields.distance?.valueAsNumber,allies=dog?0:fields.allies?.valueAsNumber
    if(!Number.isInteger(distance)||distance<0||distance>(dog?40:5280))return alert('Проверьте расстояние до места назначения.')
    if(!Number.isInteger(allies)||allies<0||allies>3)return alert('Укажите от 0 до 3 спутников.')
    if(!fields.confirmed?.checked)return alert('Подтвердите условия телепортации.')
    if(commit(row=>{
      if(dog)row.recharge='spent'
      else row.teleported=true
    }))return result('Телепортация',info('Расстояние',distance+' фт.')+
      (dog?'<p>Один укус до или после перемещения. Если пёс ещё не атаковал, откройте его действия.</p>':
        info('Существ вместе с единорогом',allies+1)))
  }
  if(op==='touch'&&t.form==='unicorn'&&(t.touches||0)<3){
    const self=!!fields.self?.checked
    if(!fields.confirmed?.checked)return alert('Подтвердите касание другого существа.')
    if(self&&isDead(h,d))return alert('Касание не возвращает погибшего героя к жизни.')
    return tools.askDice('Лечащее касание',[{count:2,sides:8,bonus:2}],next=>{
      const dice=[next(8),next(8)]
      if(dice.some(n=>!Number.isInteger(n)||n<1||n>8)||self&&isDead(h,d))return
      const amount=dice[0]+dice[1]+2,missing=missingHp(h,d)
      if(!commit(row=>{
        row.touches=(row.touches||0)+1
        if(self){
          changeHitPoints(h,d,amount)
          h.conditions=h.conditions.filter(id=>id!=='poisoned')
        }
      }))return
      return result('Лечащее касание',info(dice.join(' + ')+' + 2',amount)+
        (self?info('Восстановлено герою',missing-missingHp(h,d)):'')+
        '<small>Касание излечивает все болезни и нейтрализует все яды цели. Проверьте записи на её листе.</small>')
    })
  }
}
