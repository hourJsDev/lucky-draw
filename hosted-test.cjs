const {spawn} = require('node:child_process')
const assert = require('node:assert/strict')

;(async()=>{
 const origin='https://draw.example.test'
 const password='test-only-password-for-local-verification-2026'
 const server=spawn(process.execPath,['serve.cjs','--port','0'],{
   env:{...process.env, LUCKY_PUBLIC_ORIGIN:origin, LUCKY_HOST_PASSWORD:password},stdio:['ignore','pipe','inherit']
 })
 try{
 const url=await new Promise((resolve,reject)=>{
   let output=''
   server.stdout.on('data',chunk=>{
     output+=chunk
     const match=output.match(/Listening on port (\d+)/)
     if(match)resolve('http://127.0.0.1:'+match[1])
   })
   server.once('error',reject)
   server.once('exit',()=>reject(new Error('Hosted-mode server stopped')))
 })
 const basic='Basic '+Buffer.from('host:'+password).toString('base64')
 assert.equal((await fetch(url+'/healthz')).status,200)
 const challenge=await fetch(url+'/')
 assert.equal(challenge.status,401)
 assert.match(challenge.headers.get('www-authenticate'),/^Basic/)
 const game=await fetch(url+'/',{headers:{Authorization:basic}})
 assert.equal(game.status,200)
 const header=game.headers.get('set-cookie')
 assert.match(header,/Secure; HttpOnly; SameSite=Strict/)
 const Cookie=header.split(';')[0]
 assert.match(await game.text(),/window\.luckyRemoteHost=\{"online":true\}/)
 const then=await fetch(url+'/display/events',{headers:{Cookie}})
 assert.equal(then.status,200)
 const state={status:'135 seats remaining'}
 const post=(path,body)=>fetch(url+path,{method:'POST',headers:{Cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)})
 const spoofed=await fetch(url+'/display/pair',{
   method:'POST',headers:{Cookie,Origin:'https://wrong.example.test','Content-Type':'application/json'},body:JSON.stringify({state})
 })
 assert.equal(spoofed.status,404)
 const pairing=await post('/display/pair',{state})
 const {link,qr}=await pairing.json()
 assert(link.startsWith(origin+'/phone#'))
 assert.match(qr,/^data:image\/png/)
 const auth='Bearer '+link.split('#')[1]
 const response=await fetch(url+'/phone/state',{headers:{Authorization:auth}})
 assert.deepEqual(await response.json(),{state})
 const reader=then.body.getReader()
 const receive=async()=>{
   let events=''
   for(;;){
     const {value,done}=await reader.read()
     if(done)throw new Error('Display stream closed')
     events+=Buffer.from(value).toString()
     const data=events.match(/data: (.+)\n\n/)
     if(data)return JSON.parse(data[1])
   }
 }
 const pending=fetch(url+'/phone/action',{method:'POST',headers:{Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({action:'1'})})
 const {id,action}=await receive()
 assert.equal(action,'1')
 const update={status:'Drawing from left section…'}
 await post('/display/result',{id,state:update})
 assert.deepEqual(await (await pending).json(),{state:update})
 await post('/display/revoke',{})
 assert.equal((await fetch(url+'/phone/state',{headers:{Authorization:auth}})).status,401)
 await reader.cancel()
 console.log('Hosted authentication, HTTPS QR link, phone-to-display relay, and revocation passed.')
 }finally{server.kill()}
})().catch(error=>{console.error(error);process.exitCode=1})
