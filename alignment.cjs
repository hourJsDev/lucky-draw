const {chromium}=require('@playwright/test'), assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
for(const [key,index,number] of [[1,0,1],[2,48,7],[3,41,6],[4,52,2]]){
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 // Exercise the Canvas fallback, including its projected chair-number alignment.
 await p.addInitScript(()=>{
 const getContext=HTMLCanvasElement.prototype.getContext
 HTMLCanvasElement.prototype.getContext=function(type,...options){
 if(this.id==='auditorium'&&type==='webgl2')return null
 return getContext.call(this,type,...options)
 }
 })
 await p.goto('file://'+process.cwd()+'/Lucky Seat.html')
 if(key===1)await p.screenshot({path:"/private/tmp/lobby.png"})
 await p.evaluate(index=>{
 const native=crypto.getRandomValues.bind(crypto)
 crypto.getRandomValues=buf=>{crypto.getRandomValues=native;buf[0]=index;return buf}
 const ctx=document.querySelector('#fx').getContext('2d')
 const original=ctx.fillText.bind(ctx),line=ctx.lineTo.bind(ctx),move=ctx.moveTo.bind(ctx)
 let points=[]
 ctx.moveTo=(x,y)=>{points=[[x,y]];move(x,y)}
 ctx.lineTo=(x,y)=>{
 points.push([x,y])
 if(points.length===4&&points[0][1]===-250&&points[1][1]===-250){
 const tip=ctx.getTransform().transformPoint({x:(points[2][0]+points[3][0])/2,y})
 window.beams.push({x:tip.x,y:tip.y,origin:(points[0][0]+points[1][0])/2})
 }
 line(x,y)
 }
 ctx.fillText=(v,x,y,...args)=>{
 if(ctx.fillStyle==='#ffe6a0'){
 const pos=ctx.getTransform().transformPoint({x,y})
 window.hit={v,origins:window.beams.map(b=>b.origin),delta:window.beams.map(b=>Math.hypot(b.x-pos.x,b.y-pos.y)),x:pos.x/ctx.canvas.width,y:pos.y/ctx.canvas.height}
 }
 original(v,x,y,...args)
 }
 let now=0,queue=[]
 performance.now=()=>now
 window.requestAnimationFrame=f=>queue.push(f)
 window.step=t=>{now=t;window.beams=[];window.hit=null;queue.splice(0).forEach(f=>f(now));return window.hit}
 },index)
 await p.keyboard.press('Control+'+key)
 let count=0,locked,previous
 for(const ms of [0,2000,3900,5000,6000,7800,9600,11700,13500,15500,15600,16500,17599,17600,17900,18200,18500,18800,19100,19400,19700,20000]){
 const hit=await p.evaluate(t=>step(t),ms)
 assert(hit)
 if(ms===15600)locked=hit
 if(ms>=15600){
 assert.deepEqual(hit.origins,locked.origins)
 if(previous)assert(Math.hypot(hit.x-previous.x,hit.y-previous.y)>1e-7,'Camera stalled')
 previous=hit
 }
 if(key===1&&[15600,16500,18200,19700].includes(ms))await p.screenshot({path:'/private/tmp/check'+ms+'.png'})
 assert.equal(hit.delta.length,2)
 assert(hit.delta.every(x=>x<.01))
 if(ms>=15600)assert.equal(hit.v,number)
 assert(hit.x>0&&hit.x<1&&hit.y>0&&hit.y<1)
 count++
 }
 for(const ms of [21100,25500,30000]){
 const hit=await p.evaluate(t=>step(t),ms)
 assert.equal(hit.v,number)
 assert(hit.delta.length===2&&hit.delta.every(x=>x<.01))
 assert(Math.abs(hit.x-.5)<.001)
 assert(Math.abs(hit.y-previous.y)<.001)
 count++
 if(key===1&&ms===25500)await p.screenshot({path:'/private/tmp/afterglow.png'})
 }
 const result=await p.locator('#status').textContent()
 assert.match(result,/Winner · (Left|Center|Right) · Row [1-7] · Seat [1-7]/)
 if(key===2)assert.match(result,/Center · Row 7 · Seat 7/)
 console.log('Ctrl+'+key,count,'frames aligned',result)
 await p.close()
}
}finally{await browser.close()}
})()
