export const sections=['Left','Center','Right']
export const maxRows=12
export const maxChairs=9

// From the stage, front to back. The stacked spare chairs are excluded.
export const photoLayout=[[6,6,6,6,6,7,7],[7,7,7,7,7,7,7],[6,6,6,6,6,6,6]]
export const layoutSignature=rows=>JSON.stringify(rows)
const photoSignature=layoutSignature(photoLayout)
const layoutKey='starseat.seat-layout.v1'
const historyKey='starseat.photo-layout.v1'

function validLayout(rows){
 return Array.isArray(rows)&&rows.length===sections.length&&rows.every(group=>
   Array.isArray(group)&&group.length>=1&&group.length<=maxRows&&
   group.every(n=>Number.isInteger(n)&&n>=1&&n<=maxChairs))
}

export function loadLayout(){
 try{
   const saved=JSON.parse(localStorage.getItem(layoutKey))
   if(validLayout(saved))return saved
 }catch{}
 return photoLayout
}

export function saveLayout(rows){
 if(!validLayout(rows))throw new RangeError('Invalid seat layout')
 localStorage.setItem(layoutKey,layoutSignature(rows))
}

function historyKeyFor(rows){
 const signature=layoutSignature(rows)
 return signature===photoSignature?historyKey:'starseat.custom-winners.v1.'+signature
}

export function loadWinners(rows,seatCount){
 try{
   const winners=JSON.parse(localStorage.getItem(historyKeyFor(rows)))
   if(Array.isArray(winners))return [...new Set(winners.filter(id=>Number.isInteger(id)&&id>=0&&id<seatCount))]
 }catch{}
 return []
}

export function saveWinners(rows,winners){
 try{localStorage.setItem(historyKeyFor(rows),JSON.stringify(winners))}catch{}
}
