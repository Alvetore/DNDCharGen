import {classes14} from './dnd-14-classes.js'

const schools=classes14.find(c=>c.id==='wizard').sub

// Also available while restoring the sheet, before calculate14 builds d.jobs.
export function wizardLevel14(h,school){
  if(h?.system!=='dnd5e14'||(schools[h.subclasses.wizard]||schools[0]).id!==school)return 0
  const level=h.path.filter(id=>id==='wizard').length
  return level>=2?level:0
}

// Spell picks do not record a date. Count only sources the hero already
// had when taking the second wizard level, never a later multiclass dip.
export function knewMinorIllusion14(h,d,sources){
  if(!wizardLevel14(h,'illusion'))return false
  const second=h.path.indexOf('wizard',h.path.indexOf('wizard')+1)
  const prior=h.path.slice(0,second)
  return sources.some(src=>{
    if(src.id==='wizard'||!src.spells.some(r=>r.spell.id==='minor-illusion'))return false
    if(src.id==='race')return true
    if(src.id==='magic-initiate')return [0,...d.asi].some(n=>
      n<=second&&(n||d.origin.featSlots)&&h.advances[n]?.feat===src.id)
    const needed=['monk','fighter','rogue'].includes(src.id)||src.groups.some(g=>
      g.key==='warlock_bonus'&&g.selected.some(s=>s.id==='minor-illusion'))?3:1
    return prior.filter(id=>id===src.id).length>=needed
  })
}
