import {classes, backgrounds, spells, equipment, feats, specialOptions} from './catalog.js'
import {grantClassActions,usePortent,classSurvival,interventionSpells,celestialTemp} from './dnd-class-actions.js'
import {applyWeaponProperty,validWeaponMode} from './dnd-weapon-properties.js'
import {species,originalPortraitStyle} from './species.js'
import {readBastion} from './dnd-table.js'
import {armorerProfile,armorAttack,useArmorPower} from './dnd-armorer.js'
import {readCrafted,craftedProfile,restCrafted,changeCrafted} from './dnd-crafted.js'
import {readReplicas,replicaProfile,replicaLabel,gearId,restReplicas,changeReplica,spellStorage} from './dnd-replicas.js'
import {chargePools,readCharges,changeCharges,spentItem,carriedSupply} from './dnd-charges.js'
import {readStock,stockState,changeStock,protectionTypes} from './dnd-inscriptions.js'
import {itemSpells} from './dnd-item-spells.js'
import {configureRelic,relicState,relicSpells,staffModes} from './dnd-relic-spells.js'
import {itemPowers,readItemPowers,changeItemPower,recoveryRule,itemActivation,itemRecord,chooseRune,specifyRing,gearVariants,absorptionLimit,ringMaterial,preparedSpells,endItemEffect,studyAbility,returnPoint,keepsItemEffect} from './dnd-item-powers.js'
import {itemActions} from './dnd-item-actions.js'
import {deviceActions} from './dnd-devices.js'
import {containerRule,containerSummary,containerDice,changeContainer} from './dnd-item-containers.js'
import {configureItem,itemDetails,clearBondSettings} from './dnd-item-details.js'
import {rodState,changeRod,rodSlots} from './dnd-rods.js'
import {dragonmark,markAbility,markCheck,grantFeatSpells,featResources,aberrantOptions,applyAberrant} from './dnd-feats.js'
import {summonRule,summonFamily,summonVariants,carriedSummon,ownsSummon,transformed,prepareManual,waitTime} from './dnd-item-summons.js'
import {potionChoices,potionPlan,potionRoll,applyPotion,potionStrength,potionSize,syncHeroism} from './dnd-potions.js'
import {readSession,stopFocus,concentrationDC,applyCast,rollBonuses} from './dnd-session.js'
import {undeadTargets,changeSummonHP} from './dnd-summons.js'
import {customSpell,spellModes,heroSpell,isRitual,spellBreaker,restoresHP,spellRolls} from './dnd-spells.js'
import {readBattle,tickEffects,gearBonuses,battle,rollEffects,attunementReason,spellFocus,damageTypes,damageAfter,durations,itemBonus,eligibleWeapon,weaponDamage,itemResistances} from './dnd-effects.js'
import {hurtShape14,healShape14} from './dnd-14-shape.js'
import {hurtSheep14,healSheep14} from './dnd-14-wild.js'
import {absorbWard14} from './dnd-14-ward.js'
import {hunterFamilies} from './dnd-azeroth.js'
import {hasAzeroth,restAzeroth} from './dnd-azeroth-feats.js'
import {raceCatalog,wowFeats,wowSpells,jobFor,jobKey,levelChoices,raceFor,normalizePath,progression,combineMagic,extraTraining,featRequirement,classRequirement,casterType,thirdCaster} from './dnd-career.js'
import {book,canonicalItemName,classFeatureKey} from './book.js'
import {ebonBladeSpells} from './dnd-azeroth-features.js'
import {priestSpells} from './dnd-azeroth-domains.js'
import {druidForms,formDefense,applyFormChecks,moonSpells,canCastInForm,readWildSlots,readFormGear,gearAway,formInventory} from './dnd-forms.js'
import {classCompanions,readCompanions,restCompanions} from './dnd-companions.js'
import {articles} from './book-data.js'

import {abilities,skills,skillStat,skillLabel} from './dnd-skills.js'
export {abilities,skills,skillStat,skillLabel}
export const short = ['Сил','Лов','Тел','Инт','Мдр','Хар']
export const passiveSkills=['Восприятие','Проницательность','Расследование']
export const codes=['str','dex','con','int','wis','cha']
export const coinRates={pp:1000,gp:100,ep:50,sp:10,cp:1}
export const coinLabels={pp:'ПМ',gp:'ЗМ',ep:'ЭМ',sp:'СМ',cp:'ММ'}
export const trainingKeys={light_armor:'armor-light',medium_armor:'armor-medium',heavy_armor:'armor-heavy',shield:'armor-label',simple:'weapon-simple',martial:'weapon-martial'}
export const conditions={blinded:'Ослеплённый',charmed:'Очарованный',deafened:'Оглохший',frightened:'Испуганный',grappled:'Схваченный',incapacitated:'Недееспособный',invisible:'Невидимый',paralyzed:'Парализованный',petrified:'Окаменевший',poisoned:'Отравленный',prone:'Лежащий ничком',restrained:'Опутанный',stunned:'Ошеломлённый',unconscious:'Бессознательный'}
export const physical={age:'Возраст',height:'Рост',weight:'Вес',eyes:'Глаза',skin:'Кожа',hair:'Волосы'}
export const commonLanguages=['Эльфийский','Дварфийский','Великаний','Гномий','Гоблинский','Драконий','Орочий','Язык полуросликов','Общий жестовый']
const languages=[...commonLanguages,'Язык Бездны','Небесный','Глубинная речь','Инфернальный','Первичный','Сильван','Подземный','Воровской жаргон','Друидический']
const illidariLanguages=['Эредун','Натрезимский']
const languageNames=new Map(['Общий',...languages,...illidariLanguages].map(s=>[s.toLowerCase(),s]))
languageNames.set('полуросликов','Язык полуросликов').set('всеобщий язык жестов','Общий жестовый').set('бездны','Язык Бездны')
export const languageName=s=>languageNames.get(String(s).toLowerCase())??s
// Lists from outside the builder need not put the two standard choices first.
export function languageChoices(known,fixed){
  const free=[...new Set(known.map(languageName))].filter(s=>!fixed.has(s))
  const common=free.filter(s=>commonLanguages.includes(s)).slice(0,2)
  return {common,extra:free.filter(s=>!common.includes(s))}
}
const instruments = 'Бандура|Барабан|Виола да гамба|Волынка|Дульцимер|Лира|Лютня|Рожок|Флейта|Флейта Пана|Цистра|Шалмей|Яртинг'.split('|')
const tools = equipment.filter(i=>i.group==='artisan_tool').map(i=>i.name)
const crafterTools = tools.filter(name=>['гончара','каменщика','кожевника','кузнеца','плотника','резчика по дереву','ремонтника','ткача'].some(kind=>name==='Инструменты '+kind))
const games = ['Кости','Игральные карты','Драконьи шахматы','Ставка трёх драконов']
const allTools = equipment.filter(i=>['artisan_tool','toolkit'].includes(i.group) && !['Игровой набор','Музыкальный инструмент'].includes(i.name)).map(i=>i.name)
export const proficiencyOptions={known:['Общий',...languages],toolList:allTools}
export const armors = equipment.filter(i=>i.group.endsWith('_armor'))
export const origins = feats.filter(f=>f.kind==='origin').map(f=>f.name)
export const backgroundTools=[...new Set([...allTools,...backgrounds.map(b=>b.tool).filter(t=>!t.startsWith('Выберите'))])].sort((a,b)=>a.localeCompare(b,'ru'))
export const backgroundFor=h=>h.bg===-1?h.customBg:backgrounds[h.bg]
const cleanText=(s,max)=>typeof s==='string'?s.trim().slice(0,max):''
export function customBackground(data){
  if(!data||!cleanText(data.name,80)||!origins.includes(data.feat)||!backgroundTools.includes(data.tool))return null
  const distinct=(values,options,n)=>Array.isArray(values)&&values.length===n&&new Set(values).size===n&&values.every(v=>options.includes(v))
  if(!distinct(data.stats,[0,1,2,3,4,5],3)||!distinct(data.skills,skills,2))return null
  return {name:cleanText(data.name,80),stats:[...data.stats],skills:[...data.skills],tool:data.tool,feat:data.feat,
    gear:cleanText(data.gear,600)||'50 ЗМ',description:cleanText(data.description,3000)}
}
export const rewardTargets={
  hp:'Максимум хитов',ac:'Класс Защиты',speed:'Скорость, фт.',initiative:'Инициатива',dark:'Тёмное зрение, фт.',
  spellAttack:'Атаки заклинаниями',spellDC:'Сл заклинаний',pb:'Бонус владения',
  ...Object.fromEntries(abilities.flatMap((name,i)=>[['scores.'+i,name],['saving.'+i,'Спасбросок · '+name]])),
  ...Object.fromEntries(skills.map((name,i)=>['skills.'+i,'Навык · '+skillLabel(name)]))
}
export {spellModes}
const rewardSpells=new Map([...spells,...wowSpells].map(s=>[s.id,s]))
const rewardFeats=new Map([...feats,...wowFeats].map(f=>[f.name,f]))
export function rewardDetails(r){
  return [r.description,r.increase&&abilities[r.ability]+' +'+r.increase,
    r.trained?.length&&'Навыки · '+r.trained.map(skillLabel).join(', '),
    r.saves?.length&&'Спасброски · '+r.saves.map(i=>short[i]).join(', '),
    r.target&&rewardTargets[r.target]+' '+sign(r.value)].filter(Boolean)
}
export function campaignReward(data){
  if(!data||typeof data.id!=='string'||!/^[a-z0-9]{1,12}$/.test(data.id))return null
  const feat=rewardFeats.get(data.feat)
  const name=feat?.name||cleanText(data.name,100)
  if(!name||data.feat&&!feat)return null
  const target=data.target||'',value=target?data.value:0
  if(target&&(typeof target!=='string'||!Object.hasOwn(rewardTargets,target)||!Number.isInteger(value)||!value||Math.abs(value)>999))return null
  const reward={id:data.id,name,feat:feat?.name||'',description:cleanText(data.description,3000),target,value}
  if(feat)return reward
  const selected=(options,values)=>options.filter(x=>Array.isArray(values)&&values.includes(x))
  const ability=Number.isInteger(data.ability)&&abilities[data.ability]?data.ability:-1
  const increase=ability<0?0:clamp(data.increase??1,1,30)
  const known=new Map()
  for(const entry of Array.isArray(data.spells)?data.spells:[]){
    const spell=rewardSpells.get(entry?.id)
    if(!spell||known.has(spell.id))continue
    const mode=typeof entry.mode==='string'&&Object.hasOwn(spellModes,entry.mode)?entry.mode:'slots'
    known.set(spell.id,{id:spell.id,mode:spell.level?mode:'will'})
  }
  return {...reward,ability,increase,trained:selected(skills,data.trained),saves:selected([0,1,2,3,4,5],data.saves),
    stat:Number.isInteger(data.stat)&&abilities[data.stat]?data.stat:3,spells:[...known.values()]}
}
function campaignBonuses(h){
  const adj={...h.adjustments}
  function add(target,value){
    if(!target)return
    const [key,i]=target.split('.')
    if(i===undefined)adj[key]=(adj[key]||0)+value
    else{
      adj[key]=[...(adj[key]||Array(key==='skills'?skills.length:6).fill(0))]
      adj[key][i]+=value
    }
  }
  for(const r of h.rewards){
    add(r.target,r.value)
    if(r.increase)add('scores.'+r.ability,r.increase)
  }
  return adj
}
export const styles = feats.filter(f=>f.kind==='fighting_style').map(f=>f.name)
export const standard = [15,14,13,12,10,8]
// PHB 2024, ch. 2, Standard Array by Class. The order is STR DEX CON INT WIS CHA.
const phbArrays={
  barbarian:[15,13,14,10,12,8],bard:[8,14,12,13,10,15],cleric:[14,8,13,10,15,12],
  druid:[8,12,14,13,15,10],fighter:[15,14,13,8,10,12],monk:[12,15,13,10,14,8],
  paladin:[15,10,13,8,12,14],ranger:[12,15,13,8,14,10],rogue:[12,15,13,14,10,8],
  sorcerer:[10,13,14,8,12,15],warlock:[8,14,13,12,10,15],wizard:[8,12,13,15,14,10]
}
export const phbArray=c=>c.path?undefined:phbArrays[c.id]?.slice()
const priorities = {
  pugilist:'021435',
  barbarian:'021435',bard:'512430',fighter:'021435',wizard:'312450',druid:'421350',cleric:'421053',
  warlock:'521430',monk:'142053',paladin:'052413',rogue:'142350',ranger:'142035',sorcerer:'521430',artificer:'321405'
}
export const cost = v=>[0,1,2,3,4,5,7,9][v-8]
export const points = a=>a.reduce((n,x)=>n+cost(x),0)
export const buyScores=[8,9,10,11,12,13,14,15]
export function scoreChoices(h,i){
  if(h.mode==='standard'||h.mode==='roll')return [...new Set(h.scores)].sort((a,b)=>a-b)
  if(h.mode!=='buy')return []
  const left=27-points(h.scores)+cost(h.scores[i])
  return buyScores.filter(n=>cost(n)<=left)
}
export const sign = n=>n<0?'−'+Math.abs(n):'+'+n
export const dice = sides=>1+Math.floor(Math.random()*sides)
export const pick = arr=>arr[dice(arr.length)-1]
export const clamp = (n,lo,hi)=>Math.min(hi,Math.max(lo,Math.floor(Number(n)||0)))
export const rollStat = (roll=dice)=>Array.from({length:4},()=>roll(6)).sort((a,b)=>a-b).slice(1).reduce((a,b)=>a+b)
export const randomName = ()=>pick('Лиора Кай Орин Нивея Исса Астер Марек Брин Эйрин Фарен Мира Ольгерд Тави Элвин Кира Торин Элин Лаэрт'.split(' '))+' '+pick('Рейн Дрейк Сильвер Вейл Ривен Нокс Эмбер Сторм Грей Роан Таль Эверин Винд Скай'.split(' '))
export function createHero(random=false){
  return {
    version:1, name:random?randomName():'Элира Вейл', level:1, race:random?dice(10)-1:1, job:random?dice(classes.length)-1:10,
    bg:random?dice(16)-1:9, customBg:null, rewards:[], line:0, size:'Средний', origin:'Везучий', subclass:0, style:'Стрельба', order:0,
    mode:'auto', scores:[...standard], scheme:'pair', plus2:-1, plus1:-1, choices:{}, picks:{},
    swapTools:false,rulePermissions:[],
    gear:0, goldBg:false, armor:'auto', shield:'auto', extra:'', custom:'', cart:[], loot:[], extraGold:0,
    player:'', alignment:'', appearance:'', hook:'', reason:'', past:'', weakness:'', notes:'', journal:'', portrait:'',
    portraitStyle:random?pick(['male','female']):'female',portraitHidden:false,
    damage:0, temp:0, massiveDamage:false, spent:{}, trinkets:2, createdSlots:[], resources:[], adjustments:{}, noBgPack:false,
    beastForm:null,companions:{},wildSlots:[],droppedGear:[],
    focus:null,buffs:[],conditionRounds:{},summons:[],customSpells:[],crafted:readCrafted(),replicas:readReplicas(),
    experience:0,inspiration:false,exhaustion:0,deathSuccesses:0,deathFails:0,conditions:[],
    wow:false,bastion:readBastion(),path:[],wards:{resist:[],immune:[],weak:[]},effects:{},attacks:[],attunements:[],refs:[],magicItems:[],coins:null,blocks:[],unmappedCards:[],...Object.fromEntries(Object.keys(physical).map(k=>[k,'']))
  }
}

const bookSpellIds=new Set([...rewardSpells.values()].filter(s=>s.level).map(s=>s.id))
export function readHero(input){
  if(!input || input.version!==1 || typeof input.name!=='string' || ![input.job,input.race,input.bg,input.level].every(Number.isInteger)
      || ['wow','wowJob','wowRace'].some(key=>input[key]!=null&&typeof input[key]!=='boolean')
      || !jobFor(input) || !raceCatalog(input)[input.race] || !backgrounds[input.bg]&&input.bg!==-1 || input.level<1 || input.level>20) throw Error('Нужен JSON персонажа из Кузницы героев.')
  const h=createHero()
  for(const key of ['wowJob','wowRace'])if(typeof input[key]==='boolean')h[key]=input[key]
  for(const key of Object.keys(h)){
    const val=input[key]
    if(typeof val!==typeof h[key]) continue
    if(typeof val==='string') h[key]=val.slice(0, key==='portrait'?400000:6000)
    if(typeof val==='number' && Number.isSafeInteger(val) || typeof val==='boolean') h[key]=val
  }
  h.bastion=readBastion(input.bastion)
  h.crafted=readCrafted(input.crafted)
  h.replicas=readReplicas(input.replicas)
  h.trinkets=clamp(h.trinkets,0,4)
  readBattle(h,input)
  h.companions=readCompanions(input.companions)
  h.wildSlots=readWildSlots(input.wildSlots)
  const form=input.beastForm
  h.droppedGear=readFormGear(input.droppedGear)
  if(typeof form?.key==='string'&&Number.isInteger(form.left)&&form.left>0){
    h.beastForm={key:form.key,left:form.left,wear:form.wear===true}
    const kept=readFormGear(form.kept).filter(id=>!h.droppedGear.includes(id))
    if(!h.beastForm.wear&&kept.length)h.beastForm.kept=kept
  }
  h.path=input.path
  normalizePath(h)
  if(h.portrait && !/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(h.portrait)) throw Error('Некорректный формат портрета.')
  if(!['male','female'].includes(input.portraitStyle))h.portraitStyle=originalPortraitStyle(raceFor(h).art??h.race)
  if(!h.portrait)h.portraitHidden=false
  if(!Array.isArray(input.scores) || input.scores.length!==6 || !input.scores.every(Number.isInteger)) throw Error('Проверьте характеристики в файле.')
  h.scores=input.scores.map(n=>clamp(n,1,30))
  if(Number.isFinite(input.extraGold)) h.extraGold=input.extraGold
  h.experience=clamp(h.experience,0,999999999)
  h.exhaustion=clamp(h.exhaustion,0,6)
  if(Array.isArray(input.createdSlots))h.createdSlots=Array.from(input.createdSlots.slice(0,5),n=>Number.isSafeInteger(n)?clamp(n,0,999):0)
  for(const key of ['deathSuccesses','deathFails'])h[key]=clamp(h[key],0,3)
  const rows=(key,max)=>Array.isArray(input[key])?input[key].slice(0,max).filter(v=>v&&typeof v==='object'):[]
  h.customBg=customBackground(input.customBg)
  if(h.bg===-1&&!h.customBg)throw Error('Проверьте свою предысторию в файле персонажа.')
  for(const row of rows('rewards',100)){
    const reward=campaignReward(row)
    if(reward&&!h.rewards.some(r=>r.id===reward.id))h.rewards.push(reward)
  }
  const clean=(v,n=250)=>typeof v==='string'?v.slice(0,n):''
  if(Array.isArray(input.conditions))h.conditions=[...new Set(input.conditions.map(v=>clean(v,80)).filter(Boolean))].slice(0,40)
  for(const entry of rows('customSpells',100)){
    const spell=customSpell(entry)
    if(spell&&!h.customSpells.some(s=>s.id===spell.id))h.customSpells.push(spell)
  }
  h.attunements=rows('attunements',30).map(a=>{
    return {name:canonicalItemName(clean(a.name)),checked:a.checked===true}
  })
  if(Array.isArray(input.refs))h.refs=[...new Set(input.refs.filter(k=>book.has(k)))].slice(0,100)
  for(const row of rows('magicItems',100)){
    if(!changeMagicItem(h,row.key,'take',row.bonus))continue
    const item=h.magicItems.at(-1),entry=book.get(row.key)
    item.equipped=row.equipped===true
    readCharges(entry,item,row)
    readStock(entry,item,row)
    readItemPowers(entry,item,row)
    if(typeof row.weaponTarget==='string'&&itemBonus(entry)?.kind==='Weapon')item.weaponTarget=clean(row.weaponTarget,260)
    if(row.weaponMode&&validWeaponMode(entry,row.weaponMode))item.weaponMode=row.weaponMode
    if(entry.en==='Manifold Tool'&&tools.includes(row.tool))item.tool=row.tool
    if(row.battleReady===true&&itemBonus(entry)?.kind==='Weapon')item.battleReady=true
    if(itemResistances(entry)?.includes(row.resistance))item.resistance=row.resistance
  }
  readSession(h,input)
  for(const item of [...h.magicItems,...h.replicas.items])
    if(item.component&&!ringMaterial(heroSpell(h,item.component)))delete item.component
  h.blocks=rows('blocks',80).map(b=>({key:clean(b.key,80),title:clean(b.title),text:clean(b.text,30000)})).filter(b=>b.text)
  h.unmappedCards=rows('unmappedCards',500).filter(c=>['prepared','book'].includes(c.list)&&typeof c.id==='string'&&/^[a-f0-9]{24}$/i.test(c.id))
    .map(({list,id})=>({list,id}))
  h.attacks=rows('attacks',200).map(a=>({
    name:clean(a.name),stat:Number.isInteger(a.stat)?clamp(a.stat,-1,5):-1,trained:a.trained===true,
    bonus:clamp(a.bonus,-9999,9999),damage:clean(a.damage),type:clean(a.type),notes:clean(a.notes,6000)
  })).filter(a=>a.name)
  if(input.coins&&typeof input.coins==='object')h.coins=Object.fromEntries(Object.keys(coinRates).map(k=>[k,clamp(input.coins[k],0,99999999)]))
  const adj=input.adjustments
  if(adj && typeof adj==='object'){
    for(const k of ['hp','ac','speed','initiative','dark','pb','spellAttack','spellDC']){
      if(Number.isInteger(adj[k])&&adj[k]) h.adjustments[k]=clamp(adj[k],-9999,9999)
    }
    for(const [key,n] of Object.entries({scores:6,skills:skills.length,passive:3,saving:6,slots:9})){
      if(Array.isArray(adj[key])&&adj[key].length===n&&adj[key].every(Number.isInteger))
        h.adjustments[key]=adj[key].map(v=>clamp(v,-9999,9999))
    }
    for(const key of ['trained','expert','known','toolList','saves','mastery']){
      if(!Array.isArray(adj[key]))continue
      const valid=value=>key==='saves'?Number.isInteger(value)&&value>=0&&value<=5:
        ['trained','expert'].includes(key)?skills.includes(value):typeof value==='string'&&value.length<=150
      h.adjustments[key]=[...new Set(adj[key].filter(valid))].slice(0,100)
    }
    if(Array.isArray(adj.training))h.adjustments.training=Object.keys(trainingKeys).filter(k=>adj.training.includes(k))
    if(codes.includes(adj.spellStat))h.adjustments.spellStat=adj.spellStat
  }
  if(Array.isArray(input.rulePermissions))h.rulePermissions=[...new Set(input.rulePermissions.filter(s=>typeof s==='string'&&s.length<=500))].slice(0,100)
  if(!['auto','phb','standard','manual','buy','roll'].includes(h.mode)) h.mode='auto'
  if(h.mode==='standard' && String([...h.scores].sort((a,b)=>b-a))!==String(standard)) h.mode='auto'
  if(h.mode==='buy' && (h.scores.some(n=>n<8||n>15)||points(h.scores)>27)) h.mode='auto'
  if(Array.isArray(input.cart)) h.cart=input.cart.filter(i=>Number.isInteger(i)&&equipment[i]?.price!=null).slice(0,500)
  if(Array.isArray(input.loot)) h.loot=input.loot.filter(i=>Number.isInteger(i)&&equipment[i]).slice(0,500)
  if(Array.isArray(input.resources)) h.resources=input.resources.slice(0,50).filter(r=>r && typeof r.name==='string' && Number.isSafeInteger(r.max)).map(r=>({
    name:r.name.slice(0,60),max:clamp(r.max,1,999),short:r.short===true,...(r.manual===true?{manual:true}:{})
  }))
  for(const field of ['picks','spent','choices']){
    for(const [k,v] of Object.entries(input[field]||{}).slice(0,300)){
      if(!/^[a-zA-Z0-9_-]{1,60}$/.test(k)||Object.hasOwn(Object.prototype,k)) continue
      if(field==='choices' && (typeof v==='string'||Number.isSafeInteger(v))) h.choices[k]=typeof v==='string'?v.slice(0,150):v
      if(field==='spent' && Number.isSafeInteger(v)) h.spent[k]=clamp(v,0,999)
      if(field==='picks' && Array.isArray(v)) h.picks[k]=k==='book'||k==='wizard_book'
        ?[...new Set(v.filter(id=>bookSpellIds.has(id)||h.customSpells.some(s=>s.inBook&&s.id===id)))]
        :v.filter(id=>typeof id==='string' && id.length<=100).slice(0,100)
    }
  }
  // The old positional fighter counters shifted by one when Battle Master added
  // superiority dice. Migrate once so selecting another subclass cannot move uses.
  const fighter=progression(h).jobs.find(j=>j.id==='fighter')
  if(fighter){
    const prefix=jobFor(h)===fighter.c?'':'fighter_'
    const offset=Number(fighter.sub?.name==='Мастер боя')
    for(const [index,name] of [[2,'surge'],[3,'indomitable']]){
      const old=prefix+'r'+(index+offset)
      if(Object.hasOwn(h.spent,old)){
        h.spent[prefix+name]??=h.spent[old]
        delete h.spent[old]
      }
    }
  }
  // Only migrate a replacement actually granted by the old sheet, not a stale slot.
  const {prof}=calculate(h)
  if(input.swapTools===undefined&&prof.duplicateTool&&!h.adjustments.toolList&&
      allTools.includes(h.choices.swap0)&&h.choices.swap0!==backgroundFor(h).tool){
    h.swapTools=true
    calculate(h)
  }
  return h
}

// Each slot belongs to one source. Preserve existing choices while excluding duplicates.
export const darkGifts=feats.filter(f=>f.kind==='dark_gift').map(f=>f.name)
export function backgroundFeats(b){
  if(!b.darkGift)return [b.feat]
  return [b.feat,...darkGifts.filter(name=>name!==b.feat)]
}

export function attunementLimit(h,jobs=progression(h).jobs){
  if(jobs.some(j=>j.sub?.name==='Вор'&&j.levels>=13))return 4
  const level=jobs.find(j=>j.id==='artificer')?.levels||0
  return 3+[10,14,18].filter(n=>level>=n).length
}
const sameName=(a,b)=>a.trim().toLowerCase().replaceAll('ё','е')===b.trim().toLowerCase().replaceAll('ё','е')
export function endOgreCurse(h){
  if(h.choices.ogreCurse!==1)return false
  const crown=[...book.values()].find(e=>e.magicItem&&e.en==='Crown of the Ogre King')
  for(const slot of h.attunements)if(sameName(slot.name,crown.name))slot.checked=false
  delete h.choices.ogreCurse
  return true
}
export function endArmorCurse(h){
  if(!h.vulnerabilityCurse)return false
  const armor=[...book.values()].find(e=>e.magicItem&&e.en==='Armor of Vulnerability')
  for(const slot of h.attunements)if(sameName(slot.name,armor.name))slot.checked=false
  delete h.vulnerabilityCurse
  return true
}
const hasBagAnimals=(h,entry,item)=>entry.en==='Bag of Tricks'&&h.summons.some(s=>ownsSummon(item,s))
export function prepareContainer(h,id,key,input={}){
  if(h?.version!==1||h.system&&h.system!=='dnd5e24')return
  const available=d=>{
    const item=d.magicGear.items.find(m=>m.id===id)
    if(!item?.containerRule||item.away)return
    if(key==='tear'&&!item.active)return
    if(['tear','illusion','draw','clone','grow'].includes(key)&&(d.conditions.has('incapacitated')||d.effects.potionGas||
      h.damage>=d.hp||isDead(h,d)))return
    return itemRecord(h,item)
  }
  const record=available(calculate(h))
  if(!record)return
  const original=record.container,entry=book.get(record.key)
  let used=false
  return {dice:containerDice(key),apply(roll=dice){
    if(used||available(calculate(h))!==record||record.container!==original)return false
    used=true
    const next=changeContainer(entry,original,key,input,roll)
    if(!next)return false
    record.container=next
    return true
  }}
}
export function changeMagicItem(h,key,action,bonus){
  const replica=typeof key==='string'&&key.startsWith('replica-')&&replicaProfile(h,progression(h).jobs)?.items.find(m=>gearId(m)===key)
  if(replica&&!['equip','attune','itemResistance','weaponTarget','weaponMode','tool','battleReady','charges','usePower','resetPowers','runeType','component','relicSetup',
    'configureItem','useDream','recordDream','useFoot','perfume','castOffArmor','holdShield'].includes(action))return false
  const entry=book.get(replica?replica.key:key)
  if(!entry?.magicItem)return false
  const name=replica?replicaLabel(replica):entry.name
  let item=replica||h.magicItems.find(m=>m.key===key)
  if(item&&gearAway(h,key)&&!['remove','resetPowers','charges','planeDie','skipPlaneDice'].includes(action))return false
  if(['setEnergy','absorbSpell','enterPlane','exitPlane','rodLoad','planeDie','skipPlaneDice'].includes(action)){
    if(!item)return false
    const d=calculate(h),m=d.magicGear.items.find(x=>x.id===key)
    if(!m)return false
    if(action==='rodLoad'){
      if(entry.en!=='Immovable Rod'||!m.active||!item.effectRounds||!Number.isFinite(bonus)||bonus<0)return false
      if(bonus>8000)endItemEffect(item)
      return true
    }
    if(action==='skipPlaneDice'||action==='planeDie'){
      const r=item.retreat
      if(!r?.heals)return false
      if(action==='skipPlaneDice')r.heals=0
      else{
        const resource=d.resources.find(p=>p.hitDie===bonus?.sides)
        if(!resource||!h.damage||isDead(h,d))return false
        const outcome=healHitDie(h,d,healingDie(d,resource),()=>bonus.face)
        if(!outcome)return false
        if(h.damage)r.heals--
        else r.heals=0
      }
      if(!r.heals&&!r.wait&&!r.left)delete item.retreat
      return true
    }
    if(action!=='setEnergy'&&(d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d)||d.effects.potionGas))return false
    return changeRod(m,item,action,bonus,d)
  }
  if(action==='relicSetup')return configureRelic(calculate(h).magicGear.items.find(m=>m.id===key),item,bonus,h.wow)
  if(action==='castOffArmor'||action==='holdShield'||action==='configureItem'&&entry.en==='Shield of Expression'){
    const d=calculate(h)
    if(!item||!d.magicGear.items.find(m=>m.id===key)?.active||d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d)||d.effects.potionGas)return false
    if(action==='castOffArmor'){
      if(entry.en!=='Cast-Off Armor'||!d.worn)return false
      item.equipped=false
      h.armor='none'
    }else if(action==='holdShield'){
      if(d.shield||!['Animated Shield','Shield of Expression'].includes(entry.en))return false
      h.shield='yes'
    }else return d.shield&&configureItem(entry,item,bonus)
    return true
  }
  if(action==='configureItem'||action==='recordDream'||action==='useDream'||action==='useFoot'||action==='perfume'){
    if(!item)return false
    const d=calculate(h),current=d.magicGear.items.find(m=>m.id===key)
    if(!current?.active||isDead(h,d))return false
    if(action==='configureItem')return configureItem(entry,item,bonus)
    if(action==='useFoot'&&entry.en==='Lucky Foot')item.consumed=true
    else if(action==='useDream'&&entry.en==='Dream Weaver'&&item.dream&&item.dream===bonus)delete item.dream
    else if(d.conditions.has('incapacitated')||h.damage>=d.hp||d.effects.potionGas)return false
    else if(action==='perfume'&&entry.en==='Perfume of Bewitching'){
      item.consumed=true
      h.effects.perfume=600
    }else if(action==='recordDream'&&entry.en==='Dream Weaver'&&Number.isInteger(bonus)&&bonus>0&&bonus<=20&&
      !item.dream&&changeItemPower(entry,item,'usePower','dream'))item.dream=bonus
    else return false
    return true
  }
  if(action==='returnPoint'){
    if(!item||entry.en!=='Hearthstone'||!returnPoint(bonus))return false
    const d=calculate(h)
    if(!d.magicGear.items.find(m=>m.id===key)?.active||d.conditions.has('incapacitated')||d.effects.potionGas||isDead(h,d)||h.damage>=d.hp)return false
    item.returnPoint=returnPoint(bonus)
    return true
  }
  if(action==='studyBook'){
    if(!item||studyAbility(entry)==null||item.studyHours===48||!Number.isInteger(bonus)||bonus<0||bonus>48)return false
    if(bonus===48){
      const d=calculate(h),study=d.magicGear.items.find(m=>m.id===key)?.study
      if(!study||study.blocked)return false
      // The book loses its magic. The character keeps the benefit even if
      // the physical book is given away or a temporary score effect ends.
      const reward=campaignReward({id:crypto.randomUUID().slice(-12),name,ability:study.stat,increase:study.gain,
        description:'Изучение книги · 48 часов за срок до шести дней.'})
      if(!reward||h.rewards.some(r=>r.id===reward.id))return false
      h.rewards.push(reward)
    }
    if(bonus)item.studyHours=bonus
    else delete item.studyHours
    return true
  }
  if(action==='specifySummon'){
    const target=summonVariants(entry,h.wow).find(e=>e.key===bonus)
    if(!item||!target||h.magicItems.some(m=>m.key===bonus))return false
    item.key=bonus
    item.equipped=false
    readCharges(target,item,item)
    return true
  }
  if(action==='specifyRing'||action==='specifyVariant')return specifyRing(h,item,bonus,action==='specifyVariant')
  if(action==='component'){
    if(!item||entry.en!=='Spell Component Ring')return false
    const d=calculate(h)
    if(!d.magicGear.items.find(m=>m.id===key)?.active||d.conditions.has('incapacitated')||d.effects.potionGas||isDead(h,d)||h.damage>=d.hp)return false
    if(bonus==='')delete item.component
    else if(d.ringOptions.some(s=>s.id===bonus))item.component=bonus
    else return false
    return true
  }
  if(action==='staffMode'){
    if(!item||entry.en!=='Staff of Light and Shadow'||!staffModes.includes(bonus)||
      !calculate(h).magicGear.items.find(m=>m.id===key)?.bonded)return false
    item.staffMode=bonus
    return true
  }
  if(action==='runeType'){
    if(!item||!calculate(h).magicGear.items.find(m=>m.id===key)?.bonded)return false
    return chooseRune(entry,item,bonus)
  }
  if(action==='charges'){
    if(!item||!bonus)return false
    const animals=hasBagAnimals(h,entry,item)
    if(!changeCharges(entry,item,bonus,animals))return false
    if(animals&&bonus.action==='recover')
      h.summons=h.summons.filter(s=>!ownsSummon(item,s))
    return true
  }
  // Rest-bound powers are recovered by rest(), not the manual dawn button.
  if(action==='resetPowers'&&bonus!=='dawn'&&bonus!=='dusk')return false
  if(action==='usePower'||action==='resetPowers')return !!item&&changeItemPower(entry,item,action,bonus)
  if(action==='readWard'){
    const index=protectionTypes.indexOf(bonus)
    if(!item||!item.wardScrolls||index<1||!item.wardScrolls.includes(bonus))return false
    const d=calculate(h)
    if(d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d)||d.effects.potionGas)return false
    if(!changeStock(h,item,entry,'consume',bonus))return false
    h.effects['scrollWard'+index]=50
    return true
  }
  if(['addCopy','consume','inscribe','wardType'].includes(action))return !!item&&changeStock(h,item,entry,action,bonus)
  const focus=spellFocus(entry,bonus)
  const enhancement=itemBonus(entry,bonus)
  if(action==='itemBonus'){
    if(!item||!enhancement?.variable||bonus!==enhancement.bonus)return false
    item.bonus=bonus
    return true
  }
  if(action==='itemResistance'){
    const choices=itemResistances(entry)
    if(!item||!choices||bonus!==''&&!choices.includes(bonus))return false
    if(bonus)item.resistance=bonus
    else delete item.resistance
    return true
  }
  if(action==='tool'){
    if(!item||entry.en!=='Manifold Tool'||bonus!==''&&!tools.includes(bonus))return false
    if(bonus)item.tool=bonus
    else delete item.tool
    return true
  }
  if(action==='weaponMode'){
    if(!item||!validWeaponMode(entry,bonus))return false
    if(bonus)item.weaponMode=bonus
    else delete item.weaponMode
    return true
  }
  if(action==='weaponTarget'){
    if(!item||enhancement?.kind!=='Weapon')return false
    const options=calculate(h).magicGear.items.find(m=>m.id===key)?.weaponOptions||[]
    if(bonus!==''&&!options.some(o=>o.value===bonus))return false
    item.weaponTarget=bonus
    return true
  }
  if(action==='battleReady'){
    if(!item||!['base','int'].includes(bonus)||!calculate(h).magicGear.items.find(m=>m.id===key)?.canUseBattleReady)return false
    if(bonus==='int')item.battleReady=true
    else delete item.battleReady
    return true
  }
  if(action==='wandBonus'||action==='rodBonus'){
    if(!item||!focus?.variable||action!==focus.kind+'Bonus'||bonus!==focus.bonus)return false
    item.bonus=bonus
    return true
  }
  if(action==='recoverPact'){
    const recovery=calculate(h).magic.rodRecovery
    if(!recovery||recovery.key!==key||recovery.reason)return false
    const {slot,uses}=recovery
    h.spent[slot.key]=slot.max-slot.left-1
    h.spent[uses.key]=1
    return true
  }
  const variable=focus?.variable?focus:enhancement?.variable?enhancement:null
  const newItem=()=>{
    const row={key,equipped:false,...(variable?{bonus:variable.bonus}:{})}
    readCharges(entry,row,row)
    readStock(entry,row,row)
    return row
  }
  if(action==='take'){
    if(item||h.magicItems.length>=100)return false
    h.magicItems.push(newItem())
    return true
  }
  // A pinned reference can be equipped directly. Only take it if the action succeeds.
  const fromPin=!item
  if(fromPin){
    if(!['equip','attune'].includes(action)||!h.refs.includes(key)||h.magicItems.length>=100)return false
    item=newItem()
  }
  const slot=h.attunements.find(a=>sameName(a.name,name)&&a.checked)
  if(action==='remove'){
    if(item.retreat?.left)return false
    if(slot&&entry.attune||h.summons.some(s=>ownsSummon(item,s)&&transformed(s)))return false
    h.magicItems.splice(h.magicItems.indexOf(item),1)
  }else if(action==='equip')item.equipped=!item.equipped
  else if(action==='attune'&&entry.attune){
    if(slot)slot.checked=false
    else{
      const {jobs,magicGear}=calculate(h)
      if(attunementReason(entry,jobs,magicGear)||entry.en!=='Hearthstone'&&magicGear.count>=magicGear.limit)return false
      if(magicGear.items.some(m=>m.entry===entry&&m.attuned))return false
      const available=h.attunements.find(a=>sameName(a.name,name))||h.attunements.find(a=>!a.checked&&!a.name)
      if(available)Object.assign(available,{name,checked:true})
      else if(h.attunements.length<30)h.attunements.push({name,checked:true})
      else return false
    }
  }else return false
  if((action==='equip'&&!item.equipped&&!keepsItemEffect(entry))||(action==='attune'&&slot))endItemEffect(item,h)
  if(action==='attune'&&!slot&&entry.en==='Crown of the Ogre King')h.choices.ogreCurse=1
  if(action==='attune'&&slot)clearBondSettings(entry,item)
  if(action==='attune'&&slot&&entry.en==='Ruby of the War Mage')delete item.rubyWeapon
  if(action==='attune'&&slot&&entry.en==='Thayan Spell Tattoo'&&!fromPin&&!replica)h.magicItems.splice(h.magicItems.indexOf(item),1)
  if(fromPin&&!(action==='attune'&&slot))h.magicItems.push(item)
  return true
}
// A cancelled dice dialog leaves the bottle intact. The same confirmation can
// never apply twice, nor can it consume a replacement stack or a different slot.
export function preparePotion(h,key,choice,ally=false){
  const bottle=h.magicItems.find(m=>m.key===key)
  if(!bottle||book.get(key)?.kind!=='Зелье')return
  const quantity=bottle.quantity||1
  const plan=potionPlan(calculate(h),key,choice,ally)
  if(!plan)return
  let used=false
  return {label:plan.label,dice:plan.dice,mixology:plan.mixology,apply(roll=dice){
    if(used||!h.magicItems.includes(bottle)||(bottle.quantity||1)!==quantity)return
    used=true
    const d=calculate(h),current=potionPlan(d,key,choice,ally)
    const cost=plan.option.cost||1
    if(!current||current.maximum!==plan.maximum||current.mixology!==plan.mixology||current.option.key!==plan.option.key||
      cost!==(current.option.cost||1)||cost>quantity)return
    const result=potionRoll(current,roll)
    if(!result)return
    for(let i=0;i<cost;i++)if(!changeMagicItem(h,key,'consume'))return
    return applyPotion(h,d,current,result,{changeHitPoints,setCondition,spend,damageAfter})
  }}
}
export function magicItemState(entry,equipped,gear,jobs,label=entry.name){
  const {checked,limit}=gear
  const index=entry.en==='Hearthstone'&&gear.freeStone?0:checked.findIndex(name=>sameName(label,name))
  const attuned=entry.attune&&index!==-1
  const reason=attunementReason(entry,jobs,gear)
  const active=!reason&&equipped&&(!entry.attune||attuned&&index<limit)
  let effect='Эффекты вручную'
  if(!active)effect=!equipped?'В рюкзаке':attuned?'Сверх лимита настройки':'Нужна настройка'
  return {entry,equipped,attuned,bonded:attuned&&!reason&&index<limit,reason,effect:reason||effect,active}
}
function itemEffects(h,scores,jobs,spellcaster,replicas){
  const suspended=h.replicas.items.filter(m=>!replicas?.items.includes(m)).map(replicaLabel)
  const checked=h.attunements.filter(a=>a.checked&&!suspended.includes(a.name)).map(a=>a.name)
  // Exclude just one WoW hearthstone before applying the ordinary slot order.
  const stone=checked.findIndex(name=>sameName(name,'Камень возврата'))
  const freeStone=stone>=0&&h.magicItems.some(m=>book.get(m.key)?.en==='Hearthstone')
  if(freeStone)checked.splice(stone,1)
  const gear={checked,freeStone,spellcaster,limit:attunementLimit(h,jobs),count:checked.length,full:h.magicItems.length>=100}
  gear.dwarf=['dwarf','wow/dwarf'].includes(raceFor(h).id)||checked.slice(0,gear.limit).some(name=>sameName(name,'Пояс дварфов'))
  const active=new Set()
  let orbiting=0
  const items=[...h.magicItems,...(replicas?.items||[])].map(item=>{
    const {key,equipped,bonus,weaponTarget,resistance}=item
    const label=item.copy?replicaLabel(item):book.get(key).name
    const id=gearId(item),away=gearAway(h,id)
    const state=magicItemState(book.get(key),equipped&&!away,gear,jobs,label)
    // Editing the free-form attunement list can also end a bond. Reattuning
    // later must not reactivate the old effect or refund its elapsed rounds.
    if(item.effectRounds&&state.entry.attune&&!state.bonded)endItemEffect(item,h)
    state.id=id
    if(away)state.away=away
    state.containerRule=containerRule(state.entry)
    if(state.containerRule){
      state.container=item.container
      state.effect=containerSummary(state.containerRule,item.container)
    }
    if(state.entry.en==='Hearthstone'){
      state.returnPoint=item.returnPoint||''
      if(state.active)state.effect='Вне лимита настройки · '+(item.returnPoint?'возврат в «'+item.returnPoint+'» за 1 минуту':'выберите место возврата')
    }
    const stat=studyAbility(state.entry)
    if(stat!=null){
      const hours=item.studyHours||0,gain=Math.min(2,30-scores[stat])
      state.study={stat,hours,gain,score:scores[stat]}
      state.effect=hours===48?'Изучено · магия вернётся через 100 лет':
        abilities[stat]+' +2 до 30 · изучение '+hours+'/48 ч. за 6 дней'
    }
    if(state.entry.en==="Thief's Thimble"){
      state.trapHp=30-(item.trapDamage||0)
      if(!state.trapHp){
        state.broken=true
        state.active=false
        state.effect='Напёрсток сломан · 0/30 хитов'+(state.attuned?' · снимите настройку':'')
      }
    }
    state.pools=chargePools(state.entry,item,hasBagAnimals(h,state.entry,item))
    state.powers=itemPowers(state.entry)
    if(item.cubeFace)state.cubeFace=item.cubeFace
    if(!item.copy)state.variants=gearVariants(state.entry)
    if(state.variants||summonFamily(state.entry)){
      state.variants??=summonVariants(state.entry,h.wow)
      state.effect='Уточните разновидность предмета'
    }
    if(summonRule(state.entry)){
      state.called=h.summons.filter(s=>ownsSummon(item,s))
      if(item.summonWait)state.summonWait=item.summonWait.slice()
      if(item.deviceDamage)state.deviceDamage=item.deviceDamage
      if(item.efreetUses)state.efreetUses=item.efreetUses
    }
    state.usedPowers=item.usedPowers||[]
    state.recovery=recoveryRule(state.entry)
    if(!away)state.activation=itemActivation(state.entry,item)
    if(state.activation?.bond&&state.bonded){
      state.active=true
      state.effect=state.activation.note
    }
    if(state.bonded&&state.entry.en==='Crown of the Ogre King')h.choices.ogreCurse=1
    rodState(state,item)
    relicState(state,item)
    if(state.activation&&state.entry.en==='Instrument of Illusions'){
      const radius=jobs.some(j=>j.id==='bard')?15:5
      state.activation.status='иллюзии в '+radius+' фт.'
      state.activation.note+=' Радиус '+radius+' фт.'
    }
    if(item.component){
      const spell=heroSpell(h,item.component)
      if(ringMaterial(spell))state.component=spell
    }
    if(state.entry.en==='Ring of X-ray Vision'&&item.xrayUsed)state.xrayUsed=true
    if(absorptionLimit(state.entry)){
      state.absorbLimit=absorptionLimit(state.entry)
      state.absorbed=item.absorbed||0
      if(state.absorbed>=20){
        state.active=false
        state.broken=true
        state.effect='Камень выгорел · поглощено 20 уровней'+(state.attuned?' · снимите настройку':'')
      }
    }
    if(item.runeType)state.runeType=item.runeType
    Object.assign(state,stockState(state.entry,item))
    if(item.broken){
      state.active=false
      state.broken=true
      state.effect=(state.entry.en==='Ring of Djinni Summoning'?'Кольцо лишилось магии':state.entry.en==='Efreeti Bottle'?'Бутылка лишилась магии':'Предмет разрушен')+(state.attuned?' · снимите настройку':'')
    }else if(spentItem(state.entry,item)){
      state.active=false
      state.effect=state.attuned?'Заряды исчерпаны · снимите настройку':'Заряды исчерпаны'
    }
    if(item.copy){state.copy=item.copy;state.label=label}
    if(state.active&&active.has(key)){
      state.active=false
      state.effect='Эффекты одинаковых предметов не складываются'
    }
    // Artificers may have more attunement slots than stones allowed in orbit.
    // Preserve the bond and the saved loadout, suppress only excess effects.
    if(state.active&&state.entry.en.startsWith('Ioun Stone (')&&++orbiting>3){
      state.active=false
      state.effect='На орбите уже 3 Камня Айун. Снимите один из них.'
    }
    if(item.consumed){
      state.active=false
      state.consumed=true
      state.broken=true
      state.effect='Израсходовано'
    }
    if(item.dream)state.dream=item.dream
    if(state.active)active.add(key)
    itemDetails(state,item)
    state.focus=spellFocus(state.entry,bonus)
    state.enhancement=itemBonus(state.entry,bonus)
    if(state.entry.en==='Manifold Tool'){
      state.toolOptions=tools
      if(tools.includes(item.tool))state.tool=item.tool
    }
    if(state.enhancement?.kind==='Weapon'){
      state.weaponTarget=weaponTarget
      if(validWeaponMode(state.entry,item.weaponMode))state.weaponMode=item.weaponMode
      if(state.entry.en==='Mace of Smiting'&&state.weaponMode==='construct')state.enhancement.bonus=3
      if(jobs.some(j=>j.sub?.name==='Боевой кузнец'))state.battleReady=item.battleReady===true
    }
    state.resistances=itemResistances(state.entry)
    if(state.resistances?.includes(resistance))state.resistance=resistance
    // The curse belongs to the character, even if the armor later leaves
    // the inventory. Keep manual weaknesses independent of this source.
    if(state.bonded&&state.entry.en==='Armor of Vulnerability'&&state.resistance)h.vulnerabilityCurse=state.resistance
    return state
  })
  // The airborne shield occupies the single shield slot even with both hands free.
  const animatedShield=items.find(m=>m.active&&m.activation?.animatedShield&&m.activation.left)
  if(animatedShield)for(const m of items)if(m.active&&m!==animatedShield&&m.entry.kind==='Щит'){
    m.active=false
    m.effect='Вас уже защищает Живой щит'
  }
  const bonuses=gearBonuses(items.filter(m=>!m.away),scores)
  if(animatedShield)bonuses.animatedShield=animatedShield
  for(const m of items){
    if(m.away){
      m.effect=m.away==='drop'?'На земле':'Слилось с обликом'
      continue
    }
    if(m.active&&m.gems?.[1])bonuses.resist.push('Огонь')
    if(m.bonded&&m.entry.en==='Book of Exalted Deeds'){
      bonuses.exalted=true
      bonuses.resist.push('Психический')
    }
    if(m.active&&m.activation?.candle&&m.activation.left&&!m.activation.outside)bonuses.candle=true
    if(m.pools.length||m.loose||m.called||m.absorbLimit||m.regenerate||m.entry.en==='Crown of the Ogre King'||m.powers.some(p=>p.key==='protect'||p.key==='shock')){
      m.carriedUse=(carriedSupply(m.entry)||carriedSummon(m.entry))&&!m.broken
      if(m.active||m.carriedUse)m.actions=itemActions(m,jobs)
      if(m.called&&(m.active||m.carriedUse)&&['Эффекты вручную','В рюкзаке'].includes(m.effect))
        m.effect=m.entry.en==='Cube of Summoning'?'Призыв 5-го уровня · к6 · без концентрации':m.entry.brief
      if(!m.broken&&m.called&&summonRule(m.entry).deviceHp){
        const rule=summonRule(m.entry)
        const hp=rule.deviceHp-(m.called[0]?.lost??m.deviceDamage??0)
        m.effect='Хиты '+hp+'/'+rule.deviceHp+' · завод на '+waitTime(rule.choices[0].rounds)+' При 0 хитов диво уничтожено.'
      }
      const pool=m.pools[0]
      if(pool?.supply&&(m.active||m.carriedUse))
        m.effect=!pool.max?'Определите начальный запас':pool.warning||m.entry.brief
      if(m.loose)m.effect='В рюкзаке · '+m.quantity
    }
    if(m.ammunition)m.effect='Выберите боеприпас в строке оружия перед выстрелом'
    else if(m.wardScrolls)m.effect='Свитков · '+m.quantity+' · Магия, Эманация 5 фт. на 5 минут'
    else if(m.scrolls)m.effect='Свитков в рюкзаке · '+m.quantity
    else if(m.effect==='Эффекты вручную'){
      if(m.storageLimit)m.effect='Хранит уровней заклинаний · '+m.storedLevels+'/'+m.storageLimit
      else if(m.rule)m.effect=m.inscribed?'Заклинание · '+m.inscribed.name:'Укажите вплетённое заклинание'
      else if(m.activation)m.effect=m.activation.note
      else if(m.recovery)m.effect=m.recovery.label+(m.recovery.reset?' · раз до рассвета':' · однократно')
      else if(itemSpells(m.entry).length)m.effect='Заклинания предмета · без расхода ячеек'
      else if(m.entry.en==='Prismatic Rune')m.effect=m.runeType?'Урон заклинания → '+m.runeType+' · до долгого отдыха':'Выберите тип урона при завершении долгого отдыха.'
      else if(m.entry.en==='Ring of Elemental Command')m.effect='Уточните стихию кольца у Мастера, чтобы открыть его заклинания и свойства.'
      else if(m.actions?.length||['Clockwork Amulet','Mind Sharpener','Ring of Evasion'].includes(m.entry.en))m.effect=m.entry.brief
    }
  }
  return {...gear,items,...bonuses}
}

function proficiencies(h,c,b,r,sub,traits,row,training,jobs){
  const groups=[], fixed=[...b.skills], granted=[]
  const prof=[...fixed],expert=[]
  function add(label,key,allowed,count=1,list=prof){
    for(let i=0;i<count;i++){
      const options=allowed.filter(a=>!list.includes(a))
      // One of the Hunter's two weapon slots can be assigned to a family.
      if(key==='mastery'&&jobs.some(j=>j.pet)&&i<2&&!list.some(name=>name.startsWith('Питомец · ')))
        options.push(...hunterFamilies.map(f=>f.training))
      if(!options.length) continue
      const value=options.includes(h.choices[key+i])?h.choices[key+i]:options[0]
      h.choices[key+i]=value
      list.push(value)
      groups.push({label:label+(count>1?' '+(i+1):''),key:key+i,options,value,
        skillGroup:list===prof?'trained':list===expert?'expert':null})
    }
  }
  const id=c.id, l=jobs[0].levels, boxing=jobs.find(j=>j.id==='pugilist')?.sub?.name
  const hasSchool=name=>jobs.some(j=>j.sub?.name===name)
  const classSkills=id=>jobs.find(j=>j.id===id).c.skills
  if(r.name==='Табакси') fixed.push('Восприятие','Скрытность')
  if(r.name==='Полуорк') fixed.push('Запугивание')
  if(r.name==='Эладрин') fixed.push('Восприятие')
  if(hasSchool('Воин милосердия')) fixed.push('Медицина','Проницательность')
  for(const s of fixed.slice(2)) if(!prof.includes(s)) prof.push(s); else add('Замена навыка','replace'+prof.length,skills)
  // Keep the original replacement keys, even when the Fighter is a later class.
  const archerStart=prof.length
  function archerLore(){
    for(const [i,s] of ['Природа','Тайная магия'].entries()){
      if(prof.includes(s))add('Знания чародейных стрелков · замена навыка','replace'+(archerStart+i),classSkills('fighter'))
      else {fixed.push(s);prof.push(s)}
    }
  }
  if(r.id==='lupin')add('Инстинкты оборотня','lupin',['Восприятие','Выживание','Скрытность'])
  if(r.id==='lorwyn-changeling')add('Очаровательный подражатель','lorwyn',['Выступление','Обман'])
  if(r.id==='elf') add('Обострённые чувства','elf',['Восприятие','Выживание','Проницательность'])
  if(['human','warforged','kalashtar','reborn'].includes(r.id)||r.name==='Полуэльф') add('Вид','race',skills,r.name==='Полуэльф'?2:1)
  if(r.id==='shifter') add('Звериные инстинкты','shift',['Акробатика','Атлетика','Выживание','Запугивание'])
  if(r.id==='changeling') add('Инстинкты подменыша','change',['Выступление','Запугивание','Обман','Проницательность','Убеждение'],2)
  if(sub?.name==='Чародейный стрелок')archerLore()
  const pool=c.skills.length?c.skills:skills
  const n=c.count+(id==='barbarian'&&!c.shaman&&l>=3?1:0)
  add('Навык класса','class',pool,n)
  if(hasSchool('Коллегия знаний'))add('Коллегия знаний','lore',skills,3)
  if(hasSchool('Коллегия луны'))add('Коллегия луны','moon',['Восприятие','Выживание','Медицина','Обращение с животными','Природа','Проницательность'])
  if(hasSchool('Мастер боя'))add('Изучающий войну','battle',classSkills('fighter'))
  if(hasSchool('Баннерет'))add('Посланник рыцарства','banner',['Выступление','Запугивание','Проницательность','Убеждение'])
  if(hasSchool('Странник фей'))add('Потустороннее очарование','fey',['Выступление','Обман','Убеждение'])
  if(hasSchool('Домен магии'))add('Изучающий магию','arcana',['Тайная магия',...classSkills('cleric')])
  if(hasSchool('Очарователь'))add('Чарующий оратор','orator',['Запугивание','Обман','Убеждение'])
  if(hasSchool('Певец клинка'))add('Учение песни и войны','bladesong',['Акробатика','Атлетика','Выступление','Убеждение'])
  if(hasSchool('Клятва благородных гениев'))add('Великолепие гения','genie',['Акробатика','Выступление','Запугивание','Убеждение'])
  if(hasSchool('Воин таинственных отваров')){
    if(prof.includes('Выступление'))add('Дополнительные владения','brewer',classSkills('monk'))
    else {fixed.push('Выступление');prof.push('Выступление')}
    granted.push('Инструменты пивовара')
  }
  if(hasSchool('Домен знаний')){
    const start=prof.length
    add('Благословенные знания','domain',['История','Природа','Религия','Тайная магия'],2)
    expert.push(...prof.slice(start))
  }
  if(['rogue','artificer'].includes(id)) granted.push('Воровские инструменты')
  if(id==='artificer') granted.push('Инструменты ремонтника')
  if(id==='druid'||hasSchool('Воин милосердия')) granted.push('Набор травника')
  for(const [school,items] of subclassTools)if(hasSchool(school))granted.push(...items.map(i=>i.name))
  if(traits.includes('Шеф-повар')) granted.push('Инструменты повара')
  if(traits.includes('Отравитель')&&!granted.includes('Инструменты отравителя')) granted.push('Инструменты отравителя')
  for(const side of jobs.slice(1)){
    if(side.sub?.name==='Чародейный стрелок')archerLore()
    if(['rogue','ranger','bard'].includes(side.id))add(side.c.name,'skill_'+side.id,side.c.skills.length?side.c.skills:skills)
    if(side.id==='barbarian'&&!side.c.shaman&&side.levels>=3)add(side.c.name,'skill_barbarian',side.c.skills)
    if(['rogue','artificer'].includes(side.id)&&!granted.includes('Воровские инструменты'))granted.push('Воровские инструменты')
    if(side.id==='artificer'&&!granted.includes('Инструменты ремонтника'))granted.push('Инструменты ремонтника')
  }
  const skillTools=allTools.filter(t=>t!==b.tool&&!granted.includes(t)&&(!h.adjustments.toolList||h.adjustments.toolList.includes(t)))
  if(hasSchool('Фантом'))add('Шёпот мёртвых','whispers',[...skills,...skillTools])
  if(r.id==='khoravar')add('Универсальные умения','khoravar',[...skills,...skillTools])
  if(traits.includes('Эхо прошлых жизней'))add('Эхо прошлых жизней','echo',skills,2)
  if(traits.includes('Аберрантная анатомия')&&!prof.includes('Восприятие'))prof.push('Восприятие')
  if((boxing==='Бретёр'||traits.includes('Дар устрашения'))&&!prof.includes('Запугивание'))prof.push('Запугивание')
  if(traits.includes('Дар устрашения')&&!expert.includes('Запугивание'))expert.push('Запугивание')
  add('Одарённый','skilled',[...skills,...skillTools],traits.filter(t=>t==='Одарённый').length*3)
  if(traits.includes('Эксперт в навыке'))add('Эксперт в навыке','extraSkill',skills)
  for(const [name,key,options] of [
    ['Острый ум','keen',skills.filter(s=>skillStat[s]===3)],
    ['Внимательный','observant',['Восприятие','Проницательность','Расследование']]
  ]){
    if(!traits.includes(name))continue
    const choice=[]
    add(name,key,options.filter(s=>!expert.includes(s)),1,choice)
    if(choice.length)(prof.includes(choice[0])?expert:prof).push(choice[0])
  }
  const expertise={ranger:l>=9?3:l>=2?1:0,bard:l>=9?4:l>=2?2:0,rogue:l>=6?4:2}
  if(boxing==='Борец ринга'){
    const selected=[]
    add('Мышечная масса','mass',['Акробатика','Атлетика'],1,selected)
    if(prof.includes(selected[0]))expert.push(selected[0])
    else prof.push(selected[0])
  }
  // Grants can qualify for expertise without changing earlier class skill choices.
  const awarded=h.rewards.flatMap(r=>r.trained||[])
  const trained=prof.filter(s=>skills.includes(s))
  for(const skill of awarded){
    if(!trained.includes(skill))trained.push(skill)
    if(!fixed.includes(skill))fixed.push(skill)
  }
  add('Экспертность','expert',trained,expertise[id]||0,expert)
  for(const side of jobs.slice(1)){
    const n=side.levels
    const count={rogue:n>=6?4:2,bard:n>=9?4:n>=2?2:0,ranger:n>=9?3:n>=2?1:0}[side.id]||0
    add('Экспертность · '+side.c.name,'exp_'+side.id,trained,count,expert)
    if(side.id==='wizard'&&n>=2)add('Академические знания','academic',trained.filter(s=>skillStat[s]===3||s==='Медицина'),1,expert)
  }
  if(id==='wizard'&&l>=2) add('Академические знания','academic',trained.filter(s=>skillStat[s]===3||s==='Медицина'),1,expert)
  if(traits.includes('Эксперт в навыке'))add('Эксперт в навыке · Экспертность','expertFeat',trained,1,expert)
  if(traits.includes('Дар умелости')){
    trained.push(...skills.filter(s=>!trained.includes(s)))
    add('Дар умелости · Экспертность','expertBoon',trained,1,expert)
  }
  // An explicit LSS list owns the whole category, including when it is empty.
  const fixedLanguages=new Map([['Общий','Создание персонажа']])
  const languageSources=['Обычный язык 1','Обычный язык 2']
  if(traits.includes('Эхо прошлых жизней'))languageSources.push('Эхо прошлых жизней')
  if(jobs.some(j=>j.id==='ranger'&&j.levels>=2))languageSources.push('Искусный исследователь 1','Искусный исследователь 2')
  if(jobs.some(j=>j.id==='rogue')){
    fixedLanguages.set('Воровской жаргон','Плут')
    languageSources.push('Воровской жаргон')
  }
  if(hasSchool('Баннерет'))languageSources.push('Посланник рыцарства')
  if(jobs.some(j=>j.id==='druid'))fixedLanguages.set('Друидический','Друид')
  else if(hasSchool('Коллегия луны'))fixedLanguages.set('Друидический','Коллегия луны')
  if(hasSchool('Космический покровитель')){
    fixedLanguages.set('Небесный','Космический покровитель')
    fixedLanguages.set('Глубинная речь','Космический покровитель')
  }
  const known=h.adjustments.known??[...fixedLanguages.keys()]
  if(!h.adjustments.known){
    languageSources.forEach((source,i)=>{
      const key='lang'+i,prior=languageName(h.choices[key])
      const pool=source.startsWith('Искусный исследователь')&&jobs.some(j=>j.c.demonHunter)?[...illidariLanguages,...languages]:i<2?commonLanguages:languages
      const options=pool.filter(name=>!known.includes(name))
      // A rare language picked in a pre-3.0 sheet stays visible until replaced.
      if(i<2&&languages.includes(prior)&&!commonLanguages.includes(prior)&&!known.includes(prior))options.push(prior)
      const value=options.includes(prior)?prior:options[0]
      h.choices[key]=value
      known.push(value)
      groups.push({label:i<2?source:'Язык · '+source,key,options,value})
    })
  }
  const toolList=h.adjustments.toolList??prof.filter(s=>!skills.includes(s))
  const choiceTool=['Игровой набор','Музыкальный инструмент'].includes(b.tool)||b.tool.includes('емесленны')
  const fixedTools=[...new Set(choiceTool?granted:[...granted,b.tool])]
  const duplicateTool=!choiceTool&&granted.includes(b.tool)
  if(!h.adjustments.toolList){
    toolList.push(...new Set(granted))
    if(b.tool==='Игровой набор') add('Игровой набор','game',games,1,toolList)
    else if(b.tool==='Музыкальный инструмент') add('Инструмент предыстории','perform',instruments,1,toolList)
    else if(b.tool.includes('емесленны')) add('Ремесло','craft',tools,1,toolList)
    else if(toolList.includes(b.tool)){
      if(h.swapTools)add('Замена инструмента','swap',allTools,1,toolList)
    }
    else toolList.push(b.tool)
    if(id==='pugilist')add('Игровой набор кулачника','pugilist',games,1,toolList)
    if(id!=='bard'&&jobs.some(j=>j.id==='bard'))add('Инструмент барда','bard',instruments,1,toolList)
    if(id==='bard') add('Инструмент барда','bard',instruments,3,toolList)
    if(id==='monk') add('Инструмент монаха','monk',[...tools,...instruments],1,toolList)
    if(id==='artificer') add('Инструмент артефактора','art',tools,1,toolList)
    for(const j of jobs)if(['Мастер боя','Домен знаний'].includes(j.sub?.name))add(j.sub.name,j.c===c?'subCraft':'subCraft_'+j.id,tools,1,toolList)
    const artificer=jobs.find(j=>j.id==='artificer')?.sub
    if(artificer){
      const extra={Алхимик:['Инструменты алхимика','Набор травника'],Артиллерист:['Инструменты резчика по дереву'],
        'Боевой кузнец':['Инструменты кузнеца'],Бронник:['Инструменты кузнеца'],Картограф:['Инструменты каллиграфа','Инструменты картографа'],Реаниматор:['Инструменты алхимика']}
      for(const name of extra[artificer.name]||[]){
        if(toolList.includes(name))add('Инструменты специализации','specialTool'+toolList.length,tools,1,toolList)
        else toolList.push(name)
      }
    }
    if(r.id==='warforged') add('Специализация','wf',allTools,1,toolList)
    if(traits.includes('Музыкант')) add('Музыкант','music',instruments,3,toolList)
    if(traits.includes('Мастеровой')) add('Мастеровой','crafter',crafterTools,3,toolList)
  }
  const mastery=[]
  const types=equipment.filter(i=>i.group.endsWith('_weapon')&&hasWeaponTraining(training,i))
  const count=jobs.reduce((sum,j)=>sum+(Number(j.row['Оружейное мастерство'])||(['rogue','paladin','ranger'].includes(j.id)?2:0)),0)
  add('Оружейное мастерство','mastery',types.map(t=>t.name),count+Number(traits.includes('Мастер оружия')),mastery)
  return {groups,trained:h.adjustments.trained?[...new Set([...h.adjustments.trained,...awarded])]:trained,
    expert,known,fixedLanguages,languageSources,toolList,fixedTools,duplicateTool,mastery,fixed}
}

export const ancientLessons='Уроки древних'
const schoolMastery='Дар мастерства школы магии'
const featVariants={
  'Дар сопротивления энергии':{label:'Первый тип урона',get options(){return damageTypes.slice(3,-1)},repeatable:false},
  'Сопротивление заклинаниям':{label:'Тип урона',options:['Некротический','Психический','Звук','Излучение'],repeatable:false},
  'Стихийный адепт':{label:'Тип урона',options:['Звук','Кислота','Огонь','Холод','Электричество']},
  [schoolMastery]:{label:'Школа магии',options:[...new Set(spells.map(s=>s.school))].sort((a,b)=>a.localeCompare(b,'ru'))}
}
const initiateClasses=['Друид','Жрец','Волшебник']
export function featAvailable(name,traits){
  if(rewardFeats.get(name)?.kind==='dragonmark'&&dragonmark(traits))return false
  if(name==='Посвящённый в магию')return traits.filter(t=>t.startsWith(name)).length<initiateClasses.length
  if(featVariants[name]&&featVariants[name].repeatable!==false)return traits.filter(t=>t===name).length<featVariants[name].options.length
  return !traits.includes(name)||['Одарённый','Увеличение характеристик'].includes(name)
}
// Earlier slots win on import. In the editor, protect later choices as well.
function distinctChoice(h,key,label,pool,previous){
  const options=pool.filter(v=>!previous.some(p=>p.value===v))
  const value=options.includes(h.choices[key])?h.choices[key]:''
  if(value)for(const p of previous)p.options=p.options.filter(v=>v!==value)
  return {key,label,options,value}
}
function growth(h,c,b,r,priority,career,adj){
  const auto=standard.map((_,i)=>standard[priority.indexOf(i)])
  const recommended=h.mode==='phb'&&phbArray(c)
  if(h.mode==='phb'&&!recommended)h.mode='auto'
  const base=recommended||(h.mode==='auto'?auto:h.scores.slice())
  const order=priority.filter(x=>b.stats.includes(x))
  if(!order.includes(h.plus2)) h.plus2=order[0]
  if(!order.includes(h.plus1)||h.plus1===h.plus2) h.plus1=order.find(i=>i!==h.plus2)
  const bonus=abilities.map((_,i)=>Math.min(Math.max(0,20-base[i]),h.scheme==='triple'?Number(b.stats.includes(i)):i===h.plus2?2:i===h.plus1?1:0))
  const scores=base.map((v,i)=>v+bonus[i])
  const origin=r.id==='wow/human'&&wowFeats.some(f=>f.kind==='origin'&&f.name===h.choices.wowOrigin)?h.choices.wowOrigin:
    backgroundFeats(b).includes(h.choices.darkGift)?h.choices.darkGift:b.feat
  const traits=[], traitLabels=[], advances=[], initiates=[]
  // Keep both the spell keys and list priority of pre-existing feat sources.
  let featIndex=0,lessonMagic
  function grantFeat(name,lessonKey,variant,rewardKey){
    traits.push(name)
    if(!rewardKey)traitLabels.push(variant?name+' ('+variant+')':name)
    if(lessonKey){
      if(name==='Посвящённый в магию')lessonMagic={name,key:lessonKey,label:ancientLessons}
      return
    }
    if(name.startsWith('Посвящённый в магию'))initiates.push({name,key:rewardKey||featIndex,label:rewardKey?'Награда мастера':featIndex?'Черта':'Предыстория'})
    featIndex++
  }
  grantFeat(origin)
  const saveProfs=[...c.saves]
  const saveChoices=[]
  const warnings=[]
  function grantSave(key,label,ability,alternatives){
    if(!saveProfs.includes(ability))return saveProfs.push(ability)
    const options=alternatives.filter(i=>!saveProfs.includes(i))
    if(!options.length)return
    const value=options.includes(h.choices[key])?h.choices[key]:options[0]
    saveProfs.push(value)
    saveChoices.push({key,label,options,value})
  }
  function grantSaves(level,c,sub){
    if(level===6&&sub?.name==='Домен знаний')grantSave('unfetteredMind','Разум освобождённый',3,[0,1,2,4,5])
    if(level===7&&sub?.name==='Сумрачный охотник')grantSave('ironMind','Железный разум',4,[3,5])
    if(level===14&&c.id==='monk')saveProfs.push(0,1,2,3,4,5)
    if(level===15&&c.id==='rogue')saveProfs.push(4,5)
  }
  const humanOrigins=r.id==='human'?origins.filter(name=>featAvailable(name,traits)):[]
  if(r.id==='human'){
    if(!humanOrigins.includes(h.origin))h.origin=humanOrigins[0]
    grantFeat(h.origin)
  }
  const invocations=career.jobs.find(j=>j.id==='warlock')?.special.choices||[]
  const lessons=new Set()
  const taken=new Map()
  for(const [index,step] of career.steps.entries()){
    const level=index+1,id=step.c.id
    if(index&&!taken.has(id)){
      for(const check of [...taken.values(),step]){
        const reason=classRequirement(check.c,scores)
        if(reason)warnings.push(level+' ур. · '+check.c.name+' требует '+reason)
      }
    }
    taken.set(id,step)
    grantSaves(step.level,step.c,step.sub)
    if(id==='warlock'&&step.level>=2){
      const count=Number(step.c.levels[step.level-1][step.c.labels.indexOf('Таинственные воззвания')])
      for(const choice of invocations.slice(0,count)){
        if(choice.value!==ancientLessons||choice.origin)continue
        const key=choice.key+'Origin'
        const options=origins.filter(name=>!lessons.has(name)&&featAvailable(name,traits))
        const value=options.includes(h.choices[key])?h.choices[key]:''
        choice.origin={key,options,value}
        if(value){
          lessons.add(value)
          grantFeat(value,key)
        }else warnings.push(choice.label+' · «'+ancientLessons+'» — выберите черту происхождения в разделе «Класс».')
      }
    }
    if(![4,8,12,16,19].includes(step.level)&&!(id==='fighter'&&[6,14].includes(step.level))&&!(id==='rogue'&&step.level===10))continue
    const training=equipmentTraining(h,c,taken.get(c.id).sub,traits,[...taken.values()])
    const casters=[...taken.values()].map(t=>casterType(t.c,t.sub))
    const casting=casters.some(t=>t>0)?true:casters.includes('pact')?'pact':false
    const extra=wowFeats.filter(f=>(h.wow||f.name===h.choices['feat'+level])&&(f.kind!=='origin'||r.id==='wow/human'))
    const options=[...feats,...extra].filter(f=>f.level<=level && ['general','origin','epic_boon'].includes(f.kind) && featAvailable(f.name,traits))
    const blocked=new Map()
    for(const f of options){
      let reason=featRequirement(f,scores,traits,training,casting)
      if(parseInt(f.id)===548){
        const tools=h.adjustments.toolList||[b.tool,...Object.entries(h.choices).filter(([k])=>k!=='swap0'||h.swapTools).map(([,v])=>v)]
        if(!tools.some(v=>/^Инструменты (каллиграфа|картографа|художника)$/.test(v)))reason='Инструменты каллиграфа, картографа или художника'
      }
      if(reason)blocked.set(f.name,reason)
    }
    const feat=options.find(f=>f.name===h.choices['feat'+level])||options.find(f=>f.name==='Увеличение характеристик')
    applyAdvance({level,feat,options,blocked,job:step.c.name,classLevel:step.level})
  }
  // Campaign grants have their own stable choice and spell keys, independent of level slots.
  for(const reward of h.rewards){
    if(!reward.feat)continue
    const feat=rewardFeats.get(reward.feat)
    if(!feat||!featAvailable(feat.name,traits)){
      warnings.push('Награда мастера · «'+reward.name+'» уже получена. Повторная черта не применяется.')
      continue
    }
    applyAdvance({level:'gift'+reward.id,feat,reward,blocked:new Map()})
  }
  function applyAdvance(advance){
    const {level,feat,blocked,reward}=advance
    const asi=feat.name==='Увеличение характеристик'
    const max=feat.kind==='epic_boon'?30:20
    const changes=[]
    const mark=feat.name==='Могущественная драконья метка'&&dragonmark(traits)
    const stats=mark?[markAbility(h,mark)]:feat.stats
    for(let j=0;j<(asi?2:stats.length?1:0);j++){
      const key='stat'+level+j
      const available=priority.filter(i=>stats.includes(i)&&scores[i]<max&&
        (feat.name!=='Устойчивый'||!saveProfs.includes(i)))
      if(!available.length) break
      const value=available.includes(h.choices[key])?h.choices[key]:available[0]
      scores[value]++
      if(feat.name==='Устойчивый')saveProfs.push(value)
      changes.push({key,value,available})
    }
    if(blocked.has(feat.name))warnings.push(level+' ур. · '+feat.name+' требует '+blocked.get(feat.name))
    advance.changes=changes
    const variant=featVariants[feat.name]
    if(variant){
      const previous=advances.filter(a=>a.feat===feat).map(a=>a.variant)
      advance.variant=distinctChoice(h,'variant'+level,variant.label,variant.options,previous)
      if(feat.name==='Дар сопротивления энергии'){
        advance.secondary=distinctChoice(h,'variantB'+level,'Второй тип урона',variant.options,[advance.variant])
        if(!advance.secondary.value)warnings.push(feat.name+' · выберите два разных типа урона.')
      }
      if(!advance.variant.value)warnings.push((reward?'Награда мастера':level+' ур.')+' · '+feat.name+' — выберите '+variant.label.toLowerCase()+' в разделе «Характеристики».')
    }
    advances.push(advance)
    grantFeat(feat.name,undefined,[advance.variant?.value,advance.secondary?.value].filter(Boolean).join(', '),reward&&level)
  }
  // Don't offer a choice that would silently displace a later feat or lesson.
  for(const {origin} of invocations){
    if(origin)origin.options=origin.options.filter(name=>name===origin.value||!lessons.has(name)&&featAvailable(name,traits))
  }
  if(lessonMagic)initiates.push(lessonMagic)
  if(career.jobs[0].levels===20 && ['barbarian','monk'].includes(c.id)){
    for(const i of c.id==='monk'?[1,4]:[0,2]) scores[i]+=clamp(25-scores[i],0,4)
  }
  if(career.jobs[0].levels===20&&c.id==='pugilist')for(const i of [0,2])scores[i]+=clamp(23-scores[i],0,2)
  if(adj.scores)scores.forEach((v,i)=>scores[i]=clamp(v+adj.scores[i],1,30))
  return {base,bonus,scores,advances,traits,traitLabels,humanOrigins,initiates,warnings,saveProfs:[...new Set(saveProfs)],saveChoices}
}

function equipmentTraining(h,c,sub,traits,jobs){
  const order=['cleric','druid'].includes(c.id)&&!h.order
  const valor=sub?.name==='Коллегия доблести'
  const martial=order||valor||sub?.name==='Боевой кузнец'||traits.includes('Обученность воинскому оружию')||
    c.arms.includes('Воинское')&&!['monk','rogue'].includes(c.id)
  const light=traits.includes('Знаток лёгких доспехов')
  const training={
    light_armor:/л[её]гк/i.test(c.armor)||light,
    medium_armor:/средн/i.test(c.armor)||valor||order&&c.id==='druid'||traits.includes('Знаток средних доспехов'),
    heavy_armor:/тяж[её]л/i.test(c.armor)||sub?.name==='Бронник'||order&&c.id==='cleric'||traits.includes('Знаток тяжёлых доспехов'),
    shield:c.armor.includes('Щит')||valor||light,simple:true,martial,job:c.id
  }
  for(const job of jobs.slice(1))extraTraining(training,job.c,job.sub,h.choices['order_'+job.c.id])
  if(h.adjustments.training)for(const key of Object.keys(trainingKeys))training[key]=h.adjustments.training.includes(key)
  // These grants cover only part of the martial weapon list, never the whole LSS category.
  for(const {sub} of jobs){
    if(sub?.name==='Певец клинка')training.bladesinger=true
    if(sub?.name==='Артиллерист')training.artillerist=true
    if(sub?.name==='Воин змеи')training.serpent=true
  }
  return training
}
const serpentArms=['Алебарда','Глефа','Пика','Трезубец']
const bowIds=['30-shortbow','33-longbow']
export function hasWeaponTraining(training,item){
  if(training.bows&&bowIds.includes(item.id))return true
  if(item.group.includes('simple'))return training.simple!==false
  return training.martial||
    training.bladesinger&&item.group==='melee_martial_weapon'&&!/Двуручное|Тяжёлое/.test(articles['equipment/'+item.id]?.[2]?.Свойства)||
    training.artillerist&&item.group==='ranged_martial_weapon'||
    training.serpent&&serpentArms.includes(item.name)||
    ['monk','rogue'].includes(training.job)&&['Короткий меч','Скимитар','Одноручный арбалет'].includes(item.name)||
    training.job==='rogue'&&['Кнут','Рапира'].includes(item.name)
}
export const shopPrice=(item,discount)=>item.price==null?null:Math.round(item.price*(discount?80:100))/100

// All transactions use integer copper pieces. coinRates is ordered largest first.
const denominations=Object.keys(coinRates)
const copper=coins=>denominations.reduce((sum,k)=>sum+coinRates[k]*(coins[k]||0),0)
export const coinValue=coins=>copper(coins)/100
export const packContents=pack=>pack.replace(/(?:,?\s*и\s+|, )?\d+\s*ЗМ\s*$/i,'').trim()
function purse(coins,gold){
  if(coins&&coinValue(coins)===gold)return coins
  const total=Math.round(gold*100)
  return {pp:0,gp:Math.trunc(total/100),ep:0,sp:Math.trunc(total%100/10),cp:total%10}
}

function addCoins(balance,added){
  if(copper(balance)<0)return purse(null,(copper(balance)+copper(added))/100)
  return Object.fromEntries(denominations.map(k=>[k,balance[k]+added[k]]))
}
function payCoins(balance,cost,requested={}){
  const left={...balance}
  // Use the requested coins first. Pay the remainder with exact denominations
  // where possible, then break just one larger coin and return change.
  for(const k of denominations){
    const n=Math.min(left[k],requested[k]||0)
    left[k]-=n
    cost-=n*coinRates[k]
  }
  for(const k of denominations){
    const n=Math.min(left[k],Math.floor(cost/coinRates[k]))
    left[k]-=n
    cost-=n*coinRates[k]
  }
  if(!cost)return left
  const larger=denominations.findLast(k=>left[k]>0&&coinRates[k]>cost)
  if(!larger)return null
  left[larger]--
  return addCoins(left,purse(null,(coinRates[larger]-cost)/100))
}

// Preview and submit share a calculation. Only the submit handler stores the result.
export function coinTransaction(h,d,mode,values){
  const amount=Object.fromEntries(denominations.map(k=>[k,values[k]??0]))
  if(!['receive','spend','set'].includes(mode)||Object.values(amount).some(n=>!Number.isSafeInteger(n)||n<0||n>99999999))
    return {error:'Введите целое неотрицательное количество монет.'}
  const sum=copper(amount)
  if(!sum&&mode!=='set')return {error:'Укажите количество монет.'}
  if(mode==='spend'&&sum>copper(d.coins))return {error:'Не хватает монет для этой траты.'}
  const coins=mode==='set'?amount:mode==='receive'?addCoins(d.coins,amount):payCoins(d.coins,sum,amount)
  const adjustment=Math.round(h.extraGold*100)+copper(coins)-copper(d.coins)
  if(Math.abs(adjustment)>9999900)return {error:'Допустимая поправка к стартовому золоту — до 99 999 ЗМ.'}
  return {coins,extraGold:adjustment/100,gold:coinValue(coins),amount:sum/100,
    exchanged:mode==='spend'&&denominations.some(k=>amount[k]>d.coins[k])}
}

export function changeGear(h,d,index,action){
  if(action==='toggleClassGear'){
    const item=d.classGear.find(g=>g.id===index&&!g.pool)
    if(!item)return 'Предмет подкласса не найден.'
    if(item.hidden)delete h.choices['stash_'+item.id]
    else h.choices['stash_'+item.id]=1
    return
  }
  const item=equipment[index]
  if(!Number.isInteger(index)||!item)return 'Предмет не найден.'
  const free=action==='takeGear'||action==='dropGear'
  const list=free?h.loot:h.cart
  const price=shopPrice(item,d.discount)
  if(!free&&price==null)return 'Для этого предмета нет фиксированной цены.'
  if(action==='buy'||action==='takeGear'){
    if(list.length>=500)return 'В этом списке уже 500 предметов.'
    if(!free){
      if(price>d.gold)return 'Не хватает монет для покупки.'
      h.coins=payCoins(d.coins,Math.round(price*100))
    }
    list.push(index)
  }else if(action==='removeItem'||action==='dropGear'){
    const pos=list.indexOf(index)
    if(pos<0)return 'Предмета больше нет в списке.'
    list.splice(pos,1)
    // Drop a used kit first, retaining any spent uses on the remaining kits.
    if(item.id==='232-healers-kit'&&h.choices.kitUses>0)h.choices.kitUses=Math.max(0,h.choices.kitUses-10)
    if(!free)h.coins=addCoins(d.coins,purse(null,price))
  }else return 'Неизвестная операция.'
}

const itemName=s=>s.toLowerCase().replaceAll('ё','е').trim()
function carriedItems(h,pack,bgPack,addedItems){
  return [pack,bgPack,h.extra,...addedItems].join(', ')
    .replace(/кинжала|кинжалов/gi,'Кинжал').replace(/метательных копий/gi,'Метательное копьё').replace(/одноручных топора/gi,'Одноручный топор')
    .split(/[,;\n()]| и /i).map(t=>itemName(t.replace(/^\s*(?:[•*-]\s*)?(?:\d+\s*[xх×]?\s*)?/i,'').replace(/(?:\s+[xх×]\s*\d+|\.)\s*$/i,'')))
    .map(name=>name==='проклепанная кожа'?'проклепанный кожаный доспех':name)
}
const weapons=equipment.filter(e=>e.group.endsWith('_weapon')).map(item=>{
  const [,text,fields]=articles['equipment/'+item.id]
  const [die,type]=fields['Урон'].split(', ')
  const range=text.match(/Нормальная дистанция [^.]+?— (\d+) футов, а максимальная — (\d+) футов/)
  const properties=[fields['Свойства'],range&&range[1]+'/'+range[2]+' фт.'].filter(Boolean).join(' · ')
  return {item,die,type,properties,mastery:fields['Мастерство'],name:itemName(item.name)}
})
const plus=n=>n>0?'+'+n:n<0?String(n):''
const unarmedName=name=>['безоружный удар','unarmed strike'].includes(itemName(name))
function unarmedStrike(h,d,rows,add,boxing,pugilist,monkDie){
  const {wraps,demonClaws}=d.magicGear
  const bonus=(wraps?.enhancement.bonus||0)+(demonClaws?1:0)
  const manual=rows.find(a=>unarmedName(a.name))
  const critical=boxing?.sub?.name==='Знаток науки тумаков'?19:undefined
  if(manual){
    if(critical)manual.critical=critical
    if(!bonus)return
    // A standalone LSS attack can already include the item. Only opt in explicitly.
    const damage=weaponDamage(manual.damage,bonus)
    if(damage===null){manual.unarmed={complex:true};return}
    const apply=h.choices.unarmedApply==='apply'
    manual.unarmed={manual:true,apply,bonus:apply?bonus:0,normal:manual.type||'Дробящий'}
    if(apply){
      manual.attack+=bonus
      manual.bonus+=bonus
      manual.damage=damage
      if(wraps&&h.choices.unarmedType==='force')manual.type='Силовой'
    }
    return
  }
  if(!bonus&&!pugilist&&!d.activeStyles.includes('Сражение без оружия')&&
    !d.traits.includes('Дебошир')&&!d.traits.includes('Неистовые кулаки')&&
    !(d.free&&(monkDie||d.jobs.some(j=>j.sub?.name==='Коллегия танца'))))return
  // Compare alternatives rather than adding replacement damage dice together.
  const options=[]
  const offer=(die,stat,source,slashing=false)=>{
    const [count,sides]=die.split('к').map(Number)
    options.push({die,stat,source,slashing,average:(sides?count*(sides+1)/2:1)+d.mods[stat]})
  }
  offer('1',0,'')
  if(pugilist)offer(boxing.row['Кулачный бой'],0,'Кулачный бой')
  if(monkDie&&d.free)offer(monkDie,Number(d.mods[1]>d.mods[0]),'Боевые искусства')
  const dancer=d.free&&d.jobs.find(j=>j.sub?.name==='Коллегия танца')
  if(dancer)offer('1'+dancer.row['Кость вдохновения'].toLowerCase(),1,'Ослепительные фуэте')
  if(d.traits.includes('Дебошир'))offer('1к4',0,'Дебошир')
  const style=d.activeStyles.includes('Сражение без оружия')
  const heldShield=d.shield&&!d.magicGear.animatedShield
  if(style)offer(heldShield||h.choices.unarmedHand==='held'?'1к6':'1к8',0,'Сражение без оружия')
  if(demonClaws)offer('1к8',0,'Когти доспеха',true)
  const {die,stat,source,slashing}=options.sort((a,b)=>b.average-a.average||d.mods[b.stat]-d.mods[a.stat])[0]
  const normal=slashing||d.r.id==='lupin'?'Рубящий':'Дробящий'
  const type=wraps&&h.choices.unarmedType==='force'?'Силовой':normal
  const amount=d.mods[stat]+bonus
  add(null,{name:'Безоружный удар',stat,trained:true,bonus,critical,type,notes:source,
    damage:die==='1'?String(Math.max(0,1+amount)):die+plus(amount),
    unarmed:{normal,bonus,style:style&&!heldShield}})
}
function attackRows(h,d){
  const rows=[]
  function add(w,a){
    const mod=d.mods[a.stat]??0
    const attack=mod+(a.trained?d.pb:0)+a.bonus
    const damage=a.damage.replace(/\[(str|dex|con|int|wis|cha|prof|lvl)\]/gi,(_,code)=>{
      const k=code.toLowerCase()
      return String(k==='prof'?d.pb:k==='lvl'?d.level:d.mods[codes.indexOf(k)])
    }).replace(/\+\s*-/g,'-')
    const polearm=d.training.serpent&&serpentArms.includes(w?.item.name)
    const heavy=w?.properties.includes('Тяжёлое')&&d.scores[w.item.group.startsWith('ranged')?1:0]<13&&!(polearm&&d.scores[1]>=13)
    rows.push({...a,attack,damage,heavy,type:a.type||w?.type||'',item:w?.item,properties:w?.properties,mastery:w?.mastery,
      mastered:!!w&&(d.prof.mastery.includes(w.item.name)||!!polearm&&w.properties.includes('Досягаемость'))})
  }
  for(const a of h.attacks){
    // LSS labels may carry a bonus or a nickname. Only inherit properties,
    // leaving the player's attack and damage formulas intact.
    const base=itemName(a.name).replace(/(?:\s+(?:\+[123]|\([^()]*\)))+$/,'')
    add(weapons.find(w=>w.name===base),{...a,manual:true})
  }
  const boxing=d.jobs.find(j=>j.id==='pugilist')
  const monkDie=d.jobs.find(j=>j.id==='monk')?.row['Боевые искусства']
  const pugilist=boxing&&!d.shield&&(!d.worn||d.worn.group==='light_armor')
  unarmedStrike(h,d,rows,add,boxing,pugilist,monkDie)
  function addBase(w,sun=false,intelligence=false){
    const {item,properties}=w
    const ranged=item.group.startsWith('ranged')
    const versatile=d.training.serpent&&(!d.shield||d.magicGear.animatedShield)&&['Боевой посох','Копьё','Трезубец'].includes(item.name)&&properties.match(/Универсальное \((\d+к\d+)\)/)?.[1]
    const reach=versatile&&h.choices.serpentGrip==='two'
    const weaponDie=reach?versatile:w.die
    const monk=monkDie&&d.free&&!ranged&&(item.group.includes('simple')||properties.includes('Лёгкое')||d.training.serpent&&serpentArms.includes(item.name))
    const stat=intelligence?3:properties.includes('Фехтовальное')||monk||sun?Number(d.mods[1]>d.mods[0]):Number(ranged)
    const die=pugilist&&!ranged&&item.group.includes('simple')?boxing.row['Кулачный бой']:monk&&Number(weaponDie.slice(2))<Number(monkDie.slice(2))?monkDie:weaponDie
    const bowBonus=d.magicGear.bows&&bowIds.includes(item.id)?2:0
    add(w,{name:item.name,stat,trained:hasWeaponTraining(d.training,item)||sun&&hasWeaponTraining(d.training,weapons.find(w=>w.item.id==='20-shortsword').item),
      bonus:ranged&&d.activeStyles.includes('Стрельба')?2:0,
      damage:die+plus(d.mods[stat]+bowBonus),type:w.type,notes:''})
    const row=rows.at(-1)
    if(versatile)row.serpentGrip=reach?'two':'one'
    if(reach){
      row.properties+=', Досягаемость'
      row.mastered=true
    }
    return row
  }
  for(const w of weapons){
    if((d.carried.includes(w.name)||w.item.name==='Длинный меч'&&d.magicGear.cane)&&!rows.some(a=>a.item===w.item))addBase(w)
  }
  const enchanted=d.magicGear.items.filter(m=>m.enhancement?.kind==='Weapon')
  if(!enchanted.length)return rows
  // A row's position can change when another weapon leaves the backpack.
  // Keep the ordinal only among attacks with the same name (including LSS).
  const counts=new Map()
  const attacks=rows.map((row,i)=>{
    const n=counts.get(row.name)||0
    counts.set(row.name,n+1)
    return {value:n+':'+row.name,row,custom:i<h.attacks.length}
  })
  const selected=new Map()
  for(const m of enchanted){
    const usable=weapons.filter(w=>eligibleWeapon(m,w))
    const imported=attacks.filter(({row,custom})=>custom&&!unarmedName(row.name)&&
      (row.item?usable.some(w=>w.item===row.item):sameName(row.name,m.entry.name)||
        usable.some(w=>itemName(row.name).startsWith(w.name+' '))||damageTypes.slice(0,3).includes(row.type)&&usable.length===weapons.length))
    const bases=usable.filter(w=>!imported.some(a=>a.row.item===w.item))
    const options=m.weaponOptions=[]
    for(const {row,value} of imported){
      if(weaponDamage(row.damage,m.enhancement.bonus)!==null)
        options.push({value,label:row.name+' · '+row.damage+' · из листа',custom:true})
    }
    for(const base of bases){
      const current=attacks.some(a=>a.row.item===base.item)
      options.push({value:'0:'+base.item.name,label:base.item.name,base,create:!current})
    }
    // Imported attacks can already include the bonus. Never opt them in automatically.
    if(m.weaponTarget===undefined&&usable.length===1&&!imported.length)m.weaponTarget=options[0]?.value
    if(!m.active)continue
    const option=options.find(o=>o.value===m.weaponTarget)
    const note=m.effect==='Эффекты вручную'?'':m.effect+' · '
    if(!option){m.effect=note+(m.weaponTarget?'Выберите атаку заново':m.enhancement.bonus?'Выберите атаку для +'+m.enhancement.bonus:'Выберите атаку оружием');continue}
    const previous=selected.get(option.value)
    const conflict='Бонусы оружия к одной атаке не складываются'
    if(previous&&previous.item.enhancement.bonus>=m.enhancement.bonus){m.effect=note+conflict;continue}
    if(previous)previous.item.effect=previous.note+conflict
    selected.set(option.value,{item:m,option,note})
  }
  for(const [target,{item:m,option,note}] of selected){
    const sun=m.entry.en==='Sun Blade'
    // The feature changes only a computed weapon's ability. LSS/manual attacks own their formulas.
    m.canUseBattleReady=m.battleReady!==undefined&&!option.custom
    const intelligence=m.canUseBattleReady&&m.battleReady
    let row=attacks.find(a=>a.value===target)?.row
    if(!row)row=addBase(option.base,sun,intelligence)
    else if(!option.custom&&(sun||intelligence)){
      // Recalculate the base weapon without adding a second attack.
      const replacement=addBase(option.base,sun,intelligence)
      rows.pop()
      Object.assign(row,replacement)
    }
    row.baseWeaponType=row.type
    if(sun){row.type='Излучение';row.properties=[row.properties,'Фехтовальное'].filter(Boolean).join(', ')}
    if(m.entry.en==='Energy Bow'){row.type='Силовой';row.ownAmmo=true}
    if(m.entry.en==='Sword of Kas')row.critical=19
    if(['Dwarven Thrower','Whelm','Axe of the Dwarvish Lords'].includes(m.entry.en))row.properties=[row.properties,'Метательное · '+(m.entry.en==='Whelm'?'60/180':'20/60')+' фт.'].filter(Boolean).join(', ')
    if(m.entry.en==='Repeating Shot'&&row.properties)row.properties=row.properties.replace(/, Перезарядка/,'')
    const bonus=m.enhancement.bonus
    row.weaponKey=m.entry.key
    if(m.canUseBattleReady)row.battleReadyItem=m.id
    if(m.copy)row.replicaCopy=m.copy
    row.weaponBonus=bonus
    row.weaponTarget=target
    row.attack+=bonus
    row.bonus+=bonus
    if(bonus)row.damage=weaponDamage(row.damage,bonus)
    row.weaponId=m.id
    applyWeaponProperty(row,m,d)
    m.effect=note+row.name+(bonus?' · +'+bonus+' к атаке и урону':'')+(intelligence?' · Боевая готовность (Инт)':'')
  }
  return rows
}

// Damage on a hit or a failed save. Eldritch Blast gets extra attacks, not larger dice.
const cantripDice={
  'Acid Splash':6,'Starry Wisp':8,'Vicious Mockery':6,'Chill Touch':10,'Ray of Frost':8,
  'Eldritch Blast':10,'Fire Bolt':10,'Toll the Dead':8,Thunderclap:6,'Mind Sliver':6,
  'Sacred Flame':8,'Word of Radiance':6,'Produce Flame':8,'Thorn Whip':6,'Sorcerous Burst':8,
  'Shocking Grasp':8,'Poison Spray':12,'True Strike':6
}
const attackAliases=new Map([['мистический снаряд','eldritch blast'],['трустрайк','true strike']])
const spear='Мистическое копьё',blast='Мучительный взрыв',repel='Отталкивающий заряд'
export const repeatableInvocations=new Set([ancientLessons,spear,blast,repel])
const knownSpells=src=>[...src.fixed.map(g=>g.spell),...src.groups.flatMap(g=>g.selected)]
function invocationCantrips(h,job,src,warnings){
  const known=[...new Set(knownSpells(src).filter(s=>!s.level&&cantripDice[s.en]))]
  const range=s=>parseInt(book.get('spells/'+s.id).fields['Дистанция'])
  src.cantripEffects=new Map()
  for(const name of [spear,blast,repel]){
    const slots=job.special.choices.filter(g=>g.value===name)
    if(!slots.length)continue
    const targets=known.filter(s=>{
      if(name===spear)return range(s)>=10
      if(name===repel)return s.info.includes('атака ')
      return true
    })
    const previous=[]
    for(const g of slots){
      const target=distinctChoice(h,g.key+'Cantrip','Заговор колдуна',targets.map(s=>s.name),previous)
      previous.push(target)
      g.cantrip=target
      const spell=targets.find(s=>s.name===target.value)
      if(!spell){
        warnings.push(g.label+' · «'+name+'» — '+(target.options.length?
          'выберите заговор в разделе «Класс».':'добавьте подходящий заговор колдуна в разделе «Заклинания».'))
        continue
      }
      target.spell=spell
      const effects=src.cantripEffects.get(spell)||{}
      if(name===spear)effects.range=(range(spell)+30*job.levels)+' фт.'
      if(name===blast)effects.blast=true
      if(name===repel)effects.repel=true
      src.cantripEffects.set(spell,effects)
    }
  }
}
function combatCantrips(d){
  const count=1+[5,11,17].filter(n=>d.level>=n).length
  return d.magic.sources.flatMap(src=>{
    return knownSpells(src).filter(s=>!s.level&&cantripDice[s.en]).filter(spell=>{
      // An explicit attack may include a weapon or a chosen invocation's damage.
      // Keep that formula and link it to the spell instead of offering a second roll.
      if(spell.info.includes('Спасбросок '))return true
      const attack=d.attacks.find(a=>{
        if(a.item||a.stat!==src.stat||!a.damage)return false
        const name=itemName(a.name.replace(/[\[(].*$/,''))
        return name===itemName(spell.name)||(attackAliases.get(name)||name)===itemName(spell.en)
      })
      if(!attack||attack.linkedSpell)return true
      attack.linkedSpell=spell
      attack.innate=src.innate&&spell.en!=='True Strike'
      if(spell.en!=='True Strike'&&src.gearAttack){
        attack.gearAttack=src.gearAttack
        attack.attack+=src.gearAttack
        attack.bonus+=src.gearAttack
      }
      return false
    }).map(spell=>{
      const {en,info,name}=spell
      const beams=en==='Eldritch Blast',strike=en==='True Strike'
      const save=info.match(/Спасбросок (\S+)/)?.[1]
      const effects=src.cantripEffects?.get(spell)
      const bonus=effects?.blast&&d.mods[5]>0?sign(d.mods[5]):''
      const damage=(strike?'Оружие'+(count>1?' + '+(count-1)+'к6':''):(beams?1:count)+'к'+cantripDice[en])+bonus
      const type=strike?'Обычный или Излучение':en==='Sorcerous Burst'?'На выбор':info.split(' · ')[2]
      const notes=[beams&&count>1?'Лучей · '+count+' (отдельный бросок за каждый)':'',
        effects?.range?'Дистанция · '+effects.range:'',
        effects?.repel?'При попадании можно оттолкнуть цель Большого размера или меньше на расстояние до 10 фт.':'',
        d.advances.some(a=>a.feat.name==='Стихийный адепт'&&a.variant.value===type)?'Стихийный адепт · игнорируйте сопротивление, единицы на костях урона можно считать двойками.':'',
        en==='Toll the Dead'?'Если цель потеряла хиты · '+count+'к12'+bonus:'',
        en==='Sorcerous Burst'?'Дополнительные к8 — см. описание':''].filter(Boolean).join(' · ')
      const attack=src.attack-(strike||save?src.gearAttack:0)
      return {name,spell,stat:src.stat,attack,dc:src.dc,save,damage,type,notes,source:src.label,innate:src.innate&&!strike&&!save}
    })
  })
}

const isDraconic=sub=>sub?.draconic||sub?.name==='Драконье чародейство'
// These features grant the tool itself as well as proficiency. An ordinary
// tool proficiency (for example Student of War) never generates a free copy.
const toolGift=(id,key)=>({id,key:'equipment/'+key,name:book.get('equipment/'+key).name})
const subclassTools=new Map([
  ['Убийца',[toolGift('disguise','14369-disguise-kit'),toolGift('poisoner','14378-poisoners-kit')]],
  ['Коллегия духов',[toolGift('cards','14374-playing-cards')]]
])
function subclassGear(h,jobs,mods){
  const items=[]
  for(const {sub,c,levels,features} of jobs){
    if(!sub)continue
    const give=({id,name,key},pool)=>{
      const hidden=!pool&&h.choices['stash_'+id]===1
      items.push({id,name,key,source:sub.name,hidden,count:hidden?0:pool?.left??1,pool})
    }
    for(const item of subclassTools.get(sub.name)||[])give(item)
    if(sub.name==='Круг звёзд')give({id:'starMap',name:'Звёздная карта',key:'class/druid#feature.stars.star-map'})
    if(sub.name==='Фантом'&&features.some(f=>f[2]==='feature.phantom.tokens-of-the-departed')){
      // Only capacity increases at 13 and 17. Track actual objects, not missing charges.
      const max=levels>=17?4:levels>=13?3:2
      h.trinkets=clamp(h.trinkets,0,max)
      give({id:'soulTrinkets',name:'Сувенир усопшего',key:'class/rogue#feature.phantom.tokens-of-the-departed'},
        {key:'soulTrinkets',name:'Сувениры усопших',job:c.id,action:'trinkets',max,left:h.trinkets,reset:'manual',recovery:'Долгий отдых · до 2'})
    }
    if(c.demonHunter){
      const max=Math.max(1,mods[4]+(levels>=17?2:levels>=13?1:0))
      give({id:'soulFragments',name:'Фрагмент души',key:c.path},
        {key:'soulFragments',name:'Фрагменты душ',job:c.id,action:'soulFragments',max,left:max-clamp(h.spent.soulFragments,0,max),reset:'long'})
    }
  }
  return items
}

function inventory(h,c,b,r,mods,scores,styles,sub,traits,jobs,crafted,shapeItems){
  const training=equipmentTraining(h,c,sub,traits,jobs)
  const defense=jobs.find(j=>['barbarian','monk'].includes(j.id))?.id
  const armor=[training.light_armor&&'Лёгкие доспехи',training.medium_armor&&'Средние доспехи',training.heavy_armor&&'Тяжёлые доспехи',training.shield&&'Щиты'].filter(Boolean).join(', ')||'Нет'
  let arms=training.martial?(training.simple?'Простое и Воинское оружие':'Воинское оружие'):
    !training.simple?'Нет':h.adjustments.training&&!['monk','rogue'].includes(c.id)?'Простое оружие':c.arms
  if(!training.martial)arms=[arms!=='Нет'&&arms,
    training.bladesinger&&'Рукопашное воинское оружие без свойств «Двуручное» и «Тяжёлое»',
    training.artillerist&&'Дальнобойное воинское оружие',training.serpent&&serpentArms.join(', ')].filter(Boolean).join('; ')||'Нет'
  const pack=h.gear===-1?h.custom:c.gear[h.gear]
  const bgPack=h.noBgPack?'':h.goldBg?'50 ЗМ':b.gear
  const goldOf=txt=>Number(txt.match(/(\d+)\s*ЗМ/i)?.[1]||0)
  const money=(h.gear===-1?0:goldOf(pack))+goldOf(bgPack)+h.extraGold
  const discount=traits.includes('Мастеровой')
  const gold=(Math.round(money*100)-h.cart.reduce((n,i)=>n+Math.round(shopPrice(equipment[i],discount)*100),0))/100
  const personalItems=[...h.cart,...h.loot].map(i=>equipment[i].name)
  const classGear=subclassGear(h,jobs,mods)
  const addedItems=[...personalItems,...classGear.flatMap(g=>Array(g.count).fill(g.name)),...crafted.grants.map(g=>g.item||g.name)]
  const all=carriedItems(h,pack,bgPack,addedItems)
  const armorChoice=armors.find(a=>a.name===h.armor) || (h.armor==='auto' && armors.find(a=>all.includes(itemName(a.name))||a.base===16&&all.includes('кольчуга')))
  const shieldChoice=h.shield==='yes'||h.shield==='auto'&&all.includes('щит')
  const kit=shapeItems?formInventory(h,all,armorChoice,shieldChoice,shapeItems):{carried:all,worn:armorChoice,shield:shieldChoice}
  const {worn,shield}=kit
  const free=!worn&&!shield
  const untrained=Boolean(worn&&!training[worn.group])
  const mediumCap=traits.includes('Мастер средних доспехов')?3:2
  let ac=10+mods[1]
  if(worn) ac=worn.base+(worn.group==='light_armor'?mods[1]:worn.group==='medium_armor'?Math.min(mods[1],mediumCap):0)
  else if(defense==='barbarian') ac+=Math.max(0,mods[2])
  else if(free&&defense==='monk') ac+=Math.max(0,mods[4])
  if(!worn&&jobs.some(j=>isDraconic(j.sub)||j.sub?.name==='Клятва благородных гениев'||free&&j.sub?.name==='Коллегия танца'))ac=Math.max(ac,10+mods[1]+mods[5])
  if(jobs.some(j=>j.id==='pugilist')&&!shield&&(!worn||worn.group==='light_armor'))ac=Math.max(ac,12+mods[2])
  ac+=(shield&&training.shield?2:0)+(r.id==='warforged'?1:0)+(worn&&styles.includes('Оборона')?1:0)
  const heavy=worn?.group==='heavy_armor'
  const noisy=heavy||['Стёганый доспех','Чешуйчатый доспех','Полулаты'].includes(worn?.name)
  const slow=worn?.strength>scores[0]
  return {ac,pack,bgPack,...kit,personalItems,classGear,addedItems,gold,discount,free,heavy,slow,noisy,untrained,armor,arms,training}
}

export const terrains=['Засушливая местность','Полярная местность','Умеренная местность','Тропическая местность']
const vestigeDomains=classes.find(c=>c.id==='cleric').sub.filter(s=>['Домен войны','Домен жизни','Домен обмана','Домен света'].includes(s.name))
// A specialization recommends a rune but does not bind the weapon to it.
export const deathKnightRunes=['Руна крови','Руна льда','Руна нечестивости','Без руны']
export const thirdEyeModes=['Тёмное зрение 120 фт.','Чтение на любых языках','Видение невидимого']
const trinity={Баал:['Яд','Blade Ward'],Бэйн:['Психический','Minor Illusion'],Миркул:['Некротический','Chill Touch']}
function classChoices(h,{c,sub,row,levels:l},prefix){
  const count=c.id==='warlock'?+row['Таинственные воззвания']:
    sub?.name==='Мастер боя'?3+2*[7,10,15].filter(x=>l>=x).length:
    c.id==='sorcerer'?2*[2,10,17].filter(x=>l>=x).length:0
  const label={warlock:'Воззвание',fighter:'Приём',sorcerer:'Метамагия'}[c.id]
  const archer=sub?.name==='Чародейный стрелок'
  const path=archer?'arcane-shots':{warlock:'invocations',fighter:'maneuvers',sorcerer:'metamagic'}[c.id]
  const requires={'Жаждущий клинок':'Договор клинка','Мистическая кара':'Договор клинка','Пожирающий клинок':'Жаждущий клинок','Пьющий жизни':'Договор клинка','Дар защитников':'Договор гримуара','Облачение хозяина цепи':'Договор цепи'}
  const choices=[]
  for(let i=0;i<count;i++){
    const key=prefix+c.id+i, picked=choices.map(x=>x.value)
    const options=specialOptions[c.id].filter(([name,min])=>min<=l&&(repeatableInvocations.has(name)||!picked.includes(name))&&(!requires[name]||picked.includes(requires[name]))).map(([name])=>name)
    const value=options.includes(h.choices[key])?h.choices[key]:options.find(name=>!picked.includes(name))
    choices.push({key,label:label+' '+(i+1),options,value})
  }
  let domain,patron,resistance,rune,wildRage,wildAspect,wildPower,auraWard
  function choose(field,label,options,article,quick){
    const key=prefix+field,value=options.includes(h.choices[key])?h.choices[key]:options[0]
    choices.push({key,label,options,value,article,quick})
    return value
  }
  if(archer){
    const shots=book.get('class/fighter/arcane-shots').related.map(key=>book.get(key).name)
    const learned=2+[7,10,15,18].filter(level=>l>=level).length
    for(let i=0;i<learned;i++){
      const options=shots.filter(name=>!choices.some(g=>g.value===name))
      choose('arcaneShot'+i,'Чародейный выстрел '+(i+1),options)
    }
  }
  if(sub?.name==='Круг земли'){
    const terrain=choose('terrain','Заклинания круга земли',terrains,'class/druid#feature.land.circle-of-the-land-spells','long')
    if(l>=10)resistance=['Огонь','Холод','Электричество','Яд'][terrains.indexOf(terrain)]
  }
  if(sub?.name==='Клятва благородных гениев'&&l>=7){
    auraWard=choose('auraWard','Аура стихийной защиты',['Звук','Кислота','Огонь','Холод','Электричество'],'class/paladin#feature.genies.aura-of-elemental-shielding','turn')
  }
  if(sub?.name==='Реаниматор'&&l>=5){
    const options=['Магический проводник','Свирепость']
    if(l>=9)options.push('Раздутый','Тощий','Влажный')
    for(let i=0;i<1+Number(l>=9)+Number(l>=15);i++){
      const pool=options.filter(name=>!choices.some(g=>g.value===name))
      const value=choose('companionMod'+i,'Модификация спутника '+(i+1),pool)
      choices.at(-1).article='class/artificer#feature.reanimator.'+(options.indexOf(value)<2?'strange':'macabre')+'-modifications'
    }
  }
  if(sub?.name==='Охотник'){
    choose('hunterPrey','Добыча охотника',['Убийца колоссов','Сокрушитель орд'],'class/ranger#feature.hunters-prey','short')
    if(l>=7)choose('defensiveTactics','Оборонительная тактика',['Побег от орды','Защита от мультиатак'],'class/ranger#feature.defensive-tactics','short')
  }
  if(sub?.name==='Путь дикого сердца'){
    wildRage=choose('wildRage','Ярость дикой природы',['Волк','Медведь','Орёл'],'class/barbarian#feature.wild-heart.rage-of-the-wilds','rage')
    if(l>=6)wildAspect=choose('wildAspect','Аспект дикой природы',['Лосось','Пантера','Сова'],'class/barbarian#feature.wild-heart.aspect-of-the-wilds','long')
    if(l>=14)wildPower=choose('wildPower','Сила дикой природы',['Сокол','Лев','Баран'],'class/barbarian#feature.wild-heart.power-of-the-wilds','rage')
  }
  if(c.deathKnight&&l>=3){
    const suggested=deathKnightRunes[c.sub.indexOf(sub)]
    rune=choose('classRune','Гравирование рун',[suggested,...deathKnightRunes.filter(name=>name!==suggested)],c.path+'#feature.runeforging')
  }
  if(sub?.name==='Предтеча'){
    const name=choose('domain','Домен Предтечи',vestigeDomains.map(s=>s.name),'class/warlock#feature.vestige-spells')
    domain=vestigeDomains.find(s=>s.name===name)
  }
  if(sub?.name==='Наследник троицы')patron=trinity[choose('trinity','Ужасная преданность',Object.keys(trinity),'class/rogue#feature.scion.dread-allegiance')]
  if(sub?.name==='Исчадие'&&l>=10)resistance=choose('fiendWard','Устойчивость исчадия',damageTypes.filter(t=>t!=='Силовой'),'class/warlock#feature.fiendish-resilience')
  if(isDraconic(sub)&&l>=6)resistance=choose('draconicWard','Родство со стихией',['Кислота','Огонь','Холод','Электричество','Яд'],'class/sorcerer#feature.draconic-sorcery.elemental-affinity')
  const eye=sub?.name==='Прорицатель'&&l>=10&&h.spent[prefix+'thirdEye']&&thirdEyeModes.includes(h.choices.thirdEye)?h.choices.thirdEye:null
  return {path,choices,domain,patron,rune,eye,wildRage,wildAspect,wildPower,auraWard,resistance:patron?.[0]||resistance}
}
const spellNames=new Map(spells.map(s=>[s.en.toLowerCase(),s]))
const byName = name=>spellNames.get(name.toLowerCase())
const discoveryLists=['Волшебник','Друид','Жрец']
export const outsideBard=s=>!s.classes.includes('Бард')
// A build may use each new preparation AND one replacement per bard level.
// Higher tiers only have the opportunities since their own unlock level.
function bardLimits(c,level,discoveries){
  const limits=[]
  const preparedAt=l=>Number(c.levels[l-1][c.labels.indexOf('Подготовленные заклинания')])
  for(let tier=discoveries?4:1;tier<=Math.min(9,Math.ceil(level/2));tier++){
    const first=Math.max(discoveries?7:10,2*tier-1)
    if(tier>1&&!discoveries&&tier<=5)continue
    const max=level-first+1+(discoveries?0:preparedAt(level)-preparedAt(first-1))
    if(!discoveries||max<2)limits.push({tier,max})
  }
  return {limits,discoveries}
}
export function spellLimit(g,s){
  if(g.otherPicks?.has(s))return g.bard?'Уже выбрано у барда':'Уже подготовлено'
  if(!g.bard||!g.bard.discoveries&&!outsideBard(s))return ''
  for(const {tier,max} of g.bard.limits){
    if(s.level<tier)continue
    if(g.selected.filter(x=>x.level>=tier&&(g.bard.discoveries||outsideBard(x))).length>=max)
      return tier===1?'Лимит «Тайн магии»':'От '+tier+' ур. · максимум '+max
  }
  return ''
}
// Preserve the previously prepared pages even when the book was auto-filled.
function wizardPages(h,tome){
  const saved=new Set(h.picks[tome.key]||[])
  for(const s of tome.selected)if(s!==tome.book.familiar)saved.add(s.id)
  return saved
}
// A newly available page must not change auto-selected Mastery or Signature spells.
function keepWizardChoices(h,magic){
  for(const g of magic.groups)if(g.inBook&&!h.picks[g.key])h.picks[g.key]=g.selected.map(s=>s.id)
}
// A change of preparation must not erase the old spell or replace copied spells.
export function changeSpell(h,magic,g,id){
  const spell=g.pool.find(s=>s.id===id)
  const remove=g.selected.includes(spell)
  if(id!==undefined&&(!spell||!remove&&(g.selected.length>=g.max||spellLimit(g,spell))))return false
  if(g.book||g.inBook){
    const tome=magic.groups.find(t=>t.book)
    const {prepared,familiar}=tome.book
    if(g===tome&&spell&&(prepared.has(spell)||spell===familiar))return false
    const saved=wizardPages(h,tome)
    if(g===tome&&remove)saved.delete(id)
    else if(spell&&spell!==familiar)saved.add(id)
    if(g===tome&&!spell)for(const s of tome.book.suggestions)saved.add(s.id)
    h.picks[tome.key]=[...saved]
    keepWizardChoices(h,magic)
    if(g===tome)return true
  }
  if(!spell)delete h.picks[g.key]
  else h.picks[g.key]=(remove?g.selected.filter(s=>s!==spell):[...g.selected,spell]).map(s=>s.id)
  return true
}
export function classSpellLists(c,sub,level){
  if(thirdCaster(sub))return [c.id==='monk'?'Чародей':'Волшебник']
  if(c.id==='bard'&&level>=10)return [c.baseName||c.name,...discoveryLists]
  return [c.baseName||c.name]
}
// Azeroth classes share base tables, but a Death Knight has a separate spell list from a Paladin.
export const azerothList=c=>c.path?c.name:({wizard:'Маг',warlock:'Чернокнижник'})[c.id]||c.name
// A bonus list can be filled automatically, but an invalid saved choice must stay visible for correction.
function excludePrepared(group,other,picks){
  group.otherPicks=new Set(other)
  const duplicates=group.selected.filter(s=>group.otherPicks.has(s))
  if(!duplicates.length)return
  group.selected=group.selected.filter(s=>!group.otherPicks.has(s))
  if(picks)group.rejected=duplicates.map(s=>s.name)
  else for(const s of group.pool){
    if(group.selected.length>=group.max)break
    if(!group.otherPicks.has(s)&&!group.selected.includes(s))group.selected.push(s)
  }
}
const originMagic={
  'Птенец Изумрудного анклава':'Speak with Animals','Искра чаропламени':'Sacred Flame',
  'Мистический артист':'Minor Illusion','Колдовское красноречие':'Vicious Mockery',
  'Мистический лазутчик':'Friends','Мистические предвестия':'Guidance',
  'Магическая перегрузка':'Fire Bolt','Магический заслон':'Resistance','Друг-фамильяр':'Find Familiar'
}
const adeptSpells={
  'Адепт Ограждения':['Shield','Lesser Restoration','Protection from Energy','Banishment','Mass Cure Wounds'],
  'Адепт Призыва':['Entangle','Misty Step','Conjure Animals','Dimension Door','Conjure Elemental'],
  'Адепт Прорицания':['Detect Evil and Good','Mind Spike','Clairvoyance','Divination','Scrying'],
  'Адепт Очарования':['Dissonant Whispers','Enthrall','Hold Person','Dominate Beast','Modify Memory'],
  'Адепт Воплощения':['Chromatic Orb','Shatter','Fireball','Vitriolic Sphere','Wall of Force'],
  'Адепт Иллюзии':['Silent Image','Phantasmal Force','Major Image','Hallucinatory Terrain','Seeming'],
  'Адепт Некромантии':['Inflict Wounds','Ray of Enfeeblement','Vampiric Touch','Blight','Raise Dead'],
  'Адепт Преобразования':['Jump','Spider Climb','Slow','Polymorph','Animate Objects']
}
function magic(h,c,r,sub,row,initiates,mods,pb,style,special,advances,jobs,traits){
  const l=h.level, id=c.id
  const saved=!h.wow&&new Set(Object.values(h.picks).flat())
  const extraSpells=h.wow?wowSpells:wowSpells.filter(s=>saved.has(s.id))
  const caster={wizard:3,artificer:3,cleric:4,druid:4,ranger:4,sorcerer:5,bard:5,paladin:5,warlock:5}
  const third=thirdCaster(sub)
  const ability=third?(id==='monk'?4:3):caster[id]
  const sources=[], groups=[]
  const chosen=(key,values,fallback)=>values.includes(h.choices[key])?h.choices[key]:fallback
  const mental=[3,4,5], best=[...mental].sort((a,b)=>mods[b]-mods[a])[0]
  function source(label,key,attr,options=false){
    const stat=options?chosen(key,mental,best):attr
    const src={label,key,stat,options,attack:pb+mods[stat],fixed:[],groups:[]}
    sources.push(src)
    return src
  }
  function gift(src,spell,free=0,invocation=''){
    if(!spell)return
    const known=src.fixed.find(g=>g.spell===spell)
    if(known){
      known.free=Math.max(known.free,free)
      if(known.invocation&&!invocation)known.prepared=true
    }else src.fixed.push({spell,free,invocation})
  }
  function group(src,key,label,pool,max,free=false,priority=[],target=max,bard){
    if(!max) return
    const allowed=key==='book'?pool:pool.filter(s=>!src.fixed.some(g=>g.spell===s&&(!g.invocation||g.prepared)))
    const defaults=['Guidance','Starry Wisp','Fire Bolt','Ray of Frost','Eldritch Blast','Sacred Flame','Cure Wounds','Entangle','Goodberry','Healing Word','Bless','Magic Missile','Shield','Hex','Mage Armor','Sleep','Thunderwave']
    const fresh=allowed.filter(s=>!src.fixed.some(g=>g.spell===s)&&!groups.some(g=>g.selected.includes(s)))
    const preferred=defaults.map(byName).filter(s=>fresh.includes(s))
    const picks=h.picks[key]
    const byId=picks&&new Map(allowed.map(s=>[s.id,s]))
    const regular=key==='cantrip'||key==='prepared'
    const fromBook=id==='wizard'&&h.picks.book&&['prepared','mastery1','mastery2','signature'].includes(key)
    const selected=picks?picks.map(i=>byId.get(i)).filter(Boolean):[...priority,...preferred,...fresh,...allowed].filter(s=>
      (!regular||!reserved.has(s.id))&&(!fromBook||h.picks.book.includes(s.id)||sub?.name==='Некромант'&&s.en==='Find Familiar'))
    const list={key,label,pool:allowed,max,target,selected:[],free,bard}
    if(bard?.discoveries)list.otherPicks=new Set(knownSpells(src))
    for(const s of new Set(selected)){
      if(list.selected.length>=(picks?max:target))break
      if(bard&&spellLimit(list,s)){
        if(picks)(list.rejected??=[]).push(s.name)
      }else list.selected.push(s)
    }
    src.groups.push(list)
    groups.push(list)
    return list
  }
  const reserved=new Set()
  let slots=[], cantrips=+row['Заговоры']||0, prepared=+row['Подготовленные заклинания']||0
  if(ability!==undefined){
    const src=source(third?sub.name:c.name,'job',ability)
    src.jobId=id
    if(third){
      slots=classes.find(x=>x.id==='wizard').levels[Math.ceil(l/3)-1].slice(2).map(Number).filter(Boolean)
      cantrips=l>=10?3:2
      prepared=[3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13][l-3]
      if(id==='rogue') gift(src,byName('Mage Hand'))
    } else if(id==='warlock'){
      slots=Array(+row['Уровень ячеек']).fill(0)
      slots[slots.length-1]=+row['Ячейки заклинаний']
    } else {
      slots=c.levels[l-1].slice(c.labels.indexOf('Подготовленные заклинания')+1).map(Number).filter(Boolean)
    }
    if(id==='ranger') gift(src,byName("Hunter's Mark"),+row['Избранный враг'])
    if(id==='druid'){
      gift(src,byName('Speak with Animals'))
      if(l>=2)source('Дикий спутник','wildCompanion',4).fixed.push({spell:byName('Find Familiar'),shared:'shape',wildCompanion:true})
    }
    if(id==='artificer') gift(src,byName('Mending'))
    if(id==='paladin'&&l>=2) gift(src,c.deathKnight?rewardSpells.get('15516-rune-strike'):byName('Divine Smite'),1)
    if(id==='paladin'&&l>=5) gift(src,byName('Find Steed'),1)
    if(id==='warlock'&&l>=9) gift(src,byName('Contact Other Plane'),1)
    if(id==='warlock'){
      const invocations={'Договор цепи':'Find Familiar','Маска многих лиц':'Disguise Self','Доспех теней':'Mage Armor',
        'Потусторонний прыжок':'Jump','Мощь Исчадия':'False Life','Восходящий шаг':'Levitate',
        'Мастер бесчисленных обликов':'Alter Self','Туманные видения':'Silent Image','Один среди теней':'Invisibility',
        'Видения дальних земель':'Arcane Eye','Могильный шёпот':'Speak with Dead','Дар глубин':'Water Breathing'}
      for(const [name,en] of Object.entries(invocations))if(special.choices.some(x=>x.value===name))
        gift(src,byName(en),name==='Дар глубин'?1:0,name)
    }
    if(id==='bard'&&l>=20) ['Power Word Heal','Power Word Kill'].forEach(s=>gift(src,byName(s)))
    if(sub){
      const start=sub.name==='Круг земли'?terrains.indexOf(special.choices[0].value)*6:0
      const gifts=sub.name==='Круг земли'?sub.gifts.slice(start,start+6):special.domain?.gifts||sub.gifts
      for(const [level,key] of gifts) if(l>=level) gift(src,rewardSpells.get(key))
      if(c.deathKnight&&l>=3){
        const index=deathKnightRunes.indexOf(special.rune)
        for(const [level,common,...runes] of ebonBladeSpells)if(l>=level){
          gift(src,rewardSpells.get(common))
          if(runes[index])gift(src,rewardSpells.get(runes[index]))
        }
      }
      if(c.path&&id==='cleric')for(const [level,...keys] of priestSpells[sub.name]||[]){
        if(l>=level)for(const key of keys)gift(src,rewardSpells.get(key))
      }
      if(isDraconic(sub)&&l>=18)gift(src,byName('Summon Dragon'),1)
      if(c.demonHunter){
        // A fragment permits a single cast. Jump can still be prepared normally.
        const souls=source('Фрагменты душ','souls',4)
        souls.jobId=id
        const fragmentSpell=(en,cost)=>souls.fixed.push({spell:byName(en),shared:'soulFragments',cost,fragmentOnly:true})
        fragmentSpell('Jump',1)
        fragmentSpell('Feather Fall',1)
        if(l>=11){
          fragmentSpell('Counterspell',2)
          src.fixed.find(g=>g.spell.id==='15870-throw-glaive').shared='soulFragments'
        }
      }
      const additional={
        'Оградитель':[[10,'Counterspell'],[10,'Dispel Magic']],
        'Великий древний':[[10,'Hex']],
        'Чародейство чаропламени':[[6,'Counterspell']],
        'Иллюзионист':[[3,'Minor Illusion'],[6,'Summon Beast',1],[6,'Summon Fey',1]],
        'Некромант':[[6,'Animate Dead',1]],
        'Преобразователь':[[3,'Alter Self',1],[10,'Polymorph',1]],
        'Коллегия очарования':[[3,'Charm Person'],[3,'Mirror Image'],[6,'Command']],
        'Коллегия луны':[[6,'Moonbeam']],
        'Коллегия духов':[[3,'Guidance'],[6,'Spirit Guardians',1]],
        'Архифея':[[3,'Misty Step',Math.max(1,mods[5])]],
        'Космический покровитель':[[3,'Augury',1],[6,'Spirit Guardians',1]],
        'Картограф':[[3,'Faerie Fire',Math.max(1,mods[3])]],
        'Странник фей':[[11,'Summon Fey',1],[15,'Misty Step',Math.max(1,mods[4])]]
      }
      for(const [level,name,free] of additional[sub.name]||[])if(l>=level)gift(src,byName(name),free)
      for(const g of src.fixed){
        if(sub.name==='Круг земли'&&l>=6&&g.spell.level&&gifts.some(([,key])=>key===g.spell.id))g.shared='landSpell'
        if(sub.name==='Домен знаний'&&g.spell.school==='Прорицание'&&gifts.some(([,key])=>key===g.spell.id))g.shared='channel'
        if(sub.name==='Иллюзионист'&&['Summon Beast','Summon Fey'].includes(g.spell.en))g.phantom=true
        if(sub.name==='Космический покровитель'&&g.spell.en==='Spirit Guardians')g.freeLevel=slots.length
      }
      if(sub.name==='Круг звёзд'&&h.choices.stash_starMap!==1){
        gift(src,byName('Guidance'))
        gift(src,byName('Guiding Bolt'),Math.max(1,mods[4]))
      }
      if(sub.name==='Круг луны')for(const [level,en] of moonSpells)if(l>=level)gift(src,byName(en))
      if(sub.name==='Круг моря') ['Thunderwave','Shatter','Ray of Frost','Gust of Wind','Fog Cloud','Lightning Bolt','Water Breathing','Control Water','Ice Storm','Conjure Elemental','Hold Monster'].forEach((s,i)=>{if(l>=[3,3,3,3,3,5,5,7,7,9,9][i])gift(src,byName(s))})
    }
    if((id==='cleric'||id==='druid')&&h.order===1) cantrips++
    const lists=classSpellLists(c,sub,l)
    src.lists=lists.map(name=>classes.find(c=>c.name===name).id)
    const pool=spells.filter(s=>s.classes.some(k=>lists.includes(k))||h.markList?.includes(s))
    if(id==='wizard')pool.push(...h.customSpells.filter(s=>s.inBook))
    if(!c.demonHunter||sub)pool.push(...extraSpells.filter(s=>s.classes.includes(azerothList(c))))
    const bard=id==='bard'
    const lore=bard&&sub?.name==='Коллегия знаний'&&l>=6
    const bonusLists=[]
    if(sub?.name==='Домен магии'){
      const wizardSpells=spells.filter(s=>s.classes.includes('Волшебник'))
      bonusLists.push(['arcana','Изучающий магию · заговоры Волшебника',wizardSpells.filter(s=>!s.level),2])
      if(l>=17)for(let tier=6;tier<=9;tier++)bonusLists.push(['arcana'+tier,'Магическая искусность · '+tier+' ур.',wizardSpells.filter(s=>s.level===tier),1])
    }
    const styleList={'Благословенный воитель':'Жрец','Нечестивый воин':'Жрец','Воин-друид':'Друид','Воин Бездны':'Колдун'}[style]
    if(styleList)bonusLists.push(['style',style,spells.filter(s=>!s.level&&s.classes.includes(styleList)),2])
    if(sub?.name==='Коллегия луны')bonusLists.push(['moonBard','Заговор Друида',spells.filter(s=>!s.level&&s.classes.includes('Друид')),1])
    if(lore)bonusLists.push(['discoveries','Магические открытия',spells.filter(s=>s.level<=slots.length&&s.classes.some(k=>discoveryLists.includes(k))),2,bardLimits(c,l,true)])
    for(const [key,,choices] of bonusLists)for(const s of choices)if(h.picks[key]?.includes(s.id))reserved.add(s.id)
    if(id==='wizard'&&l>=18)for(const key of l===20?['mastery1','mastery2','signature']:['mastery1','mastery2']){
      for(const spellId of h.picks[key]||[])reserved.add(spellId)
    }
    const tricks=group(src,'cantrip','Заговоры',pool.filter(s=>!s.level&&(!bard||!outsideBard(s)||s.classes.includes(c.name))),cantrips)
    // Older builds offered other lists for ordinary bard cantrips at level 10.
    if(bard&&h.picks.cantrip){
      const removed=pool.filter(s=>!s.level&&!tricks.pool.includes(s)&&h.picks.cantrip.includes(s.id))
      if(removed.length)tricks.rejected=removed.map(s=>s.name)
    }
    const preparation=group(src,'prepared','Подготовленные заклинания',pool.filter(s=>s.level && s.level<=slots.length),prepared,
      false,[],prepared,bard&&l>=10?bardLimits(c,l,false):undefined)
    for(const [key,label,choices,count,limits] of bonusLists){
      const bonus=group(src,key,label,choices,count,false,[],count,limits)
      if(!lore)excludePrepared(bonus,[...(tricks?.selected||[]),...preparation.selected],h.picks[key])
      for(const regular of [tricks,preparation])if(regular){
        regular.otherPicks??=new Set()
        for(const s of bonus.selected)regular.otherPicks.add(s)
      }
    }
    if(id==='wizard'){
      const ready=()=>src.groups.flatMap(g=>g.selected).filter(s=>s.level)
      const available=()=>{
        const taken=new Set(ready())
        return preparation.pool.filter(s=>!taken.has(s))
      }
      if(l>=18)for(const tier of [1,2]){
        group(src,'mastery'+tier,'Мастерство заклинателя · '+tier+' ур.',available().filter(s=>s.level===tier&&s.info.startsWith('Действие')),1)
      }
      if(l>=20)group(src,'signature','Фирменные заклинания',available().filter(s=>s.level===3),2,true)
      preparation.otherPicks=new Set(src.groups.filter(g=>g!==preparation).flatMap(g=>g.selected))
      const school={Воплотитель:'Воплощение',Иллюзионист:'Иллюзия',Некромант:'Некромантия',Оградитель:'Ограждение',
        Очарователь:'Очарование',Преобразователь:'Преобразование',Призыватель:'Призыв',Прорицатель:'Прорицание'}[sub?.name]
      // Two school spells at level 3, then one per new slot level. Already prepared spells count.
      const extra=school?slots.length:0
      const other=available(),preparedSpells=ready()
      const needed=Math.max(0,extra-preparedSpells.filter(s=>s.school===school).length)
      // Enabling an optional catalogue must not replace the wizard's automatic school entries.
      const priority=other.filter(s=>s.school===school).sort((a,b)=>Number(!!a.wow)-Number(!!b.wow)||a.level-b.level).slice(0,needed)
      // Old saves only contain the unprepared part of the book. Prepared spells
      // and the Necromancer's ritual always belong to it, independently of picks.
      const familiar=sub?.name==='Некромант'?byName('Find Familiar'):null
      const fixedPages=src.fixed.map(g=>g.spell).filter(s=>s.level&&pool.includes(s))
      const copied=fixedPages.filter(s=>h.picks.prepared?.includes(s.id))
      const required=[...preparedSpells,...copied,...(familiar?[familiar]:[])]
      const target=6+(l-1)*2+extra+Number(!!familiar)
      // Automatic preparation does not erase spells already copied into the book.
      const pages=preparation.pool.concat(fixedPages)
      const tome=group(src,'book','Книга заклинаний',pages,pages.length,false,[...required,...priority],target)
      tome.selected=[...new Set([...required,...tome.selected])]
      const known=new Set(tome.selected)
      const suggestions=[...new Set([...priority,...other])].filter(s=>!known.has(s)).slice(0,Math.max(0,target-known.size))
      tome.book={prepared:new Set([...preparedSpells,...fixedPages.filter(s=>known.has(s))]),familiar,suggestions}
      for(const g of src.groups)if(g!==tome&&g.key!=='cantrip'){
        g.inBook=known
        g.pool=g.pool.filter(s=>known.has(s))
      }
      if(school)src.school={name:school,count:extra,missing:Math.max(0,extra-tome.selected.filter(s=>s.school===school).length)}
    }
    if(id==='warlock') for(let tier=6;tier<=9;tier++) if(l>=tier*2-1) group(src,'arcanum'+tier,'Таинственный арканум · '+tier+' ур.',pool.filter(s=>s.level===tier),1,true)
    if(special.choices.some(x=>x.value==='Договор гримуара')){
      group(src,'tome','Гримуар · заговоры',spells.filter(s=>!s.level),3)
      group(src,'ritual','Гримуар · ритуалы',spells.filter(s=>s.level===1&&s.info.includes('Ритуал')),2)
    }
  }
  // Feature casts are independent of normal preparation, including when
  // another source can prepare the very same spell with slots.
  function feature(label,key,stat,grants){
    const src=source(label,key,stat)
    src.jobId=id
    for(const [name,options] of grants)src.fixed.push({spell:byName(name),featureOnly:true,...options})
  }
  if(special.eye===thirdEyeModes[2])feature('Третий глаз','thirdEye',3,[['See Invisibility',{mode:'will'}]])
  if(sub?.name==='Баннерет')feature('Посланник рыцарства','envoy',5,[['Comprehend Languages',{ritualOnly:true}]])
  if(sub?.name==='Путь духовного хранителя'&&l>=10)feature('Совет духов','spiritAdvice',4,
    ['Augury','Clairvoyance'].map(name=>[name,{shared:'spiritAdvice',components:'В, С · без материальных компонентов'}]))
  if(sub?.name==='Теневое чародейство'&&l>=6)feature('Звери дурных знамений','shadowBeast',5,[
    ['Summon Beast',{shared:'points',cost:3,castTime:'Бонусное действие · 3 очка чародейства',components:'В, С · без материальных компонентов'}]
  ])
  if(sub?.name==='Алхимик'&&l>=9){
    const grants=[['Lesser Restoration',{free:Math.max(1,mods[3]),requires:'tools',components:'В, С · Инструменты алхимика'}]]
    if(l>=15)grants.push(['Tasha’s Bubbling Cauldron',{free:1,requires:'tools',components:'В, С · Инструменты алхимика'}])
    feature('Алхимик · инструменты алхимика','reagents',3,grants)
  }
  if(sub?.name==='Картограф'&&l>=15)feature('Верный путь','atlasPath',3,[
    ['Find the Path',{free:1,requires:'atlas',components:'Без компонентов · нужна карта атласа'}]
  ])
  if(sub?.name==='Реаниматор'&&l>=15)feature('Облегчённое воскрешение','reanimate',3,[
    ['Raise Dead',{free:1,requires:'artisan',components:'В, С · Ремесленные инструменты, которыми вы владеете'}]
  ])
  if(sub?.name==='Преобразователь'&&l>=14)feature('Восстановление жизни','restoreLife',3,[
    ['Raise Dead',{requires:'stone',castTime:'Действие Магия',components:'В, С · Камень преобразования'}]
  ])
  if(special.patron)gift(source('Ужасная преданность','trinity',3),byName(special.patron[1]))
  if(sub?.name==='Чародейный стрелок')group(source(sub.name,'archer',3),'archerCantrip','Заговор чародейного стрелка',['Druidcraft','Prestidigitation'].map(byName),1)
  if(style==='Воин-маг'||h.arcaneStyle){
    const src=source('Воин-маг','arcaneStyle',3,true)
    group(src,'arcaneStyle','Заговоры Волшебника',spells.filter(s=>!s.level&&s.classes.includes('Волшебник')),2)
  }
  if(sub?.name==='Воин тени')gift(source(sub.name,'shadow',4),byName('Minor Illusion'))
  if(sub?.name==='Воин cтихий')gift(source(sub.name,'elements',4),byName('Elementalism'))
  if(sub?.name==='Пси-воин'&&l>=18)gift(source(sub.name,'psi',3),byName('Telekinesis'),1)
  if(sub?.name==='Путь дикого сердца'){
    const src=source(sub.name+' · ритуалы','wild',4)
    gift(src,byName('Beast Sense'))
    gift(src,byName('Speak with Animals'))
    if(l>=10)gift(src,byName('Commune with Nature'))
  }
  if(id==='pugilist'&&sub?.name==='Десница ужаса'){
    const src=source('Чёрная магия','blackMagic',2)
    const pool=spells.filter(s=>s.classes.includes('Колдун'))
    group(src,'blackCantrips','Заговоры колдуна',pool.filter(s=>!s.level),2)
    group(src,'blackSpell','Заклинание колдуна',pool.filter(s=>s.level===1),1,true)
  }
  if(r.spells||r.id==='aasimar'){
    const src=source(r.name,'innate',5,r.id!=='aasimar')
    if(r.id==='aasimar') gift(src,byName('Light'))
    if(r.id==='tiefling') gift(src,byName('Thaumaturgy'))
    if(r.id==='gnome') gift(src,byName(h.line?'Prestidigitation':'Speak with Animals'),h.line?0:pb)
    r.spells?.[h.line].forEach((n,i)=>{
      if(r.id==='hexblood')return gift(src,byName(n),1)
      if(r.id==='khoravar'){
        const pool=spells.filter(s=>!s.level&&s.classes.some(c=>['Волшебник','Друид','Жрец'].includes(c)))
        group(src,'feyGift','Дар фей',pool,1)
        if(!h.picks.feyGift)src.groups[0].selected=[byName(n)]
        return
      }
      if((h.totalLevel||l)<i*2+1)return
      if(r.id==='elf'&&!h.line&&!i){
        const pool=spells.filter(s=>s.classes.includes('Волшебник')&&!s.level)
        group(src,'highElf','Заговор высшего эльфа',pool,1)
        if(!h.picks.highElf) src.groups[0].selected=[byName('Prestidigitation')]
      } else gift(src,byName(n),i?1:0)
    })
  }
  for(const name of new Set(traits)){
    if(name==='Колдовской могильщик'){
      const pool=spells.filter(s=>!s.level&&s.school==='Некромантия'&&s.classes.some(k=>k==='Волшебник'||k==='Жрец'))
      group(source(name,'undertaker',best,true),'undertakerTrick','Заговор Некромантии',pool,1)
    }else if(Object.hasOwn(originMagic,name)){
      const src=source(name,'origin'+parseInt(feats.find(f=>f.name===name).id),best,true)
      const friend=name==='Друг-фамильяр'
      gift(src,byName(originMagic[name]),friend?1:0)
      if(friend&&traits.includes('Воинственный фамильяр'))gift(source('Воинственный фамильяр','battleFamiliar',src.stat),byName('Battle Familiar'),1)
    }
  }
  const initiateLists=[...initiateClasses],initiateStats=new Map()
  for(const {name:feat,key:i,label} of initiates){
    const fixed=feat.match(/\((.+)\)/)?.[1]
    const list=fixed||chosen('list'+i,initiateLists,initiateLists.at(-1))
    const src=source(label+' · '+list,'init'+i,best,true)
    initiateStats.set(list,src.stat)
    if(!fixed) src.chooseList={key:'list'+i,value:list,options:[...initiateLists]}
    initiateLists.splice(initiateLists.indexOf(list),1)
    const pool=spells.filter(s=>s.classes.includes(list))
    group(src,'miCantrip'+i,'Заговоры',pool.filter(s=>!s.level),2)
    group(src,'miSpell'+i,'Заклинание 1-го уровня',pool.filter(s=>s.level===1),1,true)
  }
  for(const a of advances){
    const name=a.feat.name, key='featMagic'+a.level
    const stat=a.changes[0]?.value??a.feat.stats.find(i=>mental.includes(i))
    if(name==='Сведущий в магии'&&initiateStats.size&&!a.blocked.has(name)){
      const lists=[...initiateStats.keys()],list=chosen(key+'List',lists,lists[0])
      const src=source(name+' · '+list,key,initiateStats.get(list))
      if(lists.length>1)src.chooseList={key:key+'List',value:list,options:lists}
      for(const tier of [1,2])group(src,key+'Spell'+tier,'Заклинание '+tier+'-го уровня',spells.filter(s=>s.level===tier&&s.classes.includes(list)),1,true)
    }
    if(name===schoolMastery&&a.variant.value&&!a.blocked.has(name)){
      const school=a.variant.value
      const src=source(name+' · '+school,key,stat)
      const lists=jobs.flatMap(j=>classSpellLists(j.c,j.sub,j.levels))
      const pool=[...spells,...extraSpells].filter(s=>s.school===school&&s.level>=1&&s.level<=7)
      const formulas=pool.filter(s=>s.level===1&&s.classes.some(k=>s.wow?jobs.some(j=>azerothList(j.c)===k):lists.includes(k)))
      if(formulas.length)group(src,key+'Formula','Заученная формула · без ячейки и компонентов',formulas,1)
      else src.notice='В справочнике нет заклинаний 1-го уровня этой школы для ваших классов. Укажите формулу в заметках.'
      group(src,key+'Arcanum','Фирменный арканум · раз за долгий отдых без ячейки',pool,1,true)
    }
    if(name==='Затронутый феями'||name==='Затронутый тенью'){
      const src=source(name,key,stat),fey=name==='Затронутый феями'
      const schools=fey?['Прорицание','Очарование']:['Иллюзия','Некромантия']
      gift(src,byName(fey?'Misty Step':'Invisibility'),1)
      group(src,key,'Заклинание 1-го уровня',spells.filter(s=>s.level===1&&schools.includes(s.school)),1,true)
    }
    if(name==='Телекинетик')gift(source(name,key,stat),byName('Mage Hand'))
    if(name==='Телепат')gift(source(name,key,stat),byName('Detect Thoughts'),1)
    if(name==='Ритуальный заклинатель')group(source(name,key,stat),key,'Ритуалы',spells.filter(s=>s.level===1&&s.info.includes('Ритуал')),pb)
  }
  if(!h.secondaryJob)grantFeatSpells({h,traits,advances,pb,source,group,gift,best,hasCaster:jobs.some(j=>casterType(j.c,j.sub))})
  return {slots,groups,sources}
}

// Additional uses per rest. Levels and display labels come from subclass features.
// The player still resolves triggers and effects on other creatures at the table.
const dailyByStat=new Map([
  [1,['Могильные стенания']],
  [3,['Гипнотизирующее присутствие','Разделённое очарование','Усиленное преобразование',
    'Безопасный перенос','Песнь клинка','Кровожадность']],
  [4,['Шаг в лунный свет','Боевой священник','Ограждающая вспышка','Корона света','Страж на пороге смерти','Всепожирающая чума',
    'Целостность тела','Шквал исцеления и повреждения','Выстужающее возмездие']],
  [5,['Удача темнейшего','Аватар ужаса','Блестящая оборона','Стихийное возмездие']]
].flatMap(([stat,names])=>names.map(name=>[name,stat])))
const oncePerShortRest=new Set(['Несокрушимое величие','Групповое оздоровление','Собственная иллюзорность','Слияние с Тьмой',
  'Рассеивающее восстановление','Провидящий боец','Некротическая оболочка'])
const oncePerLongRest=new Set([
  'Устрашающее присутствие','Фанатичное присутствие','Ярость богов','Чарующая магия','Ореол величия',
  'Благословение лунного света','Познай своего врага','Оплот силы','Повелитель смерти','Волшебный щит',
  'Инстинктивное очарование','Божественное предзнание','Чарующая защита','Бросок через преисподнюю',
  'Опаляющее возмездие','Восстановление предтечи','Подобие жизни','Рука абсолютного милосердия',
  'Святой нимб','Живая легенда','Ангел отмщения','Бессмертный страж','Древний чемпион','Благородный гений',
  'Святое искупление','Психическая завеса','Раздирание разума','Вор заклинаний','Призрачная походка',
  'Укрепляющий дух','Морозный призрак','Искажающий взрыв','Транс упорядоченности','Заводная кавалькада',
  'Укрощённый всплеск дикой магии','Корона чаропламени','Форма абсолютной тени'
])
// Apply only to counters granted by the corresponding subclass, never to a custom
// counter of the same name. A class resource must belong to this particular job.
const powerRefills=new Map([
  [{action:'rage'},['Устрашающее присутствие','Фанатичное присутствие']],
  [{action:'inspire'},['Чарующая магия']],
  [{action:'superiority'},['Познай своего врага']],
  [{action:'channel'},['Рассеивающее восстановление']],
  [{action:'trinkets'},['Призрачная походка']],
  [{action:'psi'},['Оплот силы','Психическая завеса']],
  [{action:'psi',cost:3},['Раздирание разума']],
  [{action:'points',cost:5},['Искажающий взрыв','Транс упорядоченности','Корона чаропламени']],
  [{action:'points',cost:6},['Форма абсолютной тени']],
  [{action:'points',cost:7},['Заводная кавалькада']],
  [{min:2},['Собственная иллюзорность','Шаг в лунный свет']],
  [{min:3},['Ореол величия']],
  [{min:4},['Морозный призрак']],
  [{min:6},['Божественное предзнание']],
  [{exact:5},['Святой нимб','Живая легенда','Ангел отмщения','Древний чемпион','Благородный гений','Святое искупление']],
  [{pact:true},['Чарующая защита','Провидящий боец','Бросок через преисподнюю']]
].flatMap(([rule,names])=>names.map(name=>[name,rule])))
function counters(h,d){
  const {c,r,traits,pb,mods,magic,level:l}=d, list=[]
  const add=(name,max,reset='long',key)=>{
    if(!(max>0))return
    const resource={name,max,reset,key,left:max-clamp(h.spent[key],0,max)}
    list.push(resource)
    return resource
  }
  const diceBySize=new Map()
  for(const j of d.jobs)diceBySize.set(j.c.die,(diceBySize.get(j.c.die)||0)+j.levels)
  for(const [die,n] of diceBySize)add('Кости хитов · к'+die,n,'long',die===c.die?'hitDice':'hitDice'+die).hitDie=die
  const power=d.armorer?.power
  if(power)add(power.name,Math.max(1,mods[3]),'long',power.key)
  function jobResources(c,l,row,sub,prefix){
    // Keep the original single-class keys, independent of the other hit dice and resources.
    let index=1
    const grant=(name,max,reset,key='r'+index,action)=>{
      if(!(max>0))return
      const pool=add(prefix?c.name+' · '+name:name,max,reset,prefix+key)
      Object.assign(pool,{job:c.id,action})
      index++
      return pool
    }
    const ability=(n)=>Math.max(1,mods[n])
    switch(c.id){
      case 'pugilist':
        if(l>=2){
          grant('Очки удали',+row['Очки удали'],'short','moxie')
          grant('Окровавлен но не сломлен',1,'short','bloodied')
        }
        if(sub?.name==='Святой улиц')grant('Возложение рук',3*l,'long','streetHeal')
        if(l>=4)grant('Глубокий резерв',1,'long','reserve')
        if(l>=7)grant('Побит но не выбит',1,'long','bruised')
        if(l>=10)grant('Встал-встряхнулся',1,'long','shakeOff')
        if(l>=13)grant('Глубочайший резерв',l===20?2:1,'long','deepReserve')
        if(l>=15)grant('Напористый',1,'long','pushOn')
        if(l>=18)grant('Боевой дух',1,'long','spirit')
        break
      case 'barbarian':
        grant('Ярость',+row['Ярость'],'one',undefined,'rage')
        if(l>=15)grant('Непрерывная ярость',1,'long','persistentRage','persistentRage')
        if(sub?.name==='Путь духовного хранителя'&&l>=10)grant('Совет духов',1,'short','spiritAdvice','spiritAdvice')
        if(c.shaman&&l>=3)grant('Тотем первобытного знания',1,'long','totemKnowledge','totemKnowledge')
        break
      case 'bard':grant('Бардовское вдохновение',ability(5),l>=5?'short':'long',undefined,'inspire');break
      case 'fighter':
        grant('Второе дыхание',+row['Второе дыхание'],'one',undefined,'wind')
        if(sub?.name==='Мастер боя') grant('Кости превосходства',l>=15?6:l>=7?5:4,'short','superiority','superiority')
        if(sub?.name==='Чародейный стрелок'){
          const die=l>=18?12:l>=15?10:l>=10?8:6
          grant('Чародейный выстрел · к'+die+' · Сл '+(8+pb+mods[3]),ability(3),'short','arcaneShot','arcaneShot')
          if(l>=7)grant('Магические боеприпасы',1,'short','magicAmmo','magicAmmo')
        }
        if(l>=2)grant('Всплеск действий',l>=17?2:1,'short','surge')
        if(l>=9)grant('Неукротимый',l>=17?3:l>=13?2:1,'long','indomitable')
        break
      case 'wizard':
        grant('Магическое восстановление',1,'long',undefined,'slotRecovery')
        if(sub?.name==='Прорицатель'&&l>=10)grant('Третий глаз',1,'short','thirdEye','thirdEye')
        if(sub?.name==='Призыватель'&&l>=14)grant('Разделённый вызов',1,'long','splitSummon','split')
        break
      case 'monk':
        if(l>=2){
          const focus=grant('Очки сосредоточенности',l,'short',undefined,'focus')
          grant('Феноменальный метаболизм',1,'long',undefined,'metabolism')
          if(sub?.name==='Мистический воин'&&l>=6)focus.refill={min:1,perLevel:true}
        }
        break
      case 'sorcerer':
        grant('Врождённое чародейство',2,'long',undefined,'innate')
        if(l>=2)grant('Очки чародейства',l,'long',undefined,'points')
        if(l>=5)grant('Чародейское восстановление',1,'long','sorceryRecovery')
        if(l>=14&&isDraconic(sub))grant('Крылья дракона',1,'long','dragonWings','dragonWings')
        break
      case 'paladin':
        if(c.deathKnight){
          grant('Лик смерти · к8',Math.max(1,1+mods[5]),'long','deathCoil')
          const runes=l>=15&&grant('Власть над рунами',1,'long','runeMastery')
          if(l>=20){
            if(h.effects.horsemen)runes.refill={exact:4}
            else runes.hint='Восстановление за ячейку 4-го уровня доступно во время действия «Всадника Апокалипсиса».'
            grant('Всадник Апокалипсиса',1,'long','horsemen','horsemen').refill={exact:5}
          }
        }else grant('Возложение рук',l*5)
        break
      case 'artificer':
        grant('Магия вещей',ability(3),'long','tinkersMagic')
        if(l>=7)grant('Проблеск гениальности',ability(3),l>=20&&(d.magicGear.count||d.magicGear.freeStone)?'short':l>=14?'one':'long','genius')
        if(sub?.name==='Артиллерист')grant('Мистическая пушка · без ячейки',1,'long','cannon')
        if(sub?.name==='Боевой кузнец'&&l>=9)grant('Магическая встряска',ability(3),'long','jolt')
        if(sub?.name==='Реаниматор'){
          grant('Оживляющий разряд',mods[3],'long','revivingShock')
          grant('Реанимированный спутник · без ячейки',1,'long','reanimated')
        }
        if(l>=11){
          const stored=d.replicas.storage
          const name=stored.spell?stored.name+' · '+stored.spell.name:'Хранящий заклинания предмет'
          grant(name,2*ability(3),stored.spell?'manual':'long','storing','storing')
        }
        break
      case 'ranger':
        if(l>=10)grant('Неутомимость',ability(4))
        if(l>=14)grant('Завеса природы',ability(4))
        break
      case 'warlock':if(l>=2)grant('Магическая искусность',1,'long',undefined,'cunning');break
      case 'rogue':if(l===20)grant('Улыбка фортуны',1,'short');break
    }
    for(const g of d.classGear)if(g.pool?.job===c.id)list.push(g.pool)
    grant('Дикий облик',+row['Дикий облик'],'one',undefined,'shape')
    grant('Проведение божественности',+row['Проведение божественности'],'one',undefined,'channel')
    if(sub?.name==='Круг земли'&&l>=6){
      grant('Естественное восстановление · заклинание круга',1,'long','landSpell','landSpell')
      grant('Естественное восстановление · ячейки',1,'long','landRecovery','slotRecovery')
    }
    if(['Пси-воин','Клинок душ'].includes(sub?.name)){
      const die=l>=17?12:l>=11?10:l>=5?8:6
      grant('Кости пси-энергии · к'+die,4+2*Math.floor((l-1)/4),'one','psi','psi').die=die
      if(c.id==='fighter'){
        grant('Телекинетическое передвижение',1,'short','psiMove','psiMove').refill={action:'psi'}
        if(l>=7)grant('Усиленный пси прыжок',1,'short','psiLeap','psiLeap').refill={action:'psi'}
      }else grant('Психический шёпот · без траты кости',1,'long','psiWhispers','psiWhispers')
    }
    if(sub?.name==='Домен упокоения'&&l>=17)grant('Хранитель душ',1,'short','soulKeeper','soulKeeper').refill={min:6}
    if(sub?.name==='Страж пустошей'&&l>=15)grant('Неугасающая ярость',1,'long','undyingRage','undyingRage').refill={min:4}
    if(sub?.name==='Сумрачный охотник')grant('Ужасающий удар',ability(4),'long','dread')
    if(sub?.name==='Небожитель')grant('Лечащий свет · к6',l+1,'long','celestial')
    if(sub?.name==='Круг звёзд'&&l>=6)grant('Космическое знамение',ability(4),'long','omen')
    if(sub?.name==='Заводное чародейство')grant('Восстановление баланса',ability(5),'long','balance')
    grantClassActions(h,c,l,sub,mods,grant)
    for(const [level,name,id] of sub?.features||[]){
      if(level>l)continue
      const short=oncePerShortRest.has(name)||name==='Боевой священник'||name==='Ограждающая вспышка'&&l>=6
      const uses=dailyByStat.has(name)?ability(dailyByStat.get(name)):name==='Магическая осведомлённость'?pb:
        oncePerShortRest.has(name)||oncePerLongRest.has(name)?1:0
      if(!uses)continue
      const key=id.replace(/[^a-zA-Z0-9_-]/g,'_')
      const reset=name==='Кровожадность'&&l>=17?'one':short?'short':'long'
      const pool=grant(name,uses,reset,key)
      pool.article=classFeatureKey(c,id)
      const rule=powerRefills.get(name)
      if(rule)pool.refill=rule
      if(name==='Безопасный перенос'&&l>=6)pool.refill={min:3}
      if(name==='Раздирание разума')pool.hint='Коварная атака Психическим клинком · Мудрость Сл '+(8+pb+mods[1])
      if(name==='Оплот силы')pool.hint='Бонусное действие · до '+ability(3)+' целей в 30 фт. · укрытие наполовину на 1 минуту'
    }
  }
  d.jobs.forEach((j,i)=>jobResources(j.c,j.levels,j.row,j.sub,i?j.id+'_':''))
  featResources(d,add)
  if(d.pet?.benefit){
    const power=add('Питомец · '+d.pet.benefit.spell,1,'long','petSpell')
    power.job='ranger'
  }
  if(traits.includes('Ритуальный заклинатель'))add('Быстрый ритуал',1,'long','quickRitual')
  if(traits.includes('Везучий')) add('Очки удачи',pb,'long','luck')
  if(traits.includes('Сопротивление заклинаниям'))add('Сопротивление магии · +1к6 к проваленному спасброску',pb,'long','spellResist')
  const racial={lupin:'Вой',reborn:'Знание прошлой жизни',boggart:'Мелкая ярость',dragonborn:'Оружие дыхания',goliath:'Наследие великанов',dwarf:'Знание камня',shifter:'Переворот',orc:'Прилив адреналина'}
  if(racial[r.id]) add(racial[r.id],pb,r.id==='orc'?'short':'long','race'+r.id)
  if(r.id==='aasimar'){add('Исцеляющие руки',1,'long','heal');if(l>=3)add('Небесное откровение',1,'long','reveal')}
  if(r.id==='goliath'&&l>=5)add('Большая форма',1,'long','large')
  if(r.id==='dragonborn'&&l>=5)add('Драконий полёт',1,'long','fly')
  if(r.id==='orc'||r.name==='Полуорк') add('Непоколебимая стойкость',1,'long','endure')
  const pactOnly=c.id==='warlock'&&d.jobs.length===1
  magic.slots.forEach((n,i)=>add('Ячейки · '+(i+1)+' ур.',n,pactOnly?'short':'long','slot'+i))
  magic.pact?.forEach((n,i)=>add('Магия договора · '+(i+1)+' ур.',n,'short','pact'+i))
  magic.slotPools=list.filter(r=>/^(slot|pact)\d$/.test(r.key)).map(r=>({
    ...r,level:Number(r.key.at(-1))+1,pact:pactOnly||r.key.startsWith('pact')
  }))
  const rod=d.magicGear.rod
  if(rod){
    const slot=magic.slotPools.find(p=>p.pact)
    const uses=add('Жезл хранителя договора · возврат ячейки',1,'long','pactRod')
    const reason=!uses.left?'Использовано до долгого отдыха':
      !slot||slot.left===slot.max?'Нет потраченных ячеек Магии договора':
      d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d)?'Герой недееспособен':''
    magic.rodRecovery={key:rod.entry.key,slot,uses,reason}
  }
  const freeKeys=new Set()
  for(const src of magic.sources){
    for(const g of src.fixed) if(g.free){
      const key=g.freeKey||'free'+parseInt(g.spell.id)
      g.freeKey=freeKeys.has(key)?key+'_'+src.key:key
      const pool=add(g.mode?g.spell.name+' · '+src.label:g.spell.name,g.free,g.mode==='short'?'short':'long',g.freeKey)
      if(src.label==='Пси-воин'&&g.spell.en==='Telekinesis'){
        Object.assign(pool,{job:'fighter',action:'telekinesis',refill:{action:'psi'},cast:src.key+'||'+g.spell.id})
      }
      freeKeys.add(key)
    }
    for(const g of src.groups) if(g.free) for(const spell of g.selected){
      add(g.key==='genieWish'?'Магия желания':spell.name,1,g.key==='signature'||g.mode==='short'?'short':'long',freeUseKey(g,spell))
    }
  }
  h.resources.forEach((res,i)=>add(res.name,res.max,res.manual?'manual':res.short?'short':'long','custom'+i))
  return list
}

const slotCosts=[2,3,5,6,7],slotLevels=[2,3,5,7,9]
export function sorceryOptions(d){
  const points=d.resources.find(r=>r.action==='points')
  if(!points)return
  const convert=d.magic.slotPools.map(pool=>({pool,gain:Math.min(pool.level,points.max-points.left)}))
  const create=slotCosts.map((cost,i)=>({cost,level:i+1,min:slotLevels[i]}))
  return {points,convert,create}
}
export function spend(h,r,n=1){
  const left=clamp(r.left-n,0,r.max)
  if(r.action==='thirdEye'&&left)delete h.choices.thirdEye
  if(r.key==='soulTrinkets')h.trinkets=left
  else h.spent[r.key]=r.max-left
}
// Spending a die is separate from ending the rest. A player can roll the next
// die after seeing the previous result, including across multiclass pools.
export function hitDieOption(h,d,r,quick=false){
  if(d.classic||!r?.hitDie||!r.left||h.damage<=0||h.damage>=d.hp||isDead(h,d))return
  if(quick&&(!d.traits.includes('Стойкий')||d.conditions.has('incapacitated')))return
  return healingDie(d,r,quick)
}
export function healingDie(d,r,quick=false){
  return {count:1,sides:r.hitDie,bonus:quick?0:d.mods[2],double:!!d.magicGear.woundClosure,
    minimum:d.traits.includes('Жажда крови')?3:1,
    maximum:!!(d.effects.vitality||d.effects.hope||d.traits.includes('Дар изобильного здоровья'))}
}
export function spendHitDie(h,key,quick=false,roll=dice){
  const d=calculate(h)
  const r=d.resources.find(r=>r.key===key)
  const option=hitDieOption(h,d,r,quick)
  if(!option)return
  const result=healHitDie(h,d,option,roll)
  if(result)spend(h,r)
  return result
}
function healHitDie(h,d,option,roll){
  const {sides,bonus,double,maximum}=option
  const die=maximum?sides:roll(sides)
  if(!Number.isInteger(die)||die<1||die>sides)return
  const healed=Math.min(h.damage,Math.max(0,Math.max(die,option.minimum)+bonus)*(double?2:1))
  if(healed)changeHitPoints(h,d,healed)
  return {die,healed,bonus,double,maximum}
}
// A feat can consume both its own use and a Hit Die. Resolve both together
// after dice entry so that cancelling or a stale dialog cannot spend either.
const inspiringFeats=[385,421,515]
export function featOptions(h,d,r){
  if(d.classic||!r?.featId||!r.left||r.featId===452||isDead(h,d))return []
  if(r.key==='feat379')return h.damage===d.hp&&!h.deathFails&&!h.deathSuccesses?[{label:'Остаться на ногах'}]:[]
  if(h.damage>=d.hp||d.conditions.has('incapacitated'))return []
  if(inspiringFeats.includes(r.featId)&&h.inspiration)return []
  if(['feat424','feat428b','feat379b','feat409'].includes(r.key)&&!h.damage)return []
  if(r.key==='feat424'||r.key==='feat428b')return d.resources.filter(p=>p.hitDie&&p.left).map(p=>({
    label:'Потратить к'+p.hitDie,hit:p,roll:healingDie(d,p,r.key==='feat428b')
  }))
  if(r.key==='feat379b')return Array.from({length:r.left},(_,i)=>({
    label:(i+1)+'к10',cost:i+1,roll:{...r.dice,count:i+1,maximum:!!(d.effects.vitality||d.effects.hope)}
  }))
  return [{label:r.dice?'Бросить '+r.dice.count+'к'+r.dice.sides:'Применить',roll:r.dice}]
}
export function prepareFeatPower(h,key,pick=0){
  const choice=()=>{
    const d=calculate(h),r=d.resources.find(r=>r.key===key)
    if(!Number.isInteger(pick)||pick<0)return
    const option=featOptions(h,d,r)[pick]
    if(option)return {d,r,option}
  }
  const initial=choice()
  if(!initial)return
  const {r,option}=initial,group=option.roll
  let used=false
  return {label:r.name,dice:group&&!group.maximum?[group]:[],apply(next=dice){
    if(used)return
    const current=choice()
    if(!current||current.option.hit?.key!==option.hit?.key||current.r.left!==r.left||
      current.option.roll?.maximum!==group?.maximum||current.option.roll?.sides!==group?.sides)return
    const {d}=current
    let message=r.name
    const faces=group?Array.from({length:group.count},()=>group.maximum?group.sides:next(group.sides)):[]
    if(faces.some(v=>!Number.isInteger(v)||v<1||v>group.sides))return
    const damage=h.damage
    if(option.hit){
      const result=healHitDie(h,d,current.option.roll,()=>faces[0])
      if(!result)return
      spend(h,current.option.hit)
      message+=' · к'+group.sides+' · '+result.die
    }else{
      const total=faces.reduce((sum,n)=>sum+n,current.option.roll?.bonus||0)
      if(faces.length)message+=' · '+faces.join(' + ')+(group.bonus?' '+sign(current.option.roll.bonus):'')+' = '+total
      if(key==='feat379')changeHitPoints(h,d,1+Math.floor(d.hp/2))
      if(key==='feat379b'||key==='feat409')changeHitPoints(h,d,key==='feat409'?50:total)
      if(inspiringFeats.includes(r.featId)){h.inspiration=true;message+=' · Героическое вдохновение'}
    }
    if(damage!==h.damage)message+=' · восстановлено хитов '+(damage-h.damage)
    spend(h,current.r,option.cost||1)
    used=true
    return message
  }}
}
export function convertSorcery(h,key){
  const d=calculate(h),options=sorceryOptions(d)
  if(!options||d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d))return false
  const {points,convert,create}=options
  const from=convert.find(x=>x.pool.key===key)
  if(from){
    if(!from.pool.left||!from.gain)return false
    spend(h,from.pool)
    spend(h,points,-from.gain)
  }else{
    const to=create.find(x=>key==='create'+x.level)
    if(!to||to.min>d.counts.sorcerer||points.left<to.cost||(d.magic.slots[to.level-1]||0)>=999)return false
    spend(h,points,to.cost)
    const i=to.level-1
    while(h.createdSlots.length<=i)h.createdSlots.push(0)
    h.createdSlots[i]++
  }
  return true
}
export function restoreInitiativeFragment(h,d){
  if(!(d.counts.ranger>=15)||!d.jobs.some(j=>j.c.demonHunter))return false
  const pool=d.resources.find(r=>r.key==='soulFragments')
  if(pool?.left!==0)return false
  spend(h,pool,-1)
  return true
}
export function restoreInitiativeTrinket(h,d){
  if(d.counts.rogue<17||h.trinkets!==0||!d.resources.some(r=>r.key==='soulTrinkets'))return false
  h.trinkets=1
  return true
}
export function soulStrike(d){
  return {count:d.counts.ranger>=15?2:1,sides:12,bonus:d.mods[4],dc:d.magic.sources.find(s=>s.jobId==='ranger').dc}
}
export function refillOptions(d,target){
  const rule=target?.refill
  if(!rule||target.left>=target.max)return []
  const sources=rule.action?
    d.resources.filter(r=>r.job===target.job&&r.action===rule.action):
    d.magic.slotPools.filter(r=>rule.pact?r.pact:rule.exact?r.level===rule.exact:r.level>=rule.min)
  return sources.map(source=>({
    key:'refill:'+target.key+':'+source.key,source,cost:rule.cost||1,
    gain:rule.perLevel?Math.min(source.level,target.max-target.left):1
  }))
}
const mysticCosts=[2,3,5,6],mysticLevels=[6,7,13,19]
function mysticSlots(d,focus){
  if(!focus?.refill?.perLevel)return []
  return d.magic.slotPools.filter(p=>p.left<p.max&&d.counts.monk>=mysticLevels[p.level-1]&&focus.left>=mysticCosts[p.level-1])
}

// Keep optional initiative choices local to the roll result. Passive recovery
// doesn't consume the once-per-rest powers offered alongside it.
export function initiativeRecovery(h,d){
  const notes=[]
  for(const r of d.resources)if((r.featId===376||r.featId===535)&&!r.left){
    spend(h,r,-1)
    notes.push(r.name+' · +1')
  }
  for(const [job,level,action,min,name] of [
    ['bard',18,'inspire',2,'Превосходное вдохновение'],
    ['monk',15,'focus',4,'Полная сосредоточенность']
  ]){
    if(!(d.counts[job]>=level))continue
    const r=d.resources.find(r=>r.action===action)
    if(r&&r.left<Math.min(min,r.max)){
      const gain=Math.min(min,r.max)-r.left
      spend(h,r,-gain)
      notes.push(name+' · '+r.name+' +'+gain)
    }
  }
  return notes
}
export function initiativePowers(h,d){
  if(d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d))return []
  const byAction=action=>d.resources.find(r=>r.action===action)
  const options=[]
  const shot=byAction('arcaneShot'),rage=byAction('rage'),persistent=byAction('persistentRage')
  if(shot&&d.counts.fighter>=10&&shot.left<shot.max)
    options.push({key:'shot',label:'Заготовленный выстрел · +1 выстрел',target:shot,gain:1})
  if(persistent?.left&&rage.left<rage.max)
    options.push({key:'rage',label:'Непрерывная ярость · вернуть все применения',target:rage,gain:rage.max-rage.left,cost:persistent})
  const focus=byAction('focus'),metabolism=byAction('metabolism'),slots=mysticSlots(d,focus)
  if(metabolism?.left&&(focus.left<focus.max||h.damage||slots.length)){
    const sides=Number(d.jobs.find(j=>j.id==='monk').row['Боевые искусства'].split('к')[1])
    const power={key:'metabolism',label:'Феноменальный метаболизм · все очки и лечение',target:focus,gain:focus.max-focus.left,cost:metabolism,
      dice:d.effects.hope?null:{count:1,sides,bonus:d.counts.monk},sides}
    if(focus.left<focus.max||h.damage)options.push(power)
    for(const slot of slots)options.push({...power,key:'metabolism:'+slot.key,slot,
      label:'Метаболизм и '+(slot.pact?'ячейка договора':'ячейка')+' '+slot.level+' ур. · за '+mysticCosts[slot.level-1]+' очк.'})
  }
  const inspire=byAction('inspire'),bard=d.jobs.find(j=>j.id==='bard')
  if(inspire?.left&&bard.levels>=6&&bard.sub?.name==='Коллегия танца'){
    const sides=Number(bard.row['Кость вдохновения'].slice(1))
    options.push({key:'dance',label:'Совместный танец · за 1 вдохновение',cost:inspire,dice:{count:1,sides,bonus:0}})
  }
  return options
}
export function useInitiativePower(h,key,roll=dice){
  const d=calculate(h),option=initiativePowers(h,d).find(o=>o.key===key)
  if(!option)return null
  const {cost,target,gain,label}=option
  if(cost)spend(h,cost)
  if(gain)spend(h,target,-gain)
  if(cost?.action==='metabolism'){
    const die=d.effects.hope?option.sides:roll(option.sides)
    const heal=Math.min(h.damage,die+d.counts.monk)
    changeHitPoints(h,d,heal)
    if(option.slot)spend(h,option.slot,-1)
    return {message:'Феноменальный метаболизм · все очки · '+die+' + '+d.counts.monk+' · хиты +'+heal+
      (option.slot?' · '+option.slot.name+' +1':'')}
  }
  if(key==='dance'){
    const bonus=roll(option.dice.sides)
    return {bonus,message:'Совместный танец · Инициатива +'+bonus+' вам и союзникам в 30 фт., которые вас видят или слышат'}
  }
  return {message:label+' · '+(target.left+gain)+'/'+target.max}
}

export function psiPowers(d){
  const powers=[]
  for(const pool of d.resources.filter(r=>r.action==='psi')){
    const add=(id,label,hint,extra={})=>powers.push({key:'psi:'+id,label,hint,pool,count:1,sides:pool.die,bonus:0,...extra})
    if(pool.job==='fighter'){
      const bonus=d.mods[3]
      add('shield','Защитное поле','Реакция · снизить урон в 30 фт.',{bonus})
      add('strike','Псионический удар','Раз в свой ход после урона атакой в 30 фт.',{bonus})
      if(d.counts.fighter>=10&&['charmed','frightened'].some(k=>d.conditions.has(k)))
        add('mind','Защищённый разум','В начале хода снять Очарование и Испуг',{count:0})
    }else{
      add('knack','Усиленная псионикой сноровка','Провал проверки навыка или инструмента с владением',{conditional:true})
      if(d.counts.rogue>=9){
        add('homing','Самонаводящиеся удары','Промах Психическим клинком',{conditional:true})
        add('teleport','Психическая телепортация','Бонусное действие · 10 × бросок в футах')
      }
      const free=d.resources.find(r=>r.action==='psiWhispers')
      add('whispers','Психический шёпот','Действие Магия · до '+d.pb+' существ в пределах видимости',{free})
    }
  }
  return powers
}
function usePsiPower(h,d,key,roll){
  const power=psiPowers(d).find(p=>p.key===key)
  if(!power)return null
  const {pool,label,free,conditional,bonus}=power
  const cost=free?.left?free:pool
  if(!cost.left)return null
  const die=power.count?roll(pool.die):0
  if(!conditional)spend(h,cost)
  switch(key){
    case 'psi:mind':
      setCondition(h,'charmed',false)
      setCondition(h,'frightened',false)
      return label+' · Очарование и Испуг сняты'
    case 'psi:shield':return label+' · '+die+' '+sign(bonus)+' · уменьшите урон на '+Math.max(1,die+bonus)
    case 'psi:strike':return label+' · '+die+' '+sign(bonus)+' = '+Math.max(0,die+bonus)+' Силового урона'+
      (d.counts.fighter>=7?' · Толчок при уроне · Сила Сл '+(8+d.pb+bonus)+' · при провале опрокинуть или переместить до 10 фт.':'')
    case 'psi:whispers':return label+' · до '+d.pb+' существ · 1 миля · '+die+' ч. · '+(free.left?'без траты кости':'потрачена 1 кость')
    case 'psi:teleport':return label+' · '+die+' × 10 = до '+(die*10)+' фт. в видимое свободное пространство'
    default:return label+' · +'+die+' · потратьте кость только при успехе'
  }
}
export function useClassPower(h,key,roll=dice){
  const d=calculate(h)
  if(d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d))return null
  if(key.startsWith('psi:'))return usePsiPower(h,d,key,roll)
  if(key.startsWith('portent:')){
    const face=usePortent(h,d,Number(key.slice(8)))
    return face?'Знамение · к20 '+face:null
  }
  if(key.startsWith('zealotHeal:')){
    const r=d.resources.find(r=>r.action==='zealotHeal'),n=Number(key.split(':')[1])
    if(!r||!h.damage||!Number.isInteger(n)||n<1||n>r.left)return null
    const faces=Array.from({length:n},()=>d.effects.hope||d.effects.vitality?12:roll(12))
    if(!faces.every(v=>Number.isInteger(v)&&v>0&&v<=12))return null
    const amount=Math.min(h.damage,faces.reduce((a,b)=>a+b,0))
    if(!changeHitPoints(h,d,amount))return null
    spend(h,r,n)
    return 'Воин богов · '+faces.join(' + ')+' · восстановлено хитов '+amount
  }
  if(key==='orbitMiss'||key==='orbitPact'){
    const r=d.resources.find(r=>r.action==='orbit'),pact=d.magic.slotPools.find(p=>p.pact)
    if(!r||r.left===r.max||key==='orbitPact'&&!pact?.left)return null
    const gain=key==='orbitMiss'?1:r.max-r.left
    if(key==='orbitPact')spend(h,pact)
    spend(h,r,-gain)
    return 'Орбита · кометы +'+gain
  }
  if(key.startsWith('refill:')){
    const target=d.resources.find(r=>r.key===key.split(':')[1])
    const option=refillOptions(d,target).find(o=>o.key===key)
    if(!option||option.source.left<option.cost)return null
    spend(h,option.source,option.cost)
    spend(h,target,-option.gain)
    return target.name+' +'+option.gain+' · '+option.source.name+' −'+option.cost
  }
  if(key.startsWith('armor'))return useArmorPower(h,d,key,spend)
  if(key.startsWith('classOption:')){
    const [,field,value]=key.split(':')
    const choice=d.jobs.flatMap(j=>j.special.choices).find(g=>g.key===field&&g.quick)
    if(!choice?.options.includes(value)||choice.quick==='rage'&&h.effects.rage)return null
    h.choices[field]=value
    return choice.label+' · '+value
  }
  if(key.startsWith('seaWrath:')&&d.jobs.some(j=>j.sub?.name==='Круг моря')){
    const target=key.slice('seaWrath:'.length)
    if(target==='end'){
      if(!h.effects.seaWrath&&!h.effects.oceanGift)return null
      delete h.effects.seaWrath
      delete h.effects.oceanGift
      return 'Гнев морей завершён'
    }
    if(target!=='self'&&(d.counts.druid<14||!['ally','both'].includes(target)))return null
    const uses=d.resources.find(r=>r.action==='shape'),cost=target==='both'?2:1
    if(!uses||uses.left<cost)return null
    spend(h,uses,cost)
    if(target==='ally')delete h.effects.seaWrath
    else h.effects.seaWrath=durations.seaWrath[1]
    if(target==='self')delete h.effects.oceanGift
    else h.effects.oceanGift=durations.oceanGift[1]
    return 'Гнев морей · 10 минут · '+(target==='both'?'вы и союзник':target==='ally'?'союзник':'вы')
  }
  if(key.startsWith('thirdEye:')){
    const uses=d.resources.find(r=>r.action==='thirdEye')
    const eye=key.slice('thirdEye:'.length)
    if(!uses?.left||!thirdEyeModes.includes(eye))return null
    h.choices.thirdEye=eye
    spend(h,uses)
    return 'Третий глаз · '+eye+' до начала отдыха'
  }
  if(key==='endHorsemen'&&h.effects.horsemen){
    delete h.effects.horsemen
    return 'Всадник Апокалипсиса · действие завершено'
  }
  if(key==='dismissWings'&&h.effects.dragonWings){
    delete h.effects.dragonWings
    return 'Крылья дракона развеяны'
  }
  if(key==='restoreWings'){
    const wings=d.resources.find(r=>r.action==='dragonWings')
    const points=sorceryOptions(d)?.points
    if(!wings||wings.left||!points||points.left<3)return null
    spend(h,points,3)
    spend(h,wings,-1)
    return 'Крылья дракона · применение восстановлено за 3 очка чародейства'
  }
  if(key==='restoreFragment'){
    const pool=d.resources.find(r=>r.key==='soulFragments')
    if(!pool||pool.left===pool.max)return null
    spend(h,pool,-1)
    return 'Гибель врага · реакцией восстановлен 1 фрагмент души'
  }
  if(key==='restoreAmmo'){
    const ammo=d.resources.find(r=>r.action==='magicAmmo')
    const wind=d.resources.find(r=>r.action==='wind')
    if(!wind?.left||ammo?.left!==0)return null
    spend(h,wind)
    spend(h,ammo,-1)
    return 'Магические боеприпасы восстановлены за одно применение Второго дыхания'
  }
  if(key==='restoreTotem'){
    const rage=d.resources.find(r=>r.action==='rage')
    const totem=d.resources.find(r=>r.action==='totemKnowledge')
    if(!rage?.left||!totem||totem.left)return null
    spend(h,rage)
    spend(h,totem,-1)
    return 'Тотем восстановлен · потрачено одно использование Ярости'
  }
  if(key==='petSpell'&&!d.pet?.nearby)return null
  if(key.startsWith('bard:')||key.startsWith('split:')){
    const [mode,pool]=key.split(':')
    const slot=d.magic.slotPools.find(p=>p.key===pool)
    const uses=d.resources.find(r=>r.action===(mode==='bard'?'inspire':'split'))
    if(!slot?.left||!uses||uses.left===uses.max)return null
    if(mode==='bard'?!(d.counts.bard>=5):slot.level<5)return null
    spend(h,slot)
    spend(h,uses,-1)
    return uses.name+' · восстановлено одно применение'
  }
  const r=d.resources.find(x=>x.key===key&&x.job)
  if(!r||['split','slotRecovery','landSpell','thirdEye','spiritAdvice','psiWhispers','telekinesis','metabolism','persistentRage','intervention','portent','grave','tides','overchannel','zealotHeal'].includes(r.action)||r.key.endsWith('sorceryRecovery'))return null
  const fallback=!r.left&&r.action==='innate'&&d.counts.sorcerer>=7&&sorceryOptions(d)?.points
  if(!r.left&&!(fallback?.left>=2))return null
  let result=r.name
  switch(r.action){
    case 'horsemen':
      if(h.effects.horsemen)return null
      h.effects.horsemen=durations.horsemen[1]
      result+=' · 10 минут · можно выбирать любой эффект Силы рун и Власти над рунами'
      break
    case 'psiMove':result+=' · действие Магия · переместите цель в пределах 30 фт. на расстояние до 30 фт.';break
    case 'psiLeap':result+=' · бонусное действие · скорость полёта '+(d.speed*2)+' фт. до конца хода';break
    case 'dragonWings':
      if(h.effects.dragonWings)return null
      h.effects.dragonWings=durations.dragonWings[1]
      result+=' · полёт 60 фт. на 1 час'
      break
    case 'soulFragments':{
      const {count,sides,bonus,dc}=soulStrike(d)
      const dice=Array.from({length:count},()=>roll(sides))
      const damage=Math.max(0,dice.reduce((sum,n)=>sum+n,bonus))
      result='Скалывание душ · Ловкость Сл '+dc+' · при провале '+dice.join(' + ')+' '+sign(bonus)+' = '+damage+' Психического урона'+
        (bonus>0?' · отметьте лечение вручную (+'+bonus+' к хитам)':'')
      break
    }
    case 'cunning':{
      const pact=d.magic.slotPools.find(p=>p.pact)
      if(!pact||pact.left===pact.max)return null
      const restored=Math.min(pact.max-pact.left,d.counts.warlock===20?pact.max:Math.ceil(pact.max/2))
      spend(h,pact,-restored)
      result+=' · восстановлено ячеек Магии договора '+restored
      if(celestialTemp(h,d))result+=' · Небесная стойкость · временные хиты '+h.temp
      break
    }
    case 'wind':{
      if(!h.damage)return null
      const die=d.effects.hope?10:roll(10),heal=Math.min(h.damage,die+d.counts.fighter)
      changeHitPoints(h,d,heal)
      result+=' · '+die+' + '+d.counts.fighter+' · восстановлено хитов '+heal
      break
    }
    case 'innate':
      if(h.effects.innate)return null
      h.effects.innate=10
      result+=' · 10 раундов'+(fallback?' · потрачено 2 очка':'')
      break
    case 'inspire':result+=' · союзник получает 1'+d.jobs.find(j=>j.id==='bard').row['Кость вдохновения'].toLowerCase()+' на 1 час';break
    case 'rage':
      if(h.effects.rage||d.heavy)return null
      h.effects.rage=100
      if(d.jobs.some(j=>j.sub?.name==='Путь берсерка'&&j.levels>=6)){
        setCondition(h,'charmed',false)
        setCondition(h,'frightened',false)
      }
      break
  }
  if(fallback)spend(h,fallback,2)
  else spend(h,r)
  return result
}

// Keep separate grants of the same spell independent (class, ancestry, feats).
export const freeUseKey=(g,s)=>g.key==='signature'?'signature'+(s.custom?s.id:parseInt(s.id)):g.freeKey||g.key
export function spellResource(d,src,g,s){
  if(g.shared)return d.resources.find(r=>r.job===(g.wildCompanion?'druid':src.jobId)&&r.action===g.shared)
  if(g.free)return d.resources.find(r=>r.key===freeUseKey(g,s))
}
export function castingRestriction(h,d,spell){
  if(d.effects.potionGas)return 'В газообразной форме нельзя творить заклинания.'
  if(!canCastInForm(d.wildShape,spell))return 'Это заклинание недоступно в Диком облике.'
  if(d.untrained)return 'Нужна тренированность с надетым доспехом.'
  if(d.effects.rage)return 'Во время ярости нельзя творить заклинания.'
  if(d.conditions.has('incapacitated')||h.damage>=d.hp||isDead(h,d))return 'Герой недееспособен.'
}
export function castingOptions(h,d,token){
  if(typeof token!=='string')return null
  const [source,key,id,extra]=token.split('|')
  if(!id||extra!==undefined)return null
  const src=d.magic.sources.find(s=>s.key===source)
  const divine=key==='intervention'&&src?.jobId==='cleric'&&d.resources.find(r=>r.action==='intervention')
  const group=divine?{selected:interventionSpells(h,d),featureOnly:true}:key?src?.groups.find(g=>g.key===key):src?.fixed.find(g=>g.spell.id===id)
  const spell=key?group?.selected.find(s=>s.id===id):group?.spell
  if(!spell||group.book?.prepared.has(spell))return null
  const options=[]
  const cast={spell,source:src.label,sourceKey:src.key,options,token,hasFreeUse:!!(group.free||group.shared),wildCompanion:group.wildCompanion}
  if(d.magicGear.componentRing?.component?.id===id)cast.ringMaterial=ringMaterial(spell)
  if(spell.en==='Summon Dragon'&&d.jobs.some(j=>isDraconic(j.sub)&&j.levels>=18))cast.dragonCompanion=true
  if(spell.en==='Summon Beast'&&d.jobs.some(j=>j.sub?.name==='Теневое чародейство'&&j.levels>=6)){
    cast.beastDuration=true
    cast.shadowBeast=group.shared==='points'
  }
  if(spell.school==='Некромантия'&&spell.level)cast.undead=undeadTargets(h,d)
  const fail=reason=>({...cast,reason})
  const reason=castingRestriction(h,d,spell)
  if(reason)return fail(reason)
  cast.aberrant=aberrantOptions(d,cast)
  if(divine){
    if(!divine.left)return fail(divine.hint||'Нужен долгий отдых.')
    options.push({method:divine.key,pool:divine,wish:spell.en==='Wish',label:'Действие Магия · без ячейки и материального компонента'})
    cast.source=divine.name
    return cast
  }
  if(group.requires==='tools'&&!d.carried.includes('инструменты алхимика'))return fail('Нужны Инструменты алхимика в качестве заклинательной фокусировки.')
  if(group.requires==='artisan'&&!d.prof.toolList.some(t=>tools.includes(t)&&d.carried.includes(itemName(t))))return fail('Нужны Ремесленные инструменты, которыми вы владеете.')
  if(group.requires==='atlas'&&!d.crafted.mapped)return fail('При себе нужно иметь карту из Атласа приключений.')
  if(group.requires==='stone'){
    if(!d.crafted.held.length)return fail('Камень преобразования должен быть при вас.')
    cast.stone=true
    options.push({method:'stone',label:'Без ячейки · камень рассыплется'})
    for(const pool of d.magic.slotPools)if(pool.left&&pool.level>=7){
      options.push({method:pool.key,pool,label:'Сохранить камень · ячейка '+pool.level+' ур.'})
    }
    return cast
  }
  const add=(method,label,pool)=>{
    if(!pool||pool.left)options.push({method,label,pool})
  }
  const use=(key,label)=>{
    const pool=d.resources.find(r=>r.key===key)
    if(pool)add(key,label,pool)
  }
  if(!spell.level){
    add('cantrip','Заговор · без ячейки')
    return cast
  }
  const ritual=isRitual(spell)&&!group.wildCompanion
  const limited=/^(warlock_)?arcanum[6-9]$/.test(key)||group.mode==='once'||group.fragmentOnly||group.featureOnly&&!group.ritualOnly||group.invocation&&!group.prepared
  const onlyRitual=group.book||group.ritualOnly||/^(barbarian_)?wild$/.test(source)
  if(d.magicGear.candle&&(d.counts.cleric||d.counts.druid)&&spell.level===1&&!limited&&!onlyRitual&&!cast.material)
    add('candle','Свеча мольбы · без ячейки')
  const mastery=/^(wizard_)?mastery[12]$/.test(key)||key.endsWith('Formula')
  const free=spellResource(d,src,group,spell)
  if(spell.id==='15864-metamorphosis'&&d.jobs.some(j=>j.c.demonHunter)){
    cast.material=d.resources.find(r=>r.key==='soulFragments')
    if(!cast.material?.left)return fail('Для «Метаморфозы» нужен 1 фрагмент души.')
  }
  const cost=group.cost||1
  if(free?.left>=cost){
    const name=group.shared?free.name:cast.dragonCompanion&&src.jobId==='sorcerer'?'Дракон-спутник':group.invocation||group.label||src.label
    const detail=group.phantom?' · Иллюзия, половина хитов':group.freeLevel?' · '+group.freeLevel+' ур.':''
    const label=group.shared==='points'?'Бонусное действие · 3 очка чародейства':
      group.shared==='soulFragments'?(group.fragmentOnly?'Без ячейки':'Бонусное действие')+' · '+(cost===2?'2 фрагмента душ':'1 фрагмент души'):'Без ячейки · '+name+detail
    options.push({method:free.key,label,pool:free,cost,level:group.freeLevel,phantom:group.phantom,freeUse:true,noFocus:['grant395','grant488'].includes(src.key)})
  }
  if(group.invocation&&!group.free)add('invocation',group.invocation+' · без ячейки')
  if(group.mode==='will')add('will','Без ячейки · '+src.label)
  if(mastery)add('mastery','Без ячейки · '+spell.level+' ур.')
  if(ritual&&!limited){
    add('ritual','Ритуал · +10 минут, без ячейки')
    if(!onlyRitual)use('quickRitual','Быстрый ритуал · без ячейки')
  }
  if(!onlyRitual&&!limited&&group.mode!=='will'){
    if(source==='dragonmark'){
      const special=d.resources.find(r=>r.key==='dragonmarkSlot')
      if(special?.left&&special.level>=spell.level)add(special.key,special.name,special)
    }
    options.push(...rodSlots(d,spell,mastery))
    for(const pool of d.magic.slotPools){
      if(pool.level<spell.level||mastery&&pool.level===spell.level)continue
      add(pool.key,(pool.pact?'Магия договора':'Ячейка')+' · '+pool.level+' ур.'+(cast.material?' + 1 фрагмент души':''),pool)
    }
  }
  if(!options.length&&group.fragmentOnly)return fail(cost===2?'Нужно 2 фрагмента душ.':'Нужен 1 фрагмент души.')
  if(!options.length&&group.shared==='points')return fail('Нужно 3 очка чародейства.')
  if(!options.length&&group.featureOnly)return fail('Нет оставшихся применений умения.')
  if(!options.length)return fail(onlyRitual?'Сначала подготовьте заклинание.':'Нет доступных ячеек или применений.')
  if(d.traits.includes('Дар восстановления заклинаний'))
    for(const option of options)if(option.pool?.level>=1&&option.pool.level<=4)option.recoverDie=true
  const mode=d.magicGear.staffMode
  const tides=src.jobId==='sorcerer'&&d.resources.find(r=>r.action==='tides'&&!r.left)
  const boost=src.jobId==='wizard'&&d.resources.find(r=>r.action==='overchannel')
  for(const option of options){
    if(!option.pool?.level)continue
    if(tides){
      option.tides=tides
      option.surge=d.counts.sorcerer>=14?2:1
    }
    if(boost&&option.pool.level<=5&&spellRolls(d,{...src,overchannel:true},spell,option.pool.level).rolls.some(r=>r.maximum)){
      const previous=h.spent[boost.key]||0
      option.overchannel={key:boost.key,count:previous?(previous+1)*option.pool.level:0}
      cast.overchannel=true
    }
  }
  if(mode)for(const option of options){
    const level=option.pool?.level||option.level||spell.level
    if(mode==='Анафема'?spell.school==='Некромантия'&&option.pool?.level<=5:level<9&&restoresHP(spell))
      cast.staff=option.staff=mode
  }
  return cast
}

export function castSpell(h,token,method,options={}){
  const d=calculate(h)
  const cast=castingOptions(h,d,token)
  const option=cast?.options.find(o=>o.method===method)
  if(!option||options.minuteDragon&&!cast.dragonCompanion||options.minuteBeast&&!cast.beastDuration)return null
  const {pool,label,cost=1}=option
  if(cast.stone){
    // The slot preserves the stone. The spell itself is cast at its base level.
    const result=changeCrafted(h,d,'master',{slot:pool?.key},dice,spend)
    if(!result)return null
    applyCast(h,cast.spell,cast.spell.level,options)
    return cast.spell.name+' · '+result
  }
  if(options.staff&&options.staff!==option.staff)return null
  if(options.applyOverchannel&&!option.overchannel)return null
  const backlash=options.applyOverchannel&&option.overchannel.count
  const faces=(input,count,sides)=>{
    if(!count)return []
    const values=input??Array.from({length:count},()=>dice(sides))
    return Array.isArray(values)&&values.length===count&&Array.from(values).every(v=>Number.isInteger(v)&&v>0&&v<=sides)?values:null
  }
  const surge=faces(options.surge,option.surge,100),wish=faces(options.wish,option.wish&&2,4),harm=faces(options.backlash,backlash,12)
  if(!surge||!wish||!harm)return null
  const dark=options.staff==='Анафема',light=options.staff==='Благодарение'
  if(dark&&(!Number.isInteger(options.staffDie)||options.staffDie<1||options.staffDie>6))return null
  const recovered=option.recoverDie?(options.recoverDie??dice(4)):0
  if(option.recoverDie&&(!Number.isInteger(recovered)||recovered<1||recovered>4))return null
  const eruption=options.markDice&&cast.aberrant&&applyAberrant(h,d,cast,options,spend)
  if(options.markDice&&!eruption)return null
  const saved=dark&&options.staffDie>pool.level||option.recoverDie&&recovered===pool.level
  const level=pool?.level||option.level||cast.spell.level
  const staff=dark?' · Анафема · к6 '+options.staffDie+(saved?' · ячейка сохранена':' · ячейка потрачена'):
    light?' · Благодарение · эффект '+(level+1)+' ур.':''
  const heal=!saved&&pool?.level&&cast.undead?.find(s=>s.index===options.heal)
  let healed=''
  if(heal){
    const amount=Math.min(heal.lost,d.counts.wizard+pool.level)
    changeSummonHP(h,d,heal.index,amount)
    healed=' · '+heal.name+' +'+amount+' хитов'
  }
  if(!saved&&pool?.rod){
    const rod=d.magicGear.items.find(m=>m.id===pool.rod)
    itemRecord(h,rod).energy.left-=cost
  }else if(!saved&&pool)spend(h,pool,cost)
  if(cast.material)spend(h,cast.material)
  let restored=recovered?' · Дар восстановления заклинаний · к4 '+recovered+(recovered===pool.level?' · ячейка сохранена':''):''
  if(pool?.level&&cast.spell.school==='Прорицание'){
    const r=d.resources.find(r=>r.featId===521)
    if(r&&!r.left){spend(h,r,-1);restored+=' · '+r.name+' восстановлено'}
  }
  if(pool?.level&&cast.spell.school==='Очарование'){
    const charm=d.resources.find(r=>r.article?.endsWith('#feature.evoker.instinctive-charm'))
    if(charm&&!charm.left){
      spend(h,charm,-1)
      restored+=' · Инстинктивное очарование восстановлено'
    }
  }
  if(cast.spell.en==='Summon Beast')h.summons=h.summons.filter(row=>!row.minuteBeast)
  const freeUse=option.freeUse
  const noFocus=option.noFocus
  const markWind=freeUse&&cast.sourceKey==='dragonmark'&&d.traits.includes('Старшая метка бури')&&cast.spell.en==='Gust of Wind'
  const sunChild=freeUse&&cast.sourceKey==='grant438'
  applyCast(h,cast.spell,level+Number(light),{...options,noFocus,markWind,sunChild,phantom:option.phantom})
  if(option.wish){
    h.spent[pool.key]=wish[0]+wish[1]
    restored+=' · до восстановления долгих отдыхов '+h.spent[pool.key]
  }
  if(option.tides){
    spend(h,option.tides,-1)
    restored+=' · Волны хаоса восстановлены · Всплеск к100 '+surge.join(' или ')
  }
  if(options.applyOverchannel){
    const key=option.overchannel.key
    h.spent[key]=(h.spent[key]||0)+1
    restored+=' · Перегрузка · максимальный урон в этот ход'
    if(backlash){
      const amount=harm.reduce((a,b)=>a+b,0)
      changeHitPoints(h,d,-amount)
      restored+=' · Некротический урон себе '+amount
    }
  }
  if(noFocus)restored+=' · без концентрации'
  if(eruption)restored+=eruption
  return cast.spell.name+' · '+label+staff+(options.minuteDragon||options.minuteBeast?' · 1 минута без концентрации':'')+(pool?' · осталось '+(pool.left-(saved?0:cost))+'/'+pool.max:'')+healed+restored
}

function careerMagic(h,jobs,r,stats,mods,pb,style,extraStyle){
  const markList=dragonmark(stats.traits)?.list
  const parts=jobs.map((j,i)=>{
    const prefix=i?j.id+'_':''
    const choices={...h.choices},picks={}
    if(i){
      for(const [k,v] of Object.entries(h.picks))if(k.startsWith(prefix))picks[k.slice(prefix.length)]=v
      for(const [k,v] of Object.entries(h.choices))if(k.startsWith(prefix))choices[k.slice(prefix.length)]=v
    }
    const local={...h,markList,secondaryJob:i>0,level:j.levels,totalLevel:h.level,order:i?h.choices['order_'+j.id]||0:h.order,
      choices:i?choices:h.choices,picks:i?picks:h.picks,arcaneStyle:!i&&(extraStyle==='Воин-маг'||stats.traits.includes('Воин-маг'))}
    const result=magic(local,j.c,i?{}:r,j.sub,j.row,i?[]:stats.initiates,mods,pb,i?j.style:style,j.special,i?[]:stats.advances,jobs,i?[]:stats.traits)
    if(i){
      for(const src of result.sources)src.key=prefix+src.key
      for(const g of result.groups){g.key=prefix+g.key;g.label=j.c.name+' · '+g.label}
    }
    j.slots=result.slots
    j.type=casterType(j.c,j.sub)
    return result
  })
  const combined=combineMagic(jobs,parts)
  // Adept spells unlock at the highest slot tier across all classes, including Pact Magic.
  const tier=Math.max(combined.slots.length,combined.pact?.length||0)
  for(const a of stats.advances){
    const label=a.feat.name
    if(!tier||!Object.hasOwn(adeptSpells,label)||a.blocked.has(label))continue
    const stat=a.changes[0]?.value??a.feat.stats[0]
    const fixed=adeptSpells[label].slice(0,tier).map(name=>({spell:byName(name)}))
    combined.sources.push({label,key:'featMagic'+a.level,stat,attack:pb+mods[stat],fixed,groups:[]})
    if(label==='Адепт Призыва'&&h.focus&&!h.focus.phantom&&heroSpell(h,h.focus.id)?.school==='Призыв')combined.conjurationSave=mods[stat]
  }
  for(const spell of h.customSpells){
    if(spell.inBook)continue
    const {mode,stat,id}=spell
    const free=['daily','short','once'].includes(mode)?1:0
    const fixed=[{spell,mode,free,freeKey:'free_'+id}]
    combined.sources.push({label:'Своё заклинание · '+spell.name,key:id,stat,attack:pb+mods[stat],fixed,groups:[]})
  }
  for(const reward of h.rewards){
    if(!reward.spells?.length)continue
    const {stat}=reward,key='gift'+reward.id
    const fixed=reward.spells.map(({id,mode})=>({spell:rewardSpells.get(id),mode,
      free:['daily','short','once'].includes(mode)?1:0,freeKey:key+'_'+parseInt(id)}))
    combined.sources.push({label:reward.name,key,stat,attack:pb+mods[stat],fixed,groups:[]})
  }
  const warlock=jobs.find(j=>j.id==='warlock')
  if(warlock){
    const src=combined.sources.find(s=>s.jobId==='warlock')
    const tome=src.groups.filter(g=>/^(warlock_)?(tome|ritual)$/.test(g.key))
    if(tome.length){
      const prepared=preparedSpells(combined.sources,tome)
      for(const g of tome)excludePrepared(g,prepared,h.picks[g.key])
    }
    if(warlock.levels>=2)invocationCantrips(h,warlock,src,stats.warnings)
  }
  for(const g of combined.groups)if(g.rejected)stats.warnings.push(g.label+' · превышен лимит или есть повторы — '+g.rejected.join(', '))
  return combined
}

export function setCustomSpell(h,id,data){
  const old=h.customSpells.find(s=>s.id===id)
  const spell=data&&customSpell({...data,id})
  if(data&&!spell||!old&&(!spell||h.customSpells.length>=100))return false
  const key=h.picks
  if(!spell||!spell.inBook){
    for(const k of Object.keys(key))if(key[k].includes(id))key[k]=key[k].filter(value=>value!==id)
  }
  if(!spell||old?.level!==spell.level||old?.concentration!==spell.concentration){
    if(h.focus?.id===id)stopFocus(h)
  }
  if(!spell){
    h.customSpells=h.customSpells.filter(s=>s.id!==id)
    delete h.spent['free_'+id]
    return true
  }
  if(old)h.customSpells[h.customSpells.indexOf(old)]=spell
  else h.customSpells.push(spell)
  if(spell.inBook){
    const {magic}=calculate(h)
    const tome=magic.groups.find(g=>g.book)
    if(tome&&!tome.selected.includes(spell)&&tome.pool.includes(spell))changeSpell(h,magic,tome,id)
  }
  return true
}

export function changeLevel(h,d,level,job){
  if(!Number.isInteger(level)||level<1||level>20)return false
  if(job!==undefined){
    if(level<2||level>h.level+1||!levelChoices(h,d,level).some(c=>jobKey(c)===job))return false
    while(h.path.length<level-1)h.path.push(jobKey(d.c))
    h.path[level-2]=job
    h.level=Math.max(level,h.level)
  }else h.level=level
  normalizePath(h)
  // A single warlock stores pact uses in slotN. In a multiclass slotN belongs
  // to ordinary spellcasting, even if both pools happen to have the same tier.
  const old=d.magic.slotPools.find(p=>p.pact)
  const {jobs}=progression(h)
  const pact=jobs.find(j=>j.id==='warlock')
  if(!old&&!pact)return true
  const solo=pact&&jobs.length===1
  for(const key of Object.keys(h.spent)){
    if(/^pact\d+$/.test(key)||/^slot\d+$/.test(key)&&(solo||old&&d.jobs.length===1))delete h.spent[key]
  }
  if(old&&pact&&old.left<old.max){
    const key=(solo?'slot':'pact')+(pact.row['Уровень ячеек']-1)
    h.spent[key]=Math.min(old.max-old.left,+pact.row['Ячейки заклинаний'])
  }
  return true
}

function classStyles(c,level){
  if(c.id==='fighter')return [...styles]
  if(level<2)return []
  if(c.id==='ranger')return [...styles,'Воин-друид',...(c.demonHunter?['Воин Бездны']:[])]
  if(c.id==='paladin')return [...styles,c.deathKnight?'Нечестивый воин':'Благословенный воитель']
  return []
}
export function calculate(h){
  normalizePath(h)
  const c=jobFor(h), b=backgroundFor(h), r=raceFor(h), id=c.id
  h.line=clamp(h.line,0,(r.options?.length||1)-1)
  h.subclass=clamp(h.subclass,0,c.sub.length-1)
  h.gear=clamp(h.gear,-1,c.gear.length-1)
  h.extraGold=clamp(Math.round(h.extraGold*100),-9999900,9999900)/100
  h.temp=clamp(h.temp,0,9999)
  syncHeroism(h)
  const career=progression(h), {jobs,counts}=career
  const timeless=jobs.some(j=>j.sub?.name==='Страж пустошей'&&j.levels>=15)
  const exhaustion=timeless?0:h.exhaustion
  for(const [i,j] of jobs.entries())j.special=classChoices(h,j,i?j.id+'_':'')
  const {sub,levels:l,row,features}=jobs[0]
  const priority=[...priorities[id]].map(Number)
  const adj=campaignBonuses(h)
  const stats=growth(h,c,b,r,priority,career,adj)
  const {traits,scores}=stats
  const combatStyles=classStyles(c,l)
  const savedStyle=c.deathKnight&&h.style==='Благословенный воитель'?'Нечестивый воин':h.style
  const style=combatStyles.includes(savedStyle)?savedStyle:combatStyles[0]
  const extraStyles=sub?.name==='Чемпион'&&l>=7?combatStyles.filter(s=>s!==style):[]
  const extraStyle=extraStyles.includes(h.choices.extraStyle)?h.choices.extraStyle:extraStyles[0]
  const activeStyles=[style,extraStyle].filter(Boolean)
  for(const j of jobs.slice(1)){
    const options=classStyles(j.c,j.levels)
    if(options.length){
      j.styles=options.filter(s=>!activeStyles.includes(s))
      const pick=h.choices['style_'+j.id]
      j.style=j.styles.includes(pick)?pick:j.styles[0]
      if(j.style)activeStyles.push(j.style)
    }
  }
  for(const a of stats.advances)if(a.reward&&a.feat.kind==='fighting_style'&&!activeStyles.includes(a.feat.name))activeStyles.push(a.feat.name)
  const basePB=2+Math.floor((h.level-1)/4)+(adj.pb||0)
  const modifiers=()=>scores.map(n=>Math.floor((n-10)/2))
  const hasSpells=magic=>magic.sources.some(src=>src.fixed.length||src.groups.some(g=>g.selected.length))
  let spellcaster=jobs.some(j=>casterType(j.c,j.sub))
  // Only an item with this prerequisite needs the character's own spell list before gear bonuses.
  if(!spellcaster&&h.magicItems.some(m=>book.get(m.key).fields['Кем настраивается']==='заклинателем')){
    spellcaster=hasSpells(careerMagic(h,jobs,r,{...stats,warnings:[]},modifiers(),basePB,style,extraStyle))
  }
  const wildShape=druidForms(h,jobs),form=wildShape?.active
  if(!form)h.beastForm=null
  const normalScores=form?[...scores]:scores
  if(form)scores.splice(0,3,...form.scores.slice(0,3))
  const replicas=replicaProfile(h,jobs)
  const magicGear=itemEffects(h,scores,jobs,spellcaster,replicas)
  const normalGear=form?itemEffects({...h,beastForm:null},normalScores,jobs,spellcaster,replicas):magicGear
  scores[0]=potionStrength(h.effects,scores[0])
  const pb=basePB+magicGear.pb
  const mods=modifiers()
  const size=form?form.entry.brief.split(' · ').at(-1):r.small||r.sizes&&h.size==='Маленький'?'Маленький':'Средний'
  const hasSchool=name=>jobs.some(j=>j.sub?.name===name)
  const wildHeart=jobs.find(j=>j.sub?.name==='Путь дикого сердца')?.special
  const darkBonus=60*[hasSchool('Сумрачный охотник'),hasSchool('Воин тени'),wildHeart?.wildAspect==='Сова'].filter(Boolean).length
  const hasFeature=key=>jobs.some(j=>j.features.some(f=>f[2]===key))
  const blindsight=magicGear.blackrazor||hasFeature('feature.feral-senses')?30:
    hasFeature('feature.spectral-sight')||traits.includes('Проныра')||hasSchool('Теневое чародейство')||activeStyles.includes('Сражение вслепую')?10:0
  const witchSight=jobs.some(j=>j.id==='warlock'&&j.special.choices.some(g=>g.value==='Ведьмачий взор'))
  const truesight=Math.max(magicGear.truesight||0,traits.includes('Дар истинного зрения')?60:0,witchSight||hasFeature('feature.improved-spectral-sight')?30:0)
  const mindLink=hasSchool('Домен знаний')&&counts.cleric>=6?Math.max(1,mods[4]):0
  const healthBonus=(r.id==='dwarf'||r.id==='wow/dwarf'?1:0)+(traits.includes('Крепкий')?2:0)+Number(!!normalGear.berserker)
  // Changing shape never grants a replacement hit-point pool.
  const con=Math.floor((normalScores[2]-10)/2)
  const baseHp=career.steps.reduce((sum,t,i)=>sum+Math.max(1,(i?t.c.die/2+1:t.c.die)+con),0)
  const draconic=jobs.find(j=>isDraconic(j.sub))?.levels||0
  const pet=jobs.find(j=>j.pet)?.pet
  const hp=Math.max(1,baseHp+h.level*healthBonus+draconic+(traits.includes('Дар стойкости')?40:0)+(pet?.hpBonus||0)+(adj.hp||0))+(h.effects.potionTitans?30:0)
  h.damage=clamp(h.damage,0,hp)
  if(h.crafted?.atlas&&isDead(h,{hp,timeless}))delete h.crafted.atlas
  const crafted=craftedProfile(h,jobs,mods)
  const thirdEyeDark=jobs.some(j=>j.special.eye===thirdEyeModes[0])?120:0
  const innateDark=hasSchool('Теневое чародейство')||r.id==='elf'&&h.line===2||r.id==='kithkin'&&h.line===1?120:r.dark||0
  // Fixed ranges overlap. Goggles and the axe extend the best available range.
  const baseDark=form?form.dark:Math.max(thirdEyeDark,innateDark+darkBonus)
  const dark=Math.max(0,Math.max(magicGear.darkMin,baseDark)+magicGear.dark+(adj.dark||0)+(!form&&crafted.held.includes('Тёмное зрение')?60:0))
  const inv=inventory(h,c,b,form?{}:r,mods,scores,activeStyles,sub,traits,jobs,crafted,
    wildShape||h.droppedGear?.length?magicGear.items:null)
  for(const m of magicGear.items)if(m.active&&m.tool&&!inv.carried.includes(itemName(m.tool)))inv.carried.push(itemName(m.tool))
  if(magicGear.bows){
    const extra=weapons.filter(w=>bowIds.includes(w.item.id)&&!hasWeaponTraining(inv.training,w.item))
    inv.training.bows=true
    if(extra.length)inv.arms=[inv.arms!=='Нет'&&inv.arms,...extra.map(w=>w.item.name)].filter(Boolean).join('; ')
  }
  const armorer=armorerProfile(h,jobs,inv,isDead(h,{hp,timeless}),form&&inv.armorAway)
  const focusedItem=h.focus?.item
  if(form)formDefense(wildShape,inv,mods)
  if(h.damage<hp)h.massiveDamage=false
  else if(h.focus)stopFocus(h)
  if(!counts.sorcerer)delete h.effects.innate
  if(draconic<14)delete h.effects.dragonWings
  if(!c.deathKnight||counts.paladin!==20)delete h.effects.horsemen
  const state=battle(h,form?{}:r,inv,magicGear,mods,traits,jobs,hp,stats.advances,exhaustion)
  if(magicGear.animatedShield&&(!inv.shield||state.conditions.has('incapacitated')||h.damage>=hp||isDead(h,{hp,timeless}))){
    endItemEffect(itemRecord(h,magicGear.animatedShield),h)
    return calculate(h)
  }
  if(focusedItem&&!h.focus)return calculate(h)
  if(timeless)state.conditionImmunity.add('exhaustion')
  if(form&&(h.damage>=hp||exhaustion===6||state.conditions.has('incapacitated'))){
    h.beastForm=null
    return calculate(h)
  }
  if(form)for(const type of damageTypes){
    if(form.entry.fields['Сопротивление урону']?.includes(type)&&!state.wards.resist.includes(type))state.wards.resist.push(type)
    if(form.entry.fields['Иммунитет к урону']?.includes(type)&&!state.wards.immune.includes(type))state.wards.immune.push(type)
  }
  for(const type of crafted.resist)if(!state.wards.resist.includes(type))state.wards.resist.push(type)
  inv.ac+=(adj.ac||0)+magicGear.ac
  let speed=form?form.walk:r.speed||(r.id==='elf'&&h.line===1?35:30)
  if(inv.slow&&!magicGear.stride) speed-=10
  if(counts.monk&&inv.free)speed+=parseInt(jobs.find(j=>j.id==='monk').row['Движение без доспехов'])||0
  if(!inv.heavy&&counts.barbarian>=5)speed+=10
  if(pet?.specialized)speed+=pet.speedBonus
  else if(!inv.heavy&&counts.ranger>=6)speed+=10
  if(hasSchool('Клятва славы')&&counts.paladin>=7) speed+=10
  if(traits.includes('Быстрый')) speed+=10
  if(traits.includes('Метка прохода'))speed+=5
  if(traits.includes('Преобразованная анатомия'))speed+=5
  if(traits.includes('Дар скорости')) speed+=30
  if(magicGear.stride)speed=Math.max(speed,30)
  if(magicGear.speedMin)speed=Math.max(speed,magicGear.speedMin)
  if(armorer?.stealth)speed+=5
  const movement=base=>{
    if(state.locked)return 0
    const feet=Math.max(0,base-5*exhaustion+(state.effects.longstrider?10:0))
    return Math.floor(feet*(state.effects.haste?2:1)*(magicGear.speedBoots?2:1)/(state.effects.slow&&!magicGear.freeAction?2:1))
  }
  speed=movement(speed+(adj.speed||0)+(crafted.held.includes('Скорость')?10:0))
  let flight=form?.fly?movement(form.fly):h.effects.dragonWings?movement(60):undefined
  if(armorer?.flight)flight=Math.max(flight||0,2*speed)
  if(magicGear.hover||state.effects.seaWrath&&counts.druid>=10||state.effects.rage&&wildHeart?.wildPower==='Сокол'&&!inv.worn)flight=Math.max(flight||0,speed)
  if(magicGear.flight)flight=Math.max(flight||0,movement(magicGear.flight))
  if(h.focus?.markWind&&traits.includes('Старшая метка бури')&&traits.includes('Метка бури'))flight=Math.max(flight||0,movement(60))
  if(magicGear.flightHover)magicGear.hover=true
  const roving=jobs.some(j=>j.features.some(f=>f[2]==='feature.roving'))
  const climb=magicGear.climb||roving||hasSchool('Вор')||wildHeart?.wildAspect==='Пантера'?speed:undefined
  const swimAtSpeed=magicGear.swimAtSpeed||traits.includes('Дитя моря')||roving||hasSchool('Круг моря')&&counts.druid>=6||wildHeart?.wildAspect==='Лосось'
  const swim=swimAtSpeed||magicGear.swim?Math.max(swimAtSpeed?speed:0,magicGear.swim?movement(magicGear.swim):0):undefined
  const prof=proficiencies(h,c,b,r,sub,traits,row,inv.training,jobs)
  // Never write temporary item proficiencies back to imported lists or character choices.
  if(magicGear.languages.length)prof.known=[...new Set([...prof.known,...magicGear.languages])]
  if(magicGear.tools.length)prof.toolList=[...new Set([...prof.toolList,...magicGear.tools])]
  for(const key of ['expert','mastery']) if(adj[key])prof[key]=adj[key]
  const checks=mods.map(mod=>mod+magicGear.checks)
  if(hasSchool('Странник фей'))checks[5]+=Math.max(1,mods[4])
  const skillBonus=Object.fromEntries(skills.map(s=>[s,checks[skillStat[s]]+(prof.expert.includes(s)?2*pb:prof.trained.includes(s)?pb:counts.bard>=2?Math.floor(pb/2):0)]))
  skillBonus['Ловкость рук']+=magicGear.hands||0
  skillBonus['Обман']+=magicGear.deceit||0
  skillBonus['Проницательность']+=magicGear.insight||0
  if(state.effects.pass)skillBonus['Скрытность']+=10
  const orator=prof.groups.find(g=>g.key==='orator0')
  if(orator)skillBonus[orator.value]+=Math.max(1,mods[3])
  for(const j of jobs){
    if(!['cleric','druid'].includes(j.id)||(j.id===id?h.order:h.choices['order_'+j.id])!==1)continue
    for(const s of ['Тайная магия',j.id==='cleric'?'Религия':'Природа']) skillBonus[s]+=Math.max(1,mods[4])
  }
  const saveProfs=[...new Set([...(adj.saves??stats.saveProfs),...h.rewards.flatMap(r=>r.saves||[])])]
  if(crafted.held.length&&!saveProfs.includes(2))saveProfs.push(2)
  skills.forEach((k,i)=>skillBonus[k]+=adj.skills?.[i]||0)
  const saves=mods.map((mod,i)=>mod+(saveProfs.includes(i)?pb:0)+state.auraBonus+magicGear.saves-(i===1&&state.effects.slow?2:0)+(adj.saving?.[i]||0))
  if(hasSchool('Страж пустошей')&&counts.ranger>=7)saves[2]+=Math.max(1,mods[4])
  if(form)applyFormChecks(wildShape,skillBonus,saves,mods)
  const passive=passiveSkills.map((k,i)=>10+skillBonus[k]+(adj.passive?.[i]||0)+(i===0&&magicGear.perception?5:0)-(state.conditions.has('poisoned')?5:0))
  const initiative=mods[1]+magicGear.checks+(traits.includes('Бдительный')?pb:0)+(hasSchool('Сумрачный охотник')?mods[4]:0)+
    (jobs.some(j=>j.id==='rogue'&&j.sub?.name==='Бретёр')?mods[5]:0)+(adj.initiative||0)
  const magicData=careerMagic(h,jobs,r,stats,mods,pb,style,extraStyle)
  magicGear.spellcaster||=hasSpells(magicData)
  const special=jobs[0].special
  if(adj.slots)magicData.slots=adj.slots.map((v,i)=>clamp((magicData.slots[i]||0)+v,0,99))
  if(replicas?.slot)magicData.slots[replicas.slot-1]=(magicData.slots[replicas.slot-1]||0)+1
  h.createdSlots.forEach((n,i)=>{
    if(n&&counts.sorcerer>=slotLevels[i])magicData.slots[i]=Math.min(999,(magicData.slots[i]||0)+n)
  })
  for(const level of h.wildSlots)if(counts.druid>=(level===1?5:20)){
    magicData.slots[level-1]=Math.min(999,(magicData.slots[level-1]||0)+1)
  }
  for(const src of magicData.sources){
    if(src.key==='job'&&adj.spellStat){
      src.stat=codes.indexOf(adj.spellStat)
      src.attack=pb+mods[src.stat]
    }
    const spellBonus=key=>(adj[key]||0)-(src.key==='job'?0:h.adjustments[key]||0)
    // Sharing a casting ability or spending a pact slot does not make a spell a warlock spell.
    const rod=src.jobId==='warlock'?magicGear.rod?.focus.bonus||0:0
    src.gearAttack=magicGear.spell+rod
    src.innate=src.jobId==='sorcerer'&&!!h.effects.innate
    src.dc=8+src.attack+magicGear.dc+rod+spellBonus('spellDC')+Number(src.innate)
    src.attack+=src.gearAttack+spellBonus('spellAttack')
  }
  const result={c,r,b,sub,magicGear,...state,jobs,counts,classLevel:l,level:h.level,row,pb,...stats,...inv,prof,special,skillBonus,checks,saveProfs,saves,
    initiative,features,magic:magicData,combatStyles,style,extraStyles,extraStyle,activeStyles,hp,speed,flight,swim,climb,size,dark,blindsight,truesight,mindLink,mods,passive,
    crafted,exhaustion,timeless,bloodied:h.damage*2>=hp,carry:scores[0]*15*(counts.pugilist>=10?2:1)*(r.traits.some(t=>t.includes('Могучее телосложение'))?2:1)*(crafted.strong?2:1),
    jumpHigh:Math.max(0,3+mods[0]),jumpLong:scores[0]}
  if(pet){
    const {beast,form}=pet
    const casting=magicData.sources.find(s=>s.jobId==='ranger')
    result.pet={...pet,level:counts.ranger,ac:13+mods[4],hp:(beast.hitDie/2+1)*(counts.ranger+1)+pet.hpBonus,
      attack:casting.attack,dc:casting.dc,damage:'1к'+beast.damageDie+sign((form==='sky'?3:2)+mods[4]),
      mastered:prof.mastery.includes(pet.family.training)}
  }
  result.replicas=replicas
  if(replicas?.level>=11)replicas.storage=spellStorage(h,magicData)
  result.wildShape=wildShape
  if(armorer){
    result.armorer=armorer
    armorer.baseSize=size
    if(armorer.enlarged&&armorer.size!=='Нет места'&&!['Огромный','Громадный'].includes(size)){
      result.size=armorer.size
      result.carry*=armorer.size==='Огромный'?4:2
    }
    armorer.dc=magicData.sources.find(s=>s.jobId==='artificer')?.dc??8+pb+mods[3]
  }
  potionSize(result)
  const ownAttacks=attackRows(inv.formAttacks?{...h,attacks:inv.formAttacks}:h,result)
  result.attacks=form?[...form.attacks.map(a=>({...a})),...ownAttacks]:ownAttacks
  if(armorer?.active){
    const weapon=armorAttack(result)
    if(!result.attacks.some(row=>row.name===weapon.name))result.attacks.unshift(weapon)
  }
  result.cantrips=combatCantrips(result).filter(a=>canCastInForm(wildShape,a.spell))
  if(state.effects.potionGas){
    result.speed=0
    result.swim=result.climb=undefined
    result.flight=movement(10)
    result.attacks=[]
    result.cantrips=[]
  }
  const elemental=result.bonuses.find(b=>b.kind==='elemental')
  if(elemental){
    const weapon=result.attacks.find(a=>a.item&&!a.weaponKey&&a.name===elemental.weapon)
    if(weapon){
      const bonus=elemental.level>=7?3:elemental.level>=5?2:1
      weapon.attack+=bonus
      weapon.elemental={bonus,choice:elemental.choice}
    }
  }
  result.coins=purse(h.coins,inv.gold)
  result.summonSpace=20-h.summons.length
  for(const item of magicGear.items)if(item.study){
    item.study.blocked=item.study.hours===48?'Книга уже изучена':form?'Сначала вернитесь в свой облик':
      isDead(h,result)||h.damage>=hp||result.conditions.has('incapacitated')||result.effects.potionGas?'Герой не может изучать книгу':
      item.study.gain<=0?'Характеристика уже равна 30':h.rewards.length>=100?'У героя уже 100 наград':''
  }
  if(magicGear.componentRing)result.ringOptions=[...new Set(preparedSpells(result.magic.sources).filter(ringMaterial))]
    .sort((a,b)=>a.name.localeCompare(b.name,'ru'))
  for(const item of magicGear.items){
    if(item.away)continue
    if(item.entry.en==='Scarlet Spellbook'&&item.bonded){
      const bonus=Math.floor(counts.wizard/2)
      magicGear.scarlet={count:2,sides:6,bonus}
      item.effect='Книга и фокусировка · Магическое восстановление лечит на 2к6'+(bonus?' + '+bonus:'')+
        (counts.wizard>=5?' · после короткого отдыха можно заменить до двух подготовленных заклинаний':'')
    }
    const trick=item.active&&item.powers.find(p=>p.key==='cantrip')
    if(trick){
      const source=magicData.sources.find(s=>s.jobId===trick.job&&s.key.endsWith('job'))
      const group=source?.groups.find(g=>g.key==='cantrip'||g.key===trick.job+'_cantrip')
      if(group){
        const known=new Set(magicData.sources.flatMap(knownSpells))
        item.cantripSource=source
        item.cantripSpells=group.pool.filter(s=>!known.has(s)&&s.info.startsWith('Действие'))
        item.effect='Фокусировка · '+source.label+' · '+(item.cantripSpells.length?
          'неизвестный заговор действием Магия · Интеллект (Магия) Сл 10':'все доступные заговоры уже известны')
      }
    }
    if(item.actions?.[0]?.manual)prepareManual(item,magicGear.spellcaster,magicData)
    deviceActions(item,result,item.away)
    if(item.regenerate&&item.actions&&(h.damage<=0||h.damage>=hp||isDead(h,result)))
      item.actions[0].blocked=h.damage<=0?'хиты полные':'нужен хотя бы 1 хит'
    if(item.activation?.left&&(item.activation.plate&&!inv.armorAway&&inv.worn?.id!=='54-plate-armor'||
      item.activation.tentacle&&(result.conditions.has('incapacitated')||h.damage>=hp||isDead(h,result))||
      item.entry.en==='Ring of Mind Shielding'&&isDead(h,result))){
      delete item.activation.left
      const record=itemRecord(h,item)
      if(record)delete record.effectRounds
    }
  }
  result.resources=counters(h,result)
  for(const item of magicGear.items)if(!item.away)relicSpells(item,h,result)
  if(magicGear.items.some(item=>item.entry.kind==='Зелье'))result.potionState={
    dead:isDead(h,result),assisted:h.damage>=hp||state.conditions.has('incapacitated'),
    missing:h.damage,temp:h.temp,buffLimit:h.buffs.length>=30,
    longevity:h.choices.longevity,poisonPending:[1,2].includes(h.choices.potionPoisonSave)
  }
  if(result.potionState)for(const item of magicGear.items)if(!item.away&&(item.entry.en==='Oil of Sharpness'||potionChoices(item,result).length))
    item.effect='Флаконов в рюкзаке · '+item.quantity
  result.companions=classCompanions(h,result)
  return result
}

export {damageRoll} from './dnd-dice.js'

// Only persistent effects known from the sheet apply. Keep the actual rolls visible.
export function d20Test(d,kind,key,roll=dice){
  const champion=d.jobs.find(j=>j.sub?.name==='Чемпион')?.levels||0
  const death=kind==='deathSave',skill=kind==='skill',save=death||['saveRoll','concentration','magicSave','spellSave','conditionSave','poisonSave','charmSave'].includes(kind),initiative=kind==='initiative'
  const attack=kind==='attack'?d.attacks[key]:kind==='cantrip'?d.cantrips[key]:kind==='spellAttack'?(typeof key==='object'?key:d.magic.sources[key]):
    kind==='strike'?key:null
  const stat=death?undefined:attack?attack.stat:skill?skillStat[key]:initiative?1:key
  // Death saves have no associated ability. The unconscious paladin's own aura is inactive.
  const deathBonus=d.magicGear.saves+(d.counts.monk>=14?d.pb:0)
  const checkBonus=kind==='spellBreaker'&&spellBreaker(d)?d.pb:0
  // An item used without a spellcasting ability has a +0 ability modifier.
  const checkModifier=stat===-1&&!d.classic?d.magicGear.checks:d.checks[stat]
  const modifier=(death?deathBonus:attack?attack.attack:skill?d.skillBonus[key]:save?d.saves[key]:initiative?d.initiative:checkModifier+checkBonus)-(d.classic?0:2*d.exhaustion)
  const barbarian=d.counts.barbarian
  const context={attack,save,initiative,stat,key}
  const effects=rollEffects(d,context)
  const bonuses=rollBonuses(d,context)
  const intuition=skill&&!d.classic&&markCheck(d.traits,key)
  if(intuition)bonuses.push(intuition)
  if(attack&&!d.classic&&d.bloodied&&d.traits.includes('Командир Пурпурного дракона'))bonuses.push({mode:'adv',name:'Последний рубеж'})
  if(initiative&&d.crafted?.mapped)bonuses.push({mode:'die',value:4,name:'Атлас приключений'})
  if(save&&stat===0&&d.crafted?.strong)bonuses.push({mode:'adv',name:'Могучее сложение'})
  if(effects.autoFail)return {rolls:[],modifier:0,total:0,autoFail:true,notes:['Автоматический провал из-за состояния']}
  const dangerSense=barbarian>=2&&(d.classic?d.canAct&&!d.conditions.has('blinded')&&!d.conditions.has('deafened'):!d.conditions.has('incapacitated'))
  const trinket=!d.classic&&save&&(death||stat===2)&&d.resources.some(r=>r.key==='soulTrinkets'&&r.left)
  const advantage=!d.classic&&(d.tides||d.magicGear?.candle)||!!effects.advantage||trinket||death&&(!d.classic&&champion>=18||d.effects.hope)||bonuses.some(b=>b.mode==='adv'||b.kind==='enhance')||kind==='concentration'&&d.traits.includes('Боевой заклинатель')||
    kind==='spellSave'&&d.effects.spellGuard||kind==='magicSave'&&d.effects.circle||kind==='conditionSave'&&d.effects.purity||
    kind==='poisonSave'&&(d.magicGear.poisonGuard||d.effects.purity)||
    kind==='charmSave'&&(hasAzeroth(d,'Наследие арати')||d.effects.purity)||
    initiative&&(barbarian>=7||!d.classic&&(champion||d.jobs.some(j=>j.sub?.name==='Убийца')))||
    !d.classic&&skill&&key==='Атлетика'&&champion||
    save&&(stat<=2&&d.counts.pugilist>=14||stat>=4&&d.r.id==='kalashtar'||stat===1&&dangerSense||stat>=3&&d.r.id==='gnome'&&(!d.classic||kind==='magicSave'))
  const disadvantage=d.classic&&d.exhaustion>=(attack||save?3:1)||!!effects.disadvantage||bonuses.some(b=>b.mode==='dis')||!!attack?.heavy||d.untrained&&stat>=0&&stat<=1||skill&&key==='Скрытность'&&d.noisy
  // Replacements skip the d20s, never the damage or bonus dice.
  const portent=d.classic?roll.portent14:Number.isInteger(roll.portent24)&&roll.portent24>0&&roll.portent24<=20&&roll.portent24
  const clockwork=!d.classic&&attack&&roll.clockwork24===true
  // A device can recalculate the sheet after askTest spends the stored die.
  const dream=!d.classic&&d.magicGear.weaver&&Number.isInteger(roll.dream24)&&roll.dream24>0&&roll.dream24<=20&&roll.dream24
  const fixed=portent||dream||(clockwork?10:0)
  const mode=fixed?0:Number(advantage)-Number(disadvantage)
  const rolls=[fixed||roll(20)],notes=portent?['Знамение · к20 '+portent]:clockwork?['Механистический амулет · к20 10']:[]
  if(dream)notes.push('Мудрость снов · к20 '+dream)
  if(!d.classic&&roll.foot24)notes.push('Кроличья лапка · 1 → '+roll.foot24)
  if(d.exhaustion&&!d.classic)notes.push('Истощение −'+2*d.exhaustion)
  if(mode){
    rolls.push(roll(20))
    notes.push(mode>0?'Преимущество':'Помеха')
  }
  if(!fixed&&!roll.foot24&&['halfling','kithkin'].includes(d.r.id)&&rolls.includes(1)){
    const reroll=roll(20)
    rolls[rolls.indexOf(1)]=reroll
    notes.push((d.r.id==='kithkin'?'Удача свояка':'Удача полурослика')+' · 1 → '+reroll)
  }
  let face=mode<0?Math.min(...rolls):Math.max(...rolls)
  // PHB 2014 Lucky allows choosing any of the d20s, even with disadvantage.
  const luck=d.classic&&!portent&&roll.lucky14
  if(luck&&Number.isInteger(luck.extra)&&luck.extra>=1&&luck.extra<=20&&
     (luck.face===luck.extra||rolls.includes(luck.face))){
    rolls.push(luck.extra)
    face=luck.face
    notes.push('Везунчик · '+(luck.rerolled?'Удача полурослика 1 → ':'')+luck.extra+', выбран к20 '+face)
  }
  let value=face
  if(d.classic&&d.effects.glibness&&!save&&!attack&&stat===5&&value<15){
    value=15
    notes.push('Находчивость · к20 заменён на 15')
  }
  if(skill&&d.counts.rogue>=(d.classic?11:7)&&d.prof.trained.includes(key)&&value<10){
    value=10
    notes.push('Надежный талант · к20 считается за 10')
  }
  let total=value+modifier
  if(kind==='concentration'&&d.magic.conjurationSave){
    total+=d.magic.conjurationSave
    notes.push('Адепт Призыва '+sign(d.magic.conjurationSave))
  }
  for(const b of bonuses){
    const n=b.kind==='guidance'?roll(4,'Наставление'):b.mode==='die'?roll(b.value,b.name):b.mode==='flat'?b.value:0
    total+=n
    notes.push((b.name|| (b.kind==='guidance'?'Наставление':'Улучшение характеристики'))+(n?' '+sign(n):''))
  }
  if(save||attack)for(const [effect,k,name] of [['bless',1,'Благословение'],['bane',-1,'Порча']]){
    if(!d.effects[effect])continue
    const bonus=k*roll(4,k<0?'Вычесть · '+name:name)
    total+=bonus
    notes.push(name+' '+sign(bonus))
  }
  if(!attack&&(!d.classic||!save)&&barbarian>=18&&stat===0&&total<d.scores[0]){
    total=d.scores[0]
    notes.push('Неукротимая мощь · минимум равен Силе')
  }
  const weapon=kind==='strike'||kind==='attack'&&!attack?.linkedSpell||attack?.spell?.en==='True Strike'||attack?.linkedSpell?.en==='True Strike'
  if(skill&&key==='Тайная магия'&&d.sphereControl)
    notes.push(total>=25?'Сфера под контролем до начала вашего следующего хода':'Сфера перемещается к вам на 10 фт.')
  if(skill&&key==='Атлетика'&&d.movingRod)
    notes.push(total>=30?'Сдвиньте жезл на расстояние до 10 фт.':'Жезл остаётся на месте')
  if(!d.sphereControl&&(skill||kind==='test')&&stat===3){
    const playbill=d.magicGear.playbill?Math.max(1,d.mods[5]):0
    if(playbill)notes.push('Театральная программка · при действии Изучение +'+playbill+', итог '+(total+playbill))
    if(skill&&value<10&&d.magicGear.study&&d.prof.trained.includes(key))
      notes.push('Браслет · при действии Изучение можно считать к20 за 10. Тогда итог '+(total+10-value+playbill))
  }
  if(skill&&key==='Скрытность'&&d.magicGear.natureMantle)
    notes.push('Одеяние природы · в Слабо заслонённой области Затаивание доступно Бонусным действием даже на виду.')
  const threshold=Math.min(weapon&&champion?(champion>=15?18:19):20,!d.classic&&attack?.critical===19?19:20)
  const critical=death?face>=deathCritical(d):!!attack&&face>=threshold
  if(critical&&attack&&!weapon&&hasAzeroth(d,'Ясность мысли')&&!d.effects.slow&&!d.conditions.has('incapacitated'))
    notes.push('Ясность мысли · Реакцией можно сотворить заговор со временем «Действие»')
  return {rolls,face,modifier,total,notes,critical,miss:!!attack&&face===1}
}

export const isDead=(h,d)=>h.exhaustion>=6&&!d.timeless||h.damage===d.hp&&(h.massiveDamage||h.deathFails>=3)
export const deathCritical=d=>!d.classic&&d.jobs.some(j=>j.sub?.name==='Чемпион'&&j.levels>=18)?18:20
export const needsDeathSave=(h,d)=>h.damage===d.hp&&!isDead(h,d)&&h.deathSuccesses<3
export function deathSave(h,d,mark,roll=dice){
  if(!needsDeathSave(h,d)||!['roll','success','failure'].includes(mark))return
  const test=mark==='roll'?d20Test(d,'deathSave',undefined,roll):null
  if(test?.critical){
    setHitPoints(h,d,1)
    return {test,label:'Критический успех · восстановлен 1 хит'}
  }
  if(test&&d.magicGear.woundClosure&&h.choices.woundClosure!=='off'&&(test.total<10||test.face===1)){
    test.notes.push('Медальон затягивающихся ран · провал заменён на 10')
    test.total=test.face=10
  }
  const double=test?.face===1
  if(mark==='success'||!double&&test?.total>=10){
    if(++h.deathSuccesses===3)h.deathFails=0
    return {test,label:h.deathSuccesses===3?'Три успеха · стабилизация':'Успех'}
  }
  h.deathFails=Math.min(3,h.deathFails+(double?2:1))
  return {test,label:double?'Натуральная 1 · два провала':'Провал'}
}

export function setCondition(h,key,value){
  if(key==='exhaustion'){
    h.exhaustion=clamp(value,0,6)
    return
  }
  if(!value){
    h.conditions=h.conditions.filter(k=>k!==key)
    delete h.conditionRounds[key]
  }else if(Object.hasOwn(conditions,key)&&!h.conditions.includes(key)&&h.conditions.length<40)h.conditions.push(key)
}

// An absolute correction can also record a return to life. It never spends temporary HP.
export function setHitPoints(h,d,value){
  const hp=clamp(value,0,d.hp)
  if((h.damage===d.hp)!==(hp===0))h.deathSuccesses=h.deathFails=0
  if(hp>0)h.massiveDamage=false
  h.damage=d.hp-hp
  if(!h.damage&&!d.classic)for(const item of h.magicItems)if(item.retreat?.heals){
    item.retreat.heals=0
    if(!item.retreat.left&&!item.retreat.wait)delete item.retreat
  }
  if(!hp&&h.focus)stopFocus(h)
}

export function resolveFocus(h,method,roll=dice,d=calculate(h),offerReaction=false){
  const dc=h.focus?.checks[0]
  if(!dc||!['roll','keep','fail'].includes(method))return
  if(h.focus.failedCheck&&method==='roll')return
  const test=method==='roll'?d20Test(d,'concentration',2,roll):null
  const success=test?test.total>=dc:method==='keep'
  // Keep the failed roll with the first queued DC. Dismissing a dialog or
  // reloading the sheet must not grant a reroll or dismiss bound summons.
  if(!success&&offerReaction&&!d.classic&&!h.focus.failedCheck){
    h.focus.failedCheck=test?{dc,total:test.total,rolls:test.rolls}:{dc}
    return {dc,test,pending:true}
  }
  if(success){
    delete h.focus.failedCheck
    h.focus.checks.shift()
  }
  else stopFocus(h)
  return {dc,test,success}
}

// One damage event or one heal, after any situational modifiers. A critical hit
// at zero changes the number of failed saves, not the amount entered by the player.
export const missingHp=(h,d)=>d.classic&&h.wild?.sheepHp?3-h.wild.sheepHp:d.classic&&d.shape&&h.shape?d.shape.hp-h.shape.hp:h.damage

// PHB 2014 p. 49. The DC increases on each attempt, including a failed save.
export function relentlessDC14(h,d){
  if(!d.classic||!(d.counts.barbarian>=11)||!h.rage||h.damage>=d.hp||isDead(h,d)||
     h.conditions.includes('unconscious')||h.path.filter(id=>id==='barbarian').length<11)return 0
  return 10+5*(h.spent.relentless||0)
}

export function changeHitPoints(h,d,delta,critical=false,type='',source,lastHit){
  if(!Number.isSafeInteger(delta)||!delta||isDead(h,d))return false
  const relentless=lastHit?.kind==='relentless'
  const survival=lastHit?.survive&&delta<0&&classSurvival(h,d,lastHit.survive,-delta)
  if(lastHit?.survive&&(!survival||survival.dc!==lastHit.dc||!Number.isSafeInteger(lastHit.total)))return false
  if(relentless&&(delta>0||!lastHit.dc||lastHit.dc!==relentlessDC14(h,d)||!Number.isSafeInteger(lastHit.total)))return false
  const hp=d.hp-h.damage
  if(delta>0){
    if(d.classic&&h.wild?.sheepHp)return healSheep14(h,delta)>0
    if(d.classic&&h.shape)return healShape14(h,delta)>0
    if(!h.damage)return false
    setHitPoints(h,d,hp+Math.min(delta,h.damage))
  }else{
    // The arcane ward takes raw damage. Only damage reaching the character
    // can trigger concentration, consume temporary HP or harm a Wild Shape.
    const ward=d.classic?absorbWard14(h,d,-delta):0
    const damage=d.classic?damageAfter(d,-delta-ward,type,undefined,source):-delta
    if(!damage)return ward>0
    if(!d.classic&&d.magicGear.displacement)h.effects.cloakHit=1
    const dc=concentrationDC(h,d,damage)
    if(dc)h.focus.checks.push(dc)
    const absorbed=Math.min(damage,h.temp)
    h.temp-=absorbed
    if(!d.classic&&h.choices.heroismTemp){
      if(h.temp)h.choices.heroismTemp=h.temp
      else delete h.choices.heroismTemp
    }
    if(!d.classic&&h.choices.armorField){
      if(h.temp)h.choices.armorField=h.temp
      else delete h.choices.armorField
    }
    let loss=damage-absorbed
    // Death Ward replaces the drop to zero in the current body, before
    // reversion, instant death, or optional class and ancestry features.
    if(d.classic&&loss>0){
      const current=h.wild?.sheepHp||h.shape?.hp||hp
      if(current>0&&loss>=current&&h.ongoing?.some(e=>e.id==='death-ward')){
        h.ongoing=h.ongoing.filter(e=>e.id!=='death-ward')
        loss=current-1
      }
    }
    if(d.classic&&h.wild?.sheepHp){
      loss=hurtSheep14(h,loss)
      if(!loss)return true
    }
    if(d.classic&&h.shape){
      loss=hurtShape14(h,loss)
      if(!loss)return true
    }
    if(hp>0){
      const remaining=hp-loss
      // Resolve "drop to 1 instead" before zero HP could end concentration,
      // rage or other ongoing effects. Instant death cannot be prevented here.
      if(survival){
        if(survival.key==='rage')h.spent.rageSave=(h.spent.rageSave||0)+1
        if(lastHit.total>=survival.dc&&survival.hp>0){
          if(survival.resource)h.spent[survival.resource]=1
          setHitPoints(h,d,survival.hp)
          return true
        }
      }
      if(relentless&&remaining<=0&&remaining> -d.hp){
        h.spent.relentless=(h.spent.relentless||0)+1
        if(lastHit.total>=lastHit.dc){
          setHitPoints(h,d,1)
          return true
        }
      }
      if(d.classic&&remaining<=0&&remaining> -d.hp&&['endurance','sentinel'].includes(lastHit)){
        const r=d.resources.find(r=>r.key===lastHit)
        if(r?.left&&r.max-r.left===(h.spent[lastHit]||0)){
          h.spent[lastHit]=r.max-r.left+1
          setHitPoints(h,d,1)
          return true
        }
      }
      setHitPoints(h,d,remaining)
      h.massiveDamage=remaining<=-d.hp
    }else{
      // Temporary HP absorb HP loss but do not prevent taking damage at 0 HP.
      if(h.deathSuccesses===3)h.deathSuccesses=h.deathFails=0
      if(damage>=d.hp)h.massiveDamage=true
      else h.deathFails=Math.min(3,h.deathFails+(critical&&(d.classic||!d.magicGear.adamantine)?2:1))
    }
  }
  return true
}

export function restOptions(d){
  const abilities=d.resources.filter(r=>r.action==='slotRecovery'&&r.left)
  const pools=d.magic.slotPools.filter(p=>!p.pact&&p.level<=5&&p.left<p.max)
  const options=abilities.map(r=>{
    const limit=Math.ceil(d.counts[r.job]/2)
    return {r,limit,pools:pools.filter(p=>p.level<=limit)}
  }).filter(o=>o.pools.length)
  const focus=d.resources.find(r=>r.action==='focus')
  const slots=mysticSlots(d,focus).filter(p=>!p.pact)
  if(slots.length)options.push({r:focus,limit:1,focus:true,pools:slots,prices:mysticCosts})
  const sorcery=d.resources.some(r=>r.key.endsWith('sorceryRecovery')&&r.left)&&d.resources.some(r=>r.action==='points'&&r.left<r.max)
  const grimoire=d.jobs.some(j=>j.sub?.name==='Некромант'&&j.levels>=6)&&d.exhaustion>0
  let memorize
  if(!d.classic&&d.counts.wizard>=5){
    const group=d.magic.groups.find(g=>g.inBook&&(g.key==='prepared'||g.key==='wizard_prepared'))
    if(group?.selected.length){
      const pool=group.pool.filter(s=>s.level>0&&!group.selected.includes(s)&&!spellLimit(group,s))
      const limit=Math.min(d.magicGear.scarlet?2:1,group.selected.length,pool.length)
      if(limit)memorize={group,pool,limit}
    }
  }
  return {options,sorcery,grimoire,memorize}
}
// Validate all contributions before taking the rest. Two classes may restore the same pool.
export function slotRecoveryPlan(h,d,chosen,{sorcery=false,grimoire=false,swaps=[]}={}){
  const available=restOptions(d),memory=available.memorize
  if(isDead(h,d)||!Array.isArray(chosen)||!Array.isArray(swaps)||!chosen.length&&!swaps.length||
    swaps.length>(memory?.limit||0)||sorcery&&!available.sorcery)return false
  let preparation
  if(swaps.length){
    const {group,pool}=memory
    preparation=group.selected.map(s=>s.id)
    for(const pair of swaps){
      const index=group.selected.findIndex(s=>s.id===pair?.from)
      if(index<0||preparation[index]!==pair.from||preparation.includes(pair.to)||!pool.some(s=>s.id===pair.to))return false
      preparation[index]=pair.to
    }
  }
  const costs=new Map(),restored=new Map()
  for(const row of chosen){
    const option=available.options.find(o=>o.r.key===row?.source)
    const pool=option?.pools.find(p=>p.key===row.pool)
    if(!pool||!Number.isInteger(row.count)||row.count<=0)return false
    const cost=(costs.get(option.r)||0)+(option.focus?1:pool.level)*row.count
    const total=(restored.get(pool)||0)+row.count
    if(cost>option.limit||total>pool.max-pool.left)return false
    costs.set(option.r,cost)
    restored.set(pool,total)
  }
  const wizard=[...costs.keys()].some(r=>r.job==='wizard'&&r.action==='slotRecovery')
  return {costs,restored,preparation,group:memory?.group,grimoire:grimoire&&available.grimoire,
    healing:wizard&&h.damage?d.magicGear.scarlet:undefined}
}
export function recoverSlots(h,chosen,options={},roll=dice){
  const d=calculate(h),plan=slotRecoveryPlan(h,d,chosen,options)
  if(!plan)return false
  const {costs,restored,preparation,group,grimoire,healing}=plan
  let heal=0
  if(healing){
    const dice=[roll(6),roll(6)]
    if(dice.some(n=>!Number.isInteger(n)||n<1||n>6))return false
    heal=dice[0]+dice[1]+healing.bonus
  }
  if(preparation){
    const tome=d.magic.groups.find(g=>g.book)
    h.picks[tome.key]=[...wizardPages(h,tome)]
    keepWizardChoices(h,d.magic)
    h.picks[group.key]=preparation
  }
  rest(h,d,false,options.sorcery)
  if(heal)changeHitPoints(h,d,heal)
  for(const r of costs.keys()){
    // Mystic Focus uses unspent points before the rest refills the entire pool.
    if(r.action==='focus')continue
    spend(h,r)
    if(grimoire&&r.job==='wizard')h.exhaustion=Math.max(0,h.exhaustion-1)
    if(r.job==='wizard'){
      const song=d.resources.find(pool=>pool.article==='class/wizard#feature.bladesinger.bladesong')
      if(song&&song.left<song.max)spend(h,song,-1)
    }
  }
  for(const [pool,count] of restored)spend(h,pool,-count)
  return true
}
export function craftItem(h,action,options={},roll=dice){
  const d=calculate(h)
  // Shelter is recorded at 0 HP, before applying the replacement hit points.
  const shelter=action==='destroyOwn'&&d.crafted.levels.atlas>=15&&h.damage===d.hp
  if(isDead(h,d)||!shelter&&(h.damage===d.hp||d.conditions.has('incapacitated')))return
  return changeCrafted(h,d,action,options,roll,spend)
}

export function replicate(h,action,options={}){
  const d=calculate(h)
  if(!d.replicas)return
  if(!['suggest','plan','remove','charge'].includes(action)&&
    (isDead(h,d)||action!=='save'&&(h.damage>=d.hp||d.conditions.has('incapacitated'))))return
  const result=changeReplica(h,d,action,options,spend)
  if(result?.hp){
    const after=calculate(h)
    setHitPoints(h,after,result.hp)
    return 'Обман смерти · '+(after.hp-h.damage)+' хитов.'
  }
  if(result?.attune&&!changeMagicItem(h,result.attune,'attune'))return result.message+' · Настройка недоступна.'
  return result?.message||result
}

export function rest(h,d,long,recover=false,tireless=false){
  if(isDead(h,d)||tireless&&(!long||!(h.effects.potionTireless>=2400)))return
  delete h.choices.thirdEye
  delete h.spent.rageSave
  restCrafted(h,d,long)
  if(!d.classic)restAzeroth(h,long)
  restReplicas(h,d,long)
  for(const item of [...h.magicItems,...h.replicas.items])if(item.usedPowers?.includes('unknown'))
    changeItemPower(book.get(item.key),item,'resetPowers','short')
  tickEffects(h,long?tireless?2400:4800:600,long)
  if(long){h.beastForm=null;restCompanions(h,d)}
  const peak=d.counts.pugilist===20
  if(long){
    stopFocus(h)
    h.summons=h.summons.filter(s=>!s.wildCompanion)
    h.createdSlots=[]
    h.wildSlots=[]
    const intervention=d.resources.find(r=>r.action==='intervention')
    const wait=intervention&&h.spent[intervention.key]
    for(let i=0;i<3;i++)delete h.choices['portent'+i]
    h.spent=Object.fromEntries(d.resources.filter(r=>r.reset==='manual'&&h.spent[r.key]).map(r=>[r.key,h.spent[r.key]]))
    if(wait>1)h.spent[intervention.key]=wait-1
    if(d.resources.some(r=>r.key==='soulTrinkets'))h.trinkets=Math.max(2,h.trinkets)
    h.damage=h.temp=h.deathSuccesses=h.deathFails=0
    delete h.choices.armorField
    h.exhaustion=peak?0:Math.max(0,h.exhaustion-1)
    celestialTemp(h,d)
    return
  }
  celestialTemp(h,d)
  if(peak)changeHitPoints(h,d,40)
  if(d.counts.ranger>=10)h.exhaustion=Math.max(0,h.exhaustion-1)
  const recovery=d.resources.find(r=>r.key.endsWith('sorceryRecovery'))
  if(recover&&recovery?.left){
    const points=d.resources.find(r=>r.action==='points')
    if(points&&points.left<points.max){
      h.spent[points.key]=Math.max(0,points.max-points.left-Math.floor(d.counts.sorcerer/2))
      h.spent[recovery.key]=1
    }
  }
  for(const res of d.resources){
    if(res.reset==='short') h.spent[res.key]=0
    if(res.reset==='one') h.spent[res.key]=Math.max(0,res.max-res.left-1)
  }
}
