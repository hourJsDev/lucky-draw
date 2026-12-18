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
 await page.screenshot({path:'/private/tmp/auditorium-idle.png'})
 for(let key=1;key<=4;key++){
 await page.keyboard.press('Control+'+key)
 await page.clock.fastForward(7800)
 if(key===2){
 await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('main'),'::after').opacity)>.98)
 await page.screenshot({path:'/private/tmp/auditorium-orbit.png'})
 }
 await page.clock.fastForward(12800)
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
 await page.click('#next')
 }
 assert.match(await page.locator('#status').textContent(),/153 seats remaining/)
 await page.reload()
 assert.match(await page.locator('#status').textContent(),/153 seats remaining/)
 assert.deepEqual(errors,[])
 console.log('WebGL rendered all four draws offline and preserved winner history.')
 }finally{await browser.close()}
})()
