const {chromium,devices}=require('@playwright/test')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')

;(async()=>{
 const {createMobileResolution}=await import('./mobile-resolution.mjs')
 const resolution=createMobileResolution()
 const ratio=()=>resolution.ratio(400,400,3)
 let time=0
 const sample=(count,interval,work,canRaise)=>{
   for(let i=0;i<count;i++)resolution.sample(time+=interval,work,canRaise)
 }
 assert.equal(ratio(),1.1)
 sample(130,33,4,false)
 assert.equal(ratio(),1.1)
 sample(125,33,4,true)
 assert.equal(ratio(),1.75)
 assert(resolution.ratio(1200,1000,3)<1.1)
 sample(24,52,18,true)
 assert.equal(ratio(),1.1)

 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const device=devices['Pixel 7']
 const url=pathToFileURL(resolve('Lucky Seat.html')).href
 const page=await browser.newPage({...device,offline:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype
   const viewUniforms=new WeakSet()
   const location=gl.getUniformLocation
   const matrix=gl.uniformMatrix4fv
   const clear=gl.clear
   window.mcRenderedView=[]
   gl.clear=function(mask){
     if(mask&this.COLOR_BUFFER_BIT)window.mcRenderedView=[]
     return clear.call(this,mask)
   }
   gl.getUniformLocation=function(program,name){
     const uniform=location.call(this,program,name)
     if(uniform&&name==='modelViewMatrix')viewUniforms.add(uniform)
     return uniform
   }
   gl.uniformMatrix4fv=function(uniform,transpose,value,...rest){
     if(viewUniforms.has(uniform))window.mcRenderedView.push(Array.from(value).join(','))
     return matrix.call(this,uniform,transpose,value,...rest)
   }
 })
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
 async function verifyMcLayout(){
   assert(await controls.isHidden())
   const rect=await game.boundingBox()
   const viewport=page.viewportSize()
   const viewHeight=viewport.width<viewport.height?viewport.width:viewport.height
   assert(Math.abs(rect.width-viewport.width)<1&&Math.abs(rect.height-viewHeight)<1)
   const touchControls=await page.locator('#mc-touch-controls').boundingBox()
   assert(Math.abs(touchControls.x-rect.x-rect.width*.1)<1)
   assert(Math.abs(rect.x+rect.width-touchControls.x-touchControls.width-rect.width*.1)<1)
   assert(Math.abs(rect.y+rect.height-touchControls.y-touchControls.height-rect.height*.1)<1)
   const console=await page.locator('#mc-console').boundingBox()
   if(console)assert(Math.abs(console.y-rect.y-rect.height*.1)<1&&console.width<=rect.width*.8+1)
 }

 await verifyLayout(1)
 await controls.getByRole('button',{name:'Sound on'}).tap()
 await controls.getByRole('button',{name:'MC MODE'}).tap()
 await verifyMcLayout()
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
 const renderedView=()=>page.evaluate(()=>window.mcRenderedView)
 const fixedObjects=(before,after)=>before.filter(matrix=>after.includes(matrix)).length
 const startView=await renderedView()
 assert(startView.length>10)
 await panel.getByRole('button',{name:'Left',exact:true}).tap()
 await page.clock.fastForward(4000)
 assert(await page.locator('main.drawing.mc-exploring').count())
 assert(fixedObjects(startView,await renderedView())>10)
 await verifyMcLayout()
 const whileDrawing=await webgl.screenshot()
 await dispatch('touchStart',[{...walking,x:x+width/2}])
 await dispatch('touchMove',[walking])
 await page.clock.runFor(220)
 await dispatch('touchEnd',[])
 assert(!whileDrawing.equals(await webgl.screenshot()))
 const movedView=await renderedView()
 assert.equal(fixedObjects(startView,movedView),0)
 await page.clock.fastForward(16600)
 assert.match(await page.locator('#status').textContent(),/^Winner · Left/)
 assert(await page.locator('main.reveal.mc-exploring').count())
 assert(await page.locator('#mc-winner').isVisible())
 assert(fixedObjects(movedView,await renderedView())>10)
 await verifyMcLayout()
  const continueButton=page.locator('#mc-touch-continue')
  const continueBounds=await continueButton.boundingBox()
  assert(continueBounds.y+continueBounds.height<(await pad.boundingBox()).y)
 const beforeWalkingToWinner=await webgl.screenshot()
 await dispatch('touchStart',[{...walking,x:x+width/2}])
 await dispatch('touchMove',[{...walking,x:x+width/2-width*.3}])
 await page.clock.runFor(220)
 await dispatch('touchEnd',[])
 assert(!beforeWalkingToWinner.equals(await webgl.screenshot()))
 await continueButton.tap()
 await pad.waitFor()

 await page.setViewportSize({width:device.viewport.height,height:device.viewport.width})
 await verifyMcLayout()
 assert(await pad.isVisible())
 await page.getByRole('button',{name:'Exit MC'}).tap()
 await verifyLayout(19/8)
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
 console.log('Mobile square portrait, 10% control inset, adaptive resolution, touch controls, and Canvas fallback passed.')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
