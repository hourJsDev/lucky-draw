const {chromium}=require('@playwright/test'),assert=require('node:assert');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('file://'+process.cwd()+'/Lucky Seat.html')
 await p.screenshot({path:'/private/tmp/ready.png'})
 for(let i=1;i<=4;i++){
 const started=Date.now();await p.keyboard.press('Control+'+i)
 if(i===1){await p.waitForTimeout(5650);await p.screenshot({path:"/private/tmp/fly.png"})}
 await p.locator('main.reveal').waitFor({timeout:26000})
 console.log('Elapsed',Date.now()-started);assert(Date.now()-started>=19900);let result=await p.locator('#status').textContent()
 console.log(result)
 if(i<4)assert(result.includes(['','Left','Center','Right'][i]))
 if(i===1){await p.waitForTimeout(700);await p.screenshot({path:'/private/tmp/reveal.png'});await p.emulateMedia({reducedMotion:"reduce"})}
 await p.keyboard.press('Control+5')
 await p.locator('main.reveal').waitFor({state:'detached'})
 }
 await p.reload()
 assert.match(await p.locator('#status').textContent(),/131/)
 await p.keyboard.press('Control+8')
 assert.equal(await p.locator('li').count(),4)
 await p.keyboard.press('Control+9');await p.keyboard.press('Enter')
 assert.match(await p.locator('#status').textContent(),/135/)
 assert.deepEqual(errors,[])
 console.log('Offline draws, history and reset passed')
 }finally{await browser.close()}
})()
