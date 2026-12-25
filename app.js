import * as dictionary from './pf2-dictionary.js'
import {classes, backgrounds, equipment} from './catalog.js'
import {readEncounter,nextCombatant,advanceBastion,bastionOrders,pfEnemy} from './dnd-table.js'
import {jobFor,jobCatalog,raceCatalog,wowJobs,wowFolk,toggleWarcraft} from './dnd-career.js'
import {readFaces,faceRoller} from './dnd-dice.js'
import {heroSpell,spellRolls,hasSpellRolls} from './dnd-spells.js'
import {setCustomSpell,deathSave,needsDeathSave,setCondition} from './rules.js'
import {customBackground,campaignReward,featAvailable,castingOptions,castSpell,convertSorcery,useClassPower,resolveFocus,recoverSlots,changeLevel} from './rules.js'
import {stopFocus,timedSpell,spellEffects,extraDamage,readBuff,buffKey,buffDuration,endInvisibility} from './dnd-session.js'
import {activeSummon,summonSpells,summonPreset,spiritPreset,summonStats,changeSummonHP,saveSummon} from './dnd-summons.js'
import {damageAfter,damageTypes,durations,tickEffects} from './dnd-effects.js'
import {changeMagicItem,changeSpell,createHero, calculate, rest, dice, sign, rollStat, randomName, clamp, abilities, standard, scoreChoices, shopPrice, d20Test, damageRoll, coinLabels, coinValue, proficiencyOptions, skillLabel, setHitPoints, changeHitPoints} from './rules.js'
import * as view from './views.js'
import {importFile, readNative, toLss} from './lss.js'
import {kinds,configurePartner,changePartnerHealth,partnerInfo,partnerChecks,chooseMember} from './pf2-companions.js'
import {runeForm,applyRunes,editRuneForm} from './pf2-discipline-views.js'
import {partnerForm,partnerInputs,filterFamiliar,refreshPartner,searchAnimals} from './pf2-companion-views.js'
import {changePlan} from './pf2-combat.js'
import {loreChoice} from './pf2-training.js'
import {membershipConflict,eventConflict} from './pf2-membership.js'
import {sheetHero,sheetRoll,adjustSheet} from './pf2-sheet.js'
import {isPF,createPF,calculatePF,editPF,packPF,recordCampaignFeat,beginDay,endEncounter,takeBreak,heroRecovery,normalizePF,takePartnerAction,takeAction,castPF,undoAction,nextTurn,healthPF,recoverPF,applyRecovery,recoveryDC,degrees,moveArchetypes,setPFCondition} from './pf2.js'
import {invest} from './pf2-wear.js'
import {selectSpell,refocus} from './pf2-magic.js'
import {rollDailyGifts} from './pf2-innate.js'
import {spellPicker,filterSpells,rankPreview} from './pf2-magic-views.js'
import * as pfView from './pf2-views.js'
import {isRed,bankTransfer,roles,roleLabel,createRed,calculateRed,toggleFreeStats,changeRedHealth,changeRedHumanity} from './red.js'
import {askRedCheck,spendLuck} from './red-check.js'
import * as redView from './red-views.js'
import {captureRedView,restoreRedView,selectRedPage,changeHitZone,sheetHit} from './red-sheet.js'
import {kitItem} from './red-market.js'
import {changePurchase,changeBackpack,equipBackpack,unequipBackpack,grantedOnly,buyOutfit,repairArmor,toggleGlove,toggleChair,toggleFrame,toggleTechSlot,writeOff} from './red-gear.js'
import {useBlackItem} from './red-black-actions.js'
import {shop,backpackShop,refreshShop,receipt,installedZone,blackCyberAction,stepOutfit,outfitKeys} from './red-gear-views.js'
import {changeFbc} from './red-fbc-views.js'
import {clampReserve} from './red-fbc.js'
import {changeTraining,toggleDrug,attackBase,roleCheck} from './red-abilities.js'
import {rollInitiative,callBackup,publishStory} from './red-ability-views.js'
import {netLimit} from './red-role-tables.js'
import {changeCustom} from './red-custom-views.js'
import {openJournal} from './red-journal-views.js'
import {changeLife} from './red-lifepath-views.js'
import {changeTeam} from './red-team.js'
import {updateMember} from './red-team-views.js'
import {changeFleet} from './red-fleet.js'
import {garageAction,filterGarage} from './red-garage-views.js'
import {syncTrauma} from './red-trauma.js'
import {changeTrauma,pendingTraumaLinks} from './red-trauma-views.js'
import {changeTarot,tarotView} from './red-tarot-views.js'
import {changePet} from './red-pet-views.js'
import {changeAgent,saveProfile} from './red-agent-views.js'
import {changeReputation} from './red-reputation-views.js'
import {changeWorkshop} from './red-workshop-views.js'
import {openTemplate} from './red-template-views.js'
import {changeAcpa} from './red-acpa-views.js'
import {missionPurchase} from './red-missions.js'
import {changeMission,chargeCheck} from './red-mission-views.js'
import {changeStreet} from './red-street-views.js'
import {changeAdvancement} from './red-advancement-views.js'
import {chooseMartialForm} from './red-advancement.js'
import {changeHousing} from './red-housing-views.js'
import {changeGun} from './red-gun-views.js'
import {changeHQ} from './red-hq-views.js'
import {changeChase} from './red-chase-views.js'
import {changeUpkeep} from './red-upkeep-views.js'
import {changeElf} from './red-elf-views.js'
import {spentLimit} from './red-hq.js'
import {changeTherapy} from './red-therapy-views.js'
import {changeMartial} from './red-martial-views.js'
import {changeMountRoll} from './red-mount-views.js'
import {consumeShot,planShot,reload,selectGun,recoverArrows,combatWeapon} from './red-ammo.js'
import {rollDamage as rollRedDamage,readDodge,readAim,readShotOptions,snagItem,shotResult,smartRetry,useBlackWeapon} from './red-ammo-views.js'
import {newNetTurn} from './red-net.js'
import {changeNet,rollInterface} from './red-net-views.js'
import {cropPortrait} from './portrait.js'
import {redPdfExport,redPdfOptions} from './red-pdf-export.js'
import {changeEdge} from './red-edgerunner-views.js'
import {changeScript} from './red-script-views.js'
import {changeEdgeLife} from './red-edgerunner-life.js'
import {setChromeUpgrade} from './red-edgerunner-cyber.js'
import {pfGuide} from './pf2-base.js'
import {book,dndGuide,redGuide,entryFor,guideFor, ALL, SAVED, findEntries} from './book.js'
import {prepareRedGuide} from './red-guide.js'

const $=id=>document.getElementById(id)
const {icon, button, ib, esc, nameOf}=view
const android=location.origin==='https://appassets.androidplatform.net'&&window.ForgeAndroid
const desktop=location.origin==='https://forge.example'&&!!window.chrome?.webview
const localApp=!!android||desktop
const modal=$('modal')
const crop=$('crop')
const guide=$('guide')
const reader=$('reader')
const prefix='forge24.v1.'
function storedKeys(name,book){
  try{
    const keys=JSON.parse(localStorage.getItem(prefix+name))
    if(Array.isArray(keys))return [...new Set(keys.filter(k=>book.has(k)))]
  }catch{}
  return []
}
const shelves=new Map()
function loadShelf(catalog){
  const scope=catalog===pfGuide?'pf2e.':catalog===redGuide?'red.':''
  const saved=new Set(storedKeys(scope+'bookmarks',catalog.book))
  const recent=storedKeys(scope+'recent',catalog.book).slice(0,3)
  shelves.set(catalog,{catalog,scope,saved,recent})
}
loadShelf(dndGuide)
$('pfLoading').oncancel=e=>e.preventDefault()
async function loadPathfinder(resume){
  const loading=$('pfLoading')
  if(loading.open)return
  loading.showModal()
  try{
    await import('./pf2-book.js')
    loadShelf(pfGuide)
  }catch{
    loading.close()
    show('Справочник недоступен','<p>Не удалось загрузить данные Pathfinder. Проверьте сеть и обновите страницу. Сохранения не изменены.</p>'+button('reloadSite','Обновить','refresh-cw'))
    return
  }
  if(!loading.open)return
  loading.close()
  return resume()
}
let ref=shelves.get(dndGuide)
const trail=[]
// Brief, non-interactive preview. A tap or click always opens the full reader.
const peek=$('peek')
let previewTimer
function hidePreview(){
  clearTimeout(previewTimer)
  if(peek.hidePopover&&!peek.hidden){
    peek.hidePopover()
    peek.hidden=true
  }
}
function previewLink(e){
  if(!peek.showPopover||e.pointerType==='touch')return
  const link=e.target.closest('[data-action=read]')
  if(!link||link.closest('#reader')||link.contains(e.relatedTarget))return
  if(e.type==='focusin'&&!link.matches(':focus-visible'))return
  hidePreview()
  previewTimer=setTimeout(()=>{
    if(!link.isConnected||reader.open)return
    peek.innerHTML=view.previewArticle(link.dataset.value)
    peek.hidden=false
    peek.showPopover()
    const r=link.getBoundingClientRect(),gap=10
    const below=r.bottom+gap
    peek.style.left=Math.max(gap,Math.min(innerWidth-peek.offsetWidth-gap,r.left))+'px'
    peek.style.top=(below+peek.offsetHeight<innerHeight?below:Math.max(gap,r.top-peek.offsetHeight-gap))+'px'
  },300)
}
document.addEventListener('pointerover',previewLink)
document.addEventListener('focusin',previewLink)
document.addEventListener('pointerout',e=>{
  const link=e.target.closest('[data-action=read]')
  if(link&&!link.contains(e.relatedTarget))hidePreview()
})
document.addEventListener('focusout',hidePreview)
document.addEventListener('scroll',hidePreview,true)
document.addEventListener('pointerdown',hidePreview)
document.addEventListener('keydown',e=>{
  hidePreview()
  if(e.key!=='/'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.matches('input,textarea,select,[contenteditable]')||modal.open||reader.open||crop.open)return
  e.preventDefault()
  if(!guide.open)$('nav').querySelector('[data-action=reference]').click()
  $('refQuery')?.focus()
})
reader.addEventListener('close',()=>{
  trail.length=0
  if(guide.open&&$('recent')){
    const group=document.activeElement.closest('#recent,#favorites')
    const focused=group&&document.activeElement.dataset.value
    $('favorites').innerHTML=view.favoriteArticles(ref.saved)
    $('recent').innerHTML=view.recentArticles(ref.recent)
    if(focused) [...group.querySelectorAll('button')].find(b=>b.dataset.value===focused)?.focus({preventScroll:true})
  }
})
const readerPanes=()=>[...reader.querySelectorAll('.readerPages,.readerBody,.related,.tableScroll')]
function refreshMagicItem(key,action){
  render()
  const tools=reader.querySelector('.magicReader')
  if(!reader.open||reader.dataset.key!==key||!tools)return
  tools.innerHTML=view.magicReaderTools(entryFor(key),h.refs.includes(key),d)
  const next=action==='take'?'equip':action
  tools.querySelector('[data-action="'+next+'"]'+(action.endsWith('Bonus')?'[aria-pressed=true]':''))?.focus({preventScroll:true})
}
const readerLinks=(key,rank)=>[...reader.querySelectorAll('[data-action=read]')].filter(el=>
  el.dataset.value===key&&el.dataset.magicRank===rank)
function readArticle(key,previous,rank,origin){
  const shelf=shelves.get(guideFor(key))
  shelf.recent=[key,...shelf.recent.filter(k=>k!==key)].slice(0,3)
  try{localStorage.setItem(prefix+shelf.scope+'recent',JSON.stringify(shelf.recent))}catch{}
  if(reader.open&&!previous){
    const scroll=readerPanes().map(el=>[el.scrollLeft,el.scrollTop])
    const childRank=Number.isInteger(rank)?String(rank):undefined
    // The same sense can have separate precise and imprecise ranges.
    const occurrence=readerLinks(key,childRank).indexOf(origin)
    const variants=Array.from(reader.querySelectorAll('.pfCastVariant'),el=>el.open)
    const dragonQuery=reader.querySelector('[data-search=pfDragons]')?.value
    trail.push({key:reader.dataset.key,scroll,expanded:reader.querySelector('details')?.open,variants,child:key,dragonQuery,
      childRank,occurrence,rank:Number($('pfRankPreview')?.value??reader.dataset.spellRank)})
  }
  reader.dataset.key=key
  // Spells without a heightening table can still have an explicit item rank.
  const spellRank=previous?.rank??rank
  if(Number.isInteger(spellRank))reader.dataset.spellRank=String(spellRank)
  else delete reader.dataset.spellRank
  const sameSystem=h&&!isRed(h)&&shelf.catalog===activeGuide()
  const level=isPF(h)?(key==='pf/class/'+h.profession||[11,13].includes(entryFor(key)?.type)?h.level:undefined):d?.jobs?.find(j=>key==='class/'+j.id)?.levels
  reader.innerHTML=view.article(key,trail.at(-1),shelf.saved.has(key),level,sameSystem?h.refs.includes(key):undefined,h?.magicItems?.some(m=>m.key===key),sameSystem?d:undefined,spellRank,sameSystem&&h.wow&&!modal.open)
  dictionary.localDescription(entryFor(key),$('pfLocal'))
  const dragonSearch=reader.querySelector('[data-search=pfDragons]')
  if(dragonSearch){
    dragonSearch.value=previous?.dragonQuery??''
    pfView.filterDragons(dragonSearch,!previous&&h?.dragon)
  }
  if(!reader.open)reader.showModal()
  if(previous?.expanded===false)reader.querySelector('details').open=false
  if(previous?.variants.length)reader.querySelectorAll('.pfCastVariant').forEach((el,i)=>el.open=previous.variants[i])
  const jump=reader.querySelector('[data-action=readRelated]')
  if(jump){
    const pages=reader.querySelector('.readerPages')
    const links=pages.querySelector('.related')
    const label=jump.textContent
    // At narrow widths the list follows the text in the same scroll pane.
    pages.onscroll=()=>{
      const end=pages.scrollHeight-pages.clientHeight
      const atList=pages.scrollTop>0&&(pages.scrollTop>=end-1||links.getBoundingClientRect().top<=pages.getBoundingClientRect().top+1)
      const action=atList?'readStart':'readRelated'
      if(action===jump.dataset.action)return
      jump.dataset.action=action
      const title=atList?'К описанию':label
      jump.querySelector('span').textContent=title
      jump.setAttribute('aria-label',title)
    }
  }
  const child=previous&&readerLinks(previous.child,previous.childRank)[previous.occurrence]
  const focus=child||$('articleName')
  focus.focus({preventScroll:true})
  if(previous)readerPanes().forEach((el,i)=>el.scrollTo(...previous.scroll[i]))
  else{
    const row=reader.querySelector('tr[aria-current]')
    if(row){
      const pane=row.closest('.tableScroll')
      if(row.getBoundingClientRect().bottom>pane.getBoundingClientRect().bottom)
        pane.scrollTop=row.getBoundingClientRect().top-pane.getBoundingClientRect().top-pane.clientHeight/2
    }
  }
}
async function dictionaryDialog(){
  let loaded=false
  try{loaded=await dictionary.active()}catch{}
  show('Личный словарь PF2R',`<p>Встроенные карточки хранят игровые параметры и памятки. Подключите свой файл PF2R, чтобы читать доступные развёрнутые описания прямо в карточках без сети.</p>
    <p>Скачайте <a href="${dictionary.download}" target="_blank" rel="noopener noreferrer">PF2R 2.2.3 с GitLab</a> и выберите ZIP без распаковки. Файл останется на этом устройстве. В JSON героев он не попадёт.</p>
    <p>Перевод подготовили Doctor и участники PF2R. Доступно описаний · ${[...pfGuide.book.values()].filter(e=>e.hasText).length.toLocaleString('ru')}. Словарь подключается отдельно в каждом браузере и приложении.</p>
    <p role="status" id="dictStatus">${loaded?'Подключён PF2R 2.2.3':'Словарь не подключён'}</p>
    <div class="row wrapRow">${button('pfChooseDictionary','Выбрать ZIP','upload','primary')}${loaded?button('pfDropDictionary','Отключить и удалить','','plain'):''}</div>`)
}
async function setDictionary(file){
  const status=$('dictStatus')
  if(!status)return
  const buttons=modal.querySelectorAll('[data-action^=pf]')
  buttons.forEach(b=>b.disabled=true)
  status.textContent='Проверяю локальный файл…'
  try{
    await dictionary.install(file)
    if(reader.open){
      const local=$('pfLocal')
      local?.replaceChildren()
      dictionary.localDescription(entryFor(reader.dataset.key),local)
    }
    if(status.isConnected)await dictionaryDialog()
  }catch(err){
    status.textContent=err.name==='Error'?err.message:'Не удалось сохранить словарь. Проверьте свободное место и версию браузера.'
  }finally{buttons.forEach(b=>b.disabled=false)}
}
$('pfZip').onchange=e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(file)setDictionary(file)
}
let wow=false
try{wow=localStorage.getItem(prefix+'wow')==='1'}catch{}
let pfScope='player'
let refType=ALL
const batch=48
let refObserver
function showEntries(results,matches,count,query){
  const mount=$('refFilters').querySelector('[data-ref-filter="heartMount"],[data-ref-filter="mount"]')?.value
  function append(size){
    const start=results.childElementCount
    const rows=matches.slice(start,start+size)
    results.insertAdjacentHTML('beforeend',view.referenceRows(rows,ref.saved,mount,query))
    if(start+rows.length<matches.length)refObserver.observe(results.lastElementChild)
  }
  if(matches.length>count){
    // Watch the last actual row so the two-column grid needs no extra cell.
    refObserver=new IntersectionObserver((entries,observer)=>{
      if(observer!==refObserver||!guide.open)return
      if(!entries.some(e=>e.isIntersecting&&e.target===results.lastElementChild))return
      observer.disconnect()
      append(batch)
    },{root:results,rootMargin:'0px 0px 400px'})
  }
  append(count)
}
function stopEntries(){
  refObserver?.disconnect()
  refObserver=null
}
function updateGuide(count=batch){
  stopEntries()
  const query=$('refQuery').value.trim()
  const home=refType===ALL&&!query
  const results=$('refResults')
  guide.classList.toggle('home',home)
  $('guideTitle').innerHTML=view.guideTitle(refType,home,ref.catalog)
  guide.querySelector('[data-action=clearRef]').hidden=!$('refQuery').value
  const filter={}
  if(ref.catalog===pfGuide&&refType===ALL&&query)filter.scope=pfScope==='player'?'Игрокам':'Ведущему'
  for(const select of $('refFilters').querySelectorAll('select')){
    filter[select.dataset.refFilter]=select.value
    select.classList.toggle('filtered',!!select.value)
  }
  const matches=home?[]:findEntries(refType,query,filter,ref.saved,ref.catalog,wow)
  $('refCount').textContent=view.articleCount(home?ref.catalog.book.size:matches.length)
  if(ref.catalog===pfGuide&&refType===ALL){
    const count=pfGuide[pfScope].reduce((n,i)=>n+pfGuide.sectionCounts[i],0)
    if(home)$('refCount').textContent=view.articleCount(count)
    $('refQuery').placeholder=pfScope==='player'?'Поиск для игрока':'Поиск для ведущего'
    $('refQuery').setAttribute('aria-label',$('refQuery').placeholder)
    $('refFilters').innerHTML=home?'':view.scopeButtons(pfScope)
  }
  results.scrollTop=0
  results.innerHTML=''
  if(home)results.innerHTML=view.referenceHome(ref.recent,ref.saved,ref.catalog,pfScope,wow)
  else if(matches.length)showEntries(results,matches,count,query)
  else results.innerHTML=view.noResults(refType,query,refType===SAVED&&!ref.saved.size)
}
function section(type,clear=false){
  refType=type
  if(ref.catalog===pfGuide&&type>=0)pfScope=pfGuide.gm.includes(type)?'gm':'player'
  const input=$('refQuery')
  if(clear)input.value=''
  input.placeholder=type===ALL?'Поиск по всем разделам':type===SAVED?'Поиск в закладках':'Поиск в разделе'
  input.setAttribute('aria-label',input.placeholder)
  $('refFilters').innerHTML=view.referenceFilters(type,ref.catalog)
  guide.querySelector('[data-action=refSaved]').hidden=type===SAVED
  updateGuide()
  if(guide.open){
    const focus=matchMedia('(pointer:fine)').matches?input:$('refSection')||guide.querySelector('[data-action=refSaved]')
    focus.focus({preventScroll:true})
  }
}
function openGuide(catalog,type=ALL){
  if(catalog===pfGuide&&!shelves.has(catalog))return loadPathfinder(()=>openGuide(catalog,type))
  if(catalog===redGuide&&!shelves.has(catalog))loadShelf(prepareRedGuide())
  ref=shelves.get(catalog)
  guide.classList.toggle('redBook',catalog===redGuide)
  guide.innerHTML=view.reference(catalog===pfGuide?'pf2e':catalog===redGuide?'red':'dnd5e24')
  section(type,true)
  if(!guide.open)guide.showModal()
  if(matchMedia('(pointer:fine)').matches)$('refQuery').focus()
}
function toggleBookmark(key){
  const {saved,scope}=shelves.get(guideFor(key))
  const adding=!saved.has(key)
  if(adding)saved.add(key)
  else saved.delete(key)
  try{localStorage.setItem(prefix+scope+'bookmarks',JSON.stringify([...saved]))}
  catch{alert('Изменения закладок доступны до закрытия страницы. Хранилище недоступно.')}
  for(const btn of document.querySelectorAll('[data-action=bookmark]')){
    if(btn.dataset.value!==key)continue
    btn.setAttribute('aria-pressed',adding)
    btn.title=view.bookmarkTitle(entryFor(key),adding)
    btn.setAttribute('aria-label',btn.title)
  }
  if(guide.open&&refType===SAVED){
    const results=$('refResults')
    const scroll=results.scrollTop
    updateGuide(Math.max(batch,results.childElementCount))
    results.scrollTop=scroll
    if(!reader.open)$('refSection').focus({preventScroll:true})
  }
}
guide.addEventListener('keydown',e=>{
  if(e.target.id!=='refQuery'||e.isComposing)return
  if(e.key==='Enter'||e.key==='ArrowDown'){
    const first=$('refResults').querySelector('[data-action=read]')
    if(!first||guide.classList.contains('home'))return
    e.preventDefault()
    first.focus()
    if(e.key==='Enter')first.click()
  }
})
guide.addEventListener('close',()=>{
  if(guide.open)return
  stopEntries()
  guide.replaceChildren()
})
const heroes=new Map()
let current, h, system, screenView, d, timer, memoryOnly=false
const ui={step:0,builderStep:0,filter:0,query:'',queryFilter:'',group:''}

function toast(msg){
  $('toast').textContent=msg
  $('toast').classList.add('visible')
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').classList.remove('visible'),3200)
}
function save(){
  heroes.set(current,h)
  try {
    localStorage.setItem(prefix+current,JSON.stringify(h))
    localStorage.setItem(prefix+'active',current)
    localStorage.setItem(prefix+'last.'+system,current)
    localStorage.setItem(prefix+'system',system)
    memoryOnly=false
  } catch {memoryOnly=true}
  $('status').innerHTML=memoryOnly?icon('cloud-off',16)+'Не сохранено · скачайте JSON':icon('cloud-check',17)+(localApp?'Сохранено на устройстве':'Сохранено в браузере')
}
const lastHeroes=new Map(),positions=new Map()
const systemOf=hero=>isRed(hero)?'red':isPF(hero)?'pf2e':'dnd5e24'
const activeGuide=()=>system==='pf2e'?pfGuide:system==='red'?redGuide:dndGuide
const siteTitle=document.title
function setSystem(key){
  system=key
  const red=key==='red',mark=red?'./assets/red-mark.svg':'./assets/mark.svg'
  document.documentElement.dataset.system=key
  document.title=red?'Cyberpunk RED · Кузница героев':siteTitle
  document.querySelector('meta[name=theme-color]').content=red?'#0a0b0e':'#0c1019'
  document.querySelector('link[rel=icon]').href=mark
  document.querySelector('.brand img').src=mark
  $('system').innerHTML=view.systemSwitch(key)
}
function lastInSystem(key){
  const id=lastHeroes.get(key)
  if(heroes.has(id)&&systemOf(heroes.get(id))===key)return id
  return [...heroes.keys()].find(k=>systemOf(heroes.get(k))===key)
}
function switchSystem(key,{home=false}={}){
  if(key==='pf2e'&&!shelves.has(pfGuide))return loadPathfinder(()=>switchSystem(key,{home}))
  if(current&&h)positions.set(current,{step:ui.step,builder:ui.builderStep})
  const id=lastInSystem(key)
  if(id&&!home){
    const pos=positions.get(id)
    use(id,null,pos?.step??(ui.step===8?8:0))
    if(pos)ui.builderStep=pos.builder
    return
  }
  setSystem(key)
  current=h=d=null
  ui.step=ui.builderStep=0
  modal.close()
  try{localStorage.setItem(prefix+'system',key)}catch{}
  const pf=key==='pf2e'
  document.querySelector('main').classList.remove('playing')
  document.querySelector('main').classList.add('noHero')
  $('nav').innerHTML=view.topNav()
  $('steps').replaceChildren()
  $('summary').replaceChildren()
  const hero=heroes.get(id)
  $('editor').innerHTML=key==='red'?redView.emptySystem(hero):view.emptySystem(pf,activeGuide(),hero)
  window.scrollTo(0,0)
}
function start(){
  try{
    for(const k of Object.keys(localStorage)){
      if(!k.startsWith(prefix)||!/^[a-f0-9-]{36}$/.test(k.slice(prefix.length))) continue
      try {heroes.set(k.slice(prefix.length),readNative(JSON.parse(localStorage.getItem(k))))}
      catch {toast('Повреждённое сохранение пропущено. Данные не удалены.')}
    }
    current=localStorage.getItem(prefix+'active')
    system=localStorage.getItem(prefix+'system')
    for(const key of Object.keys(view.systemNames))lastHeroes.set(key,localStorage.getItem(prefix+'last.'+key))
  }catch{memoryOnly=true}
  $('nav').innerHTML=view.topNav()
  $('actions').innerHTML=view.topActions()
  if(Object.hasOwn(view.systemNames,system)&&(!heroes.has(current)||systemOf(heroes.get(current))!==system))return switchSystem(system)
  let resume=false
  try{resume=heroes.has(current)&&sessionStorage.getItem(prefix+'sheet')===current}catch{}
  use(heroes.has(current)?current:heroes.keys().next().value,null,resume?8:0)
}
function use(id,hero,step=0){
  if(isPF(hero||heroes.get(id))&&!shelves.has(pfGuide))return loadPathfinder(()=>use(id,hero,step))
  current=id||crypto.randomUUID()
  h=hero||heroes.get(current)||createHero()
  setSystem(systemOf(h))
  lastHeroes.set(system,current)
  document.querySelector('main').classList.remove('noHero')
  screenView=isRed(h)?redView:isPF(h)?pfView:view
  ui.pfAssist=false
  if(isPF(h))try{ui.pfAssist=localStorage.getItem(prefix+'pfAssist.'+current)==='1'}catch{}
  ui.builderStep=0
  clearBackgroundFilters()
  ui.filter=screenView===view&&raceCatalog(h)!==wowFolk&&h.race>=10?1:0
  go(step)
}
function renderSheetNav(keepView){
  const nav=screenView.sheetNav(h,d,ui)
  const links=keepView&&$('jumpLinks')
  if(!links){
    $('steps').innerHTML=nav
    return
  }
  // Committing HP on blur happens between pointerdown and click. Keep the
  // actual buttons mounted so the first press reaches its destination.
  const next=document.createElement('template')
  next.innerHTML=nav
  const jumps=next.content.querySelector('#jumpLinks')
  if(links.textContent!==jumps.textContent)links.replaceChildren(...jumps.childNodes)
  const buttons=$('steps').querySelectorAll('.quickHp button')
  next.content.querySelectorAll('.quickHp button').forEach((btn,i)=>{
    buttons[i].disabled=btn.disabled
    if(btn.querySelector('span')){
      buttons[i].querySelector('span').textContent=btn.textContent
      buttons[i].setAttribute('aria-label',btn.getAttribute('aria-label'))
    }
  })
}
function render(keepView=true,redSource){
  hidePreview()
  const search=keepView&&$('editor').querySelector('[data-search=folk]')
  const redDraft=keepView&&isRed(h)&&captureRedView($('editor'),redSource)
  const jump=keepView&&$('editor').querySelector('.jumpTarget')?.dataset.part
  const picker=keepView&&$('editor').querySelector('.statePicker[open] .statePanel')
  const ranksClosed=keepView&&ui.step===4&&$('editor').querySelector('.pfSkillPoints:not([open])')
  const panelScroll=picker?.scrollTop
  const folk=search&&{query:search.value,rarity:$('pfRarity').value,scroll:$('editor').querySelector('.pfGallery').scrollTop}
  const scroll=$('results')?.scrollTop||0
  const side=keepView?($('jumpLinks')||$('steps')).scrollLeft:0
  d=isRed(h)?calculateRed(h):isPF(h)?calculatePF(ui.pfAssist?h:sheetHero(h)):calculate(h)
  if(h.coins&&d.coins!==h.coins)h.coins=null
  const playing=ui.step===8
  if(playing)renderSheetNav(keepView)
  else $('steps').innerHTML=screenView===view?view.stepNav(ui.step):screenView.stepNav(ui.step,d)
  const strip=$('jumpLinks')||$('steps')
  strip.scrollLeft=side
  $('editor').innerHTML=screenView.editor(h,d,ui)
  if(ranksClosed)$('editor').querySelector('.pfSkillPoints')?.removeAttribute('open')
  if(isRed(h)&&ui.step===2)redView.initSkillEditor($('editor'),h,d,redDraft?.skillEditor,{save,render,key:prefix+'redSkills.'+current})
  if(playing&&isRed(h)){
    document.querySelector('.intro h1').innerHTML=redView.sheetTitle(h)
    redView.initSkillList($('editor'),prefix+'redSkills.'+current,keepView)
    const page=redDraft?.page
    selectRedPage($('editor').querySelector('.redSheet'),$('jumpLinks'),page?.tab||'top',page?.bag,page?.scroll)
  }
  if(redDraft)restoreRedView($('editor'),redDraft,h,d)
  if(jump)markPart(jump)
  if(picker){
    const details=$('editor').querySelector('.statePicker')
    details.open=true
    details.querySelector('.statePanel').scrollTop=panelScroll
  }
  if(folk&&$('pfRarity')){
    $('editor').querySelector('[data-search=folk]').value=folk.query
    $('pfRarity').value=folk.rarity
    if(folk.query||folk.rarity)pfView.filterProfiles($('editor'))
    $('editor').querySelector('.pfGallery').scrollTop=folk.scroll
  }
  $('summary').innerHTML=playing?'':screenView.summary(h,d)
  if($('results')) $('results').scrollTop=scroll
  save()
}
function clearSearch(){ui.query=ui.queryFilter=ui.spellClass=ui.spellLevel=''}
function clearBackgroundFilters(){ui.world=ui.bgStat=ui.bgSkill=ui.bgFeat=''}
function go(step,group=''){
  if(!h)return switchSystem(system)
  modal.close()
  ui.step=step
  const playing=step===8
  if(!playing)ui.builderStep=step
  try{
    if(playing)sessionStorage.setItem(prefix+'sheet',current)
    else sessionStorage.removeItem(prefix+'sheet')
  }catch{}
  document.querySelector('main').classList.toggle('playing',playing)
  const heading=document.querySelector('.intro h1')
  if(isRed(h))heading.innerHTML='Cyberpunk <em>RED</em>'
  else heading.textContent=isPF(h)?(playing?'Лист · PF2e':'Создание · PF2e'):(playing?'Лист персонажа':'Создание персонажа')
  $('steps').setAttribute('aria-label',playing?'Разделы листа':'Этапы создания')
  $('tools').innerHTML=isRed(h)?redView.introActions(playing):view.introActions(playing,isPF(h))
  for(const btn of $('nav').querySelectorAll('button')){
    const active=btn.dataset.action===(playing?'step':'builder')
    btn.classList.toggle('active',active)
    if(active)btn.setAttribute('aria-current','page')
    else btn.removeAttribute('aria-current')
  }
  ui.group=group
  clearSearch()
  render(false)
  window.scrollTo(0,0)
  const active=$('steps').querySelector('[aria-current]')
  if(active)$('steps').scrollLeft=active.offsetLeft-16
  else $('jumpLinks').scrollLeft=0
}
function markPart(key){
  const part=[...$('editor').querySelectorAll('[data-part]')].find(el=>el.dataset.part===key)
  $('editor').querySelector('.jumpTarget')?.classList.remove('jumpTarget')
  part?.classList.add('jumpTarget')
  for(const btn of $('steps').querySelectorAll('[data-action=jump]')){
    if(part&&btn.dataset.value===key)btn.setAttribute('aria-current','location')
    else btn.removeAttribute('aria-current')
  }
  return part
}
function jumpToPart(key){
  if(isRed(h))return openRedPart(key)
  const part=markPart(key)
  if(!part)return
  if(key==='states')part.querySelector('details').open=true
  const active=$('jumpLinks').querySelector('[aria-current]')
  if(active)active.scrollIntoView({block:'nearest',inline:'nearest'})
  part.tabIndex=-1
  part.focus({preventScroll:true})
  if(key==='top')window.scrollTo(0,0)
  else part.scrollIntoView({block:'start',inline:'nearest'})
}
function openRedPart(key){
  if(ui.step!==8)go(8)
  const sheet=$('editor').querySelector('.redSheet')
  const part=sheet?.querySelector('[data-part="'+CSS.escape(key)+'"]')
  if(!part)return
  const tab=part.closest('[data-page]').dataset.page
  selectRedPage(sheet,$('jumpLinks'),tab,part.closest('[data-bag-page]')?.dataset.bagPage)
  if(part.dataset.page){
    window.scrollTo(0,0)
    return
  }
  const details=part.matches('details')?part:tab==='extra'&&part.querySelector(':scope > details')
  if(details)details.open=true
  part.tabIndex=-1
  part.focus({preventScroll:true})
  part.scrollIntoView({block:'start'})
}
function changeState(target){
  const {action,value:key}=target.dataset
  const level=Number(target.closest('.stateChip')?.dataset.level)
  const value=action==='stateToggle'?Number(target.getAttribute('aria-pressed')!=='true'):
    action==='stateOff'?0:level+(action==='stateMore'?1:-1)
  const pending=['hpAmount','damageType','hpCritical','pfDamageType','pfCritical','pfWard','pfBlock']
    .map($).filter(Boolean)
  if(isPF(h))setPFCondition(h,key,value)
  else setCondition(h,key,value)
  render()
  for(const field of pending){
    const current=$(field.id)
    if(!current)continue
    if(field.type==='checkbox')current.checked=field.checked
    else current.value=field.value
  }
  const tracker=$('editor').querySelector('.stateTracker')
  const next=[...tracker.querySelectorAll('button')].find(b=>b.dataset.action===action&&b.dataset.value===key&&!b.disabled)
  const focus=next||tracker.querySelector('summary')
  focus.focus({preventScroll:true})
}
function show(title,body){
  modal.innerHTML=`<div class="between modalBar"><h2 id="modalName">${esc(title)}</h2>${ib('close','x','Закрыть')}</div><div class="modalBody">${body}</div>`
  if(!modal.open) modal.showModal()
  else modal.querySelector('[data-action=close]').focus({preventScroll:true})
}
function openCampaignAward(id,focus=true){
  const panel=$('pfAward').closest('.pfAwards')
  panel.open=true
  panel.innerHTML=pfView.campaignEditor(h,id)
  if(focus)$('pfAward').focus()
}
function showPartnerForm(kind){
  show(kinds[kind],partnerForm(h,d,kind))
  if(kind==='familiar')refreshPartner($('pfPartnerEdit'),h,d)
}
function advancePosition(row){
  const body=row.closest('.modalBody'),input=body.querySelector('[data-search=pfAdvance]')
  const filter=body.querySelector('[data-advance-filter]')
  return {slot:input.dataset.slot,key:row.dataset.advance,query:input.value,next:row.nextElementSibling?.dataset.advance,
    filter:filter.value,custom:filter.dataset.custom,kind:body.querySelector('[data-advance-kind]')?.value,
    offset:row.getBoundingClientRect().top-row.parentElement.getBoundingClientRect().top,scroll:body.scrollTop}
}
function finishRequirement(back=modal.querySelector('.modalBody')?.returnAdvance){
  const award=modal.querySelector('.modalBody')?.dataset.returnAward
  if(award&&$('pfAward')){
    modal.close()
    return openCampaignAward(award)
  }
  if(!back)return modal.close()
  show('Развитие героя',pfView.advancePicker(h,d,back.slot))
  const input=modal.querySelector('[data-search=pfAdvance]')
  if(!input)return modal.close()
  input.value=back.query
  const filter=modal.querySelector('[data-advance-filter]'),kind=modal.querySelector('[data-advance-kind]')
  filter.value=back.filter
  if(back.custom)filter.dataset.custom=back.custom
  if(kind&&back.kind&&[...kind.options].some(o=>o.value===back.kind))kind.value=back.kind
  const row=modal.querySelector('[data-advance="'+back.key+'"]')
  pfView.filterAdvances(input,row)
  if(row){
    // Eligibility changes the sort order. Keep the old neighbours until the next filter change.
    const list=row.parentElement
    const next=back.next?list.querySelector('[data-advance="'+back.next+'"]'):null
    if(row.nextElementSibling!==next&&(!back.next||next)){
      row.originalNext=row.nextElementSibling
      list.insertBefore(row,next)
    }
    input.parentElement.scrollTop=back.scroll
    list.scrollTop=row.getBoundingClientRect().top-list.getBoundingClientRect().top-back.offset
  }
  const target=row?.querySelector('[data-action="pfAdvance"]')||row?.querySelector('button')||input
  target.focus({preventScroll:true})
  target.scrollIntoView({block:'nearest'})
}
function dismissModal(){
  if(modal.querySelector('.redJournal')&&!modal.dispatchEvent(new Event('cancel',{cancelable:true})))return
  if(modal.querySelector('.modalBody')?.returnAdvance)return finishRequirement()
  const pack=modal.querySelector('.redShop[data-backpack][data-changed]')
  modal.close()
  if(pack){
    const page=pack.dataset.cyber==='true'?'implants':'gear'
    const panel=$('editor').querySelector(`[data-bag-page="${page}"] .redPack`)
    if(panel){
      const row=panel.querySelector(`[data-pack-key="${CSS.escape(pack.dataset.changed)}"]`)
      const focus=row?.querySelector('summary')||panel
      focus.focus({preventScroll:true})
      const destination=row||panel
      destination.scrollIntoView({block:'nearest'})
    }
  }
}
modal.addEventListener('cancel',e=>{
  if(modal.querySelector('.modalBody')?.returnAdvance){e.preventDefault();finishRequirement()}
})
let encounter,sceneBook,sceneKey
function selectScene(pf){
  const book=pf?pfGuide.book:dndGuide.book
  if(sceneBook===book)return
  sceneBook=book
  sceneKey=prefix+(pf?'pfEncounter':'encounter')
  let data
  try{data=JSON.parse(localStorage.getItem(sceneKey))}catch{}
  encounter=readEncounter(data,book)
}
function saveEncounter(){
  try{localStorage.setItem(sceneKey,JSON.stringify(encounter))}catch{toast('Не удалось сохранить сцену на устройстве')}
}
function showScene(){
  if(reader.open)reader.close()
  const scroll=modal.querySelector('.modalBody')?.scrollTop||0
  saveEncounter()
  show('Боевая сцена'+(sceneBook===pfGuide.book?' · PF2e':''),view.encounterView(encounter,sceneBook===pfGuide.book?sceneBook:null))
  modal.querySelector('.modalBody').scrollTop=scroll
}
function showBastion(){
  if(!h||isPF(h))return
  if(reader.open)reader.close()
  const scroll=modal.querySelector('.modalBody')?.scrollTop||0
  show('Бастион',view.bastionView(h))
  modal.querySelector('.modalBody').scrollTop=scroll
}
function download(lss=false){
  const json=JSON.stringify(lss?toLss(h):h,null,2)
  const name=nameOf(h).replace(/[\\/:*?"<>|]/g,'-')+(lss?' — Long Story Short.json':'.json')
  if(android)return android.postMessage(JSON.stringify({action:'export',name,json}))
  saveBlob(name,new Blob([json],{type:'application/json'}))
}
function saveBlob(name,blob){
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function deliverRedPdf(name,bytes,pages,print){
  if(!android&&!(desktop&&print)){
    if(print)return false
    saveBlob(name,new Blob([bytes],{type:'application/pdf'}))
    return true
  }
  if(bytes.length>8*1024*1024)throw Error('Размер PDF превышает 8 МБ. Уменьшите объём записей или скройте портрет.')
  let binary=''
  for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768))
  const base64=btoa(binary)
  if(android)android.postMessage(JSON.stringify({action:print?'printPdf':'exportPdf',name,base64,pages}))
  else window.chrome.webview.postMessage('printPdf:'+base64)
  return true
}
function showExport(){
  if(isRed(h))return show('Экспорт · Cyberpunk RED',`<p>${esc(nameOf(h))} · ${roleLabel(h)}</p>
    ${h.portrait&&!h.portraitHidden?'<label class="redRepTick"><input type="checkbox" data-red-portrait checked>Добавить портрет в PDF и на печать</label>':''}
    ${redPdfOptions(h)}
    <div class="exportGrid">${button('redPdf','Скачать PDF','download','primary')}${button('print','Печать','printer')}
      ${button('download','JSON Кузницы героев','file-json')}${button('json','Посмотреть JSON','file-text')}</div>
    <p>Поля PDF можно редактировать. Длинные записи попадут на дополнительные страницы. Для переноса героя в Кузницу сохраните JSON.</p>
    <p class="redCredit">${redView.credit}</p>`)
  if(isPF(h))return show('Экспорт · Pathfinder 2e',`<p>${esc(nameOf(h))} · ${d.c.name+' · '+h.level+' ур.'}</p>
    <div class="exportGrid">${button('download','JSON Кузницы героев','download','primary')}
    ${button('print','Печать / Сохранить в PDF','printer')}${button('json','Посмотреть JSON','file-text')}</div>
    <p>JSON сохраняет выборы, заметки, текущий ход${h.portrait?' и загруженное фото':''}. Импортируйте его в Кузницу на другом устройстве.</p>`)
  show('Экспорт героя',`<p>${esc(nameOf(h))} · ${d.c.name} · ${h.level} ур.</p>
    <div class="exportGrid">${button('lss','JSON для LongStoryShort','download','primary')}
      ${button('download','JSON Кузницы героев','file-json')}
      ${button('print','Печать / PDF с описаниями способностей','printer')}${button('print','Печать / PDF без описаний','printer','','compact')}</div>
    ${button('json','Посмотреть JSON Кузницы','file-text','plain wide')}
    <p>В разделе <a href="https://longstoryshort.app/characters/list/" target="_blank" rel="noopener noreferrer">Мои персонажи ${icon('external-link',14)}</a> нажмите «.json» → «Загрузить .json» и выберите скачанный файл.</p>
    <p>Заклинания без карточек LSS попадут в лист текстом. Оба JSON содержат заметки${h.portrait?' и загруженное фото':''}.${h.portraitHidden?' Чтобы исключить фото из файла, нажмите «Удалить фото» в редакторе портрета.':''} Для резервной копии используйте JSON Кузницы.</p>`)
}
function askDice(label,groups,done,allowLuck=false){
  if(!groups.length)return done(dice)
  // Keep the initiating form or reference card intact on cancel.
  const dialog=document.createElement('dialog')
  dialog.id='diceChoice'
  dialog.setAttribute('aria-labelledby','diceTitle')
  const lucky=allowLuck&&isRed(h)&&d.luck>0
  dialog.innerHTML=view.diceChoice(label,groups,lucky?redView.luckChoice(d.luck):'')
  document.body.append(dialog)
  const close=()=>{dialog.close();dialog.remove()}
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.querySelector('[data-cancel]').onclick=close
  const submit=(roll,faces)=>{
    const points=lucky?Number(dialog.querySelector('[data-red-luck]').value):0
    close()
    // УДЧ фиксируется до броска, списывается только при завершении проверки.
    if(!points)return done(roll,faces)
    done(roll,faces,()=>{
      const spent=spendLuck(h,points)
      if(spent){
        d=calculateRed(h)
        if(ui.step===8)redView.refreshLuck(h,d)
        else $('summary').innerHTML=redView.summary(h,d)
        save()
      }
      return spent
    })
  }
  dialog.querySelector('[data-auto]').onclick=()=>submit(dice)
  const form=dialog.querySelector('form')
  form.onsubmit=e=>{
    e.preventDefault()
    e.stopPropagation()
    const faces=[]
    for(const [i,g] of groups.entries()){
      const input=form.elements.namedItem('die'+i),values=readFaces(input.value,g)
      if(!values){
        input.setCustomValidity('Нужно значений · '+g.count+'. Каждое от 1 до '+g.sides+', без модификатора.')
        input.oninput=()=>input.setCustomValidity('')
        input.reportValidity()
        return
      }
      faces.push(values)
    }
    submit(faceRoller(groups,faces),faces)
  }
  dialog.showModal()
}
function rollRedSkill(name,weapon){
  if(!isRed(h)||!Object.hasOwn(d.bases,name))return
  const base=weapon?attackBase(d,name,weapon):d.bases[name]
  return rollRedCheck({name,weapon,base,title:weapon?weapon.name+' · '+name:redView.skillTitle(h,name)})
}
function fireRed(weapon,target){
  const mode=target.dataset.mode||'single'
  const panel=target.closest('.redAmmo')
  const distance=target.dataset.band??panel?.querySelector('[data-red-band]').value
  const supported=target.dataset.supported==='yes'||!!panel?.querySelector('[data-red-support]:checked')
  const shot=planShot(h,weapon,mode,distance===undefined?undefined:Number(distance),readDodge(panel),supported,readAim(target),readShotOptions(target))
  if(shot.error){
    if(modal.open)modal.close()
    return toast(shot.error)
  }
  if(weapon.referee){
    if(!shot.mag.manual){consumeShot(h,shot);render()}
    return show(weapon.name,shotResult(shot))
  }
  const label=mode==='suppress'?'Подавляющий огонь':shot.skill
  const base=attackBase(d,shot.skill,shot.weapon)+shot.bonus-shot.aimPenalty
  return rollRedCheck({weapon:shot.weapon,shot,dc:shot.dc,base,title:weapon.name+' · '+(shot.aim?.label||label)})
}
function rollRedCheck(check){
  const {base,title,weapon,attack,shot}=check,penalty=check.independent||shot?.mode==='retry'?0:d.penalty
  const recovery=(weapon||attack)&&d.training.active.recovery
  askRedCheck(askDice,{title,base,penalty,recovery,allowLuck:!check.independent},result=>{
    if(shot&&shot.mode!=='retry'){
      consumeShot(h,shot,result.face)
      render()
    }
    if(check.onResult)return check.onResult(result,penalty,recovery)
    show(title,redView.result(check,result,penalty,recovery))
  })
}
function refreshRed(target,message){
  const {action,value}=target.dataset
  if(!message&&(target.dataset.redElf?.startsWith('text:')||target.dataset.redGun==='name'))return save()
  if(action==='redTarot'&&value==='draw'&&modal.open){
    const panel=$('editor').querySelector('.redTarot')
    if(panel)panel.outerHTML=tarotView(h)
    return save()
  }
  const attr=['data-red-life','data-red-team','data-red-fleet','data-red-housing','data-red-deck','data-red-agent',
    'data-red-gun','data-red-elf','data-red-chase','data-red-upkeep'].find(k=>target.hasAttribute(k))
  const selector=attr?`[${attr}="${target.getAttribute(attr)}"]`:`[data-action="${action}"][data-value="${value}"]`
  render(true,target)
  $('editor').querySelector(selector)?.focus({preventScroll:true})
  if(message)toast(message)
}
const redTools=target=>({askDice,show,rollRedCheck,done:message=>refreshRed(target,message)})
function askTest(label,test,done){
  const groups=[]
  // d20Test is pure. Get the dice required by current conditions and buffs without rolling.
  const preview=d20Test(d,test.kind,test.key,(sides,name)=>{
    if(!name&&groups.length===1)groups[0].count++
    else groups.push({sides,count:1,label:name||'Бросок к20'})
    return 2
  })
  if(preview.autoFail)return done(dice)
  groups[0].bonus=preview.modifier
  if(groups[0].count===2)groups[0].label=preview.notes.includes('Преимущество')?'Преимущество · лучший из двух':'Помеха · худший из двух'
  return askDice(label,groups,(next,faces)=>{
    if(faces&&['halfling','kithkin'].includes(d.r.id)&&faces[0].includes(1)){
      return askDice('Удача · переброс единицы',[{count:1,sides:20}],reroll=>{
        let i=0
        done(sides=>i++===groups[0].count?reroll(sides):next(sides))
      })
    }
    done(next)
  })
}
function rollAbilities(){
  askDice('Характеристики · введите все четыре кости, младшая отбросится автоматически',abilities.map(label=>({label,count:4,sides:6})),next=>{
    h.scores=abilities.map(()=>rollStat(next))
    h.mode='roll'
    render()
  })
}
function roll(label,sides,modifier,count,test,extras=[],follow){
  const finish=next=>showRoll(label,sides,modifier,count,test,extras,follow,next)
  if(test)return askTest(label,test,finish)
  const groups=count?[{count,sides,bonus:modifier}]:[]
  for(const [name,n,k,num=1] of extras)groups.push({label:(k<0?'Вычесть · ':'')+name,count:num,sides:n})
  return askDice(label,groups,finish)
}
function rollDamage(label,{sides,count,bonus},extras,critical,follow){
  if(critical){
    count*=2
    for(const e of extras)e[3]=(e[3]||1)*2
  }
  return roll(label,sides,bonus,count,null,extras,follow)
}
function showRoll(label,sides,modifier,count,test,extras,follow,next){
  const check=test&&d20Test(d,test.kind,test.key,next)
  if(check?.autoFail)return show(label,'<p>Автоматический провал из-за состояния.</p>'+button('close','Закрыть','check','primary'))
  const values=check?check.rolls:Array.from({length:count},()=>next(sides))
  const bonus=check?check.modifier:modifier
  let result=check?check.total:values.reduce((a,b)=>a+b,modifier)
  const notes=[...(check?.notes||[])]
  for(const [name,n,k,num=1] of extras){
    const rolls=Array.from({length:num},()=>next(n))
    const add=k*rolls.reduce((a,b)=>a+b,0)
    result+=add
    notes.push(name+' · '+num+'к'+n+' '+sign(add)+(num>1?' ('+rolls.join(' + ')+')':''))
  }
  if(extras.length)result=Math.max(0,result)
  const attack=test?.kind==='attack'?d.attacks[test.key]:test?.kind==='cantrip'?d.cantrips[test.key]:null
  const damage=attack&&damageRoll(attack.damage)
  const onHit=!follow&&test?.kind==='spellAttack'&&extraDamage(d,{spell:true})
  const face=check?.face??(sides===20&&count===1?values[0]:null)
  const highlight=check?.critical?'Критическое попадание · '+face+' на к20':
    check?.miss?'Автоматический промах · 1 на к20':face===20?'Натуральная 20':face===1?'Натуральная 1':''
  const damageAction=onHit?.length?'hitBonus':test?.kind==='attack'?'damageRoll':'spellDamage'
  if((attack||test?.kind==='spellAttack'||test?.kind==='strike')&&d.effects.invisible){
    endInvisibility(h)
    render()
  }
  show(label,`<div class="diceResult row" role="status"><b>${result}</b><div>${count?values.length+'к'+sides+' '+(bonus?sign(bonus):'')+' · '+values.join(check?' / ':' + '):extras.length?'Дополнительный урон':'Фиксированный урон'}
    ${notes.length?`<small>${esc(notes.join(' · '))}</small>`:''}</div></div>
    ${highlight?`<div class="rollBadge ${face===1?'rollMiss':'rollCrit'}" role="status">${icon(face===1?'x':'sparkles',18)}${highlight}</div>`:''}
    <div class="rollActions row">${button('reroll','Бросить ещё','dices','primary')}
    ${check?.critical&&(damage||onHit?.length)?button(damageAction,'Крит. урон','dice-5','picked',test.key,'data-critical'):''}
    ${onHit?.length?button('hitBonus','Дополнительный урон','dice-5','',test.key):''}
    ${damage?button(test.kind==='attack'?'damageRoll':'spellDamage','Урон · '+attack.damage,'dice-5','',test.key):''}</div>
    <h4>Другие кости</h4>${test||!count?view.diceControls():view.diceControls(count,clamp(modifier,-99,99))}`)
  const reroll=modal.querySelector('[data-action=reroll]')
  reroll.onclick=()=>roll(label,sides,modifier,count,test,extras,follow)
  if(follow)follow(values,result)
  reroll.focus({preventScroll:true})
}
function activeGroup(){
  return d.magic.groups.find(g=>g.key===ui.group)||d.magic.groups[0]
}
function focusStep(row,delta){
  const focus=row?.querySelector('[data-value="'+delta+'"]:enabled')||row?.querySelector('button:enabled')
  focus?.focus({preventScroll:true})
  focus?.scrollIntoView({block:'nearest'})
}
function transferPoint(target,delta){
  const {point,label}=target.closest('[data-point]').dataset
  const adding=delta>0
  const moves=screenView.pointMoves(h,d,ui.step).filter(m=>(adding?m.to:m.from)===point)
  if(!moves.length)return
  function apply(move){
    if(modal.open)modal.close()
    update(move.key,move.value??move.to)
    focusStep($('editor').querySelector('[data-point="'+CSS.escape(point)+'"]'),delta)
  }
  // Spend the first eligible level and undo the last one. A transfer
  // always needs an explicit choice of the other ability or skill.
  const direct=adding?moves.find(m=>!m.from):moves.filter(m=>!m.to).at(-1)
  if(direct)return apply(direct)
  const name=s=>isPF(h)?s:skillLabel(s)
  const hint=ui.step===3?(adding?'Откуда перенести повышение?':'Куда перенести повышение?'):
    (adding?'Выберите навык, который хотите понизить.':'Выберите навык, который хотите повысить.')
  const warning=ui.step===3&&moves.some(m=>m.from==='Интеллект')?
    '<p>При снижении Интеллекта можно потерять дополнительный навык и язык.</p>':''
  show((adding?'Повысить · ':'Понизить · ')+label,`<p>${hint}</p>${warning}<div class="pointTransfers">${moves.map(m=>
    `<button type="button"><small>${esc(m.source)}</small><span>${esc(name(m.from))} → ${esc(name(m.to))}</span></button>`).join('')}</div>`)
  modal.querySelectorAll('.pointTransfers button').forEach((btn,i)=>btn.onclick=()=>apply(moves[i]))
}
function syncScoreButtons(input){
  input.previousElementSibling.disabled=input.valueAsNumber<=Number(input.min)
  input.nextElementSibling.disabled=input.valueAsNumber>=Number(input.max)
}
function refreshManualScores(){
  // Keep the controls mounted when an input commits on blur, before a click.
  d=calculate(h)
  if(h.coins&&d.coins!==h.coins)h.coins=null
  $('editor').querySelectorAll('.scoreTable input').forEach((input,i)=>{
    const value=h.scores[i],row=input.closest('div')
    input.value=value
    syncScoreButtons(input)
    row.children[2].textContent=sign(d.scores[i]-value)
    row.children[3].textContent=d.scores[i]
    row.children[4].textContent=sign(d.mods[i])
  })
  $('scoreExtras').innerHTML=view.scoreExtras(h,d)
  $('summary').innerHTML=view.summary(h,d)
  save()
}
function update(key,value){
  if(isPF(h)){editPF(h,key,value);return render()}
  const [field,index]=key.split('.')
  if(field==='filter'){ui.filter=value;render();return}
  if(field==='track'){
    const level=Number(index)
    if(!changeLevel(h,d,level,value))return
    render()
    const panel=document.querySelector('.career details')
    if(panel)panel.open=true
    return
  }
  if(['world','bgStat','bgSkill','bgFeat'].includes(field)){ui[field]=value;return render()}
  if(['queryFilter','spellClass','spellLevel'].includes(field)){ui[field]=value;return showResults()}
  if(field==='choices') h.choices[index]=value
  else if(Object.hasOwn(proficiencyOptions,field)){
    const list=h.adjustments[field],i=Number(index)
    if(!list||!Number.isInteger(i)||i<0||i>list.length||i>=100)return
    if(value==='')list.splice(i,1)
    else if(proficiencyOptions[field].includes(value)&&!list.includes(value))list[i]=value
  }else if(field==='scores'){
    if(h.mode==='manual'){
      h.scores[index]=clamp(value,1,30)
      return refreshManualScores()
    }
    if(!scoreChoices(h,Number(index)).includes(value))return
    if(h.mode==='standard'||h.mode==='roll'){
      const other=h.scores.indexOf(value)
      h.scores[other]=h.scores[index]
    }
    h.scores[index]=value
  }else if(field==='mode'){
    if(value==='roll'){render();return rollAbilities()}
    const copy=value==='manual'||value==='standard'&&h.mode==='phb'
    h.mode=value
    h.scores=value==='buy'?abilities.map(()=>8):copy?[...d.base]:[...standard]
  }else if(field==='hp') setHitPoints(h,d,value)
  else if(field==='temp') h.temp=clamp(value,0,9999)
  else if(field==='exhaustion') setCondition(h,'exhaustion',value)
  else if(field==='experience') h.experience=clamp(value,0,999999999)
  else if(field==='goldBg'){h.noBgPack=value==='none';h.goldBg=value==='true'}
  else if(field==='level') changeLevel(h,d,clamp(value,1,20))
  else if(field==='plus1'||field==='plus2'){
    const other=field==='plus1'?'plus2':'plus1'
    if(h[other]===value) h[other]=h[field]
    h[field]=value
  }else h[field]=value
  render()
}
function changeBg(i){
  if(i===-1?!h.customBg:!backgrounds[i])return
  if(h.bg===i)return render()
  h.bg=i
  delete h.choices.darkGift
  h.plus1=h.plus2=-1
  render()
}
function showResults(){
  const el=$('results')
  if(el) el.innerHTML=ui.step===6?view.shopRows(d,ui):view.spellRows(activeGroup(),ui)
}
function showEdit(){show('Персонаж',view.editHero(h)+button('close','Готово','check','primary wide'))}
// A correction belongs to this result only. Rendering a new sheet expires it.
function healthFeedback(message,undo,style='',combat=false){
  render()
  const result=$('hpResult')
  if(typeof message==='function')message=message(d)
  if(isRed(h)){
    if(combat)$('redHit').after(result)
    if(d.penalty)message+=' · Штраф −'+d.penalty
  }
  result.innerHTML=`<span class="${style}">${esc(message)}</span><button type="button" class="plain">Отменить</button>`
  if(isRed(h)){
    const urgent=pendingTraumaLinks(h)||(!d.current&&!h.trauma.failed?
      button('jump','Травмы и спасбросок','heart-pulse','small redUrgent','trauma'):'')
    result.insertAdjacentHTML('beforeend',urgent)
    const box=result.getBoundingClientRect()
    if(combat)result.scrollIntoView({block:'nearest'})
    else if(box.top<$('steps').getBoundingClientRect().bottom||box.bottom>innerHeight){
      result.classList.add('redFloating')
      result.insertAdjacentHTML('beforeend',ib('redDismiss','x','Скрыть уведомление'))
      const dismiss=()=>result.classList.remove('redFloating')
      result.lastElementChild.onclick=dismiss
      setTimeout(dismiss,6000)
    }
  }
  result.querySelector('button').onclick=()=>{
    undo()
    render()
  }
  return result
}
function positiveAmount(input){
  const amount=Number(input.value)
  const valid=/^\d+$/.test(input.value)&&Number.isSafeInteger(amount)&&amount>0
  input.setCustomValidity(valid?'':'Введите целое число больше нуля.')
  return input.reportValidity()?amount:0
}
function applyRedHealth(delta,input){
  const combat=input?.form?.id==='redHit'
  const {damage}=h,{stable,penalty}=h.trauma
  const amount=changeRedHealth(h,d,delta)
  if(!amount)return
  if(input)input.value=''
  healthFeedback('ПЗ '+d.current+' → '+(d.current+amount)+' ('+sign(amount)+')',()=>{
    h.damage=damage
    Object.assign(h.trauma,{stable,penalty})
  },'',combat)
}
function redVitalFeedback(message,undo,action,quick=false){
  const result=healthFeedback(message,undo)
  if(quick)return
  const control=$('redReadouts').querySelector('[data-action='+action+']')
  const focus=control.disabled?result.querySelector('button'):control
  focus.focus({preventScroll:true})
}
function applyRedHumanity(delta){
  const {loss}=h,street=h.street.loss,{restored}=h.therapy
  const amount=changeRedHumanity(h,d,delta)
  if(!amount)return
  modal.close()
  redVitalFeedback('Человечность '+sign(amount),()=>{
    h.loss=loss
    h.street.loss=street
    h.therapy.restored=restored
  },'redHumanity')
}
function applyDeathSave(mark,next){
  if(!needsDeathSave(h,d))return
  if(mark==='roll'&&!next)return askTest('Спасбросок от смерти · Сл 10',{kind:'deathSave'},roll=>applyDeathSave(mark,roll))
  const {damage,deathSuccesses,deathFails,massiveDamage}=h
  const outcome=deathSave(h,d,mark,next)
  if(!outcome)return
  const {test,label}=outcome
  const rolled=test&&test.rolls.join(' / ')
  const message=!test?label:test.critical||test.face===1?label+' · к20 '+rolled:
    [label,'к20 '+rolled+' → '+test.total,...test.notes].join(' · ')
  healthFeedback(message,()=>Object.assign(h,{damage,deathSuccesses,deathFails,massiveDamage}),
    test?.critical?'rollCrit':test?.face===1?'rollMiss':'')
}
function applyHealth(delta,critical=false,type='',next){
  const initial=delta
  if(delta<0&&type){
    if(!next&&type==='Холод'&&d.magicGear.warmth&&!d.wards.immune.includes(type))
      return askDice('Кольцо тепла · снижение урона',[{count:2,sides:8}],roll=>applyHealth(delta,critical,type,roll))
    delta=-damageAfter(d,-delta,type,next)
    if(!delta){$('hpResult').textContent=type+' · урон 0';return}
  }
  const {damage,temp,deathSuccesses,deathFails,massiveDamage}=h
  const {focus,summons}=structuredClone({focus:h.focus,summons:h.summons})
  if(!changeHitPoints(h,d,delta,critical))return
  const failures=h.deathFails-(deathSuccesses===3?0:deathFails)
  const changes=[
    type&&initial<0&&type+' '+(-initial)+' → '+(-delta),
    temp!==h.temp&&'Временные '+sign(h.temp-temp),
    damage!==h.damage&&'Хиты '+sign(damage-h.damage),
    failures>0&&'Провалы '+sign(failures),
    h.massiveDamage&&'Мгновенная смерть'
  ].filter(Boolean)
  healthFeedback(changes.join(' · '),()=>Object.assign(h,{damage,temp,deathSuccesses,deathFails,massiveDamage,focus,summons}))
  if(h.focus?.checks.length>focus?.checks.length)show('Концентрация',view.focusCheck(h))
}
function pfHealthChange(action,i){
  const {damage,temp,dying,wounded,dead,reaction,shieldHP,quickBlockSpent}=h
  const battle={...h.battle},heroPoints=h.heroPoints
  const manifested=h.partners.eidolon?.manifested
  const cooldown=h.magic?.shieldCooldown
  let message,grade
  if(action==='pfRecoveryMark'){
    if(!applyRecovery(h,i))return
    grade=i
    message=degrees[i]
  }else if(action==='pfRecovery'){
    const die=ui.pfAssist&&h.manual||dice(20),dc=recoveryDC(h)
    const result=recoverPF(h,die)
    if(!result)return
    grade=result.grade
    message=degrees[grade]+' · '+die+' против '+dc
  }else{
    const quick=action==='pfHP'
    const amount=$('hpAmount')
    if(!quick&&(!amount.value||!amount.checkValidity())){amount.focus();amount.reportValidity();return}
    const intercept=action==='pfIntercept'
    const delta=quick?i:Number(amount.value)*(action==='pfDamage'||intercept?-1:1)
    const block=!quick&&!intercept&&($('pfWard')?.checked?'magic':$('pfBlock')?.checked)
    const type=quick?'':$('pfDamageType')?.value||''
    if(!healthPF(h,delta,!quick&&$('pfCritical').checked,block,type,intercept)){
      if(block)toast('Блок недоступен. Если сопротивление поглощает весь урон, реакция не нужна.')
      return
    }
    message=['ПЗ '+sign(damage-h.damage),temp!==h.temp&&'временные '+sign(h.temp-temp),shieldHP!==h.shieldHP&&'щит '+sign(h.shieldHP-shieldHP)].filter(Boolean).join(' · ')
  }
  const result=healthFeedback(message,()=>{
    Object.assign(h,{damage,temp,dying,wounded,dead,reaction,shieldHP,quickBlockSpent,battle,heroPoints})
    if(h.partners.eidolon)h.partners.eidolon.manifested=manifested
    if(h.magic)h.magic.shieldCooldown=cooldown
  },grade===undefined?'':'degree'+grade)
  if(h.dying>dying&&h.dead&&heroPoints){
    result.insertAdjacentHTML('beforeend',button('pfPreventDeath','Стабилизировать за все очки героя','','small'))
  }
}
function freeRoll(value){
  const result=sheetRoll(sheetHero(h),d,value)
  if(!result)return
  const adjustment=modal.open?clamp($('pfAdjustment')?.value,-999,999):0
  const previousDC=modal.open&&$('pfDifficulty')?.value
  show(result.title,pfView.rollDialog(value,result,adjustment))
  const field=$('pfAdjustment'),dc=$('pfDifficulty')
  if(dc&&previousDC)dc.value=previousDC
  function updateResult(){
    const total=result.total+Number(field.value)
    $('pfRollTotal').textContent=field.validity.valid?total:'—'
    if(!dc)return
    const die=result.face
    $('pfGrade').innerHTML=!field.validity.valid||!dc.validity.valid?'':dc.value?
      pfView.result(die,total-die,Number(dc.value)):
      die===20?'<b class="degree3">20 на к20 · степень успеха на шаг выше</b>':
      die===1?'<b class="degree0">1 на к20 · степень успеха на шаг ниже</b>':''
  }
  field.oninput=updateResult
  if(dc)dc.oninput=updateResult
  updateResult()
}
function changeResource(key,delta){
  if(key==='hp')return applyHealth(-delta)
  const res=d.resources.find(r=>r.key===key)
  h.spent[key]=clamp(res.max-res.left+delta,0,res.max)
  render()
}
function refreshGiftSpells(form){
  const {spellSearch,spellChoice}=form.elements
  const ids=new FormData(form).getAll('spell')
  spellChoice.innerHTML=view.rewardSpellOptions(spellSearch.value,ids,form.elements.spellClass.value,form.elements.spellLevel.value,h.wow)
  form.querySelector('[data-action=addGiftSpell]').disabled=!spellChoice.value
  if(!spellChoice.value)spellChoice.innerHTML='<option value="">Нет совпадений</option>'
}
function showSpellRolls(sourceKey,spell,level,cast=false,after,feedback='',weaponIndex=0){
  const index=d.magic.sources.findIndex(s=>s.key===sourceKey)
  if(index<0)return
  const src=d.magic.sources[index],plan=spellRolls(d,src,spell,level,weaponIndex)
  if(!hasSpellRolls(plan))return
  const body=view.spellRollMenu(src,spell,plan,cast,!cast,feedback)
  if(after)modal.querySelector('.rollActions').insertAdjacentHTML('afterend',body)
  else show(spell.name,body)
  const panel=modal.querySelector('.spellRollMenu')
  const picker=panel.querySelector('[name=rollLevel]')
  if(picker)picker.onchange=()=>showSpellRolls(sourceKey,spell,Number(picker.value))
  const weapon=panel.querySelector('[name=rollWeapon]')
  if(weapon)weapon.onchange=()=>showSpellRolls(sourceKey,spell,level,cast,false,'',Number(weapon.value))
  const more=()=>showSpellRolls(sourceKey,spell,level,cast,true,'',weaponIndex)
  if(plan.test)panel.querySelector('[data-action=castTest]').onclick=()=>roll(plan.test.label,20,0,1,plan.test,[],more)
  const attack=panel.querySelector('[data-action=castAttack]')
  if(attack)attack.onclick=()=>roll('Атака · '+spell.name,20,0,1,plan.strike?{kind:'strike',key:plan.strike}:{kind:'spellAttack',key:index},[],more)
  for(const button of panel.querySelectorAll('[data-action=castDie],[data-action=castCrit]')){
    button.onclick=()=>{
      const r=plan.rolls[Number(button.dataset.value)],crit=button.dataset.action==='castCrit'
      const extras=r.hit?extraDamage(d,{...plan.strike,spell}):[]
      if(plan.strikeDice)extras.unshift([...plan.strikeDice])
      rollDamage(r.label+' · '+spell.name,r,extras,crit,values=>{
        const note=plan.orb&&new Set(values).size<values.length?'Совпали к8 · можно атаковать новую цель в пределах 30 фт.':''
        showSpellRolls(sourceKey,spell,level,cast,true,note,weaponIndex)
      })
    }
  }
}
function updateOwnSpellForm(form){
  const leveled=Number(form.elements.level.value)>0
  const book=leveled&&form.elements.inBook?.checked
  if(form.elements.inBook)form.elements.inBook.disabled=!leveled
  form.querySelector('[data-book-note]').hidden=!book
  form.querySelector('[data-own-fields]').hidden=!!book
  form.elements.mode.disabled=!leveled
  form.elements.ritual.disabled=!leveled||!book&&form.elements.mode.value==='once'
}
function performCast(token,method,options){
  const cast=castingOptions(h,d,token)
  const choice=cast?.options.find(o=>o.method===method)
  const pool=choice?.pool
  const message=castSpell(h,token,method,options)
  modal.close()
  render()
  if(message&&cast.spell.en==='Contact Other Plane'&&method.startsWith('free')&&d.magic.sources.some(s=>s.key===cast.sourceKey&&s.jobId==='warlock'))
    return toast(message+' · Связь с покровителем, спасбросок успешен')
  toast(message||'Этот способ сотворения больше недоступен.')
  if(message&&summonSpells.includes(cast.spell)){
    const spell=cast.spell.id
    const index=activeSummon(h,spell)
    show('Новое существо',view.summonEditor(h,d,index,{spell,level:pool?.level||cast.spell.level,slotted:!!pool?.level,
      recast:index>=0,wildCompanion:cast.wildCompanion,phantom:choice.phantom,sourceKey:cast.sourceKey}))
  }else if(message)showSpellRolls(cast.sourceKey,cast.spell,pool?.level||choice.level||cast.spell.level,true)
}
function chooseForm(form){
  const fields=form.elements
  if(fields.spiritForm&&!fields.spiritForm.value){fields.key.value='';return}
  const preset=fields.spiritForm?
    spiritPreset(d,fields.spell.value,fields.spiritForm.value,Number(fields.level.value),fields.sourceKey?.value):
    summonPreset(fields.key.value)
  if(!preset)return
  if(summonSpells.some(s=>s.id===fields.spell.value&&s.en==='Phantom Steed'))preset.speed='100 фт.'
  const familiar=summonSpells.some(s=>s.id===fields.spell.value&&s.en==='Find Familiar')
  if(fields.wildCompanion)preset.type='Фея'
  else if(familiar&&preset.type==='Зверь')preset.type='Небожитель'
  for(const [key,value] of Object.entries(preset))if(fields.namedItem(key))fields.namedItem(key).value=value??''
}
document.addEventListener('click',e=>{
  const target=e.target.closest('button[data-action]')
  if(!target||target.disabled) return
  const {action,value:v}=target.dataset, i=Number(v)
  const dialog=modal.open
  switch(action){
    case 'pfScope':
      pfScope=v
      updateGuide()
      guide.querySelector('[aria-pressed=true][data-action=pfScope]')?.focus({preventScroll:true})
      return
    case 'pfDictionary':return dictionaryDialog()
    case 'pfChooseDictionary':return $('pfZip').click()
    case 'pfDropDictionary':return setDictionary(null)
    case 'toggleWarcraft':
      toggleWarcraft(h)
      clearSearch()
      render()
      $('editor').querySelector('[data-action=toggleWarcraft]').focus({preventScroll:true})
      if(!h.wow)toast('Новые варианты Азерота скрыты. Выбор героя сохранён.')
      return
    case 'wowGuide':
      openGuide(dndGuide,13)
      if(v){
        guide.querySelector('[data-ref-filter=group]').value=v
        updateGuide()
      }
      return
    case 'wowPack':
      wow=!wow
      try{localStorage.setItem(prefix+'wow',wow?'1':'0')}catch{}
      updateGuide()
      guide.querySelector('[data-action=wowPack]').focus({preventScroll:true})
      return
    case 'take':
    case 'removeMagic':
    case 'equip':
    case 'wandBonus':
    case 'rodBonus':
    case 'attune':{
      if(!h||isPF(h))return
      if(!changeMagicItem(h,v,action==='removeMagic'?'remove':action,Number(target.dataset.bonus))){
        target.textContent=action==='take'?'Уже 100 предметов':d.magicGear.items.find(m=>m.entry.key===v)?.reason||'Проверьте лимит настройки'
        return
      }
      return refreshMagicItem(v,action)
    }
    case 'recoverPact':{
      if(!h||isPF(h))return
      const restored=changeMagicItem(h,v,action)
      refreshMagicItem(v,action)
      if(dialog)show('Ячейки заклинаний',view.slotDetails(d))
      return toast(restored?'Возвращена одна ячейка Магии договора':'Восстановление жезлом недоступно.')
    }
    case 'pfWear':{
      const previous=h.worn
      if(!invest(h,v))return
      const old=previous.find(k=>k!==v&&!h.worn.includes(k))
      if(old)toast('Снято · '+entryFor('pf/'+old).name)
      return render()
    }
    case 'pfShop':return openGuide(pfGuide,10)
    case 'pfEditAward':return openCampaignAward(v)
    case 'pfRecordAward':case 'pfRemoveAward':{
      const panel=target.closest('.pfAwards')
      if(!panel||!recordCampaignFeat(h,v,action==='pfRemoveAward'))return
      const id=$('pfAward').value
      render()
      return openCampaignAward(id)
    }
    case 'pfPack':case 'pfUnpack':{
      if(!isPF(h))return
      if(!packPF(h,v,action==='pfPack'?1:-1)){toast('Достигнут предел рюкзака');return}
      if(reader.open)target.textContent='В рюкзаке · '+h.bag[v]
      return render()
    }
    case 'pfPin':{
      if(!h||isPF(h)!==v.startsWith('pf/')||!entryFor(v))return
      if(h.refs.includes(v))h.refs=h.refs.filter(k=>k!==v)
      else if(h.refs.length>=100){target.textContent='Уже 100 памяток';return}
      else h.refs.push(v)
      if(entryFor(v).magicItem)return refreshMagicItem(v,action)
      const pinned=h.refs.includes(v)
      target.setAttribute('aria-pressed',String(pinned))
      target.setAttribute('aria-label',pinned?'На листе':'На лист')
      target.innerHTML=icon(pinned?'check':'plus')+'<span>'+(pinned?'На листе':'На лист')+'</span>'
      render()
      return
    }
    case 'pfArchetypeList':{
      const entry=pfGuide.book.get('pf/'+v)
      if(entry?.type!==12||entry.group!=='Посвящение')return
      reader.close()
      openGuide(pfGuide,12)
      guide.querySelector('[data-ref-filter=archetype]').value=entry.archetype
      return updateGuide()
    }
    case 'pfPlacement':
    case 'pfStones':{
      reader.close()
      openGuide(pfGuide,10)
      $('refFilters').innerHTML=view.referenceFilters(10,pfGuide,'Предметы')
      guide.querySelector('[data-ref-filter=group]').value='Предметы'
      if(action==='pfPlacement')guide.querySelector('[data-ref-filter=placement]').value=v
      else guide.querySelector('[data-ref-filter=itemKind]').value='Камни эонов'
      return updateGuide()
    }
    case 'pfClassList':{
      const entry=entryFor(reader.dataset.key)
      const job=entry?.name
      if(!entry?.pf||entry.type!==7)return
      reader.close()
      openGuide(pfGuide,i)
      const select=guide.querySelector('[data-ref-filter=job]')
      if(select&&[...select.options].some(o=>o.value===job))select.value=job
      return updateGuide()
    }
    case 'read':return readArticle(v,null,Number(target.dataset.magicRank),target)
    case 'readStart':
      reader.querySelector('.readerPages').scrollTop=0
      return $('articleName').focus({preventScroll:true})
    case 'readRelated':{
      const links=reader.querySelector('.related')
      links.scrollIntoView({block:'start'})
      return links.querySelector('button').focus({preventScroll:true})
    }
    case 'closeReader':return reader.close()
    case 'readBack':{
      const previous=trail.pop()
      return readArticle(previous.key,previous)
    }
    case 'switchSystem':
      if(!v)return show('Игровая система',pfView.systems(system))
      modal.close()
      if(v!==system&&Object.hasOwn(view.systemNames,v))return switchSystem(v)
      return
    case 'step':return go(i)
    case 'warlockCantrips':return go(5,d.c.id==='warlock'?'cantrip':'warlock_cantrip')
    case 'builder':return go(ui.builderStep)
    case 'jump':
      if(dialog&&isRed(h))modal.close()
      jumpToPart(v)
      if(v==='trauma'&&target.dataset.injuryZone){
        const roll=$('editor').querySelector(`[data-action=redTrauma][data-value="roll:${target.dataset.injuryZone}"]`)
        if(roll)roll.closest('details').open=true
        roll?.focus({preventScroll:true})
        roll?.scrollIntoView({block:'nearest'})
      }
      return
    case 'redInventory':
      if(isRed(h)&&['gear','implants'].includes(v))selectRedPage(target.closest('.redSheet'),$('jumpLinks'),'gear',v)
      return
    case 'redCustom':
      if(isRed(h))return changeCustom(h,d,target,redTools(target))
      return
    case 'redJournal':
    case 'redNotes':
      if(isRed(h))openJournal(h,v,{modal,show,save,render})
      return
    case 'home':return switchSystem(system,{home:true})
    case 'resumeHero':return switchSystem(system)
    case 'reloadSite':
      if(memoryOnly)return show('Сохраните героя','<p>Перед обновлением скачайте JSON. Изменения не сохранились в браузере.</p>'+button('download','Скачать JSON','download','primary wide'))
      return location.reload()
    case 'close':return dismissModal()
    case 'new':return show('Выберите систему',pfView.systems())
    case 'createWow':use(null,{...createHero(),wow:true,job:0,race:0,name:''});showEdit();return
    case 'createDnd':use(null,{...createHero(),name:''});showEdit();return
    case 'createPF':return use(null,createPF())
    case 'createRed':return use(null,createRed())
    case 'redTemplate':return openTemplate(isRed(h)?h.role:'rockerboy',show,askDice,hero=>use(null,hero),isRed(h)&&h.edge.enabled)
    case 'redRole':
      if(!isRed(h)||h.creation||!Object.hasOwn(roles,v)||Object.keys(h.previousRoles).length)return
      h.role=v
      render()
      $('editor').querySelector('[data-action=redRole][aria-pressed=true]').focus({preventScroll:true})
      return
    case 'redFreeStats':{
      if(!isRed(h)||ui.step!==1)return
      const error=toggleFreeStats(h)
      if(error)return toast(error)
      render()
      $('editor').querySelector('[data-action=redFreeStats]').focus({preventScroll:true})
      return
    }
    case 'redPoint':{
      const input=target.closest('.redStepper').querySelector('input')
      input.stepUp(i)
      input.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    case 'redFocus':
    case 'redFocusRemove':
      if(isRed(h))redView.changeSkillName(h,target,redTools(target))
      return
    case 'redHealth':{
      if(!isRed(h)||ui.step!==8)return
      const form=$('redHit'),panel=form.closest('details')
      selectRedPage(panel.closest('.redSheet'),$('jumpLinks'),'top')
      panel.open=true
      panel.scrollIntoView({block:'nearest'})
      form.elements.amount.focus({preventScroll:true})
      return
    }
    case 'redHealHit':{
      if(!isRed(h)||!$('redHit').reportValidity())return
      const field=$('redHit').elements.amount
      applyRedHealth(field.valueAsNumber,field)
      return
    }
    case 'redQuickHp':
      if(isRed(h)&&ui.step===8&&Math.abs(i)===1)applyRedHealth(i)
      return
    case 'redBank':
      if(!isRed(h)||ui.step!==8)return
      show('Банковский счёт',redView.bankDialog(h))
      $('redAmount').select()
      return
    case 'redTransfer':{
      if(!isRed(h)||!dialog||!$('redAmount')||!['in','out'].includes(v))return
      const amount=positiveAmount($('redAmount'))
      if(!amount)return
      const error=bankTransfer(h,v==='in'?amount:-amount)
      if(error)return toast(error)
      modal.close()
      return refreshRed(target)
    }
    case 'redHumanity':
      if(!isRed(h)||ui.step!==8)return
      show('Человечность',redView.humanityDialog(h,d))
      $('redHumanityAmount').focus()
      $('redHumanityAmount').select()
      return
    case 'redChangeHumanity':{
      if(!isRed(h)||ui.step!==8||!dialog)return
      const amount=positiveAmount($('redHumanityAmount'))
      if(amount)applyRedHumanity(v==='loss'?-amount:amount)
      return
    }
    case 'redSpendLuck':
    case 'redResetLuck':{
      if(!isRed(h)||ui.step!==8)return
      const {spentLuck}=h
      if(action==='redSpendLuck'){
        if(!spendLuck(h,1))return
      }else h.spentLuck=0
      redVitalFeedback(action==='redSpendLuck'?'Удача −1':'Удача восстановлена · '+d.effective.УДЧ,
        ()=>{h.spentLuck=spentLuck},'redSpendLuck',target.closest('#steps'))
      return
    }
    case 'redCheck':return rollRedSkill(v)
    case 'redMore':
    case 'redLess':
      if(isRed(h))refreshRed(target,changeTraining(h,v,action==='redMore'?1:-1))
      return
    case 'redDrug':
      if(isRed(h))refreshRed(target,toggleDrug(h,v))
      return
    case 'redLife':
      if(!isRed(h))return
      if(v==='reroll'&&!dialog&&Object.keys(h.life).length)return show('Перебросить становление?',
        `<p>Заменятся ответы из таблиц для всех освоенных ролей. Свои варианты и ручные записи сохранятся.</p>
        <div class="row wrapRow">${button('redLife','Перебросить','dices','primary','reroll')}${button('close','Отмена')}</div>`)
      if(dialog)modal.close()
      return refreshRed(target,changeLife(h,target))
    case 'redTeam':
      if(isRed(h))changeTeam(h,target,askDice,msg=>refreshRed(target,msg))
      return
    case 'redGarage':
      if(isRed(h))garageAction(h,d,target,redTools(target))
      return
    case 'redFleet':
      if(isRed(h))refreshRed(target,changeFleet(h,target))
      return
    case 'redTrauma':
      if(isRed(h))changeTrauma(h,d,target,redTools(target))
      return
    case 'redStreet':
      if(isRed(h))changeStreet(h,d,target,redTools(target))
      return
    case 'redAdvance':
      if(isRed(h))changeAdvancement(h,d,target,redTools(target))
      return
    case 'redForm':
      if(isRed(h))refreshRed(target,chooseMartialForm(h,target.closest('.redForm').querySelector('select').value))
      return
    case 'redFbc':
      if(isRed(h))changeFbc(h,d,target,redTools(target))
      return
    case 'redHQ':
      if(isRed(h))changeHQ(h,d,target,redTools(target))
      return
    case 'redChase':
      if(isRed(h))changeChase(h,d,target,redTools(target))
      return
    case 'redUpkeep':
      if(isRed(h))changeUpkeep(h,d,target,redTools(target))
      return
    case 'redElf':
      if(isRed(h))changeElf(h,d,target,redTools(target))
      return
    case 'redBlack':
      if(isRed(h))return useBlackItem(h,d,target,redTools(target))
      return
    case 'redWeaponUse':
      if(isRed(h))return useBlackWeapon(h,v,target.dataset.op,redTools(target),d)
      return
    case 'redGun':
      if(isRed(h))changeGun(h,d,target,redTools(target))
      return
    case 'redHousing':
      if(isRed(h))changeHousing(h,d,target,redTools(target))
      return
    case 'redTherapy':
      if(isRed(h))changeTherapy(h,d,target,redTools(target))
      return
    case 'redMartial':
      if(isRed(h))changeMartial(h,d,target,redTools(target))
      return
    case 'redMount':
      if(isRed(h))changeMountRoll(h,d,target,kitItem,redTools(target))
      return
    case 'redBlackFrame':
      if(isRed(h))refreshRed(target,toggleFrame(h))
      return
    case 'redGlove':
      if(isRed(h))refreshRed(target,toggleGlove(h,v))
      return
    case 'redChair':
      if(isRed(h))refreshRed(target,toggleChair(h,v))
      return
    case 'redScript':
      if(isRed(h))changeScript(h,d,target,redTools(target))
      return
    case 'redDeck':
      if(isRed(h))changeNet(h,d,target,redTools(target))
      return
    case 'redInitiative':
      if(isRed(h))rollInitiative(d,v==='boost',askDice,show)
      return
    case 'redNet':
      if(!isRed(h)||!d.ranks.netrunner)return
      if(v==='spend'&&h.netSpent<netLimit(h))h.netSpent++
      else if(v==='refund'&&h.netSpent>0)h.netSpent--
      else if(v==='reset')newNetTurn(h)
      return refreshRed(target)
    case 'redAbility':{
      if(!isRed(h))return
      const panel=target.closest('.redAbilityControls'),option=panel.querySelector('select')?.value
      if(v==='synthesis')return changeWorkshop(h,d,target,redTools(target))
      if(v==='interface'&&h.net.online)return rollInterface(h,d,option,redTools(target))
      if(v==='backup')return callBackup(h,+option,askDice,show)
      if(v==='publish')return publishStory(h,+option,askDice,show,panel.querySelector('[data-red-live]')?.checked)
      const check=roleCheck(h,d,v,option,panel.querySelector('[data-red-toolkit]')?.checked)
      if(check)return rollRedCheck(check)
      return
    }
    case 'redWorkshop':
      if(isRed(h))changeWorkshop(h,d,target,redTools(target))
      return
    case 'redMission':
      if(isRed(h))changeMission(h,target,redTools(target))
      return
    case 'redCharge':
      if(isRed(h))chargeCheck(h,d,v,redTools(target))
      return
    case 'redChargeDamage':
      if(!isRed(h)||![4,5,6,8].includes(i))return
      return askDice('Бронебойный урон',[{count:i,sides:6}],roll=>{
        const values=Array.from({length:i},()=>roll(6))
        show('Бронебойный урон',`<div class="diceResult row"><b>${values.reduce((sum,n)=>sum+n,0)}</b><div>${values.join(' + ')}</div></div>
          <p>При пробитии ОС уменьшается на 2.${values.filter(n=>n===6).length>=2?' Критическая травма · ещё 5 ПЗ.':''}</p>`)
      })
    case 'redAcpa':
      if(isRed(h))changeAcpa(h,d,target,redTools(target))
      return
    case 'redReputation':
      if(isRed(h))changeReputation(h,d,target,redTools(target))
      return
    case 'redAgent':
      if(isRed(h))changeAgent(h,d,target,redTools(target))
      return
    case 'redPet':
      if(isRed(h))changePet(h,d,target,redTools(target))
      return
    case 'redTarot':
      if(isRed(h))changeTarot(h,target,redTools(target))
      return
    case 'redZoneInfo':
      if(isRed(h))show('Киберимпланты',installedZone(h,d,v))
      return
    case 'redTechSlot':{
      if(!isRed(h)||!v.startsWith('zone:'))return
      const error=toggleTechSlot(h,v.slice(5))
      if(error)return toast(error)
      render()
      const shop=target.closest('.redShop')
      if(shop)refreshShop(h,d,shop,target,true)
      else show('Киберимпланты',installedZone(h,d,v))
      modal.querySelector('[data-action=redTechSlot]')?.focus({preventScroll:true})
      return
    }
    case 'redBlackCyber':
      if(isRed(h))return blackCyberAction(h,d,v,redTools(target))
      return
    case 'redEdgeLife':
      if(isRed(h)&&h.edge.enabled)changeEdgeLife(h,target,redTools(target))
      return
    case 'redEdge':
      if(isRed(h))changeEdge(h,d,target,redTools(target))
      return
    case 'redChrome':{
      if(!isRed(h))return
      return refreshRed(target,setChromeUpgrade(h,...v.split('|')))
    }
    case 'redBackpack':{
      if(!isRed(h)||ui.step!==8)return
      const cyber=v==='implants'
      return show(cyber?'В рюкзак · Киберимпланты':'В рюкзак · Снаряжение',backpackShop(h,d,cyber))
    }
    case 'redPackAdd':
    case 'redPackRemove':
    case 'redEquip':
    case 'redUnequip':{
      if(!isRed(h)||ui.step!==8)return
      const item=kitItem(v)
      if(!item)return
      const pack=target.closest('.redShop[data-backpack]')
      const error=action==='redEquip'?equipBackpack(h,v):action==='redUnequip'?unequipBackpack(h,v):
        changeBackpack(h,v,action==='redPackAdd'?1:-1)
      if(!error)render()
      if(pack){
        if(!error)pack.dataset.changed=v
        return receipt(h,d,target,error)
      }
      if(error)return toast(error)
      const row=$('editor').querySelector(`[data-pack-key="${CSS.escape(v)}"]`)
      const next=row?.querySelector(`[data-action="${action}"]:enabled`)||row?.querySelector('summary')||
        $('editor').querySelector(`[data-action=redBackpack][data-value="${item.cyber?'implants':'gear'}"]`)
      next?.focus({preventScroll:true})
      if(row)row.scrollIntoView({block:'nearest'})
      const label=action==='redEquip'?(item.cyber?'Установлено':'В снаряжении'):action==='redUnequip'?'В рюкзаке':'Убрано из рюкзака'
      return toast(label+' · '+item.name)
    }
    case 'redShop':{
      if(!isRed(h))return
      const temporary=v==='loanCyber'||v==='loanGear'
      if(temporary&&!h.missions.active)return
      const cyber=v==='cyber'||v==='loanCyber'||v.startsWith('zone:')
      const category=temporary||v==='cyber'||v==='gear'?'':v
      show(temporary?'Выдача на миссию':cyber?'Киберимпланты':category?'Снаряжение':'Ночной рынок',shop(h,d,cyber,temporary,category))
      return
    }
    case 'redBrowse':
    case 'redToggleFilter':
    case 'redClearFilters':
      if(isRed(h)&&target.closest('.redShop'))refreshShop(h,d,target.closest('.redShop'),target)
      return
    case 'redOutfitStep':
      if(isRed(h)&&target.closest('.redOutfit'))stepOutfit(h,d,target)
      return
    case 'redBuyOutfit':{
      const card=target.closest('.redOutfit')
      if(!isRed(h)||!card||!card.closest('.redShop:not([data-mission])'))return
      const keys=outfitKeys(card)
      const error=buyOutfit(h,keys,card.closest('.redShop').querySelector('[data-red-direct]')?.checked)
      if(!error)render()
      return receipt(h,d,target,error,{outfit:keys})
    }
    case 'redBuy':
    case 'redRemove':{
      if(!isRed(h)||!kitItem(v))return
      const discarded=action==='redRemove'&&writeOff(h,kitItem(v))
      const temporary=target.closest('.redShop')?.hasAttribute('data-mission')
      const stowed=action==='redRemove'&&!temporary&&!discarded&&grantedOnly(h,v)
      const delta=action==='redBuy'?1:-1
      const direct=delta>0&&target.closest('.redShop')?.querySelector('[data-red-direct]')?.checked
      const error=temporary?missionPurchase(h,v,delta):changePurchase(h,v,delta,false,direct)
      if(!error){
        render()
        const panel=$('editor').querySelector('.redMission')
        if(temporary&&panel)panel.open=true
      }
      if(dialog)return receipt(h,d,target,error,{discarded,stowed})
      return toast(error||(discarded?'Списано без возврата eb · ':stowed?'В рюкзаке · ':'Покупка отменена · ')+kitItem(v).name)
    }
    case 'redRepair':
      if(!isRed(h)||v!=='fleshweave'&&(!Object.hasOwn(h.wear,v)||!h.wear[v]))return
      repairArmor(h,v)
      render()
      return
    case 'redCollect':
      if(!isRed(h))return
      recoverArrows(h,v)
      return render()
    case 'redReload':
    case 'redFire':
    case 'redSmart':
    case 'redAttack':
    case 'redSnag':
    case 'redDamage':{
      if(!isRed(h))return
      const weapon=combatWeapon(h,v)
      if(!weapon?.skill)return
      if(action==='redSnag')return snagItem(h,d,weapon,target,redTools(target))
      if(action==='redDamage')return rollRedDamage(d,weapon,target,askDice,show)
      if(action==='redReload'){
        const key=target.closest('.redAmmo').querySelector('[data-red-ammo]')?.value
        const error=reload(h,weapon,key)
        return error?toast(error):refreshRed(target)
      }
      if(action==='redSmart'){
        const check=smartRetry(target,d,weapon,readDodge(modal))
        return check?rollRedCheck(check):toast('Проверьте результат Уклонения.')
      }
      return weapon.caliber?fireRed(weapon,target):rollRedSkill(weapon.skill,weapon)
    }
    case 'pfFolk':
      update('ancestry',v)
      $('editor').querySelector('[data-action=pfFolk][aria-pressed=true]').focus({preventScroll:true})
      return
    case 'pfFeat':return update('ancestryFeat',v)
    case 'pfFirstClassFeat':return update('classFeat',v)
    case 'pfSecondClassFeat':return update('secondFeat',v)
    case 'pfBonusClassFeat':return update('bonusClass',v)
    case 'pfFirstSkill':return update('skillFeat',v)
    case 'pfSecondSkill':return update('secondSkill',v)
    case 'pfClass':return update('profession',v)
    case 'pfBackground':return update('background',v)
    case 'pfFist':return update('kit','fist')
    case 'pfAssist':
      if(!isPF(h)||ui.step!==8||ui.pfAssist===(v==='on'))return
      ui.pfAssist=v==='on'
      try{
        if(ui.pfAssist)localStorage.setItem(prefix+'pfAssist.'+current,'1')
        else localStorage.removeItem(prefix+'pfAssist.'+current)
      }catch{toast('Не удалось запомнить режим листа')}
      render()
      document.querySelector('.pfModes [aria-pressed=true]')?.focus({preventScroll:true})
      return
    case 'pfFree':return freeRoll(v)
    case 'pfAdjust':
      if(adjustSheet(h,d,v))render()
      else toast('Расход записан в сохранённом ходу. Отмените действие или перейдите к следующему ходу в помощнике.')
      return
    case 'pfRunes':return show('Рунный репертуар',runeForm(h))
    case 'pfRuneAdd':return editRuneForm(h,target.form,v)
    case 'pfInvoke':return update('discipline.invoke',v)
    case 'pfFadeTattoo':
      if(h.profession==='runesmith'&&h.battle.tattoo&&!h.battle.inactiveTattoo&&!h.log.length){
        h.battle.faded=true
        delete h.battle.signs.body
        h.battle.invoke=[]
        render()
      }
      return
    case 'pfGraveFocus':if(refocus(h,true))render();return
    case 'pfPackActive':case 'pfPackSecond':
      if(chooseMember(h,d,v,action==='pfPackSecond'))render()
      return
    case 'pfPartnerEdit':{
      showPartnerForm(v)
      if(target.closest('.pfAwards'))modal.querySelector('.modalBody').dataset.returnAward=$('pfAward').value
      return
    }
    case 'pfRequirement':{
      const kind=v.split('.')[0],back=advancePosition(target.closest('[data-advance]'))
      if(kind==='deity')show('Божества, пантеоны и заветы',pfView.deityPicker(h))
      else showPartnerForm(kind)
      modal.querySelector('.modalBody').returnAdvance=back
      return
    }
    case 'pfAnimalPick':return refreshPartner($('pfPartnerEdit'),h,d,v)
    case 'pfPartnerCheck':{
      if(!ui.pfAssist)return freeRoll('petCheck:'+v)
      const [kind,index]=v.split(':')
      const [name,bonus]=partnerChecks(partnerInfo(h,d,kind))[index]
      return show(name+' · '+sign(bonus),'<p>'+pfView.result(h.manual||dice(20),bonus,h.dc)+'</p>')
    }
    case 'pfPartnerAct':{
      const [kind,mode]=v.split(':')
      if(takePartnerAction(h,kind,mode,dice))render()
      return
    }
    case 'pfPartnerDamage':case 'pfPartnerHeal':{
      const input=target.closest('.pfHealth').querySelector('input')
      if(!input.value||!input.checkValidity()){input.focus();input.reportValidity();return}
      const type=target.closest('.pfPet').querySelector('[name=damageType]')?.value
      if(changePartnerHealth(h,d,v,Number(input.value)*(action==='pfPartnerDamage'?-1:1),type,healthPF))render()
      return
    }
    case 'pfMode':{
      const b=h.battle
      if(v==='panache'&&h.profession==='swashbuckler')b.panache=b.panache?0:2
      else if(v==='instinct'&&h.profession==='barbarian'&&!b.rage)b.instinct=!b.instinct
      else if(v==='other'&&b.prey)b.other=!b.other
      else if(h.profession==='investigator')changePlan(h,d.combat.plan,v)
      else if(['banner','immediate','sacrifice'].includes(v))editPF(h,'discipline.'+v)
      else editPF(h,'tactic.'+v)
      return render()
    }
    case 'pfPrep':
      if(d.resources)h.battle.prepared=clamp(h.battle.prepared+i,0,d.resources.prepared)
      return render()
    case 'pfBreak':if(takeBreak(h))render();return
    case 'pfPreventDeath':
      if(heroRecovery(h,true))render()
      return
    case 'pfEnd':
      return show('Завершить бой?', '<p>Завершатся ярость, кураж и гимн. Новый бой начнётся с первого хода. ПЗ, выбранная добыча и потраченные ресурсы сохранятся.</p>'+button('pfEndNow','Завершить бой','','primary wide'))
    case 'pfEndNow':endEncounter(h);modal.close();return render()
    case 'pfHeroRecovery':
      return show('Героическое восстановление','<p>Потратить все очки героя, когда значение «При смерти» должно увеличиться? Герой стабилизируется с 0 ПЗ без увеличения ранения.</p>'+button('pfRecoverNow','Потратить очки','','primary wide'))
    case 'pfRecoverNow':
      if(heroRecovery(h)){modal.close();render()}
      return
    case 'pfSneak':return update('sneak',Number(!h.sneak))
    case 'pfAssurance':{
      const t=d.checks[i]
      if(!t?.assurance)return
      return show('Уверенность · '+t.key,'<p>'+(ui.pfAssist?pfView.result(10,t.assurance-10,h.dc):t.assurance)+'</p><p>Фиксированный результат равен 10 плюс бонус владения. Характеристика, бонусы и штрафы не учитываются.</p>')
    }
    case 'pfCheck':{
      if(!ui.pfAssist)return freeRoll('check:'+i)
      const t=d.checks[i]
      const die=h.manual||dice(20)
      if(t.strategy){
        d.combat.plan.checked=true
        render()
      }
      return show(t.key+' · '+sign(t.bonus),'<p>'+pfView.result(die,t.bonus,h.dc)+'</p>'+
        (t.strategy?'<p>Стратагема навыка · +'+t.strategy+' учтено</p>':'')+
        (h.manual?'<p>Ваш к20 · '+die+'</p>':button('pfCheck','Бросить ещё','dices','primary wide',i))+
        (h.heroPoints?button('pfReroll','Перебросить за 1 очко героя','','wide',i,'data-bonus="'+t.bonus+'"'):''))
    }
    case 'pfReroll':{
      if(!h.heroPoints||!d.checks[i])return
      const t=d.checks[i]
      h.heroPoints--
      render()
      return show(t.key+' · Переброс','<p>'+pfView.result(dice(20),Number(target.dataset.bonus),h.dc)+'</p><p>Используйте второй результат. Очков героя осталось · '+h.heroPoints+'</p>')
    }
    case 'pfFreeArchetype':{
      const confirm=h.freeArchetype&&pfView.disableFree(h)
      if(confirm)return show('Отключить свободный архетип?',confirm)
      return update('freeArchetype',Number(!h.freeArchetype))
    }
    case 'pfDisableFree':{
      modal.close()
      if(v==='copy'){
        const copy=structuredClone(h)
        copy.name=nameOf(h)+' · копия'
        editPF(copy,'freeArchetype',0)
        return use(null,copy,5)
      }
      return update('freeArchetype',0)
    }
    case 'pfMoveArchetypes':
      if(!moveArchetypes(h))return show('Перенос не выполнен','<p>Возврат черты класса меняет другие выборы героя. Проверьте пересекающиеся требования. Исходные черты сохранены.</p>')
      return render()
    case 'pfSecondClass':{
      const field=$('editor').querySelector('[data-key="secondFeat"]')
      field?.scrollIntoView({block:'center'})
      return field?.focus({preventScroll:true})
    }
    case 'pfChooseDeity':return show('Божества, пантеоны и заветы',pfView.deityPicker(h))
    case 'pfDeity':
      update('deity',v)
      return finishRequirement()
    case 'pfChooseAdvance':return show('Развитие героя',pfView.advancePicker(h,d,v))
    case 'pfAdvance':{
      const [slot,key]=v.split('.')
      modal.close()
      return update('picks.'+slot,key)
    }
    case 'pfRollGifts':
      if(isPF(h)&&rollDailyGifts(h,dice))render()
      return
    case 'pfPickSpell':{
      const body=spellPicker(h,v)
      if(body)show('Выберите заклинание',body)
      return
    }
    case 'pfLearn':{
      const [field,n,key]=v.split('.')
      if(selectSpell(h,field,Number(n),key)){normalizePF(h);modal.close();render()}
      return
    }
    case 'pfCast':{
      const [n,cost,mode]=v.split('.')
      if(castPF(h,Number(n),{cost:Number(cost),linger:mode==='linger',melee:mode==='melee'||mode==='ampMelee',amp:mode==='amp'||mode==='ampMelee',spellstrike:mode==='strike'},dice)){
        render()
        toast(document.querySelector('.pfMagic .pfLog').textContent)
      }
      return
    }
    case 'pfDay':return show('Начать новый день?', '<p>Восстановятся дневные ресурсы. Инвестирование сохранится только для надетых вещей. Завершатся боевые эффекты класса и очистится журнал. Лечение не применяется.</p>'+button('pfStartDay','Ежедневная подготовка','stars','primary wide'))
    case 'pfStartDay':beginDay(h);modal.close();return render()
    case 'pfRefocus':if(refocus(h))render();return
    case 'pfAct':
      if(takeAction(h,v,dice))render()
      return
    case 'pfUndo':undoAction(h);return render()
    case 'pfNext':nextTurn(h);return render()
    case 'pfReaction':h.reaction=!h.reaction;return render()
    case 'pfState':return show('Состояния и опыт',pfView.stateForm(h,d))
    case 'pfIntercept':case 'pfHP':case 'pfDamage':case 'pfHeal':case 'pfRecovery':case 'pfRecoveryMark':return pfHealthChange(action,i)
    case 'random':use(null,isPF(h)?{...createPF(true),name:randomName()}:createHero(true));toast('Новый герой добавлен в библиотеку');return
    case 'library':return show('Мои герои',view.library([...heroes].reverse(),current,localApp,v))
    case 'load':return use(v,null,8)
    case 'buildHero':return use(v)
    case 'copy':{
      const hero=structuredClone(heroes.get(v))
      hero.name=(isRed(hero)?nameOf(hero).slice(0,62):nameOf(hero))+' · копия'
      return use(null,hero)
    }
    case 'delete':return show('Удалить героя?',`<p>«${esc(nameOf(heroes.get(v)))}» будет удалён из библиотеки.</p><div class="row">${button('confirmDelete','Удалить','trash-2','danger',v)}${button('library','Отмена')}</div>`)
    case 'confirmDelete':
      try{localStorage.removeItem(prefix+v)}catch{show('Ошибка','Не удалось удалить сохранение.');return}
      try{localStorage.removeItem(prefix+'pfAssist.'+v)}catch{}
      try{localStorage.removeItem(prefix+'redSkills.'+v)}catch{}
      heroes.delete(v)
      positions.delete(v)
      if(v===current){current=null;switchSystem(system)}
      else if(!current)switchSystem(system,{home:true})
      return show('Мои герои',view.library([...heroes].reverse(),current,localApp))
    case 'edit':return showEdit()
    case 'toCasting':{
      const title=$('pfCastingTitle')
      title.focus({preventScroll:true})
      title.scrollIntoView({block:'start'})
      return
    }
    case 'toActions':{
      const block=reader.querySelector('details')
      if(block){block.open=true;block.querySelector('summary').focus();block.scrollIntoView({block:'start'})}
      return
    }
    case 'monsterRoll':{
      const expr=damageRoll(v)
      if(!expr)return
      return askDice('Бестиарий · '+v,[expr],next=>{
        const values=Array.from({length:expr.count},()=>next(expr.sides))
        const total=values.reduce((sum,n)=>sum+n,expr.bonus)
        target.closest('li').querySelector('output').textContent=v+' → '+total+' · броски '+values.join(', ')
      })
    }
    case 'pfEncounter':case 'encounter':selectScene(action==='pfEncounter');return showScene()
    case 'pickEnemy':
      modal.close()
      if(sceneBook===pfGuide.book)return guide.open&&ref.catalog===pfGuide?section(19,true):openGuide(pfGuide,19)
      return guide.open&&ref.catalog===dndGuide?section(11,true):openGuide(dndGuide,11)
    case 'enemy':{
      const enemy=entryFor(v)
      if(!enemy?.cr&&!pfEnemy(enemy))return
      selectScene(!!enemy.pf)
      const hp=enemy.pf?Number(enemy.fields.ПЗ):enemy.hp
      if(encounter.rows.length>=60){target.textContent='Уже 60 участников';return}
      const count=encounter.rows.filter(r=>r.key===v).length
      const bonus=parseInt(enemy.pf?enemy.fields.Внимание:enemy.fields.Инициатива)||0
      const enter=next=>{
        encounter.rows.push({name:enemy.name+(count?' '+(count+1):''),key:v,hp,max:hp,init:next(20)+bonus})
        encounter.round=encounter.turn=0
        showScene()
      }
      return enemy.pf?enter(dice):askDice('Инициатива · '+enemy.name,[{count:1,sides:20,bonus}],enter)
    }
    case 'guest':return show('Участник сцены',`<form id="guest" class="stack"><label class="field">Имя<input name="name" required maxlength="60" value="Герой"></label><label class="field">Максимум хитов<input name="hp" type="number" min="1" max="9999" required value="10"></label><label class="field">Инициатива<input name="init" type="number" min="-50" max="100" required value="${sceneBook===pfGuide.book?dice(20):''}"></label>${sceneBook===pfGuide.book?'':button('guestInitiative','Бросить инициативу','dices','small')}<button class="primary">Добавить в бой</button></form>`)
    case 'guestInitiative':return askDice('Инициатива',[{count:1,sides:20}],next=>{target.form.elements.init.value=next(20)})
    case 'nextActor':nextCombatant(encounter);return showScene()
    case 'hurtActor':case 'healActor':{
      const row=encounter.rows[i]
      const n=Number($('amount'+i).value)
      if(!row||!Number.isSafeInteger(n)||n<=0)return
      row.hp=clamp(row.hp+(action==='hurtActor'?-n:n),0,row.max)
      return showScene()
    }
    case 'dropActor':
      encounter.rows.splice(i,1)
      if(i<encounter.turn)encounter.turn--
      if(encounter.turn>=encounter.rows.length)encounter.turn=0
      if(!encounter.rows.length)encounter.round=0
      return showScene()
    case 'endEncounter':return show('Очистить сцену?',button('resetEncounter','Очистить список','','primary')+button(sceneBook===pfGuide.book?'pfEncounter':'encounter','Отмена'))
    case 'resetEncounter':encounter=readEncounter({level:encounter.level,players:encounter.players},sceneBook);return showScene()
    case 'bastion':return showBastion()
    case 'order':h.bastion.orders[i]=!h.bastion.orders[i];save();return showBastion()
    case 'week':{
      const finish=value=>{advanceBastion(h,value);save();showBastion()}
      if(bastionOrders(h).length)return finish()
      return askDice('Бастион · событие недели',[{count:1,sides:100}],next=>finish(next(100)))
    }
    case 'effects':return show('Эффекты и защита',view.effectEditor(h,d))
    case 'tick':tickEffects(h);break
    case 'powers':return show('Умения класса',view.classMenu(h,d))
    case 'usePower':{
      const use=next=>{
        const message=useClassPower(h,v,next)
        render()
        show('Умения класса',view.classMenu(h,d,message||'Сейчас это умение недоступно.'))
      }
      const resource=d.resources.find(r=>r.key===v)
      return resource?.action==='wind'&&!d.effects.hope?
        askDice(resource.name,[{count:1,sides:10,bonus:d.counts.fighter}],use):use(dice)
    }
    case 'sorcery':return show('Очки чародейства',view.sorceryMenu(h,d))
    case 'convert':{
      const converted=convertSorcery(h,v)
      render()
      return show('Очки чародейства',view.sorceryMenu(h,d,converted?'Обмен выполнен · '+target.textContent:'Обмен недоступен.'))
    }
    case 'endFocus':stopFocus(h);return render()
    case 'focusTarget':h.focus.self=!h.focus.self;return render()
    case 'focusBonus':return show(heroSpell(h,h.focus.id).name,view.focusBonusForm())
    case 'clearFocusBonus':delete h.focus.bonus;return render()
    case 'focusCheck':return show('Концентрация',view.focusCheck(h))
    case 'resolveFocus':{
      const resolve=next=>{
        const result=resolveFocus(h,v,next)
        render()
        show('Концентрация',view.focusCheck(h,result))
      }
      return v==='roll'?askTest('Концентрация · Телосложение',{kind:'concentration',key:2},resolve):resolve(dice)
    }
    case 'buffs':return show('Бафы от союзников',view.buffMenu(h))
    case 'dropBuff':
      h.buffs.splice(i,1)
      render()
      return show('Бафы от союзников',view.buffMenu(h))
    case 'summons':return show('Призванные существа',view.summonMenu(h,d))
    case 'editSummon':return show(i<0?'Новое существо':'Изменить существо',view.summonEditor(h,d,i))
    case 'dropSummon':
      if(h.summons[i].battle){
        delete h.summons[i].battle
        h.summons[i].temp=0
      }else h.summons.splice(i,1)
      render()
      return show('Призванные существа',view.summonMenu(h,d))
    case 'summonEffect':{
      const s=summonStats(d,h.summons[i]),r=s.rolls[Number(target.dataset.roll)]
      return roll(r.label+' · '+s.name,r.sides,r.bonus,r.count)
    }
    case 'summonAttack':case 'summonDamage':{
      const s=summonStats(d,h.summons[i])
      if(!s.canAttack)return
      if(action==='summonAttack')return roll('Атака · '+s.name,20,s.attack,1)
      const parts=damageRoll(s.damage)
      if(parts||/^\d{1,4}$/.test(s.damage))return roll('Урон · '+s.name+(s.extra?' · Иссушающий удар +'+s.extra:''),parts?.sides||0,(parts?.bonus??Number(s.damage))+s.extra,parts?.count||0)
      return
    }
    case 'effect':{
      if(!Object.hasOwn(durations,v)||isPF(h))return
      if(h.effects[v])delete h.effects[v]
      else h.effects[v]=durations[v][1]
      target.setAttribute('aria-pressed',!!h.effects[v])
      target.querySelector('span').textContent=durations[v][0]+(h.effects[v]?' · '+h.effects[v]+' р.':'')
      target.querySelector('use').setAttribute('href','./assets/icons.svg#'+(h.effects[v]?'check':'plus'))
      return render()
    }
    case 'ward':{
      const [k,type]=v.split('_')
      if(isPF(h)||!Object.hasOwn(h.wards,k)||!damageTypes.includes(type))return
      const active=h.wards[k].includes(type)
      h.wards[k]=active?h.wards[k].filter(t=>t!==type):[...h.wards[k],type]
      target.setAttribute('aria-pressed',!active)
      return render()
    }
    case 'stateToggle':case 'stateOff':case 'stateMore':case 'stateLess':return changeState(target)
    case 'deathSave':return applyDeathSave(v)
    case 'playState':return show('Состояния и опыт',view.statusEditor(h))
    case 'inspire':
      h.inspiration=!h.inspiration
      target.setAttribute('aria-pressed',h.inspiration)
      return render()
    case 'condition':{
      setCondition(h,v,!h.conditions.includes(v))
      render()
      return show('Состояния и опыт',view.statusEditor(h))
    }
    case 'death':{
      if(!/^death(Successes|Fails)\.[0-3]$/.test(v))return
      const [key,count]=v.split('.')
      h[key]=Number(count)
      if(h[key]===3){
        h[key==='deathFails'?'deathSuccesses':'deathFails']=0
        render()
        return show('Состояния и опыт',view.statusEditor(h))
      }
      for(const b of target.parentElement.children)b.setAttribute('aria-pressed',b===target)
      return render()
    }
    case 'purse':return show('Монеты и настройка',view.purseEditor(h,d))
    case 'spellAttack':return roll('Атака · '+d.magic.sources[i].label,20,0,1,{kind:action,key:i})
    case 'hitBonus':return rollDamage('При попадании',{sides:0,count:0,bonus:0},extraDamage(d,{spell:true}),target.hasAttribute('data-critical'))
    case 'attack':case 'cantrip':{
      const a=action==='attack'?d.attacks[i]:d.cantrips[i]
      return roll('Атака · '+a.name,20,0,1,{kind:action,key:i})
    }
    case 'damageRoll':case 'spellDamage':{
      const a=action==='damageRoll'?d.attacks[i]:d.cantrips[i],parts=damageRoll(a.damage)
      if(parts)return rollDamage('Урон · '+a.name,parts,extraDamage(d,a),target.hasAttribute('data-critical'))
      return
    }
    case 'portrait':return $('portrait').click()
    case 'cancelCrop':return crop.close()
    case 'saveCrop':return crop.close('save')
    case 'portraitStyle':
      if(v!=='custom')h.portraitStyle=v
      h.portraitHidden=!!h.portrait&&v!=='custom'
      break
    case 'resetPortrait':h.portrait='';h.portraitHidden=false;break
    case 'rename':h.name=randomName();break
    case 'level':
      if(isPF(h))return update('level',clamp(h.level+i,1,20))
      changeLevel(h,d,clamp(h.level+i,1,20))
      break
    case 'scorePoint':{
      if(screenView!==view||ui.step!==3)return
      const input=target.closest('.stepButtons').querySelector('[data-key]')
      const key=input.dataset.key,index=Number(key.split('.')[1])
      const options=scoreChoices(h,index)
      const value=h.mode==='manual'?h.scores[index]+i:options[options.indexOf(h.scores[index])+i]
      if(value===undefined)return
      update(key,value)
      focusStep($('editor').querySelector('[data-key="'+key+'"]').closest('.stepButtons'),i)
      return
    }
    case 'transferPoint':return transferPoint(target,i)
    case 'resetBg':clearBackgroundFilters();return render()
    case 'bg':{
      const scroll=target.parentElement.scrollTop
      changeBg(i)
      $('editor').querySelector('.bgList').scrollTop=scroll
      return
    }
    case 'addGiftSpell':{
      const form=target.form
      const id=form.elements.spellChoice.value
      if(!id||new FormData(form).getAll('spell').includes(id))return
      $('giftSpells').insertAdjacentHTML('beforeend',view.rewardSpellRow(id))
      form.elements.spellSearch.value=''
      refreshGiftSpells(form)
      $('giftSpells').lastElementChild.scrollIntoView({block:'nearest'})
      return
    }
    case 'dropGiftSpell':{
      const form=target.form
      target.closest('.giftSpell').remove()
      return refreshGiftSpells(form)
    }
    case 'customBg':return show('Своя предыстория',view.backgroundForm(h,d))
    case 'wowReward':{
      const entry=entryFor(v)
      if(!h?.wow||!entry?.wow||!reader.open||modal.open)return
      const gift=entry.spell?{name:entry.name,stat:d.magic.sources.find(s=>s.key==='job')?.stat,
        spells:[{id:entry.spell.id,mode:'slots'}]}:{feat:entry.name}
      reader.close()
      show('Награда мастера · '+entry.name,view.rewardForm(gift,true))
      if(entry.spell)$('campaignReward').elements.stat.focus()
      return
    }
    case 'reward':return show(v?'Изменить награду':'Добавить черту или бонус',view.rewardForm(h.rewards.find(r=>r.id===v),h.wow))
    case 'removeReward':{
      const reward=h.rewards.find(r=>r.id===v)
      if(!reward)return
      return show('Убрать награду?',view.info('Награда мастера',reward.name)+button('confirmReward','Убрать','','primary wide',v))
    }
    case 'confirmReward':
      h.rewards=h.rewards.filter(r=>r.id!==v)
      modal.close()
      return render()
    case 'race':
    case 'wowRace':
      if(h.race===i&&(raceCatalog(h)===wowFolk)===(action==='wowRace'))return
      h.wowRace=action==='wowRace'
      h.race=i;h.line=0
      break
    case 'job':
    case 'wowJob':
    case 'confirmWowJob':{
      const warcraft=action!=='job'
      if(h.job===i&&(jobCatalog(h)===wowJobs)===warcraft)return
      if(action==='wowJob'&&h.path.length)return show('Сменить основной класс?',
        '<p>Классы Азерота не поддерживают мультиклассирование. Все уровни героя перейдут в класс «'+esc(wowJobs[i].name)+'».</p>'+
        button('confirmWowJob','Сменить класс','','primary wide',i))
      h.wowJob=warcraft
      h.path=warcraft?[]:h.path.map(k=>k===d.c.id?classes[i].id:k)
      h.job=i;h.subclass=h.gear=h.order=0
      h.plus1=h.plus2=-1
      h.armor=h.shield='auto'
      h.style=['fighter','paladin'].includes(jobFor(h).id)?'Оборона':'Стрельба'
      h.choices=Object.fromEntries(Object.entries(h.choices).filter(([k])=>!k.startsWith('class')&&!k.startsWith('mastery')))
      for(const k of ['cantrip','book','prepared','style']) delete h.picks[k]
      for(const k of Object.keys(h.spent)) if(/^(r\d+|slot\d+|pact\d+|hitDice)/.test(k)) delete h.spent[k]
      h.createdSlots=[]
      if(action==='confirmWowJob'){modal.close();return render()}
      break
    }
    case 'rollStats':return rollAbilities()
    case 'group':ui.group=v;clearSearch();break
    case 'autoSpells':changeSpell(h,d.magic,activeGroup());clearSearch();break
    case 'spell':changeSpell(h,d.magic,activeGroup(),v);break
    case 'buy':if(equipment[i].price!=null&&shopPrice(equipment[i],d.discount)<=d.gold&&h.cart.length<500)h.cart.push(i);break
    case 'removeItem':h.cart.splice(h.cart.indexOf(i),1);break
    case 'restSlots':return show('Восстановление ячеек',view.recoveryMenu(d))
    case 'rest':rest(h,d,v==='long',v==='recover');toast('Ресурсы восстановлены после отдыха');break
    case 'slotDetails':return show('Ячейки заклинаний',view.slotDetails(d))
    case 'ownSpell':{
      show(v?'Изменить заклинание':'Своё заклинание',view.ownSpellForm(d,h.customSpells.find(s=>s.id===v)))
      return updateOwnSpellForm($('ownSpell'))
    }
    case 'deleteOwnSpell':return show('Удалить заклинание?',view.info('Своё заклинание',heroSpell(h,v).name)+
      button('confirmDeleteSpell','Удалить','','primary wide',v))
    case 'confirmDeleteSpell':
      setCustomSpell(h,v,null)
      modal.close()
      return render()
    case 'spellRolls':{
      const [source,id]=v.split('|'),spell=heroSpell(h,id)
      if(spell)return showSpellRolls(source,spell,h.focus?.id===id?h.focus.level:spell.level)
      return
    }
    case 'cast':{
      const cast=castingOptions(h,d,v)
      if(!cast)return
      const only=cast.options.length===1&&cast.options[0]
      const choose=timedSpell(cast.spell)||['armor','longstrider'].includes(spellEffects[cast.spell.en])||only?.pool?.level&&cast.undead?.length
      if(!choose&&only&&(!only.pool?.level||!cast.hasFreeUse&&only.pool.level===cast.spell.level))return performCast(v,only.method)
      return show(cast.spell.name,view.castMenu(cast,h.focus,d.attacks,h.focus&&heroSpell(h,h.focus.id)))
    }
    case 'castWith':return performCast(v,target.dataset.method,{
      self:modal.querySelector('[name=self]')?.value!=='off',choice:modal.querySelector('[name=choice]')?.value,
      weapon:modal.querySelector('[name=weapon]')?.value,heal:Number(modal.querySelector('[name=heal]')?.value)
    })
    case 'applyHp':{
      const amount=positiveAmount($('hpAmount'))
      if(!amount)return
      return applyHealth(v==='damage'?-amount:amount,$('hpCritical')?.checked,$('damageType').value)
    }
    case 'spend':case 'restore':return changeResource(v,action==='spend'?1:-1)
    case 'resource':
      return show('Новый ресурс',`<form id="addResource"><label class="field">Название<input name="label" required maxlength="60" pattern=".*\\S.*"></label><label class="field">Максимум<input name="max" type="number" value="1" min="1" max="999" required></label><label class="field">Восстановление<select name="reset"><option value="long">Долгий отдых</option><option value="short">Короткий отдых</option></select></label><button class="primary wide">Добавить</button></form>`)
    case 'dropResource':
      h.resources.splice(i,1)
      for(let j=i;j<h.resources.length;j++)h.spent['custom'+j]=h.spent['custom'+(j+1)]||0
      delete h.spent['custom'+h.resources.length]
      break
    case 'saveRoll':
      if(d.effects.circle||d.effects.purity)return show('Спасбросок · '+abilities[i],view.saveContext(d,i))
      return roll('Спасбросок · '+abilities[i],20,0,1,{kind:'saveRoll',key:i})
    case 'saveContext':return roll('Спасбросок · '+abilities[i],20,0,1,{kind:target.dataset.kind,key:i})
    case 'test':case 'skill':case 'initiative':{
      const label={test:abilities[i],skill:skillLabel(v),saveRoll:'Спасбросок · '+abilities[i],initiative:'Инициатива'}
      return roll(label[action],20,0,1,{kind:action,key:action==='skill'?v:i})
    }
    case 'dice':
      return show('Бросок костей',view.diceControls())
    case 'roll':return roll('Бросок костей',i,clamp($('mod').value,-99,99),clamp($('count').value,1,50))
    case 'export':return showExport()
    case 'redPdf':if(isRed(h))return redPdfExport(h,false,modal,show,deliverRedPdf);return
    case 'lss':download(true);return modal.close()
    case 'checkHero':if(!isPF(h))show('Проверить персонажа',view.ruleReport(h,d));return
    case 'allowRule':{
      if(isPF(h))return
      const body=modal.querySelector('.modalBody'),top=body.scrollTop
      if(h.rulePermissions.includes(v))h.rulePermissions=h.rulePermissions.filter(id=>id!==v)
      else if(h.rulePermissions.length<100)h.rulePermissions.push(v)
      else return toast('Сохранено 100 разрешений. Сначала отмените одно из них.')
      save()
      body.innerHTML=view.ruleReport(h,d)
      body.scrollTop=top
      Array.from(body.querySelectorAll('[data-action=allowRule]')).find(el=>el.dataset.value===v)?.focus({preventScroll:true})
      return
    }
    case 'swapTools':h.swapTools=!h.swapTools;break
    case 'resetAdjustment':delete h.adjustments[v];break
    case 'resetAdjustments':h.adjustments={};break
    case 'download':download();return modal.close()
    case 'json':return show('JSON персонажа',`<textarea readonly rows="14">${esc(JSON.stringify(h,null,2))}</textarea>${button('download','Скачать JSON','download','primary wide')}`)
    case 'print':
      if(isRed(h))return redPdfExport(h,true,modal,show,deliverRedPdf)
      modal.close()
      ui.compactPrint=v==='compact'
      if(!android)return window.print()
      preparePaper()
      return requestAnimationFrame(()=>android.postMessage('print'))
    case 'import':return $('import').click()
    case 'redSelectImport':
      if(dialog&&pendingFile)return previewImport(v==='back'?undefined:{legacyIndex:Number($('redImportChoice').value)})
      return
    case 'resolveImport':{
      const inputs=[...modal.querySelectorAll('#mapping select')]
      if(inputs.some(el=>!el.reportValidity()))return
      return previewImport(Object.fromEntries(inputs.map(el=>[el.dataset.key,Number(el.value)])))
    }
    case 'confirmImport':
      if(pendingHero)acceptImport(pendingHero,8)
      return
    case 'reference':
      return openGuide(activeGuide(),system==='red'&&v?i:ALL)
    case 'closeGuide':return guide.close()
    case 'refHome':return section(ALL,true)
    case 'refSaved':return section(SAVED,true)
    case 'refType':return guide.open?section(i):openGuide(activeGuide(),i)
    case 'refReset':return section(refType,true)
    case 'clearRef':
      $('refQuery').value=''
      $('refQuery').focus()
      return updateGuide()
    case 'bookmark':return toggleBookmark(v)
    case 'about':
      return show('О проекте',`<p>Независимый конструктор персонажей для D&D 5e24, Pathfinder 2e Remaster и Cyberpunk RED. Персонажи и портреты хранятся локально.</p><p>Cyberpunk RED · R. Talsorian Games. ${redView.credit} Вертикальный бланк включён с разрешения на использование в Кузнице.</p><p>Доступны «Уличная крыса», «Бегущий по грани» и «Идеал», Ночной рынок и становление. На листе есть ролевые действия, магазины оружия, травмы и лечение. Для Нетраннера доступна настройка кибердеки, для Кочевника — семейный автопарк. Мастерская учитывает стоимость материалов. В «Соло удачи 2045» можно вести контракты наёмника, получать снаряжение на миссию и пилотировать силовую броню ACPA. Ситуативные эффекты и изменения изготовленных предметов записывайте вручную. Полные тексты книг и дополнений в приложение не входят.</p><p>Памятки Pathfinder подготовлены по книгам Paizo. В расширенном справочнике использованы игровые данные PF2e для Foundry VTT и терминология <a href="https://gitlab.com/gnuraco/pf2r" target="_blank" rel="noopener">PF2R</a> от Doctor и сообщества. Часть карточек содержит только параметры. Русские названия народов и универсальных родословных сверены с <a href="https://pf2.ru/ancestries" target="_blank" rel="noopener">PF2.ru</a>. В D&D добавлены памятки Кузницы, параметры и фрагменты SRD на английском. Часть карточек содержит только параметры. Русский перевод полных описаний основной подборки D&D — команда <a href="https://next.dnd.su/" target="_blank" rel="noopener">DnD.su</a>. Названия навыков соответствуют листу Long Story Short (SRD). У каждой переведённой статьи есть ссылка на источник. Дополнительные материалы и варианты 5e14 согласуйте с мастером.</p><p>${localApp?'Справочник входит в приложение. Перед удалением приложения сохраните героев в JSON.':'Когда внизу страницы появится «Доступно офлайн», можно открыть этот же адрес без интернета в том же браузере.'} Внешним ссылкам нужна сеть.</p><p>Расчёты D&D охватывают базовые правила одного класса. Особые условия черт и ситуативные эффекты проверяйте по описанию.</p><p>Includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at <a href="https://www.dndbeyond.com/srd">dndbeyond.com/srd</a>. Licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p><a href="https://github.com/Alvetore/DNDCharGen/blob/main/SOURCES.md">Все источники и лицензии</a>${pfView.notice}`)
    default:return
  }
  render()
  if(dialog) showEdit()
  if(action==='portraitStyle'){
    const root=dialog?modal:$('editor')
    root.querySelector('[data-action=portraitStyle][aria-pressed=true]').focus({preventScroll:true})
  }
})
document.addEventListener('input',e=>{
  if(e.target.hasAttribute('data-red-life-text')&&isRed(h)){
    const error=changeLife(h,e.target)
    e.target.setCustomValidity(error)
    if(error)return e.target.reportValidity()
    return save()
  }
  if(e.target.hasAttribute('data-red-edge-text')&&isRed(h))return changeEdgeLife(h,e.target,redTools(e.target))
  if(e.target.hasAttribute('data-red-agent-note')&&isRed(h)){
    saveProfile(h,d,e.target)
    return save()
  }
  if(e.target.hasAttribute('data-team-name')&&isRed(h))return changeTeam(h,e.target,askDice,save)
  if(e.target.name==='spellSearch')return refreshGiftSpells(e.target.form)
  if(e.target.form?.id==='summonForm'&&e.target.name==='search'){
    const form=e.target.form,{key,spell}=form.elements
    key.innerHTML=view.formOptions(d,spell.value,key.value,e.target.value)
    return chooseForm(form)
  }
  const {text,search,pfNumber,fort}=e.target.dataset
  if(e.target.matches('.scoreTable input[data-number]'))return syncScoreButtons(e.target)
  if(search==='redGarage')return filterGarage(e.target)
  if(search==='redShop')return refreshShop(h,d,e.target.closest('.redShop'),e.target)
  if(e.target.hasAttribute('data-red-number'))return updateRedNumber(e.target,false)
  if(fort==='name'||fort==='notes'){
    h.bastion[fort]=e.target.value
    save()
    if(fort==='name')$('editor').querySelector('[data-action=bastion] span')?.replaceChildren(h.bastion.name||'Мой бастион')
    return
  }
  if(pfNumber){
    const max=pfNumber==='manual'?20:99,min=pfNumber==='manual'?0:1
    h[pfNumber]=clamp(e.target.value,min,max)
    if(e.target.value&&Number(e.target.value)!==h[pfNumber])e.target.value=h[pfNumber]||''
    if(pfNumber==='dc')$('pfDC').textContent=h.dc
    return save()
  }
  if(text){
    h[text]=e.target.value
    if(isRed(h)&&ui.step>=3&&ui.step<=5)redView.refreshRecord(e.target)
    if(isPF(h)&&['originLore','originLore2','originLore3','originLore4','skillFocus','secondFocus','lore','loreOne','loreTwo'].includes(text))normalizePF(h)
    if(text==='custom'||text==='extra'){
      d=calculate(h)
      $('summary').innerHTML=view.summary(h,d)
      $('armorResult').innerHTML=view.armorResult(d)
    }
    save()
    if(text==='name'){
      const input=$('editor').querySelector('[data-text=name]')
      if(input&&modal.open)input.value=h.name
      if(ui.step===8)$('editor').querySelector('.hero-name span').textContent=nameOf(h)
      else $('summary').innerHTML=screenView.summary(h,d)
    }
  }
  if(search==='folk'||search==='pfJobs')pfView.filterProfiles($('editor'))
  if(search==='pfOrigins')pfView.filterOrigins($('editor'))
  if(search==='pfFeats'||search==='pfClassFeats')pfView.filterFeats(e.target)
  if(search==='pfSkills')pfView.filterSkills(e.target,d)
  if(search==='pfAdvance')pfView.filterAdvances(e.target)
  if(search==='pfDragons')pfView.filterDragons(e.target)
  if(search==='pfDeity')pfView.filterDeities(e.target)
  if(search==='pfFamiliar')filterFamiliar(e.target.form)
  if(search==='pfAnimal')searchAnimals(e.target.form)
  if(search==='pfSpells')filterSpells(e.target)
  if(search==='ref')updateGuide()
  if(search==='query'){ui.query=e.target.value;showResults()}
})
function updateRedNumber(input,commit){
  if(!isRed(h))return
  const {redNumber:key,group}=input.dataset
  const data=group?h[group]:h
  if(!input.value||!input.validity.valid){
    if(!commit)return
    input.value=input.value?clamp(input.value,+input.min,+input.max):data[key]
  }
  const previous=data[key]
  // A change on blur often repeats the last input. Replacing the next
  // button between pointerdown and click would swallow that click.
  if(previous===Number(input.value))return
  data[key]=Number(input.value)
  d=calculateRed(h)
  if(group==='stats'){
    if(d.gear.problem){
      toast(d.gear.problem)
      input.value=data[key]=previous
      d=calculateRed(h)
      return
    }
    h.damage=Math.min(h.damage,d.hp)
    if(key==='ВОЛЯ')clampReserve(h)
    h.spentLuck=Math.min(h.spentLuck,spentLimit(h))
  }
  if(syncTrauma(h,d.hp))d=calculateRed(h)
  redView.refresh(h,d,input)
  if(ui.step!==8)$('summary').innerHTML=redView.summary(h,d)
  save()
}
document.addEventListener('change',e=>{
  const el=e.target
  if(el.hasAttribute('data-red-gun')&&isRed(h))return changeGun(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-chase')&&isRed(h))return changeChase(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-upkeep')&&isRed(h))return changeUpkeep(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-elf')&&isRed(h))return changeElf(h,d,el,redTools(el))
  if(el.dataset.missionField==='tier'&&isRed(h))return changeMission(h,el,redTools(el))
  if(el.hasAttribute('data-red-acpa')&&isRed(h))return changeAcpa(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-workshop')&&isRed(h))return changeWorkshop(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-edge-life')&&isRed(h)&&h.edge.enabled)return changeEdgeLife(h,el,redTools(el))
  if(el.hasAttribute('data-red-life')&&isRed(h)){
    const error=changeLife(h,el)
    refreshRed(el,error)
    if(!error&&el.value==='custom')$('editor').querySelector('[data-red-life-text="'+el.dataset.redLife+'"]')?.focus()
    return
  }
  if(el.hasAttribute('data-red-agent')&&isRed(h))return changeAgent(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-advance')&&isRed(h))return changeAdvancement(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-housing')&&isRed(h))return changeHousing(h,d,el,redTools(el))
  if(el.dataset.redConversion&&isRed(h))return changeFbc(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-therapy')&&isRed(h))return changeTherapy(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-martial')&&isRed(h))return changeMartial(h,d,el,redTools(el))
  if(el.dataset.redCopy&&isRed(h)){
    selectGun(h,kitItem(el.dataset.redCopy),Number(el.value))
    return render()
  }
  if(el.hasAttribute('data-red-fleet')&&isRed(h))return refreshRed(el,changeFleet(h,el))
  if(el.hasAttribute('data-red-deck')&&isRed(h))return changeNet(h,d,el,redTools(el))
  if(el.hasAttribute('data-red-team')&&isRed(h)){
    if(el.type==='number')return changeTeam(h,el,askDice,msg=>{
      updateMember(h,el)
      if(msg)toast(msg)
      else save()
    })
    if(!el.hasAttribute('data-team-name'))changeTeam(h,el,askDice,msg=>refreshRed(el,msg))
    return
  }
  if(el.form?.id==='redHit'&&el.name==='zone')return changeHitZone(el.form)
  if(el.hasAttribute('data-red-fbc')){
    el.closest('.redPrice').querySelector('[data-action=redBuy]').disabled=!el.checked
    return
  }
  if(el.matches('[data-red-variant],[data-red-source],[data-red-filter],[data-red-incompatible],[data-red-direct]'))return refreshShop(h,d,el.closest('.redShop'),el)
  if(el.hasAttribute('data-red-number'))return updateRedNumber(el,true)
  if(el.dataset.condition){
    const k=el.dataset.condition
    if(h.conditions.includes(k)&&!Object.hasOwn(Object.prototype,k)){
      if(el.value)el.value=h.conditionRounds[k]=clamp(el.value,1,14400)
      else delete h.conditionRounds[k]
      render()
    }
    return
  }
  if(['allyBuff','focusBuff'].includes(el.form?.id)&&['kind','scope','mode'].includes(el.name)){
    const fields=el.form.elements
    const {kind,scope,mode,left}=fields
    if(el.name==='kind'){
      $('buffName').hidden=kind.value!=='custom'
      left.value=durations[kind.value]?.[1]??buffDuration(kind.value)
    }
    const skill=fields.skill?.value
    $('buffFields').innerHTML=view.buffFields(kind?.value||'custom',scope?.value,mode?.value)
    if(skill&&fields.skill)fields.skill.value=skill
    return
  }
  if(el.form?.id==='ownSpell')return updateOwnSpellForm(el.form)
  if(el.form?.id==='summonForm'){
    if(el.name==='key'||el.form.elements.spiritForm&&['spiritForm','sourceKey','level'].includes(el.name))return chooseForm(el.form)
    if(el.name==='spell'){
      const index=Number(el.form.dataset.index)
      return show(index<0?'Новое существо':'Изменить существо',view.summonEditor(h,d,index,{spell:el.value}))
    }
    return
  }
  if(el.id==='pfRunePicker')return editRuneForm(h,el.form)
  if(el.id==='pfRankPreview'){
    $('pfRankResult').innerHTML=rankPreview(entryFor(reader.dataset.key),Number(el.value))
    return
  }
  if(el.hasAttribute('data-spell-filter'))return filterSpells(modal.querySelector('[data-search="pfSpells"]'))
  if(el.hasAttribute('data-deity-filter'))return pfView.filterDeities(modal.querySelector('[data-search="pfDeity"]'))
  if(el.hasAttribute('data-advance-kind'))return pfView.filterAdvances(modal.querySelector('[data-search="pfAdvance"]'))
  if(el.hasAttribute('data-advance-filter')){
    el.dataset.custom='1'
    return pfView.filterAdvances(modal.querySelector('[data-search="pfAdvance"]'))
  }
  if(el.dataset.actor!==undefined){
    const row=encounter.rows[Number(el.dataset.actor)],k=el.dataset.stat
    if(!row||!['hp','init'].includes(k))return
    row[k]=clamp(el.value,Number(el.min),Number(el.max))
    el.value=row[k]
    saveEncounter()
    return
  }
  if(el.dataset.key?.startsWith('encounter.')){
    const name=el.dataset.key.split('.')[1]
    if(['players','level'].includes(name))encounter[name]=Number(el.value)
    return showScene()
  }
  if(el.dataset.key?.startsWith('room.')){
    const i=Number(el.dataset.key.split('.')[1])
    h.bastion.rooms[i]=Number(el.value)
    h.bastion.orders[i]=false
    save()
    return showBastion()
  }
  if(el.form?.id==='pfPartnerEdit'){
    // Text fields commit on blur. Replacing a preview during pointerdown
    // would remove the link before the browser delivers its click.
    if(el.matches('select,input[type=checkbox]'))refreshPartner(el.form,h,d)
    return
  }
  if(el.id==='pfWard'&&el.checked&&$('pfBlock'))$('pfBlock').checked=false
  if(el.id==='pfBlock'&&el.checked&&$('pfWard'))$('pfWard').checked=false
  if(el.dataset.pfNumber){el.value=h[el.dataset.pfNumber]||'';return}
  if(el.id==='pfRarity'||el.id==='pfKeyStat')return pfView.filterProfiles($('editor'))
  if(el.id==='pfOriginSkill'||el.id==='pfOriginRarity')return pfView.filterOrigins($('editor'))
  if(el.id==='pfAward'&&isPF(h)){
    $('pfAwardChoice').innerHTML=pfView.campaignPreview(h,el.value)
    return
  }
  if(el.form?.id==='campaignReward'){
    const form=el.form
    if(['spellLevel','spellClass'].includes(el.name))return refreshGiftSpells(form)
    for(const field of form.querySelectorAll('.customOnly'))field.hidden=!!form.elements.feat.value
    form.elements.increase.disabled=form.elements.ability.value==='-1'
    form.elements.value.closest('label').hidden=!form.elements.target.value
    return
  }
  if(el.id==='refSection')return section(Number(el.value))
  if(el.id==='refSystem')return openGuide({dnd5e24:dndGuide,pf2e:pfGuide,red:redGuide}[el.value])
  if(el.dataset.refFilter==='group'&&ref.catalog===pfGuide&&refType===10){
    const panel=$('refFilters')
    const previous=new Map([...panel.querySelectorAll('select')].map(s=>[s.dataset.refFilter,s.value]))
    panel.innerHTML=view.referenceFilters(refType,ref.catalog,el.value)
    for(const select of panel.querySelectorAll('select')){
      const previousValue=previous.get(select.dataset.refFilter)
      if(previousValue&&[...select.options].some(o=>o.value===previousValue))select.value=previousValue
    }
    panel.querySelector('[data-ref-filter=group]').focus({preventScroll:true})
  }
  if(el.dataset.refFilter)return updateGuide()
  if(!el.dataset.key||el.closest('#mapping'))return
  const key=el.dataset.key
  if(isPF(h)&&(key.startsWith('membership.')||key.startsWith('event.')||key.startsWith('threshold.')&&el.closest('[data-advance]')||el.closest('.pfFaithChoice,.pfProfileChoice'))){
    const [kind,record]=key.split('.')
    const textValue=kind==='threshold'||kind==='qualification'&&(record.startsWith('weapon-')||['grantor','united','reincarnated','mythGift','unionLanguage'].includes(record))
    const value=record&&!textValue&&el.value!==''?Number(el.value):el.value
    const records=kind==='event'?h.events:h.memberships
    const issue=kind==='event'?eventConflict(records,record,value):kind==='membership'?membershipConflict(records,record,value):''
    if(issue){
      el.value=records[record]??''
      el.setCustomValidity(issue)
      el.reportValidity()
      el.addEventListener('input',()=>el.setCustomValidity(''),{once:true})
      return
    }
    const award=el.closest('.pfAwards')&&$('pfAward').value
    const row=el.closest('[data-advance]'),back=row&&advancePosition(row)
    const panelSelector='.pfMemberships details,.pfBeliefs details,.pfEvents details,.pfArchetypes details.pfMembership'
    const panels=[...$('editor').querySelectorAll(panelSelector)]
    const open=panels.map(panel=>panel.open)
    if(kind==='learnLanguage'){
      if(!value)return
      update('spoken.'+value,Number(el.closest('[data-language-level]').dataset.languageLevel))
    }else update(key,value)
    if(back)return finishRequirement(back)
    if(award)openCampaignAward(award,false)
    if(open.some(Boolean))$('editor').querySelectorAll(panelSelector).forEach((panel,i)=>panel.open=open[i])
    const field=$('editor').querySelector('[data-key="'+key+'"]')
    if(field?.checkVisibility?.())field.focus({preventScroll:true})
    return
  }
  if(isPF(h)&&key.startsWith('study.')&&el.tagName==='INPUT'){
    const current=h.study[key.slice(6)],value=loreChoice(el.value)
    const duplicate=value&&d.checks.some(t=>t.key!==current&&t.key.toLowerCase()===value.toLowerCase())
    if(el.value.trim()&&(!value||duplicate)){
      el.value=current?.slice('Знание · '.length)||''
      el.setCustomValidity(duplicate?'Эта область уже изучена.':'Укажите название области без угловых скобок.')
      el.reportValidity()
      el.addEventListener('input',()=>el.setCustomValidity(''),{once:true})
      return
    }
  }
  if(isPF(h)&&(key.startsWith('trained.')||key==='baseSkill'||/^study\.classFeature(5|9|13|17)_skill$/.test(key))&&el.value==='@lore'){
    const i=key.startsWith('trained.')?Number(key.split('.')[1]):key
    el.value=key==='baseSkill'?h.baseSkill:key.startsWith('study.')?h.study[key.slice(6)]||'':h.trained[i]
    show('Своё Знание',pfView.loreForm(h,i))
    return $('pfLore').elements.lore.focus()
  }
  update(key,el.hasAttribute('data-number')?Number(el.value):el.value)
  if(key==='experience'||key==='exhaustion'){el.value=h[key];return}
  if(modal.open)showEdit()
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const data=new FormData(e.target)
  const formError=msg=>{
    const error=e.target.querySelector('[role=alert]')
    error.textContent=msg
    error.scrollIntoView({block:'nearest'})
  }
  if(e.target.id==='redHit'&&isRed(h)){
    const zone=data.get('zone'),kind=zone==='shield'?'normal':data.get('kind')
    const result=sheetHit(h,d,zone,Number(data.get('amount')),kind,data.has('deflect'))
    if(!result)return toast('Проверьте зону и величину урона.')
    e.target.elements.amount.value=''
    if(e.target.elements.deflect)e.target.elements.deflect.checked=false
    return healthFeedback(result.message,result.undo,'',true)
  }
  if(e.target.id==='ownSpell'){
    const row=Object.fromEntries(data)
    for(const k of ['level','stat','count','sides','scale','bonus'])row[k]=Number(row[k])
    for(const k of ['ritual','concentration','inBook','addMod'])row[k]=data.has(k)
    const id=e.target.dataset.id||'own-'+crypto.randomUUID().slice(-12)
    if(!setCustomSpell(h,id,row))return formError('Проверьте название и кости. Максимум 100 костей с усилением и 100 своих заклинаний.')
    clearSearch()
    modal.close()
    render()
    const tome=d.magic.groups.find(g=>g.book)
    return toast(row.inBook&&!tome?.pool.some(s=>s.id===id)?'Сохранено. Для записи в книгу нужен более высокий уровень волшебника.':'Заклинание сохранено')
  }
  if(e.target.id==='restSlots'){
    const chosen=[]
    for(const [key,value] of data)if(key.includes(':')&&Number(value)){
      const [source,pool]=key.split(':')
      chosen.push({source,pool,count:Number(value)})
    }
    if(!chosen.length)return formError('Выберите хотя бы одну ячейку.')
    if(!recoverSlots(h,chosen,{sorcery:data.has('sorcery'),grimoire:data.has('grimoire')}))return formError('Превышен лимит уровней или выбрано больше ячеек, чем потрачено.')
    modal.close()
    render()
    return toast('Короткий отдых завершён. Выбранные ячейки восстановлены.')
  }
  if(e.target.id==='focusBuff'){
    const bonus=readBuff({...Object.fromEntries(data),kind:'custom',name:heroSpell(h,h.focus.id).name,left:0,value:Number(data.get('value'))})
    if(!bonus)return formError('Проверьте значение бонуса.')
    h.focus.bonus=bonus
    modal.close()
    return render()
  }
  if(e.target.id==='allyBuff'){
    const buff=readBuff({...Object.fromEntries(data),left:Number(data.get('left')),value:Number(data.get('value'))})
    if(!buff)return formError('Проверьте название, значение бонуса и срок действия.')
    if(h.buffs.length>=30)return formError('Одновременно можно отслеживать 30 эффектов.')
    if(h.buffs.some(b=>buffKey(b)===buffKey(buff)&&b.source===buff.source))return formError('Эффект этого союзника уже добавлен.')
    h.buffs.push(buff)
    render()
    return show('Бафы от союзников',view.buffMenu(h))
  }
  if(e.target.classList.contains('summonHp')){
    const delta=Number(data.get('amount'))*Number(e.submitter?.value)
    if(!changeSummonHP(h,d,Number(e.target.dataset.index),delta,data.get('type'),data.has('reaction')))return
    render()
    return show('Призванные существа',view.summonMenu(h,d))
  }
  if(e.target.id==='summonForm'){
    const row=Object.fromEntries(data)
    for(const k of ['hp','ac','attack','dc','level'])row[k]=row[k]?Number(row[k]):null
    for(const k of ['bound','slotted','near','book'])row[k]=e.target.elements.namedItem(k)?data.has(k):undefined
    for(const key of ['split','wildCompanion','phantom','recast'])row[key]=data.has(key)
    if(row.split&&(!row.slotted||h.summons.length>18))return formError('Для разделённого вызова нужна ячейка и два свободных места.')
    if(!saveSummon(h,d,row,Number(e.target.dataset.index)))return formError('Проверьте параметры и облик. У героя может быть только один фамильяр.')
    render()
    return show('Призванные существа',view.summonMenu(h,d))
  }
  if(e.target.id==='customBackground'){
    const b=customBackground({...Object.fromEntries(data),stats:data.getAll('stat').map(Number),skills:data.getAll('skill')})
    if(!b)return formError('Укажите название, три характеристики и два разных навыка.')
    h.customBg=b
    h.goldBg=h.noBgPack=false
    clearBackgroundFilters()
    modal.close()
    return changeBg(-1)
  }
  if(e.target.id==='campaignReward'){
    const old=h.rewards.find(r=>r.id===e.target.dataset.id)
    if(!old&&h.rewards.length>=100)return formError('У героя уже 100 наград.')
    const id=old&&old.feat===data.get('feat')?old.id:crypto.randomUUID().slice(-12)
    const modes=data.getAll('mode')
    const reward=campaignReward({...Object.fromEntries(data),id,value:Number(data.get('value')),
      ability:Number(data.get('ability')),increase:Number(data.get('increase')),stat:Number(data.get('stat')),
      trained:data.getAll('trained'),saves:data.getAll('saves').map(Number),
      spells:data.getAll('spell').map((id,i)=>({id,mode:modes[i]}))})
    if(!reward)return formError('Выберите черту или укажите своё название. Для бонуса нужна ненулевая величина.')
    if(reward.feat&&reward.feat!==old?.feat&&!featAvailable(reward.feat,d.traits))return formError('Эта черта уже получена и больше не повторяется.')
    if(old)h.rewards[h.rewards.indexOf(old)]=reward
    else h.rewards.push(reward)
    modal.close()
    return render()
  }
  if(e.target.id==='pfLore'){
    const slot=e.target.dataset.slot,value=loreChoice(data.get('lore'))
    const junction=/^study\.classFeature(5|9|13|17)_skill$/.test(slot)
    const current=slot==='baseSkill'?h.baseSkill:junction?h.study[slot.slice(6)]:h.trained[slot]
    const error=e.target.querySelector('[role=alert]')
    if(!value)return error.textContent='Укажите название области без угловых скобок.'
    if(d.checks.some(t=>t.key!==current&&t.key.toLowerCase()===value.toLowerCase()))return error.textContent='Герой уже знает эту область.'
    const known=d.trainingInfo.available.find(k=>k.toLowerCase()===value.toLowerCase())
    modal.close()
    return update(slot==='baseSkill'||junction?slot:'trained.'+slot,known||value)
  }
  if(e.target.id==='guest'){
    const max=clamp(data.get('hp'),1,9999)
    if(encounter.rows.length<60){
      encounter.rows.push({key:'',name:data.get('name').trim().slice(0,60)||'Герой',hp:max,max,init:clamp(data.get('init'),-50,100)})
      encounter.round=encounter.turn=0
    }
    return showScene()
  }
  if(e.target.id==='pfRunes'){
    const error=applyRunes(h,data)
    if(error)return e.target.querySelector('[role=alert]').textContent=error
    normalizePF(h)
    modal.close()
    return render()
  }
  if(e.target.id==='pfPartnerEdit'){
    const kind=e.target.dataset.kind
    const values=partnerInputs(h,kind,data)
    if(typeof values==='string')return $('pfPetError').textContent=values
    if(!configurePartner(h,d,kind,values))return $('pfPetError').textContent='Завершите ход спутника перед изменением.'
    normalizePF(h)
    render()
    return finishRequirement()
  }
  if(e.target.id==='pfState'){
    if(h.battle.wood&&Number(data.get('temp'))!==h.temp)h.battle.wood=false
    if(h.battle.temporary&&Number(data.get('temp'))!==h.temp)h.battle.temporary=false
    for(const key of ['temp','wounded','dying','fear','heroPoints','xp','shieldHP'])if(data.has(key))h[key]=Number(data.get(key))
    h.damage=d.hp-Number(data.get('hp'))
    h.dead=false
    if(h.damage<d.hp)h.dying=0
    normalizePF(h)
    modal.close()
    return render()
  }
  if(e.target.id==='purse'){
    const coins=Object.fromEntries(Object.keys(coinLabels).map(k=>[k,Number(data.get(k))]))
    const amount=Math.round((h.extraGold+coinValue(coins)-d.gold)*100)/100
    if(Math.abs(amount)>99999){
      $('purseError').textContent='Допустимая поправка к стартовому золоту — до 99 999 ЗМ.'
      return
    }
    const slots=data.getAll('item').map((name,i)=>({name:name.trim(),checked:data.has('active'+i)}))
    if(slots.filter(a=>a.checked).length>d.magicGear.limit){
      $('purseError').textContent='Лимит настроенных предметов — '+d.magicGear.limit+'.'
      return
    }
    h.extraGold=amount
    h.coins=coins
    h.attunements=slots
    while(h.attunements.length&&!h.attunements.at(-1).name&&!h.attunements.at(-1).checked)h.attunements.pop()
    modal.close()
    return render()
  }
  if(h.resources.length>=50)return show('Ресурсы','Уже добавлено 50 ресурсов.')
  h.resources.push({name:data.get('label').trim(),max:clamp(data.get('max'),1,999),short:data.get('reset')==='short'})
  modal.close()
  render()
})
let pendingFile='',pendingHero=null
modal.addEventListener('close',()=>{if(!modal.open){pendingFile='';pendingHero=null}})
function acceptImport(hero,step){
  if(isPF(hero)&&!shelves.has(pfGuide))return loadPathfinder(()=>acceptImport(hero,step))
  pendingHero=null
  pendingFile=''
  use(null,hero,step)
  if(memoryOnly)show('Герой открыт без сохранения','<p>Хранилище недоступно или заполнено. Сохраните изменения в файл до закрытия страницы.</p>'+button('download','Скачать JSON','download','primary wide'))
  else toast('Герой добавлен в библиотеку')
}
function redImportPreview(result){
  if(result.choices){
    pendingHero=null
    const {choices,total}=result
    show('Резервная копия Cyberpunk RED',`<p>Выберите, кого добавить в библиотеку. Каждый персонаж переносится отдельно.</p>
      ${choices.length<total?'<p class="warning">Не удалось распознать записей · '+(total-choices.length)+'</p>':''}
      <label class="field"><span>Персонаж</span><select id="redImportChoice">${choices.map(row=>
        `<option value="${row.index}">${row.index+1}. ${esc(row.name)} · ${esc(row.role)}</option>`).join('')}</select></label>
      <div class="modalFoot row">${button('redSelectImport','Просмотреть','arrow-right','primary')}${button('close','Отмена','','plain')}</div>`)
    return
  }
  pendingHero=result.hero
  const hero=result.hero,summary=calculateRed(hero)
  show('Импорт из старого чарника RED',`<h3>${esc(hero.name)}</h3><p>${esc(roleLabel(hero))}</p>
    <p>ПЗ ${summary.current}/${summary.hp} · ЧЕЛ ${summary.humanity} · Удача ${summary.luck}<br>
      Наличные ${hero.money} eb · Банк ${hero.bank} eb</p>
    <p>Свои предметы · ${hero.custom.length}<br>Контакты · ${hero.dossier.contacts.length}<br>Программы · ${hero.net.loadout.length+hero.net.reserve.length}</p>
    ${result.warnings.map(w=>`<p class="warning">${esc(w)}</p>`).join('')}
    <p>В библиотеке появится отдельная копия. Сохраните исходный JSON на случай, если понадобится сверить данные.</p>
    <div class="modalFoot row">${button('confirmImport','Добавить героя','plus','primary')}
      ${result.backup?button('redSelectImport','Другой герой','arrow-left','','back'):button('close','Отмена','','plain')}</div>`)
}
function previewImport(resolved){
  try{
    const result=importFile(pendingFile,resolved)
    if(result.native){
      return acceptImport(result.hero)
    }
    if(result.legacyRed)return redImportPreview(result)
    if(result.missing.length){
      show('Сопоставление с LongStoryShort',`<p>Для этих названий нет точного совпадения. Выберите подходящие варианты из Кузницы.</p>
        <div id="mapping">${result.missing.map(({key,label,raw,items})=>view.select(key,label+' · '+(raw||'не указано'),'',[['','Выберите вариант'],...items.map((item,i)=>[i,item.name])])).join('')}</div>
        ${button('resolveImport','Продолжить','arrow-right','primary wide')}`)
      modal.querySelectorAll('#mapping select').forEach(el=>el.required=true)
      return
    }
    pendingHero=result.hero
    const hero=calculate(pendingHero)
    show('Импорт из LongStoryShort',`<h3>${esc(nameOf(pendingHero))}</h3>
      <p>${[hero.r.name,hero.c.name,hero.sub?.name,pendingHero.level+' ур.',hero.b.name].filter(Boolean).join(' · ')}</p>
      <p>КЗ ${hero.ac} · Хиты ${hero.hp-pendingHero.damage}/${hero.hp} · ${hero.gold} ЗМ</p>
      ${view.importSummary(pendingHero,hero)}
      ${result.warnings.map(w=>`<p class="warning">${esc(w)}</p>`).join('')}
      <p>Создадим отдельную копию. Текущий герой останется в библиотеке.</p>
      <div class="modalFoot row">${button('confirmImport','Добавить героя','plus','primary')}${button('close','Отмена','','plain')}</div>`)
  }catch(err){
    const backup=Number.isInteger(resolved?.legacyIndex)
    if(!backup)pendingFile=''
    pendingHero=null
    show('Не удалось импортировать',`<p>${err instanceof SyntaxError?'Файл не содержит корректный JSON.':esc(err.message)}</p>
      ${backup?button('redSelectImport','Другой герой','arrow-left','wide','back'):''}
      ${button('import','Выбрать другой файл','upload','wide')}`)
  }
}
$('import').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
    if(file.size>5000000)throw Error()
    pendingFile=await file.text()
    previewImport()
  }catch{show('Не удалось импортировать','<p>Выберите доступный для чтения файл JSON размером до 5 МБ.</p>')}
}
$('portrait').onchange=async e=>{
  const file=e.target.files[0], owner=h, inModal=modal.open
  e.target.value=''
  const upload=(inModal?modal:$('editor')).querySelector('[data-action=portrait]')
  if(!file||!upload||upload.disabled||crop.open)return
  const active=()=>owner===h&&inModal===modal.open&&upload.isConnected
  upload.disabled=true
  let bitmap
  try{
    if(file.size>12000000||!['image/png','image/jpeg','image/webp'].includes(file.type)) throw Error()
    bitmap=await createImageBitmap(file)
    if(!active()||crop.open)return
    crop.innerHTML=view.portraitCrop()
    const portrait=await cropPortrait(crop,bitmap).finally(()=>crop.replaceChildren())
    if(!portrait||!active())return
    h.portrait=portrait
    h.portraitHidden=false
    render()
    if(inModal)showEdit()
  }catch{
    if(active())show('Ошибка портрета','Выберите PNG, JPEG или WebP до 12 МБ.')
  }finally{
    bitmap?.close()
    upload.disabled=false
    if(active())upload.focus({preventScroll:true})
  }
}
function preparePaper(){
  if(isRed(h)){
    $('paper').innerHTML=redView.sheet(h,d,true)
    return
  }
  if(isPF(h)){
    const hero=sheetHero(h)
    $('paper').innerHTML=pfView.sheet(hero,calculatePF(hero),true)
  }else $('paper').innerHTML=h?view.sheet(h,d,true,!ui.compactPrint):''
}
window.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.code==='KeyP'&&isRed(h)&&!document.querySelector('dialog[open]')){
    e.preventDefault()
    if(!e.repeat)redPdfExport(h,true,modal,show,deliverRedPdf)
  }
})
window.addEventListener('beforeprint',preparePaper)
window.addEventListener('afterprint',()=>{ui.compactPrint=false;$('paper').innerHTML=''})
start()
async function prepareOffline(){
  const status=$('offline')
  status.textContent='Подготовка офлайн-версии…'
  try{
    const workers=navigator.serviceWorker
    let controller=workers.controller
    workers.addEventListener('controllerchange',()=>{
      if(controller&&workers.controller){
        $('siteUpdate').innerHTML=button('reloadSite','Обновить Кузницу','refresh-cw','small picked')
        toast('Новая версия готова. Обновите Кузницу, когда будет удобно.')
      }
      controller=workers.controller
    })
    const registration=await workers.register('./sw.js',{updateViaCache:'none'})
    let checked=Date.now()
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden||Date.now()-checked<5*60*1000)return
      checked=Date.now()
      registration.update().catch(()=>{}) // A tab can return to the foreground offline.
    })
    if(!registration.active&&registration.installing){
      registration.installing.addEventListener('statechange',event=>{
        if(event.target.state==='redundant'&&!registration.active)status.textContent='Офлайн-версия недоступна'
      })
    }
    await navigator.serviceWorker.ready
    status.innerHTML=icon('check',15)+'Доступно офлайн'
  }catch{status.textContent='Офлайн-версия недоступна'}
}
if(localApp)$('offline').innerHTML=icon('check',15)+'Работает без интернета'
else{
  $('footerLinks').insertAdjacentHTML('afterbegin',`<a class="downloadApp" href="https://github.com/Alvetore/DNDCharGen/releases/latest"
    target="_blank" rel="noopener noreferrer" title="Открыть последний выпуск на GitHub">${icon('download',19)}Скачать (Windows/Android)</a>`)
  prepareOffline()
}
if(android){
  window.forgeBack=()=>{
    if($('pfLoading').open)return true
    if($('diceChoice'))$('diceChoice').querySelector('[data-cancel]').click()
    else if(crop.open)crop.close()
    else if(modal.open&&$('dictStatus'))modal.close()
    else if(reader.open){
      const previous=trail.pop()
      if(previous)readArticle(previous.key,previous)
      else reader.close()
    }else if(guide.open){
      if(guide.classList.contains('home'))guide.close()
      else section(ALL,true)
    }else if(modal.open)dismissModal()
    else if(!h&&lastInSystem(system))switchSystem(system)
    else if(ui.step!==0)go(ui.step===8?ui.builderStep:0)
    else return false
    return true
  }
}
