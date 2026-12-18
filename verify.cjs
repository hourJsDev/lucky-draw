const {chromium}=require('@playwright/test'),assert=require('node:assert');
(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
p.on('pageerror',e=>console.log('ERROR',e.message))
await p.addInitScript(()=>{
 const getContext=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...options){
 if(this.id==='auditorium'&&type==='webgl2')return null
 return getContext.call(this,type,...options)
 }
 const orig=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dst,...args){
 if(dst instanceof AudioDestinationNode){
 window.meter=this.context.createAnalyser()
 orig.call(this,meter)
 }
 return orig.call(this,dst,...args)
 }
})
await p.goto('file://'+process.cwd()+'/Lucky Seat.html')
await p.evaluate(()=>{
 const original=CanvasRenderingContext2D.prototype.fillText
 window.timers=[]
 window.zoomFrames=[]
 CanvasRenderingContext2D.prototype.fillText=function(label,...args){
 if(this.fillStyle==='#ffe6a0'&&window.started)window.zoomFrames.push(performance.now()-started)
 if(/\d+s\b/.test(label))window.timers.push(label)
 return original.call(this,label,...args)
 }
 document.addEventListener('keydown',()=>window.started=performance.now(),{once:true})
 new MutationObserver(()=>{if(document.querySelector('main').classList.contains('reveal'))window.elapsed=performance.now()-window.started}).observe(document.querySelector('main'),{attributeFilter:['class']})
})
const start=Date.now()
await p.keyboard.press('Control+4')
for(let i of [4,9,14,17,19]){
 await p.waitForTimeout(Math.max(1,start+i*1000-Date.now()))

 const level=await p.evaluate(()=>{const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return Math.max(...a)})
 console.log(i,level)
 if(i===4||i===9)await p.keyboard.press('Control+6')
}
await p.locator('main.reveal').waitFor({timeout:5000})
const frames=await p.evaluate(()=>window.zoomFrames.filter(t=>t>=15600))
const gaps=frames.slice(1).map((v,i)=>v-frames[i])
console.log('Zoom frames',frames.length,'max interval',Math.max(...gaps))
assert(frames.length>12&&Math.max(...gaps)<500)
const elapsed=await p.evaluate(()=>window.elapsed)
assert.deepEqual(await p.evaluate(()=>window.timers),[])
assert(elapsed>=19990&&elapsed<21000)
console.log(elapsed,"ms, no timer text", await p.locator('#status').textContent())
await p.keyboard.press('Control+5');await p.locator('main.reveal').waitFor({state:'detached'});assert.match(await p.locator('#status').textContent(),/134/)
}finally{await b.close()}
})()
