const {chromium}=require('@playwright/test')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 try{
 await page.clock.install()
 await page.goto(pathToFileURL(resolve('Lucky Seat.html')).href)
 const canvas=page.locator('#auditorium')
 assert(await canvas.evaluate(node=>!!node.getContext('webgl2')))
 const verifyFrame=async()=>{
 const rect=await page.locator('main').boundingBox()
 const viewport=page.viewportSize()
 assert(Math.abs(rect.width/rect.height-19/8)<.001)
 assert(Math.abs(rect.x-(viewport.width-rect.width)/2)<.1)
 const controls=await page.getByRole('group',{name:'Game controls'}).boundingBox()
 assert(Math.abs(controls.y-(rect.y+rect.height))<.1)
 assert(Math.abs(rect.y-(viewport.height-rect.height-controls.height)/2)<.1)
 assert(controls.y+controls.height<=viewport.height+.1)
 assert(rect.width<=viewport.width&&rect.height<=viewport.height)
 const canvasBox=await canvas.boundingBox()
 assert.deepEqual(canvasBox,rect)
 }
 for(const viewport of [{width:1920,height:1080},{width:1800,height:600},{width:1280,height:720}]){
 await page.setViewportSize(viewport)
 await verifyFrame()
 }
 await page.locator('#fullscreen-control').click()
 await page.waitForFunction(()=>document.fullscreenElement===document.documentElement,{},{timeout:3500})
 await verifyFrame()
 await page.evaluate(()=>document.exitFullscreen())
 await page.screenshot({path:'/private/tmp/auditorium-idle.png'})
 // Aisle lighting follows the lobby camera, and the lobby shows no numeric row labels.
 await page.evaluate(()=>{
 const ctx=document.querySelector('#snow').getContext('2d')
 const line=ctx.lineTo.bind(ctx),stroke=ctx.stroke.bind(ctx),text=ctx.fillText.bind(ctx)
 let point
 window.lobbyNumbers=[]
 ctx.lineTo=(x,y)=>{point=[x,y];line(x,y)}
 ctx.stroke=(...args)=>{if(Math.abs(ctx.lineWidth-1.8)<.001&&point)window.aislePoint=point;stroke(...args)}
 ctx.fillText=(value,...args)=>{if(/^\d+$/.test(value))window.lobbyNumbers.push(value);text(value,...args)}
 })
 await page.clock.fastForward(850)
 const first=await page.evaluate(()=>window.aislePoint)
 await page.clock.fastForward(2500)
 const later=await page.evaluate(()=>window.aislePoint)
 assert(Math.hypot(first[0]-later[0],first[1]-later[1])>2)
 assert.deepEqual(await page.evaluate(()=>window.lobbyNumbers),[])
 for(let key=1;key<=4;key++){
 if(key===2)await page.locator('[data-draw="1"]').click()
 else await page.keyboard.press('Control+'+key)
 await page.keyboard.press('Control+5')
 assert(await page.locator('main.drawing').count())
 await page.clock.fastForward(7800)
 if(key===2){
 await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('main'),'::after').opacity)>.98)
 await page.screenshot({path:'/private/tmp/auditorium-orbit.png'})
 }
 await page.clock.fastForward(12800)
 assert(await page.getByRole('button',{name:'Continue',exact:true}).isEnabled())
 assert.equal(await page.getByText('Ctrl+5 to return to the lobby',{exact:true}).count(),0)
 const result=await page.locator('#status').textContent()
 if(key<4)assert(result.includes(['','Left','Center','Right'][key]))
 else assert.match(result,/Winner/)
 await page.clock.fastForward(650)
 if(key===3){
 await page.screenshot({path:'/private/tmp/gift-approach.png'})
 await page.clock.fastForward(1400)
 await page.screenshot({path:'/private/tmp/gift-handoff.png'})
 await page.clock.fastForward(990)
 await page.screenshot({path:'/private/tmp/gift-hug.png'})
 await page.clock.fastForward(1500)
 await page.screenshot({path:'/private/tmp/auditorium-winner.png'})
 }
 const timeOrigin=await page.evaluate(()=>performance.timeOrigin)
 if(key===2)await page.locator('#lobby-control').click()
 else await page.keyboard.press('Control+5')
 assert(await page.locator('main.returning').count())
 await page.clock.fastForward(650)
 assert(await page.locator('main.returning').count())
 await page.keyboard.press('Control+1')
 assert(await page.locator('main.returning').count())
 await page.clock.fastForward(1300)
 assert.equal(await page.locator('main.reveal,main.returning,main.drawing').count(),0)
 assert.equal(await page.evaluate(()=>performance.timeOrigin),timeOrigin)
 }
 assert.match(await page.locator('#status').textContent(),/131 seats remaining/)
 await page.reload()
 assert.match(await page.locator('#status').textContent(),/131 seats remaining/)
 assert.equal(await page.getByRole('group',{name:'Game controls'}).getByRole('button').count(),10)
 assert.equal(await page.locator('main button').count(),0)
 await page.locator('#sound-control').click()
 assert.equal(await page.locator('#sound-control').getAttribute('aria-pressed'),'false')
 await page.keyboard.press('Control+6')
 assert.equal(await page.locator('#sound-control').getAttribute('aria-pressed'),'true')
 await page.locator('#history-control').click()
 assert.equal(await page.locator('dialog li').count(),4)
 await page.locator('#reset-control').click()
 assert(await page.locator('#history-message').isVisible())
 await page.keyboard.press('Escape')
 assert(await page.locator('#history-dialog').isVisible())
 assert.equal(await page.locator('dialog li').count(),4)
 await page.keyboard.press('Control+9')
 await page.keyboard.press('Enter')
 assert.match(await page.locator('#status').textContent(),/135 seats remaining/)
 assert.deepEqual(errors,[])
 console.log('WebGL rendered all four draws offline and preserved winner history.')
 }finally{await browser.close()}
})()
