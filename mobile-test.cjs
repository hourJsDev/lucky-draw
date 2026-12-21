const {chromium,devices}=require('@playwright/test')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const device=devices['Pixel 7']
 const url=pathToFileURL(resolve('Lucky Seat.html')).href
 const page=await browser.newPage({...device,offline:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.clock.install()
 await page.goto(url)
 const game=page.locator('main')
 const webgl=page.locator('#auditorium')
 const controls=page.getByRole('group',{name:'Game controls'})

 async function verifyLayout(aspect){
   const rect=await game.boundingBox()
   const controlsRect=await controls.boundingBox()
   const viewport=page.viewportSize()
   assert(Math.abs(rect.width/rect.height-aspect)<.01)
   assert(rect.x>=-.1&&rect.x+rect.width<=viewport.width+.1)
   assert(controlsRect.y+controlsRect.height<=viewport.height+.1)
   for(const button of await controls.getByRole('button').all())assert((await button.boundingBox()).height>=44)
   assert(await webgl.evaluate(canvas=>!!canvas.getContext('webgl2')&&canvas.width<=1.1*canvas.clientWidth+1))
 }

 await verifyLayout(4/3)
 await controls.getByRole('button',{name:'Sound on'}).tap()
 await controls.getByRole('button',{name:'MC MODE'}).tap()
 const pad=page.getByRole('group',{name:'Movement joystick'})
 const panel=page.getByRole('group',{name:'Draw console'})
 await panel.waitFor()
 assert((await panel.getByRole('button',{name:'Left',exact:true}).boundingBox()).height>=44)

 const client=await page.context().newCDPSession(page)
 const dispatch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
 const {x,y,width,height}=await pad.boundingBox()
 const walking={id:1,x:x+width/2+width*.3,y:y+height/2}
 const scene=await game.boundingBox()
 const looking={id:2,x:scene.x+scene.width*.21,y:scene.y+scene.height*.45}
 const initial=await webgl.screenshot()
 await dispatch('touchStart',[{...walking,x:x+width/2}])
 await dispatch('touchMove',[walking])
 assert.notEqual(await page.locator('#mc-stick').evaluate(stick=>stick.style.transform),'')
 await page.clock.runFor(270)
 await dispatch('touchStart',[walking,looking])
 await dispatch('touchMove',[walking,{...looking,x:looking.x+9,y:looking.y-17}])
 await page.clock.runFor(65)
 await dispatch('touchEnd',[])
 await page.clock.runFor(160)
 assert.equal(await page.locator('#mc-stick').evaluate(stick=>stick.style.transform),'')
 const afterWalking=await webgl.screenshot()
 assert(!initial.equals(afterWalking))

 await page.getByRole('button',{name:'Jump',exact:true}).tap()
 await page.clock.runFor(240)
 assert(!afterWalking.equals(await webgl.screenshot()))
 await page.clock.runFor(700)
 assert(afterWalking.equals(await webgl.screenshot()))
 await panel.getByRole('button',{name:'Left',exact:true}).tap()
 await page.clock.fastForward(20500)
 assert.match(await page.locator('#status').textContent(),/^Winner · Left/)
 await controls.getByRole('button',{name:'Continue'}).tap()
 await pad.waitFor()

 await page.setViewportSize({width:device.viewport.height,height:device.viewport.width})
 await verifyLayout(19/8)
 assert(await pad.isVisible())
 assert.deepEqual(errors,[])
 await page.close()

 const fallback=await browser.newPage({...device,offline:true,reducedMotion:'reduce'})
 fallback.on('pageerror',error=>errors.push(error.message))
 await fallback.addInitScript(()=>{
   const getContext=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...options){
     if(type==='webgl2')return null
     return getContext.call(this,type,...options)
   }
   CanvasRenderingContext2D.prototype.roundRect=undefined
 })
 await fallback.clock.install()
 await fallback.goto(url)
 assert(await fallback.locator('#backdrop').isVisible())
 assert(await fallback.getByRole('button',{name:'MC MODE'}).isDisabled())
 await fallback.getByRole('button',{name:'All seats'}).tap()
 await fallback.clock.fastForward(20500)
 assert.match(await fallback.locator('#status').textContent(),/^Winner/)
 assert.deepEqual(errors,[])
 console.log('Mobile portrait, landscape, simultaneous touch movement and looking, jumping, stage draws and Canvas fallback passed.')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
