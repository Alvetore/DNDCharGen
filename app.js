import {create14,is14,calculate14,change14,inventory14,rest14} from './dnd-14.js'
import {craftItem,endArmorCurse,endOgreCurse} from './rules.js'
import {takeForm,exchangeWild,recoverFormGear} from './dnd-forms.js'
import {changeCompanion} from './dnd-companions.js'
import {craftNames,brewDie,tickCrafted} from './dnd-crafted.js'
import {craftedMenu} from './dnd-crafted-views.js'
import {replicaMenu} from './dnd-replica-views.js'
import {containerMenu} from './dnd-container-views.js'
import {prepareContainer} from './rules.js'
import {replicate} from './rules.js'
import {classes14} from './dnd-14-classes.js'
import {guide14} from './dnd-14-book.js'
import {changeSpell14,cast14,methods14,rollsFor14} from './dnd-14-magic.js'
import * as classicView from './dnd-14-views.js'
import {action14} from './dnd-14-actions.js'
import {featAction14,rollContext14,greatWeaponFollow14} from './dnd-14-feat-actions.js'
import {recovery14} from './dnd-14-recovery.js'
import {rage14,relentless14} from './dnd-14-rage.js'
import {strike14,strikeOptions14,criticalDice14,maneuver14} from './dnd-14-strike.js'
import {initiative14,hitDie14,portentButtons14,usePortent14,talent14,bonusButtons14} from './dnd-14-talents.js'
import {divine14} from './dnd-14-divine.js'
import {shape14} from './dnd-14-shape-views.js'
import {projectWard14} from './dnd-14-ward.js'
import {empowerMenu14,resetMeta14,overchannelDice14,maximumDamage14} from './dnd-14-metamagic.js'
import {advance14,breakInvisibility14} from './dnd-14-effects.js'
import {heal14,harvest14,harvestOptions14} from './dnd-14-healing.js'
import {stone14} from './dnd-14-stone-views.js'
import {alchemyAction14} from './dnd-14-alchemy-views.js'
import {wingsAction14,presenceAction14} from './dnd-14-draconic-views.js'
import {support14} from './dnd-14-support.js'
import {weaponFollow14} from './dnd-14-weapon-rolls.js'
import {luckyTest14,luckyDefense14} from './dnd-14-luck.js'
import {chaosRoll14} from './dnd-14-wild.js'
import {portents,recordPortents,usePortent,tidesRoll,classSurvival} from './dnd-class-actions.js'
import {undeadAction14} from './dnd-14-undead-views.js'
import {servantAction14,servantInput14} from './dnd-14-servant-views.js'
import {servantPlan14} from './dnd-14-servants.js'
import {beastFollow14} from './dnd-14-beast.js'
import {webAttack14} from './dnd-14-web.js'
import {conjurationAction14} from './dnd-14-conjuration-views.js'
import {illusionAction14} from './dnd-14-illusion-views.js'
import {enchantmentAction14} from './dnd-14-enchantment-views.js'
import {wordAction14} from './dnd-14-word.js'
import {controlAction14} from './dnd-14-control-views.js'
import {revivalAction14} from './dnd-14-revival.js'
import {investigationAction14} from './dnd-14-investigation.js'
import {wildAction14} from './dnd-14-wild-views.js'
import * as dictionary from './pf2-dictionary.js'
import {classes, backgrounds, equipment} from './catalog.js'
import {readEncounter,nextCombatant,advanceBastion,bastionOrders,pfEnemy} from './dnd-table.js'
import {jobFor,jobKey,jobCatalog,raceCatalog,wowJobs,wowFolk,toggleWarcraft} from './dnd-career.js'
import {readFaces,faceRoller} from './dnd-dice.js'
import {relicAction,tinkerStats} from './dnd-gear-casting.js'
import {weaponHit} from './dnd-weapon-properties.js'
import {strikePlan,strikeRerolls,strikeTools} from './dnd-strikes.js'
import {heroSpell,spellRolls,hasSpellRolls} from './dnd-spells.js'
import {healerKit,useHealerKit} from './dnd-healer.js'
import {hasAzeroth,clearcasting,staggerReduction,addDeferred,azerothAction,useAzeroth} from './dnd-azeroth-feats.js'
import {castFromItem,itemCasting,spendItemCharges,deviceExpert,prepareItemEffect,prepareItemAction} from './dnd-gear-casting.js'
import {storageOptions,storeSpell,storedChoices,removeStoredSpell} from './dnd-stored-spells.js'
import {finishItemRoll} from './dnd-item-actions.js'
import {hurtAdder,rollLivingWeapon} from './dnd-living-weapons.js'
import {rollItem,prepareRollItem,focusItems,prepareFocusItem,interceptHit} from './dnd-item-reactions.js'
import {recoveryOptions,prepareItemRecovery} from './dnd-item-recovery.js'
import {setCustomSpell,deathSave,needsDeathSave,setCondition,hitDieOption,spendHitDie} from './rules.js'
import {healingDie,prepareFeatPower} from './rules.js'
import {protectionType,protectionEffects} from './dnd-inscriptions.js'
import {customBackground,campaignReward,featAvailable,castingOptions,castSpell,convertSorcery,useClassPower,soulStrike,restoreInitiativeFragment,restoreInitiativeTrinket,spend,resolveFocus,recoverSlots,changeLevel} from './rules.js'
import {initiativeRecovery,initiativePowers,useInitiativePower,psiPowers} from './rules.js'
import {preparePotion,slotRecoveryPlan} from './rules.js'
import {potionDurations,potionActions,resolvePotionAction} from './dnd-potions.js'
import {applySharpness} from './dnd-sharpness.js'
import {stopFocus,timedSpell,spellEffects,extraDamage,readBuff,buffKey,buffDuration,endInvisibility,applyCast,needsFocus,focusSource} from './dnd-session.js'
import {activeSummon,summonSpells,summonPreset,spiritPreset,summonStats,changeSummonHP,saveSummon,dismissSummon} from './dnd-summons.js'
import {prepareCube} from './dnd-summon-cube.js'
import {damageAfter,damageTypes,durations,tickEffects,shotWithAmmo,attackDamage} from './dnd-effects.js'
import {changeMagicItem,changeSpell,createHero, calculate, rest, dice, sign, rollStat, randomName, clamp, abilities, standard, scoreChoices, changeGear, d20Test, damageRoll, coinLabels, coinTransaction, proficiencyOptions, skillLabel, setHitPoints,changeHitPoints,isDead,castingRestriction} from './rules.js'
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
import {isRed,bankTransfer,setRedFunds,adjustRedFunds,roles,roleLabel,createRed,calculateRed,toggleFreeStats,changeRedHealth,changeRedHumanity} from './red.js'
import {askRedCheck,spendLuck} from './red-check.js'
import * as redView from './red-views.js'
import {isCP,createCP,calculateCP,changeCP} from './cp2020.js'
import * as cpView from './cp2020-views.js'
import {cpGuide} from './cp2020-book.js'
import {ukRecordNote} from './cp2020-uk.js'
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
const guides={dnd5e24:dndGuide,dnd5e14:guide14,pf2e:pfGuide,red:redGuide,cp2020:cpGuide}
const guideSystem=catalog=>Object.keys(guides).find(key=>guides[key]===catalog)
function loadShelf(catalog){
  const scope=catalog===dndGuide?'':catalog===guide14?'14.':guideSystem(catalog)+'.'
  const saved=new Set(storedKeys(scope+'bookmarks',catalog.book))
  const recent=storedKeys(scope+'recent',catalog.book).slice(0,3)
  shelves.set(catalog,{catalog,scope,saved,recent})
}
loadShelf(dndGuide)
loadShelf(guide14)
loadShelf(cpGuide)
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
  const next=action==='take'?'[data-action=inscribe],[data-action=addCopy],[data-action=equip]':
    action==='itemEffect'?'[data-action=stopItemEffect]':action==='stopItemEffect'?'[data-action=itemEffect]':
    '[data-action="'+action+'"]'+(action.endsWith('Bonus')?'[aria-pressed=true]':'')
  const focus=tools.querySelector(next)||tools.querySelector('[data-action=take]:enabled')
  focus?.focus({preventScroll:true})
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
  const sameSystem=h&&Array.isArray(h.refs)&&shelf.catalog===activeGuide()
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
  else results.innerHTML=view.noResults(refType,query,refType===SAVED&&!ref.saved.size,ref.catalog)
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
  guide.classList.toggle('cpBook',catalog===cpGuide)
  guide.classList.toggle('redBook',catalog===redGuide)
  guide.classList.toggle('book14',catalog===guide14)
  guide.innerHTML=view.reference(guideSystem(catalog))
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

function libraryIds(){
  const saved=storedKeys('heroOrder',heroes)
  const known=new Set(saved)
  // Keep the previous newest-first display for heroes without a saved position.
  return [...heroes.keys()].reverse().filter(id=>!known.has(id)).concat(saved)
}
function saveLibraryOrder(ids=libraryIds()){
  try{
    localStorage.setItem(prefix+'heroOrder',JSON.stringify(ids))
    return true
  }catch{return false}
}
function showLibrary(filter='',ordering=false){
  const entries=libraryIds().map(id=>[id,heroes.get(id)])
  show('Мои герои',view.library(entries,current,localApp,filter,ordering))
}
function moveHero(target,step){
  const row=target.closest('[data-hero-id]')
  const other=step<0?row.previousElementSibling:row.nextElementSibling
  if(!other)return
  // Swap only the two visible heroes, preserving hidden systems' positions.
  const ids=libraryIds()
  const a=ids.indexOf(row.dataset.heroId),b=ids.indexOf(other.dataset.heroId)
  if(a<0||b<0)return
  ids[a]=other.dataset.heroId
  ids[b]=row.dataset.heroId
  const status=modal.querySelector('.libraryOrderStatus')
  if(!saveLibraryOrder(ids)){
    status.textContent='Не удалось сохранить порядок. Проверьте свободное место и доступ к хранилищу.'
    return
  }
  if(step<0)other.before(row)
  else other.after(row)
  const rows=row.parentElement.children
  for(const item of [row,other]){
    item.querySelector('[data-value="-1"]').disabled=item===rows[0]
    item.querySelector('[data-value="1"]').disabled=item===rows[rows.length-1]
  }
  const position=[...rows].indexOf(row)+1
  status.textContent='Порядок сохранён · место '+position+' из '+rows.length
  const focus=target.disabled?row.querySelector('button:enabled'):target
  focus.focus({preventScroll:true})
  row.scrollIntoView({block:'nearest'})
}
function toast(msg){
  $('toast').textContent=msg
  $('toast').classList.add('visible')
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').classList.remove('visible'),3200)
}
function save(){
  const added=!heroes.has(current)
  heroes.set(current,h)
  try {
    localStorage.setItem(prefix+current,JSON.stringify(h))
    localStorage.setItem(prefix+'active',current)
    localStorage.setItem(prefix+'last.'+system,current)
    localStorage.setItem(prefix+'system',system)
    if(added)saveLibraryOrder()
    memoryOnly=false
  } catch {memoryOnly=true}
  $('status').innerHTML=memoryOnly?icon('cloud-off',16)+'Не сохранено · скачайте JSON':icon('cloud-check',17)+(localApp?'Сохранено на устройстве':'Сохранено в браузере')
}
const lastHeroes=new Map(),positions=new Map()
const systemOf=hero=>isCP(hero)?'cp2020':isRed(hero)?'red':isPF(hero)?'pf2e':is14(hero)?'dnd5e14':'dnd5e24'
const activeGuide=()=>guides[system]
const siteTitle=document.title
function setSystem(key){
  system=key
  const red=key==='red',classic=key==='dnd5e14'
  const mark=red?'./assets/red-mark.svg':classic?'./assets/dnd14-mark.svg':'./assets/mark.svg'
  document.documentElement.dataset.system=key
  document.title=red||key==='cp2020'?view.systemNames[key]+' · Кузница героев':siteTitle
  document.querySelector('meta[name=theme-color]').content=red?'#0a0b0e':classic?'#0d191b':'#0c1019'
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
  screenView=isCP(h)?cpView:isRed(h)?redView:isPF(h)?pfView:is14(h)?classicView:view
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
  const scroll=!keepView&&is14(h)?0:$('results')?.scrollTop||0
  const side=keepView?($('jumpLinks')||$('steps')).scrollLeft:0
  d=isCP(h)?calculateCP(h):isRed(h)?calculateRed(h):isPF(h)?calculatePF(ui.pfAssist?h:sheetHero(h)):is14(h)?calculate14(h,ui.step===8):calculate(h)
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
  if(is14(h)&&(ui.step===0||ui.step===2)){
    const gallery=$('results'),card=gallery?.querySelector('[aria-pressed=true]')
    if(card&&(card.offsetTop<scroll||card.offsetTop+card.offsetHeight>scroll+gallery.clientHeight))
      gallery.scrollTop=card.offsetTop-(gallery.clientHeight-card.offsetHeight)/2
  }
  save()
}
function clearSearch(){
  ui.query=ui.queryFilter=ui.spellClass=ui.spellLevel=''
  ui.originBook14=ui.originType14=ui.originSkill14=''
}
function filterOrigin14(key,value){
  ui[key]=value
  $('originResults14').innerHTML=classicView.originRows14(h,ui)
}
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
  if(isCP(h))heading.innerHTML='Cyberpunk <em>2020</em>'
  else if(isRed(h))heading.innerHTML='Cyberpunk <em>RED</em>'
  else heading.textContent=isPF(h)?(playing?'Лист · PF2e':'Создание · PF2e'):(playing?'Лист персонажа':'Создание персонажа')+(is14(h)?' · 5e14':'')
  $('steps').setAttribute('aria-label',playing?'Разделы листа':'Этапы создания')
  $('tools').innerHTML=isCP(h)?cpView.introActions(playing):isRed(h)?redView.introActions(playing):view.introActions(playing,isPF(h))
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
  if(key==='states'&&part.querySelector('details'))part.querySelector('details').open=true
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
  const pending=['hpAmount','damageType','hpCritical','armorHit24','missileHit24','intercept24','pfDamageType','pfCritical','pfWard','pfBlock']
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
function showReplicas(message=''){
  if(d?.replicas)show('Схемы и реплики',replicaMenu(h,d,message))
}
function useReplica(action,options){
  if(!d?.replicas)return
  const result=replicate(h,action,options)
  if(result?.confirm){
    const names=result.confirm.map(n=>'<li>'+esc(n)+'</li>').join('')
    return show('Реплики исчезнут',`<ul>${names}</ul><p>Настройка на эти предметы прекратится. Содержимое контейнеров останется у вас.</p>
      <div class="row wrapRow">${button('confirmReplica','Продолжить','','danger',JSON.stringify({action,options}))}${button('replicaMenu','Отмена')}</div>`)
  }
  if(!result)return showReplicas('Действие недоступно. Проверьте уровень, схемы и ресурсы.')
  const top=modal.querySelector('.modalBody')?.scrollTop||0
  render()
  showReplicas(result)
  modal.querySelector('.modalBody').scrollTop=top
  if(action==='plan')modal.querySelector('[name="plan'+options.index+'"]')?.focus({preventScroll:true})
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
  if(isPF(h)||isCP(h))return show('Экспорт · '+(isCP(h)?'Cyberpunk 2020':'Pathfinder 2e'),`<p>${esc(nameOf(h))} · ${isCP(h)?d.role.name:d.c.name+' · '+h.level+' ур.'}</p>
    <div class="exportGrid">${button('download','JSON Кузницы героев','download','primary')}
    ${button('print','Печать / Сохранить в PDF','printer')}${button('json','Посмотреть JSON','file-text')}</div>
    <p>JSON сохраняет выборы, заметки, ${isCP(h)?'состояние персонажа':'текущий ход'}${h.portrait?' и загруженное фото':''}. Импортируйте его в Кузницу на другом устройстве.</p>`)
  show('Экспорт героя',`<p>${esc(nameOf(h))} · ${d.c.name} · ${h.level} ур.</p>
    <div class="exportGrid">${button('lss','JSON для LongStoryShort','download','primary')}
      ${button('download','JSON Кузницы героев','file-json')}
      ${button('print','Печать / PDF с описаниями способностей','printer')}${button('print','Печать / PDF без описаний','printer','','compact')}</div>
    ${button('json','Посмотреть JSON Кузницы','file-text','plain wide')}
    <p>В разделе <a href="https://longstoryshort.app/characters/list/" target="_blank" rel="noopener noreferrer">Мои персонажи ${icon('external-link',14)}</a> нажмите «.json» → «Загрузить .json» и выберите скачанный файл.</p>
    <p>Заклинания без карточек LSS попадут в лист текстом. Оба JSON содержат заметки${h.portrait?' и загруженное фото':''}.${h.portraitHidden?' Чтобы исключить фото из файла, нажмите «Удалить фото» в редакторе портрета.':''} Для резервной копии используйте JSON Кузницы.</p>`)
}
function askDice(label,groups,done,allowLuck=false,{html='',keep,toggle14,toggleStrike,clockwork,dream}={}){
  if(!groups.length&&!toggleStrike)return done(dice)
  // Keep the initiating form or reference card intact on cancel.
  const dialog=document.createElement('dialog')
  dialog.id='diceChoice'
  dialog.setAttribute('aria-labelledby','diceTitle')
  const lucky=allowLuck&&isRed(h)&&d.luck>0
  dialog.innerHTML=view.diceChoice(label,groups,lucky?redView.luckChoice(d.luck):html)
  document.body.append(dialog)
  const close=()=>{dialog.close();dialog.remove()}
  const cancel=()=>{close();keep?.()}
  dialog.oncancel=e=>{e.preventDefault();cancel()}
  dialog.querySelector('[data-cancel]').onclick=cancel
  if(dream)dialog.querySelector('[data-dream]').onclick=()=>{
    close()
    askDice(label+' · Мудрость снов',groups.slice(1),dream)
  }
  if(clockwork)dialog.querySelector('[data-clockwork]').onclick=()=>{
    close()
    askDice(label+' · Механистический амулет',groups.slice(1),clockwork)
  }
  if(toggle14)for(const choice of dialog.querySelectorAll('[data-context14]'))choice.onclick=()=>{
    close()
    toggle14(choice.dataset.context14)
  }
  if(toggleStrike)for(const choice of dialog.querySelectorAll('[data-strike]'))choice.onclick=()=>{
    close()
    toggleStrike(choice.dataset.strike)
  }
  if(keep){
    const accept=dialog.querySelector('[data-keep]')
    accept.onclick=cancel
    accept.autofocus=true
    dialog.querySelector('[data-cancel]').setAttribute('aria-label','Закрыть и оставить исходную кость')
  }
  for(const choice of dialog.querySelectorAll('[data-portent]'))choice.onclick=()=>{
    close()
    // Let the player cancel any bonus dice before consuming the prediction.
    askDice(label+' · Знамение',groups.slice(1),next=>{
      const face=(d.classic?usePortent14:usePortent)(h,d,Number(choice.dataset.portent))
      if(!face)return
      const before=d
      done(Object.assign(sides=>next(sides),{[d.classic?'portent14':'portent24']:face}))
      if(d===before)render()
    })
  }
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
// Each original 1 may be rerolled once. Accept the new face even on another 1.
function healerRoll(label,groups,done){
  const owner=h
  askDice(label,groups,next=>{
    const {count,sides}=groups[0]
    const faces=Array.from({length:count},()=>next(sides))
    function choose(start){
      if(h!==owner)return
      const i=faces.indexOf(1,start)
      if(i<0)return done(faceRoller(groups,[faces]))
      askDice('Лекарь · перебросить единицу?',[{count:1,sides}],roll=>{
        faces[i]=roll(sides)
        choose(i+1)
      },false,{keep:()=>choose(i+1),html:'<p>Кость '+(i+1)+' · '+faces.join(' / ')+'</p><button type="button" class="wide" data-keep>Оставить 1</button>'})
    }
    choose(0)
  })
}
// Pair the throws per die. Mixing a potion may call for low, high or
// specific faces, so do not simply total the two groups or keep the higher.
function askMixology(label,groups,done){
  const doubled=groups.flatMap(g=>['Первый','Второй'].map(n=>({...g,label:[g.label,n+' бросок'].filter(Boolean).join(' · ')})))
  askDice(label+' · Миксология',doubled,next=>{
    const dialog=document.createElement('dialog')
    dialog.id='diceChoice'
    dialog.setAttribute('aria-labelledby','diceTitle')
    const fields=groups.map(({count,sides,label},i)=>{
      const first=Array.from({length:count},()=>next(sides))
      return first.map((a,j)=>{
        const b=next(sides)
        const title=(label||'к'+sides)+(count>1?' · '+(j+1):'')
        return view.formSelect('face'+i+'-'+j,title,a,[[a,'Первый · '+a],[b,'Второй · '+b]])
      }).join('')
    }).join('')
    dialog.innerHTML='<div class="between modalBar"><h2 id="diceTitle">Миксология</h2><button class="square" aria-label="Отмена" data-cancel>×</button></div>'+
      '<div class="modalBody"><form class="stack"><small>Выберите результат каждой кости.</small>'+fields+
      '<div class="modalFoot"><button class="wide primary">Применить выбранные кости</button></div></form></div>'
    const close=()=>{dialog.close();dialog.remove()}
    dialog.oncancel=e=>{e.preventDefault();close()}
    dialog.querySelector('[data-cancel]').onclick=close
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      e.stopPropagation()
      const data=new FormData(e.target)
      const faces=groups.map((g,i)=>Array.from({length:g.count},(_,j)=>Number(data.get('face'+i+'-'+j))))
      close()
      done(faceRoller(groups,faces))
    }
    document.body.append(dialog)
    dialog.showModal()
  })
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
function luckTools14(){
  const before=d
  return {askDice,show,save,refresh:()=>{if(d===before)render()}}
}
function askTest(label,test,done,base=d){
  if(test.tinker)base=tinkerStats(base)
  if(test.storedMod!=null)base={...base,checks:base.checks.map((n,i)=>i===test.key?n-base.mods[i]+test.storedMod:n)}
  if(test.shot)base={...base,attacks:base.attacks.map((a,i)=>i===test.key?test.shot:a)}
  const context=base.classic?rollContext14(base,test):{stats:base,html:''}
  const chaos=base.classic?chaosRoll14(h,context.stats,test):tidesRoll(h,context.stats,test)
  const stats=chaos?.stats||context.stats
  const html=context.html+(chaos?'<button type="button" class="small'+(chaos.spend?' picked':'')+'" data-context14="'+(base.classic?'chaos14':'tides')+'" aria-pressed="'+!!chaos.spend+'">'+(base.classic?'Поток хаоса':'Волны хаоса')+' · преимущество</button>':'')
  const omen=!base.classic&&stats.resources.find(r=>r.action==='portent')
  const complete=next=>{
    const before=d
    const spent=chaos?.spend?.(next)
    done(next,stats)
    if(spent&&d===before)render()
  }
  const groups=[]
  // d20Test is pure. Get the dice required by current conditions and buffs without rolling.
  const preview=d20Test(stats,test.kind,test.key,(sides,name)=>{
    if(!name&&groups.length===1)groups[0].count++
    else groups.push({sides,count:1,label:name||'Бросок к20'})
    return 2
  })
  if(preview.autoFail)return done(dice,base)
  groups[0].bonus=preview.modifier
  if(test.failureDice)groups.push(test.failureDice)
  if(groups[0].count===2)groups[0].label=preview.notes.includes('Преимущество')?'Преимущество · лучший из двух':'Помеха · худший из двух'
  const finish=next=>stats.classic?luckyTest14(h,stats,label,test,next,complete,luckTools14()):complete(next)
  const item=rollItem(h,stats,test)
  const amulet=item?.entry.en==='Clockwork Amulet'&&prepareRollItem(h,test,item.id)
  const owner=h
  const replaceDie=amulet&&(next=>{
    if(owner!==h||!amulet.apply())return toast('Амулет больше недоступен.')
    const before=d
    finish(Object.assign(n=>next(n),{clockwork24:true}))
    if(before===d)render()
  })
  const weaver=!stats.classic&&stats.magicGear.weaver
  const dream=weaver?.dream&&(next=>{
    if(h!==owner||!changeMagicItem(h,weaver.id,'useDream',weaver.dream))return toast('Мудрость снов уже недоступна.')
    const before=d
    finish(Object.assign(n=>next(n),{dream24:weaver.dream}))
    if(d===before)render()
  })
  return askDice(label,groups,(next,faces)=>{
    const foot=!stats.classic&&stats.magicGear.foot
    const luckyFolk=['halfling','kithkin'].includes(stats.r.id)
    if(foot&&!luckyFolk&&!['attack','strike','cantrip','spellAttack'].includes(test.kind)){
      const rolled=Array.from({length:groups[0].count},()=>next(20))
      const use=face=>{
        let i=0
        const replay=n=>i<rolled.length?rolled[i++]:next(n)
        if(face){
          if(h!==owner||!changeMagicItem(h,foot.id,'useFoot'))return toast('Кроличья лапка недоступна.')
          rolled[rolled.indexOf(1)]=face
          replay.foot24=face
        }
        const before=d
        finish(replay)
        if(face&&before===d)render()
      }
      if(!rolled.includes(1))return use()
      return askDice('Кроличья лапка · перебросить 1 и уничтожить лапку',[{count:1,sides:20}],reroll=>use(reroll(20)),false,
        {keep:()=>use(),html:'<p>Выпало '+rolled.join(' / ')+'</p><button type="button" class="wide" data-keep>Оставить исходный бросок</button>'})
    }
    if(faces&&['halfling','kithkin'].includes(d.r.id)&&faces[0].includes(1)){
      return askDice('Удача · переброс единицы',[{count:1,sides:20}],reroll=>{
        let i=0
        finish(sides=>i++===groups[0].count?reroll(sides):next(sides))
      })
    }
    finish(next)
  },false,{html:html+(stats.classic&&!stats.sheep&&test.kind!=='deathSave'?portentButtons14(h,d):'')+
    (omen?portents(h,omen).slice(0,omen.left).map((v,i)=>'<button type="button" class="small" data-portent="'+i+'">Знамение · взять '+v+'</button>').join(''):'')+
    (dream?'<button type="button" class="small" data-dream>Мудрость снов · взять '+weaver.dream+' вместо к20</button>':'')+
    (amulet?'<button type="button" class="small" data-clockwork>Механистический амулет · взять 10 вместо броска к20</button>':''),
    clockwork:replaceDie,dream,
    toggle14:html?key=>askTest(label,{...test,[key]:!test[key]},done,base):null})
}
function rollAbilities(){
  askDice('Характеристики · введите все четыре кости, младшая отбросится автоматически',abilities.map(label=>({label,count:4,sides:6})),next=>{
    h.scores=abilities.map(()=>rollStat(next))
    h.mode='roll'
    render()
  })
}
function roll(label,sides,modifier,count,test,extras=[],follow,options={}){
  const {maximum}=options
  if(test?.kind==='attack'&&d?.classic){
    test=webAttack14(h,d,test)
    if(!test)return
  }
  const finish=(next,stats)=>showRoll(label,sides,modifier,count,test,extras,follow,next,stats,options)
  if(test)return askTest(label,test,finish,test.stats14)
  const groups=count&&!maximum?[{count,sides,bonus:modifier}]:[]
  for(const [name,n,k,num=1] of extras)groups.push({label:(k<0?'Вычесть · ':'')+name,count:num,sides:n})
  const plan=options.strike
  const strikeOptions=plan?.choices.length?{html:
    '<div class="stack strikeChoices"><small>Только для этого попадания'+(plan.manual?' · проверьте, что бонус ещё не учтён в формуле':'')+'</small>'+
    plan.choices.map(o=>button('strikeChoice',o.label,o.active?'check':'','small'+(o.active?' picked':''),'',
      'aria-pressed="'+o.active+'" data-strike="'+o.key+'"')).join('')+'</div>',toggleStrike:options.toggleStrike}:undefined
  if(maximum)return askDice(label,groups,next=>{
    // Only the spell's own damage is maximized. Hex still uses real dice,
    // including the second die on a critical hit.
    let remaining=count
    const fixed=n=>remaining-- > 0?sides:next(n)
    showRoll(label+' · максимум',sides,modifier,count,null,extras,follow,fixed,d,options)
  },false,strikeOptions)
  if(options.healer&&groups.length===1)return healerRoll(label,groups,finish)
  return askDice(label,groups,finish,false,strikeOptions)
}
function ammoDamageOptions(ammo){
  const owner=h,record=h.magicItems.find(m=>m.key===ammo.id)
  const spend=!ammo.copy&&!ammo.spent&&record
  const extra=ammo.slaying?button('slayDamage','Подходящая цель · 6к10','dice-5','small'):''
  const use=spend?button('spendAmmo','Списать боеприпас · −1','','small'):''
  modal.querySelector('.rollActions').insertAdjacentHTML('beforebegin',
    '<div class="stack"><small>'+esc(ammo.label+' · '+ammo.note)+'</small><div class="row wrapRow">'+extra+use+'</div></div>')
  if(spend){
    const control=modal.querySelector('[data-action=spendAmmo]')
    control.onclick=()=>{
      if(ammo.spent||owner!==h||!control.isConnected||!h.magicItems.includes(record)||(record.quantity||1)!==ammo.quantity||
        !changeMagicItem(h,ammo.id,'consume'))return toast('Запас боеприпасов изменился.')
      ammo.spent=true
      render()
      control.replaceWith('Списано · осталось '+(ammo.quantity-1))
    }
  }
  if(extra){
    const control=modal.querySelector('[data-action=slayDamage]')
    control.onclick=()=>askDice('Боеприпас убийства · Тел Сл 17',[{count:6,sides:10}],next=>{
      if(!control.isConnected)return
      const values=Array.from({length:6},()=>next(10))
      const n=values.reduce((sum,v)=>sum+v,0)
      control.replaceWith('Силовой · '+values.join(' + ')+' = '+n+' · при успехе '+Math.floor(n/2))
    })
  }
}
function rollAttackDamage(a,critical,prior=0,marked,natural20=false){
  const parts=attackDamage(a,d.classic)
  if(!parts&&!marked)return
  const extras=extraDamage(d,a)
  if(marked)extras.push(marked)
  const total=prior?(_,result,raw)=>modal.querySelector('.diceResult').insertAdjacentHTML('afterend',
    `<p class="rollBadge" role="status">Всего за попадание · ${prior} ${raw<0?'−':'+'} ${Math.abs(raw)} = <b>${Math.max(0,prior+raw)}</b></p>`):null
  const weapon=d.classic&&weaponFollow14(d,a,critical,prior,{modal,askDice,h,render})||total
  const bonusAttack=d.classic&&(greatWeaponFollow14(h,d,a,critical)+beastFollow14(h,d,d.attacks.indexOf(a),critical))
  const lightning=a.armorer&&d.armorer?.stealth
  const follow=lightning?(_,result)=>modal.querySelector('.rollActions').insertAdjacentHTML('beforeend',
    button('armorLightning','Раз в свой ход · +'+(critical?2:1)+'к6','dice-5','',result,critical?'data-critical':'')):
    bonusAttack?(...args)=>{
    weapon?.(...args)
    modal.querySelector('.rollActions').insertAdjacentHTML('beforeend',bonusAttack)
  }:a.ammo?()=>ammoDamageOptions(a.ammo):weapon
  return rollDamage('Урон · '+a.name,parts||{count:0,sides:0,bonus:Number(a.damage)},extras,critical,follow,a,natural20)
}
function rollDamage(label,parts,baseExtras,critical,follow,attack,natural20=false,picks=[]){
  const hit=weaponHit(attack,critical,natural20)
  critical=hit.critical
  const strike=strikePlan(d,attack,parts,critical,picks)
  let {sides,count,bonus}=strike||parts
  let {maximum,spellFuel}=parts
  const extras=baseExtras.map(row=>[...row])
  if(strike)extras.push(...strike.extra)
  if(hit.maximum)maximum=true
  if(hit.fixed)bonus+=hit.fixed.amount
  if(critical){
    count*=2
    for(const e of extras)e[3]=(e[3]||1)*2
    if(hit.silver&&sides)extras.push(['Посеребрённое оружие',sides,1])
    if(strike?.pierceDie)extras.push(['Пронзатель',sides,1])
    if(d.classic&&attack&&sides)extras.push(...criticalDice14(d,attack,sides))
  }
  const cantrip=attack?.spell||attack?.linkedSpell
  if(cantrip&&!d.classic&&cantrip.en!=='True Strike')spellFuel=d.magicGear.spellFuel||clearcasting(d,cantrip)
  if(hasAzeroth(d,'Ясность мысли'))for(const row of extras)if(row[0]==='Метка охотника')row[4]=true
  const toggleStrike=key=>rollDamage(label,parts,baseExtras,critical,follow,attack,natural20,
    picks.includes(key)?picks.filter(id=>id!==key):[...picks,key])
  return roll(label,sides,bonus,count,null,extras,follow,{maximum,spellFuel,strike,toggleStrike,damage:true,healer:parts.healer,hitNote:hit.fixed?.label||attack?.hitNote})
}
function showRoll(label,sides,modifier,count,test,extras,follow,next,stats=d,options={},replacements={}){
  const {maximum,spellFuel}=options
  const check=test&&d20Test(stats,test.kind,test.key,next)
  if(check?.autoFail)return show(label,'<p>Автоматический провал из-за состояния.</p>'+button('close','Закрыть','check','primary'))
  if(test?.commit14){
    if(!test.commit14())return
    render()
  }
  const values=check?check.rolls:Array.from({length:count},()=>next(sides))
  const strike=options.strike,facesByGroup=strike?[values]:null
  const effective=n=>strike?Math.max(n,strike.floor):n
  const dieText=n=>n===effective(n)?n:n+'→'+effective(n)
  const bonus=check?check.modifier:modifier
  let result=check?check.total:values.reduce((a,b)=>a+effective(b),modifier)
  const notes=[...(check?.notes||[])]
  if(strike)notes.push(...strike.notes,...(replacements.notes||[]))
  if(options.hitNote)notes.push(options.hitNote)
  if(test?.kind==='initiative'&&d.classic){
    const restored=initiative14(h,d,result)
    if(restored.length){notes.push(...restored);render()}
  }else if(test?.kind==='initiative'&&restoreInitiativeFragment(h,d)){
    notes.push('Раскалывание души · восстановлен 1 фрагмент')
    render()
  }else if(test?.kind==='initiative'&&restoreInitiativeTrinket(h,d)){
    notes.push('Притяжение смерти · получен 1 сувенир усопшего')
    render()
  }else if(test?.kind==='initiative'&&d.wildShape?.level===20){
    const pool=d.resources.find(r=>r.action==='shape')
    if(pool?.left===0){
      spend(h,pool,-1)
      notes.push('Архидруид · восстановлено 1 применение Дикого облика')
      render()
    }
  }
  let initiative=[]
  if(test?.kind==='initiative'&&!d.classic&&d.jobs){
    // Mystic Focus can only trade the points held before this initiative roll.
    const metabolic=initiativePowers(h,d).filter(o=>o.cost?.action==='metabolism')
    const restored=initiativeRecovery(h,d)
    if(restored.length){notes.push(...restored);render()}
    initiative=[...metabolic,...initiativePowers(h,d).filter(o=>o.cost?.action!=='metabolism')]
  }
  if(!count&&bonus&&extras.length)notes.push('Базовый урон · '+bonus)
  // Keep the actual faces for rerolls, matching dice and optional effects.
  let ones=spellFuel&&effective(1)===1?values.filter(n=>n===1).length:0
  for(const [name,n,k,num=1,fueled] of extras){
    const rolls=Array.from({length:num},()=>next(n))
    if(strike)facesByGroup.push(rolls)
    if(fueled===true&&!stats.classic&&effective(1)===1)ones+=rolls.filter(n=>n===1).length
    const add=k*rolls.reduce((a,b)=>a+(k>0?effective(b):b),0)
    result+=add
    notes.push(name+' · '+num+'к'+n+' '+sign(add)+(num>1||k>0&&effective(rolls[0])!==rolls[0]?' ('+(k>0?rolls.map(dieText):rolls).join(' + ')+')':''))
  }
  const rawResult=result
  if(extras.length||options.damage)result=Math.max(0,result)
  const attack=test?.kind==='attack'?test.shot||d.attacks[test.key]:test?.kind==='cantrip'?d.cantrips[test.key]:null
  const belowAC=test?.ac14!=null&&!check.critical&&check.total<test.ac14
  const damage=attack&&!test.charge14&&!belowAC&&!check.miss&&attackDamage(attack,d.classic)
  const onHit=!follow&&test?.kind==='spellAttack'&&extraDamage(d,{spell:true})
  const face=check?.face??(sides===20&&count===1?values[0]:null)
  const highlight=check?.critical?'Критическое попадание · '+face+' на к20':
    check?.miss?'Автоматический промах · 1 на к20':face===20?'Натуральная 20':face===1?'Натуральная 1':''
  const damageAction=onHit?.length?'hitBonus':test?.kind==='attack'?'damageRoll':'spellDamage'
  if((attack||test?.kind==='spellAttack'||test?.kind==='strike')&&d.effects.invisible){
    if(d.classic)breakInvisibility14(h)
    else endInvisibility(h)
    render()
  }
  const faces=values.map(dieText).join(check?' / ':' + ')
  const diceFaces=d?.classic&&!test?'<span class="rolledFaces14">'+faces+'</span>':faces
  const spellHit=test?.cast14&&!check.miss?classicView.spellHit14(h,d,test.cast14,check.critical):''
  show(label,`<div class="diceResult row" role="status"><b>${result}</b><div>${count?values.length+'к'+sides+' '+(bonus?sign(bonus):'')+' · '+diceFaces:extras.length?'Дополнительный урон':'Фиксированный урон'}
    ${notes.length?`<small>${esc(notes.join(' · '))}</small>`:''}</div></div>
    ${ones?`<p class="rollBadge" role="status">Если считать 1 за 2 на костях урона заклинания · <b>${Math.max(0,rawResult+ones)}</b></p>`:''}
    ${highlight?`<div class="rollBadge ${face===1?'rollMiss':'rollCrit'}" role="status">${icon(face===1?'x':'sparkles',18)}${highlight}</div>`:''}
    ${test?.note14?'<small>'+esc(test.note14)+'</small>':''}
    ${test?.after14?.(check)||''}
    ${initiative.length?'<div class="row wrapRow">'+initiative.map(o=>button('initiativePower',o.label,'','small',o.key)).join('')+'</div>':''}
    <div class="rollActions row">${maximum||test?.web14?button('close','Закрыть','check','primary'):test?.feat14?button('feat14','К действиям черты','','primary',test.feat14):button('reroll','Бросить ещё','dices','primary')}
    ${d?.classic&&test?bonusButtons14(h,d,test.kind,result):''}
    ${check?.critical&&(damage||onHit?.length)?button(damageAction,'Крит. урон','dice-5','picked',test.key,'data-critical'+(face===20?' data-natural20':'')):''}
    ${onHit?.length?button('hitBonus','Дополнительный урон','dice-5','',test.key):''}
    ${d?.classic&&test?.kind==='attack'&&check.critical?greatWeaponFollow14(h,d,attack,true):''}
    ${d?.classic&&test?.kind==='attack'&&!check.miss&&!belowAC?beastFollow14(h,d,test.key,check.critical):''}
    ${damage?button(test.kind==='attack'?'damageRoll':'spellDamage','Урон · '+attack.damage,'dice-5','',test.key,face===20?'data-natural20':''):''}</div>
    ${spellHit||(d?.classic&&['attack','spellAttack'].includes(test?.kind)&&!check.miss?
      strikeOptions14(h,d,test.kind==='spellAttack'?'spell':test.key,check.critical,check.total,test.charge14?5:0,belowAC):'')}
    <h4>Другие кости</h4>${test||!count?view.diceControls():view.diceControls(count,clamp(modifier,-99,99))}`)
  const reroll=modal.querySelector('[data-action=reroll]')
  if(attack?.ammo)for(const control of modal.querySelectorAll('[data-action=damageRoll]'))control.dataset.shot=attack.ammo.id
  if(reroll)reroll.onclick=()=>roll(label,sides,modifier,count,test,extras,follow,options)
  if(test?.key===1&&rollItem(h,stats,test)?.entry.en==='Ring of Evasion'){
    const actions=modal.querySelector('.rollActions')
    actions.insertAdjacentHTML('beforeend',button('evasionReaction','При провале · Кольцо уклонения −1','sparkles','small'))
    const use=actions.querySelector('[data-action=evasionReaction]')
    use.onclick=()=>itemReaction(test,use,message=>{
      render()
      const notice=document.createElement('small')
      notice.setAttribute('role','status')
      notice.textContent=message
      use.replaceWith(notice)
    })
  }
  for(const control of modal.querySelectorAll('[data-action=initiativePower]')){
    const power=initiative.find(o=>o.key===control.dataset.value)
    control.onclick=()=>askDice(power.label,power.dice?[power.dice]:[],next=>{
      if(!control.isConnected)return
      const applied=useInitiativePower(h,power.key,next)
      if(!applied)return
      render()
      if(power.cost?.action==='metabolism'){
        for(const other of modal.querySelectorAll('[data-action=initiativePower][data-value^=metabolism]'))if(other!==control)other.remove()
      }
      if(applied.bonus)modal.querySelector('.diceResult b').textContent=String(result+applied.bonus)
      const note=document.createElement('small')
      note.setAttribute('role','status')
      note.textContent=applied.message
      control.replaceWith(note)
    })
  }
  if(follow)follow(values,result,rawResult,check)
  if(strike){
    const groups=[{count,sides,fixed:maximum},...extras.map(([label,sides,k,count=1])=>({label,sides,count,minus:k<0}))]
    strikeActions(strike,groups,facesByGroup,replacements,rawResult,(faces,state)=>
      showRoll(label,sides,modifier,count,test,extras,follow,faceRoller(groups,faces),stats,options,state))
  }
  const primary=reroll||modal.querySelector('.rollActions button')
  primary.focus({preventScroll:true})
}
// Reroll only the chosen weapon dice. A new hit starts with fresh conditions.
function strikeActions(plan,groups,faces,state,raw,apply){
  const row=modal.querySelector('.rollActions'),used=state.used||[]
  const choices=strikeRerolls(plan,groups,faces,used)
  if(plan.combo){
    row.insertAdjacentHTML('beforebegin','<label class="field">Неистовые кулаки · предыдущих попаданий в ближнем бою по этой цели за ход<input data-combo type="number" min="0" max="99" inputmode="numeric" value="'+(state.combo||0)+'"></label>')
    const combo=modal.querySelector('[data-combo]')
    combo.oninput=()=>{
      state.combo=combo.validity.valid&&Number.isInteger(combo.valueAsNumber)?combo.valueAsNumber:0
      modal.querySelector('.diceResult b').textContent=String(Math.max(0,raw+state.combo))
    }
    combo.oninput()
  }
  if(choices.length){
    const title=plan.pierce?'Пронзатель · раз за ход':'Дебошир · перебросить 1'
    row.insertAdjacentHTML('beforebegin','<div class="row wrapRow"><select data-strike-die aria-label="Кость для переброса">'+
      choices.map(c=>view.option(c.key,c.label)).join('')+'</select>'+button('replaceDamage',title,'dices','small')+'</div>')
    const action=modal.querySelector('[data-action=replaceDamage]')
    action.onclick=()=>{
      const choice=choices.find(c=>c.key===modal.querySelector('[data-strike-die]').value)
      askDice(title+' · новый результат обязателен',[{count:1,sides:choice.sides}],roll=>{
        if(!action.isConnected)return
        const {i,j,key,sides}=choice,next=roll(sides)
        const notes=[...(state.notes||[]),title+' · '+faces[i][j]+' → '+next]
        faces[i][j]=next
        apply(faces,{...state,used:[...used,key],notes})
      })
    }
  }
  if(!plan.savage||used.length)return
  const first=state.other
  const label=first?'Выбрать другой бросок · '+first.join(' + '):'Неистово атакующий · второй бросок оружия раз за ход'
  row.insertAdjacentHTML('beforeend',button('savageDamage',label,'dices','small'))
  const action=row.querySelector('[data-action=savageDamage]')
  const choose=values=>{
    if(!action.isConnected)return
    const other=faces[0]
    apply([values,...faces.slice(1)],{...state,other,notes:['Неистово атакующий · второй вариант '+other.join(' + ')]})
  }
  action.onclick=()=>first?choose(first):askDice('Неистово атакующий · только кости оружия',[groups[0]],
    next=>choose(Array.from({length:groups[0].count},()=>next(groups[0].sides))))
}
function itemReaction(test,control,done){
  const owner=h,item=rollItem(h,d,test)
  const plan=item&&prepareRollItem(h,test,item.id)
  if(!plan)return toast('Сейчас реакция недоступна.')
  askDice(plan.label,plan.dice,next=>{
    if(h!==owner||!control.isConnected||!modal.open)return
    const message=plan.apply(next)
    if(message)done(message)
    else toast('Сейчас реакция недоступна.')
  })
}

const focusTest={kind:'concentration',key:2}
function checkConcentration(method,next=dice,stats=d,message){
  const result=resolveFocus(h,method,next,stats,focusItems(h,stats).length>0)
  if(!result)return
  render()
  show('Концентрация',view.focusCheck(h,{...result,message},d))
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
  if(isCP(h)){
    const open=Array.from($('editor').querySelectorAll('[data-cp-group][open]'),el=>el.dataset.cpGroup)
    changeCP(h,key,value)
    render()
    for(const id of open)$('editor').querySelector('[data-cp-group="'+id+'"]')?.setAttribute('open','')
    $('editor').querySelector('[data-key="'+CSS.escape(key)+'"]')?.focus({preventScroll:true})
    return
  }
  if(is14(h)){
    if(['originBook14','originType14','originSkill14'].includes(key))return filterOrigin14(key,value)
    if(key==='levelFilter14')ui.spellLevel=value
    else if(key==='gearFilter14')ui.queryFilter=value
    else change14(h,d,key,value)
    render()
    if(key.startsWith('path.'))$('editor').querySelector('.track14')?.setAttribute('open','')
    return
  }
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
  else if(field==='temp'){
    h.temp=clamp(value,0,9999)
    delete h.choices.armorField
    delete h.choices.heroismTemp
  }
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
  if(el) el.innerHTML=el.closest('.dndShop')?view.shopRows(d,ui):view.spellRows(activeGroup(),ui)
}
function tradeGear(target,action,index){
  if(screenView!==view)return
  const error=changeGear(h,d,index,action)
  if(error){
    if(reader.open)target.textContent=error
    else $('shopError').textContent=error
    return
  }
  const shop=document.querySelector('#modal[open] .dndShop')
  const scroll=shop?.querySelector('#results').scrollTop
  render()
  if(shop){
    shop.querySelector('#shopContents').innerHTML=view.shopContents(h,d)
    shop.querySelector('#shopError').textContent=''
    showResults()
    shop.querySelector('#results').scrollTop=scroll
  }
  if(reader.open){
    target.textContent='Взято бесплатно · '+h.loot.filter(i=>i===index).length+' шт.'
  }else{
    const next=document.querySelector('.dndShop [data-action="'+action+'"][data-value="'+index+'"]')
    next?.focus({preventScroll:true})
  }
}
function previewMoney(form,mode=form.dataset.mode){
  const previous=form.dataset.mode
  form.dataset.mode=mode
  const values={}
  for(const key of Object.keys(coinLabels)){
    const input=form.elements.namedItem(key)
    if(previous!==mode&&(previous==='set'||mode==='set'))input.value=mode==='set'?Math.max(0,d.coins[key]):''
    values[key]=input.validity.valid?Number(input.value):NaN
  }
  const result=coinTransaction(h,d,mode,values)
  for(const tab of form.querySelectorAll('[data-action=purseMode]'))tab.setAttribute('aria-pressed',String(tab.dataset.value===mode))
  for(const cell of form.querySelectorAll('[data-after]'))cell.textContent=(result.coins||d.coins)[cell.dataset.after]
  $('coinOperation').textContent=mode==='set'?'Остаток':view.coinModes[mode]
  $('coinResult').textContent='Баланс · '+d.gold+' ЗМ'+(result.error?'':' → '+result.gold+' ЗМ')+
    (result.exchanged?' · с разменом':'')
  $('purseError').textContent=Object.values(values).some(n=>n!==0)?result.error||'':''
  const submit=form.querySelector('[type=submit]')
  submit.disabled=!!result.error
  submit.textContent=mode==='set'?'Сохранить остаток':view.coinModes[mode]+(result.error?'':' · '+result.amount+' ЗМ')
  return result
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
// Damage can consume the Guardian's field and death can end the enchantment.
const armorBeforeDamage=()=>d.armorer?.active||h.choices?.heroismTemp||d.magicGear?.displacement?{choices:{...h.choices},effects:{...h.effects},temp:h.temp}:{}
function applyDeathSave(mark,next,stats=d){
  if(!needsDeathSave(h,d))return
  if(mark==='roll'&&!next)return askTest('Спасбросок от смерти · Сл 10',{kind:'deathSave'},(roll,current)=>applyDeathSave(mark,roll,current))
  const {damage,deathSuccesses,deathFails,massiveDamage}=h
  const suit=armorBeforeDamage()
  const outcome=deathSave(h,stats,mark,next)
  if(!outcome)return
  const {test,label}=outcome
  const rolled=test&&test.rolls.join(' / ')
  const message=!test?label:test.critical||test.face===1?label+' · к20 '+rolled:
    [label,'к20 '+rolled+' → '+test.total,...test.notes].join(' · ')
  healthFeedback(message,()=>Object.assign(h,{damage,deathSuccesses,deathFails,massiveDamage,...suit}),
    test?.critical?'rollCrit':test?.face===1?'rollMiss':'')
}
function applyHealth(delta,critical=false,type='',next,source,intercept){
  const initial=delta
  let protection,stagger
  const settle=source==='deferred'
  if(delta<0&&(type||source==='rangedWeapon'||intercept||staggerReduction(d,source))&&!d.classic){
    if(!next){
      const groups=[]
      if(intercept==='missile')groups.push({count:1,sides:10,label:'Перчатки ловли снарядов'})
      if(type==='Холод'&&d.magicGear.warmth&&!d.wards.immune.includes(type)&&
        !(intercept==='trap'&&d.magicGear.thimble?.trapHp>=-delta))groups.push({count:2,sides:8,label:'Кольцо тепла'})
      const owner=h,stats=d
      if(groups.length)return askDice(groups.map(g=>g.label).join(' · ')+' · снижение урона',groups,roll=>{
        if(h===owner&&d===stats)applyHealth(delta,critical,type,roll,source,intercept)
      })
    }
    if(intercept){
      protection=interceptHit(h,d,-delta,intercept,next)
      if(!protection)return toast('Проверьте предмет и доступность защиты.')
      delta=-protection.left
    }
    if(delta)delta=-damageAfter(d,-delta,type,next,source,n=>{stagger=n})
    if(!delta&&!stagger&&!settle){
      if(protection)return healthFeedback(protection.note+' · урон 0',()=>protection.undo?.())
      $('hpResult').textContent=(type||'Дальнобойное оружие')+' · урон 0'
      return
    }
  }
  const {damage,temp,deathSuccesses,deathFails,massiveDamage}=h
  const suit=armorBeforeDamage()
  const {focus,summons}=structuredClone({focus:h.focus,summons:h.summons})
  const classic=d.classic?{rage:h.rage,exhaustion:h.exhaustion,martial:{...h.martial},shape:structuredClone(h.shape),wild:structuredClone(h.wild),
    prey:structuredClone(h.prey),conjuration:structuredClone(h.conjuration),illusion:structuredClone(h.illusion),enchantment:structuredClone(h.enchantment),
    ongoing:structuredClone(h.ongoing),control:structuredClone(h.control),
    spent:{...h.spent},choices:{...h.choices},portent:[...h.portent]}:{spent:{...h.spent},choices:{...h.choices}}
  const lastHit=d.classic&&delta<0?$('lastHit14')?.value:null
  const target=h
  if(lastHit==='relentless'&&relentless14(h,d,delta,critical,type,source,askTest,apply))return
  const survival=delta<0&&!d.classic&&classSurvival(h,d,$('lastHit24')?.value,-delta)
  if(survival){
    // A trap may already have consumed the thimble. Commit it only after the save.
    protection?.undo?.()
    const {name,key,stat,dc}=survival
    return askTest(name+' · '+abilities[stat]+' Сл '+dc,{kind:'saveRoll',key:stat},(roll,stats)=>{
      if(h!==target)return
      if(protection?.undo)protection=interceptHit(h,d,-initial,intercept,next)
      const check=d20Test(stats,'saveRoll',stat,roll)
      apply({survive:key,dc,total:check.total,message:name+' · '+check.total+' против Сл '+dc+(check.total>=dc?' · успех':' · провал')})
    })
  }
  apply(lastHit)
  function apply(choice){
    if(h!==target)return
    if(delta?!changeHitPoints(h,d,delta,critical,type,source,choice):isDead(h,d)){
      protection?.undo?.()
      if(delta<0&&d.classic&&!isDead(h,d))$('hpResult').textContent=(type||'Урон')+' · 0'
      return
    }
    if(stagger)addDeferred(h)
    if(settle)delete h.choices.stagger
    const ward=d.classic?(h.spent.ward||0)-(classic.spent.ward||0):0
    const form=classic.shape?classic.shape.hp-(h.shape?.hp||0):0
    const sheep=classic.wild?.sheepHp?classic.wild.sheepHp-(h.wild?.sheepHp||0):0
    if(d.classic&&initial<0)delta=-damageAfter(d,-initial-ward,type,undefined,source)
    const failures=h.deathFails-(deathSuccesses===3?0:deathFails)
    const changes=[
      protection?.note,
      stagger&&'Пошатывание −'+stagger+' · отсрочено +1к6',
      settle&&'Отсроченный вред · запас исчерпан',
      (type||source==='spell'||source?.trap)&&initial<0&&(source?.trap?'Ловушка'+(type?' · '+type:''):type||'Заклинание')+' '+(-initial)+' → '+(-delta),
      ward&&'Магическая защита −'+ward,
      classic.ongoing?.some(e=>e.id==='death-ward')&&!h.ongoing.some(e=>e.id==='death-ward')&&'Защита от смерти · остался 1 хит',
      choice?.message||lastHit&&lastHit!=='relentless'&&classic.spent[lastHit]!==h.spent[lastHit]&&d.resources.find(r=>r.key===lastHit)?.name+' · 1 хит',
      form&&'Облик '+sign(-form)+(h.shape?'':' · возврат в свой облик'),
      sheep&&'Овца '+sign(-sheep)+(h.wild.sheepHp?'':' · превращение завершено'),
      temp!==h.temp&&'Временные '+sign(h.temp-temp),
      damage!==h.damage&&'Хиты '+sign(damage-h.damage),
      failures>0&&'Провалы '+sign(failures),
      h.massiveDamage&&'Мгновенная смерть'
    ].filter(Boolean)
    healthFeedback(changes.join(' · '),()=>{
      protection?.undo?.()
      Object.assign(h,{damage,temp,deathSuccesses,deathFails,massiveDamage,focus,summons,...classic,...suit})
    })
    if(h.focus?.checks.length>focus?.checks.length)show('Концентрация',view.focusCheck(h))
  }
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
  if(!res||res.dormant)return
  spend(h,res,delta)
  render()
}
function finishAction14(message){
  modal.close()
  render()
  if(message)toast(message)
}
function refreshGiftSpells(form){
  const {spellSearch,spellChoice}=form.elements
  const ids=new FormData(form).getAll('spell')
  spellChoice.innerHTML=view.rewardSpellOptions(spellSearch.value,ids,form.elements.spellClass.value,form.elements.spellLevel.value,h.wow)
  form.querySelector('[data-action=addGiftSpell]').disabled=!spellChoice.value
  const hint=$('giftSpellHint')
  hint.innerHTML=spellChoice.value?'':view.spellSearchHint(spellSearch.value)
  hint.hidden=!hint.innerHTML
  if(!spellChoice.value)spellChoice.innerHTML='<option value="">Нет совпадений</option>'
}
function showSpellRolls(sourceKey,spell,level,cast=false,after,feedback='',weaponIndex=0,natural20=false){
  // Keep the device's fixed DC and attack even after the last scroll is gone.
  const src=typeof sourceKey==='object'?sourceKey:d.magic.sources.find(s=>s.key===sourceKey)
  if(!src)return
  const plan=spellRolls(d,src,spell,level,weaponIndex)
  if(!hasSpellRolls(plan)&&!feedback)return
  const body=view.spellRollMenu(src,spell,plan,cast,!cast,feedback)
  if(after)modal.querySelector('.rollActions').insertAdjacentHTML('afterend',body)
  else show(spell.name,body)
  const panel=modal.querySelector('.spellRollMenu')
  const picker=panel.querySelector('[name=rollLevel]')
  if(picker)picker.onchange=()=>showSpellRolls(sourceKey,spell,Number(picker.value))
  const weapon=panel.querySelector('[name=rollWeapon]')
  if(weapon)weapon.onchange=()=>showSpellRolls(sourceKey,spell,level,cast,false,'',Number(weapon.value))
  const more=(_values,_result,_raw,check)=>showSpellRolls(sourceKey,spell,level,cast,true,'',weaponIndex,check?.face===20)
  if(plan.test)panel.querySelector('[data-action=castTest]').onclick=()=>roll(plan.test.label,20,0,1,plan.test,[],more)
  const attack=panel.querySelector('[data-action=castAttack]')
  if(attack)attack.onclick=()=>roll('Атака · '+spell.name,20,0,1,plan.strike?{kind:'strike',key:plan.strike}:{kind:'spellAttack',key:src},[],more)
  for(const button of panel.querySelectorAll('[data-action=castDie],[data-action=castCrit]')){
    button.onclick=()=>{
      const r=plan.rolls[Number(button.dataset.value)],crit=button.dataset.action==='castCrit'
      const extras=r.hit?extraDamage(d,{...plan.strike,spell}):[]
      if(plan.strikeDice)extras.unshift([...plan.strikeDice,d.magicGear.spellFuel])
      rollDamage(r.label+' · '+spell.name,r,extras,crit,values=>{
        const note=plan.orb&&new Set(values).size<values.length?'Совпали к8 · можно атаковать новую цель в пределах 30 фт.':''
        showSpellRolls(sourceKey,spell,level,cast,true,note,weaponIndex)
      },d.classic?undefined:plan.strike,natural20)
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
function showItemOutcome(outcome){
  const {name,spent,die,count=1,spell,ram,cost}=outcome
  const cast=spell&&!die,reason=cast&&castingRestriction(h,d,spell)
  show(name,'<div class="stack">'+view.info(outcome.label,outcome.result||'')+
    '<small>'+esc(spent)+'</small><p>'+esc(outcome.note)+'</p>'+
    (outcome.creature?view.link(outcome.creature):'')+
    (die?button('finishItemRoll','Бросить '+count+'к'+die,'dices','primary'):'')+
    (ram?button('ramAttack','Атака · 1к20 +7','dices','primary')+
      button('ramDamage','Урон · '+cost*2+'к10','dice-5'):'')+
    (cast?view.link('spells/'+spell.id)+(reason?view.info('Недоступно',reason):
      (needsFocus(spell,spell.level)&&h.focus?'<small>Новая концентрация прервёт текущую.</small>':'')+
      button('wonderCast','Сотворить · Сл 15','sparkles','primary')):'')+
    button('close','Готово','check','small')+'</div>')
  const owner=h
  if(die){
    const control=modal.querySelector('[data-action=finishItemRoll]')
    control.onclick=()=>askDice(outcome.label,[{count,sides:die}],next=>{
      if(h!==owner||!control.isConnected)return
      const final=finishItemRoll(outcome,Array.from({length:count},()=>next(die)))
      if(final)showItemOutcome(final)
    })
  }
  if(cast&&!reason)modal.querySelector('[data-action=wonderCast]').onclick=()=>{
    if(h!==owner||castingRestriction(h,d,spell))return
    applyCast(h,spell,spell.level,{self:spell.en==='Invisibility'})
    render()
    showSpellRolls({label:name,dc:15,stat:-1,attack:7,gearAttack:0},spell,spell.level,true,false,outcome.note+' · '+spent)
  }
  if(ram){
    const damage=critical=>rollDamage('Кольцо барана · Силовой урон',{count:cost*2,sides:10,bonus:0},
      extraDamage(d,{spell:true}),critical,()=>modal.querySelector('.rollActions').insertAdjacentHTML('afterend',
        view.info('Отталкивание',cost*5+' фт.')))
    modal.querySelector('[data-action=ramDamage]').onclick=()=>damage(false)
    modal.querySelector('[data-action=ramAttack]').onclick=()=>roll(name,20,0,1,{kind:'spellAttack',key:{attack:7,stat:-1}},[],(_faces,_result,_raw,check)=>{
      const actions=modal.querySelector('.rollActions')
      if(check.miss)return
      const crit=check.critical
      actions.insertAdjacentHTML('beforeend',button('ramDamage',(crit?'Крит · ':'Урон · ')+cost*(crit?4:2)+'к10','dice-5'))
      actions.querySelector('[data-action=ramDamage]').onclick=()=>damage(crit)
    })
  }
}
function showDeviceCast(id,spell,source){
  const cast=itemCasting(h,d,id,spell,source)
  if(!cast)return
  show(cast.spell.name,view.castMenu(cast,h.focus,d.attacks,focusSource(h)))
  const choice=modal.querySelector('[name=deviceSource]')
  if(choice)choice.onchange=()=>showDeviceCast(id,spell,choice.value)
}
function performDeviceCast(target,options){
  const {value:token,method}=target.dataset
  const cast=itemCasting(h,d,...token.split('|'))
  const action=cast?.options.find(o=>o.method===method)
  if(!action||action.unavailable)return
  const owner=h
  const apply=next=>{
    if(owner!==h||!target.isConnected)return
    const result=castFromItem(h,token,method,options,next)
    if(!result)return show(cast.spell.name,view.info(cast.source,'Этот способ сотворения больше недоступен.'))
    if(reader.open)reader.close()
    render()
    if(!result.success)return show(cast.spell.name,view.info(cast.source,result.message))
    showSpellRolls(result.caster,result.spell,result.level,true,false,result.message)
  }
  if(cast.check)return askTest(cast.check.label+' · Сл '+cast.check.dc,cast.check,apply)
  if(action.risk)return askDice('Веер порвётся на '+action.risk+' или меньше',[{count:1,sides:100}],apply)
  if(action.saveCharge)return askDice('Вор · на 6 заряды сохранятся',[{count:1,sides:6}],apply)
  return apply(dice)
}
function performCast(token,method,options={}){
  const cast=castingOptions(h,d,token)
  const choice=cast?.options.find(o=>o.method===method)
  const pool=choice?.pool
  if(choice?.staff&&options.applyStaff){
    const owner=h,staff=choice.staff
    options={...options,applyStaff:false,staff}
    if(staff==='Анафема')return askDice('Анафема · выше '+pool.level+' сохранит ячейку',[{count:1,sides:6}],next=>{
      if(h===owner)performCast(token,method,{...options,staffDie:next(6)})
    })
  }
  const rollClass=(label,key,count,sides)=>{
    const owner=h
    return askDice(label,[{count,sides}],next=>{
      if(h===owner)performCast(token,method,{...options,[key]:Array.from({length:count},()=>next(sides))})
    })
  }
  if(choice?.wish&&!options.wish)return rollClass('Желание · долгих отдыхов до восстановления','wish',2,4)
  if(choice?.surge&&!options.surge)return rollClass('Всплеск дикой магии','surge',choice.surge,100)
  if(choice?.overchannel?.count&&options.applyOverchannel&&!options.backlash)return rollClass('Перегрузка · Некротический урон себе','backlash',choice.overchannel.count,12)
  if(choice?.recoverDie&&options.recoverDie==null){
    const owner=h
    return askDice('Дар восстановления заклинаний · '+pool.level+' на к4 сохранит ячейку',[{count:1,sides:4}],next=>{
      if(h===owner)performCast(token,method,{...options,recoverDie:next(4)})
    })
  }
  if(options.markDice&&!options.markFaces){
    const plan=cast?.aberrant?.choices.find(c=>c.key===options.markDice)
    if(!plan)return toast('Выбранных Костей хитов уже нет.')
    const owner=h
    return askDice(cast.aberrant.name,plan.groups,next=>{
      const markFaces=plan.groups.flatMap(g=>Array.from({length:g.count},()=>next(g.sides)))
      if(h===owner)performCast(token,method,{...options,markFaces})
    })
  }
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
      recast:index>=0,wildCompanion:cast.wildCompanion,phantom:choice.phantom,sourceKey:cast.sourceKey,minuteDragon:options?.minuteDragon,
      shadowBeast:cast.shadowBeast,minuteBeast:options?.minuteBeast}))
  }else if(message){
    const src=options.applyOverchannel?{...d.magic.sources.find(s=>s.key===cast.sourceKey),overchannel:true}:cast.sourceKey
    showSpellRolls(src,cast.spell,(pool?.level||choice.level||cast.spell.level)+Number(options.staff==='Благодарение'),true,false,
      choice.surge||choice.wish||options.applyOverchannel||options.markDice?message:'')
  }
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
    case 'itemBonus':
    case 'confirmEraseTattoo':case 'attune':{
      if(!h||isPF(h))return
      if(action==='attune'&&d.magicGear.items.some(m=>m.id===v&&m.entry.en==='Thayan Spell Tattoo'&&m.attuned)){
        if(reader.open)reader.close()
        return show('Снять настройку?',view.info('Тэйская заклинательная татуировка','После снятия настройки татуировка исчезнет навсегда.')+
          button('confirmEraseTattoo','Снять настройку и стереть','','primary',v))
      }
      if(action==='confirmEraseTattoo'){
        if(!d.magicGear.items.some(m=>m.id===v&&m.entry.en==='Thayan Spell Tattoo'&&m.attuned)||!changeMagicItem(h,v,'attune'))return
        modal.close()
        return render()
      }
      if(!changeMagicItem(h,v,action==='removeMagic'?'remove':action,Number(target.dataset.bonus))){
        target.textContent=action==='take'?'Уже 100 предметов':d.magicGear.items.find(m=>m.entry.key===v)?.reason||'Проверьте лимит настройки'
        return
      }
      return refreshMagicItem(v,action)
    }
    case 'influencePerfume':
      if(d.effects.perfume&&['Обман','Убеждение'].includes(v))return askTest(v+' · влияние в 5 фт.',{kind:'skill',key:v},
        (next,stats)=>showRoll(v,20,0,1,{kind:'skill',key:v},[],null,next,stats),{...d,influence:true})
      return
    case 'castOffArmor':case 'holdShield':{
      if(!changeMagicItem(h,v,action))return toast('Проверьте снаряжение и состояние героя.')
      return refreshMagicItem(v,action)
    }
    case 'settingsItem':case 'perfume':case 'recordDream':case 'pickLock':case 'sphereControl':case 'sphereHit':{
      const item=d?.magicGear?.items.find(m=>m.id===v)
      if(!item?.active)return
      const owner=h
      if(reader.open)reader.close()
      if(action==='settingsItem'&&item.details)return show(item.entry.name,view.settingsMenu(item))
      if(action==='recordDream')return askDice('Ткач снов · к20 до следующего долгого отдыха',[{count:1,sides:20}],next=>{
        if(owner!==h||!changeMagicItem(h,v,action,next(20)))return toast('Нет доступного применения.')
        render()
        toast('Мудрость снов · '+d.magicGear.weaver.dream)
      })
      if(action==='perfume'){
        if(!changeMagicItem(h,v,action))return toast('Флакон недоступен.')
        render()
        return toast('Парфюм · 1 час. Для влияния в 5 фт. выберите бросок в разделе защиты.')
      }
      if(action==='sphereHit')return roll('Сфера аннигиляции · Силовой урон',10,0,8)
      const sphere=action==='sphereControl'
      const test=sphere?{kind:'skill',key:'Тайная магия'}:{kind:'test',key:1}
      const label=sphere?'Сфера · контроль Сл 25':'Взлом · Ловкость'
      return askTest(label,test,(next,stats)=>showRoll(label,20,0,1,test,[],null,next,stats),{...d,sphereControl:sphere,pickingLock:!sphere})
    }
    case 'returnPoint':{
      const place=target.parentElement.querySelector('[data-return-point]').value
      if(!changeMagicItem(h,v,action,place))return toast('Проверьте место возврата и настройку камня.')
      return refreshMagicItem(v,action)
    }
    case 'containerMenu':case 'containerEdit':{
      const owner=h,item=d?.magicGear?.items.find(m=>m.id===v)
      if(!item?.containerRule)return
      const open=()=>show(item.label||item.entry.name,containerMenu(d.magicGear.items.find(m=>m.id===v)))
      if(action==='containerMenu'){
        if(reader.open)reader.close()
        return open()
      }
      const form=target.form
      if(form&&!form.reportValidity())return
      const input={}
      if(form)for(const el of form.elements)if(el.name)input[el.name]=el.type==='checkbox'?el.checked:
        el.type==='number'||el.tagName==='SELECT'?Number(el.value):el.value
      const op=target.dataset.op
      const plan=prepareContainer(h,v,op,input)
      if(!plan)return toast('Сейчас нельзя применить это свойство.')
      return askDice(item.label||item.entry.name,plan.dice,next=>{
        if(owner!==h||!target.isConnected)return
        if(!plan.apply(next))return toast('Проверьте значения и условия применения.')
        render()
        open()
      })
    }
    case 'studyBook':case 'finishBook':{
      const item=d?.magicGear?.items.find(m=>m.id===v)
      if(!item?.study||item.study.hours===48)return
      if(action==='studyBook'){
        if(reader.open)reader.close()
        return show(item.entry.name,view.studyMenu(item))
      }
      if(!changeMagicItem(h,v,'studyBook',48))return toast(item.study.blocked||'Проверьте книгу и доступность наград.')
      modal.close()
      render()
      return toast(abilities[item.study.stat]+' +'+item.study.gain+' · добавлено в награды мастера')
    }
    case 'component':{
      const choice=target.parentElement.querySelector('[data-item-option]')?.value
      if(!changeMagicItem(h,v,action,choice))return toast('Проверьте кольцо и подготовку заклинания.')
      return refreshMagicItem(d.magicGear.items.find(m=>m.id===v).entry.key,action)
    }
    case 'runeType':case 'specifyRing':case 'specifyVariant':case 'specifySummon':case 'itemAction':case 'cubeSummon':{
      const owner=h,item=d?.magicGear?.items.find(m=>m.id===v)
      const choice=target.dataset.property||target.parentElement.querySelector('[data-item-option]')?.value
      const cube=action==='cubeSummon'
      if(!item||!choice&&!cube)return toast('Сначала выберите вариант.')
      if(action==='specifySummon'||action==='specifyVariant'){
        if(!changeMagicItem(h,v,action,choice))return toast('Проверьте, нет ли такого предмета в рюкзаке или в настройках.')
        render()
        if(reader.open)readArticle(choice)
        return
      }
      if(action!=='itemAction'&&!cube){
        if(!changeMagicItem(h,v,action,choice))return toast(action==='specifyRing'?'Проверьте, нет ли такого кольца в рюкзаке или в настройках.':'Тип руны уже выбран или настройка недоступна.')
        refreshMagicItem(item.entry.key,action)
        if(action==='specifyRing'&&reader.open)readArticle(choice)
        return
      }
      const workDone=target.parentElement.querySelector('[name=golemReady],[name=haveTools]')?.checked
      if(choice==='shock'&&!workDone)return toast('Подтвердите, что используете Инструменты ремонтника.')
      if(choice==='construct'&&!workDone)return toast('Подтвердите завершение работы и оплату материалов.')
      if(choice==='awaken'&&!workDone)return toast('Подтвердите, что куст рос 30 дней.')
      const plan=cube?prepareCube(h,v,choice):prepareItemAction(h,v,choice,workDone)
      if(!plan)return toast('Сейчас нельзя применить это свойство.')
      const finish=next=>{
        if(owner!==h||!target.isConnected)return
        const outcome=plan.apply(next)
        if(!outcome)return toast('Запас или свойство изменились. Выберите заново.')
        if(cube&&!outcome.summoned){
          refreshMagicItem(item.entry.key,action)
          return toast(outcome.message)
        }
        if(reader.open)reader.close()
        render()
        if(outcome.summoned){
          const message=outcome.message||[outcome.name,outcome.result,outcome.spent].filter(Boolean).join(' · ')
          return show('Призванные существа',view.info(message,outcome.note||'')+view.summonMenu(h,d))
        }
        showItemOutcome(outcome)
      }
      return plan.check?askTest(plan.label,plan.check,finish):askDice(plan.label,plan.dice,finish)
    }
    case 'resetPowers':{
      const item=d?.magicGear?.items.find(m=>m.id===v)
      if(!item||!changeMagicItem(h,v,action,target.dataset.reset))return
      return refreshMagicItem(item.entry.key,action)
    }
    case 'itemRecovery':{
      const item=d.magicGear.items.find(m=>m.id===v)
      const plan=recoveryOptions(h,d,v)
      if(plan)return show(item.label||item.entry.name,view.itemRecoveryMenu(item,plan))
      return
    }
    case 'livingAttack':case 'livingDamage':case 'holdDamage':
      if(reader.open)reader.close()
      return rollLivingWeapon(h,v,action,{roll,rollDamage,modal,button})
    case 'hurtAdder':{
      const box=target.parentElement
      const message=hurtAdder(h,v,box.querySelector('[data-adder-damage]').valueAsNumber,box.querySelector('[data-adder-type]').value)
      if(!message)return toast('Укажите урон навершию целым положительным числом.')
      refreshMagicItem(d.magicGear.items.find(m=>m.id===v).entry.key,action)
      const note=reader.open&&reader.querySelector('.magicReader > [role=status]')
      if(note)note.textContent=message
      else toast(message)
      return
    }
    case 'itemEffect':case 'stopItemEffect':case 'applyItemRecovery':{
      const owner=h,item=d.magicGear.items.find(m=>m.id===v)
      const recovery=action==='applyItemRecovery'
      const weight=target.parentElement.querySelector('[data-ride-weight]')
      const plan=recovery?prepareItemRecovery(h,v,modal.querySelector('[name=recoverItemTarget]')?.value):
        prepareItemEffect(h,v,action==='stopItemEffect',{mode:target.dataset.effectMode,size:target.parentElement.querySelector('[data-ride-size]')?.value,weight:weight?.valueAsNumber})
      if(!plan&&weight)return toast('Проверьте размер и общий вес пассажиров с грузом.')
      const stale=()=>recovery?show('Восстановление',view.info('Запас изменился','Выберите, что восстановить, ещё раз.')):
        toast('Сейчас нельзя применить это свойство.')
      if(!plan)return stale()
      const finish=next=>{
        if(owner!==h||!target.isConnected)return
        const message=plan.apply(next)
        if(!message)return stale()
        if(recovery||item.activation?.tentacle&&modal.contains(target))modal.close()
        refreshMagicItem(item.entry.key,recovery?'itemRecovery':action)
        const note=reader.open&&reader.querySelector('.magicReader > [role=status]')
        if(note)note.textContent=message
        else toast(message)
      }
      if(plan.check)return askTest(plan.label,plan.check,finish)
      return askDice(plan.label,plan.dice,finish)
    }
    case 'endWard':{
      if(!Object.hasOwn(protectionEffects,v)||!h.effects?.[v])return
      delete h.effects[v]
      return render()
    }
    case 'readWard':case 'chooseWard':case 'rollWard':case 'clearWard':{
      const owner=h,item=d.magicGear?.items.find(m=>m.id===v)
      const from=target.dataset.type
      if(!item?.wardScrolls?.includes(from))return
      const read=action==='readWard'
      const apply=type=>{
        if(owner!==h||!target.isConnected||!changeMagicItem(h,v,read?'readWard':'wardType',read?from:{type,from}))
          return toast('Сейчас свиток недоступен.')
        refreshMagicItem(item.entry.key,action)
        toast(read?'Свиток прочитан · '+from+' · 5 минут':type?'Защита · '+type:'Укажите новый тип существ')
      }
      if(action==='rollWard')return askDice('Свиток защиты · тип существ',[{count:1,sides:100}],next=>apply(protectionType(next(100))))
      return apply(action==='clearWard'?'':target.parentElement.querySelector('[data-ward]')?.value)
    }
    case 'rodSetup':case 'rodFound':case 'absorbSpell':case 'moveRod':case 'rodLoad':
    case 'enterPlane':case 'exitPlane':case 'planeDie':case 'skipPlaneDice':{
      const owner=h,item=d.magicGear?.items.find(m=>m.id===v)
      if(!item)return
      const apply=(kind,value,text)=>{
        const damage=h.damage
        if(owner!==h||!target.isConnected||!changeMagicItem(h,v,kind,value))return toast('Проверьте значения и доступность предмета.')
        refreshMagicItem(item.entry.key,action)
        if(kind==='planeDie')toast('Демиплан · восстановлено хитов '+(damage-h.damage))
        else if(text)toast(text)
      }
      if(action==='rodSetup'){
        if(reader.open)reader.close()
        return show(item.entry.name,view.rodSetup(item.id))
      }
      if(action==='rodFound')return askDice('Начальная энергия жезла',[{count:1,sides:10}],next=>{
        const left=next(10)
        apply('setEnergy',{total:left,left},'Энергия · '+left+' ур.')
      })
      if(action==='absorbSpell')return apply(action,Number(target.parentElement.querySelector('[data-energy]').value),'Заклинание поглощено')
      if(action==='moveRod'){
        if(reader.open)reader.close()
        const test={kind:'skill',key:'Атлетика'},label='Неподвижный жезл · Атлетика Сл 30'
        return askTest(label,test,(next,stats)=>showRoll(label,20,0,1,test,[],null,next,stats),{...d,movingRod:true})
      }
      if(action==='rodLoad'){
        const load=target.parentElement.querySelector('[data-load]').valueAsNumber
        return apply(action,load,load>8000?'Перегрузка · жезл падает':'Нагрузка в пределах 8 000 фунтов')
      }
      if(action==='enterPlane')return apply(action,target.parentElement.querySelector('[data-guests]').valueAsNumber)
      if(action==='planeDie'){
        const sides=Number(target.dataset.sides)
        const option=healingDie(d,{hitDie:sides})
        return askDice('Час на демиплане · лечение',option.maximum?[]:[option],next=>apply(action,{sides,face:option.maximum?sides:next(sides)}))
      }
      return apply(action)
    }
    case 'consume':case 'addCopy':{
      if(!d?.magicGear||!changeMagicItem(h,v,action,target.dataset.spell))return
      return refreshMagicItem(v,action)
    }
    case 'inscribe':{
      const item=d.magicGear.items.find(m=>m.id===v)
      if(!item?.rule)return
      const from=target.dataset.from
      show(item.scrolls?'Запись на свитке':'Вплетённое заклинание',view.inscriptionMenu(item,h.wow,from))
      const search=modal.querySelector('[data-inscription-search]')
      search.oninput=()=>{
        const select=modal.querySelector('[data-inscription]')
        select.innerHTML=view.inscriptionOptions(item,h.wow,from,search.value.trim())
        modal.querySelector('[data-action=writeSpell]').disabled=!select.selectedOptions[0]||select.selectedOptions[0].disabled
      }
      return search.focus()
    }
    case 'writeSpell':{
      const spell=modal.querySelector('[data-inscription]').value
      if(!changeMagicItem(h,v,'inscribe',{spell,from:target.dataset.from}))return
      modal.close()
      return refreshMagicItem(v,'inscribe')
    }
    case 'storeSpell':{
      const item=d.magicGear.items.find(m=>m.id===v)
      if(!item?.storageLimit||item.storedLevels>=item.storageLimit)return
      if(item.away)return toast(item.effect)
      const own=storageOptions(h,d,item,true),other=storageOptions(h,d,item,false)
      show(item.label||item.entry.name,view.storedSpellMenu(item,own.length>0))
      const form=$('storedSpellForm'),fields=form.elements
      const choices=()=>fields.source.value==='own'?own:other
      const levels=()=>{
        const row=choices().find(o=>o.key===fields.spell.value)
        fields.level.innerHTML=view.storageLevelOptions(row)
        form.querySelector('[data-caster]').textContent=view.storageCaster(row?.src,d)
        const save=form.querySelector('button')
        save.disabled=!row
        save.textContent=row?.src?'Записать · −1 ячейка':'Записать без расхода ячейки героя'
      }
      const options=()=>{
        const external=form.querySelector('[data-external]')
        external.hidden=fields.source.value==='own'
        for(const el of external.querySelectorAll('input,select'))el.disabled=external.hidden
        fields.spell.innerHTML=view.storageSpellOptions(choices(),fields.query.value)
        levels()
      }
      fields.source.onchange=fields.query.oninput=options
      fields.spell.onchange=levels
      return options()
    }
    case 'forgetStoredSpell':case 'confirmForgetSpell':{
      const item=d.magicGear.items.find(m=>m.id===v)
      if(!item?.storageLimit)return
      const {spell,source}=target.dataset
      const row=storedChoices(item).find(o=>o.sourceKey===source&&o.spell.id===spell)
      if(!row)return
      if(action==='forgetStoredSpell')return show('Убрать запись?',view.info(row.spell.name+' · '+row.level+' ур.',
        'Для исправления ошибки. Заклинание не сработает, ячейка не вернётся.')+
        button('confirmForgetSpell','Убрать запись','','danger',v,'data-spell="'+esc(spell)+'" data-source="'+esc(source)+'"')+
        button('close','Отмена'))
      if(!removeStoredSpell(h,item,spell,source))return
      modal.close()
      return refreshMagicItem(item.entry.key,'storeSpell')
    }
    case 'relicSetup':case 'relicAction':{
      const owner=h,item=d.magicGear.items.find(m=>m.id===v)
      if(!item)return
      if(action==='relicSetup'){
        if(reader.open)reader.close()
        return show(item.entry.name,view.relicForm(item))
      }
      const mode=target.dataset.property
      if(mode==='attach'||mode==='detach'){
        const id=mode==='attach'?target.parentElement.querySelector('[data-ruby]').value:''
        if(changeMagicItem(h,v,'relicSetup',id))return refreshMagicItem(item.entry.key,action)
        return
      }
      const dicePlan=mode==='fireSave'?[{count:1,sides:20}]:mode==='give'||mode==='drink'&&!d.effects.hope?[{count:4,sides:4,bonus:4}]:[]
      return askDice(item.entry.name,dicePlan,next=>{
        if(h!==owner||!target.isConnected)return
        const result=relicAction(h,v,mode,next)
        if(!result)return toast('Свойство сейчас недоступно.')
        if(reader.open)reader.close()
        render()
        return show(item.entry.name,view.info(item.entry.name,result))
      })
    }
    case 'itemCast':return showDeviceCast(v,target.dataset.spell||target.parentElement.querySelector('[data-device-spell]').value,target.dataset.source)
    case 'potionAction':{
      const owner=h,option=potionActions(h,d).find(o=>o.key===v)
      if(!option)return
      const finish=(next,stats=d)=>{
        if(h!==owner||!target.isConnected)return
        const roll=v==='poison'?d20Test(stats,'poisonSave',2,next):next
        const result=resolvePotionAction(h,d,v,roll,setCondition)
        if(!result)return
        render()
        show(option.label,view.info(result,option.note)+button('close','Готово','check','small'))
      }
      if(v==='poison')return askTest(option.label,{kind:'poisonSave',key:2},finish)
      return askDice(option.label,option.dice,finish)
    }
    case 'sharpness':{
      const select=target.parentElement.querySelector('[data-sharpness]')
      if(!select)return
      const choice=select.value,ammo=choice.startsWith('ammo:')
      const result=applySharpness(h,v,ammo?'ammo':choice,ammo?Number(choice.slice(5)):1)
      if(!result){
        select.focus()
        target.parentElement.querySelector('[role=status]').textContent='Выберите доступную цель.'
        return
      }
      refreshMagicItem(v,action)
      return toast(result)
    }
    case 'usePotion':{
      const box=target.closest('[data-potion]')
      if(!box||!d.potionState)return
      const select=box.querySelector('[data-potion-choice]'),status=box.querySelector('[role=status]')
      const choice=select?.value??box.dataset.potion
      if(!choice){
        select?.focus()
        status.textContent='Выберите вариант зелья.'
        return
      }
      const owner=h,plan=preparePotion(h,v,choice,target.hasAttribute('data-ally'))
      if(!plan){status.textContent='Сейчас это зелье недоступно.';return}
      const ask=plan.mixology&&plan.dice.length&&box.querySelector('[name=mixology]')?.checked?askMixology:askDice
      return ask(plan.label,plan.dice,next=>{
        if(owner!==h||!target.isConnected)return
        const message=plan.apply(next)
        if(!message){status.textContent='Запас или выбранная ячейка изменились. Флакон сохранён.';return}
        refreshMagicItem(v,action)
        const note=reader.open&&reader.dataset.key===v&&reader.querySelector('.magicReader > [role=status]')
        if(note)note.textContent=message
        else toast(message)
      })
    }
    case 'chargeItem':{
      const item=d?.magicGear?.items.find(m=>m.id===v)
      const group=target.closest('[data-charge-pool]')
      const pool=item?.pools.find(p=>p.key===group?.dataset.chargePool)
      if(!pool)return
      const op=target.dataset.chargeOp,recover=op==='recover'
      const input=group.querySelector('input'),quantity=input?.valueAsNumber
      const initial=op==='initial'&&pool.initial&&!pool.max
      const min=initial?pool.initial.count+pool.initial.bonus:1
      const limit=initial?pool.initial.count*pool.initial.sides+pool.initial.bonus:op==='spend'||op==='thief'?pool.left:pool.max-pool.left
      if(!recover&&(!Number.isInteger(quantity)||quantity<min||quantity>limit)){
        input?.focus()
        return toast('Введите количество от '+min+' до '+limit+'.')
      }
      if(op==='thief'&&(!item.active||pool.uses||!deviceExpert(d)))return
      if(op==='thief'){
        return askDice('Вор · на 6 заряды сохранятся',[{count:1,sides:6}],roll=>{
          if(!target.isConnected)return
          const notes=spendItemCharges(h,item,pool.key,quantity,true,roll)
          if(!notes)return
          refreshMagicItem(item.entry.key,action)
          const status=reader.open&&reader.querySelector('.magicReader > [role=status]')
          if(status)status.textContent=notes.join(' · ')
          else toast(notes.join(' · '))
        })
      }
      const update=roll=>{
        const amount=op==='spend'?-quantity:quantity
        if(!target.isConnected||!changeMagicItem(h,v,'charges',{key:pool.key,action:initial?'initial':recover?'recover':'adjust',amount,roll}))
          return toast('Зарядить предмет или изменить запас сейчас нельзя.')
        refreshMagicItem(item.entry.key,action)
        const after=d.magicGear.items.find(m=>m.id===v).pools.find(p=>p.key===pool.key)
        const gain=after.left-pool.left
        toast(after.label+' '+after.left+'/'+after.max+' ('+sign(gain)+')'+(after.warning?' · '+after.warning:''))
      }
      if(recover&&pool.roll)return askDice([item.label||item.entry.name,pool.label,pool.when||'Начальный запас'].join(' · '),[pool.roll],update)
      return update()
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
      if(!h||guideFor(v)!==activeGuide()||!entryFor(v))return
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
    case 'create14':use(null,create14());showEdit();return
    case 'createDnd':use(null,{...createHero(),name:''});showEdit();return
    case 'createPF':return use(null,createPF())
    case 'createRed':return use(null,createRed())
    case 'createCP':return use(null,createCP())
    case 'cpRole':
      if(!isCP(h))return
      changeCP(h,'role',v)
      render()
      return $('editor').querySelector('[data-action=cpRole][aria-pressed=true]').focus({preventScroll:true})
    case 'cpGreenwar':
      if(isCP(h))return cpView.greenwar(h,{show,modal,render,askDice})
      return
    case 'cpVegasReferee':
      if(isCP(h))return cpView.vegasReferee({show,modal,askDice})
      return
    case 'cpLife':
      if(isCP(h))return cpView.lifePath(h,{show,modal,render,toast,dice})
      return
    case 'cpTour':
      if(isCP(h))return cpView.tourJournal(h,{show,modal,save,render})
      return
    case 'cpTourReferee':
      if(isCP(h))return cpView.tourReferee({show,modal,askDice},h.eurotour?.current,d.salary)
      return
    case 'cpCityReferee':
      if(isCP(h))return cpView.cityReferee(h.ncZone,h.ncSite,{show,modal,askDice})
      return
    case 'cpDataTerm':
      if(isCP(h))return cpView.dataTerm(h,{show,modal,askDice,render})
      return
    case 'cpNorthReferee':
      if(isCP(h))return cpView.northReferee({show,modal,askDice})
      return
    case 'cpSnowmobile':
      if(isCP(h))return cpView.snowmobile({show,modal})
      return
    case 'cpEurope':
      if(isCP(h))return cpView.europeTools(h,{show,modal,askDice,render,toast})
      return
    case 'cpEuropeLife':
      if(isCP(h))return cpView.europeLife(h,v,{askDice,render,toast})
      return
    case 'cpIncome':
      if(isCP(h))return cpView.incomeDialog(h,{show,modal,askDice,render,toast})
      return
    case 'cpLiving':
      if(isCP(h))return cpView.livingDialog(h,{show,modal,render,toast})
      return
    case 'cpReputation':
      if(isCP(h))return cpView.reputationDialog(h,{show,modal,askDice,render,toast})
      return
    case 'cpTrain':
      if(isCP(h))return cpView.trainingDialog(h,{show,modal,render,toast})
      return
    case 'cpNeural':
      if(isCP(h))return cpView.neuralDialog(h,v,{show,modal,askDice,render,toast})
      return
    case 'cpSoftware':
      if(isCP(h)&&h.role==='netrunner')return cpView.softwareDialog(h,{show,modal,askDice,render,toast})
      return
    case 'cpDeck':
      if(isCP(h)&&h.role==='netrunner')return cpView.deckDialog(h,v,{show,modal,render,toast})
      return
    case 'cpFortress':
      if(isCP(h))return cpView.fortressDialog(h,{show,modal,toast,askDice,roll:dice,key:prefix+'cp2020.fortress',
        check:preset=>cpView.netDialog(h,{show,modal,askDice,toast},preset)})
      return
    case 'cpLDL':
      if(isCP(h)&&h.role==='netrunner')return cpView.ldlDialog(h,{show,modal,render,toast,askDice})
      return
    case 'cpNetEffects':
      if(isCP(h)&&h.role==='netrunner')return cpView.effectsDialog(h,v,{show,modal,render,toast,askDice})
      return
    case 'cpNet':
      if(isCP(h)&&h.role==='netrunner')return cpView.netDialog(h,{show,modal,askDice,toast})
      return
    case 'cpMelee':
      if(isCP(h))return cpView.meleeDialog(h,v,{show,modal,askDice,render,toast})
      return
    case 'cpVehicle':
      if(isCP(h))return cpView.vehicleDialog(h,v,{show,modal,askDice,render,toast})
      return
    case 'cpArea':
      if(isCP(h))return cpView.areaDialog(h,v,{show,modal,askDice,render,toast})
      return
    case 'cpCare':
      if(isCP(h)&&h.wounds)return cpView.careDialog(h,{show,modal,askDice,render,toast})
      return
    case 'cpTrauma':
      if(isCP(h))return cpView.traumaDialog(h,{show,modal,askDice,render,toast})
      return
    case 'cpSurgery':
      if(isCP(h))return cpView.surgeryDialog(h,{show,modal,askDice,render,toast})
      return
    case 'cpMedicalBill':
      if(isCP(h))return cpView.medicalBillDialog(h,{show,modal,render,toast})
      return
    case 'cpDrugs':
      if(isCP(h))return cpView.drugsDialog(h,{show,modal,askDice,render,toast},v?i:null)
      return
    case 'cpPharmacy':
      if(isCP(h))return cpView.pharmacyDialog(h,{show,modal,askDice,render,toast},v?i:null)
      return
    case 'cpShoot':
      if(isCP(h))return cpView.shooting(h,i,{show,modal,askDice,render,toast})
      return
    case 'cpHit':
      if(isCP(h))return cpView.hitDialog(h,{show,modal,askDice,render})
      return
    case 'cpMarket':case 'cpWear':case 'cpRemove':case 'cpRepair':case 'cpDetect':
      if(isCP(h))return cpView.marketAction(h,target,{modal,askDice,show,render,toast})
      return
    case 'cpRoll':case 'cpBudget':case 'cpQuick':case 'cpAge':case 'cpEvents':case 'cpLuck':case 'cpReport':case 'cpVegasStart':
      if(isCP(h))return cpView.action(h,d,target,{askDice,show,render,toast})
      return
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
    case 'redMoney':{
      if(!isRed(h)||ui.step!==8)return
      show('Деньги',redView.moneyDialog(h,v==='bank'?'bank':'money'))
      $('redFunds').opener=v==='bank'?$('editor').querySelector('[data-action=redBank]'):target
      const form=$('redMoneyChange')
      form.oninput=()=>{form.querySelector('[role=alert]').textContent=''}
      form.elements.amount.focus()
      return
    }
    case 'redAdjustFunds':{
      if(!isRed(h)||ui.step!==8||!dialog||!target.form.reportValidity())return
      const {amount,account}=target.form.elements
      const error=adjustRedFunds(h,account.value,v,amount.valueAsNumber)
      if(error){
        target.form.querySelector('[role=alert]').textContent=error
        amount.focus()
        amount.select()
        return
      }
      const label=account.value==='bank'?'На счёте':'Наличные'
      modal.close()
      return refreshRed($('redFunds').opener,label+' · '+h[account.value].toLocaleString('ru-RU')+' eb')
    }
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
    case 'random':use(null,is14(h)?create14(true):isPF(h)?{...createPF(true),name:randomName()}:createHero(true));toast('Новый герой добавлен в библиотеку');return
    case 'library':return showLibrary(v,target.hasAttribute('data-ordering'))
    case 'moveHero':return moveHero(target,i)
    case 'load':return use(v,null,8)
    case 'buildHero':return use(v)
    case 'copy':{
      const hero=structuredClone(heroes.get(v))
      hero.name=(isRed(hero)||isCP(hero)?nameOf(hero).slice(0,62):nameOf(hero))+' · копия'
      return use(null,hero)
    }
    case 'delete':return show('Удалить героя?',`<p>«${esc(nameOf(heroes.get(v)))}» будет удалён из библиотеки.</p><div class="row">${button('confirmDelete','Удалить','trash-2','danger',v)}${button('library','Отмена')}</div>`)
    case 'confirmDelete':
      try{localStorage.removeItem(prefix+v)}catch{show('Ошибка','Не удалось удалить сохранение.');return}
      try{localStorage.removeItem(prefix+'pfAssist.'+v)}catch{}
      try{localStorage.removeItem(prefix+'redSkills.'+v)}catch{}
      heroes.delete(v)
      saveLibraryOrder()
      positions.delete(v)
      if(v===current){current=null;switchSystem(system)}
      else if(!current)switchSystem(system,{home:true})
      return showLibrary()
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
      return askDice((target.closest('[data-companion]')?'Спутник':'Бестиарий')+' · '+v,[expr],next=>{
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
    case 'azerothFeat':{
      const action=azerothAction(h,d,v)
      if(!action)return
      const [,label,sides,count=1]=action
      if(v==='cold'||v==='fire')return roll(label,sides,0,count)
      const owner=h,stats=d
      return askDice(label,sides?[{sides,count}]:[],next=>{
        if(h!==owner||d!==stats)return
        const result=useAzeroth(h,d,v,next)
        if(!result)return
        if(v==='deferred'){
          applyHealth(-result.total,false,'Силовой',undefined,'deferred')
          return toast(result.faces.join(' + ')+' = '+result.total+' Силовой')
        }
        render()
        toast(result.label+(sides?' · '+result.total:''))
      })
    }
    case 'effects':return show('Эффекты и защита',view.effectEditor(h,d))
    case 'tick':tickEffects(h);if(d.crafted)tickCrafted(h);break
    case 'tickMinute':return show('Пропустить минуту?', '<p>Все таймеры листа сдвинутся на 10 раундов. Короткие эффекты могут закончиться.</p>'+
      button('advanceMinute','Пропустить минуту','clock','primary')+button('close','Отмена'))
    case 'tickHour':return show('Пропустить час?', '<p>Все таймеры листа сдвинутся на 600 раундов. Короткие эффекты закончатся. Отдых не засчитается.</p>'+
      button('advanceHour','Пропустить час','clock','primary')+button('close','Отмена'))
    case 'tickDay':return show('Пропустить сутки?', '<p>Все таймеры листа сдвинутся на 24 часа. Отдых и восстановление на рассвете отметьте отдельно.</p>'+
      button('advanceDay','Пропустить сутки','clock','primary')+button('close','Отмена'))
    case 'advanceMinute':case 'advanceHour':case 'advanceDay':{
      const rounds=action==='advanceMinute'?10:action==='advanceDay'?14400:600
      modal.close()
      tickEffects(h,rounds)
      if(d.crafted)tickCrafted(h,rounds)
      return render()
    }
    case 'replicaMenu':return showReplicas()
    case 'confirmReplica':{
      const {action,options}=JSON.parse(v)
      return useReplica(action,{...options,confirmed:true})
    }
    case 'replica':{
      const data=target.form?new FormData(target.form):new FormData()
      if(v==='make'&&!data.has('tools'))return toast('Подтвердите, что держите Инструменты ремонтника.')
      if(v==='store'){
        const name=data.get('name')?.trim()
        if(!name)return toast('Укажите оружие или фокусировку.')
        return useReplica(v,{name,spell:data.get('spell')})
      }
      const options={copy:Number(data.get('copy')),copies:data.getAll('copies').map(Number),
        key:data.get('key'),slot:data.get('slot'),tools:data.has('tools'),attune:data.has('attune')}
      if(v==='more'||v==='less')return useReplica('charge',{...options,delta:v==='more'?1:-1})
      return useReplica(v,options)
    }
    case 'craftMenu':
      if(d.crafted?.levels[v])show(craftNames[v],craftedMenu(h,d,v))
      return
    case 'craftItem':{
      const key=target.closest('[data-craft]')?.dataset.craft
      if(!d.crafted?.levels[key])return
      const options=target.form?Object.fromEntries(new FormData(target.form)):{}
      if(options.maps)options.maps=Number(options.maps)
      if(target.form?.elements.tools&&!options.tools)return toast('Подтвердите наличие инструментов и снаряжения.')
      if(v==='transform'&&!options.cast)return toast('Подтвердите сотворение заклинания Преобразования.')
      if(options.second&&options.first===options.second)return toast('Выберите два разных эффекта.')
      const use=roll=>{
        const message=craftItem(h,v,options,roll)
        if(!message)return toast('Сейчас это действие недоступно.')
        render()
        show(craftNames[key],craftedMenu(h,d,key,message))
      }
      if(v==='batch')return askDice('Экспериментальные эликсиры',[{count:d.crafted.batch,sides:6}],use)
      if(v==='brewDie')return askDice('Укрепляющий бальзам',[{count:1,sides:brewDie(d)}],use)
      return use(dice)
    }
    case 'powers':return show(d.resources.some(r=>r.featId)?'Умения и черты':'Умения класса',view.classMenu(h,d))
    case 'featPower':{
      const owner=h,[key,pick]=v.split(':')
      const plan=prepareFeatPower(h,key,Number(pick))
      if(!plan)return
      return askDice(plan.label,plan.dice,next=>{
        if(h!==owner)return
        const message=plan.apply(next)
        render()
        show('Умения и черты',view.classMenu(h,d,message||'Сейчас это умение недоступно.'))
      })
    }
    case 'wildMenu':
      if(d.wildShape)show('Дикий облик',view.wildMenu(h,d))
      return
    case 'exchangeWild':
      if(exchangeWild(h,d,v)){
        render()
        show('Дикий облик',view.wildMenu(h,d))
        toast(v.startsWith('create')?'Добавлена ячейка '+v.slice(6)+' ур.':'Восстановлено 1 применение Дикого облика')
      }
      return
    case 'setFormGear':
      for(const field of modal.querySelectorAll('[data-form-item]'))field.value=v
      return
    case 'recoverFormGear':
      if(recoverFormGear(h,d,v))render()
      return
    case 'takeForm':{
      const selected=new Map([...modal.querySelectorAll('[data-form-item]')].map(el=>[el.dataset.formItem,el.value]))
      if(!takeForm(h,d,v,selected))return
      modal.close()
      return render()
    }
    case 'leaveForm':
      h.beastForm=null
      modal.close()
      return render()
    case 'companion':{
      const card=target.closest('[data-companion]'),id=card?.dataset.companion
      const c=d.companions?.find(p=>p.id===id)
      if(!c)return
      const [op,slot]=v.split(':')
      const field=key=>card.querySelector('[name="'+key+'"]')
      const value=op==='name'?field('petName').value:op==='revive'?slot:field('amount').valueAsNumber
      const change=next=>{
        const result=changeCompanion(h,d,id,op,value,next)
        if(!result)return toast('Проверьте количество хитов и доступность действия.')
        if(op==='name'&&field('beast'))changeCompanion(h,d,id,'form',field('beast').value)
        render()
        if(op!=='heal'&&op!=='damage')toast(result)
      }
      if(op==='repair')return askDice('Ремонт · Стальной защитник',[{count:2,sides:8,bonus:c.mod}],change)
      return change()
    }
    case 'armorLightning':{
      if(!d.armorer?.stealth)return
      const total=v!==''&&Number.isFinite(i)?(_,result)=>modal.querySelector('.diceResult').insertAdjacentHTML('afterend',
        '<p class="rollBadge" role="status">Всего за попадание · '+i+' + '+result+' = <b>'+Math.max(0,i+result)+'</b></p>'):null
      return roll('Метатель молний · дополнительный урон Электричеством',6,0,target.hasAttribute('data-critical')?2:1,null,[],total)
    }
    case 'armorPower':{
      if(!d.armorer?.active||!v.startsWith('armor'))return
      const message=useClassPower(h,v)
      render()
      return toast(message||'Сейчас это умение недоступно.')
    }
    case 'intervention':{
      const src=d.magic.sources.find(s=>s.jobId==='cleric')
      const cast=src&&castingOptions(h,d,src.key+'|intervention|'+modal.querySelector('[name=intervention]')?.value)
      if(cast)return show(cast.spell.name,view.castMenu(cast,h.focus,d.attacks,focusSource(h)))
      return
    }
    case 'recordPortents':{
      const owner=h,r=d.resources.find(r=>r.key===v&&r.action==='portent')
      if(!r)return
      return askDice('Знамение',[{count:r.max,sides:20}],next=>{
        if(h!==owner||!recordPortents(h,r,Array.from({length:r.max},()=>next(20))))return
        render()
        show('Умения класса',view.classMenu(h,d,'Знамение · '+portents(h,r).join(' / ')))
      })
    }
    case 'usePower':{
      const psi=v.startsWith('psi:')&&psiPowers(d).find(p=>p.key===v)
      const use=next=>{
        const message=useClassPower(h,v,next)
        render()
        show('Умения класса',view.classMenu(h,d,message||'Сейчас это умение недоступно.',message&&psi?.conditional?psi.pool.key:null))
      }
      if(psi?.count)return askDice(psi.label,[psi],use)
      if(v.startsWith('zealotHeal:')&&!d.effects.hope&&!d.effects.vitality)return askDice('Воин богов · самоисцеление',[{count:Number(v.split(':')[1]),sides:12}],use)
      const resource=d.resources.find(r=>r.key===v)
      if(resource?.action==='shape')return show('Дикий облик',view.wildMenu(h,d))
      if(resource?.action==='soulFragments')return askDice('Скалывание душ',[soulStrike(d)],use)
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
    case 'focusBonus':return show(focusSource(h).name,view.focusBonusForm())
    case 'clearFocusBonus':delete h.focus.bonus;return render()
    case 'focusCheck':return show('Концентрация',view.focusCheck(h,null,d))
    case 'focusItem':{
      const owner=h,base=modal.querySelector('[name=focusTotal]')
      if(v!=='bangle'&&base&&!base.reportValidity())return
      const plan=prepareFocusItem(h,v||modal.querySelector('[name=focusDice]')?.value,base?.valueAsNumber)
      if(!plan)return toast('Сейчас это свойство недоступно.')
      return askDice(plan.label,plan.dice,next=>{
        if(h!==owner||!target.isConnected||!modal.open)return
        const result=plan.apply(next)
        if(!result)return toast('Состояние изменилось. Проверьте доступные свойства.')
        render()
        show('Концентрация',view.focusCheck(h,result,d))
      })
    }
    case 'sharpenerReaction':
      if(h.focus?.failedCheck)return itemReaction(focusTest,target,message=>checkConcentration('keep',dice,d,message))
      return
    case 'acceptFailure':
      if(h.focus?.failedCheck)return checkConcentration('fail')
      return
    case 'resolveFocus':{
      if(h.focus?.failedCheck)return
      const resolve=(next,stats=d)=>checkConcentration(v,next,stats)
      return v==='roll'?askTest('Концентрация · Телосложение',focusTest,resolve):resolve(dice)
    }
    case 'buffs':return show('Бафы от союзников',view.buffMenu(h))
    case 'dropBuff':
      h.buffs.splice(i,1)
      render()
      return show('Бафы от союзников',view.buffMenu(h))
    case 'itemSummons':if(reader.open)reader.close()
    case 'summons':return show('Призванные существа',view.summonMenu(h,d))
    case 'editSummon':return show(i<0?'Новое существо':'Изменить существо',view.summonEditor(h,d,i))
    case 'dropSummon':
      if(!dismissSummon(h,i))return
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
      if(!Object.hasOwn(durations,v)||isPF(h)||['armorGiant','armorFlight','willToSurvive'].includes(v))return
      if(Object.hasOwn(protectionEffects,v)||Object.hasOwn(potionDurations,v)&&v!=='resistance'){
        if(!h.effects[v])return
        delete h.effects[v]
        render()
        return show('Эффекты и защита',view.effectEditor(h,d))
      }
      if(h.effects[v])delete h.effects[v]
      else h.effects[v]=durations[v][1]
      target.setAttribute('aria-pressed',!!h.effects[v])
      target.querySelector('span').textContent=durations[v][0]+(h.effects[v]?' · '+h.effects[v]+' р.':'')
      target.querySelector('use').setAttribute('href','./assets/icons.svg#'+(h.effects[v]?'check':'plus'))
      return render()
    }
    case 'endOgreCurse':
      if(endOgreCurse(h))render()
      return
    case 'endArmorCurse':
      if(endArmorCurse(h))render()
      return show('Эффекты и защита',view.effectEditor(h,d))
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
    case 'itemShop':
      clearSearch()
      return show('Снаряжение',view.itemShop(h,d,ui))
    case 'purse':
      show('Кошелёк',view.purseEditor(d))
      previewMoney($('purse'))
      return $('coin-gp').focus({preventScroll:true})
    case 'purseMode':
      previewMoney($('purse'),v)
      return $('coin-gp').select()
    case 'editAttunements':return show('Записи настройки',view.attunementEditor(h,d))
    case 'spellAttack':return roll('Атака · '+d.magic.sources[i].label,20,0,1,{kind:action,key:i})
    case 'strikeReaction':{
      const effect=strikeTools(d).find(o=>o.key===v&&o.sides)
      if(effect)return roll(effect.label,effect.sides,effect.bonus,1)
      return
    }
    case 'hitBonus':return rollDamage('При попадании',{sides:0,count:0,bonus:0},extraDamage(d,{spell:true}),target.hasAttribute('data-critical'))
    case 'attack':case 'cantrip':{
      const a=action==='attack'?d.attacks[i]:d.cantrips[i]
      if(!a||d.classic&&a.blocked)return
      const ammo=target.closest('.attackRow')?.querySelector('[data-ammo]')
      const shot=ammo?.value&&shotWithAmmo(a,d.magicGear.items.find(m=>m.id===ammo.value))
      if(shot)ammo.value=''
      return roll('Атака · '+a.name+(shot?' · '+shot.ammo.label:''),20,0,1,{kind:action,key:i,shot})
    }
    case 'damageRoll':case 'spellDamage':{
      const attack=action==='damageRoll'?d.attacks[i]:d.cantrips[i]
      const ammo=target.closest('.attackRow')?.querySelector('[data-ammo]')
      const key=target.dataset.shot||ammo?.value
      const shot=key&&shotWithAmmo(attack,d.magicGear.items.find(m=>m.id===key))
      if(key&&!shot)return toast('Проверьте запас боеприпасов.')
      if(shot&&ammo)ammo.value=''
      return rollAttackDamage(shot||attack,target.hasAttribute('data-critical'),0,undefined,target.hasAttribute('data-natural20'))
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
      if(is14(h)||isPF(h))return update('level',clamp(h.level+i,1,20))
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
    case 'wowJob':{
      const warcraft=action!=='job'
      if(h.job===i&&(jobCatalog(h)===wowJobs)===warcraft)return
      const next=(warcraft?wowJobs:classes)[i]
      const conflict=d.jobs.slice(1).find(j=>j.id===next.id&&j.c!==next)
      if(conflict)return toast('Сначала перераспределите уровни класса «'+conflict.c.name+'». Он использует ту же таблицу.')
      h.wowJob=warcraft
      h.path=h.path.map(k=>k===jobKey(d.c)?jobKey(next):k)
      h.job=i;h.subclass=h.gear=h.order=0
      h.plus1=h.plus2=-1
      h.armor=h.shield='auto'
      h.style=['fighter','paladin'].includes(jobFor(h).id)?'Оборона':'Стрельба'
      const keepPet=d.jobs.slice(1).some(j=>j.c.hunter)
      h.choices=Object.fromEntries(Object.entries(h.choices).filter(([k])=>keepPet&&/^class(Pet|Hunter)/.test(k)||!k.startsWith('class')&&!k.startsWith('mastery')))
      for(const k of ['cantrip','book','prepared','style']) delete h.picks[k]
      for(const k of Object.keys(h.spent)) if(/^(r\d+|slot\d+|pact\d+|hitDice|totemKnowledge)/.test(k)||k==='petSpell'&&!keepPet||k==='soulFragments'&&d.c.demonHunter) delete h.spent[k]
      h.createdSlots=[]
      h.wildSlots=[]
      break
    }
    case 'power14':return action14(h,d,v,target,{askDice,askTest,show,done:finishAction14})
    case 'feat14':return featAction14(h,d,v,target,{askDice,askTest,show,done:finishAction14,
      rollTest:(label,test,stats14,note14)=>roll(label,20,0,1,{...test,stats14,note14,feat14:v.split(':')[0]})})
    case 'divine14':return divine14(h,d,v,target,{askDice,askTest,show,render,done:finishAction14})
    case 'talent14':return talent14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'undead14':return undeadAction14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'servant14':return servantAction14(h,d,v,target,{show,askDice,done:finishAction14})
    case 'conjuration14':return conjurationAction14(h,d,v,target,{askDice,show,render,done:finishAction14})
    case 'illusion14':return illusionAction14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'enchantment14':return enchantmentAction14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'word14':return wordAction14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'control14':return controlAction14(h,d,v,target,{askDice,show,render,done:finishAction14})
    case 'revival14':return revivalAction14(h,d,v,target,{askDice,show})
    case 'investigate14':return investigationAction14(h,d,v,target,{askDice,show,render})
    case 'wild14':{
      // Keep the paid spell's attack and damage controls through a surge.
      const inline=target.closest('[data-wild-cast]')
      return wildAction14(h,d,v,target,{askDice,askTest,
        show:inline?(title,html)=>{inline.innerHTML='<h4>'+esc(title)+'</h4>'+html}:show,
        done:inline?message=>{inline.replaceChildren();render();if(message)toast(message)}:finishAction14,
        rollTest:(label,test,stats14)=>roll(label,20,0,1,{...test,stats14})})
    }
    case 'support14':return support14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'stone14':return stone14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'alchemy14':return alchemyAction14(h,d,v,target,{show,done:finishAction14})
    case 'wings14':return wingsAction14(h,d,v,target,{done:finishAction14})
    case 'presence14':return presenceAction14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'lucky14':return luckyDefense14(h,d,v,target,luckTools14())
    case 'shape14':return shape14(h,d,v,target,{askDice,askTest,show,render,done:finishAction14})
    case 'maneuver14':return maneuver14(h,d,v,target,{askDice,askTest,show,done:finishAction14})
    case 'project14':{
      if(!d.ward?.left||!d.canAct||d.counts.wizard<6)return
      if(v!=='apply')return show('Проецируемая защита',classicView.projectMenu14(d))
      const input=target.form?.elements.amount
      if(!input||!input.reportValidity())return
      const result=projectWard14(h,d,input.valueAsNumber)
      if(!result)return
      render()
      return show('Проецируемая защита',view.info('Барьер поглотил',result.absorbed)+
        view.info('Осталось союзнику до сопротивлений',result.remaining)+button('close','Готово','check','primary wide'))
    }
    case 'heal14':return heal14(h,d,v,target,{askDice,show,done:finishAction14})
    case 'harvest14':return harvest14(h,d,v,target,{show,done:message=>{render();toast(message)}})
    case 'time14':{
      if(!is14(h)||![1,10,100,600].includes(i))return
      const healed=advance14(h,i)
      if(healed)toast('Восстановлено хитов · '+healed)
      break
    }
    case 'endEffect14':
      if(!is14(h))return
      h.ongoing=h.ongoing.filter(e=>e.id!==v)
      break
    case 'strike14':return strike14(h,d,v,target,{askDice,show,done:finishAction14,
      damage:(index,critical,prior,marked)=>index==='spell'?
        rollDamage('Сглаз',{count:0,sides:0,bonus:0},[marked],critical):
        rollAttackDamage(d.attacks[index],critical,prior,marked)})
    case 'rage14':return finishAction14(rage14(h,d,v))
    case 'recovery14':return recovery14(h,d,v,target,{
      show,done:finishAction14,rest:()=>rest14(h,d,false),render:()=>{render();return d}
    })
    case 'resetOrigin14':
      clearSearch()
      return render(false)
    case 'race14':
      if(target.hasAttribute('data-line')){
        if(i!==h.race)change14(h,d,'race',i)
        return update('line',Number(target.dataset.line))
      }
      if(i!==h.race)update('race',i)
      return
    case 'bg14':
      if(target.dataset.variant)change14(h,d,'choice.bg.variant',target.dataset.variant)
      return update('bg',i)
    case 'job14':return update('path.0',classes14[i].id)
    case 'mode14':return v==='roll'?rollAbilities():update('mode',v)
    case 'score14':{
      const [index,val]=v.split('|')
      return update('score.'+index,+val)
    }
    case 'condition14':return update('condition',v)
    case 'sneak14':return roll('Скрытая атака',6,0,d.sneak)
    case 'healerKit':return show('Комплект целителя',view.healerMenu(h,d))
    case 'useHealerKit':{
      const option=healerKit(h,d)?.options.find(o=>o.key===v)
      if(!option)return
      const before={spent:{...h.spent},choices:{...h.choices},damage:h.damage}
      const owner=h,apply=next=>{
        if(h!==owner)return
        const result=useHealerKit(h,v,next)
        if(!result)return
        modal.close()
        const sum=result.die+' + '+option.bonus
        const message=result.stabilized?'Состояние стабильно · 0 хитов':
          (option.self?'Лечение себе':'Союзник тратит Кость хитов')+' · '+(option.double?'('+sum+') × 2':sum)+' · +'+result.healed+' хитов'
        healthFeedback(message+' · комплект −1',()=>Object.assign(h,before))
        toast(message)
      }
      return !option.sides||option.maximum?apply(dice):healerRoll('Лекарь · '+(option.self?'себе':'союзнику'),[option],apply)
    }
    case 'hitDie24':case 'durable24':{
      const quick=action==='durable24'
      const option=hitDieOption(h,d,d.resources.find(r=>r.key===v),quick)
      if(!option)return
      const apply=next=>{
        const damage=h.damage,spent={...h.spent}
        const result=spendHitDie(h,v,quick,next)
        if(!result)return
        const sum=result.die+(result.die<option.minimum?' → '+option.minimum:'')+(result.bonus?sign(result.bonus):'')
        healthFeedback('Кость хитов · '+(result.double?'('+sum+') × 2':sum)+' · восстановлено '+result.healed,()=>Object.assign(h,{damage,spent}))
      }
      return option.maximum?apply(dice):askDice(quick?'Стойкий · Бонусное действие':'Лечение на коротком отдыхе',[option],apply)
    }
    case 'hitDie14':case 'song14':return hitDie14(h,d,v,action==='song14',{askDice,done:finishAction14})
    case 'take14':case 'drop14':case 'buy14':case 'sell14':{
      if(!is14(h))return
      const message=inventory14(h,d,v,action.slice(0,-2))
      if(reader.open&&$('packCount14')){
        $('packCount14').textContent=message||'В рюкзаке · '+h.bag[v]
        return render()
      }
      if(message)return toast(message)
      break
    }
    case 'spell14':{
      const message=changeSpell14(h,classicView.active14(d,ui),v)
      if(message)return toast(message)
      break
    }
    case 'cast14':case 'use14':case 'dice14':case 'spellAttack14':{
      const [src,id,key,index]=v.split('|')
      const warCaster=action==='cast14'?key==='war-caster':action==='use14'&&index==='war-caster'
      const source=d.magic.sources.find(x=>x.id===src)
      const row=source?.spells.find(x=>x.spell.id===id)
      if(!row)return
      if(action==='cast14')resetMeta14(h)
      if(action==='dice14'||action==='spellAttack14'){
        const level=Number(key),spell=row.spell
        if(!Number.isInteger(level)||level<spell.level||level>9)return
        const r=rollsFor14(d,source,spell,level)[index??0]
        const beam=Number(target.dataset.beam??1),beams=r?.beams||1
        if(!Number.isInteger(beam)||beam<1||beam>beams)return
        const nextBeam=classicView.nextBeam14(source,spell,level,beam,beams)
        const again=nextBeam?()=>modal.querySelector('.rollActions').insertAdjacentHTML('beforeend',nextBeam):null
        const label=spell.name+(beams>1?' · '+beam+'/'+beams:'')
        if(action==='spellAttack14'){
          if(!spell.attack)return
          return roll('Атака · '+label,20,0,1,{kind:'spellAttack',key:d.magic.sources.indexOf(source),cast14:{source,spell,level,beam}},[],again)
        }
        if(!r?.count)return
        if(r.checkStat!=null)return roll(label+' · '+r.label,20,0,1,{kind:'test',key:r.checkStat})
        const hit=spell.attack&&r.critical
        r.maximum=maximumDamage14(h,src,spell,level,+index)
        const hex=hit&&h.focus?.id==='hex'&&target.hasAttribute('data-hex')
        const extras=hex?[['Сглаз · некротический урон',6,1]]:[]
        return rollDamage(r.beams?label:label+' · '+r.label,r,extras,hit&&target.hasAttribute('data-critical'),(values,result)=>{
          again?.()
          empowerMenu14(h,d,source,spell,level,+index,values,result,{modal,askDice,show,done:render})
          modal.querySelector('.rollActions').insertAdjacentHTML('beforebegin',harvestOptions14(h,d,source,spell,level,+index))
        })
      }
      let used,self,meta=''
      if(action==='use14'){
        if(warCaster&&!modal.querySelector('[name=provoked14]')?.checked)return toast('Подтвердите провоцированную атаку и единственную цель.')
        used=methods14(d,row,warCaster).find(m=>m.key===key)?.level
        self=warCaster?false:modal.querySelector('[name=self14]')?.checked
        const stone=modal.querySelector('[name=stoneChoice14]')?.value
        const allies=modal.querySelector('[name=allies14]')?.checked
        const choice=modal.querySelector('[name=choice14]')?.value
        const createWard=modal.querySelector('[name=createWard14]')?.checked
        meta=modal.querySelector('[name=meta14]')?.value||''
        if(allies&&self&&used<3&&meta!=='twinned')return toast('Для нескольких целей нужна ячейка хотя бы 3-го уровня')
        const recoverSlot=modal.querySelector('[name=recoverSlot14]')?.value
        const protectedCount=modal.querySelector('[name=protect14]')?.valueAsNumber??0
        if(!Number.isInteger(protectedCount)||protectedCount<0||protectedCount>used+1)
          return toast('Число защищённых существ для этого круга · от 0 до '+(used+1))
        const waveDamage=modal.querySelector('[name=waveDamage14]')?.checked
        const lastHit=modal.querySelector('[name=endurance14]')?.checked?'endurance':undefined
        const affinity=modal.querySelector('[name=affinity14]')?.checked
        const servants=servantInput14(modal)
        const options={self,choice,allies,createWard,meta,recoverSlot,stone,protectedCount,waveDamage,lastHit,affinity,servants,warCaster}
        const hero=h
        const apply=()=>{
          if(h!==hero||!target.isConnected||!modal.open)return
          if(!cast14(h,d,src,id,key,options)){
            const reason=servants&&servantPlan14(h,d,id,used,servants).error
            return toast(reason||(affinity?'Проверьте стихию урона и запас очков чародейства.':meta?'Проверьте уровень ячейки и запас очков чародейства.':'Это применение недоступно.'))
          }
          render()
          show(row.spell.name,classicView.castMenu14(h,d,src,id,used,meta,self,warCaster))
        }
        if(modal.querySelector('[name=overchannel14]')?.checked){
          const count=overchannelDice14(h,src,row.spell,used)
          if(count===undefined)return toast('Для Перегрузки выберите круг с 1-го по 5-й.')
          if(count)return askDice('Перегрузка · некротический урон себе',[{count,sides:12}],next=>{
            options.overchannel=Array.from({length:count},()=>next(12))
            apply()
          })
          options.overchannel=[]
        }
        return apply()
      }
      return show(row.spell.name,classicView.castMenu14(h,d,src,id,undefined,'',undefined,warCaster))
    }
    case 'rollStats':return rollAbilities()
    case 'group':ui.group=v;clearSearch();break
    case 'autoSpells':changeSpell(h,d.magic,activeGroup());clearSearch();break
    case 'spell':changeSpell(h,d.magic,activeGroup(),v);break
    case 'toggleClassGear':return tradeGear(target,action,v)
    case 'buy':case 'removeItem':case 'takeGear':case 'dropGear':
      return tradeGear(target,action,i)
    case 'restSlots':return show('Короткий отдых',view.recoveryMenu(d))
    case 'rest':if(is14(h))rest14(h,d,v==='long');else rest(h,d,v==='long'||v==='tireless',v==='recover',v==='tireless');toast('Ресурсы восстановлены после отдыха');break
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
      const choose=cast.stone||cast.material||cast.aberrant||timedSpell(cast.spell)||['armor','longstrider'].includes(spellEffects[cast.spell.en])||only?.pool?.level&&cast.undead?.length
      if(!choose&&!cast.staff&&!cast.overchannel&&only&&!only.pool?.rod&&(!only.pool?.level||!cast.hasFreeUse&&only.pool.level===cast.spell.level))return performCast(v,only.method)
      return show(cast.spell.name,view.castMenu(cast,h.focus,d.attacks,focusSource(h)))
    }
    case 'castItemWith':case 'castWith':{
      const options={
        applyStaff:modal.querySelector('[name=staff]')?.checked,
        markDice:modal.querySelector('[name=markDice]')?.value,
        applyOverchannel:modal.querySelector('[name=overchannel]')?.checked&&!!castingOptions(h,d,v)?.options.find(o=>o.method===target.dataset.method)?.overchannel,
        minuteDragon:modal.querySelector('[name=dragonDuration]')?.value==='minute',
        minuteBeast:modal.querySelector('[name=beastDuration]')?.value==='minute',
        self:modal.querySelector('[name=self]')?.value!=='off',choice:modal.querySelector('[name=choice]')?.value,
        weapon:modal.querySelector('[name=weapon]')?.value,heal:Number(modal.querySelector('[name=heal]')?.value)
      }
      return action==='castItemWith'?performDeviceCast(target,options):performCast(v,target.dataset.method,options)
    }
    case 'cloakTurn':
      if(!d.magicGear?.displacement||!h.effects.cloakHit)return
      delete h.effects.cloakHit
      break
    case 'applyHp':{
      const amount=positiveAmount($('hpAmount'))
      if(!amount)return
      const physical=d.classic&&($('physical14')?.value||($('mundane14')?.checked?'mundane':undefined))
      const source=$('missileHit24')?.checked?'rangedWeapon':$('armorHit24')?.checked?'attack':$('spellDamage14')?.checked?'spell':physical||undefined
      if(v==='damage'&&source==='rangedWeapon'&&!$('damageType').value&&d.effects.armorReduction)
        return toast('Укажите тип урона для расчёта защиты доспеха и щита.')
      if(v==='damage'&&source==='spell'&&physical)return toast('Выберите один источник урона.')
      const type=$('damageType').value
      if(v==='damage'&&source==='attack'&&!damageTypes.slice(0,3).includes(type))
        return toast('Для вычета от доспеха выберите дробящий, колющий или рубящий урон.')
      if(v==='damage'&&physical&&!damageTypes.slice(0,3).includes(type))
        return toast('Выберите дробящий, колющий или рубящий урон.')
      const trap=v==='damage'&&d.classic&&$('trap14')?.checked
      const intercept=v==='damage'&&!d.classic&&$('intercept24')?.value
      return applyHealth(v==='damage'?-amount:amount,$('hpCritical')?.checked,type,undefined,trap?{kind:source,trap:true}:source,intercept)
    }
    case 'spend':case 'restore':return changeResource(v,action==='spend'?1:-1)
    case 'resource':
      return show('Новый ресурс',`<form id="addResource"><label class="field">Название<input name="label" required maxlength="60" pattern=".*\\S.*"></label><label class="field">Максимум<input name="max" type="number" value="1" min="1" max="999" required></label><label class="field">Восстановление<select name="reset"><option value="long">Долгий отдых</option><option value="short">Короткий отдых</option></select></label><button class="primary wide">Добавить</button></form>`)
    case 'dropResource':
      h.resources.splice(i,1)
      for(let j=i;j<h.resources.length;j++)h.spent['custom'+j]=h.spent['custom'+(j+1)]||0
      delete h.spent['custom'+h.resources.length]
      break
    case 'saveRoll':{
      const context=view.saveContext(d,i)
      if(context)return show('Спасбросок · '+abilities[i],context)
      return roll('Спасбросок · '+abilities[i],20,0,1,{kind:'saveRoll',key:i})
    }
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
    case 'checkHero':if(!isPF(h))show('Проверить персонажа',is14(h)?classicView.report14(d):view.ruleReport(h,d));return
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
      return show('О проекте',`<p>Независимый конструктор персонажей для D&D 5e14, D&D 5e24, Pathfinder 2e Remaster, Cyberpunk RED и Cyberpunk 2020. Персонажи и портреты хранятся локально.</p><p>Cyberpunk 2020 · R. Talsorian Games. Термины и правила сверены с <a href="https://drive.google.com/file/d/1-Uxh6sAk-d-9uY2aFmSHkt5y3jId0iDw/view?usp=sharing" target="_blank" rel="noopener noreferrer">русским переводом второй редакции, версия 2.01</a>. В справочнике указаны страницы печатного издания.</p><p>Cyberpunk RED · R. Talsorian Games. ${redView.credit} Вертикальный бланк включён с разрешения на использование в Кузнице.</p><p>Доступны «Уличная крыса», «Бегущий по грани» и «Идеал», Ночной рынок и становление. На листе есть ролевые действия, магазины оружия, травмы и лечение. Для Нетраннера доступна настройка кибердеки, для Кочевника — семейный автопарк. Мастерская учитывает стоимость материалов. В «Соло удачи 2045» можно вести контракты наёмника, получать снаряжение на миссию и пилотировать силовую броню ACPA. Ситуативные эффекты и изменения изготовленных предметов записывайте вручную. Полные тексты книг и дополнений в приложение не входят.</p><p>Памятки Pathfinder подготовлены по книгам Paizo. В расширенном справочнике использованы игровые данные PF2e для Foundry VTT и терминология <a href="https://gitlab.com/gnuraco/pf2r" target="_blank" rel="noopener">PF2R</a> от Doctor и сообщества. Часть карточек содержит только параметры. Русские названия народов и универсальных родословных сверены с <a href="https://pf2.ru/ancestries" target="_blank" rel="noopener">PF2.ru</a>. В D&D добавлены памятки Кузницы, параметры и фрагменты SRD на английском. Часть карточек содержит только параметры. Русский перевод полных описаний основной подборки D&D — команда <a href="https://next.dnd.su/" target="_blank" rel="noopener">DnD.su</a>. Названия навыков соответствуют листу Long Story Short (SRD). У каждой переведённой статьи есть ссылка на источник. Дополнительные материалы и варианты 5e14 согласуйте с мастером.</p><p>${localApp?'Справочник входит в приложение. Перед удалением приложения сохраните героев в JSON.':'Когда внизу страницы появится «Доступно офлайн», можно открыть этот же адрес без интернета в том же браузере.'} Внешним ссылкам нужна сеть.</p><p>В D&D 5e14 есть материалы «Книги игрока», Занатара, Таши и Морденкайнена, а также магические предметы из «Руководства мастера» 2014 года. Настройка, заряды и бонусы предметов учитываются вручную. В бестиарии собраны существа из «Энциклопедии чудовищ» 2014 года и варианты из указателя DnD.su. В конструкторе 83 предыстории. Для гильдий Равники и колледжей Стриксхейвена расширены списки заклинаний. В разделе «Черты» доступны 105 статей из 11 книг. В справочнике 524 заклинания из 13 книг. В конструкторе 110 подклассов из пяти книг. Волшебники традиций хронургии и гравитургии могут изучать дюнамантию. Для остальных волшебников её можно включить с разрешения мастера. Бонусные черты предысторий и особые эффекты 33 черт дополнений учитываются вручную. В справочнике используются краткие памятки и ссылки на DnD.su. Особые условия черт и ситуативные эффекты проверяйте по описанию.</p><p>Includes material from the System Reference Document 5.1 (“SRD 5.1”) and the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at <a href="https://www.dndbeyond.com/srd">dndbeyond.com/srd</a>. Licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p><a href="https://github.com/Alvetore/DNDCharGen/blob/main/SOURCES.md">Все источники и лицензии</a>${pfView.notice}`)
    default:return
  }
  render()
  if(dialog) showEdit()
  if(action==='portraitStyle'){
    const root=dialog?modal:$('editor')
    root.querySelector('[data-action=portraitStyle][aria-pressed=true]').focus({preventScroll:true})
  }
})
function updateCPNumber(input,commit){
  const key=input.dataset.cpNumber
  const [field,id]=key.split('.')
  const previous=id?h[field][id]:h[field]
  if(!input.validity.valid){
    if(commit){
      input.value=previous
      toast('Введите число от '+input.min+' до '+input.max+' с шагом '+(input.step||1)+'.')
    }
    return
  }
  if(input.value===''&&!commit&&field!=='armor')return
  const value=field==='armor'&&input.value===''?null:Number(input.value)
  if(commit)input.value=value
  if(previous===value)return
  changeCP(h,key,value)
  d=calculateCP(h)
  if(ui.step!==8)$('summary').innerHTML=cpView.summary(h,d)
  if(field==='armor')$('cpProtection').innerHTML=cpView.protection(h,d)
  if(field==='loss')$('cpLoss').textContent=d.loss
  if(field==='ukRecord')$('cpUKRecord').textContent=ukRecordNote(h.ukRecord)
  if(ui.step===8&&field==='money')$('cpBalance').textContent=h.money.toLocaleString('ru-RU')
  save()
}
document.addEventListener('input',e=>{
  if(isCP(h)&&e.target.dataset.cpNumber)return updateCPNumber(e.target,false)
  if(e.target.form?.id==='purse')return previewMoney(e.target.form)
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
  if(search==='origin14')return filterOrigin14('query',e.target.value)
  if(search==='classic'){
    ui.query=e.target.value
    $('results').innerHTML=ui.step===5?classicView.spellRows14(d,ui):classicView.shopRows14(d,ui)
    $('results').scrollTop=0
  }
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
  if(isCP(h)&&el.dataset.cpNumber)return updateCPNumber(el,true)
  if(el.matches('[data-replicas] select[name^="plan"]'))return useReplica('plan',{index:Number(el.name.slice(4)),key:el.value})
  if(el.dataset.magicChoice&&h&&systemOf(h)==='dnd5e24'){
    const {magicChoice,itemKey}=el.dataset
    const part=el.closest('[data-part]')?.dataset.part
    if(!changeMagicItem(h,itemKey,magicChoice,el.value))return toast('Атака или свойство больше недоступны.')
    refreshMagicItem(itemKey,magicChoice)
    const root=reader.open?reader:$('editor')
    const section=part&&root.querySelector('[data-part="'+part+'"]')
    ;(section||root).querySelector('[data-magic-choice="'+magicChoice+'"][data-item-key="'+itemKey+'"]')?.focus({preventScroll:true})
    return
  }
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
  if(el.id==='refSystem')return openGuide(guides[el.value])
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
  if(key.startsWith('choices.beast')&&el.closest('#modal')&&d.wildShape){
    update(key,el.value)
    show('Дикий облик',view.wildMenu(h,d))
    const opened=modal.querySelector('[data-key="'+key+'"]')?.closest('details')
    if(opened)opened.open=true
    modal.querySelector('[data-key="'+key+'"]')?.focus()
    return
  }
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
  if(e.target.id==='redMoneyChange')return formError('Выберите «Добавить» или «Вычесть».')
  if(e.target.id==='redMoneyForm'&&isRed(h)&&ui.step===8&&modal.open){
    const {money,bank}=e.target.elements
    const error=setRedFunds(h,money.valueAsNumber,bank.valueAsNumber)
    if(error)return formError(error)
    modal.close()
    return refreshRed($('redFunds').opener,'Остаток сохранён')
  }
  if(e.target.id==='redHit'&&isRed(h)){
    const zone=data.get('zone'),kind=zone==='shield'?'normal':data.get('kind')
    const result=sheetHit(h,d,zone,Number(data.get('amount')),kind,data.has('deflect'))
    if(!result)return toast('Проверьте зону и величину урона.')
    e.target.elements.amount.value=''
    if(e.target.elements.deflect)e.target.elements.deflect.checked=false
    return healthFeedback(result.message,result.undo,'',true)
  }
  if(e.target.id==='rodSetup'){
    const total=e.target.elements.total.valueAsNumber,left=e.target.elements.left.valueAsNumber
    if(!changeMagicItem(h,e.target.dataset.id,'setEnergy',{total,left}))
      return formError('Энергия должна быть от 0 до числа поглощённых уровней. Предел жезла — 50 уровней.')
    modal.close()
    return render()
  }
  if(e.target.id==='itemSettings'){
    const id=e.target.dataset.id
    if(!changeMagicItem(h,id,'configureItem',data.getAll('setting')))return formError('Проверьте длину фраз, условия и обязательные поля.')
    modal.close()
    return render()
  }
  if(e.target.id==='studyBookForm'){
    const hours=e.target.elements.hours.valueAsNumber
    if(hours>=48||!changeMagicItem(h,e.target.dataset.id,'studyBook',hours))return formError('Укажите целое число от 0 до 47. Для 48 часов подтвердите завершение изучения.')
    modal.close()
    return render()
  }
  if(e.target.id==='storedSpellForm'){
    const id=e.target.dataset.id,fields=e.target.elements
    const item=d.magicGear.items.find(m=>m.id===id)
    const row=fields.source.value==='own'?{token:fields.spell.value,slot:fields.level.value}:
      {spell:fields.spell.value,level:Number(fields.level.value),stat:Number(fields.stat.value),mod:fields.mod.valueAsNumber,
       attack:fields.attack.valueAsNumber,dc:fields.dc.valueAsNumber}
    if(!item?.storageLimit||!storeSpell(h,id,row))return formError('Проверьте параметры, доступные ячейки и свободные уровни предмета.')
    modal.close()
    return refreshMagicItem(item.entry.key,'storeSpell')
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
  if(e.target.id==='relicForm'){
    const key=e.target.dataset.item
    const value=data.get('tattoo')|| (data.has('gem')?data.getAll('gem').map(Number):data.getAll('bead').filter(Boolean).map(Number))
    if(!changeMagicItem(h,key,'relicSetup',value))return formError('Проверьте камни, заклинание или количество бусин (3–6).')
    modal.close()
    return render()
  }
  if(e.target.id==='restSlots'){
    const chosen=[]
    for(const [key,value] of data)if(key.includes(':')&&Number(value)){
      const [source,pool]=key.split(':')
      chosen.push({source,pool,count:Number(value)})
    }
    const swaps=[0,1].map(i=>({from:data.get('forget'+i),to:data.get('remember'+i)})).filter(s=>s.from||s.to)
    if(!chosen.length&&!swaps.length)return formError('Выберите ячейку или замену заклинания.')
    const options={swaps,sorcery:data.has('sorcery'),grimoire:data.has('grimoire')}
    const plan=slotRecoveryPlan(h,d,chosen,options)
    if(!plan)return formError(swaps.length?'Проверьте ячейки и пары заклинаний. Для каждой замены нужны два разных заклинания без повторов.':'Превышен лимит уровней или выбрано больше ячеек, чем потрачено.')
    const owner=h,form=e.target
    const finish=roll=>{
      if(owner!==h||!form.isConnected)return
      const damage=h.damage
      if(!recoverSlots(h,chosen,options,roll))return formError('Проверьте доступные ячейки и подготовленные заклинания.')
      modal.close()
      render()
      return toast('Короткий отдых завершён.'+(chosen.length?' Ячейки восстановлены.':'')+
        (swaps.length?' Заменено заклинаний · '+swaps.length:'')+(plan.healing?' Хиты +'+(damage-h.damage):''))
    }
    return plan.healing?askDice('Алая книга заклинаний · лечение',[plan.healing],finish):finish(dice)
  }
  if(e.target.id==='focusBuff'){
    const bonus=readBuff({...Object.fromEntries(data),kind:'custom',name:focusSource(h).name,left:0,value:Number(data.get('value'))})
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
    if(!changeSummonHP(h,d,Number(e.target.dataset.index),delta,data.get('type'),data.has('reaction'),data.has('holdOn')))return
    render()
    return show('Призванные существа',view.summonMenu(h,d))
  }
  if(e.target.id==='summonForm'){
    const row=Object.fromEntries(data)
    for(const k of ['hp','ac','attack','dc','level'])row[k]=row[k]?Number(row[k]):null
    for(const k of ['bound','slotted','near','book'])row[k]=e.target.elements.namedItem(k)?data.has(k):undefined
    for(const key of ['split','wildCompanion','phantom','recast','minuteDragon','shadowBeast','minuteBeast'])row[key]=data.has(key)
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
    const result=previewMoney(e.target)
    if(result.error)return
    h.extraGold=result.extraGold
    h.coins=result.gold<0?null:result.coins
    modal.close()
    render()
    return toast('В кошельке · '+d.gold+' ЗМ')
  }
  if(e.target.id==='attunements'){
    const slots=data.getAll('item').map((name,i)=>({name:name.trim(),checked:data.has('active'+i)}))
    if(slots.filter(a=>a.checked).length>d.magicGear.limit){
      return formError('Лимит настроенных предметов — '+d.magicGear.limit+'.')
    }
    h.attunements=slots
    while(h.attunements.length&&!h.attunements.at(-1).name&&!h.attunements.at(-1).checked)h.attunements.pop()
    modal.close()
    return render()
  }
  if(h.resources.length>=50)return show('Ресурсы','Уже добавлено 50 ресурсов.')
  h.resources.push({name:data.get('label').trim(),max:clamp(data.get('max'),1,999),...is14(h)?{reset:data.get('reset')}:{short:data.get('reset')==='short'}})
  modal.close()
  render()
})
let pendingFile='',pendingHero=null
modal.addEventListener('close',()=>{
  if(modal.open)return
  pendingFile=''
  pendingHero=null
  // The equipment step reuses the same search controls and results list.
  modal.querySelector('.dndShop,.cpShot')?.remove()
})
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
    const hero=is14(pendingHero)?calculate14(pendingHero):calculate(pendingHero)
    show('Импорт из LongStoryShort',`<h3>${esc(nameOf(pendingHero))}</h3>
      <p>${[hero.r.name,hero.c.name,hero.sub?.name,pendingHero.level+' ур.',hero.b.name].filter(Boolean).join(' · ')}</p>
      <p>КЗ ${hero.ac} · Хиты ${hero.hp-pendingHero.damage}/${hero.hp} · ${hero.gold} ЗМ</p>
      ${is14(pendingHero)?'<p>D&amp;D 5e14</p>':view.importSummary(pendingHero,hero)}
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
  }else $('paper').innerHTML=h?screenView.sheet(h,d,true,!ui.compactPrint):''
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
