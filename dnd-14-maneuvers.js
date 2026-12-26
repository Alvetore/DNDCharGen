import {is14,incapacitated,calculate14} from './dnd-14.js'
import {maneuverRules14,superioritySides14} from './dnd-14-career.js'
import {breakInvisibility14} from './dnd-14-effects.js'
import {webAttack14} from './dnd-14-web.js'
import {beastFollow14} from './dnd-14-beast.js'
import {changeHitPoints,d20Test,sign} from './rules.js'
import {damageTypes} from './dnd-effects.js'
import {button,esc,icon} from './views.js'

const ready=(h,d)=>is14(h)&&d.classic&&h.damage<d.hp&&!incapacitated(h)
const active=(h,r)=>r.left>0&&r.max-r.left===(h.spent[r.key]||0)
const pools=d=>d.resources.filter(r=>r.key==='superiority'||r.key==='adept')
const sides=(d,r)=>r.key==='adept'?6:superioritySides14(d.counts.fighter)
const dc=d=>8+d.pb+Math.max(d.mods[0],d.mods[1])
const before=m=>['feint','lunge','riposte'].includes(m.kind)
const save=(d,m)=>m.save?'Спасбросок '+m.save+' · Сл '+dc(d):''
const control=(key,label,primary=false,disabled=false)=>button('maneuver14',label,'dices',primary?'primary':'small',key,disabled?'disabled':'')

// Both sources teach the same maneuvers. Either die can pay for any of them.
function known(d){
  const names=d.choices.filter(c=>c.key.startsWith('maneuver')&&c.value).map(c=>c.value)
  names.push(...d.origin.maneuvers)
  return maneuverRules14.filter(m=>names.includes(m.name))
}

export function relentless14(h,d){
  if(!ready(h,d)||d.counts.fighter<15)return false
  const dice=pools(d),pool=dice.find(r=>r.key==='superiority')
  if(!pool||dice.some(r=>r.left||h.spent[r.key]!==r.max))return false
  h.spent.superiority=pool.max-1
  return true
}

const manual={i:'manual',critical:false,prior:0,used:0}
const encode=(verb,m,{i,critical,prior,used,total})=>[verb,m.id,i,critical?1:0,prior,used,total??''].join('|')
const select=(name,label,options)=>'<label class="field">'+label+'<span class="select"><select name="'+name+'">'+
  options.map(([value,text])=>'<option value="'+esc(value)+'">'+esc(text)+'</option>').join('')+'</select>'+icon('chevron-down',15)+'</span></label>'

export function maneuverSheet14(h,d,paper=false){
  const dice=pools(d)
  if(!dice.length)return ''
  const list=known(d)
  const blocked=!ready(h,d)||!dice.some(r=>active(h,r))
  const header='<h4>Боевые приёмы · Сл '+dc(d)+'</h4><small>Сл = 8 + '+d.pb+' (бонус владения) + больший модификатор Силы ('+
    sign(d.mods[0])+') или Ловкости ('+sign(d.mods[1])+'). Один приём на атаку.</small>'
  if(!list.length)return header+'<p>Выберите приёмы в настройках класса.</p>'
  const overlap=d.origin.maneuvers.some(name=>d.choices.some(c=>c.key.startsWith('maneuver')&&c.value===name))
  const warning=(d.shape?'<small>Проверьте с Мастером, может ли зверь выполнить выбранный приём.</small>':'')+
    (overlap?'<small>Приёмы класса и черты повторяются. Выберите разные приёмы, чтобы использовать все варианты.</small>':'')
  if(paper)return header+warning+list.map(m=>'<p><b>'+m.name+'</b> · '+m.brief+' '+save(d,m)+'</p>').join('')
  return header+warning+'<div class="row wrapRow">'+list.map(m=>control(encode('open',m,manual),m.name,false,blocked)).join('')+'</div>'
}

// In 2014 an unarmed strike is a melee weapon attack. A spell attack isn't.
const weapon=a=>!!a&&!a.blocked&&(a.natural||a.item?.weapon||!a.item&&!a.spell)
const melee=a=>weapon(a)&&!a.item?.ranged&&!a.ranged&&!a.thrown
function eligible(m,d,c){
  const a=d.attacks[c.i]
  if(!weapon(a))return false
  if(m.kind==='precision')return !c.critical&&!c.used&&(!c.prior||c.prior===5&&melee(a)&&d.feats.some(f=>f.id==='charger'))
  return a.damage!=='—'&&(m.kind==='hit'||m.kind==='sweep'&&melee(a))
}

export function maneuverOptions14(h,d,c,precision=false){
  if(!weapon(d.attacks[c.i])||!ready(h,d)||!pools(d).some(r=>active(h,r)))return ''
  return known(d).filter(m=>(m.kind==='precision')===precision&&eligible(m,d,c)).map(m=>control(encode('open',m,c),m.name)).join('')
}

function menu(h,d,m,c){
  const {kind}=m
  const manualRoll=c.i==='manual'
  const dice=pools(d).filter(r=>active(h,r)).map(r=>[r.key,r.name+' · '+r.left+' / '+r.max])
  let fields='',buttons='',note=''
  const action=(verb,label,primary=true)=>control(encode(verb,m,c),label,primary)
  if(before(m)){
    const weapons=d.attacks.flatMap((a,i)=>(kind==='feint'?weapon(a):melee(a))?[[i,a.name+' · '+sign(a.attack)]]:[])
    if(weapons.length){
      fields=select('weapon','Атака',weapons)
      buttons=action('attack','Бросить атаку')
    }
    note='Кость тратится и при промахе. Если атаку уже бросили за столом, укажите её результат.'
  }
  if(before(m)||kind==='command'){
    buttons+=action('hit','Попадание',false)+action('crit','Критическое попадание',false)+action('miss','Промах',false)
    if(kind==='command')note='Укажите исход атаки союзника. Кость тратится и при промахе.'
  }else{
    if(kind==='parry'){
      fields='<label class="field">Входящий урон до сопротивлений, если известен<input name="incoming" type="number" inputmode="numeric" min="1" max="9999" step="1"></label>'+
        select('damageType','Вид урона',[['','Без сопротивления'],...damageTypes.map(t=>[t,t])])+
        '<label class="attune row"><input type="checkbox" name="apply">Списать оставшийся урон с моих хитов</label>'
    }
    if(kind==='precision'&&c.total==null)fields='<label class="field">Итог броска атаки, если известен<input name="attackTotal" type="number" min="-99" max="999" step="1"></label>'
    if(kind==='hit'&&manualRoll)fields='<label class="attune row"><input type="checkbox" name="critical">Критическое попадание</label>'
    if(kind==='sweep')note='Кость относится только ко второй цели и не удваивается.'
    if(c.total!=null)note+=' Бросок атаки · '+c.total+'.'
    buttons=action('roll',kind==='precision'?'Уточнить атаку':'Применить приём')
  }
  return '<form class="stack"><p>'+m.brief+'</p>'+(m.save?'<b>'+save(d,m)+'</b>':'')+
    (c.critical&&kind==='hit'?'<b>Критическое попадание · две кости урона</b>':'')+
    select('pool','Потратить одну кость',dice)+fields+(note?'<small>'+note+'</small>':'')+
    '<div role="alert"></div><div class="row wrapRow">'+buttons+'</div></form>'
}

function rollResult(h,d,m,c,group,faces,settings,tools){
  const {kind}=m
  const sum=faces.reduce((n,f)=>n+f,0)
  const value=Math.max(0,sum+group.bonus)
  let total=value,detail='',more=''
  const attack=d.attacks[c.i]
  if(kind==='precision'){
    total=(c.total??0)+value
    detail=c.total==null?'Бонус к броску атаки':'Новый итог атаки · '+c.total+' + '+value
    more=tools.afterHit(c,0)
  }else if(kind==='sweep'){
    detail='Урон второй цели'+(attack?' · '+esc(attack.type):'')+'. К урону первой цели не прибавляется.'
    more=tools.afterHit(c,0)
  }else if(kind==='evade'){
    total=d.ac+value
    detail='КЗ при движении · '+d.ac+' + '+value+'. После остановки КЗ снова '+d.ac+'.'
  }else if(kind==='parry'){
    detail='Снижение урона'
    if(settings.incoming){
      const left=Math.max(0,settings.incoming-value)
      detail+=' · после парирования '+left+' из '+settings.incoming
      if(settings.apply&&left){
        const ward=h.spent.ward||0,hp=d.hp-h.damage+h.temp+(h.shape?.hp||0)
        changeHitPoints(h,d,-left,false,settings.type)
        const absorbed=(h.spent.ward||0)-ward
        if(absorbed)detail+=' · барьер поглотил '+absorbed
        detail+=' · потеряно хитов с учётом временных '+(hp-(d.hp-h.damage+h.temp+(h.shape?.hp||0)))
      }
    }
  }else if(kind==='rally')detail='Временные хиты союзника. Они не складываются с уже имеющимися.'
  else{
    detail=kind==='command'?'Дополнительный урон союзника':'Дополнительный урон'+(attack?' · '+esc(attack.type):'')
    if(c.prior)detail+=' · '+c.prior+' + '+value+' = '+(c.prior+value)
    more=tools.afterHit(c,value)
  }
  const expr=group.count+'к'+group.sides+(group.bonus?sign(group.bonus):'')
  return '<div class="stack"><div class="diceResult row" role="status"><b>'+total+'</b><div>'+expr+' · '+faces.join(' + ')+
    '<small>'+detail+'</small></div></div>'+(m.save?'<b>'+save(d,m)+'</b>':'')+'<p>'+m.brief+'</p>'+more+'</div>'
}

// A feint, lunge or riposte spends the die on the attack. Resolve the damage
// only on a hit, without charging a second die or offering a second maneuver.
function attackRoll(h,d,m,c,r,index,tools,spend){
  const a=d.attacks[index]
  if(!(m.kind==='feint'?weapon(a):melee(a)))return
  const stats=m.kind==='feint'?{...d,bonuses:[...d.bonuses,{kind:'custom',scope:'attack',mode:'adv',name:m.name}]}:d
  const test=webAttack14(h,d,{kind:'attack',key:index,commit14:spend})
  if(!test)return
  return tools.askTest(m.name+' · '+a.name,test,(next,current=stats)=>{
    const check=d20Test(current,test.kind,index,next)
    if(!check.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=20)||!test.commit14())return
    breakInvisibility14(h)
    tools.done(m.name+' · кость потрачена')
    const key=encode('damage',m,{...c,i:index,critical:check.critical})+'|'+r.key+'|'+h.spent[r.key]
    return tools.show(m.name,'<div class="stack"><div class="diceResult row" role="status"><b>'+check.total+'</b><div>'+
      esc(a.name)+' · '+check.rolls.join(' / ')+' '+sign(check.modifier)+'<small>'+esc(check.notes.join(' · '))+'</small></div></div>'+
      (test.web14?'<small>'+test.note14+'</small>':'')+
      (check.miss?'<p>Натуральная 1 · промах. Кость потрачена.</p>':test.web14?beastFollow14(h,d,index,check.critical):
        control(key,check.critical?'Критическое попадание · две кости':'При попадании · добавить кость к урону',true))+'</div>')
  },stats)
}

export function useManeuver14(h,d,key,target,{askDice,askTest,show,done,afterHit}){
  if(!ready(h,d)||target?.disabled||target?.isConnected===false)return
  const match=/^(open|roll|attack|hit|crit|miss|damage)\|(\d{1,2})\|(manual|\d{1,3})\|([01])\|(\d{1,3})\|([0-3])\|(-?\d{1,3})?(?:\|(superiority|adept)\|([1-6]))?$/.exec(key)
  if(!match)return
  const [,verb,id,index,crit,prior,used,total,paid,amount]=match
  const m=known(d).find(m=>m.id===+id)
  if(!m||!!paid!==(verb==='damage'))return
  const c={i:index==='manual'?index:+index,critical:crit==='1',prior:+prior,used:+used,total:total==null?undefined:+total}
  if(paid){
    if(!before(m)||c.prior||c.used||!(m.kind==='feint'?weapon(d.attacks[c.i]):melee(d.attacks[c.i])))return
  }else if(c.i==='manual'?c.critical||c.prior||c.used:!eligible(m,d,c))return
  const dice=pools(d)
  if(verb==='open')return dice.some(r=>active(h,r))?show(m.name,menu(h,d,m,c)):undefined
  const form=target?.form,fields=form?.elements
  const r=dice.find(r=>r.key===(paid||fields?.pool?.value))
  if(!r||!paid&&!active(h,r)||paid&&(+amount>r.max||h.spent[paid]!==+amount))return
  let resolved=false
  function spend(){
    if(resolved||!ready(h,d)||target?.isConnected===false||target?.disabled)return false
    if(paid?h.spent[paid]!==+amount:!active(h,r))return false
    // A delayed confirmation can outlive a class, feat or form change.
    const current=calculate14(h)
    if(current.level!==d.level||current.shape?.id!==d.shape?.id||!known(current).includes(m)||
      !pools(current).some(p=>p.key===r.key&&p.max===r.max&&sides(current,p)===sides(d,r)))return false
    resolved=true
    if(!paid)h.spent[r.key]=r.max-r.left+1
    return true
  }
  const tools={askTest,done,show,afterHit}
  if(verb==='attack'){
    if(!before(m)||!/^\d+$/.test(fields.weapon?.value))return
    return attackRoll(h,d,m,c,r,+fields.weapon.value,tools,spend)
  }
  if(!paid){
    if(before(m)||m.kind==='command'){
      // The player can also confirm a feint resolved at the table. Web has
      // no damage roll to which the superiority die could be added.
      if(m.kind==='feint'&&['hit','crit','miss'].includes(verb)&&d.attacks[fields.weapon?.value]?.web14){
        const test=webAttack14(h,d,{kind:'attack',key:+fields.weapon.value,commit14:spend})
        if(!test?.commit14())return
        breakInvisibility14(h)
        return done(m.name+' · кость потрачена. '+test.note14)
      }
      if(verb==='miss')return spend()?done(m.name+' · промах, кость потрачена'):undefined
      if(!['hit','crit'].includes(verb))return
      c.critical=verb==='crit'
    }else if(verb!=='roll')return
    else if(c.i==='manual'&&m.kind==='hit')c.critical=!!fields.critical?.checked
  }
  const settings={}
  if(m.kind==='precision'&&c.total==null&&fields.attackTotal?.value){
    c.total=fields.attackTotal.valueAsNumber
    if(!Number.isInteger(c.total)||c.total< -99||c.total>999)return
  }
  if(m.kind==='parry'){
    settings.type=fields.damageType?.value||''
    settings.apply=!!fields.apply?.checked
    settings.incoming=fields.incoming?.valueAsNumber
    if(settings.type&&!damageTypes.includes(settings.type))return
    if((settings.apply||fields.incoming?.value)&&(!Number.isInteger(settings.incoming)||settings.incoming<1||settings.incoming>9999)){
      form.querySelector('[role=alert]').textContent='Укажите целый урон от 1 до 9999.'
      return
    }
  }
  const bonus=m.kind==='parry'?d.mods[1]:m.kind==='rally'?d.mods[5]:0
  const group={count:c.critical&&m.kind!=='sweep'?2:1,sides:sides(d,r),bonus}
  return askDice(m.name,[group],next=>{
    if(resolved)return
    const faces=Array.from({length:group.count},()=>next(group.sides))
    if(!faces.every(n=>Number.isInteger(n)&&n>=1&&n<=group.sides)||!spend())return
    const html=rollResult(h,d,m,c,group,faces,settings,tools)
    if(!paid)done(m.name+' · кость потрачена')
    return show(m.name,html)
  })
}
