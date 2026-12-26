import {grips14} from './dnd-14-prey.js'

// SRD 5.1, Appendix MM, beasts. Entries follow the attack order in
// dnd-14-shape-data.js. Save DCs are fixed by the beast's stat block.
const poison=(dice,dc,half=true,paralysis=false)=>({poison:true,dice,dc,half,paralysis})
const prone=dc=>({dc})
const charge=(dc,dice,follow)=>({dc,dice,follow,run:true})
const pounce=dc=>charge(dc,null,'Укус')
const trample=dc=>charge(dc,null,'Топот')
export const beastEffects14={
  goat:[charge(10,'1к4')],scorpion:[poison('1к8',9)],
  spider:[poison('1к4',9,false)],'flying-snake':[poison('3к4')],
  mastiff:[prone(11)],'poisonous-snake':[poison('2к4',10)],
  boar:[charge(11,'1к6')],elk:[charge(13,'2к6')],
  'giant-centipede':[poison('3к6',11,false,true)],
  'giant-poisonous-snake':[poison('3к6',11)],'giant-wolf-spider':[poison('2к6',11,true,true)],
  panther:[null,pounce(12)],wolf:[prone(11)],
  'giant-goat':[charge(13,'2к4')],'giant-sea-horse':[charge(11,'2к6')],
  'giant-wasp':[poison('3к6',11,true,true)],warhorse:[charge(14,null,'Копыта')],
  'dire-wolf':[prone(13)],
  'giant-spider':[poison('2к8',11,true,true),{escape:12,web:true}],
  'giant-toad':[poison('1к10')],
  lion:[null,pounce(13)],tiger:[null,pounce(13)],'giant-boar':[charge(13,'2к6')],
  'giant-elk':[charge(14,'2к6')],
  rhinoceros:[charge(15,'2к8')],'saber-toothed-tiger':[null,pounce(14)],
  'giant-scorpion':[null,poison('4к10',12)],
  elephant:[trample(12)],'giant-crocodile':[null,prone(16)],
  triceratops:[trample(13)],mammoth:[trample(18)]
}
for(const [id,e] of Object.entries(grips14)){
  const rows=beastEffects14[id]??=[]
  rows[e.index]={...rows[e.index],...e}
}
