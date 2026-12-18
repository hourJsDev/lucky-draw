const {spawn} = require('node:child_process')
const assert = require('node:assert/strict')
const {chromium} = require('@playwright/test')

;(async()=>{
 const server=spawn(process.execPath,['serve.cjs','--port','0'],{
   env:{...process.env, LUCKY_LAN_IP:'127.0.0.1'},stdio:['ignore','pipe','inherit']
 })
 let browser
 try{
 const url=await new Promise((resolve,reject)=>{
   let output=''
   server.stdout.on('data',chunk=>{
     output+=chunk
     const match=output.match(/http:\/\/127\.0\.0\.1:\d+\//)
     if(match)resolve(match[0])
   })
   server.once('error',reject)
   server.once('exit',()=>reject(new Error('Local remote server stopped')))
 })
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const desktop=await browser.newPage({viewport:{width:1280,height:720}})
 const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 await desktop.clock.install()
 await desktop.emulateMedia({reducedMotion:'reduce'})
 await desktop.goto(url)
 await desktop.locator('#phone-control').click()
 await desktop.locator('#phone-qr').waitFor()
 assert.match(await desktop.locator('#phone-qr').getAttribute('src'),/^data:image\/png/)
 const link=await desktop.locator('#phone-link').getAttribute('href')
 await phone.goto(link)
 await phone.getByRole('button',{name:'Left',exact:true}).waitFor()
 await desktop.locator('#phone-close').click()
 await phone.getByRole('button',{name:'Fullscreen',exact:true}).tap()
 await phone.getByText(/click the highlighted Fullscreen/).waitFor()
 assert(await desktop.locator('#fullscreen-control[data-remote-request]').count())
 await phone.getByRole('button',{name:'Sound on',exact:true}).tap()
 await phone.getByRole('button',{name:'Sound off',exact:true}).waitFor()
 await phone.getByRole('button',{name:'Left',exact:true}).tap()
 await desktop.locator('main.drawing').waitFor()
 await desktop.clock.fastForward(20200)
 await phone.getByText(/Winner · Left · Row/).waitFor()
 await phone.getByRole('button',{name:'Continue',exact:true}).tap()
 await phone.getByText('134 seats remaining').waitFor()
 await phone.getByRole('button',{name:'History',exact:true}).tap()
 await phone.locator('#history li').first().waitFor()
 assert.equal(await phone.locator('#history li').count(),1)
 await phone.getByRole('button',{name:'Reset',exact:true}).tap()
 await phone.getByRole('button',{name:'Cancel reset',exact:true}).tap()
 await phone.getByRole('button',{name:'Reset',exact:true}).waitFor()
 assert.equal(await phone.locator('#history li').count(),1)
 await phone.getByRole('button',{name:'Reset',exact:true}).tap()
 await phone.getByRole('button',{name:'Confirm reset',exact:true}).tap()
 await phone.getByText('135 seats remaining').waitFor()
 await desktop.locator('#phone-control').click()
 await desktop.locator('#phone-disconnect').click()
 await phone.getByText(/Pairing expired/).waitFor()
 assert.equal((await fetch(new URL('/phone/state',url))).status,401)
 console.log('Phone pairing, fullscreen request, mute, draw, continue, history, reset and disconnect passed.')
 }finally{
   try{await browser?.close()}finally{server.kill()}
 }
})().catch(error=>{console.error(error);process.exitCode=1})
