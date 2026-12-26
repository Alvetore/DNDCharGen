import {button,esc,info} from './views.js'
import {castOutcome14} from './dnd-14-metamagic.js'
import {enchantmentName14,pendingEnchantment14} from './dnd-14-enchantment.js'
import {spellRange14} from './dnd-14-range.js'
import {readSave14,saveFields14} from './dnd-14-summon-check.js'

const divine='divine-word',stun='power-word-stun',kill='power-word-kill'
export const wordSpells14=new Set([divine,stun,kill])
// Only a paid casting has a journal. Creature HP never belongs to the caster.
const current=new WeakMap()
const go=(key,label)=>button('word14',label,'','small',key)
const check=(key,label)=>'<label class="attune row"><input type="checkbox" name="'+key+'">'+label+'</label>'
const form=(body,key,label)=>'<form class="stack">'+body+'<div role="alert"></div>'+go(key,label)+'</form>'
const auto=()=>({pass:true,html:'<b>Автоматический успех спасброска</b>'})
const noEffect='Слово не действует.'
const dead='Цель мгновенно умирает.'

// PHB 2014. Divine Word uses one Charisma save for both consequences.
function divineResult(hp,away){
  const effect=hp<=20?dead:hp<=30?'Глухота, слепота и ошеломление на 1 час.':
    hp<=40?'Глухота и слепота на 10 минут.':hp<=50?'Глухота на 1 минуту.':''
  const exile=away?'Цель возвращается на родной план. Вернуться на текущий план в течение 24 часов можно только с помощью «Исполнения желаний».':''
  return [effect,exile].filter(Boolean).join(' ')||noEffect
}

function journal(ctx){
  const {cast,rows,limit,dc,range,protectedLeft,split}=ctx
  const id=cast.spell.id,area=id===divine
  const log=rows.map((r,i)=>{
    const repeat=r.stunned?form(check('end','Наступил конец нового хода цели')+
      (r.protected?'<small>Цель автоматически преуспеет.</small>':saveFields14('Телосложения',dc)),
      'repeat:'+i,'Спасбросок · '+r.name):''
    return '<div class="stack" data-word-result>'+info(r.name,'Хиты · '+r.hp)+r.result+
      (r.attempts?info('Спасбросков в конце хода',r.attempts):'')+
      '<b>'+esc(r.effect)+'</b>'+repeat+'</div>'
  }).join('')
  const remaining=area?'Проверено целей · '+rows.length:
    (split?'Раздвоенное очарование · ':'')+'Проверено целей · '+rows.length+' / '+limit
  const heightened=cast.meta==='heightened'&&!rows.some(r=>r.heightened)
  const entry=rows.length<limit?form(
    '<label class="field">Имя или номер цели<input name="victim" maxlength="60" required></label>'+
    '<label class="field">Текущие хиты без временных<input type="number" name="hp" min="0" step="1" inputmode="numeric" required></label>'+
    check('visible','Вижу цель в пределах '+esc(range)+(area?' Цель меня слышит.':''))+
    (area?check('away','Небожитель, элементаль, фея или исчадие вне родного плана'):'')+
    (protectedLeft?check('protected','Автоматический успех для защищённой цели · осталось '+protectedLeft):'')+
    (heightened?(limit===1?'<small>Первый спасбросок с помехой.</small>':check('heightened','Непреодолимое заклинание · помеха первому спасброску')):'')+
    (area?saveFields14('Харизмы',dc):''),'resolve',area?'Спасбросок за цель':'Проверить хиты'):''
  return '<b>'+remaining+'</b>'+log+entry+
    '<small>Учитывайте иммунитеты и особые защиты на листе цели. Журнал доступен до закрытия окна.</small>'+
    (rows.length?go('finish','Завершить проверку целей'):'')
}

export function wordMenu14(h,d,src,s,level){
  if(h.system!=='dnd5e14'||!d.classic||!wordSpells14.has(s.id))return ''
  const cast=castOutcome14(h,src.id,s,level)
  const row=src.spells.find(r=>r.spell===s)
  if(!cast||!row)return ''
  let ctx=current.get(h)
  if(ctx?.cast!==cast){
    const enchantment=pendingEnchantment14(h)
    const split=!!enchantment?.split&&enchantment.spell===s&&enchantment.sourceId===src.id&&enchantment.level===level
    const limit=cast.warCaster?1:s.id===divine?Infinity:split||cast.meta==='twinned'?2:1
    ctx={cast,limit,split,dc:src.dc,range:spellRange14(d,row,cast.meta==='distant').range,
      protectedLeft:cast.protectedCount+(cast.meta==='careful'?Math.max(1,d.mods[5]):0),rows:[],revision:0}
    current.set(h,ctx)
  }
  return ctx.finished?'':'<div class="stack featMenu14 summon14" data-word14>'+journal(ctx)+'</div>'
}

export function wordAction14(h,d,key,target,tools){
  const ctx=current.get(h)
  if(!ctx||ctx.finished||!target||!d.classic||typeof key!=='string')return
  const {cast,rows,limit,revision}=ctx,{spell,sourceId,level}=cast
  const active=()=>h.system==='dnd5e14'&&target.isConnected!==false&&!target.disabled&&
    current.get(h)===ctx&&revision===ctx.revision&&castOutcome14(h,sourceId,spell,level)===cast
  if(!active())return
  if(key==='finish'&&rows.length){
    ctx.finished=true
    ctx.revision++
    return tools.done('Проверено целей · '+rows.length)
  }
  const fields=target.form?.elements
  if(!fields)return
  const fail=text=>{target.form.querySelector('[role=alert]').textContent=text}
  const update=index=>{
    ctx.revision++
    const html=journal(ctx)
    // Keep other actions in the casting dialog (e.g. Wild Magic) available.
    const host=target.closest?.('[data-word14]')
    if(!host)return tools.show(spell.name,'<div class="stack featMenu14 summon14" data-word14>'+html+'</div>')
    host.innerHTML=html
    host.querySelectorAll('[data-word-result]')[index]?.scrollIntoView({block:'nearest'})
  }
  const save=(r,stat,apply)=>{
    if(r.protected)return apply(auto())
    const mode=fields.mode?.value
    const disadvantage=cast.disadvantage||r.heightened&&!r.attempts
    const adjusted=disadvantage&&['adv','normal'].includes(mode)?
      {mode:{value:mode==='adv'?'normal':'dis'},modifier:fields.modifier}:fields
    const test=readSave14(adjusted,stat,ctx.dc)
    if(!test)return fail('Проверьте модификатор и режим спасброска.')
    return tools.askDice(spell.name+' · '+r.name,[test.group],next=>{
      if(!active())return
      const result=test.resolve(next)
      if(result)return apply(result)
    })
  }
  const repeat=/^repeat:(\d+)$/.exec(key)
  if(repeat&&spell.id===stun){
    const r=rows[Number(repeat[1])]
    if(!r?.stunned)return
    if(!fields.end?.checked)return fail('Подтвердите конец хода цели.')
    return save(r,'Телосложения',result=>{
      r.attempts++
      r.result=result.html
      r.stunned=!result.pass
      r.effect=result.pass?'Ошеломление снято.':'Ошеломление сохраняется.'
      return update(Number(repeat[1]))
    })
  }
  if(key!=='resolve'||rows.length>=limit)return
  const name=enchantmentName14(fields.victim?.value),hp=fields.hp?.valueAsNumber
  if(!name)return fail('Укажите имя или номер цели до 60 знаков.')
  if(rows.some(r=>r.name.toLowerCase()===name.toLowerCase()))return fail('Эта цель уже проверена.')
  if(!Number.isSafeInteger(hp)||hp<0)return fail('Укажите целое число текущих хитов от нуля.')
  if(!fields.visible?.checked)return fail('Подтвердите условия выбора цели.')
  const protect=!!fields.protected?.checked
  if(protect&&!ctx.protectedLeft)return fail('Нет доступной защиты.')
  const heightened=cast.meta==='heightened'&&(limit===1||!!fields.heightened?.checked)
  if(heightened&&rows.some(r=>r.heightened))return fail('Помеха уже назначена другой цели.')
  const r={name,hp,protected:protect,heightened,result:'',attempts:0}
  const record=effect=>{
    if(protect)ctx.protectedLeft--
    r.effect=effect
    rows.push(r)
    return update(rows.length-1)
  }
  if(spell.id===divine){
    const away=!!fields.away?.checked
    return save(r,'Харизмы',result=>{
      r.result=result.html
      return record(result.pass?noEffect:divineResult(hp,away))
    })
  }
  if(spell.id===kill)return record(hp<=100?dead:noEffect)
  r.stunned=hp<=150
  return record(r.stunned?'Цель ошеломлена без начального спасброска.':noEffect)
}
