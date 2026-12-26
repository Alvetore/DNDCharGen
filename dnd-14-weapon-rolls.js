import {damageRoll} from './dnd-dice.js'

const savage='Дикий атакующий'
const fighting='Сражение большим оружием'
const sum=faces=>faces.reduce((total,n)=>total+n,0)
const valid=(faces,sides)=>faces.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=sides)
const control=(key,label)=>'<button type="button" class="small" data-weapon="'+key+'">'+label+'</button>'

// showRoll supplies the faces of the weapon itself. Critical-only bonuses,
// marks and other riders are already included in rawResult. Earlier rolls
// (e.g. Divine Smite) are stored separately in prior. Never roll either again.
export function weaponFollow14(d,a,critical,prior=0,{modal,askDice,h,render:refresh}){
  if(!d.classic||!a||a.blocked||a.spell||a.thrown||a.ranged||a.item?.ranged||!(a.item?.weapon||a.natural))return
  const second=d.feats.some(f=>f.id==='savage-attacker')&&!h?.spent.savageAttacker
  const style=d.styles.includes(fighting)&&(a.item?.twoHanded||a.item?.versatile&&a.twoHanded)
  if(!second&&!style)return
  const parts=damageRoll(a.damage)
  if(!parts)return
  const {sides}=parts,count=parts.count*(critical?2:1)
  return (faces,result,rawResult=result)=>{
    if(faces.length!==count||!valid(faces,sides)||!Number.isSafeInteger(rawResult))return
    // Use the amount before the zero-damage floor. An initially negative
    // modifier (or Reduce) must still count after replacing the weapon dice.
    const fixed=rawResult-sum(faces)
    const amount=roll=>sum(roll)+fixed
    const total=roll=>Math.max(0,prior+amount(roll))
    const rolls=[faces.slice()]
    const used=new Set()
    let active=rolls[0],chosen=false,version=0
    const resultBox=modal.querySelector('.diceResult')
    const output=resultBox.querySelector('b'),values=resultBox.querySelector('.rolledFaces14')
    resultBox.insertAdjacentHTML('afterend','<section class="stack" data-weapon-roll></section>')
    const panel=modal.querySelector('[data-weapon-roll]')
    const reroll=modal.querySelector('[data-action=reroll]')
    reroll.querySelector('span').textContent='Бросить всё заново'
    reroll.setAttribute('aria-label','Бросить всё заново')

    function render(){
      version++
      const current=rolls.at(-1)
      const eligible=style&&!chosen?current.flatMap((n,i)=>n<=2&&!used.has(i)?[i]:[]):[]
      const body=[]
      const subtotal=amount(active)
      output.textContent=String(Math.max(0,subtotal))
      values.textContent=active.join(' + ')
      if(prior){
        const expression=prior+(subtotal<0?' − ':' + ')+Math.abs(subtotal)
        const beforeFloor=prior+subtotal<0?' = −'+Math.abs(prior+subtotal)+' → ':' = '
        body.push('<p class="rollBadge" role="status">Всего за попадание · '+expression+beforeFloor+'<b>'+total(active)+'</b></p>')
      }
      if(eligible.length){
        const checks=eligible.map(i=>'<label class="attune row"><input type="checkbox" value="'+i+'" checked>Кость '+(i+1)+' · '+current[i]+'</label>')
        body.push('<div class="stack"><b>'+fighting+(rolls.length===2?' · второй бросок':'')+'</b><small>У каждой отмеченной кости новый результат обязателен, даже если снова выпало 1 или 2.</small>'+
          '<div class="row wrapRow">'+checks.join('')+'</div>'+control('style','Перебросить отмеченные')+'</div>')
      }
      if(second&&!chosen&&(rolls.length===2||!h?.spent.savageAttacker)){
        body.push('<div class="stack"><b>'+savage+'</b><small>Раз за ход · меняются только '+count+'к'+sides+' оружия. Добавки сохраняются.</small>')
        if(rolls.length===1)body.push(control('savage','Перебросить кости оружия'))
        else{
          body.push('<p>Выберите итог попадания</p><div class="row wrapRow">'+rolls.map((r,i)=>
            control(String(i),(i?'Второй':'Первый')+' · '+r.join(' + ')+' → <b>'+total(r)+'</b>')).join('')+'</div>')
        }
        body.push('</div>')
      }
      if(chosen)body.push('<small role="status">'+savage+' · выбран '+(active===rolls[0]?'первый':'второй')+' бросок. Итог попадания · '+total(active)+'.</small>')
      panel.innerHTML=body.join('')
      panel.hidden=!body.length
      panel.onchange=()=>{
        const apply=panel.querySelector('[data-weapon=style]')
        if(apply)apply.disabled=!panel.querySelector('input:checked')
      }
      panel.onclick=event=>{
        const button=event.target.closest('button[data-weapon]')
        if(!button||!panel.contains(button)||chosen||button.disabled)return
        const key=button.dataset.weapon
        if(rolls.length===2&&(key==='0'||key==='1')){
          chosen=true
          active=rolls[Number(key)]
          return render()
        }
        const all=key==='savage'&&second&&rolls.length===1&&!h?.spent.savageAttacker
        if(!all&&key!=='style')return
        const selected=all?[]:Array.from(panel.querySelectorAll('input:checked'),el=>Number(el.value))
        const indices=eligible.filter(i=>selected.includes(i))
        const size=all?count:indices.length
        if(!size)return
        const request=++version
        askDice(all?savage:fighting,[{count:size,sides}],next=>{
          if(request!==version||!panel.isConnected||!modal.open||!panel.contains(button))return
          version++
          const replacement=Array.from({length:size},()=>next(sides))
          if(!valid(replacement,sides))return
          if(all){
            if(h){
              if(h.spent.savageAttacker)return
              h.spent.savageAttacker=1
              refresh()
            }
            rolls.push(replacement)
            // The alternative is a fresh set of weapon dice. A new 1 or 2
            // can be rerolled once before choosing either complete result.
            used.clear()
          }else indices.forEach((i,j)=>{
            current[i]=replacement[j]
            used.add(i)
          })
          render()
        })
      }
    }
    render()
  }
}
