import {maxChairs,maxRows,photoLayout,sections,saveLayout} from './seat-layout.js'

export function setupSeatLayoutEditor({getLayout,applyLayout,isIdle,onChange}){
 const button=document.querySelector('#seat-layout-control')
 const dialog=document.querySelector('#seat-layout')
 const form=dialog.querySelector('form')
 const total=dialog.querySelector('output')
 const error=dialog.querySelector('[role="alert"]')

 function numberField(parent,name,min,max){
   const label=document.createElement('label')
   const input=document.createElement('input')
   Object.assign(input,{type:'number',inputMode:'numeric',min,max,required:true})
   label.append(name,input)
   parent.append(label)
   return input
 }

 const groups=sections.map(name=>{
   const section=document.createElement('fieldset')
   const legend=document.createElement('legend')
   legend.textContent=name
   section.append(legend)
   const dimensions=document.createElement('div')
   dimensions.className='seat-layout-dimensions'
   const count=numberField(dimensions,'Rows',1,maxRows)
   const widthLabel=document.createElement('label')
   const width=document.createElement('select')
   const mixed=new Option('Mixed','')
   mixed.disabled=true
   width.add(mixed)
   for(let n=1;n<=maxChairs;n++)width.add(new Option(n,n))
   widthLabel.append('Chairs per row',width)
   dimensions.append(widthLabel)
   section.append(dimensions)
   const chairs=document.createElement('div')
   chairs.className='seat-layout-rows'
   const inputs=Array.from({length:maxRows},(_,i)=>numberField(chairs,`Row ${i+1} chairs`,1,maxChairs))
   section.append(chairs)
   dialog.querySelector('.seat-layout-sections').append(section)
   width.addEventListener('change',()=>{
     inputs.forEach(input=>{input.value=width.value})
     sync()
   })
   return {count,width,inputs}
 })

 function read(){
   return groups.map(({inputs})=>inputs.filter(input=>!input.disabled).map(input=>input.valueAsNumber))
 }

 function sync(){
   let valid=true
   for(const {count,width,inputs} of groups){
     if(!count.validity.valid)valid=false
     else for(const [i,input] of inputs.entries()){
       input.disabled=input.parentElement.hidden=i>=count.valueAsNumber
     }
     const visible=inputs.filter(input=>!input.disabled)
     if(visible.some(input=>!input.validity.valid))valid=false
     const firstValue=visible[0].value
     width.value=visible.every(input=>input.value===firstValue)?firstValue:''
   }
   const size=read().flat().reduce((sum,n)=>sum+n,0)
   total.textContent=valid&&Number.isInteger(size)?`${size} ${size===1?'chair':'chairs'} total`:''
   error.hidden=true
 }

 function fill(rows){
   groups.forEach(({count,inputs},i)=>{
     count.value=rows[i].length
     inputs.forEach((input,j)=>{input.value=rows[i][j]??rows[i].at(-1)})
   })
   sync()
 }

 button.addEventListener('click',()=>{
   if(!isIdle())return
   fill(getLayout())
   dialog.showModal()
   onChange()
 })
 form.addEventListener('input',event=>{
   if(event.target.matches('input'))sync()
 })
 form.addEventListener('submit',event=>{
   event.preventDefault()
   const rows=read()
   try{saveLayout(rows)}catch{
     error.textContent='This browser could not save the seat layout. Check that local storage is available and try again.'
     error.hidden=false
     return
   }
   applyLayout(rows)
   dialog.close()
 })
 dialog.querySelector('[data-photo-layout]').addEventListener('click',()=>fill(photoLayout))
 dialog.querySelector('[data-cancel-layout]').addEventListener('click',()=>dialog.close())
 dialog.addEventListener('close',onChange)
}
