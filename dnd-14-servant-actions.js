import {button,esc,info} from './views.js'
import {servants14,servantName14,setServantHp14} from './dnd-14-servants.js'

// Only the current result can lead to damage, a save or a second attack.
// Neither the caster's conditions nor their personal dice features apply.
const active=new WeakMap()
export const closeServantCombat14=h=>active.delete(h)
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const go=(t,op,label)=>button('servant14',label,'','small','combat:'+t.id+(op?':'+op:''))
const back=()=>button('servant14','К списку слуг','','small','list')
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'14">'+label+'</label>'
const mode='<label class="field">Бросок к20<select name="mode14"><option value="normal">Обычный</option>'+
  '<option value="adv">С преимуществом</option><option value="dis">С помехой</option></select></label>'
const field=(name,label,min,max,value='')=>'<label class="field">'+label+'<input type="number" step="1" name="'+name+
  '14" min="'+min+'" max="'+max+'" value="'+value+'"'+(min>=0?' inputmode="numeric"':'')+'></label>'
const form=(t,op,body,label)=>'<form class="stack">'+body+'<div role="alert"></div>'+go(t,op,label)+'</form>'
const attacks=t=>servants14.get(t.type).attacks
const formula=(a,t)=>a.count+'к'+a.sides+'+'+(a.bonus+t.damage)+(a.necrotic?' + '+a.necrotic+'к6 некротического':'')
const describe=(a,t)=>a.name+' +'+a.hit+' · '+formula(a,t)+(a.range?' · '+a.range.join('/')+' фт.':'')
export const servantWeapons14=t=>Object.values(attacks(t)).map(a=>describe(a,t)).join(' · ')

const saves={
  claws:{name:'Когти',dc:10},stench:{name:'Зловоние',dc:10},drain:{name:'Вытягивание жизни',dc:13},
  rot:{name:'Гниение мумии',dc:12},glare:{name:'Ужасающий взгляд',dc:11}
}
function saveText(t,save){
  if(save==='claws')return 'Только для существ. Не действует на нежить'+(t.type==='ghoul'?' и эльфов':'')+'.'
  if(save==='glare')return 'Видимое существо в 60 футах, которое видит мумию. Магический эффект.'
  if(save==='stench')return 'В начале хода существа в 5 футах от вурдалака.'
  if(save==='drain')return 'Провал снижает максимум хитов на фактически полученный урон до конца долгого отдыха. Нулевой максимум означает смерть.'
  return 'Только для существ. Проклятие мешает восстанавливать хиты.'
}
function saveForm(t,{save,taken}){
  const {name,dc}=saves[save]
  return form(t,'save','<b>'+name+' · '+(save==='glare'?'Мудрость':'Телосложение')+' · Сл '+dc+'</b>'+
    '<small>'+saveText(t,save)+'</small>'+field('modifier','Бонус спасброска цели',-99,99,0)+mode+
    (save==='drain'?field('taken','Цель получила после защит',0,9999,taken):''),'Спасбросок за цель')
}
function outcome(save,total,taken){
  const pass=total>=saves[save].dc
  if(pass){
    if(save==='glare')return 'Иммунитет к взгляду всех обычных мумий на 24 ч.'
    if(save==='stench')return 'Иммунитет к зловонию этого вурдалака на 24 ч.'
    return 'Спасбросок успешен. Дополнительного эффекта нет.'
  }
  if(save==='glare')return 'Испуг'+(total<=6?' и паралич':'')+' до конца следующего хода мумии.'
  if(save==='stench')return 'Цель отравлена до начала своего следующего хода.'
  if(save==='claws')return 'Паралич на 1 минуту. В конце каждого своего хода цель повторяет спасбросок и при успехе снимает паралич.'
  if(save==='drain')return 'Максимум хитов −'+taken+' до конца долгого отдыха. При нулевом максимуме цель погибает.'
  return 'Проклятие до снятия магией. Цель не восстанавливает хиты и теряет 3к6 максимума хитов каждые 24 ч. При нуле она умирает и обращается в прах.'
}

function attackForm(t,second){
  const options=Object.entries(attacks(t)).filter(([key])=>!second||second.includes(key))
  const wight=t.type==='wight'
  const label=second?wight?'Вторая атака':'Удар после взгляда':'Атака'
  return form(t,'attack','<label class="field">'+label+'<select name="weapon14">'+
    options.map(([key,a])=>'<option value="'+key+'">'+describe(a,t)+'</option>').join('')+'</select></label>'+
    '<small>Досягаемость 5 фт. Для лука указаны обе дистанции.</small>'+
    field('distance','Расстояние, фт. · если известно',0,9999)+field('ac','КЗ цели · если известен',0,99)+mode+
    check('paralyzed','Цель парализована или без сознания · преимущество, в 5 футах при попадании критический урон')+
    (wight?check('sun','Под солнечным светом · помеха'):'')+
    (wight&&!second?check('multi','Мультиатака · два удара мечом или два выстрела')+
      '<small>Вместо одного удара мечом можно использовать Вытягивание жизни.</small>':''),'Бросить атаку')
}

function start(t){
  const kind=servants14.get(t.type)
  let html=info('КЗ '+kind.ac,t.hp+' / '+(kind.hp+t.bonusHp)+' ХП · '+kind.speed+' фт.')+
    (t.order?info('Приказ',t.order):'<small>Без приказа слуга только защищается от враждебных существ.</small>')
  if(t.damage)html+='<small>Неживые слуги · +'+t.damage+' к урону оружием уже учтено.</small>'
  if(t.type==='mummy')html+=go(t,'glare','Ужасающий взгляд')+go(t,'multi','Мультиатака · взгляд и кулак')
  if(t.type==='ghast')html+=go(t,'stench','Зловоние · 5 фт.')+
    '<small>Вурдалак и упыри в 30 футах совершают с преимуществом спасброски против изгнания нежити.</small>'
  const zombie=t.type==='zombie'
  return html+attackForm(t)+'<details><summary>Входящий урон'+(zombie?' · Стойкость нежити':'')+'</summary>'+
    form(t,'incoming','<small>Иммунитет к яду. '+(kind.defense||'')+'</small>'+field('amount','Урон слуге после защит',1,9999)+
      (zombie?'<small>При падении до 0 хитов · Телосложение +3 против Сл 5 + весь полученный урон. Успех оставляет 1 хит.</small>'+
        check('radiant','Излучение · без Стойкости нежити')+check('critical','Критический удар · без Стойкости нежити')+mode:''),
    'Применить урон слуге')+'</details>'
}

function draw(h,t,tools,state={}){
  active.set(h,{...state,t,hp:t.hp,left:t.left,order:t.order})
  const {hit,critical,unknown,save,second,result}=state
  let html=result||start(t)
  if(hit){
    html+=go(t,'damage',(unknown?'При попадании · ':'')+(critical?'Критический урон':'Урон'))
    if(unknown&&second)html+=go(t,'miss','Промах · ко второй атаке')
  }else{
    if(save)html+=saveForm(t,state)
    if(second)html+=attackForm(t,second)
  }
  if(state.rot)html+=go(t,'rot','Снижение максимума за 24 часа · 3к6')
  if(result)html+=go(t,'','К действиям слуги')
  tools.show(servantName14(t),'<div class="stack featMenu14 servants14">'+html+back()+'</div>')
}

function followup(key){
  if(key==='bow')return ['bow']
  return key==='drain'?['sword','versatile']:['sword','versatile','drain']
}

export function servantCombat14(h,key,target,tools){
  const match=/^combat:([1-9]\d{0,9})(?::([a-z]+))?$/.exec(key)
  const t=match&&h.servants.find(row=>row.id===Number(match[1]))
  if(!t?.hp||!t.left||!servants14.has(t.type))return
  const op=match[2],ctx=active.get(h)
  const show=state=>draw(h,t,tools,state)
  if(!op)return show()
  const live=()=>ctx?.t===t&&active.get(h)===ctx&&h.servants.includes(t)&&t.hp===ctx.hp&&t.left===ctx.left&&
    t.order===ctx.order&&!target.disabled&&target.isConnected!==false
  if(!live())return
  const {result='',hit,critical,second,save}=ctx,first=!result
  const {form}=target,fields=form?.elements
  const fail=text=>{form.querySelector('[role=alert]').textContent=text}
  const roll=(label,groups,finish)=>tools.askDice(label,groups,next=>{
    if(!live())return
    const dice=groups.map(g=>Array.from({length:g.count},()=>next(g.sides)))
    if(dice.some((faces,i)=>faces.some(n=>!valid(n,1,groups[i].sides))))return
    return finish(...dice)
  })
  const d20=(label,bonus,dis,finish,adv=false)=>{
    const mode=fields.mode14?.value
    if(!['normal','adv','dis'].includes(mode))return
    const advantage=adv||mode==='adv',penalty=dis||mode==='dis'
    const count=advantage===penalty?1:2
    const note=count===1?'':penalty?' · помеха':' · преимущество'
    return roll(label,[{sides:20,count,bonus,label:label+note}],faces=>{
      const face=penalty?Math.min(...faces):Math.max(...faces)
      const line=info(label+note,faces.join(' / ')+(bonus>=0?' + ':' − ')+Math.abs(bonus)+' = '+(face+bonus))
      return finish(face,face+bonus,line)
    })
  }

  if(first&&t.type==='mummy'&&(op==='glare'||op==='multi'))
    return show({result:'<h4>'+(op==='multi'?'Мультиатака · затем Гниющий кулак':'Ужасающий взгляд')+'</h4>',save:'glare',second:op==='multi'?['fist']:null})
  if(first&&t.type==='ghast'&&op==='stench')return show({result:'<h4>Зловоние</h4>',save:'stench'})
  if(op==='miss'&&ctx.unknown&&hit&&second)return show({result:result+'<p>Промах</p>',second})

  if(op==='damage'&&hit||op==='rot'&&ctx.rot){
    const rot=op==='rot',factor=critical?2:1
    const groups=rot?[{count:3,sides:6,label:'Максимум хитов'}]:
      [{count:hit.count*factor,sides:hit.sides,bonus:hit.bonus+t.damage,label:hit.type}]
    if(hit?.necrotic)groups.push({count:hit.necrotic*factor,sides:6,label:'некротический'})
    return roll(rot?'Гниение мумии':hit.name+' · урон',groups,(...rolls)=>{
      let total=0,html=result
      for(const [i,g] of groups.entries()){
        const n=rolls[i].reduce((sum,face)=>sum+face,g.bonus||0)
        total+=n
        html+=info(g.label,rolls[i].join(' + ')+(g.bonus?' + '+g.bonus:'')+' = '+n)
      }
      if(rot)return show({result:html+info('За сутки','−'+total+' к максимуму хитов цели')})
      html+=info('Урон до защит цели',total)
      if(hit.save==='drain')html+='<small>Убитый гуманоид через 24 ч станет зомби умертвия, если его не воскресить и не уничтожить тело. Предел · 12 зомби.</small>'
      return show({result:html,save:hit.save,taken:total,second})
    })
  }

  if(!fields)return
  if(op==='attack'&&!hit&&(first||second)){
    const name=fields.weapon14?.value
    if(!Object.hasOwn(attacks(t),name)||second&&!second.includes(name))return
    const a=attacks(t)[name],wight=t.type==='wight',multi=!!fields.multi14?.checked
    if(multi&&(!wight||second))return
    const optional=f=>!f||f.validity?.badInput?NaN:f.value===''?null:f.valueAsNumber
    const ac=optional(fields.ac14),distance=optional(fields.distance14)
    if(ac!==null&&!valid(ac,0,99))return fail('Укажите целый КЗ от 0 до 99 или оставьте поле пустым.')
    if(distance!==null&&!valid(distance,0,9999))return fail('Укажите расстояние в целых футах или оставьте поле пустым.')
    if(distance>(a.range?.[1]||5))return fail('Цель за пределами досягаемости.')
    const dis=wight&&fields.sun14?.checked||!!a.range&&distance>a.range[0]
    const paralyzed=!!fields.paralyzed14?.checked
    if(paralyzed&&a.range&&distance===null)return fail('Укажите расстояние до беспомощной цели для проверки критического попадания.')
    return d20(a.name,a.hit,!!dis,(face,total,line)=>{
      const unknown=face!==20&&face!==1&&ac===null
      const miss=face===1||face!==20&&!unknown&&total<ac
      const critical=!miss&&(face===20||paralyzed&&(!a.range||distance<=5))
      const label=miss?'Промах':unknown?'Сравните с КЗ цели':critical?'Критическое попадание':'Попадание'
      const html=result+line+info(ac===null?'Итог':'КЗ '+ac,label)
      return show({result:html,hit:miss?null:a,critical,unknown,second:multi?followup(name):null})
    },paralyzed)
  }

  if(op==='save'&&save){
    const modifier=fields.modifier14?.valueAsNumber,taken=fields.taken14?.valueAsNumber
    if(!valid(modifier,-99,99))return fail('Укажите целый бонус от −99 до 99.')
    if(save==='drain'&&!valid(taken,0,9999))return fail('Укажите урон после защит от 0 до 9999.')
    const {name,dc}=saves[save]
    return d20(name+' · Сл '+dc,modifier,false,(_,total,line)=>{
      const html=result+line+'<p>'+outcome(save,total,taken)+'</p>'
      return show({result:html,second,rot:save==='rot'&&total<dc})
    })
  }

  if(op==='incoming'&&first){
    const amount=fields.amount14?.valueAsNumber
    if(!valid(amount,1,9999))return fail('Укажите целое число от 1 до 9999.')
    const dc=5+amount,hp=Math.max(0,t.hp-amount)
    const apply=(value,line='')=>{
      if(!live())return
      closeServantCombat14(h)
      setServantHp14(t,value)
      tools.done('Урон слуге · '+amount)
      tools.show(servantName14(t),line+info('Хиты слуги',value||'Уничтожен')+
        (value?go(t,'','К действиям слуги'):'')+back())
    }
    if(hp||t.type!=='zombie'||fields.radiant14?.checked||fields.critical14?.checked)return apply(hp)
    return d20('Стойкость нежити · Сл '+dc,3,false,(_,total,line)=>apply(total>=dc?1:0,line))
  }
}
