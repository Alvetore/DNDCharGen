// Bump the revision when publishing changed app files.
const prefix='forge24:'+self.registration.scope+':'
const version=prefix+'3.3.0-1'
const root=new URL(self.registration.scope)
const files=[
  'dnd-forms.js','dnd-companions.js','dnd-crafted.js','dnd-crafted-views.js',
  'dnd-armorer.js','dnd-replicas.js','dnd-replica-views.js','dnd-charges.js',
  'dnd-item-spells.js','dnd-gear-casting.js','dnd-inscriptions.js','dnd-potions.js','dnd-sharpness.js',
  'dnd-item-powers.js','dnd-item-recovery.js','dnd-item-actions.js','dnd-item-reactions.js','dnd-wonder.js','dnd-weapon-properties.js',
  'dnd-item-summons.js','dnd-summon-cube.js','dnd-stored-spells.js',
  'dnd-item-details.js','dnd-item-containers.js','dnd-container-views.js','dnd-devices.js','dnd-relic-spells.js',
  'dnd-living-weapons.js','dnd-rods.js','dnd-lss-effects.js','dnd-class-actions.js',
  'dnd-feats.js','dnd-strikes.js','dnd-azeroth-feats.js','dnd-healer.js',
  'dnd-azeroth-features.js','dnd-azeroth-domains.js',
  'dnd-spells.js','dnd-dice.js','dnd-spirits.js','dnd-check.js',
  './','style.css','app.js','views.js','book.js','book-data.js','catalog.js',
  'cp2020-data.js','cp2020.js','cp2020-book.js','cp2020-views.js','cp2020.css',
  'cp2020-lifepath.js','cp2020-life-events.js','cp2020-life-family.js','cp2020-lifepath-views.js',
  'cp2020-hit.js','cp2020-hit-views.js',
  'cp2020-martial.js','cp2020-melee-weapons.js','cp2020-melee.js','cp2020-melee-views.js',
  'cp2020-care.js','cp2020-care-views.js','cp2020-check-views.js','cp2020-body-views.js',
  'cp2020-drugs.js','cp2020-drug-effects.js','cp2020-drug-views.js','cp2020-formula.js','cp2020-pharmacy.js','cp2020-pharmacy-views.js',
  'cp2020-conditions.js','cp2020-condition-views.js',
  'cp2020-medical-bill.js','cp2020-medical-bill-views.js','cp2020-surgery.js','cp2020-surgery-views.js',
  'cp2020-net.js','cp2020-net-views.js',
  'cp2020-software.js','cp2020-software-views.js','cp2020-virtual.js','cp2020-virtual-views.js',
  'cp2020-demons.js','cp2020-fortress.js','cp2020-fortress-views.js','cp2020-ldl.js',
  'cp2020-ldl-views.js','cp2020-ldl.css','cp2020-net-effects.js','cp2020-net-effect-views.js',
  'cp2020-decks.js','cp2020-programs.js','cp2020-deck-views.js',
  'cp2020-costs.js','cp2020-training.js','cp2020-training-views.js',
  'cp2020-income.js','cp2020-income-views.js','cp2020-reputation.js','cp2020-reputation-views.js',
  'cp2020-transport.js','cp2020-driving.js','cp2020-driving-views.js','cp2020-area.js','cp2020-area-views.js',
  'cp2020-firearms.js','cp2020-shooting.js','cp2020-shooting-views.js',
  'cp2020-market.js','cp2020-market-views.js','cp2020-weapons.js','cp2020-gear.js','cp2020-cyber.js','cp2020-chromebook.js',
  'cp2020-vehicles.js','cp2020-services.js','cp2020-housing.js','cp2020-chipware.js',
  'cp2020-uk.js','cp2020-uk-gear.js','cp2020-uk-travel.js','cp2020-uk-cities.js',
  'cp2020-uk-regions.js','cp2020-uk-factions.js','cp2020-uk-nomads.js',
  'cp2020-greenwar.js','cp2020-greenwar-views.js','cp2020-greenwar-guide.js',
  'cp2020-greenwar-investors.js','cp2020-greenwar-referee.js',
  'cp2020-vegas-guide.js','cp2020-vegas-scenes.js','cp2020-vegas-cast.js',
  'cp2020-vegas-referee.js','cp2020-vegas-views.js',
  'cp2020-europe.js','cp2020-europe-views.js','cp2020-europe-clinic.js','cp2020-europe-gear.js',
  'cp2020-europe-guide.js','cp2020-europe-east.js','cp2020-europe-west.js','cp2020-europe-society.js','cp2020-europe-roles.js',
  'cp2020-referee-views.js','cp2020-northwest.js','cp2020-northwest-gear.js','cp2020-northwest-guide.js',
  'cp2020-northwest-views.js','cp2020-northwest-scenes.js','cp2020-northwest-cast.js',
  'cp2020-northwest-referee.js','cp2020-northwest-referee-views.js',
  'cp2020-nightcity.js','cp2020-nightcity-views.js','cp2020-nightcity-gear.js','cp2020-nightcity-guide.js',
  'cp2020-nightcity-a.js','cp2020-nightcity-b.js','cp2020-nightcity-c.js','cp2020-nightcity-history.js',
  'cp2020-nightcity-a-ref.js','cp2020-nightcity-b-ref.js','cp2020-nightcity-c-ref.js','cp2020-nightcity-gangs.js',
  'cp2020-nightcity-flash.js','cp2020-nightcity-network.js','cp2020-nightcity-transit.js',
  'cp2020-nightcity-terminal.js','cp2020-nightcity-terminal-views.js',
  'cp2020-nightcity-referee.js','cp2020-nightcity-referee-views.js',
  'cp2020-eurotour.js','cp2020-eurotour-crew.js','cp2020-eurotour-guide.js','cp2020-eurotour-views.js',
  'cp2020-eurotour-early.js','cp2020-eurotour-middle.js','cp2020-eurotour-late.js',
  'cp2020-eurotour-referee.js','cp2020-eurotour-referee-views.js',
  'red.js','red-views.js','red-sheet.js','red.css','assets/red-mark.svg','assets/red-city.webp','assets/red-deck.svg','assets/red-garage.svg',
  'local-file.js','assets/pdf-lib.js','assets/red-sheet.pdf','red-pdf.js','red-pdf-font.js','red-pdf-values.js','red-pdf-gear.js','red-pdf-export.js',
  'red-black-markets.js','red-black-actions.js','red-black-gear.js','red-black-cyber.js','red-black-weapons.js','red-black-fleet.js',
  'red-legacy.js','red-custom.js','red-custom-views.js','red-custom.css','red-journal.js','red-journal-views.js','red-journal.css',
  'red-net-personal.js','red-net-personal-views.js',
  'red-skills.js','red-market.js','red-gear.js','red-gear-filters.js','red-gear-views.js',
  'red-edgerunner.js','red-edgerunner-views.js','red-edgerunner-guide.js','red-edgerunner-life.js',
  'red-edgerunner-rules.js','red-scripts.js','red-script-views.js',
  'red-pdf-pages.js','red-edgerunner-weapons.js','red-edgerunner-cyber.js','red-edgerunner-chrome-views.js',
  'red-shop.css','red-descriptions.js','red-cyber-map.js','assets/red-body.svg','assets/red-loadout.svg',
  'red-guide.js','red-guide.css','assets/red-guide.svg','red-trackers.css',
  'red-guide-roles.js','red-guide-rules.js','red-guide-skills.js','red-guide-market.js','red-guide-catalogs.js',
  'red-lore.js','red-lore-equipment.js','red-lore-interface.js','red-lore-edge.js',
  'red-check.js','red-reputation.js','red-reputation-views.js','red-reputation.css',
  'red-workshop.js','red-workshop-views.js','red-workshop.css',
  'red-acpa.js','red-acpa-data.js','red-acpa-views.js','red-acpa.css','red-solo-weapons.js','red-solo-street.js',
  'red-missions.js','red-mission-views.js','red-missions.css',
  'red-templates.js','red-template-skills.js','red-template-gear.js','red-template-views.js','red-templates.css',
  'red-dlc-gear.js','red-dlc-extra.js','red-dlc-cyber.js','red-dlc-weapons.js','red-accessories.js','red-martial-dlc.js',
  'red-fbc.js','red-fbc-data.js','red-fbc-market.js','red-fbc-views.js','red-fbc.css','red-hornet.js','red-net-market.js',
  'red-exotics.js','red-mounts.js','red-mount-views.js',
  'red-toggle.js','red-agents.js','red-agent-views.js','red-agents.css',
  'red-pets.js','red-pet-views.js','red-pets.css',
  'red-tarot.js','red-tarot-views.js','red-tarot.css',
  'red-street.js','red-street-views.js','red-street.css',
  'red-advancement.js','red-advancement-views.js','red-advancement.css',
  'red-housing.js','red-housing-views.js','red-housing.css',
  'red-gun.js','red-gun-views.js','red-gun.css',
  'red-hq.js','red-hq-views.js','red-hq.css',
  'red-chase.js','red-chase-views.js','red-chase.css',
  'red-upkeep.js','red-upkeep-views.js','red-upkeep.css',
  'red-elf.js','red-elf-views.js','red-elf.css',
  'red-therapy.js','red-therapy-views.js','red-therapy.css',
  'red-martial.js','red-martial-views.js','red-martial.css',
  'red-abilities.js','red-ability-views.js','red-role-tables.js','red-team.js','red-team-views.js',
  'red-lifepath.js','red-lifepath-views.js',
  'red-ammo.js','red-ammo-views.js','red-net.js','red-net-data.js','red-net-views.js','red-net.css',
  'red-fleet.js','red-fleet-views.js','red-fleet.css','red-garage-data.js','red-garage.js','red-garage-views.js','red-trauma.js','red-trauma-views.js','red-trauma.css',
  'rules.js','species.js','lss.js','lss-common.js','lss-cards.js','portrait.js',
  'dnd-14.js','dnd-14-views.js','dnd-14.css','dnd-14-book.js','dnd-14-lss.js',
  'dnd-14-classes.js','dnd-14-career.js','dnd-14-origins.js','dnd-14-backgrounds.js','dnd-14-feats.js','dnd-14-setting-feats.js','dnd-14-gear.js','dnd-14-dmg.js','dnd-14-setting-items.js','dnd-14-mm.js','dnd-14-setting-monsters.js','dnd-14-adventure-monsters.js',
  'dnd-14-xge-classes.js','dnd-14-xge-spells.js','dnd-14-setting-classes.js',
  'dnd-14-tce-classes.js','dnd-14-tce-spells.js','dnd-14-tce-infusions.js','dnd-14-tce-options.js',
  'dnd-14-mpmm.js',
  'dnd-14-setting-races.js',
  'dnd-14-lineages.js','dnd-14-dragonmarks.js','dnd-14-faerun.js','dnd-14-dragonborn.js',
  'dnd-14-magic.js','dnd-14-spells.js','dnd-14-spell-data.js','dnd-14-setting-spells.js',
  'dnd-14-actions.js','dnd-14-recovery.js','dnd-14-rage.js','dnd-14-strike.js',
  'dnd-14-effects.js','dnd-14-healing.js',
  'dnd-14-feat-actions.js','dnd-14-feat-contests.js','dnd-14-feat-defense.js','dnd-14-feat-situations.js',
  'dnd-14-ward.js','dnd-14-maneuvers.js','dnd-14-metamagic.js',
  'dnd-14-shape.js','dnd-14-shape-data.js','dnd-14-shape-views.js',
  'dnd-14-talents.js','dnd-14-martial.js','dnd-14-divine.js','dnd-14-class-effects.js',
  'dnd-14-support.js','dnd-14-weapon-rolls.js','dnd-14-luck.js',
  'dnd-14-stone.js','dnd-14-stone-views.js','dnd-14-theft.js',
  'dnd-14-alchemy.js','dnd-14-alchemy-views.js','dnd-14-draconic.js','dnd-14-draconic-views.js','dnd-14-range.js',
  'dnd-14-wild.js','dnd-14-wild-views.js','dnd-14-undead.js','dnd-14-undead-views.js','dnd-14-companion.js',
  'dnd-14-servants.js','dnd-14-servant-views.js','dnd-14-beast.js','dnd-14-companion-saves.js','dnd-14-feat-movement.js',
  'dnd-14-servant-actions.js','dnd-14-prey.js','dnd-14-prey-views.js','dnd-14-web.js',
  'dnd-14-tradition.js','dnd-14-conjuration.js','dnd-14-conjuration-views.js',
  'dnd-14-summon-data.js','dnd-14-summon-actions.js',
  'dnd-14-beast-effects.js','dnd-14-summon-check.js','dnd-14-summon-hits.js',
  'dnd-14-summon-area.js','dnd-14-summon-fey.js','dnd-14-summon-powers.js',
  'dnd-14-summon-targets.js','dnd-14-summon-target-views.js','dnd-14-summon-swallow.js',
  'dnd-14-utility.js','dnd-14-word.js','dnd-14-control.js','dnd-14-control-views.js',
  'dnd-14-revival.js','dnd-14-investigation.js',
  'dnd-14-enchantment.js','dnd-14-enchantment-views.js','dnd-14-illusion.js','dnd-14-illusion-views.js',
  'assets/dnd14-dragon.webp','assets/dnd14-mark.svg','assets/dnd14-schools.svg',
  'assets/dnd14-male.webp','assets/dnd14-female.webp','assets/dnd14-classes.webp','assets/dnd14-reference.webp',
  'assets/dnd14-tce.webp',
  'assets/dnd14-mpmm-male.webp','assets/dnd14-mpmm-female.webp','assets/dnd14-genasi.webp','assets/dnd14-dmg.webp','assets/dnd14-mm.webp','assets/dnd14-backgrounds.webp','assets/dnd14-feats.webp',
  'assets/dnd14-settings-male.webp','assets/dnd14-settings-female.webp',
  'assets/dnd14-lineages.webp',
  'dnd-facts.js','dnd-atlas.js','dnd-glossary.js','dnd-options.js','dnd-reference.js','assets/portraits-expansion.webp',
  'dnd-career.js','dnd-effects.js','dnd-session.js','dnd-summons.js','dnd-azeroth.js','dnd-table.js','dnd-skills.js',
  'pf2.js','pf2-data.js','pf2-options.js','pf2-training.js','pf2-views.js','pf2.css','assets/leshy.webp',
  'pf2-folk.js','pf2-feats.js','pf2-licenses.js','pf2-skill-actions.js',
  'pf2-spells.js','pf2-magic.js','pf2-magic-views.js','pf2-sheet.js',
  'pf2-magic-data.js','pf2-magic-guide.js','pf2-archetype-magic.js',
  'pf2-play.js','pf2-tables.js','pf2-aliases.js','pf2-advance.js','pf2-combat.js','pf2-wear.js','pf2-spellcasting.js','pf2-faith.js','pf2-innate.js','pf2-lineage.js','pf2-dragons.js','pf2-focus.js',
  'pf2-tactics.js','pf2-companions.js','pf2-companion-data.js','pf2-companion-views.js',
  'pf2-bonds.js','pf2-effects.js','pf2-disciplines.js','pf2-discipline-data.js','pf2-discipline-views.js','pf2-runes.js',
  'pf2-base.js','pf2-atlas.js','pf2-chapters.js','pf2-dictionary.js','pf2-membership.js','pf2-origins.js','pf2-magic-conditions.js','pf2-gates.js','pf2-qualifications.js',
  'assets/pf2-folk-1.webp','assets/pf2-folk-2.webp','assets/pf2-folk-3.webp','assets/pf2-folk-4.webp',
  'assets/pf2-folk-5.webp','assets/pf2-classes.webp',
  'pf2-book.js','pf2-reference.js','assets/pf2-reference.webp',
  'assets/mark.svg','assets/support.svg','assets/icons.svg',
  'assets/dnd-system.webp','assets/pf2-system.webp',
  'assets/portraits.webp','assets/portraits-alt.webp','assets/classes.webp','assets/valley.webp','assets/reference.webp',
  'assets/lora-latin.woff2','assets/lora-cyrillic.woff2',
  'assets/manrope-latin.woff2','assets/manrope-cyrillic.woff2'
]
const urls=new Set(files.map(path=>new URL(path,root).href))
self.addEventListener('install',event=>{
  const requests=[...urls].map(url=>new Request(url,{cache:'reload'}))
  event.waitUntil((async()=>{
    const cache=await caches.open(version)
    await cache.addAll(requests)
    // Let the next navigation use the complete update even with other tabs open.
    await self.skipWaiting()
  })())
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys()){
      if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  url.search=url.hash=''
  if(url.href===root.href+'index.html')url.href=root.href
  if(!urls.has(url.href))return
  event.respondWith(caches.open(version).then(async cache=>
    (await cache.match(url.href))||fetch(request)))
})
