import {is14,incapacitated} from './dnd-14.js'
import {evasion14} from './dnd-14-martial.js'
import {abilities,skillLabel} from './dnd-skills.js'
import {isDead,sign} from './rules.js'
import {button,esc,icon,info} from './views.js'

const duelist='defensive-duelist',shield='shield-master',delver='dungeon-delver',slayer='mage-slayer'
const has=(d,id)=>d.feats.some(f=>f.id===id)
const enabled=(h,d,id)=>is14(h)&&d?.classic&&has(d,id)&&!isDead(h,d)
const ready=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)
const weapons=d=>d.attacks.filter(a=>a.item?.weapon&&a.item.finesse&&a.trained&&!a.thrown&&!a.mode&&!a.blocked)
const shieldBonus=(h,d)=>ready(h,d)&&has(d,shield)&&d.shield&&h.shield!=='off'&&!h.shape
  ?d.items.find(x=>x.item.group==='shield')?.item.base||0:0
const action=(id,op,label)=>button('feat14',label,'','small',id+':'+op)
const select=(name,label,rows)=>'<label class="field">'+label+'<span class="select"><select name="'+name+'">'+
  rows.map(([v,text])=>'<option value="'+esc(v)+'">'+esc(text)+'</option>').join('')+'</select>'+icon('chevron-down',15)+'</span></label>'
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+label+'</label>'
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const error=(form,message)=>{form.querySelector('[role=alert]').textContent=message}

function parryMenu(h,d){
  if(!ready(h,d))return '<small>Сейчас вы не можете использовать реакцию.</small>'
  const arms=weapons(d)
  if(!arms.length||h.shape)return '<small>Возьмите в руку фехтовальное оружие, которым владеете.</small>'
  return `<form class="stack">
    <small>При попадании по вам рукопашной атакой можно реакцией повысить КЗ с ${d.ac} до ${d.ac+d.pb} против этой атаки.</small>
    ${select('weapon','Оружие в руке',arms.map(a=>[a.item.id,a.item.name]))}
    <label class="field">Кость атаки противника без модификаторов
      <input type="number" name="face" min="1" max="20" inputmode="numeric" step="1" required></label>
    <label class="field">Суммарный бонус атаки противника
      <input type="number" name="bonus" min="-999" max="999" value="0" step="1" required></label>
    <div role="alert"></div>${action(duelist,'parry','Проверить парирование')}
  </form>`
}

function blockMenu(d){
  const evasion=evasion14(d)
  const rows=[['pass','Успех · без реакции'],['fail','Провал']]
  if(!evasion)rows.unshift(['block','Успех · закрыться щитом реакцией'])
  return `<details><summary>Урон после спасброска Ловкости</summary>
    <form class="stack">
      <small>Только для эффектов, у которых при успехе остаётся половина урона. Подходит и для атаки по области.
        ${evasion?'Увёртливость отменяет урон при успехе без траты реакции и оставляет половину при провале.':''}</small>
      <label class="field">Полный урон до спасброска
        <input type="number" name="damage" min="1" max="9999" step="1" inputmode="numeric" required></label>
      ${select('outcome','Итог спасброска',rows)}
      <div role="alert"></div>${action(shield,'block','Рассчитать урон')}
    </form></details>`
}

const magicLabel=d=>d.effects.circle?'Против заклинания или магического эффекта':d.effects.spellGuard?'Против заклинания':''
export function defenseMenu14(h,d,id){
  if(!enabled(h,d,id))return ''
  if(id===duelist)return parryMenu(h,d)
  if(![shield,delver,slayer].includes(id))return ''
  const bonus=shieldBonus(h,d)
  if(id===shield&&!bonus)return '<small>Для защиты нужно надеть щит и быть дееспособным.</small>'
  const doors=id===delver&&ready(h,d)?`<small>Поиск потайной двери с преимуществом</small>
    <div class="row wrapRow">${action(id,'notice','Мудрость · Восприятие')}${action(id,'investigate','Интеллект · '+skillLabel('Расследование'))}</div>`:''
  const context=id===slayer?'Спасбросок с преимуществом против заклинания существа в пределах 5 футов.':
    id===delver?'Спасбросок против ловушки с преимуществом. Быстрый темп не даёт штрафа к обнаружению ловушек. Для сопротивления в панели хитов отметьте «Урон от ловушки».':
    'Для эффекта по области не отмечайте бонус щита. При успехе всё равно можно закрыться щитом реакцией, если обычно остаётся половина урона.'
  return `${doors}<form class="stack">
    <small>${context}</small>
    ${id===shield?'':select('stat','Спасбросок',abilities.map((name,i)=>[i,name]))}
    ${bonus?check('single','Эффект нацелен только на меня · '+sign(bonus)+' к спасброску Ловкости'):''}
    ${id===shield&&has(d,slayer)?check('nearSpell','Заклинание существа в пределах 5 футов · Убийца магов'):''}
    ${id===shield&&magicLabel(d)?check('magic',magicLabel(d)):''}
    ${id===shield&&d.effects.purity?check('purity','Против испуга, глухоты, слепоты, отравления, очарования, ошеломления или паралича'):''}
    <div role="alert"></div>${action(id,'save',id===shield?'Спасбросок Ловкости':'Бросить спасбросок')}
  </form>${id===shield?blockMenu(d):''}`
}

function parry(h,d,form,show){
  if(!ready(h,d)||h.shape)return
  const {weapon,face,bonus}=form.elements
  const arm=weapons(d).find(a=>a.item.id===weapon?.value)
  if(!arm)return
  const roll=face?.valueAsNumber,mod=bonus?.valueAsNumber
  if(!valid(roll,1,20))return error(form,'Введите результат на к20 от 1 до 20.')
  if(!valid(mod,-999,999))return error(form,'Укажите целый бонус атаки от −999 до 999.')
  const total=roll+mod,ac=d.ac+d.pb
  const outcome=roll===20?'Критическое попадание. Реакция не поможет.':
    roll===1||total<d.ac?'Промах без реакции.':total>=ac?'Попадание даже с реакцией.':
    'Реакцией можно превратить попадание в промах.'
  return show('Оборонительный дуэлянт',info(arm.item.name,'КЗ '+d.ac+' → '+ac+' только против этой рукопашной атаки')+
    info('Атака по вам',roll+' '+sign(mod)+' = '+total)+info('Итог',outcome))
}

function block(d,form,show){
  const amount=form.elements.damage?.valueAsNumber,outcome=form.elements.outcome?.value
  if(!valid(amount,1,9999))return error(form,'Укажите целый урон от 1 до 9999.')
  if(!['block','pass','fail'].includes(outcome))return
  const evasion=evasion14(d),pass=outcome!=='fail',half=Math.floor(amount/2)
  const damage=pass?(evasion||outcome==='block'?0:half):(evasion?half:amount)
  const result=evasion?'Увёртливость · без реакции':outcome==='block'?'Реакция · закрыться щитом':'Без реакции'
  return show('Мастер щитов',info(pass?'Успех':'Провал',result)+info('Урон до сопротивлений',amount+' → '+damage)+
    (damage?'<small>Внесите оставшийся урон в панели хитов.</small>':''))
}

// Apply the situational bonus only to the copy used by this one check.
const advantage=(d,name,skill)=>({...d,bonuses:[...d.bonuses,{kind:'custom',name,scope:skill?'skill':'save',skill,mode:'adv'}]})
export function defenseAction14(h,d,id,op,target,tools){
  if(!enabled(h,d,id)||!target||target.disabled||target.isConnected===false)return
  if(id===delver&&ready(h,d)&&(op==='notice'||op==='investigate')){
    const key=op==='notice'?'Восприятие':'Расследование'
    return tools.rollTest('Потайная дверь · '+skillLabel(key),{kind:'skill',key},
      advantage(d,'Исследователь подземелий',key),'Преимущество только при поиске потайной двери.')
  }
  const form=target.form,fields=form?.elements
  if(!fields)return
  if(id===duelist&&op==='parry')return parry(h,d,form,tools.show)
  const bonus=shieldBonus(h,d)
  if(id===shield&&!bonus)return
  if(id===shield&&op==='block')return block(d,form,tools.show)
  if(op!=='save'||![shield,delver,slayer].includes(id))return
  const stat=id===shield?'1':fields.stat?.value
  if(!/^[0-5]$/.test(stat))return
  const key=Number(stat),single=bonus&&key===1&&fields.single?.checked
  const spell=id===slayer||id===shield&&has(d,slayer)&&fields.nearSpell?.checked
  const magic=id===shield&&magicLabel(d)&&fields.magic?.checked
  const purity=id===shield&&d.effects.purity&&fields.purity?.checked
  const magicKind=d.effects.spellGuard&&!d.effects.circle?'spellSave':'magicSave'
  const kind=spell||magic?magicKind:purity?'conditionSave':'saveRoll'
  const test={kind,key}
  let stats=id===delver?advantage(d,'Исследователь подземелий'):spell?advantage(d,'Убийца магов'):d
  if(single){
    stats={...stats,saves:[...d.saves]}
    stats.saves[1]+=bonus
  }
  if(key===1&&bonus)test.after14=check=>!check.autoFail&&shieldBonus(h,d)?blockMenu(d):''
  const note=id===delver?'Спасбросок против ловушки.':spell?'Заклинание существа в пределах 5 футов.':''
  return tools.rollTest('Спасбросок · '+abilities[key],test,stats,
    [note,single?'Бонус щита '+sign(bonus)+' включён.':''].filter(Boolean).join(' '))
}
