import {duration14} from './dnd-14-effects.js'
import {affinityTypes14,elementalTypes14,spellRolls14} from './dnd-14-spells.js'
import {wizardLevel14} from './dnd-14-tradition.js'
import {spellRange14} from './dnd-14-range.js'
import {ancestorElement14} from './dnd-14-draconic.js'

const names={
  careful:'Аккуратное',distant:'Далёкое',heightened:'Непреодолимое',subtle:'Неуловимое',
  extended:'Продлённое',twinned:'Удвоенное',empowered:'Усиленное',quickened:'Ускоренное'
}
const known=(d,key)=>typeof key==='string'&&Object.hasOwn(names,key)&&d.counts.sorcerer>=3&&
  d.choices.some(c=>/^meta\d+$/.test(c.key)&&c.value===names[key]+' заклинание')
const points=d=>d.resources.find(r=>r.key==='sorcery')
export const silentOnly14=(d,row)=>!!d.effects?.bubbles&&!row.noComponents&&row.spell.components.startsWith('В')
export const canSubtle14=d=>known(d,'subtle')&&points(d)?.left>0
const limit=d=>Math.max(1,d.mods[5])

// Twinning looks at possible creature targets at the actual casting level,
// even if the player would aim all the rays at one creature. For spells that
// also work on objects this option applies only to the creature version.
const single=new Set(`
  chill-touch fire-bolt guidance message poison-spray ray-of-frost resistance sacred-flame shocking-grasp
  spare-the-dying thorn-whip true-strike vicious-mockery chromatic-orb compelled-duel cure-wounds
  dissonant-whispers guiding-bolt healing-word inflict-wounds jump mage-armor
  protection-from-evil-and-good ray-of-sickness sanctuary shield-of-faith tashas-hideous-laughter witch-bolt
  animal-messenger barkskin beast-sense crown-of-madness darkvision enlarge-reduce lesser-restoration levitate
  melfs-acid-arrow nystuls-magic-aura phantasmal-force protection-from-poison ray-of-enfeeblement spider-climb
  suggestion warding-bond bestow-curse dispel-magic feign-death gaseous-form haste nondetection
  protection-from-energy remove-curse revivify sending tongues blight death-ward dominate-beast
  freedom-of-movement greater-invisibility otilukes-resilient-sphere phantasmal-killer polymorph stoneskin
  awaken contagion dominate-person dream geas greater-restoration modify-memory planar-binding raise-dead
  reincarnate scrying disintegrate flesh-to-stone harm heal ottos-irresistible-dance true-seeing
  finger-of-death regenerate resurrection sequester dominate-monster feeblemind maze mind-blank
  power-word-stun telepathy foresight imprisonment power-word-heal power-word-kill true-polymorph true-resurrection
`.trim().split(/\s+/))
const singleAtBase=new Set(['animal-friendship','charm-person','command','heroism','longstrider',
  'blindness-deafness','enhance-ability','hold-person','invisibility','fly','banishment','hold-monster'])
function twinnable(d,row,level){
  const {id,range}=row.spell
  if(row.selfOnly||range.startsWith('На себя'))return false
  if(id==='eldritch-blast')return d.level<5
  return single.has(id)||singleAtBase.has(id)&&level===row.spell.level
}

// War Caster restricts the actual target, even on higher slots. A spell can
// offer more targets as long as all of its effects can go to one creature.
const oneOfMany=new Set(`
  acid-splash eldritch-blast bane bless magic-missile aid enthrall scorching-ray
  beacon-of-hope water-breathing water-walk compulsion seeming telekinesis
  chain-lightning mass-suggestion animal-shapes mass-heal plane-shift
`.trim().split(/\s+/))
export function warCasterSpell14(s){
  // Neither a corpse nor a dying, unconscious creature can provoke.
  return s.time==='Действие'&&!s.range.startsWith('На себя')&&s.id!=='revivify'&&s.id!=='spare-the-dying'&&
    (single.has(s.id)||singleAtBase.has(s.id)||oneOfMany.has(s.id))
}
export const warCasterMeta14=key=>key!=='twinned'&&key!=='quickened'

const utility=new Set(['aura-of-vitality','bane','bless','color-spray','confusion','control-weather',
  'cure-wounds','enhance-ability','false-life','guidance','healing-word','heroes-feast','mass-cure-wounds',
  'mass-healing-word','prayer-of-healing','regenerate','resistance','sleep','time-stop','animate-objects'])
function damageDice(spell,level,heroLevel,index){
  const roll=spellRolls14(spell,level,heroLevel)[index]
  if(!roll||roll.sides>12||utility.has(spell.id))return
  if(spell.id==='earthquake'&&index!==2||spell.id==='teleport'&&index!==3||
    spell.id==='prismatic-spray'&&index===0||spell.id==='wish'&&index!==0)return
  return roll
}

// Skip checks, healing, colour rolls and other utility dice when attaching
// a post-damage feature. Omitting the index asks about the whole spell.
export function hasDamageDice14(spell,level,heroLevel,index){
  if(index!==undefined)return Number.isSafeInteger(index)&&!!damageDice(spell,level,heroLevel,index)
  return spellRolls14(spell,level,heroLevel).some((_,i)=>damageDice(spell,level,heroLevel,i))
}

const saveSpell=spell=>spell.checks.includes('Спасбросок')
export const canSculpt14=(h,spell)=>wizardLevel14(h,'evocation')>=2&&spell.school==='Воплощение'&&saveSpell(spell)
export const potent14=(h,spell)=>wizardLevel14(h,'evocation')>=6&&!spell.level&&saveSpell(spell)&&hasDamageDice14(spell,0,h.level)

// Zero dice is the first use. Eligibility depends on the level actually cast,
// not the price of the slot or the school of the wizard spell.
export function overchannelDice14(h,sourceId,spell,level){
  if(sourceId!=='wizard'||wizardLevel14(h,'evocation')<14||!spell.level||!Number.isInteger(level)||
     level<spell.level||level>5||!hasDamageDice14(spell,level,h.level)||h.wild?.effects[33])return
  const used=h.spent.overchannel||0
  return used?(used+1)*level:0
}

function option(d,row,method,key){
  const s=row.spell,level=method.level
  const cost=key==='twinned'?Math.max(1,level):key==='heightened'?3:key==='quickened'?2:1
  let text=''
  switch(key){
    case 'careful':case 'heightened':
      if(s.checks.includes('Спасбросок'))text=key==='careful'?
        'Успех спасброска у выбранных существ, до '+limit(d)+'. Половинный урон при успехе сохраняется.':
        'Одна цель совершает первый спасбросок с помехой.'
      break
    case 'distant':{
      if(method.key==='shapechange')break
      const {range,distant}=spellRange14(d,row,true)
      if(distant)text='Дистанция '+range+' · '+(s.time==='Реакция'?
        'для самой реакции по-прежнему нужен повод в пределах 60 фт.':'размер области не меняется.')
      break
    }
    case 'extended':{
      // Bestow Curse is timed but no longer concentration at these levels,
      // so it does not belong in the character's concentration timer.
      if(s.id==='bestow-curse'&&(level===5||level===6)){
        text='Длительность 16 ч. Концентрация не нужна.'
        break
      }
      const rounds=duration14(s,level,true)
      if(rounds>duration14(s,level))text='Длительность '+(rounds%600===0?rounds/600+' ч.':rounds/10+' мин.')+
        (s.concentration?' Концентрация сохраняется.':'')
      break
    }
    case 'quickened':
      if(method.key!=='ritual'&&s.time.startsWith('Действие'))
        text='Бонусное действие. В этот ход из других заклинаний доступен только заговор за действие.'
      break
    case 'subtle':
      if(!row.noComponents&&/[ВС]/.test(s.components))text='Без слов и жестов.'+(!row.noMaterial&&s.components.includes('М')?' Материальный компонент остаётся.':'')
      break
    case 'twinned':
      if(method.key!=='shapechange'&&twinnable(d,row,level))text='Выберите второе существо в пределах дистанции. Атаки и спасброски раздельные.'
      break
  }
  if(text)return {key,name:names[key]+' заклинание',text,cost}
}

export function metaMenu14(d,row,methods,warCaster=false){
  const pool=points(d)
  if(!pool||!methods.length)return ''
  const options=[],notes=[]
  const silent=silentOnly14(d,row)
  for(const key of Object.keys(names)){
    if(warCaster&&!warCasterMeta14(key))continue
    if(silent&&key!=='subtle'&&key!=='empowered')continue
    if(!known(d,key))continue
    if(key==='empowered'){
      const s=row.spell
      if(hasDamageDice14(s,s.level,d.level))
        notes.push('Усиленное · 1 очко после броска урона. Можно перебросить до '+limit(d)+' костей даже с другой метамагией.')
      continue
    }
    const choices=methods.map(m=>({m,opt:option(d,row,m,key)}))
    const usable=choices.filter(x=>x.opt&&x.opt.cost<=pool.left)
    const selected=usable[0]||choices.find(x=>x.opt)
    if(!selected)continue
    const {name,cost,text}=selected.opt
    const price=key==='twinned'&&usable.some(x=>x.opt.cost!==cost)?'по уровню ячейки':cost+' очк.'
    options.push('<option value="'+key+'"'+(usable.length?'':' disabled')+'>'+name+' · '+price+'</option>')
    const range=usable.length&&usable.length<methods.length?' Доступно · '+usable.map(x=>x.m.name).join(', '):''
    const hint=key==='extended'?'Удвоение длительности, максимум 24 ч.':text
    notes.push(names[key]+' · '+(usable.length?hint+range:'не хватает очков.'))
  }
  if(!notes.length)return ''
  const label='Метамагия · очки '+pool.left+' / '+pool.max
  const control=options.length?'<label class="field">'+label+'<span class="select"><select name="meta14">'+
    (silent?'':'<option value="">Без метамагии</option>')+options.join('')+'</select></span></label>':'<b>'+label+'</b>'
  return control+notes.map(text=>'<small>'+text+'</small>').join('')
}

export function metaNote14(d,row,level,key){
  const opt=known(d,key)&&option(d,row,{level},key)
  return opt?'<p><b>'+opt.name+' · −'+opt.cost+' очк.</b><br>'+opt.text+'</p>':''
}

// Flat bonuses and Empowered Spell are shared by all rays of one casting.
// Elemental Adept instead applies to each qualifying damage roll.
const lastCast=new WeakMap()
export function matchesCast14(h,sourceId,spell,level){
  const cast=lastCast.get(h)
  return !!cast&&cast.spell===spell&&cast.sourceId===sourceId&&cast.level===level
}
export function castOutcome14(h,sourceId,spell,level){
  if(matchesCast14(h,sourceId,spell,level))return lastCast.get(h)
}
export function maximumDamage14(h,sourceId,spell,level,index){
  return !!castOutcome14(h,sourceId,spell,level)?.maximum&&hasDamageDice14(spell,level,h.level,index)
}
export function resetMeta14(h){
  lastCast.delete(h)
}
export function affinityElement14(d,spell){
  const type=ancestorElement14(d)
  if(type&&spellRolls14(spell,spell.level,d.level).some((_,i)=>affinityTypes14(spell.id,i).includes(type)))return type
}

export function applyMeta14(h,d,sourceId,row,method,key='',choice,options={}){
  const {spell}=row,{level}=method
  const {overchannel,protectedCount=0}=options
  if(!Number.isInteger(protectedCount)||protectedCount<0||protectedCount>level+1||protectedCount&&!canSculpt14(h,spell))return false
  if(overchannel!==undefined){
    const count=overchannelDice14(h,sourceId,spell,level)
    if(!Array.isArray(overchannel)||count!==overchannel.length||
       !Array.from(overchannel).every(n=>Number.isInteger(n)&&n>=1&&n<=12))return false
  }
  const cast={sourceId,spell,level,protectedCount,empowered:known(d,'empowered')}
  if(key)cast.meta=key
  if(options.warCaster)cast.warCaster=true
  const element=ancestorElement14(d)
  if(element){
    cast.element=element
    cast.affinity=d.mods[5]
  }
  // The chosen resistance of Fire Shield determines the opposite damage type.
  if(spell.id==='fire-shield')cast.damageType=choice==='Огонь'?'холод':'огонь'
  const resist=options.affinity===true
  if(resist){
    if(!affinityElement14(d,spell)||cast.damageType&&cast.damageType!==element)return false
    if(['chromatic-orb','elemental-weapon','glyph-of-warding'].includes(spell.id))cast.damageType=element
  }
  // Validate both expenses before spending any points or changing the old timer.
  if(key!==''||resist){
    const opt=key===''?{cost:0}:known(d,key)&&option(d,row,method,key)
    const spent=h.spent.sorcery||0
    if(!opt)return false
    const total=spent+opt.cost+Number(resist)
    if(total>(points(d)?.max||0))return false
    h.spent.sorcery=total
  }
  if(resist){
    h.affinity={type:element,left:600}
    cast.resistance=true
  }
  if(overchannel){
    h.spent.overchannel=(h.spent.overchannel||0)+1
    cast.maximum='Перегрузка'
    cast.backlash=overchannel.reduce((sum,n)=>sum+n,0)
    cast.costDice=overchannel.length
  }
  const waves=h.wild?.effects
  if(waves?.[33]&&hasDamageDice14(spell,level,h.level)&&options.waveDamage!==false){
    cast.maximum='Дикая магия'
    delete waves[33]
  }
  if(waves?.[21]&&saveSpell(spell)){
    cast.disadvantage=true
    delete waves[21]
  }
  if(sourceId==='wizard'&&row.spell.school==='Воплощение'&&d.jobs.some(j=>j.sub?.id==='evocation'&&j.levels>=10))
    cast.evocation=d.mods[3]
  lastCast.set(h,cast)
  return true
}

function chooseElement(cast,d,index,insert,live,apply){
  const types=elementalTypes14(cast.spell.id,index)
  const adept=d.origin.elements.map(name=>name.toLowerCase())
  const relevant=type=>adept.includes(type)||cast.affinity>0&&type===cast.element
  if(!types.some(relevant))return
  const choose=type=>apply(type,adept.includes(type))
  if(types.length===1)return choose(types[0])
  if(types.includes(cast.damageType))return choose(cast.damageType)
  const field=insert('<label class="field">Тип урона<span class="select"><select>'+
    '<option value="">Выберите тип урона</option>'+types.map(t=>'<option>'+t+'</option>').join('')+
    '</select></span></label>')
  const select=field.querySelector('select')
  select.onchange=()=>{
    if(!live(field)||cast.damageType||!types.includes(select.value))return
    cast.damageType=select.value
    select.disabled=true
    choose(cast.damageType)
  }
}

export function empowerMenu14(h,d,source,spell,level,index,values,result,{modal,askDice,done}){
  if(!matchesCast14(h,source.id,spell,level))return
  const cast=lastCast.get(h)
  const roll=damageDice(spell,level,d.level,index)
  if(!roll||values.length!==roll.count&&!(roll.critical&&values.length===2*roll.count))return
  const valid=n=>Number.isInteger(n)&&n>=1&&n<=roll.sides
  if(!values.every(valid))return
  const actions=modal.querySelector('.rollActions')
  const live=node=>node.isConnected&&lastCast.get(h)===cast
  function insert(html){
    actions.insertAdjacentHTML('beforebegin',html)
    return actions.previousElementSibling
  }
  // Keep the natural faces for rerolls. The initial result may also contain
  // unrelated dice (Hex) and modifiers, which must not be changed.
  const dice=values.slice()
  const half=potent14(h,spell)&&insert('<small></small>')
  let base=result-values.reduce((a,b)=>a+b,0),adept=false,extra
  const effective=n=>adept&&n===1?2:n
  const face=n=>n===effective(n)?n:'(1 → 2)'
  function refresh(){
    const total=dice.reduce((sum,n)=>sum+effective(n),base)
    modal.querySelector('.diceResult b').textContent=String(total)
    if(half)half.textContent='Мощный заговор · при успешном спасброске '+Math.floor(Math.max(0,total)/2)+' урона без дополнительных эффектов.'
    modal.querySelector('.rolledFaces14').textContent=dice.slice(0,values.length).map(face).join(' + ')
    if(extra)extra.textContent='Бомбардировка заклинаниями · +1к'+roll.sides+' · '+face(dice.at(-1))
  }
  if(half)refresh()
  function offer(key,label){
    if(!(cast[key]>0))return
    const text=label+' · +'+cast[key]
    const button=insert('<button type="button" class="small">'+text+' к этому броску</button>')
    button.onclick=()=>{
      if(!live(button)||!(cast[key]>0))return
      base+=cast[key]
      refresh()
      delete cast[key]
      button.textContent=text+' учтено'
      button.disabled=true
    }
  }
  offer('evocation','Усиленное воплощение')
  chooseElement(cast,d,index,insert,live,(type,eligible)=>{
    if(type===cast.element)offer('affinity','Родство со стихией · '+type)
    if(!eligible||cast.maximum)return
    const field=insert('<div class="stack"><small>Стихийный адепт · '+type+
      '. Игнорируйте сопротивление этому урону. Иммунитет сохраняется.</small>'+
      '<label class="attune row"><input type="checkbox" checked>Считать единицы двойками</label></div>')
    const check=field.querySelector('input')
    check.onchange=()=>{
      if(!live(field))return
      adept=check.checked
      refresh()
    }
    check.onchange()
  })
  // A maximized die is not a natural roll and cannot trigger Bombardment.
  if(cast.maximum)return
  const available=()=>lastCast.get(h)===cast&&cast.empowered&&(h.spent.sorcery||0)<(points(d)?.max||0)
  const label=(n,bonus=false)=>'<label class="attune row"><input type="checkbox">'+(bonus?'Доп. ':'')+n+'</label>'
  let box,bombard
  function bombardment(){
    if(!d.jobs.some(j=>j.sub?.id==='wild'&&j.levels>=18)||extra)return
    if(!dice.includes(roll.sides)||h.spent.bombardment&&cast.bombarded){
      bombard?.remove()
      bombard=null
      return
    }
    if(!bombard)bombard=insert('<button type="button" class="small"></button>')
    const button=bombard
    button.textContent=h.spent.bombardment?'Бомбардировка уже использована · начался другой ход':
      'Бомбардировка заклинаниями · +1к'+roll.sides+' раз за ход'
    const ready=()=>live(button)&&!extra&&dice.includes(roll.sides)&&!h.spent.bombardment
    button.onclick=()=>{
      if(!live(button)||extra)return
      if(h.spent.bombardment){
        // A reaction can be cast on another creature's turn in this round.
        if(cast.bombarded)return
        delete h.spent.bombardment
        bombardment()
        return done()
      }
      if(!ready())return
      askDice('Бомбардировка заклинаниями',[{count:1,sides:roll.sides}],next=>{
        if(!ready())return
        const n=next(roll.sides)
        if(!valid(n))return
        cast.bombarded=true
        h.spent.bombardment=1
        dice.push(n)
        extra=button
        button.disabled=true
        if(box&&available()){
          box.querySelector('.row').insertAdjacentHTML('beforeend',label(n,true))
          box.onchange()
        }
        refresh()
        done()
      })
    }
  }
  bombardment()
  if(!available())return
  const max=limit(d)
  box=insert('<fieldset class="stack"><legend>Усиленное заклинание · 1 очко</legend>'+
    '<small>Выберите кости урона, до '+max+'. Новые результаты обязательны.</small><div class="row wrapRow">'+
    values.map(n=>label(n)).join('')+
    '</div><button type="button" class="small" disabled>Перебросить выбранные</button></fieldset>')
  const button=box.querySelector('button')
  const inputs=()=>[...box.querySelectorAll('input')]
  const selected=()=>inputs().flatMap((input,i)=>input.checked?[i]:[])
  box.onchange=()=>{
    const n=selected().length
    button.disabled=!n||n>max
    for(const input of inputs())input.disabled=!input.checked&&n>=max
  }
  button.onclick=()=>{
    const ids=selected()
    if(!available()||!live(box)||!ids.length||ids.length>max||ids.some(id=>id>=dice.length))return
    askDice('Усиленное заклинание',[{count:ids.length,sides:roll.sides}],next=>{
      if(!available()||!box.isConnected)return
      const faces=ids.map(()=>next(roll.sides))
      if(!faces.every(valid))return
      const changes=ids.map((id,i)=>dice[id]+' → '+faces[i])
      ids.forEach((id,i)=>dice[id]=faces[i])
      cast.empowered=false
      h.spent.sorcery=(h.spent.sorcery||0)+1
      refresh()
      bombardment()
      box.innerHTML='<small>Усиленное заклинание · −1 очко. Переброшено '+changes.join(', ')+'.</small>'
      done()
    })
  }
}
