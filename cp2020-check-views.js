// Обычная проверка 1к10 с отдельным броском на сбой или критический успех.
// Отмена любого запроса оставляет лист и результат проверки без изменений.
export function askCPCheck(askDice,label,done){
  const die=[{sides:10,count:1}]
  return askDice(label,die,(roll,manual)=>{
    const face=roll(10)
    if(face!==1&&face!==10)return done(face)
    if(!manual)return done(face,roll(10))
    askDice(face===1?'Сбой · бросок последствий':'Критический успех · дополнительная кость',die,next=>done(face,next(10)))
  })
}
